random.seed(28)
def leaves(n,c):
 a=mat(n,c,.68,0)
 m=M[n];nt=m.node_tree;bs=nt.nodes.get('Principled BSDF')
 bs.inputs['Specular IOR Level'].default_value=.21
 bs.inputs['Subsurface Weight'].default_value=0
 tr=nt.nodes.new('ShaderNodeBsdfTranslucent');tr.location=(0,-280);tr.inputs[0].default_value=rgb(c)
 mix=nt.nodes.new('ShaderNodeMixShader');mix.location=(270,100);mix.inputs[0].default_value=.225
 nt.links.new(bs.outputs[0],mix.inputs[1]);nt.links.new(tr.outputs[0],mix.inputs[2]);out=nt.nodes['Material Output'];out.location=(510,100);nt.links.new(mix.outputs[0],out.inputs[0])
 return a
def palette(name,ss):return [leaves(name+' · '+str(i+1),c)for i,c in enumerate(ss.split())]
pals=[palette('香樟','233915 344919 4d6321 6f8137 84963c'),palette('悬铃木','2f4319 526824 73832f 839b42 9aa84b'),palette('榉树','283e17 364f1c 506f2c 6e8733 95a045'),palette('银杏','606021 848923 929932 b1ac44 beaf41'),palette('水杉','293923 384c29 485d2e 5c7333 758646'),palette('垂柳','4e6429 637934 76933e 8ca248 a2b557'),palette('枫香','4c3022 643722 895137 96532b ab783d')]
def tuft(m,loc,size,pal,density,sz,reed=False):
 # folded, independently oriented sprays along a rounded branch tip
 x,y,z=loc;rx,ry,rz=size
 for _ in range(density):
  a=R()*tau;b=U(-1,1);t=R()**.38;d=sqrt(1-b*b)*t
  xx=x+cos(a)*d*rx;yy=y+sin(a)*d*ry;zz=z+rz*b*t
  r=a+U(-1.35,1.35);w=U(.53,1.21)*sz;l=w*U(1.11,1.86)
  h=l*U(-.65,.7)
  if reed:h=-l*1.65;l*=.38;w*=.56
  co=cos(r);si=sin(r);v=w*U(-.54,.54)
  idx=min(4,max(0,round(1.59+b*.94+t*.54+U(-1.59,1.41))))
  m.face([(xx-co*l,yy-si*l,zz-h),(xx+si*w*.82-co*l*.36,yy-co*w*.82-si*l*.36,zz-v*.86-h*.36),(xx+si*w*.9+co*l*.17,yy-co*w*.9+si*l*.17,zz-v*.9+h*.17),(xx+co*l,yy+si*l,zz+h),(xx-si*w*.94+co*l*.15,yy+co*w*.94+si*l*.15,zz+v*.94+h*.15),(xx-si*w*.68-co*l*.48,yy+co*w*.68-si*l*.48,zz+v*.68-h*.48)],pal[idx])
def smartwood(k,pal,cheap=False):
 m=Mesh();tr='悬铃木' if k==1 else '枝干'
 if k==4:
  m.tube((0,0,-.18),(0,0,9.83),.18,tr,8,.025)
  for j in range(88):
   t=j/88;a=j*2.4+U(-.19,.19);rr=(1.51*(1-t)**.69+.055)*U(.72,1.14);z=1.55+7.94*t;u=rr*cos(a);v=rr*sin(a)
   m.tube((0,0,z),(u,v,z+.61),.048*(1-t*.8),tr,4,.011)
   for i in range(3):
    d=(i+.5)/3;b=rr*(1.3-d*.4)*.325+.062
    tuft(m,(u*d,v*d,z+d*d*.75),(b,b,b+.21),pal,21 if cheap else 74,.076 if not cheap else .15)
 elif k==7:
  for j in range(13):
   u=j*2.4;r=U(.17,.38)
   tuft(m,(r*cos(u),r*sin(u),.4+U(-.13,.15)),(.28,.28,.34),pal,86,.049)
  return m.bake('地被 · '+pal[0].split(' ')[0])
 else:
  lean=(U(-.32,.32),U(-.25,.25));base=U(2.25,3.25)
  m.tube((0,0,-.22),(lean[0]*.5,lean[1]*.5,base*.6),.32,tr,10,.217)
  m.tube((lean[0]*.5,lean[1]*.5,base*.6-.035),(*lean,base+.03),.217,tr,10,.193)
  branches=9 if not cheap else 7
  for j in range(branches):
   a=2.4*j+U(-.33,.33);t=(j+.3)/branches;rr=U(2.35,3.74)*sqrt(1-t*t)
   if k==5:rr*=1.02
   target=V((rr*cos(a),rr*sin(a),U(4.6,5.54)+t*3.66))
   crotch=V((*lean,base));node=crotch.lerp(target,.56)+V((U(-.55,.55),U(-.45,.45),U(-.6,.5)))
   m.tube(crotch,node,.137,tr,7,.085);m.tube(node,target,.086,tr,6,.041)
   for i in range(4):
    aa=a+1.575*i;d=U(.55,1.07);end=target+V((cos(aa)*d,sin(aa)*d,U(-.59,.93)))
    m.tube(node.lerp(target,.61),end,.052,tr,5,.018)
    for j2 in range(3 if not cheap else 2):
     b=aa+j2*2.1;q=end+V((cos(b)*.58,sin(b)*.58,U(-.4,.64)))
     if not cheap:m.tube(end,q,.028,tr,4,.008)
     f=U(.67,1.095) if not cheap else U(.91,1.32)
     tuft(m,q,(f,f,f*.91),pal,196 if not cheap else 51,.113 if not cheap else .25)
     if k==5:
      length=U(1.55,4.38)
      for j3 in range(14):
       t0=j3/14
       tuft(m,(q.x+t0*cos(b)*.48,q.y+t0*sin(b)*.48,q.z-t0*length),(.155,.155,.29),pal,8,.089,True)
  if not cheap:
   for j in range(26):
    a=tau*R();d=U(.2,2.25)
    tuft(m,(cos(a)*d,sin(a)*d,6.7+U(-1.2,1.1)),(1.24,1.24,1.3),pal,91,.17)
 return m.bake(('乔木 · ' if not cheap else '远景 · ')+pal[0].split(' ')[0])
variants={k:[smartwood(k,pals[k]) for j in range(2 if k in (0,1,2,4) else 1)] for k in (0,1,2,3,4,5,6)}
cheap=[smartwood(k,pals[k],True)for k in (0,1,2,4)]
shrubs=[smartwood(7,pals[j])for j in (0,1,2,6)]
log('tree prototypes')
planted=collections.defaultdict(list);plantedCount=0
canopy=col('乔木 · 校园',forest);riverwood=col('水杉与垂柳 · 丽娃河岸',forest);under=col('灌木与林下',forest);outside=col('城市绿化 · 配景',city)
random.seed(1925)
def far(x,y,d):
 u=int(x//6);v=int(y//6);j=ceil(d/6)
 return all((a-x)**2+(b-y)**2>d**2 for i in range(u-j,u+j+1) for k in range(v-j,v+j+1)for a,b in planted.get((i,k),[]))
def plant(x,y,h,k=None,c=canopy):
 global plantedCount
 if k==None:k=C([0,0,1,1,1,2,2,2,3,4,6] if R()<.25 else [0,1,2])
 tree=C(variants[k]);s=h*.1
 if 263<x<329 and 141<y<174:s*=.815
 if 198<x<267 and 96<y<157:s*=.76
 if -60<y<220 and -85<x<91 and k!=4 and W0.distance(Pt(x,y))<5.55 and (int(x+y)%10)<6:
  tree=variants[4][int(x*4)%2];s=max(s,(18+(int(y*14)%55)*.09)*.1);k=4
 w=s*U(.81,1.16)
 if k==4:w*=.98
 o=put(tree,c,x,y,.016,U(0,tau),(w,w*U(.89,1.11),s))
 planted[(int(x//6),int(y//6))].append((x,y));plantedCount+=1
 return o
clearance=union([localpoly(295,158.9,.347,14.5,22.6),localpoly(257,130,.328,12,11),sps.buffer(.15),W0.buffer(.28),B0.buffer(.92),monument.buffer(1),forecourt,main.buffer(-.02),side.buffer(-.24),decks])
sh.prepare(clearance)
for f in D['points']:
 t=f['tags'];x,y=f['pts'][0]
 if t.get('natural')!='tree' or sh.contains_xy(clearance,x,y) or not far(x,y,1.75):continue
 k=4 if t.get('leaf_type')=='needleleaved' else (1 if main.distance(Pt(x,y))<7 else None)
 h=num(t.get('height'),9)*U(1,1.28)
 plant(x,y,h,k)
for f in D['green']:
 if f['tags'].get('natural')=='tree_row':
  for x,y,r in along(line(f),5.9):
   if not sh.contains_xy(clearance,x,y) and far(x,y,3.6):plant(x,y,num(f['tags'].get('height'),9),4 if f['tags'].get('leaf_type')=='needleleaved' else 1)
for f in D['roads']:
 if f['tags']['highway']!='service' or f['tags'].get('bridge'):continue
 a=f['id'] in axis;g=line(f);w=rwidth(f)
 if g.length<18 or f['id'] in (97673850,97673841,97674420):continue
 for s in [-1,1]:
  for x,y,r in along(g,7.65 if a else 8.4,s*(w/2+(1.22 if a else 1.54))):
   if not a and R()<.36:continue
   if not sh.contains_xy(clearance,x,y) and far(x,y,4.4) and not sh.contains_xy(parking,x,y) and not sh.contains_xy(lawn.buffer(-1),x,y):plant(x,y,U(9.5,12.9) if a else U(6.6,11.5),1 if a else None)
for f in D['water']:
 if f['id']==377157810:continue
 river=geo(f);prim=f['id']==5655265
 for x,y,r in along(river.buffer(3.38,quad_segs=3).boundary,4.82):
  if not sh.contains_xy(clearance,x,y) and far(x,y,2.2) and not sh.contains_xy(foot,x,y):
   if prim and x<56 and -259<y<211 and R()<.93:plant(x,y,U(16.5,23.9),4,riverwood)
   else:plant(x,y,U(7.,13.3),C([0,1,2,4,5,5]),riverwood)
 if prim:
  for x,y,r in along(river.buffer(7.35,quad_segs=2).boundary,5.2):
   if not sh.contains_xy(clearance,x,y) and far(x,y,3.25) and not sh.contains_xy(foot,x,y):plant(x,y,U(12.5,21.5),C([1,2,4,4,4]),riverwood)
def scatter(g,d,seed):
 if g.is_empty:return
 a,b,c,d2=g.bounds;rg=np.random.default_rng(seed)
 q=rg.uniform([a,b],[c,d2],(min(170000,int((c-a)*(d2-b)*d)),2));sh.prepare(g)
 for x,y in q[sh.contains_xy(g,q[:,0],q[:,1])]:yield x,y
basegreen=union([woods,scrub,grn]).difference(union([clearance,foot,parking,lawn,monument,rd]))
for g,d,space in [(woods.intersection(basegreen),.14,3.62),(basegreen,.04,4.4)]:
 for x,y in scatter(g,d,69+int(space*10)):
  if far(x,y,space):plant(x,y,U(6.4,13.6),4 if R()<.23 else None)
# Additional crowns where the mapped land cover is missing
vacant=camp.difference(union([clearance.buffer(1.32),walk,rd,forecourt.buffer(4),foot.buffer(.68),parking.buffer(.9),monument.buffer(1.5),lawn.buffer(.72),sps.buffer(1.8)]))
for x,y in scatter(vacant,.032,71):
 if far(x,y,5.16):plant(x,y,U(6.6,12.8))
for x,y in scatter(basegreen,.031,902):
 s=U(1.1,2.54);put(C(shrubs[:3]),under,x,y,0,U(0,tau),(s,s,U(.75,1.68)))
log('planted',plantedCount,len(under.objects))
ctxbuild=union([geo(f) for f in CTX['buildings']])
CTXgreen=union([geo(f) for f in CTX['green'] if f['closed']])
cclear=union([camp,ctxbuild.buffer(1.55),crd.buffer(.7),WA,union([geo(f)for f in CTX['sports'] if f['closed']]),forecourt])
cc=camp.buffer(490,quad_segs=3).difference(cclear)
sh.prepare(cc);sh.prepare(CTXgreen)
def citytree(x,y,h):
 s=h*.1
 put(C(cheap),outside,x,y,-.04,R()*tau,(s,s,s*U(.78,1.17)))
for f in CTX['points']:
 x,y=f['pts'][0]
 if f['tags'].get('natural')=='tree' and sh.contains_xy(cc,x,y):citytree(x,y,U(7,12.4))
for x,y in scatter(cc,.020,906):
 if sh.contains_xy(CTXgreen,x,y):
  if R()<.72:citytree(x,y,U(8.3,16))
 elif R()<.35:citytree(x,y,U(6,13))
log('background planting',len(outside.objects))
