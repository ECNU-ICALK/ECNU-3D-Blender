"""理科三馆 · 地理馆 facade based on ann09, air6, likesanguan and sg1 in references.
Footprint 114518346. Local X parallel to facade, -Y faces the river.
Heights, rear elevations and details outside photographic coverage are inferred.
"""
def build_sanguan():
    import bpy, math, random, glob
    from math import sin,cos,pi
    from mathutils import Vector
    rng=random.Random(1954)
    objs=[]
    def mat(name, rgb, rough=.66, metal=0, ior=1.45):
        c=tuple((int(rgb[k:k+2],16)/255)**2.2 for k in (0,2,4))+(1.,)
        m=bpy.data.materials.new('地理馆 · '+name)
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
    brick=mat('清水青砖','797974',.84)
    cream=mat('浅色石材','e7e3dc',.71)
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
    br.inputs['Color1'].default_value=(.207,.199,.186,1)
    br.inputs['Color2'].default_value=(.116,.11,.097,1)
    br.inputs['Mortar'].default_value=(.39,.36,.33,1)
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
    roofg='灰瓦 · 歇山顶'
    def rod(m,p,q,r,n=7,name=roofg):
        axis=(Vector(q)-Vector(p)).normalized()
        u=axis.cross(Vector((0,0,1)))
        if u.length<.0001:u=axis.cross(Vector((1,0,0)))
        u.normalize();v=axis.cross(u)
        emit(name,m,[tuple(Vector(point)+r*(u*cos(k*2*pi/n)+v*sin(k*2*pi/n))) for point in (p,q) for k in range(n)],
             [(j,(j+1)%n,(j+1)%n+n,j+n) for j in range(n)]+[tuple(reversed(range(n))),tuple(range(n,2*n))],True)
    body='浅色石墙及青砖立面'
    relief='窗间浮雕'
    frame='方格钢窗'
    hall='正门 · 阶梯'
    wood='檐口斗拱'
    gable='山花 · 白墙朱梁'
    crest='回纹脊饰'
    dark=mat('深灰瓦当','444044',.85)
    sash=mat('灰白窗框','959997',.42,.13)
    endtile=mat('瓦缘墨线','373334',.74)
    red=mat('赭色木梁','76372d',.54)
    cloud=mat('回纹','f8f9fe',.61)
    quartz=mat('石材接缝','bcb9b5',.8)
    wing=mat('墙基','b4b1ab',.68)
    roofshades=[mat('灰瓦 %02d'%j,v,.82) for j,v in enumerate(('635e5c','69635f','635e59','5f5a56','696360'))]
    # Front elevation, matching the actual 5 central bays and 8 full side bays.
    def face(x,y,tx,ty,w,n,kind,front=False):
        central=(kind=='center')
        side=(kind=='side')
        floors=4 if central or side else 3
        def B(m,u,v,z,ww,d,h,name=body):
            box(m,x+u*tx+v*ty,y+u*ty-v*tx,z,ww,d,h,name,ty!=0)
        def glasswall(a,v,z,width,height,cols=4,rows=4,darkmetal=False):
            ma=window if darkmetal else sash
            B(glass[rng.choice((0,1,2,2,3))],a,v,z+height/2,width+.054,.061,height+.043,frame)
            for i in range(cols+1):
                B(ma,a+width*(i/cols-.5),v+.041,z+height/2,.057 if i in (0,cols) else .033,.089,height+.078,frame)
            for j in range(rows+1):
                B(ma,a,v+.044,z+height*j/rows,width+.062,.081,.051 if j in (0,rows) else .033,frame)
            B(trim,a,v+.107,z-.085,width+.188,.204,.115,frame)
            B(wing,a,v+.019,z+height+.052,width+.148,.159,.085,frame)
        B(wing,0,.023,.338,w,.121,.676)
        B(stone,0,.047,4.598,w,.205,.194)
        pitch=w/n
        if central:
            coords=(-7.231,-3.292,0,3.292,7.231)
            if front:
                B(stone2,0,.048,2.331,10.723,.152,3.902,hall)
                for i in (-1,0,1):
                    a=3.183*i
                    glasswall(a,.192,.625,2.671,3.226,4,4,True)
                    for sign in (-1,1):B(gold,a+.134*sign,.305,1.898,.032,.057,.404,hall)
                for j in range(5):
                    B(stone,0,1.244-.131*j,.062+j*.124,12.113-.229*j,2.593-.249*j,.124,hall)
                B(stone,0,.592,4.235,11.121,1.291,.236,hall)
                B(trim,0,.588,4.393,11.299,1.37,.112,hall)
                for a in (-4.818,-1.664,1.664,4.818):
                    B(cream,a,.322,2.402,.344,.393,3.606,hall)
            for a in (-4.929,-1.752,1.752,4.929):
                B(cream,a,.184,10.546,.513,.451,12.02)
                B(trim,a,.426,10.557,.432,.068,11.989)
                B(trim,a,.185,4.811,.651,.517,.443)
                B(trim,a,.169,16.353,.698,.533,.305)
        elif kind=='wing':
            coords=[(i-(n-1)*.5)*pitch for i in range(n)]
            for j in range(1,n):
                a=w*(j/n-.5)
                B(brick,a,.057,8.547,pitch-2.141,.131,7.738)
                for s in (-1,1):B(trim,a+s*((pitch-2.141)*.5+.029),.071,8.538,.086,.17,7.732)
            for sign in (-1,1):
                a=sign*(w/2-.605)
                B(cream,a,.067,8.567,1.212,.177,7.779)
        else:coords=[(i-(n-1)*.5)*pitch for i in range(n)]
        for j,a in enumerate(coords):
            width=(1.445 if abs(a)>5 else 2.238 if abs(a)<.3 else 1.354) if central else 1.974 if kind=='wing' else 1.682
            for floor in range(floors):
                if central and front and floor==0 and abs(a)<5:continue
                top=1.621+floor*4.036
                tall=2.465
                glasswall(a,.041,top,width,tall,3 if width<1.7 else 4,4)
                if kind=='wing' and floor==1 or central and abs(a)<5 and floor in (1,2):
                    z=top+tall+.74
                    B(trim,a,.072,z,width+.13,.119,1.216,relief)
                    # Low relief rectilinear pattern under the upper windows.
                    for s in (-1,1):
                        B(cream,a+s*width*.329,.143,z,.056,.051,.433,relief)
                        B(cream,a+s*width*.286,.143,z-.229,width*.121,.051,.042,relief)
                    for dz in (-.286,.293):B(cream,a,.143,z+dz,width*.562,.051,.041,relief)
        if central or side:
            for j in range(1,17):
                z=j*1.002+.579
                if side or j<4:
                    for sign in (-1,1):
                        B(quartz,sign*(w*.5- .392),.005,z,.769,.008,.013)
                elif j>4:
                    for sign in (-1,1):
                        for u,ww in ((9.049,2.013),(5.805,1.168)):
                            B(quartz,sign*u,.004,z,ww,.009,.012)
        h=16.64 if floors==4 else 12.61
        B(stone,0,.071,h-.177,w,.287,.141,wood)
        B(trim,0,.085,h-.024,w,.453,.155,wood)
        for j in range(n+1):
            a=w*(j/n-.5)
            for i in range(3):
                B(cream,a,.265+.12*i,h+.055+.091*i,.364+.038*i,.267+.178*i,.087,wood)
    # Main blocks and elevations. Wings overlap the central mass beneath the roof only.
    box(cream,.045,.023,8.342,20.408,21.092,16.684,body)
    box(cream,.604,.605,6.321,84.21,16.584,12.642,body)
    face(.045,-10.523,1,0,20.40,5,'center',True)
    face(.045,10.569,-1,0,20.40,5,'center')
    for s in (-1,1):
        face(.045+s*10.204,.023,0,s,21.085,6,'side')
        face(.604+s*42.105,.605,0,s,16.577,5,'sidewing')
        x1=42.709 if s>0 else -41.501
        x2=10.249 if s>0 else -10.159
        for side in (-1,1):
            face((x1+x2)/2,.605+side*8.292,-side,0,abs(x1-x2),8,'wing')
            for p in (.014,.501,.983):
                xx=x1*p+x2*(1-p)
                lathe(sash,xx,.605+side*8.479,[(.186,.056),(12.533,.056)],10,'檐沟落水')
                for j in (1.984,4.266,6.987,9.541,11.605):
                    lathe(wing,xx,.605+side*8.479,[(j,.074),(j+.07,.074)],10,'檐沟落水')
    # Traditional hipped-gable section. Each roof has a lower hip, a triangular
    # red and white gable at each end, dark raised ridges and swept corners.
    def roofshape(x,y,a,b,z,rise,cut):
        e=a-cut;f=.322;h=z+rise
        def profile(t):
            return z+rise*(.692*t+.308*t*t)
        def point(u,t,sign,end=False):
            w=a-cut*min(1,t/f)
            d=b*(1-t)
            corner=.475*max(0.,(abs(u)-.715)/.285)**2*max(0.,1.-t/f)**1.5
            return (x+w*sign if end else x+w*u,y+d*u if end else y+d*sign,profile(t)+corner)
        def ridge_deco(cx,cy,z0,r,side):
            # Raised white meanders on the dark ridge-end plaque.
            box(endtile,cx,cy,z0+.284,.213*r,1.188*r,.691*r,crest)
            for k in (-1,1):
                for t in (-1,1):
                    m=cx+(.111*r*k)
                    paths=[(.005,.064),(.005,.611),(.527,.611),(.527,.097),(.184,.097),(.184,.408),(.357,.408),(.357,.276)]
                    pts=[(m,cy+t*q*r,z0+zz*r) for q,zz in paths]
                    for p,q in zip(pts,pts[1:]):
                        rod(cloud,p,q,.044*r,5,crest)
        def surface(sign,end):
            top=f if end else 1.0
            nx=10
            rows=round(b*top/.225)
            # Horizontal tile courses are raised at the outer lip.
            for j in range(rows):
                t0=top*j/rows;t1=top*(j+1)/rows
                p0=[point(2*i/nx-1,t0,sign,end) for i in range(nx+1)]
                p1=[point(2*i/nx-1,t1,sign,end) for i in range(nx+1)]
                for i in range(nx):
                    a0,a1,b1,b0=p0[i],p0[i+1],p1[i+1],p1[i]
                    a0u,a1u=tuple(Vector(a0)+Vector((0,0,.041))),tuple(Vector(a1)+Vector((0,0,.041)))
                    pts=[a0u,a1u,b1,b0]
                    if (Vector(pts[1])-Vector(pts[0])).cross(Vector(pts[2])-Vector(pts[0])).z<0:pts=pts[::-1]
                    emit(roofg,rng.choice(roofshades),pts,[(0,1,2,3)])
                    emit(roofg,dark,[a0,a1,a1u,a0u],[(0,1,2,3)])
            for i in range(nx):
                p=point(2*i/nx-1,0,sign,end);q=point(2*(i+1)/nx-1,0,sign,end)
                p2=(p[0],p[1],p[2]-.212);q2=(q[0],q[1],q[2]-.212)
                emit(wood,red,[p,q,q2,p2],[(0,1,2,3)])
                rod(endtile,p,q,.063,6,wood)
                rod(dark,p2,q2,.044,6,wood)
                emit(wood,cream,[p2,q2,(x,y,z-.212)],[(0,1,2)])
            # Finer seams along the fall of each roof.
            n=round((b if end else a)*2/.522)
            for j in range(1,n):
                u=2*j/n-1
                if not end and abs(x+a*u)<9.8 and a>22:continue
                count=2 if end else 6
                pts=[point(u,i/count*top,sign,end) for i in range(count+1)]
                for p,q in zip(pts,pts[1:]):
                    pv=tuple(Vector(p)+Vector((0,0,.017)));qv=tuple(Vector(q)+Vector((0,0,.017)))
                    emit(roofg,dark,[pv,qv,tuple(Vector(qv)+Vector((.019,0,0) if not end else (0,.019,0))),tuple(Vector(pv)+Vector((.019,0,0) if not end else (0,.019,0)))],[(0,1,2,3)])
        for sign in (-1,1):
            surface(sign,False);surface(sign,True)
            sx=x+e*sign
            bottom=profile(f)
            emit(gable,cream,[(sx,y-b*(1-f),bottom-.032),(sx,y+b*(1-f),bottom-.032),(sx,y,h-.045)],[(0,1,2)])
            for t in (-1,1):
                path=[point(t,f*j/7,sign,True) for j in range(8)]+[point(sign,f+(1-f)*j/9,t) for j in range(1,10)]
                for j,(p,q) in enumerate(zip(path,path[1:])):
                    rod(endtile,tuple(Vector(p)+Vector((0,0,.07))),tuple(Vector(q)+Vector((0,0,.07))),.113,7,crest)
                    if j>=7:
                        for off,dz,W,m in ((.074,-.202,.164,red),(.149,-.016,.088,trim)):
                            rod(m,(p[0]+sign*off,p[1],p[2]+dz),(q[0]+sign*off,q[1],q[2]+dz),W,5,crest)
                sq=point(sign,f,t)
                ridge_deco(sq[0],sq[1],sq[2]+.018,.661,sign)
            ridge_deco(sx,y,h+.179,1.,sign)
            ww=2.396 if b>10 else 1.935
            box(glass[0],sx+sign*.033,y,bottom+.788,.077,ww,1.045,gable)
            for i in range(6):
                box(red,sx+sign*.118,y+ww*(i/5-.5),bottom+.788,.113,.081,1.068,gable)
            for i in range(3):
                box(red,sx+sign*.121,y,bottom+.788+(i-1)*.51,.114,ww,.083,gable)
        for dz,r in ((.082,.148),(.227,.134)):
            rod(endtile,(x-e,y,h+dz),(x+e,y,h+dz),r,10,crest)
    roofshape(.604,.605,43.122,9.297,13.136,3.787,3.062)
    roofshape(.045,.023,11.422,11.789,17.153,5.112,3.783)
    for label,(v,f,mats,ids,shading) in groups.items():
        data=bpy.data.meshes.new('地理馆 · '+label)
        data.from_pydata(v,[],f)
        for m in mats:data.materials.append(m)
        data.polygons.foreach_set('material_index',ids)
        data.polygons.foreach_set('use_smooth',shading)
        data.update()
        o=bpy.data.objects.new(data.name,data)
        bpy.context.collection.objects.link(o);objs.append(o)
    return objs
