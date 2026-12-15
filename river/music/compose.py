"""丽娃河的两岸  ·  Original orchestral cue for the Zhongbei campus film.

Run python3 compose.py with NumPy 2 installed. Output is score.wav beside
this script, 276 s at 48 kHz, signed 16-bit stereo PCM. No sound library.
Numbers in the arrangement are seconds, MIDI pitches and velocities.
Six notes, A D E F# E B, recur on both banks of the river.
"""
from pathlib import Path
from functools import lru_cache
import wave
import numpy as np

R = 48000
N = 276*R
tau = 2*np.pi
rng = np.random.default_rng(193019512026)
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

# Bass, cello, two inner parts, top of the harmony, colour note.
VOICES={
 'D':    (38,45,50,54,57,64),
 'DF':   (30,42,50,57,62,66),
 'DA':   (33,45,50,54,57,62),
 'G':    (31,43,50,59,62,69),
 'Bm':   (35,47,54,57,62,66),
 'As':   (33,45,52,57,62,67),
 'A':    (33,45,52,57,61,64),
 'AC':   (37,45,52,57,61,64),
 'Fsm':  (30,42,49,57,61,64),
 'FA':   (33,45,54,57,61,66),
 'Em':   (40,47,52,55,62,66),
 'Fs':   (30,42,49,58,61,64),
 'BD':   (38,47,54,59,62,66),
 'C':    (36,43,52,55,62,67),
 'Cs':   (37,44,53,59,61,68),
 'B':    (35,47,54,59,63,66),
 'Bs':   (35,47,54,59,64,66),
 'E':    (40,47,52,56,59,66),
 'BE':   (39,47,54,59,63,66),
 'Cm':   (37,49,56,59,64,68),
 'Gm':   (32,44,51,59,63,66),
 'EG':   (32,44,52,59,64,68),
 'AE':   (40,45,52,57,61,66),
 'As6':  (33,45,52,57,61,66),
 'Gm6':  (31,43,50,58,62,64),
 'Am':   (33,45,52,55,60,64),
 'BmA':  (33,45,54,59,62,66),
 'Es':   (40,47,52,57,59,64),
 'E6':   (28,40,47,56,64,73)
}
def chord(s,d,name,v,mode):
    root,cello,viola,inner,top,color=VOICES[name]
    # The left hand and desk entries spread subtly around the downbeat.
    if mode!='fade':
        deep=.81 if mode in ['flight','rise','prism'] else .70
        play(s+.004,root,v*deep,d+.17,-.06)
    bow(s-.06,cello,v*.97,d,.40)
    bow(s+.014,viola,v*.83,d*.977,.17)
    if v>=.34:bow(s-.029,inner,v*.71,d*.944,-.12)
    if v>=.53:bow(s+.043,top,v*.59,d*.909,-.39)
    if v>.74 and mode not in ['read','prism']:
        bow(s+.18,color,v*.45,d*.87,-.46)
    if mode in ['sky','water','paper']:
        # The figure at the river loosens from 4/4 into pairs of triplets.
        order=(cello,viola,inner,top,inner,viola)
        mask=(0,2,4) if mode=='sky' else (0,1,2,4)
        if mode=='paper':mask=(0,2)
        for j in mask:
            play(s+.051+j/3,order[j],v*(.78 if j==0 else .61),1.39,-.08 if mode=='paper' else .28,'key' if mode=='paper' else 'harp')
    if mode=='arch':
        play(s+.056,viola,v*.74,d*.8,.15)
        play(s+.712,inner,v*.48,.99,.21)
        play(s+1.347,top,v*.56,.91,.31)
        if s>44:drum(s,v*.41)
    if mode=='enter':
        order=(cello,viola,inner,top)
        for j,r in enumerate([0,.67,1,1.67]):
            play(s+r,order[j],v*(1.11 if j==0 else .79),.57,.38-j*.22,'pizz')
        play(s+.33,viola,v*.77,1.43,.19)
        play(s+1.35,inner,v*.64,1.07,.08)
    if mode in ['read','prism','rise','flight']:
        flash=[cello,viola,inner,top,viola,inner,top,inner]
        chosen={
            'read':(0,2,3,4,5,7),
            'prism':(0,2,3,5,6,7),
            'rise':(0,1,2,3,4,5,6,7),
            'flight':(0,1,2,3,4,5,6,7)
        }[mode]
        for j in chosen:
            at=s+j*.25
            vel=(1,.59,.71,.85,.81,.59,.76,.62)[j]*v
            if mode=='read':
                play(at,flash[j],vel*1.14,.41,.20 if j%2 else -.21,'pizz')
                if j in (0,3,5):bow(at,flash[j]+12,.69*vel,.22,-.19,short=True)
            if mode=='prism':
                play(at,flash[j],vel*.87,.67,-.33,'harp')
                if j in (0,3,6):
                    play(at,flash[j]+12,.62*vel,.59,.25)
                    drop(at,flash[j]+12,.65*vel)
            if mode in ['rise','flight']:
                bow(at,flash[j],.81*vel,.21,.11,short=True)
                if j in [1,3,6]:play(at+.012,flash[j]+12,vel*.55,.87,.29,'harp')
                if j in [0,3,6] and mode=='flight':
                    bow(at,flash[j]+12,.58*vel,.25,-.33,short=True)
        drum(s,v*dict(read=.54,prism=.63,rise=.84,flight=1.11)[mode])
        if mode in ['rise','flight']:
            drum(s+1.48,v*.46)
            play(s+.03,cello,.64*v,1.36,.11)
            play(s+.47,viola,.58*v,1.26,.09)
            play(s+1,inner,.66*v,.93,.17)
        if mode=='flight':
            bow(s,root,v*.74,d*.83,.17)
            play(s+1.003,root,.52*v,1.26,.03)
    if mode=='fade':
        play(s,root,v*.72,d+.37,-.05)
        play(s+.085,cello,v*.55,d*.94,.03)
        play(s+.203,viola,v*.66,d,.24)
def bars(start,harmony,dynamics,mode):
    names=harmony.split()
    assert len(names)==len(dynamics)
    for i,(h,v) in enumerate(zip(names,dynamics)):
        chord(start+2*i,2,h,v,mode)
def tune(s,rows,kind,level=1):
    for off,n,d,v in rows:
        at=s+off
        v*=level
        if kind=='flute':wind(at,n,v,d)
        if kind=='horn':wind(at,n,v,d,.23,True)
        if kind=='solo':bow(at,n,v,d,.19,solo=True)
        if kind=='violins':bow(at,n,v,d,-.39)
        if kind=='ivory':play(at,n,v,d)
        if kind=='harp':play(at,n,v,d,.44,'harp')
def ripple(s,seq,v,dt=.147):
    for j,n in enumerate(seq):
        z=j/len(seq)
        play(s+dt*j,n,v*(.81+z*.31),1.02,-.24+.49*z,'harp')

def arrange():
    # I. Looking down the river. The first answer comes up from the lower strings.
    # At the surface: a held open fifth, then one small reflection.
    bow(.18,50,.34,3.47,.18)
    bow(.63,57,.32,3.21,-.27)
    bow(1.47,64,.29,2.59,-.19)
    play(.32,45,.40,3.4,.08)
    play(.81,62,.52,2.8)
    play(1.67,69,.46,2.51)
    play(2.63,76,.38,2.13)
    ripple(3.18,[45,50,54,57,64],.32,.154)
    bars(4,'D DF G Bm G As',[.41,.43,.54,.58,.60,.65],'sky')
    tune(4,[(.26,69,1.69,.66),(.94,74,1.45,.74),(1.63,76,.93,.63),
            (2.03,78,1.83,.80),(3.36,76,1.12,.59),(4.05,71,1.69,.71),
            (5.38,74,1.5,.55),(6.61,69,.89,.53),(7.03,74,1.3,.64),
            (7.67,76,.85,.56),(8.01,81,1.72,.75),(9.41,78,.81,.71),
            (10.01,74,1.64,.68),(11.34,73,.71,.59)],'ivory')
    tune(4,[(3.76,50,1.72,.43),(5.61,54,1.35,.46),(6.95,57,1,.54),
            (8.01,59,1.86,.53),(9.93,57,1.97,.49)],'solo')
    drop(4.94,86,.19)
    ripple(14.61,[45,52,57,62,64,69,74],.39,.183)
    shimmer(16,.39,2.31)
    print('00–16  两岸',flush=True)

    # II. Walk in the present. The changed gate is heard as a change to B minor.
    bars(16,'D AC Bm Fsm G DF Em A',[.65,.57,.64,.55,.71,.67,.56,.57],'enter')
    bars(32,'G Fs',[.50,.52],'paper')
    tune(16,[(.019,69,.54,.76),(.64,74,.56,.89),(1.34,76,.48,.76),
             (1.99,78,.94,.93),(3.01,76,.84,.75),(4.02,71,1.41,.78),
             (5.61,69,.29,.61),(6.04,66,1.23,.78),
             (7.65,69,.27,.66),(8.03,74,.57,.81),(8.71,76,.45,.72),
             (9.34,81,.79,.81),(10.26,78,.61,.75),(11.01,74,.77,.66),
             (12.08,71,1.05,.73),(13.38,67,.49,.57),(14.05,69,1.32,.65)],'flute',.78)
    tune(16,[(.07,62,1.76,.56),(1.67,64,.81,.51),(2.03,69,1.63,.57),
             (3.41,73,1.02,.52),(4.04,74,.97,.64),(4.69,71,1.07,.53),
             (5.37,66,.74,.55),(6.03,64,.88,.52),(6.68,66,1.5,.57),
             (8.02,59,1.52,.63),(8.64,62,.94,.46),(9.34,66,.96,.55),
             (10.04,69,1.87,.66),(11.33,66,.99,.60),(12.02,62,1.64,.65),
             (13.69,59,1.02,.58),(14.39,61,1.57,.61),
             (16.02,62,1.62,.74),(17.05,59,.94,.53),(17.68,57,1.01,.51),
             (18.03,58,1.17,.67),(19.33,61,.87,.52)],'ivory')
    tune(31.9,[(.05,55,1.8,.64),(2.02,54,1.67,.58)],'violins')
    # Bicycles under the canopy. The little group of three is passed
    # from the high side of the keyboard to the opposite side of the harp.
    bars(36,'Bm G Em Fs',[.57,.62,.67,.53],'enter')
    tune(36,[(.03,66,.91,.67),(.68,71,.74,.61),(1.03,74,.84,.72),
        (2.06,71,1.32,.65),(3.33,67,.96,.62),(4.06,64,.76,.56),
        (4.68,67,.71,.52),(5.03,71,.81,.68),(6.04,70,1.26,.57),
        (7.33,66,1.16,.45)],'ivory')
    tune(36,[(.08,59,1.68,.61),(1.97,55,1.56,.64),(3.98,52,1.55,.56),
        (5.96,54,1.62,.51)],'violins')
    ripple(37.07,[54,59,62,66,71],.37,.168)
    ripple(41.07,[52,55,59,62,67],.43,.166)
    print('16–44  校门',flush=True)

    # III. Lawn and auditorium. The solo cello inverts the question.
    bars(44,'Bm FA G DF Em BD',[.47,.46,.49,.44,.49,.59],'paper')
    bars(70,'G As D G DA A',[.65,.71,.79,.72,.80,.72],'arch')
    tune(44,[(.09,47,.97,.56),(1.01,54,.75,.64),(1.76,57,1.32,.68),
             (3.17,54,.7,.55),(3.95,55,1.44,.69),(5.44,50,.48,.49),
             (5.98,54,1.48,.64),(7.63,57,.37,.57),(8.04,59,1.22,.71),
             (9.33,62,.54,.61),(10.02,66,.84,.65),(10.97,62,1.2,.56)],'solo')
    tune(44,[(.32,66,1.21,.54),(.99,71,1.3,.67),(1.64,73,.92,.51),
             (2.05,73,1.34,.48),(3.41,69,1.45,.56),(4.05,67,2.06,.62),
             (5.73,69,.87,.47),(6.03,66,1.73,.56),(8.06,62,1.57,.65),
             (9.33,64,.86,.51),(10.07,66,1.68,.67),(11.33,69,.97,.58)],'ivory')
    # A first lesson, and the long absence: a major subdominant turns
    # minor. The desks leave one by one before the low horn returns.
    bars(56,'G DF',[.52,.50],'water')
    tune(56,[(0,67,1.26,.61),(1.33,62,.97,.54),(2.02,66,1.66,.61),
        (3.3,69,.92,.54)],'ivory')
    tune(56,[(.07,59,1.53,.48),(2,57,1.74,.54)],'flute')
    bars(60,'Gm6 DA',[.44,.35],'paper')
    bow(60.04,58,.55,1.88,-.32,solo=True)
    bow(62.02,57,.49,2.03,-.19,solo=True)
    bow(63.95,47,.47,2.24,.32)
    bow(64.09,54,.41,2.16,.11)
    play(60.17,62,.49,1.72)
    play(61.27,64,.42,1.13)
    play(62.12,62,.51,2.19)
    play(63.97,35,.42,2.36)
    play(64.19,50,.37,1.83)
    tune(60,[(4.04,54,1.59,.53),(6.09,55,1.24,.58),(7.37,59,.55,.62),
        (8.02,57,1.63,.65)],'horn')
    bars(66,'Em DA',[.48,.57],'paper')
    tune(66,[(0,59,1.13,.56),(.7,62,.93,.49),(1.33,67,.82,.54),
        (2.03,66,1.27,.59),(3.31,69,.95,.55)],'ivory')
    tune(70,[(.03,55,1.07,.68),(1.3,59,.64,.72),(2.04,62,1.24,.78),
             (3.37,61,.56,.61),(4,62,1.76,.80),(6.02,59,1.35,.75),
             (7.34,55,.57,.68),(8.01,57,1.52,.73),(9.64,54,.3,.56),
             (10.03,52,1.62,.67)],'horn')
    tune(70,[(.31,67,.91,.65),(1.02,71,.89,.56),(1.68,74,.74,.62),
             (2.06,76,1.82,.72),(3.49,73,.78,.52),(4.04,74,1.89,.78),
             (5.68,69,.68,.48),(6.02,71,1.66,.62),(7.38,74,1.12,.58),
             (8.03,78,1.57,.78),(9.34,76,.86,.62),(10.03,73,1.62,.68)],'ivory')
    tune(70,[(.31,59,1.43,.56),(2,57,1.87,.55),(4.03,66,1.83,.69),
             (6.01,67,1.95,.68),(7.98,69,1.71,.70),(10,64,1.64,.51)],'violins')
    shimmer(73.93,.41,1.72)
    ripple(80.86,[45,52,57,61,64,69,73],.43,.145)
    # Welcoming the new intake, walking towards the next phrase.
    bars(82,'D G A',[.72,.66,.58],'enter')
    tune(82,[(0,62,1.29,.76),(1.36,57,.45,.63),(2.06,59,1.31,.76),
        (3.38,62,.59,.64),(4.07,61,1.57,.69)],'horn')
    tune(82,[(0,74,1.32,.73),(.98,69,.81,.61),(1.67,66,.63,.53),
        (2.04,67,1.16,.62),(3.03,71,.96,.64),(4.06,69,1.07,.58),
        (5.26,64,.93,.51)],'ivory')
    shimmer(82,.37,1.02)
    print('44–88  草坪与思群堂',flush=True)

    # IV. Books, then the sports field. Straight eighth notes replace the triplets.
    # Books carried home. Slow call, quicker answer, short phrases in
    # wood and felt for the handwritten cards. The flute clears for paper.
    bars(88,'D AC Bm G DF Em',[.45,.49,.46,.55,.59,.57],'paper')
    tune(88,[(.12,54,1.51,.43),(2.09,52,1.71,.49),(4.02,54,.97,.48),
        (5.07,57,.72,.54),(6.06,59,1.69,.57),(8,57,1.42,.53),
        (9.34,54,.53,.47),(10.01,55,1.36,.51)],'solo')
    tune(88,[(.06,69,.79,.65),(.77,74,1.28,.69),(2.04,73,1.23,.62),
        (3.45,69,.89,.54),(4.05,66,1.16,.56),(5.39,62,.88,.46),
        (6.02,59,.89,.56),(6.82,62,.77,.51),(7.43,67,.81,.59),
        (8.04,69,1.24,.63),(9.37,66,.96,.52),(10,64,1.56,.57),
        (11.32,62,1.04,.49)],'ivory')
    bars(100,'C G Am A',[.52,.57,.58,.61],'enter')
    tune(100,[(.04,64,1.01,.58),(.75,67,.79,.59),(1.34,72,.96,.66),
        (2.05,71,1.39,.62),(3.39,67,.73,.49),(4.04,69,1.12,.55),
        (5.36,72,.76,.67),(6.04,73,1.33,.65),(7.31,69,.81,.49)],'ivory')
    for at,n in [(100.66,55),(101.41,60),(102.66,59),(103.37,62),
                 (104.64,60),(105.4,64),(106.63,61),(107.21,64)]:
        drop(at,n+12,.31)
    bars(108,'D AC Bm FA G DF',[.67,.62,.69,.62,.74,.66],'read')
    tune(108,[(.01,69,.77,.77),(.76,74,.46,.66),(1.02,76,.67,.69),(1.53,78,.91,.79),
             (2.52,76,.66,.65),(3.25,73,.73,.56),(4.04,71,1.11,.72),(5.27,74,.56,.71),
             (5.74,71,.47,.58),(6.02,69,1.08,.72),(7.17,66,.77,.48),
             (8.02,67,.89,.81),(8.75,71,.61,.66),(9.01,74,.69,.66),(9.53,79,1.09,.82),
             (10.26,78,.75,.71),(11.02,74,.97,.54),(12.01,69,.78,.51)],'ivory')
    tune(108,[(.07,54,1.62,.66),(1.95,52,1.88,.59),(4,54,1.46,.64),(5.49,57,.43,.54),
             (6.03,61,1.64,.68),(8,62,1.63,.61),(10,66,1.17,.72),
             (11.24,62,.74,.57),(12,62,.76,.53)],'violins')
    tune(115.75,[(0,62,.2,.53),(.27,67,.68,.65),(1.04,71,.54,.6),(1.78,74,.41,.59),
                (2.33,69,.86,.64),(3.48,66,.46,.63),(4.28,69,.67,.50)],'flute',.75)
    # The dance is in triple metre. Align successive accents to the same
    # foot contacts as the character rig in dance.js after the camera edit.
    beat=(7/12)*7.07/6.93
    cue=120.93-.04*7.07/6.93
    shimmer(cue,.44,1.49)
    for j,name in enumerate(['Em','Fsm','G','As']):
        at=cue+3*beat*j
        root,bass,tenor,viola,upper,color=VOICES[name]
        chord(at,3*beat,name,[.68,.71,.75,.63][j],'waltz')
        drum(at,.48)
        for k,n in enumerate((bass,viola,upper)):
            s=at+k*beat
            play(s,n,.77 if k==0 else .57,.55,.26,'pizz')
            bow(s,n+12,.55,.24,-.19,short=True)
            play(s+beat/2,n+12,.38,.63,.07,'harp')
        lead=((76,71,67),(69,73,76),(79,78,74),(76,74,73))[j]
        for k,n in enumerate(lead):
            play(at+k*beat,n,.75 if k==0 else .62,.76)
        wind(at,lead[0]-12,.51,beat*2.24)
    shimmer(127.91,.32,1.123)
    print('88–128  图书馆与操场',flush=True)

    # V. On the bridge the pulse opens up again. One call is answered a fifth
    # down and against a different bass when we reach the other bank.
    # The field gives way to the bridge. Ripples stretch over two bars.
    bars(128,'D DA Em As',[.42,.37,.45,.49],'sky')
    tune(128,[(.1,62,1.52,.62),(2.03,57,1.44,.49),(4.03,59,1.25,.56),
        (5.36,55,.48,.52),(6.08,57,1.66,.49)],'flute')
    tune(128,[(.01,74,2.16,.61),(1.42,69,1.27,.49),(2.05,66,1.64,.46),
        (3.46,62,1.37,.43),(4.08,64,1.63,.50),(5.71,67,.91,.47),
        (6.07,69,1.69,.54)],'ivory')
    ripple(130.24,[45,50,54,57,62,66,69,74],.28,.189)
    ripple(134.12,[45,52,57,62,64,69],.31,.262)
    bars(136,'G DF Em BD G Bm Em As C Fs',[.40,.44,.39,.45,.51,.46,.58,.65,.59,.60],'water')
    tune(136,[(.3,62,1.86,.59),(.97,67,1.38,.64),(1.69,69,1.25,.47),
             (2.04,71,1.42,.61),(3.35,69,1.11,.5),(4.01,64,1.36,.62),
             (5.02,62,1.26,.53),(6.07,66,1.27,.53),(7.36,62,.81,.44),
             (8.02,59,1.84,.47),(9.38,62,.87,.46),(10.04,57,1.81,.46),
             (12.06,59,1.62,.51),(13.66,62,1,.56),(14.04,64,1.17,.59),
             (15.03,69,1.6,.55),(16.05,67,1.4,.61),(17.39,64,.78,.51),
             (18.02,61,1.66,.67),(19.39,58,.81,.47)],'ivory')
    tune(140,[(.03,76,1.11,.54),(1.35,74,.44,.55),(2.01,71,1.36,.65),
             (3.69,69,.29,.63),(4.07,74,.56,.72),(4.69,76,.48,.62),
             (5.36,78,.91,.69),(6.36,76,.61,.63),(7.08,74,.79,.6),
             (8.02,71,1.21,.62),(9.39,67,.53,.51),(10.05,69,1.51,.64)],'flute',.86)
    tune(147.9,[(.05,55,1.84,.54),(2.04,57,1.77,.5),(4.04,52,1.86,.63),
               (6.04,54,1.51,.52)],'solo')
    drop(136.94,79,.33)
    drop(144.08,86,.24)
    ripple(147.19,[47,54,59,62,66,71],.35,.146)
    shimmer(155.95,.38,1.88)
    print('128–156  舟与桥',flush=True)

    # VI. The old photograph. Two interlocking patterns begin under the machine.
    bars(156,'Bm DF G Fs',[.52,.58,.61,.47],'sky')
    tune(156,[(.09,54,.83,.53),(.84,59,1.01,.58),(2.03,57,1.38,.55),
        (3.71,54,.48,.42),(4.12,55,1.57,.61),(6.08,54,1.37,.50)],'solo')
    tune(156,[(0,66,1.64,.67),(1.37,62,.78,.53),(2.03,69,1.51,.61),
        (3.35,66,.79,.52),(4.07,67,1.65,.64),(5.38,71,.83,.53),
        (6.03,70,1.68,.57)],'ivory')
    bars(164,'Bm AC D G',[.55,.55,.59,.61],'enter')
    bars(172,'Bm FA G As Bm AC G A',[.62,.68,.65,.73,.72,.69,.82,.78],'prism')
    tune(164,[(0,66,1.04,.66),(.97,71,1.08,.68),(1.67,73,.67,.56),
             (2.02,73,1.64,.67),(3.02,69,1.02,.48),(4.03,66,1.25,.65),
             (5.02,62,1.56,.48),(6.02,59,1.68,.68),(7.36,62,.89,.58),
             (8.01,66,1.23,.69),(9.04,64,1.16,.49),(10.02,61,1.06,.61),
             (11.25,57,.62,.48),(12.03,59,1.42,.53),(13.06,62,1.05,.47),
             (14.02,64,1.32,.58),(15.28,69,.71,.52),(16.03,71,1.36,.69),
             (17.74,74,.77,.64),(18.52,73,1.32,.67),(19.51,69,.75,.49),
             (20.02,67,1.43,.61),(21.64,71,.71,.57),(22.03,73,1.26,.68)],'ivory')
    tune(164,[(.06,47,1.76,.5),(2.03,49,1.59,.51),(4.01,50,1.84,.59),
             (5.97,55,1.28,.54),(7.97,54,1.51,.59),(9.93,57,1.75,.58),
             (12.04,55,1.47,.66),(13.98,52,1.73,.58)],'solo')
    tune(179.94,[(0,62,1.6,.69),(2,64,1.8,.67),(4.01,67,1.77,.79),
                 (5.95,69,1.69,.74)],'violins')
    for j in range(4):
        bow(185.96+j*.49,[45,52,57,61][j],.61+j*.047,.26,.18,short=True)
    shimmer(188,.39,2.17)
    # The exhibition's mechanical printer carries the pulse by itself
    # until a piano takes over its rhythm for the return to campus.
    bars(188,'D DF G DA',[.51,.48,.51,.54],'paper')
    tune(188,[(.02,62,.87,.65),(.69,66,.77,.52),(1.33,69,.73,.59),
        (2.01,74,1.42,.61),(3.44,69,1.17,.47),(4.06,67,1.83,.53),
        (6.08,66,1.16,.55),(7,69,.89,.56)],'ivory')
    tune(188,[(.08,54,1.45,.56),(2.14,57,1.69,.53),(4.12,59,1.68,.56),
        (6.01,57,1.69,.62)],'violins')
    bars(196,'Em As',[.61,.71],'prism')
    ripple(198.23,[45,52,57,62,64,69,73],.43,.22)
    shimmer(199.91,.49,1.97)
    print('156–200  河西',flush=True)

    # VII. A lab, a question and a model. The rising bass anticipates the
    # final move up a tone. A single suspended bar clears the view at 236.
    # The arcade opens onto the science building. The old question now
    # has two answers: horn in the bass and flute above the central line.
    bars(200,'D DF G Bm Em A',[.73,.67,.73,.70,.64,.71],'arch')
    tune(200,[(.09,57,.56,.66),(.69,62,.55,.72),(1.33,64,.52,.61),
        (2.06,66,1.14,.74),(3.38,64,.46,.62),(4.01,59,1.29,.71),
        (5.4,62,.47,.61),(6.03,66,1.27,.64),(7.36,62,.54,.55),
        (8.02,59,1.34,.66),(9.37,55,.51,.56),(10.01,57,1.67,.61)],'horn')
    tune(204,[(.08,67,1.11,.55),(1.38,71,.52,.51),(2.03,74,1.36,.56),
        (3.37,71,.54,.48),(4.02,67,1.34,.52),(5.36,64,.52,.41),
        (6.03,69,1.54,.49)],'flute')
    tune(200,[(.07,74,1.36,.71),(1.37,69,.83,.57),(2.06,66,1.44,.61),
        (3.32,62,.83,.52),(4.04,59,1.46,.59),(5.41,62,.86,.52),
        (6.08,66,1.47,.62),(7.37,62,.9,.52),(8.04,64,1.31,.53),
        (9.38,67,.82,.47),(10.03,69,1.48,.62),(11.38,73,.86,.56)],'ivory')
    shimmer(212,.38,1.79)
    bars(212,'D AC Bm G Em DF G As',[.81,.74,.82,.77,.75,.78,.86,.78],'rise')
    bars(228,'Bm Cs Fsm',[.68,.77,.81],'prism')
    chord(234,2,'Bs',.74,'arch')
    tune(212,[(.04,69,.89,.77),(.76,74,.69,.69),(1.28,76,.59,.59),
              (1.99,78,1.27,.76),(3.21,76,.72,.63),(4.04,71,1.38,.79),
              (5.04,74,1.24,.65),(6.04,79,1.51,.80),(7.31,78,.79,.60),
              (8.04,76,1.39,.76),(9.53,71,.77,.59),(10.03,74,1.41,.76),
              (11.33,69,.86,.49),(12.03,71,1.37,.71),(13.32,67,1.08,.63),
              (14.04,69,1.56,.70),(15.36,73,.86,.57),(16.03,74,1.13,.69),
              (17.03,71,1.11,.57),(18.05,73,1.19,.74),(19.06,68,.89,.62),
              (20.08,69,1.63,.76),(21.49,73,.77,.63),(22.02,76,.98,.68),
              (23.01,75,.68,.52)],'ivory')
    tune(212,[(.02,54,1.68,.72),(2,57,1.61,.68),(4,59,1.19,.71),
              (5.34,57,.61,.57),(6.02,55,1.76,.72),(8.03,52,1.83,.71),
              (10.04,54,1.58,.73),(12.05,55,1.77,.77),(14.03,57,1.62,.78)],'horn',.84)
    tune(212,[(0,62,1.73,.66),(2,61,1.77,.63),(4.01,62,1.74,.63),
              (5.96,67,1.49,.74),(7.98,64,1.54,.72),(10.01,66,1.57,.74),
              (12.02,67,1.48,.76),(13.94,69,1.84,.72),(16,66,1.67,.61),
              (18.02,65,1.78,.65),(19.99,66,1.61,.72),(21.96,64,.88,.58),
              (22.96,63,.78,.62)],'violins')
    shimmer(227.93,.41,1.45)
    ripple(234.21,[35,42,47,54,59,63,66,71,75,78],.52,.169)
    shimmer(235.98,.73,2.74)
    print('200–236  理科大楼',flush=True)

    # VIII. Same six notes in E. The full orchestra gives the theme back to
    # a single pair of hands, playing the last question in the lower octave.
    bars(236,'E BE Cm Gm A EG',[.94,.87,.95,.86,.99,.89],'flight')
    bars(248,'A EG Fsm Bs',[.92,.86,.78,.71],'rise')
    bars(256,'E BE Cm A',[.70,.65,.61,.57],'arch')
    tune(248,[(.07,69,1.71,.78),(1.93,68,1.72,.71),(3.98,66,1.51,.66),
        (5.97,64,.91,.62),(6.92,63,.91,.53),(8.01,64,1.71,.68),
        (10.09,63,1.72,.61),(11.97,61,1.72,.64),(14.01,57,1.76,.53)],'violins')
    tune(248,[(.04,61,1.12,.72),(1.39,64,.62,.64),(2.01,59,1.66,.68),
        (4.06,57,1.14,.62),(5.42,54,.53,.53),(6,59,1.72,.61),
        (8,56,1.6,.57),(10.01,54,1.56,.55)],'horn')
    tune(248,[(.07,76,1.22,.78),(1.41,73,.77,.67),(2.03,71,1.48,.69),
        (3.4,68,.88,.57),(4.05,69,1.58,.66),(5.41,73,.81,.57),
        (6.03,71,1.36,.69),(7.38,75,.74,.57),(8.08,76,1.57,.74),
        (9.41,71,.87,.61),(10.03,68,1.34,.62),(11.36,66,.81,.51),
        (12.01,64,1.53,.64),(13.39,68,.79,.51),(14.06,69,1.46,.56),
        (15.33,64,.84,.47)],'ivory')
    shimmer(256,.37,2.23)
    bars(264,'Fsm Bs',[.66,.53],'water')
    bars(268,'E AE',[.50,.48],'fade')
    chord(272,3.14,'E6',.40,'fade')
    tune(236,[(.03,71,.83,.87),(.77,76,.62,.79),(1.29,78,.73,.69),
              (2.03,80,1.37,.87),(3.36,78,.89,.64),(4.05,73,1.59,.84),
              (5.33,76,1.32,.75),(6.05,71,1.28,.71),(7.37,68,.76,.68),
              (8.03,69,1.26,.81),(9.03,73,.99,.71),(10,76,1.72,.84),
              (11.43,71,.82,.59),(28,69,1.76,.69),(29.34,66,.77,.51),
              (30.06,64,1.48,.68),(31.34,63,.81,.54),(32.02,59,1.13,.66),
              (32.68,64,1.37,.68),(33.37,66,.97,.53),(34.04,69,1.51,.67),
              (35.31,66,.89,.51),(36.04,64,3.52,.69)],'ivory')
    tune(236,[(0,64,.73,.72),(.66,68,.67,.76),(1.35,71,.74,.64),
              (2.01,75,1.28,.71),(3.3,71,.72,.62),(4.03,68,1.41,.75),
              (5.32,64,.72,.55),(6.01,63,1.83,.64),(7.98,64,1.59,.73),
              (9.36,69,.64,.72),(10.01,68,1.61,.68),(28.03,66,1.44,.62),
              (29.97,64,1.7,.5)],'violins')
    tune(236,[(0,56,1.81,.87),(1.98,54,1.79,.84),(4.02,56,1.61,.87),
              (6.04,59,1.66,.79),(8.02,61,1.46,.84),(10.02,59,1.64,.76)],'horn')
    tune(264,[(.04,57,1.76,.45),(1.99,54,1.7,.46),(4.02,52,1.51,.41),
              (6.07,57,1.49,.46),(8.02,56,1.99,.37)],'solo')
    for s,n in [(236.78,88),(240.06,85),(244.02,81),(272.19,88)]:drop(s,n,.31)
    shimmer(244,.44,1.91)
    play(267.27,63,.41,.71,.25,'harp')
    play(272.14,68,.39,2.96,-.12)
    play(272.21,71,.34,3.15,-.05)
    play(272.44,76,.46,2.92,.21)
    print('236–276  丽虹桥再会',flush=True)

# A stereo wooden hall. Late diffusion is dark and diffuse. The two side
# walls have different delays and polarities. A narrow cut leaves room
# for the spoken voice, with no automatic side-chain on this stem.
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
def master():
    # Slow automation follows the pictures. Width is kept moderate for phones.
    rides=[(0,1.05),(4,.84),(10,.95),(15,1.04),(19,.91),(22,.86),(24,.776),
           (28,.91),(34,.86),(38,.94),(41,.97),(44,.78),(50,.84),(54,.90),
           (59,.97),(61,.83),(64,.90),(68,.91),(72,.94),(74,1.08),(78,1.05),
           (82,.96),(87,.88),(91,.8),(97,.95),(101,.86),(107,.92),(112,.86),
           (117,.93),(120,1.05),(124,1.15),(126,1.14),(128,.81),(132,.86),
           (136,.72),(142,.79),(146,.87),(149,.77),(152,.86),(156,.84),
           (161,.87),(164,.94),(167.95,.74),(168.3,.44),(168.78,.45),
           (169.32,.82),(174,.86),(180,1.00),(186,1.04),(188,.91),(192,.8),
           (195,.85),(198,.94),(200,1.04),(207,.94),(212,.97),(219,.95),
           (223,.87),(228,.83),(231,.72),(234,.85),(235.6,.97),(236,1.05),
           (244,1.06),(248,1.02),(252,.94),(255,.88),(256,.93),(260,.93),
           (264,.80),(268,.76),(271,.86),(272,1.11),(276,1.04)]
    t=axis(276)
    mix[:]*=np.interp(t,*zip(*rides))*curve(t,.049,2.13)
    mix[:]*=.055/np.sqrt(np.mean(mix.astype(float)**2))
    peak=np.max(abs(mix))
    assert np.isfinite(mix).all() and peak<.95
    print('RMS and peak, dBFS',*(round(float(20*np.log10(a)),2) for a in (np.sqrt(np.mean(mix**2)),peak)))
    path=Path(__file__).with_name('score.wav')
    with wave.open(str(path),'wb') as w:
        w.setparams((2,2,R,N,'NONE','not compressed'))
        for i in range(0,N,R):
            w.writeframes((mix[:,i:i+R].T*32767).round().astype('<i2').tobytes())
if __name__=='__main__':
    arrange()
    hall()
    master()
