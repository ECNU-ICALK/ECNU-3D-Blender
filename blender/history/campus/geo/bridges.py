"""Putuo campus bridges, local X east Y north, heights in metres.
OSM alignments © OpenStreetMap contributors. Lihong balustrade and bridge details
based on campus photographs, other structures have interpretive detailing.
"""
import bpy,math,json,os
from math import pi,cos,sin,hypot,atan2,sqrt
from mathutils import Vector

COLORS={'Porcelain':'efece4','Granite':'c5c1b8','Relief':'dcd7cb','Panel':'dddcd3','Pale':'e2dfd6',
'Flange':'9c9c91','Foundation':'777772','Concrete':'a9aaa1','Joint':'615d57','Asphalt':'666564',
'Pavers':'b7afa1','Masonry':'938372','Basalt':'635e5c','Iron':'252e31','Light':'f8eac9','Mark':'e8e3cd',
'Wood':'8b5539','Teak':'aa7549','Bronze':'896e42','Glass':'4c666c','Tile':'475058','Edge':'353d40','Wall':'e3e1d6'}
def mat(k):
    name='ECNU · 桥 / '+k
    if name in bpy.data.materials:return bpy.data.materials[name]
    m=bpy.data.materials.new(name);m.use_nodes=True
    value=COLORS[k]
    rgb=tuple(((int(value[j:j+2],16)/255+.055)/1.055)**2.4 for j in (0,2,4))
    m.diffuse_color=(*rgb,1)
    nt=m.node_tree;b=nt.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value=(*rgb,1)
    b.inputs['Roughness'].default_value=.34 if k in ('Iron','Glass','Bronze') else .75
    if k in ('Iron','Bronze'):b.inputs['Metallic'].default_value=.48
    if k in ('Concrete','Masonry','Asphalt','Pavers','Basalt','Granite'):
        geo=nt.nodes.new('ShaderNodeNewGeometry');geo.location=(-850,260)
        ramp=nt.nodes.new('ShaderNodeValToRGB');ramp.location=(-362,260)
        tex=nt.nodes.new('ShaderNodeTexNoise' if k!='Masonry' else 'ShaderNodeTexVoronoi');tex.location=(-637,273)
        tex.inputs['Scale'].default_value=2.8 if k=='Masonry' else (21 if k=='Asphalt' else 4.75)
        if k=='Masonry':
            tex.feature='DISTANCE_TO_EDGE'
            ramp.color_ramp.elements[0].position=.025
            ramp.color_ramp.elements[1].position=.14
        ramp.color_ramp.elements[0].color=(*[x*(.21 if k=='Masonry' else .57)for x in rgb],1)
        ramp.color_ramp.elements[1].color=(*[x*1.23 for x in rgb],1)
        nt.links.new(geo.outputs['Position'],tex.inputs['Vector'])
        nt.links.new(tex.outputs['Fac'if k!='Masonry' else 'Distance'],ramp.inputs[0])
        nt.links.new(ramp.outputs[0],b.inputs['Base Color'])
        bump=nt.nodes.new('ShaderNodeBump');bump.location=(-180,-95)
        bump.inputs['Strength'].default_value=.32 if k=='Masonry' else .14
        bump.inputs['Distance'].default_value=.035 if k=='Masonry' else .005
        nt.links.new(ramp.outputs[0],bump.inputs['Height']);nt.links.new(bump.outputs['Normal'],b.inputs['Normal'])
    return m

class Builder:
    def __init__(self,col,name,xy,angle):
        self.col=col;self.name=name;self.xy=xy;self.ang=angle
        self.v=[];self.f=[];self.slot={};self.idx=[]
    def add(self,v,f,k):
        offset=len(self.v);self.v.extend(v)
        self.f.extend([tuple(j+offset for j in a)for a in f])
        self.idx.extend([self.slot.setdefault(k,len(self.slot))]*len(f))
    def solid(self,lower,upper,k):
        n=len(lower)
        self.add(lower+upper,[tuple(range(n))[::-1],tuple(range(n,n*2))]+[(i,(i+1)%n,n+(i+1)%n,n+i)for i in range(n)],k)
    def slab(self,x1,x2,y,width,z1,z2,thick,k):
        a,b=y-width/2,y+width/2
        cap=[(x1,a,z1),(x2,a,z2),(x2,b,z2),(x1,b,z1)]
        self.solid([(x,y,z-thick)for x,y,z in cap],cap,k)
    def box(self,x,y,z,w,d,h,k):self.slab(x-w/2,x+w/2,y,d,z+h,z+h,h,k)
    def shaft(self,x,y,z,r1,r2,h,k,n=12,ang=0):
        def ring(r,zz):return [(x+r*cos(a*2*pi/n+ang),y+r*sin(a*2*pi/n+ang),zz)for a in range(n)]
        self.solid(ring(r1,z),ring(r2,z+h),k)
    def pole(self,a,b,r,k,n=6):
        A,B=Vector(a),Vector(b);d=(B-A).normalized();u=d.orthogonal().normalized()*r;v=d.cross(u)
        p=[u*cos(2*pi*i/n)+v*sin(2*pi*i/n)for i in range(n)]
        self.solid([tuple(A+w)for w in p],[tuple(B+w)for w in p],k)
    def profile(self,x1,x2,y,width,za,zb,ha,hb,k):
        a,b=y-width/2,y+width/2
        self.solid([(x1,a,za),(x2,a,zb),(x2,b,zb),(x1,b,za)],[(x1,a,ha),(x2,a,hb),(x2,b,hb),(x1,b,ha)],k)
    def done(self):
        me=bpy.data.meshes.new(self.name)
        me.from_pydata(self.v,[],self.f)
        for key in self.slot:me.materials.append(mat(key))
        me.polygons.foreach_set('material_index',self.idx);me.update()
        o=bpy.data.objects.new(self.name,me);self.col.objects.link(o)
        o.location=(*self.xy,0);o.rotation_euler[2]=self.ang
        return o

def lamp(g,x,y,z):
    g.box(x,y,z,.30,.3,.16,'Iron')
    for h,a,b,w in [(0.12,.13,.09,.25),(.37,.09,.09,.38),(.75,.10,.06,.10),(.85,.056,.042,2.55),(3.4,.083,.083,.095),(3.5,.07,.016,.13)]:
        g.shaft(x,y,z+h,a,b,w,'Iron')
    for s in (-1,1):
        X=x+s*.50;Z=z+3.40
        g.pole((x,y,Z),(X,y,Z),.038,'Iron',6)
        g.shaft(X,y,Z-.06,.227,.218,.104,'Iron',16)
        g.shaft(X,y,Z+.044,.218,.07,.045,'Iron',16)
        g.shaft(X,y,Z-.124,.11,.195,.066,'Light',16)
        g.shaft(X,y,Z-.145,.018,.11,.022,'Light',16)

def railing(g,x1,x2,y,level,n,panel,ornate=True):
    span=(x2-x1)/n
    for i in range(n):
        a=x1+i*span;b=a+span;ha=level(a);hb=level(b)
        if panel:
            g.slab(a,b,y,.10,ha+.805,hb+.805,.59,'Panel')
            g.slab(a,b,y,.19,ha+.279,hb+.279,.117,'Porcelain')
        else:
            g.slab(a,b,y,.125,ha+.476,hb+.476,.114,'Porcelain')
        g.slab(a,b,y,.21,ha+.103,hb+.103,.125,'Relief')
        g.slab(a,b,y,.179,ha+.856,hb+.856,.119,'Porcelain')
        g.slab(a,b,y,.204,ha+.889,hb+.889,.035,'Pale')
    for i in range(n+1):
        x=x1+i*span;z=level(x);accent=ornate and (i%5==0 or i==n)
        if accent:
            g.box(x,y,z-.055,.285,.28,.968,'Porcelain')
            g.box(x,y,z+.908,.308,.31,.07,'Relief')
            g.shaft(x,y,z+.976,.178,.116,.084,'Porcelain',4,pi/4)
            g.shaft(x,y,z+1.056,.071,.093,.066,'Porcelain',8)
            g.shaft(x,y,z+1.122,.093,.017,.095,'Porcelain',8)
        else:g.box(x,y,z,.133,.172,.845,'Porcelain')
def pier(g,x,w,z,large):
    # Transverse X bracing and small stepped capitals, visible through the spans.
    top=z-.54
    g.box(x,0,-1.89,.485,w-.32,.59,'Foundation')
    g.box(x,0,top-.18,.458,w-.17,.22,'Concrete')
    yext=w/2-.28;nb=5 if large else 3
    for j in range(nb+1):
        y=-yext+j*2*yext/nb
        g.box(x,y,-1.37,.341,.32,top+1.30,'Concrete')
        if j<nb:
            b=y+2*yext/nb
            for p,q in ((y,b),(b,y)):g.pole((x,p,-1.35),(x,q,top-.095),.109,'Flange',4)
        if j in (0,nb):
            s=1 if j else -1
            g.box(x,y,top-.353,.366,.388,.24,'Concrete')
            g.box(x,y,top-.20,.412,.552,.228,'Granite')
            g.box(x,y,top-.142,.446,.566,.062,'Flange')
            g.box(x,y,top-.055,.424,.53,.072,'Pale')
            for a in range(3):g.box(x,y+s*.235,top-.45+a*.077,.128+a*.044,.043,.065,'Relief')
def roadbridge(g,L,w,h,large):
    half=L/2;edge=w/2;lane=edge-1.31
    def z(x):return .061+h*(1-(x/half)**2)
    supports=[-half,-.633*half,-.211*half,.211*half,.633*half,half] if large else [-half,-.32*half,.32*half,half]
    for x in supports[1:-1]:pier(g,x,w,z(x),large)
    for x in (-half+.16,half-.16):g.box(x,0,-1.87,.55,w-.2,z(x)+1.74,'Basalt')
    for a,b in zip(supports,supports[1:]):
        n=16
        for i in range(n):
            # Cosine spacing resolves the spring of each shallow haunch.
            a1=pi*i/n;b1=pi*(i+1)/n
            u=(a+b-(b-a)*cos(a1))*.5;v=(a+b-(b-a)*cos(b1))*.5
            A=z(u);B=z(v)
            g.slab(u,v,0,w,A-.035,B-.035,.177,'Concrete')
            g.slab(u,v,0,lane*2,A,B,.049,'Asphalt')
            for s in (-1,1):
                underside_a=A-.57+.255*sin(a1);underside_b=B-.57+.255*sin(b1)
                g.profile(u,v,s*(edge-.19),.312,underside_a,underside_b,A-.18,B-.18,'Concrete')
                g.slab(u,v,s*(edge-.075),.191,A-.035,B-.035,.077,'Flange')
                g.slab(u,v,s*(edge-.15),.29,A+.034,B+.034,.087,'Granite')
                g.slab(u,v,s*(lane+.656),1.312,A+.117,B+.117,.153,'Pavers')
                g.slab(u,v,s*(lane+.064),.138,A+.128,B+.128,.172,'Granite')
                g.slab(u,v,s*(lane-.171),.076,A+.009,B+.009,.009,'Mark')
                g.pole((u,s*(edge+.022),A-.108),(v,s*(edge+.022),B-.108),.028,'Flange',5)
    # Narrow granite expansion joints across the sidewalks.
    n=round(L/.91)
    for i in range(1,n):
        x=L*(i/n-.5)
        for side in (-1,1):g.box(x,side*(lane+.622),z(x)+.113,.019,.98,.013,'Flange')
    for s in (-1,1):
        railing(g,-half+.15,half-.15,s*(edge-.131),lambda x:z(x)+.12,25 if large else 15,True)
        for x in (supports[1],supports[-2]):lamp(g,x,s*(edge-.47),z(x)+.117)

def stonebridge(g,L,w,rise,count=3):
    half=L/2;edge=w/2
    def z(x):return .061+rise*(1-(x/half)**2)
    for i in range(36):
        a=-half+i*L/36;b=-half+(i+1)*L/36
        g.slab(a,b,0,w,z(a),z(b),.176,'Pavers')
        for s in (-1,1):
            g.slab(a,b,s*(edge-.12),.266,z(a)+.034,z(b)+.034,.207,'Relief')
    for s in (-1,1):railing(g,-half+.10,half-.10,s*(edge-.124),lambda x:z(x)+.036,max(4,round(L/1.72)),False,False)
    centers=[-L*.269,0,L*.269] if count==3 else [0]
    prev=-half
    for x in centers:
        radius=min(L*(.105 if not x else .094),1.86) if count==3 else L*.328
        arch=(z(x)+1.55)*(.795 if not x else .712)
        a=x-radius
        g.profile(prev,a,0,w-.088,-2.04,-2.04,z(prev)-.137,z(a)-.137,'Masonry')
        for j in range(22):
            t1=pi*(1-j/22);t2=pi*(1-(j+1)/22)
            u=x+radius*cos(t1);v=x+radius*cos(t2)
            A=-1.55+arch*sin(t1);B=-1.55+arch*sin(t2)
            g.profile(u,v,0,w-.088,A,B,z(u)-.145,z(v)-.145,'Masonry')
            for side in (-1,1):
                t=side*(edge-.027)
                g.profile(u,v,t,.144,A-.028,B-.028,A+.137,B+.137,'Relief')
                if j<3 or j>18:g.box((u+v)/2,t,min(A,B),v-u+.12,.14,abs(A-B)+.085,'Relief')
        prev=x+radius
    g.profile(prev,half,0,w-.088,-2.04,-2.04,z(prev)-.137,z(half)-.137,'Masonry')

def footbridge(g,L,w):
    half=L/2
    def z(x):return .062+.18*(1-(x/half)**2)
    for j in range(22):
        u=(j/22-.5)*L;v=u+L/22
        g.slab(u+.005,v-.005,0,w,z(u),z(v),.155,'Wood'if j%4==1 else 'Teak')
    for side in (-1,1):
        y=side*(w/2-.09)
        g.box(0,y,-.3,L,.16,.44,'Wood')
        for i in range(5):
            x=(i/4-.5)*(L-.12)
            g.box(x,y,z(x)-.16,.128,.129,1.261,'Wood')
            if not i:continue
            a=x-(L-.12)/4
            for h in (.42,.98):g.slab(a,x,y,.11,z(a)+h,z(x)+h,.09,'Wood')

def build_bridges(data):
    col=bpy.data.collections.new('丽娃河 · 桥梁')
    bpy.context.scene.collection.children.link(col)
    # Slight extensions at slanted banks keep each abutment on dry land.
    layout={
        97673851:('丽虹桥',36.7,8.3,1.065,0),
        97674422:('赤水桥',20.36,8.3,.58,-.78),
        113662986:('河心岛 · 西桥',11.97,3.4,.47,0),
        114518330:('河心岛 · 东桥',17.4,3.4,.64,0),
        375930154:('丽娃支河 · 石桥',10.89,4.8,.41,-.25),
        379718919:('河心岛 · 步桥',3.63,1.73,.15,0)
    }
    for f in data['roads']:
        if f['id'] not in layout:continue
        i=f['id'];name,L,w,h,offset=layout[i]
        (x,y),(u,v)=sorted([f['pts'][0],f['pts'][-1]])
        a=atan2(v-y,u-x);xy=((x+u)/2+offset*cos(a),(y+v)/2+offset*sin(a))
        g=Builder(col,name,xy,a)
        if i in (97673851,97674422):roadbridge(g,L,w,h,i==97673851)
        elif i==379718919:footbridge(g,L,w)
        else:stonebridge(g,L,w,h)
        obj=g.done();obj['osm_way']=i
    viewing_pavilion(col)
    print("Bridge meshes",len(col.objects),"faces",sum(len(o.data.polygons)for o in col.objects))
    return col

def viewing_pavilion(col):
    # 2018 refurbishment, the pavilion just north of Lihong Bridge.
    g=Builder(col,'观虹榭 · 祥麟书苑临水平台',(36.724,47.698),.2779)
    def shape(p,z,h,key):
        g.solid([(x,y,z)for x,y in p],[(x,y,z+h)for x,y in p],key)
    def scale(p,r):return [(.62+(x-.62)*r,.24+(y-.24)*r) for x,y in p]
    def rail(a,b,z,h,depth,key):
        x,y=a;u,v=b
        if abs(x-u)<.002:g.box(x,(y+v)/2,z,depth,abs(v-y),h,key)
        elif abs(y-v)<.002:g.box((x+u)/2,y,z,abs(x-u),depth,h,key)
        else:
            length=hypot(x-u,y-v)
            dx=(v-y)*depth/(2*length);dy=-(u-x)*depth/(2*length)
            shape([(x+dx,y+dy),(u+dx,v+dy),(u-dx,v-dy),(x-dx,y-dy)],z,h,key)
    g.box(0,0,-.32,8.53,12.34,.37,'Concrete')
    for x in (-3.91,0,3.91):
        for y in (-5.87,-1.96,1.96,5.87):
            g.box(x,y,-2.33,.38,.38,2.04,'Foundation')
        g.box(x,0,-.53,.35,12.06,.24,'Concrete')
    g.box(0,0,.046,8.5,12.32,.023,'Granite')
    for j in range(1,18):g.box(-4.25+j*8.5/18,0,.069,.009,12.32,.004,'Flange')
    for j in range(1,26):g.box(0,-6.16+j*12.32/26,.069,8.5,.009,.004,'Flange')
    p=[(4.04,1.38),(4.04,5.92),(-4.04,5.92),(-4.04,-5.92),(4.04,-5.92),(4.04,-1.38)]
    for a,b in zip(p,p[1:]):
        x,y=a;u,v=b
        length=hypot(v-y,u-x)
        dx=(y-v)/length;dy=(u-x)/length
        n=math.ceil(length/1.5)
        for j in range(n+1):
            xx=x+(u-x)*j/n;yy=y+(v-y)*j/n
            g.box(xx,yy,.067,.092,.092,1.014,'Wood')
            g.box(xx+.19*dx,yy+.19*dy,.085,.21,.22,.345,'Basalt')
        for z in (1.022,.78,.62):
            rail(a,b,z,.075,.12,'Wood')
        for j in range(4):
            r=.057+j*.111
            rail((x+dx*r,y+dy*r),(u+dx*r,v+dy*r),.435,.07,.099,'Teak')
    base=[(-2.12,2.01),(-2.04,-1.65),(1.74,-2.82),(3.54,-1.29),(3.53,1.86),(1.62,3.42)]
    walls=[(-1.15,1.46),(-1.1,-1.00),(1.44,-1.78),(2.67,-.72),(2.63,1.36),(1.34,2.41)]
    shape(scale(base,.98),.075,1.085,'Flange')
    for j in range(9):shape(scale(base,.984),.08+j*.119,.104,'Concrete')
    shape(base,1.085,.096,'Relief')
    shape(scale(base,.988),1.181,.108,'Porcelain')
    shape(base,1.29,.039,'Pale')
    for j in range(7):
        x=3.54+j*.263
        h=1.33-.18*(j+1)
        g.box(x+.132,.25,.066,.266,1.32,h-.066,'Concrete')
        g.box(x+.132,.25,h-.025,.278,1.36,.041,'Relief')
    for j in range(6):
        p=base[j];q=base[(j+1)%6]
        a=walls[j];b=walls[(j+1)%6]
        g.box(*a,1.327,.31,.31,2.76,'Wall')
        rail(a,b,3.858,.273,.29,'Wall')
        if j in (2,4):rail(a,b,1.322,2.647,.25,'Wall')
        if j==3:continue
        for s in (0,.5,1):
            x=p[0]+(q[0]-p[0])*s;y=p[1]+(q[1]-p[1])*s
            g.box(x,y,1.323,.079,.079,1.042,'Wood')
        for h in (1.835,2.299):rail(p,q,h,.072,.092,'Wood')
    for s in (-1,1):
        y=.25+s*.675
        g.box(5.39,y,.066,.102,.109,1.1,'Wood')
        g.box(3.54,y,1.064,.091,.093,1.31,'Wood')
        for h in (1.835,2.299):g.slab(3.54,5.39,y,.115,h+.072,h-1.18,.072,'Wood')
    shape(scale(base,.8),4.044,.106,'Wood')
    shape(scale(base,1.115),4.118,.065,'Porcelain')
    shape(scale(base,1.10),4.183,.244,'Pale')
    shape(scale(base,1.117),4.427,.081,'Porcelain')
    shape(scale(base,1.038),4.508,.034,'Granite')
    o=g.done();o['osm_way']=380390654
