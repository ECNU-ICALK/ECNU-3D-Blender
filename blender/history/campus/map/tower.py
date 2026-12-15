"""华东师范大学理科大楼单座塔楼，局部 X 轴沿长边，单位米。
轮廓参照 OpenStreetMap 375232310、375232312、375232314。
外观参照 https://english.ecnu.edu.cn/images/campus/xiaoyuanjingse11.JPG 。
"""
import bpy,random,math
from mathutils import Vector

def build_tower():
    rng=random.Random(1989)
    objs=[]
    def material(name,rgb,r=.65,metal=0.):
        m=bpy.data.materials.new('理科大楼 · '+name)
        m.use_nodes=True
        rgb=tuple((int(rgb[k:k+2],16)/255.)**2.2 for k in (0,2,4))+(1.,)
        m.diffuse_color=rgb
        p=m.node_tree.nodes.get('Principled BSDF')
        p.inputs['Base Color'].default_value=rgb;p.inputs['Metallic'].default_value=metal
        p.inputs['Roughness'].default_value=r
        return m
    buff=material('浅驼色饰面','D6C6AB',.65)
    trim=material('挑檐腰线','E6D9C4',.6)
    neutral=material('水泥板底','80796C',.78)
    light=material('压顶','DED3BC')
    dark=material('窗间墙','9C917F')
    metal=material('深灰铝合金','383B40',.33,.46)
    frame=material('铝窗框','6B6D6D',.3,.5)
    steel=material('钢扶手','ACB0AE',.34,.63)
    roof=material('屋面','90908B',.83)
    curtain=material('深灰幕墙','26303E',.19,.5)
    tint=[material('玻璃 %d'%(i+1),col,.16+.032*i,.45) for i,col in enumerate(('243644','35414B','54606A','47545B','676A6C','8A8984','AFA796'))]
    shade=material('窗帘','B1A791',.88)
    shadow=material('通风口','262828',.63)
    polymer=material('空调机组','BBB8AC',.62,.12)
    class Group:
        def __init__(self,title):
            self.title=title
            self.vertices=[];self.faces=[];self.indices=[];self.materials=[]
        def add(self,m,v,f):
            if m not in self.materials:self.materials.append(m)
            i=len(self.vertices);self.vertices.extend(v);index=self.materials.index(m)
            for face in f:self.faces.append(tuple(i+j for j in face));self.indices.append(index)
        def box(self,m,x,y,z,w,d,h):
            w,d,h=w*.5,d*.5,h*.5
            vertices=[(x+sx*w,y+sy*d,z+sz*h) for sz in (-1,1) for sx,sy in ((-1,-1),(1,-1),(1,1),(-1,1))]
            self.add(m,vertices,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
        def panel(self,m,side,s,u,v,z,w,d,h):
            if side==0:self.box(m,u,s*v,z,w,d,h)
            else:self.box(m,s*v,u,z,d,w,h)
        def glass(self,m,side,s,u,v,z,w,h):
            vert=[(u+a*w*.5,v*s,z+b*h*.5) if not side else (v*s,u+a*w*.5,z+b*h*.5) for a,b in ((-1,-1),(1,-1),(1,1),(-1,1))]
            self.add(m,vert,[(0,1,2,3) if (s==-1 and side==0) or (s==1 and side==1) else (3,2,1,0)])
        def wrap(self,m,z,dz,shrink=0):
            a,b=14.9-shrink,12.55-shrink;c,e=16.85-shrink,9.7-shrink
            plan=[(-a,-b),(a,-b),(a,-e),(c,-e),(c,e),(a,e),(a,b),(-a,b),(-a,e),(-c,e),(-c,-e),(-a,-e)]
            n=len(plan);vert=[(x,y,zz) for zz in (z,z+dz) for x,y in plan]
            self.add(m,vert,[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)])
        def rod(self,m,a,b,r,n=10):
            a,b=Vector(a),Vector(b);u=(b-a).normalized();v=u.orthogonal().normalized()*r;w=u.cross(v)
            vert=[tuple(o+v*math.cos(i*2*math.pi/n)+w*math.sin(i*2*math.pi/n)) for o in (a,b) for i in range(n)]
            faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
            self.add(m,vert,faces)
        def flush(self,bevel=0):
            me=bpy.data.meshes.new('理科大楼 · '+self.title);me.from_pydata(self.vertices,[],self.faces);me.update()
            for m in self.materials:me.materials.append(m)
            me.polygons.foreach_set('material_index',self.indices)
            o=bpy.data.objects.new('理科大楼 | '+self.title,me)
            bpy.context.collection.objects.link(o)
            if bevel:
                mod=o.modifiers.new('倒角','BEVEL');mod.width=bevel;mod.segments=2;mod.angle_limit=.35;mod.limit_method='ANGLE'
            objs.append(o)
    shell=Group('主体结构与水平线脚')
    windows=Group('铝窗与玻璃')
    mezz=Group('顶层玻璃幕墙')
    mechanical=Group('机房与屋面设施')
    # A sheltered ground floor behind concrete piers.
    shell.box(neutral,0,0,1.51,27.7,20.8,3.02)
    for side,D,L,count in ((0,11.75,28.4,8),(1,16.06,18.,5)):
        for s in (-1,1):
            for i in range(count+1):
                u=-L/2+i*L/count
                shell.panel(buff,side,s,u,D,1.5,.49,.64,3.)
                if i<count:
                    windows.panel(curtain,side,s,u+.5*L/count,D-.42,1.48,L/count,.07,2.71)
                    windows.panel(frame,side,s,u+.5*L/count,D-.37,1.48,.055,.075,2.71)
            windows.panel(frame,side,s,0,D-.37,2.27,L,.065,.08)
    # Typical floors, moulded continuous spandrels and projecting ledges.
    for i in range(1,18):
        z=i*3.
        shell.wrap(neutral,z-.61,.14,.32)
        shell.wrap(buff,z-.47,.83,.30)
        shell.wrap(dark,z+.36,.086,.30)
        shell.wrap(buff,z+.446,.317,.30)
        shell.wrap(trim,z+.763,.147)
        shell.wrap(neutral,z+.702,.061,.021)
        shell.wrap(light,z-.705,.105,.012)
        shell.wrap(neutral,z-.74,.035,.028)
        shell.wrap(buff,z-.60,.135,.165)
        shell.wrap(dark,z+.91,1.385,.43)
        for side,D,L,n,per in ((0,12.55,29.8,8,4),(1,16.85,19.4,5,4)):
            edge=.95 if not side else .83
            span=L-2*edge
            for s in (-1,1):
                for d in (-1,1):
                    shell.panel(buff,side,s,d*(L*.5-edge*.5-.27),D-.39,z+1.6025,edge-.035,.278,1.4)
                for group in range(n):
                    u0=-span*.5+span/n*group
                    lightness=rng.choices([0,1,2,3,4,5],[.18,.28,.23,.13,.12,.06])[0]
                    gap=.13 if group%2 else .23
                    shade_amt=rng.choice([0,0,0,0,0,0,0,.27,.42,.83])
                    wu=span/n
                    for k in range(per):
                        u=u0+wu*(k+.5)/per
                        color=tint[max(0,min(6,lightness+rng.choice([-1,0,0,0,0,1])))]
                        windows.glass(color,side,s,u,D-.354,z+1.6,wu/per+.003,1.389)
                        if k and rng.random()<.065:
                            windows.glass(shadow,side,s,u,D-.346,z+1.436,wu/per-.045,.977)
                        if shade_amt:
                            windows.glass(shade,side,s,u,D-.347,z+2.273-shade_amt*.5,wu/per-.036,shade_amt)
                        if k:
                            windows.panel(frame,side,s,u-wu/per*.5,D-.313,z+1.604,.039,.091,1.38)
                    windows.panel(dark,side,s,u0,D-.257,z+1.603,gap,.246,1.385)
                    if group in (0,n-1):
                        windows.panel(buff,side,s,u0+wu*.5,D-.265,z+1.604,.125,.24,1.38)
                for zz in (z+.945,z+2.24):
                    windows.panel(metal,side,s,0,D-.31,zz,span,.104,.068)
                windows.panel(frame,side,s,0,D-.305,z+1.983,span,.086,.043)
                # The short returns on both ends are integral to the stepped outline.
                if side==1:
                    for k in (-1,1):
                        shell.panel(buff,side,s,k*10.89,14.47,z+1.607,2.46,.78,1.40)
                        shell.panel(buff,0,k,s*15.56,9.36,z+1.607,1.96,.54,1.407)
    shell.wrap(light,53.295,.14)
    shell.wrap(buff,53.435,.56,.135)
    shell.wrap(roof,53.995,.025,.15)
    # Continuous dark glass ribbon and a raised perimeter coping.
    mezz.box(buff,0,0,54.27,31.85,19.4,.50)
    mezz.box(curtain,0,0,55.533,31.5,19.08,2.06)
    mezz.box(buff,0,0,57.336,31.84,19.4,1.558)
    mezz.box(trim,0,0,58.12,31.91,19.5,.095)
    mezz.box(roof,0,0,58.185,31.46,19.05,.08)
    for side,D,L,n in ((0,9.61,31.6,8),(1,15.78,19.21,5)):
        for s in (-1,1):
            for i in range(n+1):
                u=-L*.5+i*L/n
                mezz.panel(light,side,s,u,D,55.54,.128,.206,2.06)
                if i<n:
                    for j in (1,2,3):
                        mezz.panel(metal,side,s,u+L/n*j/4,D-.016,55.54,.046,.066,2.061)
            mezz.panel(light,side,s,0,D+.05,58.36,L+.26,.14,.39)
            mezz.panel(trim,side,s,0,D+.05,58.56,L+.32,.195,.066)
    # Top service enclosures have a narrow, continuous window slot on each elevation.
    mechanical.box(curtain,0,0,60.96,14.48,7.95,5.56)
    mechanical.box(buff,0,0,58.97,15.22,8.46,1.5)
    mechanical.box(buff,0,0,63.45,15.22,8.46,1.10)
    for x in (-1,1):
        for y in (-1,1):
            mechanical.box(buff,x*4.012,y*2.325,61.32,7.2,3.838,3.35)
    mechanical.box(trim,0,0,64.015,15.39,8.61,.093)
    mechanical.box(roof,0,0,64.064,15.,8.18,.035)
    for x in (-1,1):
        for y in (-1,1):
            px,py=x*6.82,y*3.72
            mechanical.rod(steel,(px,py,58.19),(px,py,64.48),.048)
            if x==y:mechanical.rod(frame,(px,py,64.40),(px,py,67.16),.023)
        for y in (-4.,4.):
            mechanical.box(steel,x*11.55,y,58.28,3.9,2.,.17)
            for k in range(3):
                x1=x*11.55+(k-1)*1.22
                mechanical.box(polymer,x1,y,58.82,1.15,1.62,.936)
                mechanical.rod(metal,(x1,y,59.28),(x1,y,59.32),.44,16)
                mechanical.rod(frame,(x1,y,59.32),(x1,y,59.342),.125,14)
                for j in range(-2,3):
                    mechanical.box(steel,x1+j*.151,y,59.338,.025,.83,.015)
                mechanical.box(metal,x1,y+(.817 if y>0 else -.817),58.82,1.04,.02,.72)
                for h in range(5):
                    mechanical.box(steel,x1,y+(.833 if y>0 else -.833),58.55+h*.137,1.05,.026,.026)
        mechanical.rod(neutral,(x*8.,-5.1,58.35),(x*11.55,-5.1,58.35),.104)
        mechanical.rod(neutral,(x*11.55,-5.1,58.35),(x*11.55,5.1,58.35),.104)
    mechanical.box(light,.6,0,64.37,1.28,1.18,.61)
    mechanical.rod(steel,(.6,0,64.61),(.6,0,65.63),.047)
    shell.flush(.022);windows.flush();mezz.flush(.016);mechanical.flush()
    return objs
