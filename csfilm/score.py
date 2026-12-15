"""《从数学馆到理科大楼》 · 在同一条河上

本片原创配乐。开场提问的四个音是 C、F、G、A，结尾再推到高音 D。
钢琴与箫音色分句应答，拨弦节奏从造机段延续到当代实验室。
使用 Python 3 和 NumPy 运行本文件即可合成，不需要下载音色。
传入 --cuts shots.json 可重新对齐镜头。--frames 可单独调整总帧数。
Run python3 score.py with NumPy. Output is score.wav, stereo 48 kHz PCM.
Optional --frames changes the duration while preserving bar counts.
Pass --cuts shots.json to read a revised edit and synchronize the music.
No audio assets. The procedural strings, piano and hall build on the
synthesis code in this project's 《差一个孔》. All note sequences are new.
"""
import argparse
import json
from pathlib import Path
from functools import lru_cache
import wave
import numpy as np

R = 48000
N = 0
tau = 2*np.pi
rng = np.random.default_rng(195819722023)
u = rng.uniform
mix = None
def hz(n):
    return 440*2**((n-69)/12)
def axis(d):
    return np.arange(round(d*R),dtype=float)/R
def rise(t,start,duration):
    return np.clip((t-start)/duration,0,1)
def curve(t,attack,release):
    return np.minimum(rise(t,0,attack),1-rise(t,t[-1]-release,release))
def motion(t,dt):
    x=np.arange(0,t[-1]+dt*1.01,dt)
    return np.interp(t,x,rng.standard_normal(x.size))
def noise(t,low,high):
    # Draw the noise spectrum directly. Pad the transform to a power of 2.
    m=1<<(len(t)-1).bit_length()
    f=np.fft.rfftfreq(m,1/R)
    sp=rng.standard_normal(f.size)+1j*rng.standard_normal(f.size)
    sp*=np.minimum(1,(f/low)**2)*np.exp(-.66*(f/high)**2)
    x=np.fft.irfft(sp)[:len(t)]
    return x/x.std()
def emit(s,x,gain,pan=0):
    i=round(s*R)
    if i<0:
        x=x[-i:]
        i=0
    n=min(x.size,N-i)
    if n<1:return
    a=(pan+1)*np.pi*.25
    mix[0,i:i+n]+=x[:n]*(gain*np.cos(a))
    mix[1,i:i+n]+=x[:n]*(gain*np.sin(a))

# A felt hammer, three stretched piano strings and soundboard resonances.
# Keep multiple decays of each key in memory. Damp individual notes later.
@lru_cache(maxsize=64)
def sample(n,colour):
    keyed=colour in ('pp','mf')
    soft=colour=='pp'
    f=hz(n+u(-.012,.012)+.011*max(0,(n-70)/10))
    t=axis(5.2 if keyed else 1.43)
    z=np.zeros_like(t)
    if keyed:
        partials=[1,.68,.41,.21,.154,.122,.070,.055,.042,.029,.023,.012]
        stiffness=.000045+.0000017*abs(n-53)+.000090*max(0,(n-67)/10)
        decay=.48+.0094*max(0,n-53)**1.36
        hammer=.7 if soft else 1
    elif colour=='pizz':
        partials=[1,.65,.39,.18,.08,.061,.022,.014,.009]
        stiffness=.000014
        decay=3.9+.072*max(0,n-48)
        hammer=.94
    else:
        partials=[1,.48,.31,.19,.11,.087,.043,.025]
        stiffness=.000052
        decay=2.04+.019*max(0,n-48)
        hammer=.75
    for k,a in enumerate(partials,1):
        tone=f*k*np.sqrt(1+stiffness*k*k)
        w=tau*tone*t
        if keyed:
            rate=decay+.132*k**1.19
            volume=(.79*np.exp(-rate*t)+.21*np.exp(-rate*.39*t))
            volume*=.75+.25*np.cos(.00192*w)
            weight=u(.94,1.04)*(.877 if soft else .961)**(k-1)
            weight*=.84 if k==1 and n<53 else 1
            if k==1 and n<43:weight*=.65
            z+=a*weight*volume*np.sin(w+u(-.32,.32)+.029*k*np.exp(-t*36))
        else:
            # Bowed section playing pizzicato and nylon harp have distinctly
            # different plucking points and their own body impulse.
            z+=a*np.sin(w+u(-.56,.56)+.039*k*np.exp(-t*45))*np.exp(-(decay+.82*k**1.41)*t)
    z+=hammer*.064*noise(t,270,1640 if keyed else 2490)*np.exp(-t*52)
    for b,g in [(99,.067),(187,.051),(385,.029),(649,.020)]:
        z+=g*np.sin(tau*b*t)*np.exp(-t*(23+b*.028))
    return (z*curve(t,.0045 if keyed else .0019,.14)).astype(np.float32)
def play(s,n,v=.6,d=1.5,pan=None,kind='key'):
    if pan is None:pan=np.clip((n-60)*.015,-.38,.35)
    if kind=='key':kind='pp' if v<.57 else 'mf'
    x=sample(n,kind)
    hold=min(len(x)-1,int(d*R))
    tail=min(len(x)-hold,int((.32 if kind in ['pp','mf'] else .11)*R))
    x=x[:hold+tail].copy()
    x[hold:]*=np.linspace(1,0,tail,dtype=np.float32)**1.53
    emit(s+u(-.010,.011),x,v*u(.090,.101),pan)
def drop(s,n,v):
    # A very soft wooden mallet doubles the top of selected chords.
    t=axis(2.41)
    x=np.zeros_like(t)
    for k,a,r in [(1,1,2.4),(2.002,.24,4.6),(3.97,.097,6.2),(8.11,.043,11.8)]:
        x+=a*np.cos(t*tau*hz(n)*k)*np.exp(-r*t)
    x+=.09*noise(t,760,3400)*np.exp(-72*t)
    emit(s,x*curve(t,.004,.43),v*.041,-.24)

# In the bowed section the changing bow speed affects the upper harmonics
# first. A moving crossfade between two phase-locked tables models this.
def table(amps,phases,position):
    spec=np.zeros(1025,complex)
    spec[1:len(amps)+1]=1024*amps*phases
    buf=np.fft.irfft(spec)
    buf=np.append(buf,buf[0])
    j=position.astype(np.int32)
    return buf[j]+(buf[j+1]-buf[j])*(position-j)
def bow(s,n,v,d,p,solo=False,short=False):
    count=1 if solo else (2 if short else 4)
    spread=.145 if short else .18
    for j in range(count):
        f=hz(n+u(-.041,.041))
        pan=p+spread*(j-(count-1)*.5)+u(-.032,.032)
        t=axis(d+u(.05,.089) if short else d+u(.17,.35))
        s0=s+u(-.014,.014) if short else s+u(-.075,.058)
        vibrato=(.0039 if solo else .00284)*np.sin(tau*u(4.65,5.65)*t+u(0,tau)+.23*motion(t,.13))
        vib=rise(t,.043,.27)*curve(t,.014,.23)
        freq=f*(1+vibrato*vib+.00136*motion(t,.14)-(.026 if solo else .011)*np.exp(-32*t))
        pos=np.remainder(np.cumsum(freq)*2048/R,2048)
        h=np.arange(1,min(46,int(8900/f))+1)
        fm=f*h
        body=.43+.69*np.exp(-((fm-(420 if n<57 else 525))/261)**2)
        body+=.35*np.exp(-((fm-1174)/477)**2)+.34*np.exp(-((fm-2660)/690)**2)
        gain=body*u(.69,1.19,h.shape)*h**(-.94)
        phase=np.exp(1j*u(-np.pi,np.pi,h.shape))
        if short:
            y=table(gain*np.exp(-(fm/2350)**2),phase,pos)
            amp=np.interp(t,[0,.025,.066,.65*d,d,t[-1]],[0,.53,1,.67,.18,0])
            y+=.083*noise(t,720,2820)*np.exp(-t*30)
            fac=.032
        else:
            a=min(.18 if solo else .39,d*.37)
            b=min(.54 if solo else .83,d*.64)
            amp=np.interp(t,[0,a*.24,a,b,max(b,d-.18),d,t[-1]],[0,.13,.64,1,u(.82,1.03),.58,0])
            amp*=.99+.046*motion(t,.17)+.053*np.sin(tau*u(.45,.69)*t+u(0,tau))
            y=table(gain*np.exp(-(fm/1740)**2),phase,pos)
            edge=gain*np.exp(-(fm/3950)**2)-gain*np.exp(-(fm/1740)**2)
            y+=(.21+.61*amp*v)*table(edge,phase,pos)
            y+=(.024 if solo else .012)*noise(t,980,3560)
            fac=.106 if solo else .029
        emit(s0,y*amp*curve(t,.007,.04),fac*v,pan)
def wind(s,n,v,d,p=-.18,horn=False):
    t=axis(d+.132)
    f=hz(n+u(-.026,.026))
    vib=np.sin(t*tau*u(4.58,5.22)+u(0,tau)+.17*motion(t,.133))
    freq=f*(1+.0026*vib*rise(t,.04,.27)+.00091*motion(t,.077)-.012*np.exp(-t*28))
    ph=tau*np.cumsum(freq)/R
    attack=min(.23 if horn else .09,d*.24)
    pressure=np.interp(t,[0,attack*.43,attack,d*.55,d*.89,d,t[-1]],[0,.33,.95,1,.85,.52,0])
    pressure*=1+.044*vib+.019*motion(t,.057)
    if horn:
        a=[.77,.85,.47,.297,.21,.12,.061,.04,.02]
    else:
        a=[1,.29,.099,.053,.028,.018]
    y=np.zeros_like(t)
    for k,amp in enumerate(a,1):
        y+=amp*np.sin(k*ph+.067*k*k)*(.73+.26*pressure)**k*np.exp(-(k*f/(2880 if horn else 3870))**2)
    y+=noise(t,1060,3610)*(.013 if horn else .056)*(1+1.57*np.exp(-t*27))
    emit(s,y*pressure*curve(t,.012,.068),v*(.064 if horn else .083),p)
def drum(s,v):
    t=axis(1.09)
    y=np.sin(tau*(64*t-.187*np.exp(-58*t)))*np.exp(-6.1*t)
    for rate,gain,f in [(9,.47,101),(11,.32,149),(19,.19,221),(28,.12,331)]:
        y+=gain*np.sin(tau*t*f+u(-.3,.3))*np.exp(-rate*t)
    y+=.6*noise(t,120,1230)*np.exp(-42*t)
    emit(s,y*curve(t,.006,.31),.077*v,.02)
def shimmer(s,v,d=1.9):
    t=axis(d+1.21)
    for p in (-.64,.64):
        y=.77*noise(t,2020,8010)+.27*noise(t,520,3130)
        y+=sum(.113*np.sin(t*tau*f) for f in u(1490,3930,8))
        amp=rise(t,0,d)**1.83*np.exp(-2.92*np.maximum(0,t-d))
        emit(s-d,y*amp*curve(t,.09,.57),.011*v,p)

def hall():
    mono=mix.mean(0)
    # Overlap-add with a guard interval on either side of each block.
    # This keeps the full hall tail without a full-film FFT in memory.
    m=2**20
    guard=R//2
    block=16*R
    tone=np.fft.rfftfreq(m,1/R)
    filt=np.interp(tone,[0,21,34,54,84,157,233,403,750,1240,2150,3740,6550,9720,15000,23600],
                        [-80,-31,-14,-3,.89,.68,-.49,-1.4,.38,.36,-1.02,.22,1.02,-1.75,-12,-34])
    filt=10**(filt/20)
    t=axis(2.46)
    for ch in (0,1):
        ir=noise(t,210,1780)*np.exp(-t*3.10)+noise(t,690,4600)*np.exp(-t*4.75)
        ir*=rise(t,.035,.072)
        ir/=np.sqrt(ir@ir)
        for delay,amp in [(.018,.29),(.026,.17),(.039,.21),(.047,-.23),(.059,.17),(.076,.14)]:
            ir[round(R*(delay+u(-.004,.004)))]+=amp
        room=.27*np.fft.rfft(ir,m)
        assert guard*2+block+len(ir)<m
        output=np.zeros(N,np.float32)
        for k in range(0,N,block):
            dry=np.fft.rfft(mix[ch,k:k+block],m)
            wet=np.fft.rfft(mono[k:k+block],m)*room
            segment=np.roll(np.fft.irfft((dry+wet)*filt,n=m),guard)
            position=max(0,k-guard)
            offset=max(0,guard-k)
            size=min(N-position,m-offset)
            output[position:position+size]+=segment[offset:offset+size]
        mix[ch]=output


# Three short stereo echoes are timed to the local beat.
@lru_cache(maxsize=64)
def fm_sample(n):
    t=axis(1.65)
    ph=tau*hz(n)*t
    m=np.exp(-6.6*t)*(.61*np.sin(2.003*ph)+.11*np.sin(3.93*ph))
    x=(np.cos(ph+m)+.27*np.cos(1.0015*ph+m)+.21*np.sin(2*ph+.8*m))
    return (x*curve(t,.006,.73)*np.exp(-3.94*t)).astype(np.float32)

def glass(s,n,v,b=.71,p=0):
    x=fm_sample(n)
    for delay,g,pan in ((0,1,p),(.75,.26,-.61),(1.5,.125,.61),(2.25,.067,-.48)):
        emit(s+delay*b,x,.046*v*g,pan)

def pulse(s,n,v,d,soft=False):
    # Rounded synth bass. Short notes breathe between downbeats.
    t=axis(d+.095)
    ph=tau*hz(n)*t
    z=np.sin(ph+.056*np.sin(1.002*ph))
    z+=.39*np.sin(ph*2.002)*(.52+.48*np.exp(-4*t))
    z+=.135*np.sin(ph*3)*np.exp(-2.7*t)
    z*=curve(t,.12 if soft else .015,min(d*.45+.047,.42))
    emit(s,z*(.8+.2*np.exp(-t*6)),.082*v)

def pad(s,n,v,d):
    # A gently opening filtered triangle pad, no voices or samples.
    for detune,p in [(-.058,-.65),(.05,.65)]:
        t=axis(d+.66)
        ph=tau*hz(n+detune)*t
        gain=curve(t,min(d*.64,1.26),min(d*.54+.18,1.68))
        x=np.sin(ph)+.33*np.sin(ph*2+.21*np.sin(t*3))
        x+=gain*(.11*np.sin(ph*3)+.087*np.sin(ph*4))
        emit(s,x*gain,.031*v,p)

def beat(s,v):
    t=axis(.86)
    ph=tau*(55*t-.62*np.exp(-t*68))
    drumhead=np.sin(ph)+.17*np.sin(ph*2.018)
    emit(s,drumhead*curve(t,.0036,.35)*np.exp(-7.39*t),.107*v)

def air(s,v,p=.35):
    t=axis(.19)
    y=noise(t,5620,9710)+.63*noise(t,1210,4770)
    emit(s,y*curve(t,.003,.085)*np.exp(-26*t),.012*v,p)

# A breathy bamboo flute colour. A scoop at the start and a slight fall at
# the end trace the same contour as the pressure on the plucked string.
def bamboo(s,n,v,d,scoop=.25,p=-.28):
    t=axis(d+.13)
    wobble=rise(t,.135,.21)*np.sin(tau*(4.89*t+.027*motion(t,.12)))
    bends=-scoop*np.exp(-t*27)+.042*wobble-.085*rise(t,d*.86,.17)
    freq=hz(n+.014*motion(t,.083)+bends)
    ph=tau*np.cumsum(freq)/R
    gain=curve(t,min(.127,d*.35),min(.235,d*.48+.081))
    gain*=.93+.031*wobble+.024*motion(t,.12)+.047*np.cos(tau*t*.71)
    harmonics=[1,.41,.215,.103,.096,.044,.027,.015,.011]
    x=np.zeros_like(t)
    for k,a in enumerate(harmonics,1):
        weight=a*np.exp(-(k*hz(n)/3920)**1.5)
        x+=weight*np.sin(k*ph+.028*k*k)*(.62+.37*gain)**(.65*k)
    x+=.072*(1+1.8*np.exp(-22*t))*noise(t,1420,4360)
    x+=.017*noise(t,330,1360)
    emit(s,x*gain,.078*v,p)

# A bright bridge, a silk-like decay and a bend from the left hand.
def silk(s,n,v,d=1.67,p=.29,bend=0):
    t=axis(min(d+.16,2.75))
    pitch=hz(n)
    semitones=(.08*np.exp(-t*34)+bend*rise(t,.11,.16)
           +.022*np.sin(tau*5.35*t)*rise(t,.09,.12))
    ph=tau*np.cumsum(hz(n+semitones))/R
    x=np.zeros_like(t)
    for j in range(1,14):
        a=abs(np.sin(.162*np.pi*j))/(j**1.15)
        a*=np.exp(-(pitch*j/6040)**2)
        rate=1.72+.27*j**1.27
        x+=a*np.sin(ph*j*np.sqrt(1+.000023*j*j)+.026*j*j)*np.exp(-t*rate)
    # The short string behind the bridge.
    x+=.047*np.sin(ph*4.14)*np.exp(-t*20)
    x+=.031*noise(t,990,4230)*np.exp(-t*49)
    emit(s,x*curve(t,.0035,min(.19,d*.5)),v*.123,p)

# A small tide of harmonics underneath each change of perspective.
def wave_in(s,n,d,v):
    for i,p in enumerate((-.52,.52)):
        t=axis(d+.46)
        a=rise(t,0,d)**2.3*curve(t,.07,.46)
        ph=tau*hz(n+i*7)*t
        y=np.sin(ph)+.46*np.sin(2.001*ph)+.28*np.sin(2.998*ph)
        emit(s-d,y*a,.046*v,p)
    shimmer(s,v*.61,d)

# F major and its relative minor. Wide bass intervals leave room for speech.
harmony={
    'd': (38,45,50,53,57,64),
    'd/C':(36,45,50,53,57,62),
    'Bb': (34,41,50,53,58,60),
    'F': (29,41,48,53,57,60), 'F6': (29,41,50,53,57,60),
    'F/A':(33,41,48,53,57,60), 'F/C':(36,41,48,53,57,60),
    'g': (31,43,50,53,58,62),
    'C': (36,43,48,52,55,62), 'C/E': (40,43,48,52,55,60),
    'Csus':(36,43,48,53,55,62),
    'a': (33,45,52,55,60,64), 'A': (33,45,52,55,61,64),
    'Asus':(33,45,52,55,62,64)
}

def bargrid(start,end,names):
    steps=names.split()
    width=(end-start)/len(steps)
    return [(i,start+i*width,width,harmony[n]) for i,n in enumerate(steps)]

def ripples(at,c,v,d,steps=(0,2,3,4),gap=.066):
    for j,i in enumerate(steps):
        play(at+gap*j,c[i],v*(1-.092*j),max(.23,d-gap*j))

def quartet(s,c,v,d,count=4):
    # The ensemble answers the solo strings from four to six desks.
    for n,p,g in zip(c[:count],(.12,.37,-.49,.52,-.34,-.1),(1,.77,.66,.58,.53,.44)):
        bow(s-.044,n,v*g,d,p)

def line(start,b,phrase,who='piano',v=1,shift=0):
    # Time in beats, pitch, length, dynamics and optional pitch ornament.
    for at,n,d,g,*extra in phrase:
        t=start+at*b
        level=g*v
        n+=shift
        span=d*b
        if who=='xiao': bamboo(t,n,level,span,extra[0] if extra else .23)
        elif who=='silk': silk(t,n,level,span,bend=extra[0] if extra else 0)
        elif who=='cello': bow(t,n,level,span,.21,solo=True)
        elif who=='violin': bow(t,n,level,span,-.38,solo=True)
        elif who=='horn': wind(t,n,level,span,.23,True)
        elif who=='glass': glass(t,n,level,b,.34)
        else: play(t,n,level,span)

# A single held C, an upward fourth, the neighbour G and a leap to D.
# The answering voice returns by way of the major sixth.
walk=[(0,72,1.39,.68),(1.5,77,.88,.77,.52),(2.5,79,.42,.57),
      (3,81,1.64,.71),(4.86,79,.48,.59),(5.46,81,.36,.52),(6,86,1.27,.8,.81),
      (7.5,84,1.14,.66),(9,81,1.4,.6),(10.5,79,.97,.49)]
reply=[(0,77,1.37,.7),(1.5,74,.94,.63),(2.5,72,.45,.53),
       (3,69,1.6,.66), (4.93,72,.59,.52),(5.59,74,.31,.47),(6,77,1.67,.71,.52),
       (8,79,.94,.57),(9,77,2.27,.66)]

def introduction(a,z):
    # Shadows of the theme. The high note doesn't appear until the first
    # group finds its rhythm in the laboratory.
    b=(z-a)/16
    play(a+.26*b,38,.56,5.74*b)
    play(a+.93*b,57,.36,4.15*b)
    pad(a,50,.62,7.71*b)
    line(a+1.2*b,b,walk[:4],'piano',1.02,-12)
    drop(a+4.27*b,81,.39)
    pulse(a+7.34*b,33,.46,5.7*b,True)
    bow(a+7.62*b,52,.48,6.18*b,.23)
    glass(a+8.38*b,62,.67,b,.29)
    glass(a+10.44*b,61,.52,b,-.31)
    silk(a+12.04*b,64,.62,1.34*b)
    silk(a+13.11*b,69,.5,1.16*b)
    wave_in(z,41,b*2.44,.34)

def lamp(a,z,title):
    # A small pool of light between the nocturnal opening and the film title.
    b=(title-a)/8
    play(a,34,.53,3.87*b)
    pad(a,53,.47,4.72*b)
    bow(a,50,.36,4.13*b,-.23)
    for j,n in enumerate((57,60,65,69)):
        silk(a+b*(j+.59),n,.44+j*.054,b*2.32,.28)
    play(a+b*4.41,36,.48,b*2.78)
    bow(a+b*4.22,55,.42,b*3.68,.21)
    wave_in(title,41,b*3.28,.73)
    b=(z-title)/8
    for i,s,d,c in bargrid(title,z,'F Csus'):
        quartet(s,c,.67 if i==0 else .52,d*.96,5)
        ripples(s,c,.62,d*.84)
    drum(title,.6)
    line(title+.03,b,walk[:6]+[(6,84,1.14,.66)],'piano',.89,-12)
    line(title+.05,b,[(0,60,1.34,.59),(1.5,65,1.29,.66),
                      (3,69,1.94,.65),(5,67,1.41,.49)],'cello',.61,-12)


def workshop(a,z):
    # Early machines. A 6/8 left hand, right hand pizzicato one beat late.
    v=(a+z)*.5
    for i,s,d,c in bargrid(a,z,'d d/C Bb F/A g Asus d F/C Bb F/A g Csus'):
        q=d/6
        if i in (0,3,6,9):drum(s,.48 if i<6 else .68)
        if i<4:
            bow(s,c[0],.48,d*.89,.19)
            pad(s,c[2],.43,d*.92)
        else: quartet(s,c,.38 if i<6 else .45,d*.97,5 if i>7 else 3)
        if i%2==0:ripples(s,c,.56,d*.73,(0,2))
        for j,index in enumerate((1,3,2,4,3,2)):
            if j==4 and i<3:continue
            if i==11 and j>=3:break
            vel=(.76,.42,.46,.58,.42,.4)[j]
            play(s+q*j,c[index],vel,q*.82,.28 if j%2 else -.35,'pizz')
            if i>=4 and j in (1,2,4,5):
                play(s+q*(j+.5),c[4-j%2],.27,q*.66,.25,'harp')
        if i>=6:
            for j in (0,3):bow(s+q*j,c[1],.52,q*.53,.31,short=True)
    line(a+.03,q*1.5,walk[:4]+[(5,79,.9,.5),(6,77,1.77,.65)],'piano',.92,-12)
    line(a+12*q,q,[(0,65,1.43,.59),(1.5,67,.47,.52),(2,69,1.74,.65),
                   (4,72,1.32,.66),(6,69,2,.56),(9,65,1.34,.46)],'silk',.93)
    line(a+24*q,q,[(0,62,2.74,.68),(3,65,1.9,.54),(5,67,1.69,.57),
                   (7.5,64,1.48,.57),(9,61,1.64,.54)],'cello',.72,-12)
    line(v,q,walk,'piano',.91,-12)
    line(v+12*q,q,reply,'xiao',.73,-12)
    line(v+24*q,q,[(0,67,1.78,.62),(2,65,.85,.56),(3,62,2.46,.6),
                           (6,60,1.34,.55),(8,55,1.76,.42)],'piano',.84)
    wave_in(z,41,4.16*q,.96)

def exhibition(a,z,cut):
    # The demonstration expands into a broad two-beat pulse. The last
    # resolution is delayed as the edit moves to the debugging centre.
    for i,s,d,c in bargrid(a,cut,'F C/E d F/C Bb Csus'):
        b=d/4
        quartet(s,c,(.65,.51,.6,.54,.67,.51)[i],d,6)
        ripples(s,c,.62,d*.68,(0,2,3))
        drum(s,.68 if i%2 else .85)
        if i<5:drum(s+b*2.5,.44)
        for j,k in enumerate((1,2,3,4,2,3,5,4)):
            if i==5 and j>=4:break
            play(s+b*j/2,c[k],.47 if j%2 else .37,b*.9,-.26,'harp')
    line(a+.07,b,walk[:6]+[(6,84,1.5,.67),(8,86,2.4,.8),(11,81,.82,.67),
                             (12,84,2.24,.71),(15,81,.78,.64),(16,77,2.21,.68),
                             (18.5,74,1.18,.56),(20,72,2.1,.57)],'horn',.8,-24)
    line(a+8*b,b,[(0,74,2,.66),(2.5,72,.52,.51),(3.5,69,1.42,.58),
                  (6,72,1.77,.69),(8,77,1.67,.61),(10,74,1.47,.54),
                  (12,72,1.87,.48)],'violin',.52)
    # Five against four, leaving space for the sound of the paper.
    for i,s,d,c in bargrid(cut,z,'d Bb g A'):
        b=d/4
        if i<3:
            pulse(s,c[0],.54,b*2.9,True)
            pad(s,c[2],.43,b*3.74)
        else:bow(s,c[0],.49,b*2.8,.18)
        for j,index in enumerate((2,3,4,5,3)):
            if i==3 and j>2:break
            t=s+j*d/5
            if i%2:glass(t,c[index]+12,.49,b,-.38)
            else:drop(t,c[index]+12,.54)
        if i in (1,2):
            for j in range(4):
                play(s+j*b+.018,c[(1,3,2,4)[j]],.47,.64*b,.32,'pizz')
        if i in (0,2):play(s,c[1],.55,2.21*b)
    b*=.5
    line(cut+.17,b,[(0,57,2.1,.56),(2.5,60,1.29,.62),(4,65,1.43,.63),
                    (6,64,1.33,.55),(8,62,2.12,.65),(11,58,1.3,.54),
                    (12.5,57,1.88,.53)],'piano',.92)
    line(cut+16*b,b,[(0,67,1.9,.58),(2,65,.95,.5),(3,62,2.32,.64),
                     (6,58,1.35,.5),(8,57,2.34,.6),(11,62,.83,.56),
                     (12,61,1.83,.48)],'cello',.69,-12)
    shimmer(z,.39,b*1.57)

def classroom(a,z):
    # The lecturer plays a line. A second instrument tries it at a different
    # octave and eventually finds its own ending.
    middle=a+.5*(z-a)
    for i,s,d,c in bargrid(a,middle,'d Bb F/A Csus F C/E'):
        q=d/6
        if i<2:
            pad(s,c[2],.44,d*.94)
            ripples(s,c,.55,d*.78,(0,1,3))
        else:
            bow(s,c[0],.48,d*.94,.21)
            bow(s,c[2],.37,d*.93,-.23)
        if i>=2:
            for j,index in enumerate((1,2,4,3,2,3)):
                if i==5 and j>=4:break
                if j%3==0:play(s+q*j,c[index],.47,2.43*q)
                else:silk(s+q*j,c[index]+12,.38,1.7*q,.31)
    line(a+.06,q,walk,'piano',.91,-12)
    line(a+q*12,q,walk[:6]+[(6,84,1.64,.68,.68),(8,79,.7,.54),(9,77,1.77,.47)],
         'xiao',.79,-12)
    line(a+q*24,q,[(0,65,2.33,.68),(2.5,69,.47,.62),(3,72,1.77,.7),
                   (5.25,69,.66,.56),(6,67,2.83,.61),(9,64,1.32,.46)],'piano',.86)
    for i,s,d,c in bargrid(middle,z,'d F/C Bb F/A g Csus'):
        q=d/6
        quartet(s,c,[.37,.42,.54,.46,.47,.34][i],d*.95,4 if i<2 else 5)
        if i in (0,2,4):ripples(s,c,.52,d*.75,(0,2))
        for j,index in enumerate((1,3,2,4,5,3)):
            if i==5 and j>=3:break
            play(s+q*j,c[index],.47 if j%3==0 else .35,q*1.43,.26,'harp')
            if i in (2,3,4) and j%2:
                silk(s+q*j+.01,c[index]+12,.36,q*1.4,-.23)
    line(middle+.027,q,[(0,62,2.39,.56),(2.5,65,.49,.62),(3,69,2.57,.71),
                       (6,67,1.76,.67),(8,65,1,.57),(9,60,2.27,.54),
                       (12,62,1.84,.62),(14.5,65,.38,.56),(15,70,2.34,.68),
                       (18,69,2.8,.72),(21,65,1.66,.54)],'cello',.68,-12)
    line(middle+q*12,q,reply[:6]+[(6,77,2.19,.71),(9,79,1.67,.55),
                                 (12,74,1.36,.61),(13.5,77,1.18,.58),
                                 (15,79,2.49,.64),(18,77,1.37,.56),
                                 (19.5,72,1.68,.45)],'xiao',.68)
    # Same pitch hands off from a string to its synthetic counterpart.
    for j in range(3):
        silk(z-q*(5-j),72,.48-.12*j,q*1.32,.32)
        glass(z-q*(5-j),72,.16+.16*j,q,-.32)
    wave_in(z,41,q*4,.67)

def alumni(a,z,oldcs):
    # The Friday bus. Play the same motif as a light, syncopated two-step.
    for i,s,d,c in bargrid(a,oldcs,'F C/E d Bb g Csus'):
        b=d/4
        play(s,c[0],.56,d*.58)
        for j,k in enumerate((1,4,3,2,4,3,5,3)):
            if j==3 and i%2:continue
            if i==5 and j>4:break
            play(s+j*b/2,c[k],.69 if j%4==0 else .4,b*.72,
                 .29 if j%2 else -.3,'pizz')
        if i<5:
            drop(s+b*1.5,c[4]+12,.51)
            drop(s+b*3,c[3]+12,.43)
        if i>=2:
            bow(s,c[2],.39,d*.93,.36)
            pad(s,c[1],.33,d*.93)
    line(a+.024,b,walk[:5]+[(6,79,.91,.47),(8,81,1.33,.72),(9.5,79,.52,.55),
                             (10,77,1.41,.69),(12,74,1.6,.63),(15,72,.89,.53),
                             (16,74,1.92,.69),(18,77,1.42,.63),(20,79,1.72,.51)],
         'piano',.86,-12)
    # Classroom 115. The piano starts alone, then a lower string joins in.
    for i,s,d,c in bargrid(oldcs,z,'F/A Bb d Csus'):
        b=d/4
        ripples(s,c,.54,d*.83,(0,2,3),.088)
        if i==0:pad(s,c[2],.43,d*.94)
        else:quartet(s,c,.33+i*.039,d*.97,4)
        if i in (1,2):
            for j in (1.5,2.5,3.5):
                silk(s+b*j,c[3]+12,.35,b*.97,-.23)
    line(oldcs+.13,b,[(0,72,1.48,.69),(1.5,69,.64,.57),(2.5,65,1.3,.63),
                      (4,62,1.74,.58),(6,65,1.37,.54)],'piano',.91)
    line(oldcs+4*b,b,[(0,50,1.81,.64),(2,53,1.37,.56),(4,57,2.33,.72),
                      (6.5,53,1.23,.63),(8,55,1.45,.57),(10,48,1.19,.46)],
         'cello',.73)
    wave_in(z,41,2.97*b,.69)


def research(a,z,split):
    for i,s,d,c in bargrid(a,split,'F C/E d Bb F/A C g Csus'):
        b=d/4
        pulse(s,c[0]+(12 if c[0]<31 else 0),.73,1.73*b)
        pulse(s+2.49*b,c[0]+12,.49,.86*b)
        for j in (0,2 if i<4 else 2.5):
            beat(s+b*j,.52 if j==0 else .37)
        pad(s,c[3],.6,d*.92)
        if i>1:
            for j in (1,3):air(s+b*(j+.5),.41,.25)
        if i>=4:
            bow(s,c[1],.44,d*.96,.33)
            for j in (0,1.5,3):bow(s+b*j,c[2],.45,b*.48,-.32,short=True)
        # Two lines fold into one, with a cross-delay on only the upper one.
        for j,k in enumerate((2,4,3,5,1,3,4,5)):
            if i in (3,7) and j>5:break
            if j%2==0:
                glass(s+j*b/2,c[k]+12,.56,b,.37)
            else:
                play(s+j*b/2,c[k],.46,b*.91,-.35,'harp')
    line(a+.08,b,walk[:6]+[(6,84,1.42,.72),(8,86,2.12,.73),
                           (11,81,1.21,.62),(12.5,77,1.65,.59)],'piano',.9,-12)
    line(a+b*16,b,[(0,69,1.48,.6),(1.5,72,.5,.57),(2,77,1.54,.65),
                     (4,79,1.68,.71),(6,76,1.31,.63),(8,74,1.72,.64),
                     (10,77,1.1,.59),(11.5,79,1.6,.68),(14,72,1.28,.51)],
         'horn',.74,-12)
    wave_in(split,38,4.4*b,.94)
    # Counterpoint between the 6/8 ostinato of the workshop and a new
    # four-beat pulse. Both share the same downbeats.
    for i,s,d,c in bargrid(split,z,'d F/C Bb F/A g Csus'):
        b=d/4
        quartet(s,c,[.65,.58,.74,.67,.62,.49][i],d,6)
        ripples(s,c,.53,d*.72,(0,2,4))
        if i<5:
            drum(s,.76 if i in (0,2) else .55)
            beat(s+2.5*b,.41)
            if i%2==0:air(s+1.5*b,.38)
        for j,index in enumerate((1,2,4,3,5,4)):
            if i==5 and j>=3:break
            play(s+d*j/6,c[index],.52 if j%3==0 else .37,d*.24,.26,'harp')
            if j%3==2:glass(s+d*j/6,c[index]+12,.47,b,-.36)
    line(split+.042,b,[(0,69,1.24,.62),(1.5,72,.5,.6),(2,74,1.77,.74),
                       (4,72,1.47,.62),(5.5,77,.85,.64),(6.5,79,.42,.57),
                       (7,81,2.36,.76),(10,77,1.35,.69),(12,72,1.41,.6),
                       (13.5,69,1.57,.54)],'violin',.62)
    line(split+8*b,b,[(0,62,2.32,.67),(3,65,1.67,.62),(5,60,1.53,.56),
                      (7,57,1.03,.57),(8,55,1.62,.6),(10,58,1.57,.67),
                      (12,60,2.29,.6)],'horn',.8)
    line(split+16*b,b,[(0,74,1.32,.66),(1.5,77,1.21,.56),(3,79,.89,.57),
                        (4,77,1.33,.57),(5.5,72,1.14,.45)],'piano',.88)

def question(a,z):
    # The final question strips the modern rhythm down to just two voices.
    for i,s,d,c in bargrid(a,z,'Bb F/A g Asus'):
        b=d/4
        ripples(s,c,.49,d*.85,(0,2))
        if i<2:pad(s,c[3],.48,d*.9)
        if i==2:bow(s,c[1],.36,d*.91,.16)
        if i==0:
            for j in (0,1.5,3):glass(s+j*b,c[4]+12,.37,b,.41)
    line(a+.24,b,[(0,65,1.36,.57),(1.5,69,1.22,.62),(3,72,1.72,.64),
                   (5,69,.82,.54),(6,65,1.37,.53)],'xiao',.71)
    line(a+8*b,b,[(0,62,1.41,.58),(2,65,1.23,.52),(4,64,.97,.55),
                    (5.5,62,.93,.43)],'piano',.81)


def coda(a,z,closing,credits):
    # At the same door, repeat the unresolved opening bars more softly.
    b=(closing-a)/8
    play(a+.26*b,38,.48,5.74*b)
    play(a+.93*b,57,.34,4.15*b)
    pad(a,50,.56,7.71*b)
    line(a+1.2*b,b,walk[:4],'piano',.92,-12)
    drop(a+4.27*b,81,.32)
    wave_in(closing,41,b*2.75,.48)
    # Now the complete answer is shared between piano and bamboo flute.
    b=(credits-closing)/12
    for i,s,d,c in bargrid(closing,credits,'F/A Bb Csus F6'):
        quartet(s,c,[.49,.59,.53,.46][i],d,5)
        ripples(s,c,.51,d*.85,(0,2,3))
    line(closing,b,walk,'piano',.87,-12)
    line(closing+.09*b,b,[(0,60,1.32,.61),(1.5,65,1.1,.62),(3,69,1.67,.69),
                          (5,67,.86,.54),(6,74,1.38,.7,.75),(7.5,72,1.15,.6),
                          (9,69,1.46,.54)],'xiao',.65)
    # Hold the final sonority across the first line of credits.
    b=(z-credits)/8
    quartet(credits,harmony['F6'],.39,5.69*b,4)
    ripples(credits,harmony['F6'],.54,5.18*b,(0,1,3))
    line(credits+.12*b,b,[(0,77,1.33,.66),(1.5,74,.9,.5),
                          (2.5,72,.92,.49),(3.5,65,3.69,.63)],'piano',.87)
    silk(credits+3.58*b,77,.36,2.6*b)


def master():
    # Gentle riding only. Preserve the breaths between the questions and
    # replies, and reserve peak headroom for narration at the final dub.
    stride=R//4
    samples=(N//stride)*stride
    rms2=np.mean(mix[:,:samples].reshape(2,-1,stride)**2,axis=(0,2))
    smooth=np.sqrt(np.convolve(np.pad(rms2,12,mode='edge'),np.hanning(25)/12,'valid'))
    ride=np.clip((.037/(.0001+smooth))**.53,.63,1.54)
    for i in range(0,N,8*R):
        a=mix[:,i:i+8*R]
        t=(i+np.arange(a.shape[1]))/R
        a*=np.interp(t,np.arange(len(ride))*.25+.125,ride)*rise(t,0,.065)*(1-rise(t,N/R-1.73,1.73-1/R))
    levels=lambda: (np.sqrt(np.mean(mix**2)),np.max(abs(mix)))
    rms,pk=levels()
    mix[:]*=min(.061/rms,.67/pk)
    assert np.isfinite(mix).all() and np.max(abs(mix))<.68
    print('RMS, peak in dBFS',*(round(float(20*np.log10(x)),2) for x in levels()))
    path=Path(__file__).with_name('score.wav')
    with wave.open(str(path),'wb') as wav:
        wav.setparams((2,2,R,N,'NONE','not compressed'))
        for i in range(0,N,R):
            wav.writeframes((mix[:,i:i+R].T*32767).round().astype('<i2').tobytes())
    print('Wrote',N,'sample frames,',N/R,'seconds')

# Picture-frame anchors for the release edit. Supplying another shot list
# changes the tempo inside each passage, never the tuning or sample rate.
def transit(a,z,night=False):
    # Digit changes at the airport, lit windows and the rolling carriage.
    for i,s,d,c in bargrid(a,z,'d Bb F/A g F C/E Bb Csus'):
        b=d/4
        pad(s,c[1],.39,d*.93)
        pulse(s,c[0]+(12 if c[0]<31 else 0),.46,2.1*b)
        if not night or i<4:
            for k in range(4):
                n=c[(2,3,4,3)[k]]
                play(s+k*b,n,.46,b*.93,.22*(-1)**k,'pizz')
            glass(s+b*2.5,c[3]+12,.38,b*1.4,-.23)
        if i in [1,3,5,7]:
            bow(s,c[2],.51,d*.81,-.18,solo=True)
        if not night:
            beat(s,.41)
            play(s+2.25*b,c[2]+12,.42,b*1.25)
    if not night:wave_in(z,41,3.65*b,.59)

def finals(a,z,middle):
    # The first balloon hangs alone. The other three answer more quickly.
    for i,s,d,c in bargrid(a,middle,'d F/C Bb Asus'):
        pad(s,c[1],.39,d*.91)
        if i<3:
            for k in [0,1.5,3.0]:play(s+d*k/4,c[2],.46,d*.3)
    for i,s,d,c in bargrid(middle,z,'Bb F/A g Csus'):
        quartet(s,c,.47,d*.93)
        pulse(s,c[0],.48,d*.8)
    for at,n in zip((.213,.414,.542,.671),(60,65,67,69)):
        t=middle+(z-middle)*at
        glass(t,n+12,.48,.94,-.25+.15*(n-60)/3)
        play(t,n,.64,1.6)
    wave_in(z,41,1.72,.73)

names = ('midnight', 'lamp', 'title', 'math58', 'exhibit', 'tape', 'students', 'notes', 'hotline', 'school', 'platform', 'bus', 'oldcs', 'training', 'dhaka', 'tower', 'lab', 'hall', 'return', 'closing', 'credits', 'end')
edit = (0, 246, 360, 456, 1338, 1638, 1890, 2634, 2892, 3240, 3558, 3858, 4362, 4848, 5196, 5574, 5994, 6288, 6456, 6570, 6762, 6894)

def main():
    global N,mix
    parser=argparse.ArgumentParser(description='Synthesize the instrumental score')
    parser.add_argument('--fps',type=int,default=24)
    parser.add_argument('--frames',type=int,help='Optional duration override in frames')
    parser.add_argument('--cuts',type=Path,help='Optional alternative film shot list')
    args=parser.parse_args()
    anchors=dict(zip(names,edit))
    if args.cuts:
        shots=json.loads(args.cuts.read_text(encoding='utf8'))
        anchors={s['id']:s['start'] for s in shots}
        anchors['end']=shots[-1]['start']+shots[-1]['len']
    frames=args.frames if args.frames is not None else anchors['end']
    if args.fps<=0 or frames<=0:parser.error('Positive frame count and rate required')
    N=round(frames*R/args.fps)
    times=[anchors[key]*frames/anchors['end']/args.fps for key in names]
    if any(b-a<1 for a,b in zip(times,times[1:])):parser.error('Cues must be ordered within the film')
    mix=np.zeros((2,N),np.float32)
    for part,i,j,internal in [(introduction,0,1,()),(lamp,1,3,(2,)),(workshop,3,4,()),
                              (exhibition,4,6,(5,)),(classroom,6,7,()),(question,7,8,()),
                              (lambda a,z:transit(a,z,True),8,9,()),(question,9,10,()),
                              (transit,10,11,()),(alumni,11,13,(12,)),(finals,13,15,(14,)),
                              (research,15,17,(16,)),(question,17,18,()),(coda,18,21,(19,20))]:
        print(f'{times[i]:7.3f}–{times[j]:7.3f}  {part.__name__}',flush=True)
        part(times[i],times[j],*(times[k] for k in internal))
    hall()
    master()

if __name__=='__main__':
    main()
