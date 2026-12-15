"""East China Normal University, Putuo. Outdoor courts, stands and track geometry.
Positions and extents from © OpenStreetMap contributors, ODbL, local east/north metres.
Markings, equipment, stands, colours and lane counts are interpretative detail.
"""
import bpy, json, os, math
from math import pi,sin,cos,hypot,atan2
from mathutils import Vector
from shapely.geometry import Polygon
# All painted lines are real mesh strips. They retain contrast in distance views.
PALETTE = {
'Track':'b65343','Track A':'b94e40','Track B':'b54a3e','Rubber':'a6483e','Runoff':'a55246',
'Turf 1':'599244','Turf 2':'6da44f','Turf rim':'4b8445','Paint':'f7f4e8','Warm':'e0bd60',
'Green':'458879','Teal':'36726a','Blue':'4e7c9b','Purple':'5669a1','Brick':'b46152','Key':'d3895d',
'Hoop':'e84a23','Frame':'3a675f','Grey':'a4a7a3','Steel':'647776','Seat':'407ca3','Seat B':'63a1bb',
'Deck':'c9c1af','Canopy':'e5e7e4','Glass':'b9d0d6','Net':'7d9690','Water':'45b2c3','Tile':'d5d7ce',
'Lane':'336aa2','Light':'f4e6cb','Cable':'414f51','Red':'c54136'}
def material(key):
    name='ECNU · Sport / '+key
    if name in bpy.data.materials:return bpy.data.materials[name]
    m=bpy.data.materials.new(name);m.use_nodes=True
    c=tuple(((int(PALETTE[key][i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))
    m.diffuse_color=(*c,1)
    tree=m.node_tree; bs=tree.nodes.get('Principled BSDF')
    if not bs:return m
    bs.inputs['Base Color'].default_value=(*c,1)
    bs.inputs['Roughness'].default_value=.83 if key not in ('Steel','Glass','Water','Canopy') else .33
    if key in ('Steel','Frame','Cable'):bs.inputs['Metallic'].default_value=.40
    if key in ('Turf 1','Turf 2','Turf rim','Track','Track A','Track B','Rubber','Runoff','Green','Teal','Blue','Purple','Brick','Key'):
        geo=tree.nodes.new('ShaderNodeNewGeometry');geo.location=(-880,100)
        n=tree.nodes.new('ShaderNodeTexNoise');n.location=(-650,100)
        n.inputs['Scale'].default_value=2.0 if key.startswith('Turf') else .65
        n.inputs['Detail'].default_value=4
        ramp=tree.nodes.new('ShaderNodeValToRGB');ramp.location=(-405,150)
        ramp.color_ramp.elements[0].color=(*[v*.65 for v in c],1)
        ramp.color_ramp.elements[1].color=(*[v*1.28 for v in c],1)
        tree.links.new(geo.outputs['Position'],n.inputs['Vector'])
        tree.links.new(n.outputs['Fac'],ramp.inputs[0])
        tree.links.new(ramp.outputs[0],bs.inputs['Base Color'])
    return m

class Kit:
    def __init__(self,col,name,center=(0,0),angle=0):
        self.col=col;self.name=name;self.center=center;self.angle=angle
        self.v=[];self.f=[];self.mi=[];self.mats={}
    def emit(self,verts,faces,m):
        j=len(self.v);self.v.extend(verts)
        self.f.extend([tuple(i+j for i in fi)for fi in faces])
        self.mi.extend([self.mats.setdefault(m,len(self.mats))]*len(faces))
    def surface(self,xy,z,m):
        xy=list(xy)
        if sum(x*y1-y*x1 for (x,y),(x1,y1) in zip(xy,xy[1:]+xy[:1]))<0:xy.reverse()
        self.emit([(x,y,z)for x,y in xy],[tuple(range(len(xy)))],m)
    def rect(self,x,y,a,b,z,m):
        x1=x-a*.5;x2=x+a*.5;y1=y-b*.5;y2=y+b*.5
        self.surface([(x1,y1),(x2,y1),(x2,y2),(x1,y2)],z,m)
    def box(self,x,y,z,a,b,h,m):
        xy=[(x-a/2,y-b/2),(x+a/2,y-b/2),(x+a/2,y+b/2),(x-a/2,y+b/2)]
        self.emit([(u,v,w)for w in (z,z+h)for u,v in xy],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m)
    def beam(self,a,b,r,m,n=4):
        A=Vector(a);B=Vector(b);d=(B-A).normalized()
        u=d.orthogonal().normalized()*r;v=d.cross(u)
        off=[u*cos(2*pi*j/n)+v*sin(2*pi*j/n)for j in range(n)]
        self.emit([tuple(o+w) for o in (A,B)for w in off],[(j,(j+1)%n,(j+1)%n+n,j+n)for j in range(n)],m)
    def ribbon(self,a,b,z,m,closed=True):
        n=len(a)
        self.emit([(x,y,z)for x,y in a+b],[(i,(i+1)%n,(i+1)%n+n,i+n)for i in range(n-1+int(closed))],m)
    def line(self,x,y,u,v,w=.15,z=.17,m='Paint'):
        l=hypot(u-x,v-y)
        if l<1e-7:return
        a=(v-y)*.5*w/l;b=(x-u)*.5*w/l
        self.surface([(x+a,y+b),(u+a,v+b),(u-a,v-b),(x-a,y-b)],z,m)
    def arc(self,x,y,r,start=0,end=2*pi,w=.15,z=.17,m='Paint',n=48):
        def curve(rad):
            return [(x+rad*cos(start+(end-start)*i/n),y+rad*sin(start+(end-start)*i/n))for i in range(n+1)]
        self.ribbon(curve(r+w/2),curve(r-w/2),z,m,False)
    def border(self,x,y,s,t,w=.14,z=.17,m='Paint'):
        for d in (-1,1):
            self.line(x-s/2,y+d*t/2,x+s/2,y+d*t/2,w,z,m)
            self.line(x+d*s/2,y-t/2,x+d*s/2,y+t/2,w,z+.002,m)
    def finish(self):
        if not self.f:return
        mesh=bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.v,[],self.f)
        for key in self.mats:mesh.materials.append(material(key))
        mesh.polygons.foreach_set('material_index',self.mi)
        mesh.update()
        o=bpy.data.objects.new(self.name,mesh);self.col.objects.link(o)
        o.location=(*self.center,0);o.rotation_euler[2]=self.angle
        return o

def frame(f):
    g=Polygon(f['pts']).minimum_rotated_rectangle
    p=list(g.exterior.coords)
    (w,_),(h,a)=sorted([(math.dist(i,j),atan2(j[1]-i[1],j[0]-i[0])%pi) for i,j in zip(p[:2],p[1:3])])
    return (g.centroid.x,g.centroid.y),a-pi/2,w,h
def fence(k,a,b,h=3.5):
    x,y=a;u,v=b;L=hypot(x-u,y-v)
    if L<.1:return
    n=math.ceil(L/3.4)
    for i in range(n):
        p=x+(u-x)*i/n;q=y+(v-y)*i/n
        k.beam((p,q,.06),(p,q,h+.1),.061,'Frame',6)
    for z in (.22,h/2,h):k.beam((x,y,z),(u,v,z),.045,'Frame')
    # Wire mesh suggested by fine crossed strands in each frame bay.
    for i in range(1,10):
        z=.22+(h-.22)*i/10
        k.beam((x,y,z),(u,v,z),.014,'Frame',3)
    for i in range(n*4):
        p=x+(u-x)*i/(n*4);q=y+(v-y)*i/(n*4)
        k.beam((p,q,.2),(p,q,h),.013,'Frame',3)
def flood(k,x,y,h,d):
    k.beam((x,y,0),(x,y,h),.135,'Steel',8)
    k.box(x,y,.07,.52,.52,.5,'Grey')
    for z in (h-.8,h+.5):
        k.box(x,y,z,.18,3.7,.16,'Steel')
        for j in range(-2,3):
            k.box(x+.22*d,y+.74*j,z-.04,.36,.69,.54,'Cable')
            k.box(x+.41*d,y+.74*j,z,.045,.62,.44,'Light')
def bleachers(k):
    for sign,offset in ((-1,-37.15),(1,35.6)):
        x=48.95+(.25 if sign>0 else 0)
        for section in range(3):
            y=offset+10.22*(section-1)
            for i in range(7):
                s=x+(i+.5)*.76;z=1+i*.45
                k.box(s,y,.07,.76,9.35,z-.07,'Deck')
                for b in (-1,1):
                    k.box(s-.02,y+b*2.3,z,.44,3.84,.12,'Seat' if i%2 else 'Seat B')
                    k.box(s+.21,y+b*2.3,z,.06,3.84,.32,'Seat')
            for b in (-1,1):
                Y=y+b*4.45
                k.box(x+5.12,Y,0,.25,.25,6.9,'Steel')
                k.beam((x+5.12,Y,4.9),(x+1,Y,6.8),.1,'Steel')
                k.beam((x-.12,Y,6.85),(x+5.55,Y,6.85),.11,'Steel')
                for i in range(3):
                    k.beam((x+.1,Y,1.4+.32*i),(x+5.23,Y,4.42+.32*i),.04,'Steel')
                    k.beam((x+.1,Y,1),(x+.1,Y,2.1),.04,'Steel')
            for p in range(8):
                u=x-.27+.745*p;v=u+.745
                a=6.99+.58*sin(pi*p/8);b=6.99+.58*sin(pi*(p+1)/8)
                k.emit([(u,y-5.06,a),(v,y-5.06,b),(v,y+5.06,b),(u,y+5.06,a)],[(0,1,2,3)],'Canopy')
                for Y in (y-5.06,y+5.06):k.beam((u,Y,a),(v,Y,b),.075,'Grey')
            for u in (x-.26,x+5.67):k.box(u,y,6.81,.12,10.13,.19,'Canopy')
        for i in range(4):k.box(x+.37+i*.73,sign*15.96-.5,.08,.73,8.1,.74+.42*i,'Deck')

def goal(k,d,yy):
    y=d*yy;Y=y+1.8*d
    for x in (-3.66,3.66):
        k.beam((x,y,.14),(x,y,2.58),.082,'Paint',8)
        k.beam((x,y,2.58),(x,Y,.14),.056,'Paint')
        k.beam((x,y,.14),(x,Y,.14),.054,'Paint')
    k.beam((-3.66,y,2.58),(3.66,y,2.58),.082,'Paint',8)
    k.beam((-3.66,Y,.14),(3.66,Y,.14),.054,'Paint')
    for j in range(1,27):
        x=3.66-j*7.32/27
        k.beam((x,y,2.58),(x,Y,.14),.013,'Paint',3)
    for j in range(1,9):
        b=j/9;z=.14+2.44*b;t=Y+(y-Y)*b
        k.beam((-3.66,t,z),(3.66,t,z),.013,'Paint',3)
def field(k,north):
    # The two ovals have slightly flattened ends and a long sprint straight.
    def stadium(r):
        return [(s*(35.75+r)*cos(t*pi/60),s*(48.8+(30.4+r)*sin(t*pi/60)))for s in (1,-1)for t in range(61)]
    k.surface(stadium(9.32),.104,'Track')
    for d in (-1,1):
        k.rect(d*40.1,0,9.86,121,.102,'Track')
        if north and d==-1:k.rect(-27.5,65.5,35,15,.101,'Track')
    for i in range(7):
        r=.16+1.22*i
        k.ribbon(stadium(r+1.22),stadium(r),.111,'Track B'if i%2 else 'Track A')
    for i in range(8):
        r=.16+1.22*i
        width=.135 if i in (0,7) else .076
        k.ribbon(stadium(r+width/2),stadium(r-width/2),.126,'Paint')
        for d in (-1,1):
            for sign in (-1,1):
                k.line(d*(35.75+r),48.8*sign,d*(35.75+r),60.45*sign,.075,.122)
            if i<7:
                x=d*(35.75+r);y=d*(40-6.22*i)
                k.line(x,y,x+1.22*d,y,.11,.13)
                k.line(x,y+.95,x+.6*d,y+1.39,.09,.132,'Warm')
                k.line(x+.6*d,y+1.39,x+1.22*d,y+.95,.09,.132,'Warm')
    for d in (-1,1):
        for y in (44.25,-55.75):k.line(d*35.86,d*y,d*44.5,d*y,.16,.131)
        k.rect(0,d*63,9.4,3.15,.122,'Deck')
        k.border(0,d*63,9.4,3.15,.21,.13)
        k.line(-18,d*63,18,d*63,.16,.127)
        k.line(-18,d*64.6,18,d*64.6,.16,.127)
    k.rect(0,0,70.8,102.7,.14,'Turf rim')
    for j in range(16):k.rect(0,-50.6+(j+.5)*101.2/16,69.45,101.2/16,.149,'Turf 1' if j%2==0 else 'Turf 2')
    W=33.45;L=49.3
    k.border(0,0,W*2,L*2,.24,.17)
    k.line(-W,0,W,0,.24,.176)
    k.arc(0,0,9.15,w=.24,z=.174,n=80)
    k.arc(0,0,.22,w=.4,z=.181,n=16)
    for d in (-1,1):
        goal(k,d,L)
        for wid,deep in ((20.16,16.5),(9.16,5.5)):
            k.line(-wid,(L-deep)*d,wid,(L-deep)*d,.22,.178)
            for sign in (-1,1):k.line(sign*wid,L*d,sign*wid,(L-deep)*d,.22,.179)
        k.arc(0,d*(L-11),.19,w=.36,z=.172,n=16)
        k.arc(0,d*(L-11),9.15,-d*pi/2-.926,-d*pi/2+.926,.215,.173)
        for sign in (-1,1):
            x=W*sign;y=L*d
            a=atan2(-d,-sign)
            k.arc(x,y,1,a-pi/4,a+pi/4,.15,.175,n=14)
            k.beam((x,y,.12),(x,y,1.8),.036,'Paint')
            k.emit([(x,y,1.35),(x+.5,y,1.52),(x,y,1.78)],[(0,1,2)],'Warm')
            flood(k,sign*45.42,56.4*d,14,-sign)
    if north:bleachers(k)
    for side in (-1,1):
        x=side*45.72
        if side==-1 or not north:fence(k,(x,-58),(x,58),2.65)
        pts=[(44*math.cos(i*pi/12),side*(57+32*math.sin(i*pi/12)))for i in range(13)]
        for p,q in zip(pts,pts[1:]):fence(k,p,q,3.2)

def hoop(k,y,d):
    sy=y+d*.32
    k.box(0,sy,.14,1.35,.6,.5,'Teal')
    k.box(0,sy,.5,.22,.24,2.27,'Teal')
    k.beam((0,sy,2.19),(0,y-d*1.12,3.44),.145,'Frame')
    k.beam((0,sy,2.7),(0,y-d*1.12,3.44),.105,'Frame')
    k.box(0,y-1.15*d,3.01,1.8,.07,1.05,'Glass')
    for z in (3.0,4.06):k.box(0,y-1.16*d,z,1.85,.11,.07,'Paint')
    for x in (-.88,.88):k.box(x,y-1.16*d,3,.07,.11,1.05,'Paint')
    yc=y-1.44*d
    k.arc(0,yc,.245,w=.055,z=3.19,m='Hoop',n=16)
    for j in range(8):
        a=j*pi/4
        k.beam((.24*cos(a),yc+.24*sin(a),3.18),(.14*cos(a),yc+.14*sin(a),2.82),.014,'Paint',3)
    k.arc(0,yc,.14,w=.035,z=2.82,n=10)
def basketball(k,w,h,b):
    x=min(7.5,w*.466);y=min(14,h*.458)
    half=h<22
    k.rect(0,0,w,h,.112,'Teal' if not b else 'Brick')
    k.rect(0,0,x*2,y*2,.127,'Green' if not b else 'Blue')
    k.border(0,0,x*2,y*2,.115,.151)
    if not half:
        k.arc(0,0,1.75,w=.112,z=.154)
        k.line(-x,0,x,0,.12,.156)
    for d in ((1,) if half else (1,-1)):
        k.rect(0,d*(y-2.9),4.86,5.8,.132,'Brick' if not b else 'Key')
        k.border(0,d*(y-2.9),4.86,5.8,.105,.144)
        k.arc(0,d*(y-5.8),1.8,w=.12,z=.145)
        r=min(x-.65,6.63)
        k.arc(0,d*(y-1.56),r,-d*pi/2-1.38,-d*pi/2+1.38,.13,.147)
        for sign in (-1,1):
            k.line(r*.982*sign,y*d,r*.982*sign,d*(y-1.56-.19*r),.13,.146)
            for j in range(3):
                a=(y-1.85-j*1.23)*d
                k.line(2.43*sign,a,2.68*sign,a,.1,.146)
        hoop(k,d*y,d)
def net_game(k,w,h,kind):
    if kind=='tennis':
        x=min(w*.39,5.48);y=min(h*.424,11.89);height=1.12
    elif kind=='volleyball':
        x=min(w*.4,4.5);y=min(h*.43,9);height=2.45
    else:
        x=min(w*.39,3.05);y=min(h*.45,6.7);height=1.55
    k.rect(0,0,w,h,.117,'Green' if kind!='volleyball' else 'Teal')
    k.rect(0,0,x*2,y*2,.129,{'tennis':'Purple','volleyball':'Brick','badminton':'Green'}[kind])
    k.border(0,0,2*x,2*y,.111,.146)
    k.line(-x,0,x,0,.1,.145)
    for d in (-1,1):
        p=d*(x+.55)
        k.beam((p,0,.12),(p,0,height+.22),.07,'Frame',6)
        if kind=='volleyball':k.line(-x,d*y/3,x,d*y/3,.11,.147)
        else:
            g=x*(.75 if kind=='tennis' else .86)
            k.line(g*d,-y,g*d,y,.1,.147)
            u=(.54 if kind=='tennis'else .292)*y*d
            k.line(-g,u,g,u,.097,.149)
            k.line(0,u,0,0 if kind=='tennis' else y*d,.1,.15)
            if kind=='badminton':k.line(-x,d*(y-.75),x,d*(y-.75),.09,.151)
    k.beam((-x-.55,0,height+.1),(x+.55,0,height+.1),.049,'Paint')
    for i in range(1,7):
        z=height+.1-i*(.15 if kind!='badminton' else .115)
        k.beam((-x-.55,0,z),(x+.55,0,z),.018,'Cable',3)
    for i in range(-14,15):
        p=i*x/14
        k.beam((p,0,z),(p,0,height+.1),.015,'Cable',3)
def build_sports(data):
    col=bpy.data.collections.new('运动场地 · Athletics')
    bpy.context.scene.collection.children.link(col)
    names={'basketball':'篮球场','tennis':'网球场','volleyball':'排球场','badminton':'羽毛球场'}
    for f in data['sports']:
        center,a,w,h=frame(f);i=f['id'];kind=f['tags'].get('sport')
        if kind=='soccer':
            n=i==375219022
            k=Kit(col,'共青场 · 跑道与看台'if n else '南操场 · 原二附中操场',center,math.radians(14.6) if n else a)
            field(k,n);k.finish()
        elif kind in names:
            k=Kit(col,names[kind]+' · '+str(i),center,a)
            if kind=='basketball':basketball(k,w*.994,h*.995,center[0]>0)
            else:net_game(k,w*.994,h*.995,kind)
            k.finish()
        elif i==380041647:
            k=Kit(col,'游泳馆 · 泳道',center,a)
            k.rect(0,0,w,h,.93,'Water')
            for j in range(-5,6):
                x=j*2.5
                k.line(x,-24.96,x,24.96,.14,.95,'Lane')
                for d in (-1,1):
                    k.line(x,20*d,x,25*d,.15,.96,'Red')
                    if j!=5:k.box(x+1.25,d*25.4,.88,.68,.76,.58,'Tile')
            k.finish()
        elif i==114518331:
            k=Kit(col,'河西北区 · 网球场',center,a+pi/2)
            for j in range(6):
                x=(j-2.5)*h/6
                K=Kit(col,'网球场 · 北区 '+str(j+1),(center[0]+x*cos(a+pi/2),center[1]+x*sin(a+pi/2)),a+pi/2)
                net_game(K,h/6-.04,w-.04,'tennis')
                K.finish()
            for d in(-1,1):
                fence(k,(d*h/2,-w/2),(d*h/2,w/2),3.3)
                fence(k,(-h/2,d*w/2),(h/2,d*w/2),3.3)
            k.finish()
        elif i==382422671:
            k=Kit(col,'河东球场 · 练习区')
            k.surface(f['pts'],.103,'Runoff');k.finish()
        elif i==5660212:
            k=Kit(col,'附小 · 运动区')
            k.surface(f['pts'],.104,'Track')
            for j in range(4):
                p=Polygon(f['pts']).buffer(-.2-j*.6)
                if not p.is_empty:
                    for (x,y),(u,v) in zip(p.exterior.coords,p.exterior.coords[1:]):k.line(x,y,u,v,.078,.108)
            k.finish()
    k=Kit(col,'球场 · 体育围网')
    for f in data['barriers']:
        if f['tags'].get('fence_type')!='chain_link' or f['id'] in (382844471,377611265):continue
        p=f['pts'];h=float(f['tags'].get('height',3))
        for a,b in zip(p,p[1:]+(p[:1] if f['closed'] else [])):fence(k,a,b,h)
    k.finish()
    print("Sport meshes", len(col.objects), "faces",sum(len(o.data.polygons)for o in col.objects))
    return col
