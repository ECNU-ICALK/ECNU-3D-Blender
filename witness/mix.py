"""《丽娃河的两岸 · 合影里少了一个人》声音制作。

Run python3 mix.py with NumPy and FFmpeg. Inputs are score.wav, shots.json,
segments.json and the 24 kHz speech in pcm/. Output is 48 kHz stereo PCM
and AAC, both matching the length of the cut. Foley is synthesized here.
"""
import numpy as np
from pathlib import Path
import os, shutil, json, subprocess
FF=os.getenv('FF') or shutil.which("ffmpeg") or ("./ff" if Path("ff").is_file() else None)
shots=json.loads(Path("shots.json").read_text())
segments=json.loads(Path("segments.json").read_text())
SR=48000
N=(shots[-1]["start"]+shots[-1]["len"])*(SR//24)
def ff(*args, raw=None):
    if not FF:
        raise FileNotFoundError('Install ffmpeg or provide ./ff')
    result = subprocess.run([FF, '-nostdin', '-hide_banner', '-v', 'error', *map(str, args)],
                            input=raw, stdout=subprocess.PIPE, check=True)
    return result.stdout


def read(file, mono=False, filters='anull'):
    raw = ff('-i', file, '-vn', '-af', filters, '-ar', SR, '-ac', 1 if mono else 2, '-f', 'f32le', '-')
    x = np.frombuffer(raw, '<f4')
    return x if mono else x.reshape(-1, 2)


def gain(db):
    return 10**(db/20)


def smoothstep(x):
    x = np.clip(x, 0., 1.)
    return x*x*(3-2*x)


def speech_level(y):
    # 20 ms sliding loudness detector, smoothed over 95 ms, with 24 ms lookahead.
    hop = SR//200
    square = np.pad(y**2, (0, -len(y)%hop)).reshape(-1, hop).mean(axis=1)
    rms = np.convolve(square, np.ones(4)/4, 'same')
    active = rms > np.percentile(rms, 95)*.021
    rel = 10*np.log10((rms+1e-12)/np.mean(rms[active]))
    reduction = .45*np.logaddexp(0., rel-1.)
    envelope = np.convolve(reduction, np.hanning(19)/9, 'same')
    y *= gain(-np.interp(np.arange(len(y))/hop-1., np.arange(len(rms)), envelope))
    square = np.pad(y**2, (0, -len(y)%hop)).reshape(-1, hop).mean(axis=1)
    return y * gain(-21.6)/np.sqrt(square[active].mean())



# Speech stays at center. Duck the score across phrases, not syllables.
def speech():
    matrix=np.zeros((N,2),np.float32)
    duck=np.zeros(N,dtype=np.float32)
    for s,(a,b,_) in zip(shots, segments):
        if b<=a:continue
        y0=read("pcm/%02d.wav"%s["i"],True,'highpass=f=78,equalizer=f=6900:width_type=o:width=1:g=-1.4')
        y=speech_level(y0[2*a:2*b].copy())
        y[:480]*=np.linspace(0,1,480)
        y[-720:]*=np.linspace(1,0,720)
        j=(s["start"]+s["offset"])*2000
        k=j+len(y)
        assert k<=(s["start"]+s["len"])*2000
        if s['id'] in ('request','invite','snap'):
            # The friend in the shot is slightly off-axis, heard across
            # the riverbank. The narrator stays close and dry.
            invited=s['id']=='invite'
            t=np.linspace(0,1,len(y))
            pan=(.125-.085*t) if invited else (-.105+.07*t if s['id']=='request' else .005)
            xy=np.column_stack((np.sqrt(1-pan),np.sqrt(1+pan)))
            if xy.shape[0]==1:xy=xy[0]
            matrix[j:k]+=y[:,None]*xy*gain(-.28 if invited else -.54)
            reflections=[(0,922,.079),(1,1502,.061),(1,2470,-.054),(0,3200,.035),
                         (1,4432,.028),(0,4972,-.021)]
            # Short return from the facades. No pitch change or time shift.
            ir_t=np.arange(round(.74*SR))/SR
            for ch in (0,1):
                ir=colour(ir_t,310,3250)*smoothstep((ir_t-.047)/.038)*np.exp(-ir_t*8.1)
                ir*=.084/np.sqrt(ir@ir)
                y2=convolve(y,ir)[:N-j]
                matrix[j:j+len(y2),ch]+=y2
        else:
            matrix[j:k]+=y[:,None]
            reflections=[(0,635,.036),(1,880,.038),(1,1450,-.022),(0,2010,-.019)]
        for ch,dt,level in reflections:
            matrix[j+dt:k+dt,ch]+=y*level
        m=max(0,j-19200);n=min(N,k+34000)
        t=np.arange(m,n)
        duck[m:n]=np.maximum(duck[m:n],smoothstep((t-m)/(j-m+1))*smoothstep((n-t)/(n-k)))
    return matrix,duck



rng=np.random.default_rng(1955071619900815)
U=rng.uniform
PI=np.pi
TAU=2*PI
fx=np.zeros((N,2),np.float32)
at={s['id']:s['start']/24 for s in shots}
length={s['id']:s['len']/24 for s in shots}
def cue(name,u=0):
    return at[name]+u*length[name]

def axis(d):
    return np.arange(round(d*SR),dtype=float)/SR

def contour(t,rise=.003,fall=.034):
    return smoothstep(t/rise)*smoothstep((t[-1]-t)/fall)

def convolve(x,h):
    n=len(x)+len(h)-1
    block=1<<(n-1).bit_length()
    return np.fft.irfft(np.fft.rfft(x,block)*np.fft.rfft(h,block),n=block)[:n]

def colour(t,lo,hi):
    # A soft band-pass applied in the frequency domain. The random phase
    # is regenerated even for repeated sounds of the same material.
    n=len(t)
    m=1<<(n-1).bit_length()
    f=np.fft.rfftfreq(m,1/SR)
    amp=np.minimum(1,(f/lo)**1.8)*np.exp(-.73*(f/hi)**2)
    z=np.fft.irfft((rng.standard_normal(f.size)+1j*rng.standard_normal(f.size))*amp,n=m)[:n]
    return z/max(1e-8,z.std())

def drift(t,d=.09):
    knots=np.arange(0,t[-1]+d*1.02,d)
    return np.interp(t,knots,rng.uniform(-1,1,len(knots)))

def put(start,sound,peak,pan=0):
    i=round(start*SR)
    x=np.asarray(sound)
    if i<0:
        x=x[-i:]
        if not np.isscalar(pan):pan=pan[-i:]
        i=0
    count=min(len(x),N-i)
    if count<=0:return
    x=x[:count]*gain(peak)/max(1e-9,np.max(abs(x)))
    if not np.isscalar(pan):pan=pan[:count]
    fx[i:i+count,0]+=x*np.sqrt(1-pan)
    fx[i:i+count,1]+=x*np.sqrt(1+pan)

def ambience(first,last,level,place='lawn'):
    # Stereo air has a common low-frequency part and uncorrelated detail.
    # Adjacent sets overlap through the cuts, with no abrupt noise gates.
    begin=max(0,cue(first)-.36)
    end=min(N/SR,cue(last,1)+.39)
    t=axis(end-begin)
    env=contour(t,.86,1.14)
    low=colour(t,66,236)
    for ch in (0,1):
        left=round(begin*SR)
        room=colour(t,173,856)
        if place=='inside':
            x=.67*low+.28*room+.15*colour(t,1280,4160)
        elif place=='machine':
            x=.64*low+.37*room+.17*colour(t,820,2480)
            x+=.62*np.sin(TAU*100*t+.21*ch)+.16*np.sin(TAU*200*t+.37*ch)
        elif place=='traffic':
            x=.85*low+.37*room+.14*colour(t,610,4420)
        else:
            x=.65*low+.31*room+.27*colour(t,950,4810)
        movement=1+.3*drift(t,1.03)+.12*drift(t,.34)
        fx[left:left+len(x),ch]+=x*env*movement*gain(level)

def impact(s,f,level,p,kind='wood',duration=.21):
    # A family of damped inharmonic resonances excited by one impact.
    modes={
        'wood':([1,1.63,2.19,3.73,5.09],30,.61,1640),
        'metal':([1,1.51,2.87,4.26,6.17],22,.57,5730),
        'glass':([1,1.33,2.59,3.16,4.78],13,.25,6250),
        'leather':([1,1.7,2.33,3.21,5.17],45,.93,870),
        'paper':([1,1.68,2.12,3.63,4.4],81,1.19,4610)
    }
    harmonics,rate,attack,bw=modes[kind]
    t=axis(duration)
    z=attack*colour(t,380,bw)*np.exp(-t*rate*3.08)
    for j,m in enumerate(harmonics):
        amp=[1,.61,.33,.19,.11][j]
        z+=amp*np.sin(TAU*f*m*t*U(.982,1.021)+U(0,1.15))*np.exp(-rate*t*(1+.66*j))
    put(s,z*contour(t,.00049,min(.047,duration*.23)),level,p)

def brush(s,d,level,p,kind='cloth'):
    lo,hi={'cloth':(480,3250),'paper':(1040,6910),'leaves':(1350,7500),
           'stone':(568,3910),'wood':(330,2260),'card':(1360,5890)}[kind]
    t=axis(d)
    env=np.sin(PI*t/d)**1.22 * np.maximum(.04,1+.65*drift(t,.026)+.29*drift(t,.0037))
    sound=(colour(t,lo,hi)+.45*colour(t,lo*.24,hi*.33))*env
    if kind in ('paper','leaves','card'):
        for _ in range(max(2,int(d*83))):
            idx=int(U(.03,.94)*len(t))
            u=t[:min(len(t)-idx,234)]
            sound[idx:idx+len(u)]+=rng.standard_normal(len(u))*U(.44,2.43)*np.exp(-u*707)*env[idx]
    put(s,sound,level,p)

def page(s,p=.26,level=-31,d=.52):
    t=axis(d)
    pos=p*(1-1.78*smoothstep(t/d))
    brush(s,d,level,pos,'paper')
    impact(s+d*.23,U(240,370),level+.4,p,'paper',.12)
    impact(s+d*.82,U(181,243),level+1.7,-p,'paper',.14)
    brush(s+d*.66,d*.42,level-2.8,-p,'cloth')

def steps(s,num,spacing,level,ground='stone',pan=0):
    # Separate heel, sole and scuff. Do not quantize a walking gait.
    rough=ground in ('leaves','stone')
    for j in range(num):
        now=s+j*spacing+U(-.035,.035)
        p=np.clip(pan+.164*(-1)**j,-.79,.79)
        db=level+U(-1.8,1.7)
        impact(now,U(104,151),db+1.2,p,'leather',.19)
        impact(now+U(.042,.082),U(174,266),db-4.1,p,'leather',.13)
        brush(now-.036,U(.16,.27),db-(6.4 if rough else 6.9),p,ground)
        if ground=='wood':impact(now+.019,U(154,181),db-3.2,p,'wood',.23)

def water(s,d,level):
    # Two independently moving banks of water. Irregular ripples and
    # an occasional rising air bubble sit on top of a quiet wash.
    for side in (-1,1):
        t=axis(d)
        base=(.51*colour(t,170,622)+colour(t,472,2490)+.55*colour(t,2030,5180))
        env=contour(t,.82,.97)*(.85+.41*drift(t,.49)+.21*drift(t,.089))
        put(s,base*env,level,side*.63)
        for k in range(round(d*9)):
            start=U(.26,d-.29)
            q=axis(U(.053,.119))
            f=U(395,1980)
            phase=TAU*f*(q+U(.32,1.76)*q*q)
            drop=np.sin(phase)*np.exp(-q*U(38,110))
            drop+=.42*rng.standard_normal(len(q))*np.exp(-q*137)
            put(s+start,drop*contour(q,.002,.035),level+U(-16,-6),side*U(.11,.7))
    for k in range(max(1,int(d/1.63))):
        q=axis(U(.42,1.06));st=s+U(.17,d-1.22)
        z=.81*colour(q,147,673)+colour(q,751,3240)
        put(st,z*contour(q,.12,.36)*(.71+.37*drift(q,.045)),level+U(-2,.8),U(-.54,.55))

def birds(s,p,level):
    for j in range(3):
        t=axis([.144,.11,.243][j])
        f=[2150,2640,2450][j]*U(.93,1.06)
        f=f*(1+.106*np.sin(TAU*(2.76*t+.071*j))-.54*t+.009*np.sin(TAU*17*t))
        ph=TAU*np.cumsum(f)/SR
        z=(np.sin(ph)+.12*np.sin(ph*2)+.087*colour(t,1910,4400))
        put(s+[0,.18,.364][j],z*contour(t,.026,.065),level+U(-2,1),p)

def applause(s,d,level):
    # Stochastic clappers have separate cadences, distance, pitch and
    # positions in the hall. Their early reflections share the room.
    hall=np.zeros((2,round(d*SR)),np.float32)
    t=axis(.103)
    for j in range(38):
        p=U(-.91,.91)
        stereo=np.sqrt([1-p,1+p])*U(.27,1.19)
        rate=U(.238,.398)
        f=U(720,1520)
        taps=[]
        for k in range(3):
            x=colour(t,1360,6070)*np.exp(-t*108)+.62*colour(t,423,1920)*np.exp(-t*57)
            x+=.98*np.sin(TAU*f*t*U(.93,1.08))*np.exp(-t*119)
            taps.append(x*contour(t,.00062,.033))
        cursor=U(.01,.58)
        while cursor<d-U(.14,.59):
            i=round(cursor*SR)
            x=taps[rng.integers(0,3)]*U(.52,1.09)
            hall[:,i:i+len(t)]+=stereo[:,None]*x
            cursor+=rate*U(.84,1.14)
    tail=axis(1.24)
    env=contour(axis(d),.44,.78)
    for ch in (0,1):
        ir=colour(tail,470,3420)*np.exp(-tail*5.9)*smoothstep((tail-.024)/.053)
        ir/=np.sqrt(ir@ir)
        x=hall[ch]*env
        wet=convolve(x,ir)
        wet[:len(x)]+=.88*x
        put(s,wet,level,(-.81,.81)[ch])

def shutter(s,last=False):
    # The latch, the first and second curtains, the mirror's return
    # and the spring winding down. Keep the return quieter on the last shot
    # because it coincides with the narrator, not a silent photo break.
    p=.073 if last else -.07
    db=-22.7 if last else -18.8
    d=.318
    t=axis(d)
    out=np.zeros_like(t)
    for delay,decay,amp,f in [(0,.006,.91,880),(.007,.014,1.08,515),
                               (.025,.011,.54,1650),(.049,.014,.37,1130),
                               (.096,.006,.82,2190),(.103,.021,.91,630),
                               (.121,.008,.41,1200),(.147,.014,.23,770)]:
        i=round(SR*delay*(.79 if last else 1))
        u=t[:min(len(t)-i,round(SR*decay*7))]
        ring=colour(u,930,7630)+.59*colour(u,360,2560)
        ring+=.61*np.sin(TAU*f*u)+.36*np.sin(TAU*2.59*f*u)
        ring*=contour(u,.00022,.014)*np.exp(-u/decay)
        out[i:i+len(u)]+=amp*ring
    # An overlapping slide between the two impulse clusters.
    out+=colour(t,1380,6210)*.27*smoothstep(t/.032)*smoothstep((.106-t)/.035)
    put(s,out,db,p)
    for dt,q in ((.023,-.26),(.059,.36),(.12,-.19)):
        put(s+dt,out,db-14-34*dt,q)
    impact(s+.007,214,db-6,p,'leather',.095)
    impact(s+.101,176,db-5,p,'leather',.113)
    if not last:brush(s+.109,.12,db-16,-.06,'card')

def pen(s,d):
    # Four handwritten glyphs. Pressure and stroke length vary separately;
    # short lifts mark the transitions between characters.
    for j,n in enumerate((6,5,7,6)):
        st=s+j*d/4
        span=d*.219
        widths=U(.51,1.43,n);widths*=span/sum(widths)
        for k,a in enumerate(widths):
            p=-.284+.189*j+.012*k
            t=axis(a*U(.6,.91))
            f=U(1180,2050)
            phase=TAU*f*(t+U(-.87,.99)*t*t)
            x=colour(t,1580,6120)+.59*colour(t,580,2460)+.19*np.sin(phase)
            z=x*(.73+.47*drift(t,.004))*contour(t,.006,min(.027,t[-1]*.42))
            put(st,z,U(-35.4,-30.8),p)
            if k in (0,3):impact(st,U(505,859),-35,p,'paper',.069)
            st+=a

def bus(s,d,level,direction=-1):
    # Tire wash and low, changing engine harmonics share a moving azimuth.
    t=axis(d)
    a=t/d
    f=75+6.2*np.tanh(5.1*(.49-a))+.86*np.sin(t*3.72)
    ph=TAU*np.cumsum(f)/SR
    p=direction*(1.42*smoothstep((a-.12)/.76)-.71)
    env=contour(t,.37,.79)/np.sqrt(1+((a-.51)*5.7)**2)
    engine=np.sin(ph)+.63*np.sin(ph*2+.34)+.24*np.sin(ph*3)+.18*np.sin(ph*5)
    tires=colour(t,133,709)+.56*colour(t,680,2760)
    put(s,(engine+.35*tires)*env,level,p)
    for dt in (-.31,.32):
        z=colour(t,390,2480)+.38*colour(t,1580,5820)
        put(s+dt,z*env**1.87,level-1.6,p)

def foley():
    for first,last,level,place in [
        ('request','album',-49,'lawn'),('autumn','glance',-49,'lawn'),
        ('case','west',-50,'inside'),('hall','hall',-48,'lawn'),
        ('seat','origin',-48,'inside'),('new','next',-49,'lawn'),
        ('photographer','snap',-49,'lawn'),('poem','card',-49,'inside'),
        ('build','plug',-46,'machine'),('dance','dance',-48,'lawn'),
        ('still','borrow',-49,'inside'),('frame','shutter',-49,'lawn'),
        ('arch','route',-47,'traffic'),('boat','boat',-49,'lawn'),
        ('letter','reed',-49,'inside'),('gatenow','walk',-47,'traffic'),
        ('atlas','scholars',-50,'lawn'),('forest','forest',-46,'lawn'),
        ('water','water',-48,'lawn'),('world','world',-48,'traffic'),
        ('teacher','teacher',-50,'inside'),('echo','leave',-49,'lawn')
    ]:ambience(first,last,level,place)

    # The same paper creak marks every return to the album.
    water(0,cue('title')+.36,-38)
    birds(.24,.55,-43.5)
    steps(cue('request',.77),2,.49,-34,'stone')
    brush(cue('album',.036),.67,-32,-.27)
    impact(cue('album',.091),176,-29,.03,'leather')
    page(cue('album')+1.46,-.32,-29,.73)
    page(cue('album')+5.98,.25,-27,.74)
    page(cue('autumn')+2.38,-.29,-27,.93)
    for i,key in enumerate(('hall','photographer','poem','build','dance','library','arch','boat')):
        page(cue(key)+.095,.21*(-1)**i,-27.4,.635)
        brush(cue(key)+.41,.29,-34.6,-.37,'card')
    page(cue('gatenow')+1.5,.28,-27,.82)
    water(cue('autumn'),cue('case')-cue('autumn'),-43)
    birds(cue('glance',.07),-.62,-42)
    steps(cue('glance',.54),6,.51,-32.5)

    # Books lifted, shifted across a crate and put down with a double
    # wooden knock. The metal catch answers the sound of the lid.
    brush(cue('case',.31),.52,-32,-.35,'wood')
    page(cue('case',.43),.22,-31,.59)
    impact(cue('case',.63),116,-25.4,.2,'wood',.36)
    brush(cue('case',.667),.62,-30,-.22,'wood')
    lid=cue('case',.842)
    impact(lid,113,-20.2,-.18,'wood',.33)
    impact(lid+.026,183,-24.8,.31,'wood')
    impact(lid+.164,707,-26.9,.34,'metal')
    impact(lid+.202,363,-30,.3,'metal')
    steps(cue('west',.09),6,.561,-32.3,'wood',-.25)
    water(cue('west',.22),length['west']*.77,-43)
    birds(cue('hall',.21),.54,-43)
    steps(cue('hall',.49),4,.543,-32.6,'leaves')
    steps(cue('seat',.44),4,.586,-33,'wood',.12)
    brush(cue('seat',.823),.48,-33,.31)
    impact(cue('seat',.88),139,-32,.18,'wood')
    applause(cue('found')+1.93,2.77,-29.6)
    applause(cue('found')+6.82,1.92,-27.1)
    page(cue('origin',.53),-.26,-30.6,.75)

    # 1952. Feet arrive in small groups; the instrument travels left to right.
    steps(cue('new',.13),5,.52,-35,'stone',.38)
    steps(cue('new',.48),5,.49,-34,'stone',-.32)
    brush(cue('pass',.5),.69,-31,-.52)
    impact(cue('pass',.633),896,-30,-.43,'metal')
    impact(cue('pass',.66),489,-35,-.29,'wood')
    impact(cue('pass',.765),1150,-35,-.12,'glass',.37)
    brush(cue('next',.193),.48,-32,.14)
    impact(cue('next',.337),892,-31,.37,'metal')
    impact(cue('next',.363),486,-34,.44,'wood')
    brush(cue('next',.62),.43,-30,.59)

    # Camera, roll film and a group settling into their seats.
    steps(cue('photographer',.043),4,.56,-33)
    brush(cue('photographer',.49),.57,-31,-.08)
    impact(cue('photographer',.61),254,-28,-.19,'leather')
    for name,u in [('photographer',.76),('again',.425),('home',.38)]:
        for k in range(7):
            impact(cue(name,u)+k*.032,698+26*k,-34+.39*k,.17,'metal',.066)
    brush(cue('tutor',.2),.38,-36,.41)
    impact(cue('tutor',.28),157,-33,.4,'wood')
    birds(cue('tutor',.706),-.55,-44)
    for name in ('snap','shutter'):
        shutter(cue(name,1)-8/24)
    page(cue('poem',.542),.19,-32,.39)
    pen(cue('card',.16),length['card']*(.81-.16))

    # Machines, a three-beat dance and the hush of the defence chamber.
    for j in range(14):
        impact(cue('build',.3)+j*.142,471+123*(j%3),U(-39,-34),-.37+.04*j,'metal',.104)
    brush(cue('plug',.12),.36,-32,.31)
    for u in (.31,.681,.794):
        t=cue('plug',u)
        impact(t,627,-29.3,.21,'metal',.098)
        impact(t+.053,240,-26.6,.13,'wood',.16)
    b=length['dance']/12
    for j in range(12):
        p=.39*np.cos(.62*j)
        st=cue('dance')+j*b+.018
        q=-31.3 if j%3==0 else -35.4
        impact(st,U(117,169),q+1.6,p,'leather',.14)
        brush(st+.035,.169,q-5.3,p,'stone')
        impact(st+.082,U(178,234),q-3,-p,'wood',.13)
        if j in (2,5,8):brush(st-.018,.51,-32,-p)
    steps(cue('still',.285),3,.625,-35.5,'wood')
    brush(cue('still',.721),.41,-35,.06)
    page(cue('defense',.58),.39,-34,.65)
    for u,p in [(.234,.21),(.476,.06),(.691,-.12)]:
        page(cue('film',u),p,-32.5,.35)
    for name,u in [('library',.631),('library',.73),('borrow',.453)]:
        impact(cue(name,u),181,-29,-.17,'leather')
        brush(cue(name,u)+.04,.318,-33,.076,'paper')
    steps(cue('borrow',.53),4,.526,-34,'wood')
    page(cue('frame',.19),-.41,-30,.64)
    birds(cue('again',.48),.53,-46)

    # Transfer to Minhang. The same distant city bed continues behind both
    # cuts; the later foreground bus is timed to the actual right-to-left pass.
    bus(cue('arch',.15),3.83,-36,1)
    brush(cue('luggage',.113),.51,-31.3,.38)
    impact(cue('luggage',.219),132,-27,.39,'leather')
    bus(cue('luggage',.237),4.3,-30.7,1)
    steps(cue('route',.337),5,.432,-34,'stone',.14)
    water(cue('boat')-.27,length['boat']+.73,-35.8)
    for j,p in [(.071,-.61),(.47,.56),(.804,-.46)]:
        brush(cue('boat',j),.56,-36,p,'wood')
        impact(cue('boat',j)+.07,146,-34,p,'wood')
    birds(cue('letter',.51),.37,-44)
    page(cue('letter',.76),.18,-32,.48)
    for j,p in [(.056,-.37),(.175,.28),(.314,-.24),(.548,.31)]:
        page(cue('reed',j),p,-32.2,.38)
    bus(cue('gatenow',.816)-1.52,3.04,-26.6,-1)
    steps(cue('walk',.12),6,.535,-32.8)
    water(cue('atlas',.19),4.27,-42.7)
    birds(cue('scholars',.18),-.53,-45)
    birds(cue('forest',.05),.53,-39.5)
    birds(cue('forest',.59),-.47,-42.5)
    steps(cue('forest',.12),4,.606,-32.1,'leaves')
    impact(cue('forest',.5),718,-32,.21,'metal')
    brush(cue('forest',.624),.35,-32,-.14,'paper')
    water(cue('water')-.33,length['water']+.62,-39)
    impact(cue('water',.178),1283,-33,.28,'glass',.46)
    bus(cue('world',.04),4.23,-36,1)

    # County classroom. With the orchestra silent the last approach is
    # audible in the foreground before the graduate takes the camera.
    page(cue('teacher',.476),.19,-33,.48)
    brush(cue('teacher',.72),.34,-35,.26,'card')
    page(cue('echo',.12),-.24,-32,.52)
    steps(cue('home',.041),4,.52,-33)
    brush(cue('home',.4),.43,-32,-.16)
    steps(cue('invite')+.077,5,.513,-34.6,'stone',-.11)
    brush(cue('invite')+4.963,.563,-30,-.21)
    impact(cue('invite')+5.37,199,-29.2,.14,'leather')
    steps(cue('invite')+5.61,3,.622,-32.7,'stone',.12)
    # The call is answered by footsteps, then a three-note self-timer.
    click=cue('belong')+.64
    for n,lead in enumerate([2.52,1.55,.66,.39,.17]):
        t=axis(.075 if n<3 else .055)
        z=(np.sin(2*PI*1220*t)+.13*np.sin(2*PI*2440*t))*np.sin(PI*t/t[-1])**2
        put(click-lead,z,-27.5+n*.4,.09)
    shutter(click,True)
    page(cue('leave',.195),-.26,-31,.63)
    water(cue('leave',.28),min(8.15,N/SR-cue('leave',.28)-.1),-41.8)
    birds(cue('credits',.265),-.46,-44)
    assert np.isfinite(fx).all()
    print('Foley RMS and peak',*[round(float(20*np.log10(x)),2) for x in
          (np.mean(fx**2)**.5,np.max(np.abs(fx)))],flush=True)

if __name__=='__main__':
    matrix,duck=speech()
    print("Speech rendered",flush=True)
    foley()
    score=read('score.wav')
    assert score.shape==matrix.shape
    mix=matrix+fx+score*gain(-2.-9.4*duck[:,None])
    assert np.isfinite(mix).all()
    preset='loudnorm=I=-16:TP=-1.8:LRA=9'
    stream=[FF,'-hide_banner','-nostdin','-f','f32le','-ar','48000','-ac','2','-i','-']
    stats=subprocess.run(stream+['-af',preset+':print_format=json','-f','null','-'],input=mix.tobytes(),stderr=subprocess.PIPE,check=True).stderr.decode()
    a=json.loads(stats[stats.rfind('{'):stats.rfind('}')+1])
    print(a,flush=True)
    correct=':linear=true:measured_I={input_i}:measured_LRA={input_lra}:measured_TP={input_tp}:measured_thresh={input_thresh}:offset={target_offset}'.format(**a)
    subprocess.run(stream+['-loglevel','error','-y','-af',preset+correct+',aresample=48000,apad,atrim=end_sample='+str(N),'-ar','48000','mix.wav'],input=mix.tobytes(),check=True)
    ff('-y','-i','mix.wav','-c:a','aac','-b:a','192k','-movie_timescale','48000','mix.m4a')
