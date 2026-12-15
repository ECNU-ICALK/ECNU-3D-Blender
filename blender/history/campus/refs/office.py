"""ECNU central administration building, local coordinates +X across facade.
Scale in metres. Main OSM way 116940064 with its T-wing and entrance parts.
Front references: https://www.ecnu.edu.cn/images/bangonglou.jpg ,
https://70.ecnu.edu.cn/styx.htm. Upper heights, roof and back approximated.
"""
def build_office(font_path=None):
    import bpy, math, random
    from math import sin,cos,pi
    from mathutils import Vector
    rng=random.Random(1952)
    objs=[]
    def mat(name, rgb, rough=.66, metal=0, ior=1.45):
        c=tuple((int(rgb[k:k+2],16)/255)**2.2 for k in (0,2,4))+(1.,)
        m=bpy.data.materials.new('办公楼 · '+name)
        m.use_nodes=True
        m.diffuse_color=c
        bs=m.node_tree.nodes.get('Principled BSDF')
        bs.inputs['Base Color'].default_value=c
        bs.inputs['Roughness'].default_value=rough
        bs.inputs['Metallic'].default_value=metal
        bs.inputs['IOR'].default_value=ior
        return m
    trim=mat('象牙白线脚','f3f0e9',.65)
    stone=mat('勒脚与台阶','b0aaa1',.83)
    roof=mat('水泥屋面','989690',.9)
    joint=mat('屋面嵌缝','726f6a',.88)
    window=mat('深色钢窗','2c3336',.41,.32)
    glass=[mat('玻璃 %02d'%i,g,.15+.025*i,.28,1.64) for i,g in enumerate(('24343d','36474c','202c35','303942','524e44','445153'))]
    gold=mat('铜件','bc9156',.37,.58)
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
    def lathe(m,x,y,profile,n=16,name='檐沟及落水'):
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
    brick=mat('清水红砖','b96640',.84)
    cream=mat('浅色石材','dfd5c8',.71)
    door=mat('胡桃木门','79352a',.48)
    stone2=mat('深色石材','524a42',.69)
    tile=mat('灰瓦','706860',.79)
    seam=mat('瓦垄','837870',.73)
    # Consistent metre-scale courses on X and Y elevations.
    nodes=brick.node_tree.nodes
    link=brick.node_tree.links.new
    tex=nodes.new('ShaderNodeTexCoord');tex.location=(-1130,0)
    sep=nodes.new('ShaderNodeSeparateXYZ');sep.location=(-930,0)
    add=nodes.new('ShaderNodeMath');add.operation='ADD';add.location=(-765,90)
    comb=nodes.new('ShaderNodeCombineXYZ');comb.location=(-590,0)
    link(tex.outputs['Object'],sep.inputs[0]);link(sep.outputs['X'],add.inputs[0]);link(sep.outputs['Y'],add.inputs[1])
    link(add.outputs[0],comb.inputs['X']);link(sep.outputs['Z'],comb.inputs['Y'])
    br=nodes.new('ShaderNodeTexBrick');br.location=(-400,0)
    br.inputs['Color1'].default_value=(.48,.136,.054,1)
    br.inputs['Color2'].default_value=(.284,.075,.034,1)
    br.inputs['Mortar'].default_value=(.43,.298,.213,1)
    br.inputs['Scale'].default_value=1.
    br.inputs['Mortar Size'].default_value=.004
    br.inputs['Mortar Smooth'].default_value=.69
    br.inputs['Brick Width'].default_value=.255
    br.inputs['Row Height'].default_value=.073
    link(comb.outputs[0],br.inputs[0]);bs=nodes.get('Principled BSDF')
    link(br.outputs[0],bs.inputs['Base Color'])
    bump=nodes.new('ShaderNodeBump');bump.location=(-206,-260)
    bump.inputs['Strength'].default_value=.29;bump.inputs['Distance'].default_value=.006
    bump.invert=True
    link(br.outputs[1],bump.inputs['Height']);link(bump.outputs['Normal'],bs.inputs['Normal'])
    def prism(m,pts,y0,y1,name):
        area=sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(pts,pts[1:]+pts[:1]))
        if area<0:pts=pts[::-1]
        k=len(pts)
        emit(name,m,[(a,y,z) for y in (y0,y1) for a,z in pts],
             [tuple(range(k)),tuple(reversed(range(k,k*2)))]+[(i,i+k,(i+1)%k+k,(i+1)%k) for i in range(k)])
    def beam(m,x0,z0,x1,z1,y0,y1,w,name):
        d=math.hypot(x1-x0,z1-z0)
        a=(z0-z1)*w/(2*d);b=(x1-x0)*w/(2*d)
        prism(m,[(x0-a,z0-b),(x1-a,z1-b),(x1+a,z1+b),(x0+a,z0+b)],y0,y1,name)
    main='中楼 · 主体'
    facade='外立面 · 清水红砖'
    win='红漆分格木窗'
    roofg='四坡及后翼双坡瓦顶'
    portal='正门'
    eave='木檐口'
    cap=mat('灰砖','756d66',.79)
    rbrick=mat('砖券','a04f36',.81)
    black=mat('栏杆','272828',.49,.29)
    # Inset window assemblies. X axis along the wall, normal points outward.
    def casement(x,y,tx,ty,z,w,h,nx,ny,d=.049,light=False):
        def B(m,a,b,c,ww,dd,hh):
            box(m,x+tx*a+ty*b,y+ty*a-tx*b,c,ww,dd,hh,win,ty!=0)
        B(glass[rng.choice((1,2,3,5))],0,d,z+h/2,w,.058,h)
        for j in range(nx+1):
            fat=j in (0,nx)
            B(door,w*(j/nx-.5),d+.04,z+h/2,.081 if fat else .057,.071,h+.021)
        for j in range(ny+1):
            fat=j in (0,ny)
            B(door,0,d+.049,z+h*(j/ny),w+.058,.077,.08 if fat else .037)
    def frame(x,y,tx,ty,W,n):
        def B(m,a,b,z,w,d,h,name=facade):
            box(m,x+tx*a+ty*b,y+ty*a-tx*b,z,w,d,h,name,ty!=0)
        pitch=W/n;w=1.329
        B(stone,0,-.065,.238,W,.203,.471)
        for j in range(n):
            a=(j-(n-1)*.5)*pitch
            for sign in (-1,1):
                B(brick,a+sign*(pitch+w)*.25,-.101,3.753,(pitch-w)*.5,.202,6.589)
            for z,bot,top in ((1.371,.46,3.957),(4.667,3.957,7.047)):
                h=2.147
                B(brick,a,-.101,(z+bot)/2,w,.202,z-bot)
                B(brick,a,-.101,(z+h+top)/2,w,.202,top-z-h)
                casement(x+a*tx,y+a*ty,tx,ty,z,w-.062,h,2,4,-.114)
                B(rbrick,a,-.018,z-.061,w+.119,.215,.128)
                B(rbrick,a,-.019,z+h+.098,w+.091,.061,.206)
                for u in range(-5,6):
                    B(stone,a+u*.12,.014,z+h+.098,.007,.004,.205)
                    B(stone,a+u*.125,.091,z-.061,.008,.005,.126)
        B(stone2,0,.02,7.001,W,.32,.112,eave)
        B(cream,0,.059,7.08,W,.412,.101,eave)
    box(brick,0,0,3.534,46.98,12.8,7.068,main)
    box(brick,-.798,12.784,3.522,10.719,13.148,7.044,main)
    frame((-23.67-6.7)/2,-6.58,1,0,16.97,8)
    frame((23.67+4.88)/2,-6.58,1,0,18.79,9)
    frame((-23.67-6.33)/2,6.58,-1,0,17.34,8)
    frame((23.67+4.76)/2,6.58,-1,0,18.91,9)
    frame(-.802,19.55,-1,0,11.114,5)
    for s in (-1,1):
        frame(s*23.67,0,0,s,13.151,6)
        frame(-.797+s*5.557,13.057,0,s,12.978,6)
        for x in (-21.53,-10.84,9.037,21.56):
            lathe(stone2,x,6.699*s,[(.291,.069),(7.096,.069)],12)
            for z in (1.07,3.88,6.39):lathe(black,x,6.699*s,[(z,.083),(z+.061,.083)],12)
    # Hip roof with intersecting rear gable and individual tile ridges.
    def plane(points,m):
        if (Vector(points[1])-Vector(points[0])).cross(Vector(points[2])-Vector(points[0])).z<0:points=points[::-1]
        n=len(points)
        v=points+[(x,y,z-.149) for x,y,z in points]
        fs=[tuple(range(n)),tuple(reversed(range(n,2*n)))]+[(j,j+n,(j+1)%n+n,(j+1)%n) for j in range(n)]
        emit(roofg,m,v,fs)
    def rod(m,p,q,r,n=7,name=roofg):
        axis=(Vector(q)-Vector(p)).normalized()
        u=axis.cross(Vector((0,0,1)))
        if u.length<.0001:u=axis.cross(Vector((1,0,0)))
        u.normalize();v=axis.cross(u)
        emit(name,m,[tuple(Vector(point)+r*(u*cos(k*2*pi/n)+v*sin(k*2*pi/n))) for point in (p,q) for k in range(n)],
             [(j,(j+1)%n,(j+1)%n+n,j+n) for j in range(n)]+[tuple(reversed(range(n))),tuple(range(n,2*n))],True)
    a,b,h,c,H=24.105,7.047,7.19,18.124,10.128
    for s in (-1,1):
        plane([(-a,s*b,h),(a,s*b,h),(c,0,H),(-c,0,H)],tile)
        plane([(s*a,-b,h),(s*a,b,h),(s*c,0,H)],tile)
        box(stone2,0,s*(b-.027),h-.073,a*2,.154,.143,eave)
        box(stone2,s*(a-.034),0,h-.082,.148,b*2-.068,.141,eave)
        for t in (-1,1):rod(cap,(s*c,0,H+.032),(s*a,t*b,h+.031),.091)
        for k in range(1,25):
            f=k/25;z=h+(H-h)*f+.014;half=a-(a-c)*f
            box(seam,0,s*b*(1-f),z,2*half,.054,.043,roofg)
            box(seam,s*half,0,z,.043,2*b*(1-f),.037,roofg)
        for k in range(-63,64):
            x=k*.376
            f=max(0,(abs(x)-c)/(a-c))
            rod(tile,(x,s*f*b,H-(H-h)*f+.006),(x,s*b,h+.012),.024,5)
        for k in range(-18,19):
            y=k*.371
            f=abs(y)/b
            rod(tile,(s*(c+(a-c)*f),y,H-(H-h)*f+.01),(s*a,y,h+.012),.025,5)
    rod(cap,(-c,0,H+.048),(c,0,H+.048),.107,10)
    x0=-.794
    prism(brick,[(x0-5.554,7.029),(x0,9.895),(x0+5.554,7.029)],6.304,19.557,main)
    for s in (-1,1):
        plane([(x0,.03,10.091),(x0+s*5.939,.03,7.184),(x0+s*5.939,19.957,7.184),(x0,19.957,10.091)],tile)
        beam(cream,x0,10.032,x0+s*5.976,7.124,19.92+s*.001,19.995+s*.001,.146,eave)
        box(stone2,x0+s*5.892,13.435,7.086,.128,12.942,.141,eave)
        for j in range(1,22):
            f=j/22.
            box(seam,x0+s*5.939*f,9.99,10.102-2.907*f,.05,19.85,.041,roofg)
        for j in range(46):
            y=1.474+j*.401
            rod(tile,(x0,y,10.10),(x0+s*5.939,y,7.202),.023,5)
    rod(cap,(x0,.1,10.119),(x0,19.959,10.119),.096)
    rod(cap,(x0,0,10.161),(x0-5.946,7.03,7.216),.061)
    rod(cap,(x0,0,10.161),(x0+5.946,7.03,7.216),.061)
    # White limestone entrance with two vertical lattices of square openings.
    x0=-.894
    box(brick,x0,-6.401,3.508,11.611,.179,7.016,main)
    for s in (-1,1):
        center=x0+s*4.038
        width=3.517
        box(cream,center,-6.606,.655,width,.347,1.305,portal)
        for i in range(6):
            z=1.314+i*.956
            for j in (-1,1):
                casement(center+j*.525,-6.581,1,0,z,.641,.636,1,1,-.036)
                box(cream,center+j*1.296,-6.615,z+.313,.927,.33,.642,portal)
            box(cream,center,-6.615,z+.313,.414,.33,.64,portal)
            box(cream,center,-6.615,z+.792,width,.33,.327,portal)
            box(stone,center,-6.781,z+.952,width,.016,.014,portal)
            for j in (-1,1):box(stone,center+j*1.331,-6.781,z+.313,.012,.019,.641,portal)
        box(cream,x0+s*2.156,-6.585,3.737,.288,.245,6.68,portal)
        box(stone,x0+s*2.928,-6.59,.211,2.159,.43,.417,portal)
    casement(x0,-6.558,1,0,.426,4.021,3.053,4,1,.012)
    casement(x0,-6.547,1,0,3.685,4.021,3.28,8,5,.017)
    for z,w in ((1.268,.084),(2.754,.126),(6.341,.124)):
        box(door,x0,-6.659,z,4.078,.105,w,portal)
    for s in (-1,1):
        box(door,x0+s*.998,-6.641,5.33,.117,.116,3.286,portal)
        box(gold,x0+s*.142,-6.794,1.497,.039,.065,.507,portal)
        box(door,x0+s*1.488,-6.674,.524,.956,.097,.207,portal)
    box(cream,x0,-7.097,3.586,4.706,1.297,.193,portal)
    box(cream,x0,-7.638,4.171,4.725,.197,1.119,portal)
    for z in (3.614,4.708):box(stone,x0,-7.705,z,4.795,.151,.082,portal)
    for s in (-1,1):box(trim,x0+s*2.33,-7.727,4.162,.065,.089,1.071,portal)
    box(gold,x0+2.591,-6.83,2.415,.338,.097,.466,portal)
    for k in range(3):
        box(stone,x0,-7.359-(2-k)*.152,.07+.14*k,8.145+(2-k)*.159,1.742+.332*(2-k),.14,portal)
    ramp='东侧坡道'
    prism(stone,[(x0+4.03,.012),(x0+9.051,.012),(x0+9.051,.06),(x0+4.03,.41)],-8.196,-6.791,ramp)
    for y in (-8.117,-6.879):
        for z in (.303,.598,.849):
            rod(black,(x0+4.034,y,z+.409),(x0+9.051,y,z+.056),.025 if z<.84 else .039,8,ramp)
        for k in range(6):
            x=x0+4.034+k*1.003
            z=.401-k*.07
            rod(black,(x,y,z),(x,y,z+.851),.027,8,ramp)
    for label,(v,f,mats,ids,shading) in groups.items():
        data=bpy.data.meshes.new('办公楼 · '+label)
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
            d=bpy.data.curves.new('办公楼 · 匾书','FONT')
            d.font=font;d.body='樓公辦';d.size=.813;d.space_character=1.641;d.resolution_u=3
            d.align_x='CENTER';d.align_y='CENTER';d.extrude=.012
            d.materials.append(gold)
            text=bpy.data.objects.new('办公楼 · 匾书',d)
            text.location=(x0,-7.782,4.157);text.rotation_euler.x=pi/2
            bpy.context.collection.objects.link(text)
            dg=bpy.context.evaluated_depsgraph_get()
            mesh=bpy.data.meshes.new_from_object(text.evaluated_get(dg))
            ob=bpy.data.objects.new('办公楼 · 匾书（楷体）',mesh)
            mesh.transform(text.matrix_world.copy())
            bpy.context.collection.objects.link(ob);objs.append(ob)
            bpy.data.objects.remove(text,do_unlink=True);bpy.data.curves.remove(d)
        except Exception as exc:print('Office inscription omitted',exc)
    return objs
