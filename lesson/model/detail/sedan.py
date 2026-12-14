"""Original generic silhouettes. Dimensions in metres. +X points forward."""
import math,json
from pathlib import Path
from math import pi,cos,sin
palette={'素白':'d6d8da','釉白':'e0dbcc','漆蓝':'3f627b','浅灰':'aeb2b4','铅':'707779','漆红':'98383b','深金属':'434d54'}
materials=[('车漆','ffffff',17),('车窗','314353',3),('饰条','26272c',0),('轮胎','202024',0),('轮毂','b8babe',9),('尾灯','c82f22',0),('大灯','d6dad9',0),('格栅','17191e',0),('镀铬','9b9c9f',9),('车牌底色','364c67',0),('转向灯','e5a13c',0)]
verts=[];faces=[]
def ring(pts):
 a=len(verts);verts.extend([tuple(round(e,5) for e in p) for p in pts]);return list(range(a,len(verts)))
def join(a,b,m):
 for i in range(len(a)):faces.append([m if type(m)==int else m[i],a[i-1],a[i],b[i],b[i-1]])
def quad(a,b,c,d,m):faces.append([m,*ring([a,b,c,d])])
def box(x,y,z,L,W,H,m):
 a,b=[ring([(x+i*L/2,y+j*W/2,z+k*H/2)for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]])for k in (-1,1)]
 join(a,b,m);faces.extend(([m,*a[::-1]],[m,*b]))
def body():
 last=None
 for z,l,w,r,offset,mat in [(.159,2.017,.785,.19,0,2),(.223,2.125,.839,.24,0,2),(.284,2.16,.872,.235,0,0),(.443,2.205,.89,.26,0,0),(.582,2.199,.897,.25,.0,0),(.699,2.17,.883,.265,0,0),(.772,2.12,.868,.265,-.018,0),(.816,2.035,.842,.281,-.039,0),(.843,1.768,.83,.18,-.115,0),(.866,1.574,.808,.18,-.135,0)]:
  nums=[]
  for i in range(4):
   for j in range(5):
    a=pi*.5*(i+j/4);nums.append((offset+(l-r)*(1 if i in (0,3)else -1)+r*cos(a),(w-r)*(1 if i<2 else -1)+r*sin(a),z))
  now=ring(nums)
  if last:join(last,now,mat)
  else:faces.append([2,*now[::-1]])
  last=now
 faces.append([0,*last])
 # greenhouse. Inset glazing, two separate panes on each side.
 base=[(-1.698,-.713),(-1.56,-.799),(-1.314,-.814),(-.188,-.815),(-.110,-.815),(1.132,-.81),(1.294,-.787),(1.349,-.704)]
 roof=[(-1.031,-.556),(-.943,-.645),(-.814,-.68),(-.20,-.69),(-.119,-.69),(.517,-.678),(.596,-.646),(.64,-.563)]
 last=None
 for t,z,m in [(0,.864,0),(.055,.902,2),(.123,.924,8),(.88,1.357,[1,0,2,1,2,1,2,0,1,0,2,1,2,1,2,0]),(.927,1.38,2),(1.,1.411,0),(1.09,1.443,0)]:
  pts=[(x+t*(a-x),y+t*(b-y)+(max(t-1,0)*.42),z)for (x,y),(a,b)in zip(base,roof)]
  now=ring(pts+[(x,-y,h)for x,y,h in reversed(pts)])
  if last:join(last,now,m)
  last=now
 faces.append([0,*last])
body()
for sign in (-1,1):
 for dx in [-1.316,1.321]:
  def wheel(r,y):return ring([(dx+r*cos(j*pi/12),y*sign,.321+r*sin(j*pi/12)) for j in range(24)])
  b=wheel(.271,.672)
  for r,y,m in [(.315,.71,3),(.321,.85,3),(.297,.90,3),(.251,.914,3),(.216,.917,3),(.207,.919,4),(.183,.903,8),(.065,.908,2),(.055,.923,4)]:
   a=wheel(r,y)
   if sign>0:join(a,b,m)
   else:join(b,a,m)
   b=a
  faces.append([4,*b])
  for j in range(7):
   p=lambda r,t:(dx+r*cos(t+2*j*pi/7),sign*.921,.321+r*sin(t+2*j*pi/7))
   quad(p(.043,-.17),p(.187,-.081),p(.187,.057),p(.043,.38),4)
  old=None
  for r in [.322,.355,.372]:
   now=ring([(dx+r*cos(j*pi/16),sign*(.904 if r<.355 else .896),.315+r*sin(j*pi/16)) for j in range(17)])
   if old:
    for u in range(16):faces.append([2 if r<.36 else 0,old[u],old[u+1],now[u+1],now[u]])
   old=now
 for x in [-1.18,-.015]:
  box(x,.881*sign,.738,.174,.036,.033,8)
 box(.866,.844*sign,.956,.076,.156,.056,2)
 box(.875,.968*sign,.998,.142,.197,.103,0)
 box(.802,.968*sign,.998,.013,.171,.071,1)
 box(0,.89*sign,.333,1.862,.011,.031,8)
 for x in (-.16,.951,-.947):
  box(x,.899*sign,.575,.008,.006,.377,2)
 for tip in (-1,1):
  c=5 if tip==-1 else 6
  quad((tip*2.214,sign*.386,.59),(tip*2.206,sign*.662,.59),(tip*2.178,sign*.662,.714),(tip*2.201,sign*.386,.712),c)
  quad((tip*2.206,sign*.662,.59),(tip*2.129,sign*.813,.604),(tip*2.105,sign*.813,.733),(tip*2.178,sign*.662,.714),c)
  box(tip*2.216,sign*.527,.623,.008,.245,.016,6)
  box(tip*2.181,sign*.699,.638,.048,.089,.054,10)
box(2.198,0,.531,.015,.765,.214,7)
for z in [.472,.533,.594]:box(2.21,0,z,.015,.747,.014,8)
box(-2.207,0,.53,.014,.461,.162,2);box(-2.22,0,.533,.016,.421,.141,9)
box(2.213,0,.382,.017,.394,.124,9)
box(-2.203,0,.572,.017,1.093,.023,8)
data=dict(vertices=verts,polygons=faces,mats=materials,palette=palette)
if __name__=='__main__':
 target=Path(__file__).resolve().parents[2]/'src'/'coachwork.json'
 target.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
 print(len(verts),len(faces))
