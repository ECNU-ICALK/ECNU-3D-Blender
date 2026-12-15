"""理科三馆前纪念雕像。静态建筑模型，单位米，朝向 −Y。
总高12.26，像身7.10。参考上海市文旅推广网华东师范大学早期建筑、
华师大70周年校庆图集与 Art At Site Shanghai 校园雕像正面照片。
"""
import bpy,random,math
from math import sin,cos,pi,exp,sqrt,atan2,tau
from mathutils import Vector as V

def build_statue():
    rng=random.Random(1967)
    result=[]
    def material(name,hexcol,grain=False):
        m=bpy.data.materials.new('三馆前 · '+name)
        m.use_nodes=True;T=m.node_tree;p=T.nodes.get('Principled BSDF')
        c=tuple((int(hexcol[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1.,)
        m.diffuse_color=c
        p.inputs['Base Color'].default_value=c;p.inputs['Roughness'].default_value=.69
        if grain:
            n=T.nodes.new('ShaderNodeTexNoise');n.location=(-490,100);n.inputs['Scale'].default_value=105
            n.inputs['Detail'].default_value=2.3
            r=T.nodes.new('ShaderNodeValToRGB');r.location=(-235,100)
            r.color_ramp.elements[0].color=tuple(v*.67 for v in c[:3])+(1.,)
            r.color_ramp.elements[1].color=tuple(v*1.17 for v in c[:3])+(1.,)
            t=T.nodes.new('ShaderNodeTexCoord');t.location=(-725,100)
            T.links.new(t.outputs['Object'],n.inputs['Vector']);T.links.new(n.outputs['Fac'],r.inputs[0]);T.links.new(r.outputs[0],p.inputs['Base Color'])
            b=T.nodes.new('ShaderNodeBump');b.inputs['Strength'].default_value=.16;b.inputs['Distance'].default_value=.0032;b.location=(-210,-228)
            T.links.new(n.outputs['Fac'],b.inputs['Height']);T.links.new(b.outputs['Normal'],p.inputs['Normal'])
        return m
    white=material('浅色石雕','F0EEE6',True);warm=material('凿面','E9E6DE',True)
    grey=material('台阶','ADA79F',True);edge=material('石阶踏面','CCC8C0',True)
    joint=material('灰缝','88796E')
    rose=[material('红色花岗岩 %d'%i,c,True) for i,c in enumerate(['C78F7B','C6907A','C18B79','C89582'])]
    class Mesh:
        def __init__(self,name):
            self.name=name;self.v=[];self.f=[];self.m=[];self.index=[];self.sm=[]
        def add(self,mat,v,f,smooth=False):
            if mat not in self.m:self.m.append(mat)
            start=len(self.v);self.v.extend(v);idx=self.m.index(mat)
            for face in f:self.f.append(tuple(start+i for i in face));self.index.append(idx);self.sm.append(smooth)
        def rings(self,mat,r,smooth=True):
            n=len(r[0]);k=len(r)
            verts=[p for ring in r for p in ring]
            faces=[tuple(reversed(range(n))),tuple(range(n*(k-1),k*n))]
            for j in range(k-1):
                for i in range(n):
                    a=n*j+i;b=n*j+(i+1)%n
                    faces.append((a,b,b+n,a+n))
            self.add(mat,verts,faces,smooth)
        def box(self,mat,x,y,z,w,d,h,top=1.):
            self.rings(mat,[[(x+sx*.5*w*t,y+sy*.5*d*t,zz) for sx,sy in ((-1,-1),(1,-1),(1,1),(-1,1))] for t,zz in ((1,z-h*.5),(top,z+h*.5))],False)
        def oval(self,mat,p,r,n=14,k=10,rot=0):
            x,y,z=p;a,b,c=r;C=cos(rot);S=sin(rot);rings=[]
            for j in range(k+1):
                el=(j/k-.5)*(pi-.01)
                ring=[]
                for i in range(n):
                    u=a*cos(el)*cos(i*tau/n);v=b*cos(el)*sin(i*tau/n)
                    ring.append((x+C*u-S*v,y+C*v+S*u,z+c*sin(el)))
                rings.append(ring)
            self.rings(mat,rings)
        def pipe(self,mat,profile,n=20,axis=(1,0,0),smooth=True):
            rings=[]
            for i,p in enumerate(profile):
                a,b=profile[max(i-1,0)],profile[min(i+1,len(profile)-1)]
                u=(V(b[:3])-V(a[:3])).normalized()
                e=V(axis);e=(e-u*u.dot(e)).normalized();f=u.cross(e)
                r=p[3];d=p[4] if len(p)>4 else r
                ring=[tuple(V(p[:3])+e*(r*cos(j*tau/n))+f*(d*sin(j*tau/n))) for j in range(n)]
                rings.append(ring)
            self.rings(mat,rings,smooth)
        def relief(self,mat,pts,d=.06):
            p=list(pts)
            if sum(x*p[(i+1)%len(p)][2]-z*p[(i+1)%len(p)][0] for i,(x,y,z) in enumerate(p))<0:p=p[::-1]
            n=len(p);r=[(x,y+d,z) for x,y,z in p]
            f=[tuple(range(n)),tuple(reversed(range(n,2*n)))]
            for i in range(n):j=(i+1)%n;f.append((i,i+n,j+n,j))
            self.add(mat,p+r,f)
        def finish(self,bevel=0):
            m=bpy.data.meshes.new(self.name);m.from_pydata(self.v,[],self.f);m.update()
            for mat in self.m:m.materials.append(mat)
            m.polygons.foreach_set('material_index',self.index);m.polygons.foreach_set('use_smooth',self.sm)
            o=bpy.data.objects.new('三馆前 | '+self.name,m);bpy.context.collection.objects.link(o)
            if bevel:
                b=o.modifiers.new('小圆角','BEVEL');b.width=bevel;b.segments=2;b.limit_method='ANGLE';b.angle_limit=.51
            result.append(o)
    # Six treads, a shallow sloped socle, then rose granite coursing.
    steps=Mesh('石阶与红色花岗岩基座')
    for i in range(6):
        w=11.30-.64*i
        steps.box(grey,0,0,.15*i+.057,w,w,.116)
        steps.box(edge,0,0,.15*i+.131,w+.038,w+.038,.038)
    for j in range(1,9):
        for s in (-1,1):
            u=-4.05+.90*j
            steps.box(grey,u,s*2.93,.901,.011,2.23,.004)
            steps.box(grey,s*2.93,u,.901,2.23,.011,.004)
    steps.box(rose[2],0,0,1.044,3.75,3.75,.288)
    steps.box(rose[1],0,0,1.25,3.75,3.75,.13,.84)
    steps.box(joint,0,0,3.005,2.859,2.859,3.37)
    steps.box(rose[1],0,0,1.551,3.1,3.1,.48)
    for i,(z,h) in enumerate(((1.79,.715),(2.505,.729),(3.234,.727),(3.961,.732))):
        for j in range(3):
            for s in (-1,1):
                steps.box(rng.choice(rose),(j-1)*.975,s*1.446,z+.5*h,.969,.034,h-.007)
                steps.box(rng.choice(rose),s*1.448,(j-1)*.949,z+.5*h,.038,.943,h-.007)
    steps.box(rose[2],0,-1.488,2.866,2.175,.086,2.155)
    steps.box(rose[3],0,-1.55,2.866,2.048,.067,2.015)
    steps.box(warm,0,0,4.932,2.235,2.215,.469)
    steps.finish(.009)
    body=Mesh('纪念雕塑 · 石刻像身')
    detail=Mesh('纪念雕塑 · 衣领与衣褶')
    # Coordinates below are relative to the bottom face of the statue.
    def p(x,y,z,r,*d):return (x,y,z+5.16,r,*d)
    def ell(m,x,y,z,a,b,c,n=16,k=10,rot=0):body.oval(m,(x,y,5.16+z),(a,b,c),n,k,rot)
    for s in (-1,1):
        x=.505*s;yy=.105*s
        # Shoes and trouser cuffs
        ell(warm,x,-.125+yy,.089,.382,.77,.105,22,8,s*.13)
        ell(white,x,-.115+yy,.18,.368,.738,.218,22,11,s*.13)
        body.pipe(white,[p(x,yy,.13,.366,.41),p(x,yy,.26,.42,.465),p(x,yy,.39,.414,.454),p(x,yy,.92,.402,.465),p(x*.95,yy,1.6,.478,.52)])
        body.pipe(warm,[p(x,yy-.423,.29,.032),p(x,yy-.451,.65,.022),p(x,yy-.465,1.37,.022)],8)
    # The overcoat flares and trails behind in a series of shallow broad folds.
    outline=[(1.05,1.285,.324,1.07),(1.13,1.285,.32,1.069),(1.55,1.244,.282,1.036),(2.48,1.139,.203,.963),(3.05,1.057,.141,.925),(3.94,.941,.068,.807),(4.38,.926,.062,.787),(4.8,.93,.083,.787),(5.32,1.01,.126,.783),(5.84,1.094,.159,.744),(5.94,1.087,.155,.721),(6.025,.968,.156,.676),(6.15,.647,.182,.521),(6.195,.38,.199,.395)]
    def coat_row(t,w,cy,d):
        ring=[]
        for j in range(80):
            a=j*tau/80
            u,v=sin(a),-cos(a)
            amt=min(1,max(0,(4.84-t)*.28))
            f=1.+amt*(.021*sin(8*a+.24*t)+.024*sin(5*a+.4)+.015*sin(12*a-.23*t))
            x=w*u*f;y=cy+d*v*f
            z=t+5.16
            if t<1.75:z+=.092*(v+.55)+.032*sin(3*a)+.037*cos(5*a)
            ring.append((x,y,z))
        return ring
    body.rings(white,[coat_row(*row) for row in outline])
    def seam(x,z,offset=0):
        lo=max(i for i,p1 in enumerate(outline[:-1]) if z>=p1[0])
        a=outline[lo];b=outline[lo+1];t=(z-a[0])/(b[0]-a[0])
        w,y,d=[u+(v-u)*t for u,v in zip(a[1:],b[1:])]
        a=math.asin(min(.999,max(-.999,x/w)))
        amt=min(1,max(0,(4.84-z)*.28))
        f=1.+amt*(.021*sin(8*a+.24*z)+.024*sin(5*a+.4)+.015*sin(12*a-.23*z))
        return y-d*sqrt(max(.008,f*f-(x/w)**2))-offset
    for z in (4.53,5.05,5.55):
        for x in (-.322,.322):
            y=seam(x,z,.023)
            ell(warm,x,y,z,.079,.054,.079)
            ell(white,x,y-.036,z,.061,.026,.062)
    body.pipe(warm,[p(x,seam(x,z,.01),z,.027) for x,z in ((-.446,1.067),(-.451,1.72),(-.43,2.5),(-.408,3.09),(-.4,3.88),(-.398,4.51),(-.4,5.15),(-.416,5.69))],10)
    def flap(seq,dep=.043):
        detail.relief(white,[(x,seam(x,z,dep),z+5.16) for x,z in seq],dep+.055)
    flap([(-.48,5.64),(-.34,5.78),(.238,6.065),(.59,5.97),(.48,5.704),(.176,5.72)],.089)
    flap([(-.52,5.89),(-.52,5.99),(-.192,6.127),(-.032,6.001),(-.39,5.857)],.064)
    for s in (-1,1):
        flap([(s*.554,4.36),(s*.907,4.23),(s*.905,3.958),(s*.52,4.083)],.078)
        ell(white,s*.169,-.304,6.167,.202,.154,.105,14,9,s*.23)
    # Raised right sleeve, hand and fingers.
    body.pipe(white,[p(-.81,.185,5.70,.39,.412),p(-.98,.082,5.669,.442,.446),p(-1.092,-.15,5.618,.444,.452),p(-1.175,-.68,5.649,.367,.393),p(-1.223,-1.094,5.756,.375,.354),p(-1.219,-1.24,5.789,.366,.338),p(-1.182,-1.67,5.94,.321,.322),p(-1.157,-2.094,6.069,.336,.36),p(-1.165,-2.18,6.095,.343,.369)],28)
    body.pipe(warm,[p(-1.166,-2.172,6.092,.335,.35),p(-1.155,-2.222,6.111,.322,.341)],24)
    body.pipe(white,[p(-1.16,-2.153,6.125,.214,.173),p(-1.141,-2.307,6.231,.171,.148),p(-1.102,-2.436,6.363,.21,.123),p(-1.094,-2.529,6.547,.198,.10),p(-1.087,-2.535,6.612,.171,.091)],24)
    for j in range(4):
        x=-1.236+j*.094;dz=(.217,.303,.331,.289)[j]
        body.pipe(white,[p(x,-2.494,6.52,.059,.078),p(x,-2.556,6.62,.054,.062),p(x+.012,-2.61,6.62+dz*.65,.05,.056),p(x+.026,-2.625,6.62+dz,.042,.045),p(x+.026,-2.626,6.647+dz,.024,.024)],11)
    body.pipe(white,[p(-.996,-2.438,6.331,.12,.085),p(-.866,-2.508,6.408,.094,.09),p(-.822,-2.532,6.515,.075,.077),p(-.773,-2.562,6.59,.061,.064),p(-.756,-2.568,6.618,.036,.036)],14)
    # Left arm and cap
    body.pipe(white,[p(.962,.165,5.92,.215,.259),p(1.003,.147,5.79,.309,.368),p(1.03,.133,5.43,.355,.363),p(1.095,.065,4.812,.314,.32),p(1.107,.055,4.59,.304,.339),p(1.145,-.069,4.29,.278,.285),p(1.177,-.231,3.69,.292,.302),p(1.176,-.244,3.58,.301,.313)],24)
    body.pipe(warm,[p(1.18,-.253,3.61,.302,.312),p(1.179,-.26,3.554,.294,.3)],24)
    ell(white,1.15,-.257,3.353,.213,.21,.32)
    ell(warm,1.168,-.346,3.074,.162,.42,.438,20,14,.03)
    ell(white,1.251,-.383,3.047,.142,.424,.416,20,14,.03)
    ell(white,1.136,-.673,2.964,.12,.198,.211,15,10,.1)
    for j in range(4):ell(white,1.237,-.443+j*.097,3.281,.112,.063,.144)
    # Neck and the sculpted head. Relief fields describe eye sockets, cheeks,
    # nose, lips and jaw directly in the stone surface.
    ell(warm,0,.18,6.263,.332,.377,.38,24,14)
    sections=[(6.173,.11,.007,.115),(6.206,.246,.042,.287),(6.29,.315,.076,.351),(6.42,.344,.112,.384),(6.54,.363,.136,.415),(6.62,.372,.152,.428),(6.72,.374,.178,.428),(6.83,.37,.204,.413),(6.916,.33,.22,.369),(7.006,.247,.219,.29),(7.055,.163,.228,.217),(7.086,.077,.226,.097),(7.099,.003,.226,.003)]
    def g(x,z,sx,sz):return exp(-(x/sx)**2-(z/sz)**2)
    def face_row(z):
        i=max(i for i,row in enumerate(sections[:-1]) if row[0]<=z)
        a,b=sections[i],sections[i+1]
        t=(z-a[0])/(b[0]-a[0]);w,y,d=[u+(v-u)*t for u,v in zip(a[1:],b[1:])]
        ring=[]
        for j in range(72):
            a=tau*j/72
            x=w*sin(a);yy=y-d*cos(a);q=abs(x)
            if cos(a)>.15:
                dr=.034*g(q-.183,z-6.484,.124,.084)-.042*g(q-.147,z-6.591,.083,.045)+.034*g(q-.151,z-6.652,.112,.038)
                dr+=.079*g(x,z-6.54,.058,.134)+.084*g(x,z-6.449,.084,.047)+.034*g(q-.066,z-6.438,.047,.037)
                dr+=.037*g(x,z-6.363,.146,.021)+.03*g(x,z-6.318,.117,.029)-.013*g(x,z-6.338,.144,.008)
                dr+=.041*g(x,z-6.25,.132,.075)-.014*g(q-.132,z-6.36,.039,.059)
                yy-=dr*cos(a)**.6
            ring.append((x,yy,5.16+z))
        return ring
    body.rings(white,[face_row(6.173+.926*i/67) for i in range(68)])
    for s in (-1,1):
        ell(white,s*.341,.155,6.456,.065,.112,.146,18,12)
        ell(warm,s*.38,.156,6.456,.035,.062,.096)
        ell(white,s*.399,.162,6.434,.022,.039,.055)
        ell(warm,s*.146,-.224,6.59,.07,.023,.024,14,8)
        ell(warm,s*.293,.253,6.804,.13,.256,.201,22,12,s*.1)
        for j in range(6):
            a=j/5
            body.pipe(white,[p(s*(.24+.11*a),.007+.038*a,6.883-.19*a,.025),p(s*(.296+.107*a),.108+.015*a,6.963-.19*a,.032),p(s*(.315+.078*a),.284,6.981-.19*a,.038),p(s*(.266+.09*a),.408,6.922-.19*a,.036)],10)
    ell(warm,0,.378,6.749,.346,.251,.313,24,14)
    body.finish()
    detail.finish(.009)
    return result
