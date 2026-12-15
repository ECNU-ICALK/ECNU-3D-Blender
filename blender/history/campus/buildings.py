SKIP={116940064,377338602,375219023,375219025,375219026,375220467,375220469,375220470,375220471,377602110,113655498,375893612,375944085}
twins={375232310,375232311,375232312,375232313,377487691,377487689,375232314,375232316}
names={5699952:'图书馆',116940017:'理科大楼 · 裙房',114518346:'理科三馆 · 地理馆',114518334:'理科三馆 · 北翼',114518343:'理科三馆 · 南翼',114518345:'化学馆',116940064:'办公楼',116940055:'办公楼东翼',116940018:'办公楼西翼',113655484:'文科大楼',116940015:'三馆西侧教学楼',377707518:'地理科学学院旧楼',114518347:'历史建筑组团',114518352:'物理楼',375969083:'大礼堂北侧附楼',116941136:'电化教学楼',380040189:'游泳馆',116940046:'第八宿舍',114518363:'宿舍楼',376043967:'东门辅楼',116940051:'第二宿舍',379334544:'第十九宿舍',379334543:'第二十宿舍',380977543:'创新创业大楼',116941148:'华东师大中学校长培训中心'}
historic={114518334,114518343,114518346,116941145,116940064,116940055,116940018,114518345,377707518,114518347,375969083}
red={116940064,116940055,116940018,375969083,5699952,114518347,114518352,377707518}
pal={'#d5c8b7':'浅砂','#cdaa9d':'浅褐','#bfc6ca':'浅灰','#8c9293':'青灰','#d5c1b9':'暖灰','#7d827e':'灰瓦','#e1997b':'赤陶','#a47c6d':'金棕','#85b3de':'天光','white':'素白','#f8f5d8':'象牙'}
def roof(m,p,z,ht,typ,rc,wall,across,detail=True):
 x,y,l,w,r=frame(p)
 if across:r+=pi/2;l,w=w,l
 l+=.9;w+=.9
 a=l/2;b=w/2;h=z+ht
 def xyz(u,v,z):return (*pos(x,y,r,u,v),z)
 B=rel(m,x,y,r)
 if typ=='round':
  for j in range(21):
   v=-b+2*b*j/21;v2=v+2*b/21
   h1=h-ht*(v/b)**2;h2=h-ht*(v2/b)**2
   m.face([xyz(-a,v,h1),xyz(a,v,h1),xyz(a,v2,h2),xyz(-a,v2,h2)],rc)
   for s in [-1,1]:m.face([xyz(s*a,v,z),xyz(s*a,v,h1),xyz(s*a,v2,h2),xyz(s*a,v2,z)],wall)
   if detail:B(0,v,h1,l,.087,.097,'压顶')
  return
 e=a if typ=='gabled' else (max(.01,a-b*.85) if typ!='pyramidal' else .01)
 A,F,G,H=xyz(-a,-b,z),xyz(a,-b,z),xyz(a,b,z),xyz(-a,b,z)
 J,K=xyz(-e,0,h),xyz(e,0,h)
 m.face([A,F,K,J],rc);m.face([G,H,J,K],rc)
 m.face([F,G,K],rc if e!=a else wall);m.face([H,A,J],rc if e!=a else wall)
 B(0,0,z-.115,l,w,.23,'深褐' if detail else rc)
 if detail:
  B(0,0,h+.015,2*e+.33,.27,.23,'灰瓦')
  for s in [-1,1]:
   B(0,s*b,z-.13,l+.12,.14,.17,'灰瓦')
   for f in [-1,1]:
    m.tube(xyz(s*a,f*b,z),xyz(s*e,0,h),.119,'黑瓦' if e!=a else '压顶',6)
   if l>9:
    for j in range(1,round(b/.55)):
     k=j/round(b/.55);B(0,s*b*k,h-ht*k+.014,2*(e+(a-e)*k),.055,.052,'黑瓦')
def archpane(m,x,y,r,z,w,h,ma):
 # arcuated fanlights with a masonry surround
 def point(u,v,a):return (*pos(x,y,r,u,v),a)
 rad=w*.5;base=z+h-rad
 for off,rr,mm in [(-.04,rad+.1,'金棕'),(-.065,rad,ma)]:
  m.face([point(-rr,off,z),point(rr,off,z)]+[point(rr*cos(i*pi/12),off,base+rr*sin(i*pi/12)) for i in range(13)],mm)
 B=rel(m,x,y,r);B(0,-.088,base,w,.069,.075,'门窗');B(0,-.091,z+h*.5,.068,.059,h,'门窗')
 B(0,-.1,z,w+.27,.245,.108,'石材')
def panes(m,p,base,z,fl,style,wall,building,detail):
 ht=z-base
 if ht<2.28 or p.area<20:return
 fl=max(1,min(fl,round(ht/2.45)));dz=ht/fl
 ww=style in ['strip','tower','lib','glass','fin','redtower','gym']
 trim='素白' if style in ('classic','lib','fin','strip','redtower') else ('门窗' if style=='brick' else '浅灰')
 dark='门窗' if style=='brick' else '深金属'
 palette=['玻璃','灰窗','深窗','玻璃','浅窗','暗窗'] if style!='glass' else ['蓝窗','碧窗','天光','蓝窗']
 p2=orient(p.simplify(.27),sign=1)
 principal=frame(p)[2]
 for ring in [p2.exterior,*p2.interiors]:
  for (x,y),(a,b) in zip(ring.coords,ring.coords[1:]):
   l=hypot(x-a,y-b);r=atan2(b-y,a-x)
   if l<2.25 or (l<5.4 and style!='glass' and not detail):continue
   B=rel(m,x,y,r)
   nx=max(1,round((l-.6)/(3.5 if style in ('brick','classic') else (2.55 if ww else 3.2))))
   dx=(l-(.54 if ww else .92))/nx
   wid=min(dx*(.964 if ww else .637),3.5 if ww else 2.18)
   if style=='fin':wid=dx*.785
   if style=='brick':wid=min(dx*.515,1.82)
   if l<principal*.34 and not ww and nx>1 and style not in ('brick','classic'):nx=max(1,nx-1);dx=(l-1.15)/nx
   if detail and l>5:
    B(l*.5,-.066,base+.295,l,.21,.55,'暖灰' if style!='brick' else '金棕')
    B(l*.5,-.105,z-.26,l+.12,.29,.19,trim)
    if style in ('lib','classic','fin','redtower','gym','glass') or (style=='brick' and l>=22):
     step=1 if style in ('fin','gym') else (3 if style=='lib' else 2)
     for i in range(0,nx+1,step):
      u=l*.5+(i-nx*.5)*dx
      B(u,-.19,base+ht*.5,.33 if style!='lib' else .46,.38,ht+.14,trim if style!='brick' else '老砖')
   for j in range(fl):
    sill=base+j*dz+dz*(.21 if ww else .225)
    wh=dz*(.752 if style=='brick' else .61 if style in ('fin','classic') else .49 if ww and style!='glass' else .82 if style=='glass' else .57)
    if detail and l>5 and (ww or style in ('classic','dorm')):
     B(l/2,-.086,base+j*dz+.052,l+.1,.24,.145 if style!='strip' else .27,trim)
    if style=='redtower' and detail and j>3 and l>9:
     B(l/2,-.096,sill-.43,l,.22,1.01,'红墙')
    if ww and detail:B(l*.5,-.023,sill+wh*.5,l-.46,.061,wh+.095,dark)
    for i in range(nx):
     u=l*.5+(i+.5-nx*.5)*dx
     ma=C(palette)
     if style=='brick' and j==fl-1 and building in [116940018,116940055,375969083] and detail:
      archpane(m,*pos(x,y,r,u,0),r,sill,wid,wh,ma);continue
     if detail and not ww:
      B(u,-.041,sill+wh*.5,wid+.19,.14,wh+.17,dark if style=='brick' else trim)
      if R()<.07 and style!='brick':ma='帘'
     v=-.12 if detail else -.054
     def pt(uu,zz):return (*pos(x,y,r,uu,v),zz)
     m.face([pt(u-wid*.5,sill),pt(u+wid*.5,sill),pt(u+wid*.5,sill+wh),pt(u-wid*.5,sill+wh)],ma)
     if detail:
      if not ww:B(u,-.14,sill-.06,wid+.32,.32,.11,'石材')
      if style=='fin':B(u+dx*.5,-.31,base+(j+.5)*dz,.155,.64,dz,'浅砂')
      if style in ('fin','brick','classic','lib') or wid>1.2:
       B(u,-.143,sill+wh*.5,.052,.064,wh,dark if style in ('brick','lib','classic') else trim)
      if style in ('brick','classic','lib','dorm'):
       B(u,-.15,sill+wh*.695,wid,.067,.062,dark)
      if style=='dorm' and l>12 and (i%2==0) and j>0 and R()<.65:
       B(u+wid*.5+.26,-.31,sill+.14,.72,.51,.52,'混凝土')
       B(u+wid*.5+.26,-.57,sill+.14,.56,.039,.395,'铅')
   if detail and l>16 and base<1 and fl>=2 and style not in ('fin','glass','gym'):
    u=l*.5
    B(u,-.225,1.44,3.43,.56,2.81,trim)
    B(u,-.541,1.37,2.86,.099,2.49,'深窗')
    B(u,-.62,1.37,.11,.11,2.49,'钢')
    B(u,-.91,2.87,4.02,1.91,.21,trim)
    for k in range(3):B(u,-1.12+k*.32,.078+k*.105,3.83-k*.14,1.16,.14,'石材')
def structure(m,f,building,style,defaultwall,detail=True,ctx=False):
 t=f['tags'];bid=building['id'];id=f['id']
 geom=geo(f)
 if geom.area<.033:return
 h0=num(t.get('min_height'),num(t.get('building:min_level'))*3.)
 levels=round(num(t.get('building:levels')))
 fl=levels or (round(num(t.get('height'))/3.24) if 'height'in t else 0)
 typ=t.get('roof:shape','flat')
 if not fl:fl=1 if geom.area<100 else 2 if geom.area<300 else 3 if bid in historic or bid==116941150 else 5 if not ctx else 6
 if id in (375407312,375407313):fl=18
 if id==114518349:fl=6
 if bid==114518346 and id==375546577:fl=4
 if id==116940015:fl=4
 if id==375904184:fl=30
 if ctx and not levels and 'height' not in t and geom.area<290:fl=3
 floorht=3 if fl>=9 or style=='dorm' or ctx else (3.72 if bid in historic else 3.39)
 h=num(t.get('height'),floorht*fl)
 if h<=h0:h=h0+max(.22,3*(fl-round(h0/3)))
 if h-h0>3.99 and levels and h0>1:fl=max(1,round((h-h0)/3.15))
 if bid==380040189 and typ=='round':h=13
 if building['tags'].get('building')=='roof' or t.get('building:part')=='roof':h0=max(h0,h-.3)
 wall=pal.get(t.get('building:colour'),defaultwall)
 if t.get('building:material')=='glass':style='glass';wall='玻璃'
 if bid in historic or style=='lib':wall=defaultwall if h-h0>4 else '浅灰'
 if bid==113655484 and id in (375407312,375407313,375407316):style='fin';wall='浅褐'
 if bid==375904202 and id==375904184:style='redtower';wall='素白';detail=True
 if id==375904184:h0=15;fl=25
 if id==378156070:h=8.83
 if id==375234012:h=8.9
 if id==375234016:h=12.7
 if id==375234010:h=12.9
 if id==375407314:h0=56.8
 if bid==116940017 and id in twins:return
 if bid==116940017 and style!='glass':wall='砂岩'
 if bid==113655495 and id==376097698:typ='round';h0=23.8;h=28.85;t={**t,'roof:height':'4.75'}
 if bid in (514669207,2812444) and id in (514669207,2812444):return
 if h>2 and typ=='flat' and 'roof:shape' not in t and (id==116940015 or id==114518342 or (ctx and style=='dorm' and fl<8 and R()<.48 and geom.area/oriented_bounds(geom).area>.88)):typ='hipped'
 for p in polys(geom.simplify(.057)):
  if p.area<.018:continue
  x,y,l,w,r=frame(p)
  if w<.04:continue
  big=p.area>105 and w>5
  pitched=typ in ('hipped','gabled','mansard','pyramidal','round') and p.area/(l*w)>.69 and l<260 and w>1.2
  rh=min(num(t.get('roof:height'),min(w*.235,4.5)),(h-h0)*.96) if pitched else 0
  if pitched and 'height' not in t:h+=rh
  if bid==114518346 and id==375546577:rh=3.8;h=18.9
  z=h-rh
  rc=('灰瓦' if bid in (114518346,114518334,114518343,114518345,116941145) else '浅瓦' if bid in red or bid in historic else C(['浅瓦','灰瓦','青瓦','赭瓦'])) if pitched else ('卷材' if big else '混凝土')
  if typ=='round':rc='青灰'
  if bid in (5699952,113655495) and h-h0<=2.55:wall='浅灰'
  if h-h0<1 and h0<.05:wall='石材';rc='石材'
  pl=p
  if pitched and h-h0-rh<.48:pl=p.buffer(-.04)
  m.slab(pl,z,rc,h0 if h0 else .01,wall)
  if pitched:roof(m,p,z,rh,typ,rc,wall,t.get('roof:orientation')=='across',detail)
  elif h>3 and big and detail:
   for ring in [p.exterior,*p.interiors]:
    m.path(ring,z+.185,.205,.405,'压顶')
    m.path(ring,z+.405,.253,.067,'浅灰')
   if h>8 and h-h0>4 and bid not in (113655495,116940017,114518345,114518346) and w>=8:
    # roof access, ventilation equipment and aluminium screens
    B=rel(m,x,y,r)
    for k in range(min(8,max(1,round(p.area/265)))):
     u=U(-.36,.36)*l;v=U(-.25,.25)*w
     if p.contains(Pt(*pos(x,y,r,u,v)).buffer(2)):
      if k==0:B(u,v,z+.94,4.2,3.05,1.88,wall);B(u,v,z+1.95,4.62,3.49,.15,'混凝土')
      else:
       B(u,v,z+.39,1.92,1.04,.78,'压顶');B(u,v,z+.794,1.65,.85,.038,'铅')
       for s in [-1,1]:m.tube((*pos(x,y,r,u+s*.42,v),z+.801),(*pos(x,y,r,u+s*.42,v),z+.846),.337,'深金属',8)
  if z-h0>=2.5 and (detail or ctx or p.area>80) and w>1.2 and not (bid==380040189 and z<2):
   panes(m,p,h0,z,max(1,fl),style,wall,bid,detail)
def campus_buildings():
 random.seed(314)
 parents=collections.defaultdict(list)
 for f in D['parts']:parents[f['parent']].append(f)
 for b in D['buildings']:
  i=b['id'];p=geo(b);x,y=p.centroid.coords[0];t=b['tags'];m=Mesh()
  if i in SKIP or i==114518346:continue
  name=names.get(i,t.get('name', '公寓' if t['building']=='residential' else '教学楼' if t['building']=='school' else '校舍'))
  style='dorm' if t['building'] in ('residential','dormitory') else 'block'
  wall=C(['浅砂','象牙','浅褐','暖灰','浅灰','浅米'])
  if i in historic:style='classic';wall='素白'
  if i in red:style='brick';wall=C(['老砖','赤陶'])
  if i==116940064:wall='赤陶'
  if i==5699952:style='lib';wall='老砖'
  if i in (113655495,116940017,116941138,116940019):style='strip';wall='浅灰'
  if i==113655495:style='gym';wall='浅灰'
  if i==113655484:wall='浅砂'
  if i==114518345:wall='浅灰'
  if i in (114518352,114518336):style='classic';wall='老砖'
  if i in (116941148,2812444):style='fin'
  if x>100 and y<-150:style='dorm'
  if i==116940015:wall='灰砖'
  parts=parents[i]
  pieces=([b] if b['coverage']<.68 else [])+parts
  for f in pieces:
   structure(m,f,b,style,wall,p.area>40 and not (y<-160 and x>92))
  if not m.v:continue
  o=m.bake(name+'  ·  '+str(i),core if i in historic|{116940017,113655495,113655484,5699952} else blds,(x,y,0))
  o['OSM ID']=str(i);o['OSM parts']=len(parts)
 log('campus')
def surroundings():
 random.seed(604)
 parents=collections.defaultdict(list)
 for f in CTX['parts']:parents[f['parent']].append(f)
 m=Mesh()
 for idx,b in enumerate(CTX['buildings']):
  p=geo(b);i=b['id'];x,y=p.centroid.coords[0];t=b['tags']
  if p.area<27 or p.area>32000 or p.distance(camp)>920:continue
  style='dorm' if t['building'] in ('residential','apartments','yes') else 'strip'
  wall=C(['外环灰','银沙','褐灰','浅米','暖灰','浅米','浅褐'])
  parts=parents[i];pieces=([b] if b['coverage']<.7 else [])+parts
  for f in pieces:
   if geo(f).area>22:structure(m,f,b,style,wall,False,True)
  if len(m.f)>36000 or i==375904202:
   m.bake('城市肌理 · '+str(idx),city);m=Mesh()
 m.bake('城市肌理 · 街坊',city)
 log('context')
campus_buildings()
surroundings()
