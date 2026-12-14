"""这一程，我带你　/　原创导演版配乐、车铃与环境拟音
Python 3 + NumPy 2. 96 seconds, stereo, 48 kHz. No external samples.
The piano and bowed section develop the physical synthesis previously used
for 同学，这边. This score, orchestration, reed, pulse and Foley are new.
Use: python3 compose.py. Outputs score.wav, foley.wav and bell.wav.
"""
import wave
from pathlib import Path
import numpy as np

R = 48000
N = R * 96
B = 1.0      # timings below are in seconds
tau = 2*np.pi
rng = np.random.default_rng(19305126)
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
    for i,amp in enumerate((.97,.62,.33,.175,.11,.087,.073,.045,.023,.019,.01),1):
        fm=f*i*(1+stretch*i*i)**.5
        a=amp*(.82+.32*v)**min(5,i-1)
        if n<48 and i>1:a*=1.24
        if pizz:a*=.66
        rate=(.55+.0045*max(n-50,0)**1.5+.097*i**1.24)*(2.3 if pizz else 1)
        u=t*tau*fm
        phase=rand(-.5,.5)
        strike=.71*np.exp(-t*rate)+.29*np.exp(-t*rate*.42)
        x+=np.sin(u+phase+.018*i*np.exp(-t*40))*strike*a*(.75+.25*np.cos(t*tau*.00218*fm))
    x*=gate(t,.006,.42)*env(t,0,1,B*hold,.9,B*hold+.51,.01)
    x+=.047*noise(len(t),260,1730)*np.exp(-t*39)*gate(t,.002,.01)
    x+=.049*resonant(t,[104,197],[24,28],[.95,.45])*gate(t,.006,.01)
    snd(start,x,v*(.101 if n>=60 else .090),np.clip((n-59)*.012,-.31,.31) if pan is None else pan)
def bow(at,n,v,d,bias):
    # Independent intonation, bowing and vibrato per desk. Table synthesis keeps
    # upper partials linked to pitch and gives the sections slightly different tone.
    for desk in range(3):
        f=hz(n+rand(-.047,.047))
        t=timeline(B*d+rand(.29,.53))
        start=at*B+rand(-.096,.053)
        pan=np.clip(bias+(desk-1)*.28+rand(-.08,.08),-.85,.85)
        vib=np.sin(t*tau*rand(4.4,5.55)+rand(0,tau)+.2*flutter(t,.29))
        inc=f/R*(1+.0014*flutter(t,.24)+.0035*vib*env(t,0,.03,.48,.80,t[-1],.35)-.013*np.exp(-t*22))
        ph=np.remainder(np.cumsum(inc)*2048,2048)
        harmonics=np.arange(1,min(48,int(9200/f))+1)
        fm=f*harmonics
        wood=.47+.39*np.exp(-((fm-470)/240)**2)+.29*np.exp(-((fm-1250)/540)**2)+.094*np.exp(-((fm-2480)/750)**2)
        amp=wood*rand(.78,1.13,len(fm))*harmonics**(-.84)*np.exp(-(fm/(2050+v*950))**2)
        spec=np.zeros(1025,complex)
        spec[harmonics]=1024*amp*np.exp(1j*rand(0,tau,len(fm)))
        table=np.fft.irfft(spec)
        table=np.append(table,table[0])
        l=ph.astype(np.int32)
        x=table[l]+(table[l+1]-table[l])*(ph-l)
        x+=.016*noise(len(t),920,3380)
        x*=env(t,0,0,.22,.46,min(.69,t[-1]*.42),1,max(t[-1]*.45,t[-1]-.52),.81,t[-1],0)
        x*=.96+.056*flutter(t,.165)
        snd(start,x,.035*v,pan)
def chime(start,f,v,pan,tau_decay=1):
    t=timeline(2.65*tau_decay)
    y=resonant(t,[f,f*2.004,f*2.724,f*3.941,f*5.13],[r/tau_decay for r in [1.33,1.7,2.8,4.9,6.3]],[1,.28,.13,.06,.055])
    snd(start,y*gate(t,.0012,.42),v,pan)
def reed(start,n,d,v=1,p=.14,breath=False):
    """A breathy single reed. The odd harmonics predominate. Transients
    rise unevenly and the pitch only settles after the tongue releases."""
    t=timeline(d+.125)
    vib=np.sin(tau*t*rand(4.9,5.45)+rand(0,tau)+.17*flutter(t,.096))
    pressure=(1+.035*flutter(t,.063)+.041*vib)*env(t,0,0,.048,.73,min(d*.53,.22),1,d*.82,.94,d,.63,d+.12,0)
    pitch=hz(n+rand(-.033,.033))*(1-.012*np.exp(-t*25)+.0032*vib*clamp((t-.10)*3.9)+.0009*flutter(t,.093))
    phase=tau/R*np.cumsum(pitch)
    a=np.zeros_like(t)
    for i,amp in enumerate((1,.22,.49,.082,.179,.054,.059,.023,.036),1):
        fm=i*hz(n)
        response=.72+.31*np.exp(-((fm-930)/333)**2)+.20*np.exp(-((fm-1970)/450)**2)
        a+=np.sin(phase*i+.09*i)*amp*response*np.exp(-(fm/3230)**2)*(1-.32*np.exp(-t*14))**i
    a+=.029*noise(len(t),710,3510)+.083*noise(len(t),1150,4330)*np.exp(-t*41)
    snd(start,a*pressure*gate(t,.02,.063),(.092 if start<72 else .071)*v,p)
    if breath:
        q=timeline(.25)
        snd(start-.234,noise(len(q),684,2640)*np.sin(np.pi*q/.25)**1.3,.0037*v,p)
def clamp(x): return np.clip(x,0,1)
def articulation(at,n,v,d,p):
    # An individually bowed spiccato, a little wood at the leading edge.
    t=timeline(d+.105)
    for side in (-1,1):
        f=hz(n+rand(-.054,.054))
        ph=tau*f*(t+.00019*np.exp(-t*36))
        x=0
        for i in range(1,10):
            x+=np.cos(i*ph+rand(-.34,.34))*i**(-.85)*np.exp(-i*1.74*t)*np.exp(-(i*f/2550)**2)
        x*=env(t,0,0,.032,.49,.064,1,.62*d,.72,d,.18,d+.10,0)
        x+=.082*noise(len(t),360,1720)*np.exp(-t*32)*gate(t,.014,.01)
        snd(at+rand(-.012,.012),x,.036*v,p+.18*side)
def drum(at,v,p=.11):
    t=timeline(.8)
    y=.84*np.sin(tau*(67*t-.131*np.exp(-t*52)))*np.exp(-t*7.2)
    y+=.36*resonant(t,[122,177,245,328],[11,14,23,44],[1,.6,.39,.27])
    y+=.54*noise(len(t),130,920)*np.exp(-t*53)
    snd(at,y*gate(t,.004,.12),.085*v,p)
def cymbal(at,d,v):
    t=timeline(d+.88)
    for s in [-1,1]:
        y=noise(len(t),1590,7000)*.51+.18*noise(len(t),610,2500)
        y+=.13*sum(np.sin(t*tau*f) for f in rand(1590,3800,8))
        gain=clamp(t/d)**1.75*np.exp(-2.4*np.maximum(0,t-d))
        snd(at-d,y*gain*gate(t,.13,.45),v*.014,.62*s)
def motif(start,seq,instrument='piano'):
    for entry in seq:
        beat,n,d,v=entry[:4]
        if instrument=='reed':reed(start+beat,n,d,v,breath=len(entry)>4)
        elif instrument=='strings':bow(start+beat,n,v,d,-.42)
        else:key(start+beat,n,v,d)
# Tonal centre F. Two repeated A's, a leap up to D, then C–A–G.
# The second answer moves through B-flat minor. Later the cello plays the
# motif in augmentation while the tyres pick up speed.
voicing={
 'Dm':(38,45,53,57,60,65), 'Dm9':(38,45,53,57,60,64),
 'Bb':(34,41,53,57,62,65),'B6':(34,41,50,55,60,65),
 'F':(29,41,48,57,60,65),'F2':(41,48,53,57,60,67),
 'FA':(33,45,53,57,60,65),'CE':(40,48,52,55,60,67),
 'C':(36,43,52,55,60,64),'Cs':(36,43,53,55,60,65),
 'Gm':(31,43,50,58,62,65),'G7':(31,43,50,59,62,65),
 'Am':(33,45,52,55,60,64),'Bm6':(34,41,49,55,58,65),
 'A7':(33,45,52,55,61,64),'Eb':(39,46,55,58,62,67),
 'BD':(38,46,53,58,62,65),'Cm':(36,43,51,58,60,67),
 'Gm9':(31,43,53,57,58,62),'FC':(36,48,53,57,60,65),
 'F6':(29,41,53,57,62,67),'Bbs':(34,41,50,53,60,65)
}
def chord(s,d,name,a,pulse=0):
    bass,cell,ten,alt,harm,high=voicing[name]
    # Gaps in the upper parts let the soloist and city sound come through.
    bow(s,cell,a*1.14,d,.39)
    bow(s+.023,ten,a*.89,d*.96,.18)
    if a>=.38:bow(s-.073,alt,a*.80,d*.97,-.17)
    if a>=.54:bow(s+.078,harm,a*.63,d*.88,-.36)
    if a>=.76:bow(s+.045,high,a*.52,d*.91,-.49)
    if pulse:
        key(s,bass,.73*a,d+.36,.14)
        if pulse>=2:key(s+.052,cell,.62*a,d*.87,.05)
    if pulse==1:
        key(s+d*.38,ten,a*.52,d*.59)
        key(s+d*.71,alt,a*.42,d*.51)
    if pulse>1:
        figure=([0,.75,1.25,1.5] if pulse==2 else [0,.5,.75,1.25,1.5,1.75])
        for j,f in enumerate(figure):
            if f>d-.17:break
            m=(cell,ten,alt,harm,alt,ten)[j]
            articulation(s+f,m,(.93 if j in (0,3) else .63)*a,.20 if j else .28,.05)
        key(s+.27,ten,.44*a,1.13)
        key(s+.98,alt,.48*a,.94)
        if pulse==3:
            key(s+1.27,harm,.45*a,.95)
            key(s+1.52,ten,.45*a,.62)
        if pulse==3:
            articulation(s+.51,harm,.57*a,.218,-.22)
            articulation(s+1.24,alt,.69*a,.255,-.22)
        drum(s,(.65 if pulse==2 else .94)*a)
        if pulse==3:drum(s+1.52,.34*a,-.16)
def phrase(at,d,seq,vol,pulse):
    for j,(name,a,q) in enumerate(zip(seq.split(),vol,pulse)):
        chord(at+d*j,d,name,a,q)
# 0–6: the question. Leave the first bicycle bell alone.
bow(1.47,53,.16,4.21,.28)
bow(2.09,60,.18,3.40,-.27)
motif(0,[(2.95,57,1.23,.47),(3.28,57,1.05,.35),(3.92,62,1.88,.69),(4.85,60,1.14,.44)])
# 6–16: footsteps in an earlier age. Air around a solo reed.
phrase(6,2.5,'Dm9 Bb FA C',[.34,.4,.39,.37],[0,1,0,1])
key(5.96,45,.33,3.2)
key(6.08,53,.32,2.4)
motif(6,[(.38,57,.26,.77,1),(.72,57,.45,.74),(1.35,62,1.14,.99),
         (2.52,60,.49,.84),(3.12,57,.95,.86),(4.28,55,.52,.75),
         (5.15,53,1.41,.79),(6.99,55,.51,.67,1),(7.66,57,.43,.73),(8.29,55,1.09,.74)],'reed')
motif(6,[(3.78,65,1.42,.45),(6.48,60,1.12,.47),(8.99,64,1.08,.43),(9.43,67,.85,.52)])
# 16–26: two parts answer across the path.
phrase(16,2.5,'F2 CE Dm B6',[.49,.51,.53,.54],[1,1,1,0])
motif(16,[(0,69,1.97,.73),(1.84,67,.96,.61),(2.55,64,1.10,.58),(3.76,67,1.53,.69),
          (5.06,65,1.92,.78),(6.92,62,.82,.63),(7.69,60,1.24,.71),(8.94,57,1.26,.59)])
motif(16,[(.57,60,1.36,.56),(2.49,55,1.71,.53),(4.03,57,1.36,.69),
          (5.56,53,1.47,.48),(7.51,55,2.1,.62)],'strings')
# 26–36: pencil on paper. The little seconds under the tune become the pedals.
phrase(26,2.5,'Gm FA Bm6 Cs',[.37,.44,.56,.61],[1,0,1,1])
motif(26,[(.38,58,.61,.67,1),(1.14,62,.88,.78),(2.04,65,1.02,.91),(3.18,60,1.21,.68),
          (4.92,61,1.14,.8,1),(6.32,58,.84,.61),(7.6,55,1.49,.76)],'reed')
motif(26,[(.13,50,1.73,.39),(2.51,45,2.19,.54),(2.76,53,1.51,.38),(4.13,57,1.14,.4),
          (7.99,62,1.05,.58),(8.79,60,.91,.54),(9.41,64,.72,.55)])
for j,(s,n) in enumerate([(32.38,41),(33.31,43),(34.0,48),(34.63,52),(35.18,55),(35.62,60)]):
    articulation(s,n,.39+.057*j,.24,.17)
cymbal(36.01,1.58,.39)
print('First four scenes complete',flush=True)
# 36–60: from the pedals to the gate. The pulse has moved from 96 to 120.
phrase(36,2,'F CE Dm Bb FA C',[.68,.62,.71,.66,.61,.72],[2,2,2,2,1,2])
motif(36,[(0,69,.51,.82),(.5,69,.5,.72),(1,74,1.05,.84),(2.03,72,.95,.78),
          (3.02,67,.96,.61),(4.05,69,1.36,.81),(5.47,65,.65,.69),(6.0,62,1.35,.68),
          (7.47,65,.74,.69),(8.08,60,1.52,.74),(10.04,64,.59,.69),(10.53,67,.5,.68),(11,72,.91,.82)])
motif(36,[(.6,53,1.11,.63),(1.98,55,1.23,.68),(3.85,57,1.82,.82),(5.87,58,1.68,.74),
          (7.96,60,1.66,.67),(9.87,55,1.73,.76)],'strings')
cymbal(47.96,1.61,.49)
phrase(48,2,'Dm Am Bb F2 Gm Cs',[.78,.72,.77,.78,.83,.79],[3,2,3,3,2,2])
motif(48,[(0,69,.63,.84),(.51,69,.59,.66),(1,74,1.03,.94),(2,72,.97,.81),(3,69,.98,.88),
          (4,70,1.56,.92),(5.49,69,.79,.74),(6.04,67,.62,.74),(6.51,65,1.09,.81),
          (8.02,67,1.31,.85),(9.36,70,.61,.8),(10.03,69,.85,.78),(11,67,1.24,.65)])
motif(48,[(0,65,1.84,.67),(2,64,1.59,.68),(4,62,1.09,.73),(5.36,65,1.42,.88),
          (6.99,69,.92,.76),(7.99,70,1.69,.94),(9.99,67,1.27,.72)],'strings')
for s,n in [(49.01,81),(52.12,82),(56.02,79)]:chime(s,hz(n),.009,-.24,.96)
# 60–72: all running figures fall away to expose water, then a woodwind breath.
phrase(60,3,'Dm9 Bb Gm Cs',[.40,.44,.55,.61],[0,1,0,1])
motif(60,[(.32,53,2.1,.4),(1.41,60,1.65,.4),(3.81,65,2.41,.61),
          (6.15,43,3.43,.63),(6.82,50,1.91,.47),(8.14,58,1.86,.55),(10.37,67,1.35,.48)])
motif(60,[(1.13,57,.4,.74,1),(1.66,57,.36,.69),(2.22,62,1.49,.9),(3.95,60,.84,.71),
          (4.87,57,.69,.78),(6.14,55,1.21,.83,1),(7.64,58,1.35,.75),(9.2,60,1.66,.82)],'reed')
bow(69.92,64,.76,1.85,-.36)
cymbal(72.07,2.05,.61)
print('Bicycles and river complete',flush=True)
# 72–84: hope. The subdominant opens out into a second key.
phrase(72,2,'FA Bb Eb BD Cm Cs',[.84,.92,.9,.96,.93,.86],[2,3,2,3,3,2])
motif(72,[(0,69,.68,.88),(.58,69,.5,.75),(1.04,74,1.28,.91),(2.51,72,.94,.83),
          (3.47,70,.88,.71),(4.05,67,1.49,.85),(5.54,70,.78,.71),(6.08,74,.88,.9),
          (7.04,77,1.6,.86),(8.95,75,1.05,.72),(10.08,72,.72,.74),(10.88,67,1.23,.53)])
motif(72,[(0,65,1.8,.80),(1.94,70,1.74,.92),(3.87,67,1.55,.75),
          (5.5,70,1.3,.92),(6.76,74,1.41,.88),(8.14,72,1.74,.86),(9.95,67,1.95,.74)],'strings')
motif(72,[(0,53,1.94,.69),(2,53,1.72,.79),(4,55,1.63,.85),
          (5.91,58,2.0,.87),(7.99,55,2,.78),(10.07,53,1.47,.64)],'reed')
bow(82.62,64,.53,.9,-.15)
# 84–96: The hesitation before the answer, then one last carried box.
bow(83.95,53,.26,3.20,.15)
bow(84.41,60,.21,2.76,-.34)
motif(84,[(.22,57,2.28,.46),(2.68,57,.54,.43),(3.12,57,.44,.39),(3.65,62,1.37,.61),
          (5.04,60,.98,.60),(6.05,57,.84,.54),(7.04,55,1.44,.49),(8.43,53,2.28,.58)])
chord(87.59,2.24,'Bb',.48,0)
chord(89.79,2.34,'Cs',.41,0)
chord(92.34,2.68,'F6',.35,0)
for at,n,v in [(92.23,41,.45),(92.31,48,.41),(92.47,57,.42),(92.53,60,.37),(92.62,65,.47)]:key(at,n,v,2.43)
chime(92.67,hz(77),.006,-.04,1.15)
print('Orchestration complete',flush=True)

# Foley is computed on its own bus, with an independent seed and acoustic.
# Distinct materials start before the edit instead of a recurring transition FX.
rng=np.random.default_rng(19305127)
rand=rng.uniform
def rush(s,d,v,lo,hi,p,attack=.001,end=None):
    t=timeline(d)
    y=noise(len(t),lo,hi)
    if end:y*=np.exp(-t/end)
    snd(s,y*gate(t,attack,d*.42),v,p,fx)
def click(s,v,p,f=1):
    t=timeline(.126)
    y=resonant(t,[f*k for k in (227,399,730,1210,1710,2980)],
      [39,42,60,39,66,94],[.28,.31,.27,.33,.21,.16])
    y+=.45*noise(len(t),1060,4790)*np.exp(-124*t)
    snd(s,y*gate(t,.0006,.022),v,p,fx)
def bell(s,p,v,move=0,interval=.32,detune=1):
    # Struck dome. Two very close pairs of resonances produce the slow metallic
    # shimmer. The ratchet release is quieter and slightly higher than contact.
    for index in range(2):
        at=s+index*interval
        side=p+index*move
        t=timeline(2.87)
        phase=t*(1-.008*abs(move)*t)
        dome=detune*(1+.0024*index)*hz(89)
        freq=np.array([1,1.0037,1.494,1.954,1.964,2.71,3.258,4.167])*dome
        amps=np.array([.61,.38,.13,.27,.16,.182,.152,.084])
        phi=np.array([0,.3,.6,.4,.2,.5,.09,.3])+index*.09
        tone=resonant(phase,freq,[1.65,1.51,4.7,2.37,2.67,4.13,5.7,8.3],amps,phi)
        # The first strike is faintly touched by the second.
        if index==0:tone*=1-.24*clamp((t-interval)*50)
        tone*=gate(t,.00135,.66)
        click(at-.019,v*.62,side,1.12)
        rush(at+.002,.145,v*.21,1021,3116,side,.001,.018)
        gain=v*(.90 if index==0 else 1.05)
        snd(at,tone,gain,np.clip(side+move*t*.84,-.89,.89),fx)
        # A reflection from the opposite side of the road.
        snd(at+.069,tone,-.091*gain,-side,fx)
    click(s+interval+.078,v*.26,p+move,1.19)
def shoes(s,p,v,material=0):
    # Heel, sole, brief scuff and a little grit on the return.
    base=rand(.84,1.07)
    t=timeline(.24)
    sound=resonant(t,np.array([114,230,401,838,970])*base,[22,29,53,76,99],[.76,.39,.18,.16,.15])
    snd(s,sound*gate(t,.004,.06),v,p,fx)
    rush(s,.22,.28*v,106,770,p,.006,.052)
    crunch=rand(.056,.099)
    rush(s+crunch,.18,.117*v,810,2870,p,.018,.067)
    if material==1:
        click(s+.006,.24*v,p,.75)
        rush(s+.012,.13,.19*v,400,1370,p,.002,.034)
    if material==2:
        for j in range(7):rush(s+rand(.001,.071),.029,.17*v,1250,4180,p,.001,.009)
    rush(s+rand(.21,.26),.15,.060*v,710,1720,p,.038)
def walk(s,d,p,q,v,space,material):
    k=0
    t=0
    while t<d:
        f=t/d
        loud=(.55+.45*np.sin(f*np.pi))*(1-.064*(k%2))
        shoes(s+t,p+(q-p)*f,v*rand(.88,1.13)*loud,material)
        t+=space*rand(.947,1.049)*(1+.042*np.sin(4*f))
        k+=1
def page(s,v,p):
    t=timeline(.641)
    y=noise(len(t),620,3830)
    y*=env(t,0,0,.080,.21,.138,.91,.217,.36,.296,.82,.352,.29,.449,.66,.61,0)*(.86+.35*flutter(t,.012))
    y+=.47*noise(len(t),156,690)*np.exp(-((t-.31)/.12)**2)
    snd(s,y,v,p*(.93-.4*t),fx)
    for ofs in (.139,.16,.267,.414,.454):rush(s+ofs,.084,v*.49,2190,5900,p,.001,.019)
    click(s+.49,v*.87,p,.77)
def pencil(s,v,p):
    t=timeline(.176)
    y=noise(len(t),870,5200)
    y*=(.55+.23*flutter(t,.005)+.14*flutter(t,.023))*gate(t,.032,.051)
    mode=1360+245*flutter(t,.06)
    snd(s,y+.17*gate(t,.039,.064)*np.sin(tau*np.cumsum(mode)/R),v,p,fx)
    click(s,v*.53,p,1.31)
def wind(s,d,v):
    for p in [-.74,.74]:
        t=timeline(d)
        y=noise(len(t),88,441)*.86+noise(len(t),1100,3710)*.13
        y*=gate(t,min(.88,d*.13),min(1.8,d*.25))*(.85+.094*flutter(t,.073)+.21*flutter(t,1.31))
        snd(s,y,v,p,fx)
def bird(s,p,v,depth):
    t=timeline(.204)
    pitch=depth*(1860+250*np.cos(21*t)+346*np.sin(31*t))
    x=np.sin(tau*np.cumsum(pitch)/R)
    snd(s,x*gate(t,.021,.121),v,p,fx)
def bus(s,d,v,rev=False):
    t=timeline(d)
    f=(t-.52*d)/d*6
    pos=(1 if not rev else -1)*.73*np.tanh(f)
    Dop=1-.031*np.tanh(f)
    x=tau*np.cumsum(Dop*95)/R
    motor=np.sin(x)+.38*np.sin(2*x+.09)+.23*np.sin(3*x+1.7)
    road=.77*noise(len(t),90,418)+.19*noise(len(t),441,2231)
    snd(s,(.43*motor+road)*gate(t,d*.22,d*.26)/np.sqrt(1+f*f),v,pos,fx)
def cycle(s,d,v,flip=1,accel=0):
    # Bearings, rim and rubber are distinct layers. Closest point is in the
    # middle of the pass, and the spokes speed up on the later ride.
    t=timeline(d)
    q=(t-d*.493)/d*6.5
    pos=flip*np.tanh(q)*.86
    attenuation=gate(t,d*.28,d*.30)/(1+q*q)**.68
    rev=t*(1.63+.71*t/d*accel)+.019*np.sin(5.89*t)
    tread=noise(len(t),181,1130)*(.67+.19*np.cos(tau*rev))+.28*noise(len(t),1230,5230)
    tread*=.94+.05*flutter(t,.028)+.13*flutter(t,.153)
    whirr=.19*np.cos(tau*rev*47)+.28*np.sin(tau*rev*81)
    snd(s,(tread+whirr)*attenuation,v,pos,fx)
    at=.13
    while at<d-.22:
        i=int(at*R)
        click(s+at,v*attenuation[i]*rand(.77,1.46),pos[i],rand(1.26,1.47))
        at+=rand(.032,.046)/(1+accel*at/d*.58)
    for frac in [.219,.467,.527,.649]:
        i=int(frac*d*R)
        click(s+frac*d,v*attenuation[i]*1.53,pos[i],.6)
def lap(s,p,v):
    t=timeline(1.72)
    y=noise(len(t),206,899)+noise(len(t),819,4140)*.29
    y*=gate(t,.184,.96)*(.79+.19*flutter(t,.075))
    snd(s,y,v,p,fx)
    for j in range(60):
        t=timeline(rand(.019,.088))
        f=rand(310,1460)
        z=np.sin(tau*t*f*(1+1.9*t))*np.exp(-t*43)
        snd(s+rand(.023,1.32),z*gate(t,.002,.019),v*rand(.26,1.61),p+rand(-.15,.15),fx)
def cloth(s,p,v):
    for ofs in [0,.179]:
        rush(s+ofs,.32,.75*v,241,1260,p,.078,.179)
        rush(s+ofs,.28,.31*v,1810,3810,p,.047,.16)
# The gate. A bell in F rings in from left of centre.
bell(.17,-.39,.107,.125)
wind(.26,5.74,.0047)
cycle(.38,2.84,.009)
bus(.77,4.96,.0094,True)
cloth(3.57,-.36,.015)
shoes(5.02,.21,.062,1)
# 5.6. A leather case and a lighter canopy of sound.
click(5.58,.059,-.13,.59)
click(5.654,.043,-.14,.87)
cloth(5.647,-.12,.021)
wind(5.38,17.04,.0075)
for s,p,v,h in [(6.15,-.44,.013,.89),(6.49,-.42,.009,1.08),(9.32,.65,.009,.94),
                (12.66,-.75,.011,.96),(12.91,-.72,.009,1.09),(17.2,.55,.009,.96),
                (30.48,-.46,.007,1.08),(61.36,-.61,.011,1.06),(66.06,.54,.011,1),
                (66.44,.56,.0082,.89),(85.01,-.71,.006,.94),(90.54,.68,.0083,1.04)]:
    bird(s,p,v,h)
walk(6.86,7.84,-.27,.18,.035,.562,2)
# 15.6. Someone is late. More shoes arrive from the far side of the road.
walk(15.57,4.14,-.78,.55,.065,.362,1)
walk(15.95,5.32,-.72,.27,.048,.374,2)
walk(16.78,7.99,.51,-.14,.052,.548,1)
walk(21.44,3.48,.4,.7,.049,.47,2)
cloth(22.57,.42,.014)
# 25.6. A notebook opens, then short overlapping graphite strokes.
page(25.58,.039,-.27)
for dt in [0,.114,.292,.465,.63,1.42,1.57,1.713,1.89,2.04,2.282,3.54,3.669,3.84,4.05]:
    pencil(26.43+dt,rand(.010,.018),-.27+.16*dt)
click(30.92,.027,.29,.69)
page(33.28,.024,.39)
walk(31.8,3.14,-.53,.11,.044,.495,1)
# 35.6. The first near pass travels from left to right.
wind(34.91,25.72,.009)
bell(35.596,-.63,.091,.147,.319)
cycle(35.57,5.09,.026,1,.36)
cycle(38.65,6.76,.022,-1,.57)
click(43.22,.056,-.27,.72)
cloth(44.76,-.41,.017)
# 47.6. The freewheel engages just before the next gate. Faster spokes.
for j in range(13):click(47.59+.033*j,.016+.00176*j,-.57+.028*j,1.21+.024*j)
cycle(47.14,5.13,.029,1,.95)
bell(48.93,-.27,.072,.177,.286,1.006)
bus(48.81,7.31,.0138,True)
cycle(53.24,3.88,.019,-1,.93)
cycle(55.72,5.79,.022,1,1.13)
# 59.6. Cut to the river on a lap of water, with intervals of air between.
wind(59.3,12.89,.0072)
for s,p,v in [(59.57,-.57,.019),(60.82,.24,.011),(62.46,-.37,.0099),(64.92,.56,.015),
              (66.09,-.48,.012),(68.41,.31,.011),(70.42,-.46,.015)]:lap(s,p,v)
# 71.6. Two tyres across a seam, the motor fading back behind the hall.
for s in [71.577,71.80]:
    click(s,.06,.28,.54)
    rush(s,.17,.018,69,398,.32,.01,.081)
wind(71.4,12.31,.0086)
cycle(71.63,5.28,.022,-1,.88)
bus(72.65,6.22,.0108)
walk(75.1,5.12,-.31,.12,.045,.469,1)
cloth(80.72,.12,.024)
# 83.6. A different set of shoes approaches. A form opens. The bell recedes.
walk(83.585,1.58,-.51,-.18,.081,.448,1)
page(84.17,.021,-.23)
wind(83.48,12.31,.0073)
cloth(88.36,.23,.022)
walk(90.6,3.46,.13,.49,.041,.537,1)
walk(90.84,3.23,-.14,.36,.037,.556,1)
bell(91.71,.42,.067,.084,.332,1.001)
cycle(90.96,3.87,.012,1,.11)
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
# Two acoustic spaces. Long, dark wood room for strings and a smaller exterior
# reflection for the road, so the Foley doesn't fuse with the orchestration.
orch=tune(orch,[0,-60,20,-34,34,-17,53,-4,93,.5,166,1.13,235,.38,425,-.57,810,.14,
                1600,.68,2730,-.57,3910,-1.34,7400,-3,14100,-10,24000,-30])
orch=hall(orch,.246,1.96)
fx=tune(fx,[0,-60,30,-41,62,-5,99,.51,310,.4,860,.14,1530,-1,2880,-1.72,4990,-1.81,
            8300,-1.64,16800,-14,24000,-30])
fx=hall(fx,.171,1.05)
t=timeline(96)
# Ride the level rather than the pitch of each gesture. Dynamic range is
# deliberately retained for riding the stems against the eventual dialogue.
orch*=env(t,0,.95,6,1.03,14,1.04,19,1.05,26,1.13,31,.98,34,.99,37,.89,43,.89,
           49,.85,55,.83,59,.89,60.6,1.09,69,.97,71.9,.94,76,.89,80,.84,83,.78,
           84,.89,86,1.19,88,1.13,92,1.24,94,1.05,96,.85)
orch*=gate(t,.082,1.98)
fx*=gate(t,.054,1.91)
orch*=.0548/np.sqrt(np.mean(orch**2))
fx*=.0124/np.sqrt(np.mean(fx**2))
out=orch+fx
for name,track in [('score.wav',orch),('foley.wav',fx),('bell.wav',out)]:
    write(name,track)
print('Complete',flush=True)
