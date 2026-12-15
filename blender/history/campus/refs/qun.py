"""群贤堂 · ECNU Zhongbei. Coordinates in metres, local lawn faces -Y.
Mass plan from OpenStreetMap way 113655498, photo interpretation from
https://www.ecnu.edu.cn/images/qunxiantang.jpg and https://70.ecnu.edu.cn/styx.htm
Rear elevation, rooftop installations and vertical measurements are approximations.
"""
def build_qun(font_path=None):
    import bpy, math, random
    from math import sin,cos,pi
    from mathutils import Vector
    rng=random.Random(1930)
    objs=[]
    def mat(name, rgb, rough=.66, metal=0, ior=1.45):
        c=tuple((int(rgb[k:k+2],16)/255)**2.2 for k in (0,2,4))+(1.,)
        m=bpy.data.materials.new('文史楼 · '+name)
        m.use_nodes=True
        m.diffuse_color=c
        bs=m.node_tree.nodes.get('Principled BSDF')
        bs.inputs['Base Color'].default_value=c
        bs.inputs['Roughness'].default_value=rough
        bs.inputs['Metallic'].default_value=metal
        bs.inputs['IOR'].default_value=ior
        return m
    wall=mat('石粉外墙','e5e4dd',.8)
    trim=mat('象牙白线脚','f3f0e9',.65)
    stone=mat('勒脚与台阶','b0aaa1',.83)
    roof=mat('水泥屋面','989690',.9)
    joint=mat('屋面嵌缝','726f6a',.88)
    window=mat('深色钢窗','2c3336',.41,.32)
    glass=[mat('玻璃 %02d'%i,g,.15+.025*i,.28,1.64) for i,g in enumerate(('24343d','36474c','202c35','303942','524e44','445153'))]
    door=mat('漆木','6c3a22',.43)
    plaque=mat('匾额','97502b',.51)
    gold=mat('铜件','bc9156',.37,.58)
    ink=mat('墨字','241610',.58)
    iron=mat('屋面机电','acaea8',.52,.21)
    beige=mat('窗帘','ad9474',.9)
    groups={}
    def emit(name,m,p,f,smooth=False):
        v,faces,mats,mi,shading=groups.setdefault(name,([],[],[],[],[]))
        n=len(v)
        v.extend(p)
        if m not in mats:mats.append(m)
        idx=mats.index(m)
        for face in f:
            faces.append(tuple(a+n for a in face));mi.append(idx);shading.append(smooth)
    cube_faces=((0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7))
    def box(m,x,y,z,w,d,h,name='主体',side=False):
        if side:w,d=d,w
        verts=[(x+i*w/2,y+j*d/2,z+k*h/2) for k in (-1,1) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))]
        emit(name,m,verts,cube_faces)
    def lathe(m,x,y,profile,n=16,name='门廊 · 四柱'):
        verts=[(x+r*cos(i*2*pi/n),y+r*sin(i*2*pi/n),z) for z,r in profile for i in range(n)]
        fs=[(i+j*n,(i+1)%n+j*n,(i+1)%n+(j+1)*n,i+(j+1)*n) for j in range(len(profile)-1) for i in range(n)]
        emit(name,m,verts,fs,True)
        emit(name,m,verts[:n]+verts[-n:],[tuple(reversed(range(n))),tuple(range(n,2*n))])
    def tube(m,points,r,name,n=7):
        verts=[]
        for j,p in enumerate(points):
            t=(Vector(points[min(len(points)-1,j+1)])-Vector(points[max(0,j-1)])).normalized()
            u=Vector((0,1,0));v=t.cross(u)
            for i in range(n):
                a=2*pi*i/n
                verts.append(tuple(Vector(p)+r*(u*cos(a)+v*sin(a))))
        emit(name,m,verts,[(i+j*n,(i+1)%n+j*n,(i+1)%n+(j+1)*n,i+(j+1)*n) for j in range(len(points)-1) for i in range(n)],True)
    # The support volumes stop behind the reveal so all window sills have real depth.
    box(wall,0,2.475,6.47,60.78,16.38,12.94)
    for s in (-1,1):box(wall,s*25.2,-7.45,6.47,10.38,3.78,12.94)
    facade='立面与窗洞'
    corn='檐口与齿饰'
    mid='门廊 · 额枋'
    frames='钢窗及玻璃'
    parapet='屋面 · 瓶式栏杆'
    def face(x,y,tx,ty,W,N,front=False,blank=False):
        def pt(a,b):
            return x+a*tx+b*ty,y+a*ty-b*tx
        def B(m,a,b,z,w,d,h,name=facade):
            bx,by=pt(a,b)
            box(m,bx,by,z,w,d,h,name,ty!=0)
        pitch=W/N
        half=W/2
        B(stone,0,-.074,.24,W,.278,.48)
        B(trim,0,-.069,.513,W,.27,.065)
        for j in range(N):
            a=(j-(N-1)/2)*pitch
            entry=front and abs(a)<4
            if blank:
                B(wall,a,-.11,6.74,pitch,.22,12.44)
                continue
            ww=1.73 if not front else 1.76
            # Full wall piers, flat pilasters and the returns of the openings.
            for sign in (-1,1):
                B(wall,a+sign*(pitch+ww)*.25,-.11,6.74,(pitch-ww)*.5,.22,12.44)
            for k,(bot,top,beg,end) in enumerate(((1.65,4.08,.52,4.91),(5.66,8.09,4.91,8.97),(9.68,12.11,8.97,12.96))):
                isdoor=entry and k==0
                if isdoor:bot,top=.54,3.63
                wd=ww-.07
                z=(top+bot)*.5
                ht=top-bot
                if bot>beg:B(wall,a,-.11,(bot+beg)/2,ww,.22,bot-beg)
                B(wall,a,-.11,(top+end)/2,ww,.22,end-top)
                if not isdoor:
                    B(trim,a,-.037,bot-.025,ww+.11,.194,.071)
                    B(wall,a,-.032,bot-.092,ww+.077,.131,.066)
                # Recessed glass with varied tints and casement hardware.
                B(glass[rng.randrange(6) if not isdoor else 2],a,-.153,z,ww,.046,ht,frames)
                frame=door if isdoor else window
                for shift in (-wd/2,0,wd/2):
                    B(frame,a+shift,-.102,z,.069 if not isdoor else .099,.09,ht,frames)
                for hz in (bot+.034,bot+ht*(.8 if isdoor else .605),top-.034):
                    B(frame,a,-.096,hz,ww,.084,.068 if not isdoor else .138,frames)
                if isdoor:
                    for s in (-1,1):
                        B(trim,a+s*(ww/2+.055),.04,z+.03,.11,.119,ht+.109,'门廊 · 大门')
                        B(door,a+s*wd/4,-.046,bot+.124,wd/2,.075,.25,'门廊 · 大门')
                        for r in (-1,1):
                            B(door,a+s*wd/4+r*.265,-.065,bot+1.325,.031,.097,2.24,'门廊 · 大门')
                        B(gold,a+s*.103,-.011,1.665,.03,.067,.51,'门廊 · 大门')
                    B(trim,a,.046,top+.087,ww+.28,.143,.166,'门廊 · 大门')
                elif front and rng.random()<.64:
                    for s in (-1,1):
                        B(beige,a+s*(ww/2-.187),-.129,z,.205,.008,ht-.128,frames)
                    for s in (-1,1):
                        B(trim,a+s*(ww/2+.034),.008,z,.051,.046,ht+.06)
            # Roof rail alternating with solid rectangular piers.
            if front and abs(a)<4:
                B(wall,a,-.121,13.584,pitch,.314,.967,parapet)
            else:
                for s in (-1,1):
                    B(wall,a+s*pitch*.385,-.107,13.593,pitch*.23,.266,.928,parapet)
                count=8 if front else 6
                for k in range(count):
                    u=a+pitch*.54*((k+.5)/count-.5)
                    bx,by=pt(u,-.096)
                    lathe(trim,bx,by,[(13.29,.069),(13.36,.074),(13.42,.047),(13.67,.038),(13.75,.051),(13.79,.036),(13.935,.049),(13.973,.068)],9,parapet)
        if blank:B(wall,0,-.13,13.553,W,.27,1.04,parapet)
        # White plaster ashlar pilasters, with paired cornice strips.
        for j in range(N+1):
            a=-half+pitch*j
            edge= j==0 or j==N
            w=.92 if not edge else .53
            if edge:a+=w*.5 if j==0 else -w*.5
            for z,h,d in ((4.245,7.4,.117),(11.017,3.313,.111),(13.55,1.02,.148)):
                B(wall,a,.034,z,w,d,h)
            for z,w1,h,d in ((.639,.16,.17,.17),(7.941,.09,.121,.146),(8.051,.201,.09,.184),(12.65,.11,.096,.161),(14.035,.095,.086,.211)):
                B(trim,a,.044,z,w+w1,d,h)
        for z,h,p in ((8.149,.094,.115),(8.254,.081,.16),(8.686,.76,.123),(8.479,.062,.177),(8.845,.086,.175),(9.053,.077,.205),(9.125,.059,.271),(9.206,.109,.316),(9.293,.063,.38),(12.692,.101,.174),(12.794,.081,.246),(12.875,.09,.32),(12.966,.108,.354),(13.16,.291,.04),(13.305,.046,.123),(14.019,.117,.08),(14.096,.057,.143)):
            if ty:
                p-=.003
                B(trim if h<.19 else wall,0,(p-.264)*.5,z,W+2*p-.005,p+.264,h-.003,corn)
            else:
                B(trim if h<.19 else wall,0,(p-.264)*.5,z,W+2*p,p+.264,h,corn)
        n=round(W/.151)
        for i in range(n):
            B(trim,((i+.5)/n-.5)*W,.163,8.968,.086,.119,.123,corn)
    face(0,-5.925,1,0,39.6,11,True)
    face(0,10.875,-1,0,61.2,17)
    for s in (-1,1):
        face(25.2*s,-9.55,1,0,10.8,3)
        face(30.6*s,.6625,0,s,20.425,6)
        face(19.8*s,-7.7375,0,-s,3.625,1,blank=True)
        for dx in (6.25,12.99,19.20):
            x=s*dx
            lathe(wall,x,-6.064,[(.15,.063),(12.9,.063)],10,'落水管')
            for k in range(6):
                z=1.09+2.24*k
                lathe(iron,x,-6.064,[(z,.079),(z+.052,.079)],10,'落水管')
    # Ionic colonnade, base mouldings, capital bolsters and hand-built volutes.
    for i in (-1.5,-.5,.5,1.5):
        x,y=i*3.41,-10.06
        box(stone,x,y,.609,1.166,1.166,.137,'门廊 · 四柱')
        lathe(trim,x,y,[(.676,.558),(.734,.561),(.761,.518),(.789,.494),(.811,.489),(.844,.507),(.89,.505),(.93,.451),(.966,.444),(1.,.431),(2.97,.432),(5.67,.413),(7.635,.385),(7.66,.424),(7.706,.425),(7.72,.397),(7.78,.414),(7.823,.46),(7.88,.491),(7.957,.502)],36)
        box(trim,x,y,8.012,1.161,1.042,.169,'门廊 · 四柱')
        box(trim,x,y,8.124,1.286,1.124,.072,'门廊 · 四柱')
        for u in range(-4,5):
            lathe(trim,x+.078*u,y-.438,[(7.807,.024),(7.86,.043),(7.924,.041),(7.962,.023)],10,'门廊 · 柱头')
        for s in (-1,1):
            cx=x+.467*s
            vs=[(cx+.203*cos(k*2*pi/22),yy,7.835+.207*sin(k*2*pi/22)) for yy in (y-.547,y+.547) for k in range(22)]
            emit('门廊 · 柱头',trim,vs,[(k,k+22,22+(k+1)%22,(k+1)%22) for k in range(22)]+[tuple(range(22)),tuple(reversed(range(22,44)))])
            for sy in (-1,1):
                path=[]
                for k in range(49):
                    a=pi/2-k*.253
                    r=.215-k*.004
                    path.append((cx+s*r*cos(a),y+sy*.558,7.835+r*sin(a)))
                tube(trim,path,.022,'门廊 · 柱头')
    box(wall,0,-8.357,8.879,12.171,5.102,1.452,mid)
    for z,h,o in ((8.165,.071,.057),(8.335,.062,.094),(8.443,.068,.13),(8.671,.076,.081),(9.145,.085,.087),(9.362,.073,.139),(9.428,.051,.205),(9.517,.128,.259),(9.601,.057,.312),(9.657,.062,.36)):
        box(trim,0,-8.359,z,12.17+2*o,5.10+2*o,h,mid)
    for i in range(88):box(trim,(i-43.5)*.139,-11.05,9.248,.082,.151,.139,mid)
    for s in (-1,1):
        for i in range(36):box(trim,s*6.193,-10.931+i*.139,9.248,.151,.082,.139,mid)
    for u in (-1,0,1):
        lathe(gold,3.41*u,-9.655,[(7.91,.145),(7.954,.2),(7.992,.22),(8.058,.104),(8.165,.074)],20,mid)
    for k in range(4):
        box(stone,0,-8.591-.155*(3-k),.0675+k*.135,12.64+(3-k)*.497,5.63+(3-k)*.343,.135,'门廊 · 石阶')
    box(plaque,0,-6.017,4.568,2.622,.146,.948,'门廊 · 大门')
    for s in (-1,1):
        box(door,0,-6.096,4.568+s*.441,2.608,.044,.036,'门廊 · 大门')
        box(door,s*1.285,-6.096,4.568,.036,.044,.915,'门廊 · 大门')
        box(gold,s*1.476,-6.034,2.647,.234,.082,.432,'门廊 · 大门')
    # Flat roof, expansion joints, parapet coping, service core and condensers.
    top='平屋面与设备'
    box(roof,0,2.475,12.964,60.86,16.464,.109,top)
    for s in (-1,1):box(roof,s*25.2,-7.449,12.963,10.45,3.8,.11,top)
    for k in range(-7,8):
        box(joint,k*3.96,2.475,13.024,.026,16.317,.018,top)
    for k in range(-1,3):box(joint,0,1.03+3.81*k,13.027,60.82,.032,.022,top)
    box(wall,-20.43,6.241,14.29,5.411,5.08,2.55,top)
    box(trim,-20.43,6.241,15.632,5.679,5.36,.152,top)
    box(roof,-20.43,6.241,15.72,5.485,5.202,.051,top)
    box(iron,-21.801,3.681,14.131,1.035,.146,2.247,top)
    for i in range(3):
        box(window,-20.221+i*.854,3.665,14.757,.689,.083,.666,top)
        for k in range(6):
            box(iron,-20.221+i*.854,3.594,14.491+k*.091,.695,.13,.051,top)
    for x in (-24.82,-13.32,-11.88,11.34,12.78,14.22,23.58):
        y=7.45
        box(stone,x,y,13.124,1.33,1.105,.196,top)
        box(iron,x,y,13.608,1.197,.994,.79,top)
        lathe(window,x,y,[(14.003,.39),(14.03,.371)],20,top)
        lathe(iron,x,y,[(14.03,.098),(14.061,.079)],16,top)
        for j in range(-3,4):box(iron,x+j*.096,y,14.041,.031,.712,.021,top)
    for label,(v,f,mats,ids,shading) in groups.items():
        data=bpy.data.meshes.new('群贤堂 · '+label)
        data.from_pydata(v,[],f)
        for m in mats:data.materials.append(m)
        data.polygons.foreach_set('material_index',ids)
        data.polygons.foreach_set('use_smooth',shading)
        data.update()
        o=bpy.data.objects.new(data.name,data)
        bpy.context.collection.objects.link(o);objs.append(o)
    # The right-to-left inscription is converted into a self-contained mesh.
    if font_path:
        try:
            font=bpy.data.fonts.load(str(font_path), check_existing=True)
            d=bpy.data.curves.new('群贤堂 · 匾书','FONT')
            d.font=font;d.body='堂賢羣';d.size=.822;d.resolution_u=3
            d.align_x='CENTER';d.align_y='CENTER';d.extrude=.012
            d.materials.append(ink)
            text=bpy.data.objects.new('群贤堂 · 匾书',d)
            text.location=(0,-6.112,4.564);text.rotation_euler.x=pi/2
            bpy.context.collection.objects.link(text)
            dg=bpy.context.evaluated_depsgraph_get()
            mesh=bpy.data.meshes.new_from_object(text.evaluated_get(dg))
            ob=bpy.data.objects.new('群贤堂 · 匾书（楷体）',mesh)
            mesh.transform(text.matrix_world.copy())
            bpy.context.collection.objects.link(ob);objs.append(ob)
            bpy.data.objects.remove(text,do_unlink=True);bpy.data.curves.remove(d)
        except Exception as exc:print('Qun inscription omitted',exc)
    return objs
