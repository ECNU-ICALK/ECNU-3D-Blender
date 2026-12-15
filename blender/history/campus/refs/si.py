"""思群堂 · East China Normal University, local front -Y. Main block center origin.
OSM 375944085, East facade details from https://www.ecnu.edu.cn/info/1426/70396.htm
and https://www.thepaper.cn/newsDetail_forward_15473217.
Other elevations and vertical dimensions are estimated.
"""
def build_si(font_path=None):
    import bpy, math, random
    from math import sin,cos,pi
    from mathutils import Vector
    rng=random.Random(1946)
    objs=[]
    def mat(name, rgb, rough=.66, metal=0, ior=1.45):
        c=tuple((int(rgb[k:k+2],16)/255)**2.2 for k in (0,2,4))+(1.,)
        m=bpy.data.materials.new('思群堂 · '+name)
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
    def lathe(m,x,y,profile,n=16,name='门廊 · 多立克柱'):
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
    writing=mat('朱漆题字','922e2d',.43)
    door=mat('胡桃木门','412d25',.48)
    stone2=mat('深色石材','524a42',.69)
    tile=mat('灰瓦','676762',.79)
    seam=mat('瓦垄','787872',.73)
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
    main='砖墙与扶壁'
    front='正门 · 山花'
    win='钢窗与玻璃'
    roofname='灰瓦 · 双坡屋面'
    eaves='山墙与檐口'
    ent='正门 · 前廊'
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
    def gable(half,low,peak,y0,y1,pilot=False):
        prism(brick,[(-half,low-.01),(half,low-.01),(0,peak)],y0,y1,main)
        slope=(peak-low)/half
        for s in (-1,1):
            out=half+.301
            z=low-slope*.30
            beam(tile,0,peak+.095,s*out,z+.095,y0-.271,y1+.296,.219,roofname)
            for y,dy in ((y0,-1),(y1,1)):
                for dz,w,dep in ((-.019,.302,.289),(.098,.137,.327),(.184,.043,.364)):
                    p=y+dy*dep
                    beam(trim if pilot else stone,-.012*s,peak+dz+.004,s*out,z+dz,p-.04+s*.001,p+.04+s*.001,w,eaves)
            for j in range(1,round(out/.31)):
                a=out*j/round(out/.31)
                box(seam,s*a,(y0+y1)/2,peak+.211-a*slope,.035,y1-y0+.489,.038,roofname)
            for j in range(round((y1-y0)/.245)):
                y=y0+j*.245
                beam(seam,0,peak+.212,s*out,z+.212,y-.018,y+.018,.039,roofname)
            box(joint,s*(half+.203),(y0+y1)/2,low-.118,.207,y1-y0+.419,.122,eaves)
        box(seam,0,(y0+y1)/2,peak+.269,.253,y1-y0+.598,.125,roofname)
    def glazing(x,y,tx,ty,bot,w,h,cols,rows,pad=.022,metal=None,light=False):
        if metal is None:metal=window
        def B(m,a,b,z,w,d,h):
            box(m,x+tx*a+ty*b,y+ty*a-tx*b,z,w,d,h,win,ty!=0)
        B(glass[rng.choice((3,4,5) if light else (0,1,2,3))],0,pad,bot+h/2,w,.057,h)
        for j in range(cols+1):
            a=w*(j/cols-.5);outer=(j==0 or j==cols)
            B(metal,a,pad+.042,bot+h/2,.064 if outer else .04,.083,h)
        for j in range(rows+1):
            z=bot+h*j/rows
            B(metal,0,pad+.046,z,w+.059,.085,.065 if j in (0,rows) else .041)
        B(stone,0,pad+.052,bot-.063,w+.148,.172,.091)
    box(brick,0,0,3.75,19.8,43.4,7.5,main)
    box(stone,0,0,.237,19.96,43.516,.474,main)
    gable(9.9,7.5,11.0,-21.70,21.7)
    for s in (-1,1):
        box(stone,s*9.907,0,7.261,.287,43.47,.214,eaves)
        box(trim,s*10.017,0,7.386,.366,43.58,.114,eaves)
        # Rhythmic projecting piers and tall mullioned casements.
        for j in range(12):
            y=43.4*(j/11-.5)
            box(brick,s*9.957,y,3.851,.177,.599,6.761,main)
            box(stone,s*9.96,y,.246,.213,.64,.492,main)
            box(stone,s*9.965,y,7.154,.227,.732,.148,eaves)
            if j in (0,3,7,11):
                lathe(joint,s*10.121,y,[(.084,.061),(7.348,.061)],10,'檐沟落水')
        for j in range(11):
            y=(j-5)*43.4/11
            exit=j in (2,8)
            if exit:
                glazing(9.90*s,y,0,s,.153,2.08,3.134,4,4,metal=door)
                glazing(9.90*s,y,0,s,4.17,1.95,1.977,4,3)
                box(stone,s*10.319,y,.086,1.044,2.5,.172,main)
                box(stone,s*10.302,y,3.547,1.219,2.652,.131,main)
            else:glazing(9.90*s,y,0,s,1.436,1.776,4.493,4,7)
        for k in range(2):
            glazing(8.477*s,-21.70,1,0,1.07+k*3.88,1.232,3.112 if not k else 1.628,3,4 if not k else 2)
    for j in range(-2,3):
        glazing(j*3.614,21.70,-1,0,2.703,1.584,3.085,3,5)
    box(stone,0,21.814,7.484,20.168,.295,.115,eaves)
    # The gabled vestibule is narrower than the main hall.
    box(brick,0,-24.47,3.662,14.5,5.61,7.324,main)
    box(stone,0,-24.468,.331,14.56,5.656,.662,main)
    gable(7.25,7.322,9.993,-27.277,-21.645,True)
    for s in (-1,1):
        x=s*5.586
        box(brick,x,-27.41,3.702,3.316,.393,7.14,main)
        box(stone,x,-27.459,.324,3.346,.451,.648,main)
        for z,w,h,d in ((6.884,3.332,.369,.451),(7.124,3.461,.111,.568),(7.228,3.586,.13,.721),(7.322,3.729,.091,.821)):
            box(trim,x,-27.41,z,w,d,h,eaves)
            box(trim,s*(7.222+(w-3.33)/2),-24.486,z,.183,5.917+(d-.451),h-.004,eaves)
        for tx,ty,bx,by in ((1,0,x,-27.609),(0,s,s*7.251,-24.813)):
            glazing(bx,by,tx,ty,.932,1.163,3.273,3,5,light=True)
            glazing(bx,by,tx,ty,5.531,1.117,1.064,3,2,light=True)
    # Three entrance bays, bronze-patterned doors and transoms.
    box(stone2,0,-27.318,2.404,6.692,.143,4.296,ent)
    for j in (-1,0,1):
        x=2.051*j
        glazing(x,-27.422,1,0,.314,1.842,3.73,4,1,metal=door)
        for s in (-1,1):
            a=x+.455*s
            box(door,a,-27.508,1.943,.078,.089,3.165,ent)
            box(gold,x+.104*s,-27.548,1.517,.031,.072,.492,ent)
            for t in (-1,1):
                beam(door,a,3.814,a+t*.29,3.532,-27.553,-27.487,.045,ent)
                beam(door,a,3.245,a+t*.29,3.532,-27.553,-27.487,.045,ent)
        for z,h in ((.476,.236),(1.131,.061),(2.842,.05),(3.161,.108),(3.933,.115)):
            box(door,x,-27.51,z,1.878,.097,h,ent)
        glazing(x,-27.282,1,0,5.267,1.851,1.392,2,1,light=True)
    for i in (-1.5,-.5,.5,1.5):
        x=2.051*i
        box(trim,x,-27.409,6.039,.207,.246,1.424,front)
        box(trim,x,-27.422,6.714,.259,.378,.142,front)
    box(trim,0,-27.468,6.775,6.424,.349,.194,front)
    # Segmented fanlight with eight radiating steel muntins and white arched head.
    def curve(u):
        return 6.986+1.165*(1-u*u)
    def arc(a,b,lo,hi,y0,y1,m):
        for j in range(36):
            u=j/18.-1;v=(j+1)/18.-1
            prism(m,[(u*a,curve(u)+lo),(v*a,curve(v)+lo),(v*b,curve(v)+hi),(u*b,curve(u)+hi)],y0,y1,front)
    pts=[(-3.01,6.866),(3.01,6.866)]+[(j/18.*3.01,curve(j/18.)) for j in range(18,-19,-1)]
    prism(glass[5],pts,-27.471,-27.333,front)
    arc(3.,3.05,-.041,.018,-27.52,-27.45,window)
    arc(3.05,3.327,.017,.321,-27.558,-27.311,trim)
    arc(3.09,3.14,.067,.117,-27.604,-27.535,trim)
    arc(3.28,3.356,.284,.376,-27.609,-27.51,trim)
    for s in (-1,1):
        box(trim,3.191*s,-27.477,6.931,.265,.213,.294,front)
    for j in range(-4,5):
        u=j/5.05
        beam(window,0,6.739,u*3.02,curve(u),-27.532,-27.448,.043,front)
    prism(glass[3],[(-1.065,6.85),(1.065,6.85)]+[(1.065*j/20.,6.85+.292*(1-(j/20.)**2)) for j in range(20,-21,-1)],-27.547,-27.532,front)
    tube(window,[(1.065*j/24.,-27.552,6.85+.292*(1-(j/24.)**2)) for j in range(-24,25)],.029,front)
    prism(trim,[(-.085,8.117),(.085,8.117),(.162,8.587),(-.162,8.587)],-27.671,-27.554,front)
    # Four Doric columns with stepped capitals and an inscribed entablature.
    for i in (-1.5,-.5,.5,1.5):
        x=i*2.153
        lathe(trim,x,-29.037,[(.317,.273),(.492,.273),(.514,.246),(.54,.209),(4.071,.198),(4.087,.223),(4.157,.223),(4.157,.244),(4.203,.244),(4.203,.28),(4.266,.28),(4.266,.307),(4.339,.307)],28)
    for z,w,h,d in ((4.388,7.241,.121,2.181),(4.519,7.347,.113,2.243),(4.979,7.263,.843,2.232),(4.671,7.354,.061,2.305),(5.29,7.39,.076,2.329),(5.394,7.459,.137,2.366),(5.56,7.538,.201,2.45),(5.666,7.691,.082,2.532),(5.749,7.809,.097,2.636)):
        box(trim,0,-28.328,z,w,d,h,ent)
    for k in range(2):
        box(stone,0,-28.324-.098*(1-k),.08+k*.16,7.744+(1-k)*.54,2.728+(1-k)*.448,.16,ent)
    box(roof,0,-28.37,5.802,7.53,2.355,.026,ent)
    for label,(v,f,mats,ids,shading) in groups.items():
        data=bpy.data.meshes.new('思群堂 · '+label)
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
            d=bpy.data.curves.new('思群堂 · 匾书','FONT')
            d.font=font;d.body='堂羣思';d.size=.514;d.space_character=1.475;d.resolution_u=3
            d.align_x='CENTER';d.align_y='CENTER';d.extrude=.012
            d.materials.append(writing)
            text=bpy.data.objects.new('思群堂 · 匾书',d)
            text.location=(0,-29.467,4.982);text.rotation_euler.x=pi/2
            bpy.context.collection.objects.link(text)
            dg=bpy.context.evaluated_depsgraph_get()
            mesh=bpy.data.meshes.new_from_object(text.evaluated_get(dg))
            ob=bpy.data.objects.new('思群堂 · 匾书（楷体）',mesh)
            mesh.transform(text.matrix_world.copy())
            bpy.context.collection.objects.link(ob);objs.append(ob)
            bpy.data.objects.remove(text,do_unlink=True);bpy.data.curves.remove(d)
        except Exception as exc:print('Si inscription omitted',exc)
    return objs
