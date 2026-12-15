random.seed(188)
forecourt=localpoly(410.8,94,radians(16.25),47,36)
monument=localpoly(-109.9,-50.7,radians(15),33,42).buffer(2)
axis={97673840,97673841,97673847,97673850,97673851,97674422,97674425,375892089,375892090,97673844,97674420}
def rwidth(f):
 t=f['tags'];hw=t['highway']
 if f['id'] in {375220473,113662986,114518353,114518330,114518335}:return 3.4
 if f['id']==379718919:return 1.73
 if t.get('bridge'):return 8.35 if f['id'] in axis else 4.65
 if f['id'] in axis:return 8 if f['id'] not in (97673844,97674420) else 6.6
 if hw in ['footway','pedestrian','steps','path','cycleway']:return 2.25
 if hw in ('trunk','primary','secondary','tertiary','trunk_link','primary_link','secondary_link'):return num(t.get('lanes'),3 if hw in ('trunk','primary') else 2)*3.39+1.18
 return num(t.get('width'),6.03 if hw!='residential' else 6.5)
WA=union([geo(f) for f in CTX['water']]).buffer(.2)
m=Mesh()
m.slab(rect(-3100,-3100,3100,3100).difference(W0.union(WA)), -.055,'城郊',-1.81,'水岸')
m.bake('城市基底与驳岸',city)
m=Mesh()
m.slab(camp.difference(W0),-.007,'场地')
m.bake('普陀校区 · 场地基底',grounds)
m=Mesh()
m.slab(W0.buffer(.11),-1.55,'丽娃河')
m.slab(W0.buffer(.395).difference(W0.buffer(-.08)),.102,'石材',-1.74,'水岸')
m.bake('丽娃河与支流 · 河床及石驳岸',riv)
m=Mesh();m.slab(WA.buffer(.11),-.91,'苏州河');m.bake('苏州河与银锄湖',city)
m=Mesh()
grn=[];woods=[];scrub=[];lawn=[]
for f in D['green']:
 if not f['closed']:continue
 t=f['tags'];p=geo(f)
 if t.get('landuse')=='forest':woods.append(p)
 elif t.get('natural')=='scrub':scrub.append(p)
 elif f['id'] in (113655492,114518366):lawn.append(p)
 else:grn.append(p)
woods=union(woods).difference(W0);grn=union(grn).difference(W0);lawn=union(lawn);scrub=union(scrub).difference(W0)
m.slab(grn,.006,'草地');m.slab(woods,.007,'林地');m.slab(scrub,.008,'林地');m.slab(lawn,.011,'大草坪')
m.path(lawn.boundary,.036,.185,.072,'石材')
m.bake('大草坪 · 林下与绿化带',grounds)
m=Mesh()
m.slab(union([geo(k) for k in CTX['green'] if k['closed']]).difference(WA),-.032,'林地')
m.bake('城市绿带',city)
parking=union([geo(f) for f in D['misc'] if f['tags'].get('amenity')=='parking' and f['closed']])
m=Mesh();m.slab(parking,.015,'支路')
m.slab(forecourt,.036,'石板')
m.slab(monument,.028,'步道')
m.bake('入口广场及停车场',grounds)
m=Mesh();main=[];side=[];foot=[];decks=[]
for f in D['roads']:
 t=f['tags'];g=line(f);w=rwidth(f)
 if f['id']==380390654:continue
 if t.get('bridge'):decks.append(g.buffer(w/2+1));continue
 p=g.buffer(w/2,quad_segs=4) if t.get('area')!='yes' else geo(f)
 (main if f['id'] in axis else side if w>=4.5 else foot).append(p)
decks=union(decks)
main=union(main).difference(W0);side=union(side).difference(W0);foot=union(foot).difference(W0)
rd=union([main,side,foot,decks])
walk=main.union(side).buffer(1.35,quad_segs=3).difference(W0)
m.slab(walk,.032,'步道');m.slab(foot,.041,'步道')
m.slab(side,.047,'路面');m.slab(main,.055,'路面')
m.path(main.union(side).boundary.difference(foot.union(decks).union(forecourt).union(monument)),.093,.189,.13,'石材')
m.bake('华夏路 · 校内道路、人行道与路缘',grounds)
m=Mesh()
for f in D['roads']:
 if f['id'] not in axis or f['id'] in (97674420,97673841,97673844,97673850) or f['tags'].get('bridge'):continue
 g=line(f)
 if g.length<6:continue
 for x,y,r in along(g,5.8):
  if not forecourt.intersects(Pt(x,y)):m.box(x,y,.062,3.1,.145,.009,'黄线',r)
 for s in [-1,1]:
  m.path(g.offset_curve(3.94*s).difference(side.union(decks).union(forecourt)),.159,.17,.013,'黄线')
for x,y,r in [(286.7,57.97,.284),(234,42.65,.284),(374,83.42,.284),(154.55,19.3,.284),(66.8,-4.6,.27)]:
 B=rel(m,x,y,r)
 for j in range(-5,6):B(0,j*.673,.062,2.65,.362,.008,'白线')
m.bake('华夏路 · 交通标线',grounds)
m=Mesh();cs=[];el=[];edges=[]
for f in CTX['roads']:
 t=f['tags'];hw=t['highway']
 if t.get('tunnel') in ('yes','building_passage') or 'construction'in t:continue
 g=line(f);w=rwidth(f)
 if t.get('bridge') and hw not in ('footway','path','cycleway','steps'):
  z=9.23 if hw.startswith('trunk') else (4.5 if g.intersects(WA) else .14)
  if z>1:
   el.append(g.buffer(w*.5,cap_style=2));m.slab(g.buffer(w*.5,cap_style=2),z,'路面',z-1.24,'混凝土')
   for s in (-1,1):
    m.path(g.offset_curve(s*(w*.5-.17)),z+.32,.32,.72,'浅灰')
   if w>5:
    for x,y,r in along(g,31):
     m.box(x,y,z*.5-.61,1.8,w*.44,z-1.14,'混凝土',r);m.box(x,y,z-1.78,2.26,w*.83,1.15,'混凝土',r)
   for j in range(1,round(w/3.47)):
    for x,y,r in along(g,7,-w*.5+3.47*j):m.box(x,y,z+.02,3,.14,.023,'白线',r)
   continue
 cs.append(g.buffer(w*.5,quad_segs=3))
 if w>=8:edges.append((g,w))
crd=union(cs).difference(WA)
m.slab(crd.buffer(1.8,quad_segs=2).difference(WA),-.023,'石板')
m.slab(crd,.018,'路面')
for g,w in edges:
 for j in range(1,round(w/3.47)):
  for x,y,r in along(g,7,-w*.5+3.47*j):m.box(x,y,.026,3,.145,.01,'白线',r)
m.bake('中山北路 · 内环高架及城市路网',city)
m=Mesh()
for f in D['barriers']:
 t=f['tags'];p=line(f);h=num(t.get('height'),.85 if t['barrier']=='hedge' else 1.9)
 if t.get('fence_type')=='chain_link' or f['id'] in [383036514,377439632]:continue
 if t['barrier']=='hedge':
  if f['closed'] and geo(f).area<100 and t.get('area')=='yes':m.slab(geo(f),h,'绿篱',.008)
  else:m.path(p,h*.5,.64,h,'绿篱')
 elif t['barrier']=='wall':
  m.path(p,h*.5,.29,h,'混凝土');m.path(p,h,.36,.11,'压顶')
 else:
  for z in (.18,h*.52,h):m.path(p,z,.055,.065,'深金属')
  for x,y,r in along(p,2.2):m.box(x,y,h/2,.12,.12,h+.2,'深金属',r)
m.bake('灌木篱 · 围墙与护栏',grounds)
log('site')
