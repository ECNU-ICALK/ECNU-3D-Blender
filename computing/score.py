"""《差一个孔》 ·  A question in six notes, E G B A F♯ E.

Run python3 score.py (NumPy 2). Creates score.wav here, 7062 picture frames
at 24 fps, 48 kHz stereo PCM. All voices are synthesized. Piano, orchestral
instrument models and room are adapted from this project's 《丽娃河的两岸》.
New score, electronic instruments and arrangement for 《差一个孔》.
Pitch numbers are MIDI notes. Times are seconds except inside a phrase.
"""
from pathlib import Path
from functools import lru_cache
import wave
import numpy as np

R = 48000
N = 7062*R//24
tau = 2*np.pi
rng = np.random.default_rng(1958031979)
u = rng.uniform
mix = np.zeros((2,N), np.float32)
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


# The small glass-like electronic voice gradually takes over the notes
# first heard on the wooden mallet. Stereo repeats follow the local tempo.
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

# Low voice, fifth or tenth, two inner notes, upper part and extension.
chords={
    'e':(40,47,52,55,59,66), 'e7':(40,47,52,55,62,67),
    'C':(36,43,52,55,60,62), 'C6':(36,43,52,57,60,64),
    'D':(38,45,50,54,57,64), 'Ds':(38,45,50,55,57,62),
    'F#':(42,45,50,54,62,64), 'G':(31,43,50,55,59,62),
    'G6':(31,43,50,55,59,64), 'B':(35,47,50,55,59,62),
    'a':(33,45,52,55,60,64), 'A':(33,45,52,54,61,64),
    'b':(35,47,50,54,59,62), 'B7':(35,47,51,57,59,66),
    's':(35,42,52,54,59,64), 'g#':(40,47,52,56,59,62),
    'f#':(42,49,54,57,61,64), 'E':(40,47,52,56,59,64),
    'D/F#':(42,50,54,57,62,66), 'G/D':(38,43,50,55,59,62)
}

def bars(start,stop,names):
    names=names.split()
    d=(stop-start)/len(names)
    for i,name in enumerate(names):
        yield i,start+d*i,d/4,chords[name]

def phrase(s,b,notes,v=1,instrument='key',p=None):
    # Position, pitch, duration in local beats, velocity.
    for at,n,d,a in notes:
        t=s+b*at
        if instrument=='flute': wind(t,n,v*a,b*d,-.27)
        elif instrument=='cello': bow(t,n,v*a,b*d,.26,solo=True)
        elif instrument=='violin': bow(t,n,v*a,b*d,-.36,solo=True)
        elif instrument=='glass': glass(t,n,v*a,b,p or 0)
        elif instrument=='horn': wind(t,n,v*a,b*d,.24,True)
        else: play(t,n,v*a,d*b,p,instrument)

ask=[(0,64,1.24,.78),(.5,67,1.6,.62),(1.5,71,1.3,.84),
     (3,69,.61,.65),(3.5,66,.62,.55),(4,64,2.4,.73)]
river=[(0,74,1.5,.66),(1.5,71,1,.8),(2.5,69,.5,.62),(3,67,1.45,.72),
       (4.5,64,1.05,.58),(5.5,67,.49,.65),(6,69,1.34,.76)]

def move(notes,delta):
    return [(t,n+delta,d,v) for t,n,d,v in notes]

def strings(s,b,c,v,high=True):
    for n,pan,g in zip(c[:6 if high else 4],(.04,.35,-.5,.53,-.28,-.07),(.98,.77,.65,.62,.51,.41)):
        bow(s-.058,n,v*g,4*b+.057,pan)

def chord(s,c,v,d,order=(0,2,3,4),spacing=.047):
    for j,index in enumerate(order):
        play(s+j*spacing,c[index],v*(1-.10*j),d-j*spacing)

def build(s,n,v,d):
    # A crescendo on the destination pitch and its fifth.
    for note,p in ((n,-.54),(n+7,.54)):
        t=axis(d+.26)
        ph=tau*hz(note)*t
        env=rise(t,0,d)**2.5*curve(t,.07,.26)
        y=np.sin(ph)+.54*np.sin(ph*2.001)+.31*np.sin(ph*3)
        emit(s-d,y*env,v*.037,p)
    shimmer(s,v*.72,d)

def prologue():
    # Leave the sixth note out. A dissonant shadow answers at 66.
    phrase(.37,.89,ask[:-1],.94)
    play(.33,40,.48,3.7)
    pad(.04,47,.52,4.2)
    drop(2.14,83,.48)
    play(5.34,35,.68,3.7)
    play(5.397,54,.42,2.8)
    glass(6.86,70,.78)
    bow(6.05,51,.36,3.81,.2)
    pad(7.45,66,.53,3.03)
    glass(8.39,71,.47)
    glass(9.17,70,.4,.73,.37)
    # Lift the paper to the light.
    play(11.06,36,.59,3.8)
    for j,n in enumerate((52,55,62,64,71,74)):
        play(11.5+j*.56,n,.49+j*.04,2.28,None,'harp')
    bow(11.7,48,.46,3.81,.14)
    bow(12.53,55,.48,3.39,-.25)
    build(16,47,.91,2.64)
    # Five seconds of title including a pickup into the abacus.
    drum(16,.91)
    for i,s,b,c in bars(16,20.58,'e Ds'):
        strings(s,b,c,[.74,.59][i])
        chord(s,c,.73,2.12)
    phrase(16.02,.556,ask[:4]+[(4,67,1.6,.76),(6,62,1.58,.54)],.74,'horn')
    for j,n in enumerate((83,79,78,74)):
        drop(19.67+j*.29,n,.73-j*.09)

def clockwork():
    # Counterpoint between the two halves of the abacus, then turning gears.
    for i,s,b,c in bars(21,43,'e C G D e C a B7'):
        for j,index in enumerate([0,2,3,1,2,4,3,2]):
            if (j==3 and i%2==0) or (j==7 and i in (3,7)):continue
            v=[.91,.36,.54,.41,.59,.43,.46,.32][j]
            play(s+j*b*.5,c[index],v,.64*b,.26 if j%2 else -.34,'pizz')
        for j,index in enumerate((4,3,5,4)):
            if (i+j)%4!=2:drop(s+b*(.5+j),c[index]+12,.48+.16*(j==0))
        if i>=4:
            bow(s,c[0],.47,3.8*b,.07)
            for j in [0,1.5,3]:
                bow(s+b*j,c[1],.57,.37*b,.32,short=True)
        else:play(s,c[1],.39,b*2)
    phrase(21.1,.6875,ask[:4]+[(4,67,1.3,.73),(6,64,.9,.64)],.82,'harp')
    phrase(26.5,.6875,[(0,67,.77,.62),(1,69,.38,.48),(1.5,71,1.21,.7),(3,74,.89,.62),
                        (4.5,69,1.44,.67),(6,66,1,.43)],.71,'flute')
    phrase(32,.6875,move(ask,-12),.81,'key')
    phrase(37.43,.6875,[(0,64,1.3,.62),(1.5,67,.46,.67),(2,69,1,.6),(3.5,72,.47,.53),
                         (4,71,2,.77),(6,63,.69,.55)],.64,'flute')
    shimmer(43,.46,1.33)
    # Card loom. Two plucked lines cross one another in opposite directions.
    for i,s,b,c in bars(43,66,'e G a D G F# C B7'):
        for j,index in enumerate((1,2,3,4,2,4,5,3)):
            play(s+j*b*.5,c[index],.53 if j in (0,3,6) else .36,.87*b,-.37,'harp')
            if j%2 and i<7:
                play(s+j*b*.5+.024,c[5-j//2],.44,.54*b,.39,'pizz')
        if i>=2:strings(s,b,c,[0,0,.34,.36,.49,.53,.43,.28][i],i in (4,5))
        else:bow(s,c[0],.58,3.86*b,.12)
        if i in (0,2,4,6):play(s,c[0],.64,3*b)
    phrase(43.1,.71875,move(ask,-12),.7,'cello')
    phrase(48.82,.71875,[(0,64,1.41,.7),(1.5,67,.42,.6),(2,69,1.43,.65),(3.5,67,.46,.49),
                         (4,66,2.24,.72),(6.5,62,1.23,.46)],.68,'flute')
    phrase(54.5,.71875,river+[(8,67,1.37,.64),(9.5,64,.48,.6),(10,62,1.49,.57),
                              (12,63,1.4,.56)],.88)
    phrase(54.54,.71875,move(river,-12),.52,'cello')
    # The mechanical pattern stops. Only its abstraction remains.
    for i,s,b,c in bars(66,74,'e s'):
        for j in (1,3,4):pad(s,c[j],.55,3.82*b)
        pulse(s,c[0],.42,2.86,True)
    phrase(66.14,1,ask[:-1],.92,'glass')
    glass(71.88,71,.52,.63,.29)
    build(74,40,.84,2.75)

def electronics():
    # A sparse machine ostinato becomes six, then twelve notes per bar.
    for i,s,b,c in bars(74,98,'e C a b e D C Ds'):
        pulse(s,c[0],.81,1.31*b)
        pulse(s+b*1.5,c[0]+12,.47,.36*b)
        pulse(s+b*2,c[0],.61,b*.73)
        for j in ([0,2.5] if i<4 else [0,1.5,2.5,3.5]):
            beat(s+b*j,.61 if j==0 else .34)
        for j,index in enumerate((2,4,3,5,4,3,1,4)):
            if (i<2 and j in (3,6,7)) or (i in (3,7) and j>=6):continue
            glass(s+j*b*.5,c[index]+(12 if j%3==1 else 0),.61 if j in (0,3,6) else .4,b,.34*(-1)**j)
        if i>=2:
            for j in range(4):air(s+b*(j+.5),.31+(.12 if j%2 else 0))
            pad(s,c[2],.54,3.86*b)
        if i>=4:
            bow(s,c[1],.45,3.89*b,.2)
            for j in range(4):
                play(s+b*(j+.25),c[[3,2,1,2][j]],.34,b*.39,-.34,'pizz')
    phrase(80.03,.75,move(ask,-12),.79)
    phrase(86.24,.75,[(0,64,2.1,.56),(2.5,67,.44,.4),(3,69,.51,.53),(4,66,2.33,.69),
                       (7,62,.89,.55),(8,64,2.52,.61),(11,67,.78,.43),(12,69,2.21,.71)],.66,'horn')
    for i,s,b,c in bars(98,105.25,'a B Ds'):
        strings(s,b,c,.37+.087*i)
        for j in range(12):
            if i==2 and j>=9:break
            glass(s+j*b/3,c[[2,3,4,3,4,5][j%6]]+12,.36+(.19 if j%3==0 else 0),b,-.41+.073*j)
        drum(s,.69)
        if i<2:drum(s+2.5*b,.37)
    build(105.25,43,1.06,2.74)

def campus():
    # Beijing and Shanghai. Broad winds over a rising bass.
    for i,s,b,c in bars(105.25,121.75,'G D/F# e C B a'):
        strings(s,b,c,[.65,.6,.49,.57,.43,.42][i])
        chord(s,c,.66,3.23*b,(0,2,4))
        if i<4:drum(s,.74 if i%3==0 else .46)
        if i>=3:
            for j,index in enumerate((1,2,4,3,5,4)):
                play(s+b*(.5+j*.5),c[index],.48,.91*b,.29,'harp')
    phrase(105.3,.6875,move(river,-12),.88,'horn')
    phrase(110.78,.6875,[(0,59,1.44,.62),(1.5,62,.48,.51),(2,64,1.62,.79),
                         (4,60,1.48,.69),(5.5,59,.51,.54),(6,55,1.57,.52),
                         (8,57,.81,.54),(9,59,1.16,.67),(10.5,62,1.18,.71),
                         (12,60,1.42,.62),(13.5,59,.44,.53),(14,57,1.2,.51)],.71,'cello')
    phrase(113.58,.6875,[(0,79,1.47,.63),(1.5,76,.53,.54),(2,74,1.62,.57),
                        (4,71,1.04,.47),(6,67,1.14,.53),(8,69,2.13,.56)],.86)
    # Scope to microprocessor. Shift from the harp to a moving electronic timbre.
    for i,s,b,c in bars(121.75,134.5,'C G a Ds'):
        pulse(s,c[0],.62,b*3.4,True)
        pad(s,c[3],.56,3.9*b)
        for j,index in enumerate((1,2,4,3,5,4,2,3)):
            if i==3 and j>=6:continue
            if i<2:play(s+b*j/2,c[index]+12,.42,b*.76,.21,'harp')
            else:glass(s+b*j/2,c[index]+12,.54,b,.23*(-1)**j)
        if i>=2:
            beat(s,.46)
            beat(s+b*2.5,.33)
    phrase(121.81,.796875,move(river,-12),.57)
    phrase(128.02,.796875,[(0,64,1.88,.51),(2,60,.84,.43),(3.5,59,.43,.43),
                           (4,57,1.98,.62)],.62,'cello')
    shimmer(134.5,.43,1.66)
    # Liwa River, 1972. The hand-played phrase outlasts the pulses.
    b=19/24
    for i,s,_,c in bars(134.5,153.5,'G B C D e C'):
        chord(s,c,.57,3.66*b,(0,2,3))
        if i<2:bow(s,c[1],.37,b*3.82,.36)
        else:strings(s,b,c,.38+.041*(i-2),i>3)
        if i>=2:
            for j,index in enumerate((1,3,2,4,5,3)):
                play(s+b*(.5+j*.5),c[index],.45,.82*b,.17,'harp')
        if i>=3:
            for j in [0,1.5,2.5]:bow(s+b*j,c[1],.55,.38*b,.38,short=True)
    phrase(134.57,b,river+[(8,72,1.35,.69),(9.5,71,.5,.54),(10,67,1.6,.62),
                           (12,66,1.39,.53),(13.5,67,.39,.53),(14,69,1.22,.64)],.93)
    phrase(140.83,b,[(0,52,1.45,.66),(1.5,55,.47,.56),(2,59,1.95,.63),(4,57,2.87,.68),
                     (7,54,.74,.58),(8,55,1.92,.63),(10,59,.98,.69),(11,62,.87,.61),
                     (12,64,2.22,.72),(14.5,60,1.27,.51)],.74,'cello')
    phrase(147.19,b,[(0,71,1.48,.71),(1.5,74,.53,.63),(2,76,1.34,.68),
                      (4,79,1.6,.69),(6,76,1,.53),(7,74,.76,.5)],.69,'flute')
    build(153.5,38,.79,2.31)
    # Public demonstration, 1974.
    for i,s,b,c in bars(153.5,165.75,'Ds G C D'):
        strings(s,b,c,[.64,.67,.69,.53][i])
        drum(s,.76)
        if i<3:drum(s+b*2.5,.45)
        for j,index in enumerate((0,2,3,4,5,3,4,2)):
            if i==3 and j>=4:continue
            play(s+b*j*.5,c[index],.69 if j==0 else .47,.87*b,-.18,'key' if j%4==0 else 'harp')
    phrase(153.56,b,[(0,57,1.4,.73),(1.5,59,.45,.63),(2,62,2.86,.77),
                     (5,59,1.3,.66),(6.5,62,.52,.62),(7,64,2.63,.73),
                     (10,67,1.7,.75),(12,66,1.29,.64),(13.5,62,1.15,.5)],.76,'horn')
    phrase(159.63,b,[(0,76,1.87,.55),(2,79,1.51,.66),(4,78,.97,.61),
                      (5,74,1.87,.54)],.66,'violin')

def missing_hole():
    # Strip the orchestra back to the sound of counting.
    for i,s,b,c in bars(165.75,177.75,'e C a s'):
        pad(s,c[2],.54,3.8*b)
        pulse(s,c[0],.49,3.55*b,True)
        for j in range(5-i):
            k=[1,3,4,2,5][j]
            play(s+j*b*.5,c[k],.55-.04*j,b*.71,-.17,'pizz')
            if j%2==0:drop(s+j*b*.5+.023,c[k]+12,.47)
    phrase(171.78,.75,[(0,64,1.32,.61),(1.5,67,1.35,.55),(3,72,.8,.65),
                        (4,71,1.89,.58)],.8)
    # Exact reprise of the opening, then an extra chromatic pitch.
    phrase(178.12,.89,ask[:-1],.94)
    play(178.08,40,.48,3.7)
    pad(177.81,47,.52,4.2)
    play(182.86,35,.49,2.97)
    bow(183.17,54,.34,3.26,.23)
    for j,n in enumerate((64,67,71,70,69,66)):
        glass(184.26+j*.73,n,.68 if j!=3 else .98,.73,(-1)**j*.23)
    drop(186.45,82,.62)
    # Leave air at the reveal. Follow the extra term down to the bass.
    for i,s,b,c in bars(191.25,198,'C D'):
        chord(s,c,.59,3.2*b)
        bow(s,c[1],.44,3.73*b,.27)
        pad(s,c[3],.52,3.9*b)
    phrase(191.29,.84375,[(0,72,1.32,.7),(1.5,71,.88,.57),(2.5,67,1.32,.66),
                        (4,66,1.48,.61),(5.5,62,1.32,.59)],.81,'harp')
    # The first department, then personal computers.
    for i,s,b,c in bars(198,203.25,'G D/F#'):
        chord(s,c,.62,3.13*b)
        strings(s,b,c,.5)
    phrase(198.02,.65625,move(river,-12),.66,'horn')
    for i,s,b,c in bars(203.25,211.25,'e C a B7'):
        for j,index in enumerate((1,3,4,5,3,4,2,3)):
            if i==3 and j>3:continue
            glass(s+j*b/2,c[index],.64 if j%2==0 else .43,b,.27*(-1)**j)
        pulse(s,c[0],.69,b*1.76)
        if i<3:
            pulse(s+b*2.5,c[0],.46,b*.68)
            beat(s,.53)
            beat(s+b*2,.35)
            air(s+b*1.5,.36)
        pad(s,c[3],.51,b*3.46)
    # The missing E returns when the program prints 55.
    phrase(211.35,.75625,ask[:-1],.76)
    play(214.375,64,.84,2.87)
    play(214.384,40,.59,2.34)
    drop(214.398,76,.85)
    pad(214.36,55,.68,2.93)
    pad(214.36,59,.57,2.73)
    build(217.75,43,.68,1.57)

def network():
    # The Web expands outwards. An answering voice joins from the other side.
    for i,s,b,c in bars(217.75,233,'G B C D e G/D C D'):
        pulse(s,c[0],.71,1.42*b)
        pulse(s+2.5*b,c[0]+12,.48,.82*b)
        for j,index in enumerate((2,3,4,5,4,3,1,4)):
            if (j+i)%4==3:continue
            glass(s+b*j*.5,c[index]+(12 if j%3==2 else 0),.43+.17*(j==0),b,.48*(-1)**(j+i))
        for j in (0,2.5):beat(s+b*j,.54 if j==0 else .37)
        if i>1:
            for j in (1.5,3.5):air(s+b*j,.37,-.23)
        if i<4:pad(s,c[3],.64,3.62*b)
        else:strings(s,b,c,.4,False)
    phrase(217.76,.953125,river,.86)
    phrase(225.41,.953125,[(0,71,1.48,.69),(1.5,74,.44,.53),(2,76,1.48,.71),
                           (4,72,1.48,.64),(5.5,71,.46,.51),(6,69,1.62,.61)],.63,'flute')
    for i,s,b,c in bars(233,239.5,'C G/D'):
        strings(s,b,c,.47)
        chord(s,c,.51,3*b)
        for j,index in enumerate((1,2,3,4,5)):
            glass(s+b*(.5+j*.5),c[index]+12,.54,b,.45*(-1)**j)
    # Attention: three against four, layers of sound start to coincide.
    for i,s,b,c in bars(239.5,252.75,'e B C G a Ds'):
        pulse(s,c[0],.65,3.26*b)
        pad(s,c[3],.54,3.7*b)
        for j,index in enumerate((2,4,3,4,5,4)):
            if i==5 and j>=4:break
            glass(s+j*b*2/3,c[index]+(12 if i>=2 else 0),.53,b,-.44)
        for j,index in enumerate((1,2,3,4)):
            if i==5 and j==3:break
            play(s+b*j,c[index],.52,.74*b,.42,'harp')
            if i>=2:air(s+b*(j+.5),.29)
        if i>=2:beat(s,.58)
        if i>=3:bow(s,c[1],.53,3.84*b,.22)
    phrase(239.64,b*2,move(ask,-12),.57,'cello')
    phrase(246.22,b*2,[(0,67,1.31,.59),(1.5,69,.42,.58),(2,72,1.4,.69),
                         (4,74,1.45,.71)],.86)
    build(252.75,43,1.15,3.31)
    # Return to the campus. River melody now shared by horn and violin.
    for i,s,b,c in bars(252.75,267.75,'G F# e C a D'):
        strings(s,b,c,[.66,.6,.63,.69,.59,.47][i])
        chord(s,c,.61,3.28*b,(0,2,3))
        for j,index in enumerate((1,2,3,4,5,4,2,4)):
            if i==5 and j>=3:continue
            play(s+b*j*.5,c[index],.49,.98*b,.21,'harp')
            if i<=3 and j in (1,4,7):glass(s+b*j*.5,c[index]+12,.47,b,.41)
        if i<5:
            drum(s,.76 if i%2==0 else .49)
            drum(s+b*2.5,.44)
    melody=river+[(8,71,1.42,.74),(9.5,74,.47,.64),(10,76,1.68,.69),
                  (12,79,1.35,.76),(13.5,76,.52,.63),(14,74,1.53,.67),
                  (16,72,1.44,.65),(17.5,71,.48,.54),(18,69,1.67,.59),
                  (20,66,1.39,.5),(21.5,62,1.59,.52)]
    phrase(252.77,b,move(melody,-12),.78,'horn')
    phrase(252.82,b,melody[:13],.53,'violin')
    phrase(262.74,b,[(0,72,1.26,.61),(1.5,71,.44,.57),
                            (2,69,1.55,.66),(4,66,1.57,.52)],.73)

def ending():
    # A teacher leaves time for the answer.
    play(268.27,40,.46,2.64)
    phrase(268.34,.92,ask[:3],.78)
    play(272.08,70,.31,1.13)
    play(274.1,36,.48,3.74)
    bow(274.09,55,.29,3.96,.18)
    phrase(274.19,1.01,[(0,64,1.34,.51),(1,67,1.14,.58),(2.5,69,1.38,.5)],.83)
    # Ritardando. Final note of the answer is G3, MIDI 55.
    for s,n,v,d in [(280.24,31,.57,3.3),(280.36,50,.43,2.86),(280.55,55,.44,2.86),
                     (283.61,36,.5,2.16),(283.73,52,.39,2.07),(285.98,38,.42,1.74),
                     (286.14,50,.34,1.4)]:
        play(s,n,v,d)
    phrase(280.45,1,[(0,74,1.56,.69),(1.73,71,1.36,.61),(2.83,69,.74,.54),
                     (3.48,67,1.77,.59),(5.8,62,1.55,.47)],.86)
    for s,n,d in [(280.17,43,3.26),(283.52,48,2.21),(285.83,45,1.83)]:
        bow(s,n,.42,d,.15,solo=True)
    # The last six-note line is unhurried, over a G6/9.
    strings(288.21,.98,chords['G6'],.52)
    chord(288.28,chords['G6'],.61,3.71,(0,2,4),.076)
    phrase(288.34,.72,ask,.82)
    play(291.63,55,.51,2.44)
    drop(291.69,79,.37)

def master():
    # Slow dynamics at picture cuts. Preserve the short rests and the long
    # decays rather than normalizing individual notes.
    rms=np.sqrt(np.mean(mix.reshape((2,-1,R//4))**2,axis=(0,2)))
    smoothed=np.convolve(np.pad(rms**2,12,mode='edge'),np.hanning(25)/12,'valid')**.5
    gain=np.clip((.032/(.0001+smoothed))**.6,.61,1.55)
    for i in range(0,N,8*R):
        a=mix[:,i:i+8*R]
        t=(i+np.arange(a.shape[1]))/R
        a*=np.interp(t,np.arange(len(gain))*.25+.125,gain)*rise(t,0,.08)*(1-rise(t,N/R-2.17,2.17))
    peak=np.max(abs(mix))
    mix[:]*=min(.062/np.sqrt(np.mean(mix**2)),.707/peak)
    assert np.isfinite(mix).all() and np.max(abs(mix))<.708
    print('RMS, peak (dBFS)',*(round(float(20*np.log10(x)),2) for x in
                              (np.sqrt(np.mean(mix**2)),np.max(abs(mix)))))
    path=Path(__file__).with_name('score.wav')
    with wave.open(str(path),'wb') as wav:
        wav.setparams((2,2,R,N,'NONE','not compressed'))
        for i in range(0,N,R):
            wav.writeframes((mix[:,i:i+R].T*32767).round().astype('<i2').tobytes())

if __name__=='__main__':
    for part in (prologue,clockwork,electronics,campus,missing_hole,network,ending,hall,master):
        print(part.__name__,flush=True)
        part()
