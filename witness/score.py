"""《丽娃河的两岸 · 合影里少了一个人》原创配乐《请进镜头》

开篇的钢琴停在降 B 上，一直没有落到主音。后来，旋律在礼堂由圆号接住，
在舞会由手风琴接住。最后一位拍照的人走进镜头，钢琴与弦乐才一起奏完这句旋律。

运行 python3 score.py 即可生成 48 kHz 双声道 score.wav。仅依赖 NumPy。
--cuts shots.json 可跟随新的剪辑重排音乐节拍，--frames 可单独调整总长度。
本片沿用项目《从数学馆到理科大楼》的声学乐器模型与混响技术，另作旋律、
配器与时间表。所有声音均由代码合成，无歌曲录音、外部采样、拟音或人声。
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
rng = np.random.default_rng(195507161990)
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


# Free reeds. Two slightly mistuned ranks and a quiet octave share one
# bellows curve. With short pressure the same voice plays the off-beats.
def reeds(s,n,v,d,p=-.22):
    t=axis(d+.097)
    amp=curve(t,min(.068,d*.23),min(.151,d*.4+.072))**1.4
    amp*=.93+.043*motion(t,.114)+.044*np.cos(tau*(t*.86+.29))
    x=np.zeros_like(t)
    for detune,phase,g in [(-.036,.12,.64),(.044,1.11,.48),(-12.017,.79,.19)]:
        f=hz(n+detune)
        ph=tau*np.cumsum(f*(1-.008*np.exp(-t*33)+.00073*motion(t,.14)))/R+phase
        for k,a in enumerate([1,.41,.36,.27,.22,.11,.087,.054,.028,.013],1):
            brightness=np.exp(-(k*f/3190)**2)
            x+=g*a*brightness*np.sin(ph*k+.19*k*k)*(.67+.33*amp)**(.49*k)
    x+=.032*noise(t,1540,4240)
    emit(s,x*amp,v*.066,p)

def brush(s,v,p=.39):
    # A circular sweep across the snare. The accent leads into beat two.
    t=axis(.53)
    x=noise(t,500,3340)+.43*noise(t,1610,7400)
    shape=(.47+.53*np.cos(tau*(t*2.23-.297)))*curve(t,.056,.26)
    emit(s,x*shape,v*.014,p)

# Root or bass inversion, inner strings, upper notes. Lowercase = minor.
harmony={
    'Eb':(39,46,51,55,58,65),'Eb6':(39,46,51,55,60,63),
    'Eb/G':(31,43,51,55,58,63),'Eb/Bb':(34,46,51,55,58,63),
    'Bb':(34,41,50,53,58,60),'Bb/D':(38,46,50,53,58,62),
    'Bbs':(34,41,51,53,58,60),'b':(34,41,49,53,58,61),
    'c':(36,43,51,55,60,62),'c7':(36,43,51,55,58,63),
    'c/Bb':(34,43,51,55,60,63), 'c/Eb':(39,43,51,55,60,63),
    'Ab':(32,44,51,56,60,63),'Ab6':(32,44,51,53,60,63),
    'Ab/C':(36,44,51,56,60,63),'Ab/Eb':(39,44,51,56,60,63),
    'g':(31,43,50,55,58,62),'G':(31,43,50,55,59,62),
    'G7':(31,43,50,53,59,62),'Gs':(31,43,50,55,60,62),
    'f':(41,48,53,56,60,63),'f/C':(36,41,53,56,60,63),
    'F7':(41,48,51,57,60,65),'F/A':(33,41,48,53,57,60),
    'Bb/F':(41,46,50,53,58,62),'Eb7':(39,46,49,55,58,63),
    'Db':(37,44,49,53,56,61),'Db/F':(41,44,49,53,56,61)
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
        if who=='reed': reeds(t,n,level,span)
        elif who=='flute': wind(t,n,level,span,-.26)
        elif who=='xiao': bamboo(t,n,level,span,extra[0] if extra else .23)
        elif who=='silk': silk(t,n,level,span,bend=extra[0] if extra else 0)
        elif who=='cello': bow(t,n,level,span,.21,solo=True)
        elif who=='violin': bow(t,n,level,span,-.38,solo=True)
        elif who=='horn': wind(t,n,level,span,.23,True)
        elif who=='glass': glass(t,n,level,b,.34)
        else: play(t,n,level,span)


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


# Eb–G–F–Bb, two short notes leading to a long one. In the opening the
# musician releases the pedal before the expected reply can arrive.
frame=[(0,63,1.46,.72),(1.34,67,.68,.69),(2,65,.84,.58),(3,70,2.61,.79)]
face=frame+[(6,72,1.33,.72),(7.34,70,.57,.55),(8,67,1.74,.69),
            (10,65,1.32,.55),(11.5,63,2.29,.66)]
carry=[(0,67,1.7,.72),(2,70,.76,.59),(2.92,72,2.12,.7),
       (5.32,75,.66,.64),(6,77,1.29,.76),(7.5,75,.46,.67),
       (8,72,1.72,.68),(10,70,1.23,.52)]

def opening(a,z):
    # A rectangle of piano notes. Leave room for the first shutter.
    b=(z-a)/16
    pad(a+.04,46,.47,b*5.41)
    play(a+.37*b,39,.44,b*5.74)
    line(a+.56*b,b,frame,'piano',1.04)
    drop(a+3.62*b,82,.39)
    play(a+7.29*b,36,.57,b*4.28)
    bow(a+7.8*b,51,.4,b*5.03,.21)
    pad(a+8.51*b,55,.4,b*3.9)
    line(a+8.15*b,b,[(0,67,1.48,.64),(1.45,65,.62,.61),
                      (2.28,62,1.61,.72),(5,58,1.1,.45)],'piano',.86)
    wave_in(z,39,2.53*b,.71)

def title(a,z):
    for i,s,d,c in bargrid(a,z,'Eb Bbs'):
        b=d/4
        quartet(s,c,[.65,.49][i],d*.96,6)
        ripples(s,c,.61,d*.73)
    drum(a,.61)
    line(a+.06,b,frame+[(6,65,1.31,.56)],'horn',.71,-12)
    line(a+.038,b,frame,'piano',.73,12)

def riverside(a,z):
    # A sparse acoustic trio. Only a few notes are played together.
    for i,s,d,c in bargrid(a,z,'Eb Bb/D Ab Eb/G f Bbs'):
        q=d/3
        if i<4:play(s,c[0],.46,d*.83)
        else:bow(s,c[0],.41,d*.91,.22)
        for j,index in enumerate((1,3,4,2,4,5)):
            if j==3 or (i==5 and j>1):continue
            if j in (0,4):
                play(s+q*j/2,c[index],.52 if j==0 else .38,q*.8,.29,'pizz')
            else:silk(s+q*j/2,c[index],.39,q*1.37,.35)
    line(a+.09,q,frame+[(5.5,72,.46,.62),(6,75,1.63,.71,.65),
           (8,72,.88,.64),(9,70,2.29,.66),(12,68,1.34,.62),
           (13.5,65,.68,.56),(15,63,1.73,.59)],'xiao',.73)
    line(a+9.01*q,q,[(0,55,1.57,.6),(2,58,.86,.55),(3,60,2.12,.65),
                      (5,56,.7,.46),(6,53,1.45,.58)],'piano',.81)

def departure(a,z):
    # Incomplete groups of three as the books leave Shanghai. A solo
    # cello plays the tune in the relative minor, with no final cadence.
    for i,s,d,c in bargrid(a,z,'c c/Bb Ab f/C Db/F b Gs G7'):
        b=d/4
        if i>1:quartet(s,c,[0,0,.39,.41,.45,.45,.48,.3][i],d*.97,4)
        else:bow(s,c[0],.51,d*.86,.12)
        if i in (0,2,4,6):play(s,c[0],.56,d*.77)
        for j in (0,1.5,3):
            if (i in (1,5) and j==3) or i==7:continue
            bow(s+b*j,c[1 if j!=1.5 else 2],.61 if j==0 else .46,b*.47,.31,short=True)
        if i in (2,4,5):drum(s,.49)
        if i in (3,4,5,6):
            play(s+b*.5,c[4],.37,b*.74,-.33,'harp')
            play(s+b*2.5,c[3],.33,b*.54,-.33,'harp')
    line(a+.073,b,[(0,48,2.17,.67),(3,51,1.76,.72),(5,50,1.62,.56),
                    (7,55,3.66,.72),(11,51,1.82,.55),(13,48,1.77,.51)],
         'cello',.74)
    line(a+16*b,b,[(0,68,2.37,.62),(3,65,1.83,.67),(5,61,1.62,.53),
                     (7,58,1.79,.58),(10,60,1.87,.62),(12,59,1.71,.5)],
         'piano',.87)
    wave_in(z,36,3*b,.53)

def hall_lights(a,z,found):
    # First an empty hall. The horn sounds at the foundation of the school.
    for i,s,d,c in bargrid(a,found,'c Ab f Bbs'):
        b=d/4
        ripples(s,c,.54,d*.76,(0,2,4),.079)
        if i<2:pad(s,c[3],.49,d*.91)
        else:quartet(s,c,.39,d*.95)
    line(a+.11,b,[(0,55,1.46,.51),(2,60,1.54,.64),(4,63,2.29,.7),
                    (7.5,65,1.81,.63),(10,68,1.62,.6),(12,65,2.11,.54)],
         'cello',.64)
    wave_in(found,39,2.9*b,.87)
    for i,s,d,c in bargrid(found,z,'Eb Eb/G Ab Bb'):
        b=d/4
        quartet(s,c,[.64,.56,.66,.49][i],d,6)
        ripples(s,c,.57,d*.62,(0,2,4))
        if i in (0,2):drum(s,.65)
    line(found+.044,b,frame+[(6,75,1.76,.75),(8,72,2.34,.69),
                    (11,68,1.16,.61),(12.5,65,2.24,.55)],'horn',.81,-12)
    line(found+7*b,b,[(0,70,.97,.46),(1,75,2.01,.57),(4,72,1.06,.52),
                      (5,70,2.16,.47)],'violin',.52)

def relay(a,z):
    # Pass a single rising line from desk to desk across stereo space.
    for i,s,d,c in bargrid(a,z,'Eb Bb/D c Eb/Bb Ab Eb/G f Bbs'):
        q=d/6
        play(s,c[0],.49,q*3.83)
        if i>=2:bow(s,c[1],.43,d*.94,.21)
        for j,k in enumerate([1,2,3,4,3,5]):
            if (i==7 and j>=3) or (i%2 and j==2):continue
            play(s+q*j,c[k],.5 if j%3==0 else .37,.92*q,-.34+j*.14,'harp')
            if j in (0,3):play(s+q*j,c[1],.45,1.3*q,.23,'pizz')
    line(a+.047,q*2,carry[:4],'piano',.89)
    line(a+12*q,2*q,[(0,72,1.49,.66),(2,70,.77,.54),(3,67,2.11,.59)],
         'flute',.75)
    line(a+24*q,2*q,[(0,68,1.68,.66),(2,72,.87,.53),(3,75,2.33,.7),
                    (6,72,1.61,.63),(8,68,.94,.55),(9,65,1.72,.54)],'cello',.69,-12)
    shimmer(z,.43,3.7*q)

def photograph(a,z,reunion=False):
    # The same voicing and pauses, 35 years apart. The later exposure has
    # a countermelody from the students' side of the picture.
    b=(z-a)/16
    for i,s,d,c in bargrid(a,z,'Eb Bb/D Ab/C Bbs'):
        if i<3:
            ripples(s,c,.5,d*.73,(0,2),.083)
            pad(s,c[3],.42,d*.83)
        if reunion and i<3:bow(s,c[1],.38,d*.94,.19)
    line(a+.37*b,b,frame,'piano',.98)
    if reunion:
        line(a+.4*b,b,[(0,55,2.73,.53),(3,58,2.03,.61),(5,53,2.13,.53),
                (8,51,2.06,.55),(11,48,1.41,.5)],'cello',.62)
    else:
        drop(a+3.48*b,82,.37)
    line(a+7.62*b,b,[(0,75,1.62,.61),(2,72,1.35,.55),(4,68,1.04,.51),
                (5.62,65,1.4,.49)],'piano',.9 if reunion else .82)

def poetry(a,z):
    for i,s,d,c in bargrid(a,z,'Eb/G Ab f Bb'):
        b=d/4
        play(s,c[0],.49,b*2.68)
        for j,k in enumerate((2,4,5)):
            silk(s+b*(.5+j),c[k],.51-j*.057,b*1.36,.27)
    line(a+.08,b,[(0,70,1.69,.69),(2,67,.86,.56),(3,63,1.33,.64),
                    (4.5,68,1.53,.68,.59),(6.5,72,.46,.59),(7,75,1.68,.72,.63),
                    (9,72,1.62,.65),(11,68,.88,.58),(12,65,2.14,.59)],'xiao',.73)

def electronics(a,z):
    for i,s,d,c in bargrid(a,z,'c Ab f Bbs'):
        b=d/4
        pulse(s,c[0],.63,b*2.18)
        beat(s,.43)
        for j,k in enumerate((2,4,3,5,1,2,4,3)):
            if i==3 and j>=4:break
            if j%2:glass(s+b*j/2,c[k]+12,.47,b,.41)
            else:play(s+b*j/2,c[k],.48,b*.74,-.29,'pizz')
        if i in (1,2):
            air(s+b*1.5,.37)
            air(s+b*3.5,.35)
    line(a+.036,b,frame+[(6,68,1.28,.66),(8,65,2.1,.63),
                           (11,60,1.74,.54)],'piano',.78)
    brush(z-.31,.44)

def dance(a,z):
    # A small waltz on the field, not an archival song. The four notes of
    # the photograph are recast in triple time. A brushed snare breathes
    # between the off-beat guitar chords and the downbeat of the bass.
    short=z-a<8.9
    names='Eb Ab Bb Eb' if short else 'Eb Bb/D c g Ab Eb/G Bb Eb'
    for i,s,d,c in bargrid(a,z,names):
        b=d/3
        play(s,c[0],.9,.91*b,.02,'pizz')
        play(s+.027,c[1],.58,1.13*b,.12)
        beat(s,.4)
        if i%2==0:brush(s+.61*b,.41)
        for j in (1,2):
            if i==(3 if short else 7) and j==2:continue
            for k in (2,3,4):
                play(s+b*(j-.04)+.012*k,c[k],.47 if j==1 else .38,.57*b,.35,'harp')
            air(s+b*(j+.06),.28,-.23)
        if i%2:bow(s+1.95*b,c[2],.44,.57*b,.3,short=True)
    if short:
        tune=[(0,63,.77,.72),(1,67,.63,.75),(1.69,65,.29,.6),(2,70,.83,.77),
              (3,72,.61,.66),(3.69,75,.29,.61),(4,72,.87,.71),(5,68,.74,.65),
              (6,65,1.31,.69),(7.5,62,.39,.62),(8,65,.74,.65),(9,67,1.6,.72)]
    else:
        tune=[(0,63,.88,.74),(1,67,.65,.73),(1.69,65,.32,.62),(2,70,1.31,.78),
              (3.5,65,.39,.62),(4,62,.79,.7),(5,65,.8,.63),
              (6,67,1.33,.74),(7.5,70,.41,.62),(8,72,.87,.74),
              (9,70,.64,.69),(9.7,67,.31,.63),(10,62,1.62,.68),
              (12,68,.81,.75),(13,72,.66,.73),(13.7,70,.3,.59),(14,75,1.26,.82),
              (15.45,70,.48,.66),(16,67,.92,.74),(17,63,.8,.64),
              (18,65,1.42,.69),(19.5,62,.43,.61),(20,65,.76,.7),
              (21,67,1.97,.75)]
    line(a+.027,b,tune,'reed',.93)
    for pos,n,dyn in [(0,75,.56),(2,82,.52),(6,79,.46),(9,75,.55)]:
        drop(a+b*pos,n,dyn)
    if not short:
        line(a+12*b,b,[(0,80,1.57,.6),(2,82,1.27,.66),(4,79,1.52,.57),
                         (6,77,2.27,.53),(9,75,1.67,.49)],'violin',.49)

def study(a,z):
    # The bellows subside while the page turns. A phrase in the lower
    # octave is passed on to the violin as the thesis is defended.
    for i,s,d,c in bargrid(a,z,'c g Ab Eb/G f c/Eb Ab Bbs'):
        b=d/4
        if i<3:
            pad(s,c[3],.43,d*.95)
            ripples(s,c,.53,d*.76,(0,2))
        else:
            quartet(s,c,[0,0,0,.43,.45,.52,.57,.44][i],d*.98,5)
            play(s,c[0],.53,2.68*b)
        for j,k in enumerate((1,3,4,5,2,3)):
            if (i<3 and j%2) or (i==7 and j>=4):continue
            play(s+b*(.5+j/2),c[k],.46 if j%3==0 else .34,b*.91,.32,'harp')
    line(a+.12,b,[(0,60,1.32,.63),(1.5,63,.53,.6),(2,67,1.66,.72),
                    (4,62,1.71,.62),(6,58,1.25,.51)],'reed',.64)
    line(a+8*b,b,[(0,56,2.12,.65),(2.5,60,1.14,.58),(4,63,1.52,.71),
                    (6,58,1.69,.67),(8,56,2.27,.58),(11,53,.83,.54),
                    (12,51,2.36,.57)],'cello',.72)
    line(a+16*b,b,[(0,68,1.74,.65),(2,72,.84,.61),(3,75,2.28,.73),
                    (6,72,1.43,.61),(8,68,1.56,.65),(10,63,1.72,.56),
                    (12,65,2.63,.59)],'violin',.56)
    line(a+24*b,b,[(0,60,1.64,.61),(2,63,1.82,.55),(4,65,2.09,.61)],'piano',.84)

def books(a,z):
    for i,s,d,c in bargrid(a,z,'Eb/G Ab Eb/Bb Bb'):
        q=d/6
        bow(s,c[0],.42,d*.95,.19)
        for j,index in enumerate((1,3,4,2,5,3)):
            if i==3 and j>2:break
            if j in (0,3):play(s+j*q,c[index],.5,q*1.82)
            else:play(s+j*q,c[index],.4,1.17*q,.29,'harp')
    line(a+.047,q,[(0,70,2.34,.67),(3,67,1.49,.53),(5,63,.88,.61),
                    (6,68,2.23,.65),(9,72,1.71,.63),(11.4,70,2.62,.66),
                    (15,67,1.72,.59),(18,65,2.39,.54)],'flute',.66)

def crossing(a,z):
    # The repeated motion of the doorway gives way to the coach rhythm.
    for i,s,d,c in bargrid(a,z,'Eb Bb/D c g Ab Eb/G f Bbs'):
        b=d/4
        if i<4:
            quartet(s,c,[.53,.47,.46,.42][i],d*.94)
            ripples(s,c,.51,b*2.73,(0,2,4))
        else:
            pulse(s,c[0],.6,b*1.88)
            beat(s,.46)
            beat(s+b*2.5,.34)
            bow(s,c[2],.39,d*.91,-.28)
            if i<7:
                air(s+b*1.5,.35)
                air(s+b*3.5,.39)
        for j,k in enumerate((1,2,4,3,5,3,4,2)):
            if (i<3 and j%3==2) or (i==7 and j>=4):continue
            if i>=4 and j in (1,4,7):glass(s+j*b/2,c[k]+12,.43,b,.41)
            else:play(s+j*b/2,c[k],.39,b*.82,-.23,'harp')
    line(a+.05,b,frame+[(6,65,1.27,.61),(8,67,1.58,.56),
                           (10,72,1.71,.69),(12,70,2.38,.57)],'horn',.72,-12)
    line(a+b*16,b,carry+[(12,65,1.52,.57)],'piano',.85)
    shimmer(z,.49,b*2.47)

def letters(a,z):
    # Boat song, then a letter. Three soft strokes for each movement.
    for i,s,d,c in bargrid(a,z,'Eb Bb/D Ab/C Bbs Eb/G Ab f Bb'):
        q=d/6
        if i in (0,2,4,6):play(s,c[0],.54,4.73*q)
        if i<4:
            pad(s,c[3],.53,d*.91)
            bow(s,c[1],.37,d*.94,.17)
        else:
            quartet(s,c,.34 if i==7 else .43,d*.96)
        for j,k in enumerate((1,3,5,2,4,3)):
            if (i>4 and j%2==0) or (i==7 and j>2):continue
            silk(s+j*q,c[k],.43 if j%3 else .51,1.59*q,.28)
    line(a+.029,2*q,[(0,70,1.76,.65),(2,75,.73,.67,.48),(3,77,1.28,.7),
                    (4.5,75,.49,.59),(5,70,.82,.55),(6,72,1.42,.67),
                    (7.5,68,1.39,.52),(9,65,2.37,.59)],'xiao',.76)
    line(a+q*24,q*2,[(0,67,1.53,.65),(2,70,.7,.57),(3,72,1.86,.72),
                    (5,75,.78,.59),(6,72,1.42,.64),(7.5,68,1.21,.53),
                    (9,65,1.57,.49)],'piano',.89)

def present(a,z):
    # Newer counterpoint on an electronic grid. The moving upper part
    # is still the same walking tune beneath the modern orchestration.
    for i,s,d,c in bargrid(a,z,'Eb g c Bb/D Ab Eb/G f Bbs c Ab f Bb'):
        b=d/4
        pulse(s,c[0],.58,b*1.67)
        if i<11:pulse(s+2.5*b,c[0]+12,.37,b*.91)
        if i>=2 and i<10:
            beat(s,.49)
            if i%2:beat(s+b*2.5,.35)
            air(s+b*1.5,.34)
            air(s+b*3.5,.31)
        if i<5:pad(s,c[3],.52,d*.91)
        else:quartet(s,c,.4+.09*(i in (8,9)),d*.96,4)
        for j,k in enumerate((1,3,4,2,5,4,3,5)):
            if (i<2 and j%3==0) or (i>=10 and j>=5):continue
            if j%2==0:play(s+j*b/2,c[k],.42,b*.83,-.34,'harp')
            else:glass(s+j*b/2,c[k]+12,.43 if j!=3 else .55,b,.35)
    line(a+.094,b*1.5,frame+[(6,72,1.39,.71),(8,70,1.93,.57)],'piano',.87)
    line(a+16*b,b,[(0,56,1.61,.61),(2,60,1.18,.66),(4,63,2.26,.72),
                     (7,58,.8,.57),(8,56,2.29,.63),(11,53,.82,.54),
                     (12,58,2.61,.64)],'cello',.69)
    line(a+32*b,b,[(0,67,2.11,.61),(3,70,.86,.55),(4,72,1.82,.68),
                     (6,75,1.41,.62),(8,77,1.39,.71),(9.5,75,.8,.65),
                     (11,72,.82,.6),(12,70,1.71,.53)],'horn',.74,-12)
    wave_in(z,39,b*2.84,.73)

def nature(a,z):
    # Wooden notes and breath for the field station. A single rippling harp
    # line continues into the glass of water and grows into the city.
    for i,s,d,c in bargrid(a,z,'Eb Ab Eb/G Bb/D c Ab f Bbs'):
        q=d/6
        if i<4:
            pad(s,c[2],.44,d*.89)
            play(s,c[0],.45,4.33*q)
        else:quartet(s,c,.42+.08*(i==5),d*.94,4)
        for j,k in enumerate((1,2,3,4,5,3)):
            if (i<3 and j%3==2) or (i==7 and j>3):continue
            play(s+q*j,c[k],.44 if j%3==0 else .33,q*1.58,.36,'harp')
        if i in (0,1,2,3):
            for j in (1,3,5):drop(s+q*(j+.42),c[4-j//2]+12,.38)
    line(a+.094,q*2,[(0,67,1.71,.58),(2,70,.75,.57),(3,72,1.34,.68),
                     (5,68,.92,.56),(6,67,1.64,.58),(8,63,.81,.53),
                     (9,65,1.74,.59)],'flute',.69)
    line(a+q*18,q*2,[(0,58,1.42,.56),(2,62,.81,.52),(3,63,1.58,.66),
                      (5,67,.87,.61),(6,68,1.29,.62),(7.5,63,1.21,.53),
                      (9,60,1.82,.6),(12,58,1.72,.57)],'cello',.67)
    line(a+q*30,q*2,[(0,75,1.32,.62),(1.5,72,.66,.56),(3,68,1.56,.59),
                      (5,65,1.18,.58),(6.5,62,1.21,.48)],'piano',.83)
    shimmer(z,.42,3.44*q)

def county(a,z,echo):
    # Leave the electronic grid. The old student's line becomes the
    # teacher's line, taken up one octave lower by the cello.
    first=bargrid(a,echo,'Eb Bb/D c Eb/Bb')
    second=bargrid(echo,z,'Ab Eb/G f Bbs')
    for i,(_,s,d,c) in enumerate(first+second):
        b=d/4
        if i in (0,2,4,6):ripples(s,c,.58,b*3.27,(0,2),.097)
        if i<2:
            pad(s,c[2],.49,d*.91)
            bow(s,c[1],.35,d*.94,-.19)
        else:
            quartet(s,c,[0,0,.42,.53,.6,.51,.46,.33][i],d*.94,5)
        if 1<i<7:
            for j,k in enumerate((1,2,4,3,4,5)):
                play(s+b*(.5+j*.5),c[k],.43,b*.93,.31,'harp')
    b=(echo-a)/16
    line(a+.13,b,[(0,70,2.24,.69),(3,67,1.27,.55),(5,65,1.63,.63),
                  (8,67,1.33,.61),(9.5,72,1.27,.69),(11,75,2.24,.7),
                  (14,70,1.42,.54)],'piano',.93)
    line(a+8*b,b,[(0,48,1.79,.63),(2,51,1.24,.72),(4,55,2.13,.69),
                   (7,58,.97,.62)],'cello',.72)
    # Exactly the same four notes as in the front row of 1955.
    b=(z-echo)/16
    line(echo+.37*b,b,frame,'piano',.89)
    line(echo,b,[(0,60,2.54,.73),(3,63,1.42,.57),
                  (5,58,1.36,.5),(7,55,.96,.52),(8,56,2.21,.54),
                  (11,53,.79,.48),(12,58,1.96,.5)],'cello',.66)
    line(echo+6*b,b,[(0,70,1.51,.54),(2,68,1.79,.57),
                     (4.5,65,1.57,.52)],'violin',.51)

def invitation(a,z,ask):
    # A literal reprise, this time with enough silence to hear the invitation.
    b=(ask-a)/7.27
    pad(a+.04,46,.42,b*5.41)
    play(a+.37*b,39,.43,b*5.74)
    line(a+.56*b,b,frame,'piano',.94)
    drop(a+3.62*b,82,.31)
    # Silence as the camera changes hands. Only the last sliver of the
    # invitation is underlined by a high preparation for the final reply.
    breath=z-ask
    d=max(.52,min(2.75,breath-3.98))
    if breath>6.58:
        pad(ask+4.2,53,.37,breath-4.4)
        play(ask+4.34,46,.39,breath-4.4)
    wave_in(z,46,d,.4)
    play(z-.53*d,58,.29,.51*d)

def together(a,z,credits):
    b=(credits-a)/16
    for i,s,d,c in bargrid(a,credits,'Eb Bb/D Ab Bbs'):
        quartet(s,c,[.49,.57,.68,.58][i],d*.97,6)
        ripples(s,c,.59,d*.72,(0,2,3),.071)
        if i in (1,2):
            for j,k in enumerate((1,2,4,3,5,4)):
                play(s+b*(.5+j*.5),c[k],.45,b*.99,.29,'harp')
    line(a+.055,b,frame+[(6,70,1.46,.67),(8,72,1.94,.75),
                        (10,75,1.83,.79),(12,77,1.34,.71),
                        (13.5,75,.62,.61),(14.5,70,1.24,.58)],'violin',.59)
    line(a+.084,b,frame+[(6,65,1.42,.59),(8,68,2.03,.69),
                        (11,63,.95,.59),(12,65,1.84,.61)],'horn',.69,-12)
    shimmer(credits,.42,b*2.16)
    # A complete reply. The last E-flat is allowed to decay on the pedal.
    for i,s,d,c in bargrid(credits,z,'Eb6 Eb'):
        q=d/6
        quartet(s,c,.51 if i==0 else .31,d*(.94 if i==0 else .61),5)
        ripples(s,c,.57,d*.89,(0,2,3))
    line(credits+.073,q,[(0,72,1.29,.67),(1.5,70,.76,.57),(2.5,67,1.76,.65),
                        (4.5,65,1.17,.57),(6,63,4.91,.73)],'piano',.95)
    silk(credits+6.17*q,75,.36,3.31*q,.24)

# Anchors are picture frame numbers. Adapting the length alters the local
# beat duration while keeping all instrument pitches at concert tuning.
cue_names=('request','title','autumn','case','hall','found','new','photographer',
           'poem','build','dance','still','library','frame','arch','boat',
           'gatenow','forest','teacher','echo','home','invite','belong','credits','end')
cue_frames=(0, 344, 429, 752, 1050, 1314, 1611, 1940, 2326, 2576, 2847, 2954, 3359, 3632, 4079, 4484, 4916, 5646, 6122, 6269, 6445, 6578, 6758, 7015, 7152)

def main():
    global N,mix
    parser=argparse.ArgumentParser(description='Synthesize the original score')
    parser.add_argument('--fps',type=int,default=24)
    parser.add_argument('--frames',type=int)
    parser.add_argument('--cuts',type=Path)
    args=parser.parse_args()
    cues=dict(zip(cue_names,cue_frames))
    if args.cuts:
        shots=json.loads(args.cuts.read_text(encoding='utf-8'))
        cues={s['id']:s['start'] for s in shots}
        cues['end']=shots[-1]['start']+shots[-1]['len']
    frames=args.frames if args.frames is not None else cues['end']
    if args.fps<=0 or frames<=0:parser.error('Positive frame count and rate required')
    N=round(frames*R/args.fps)
    times=[cues[k]*frames/cues['end']/args.fps for k in cue_names]
    if any(b-a<1 for a,b in zip(times,times[1:])):parser.error('Shot list out of order')
    mix=np.zeros((2,N),np.float32)
    timeline=[
        (opening,0,1), (title,1,2), (riverside,2,3), (departure,3,4),
        (hall_lights,4,6,5), (relay,6,7), (photograph,7,8), (poetry,8,9),
        (electronics,9,10), (dance,10,11), (study,11,12), (books,12,13),
        (photograph,13,14), (crossing,14,15), (letters,15,16), (present,16,17),
        (nature,17,18), (county,18,20,19), (invitation,20,22,21), (together,22,24,23)]
    for part,i,j,*internal in timeline:
        print(f'{times[i]:7.3f}–{times[j]:7.3f}  {part.__name__}',flush=True)
        if part==photograph:part(times[i],times[j],i==13)
        else:part(times[i],times[j],*(times[n] for n in internal))
    hall()
    master()

if __name__=='__main__':
    main()
