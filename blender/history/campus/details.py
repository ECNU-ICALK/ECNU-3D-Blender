random.seed(489)
def background():
 m=Mesh();apts=collections.defaultdict(list)
 for f in FAR['parts']:apts[f['parent']].append(f)
 for i,f in enumerate(FAR['buildings']):
  p=geo(f)
  if p.area<48 or p.area>42000:continue
  x,y=p.centroid.coords[0]
  t=f['tags'];b=f['id']
  if p.area<320:typ=C([3,4,6,6,7,8])
  elif y>820 or x<-1030:typ=C([5,6,6,7,9,11,12,16,18,23])
  else:typ=C([5,6,6,7,8,10,12])
  h=max(num(z['tags'].get('height'),3.05*num(z['tags'].get('building:levels'))) for z in [f]+apts[b]) or 3.12*typ
  ma=C(['外环灰','浅米','银沙','浅米','褐灰','暖灰'])
  m.slab(p,h,'混凝土',-.055,ma)
  if h>10:
   for q in polys(p.simplify(.8)):
    for (x,y),(a,b) in zip(q.exterior.coords,q.exterior.coords[1:]):
     l=hypot(x-a,y-b);r=atan2(b-y,a-x)
     if l<5:continue
     n=round(h/3.1);dz=h/n
     if l>7 and l<140:
      for j in range(n):
       zz=j*dz+.8
       panes=round(l/4.4)
       for k in range(panes):
        lo=l*(k+.17)/panes;hi=l*(k+.83)/panes
        xx,yy=pos(x,y,r,lo,-.11);aa,bb=pos(x,y,r,hi,-.11)
        m.face([(xx,yy,zz),(aa,bb,zz),(aa,bb,zz+1.6),(xx,yy,zz+1.6)],'灰窗')
   if len(m.f)>47000:m.bake('远景建筑群 · '+str(i),city);m=Mesh()
 m.bake('远景建筑群 · 西北侧',city)
 # Landscaped buffer outside the detailed view
 fg=union([geo(i)for i in FAR['buildings'] if i['closed']])
 cc2=camp.buffer(965,quad_segs=4).difference(union([camp.buffer(487),fg.buffer(1.8),cclear]))
 for x,y in scatter(cc2,.0028,370):
  citytree(x,y,U(8.1,14.2))
background()
def plinth(m,x,y,z,rr,mat):
 m.tube((x,y,z),(x,y,z+.33),rr,mat,10,rr*.925)
def sphere(m,x,y,z,rx,ry,rz,ma,n=10):
 v=[];faces=[]
 for j in range(7):
  b=-pi/2+pi*j/6
  for i in range(n):
   a=tau*i/n;v.append((x+rx*cos(b)*cos(a),y+ry*cos(b)*sin(a),z+rz*sin(b)))
   if j>0:
    k=j*n+i;t=j*n+(i+1)%n;faces.append((k-n,t-n,t,k))
 m.faces(v,faces,ma)
m=Mesh()
for i in D['points']:
 if i['tags'].get('barrier')=='bollard':
  x,y=i['pts'][0];m.tube((x,y,0),(x,y,.54),.175,'石材',14,.143);sphere(m,x,y,.545,.145,.145,.107,'石材',14)
m.bake('文史楼 · 石柱',props)
# East entrance forecourt, granite paving and barrier stones
m=Mesh();r=pi/2+.286;x=398.47;y=90.55;B=rel(m,x,y,r)
for i in range(-20,20):
 for j in range(16):
  B((i+.5)*.945,-5.25-j*.52,.064,.941,.516,.013,C(['混凝土','石材','石材','石材','石材','石材','压顶']) if abs(i+.5)>6.4 else C(['石板','支路','石板','石板']))
for s in (-1,1):
 for j in range(4):
  xx,yy=pos(x,y,r,s*(6.95+j*2),-7.53)
  m.tube((xx,yy,.07),(xx,yy,.135),.342,'铅',20,.345)
  sphere(m,xx,yy,.353,.319,.319,.319,'混凝土',24)
 for i in range(3):
  B(s*14.4,-2.3+i*.25,.58+i*.83,6.5,.6,1.3,'浅灰')
 B(s*14.4,-2.04,2.87,6.57,.92,.13,'石材')
 for j in range(3):
  u,v=pos(x,y,r,s*(13.25+1.5*j),-5.45)
  m.tube((u,v,.06),(u,v,.6),.34,'浅灰',12,.52)
  m.tube((u,v,.56),(u,v,.66),.54,'素白',12)
  for k in range(30):
   a=R()*tau;d=U(0,.44)
   sphere(m,u+cos(a)*d,v+sin(a)*d,.79-d*.18,.127,.129,.142,C(['绿篱','杜鹃','杜鹃','花叶','朱红']),6)
m.bake('正门 · 铺石、侧墙与花钵',props)
# Symbolic water lily rafts and spray, clustered at the bank
m=Mesh()
for i in range(3):mat('荷叶'+str(i),['365928','557130','788b3f'][i],.45)
small=W0.buffer(-.8);sh.prepare(small)
for f in D['water']:
 p=geo(f)
 if p.area<300:continue
 for x,y,r in along(p.buffer(-1.62).boundary,6.1):
  if R()<.70 or decks.distance(Pt(x,y))<2:continue
  for j in range(110):
   t=R()*tau;d=R()**.59;xx,yy=pos(x,y,r,cos(t)*d*U(4.6,9),sin(t)*d*U(1.2,3.9))
   if not sh.contains_xy(small,xx,yy):continue
   z=U(-1.527,-1.435);sz=U(.16,.41);ma='荷叶'+str(random.randrange(3))
   m.face([(xx+sz*cos(t+i*tau/7),yy+sz*sin(t+i*tau/7),z+U(-.031,.031))for i in range(7)],ma)
   if R()<.045:sphere(m,xx,yy,z+.123,.073,.077,.102,C(['花叶','素白']),6)
m.bake('丽娃河 · 沿岸荷叶',riv)
m=Mesh();mat('水花','bdced7',.24,.15)
for i in range(8):
 a,b=pos(28.24,37.12,.27,i*.82-1.51,-1.13);q,w=pos(a,b,.27,0,2.5)
 m.tube((a,b,-1.51),(q,w,-1.51),.073,'铅')
 for j in range(3):
  def jet(k):
   t=k/22;u,v=pos(a,b,.27,(j-1)*.088,5*t)
   return (u,v,-1.53+8.3*t*(1.-t)+U(-.055,.055))
  last=jet(0)
  for k in range(22):
   nxt=jet(k+1);m.tube(last,nxt,.023,'水花',4);last=nxt
for j in [0,2.5]:
 m.tube((*pos(28.24,37.12,.27,-1.83,j-1.13),-1.48),(*pos(28.24,37.12,.27,4.72,j-1.13),-1.48),.09,'铅',6)
m.bake('丽娃河 · 喷泉',riv)
def streetlight(m):
 m.tube((0,0,0),(0,0,.49),.14,'深金属',8,.117)
 m.tube((0,0,.41),(0,0,5.22),.102,'深金属',9,.059)
 m.tube((0,0,4.77),(0,1,5.45),.044,'深金属')
 m.box(0,1.08,5.46,.32,.71,.13,'深金属')
 m.box(0,1.08,5.38,.26,.6,.045,'釉白')
def bench(m):
 for j in range(4):m.box(0,j*.131,.466,1.86,.113,.062,'金棕')
 for s in [-1,1]:
  m.box(s*.734,.19,.212,.096,.41,.424,'深金属')
  m.box(s*.734,.426,.612,.088,.084,.672,'深金属')
 for j in range(3):m.box(0,.42,.61+j*.135,1.86,.065,.113,'金棕')
lamp=preset('华夏路 · 路灯',props,streetlight);seat=preset('沿河长椅',props,bench)
for f in D['roads']:
 if f['id'] in axis and f['id'] not in (97673841,97674420,97673850) and not f['tags'].get('bridge'):
  g=line(f)
  if g.length<21:continue
  for s in (-1,1):
   for x,y,r in along(g,22,s*(rwidth(f)/2+.51)):
    if not sh.contains_xy(main,x,y) and not sh.contains_xy(forecourt,x,y):put(lamp,props,x,y,.022,r+(pi if s>0 else 0))
 elif f['tags']['highway']=='footway':
  for x,y,r in along(line(f),24,1.21):
   if W0.distance(Pt(x,y))<12 and not sh.contains_xy(clearance,x,y):put(seat,props,x,y,.035,r)
# Parked and passing cars, rendered as linked data
def car(color):
 m=Mesh();m.box(0,0,.611,4.36,1.795,.641,color);m.box(0,0,.33,4.2,1.77,.196,'深金属')
 m.box(.02,0,.895,4.15,1.722,.197,color)
 v=[(i,j,.921)for i,j in [(-1.74,-.822),(1.27,-.822),(1.27,.822),(-1.74,.822)]]+[(i,j,1.531)for i,j in [(-1.06,-.714),(.55,-.714),(.55,.714),(-1.06,.714)]]
 for i in range(4):
  j=(i+1)%4;m.face([v[i],v[j],v[j+4],v[i+4]],'深窗' if i%2==0 else '玻璃');m.tube(v[i],v[i+4],.05,color,5)
 m.box(-.253,0,1.542,1.696,1.48,.094,color)
 for s in (-1,1):
  m.box(-.19,s*.76,1.22,.107,.082,.61,'深金属')
  m.box(-2.19,.589*s,.74,.055,.439,.21,'朱红');m.box(2.196,.584*s,.727,.049,.481,.184,'釉白')
  for x in (-1.386,1.379):
   m.tube((x,.77*s,.364),(x,.943*s,.364),.354,'墨',12);m.tube((x,.943*s,.364),(x,.956*s,.364),.19,'钢',10)
 return m.bake('小汽车 · '+color)
cars=[car(z) for z in ('素白','素白','浅灰','铅','深金属','漆红','漆蓝','釉白')]
for g in polys(parking):
 x,y,l,w,r=frame(g)
 for j in range(round(w/11)+1):
  v=(j-round(w/11)*.5)*7.85
  for i in range(int(l//2.62)):
   u=2.62*(i-(int(l//2.62)-1)*.5);xx,yy=pos(x,y,r,u,v)
   if R()<.67 and g.contains(Pt(xx,yy).buffer(1.23)) and not sh.contains_xy(clearance,xx,yy):put(C(cars),props,xx,yy,.022,r+C([pi/2,-pi/2])+U(-.03,.03))
for f in CTX['roads']:
 t=f['tags']
 if t['highway'] not in ['trunk','primary','secondary','tertiary'] or t.get('tunnel') or t.get('highway')=='construction':continue
 h=(9.24 if t['highway']=='trunk' else 4.51 if line(f).intersects(WA) else .042) if t.get('bridge') else .039
 if h!=9.24 and t.get('bridge'):continue
 if line(f).distance(camp)>275:continue
 for x,y,r in along(line(f),U(18,35),C([-1,1])*rwidth(f)*.23):
  if R()<.88 and not sh.contains_xy(forecourt,x,y):put(C(cars),city,x,y,h,r)
# Pedestrians on paths and near buildings
def walker():
 m=Mesh();upper=C(['漆蓝','漆红','浅灰','深金属','釉白','素白','灰蓝']);jean=C(['灰蓝','深金属','墨']);skin='浅褐';s=U(.08,.29)
 for i in (-1,1):
  a=(s*i,i*.102,.084);b=(0,.11*i,.84);m.tube(a,b,.087,jean,6,.116);m.box(a[0]+.047,a[1],.066,.247,.149,.123,'深褐')
  m.tube((.006,i*.209,1.323),(-s*i*.88,i*.239,.88),.076,upper,7,.053)
 m.tube((0,0,.792),(0,0,1.406),.185,upper,9,.226)
 sphere(m,0,0,1.553,.128,.121,.168,skin);sphere(m,-.013,0,1.625,.133,.134,.116,'墨')
 if R()<.56:m.box(-.189,0,1.175,.172,.301,.355,C(['深褐','墨','漆蓝']))
 return m.bake('行人')
people=[walker()for _ in range(12)]
for f in D['roads']:
 g=line(f);w=rwidth(f)
 if g.length<13 or f['tags'].get('bridge'):continue
 for x,y,r in along(g,13 if f['id'] in axis else 32, C([-1,1])*((w/2+.75) if w>4 else .35)):
  if R()<.49 and not sh.contains_xy(B0,x,y) and not sh.contains_xy(W0,x,y) and not sh.contains_xy(forecourt,x,y):
   a=r+C([0,pi])
   put(C(people),props,x,y,.045,a,U(.88,1.08))
   if R()<.31:put(C(people),props,*pos(x,y,r,.22,.56),.044,a,U(.88,1.035))
log('details')
# Scale-dependent grass detail and small ripples
def micro(n,freq,amp,fac):
 mat0=M[n];nt=mat0.node_tree;b=nt.nodes['Principled BSDF'];ln=nt.links.new
 t=nt.nodes.new('ShaderNodeTexNoise');t.location=(-730,-434);t.inputs['Scale'].default_value=freq;t.inputs['Roughness'].default_value=.71;t.inputs['Detail'].default_value=4
 p=nt.nodes.new('ShaderNodeNewGeometry');p.location=(-940,-467);ln(p.outputs['Position'],t.inputs[0])
 d=nt.nodes.new('ShaderNodeBump');d.location=(-350,-436);d.inputs['Strength'].default_value=.65;d.inputs['Distance'].default_value=amp
 ln(t.outputs[0],d.inputs['Height'])
 if b.inputs['Normal'].links:ln(b.inputs['Normal'].links[0].from_socket,d.inputs['Normal'])
 ln(d.outputs[0],b.inputs['Normal'])
 if fac:
  u=nt.nodes.new('ShaderNodeMixRGB');u.location=(-70,313);u.blend_type='MULTIPLY';u.inputs[0].default_value=fac
  v=nt.nodes.new('ShaderNodeMath');v.operation='MULTIPLY';v.inputs[1].default_value=2.1;v.location=(-323,-756);ln(t.outputs[0],v.inputs[0]);ln(v.outputs[0],u.inputs[2]);ln(b.inputs['Base Color'].links[0].from_socket,u.inputs[1]);ln(u.outputs[0],b.inputs['Base Color'])
micro('大草坪',32,.023,1.)
micro('丽娃河',4.55,.039,0.)
micro('石板',9.5,.032,.49)
micro('混凝土',14,.02,.34)
micro('石材',12,.017,.31)
# Instanced, short grass on the foreground lawn
random.seed(89);subgrass=col('大草坪 · 草叶细节',forest)
def turf():
 m=Mesh()
 for j in range(2600):
  x=U(-1.,1.);y=U(-1.,1.);h=U(.043,.097);w=U(.004,.017);a=U(0,tau)
  m.face([(x-cos(a)*w,y-sin(a)*w,0),(x+cos(a)*w,y+sin(a)*w,0),(x+U(-.045,.045),y+U(-.045,.045),h)],C([pals[1][2],pals[1][3],pals[2][2],pals[2][3],pals[2][3]]))
 return m.bake('草叶 · 短剪')
grass=turf()
sh.prepare(lawn)
for i in range(-18,19):
 for j in range(45):
  x,y=pos(294.9,155.7,.347,i*2,-j*2)
  if sh.contains_xy(lawn,x,y) and lawn.boundary.distance(Pt(x,y))>1.35:put(grass,subgrass,x,y,.013,.347+C([0,1.570796,3.141593,4.712389]),(1.015,1.015,U(.46,.77)))
subgrass.hide_viewport=True
