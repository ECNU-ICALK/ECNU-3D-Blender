"""同学，这边！ Original instrumental score and Foley, 12 × 7 s.
Run with Python 3 and NumPy 2. No samples, voices or network access.
"""
import wave
from pathlib import Path
import numpy as np

R = 48000
N = R * 84
B = 7 / 12   # 3/4, four bars per shot
tau = 2*np.pi
rng = np.random.default_rng(511016)
rand = rng.uniform
root = Path(__file__).resolve().parent
orch = np.zeros((2,N))
fx = np.zeros_like(orch)
def timeline(d):
    return np.arange(round(R*d))/R
def env(t,*xy):
    return np.interp(t,xy[::2],xy[1::2])
def gate(t,attack=.012,release=.06):
    return np.minimum(1,t/attack)*np.minimum(1,(t[-1]-t)/release)
def hz(n):
    return 440*2**((n-69)/12)
def snd(start,wave,gain,pan=0,dst=orch):
    first = int(round(start*R))
    if first < 0:
        wave = wave[-first:]
        first = 0
    n = min(wave.size,N-first)
    if n<=0: return
    x = wave[:n]*gain
    if isinstance(pan,np.ndarray): pan=pan[:n]
    theta = (1+pan)*np.pi/4
    dst[0,first:first+n]+=x*np.cos(theta)
    dst[1,first:first+n]+=x*np.sin(theta)
def noise(n,lo,hi):
    f=np.fft.rfftfreq(n,1/R)
    shape=(1-np.exp(-(f/lo)**2))*np.exp(-(f/hi)**2)
    x=np.fft.irfft(np.fft.rfft(rng.standard_normal(n))*shape,n=n)
    return x/(x.std()+1e-9)
def flutter(t,step):
    k=np.arange(0,t[-1]+step,step)
    return np.interp(t,k,rng.normal(0,1,len(k)))
def resonant(t,frequency,rates,vols,phases=None):
    phases = phases if phases is not None else rand(0,tau,len(frequency))
    x=np.zeros_like(t)
    for f,r,a,p in zip(frequency,rates,vols,phases):
        x+=a*np.sin(t*tau*f+p)*np.exp(-r*t)
    return x
def key(at,n,v=1,hold=1.8,pan=None,pizz=False):
    # Felt piano. Two close courses with stretched partials and a quieter tail.
    start=at*B+rand(-.013,.015)
    f=hz(n+rand(-.023,.023))
    t=timeline(min(4.6,hold*B+.83))
    x=0
    stretch=.000065+.000003*abs(n-54)+.00016*max(0,(n-70)/12)
    for i,amp in enumerate((.99,.50,.29,.17,.094,.112,.055,.040,.018,.016,.009),1):
        fm=f*i*(1+stretch*i*i)**.5
        a=amp*(.82+.32*v)**min(5,i-1)
        if n<48 and i>1:a*=1.24
        if pizz:a*=.66
        rate=(.55+.0045*max(n-50,0)**1.5+.097*i**1.24)*(2.3 if pizz else 1)
        u=t*tau*fm
        phase=rand(-.5,.5)
        strike=.71*np.exp(-t*rate)+.29*np.exp(-t*rate*.42)
        x+=np.sin(u+phase+.018*i*np.exp(-t*40))*strike*a*(.8+.2*np.cos(t*tau*.0024*fm))
    x*=gate(t,.004,.42)*env(t,0,1,B*hold,.9,B*hold+.51,.01)
    x+=.034*noise(len(t),210,1430)*np.exp(-t*39)*gate(t,.002,.01)
    x+=.049*resonant(t,[104,197],[24,28],[.95,.45])*gate(t,.006,.01)
    snd(start,x,v*(.101 if n>=60 else .090),np.clip((n-59)*.012,-.31,.31) if pan is None else pan)
def bow(at,n,v,d,bias):
    # Independent intonation, bowing and vibrato per desk. Table synthesis keeps
    # upper partials linked to pitch and gives the sections slightly different tone.
    for desk in range(3):
        f=hz(n+rand(-.047,.047))
        t=timeline(B*d+rand(.29,.53))
        start=at*B+rand(-.155,.042)
        pan=np.clip(bias+(desk-1)*.28+rand(-.08,.08),-.85,.85)
        vib=np.sin(t*tau*rand(4.4,5.55)+rand(0,tau)+.2*flutter(t,.29))
        inc=f/R*(1+.0014*flutter(t,.24)+.0035*vib*env(t,0,.03,.48,.80,t[-1],.35)-.013*np.exp(-t*22))
        ph=np.remainder(np.cumsum(inc)*2048,2048)
        harmonics=np.arange(1,min(48,int(9200/f))+1)
        fm=f*harmonics
        wood=.47+.39*np.exp(-((fm-470)/240)**2)+.29*np.exp(-((fm-1250)/540)**2)+.094*np.exp(-((fm-2480)/750)**2)
        amp=wood*rand(.66,1.12,len(fm))*harmonics**(-.92)*np.exp(-(fm/(1900+v*760))**2)
        spec=np.zeros(1025,complex)
        spec[harmonics]=1024*amp*np.exp(1j*rand(0,tau,len(fm)))
        table=np.fft.irfft(spec)
        table=np.append(table,table[0])
        l=ph.astype(np.int32)
        x=table[l]+(table[l+1]-table[l])*(ph-l)
        x+=.012*noise(len(t),1010,2950)
        x*=env(t,0,0,.22,.29,min(.93,t[-1]*.44),1,t[-1]-.64,.76,t[-1],0)
        x*=.94+.065*flutter(t,.165)
        snd(start,x,.044*v,pan)
def chime(start,f,v,pan,tau_decay=1):
    t=timeline(2.65*tau_decay)
    y=resonant(t,[f,f*2.004,f*2.724,f*3.941,f*5.13],[r/tau_decay for r in [1.33,1.7,2.8,4.9,6.3]],[1,.28,.13,.06,.055])
    snd(start,y*gate(t,.0012,.42),v,pan)
def melody(start,notes):
    for beat,n,gain,length in notes:key(start+beat,n,gain,length)
# D major. The opening pickup A–D–E returns over the gate and at the handoff.
chords={
 'D':(38,45,54,57,62,66), 'A3':(37,45,52,57,61,64),
 'Bm':(35,42,54,57,62,66), 'DA':(33,45,54,57,62,66),
 'G':(31,43,50,59,62,66), 'D3':(30,42,50,57,62,66),
 'Em':(40,47,52,55,59,62), 'A4':(33,45,52,57,62,64),
 'A':(33,45,52,57,61,64), 'Fm':(30,42,49,57,61,64),
 'G6':(31,43,50,55,59,64), 'Bm9':(35,42,50,57,61,66)
}
bars=[
 'D D D D', 'D A3 Bm DA', 'G D3 Em A4', 'Bm Fm G A',
 'D Fm G A', 'D A3 Bm DA','G D3 Em A', 'Bm9 DA G A4',
 'G A Bm D3','G D3 Em A4','D A3 Bm G6','D D D D'
]
intensity=[.21,.54,.54,.63,.86,.75,.62,.58,.76,.85,.99,.37]
bows=[.14,.35,.40,.54,.72,.62,.49,.52,.75,.89,1.12,.34]
for seq,prog in enumerate(bars):
    for idx,name in enumerate(prog.split()):
        k=seq*12+idx*3
        low,bass,ten,alt,mid,hi=chords[name]
        v=intensity[seq]*[1,.87,.93,.92][idx]
        a=bows[seq]*[1,.91,1,.95][idx]
        if seq in (0,11):
            if idx==0:
                bow(k,50,a,8.5,.10)
                bow(k,57,a*.8,8,-.39)
                if seq:
                    key(k,38,.68,6.8)
                    key(k+.09,57,.41,6)
                    key(k+.17,66,.52,5)
                    chime(77.18,hz(74),.014,-.35,1.37)
            continue
        if seq==1 and idx==2:
            key(k,bass,.27,1.7)
        elif seq==4:
            key(k,low,.84*v,1.25,pizz=True)
            key(k+.05,bass,.68*v,1.48)
            for n in (ten,alt):
                key(k+1+rand(.01,.045),n,v*.55,.76,pizz=True)
                key(k+2+rand(.02,.056),n,v*.37,.76,pizz=True)
        else:
            key(k,low if seq not in (1,2) else bass,.78*v,3.65)
            if seq in (3,5,8,9,10):
                key(k+.52,bass,.48*v,2.82)
            key(k+1.025,ten,v*.47,2.09)
            if not (idx==3 and seq in (2,5,7,10)):
                key(k+1.55,alt,v*.46,1.7)
                if seq in (8,9,10):
                    key(k+2,mid,v*.49,1.23)
                    key(k+2.52,alt,v*.47,.92)
        bow(k,bass,a*1.19,3.05,.44)
        bow(k,ten,a*.85,3,.17)
        if seq!=1:bow(k,alt,a*.85,2.88,-.14)
        bow(k,mid,a*.79,2.9,-.52)
        if seq>=8 or seq==4:bow(k,hi,a*.61,3.1,-.31)
melody(0,[(3,57,.48,2.4),(5,62,.8,3.4),(6,64,.62,2.1),(8,66,.83,4),(10,64,.44,1.8)])
melody(12,[(0,62,.85,3.7),(2,69,.8,2.6),(3,68,.76,2.4),(5,64,.67,2.2),(6,66,.78,3.4),(9.45,62,.7,2),(10.9,57,.54,1.9)])
melody(24,[(0,59,.8,2.5),(1,62,.63,2.1),(2,66,.73,2),(3,69,.85,3.25),(5,66,.59,1.7),(6,64,.77,2.48),(7.9,62,.64,2.8),(9,57,.62,2.5),(10,61,.49,1.88)])
melody(36,[(0,62,.82,2.6),(1.5,66,.6,1.56),(2,69,.75,2.8),(4,64,.81,2.2),(5,61,.67,2),(6,59,.87,2.4),(7.5,62,.64,1.6),(8,66,.69,2.2),(9,64,.81,2.4),(11,57,.77,1.1)])
melody(48,[(0,62,.96,1.72),(1.5,64,.7,1),(2,66,.75,2.14),(3,69,1.02,2.82),(5,61,.59,1.1),(6,62,.97,1.86),(7.5,66,.76,1.32),(8,71,.89,1.26),(9,69,.92,2.34),(10.5,64,.78,1.07),(11,61,.64,1.08)])
melody(60,[(0,62,.91,3),(2,69,.81,1.96),(3,64,.87,2.3),(4.5,69,.65,1.55),(6,66,.88,2.25),(7,64,.53,1.4),(8.03,62,.66,1.33),(9,57,.69,2.8)])
melody(72,[(0,59,.68,2.8),(2,62,.59,1.7),(3,66,.73,2.9),(5,62,.65,1.7),(6,59,.78,2.7),(7,64,.65,2.12),(9,61,.61,2.23),(11,57,.45,1.14)])
melody(84,[(0,66,.85,3.31),(2.62,64,.59,1.33),(3.62,62,.62,2.6),(6,59,.77,2.84),(7.63,62,.64,1.9),(9,64,.76,2.83),(11,69,.57,1.22)])
melody(96,[(0,71,.88,3),(2,66,.67,1.46),(3,69,.82,2.2),(5,64,.76,1.86),(6,66,.86,2.4),(7.5,69,.68,1.54),(8.5,71,.66,1.24),(9,74,.85,3.45)])
melody(108,[(0,71,.94,2.55),(1.56,69,.63,1.51),(2,66,.69,1.17),(3,69,.92,3.31),(5,62,.76,1.77),(6,64,.94,2.6),(7.5,67,.66,1.4),(8,71,.72,1.2),(9,69,.88,2.1),(10.52,64,.66,1.57),(11,61,.76,1.34)])
melody(120,[(0,62,1.02,2.3),(1,64,.74,2.1),(2,66,.93,2.18),(3,69,.96,2.6),(4.6,71,.72,1.53),(5,73,.77,1.37),(6,74,.96,3.91),(8.6,69,.71,1.87),(9,67,.74,2.38),(10.6,64,.51,1.65)])
melody(132,[(0,62,.83,5.85),(4,57,.39,3.1),(6.1,62,.48,4.45)])
for when,n,v,d in [(49.3,69,.49,4.52),(53.4,64,.40,4.9),(59.2,62,.49,4.7),(63,67,.48,3.05),(64.75,66,.51,3),(66.5,64,.55,3),(68.25,69,.62,3),(70,74,.57,4.2),(72.6,73,.54,1.55),(73.5,74,.64,3.4),(75.25,71,.57,1.9)]:
    bow(when/B,n,v,d,-.39)
for when,n in [(8.23,81),(16.03,81),(28.12,74),(31.67,74),(36.21,81),(49.2,78),(54.3,76),(61.3,81),(70.11,74),(73.61,86)]:
    chime(when,hz(n),.009,.38)
print('Orchestration complete',flush=True)
# Foley. All rates, resonant modes and envelopes below are synthetic.
def rush(s,d,v,lo,hi,p,attack=.001,end=None):
    t=timeline(d)
    y=noise(len(t),lo,hi)
    if end:
        y*=np.exp(-t/end)
    snd(s,y*gate(t,attack,d*.42),v,p,fx)
def clack(s,v,p,f=1):
    t=timeline(.109)
    y=resonant(t,[f*k for k in (260,498,880,1120,1500,3170)],[31,48,66,43,40,83],[.22,.34,.35,.31,.18,.12])
    y+=.45*noise(len(t),840,4150)*np.exp(-130*t)
    snd(s,y*gate(t,.00058,.024),v,p,fx)
def bicycle(s,v,p,tune=1):
    t=timeline(2.22)
    y=resonant(t,tune*np.array([1169.4,1174.8,1749.9,2452,2464,3180,4342]),[1.78,1.92,5.2,3.49,2.42,5.84,7.66],[.54,.42,.17,.17,.26,.15,.10])
    snd(s,y*gate(t,.0012,.51),v,p,fx)
    clack(s-.015,v*.4,p,1.17)
def step(s,v,p):
    t=timeline(.195)
    y=np.sin(tau*(137-185*t)*t)*np.exp(-33*t)
    snd(s,y*gate(t,.004,.04),v,p,fx)
    rush(s,.25,.38*v,142,700,p,.012,.057)
    rush(s+.027,.15,.21*v,1700,4100,p,.013,.076)
def page(s,v,p):
    t=timeline(.524)
    y=noise(len(t),730,4450)
    y*=env(t,0,0,.093,.25,.133,.9,.165,.35,.282,.9,.31,.47,.409,.37,.52,0)*(.79+.40*flutter(t,.009))
    y+=.32*noise(len(t),143,720)*np.exp(-((t-.22)/.082)**2)
    snd(s,y,v,p,fx)
    for ofs in (.095,.13,.224,.264,.389):
        rush(s+ofs,.084,v*.51,2510,6930,p,.001,.016)
    clack(s+.374,v*.91,p,.78)
def breeze(s,d,v):
    for p in [-.74,.74]:
        t=timeline(d)
        y=noise(len(t),140,790)*.76+noise(len(t),1200,3500)*.12
        y*=gate(t,.79,1.64)*(.88+.09*flutter(t,.07)+.22*flutter(t,1.12))
        snd(s,y,v,p,fx)
def bird(s,p,v,depth):
    t=timeline(.21)
    pitch=depth*(1800+280*np.cos(24*t)+380*np.sin(39*t))
    x=np.sin(tau*np.cumsum(pitch)/R)
    snd(s,x*gate(t,.029,.15),v,p,fx)
def paddle(s,p,v):
    t=timeline(1.74)
    y=noise(len(t),211,1044)+noise(len(t),750,4107)*.22
    y*=gate(t,.21,.96)*(.8+.24*flutter(t,.076))
    snd(s,y,v,p,fx)
    for _ in range(52):
        t=timeline(rand(.019,.095))
        f=rand(248,1490)
        z=np.sin(tau*t*f*(1+1.3*t))*np.exp(-t*48)
        snd(s+rand(.12,1.46),z*gate(t,.003,.018),v*rand(.23,1.38),p+rand(-.16,.16),fx)
breeze(0,13,.007)
for s,h,p in [(0.26,.91,-.71),(0.53,1.04,-.68),(5.55,1.03,.72),(5.84,.96,.74),(12.6,.86,-.66),(35.62,.92,-.43),(36.02,1,-.44),(50.34,1.05,.72),(50.59,.9,.73),(76.48,1.02,.46),(76.84,1.14,.48),(80.07,.88,-.57)]:
    bird(s,p,.009,h)
bicycle(.62,.067,-.39,1.005)
for i in range(6):step(.88+.57*i,.031,.41-.12*i)
# Old camera shutter, counterweight and film advance.
clack(11.431,.037,.15,.73)
clack(11.50,.143,.15,1.17)
rush(11.506,.089,.066,1250,5780,.24,.0007,.015)
clack(11.559,.133,.15,.75)
clack(11.64,.061,.14,.94)
for i in range(14):clack(11.971+.014*i+.00038*i*i,.018,.29,1.3-.022*i)
page(14.36,.046,-.39)
page(17.81,.035,.27)
page(18.27,.029,.27)
for i in range(6):
    clack(20.36+.038*i,.016,-.38,1.11)
clack(21.35,.134,-.46,.54)
clack(21.435,.091,-.48,1.34)
for i in range(10):
    clack(21.57+i*.117+rand(-.009,.013),.036,.36,.72)
for i in (24.14,24.36,26.42):
    clack(i,.079,.21,.57)
    clack(i+.053,.041,.22,.96)
t=timeline(6.83)
hum=.68*np.sin(tau*50*t)+.28*np.sin(tau*100*t)+.16*np.sin(tau*200*t)+noise(len(t),75,350)*.46
snd(21.41,hum*gate(t,.18,.79),.013,.29,fx)
# A dance remembered. Three sets of shoes, slightly different timing.
breeze(27.68,13.9,.0057)
for i in range(12):
    for p in [-.43,-.24,.51]:
        step(28+i*B+rand(-.023,.039),rand(.73,1.18)*(.038 if not i%3 else .019),p)
bicycle(35.63,.083,-.27,.993)
bicycle(35.96,.059,-.10,1.003)
rush(36.02,1.62,.009,170,850,.25,.156)
page(42.67,.039,.31)
# Movement between two campuses. A passing motor and air on tires.
t=timeline(5.39)
mix=env(t,0,0,.86,.23,1.84,.68,2.64,1,3.27,.52,5.39,0)
engine=(.72*np.sin(tau*93*t*(1-.022*t))+.28*np.sin(tau*186*t*(1-.022*t)))
passing=(engine*.58+.63*noise(len(t),93,431)+.19*noise(len(t),330,2360))*mix
snd(43.57,passing,.027,.76*np.tanh((t-2.61)*1.16),fx)
clack(47.28,.028,.21,.61)
clack(47.82,.018,.14,.51)
breeze(48.61,8.49,.0065)
paddle(49.31,.41,.019)
paddle(51.84,-.47,.016)
paddle(54.22,.29,.018)
for i,s in enumerate([56.4,56.52,56.74,56.89,57.105,57.18,57.36,57.55,58.14,58.25,58.46,58.57,58.71,59.21,59.76,59.85,60.17,60.43,60.51,61.68]):
    p=rand(-.23,.33)
    clack(s,.043 if i!=19 else .079,p,rand(.61,.99))
    clack(s+rand(.074,.091),.017,p,rand(1.22,1.4))
breeze(62.44,21.56,.0078)
for i in range(9):step(69.92+.524*i,.021,.40-.11*i)
bicycle(79.24,.043,.58,.998)
print('Foley complete',flush=True)

def tune(x,points):
    f=np.fft.rfftfreq(x.shape[1],1/R)
    db=np.interp(f,points[::2],points[1::2])
    return np.fft.irfft(np.fft.rfft(x)*10**(db/20),n=x.shape[1])
def hall(x,wet,rt):
    only=x.mean(axis=0)
    out=x.copy()
    t=timeline(rt)
    for ch in range(2):
        diffuse=(noise(len(t),401,5000)*np.exp(-9.4*t/rt)+noise(len(t),106,1600)*np.exp(-6.4*t/rt))
        diffuse*=np.minimum(1,np.maximum(0,(t-.029)/.055))
        diffuse/=np.sqrt(diffuse@diffuse)
        for sec,a in [(.016,.22),(.024,.20),(.036,.32),(.057,.19),(.066,.24),(.085,.14)]:
            diffuse[round((sec+rand(-.003,.003))*R)]+=a
        m=N+len(t)
        out[ch]+=wet*np.fft.irfft(np.fft.rfft(only,m)*np.fft.rfft(diffuse,m),n=m)[:N]
    return out
def write(name,x):
    print(name, 'rms, peak', *(np.round(20*np.log10(a),2) for a in (np.sqrt((x*x).mean()),np.abs(x).max())), flush=True)
    with wave.open(str(root/name),'wb') as file:
        file.setparams((2,2,R,N,'NONE','not compressed'))
        file.writeframes((np.clip(x.T,-1,1)*32767).round().astype('<i2').tobytes())
orch=tune(orch,[0,-65,26,-29,42,-9,66,-2,93,1,153,1,214,-.5,410,-1.3,680,0,1260,1,2400,.5,4900,-2,8300,-4,16600,-14,24000,-30])
orch=hall(orch,.46,2.78)
fx=hall(fx,.28,1.15)
t=timeline(84)
fade=gate(t,.069,2.05)
orch*=fade*env(t,0,.76,6,.91,12,.94,19,.89,25,.91,30,.92,39,.85,43,.84,51,.89,59,.94,67,1,73,1.05,76.65,.91,77.65,.64,84,.52)
fx*=fade*1.88
out=orch+fx
gain=.0585/(np.mean(out**2)**.5)
for name,w in [('instrumental.wav',orch),('foley.wav',fx),('score.wav',out)]:
    write(name,w*gain)
print('Complete',flush=True)
