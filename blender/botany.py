"""中北校区 · 乔木叶形与冠幅
在 Blender 打开原始 1.0 导览工程后运行。仅改动室外树木的原型、叶材质与实例尺寸。
保留所有种植点坐标、物种、实例角度、拓扑、视口切换和镜头。无外部依赖，不保存文件。
"""
def refine_campus_trees():
    import bpy
    import numpy as np
    import time
    start = time.perf_counter()
    # 叶片局部坐标 u 沿叶中脉，v 横跨叶片。顶点顺序和源网格相同，保留与小枝相接的叶基。
    contour = {
        '悬铃木': [(0,0),(.135,-.412),(.31,-.266),(.72,-.56),(.608,-.175),
                    (1,0),(.608,.175),(.72,.56),(.31,.266),(.135,.412)],
        '枫香': [(.05,0),(.185,-.304),(.333,-.255),(.575,-.566),(.492,-.162),
                  (1,0),(.492,.162),(.575,.566),(.333,.255),(.185,.304)],
        '银杏': [(0,0),(.64,-.645),(.937,-.427),(1,-.069),(.821,0),
                  (1,.069),(.937,.427),(.64,.645)],
        '香樟': [(0,0),(.296,-.247),(.656,-.218),(1,0),(.656,.218),(.296,.247)],
        '榉树': [(0,0),(.276,-.259),(.595,-.247),(1,0),(.642,.217),(.308,.236)],
        '垂柳': [(0,0),(.412,-.076),(1,0),(.412,.076)],
        '水杉': [(0,0),(.512,-.116),(1,0),(.512,.116)],
    }
    # 反推原始叶长轴与横轴所需的两组基准顶点，以及叶宽变化幅度。
    axes = {
        '悬铃木': (5,3,.92,1.0,1.0), '枫香': (5,3,1.02,.95,1.0),
        '银杏': (3,1,1.07,1.0,.94), '香樟': (3,1,.62,1.0,.98),
        '榉树': (3,1,.62,1.0,.98), '垂柳': (2,1,.204,1.0,1.03), '水杉': (2,1,.30,1.0,1.02)
    }
    attr_name='叶脉 · 局部'
    tag='叶形更新 · 2026.12'
    def read(elements, key, n=1, dtype=np.float32):
        buf=np.empty(len(elements)*n,dtype=dtype)
        elements.foreach_get(key,buf)
        return buf.reshape(-1,n) if n>1 else buf

    def form_leaves(mesh, kind, pos, rng):
        # 同株包含单面叶和沿主脉对折的双面片，按顶点归属恢复独立叶片。
        slot=read(mesh.polygons,'material_index',dtype=np.int32)
        counts=read(mesh.polygons,'loop_total',dtype=np.int32)
        ids=read(mesh.loops,'vertex_index',dtype=np.int32)
        blade=np.zeros(len(pos),bool)
        blade[ids[np.repeat(slot>0,counts)]]=True
        shape=np.array(contour[kind],dtype=np.float32)
        n=len(shape)
        idx=np.flatnonzero(blade).reshape(-1,n)
        assert (np.diff(idx,axis=1)==1).all(), '叶片网格已变化，终止更新'
        a,b,width,reach,scale=axes[kind]
        leaf=pos[idx]
        base=leaf[:,0]
        # 银杏中央凹口的两个端点描述叶片长轴，叶缘扇形开张。
        if kind=='银杏':
            axis=(leaf[:,3]+leaf[:,5])*.5-base
            cross=(leaf[:,-b]-leaf[:,b]+.02*axis)/width
        else:
            axis=(leaf[:,a]-base)/reach
            cross=(leaf[:,-b]-leaf[:,b])/width
        normal=np.cross(axis,cross)
        normal/=np.maximum(np.linalg.norm(normal,axis=1)[:,None],.00001)
        normal*=np.linalg.norm(axis,axis=1)[:,None]
        N=len(idx)
        noise=lambda lo,hi: rng.uniform(lo,hi,(N,1)).astype(np.float32)
        t=shape[None,:,0]-shape[0,0]
        v=shape[None,:,1]
        u=t*noise(.893,1.088)*scale+v*noise(-.097,.097)
        y=v*noise(.881,1.148)+t*t*noise(-.069,.069)
        if kind=='银杏':
            u[:,4]+=noise(-.101,.117)[:,0] # 各叶的中央裂隙深度不同
        if kind in ('枫香','悬铃木'):
            y[:,[2,4,6,8]]*=noise(.80,1.172)
        # 随叶长下垂，横向起伏；卷缘在叶柄处为零。保持接枝点不变。
        fold=np.abs(v)*noise(-.127,.219)+t*v*noise(-.154,.185)
        bow=np.sin(t*np.pi)*noise(-.041,.067)-t*t*noise(-.042,.064)
        pos[idx]=base[:,None]+u[:,:,None]*axis[:,None]+y[:,:,None]*cross[:,None]+(bow+fold)[:,:,None]*normal[:,None]
        # UVN 为叶长、跨脉距离和每片叶的明暗扰动。只加属性，不增顶点或三角面。
        uvn=np.zeros_like(pos)
        uvn[idx,0]=t
        uvn[idx,1]=v
        uvn[idx,2]=noise(.927,1.065)
        attr=mesh.attributes.get(attr_name) or mesh.attributes.new(attr_name,'FLOAT_VECTOR','POINT')
        attr.data.foreach_set('vector',uvn.ravel())
        return N

    def vein_group(kind):
        name='叶脉 · '+kind
        if name in bpy.data.node_groups: return bpy.data.node_groups[name]
        g=bpy.data.node_groups.new(name,'ShaderNodeTree')
        g.interface.new_socket(name='亮度',in_out='OUTPUT',socket_type='NodeSocketFloat')
        def node(typ,x,y):
            n=g.nodes.new(typ); n.location=(x,y);return n
        def op(action,a,b,x,y):
            n=node('ShaderNodeMath',x,y);n.operation=action
            for i,v in enumerate((a,b)):
                if isinstance(v,(int,float)): n.inputs[i].default_value=v
                elif v is not None: g.links.new(v,n.inputs[i])
            return n.outputs[0]
        a=node('ShaderNodeAttribute',-1250,250);a.attribute_name=attr_name
        sep=node('ShaderNodeSeparateXYZ',-1010,250);g.links.new(a.outputs['Vector'],sep.inputs[0])
        x,y,r=sep.outputs
        d=op('ABSOLUTE',y,None,-839,20)
        offset=op('SUBTRACT',r,1.,-837,-201)
        # 主脉、侧脉与银杏辐射状叶脉。UV 缺失的视口代理和远景使用原有色值。
        main=op('LESS_THAN',d,.0085 if kind!='银杏' else .002,-658,-140)
        if kind in ('银杏','悬铃木','枫香'):
            base=op('ADD',x,.025,-836,270)
            spread=op('DIVIDE',d,base,-650,259)
            radians=op('ARCTANGENT',spread,None,-469,255)
            mark=op('MULTIPLY',radians,57. if kind=='银杏' else 12.,-276,252)
        else:
            k=op('MULTIPLY',d,.61,-635,250)
            tx=op('SUBTRACT',x,k,-446,255)
            mark=op('MULTIPLY',tx,47.,-276,252)
        curve=op('COSINE',mark,None,-94,250)
        line=op('GREATER_THAN',curve,.958,92,250)
        fine=op('MULTIPLY',line,.097,273,251)
        strong=op('MULTIPLY',main,.294,273,-52)
        ridge=op('ADD',fine,strong,466,203)
        lit=op('ADD',offset,ridge,652,67)
        valid=op('GREATER_THAN',r,.25,657,-175)
        feature=op('MULTIPLY',lit,valid,831,139)
        value=op('ADD',feature,1.,1000,135)
        out=node('NodeGroupOutput',1190,135);g.links.new(value,out.inputs['亮度'])
        return g

    def shade(mat,kind):
        if not mat or mat.get(tag) or not mat.use_nodes: return
        t=mat.node_tree
        bs=next((n for n in t.nodes if n.type=='BSDF_PRINCIPLED'),None)
        if not bs or bs.inputs['Base Color'].is_linked:return
        group=t.nodes.new('ShaderNodeGroup'); group.node_tree=vein_group(kind)
        group.location=(bs.location.x-507,bs.location.y+165)
        mul=t.nodes.new('ShaderNodeVectorMath');mul.operation='SCALE'
        mul.location=(bs.location.x-253,bs.location.y+171)
        mul.inputs[0].default_value=bs.inputs['Base Color'].default_value[:3]
        t.links.new(group.outputs[0],mul.inputs['Scale'])
        t.links.new(mul.outputs[0],bs.inputs['Base Color'])
        for n in t.nodes:
            if n.type=='BSDF_TRANSLUCENT': t.links.new(mul.outputs[0],n.inputs['Color'])
        # 遮阴下保留叶层的漫透光。以浅色叶背模拟多层散射，限制高密树冠产生的死黑。
        # 直视射线仍显示完整不透明叶片，阴影透射随嫩叶等级而变。
        tint=int(mat.name.split(' · ')[-1].split('.')[0])
        path=t.nodes.new('ShaderNodeLightPath')
        path.location=(-160,-475)
        weight=t.nodes.new('ShaderNodeMath');weight.operation='MULTIPLY'
        weight.location=(49,-416);weight.inputs[1].default_value=.173+.030*tint
        t.links.new(path.outputs['Is Shadow Ray'],weight.inputs[0])
        through=t.nodes.new('ShaderNodeBsdfTransparent');through.location=(254,-307)
        through.inputs['Color'].default_value=(.75,.91,.56,1.)
        out=next(n for n in t.nodes if n.type=='OUTPUT_MATERIAL')
        old=out.inputs['Surface'].links[0].from_socket
        mix=t.nodes.new('ShaderNodeMixShader');mix.location=(517,110);out.location=(784,110)
        t.links.new(weight.outputs[0],mix.inputs[0])
        t.links.new(old,mix.inputs[1]);t.links.new(through.outputs[0],mix.inputs[2])
        t.links.new(mix.outputs[0],out.inputs['Surface'])
        mat[tag]=True

    def shape_crown(p,kind,seed):
        # 自然偏冠及枝条并生，大小随株型改变。预览与渲染使用相同的连续变形，根颈固定。
        rng=np.random.default_rng(seed+635)
        x,y,z=p.copy().T
        angle=rng.uniform(0,2*np.pi)
        h=np.clip((z-1.91)/4.17,0,1)
        h=h*h*(3.-2.*h)
        u=x*np.cos(angle)+y*np.sin(angle)
        v=-x*np.sin(angle)+y*np.cos(angle)
        f=np.sin(u*.82+z*.46)*.056+np.sin(v*1.23-z*.32+angle)*.029
        if kind=='水杉':
            p[:,0]+=h*(.08*np.sin(z*.47+angle)+f*x)
            p[:,1]+=h*(.052*np.cos(z*.63+angle)+f*y)
            return
        width={'悬铃木':1.125,'银杏':.973,'香樟':1.044,'垂柳':1.012,'枫香':1.026,'榉树':1.061}[kind]
        # 垂柳下垂的梢条跟随树冠，逐渐回落。
        if kind=='垂柳': h=np.maximum(h,np.clip((np.hypot(x,y)-1.1)*.57,0,1))
        sx,sy=rng.uniform(-.051,.061,2)
        p[:,0]+=h*((width-1+f+sx)*x+.192*np.sin(angle+z*.51))
        p[:,1]+=h*((width-1-f*.6+sy)*y+.209*np.cos(angle+z*.41))
        p[:,2]+=h*(np.sin(u*.86+angle)*.17+np.cos(v*.83+z*.38)*.125)
        if kind=='悬铃木':
            p[:,2]+=.26*np.clip((z-1.6)/1.8,0,1)*np.clip((7.5-z)/2.5,0,1)

    parts=templates=leaf_count=verts=0
    for o in bpy.data.objects:
        if o.type!='MESH' or not o.name.startswith(('渲染 · 乔木','预览 · 乔木')) or o.get(tag):continue
        kind=o.get('树种')
        if kind not in contour:continue
        mesh=o.data
        seed=int(o['生长形态编号'])
        pos=read(mesh.vertices,'co',3)
        if o.name.startswith('渲染'):
            leaves=form_leaves(mesh,kind,pos,np.random.default_rng(seed+98))
            for m in list(mesh.materials)[1:]:shade(m,kind)
            o['独立叶片']=leaves
            leaf_count+=leaves;templates+=1;verts+=len(pos)
        shape_crown(pos,kind,seed)
        assert np.isfinite(pos).all()
        mesh.vertices.foreach_set('co',pos.ravel())
        mesh.update()
        o[tag]=True
        parts+=1
    count=rows=0
    for o in bpy.data.objects:
        if o.type!='MESH' or not o.name.startswith('乔木 · ') or o.get(tag):continue
        mesh=o.data
        size=mesh.attributes.get('Size')
        if not size:continue
        xy=read(mesh.vertices,'co',3)
        x,y,z=xy.T
        h=read(size.data,'vector',3)
        # 稳定的个体差异，不移动树根。华夏路两旁的行道树局部扩大上冠。
        r=np.sin(x*.67+y*1.337)
        h[:,0]*=1.+r*.045
        h[:,1]*=1.+np.sin(x*1.023-y*.33)*.047
        h[:,2]*=1.+np.sin(x*.47+y*.59)*.032
        if '悬铃木' in o.name:
            dist=np.abs(y-.2914*x+25.48)*.96
            mask=(x>163)&(x<393)&(dist>4.35)&(dist<8)
            h[mask,:2]=np.clip(h[mask,:2]*1.176,1.128,1.383)
            h[mask,2]=np.maximum(1.054,h[mask,2]*1.083)
            rows+=int(mask.sum())
        size.data.foreach_set('vector',h.ravel())
        mesh.update()
        count+=len(xy)
        o[tag]=True
    print('BOTANY',templates,'render prototypes,',parts,'total prototypes,',verts,'render vertices,',
          leaf_count,'leaves,',count,'trees,',rows,'Huaxia crowns, %.2f seconds'%(time.perf_counter()-start),flush=True)

refine_campus_trees()
