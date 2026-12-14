"""Mix the 472-second ECNU journey using Python 3, NumPy and FFmpeg.
TAKES_DIR defaults to assets/voice. It contains takes.json and the listed MP3s.
FFMPEG may name an absolute executable. Outputs go in assets or LESSON_DIR.
Every sound except narration is generated below. No music samples are needed.
"""
import json, math, os, subprocess
from functools import lru_cache
from pathlib import Path
import numpy as np

ROOT=Path(__file__).resolve().parents[1]
ASSETS=ROOT/'assets'
SRC=Path(os.getenv('TAKES_DIR', ASSETS/'voice')).expanduser()
OUT=Path(os.getenv('LESSON_DIR', ASSETS))
OUT.mkdir(exist_ok=True,parents=True)
WORK=ROOT/'build/audio'
WORK.mkdir(exist_ok=True,parents=True)
FF=os.getenv('FFMPEG','ffmpeg')
lesson=json.loads((ASSETS/'lesson.json').read_text(encoding='utf8'))
names=json.loads((SRC/'takes.json').read_text(encoding='utf8'))
# First words of the second caption, adjusted to an actual breath in the recording.
joins=['是在哪儿','一条丽娃河','留下草坪','那时','挨家','大夏和复旦','取名思群堂','这里要',
 '华东师范大学','大家先花','院系调整','把小仪器','过了桥','在这里拍下','同学们回到','一个研究人口',
 '徐中玉','河西','要仿制','难的是','研制了一三','黄丽萍','这是我们','第二年','师生手拉着手',
 '王建磐','导师曹锡华','顺着教鞭','读一本','女儿回忆','近三年后','校门要','二十七年后',
 '叶澜','河西','现在我们','在这条','这次向右','和计算机科学','课连着上','怎样让','拼在一起',
 '一个小动作','硬件实验室','人们又','一堂课','走出校门']
assert len(lesson)==len(names)==len(joins)==47
# Voice masters are 24 kHz. Keep the mix buffer at the same rate, then 2x
# oversample with FFmpeg for the final 48 kHz stereo AAC track.
S=24000
D=472
N=S*D
mix=np.zeros((N,2),'f4')
rng=np.random.default_rng(19511016)
U=rng.uniform
pi=np.pi
def clock(d):return np.arange(round(d*S),dtype='f4')/S
def smooth(x):
    y=np.clip(x,0,1)
    return y*y*(3-2*y)
def place(t,x,volume,pan=0):
    a=round(S*t);b=min(a+len(x),N)
    if a>=b:return
    x=x[:b-a]
    mix[a:b,0]+=x*(volume*math.sqrt(1-pan))
    mix[a:b,1]+=x*(volume*math.sqrt(1+pan))
def sound(t,lo,hi):
    f=np.fft.rfftfreq(len(t),1/S).astype('f4')
    color=smooth((f-lo*.3)/lo)/np.sqrt(1+(f/hi)**6)
    z=np.fft.irfft(color*np.exp(2j*pi*U(0,1,len(f))),n=len(t)).astype('f4')
    return z/z.std()
def hz(n):return 440*2**((n-69)/12)
@lru_cache(36)
def felt(n):
    t=clock(5.8)
    w=2*pi*hz(n)*t
    r=np.zeros_like(t)
    for k,g in enumerate([1,.37,.17,.09,.056,.025,.018],1):
        a=w*k*(1+.000076*k*k)
        r+=g*np.exp(-t*(.35+.085*k**1.35+.005*max(n-51,0)))*(.54*np.sin(a)+.46*np.sin(a*1.00108+.073))
    u=clock(.15)
    r[:len(u)]+=.057*sound(u,215,2800)*np.exp(-49*u)
    return r*smooth(t/.008)*(.61+.39*np.exp(-t*6))
@lru_cache(48)
def strings(n,side):
    t=clock(8)
    f=hz(n)
    x=np.zeros_like(t)
    for k in range(2):
        a=2*pi*f*t*U(.998,1.002)+U(-pi,pi)
        a+=f*(.00042*np.sin(t*U(28,34)+U(0,pi))+.00084*np.sin(t*U(2,6)))
        for i in range(1,8):
            x+=np.sin(i*a+U(-1,1))*(.56/i**1.66)
    return x*(1+.056*np.sin(t*U(4,9)))
def note(t,n,g=.035,d=3.7,pan=None):
    x=clock(d)
    place(max(0,t+U(-.014,.014)),felt(n)[:len(x)]*smooth((d-x)/min(.45,d*.4)),g*U(.96,1.04),.014*(n-60) if pan is None else pan)

# A five-note question in D major. Following 1937 the third falls to
# F natural. The interval returns in 1946, then moves into the cello.
chords=[(38,45,54,61,64),(35,42,50,57,62),(31,43,50,59,66),
        (33,45,52,57,62),(40,47,55,62,66),(37,42,52,57,61),
        (42,50,54,57,62),(33,45,52,55,61),(31,43,50,59,64),
        (38,45,53,57,64),(34,41,50,57,62),(36,43,52,55,62)]
# Chapters have their own tempo and breathing spaces. Negative chord
# numbers are rests, preserving the classroom sounds or narration alone.
chapters=[
 (0,45,[0,2,1,6,2,4,3,7],.69,'river'),
 (45,55,[9,10],.55,'leave'),
 (55,93,[1,3,2,6,4,7,0],.84,'hall'),
 (93,122,[2,6,4,1,3,7],.79,'walk'),
 (122,143,[0,2,-1,1],.48,'still'),
 (143,164,[8,4,1,3],.64,'card'),
 (164,194,[1,5,8,4,1,7],.51,'machine'),
 (194,221,[6,4,3,1,7],.58,'machine'),
 (221,231,[2,0],.75,'hall'),
 (231,241,[0,2,3,0],.63,'dance'),
 (241,271,[1,-1,4,1,2,3],.54,'card'),
 (271,304,[8,6,4,-1,2,7,0],.62,'book'),
 (304,337,[2,6,4,1,2,3],.72,'walk'),
 (337,359,[0,1,2,3],.79,'hall'),
 (359,380,[8,4,2,6],.66,'river'),
 (380,402,[1,5,4,3],.58,'book'),
 (402,424,[2,6,4,3],.47,'machine'),
 (424,445,[1,5,8,3],.47,'machine'),
 (445,464,[2,6,4,7],.83,'home'),
 (464,472,[0,-1],.55,'still')]
motifs=[
 [(0,57),(1,62),(1.5,64),(2.25,66),(3.5,64)],
 [(0,59),(1.5,62),(2.5,69),(3.5,66)],
 [(0,66),(1.5,64),(2,62),(3.25,59)],
 [(0,64),(1,62),(2.5,57)],
 [(0,69),(2,66),(3,62)],
 [(0,71),(1.5,69),(2.5,66),(3.5,62)]]
for start,end,changes,power,kind in chapters:
    dur=(end-start)/len(changes)
    for i,j in enumerate(changes):
        if j<0:continue
        t=start+i*dur
        v=chords[j]
        level=power*(.87+.25*np.sin(pi*(i+.25)/len(changes)))
        tail=min(7.98,dur+1.7)
        z=clock(tail)
        env=smooth(z/1.62)*smooth((tail-z)/1.9)*(.85+.15*np.sin(z*.88-1.5))
        if kind!='dance':
            for k,n in enumerate(v):
                for stereo in (-1,1):
                    place(t,strings(n,stereo)[:len(z)]*env,level*[.022,.014,.014,.013,.007][k],stereo*.67)
        note(t+.025,v[0]+12,.034*level)
        melody=motifs[i%len(motifs)]
        if kind in ('still','book','card'):melody=[(.25,v[-2]),(2,v[-1])]
        if kind=='leave':melody=[(1,v[2]),(3.45,v[1])]
        if kind=='dance':
            melody=[(0,v[3]+12),(1.33,v[2]+12),(2.67,v[4])]
            for q in [1,2]:
                for p in v[2:4]:note(t+dur*q/3,p,.021,.6)
        if kind=='machine':
            melody=[(0,v[2]),(3,v[4])]
            for k,x in enumerate([1,3,2,4,1,3,2,3]):
                note(t+.1+dur*k/8,v[x],.018*level,.84,(-1)**k*.43)
        elif kind in ('walk','hall','home'):
            for k,x in enumerate([1,2,3,2,4]):
                note(t+.08+dur*k/5,v[x],.017*level,1.75)
        if kind=='home' and i<3:melody=[(q,n+12) for q,n in melody]
        if t==464:melody=[(0,57),(1.5,62),(2.5,64)]
        for q,n in melody:note(t+.055+dur*q/4,n,.047*level,3.75 if q<2 else 2.74)
note(468.18,66,.037,3.75)
note(468.56,62,.042,3.35)
# Reflections from the music bus. A short tap chain keeps RAM limited.
for dt,gain in [(.042,.108),(.078,.096),(.132,.082),(.238,.061),(.41,.048),(.73,.028)]:
    delay=round(dt*S)
    for hi in range(N,delay,-S):
        lo=max(delay,hi-S)
        mix[lo:hi]+=mix[lo-delay:hi-delay,::-1]*gain

def air(t,d,g,lo,hi,p):
    z=clock(d)
    place(t,sound(z,lo,hi)*np.sin(pi*z/d)**2*(1+.14*np.sin(5.85*z)),g,p)
def click(t,f,g,p=0,d=.108):
    z=clock(d)
    v=.41*sound(z,360,4490)+np.sin(2*pi*f*z)+.34*np.sin(4.31*pi*f*z)
    place(t,v*np.exp(-z*7/d)*smooth(z/.001),g,p)
for t in [0,9,19,32,42,53,91,104,112,121,139,150,163,221,230,270,293,304,315,326,336,347,357,365,373,443,453,461]:
    air(t,11,.0039,113,612,-.57)
    air(t+.44,10,.0025,322,2450,.52)
for t in [6.1,15.05,32.34,95.02,112.08,119.87,144.42,152.03,278.6,346.3,358.79,370.02,460.42]:
    for j,f in enumerate([2120,1877,2260]):
        z=clock(.198)
        place(t+.211*j,np.sin(2*pi*(z*f-855*z*z+.75*np.sin(z*23)))*np.sin(pi*z/.198)**2,.005,-.42)
for t in [64.1,71.03,101.28,110.96,158.7,161.8,247.85,253.15,257.6,267.4,280.6,287.22,291.43,354.1,367.44,397.7,431.6]:
    for j in range(3):air(t+j*.093,.145+j*.063,[.003,.007,.004][j],699,4333,-.48+.38*j)
for t in [116.8,118.54,359.98,362.84,365.87,368.89]:
    for j in range(5):air(t+.115*j,.33+j*.046,.006/(j+1)**.42,133,891+327*j,.55-j*.22)
for j in range(9):click(135.39+j*.028,1200-40*j,.013,-.36,.044)
for dt,g,f in [(0,.106,316),(.023,.067,790),(.095,.098,201),(.118,.046,850),(.152,.023,466)]:
    click(136.705+dt,f,g,-.14,.138)
for t in [176.3,179.47,181.68,184.55,187.01,188.79,190.5,192.01,207.11]:
    click(t,735,.022,.31)
    click(t+.042,282,.020,.31)
for t,num in [(205.7,7),(207.25,11),(210.91,5),(212.7,9),(214.59,5)]:
    for j in range(num):
        click(t,U(350,600),U(.019,.032),-.36)
        click(t+.042,1024,.013,-.32,.068)
        t+=U(.096,.153)
for j in range(17):click(215.133+.024*j,697+j*17,.013,.22,.046)
for t in [247.8,248.45,265.9,267.69,269.76]:click(t,455,.024,.32)
for j in range(186):
    t=300.32+U(0,3.59)
    g=.014*np.sin((t-300.32)*pi/3.59)**1.52
    z=clock(.126)
    place(t,sound(z,565,U(1492,3722))*np.exp(-z*47)*smooth(z/.003),g,U(-.78,.78))
for j in range(4):
    click(467.7+j*.64,103,.016/(j+1),(-1)**j*.24,.23)
    air(467.7+j*.64,.235,.003/(1+j),184,781,.22)

# Speech follows the score bus. Reserve each tail before ducking, and place
# the caption break at a pause near the hand-edited syntactic boundary.
def decode(f):
    command=[FF,'-loglevel','error','-nostdin','-threads','1','-i',str(f),'-af','highpass=f=76','-f','f32le','-ac','1','-ar',str(S),'-']
    return np.frombuffer(subprocess.check_output(command),dtype='<f4').copy()
def split(text,part,energy):
    chars='，。！？、；'
    def w(s):return sum(1 if c not in chars else (2 if c in '。？！' else .95) for c in s)
    pos=text.index(part)
    offset=w(text[:pos])/(w(text)-2)*len(energy)
    idx=np.arange(len(energy))
    floor=np.maximum(energy,.0003)
    weight=np.convolve(np.log(floor),np.ones(9)/9,'same')+((idx-offset)/30)**2
    # No pause was expected between two parts of a department name.
    if text[pos-1] not in chars:weight+=((idx-offset)/8)**2
    weight[:64]=100;weight[-64:]=100
    return int(np.argmin(weight))*.01
cues=[]
for i,((t,s),file,part) in enumerate(zip(lesson,names,joins)):
    x=decode(SRC/file)
    step=S//100
    energy=np.sqrt(np.mean(x[:len(x)//step*step].reshape(-1,step)**2,axis=1))
    voiced=np.nonzero(energy>.0035)[0]
    first,last=voiced[0],voiced[-1]+1
    # Align first speech energy with the timeline, retain consonant onset.
    a=first-10;b=min(len(energy),last+19)
    assert a>=0
    x=x[a*step:b*step]
    rms=np.sqrt(np.mean(energy[energy>.012]**2))
    x*=.119/rms
    x[:step*2]*=smooth(clock(.02)/.02)
    x[-step*5:]*=smooth(1-clock(.05)/.05)
    # Gentle knee on unusually high individual syllables.
    m=np.abs(x)>.65
    x[m]=np.sign(x[m])*(.65+.158*np.tanh((np.abs(x[m])-.65)/.158))
    end=t+(last-first)*.01
    nexttime=lesson[i+1][0] if i+1<len(lesson) else D
    assert end+.48<nexttime
    j=s.index(part)
    mid=round(t+split(s,part,energy[first:last]),2)
    cues.extend([[t,mid,s[:j]],[mid,round(end+.45,2),s[j:]]])
    # Duck the music early. Return slowly through the next breath.
    lo=round((t-.53)*S);hi=min(N,round((end+1.18)*S))
    now=np.arange(lo,hi,dtype='f4')/S
    wet=smooth((now-t+.53)/.47)*smooth((end+1.18-now)/1.08)
    mix[lo:hi]*=(1-.51*wet)[:,None]
    place(t-.10,x,.94)
    print('%02d %06.2f .. %06.2f .. %06.2f, peak %.3f, %s / %s'%(i,t,mid,end,np.max(np.abs(x)),s[:j],part))
assert ''.join(c[2] for c in cues)==''.join(s for t,s in lesson)
assert all(c[0]<c[1] and c[1]<=n[0] for c,n in zip(cues,cues[1:]))
assert 467<cues[-1][1]<470
mix[:S]*=smooth(clock(1)/.82)[:,None]
mix[-2*S:]*=smooth((1.91-clock(2))/1.7)[:,None]
peak=max(float(np.abs(mix[j:j+S]).max()) for j in range(0,N,S))
mix*=min(1,.829/peak)
print('pre-AAC peak',peak,flush=True)
(OUT/'cues.json').write_text(json.dumps(cues,ensure_ascii=False)+'\n',encoding='utf8')
cmd=[FF,'-loglevel','error','-nostdin','-y','-f','f32le','-ac','2','-ar',str(S),'-i','pipe:0','-ar','48000','-c:a','aac','-b:a','128k','-movflags','+faststart','-t',str(D),str(OUT/'lesson.m4a')]
with subprocess.Popen(cmd,stdin=subprocess.PIPE) as child:
    for j in range(0,N,S):child.stdin.write(mix[j:j+S].astype('<f4',copy=False).tobytes())
    child.stdin.close()
    if child.wait()!=0:raise RuntimeError('AAC encoding failed')
