"""丽娃河的两岸 · 276-second stereo ambience and Foley stem.

Run python3 foley.py with NumPy 2 installed. This stem contains no speech,
music or recordings. House and garden sounds are original synthesis.
Times refer to track.js. A clock in the character rig sets footfall times.
"""
from pathlib import Path
import wave
import numpy as np

R=48000
N=276*R
tau=2*np.pi
rng=np.random.default_rng(19511016)
u=rng.uniform
mix=np.zeros((2,N),np.float32)

def clock(d):
    return np.arange(round(d*R))/R

def ramp(t,a,d):
    return np.clip((t-a)/d,0,1)

def rise(t,a=.001,b=.031):
    return ramp(t,0,a)*(1-ramp(t,t[-1]-b,b))

def shape(t,*p):
    return np.interp(t,p[::2],p[1::2])

def flutter(t,dt):
    k=np.arange(0,t[-1]+dt,dt)
    return np.interp(t,k,rng.standard_normal(k.size))

def air(t,lo,hi):
    n=1<<(len(t)-1).bit_length()
    f=np.fft.rfftfreq(n,1/R)
    z=rng.standard_normal(f.size)+1j*rng.standard_normal(f.size)
    z*=np.minimum(1,(f/lo)**2.3)*np.exp(-.85*(f/hi)**2)
    x=np.fft.irfft(z)[:len(t)]
    return x/x.std()

def pan(s,x,v,p):
    p=np.clip(p,-.94,.94)
    theta=(p+1)*np.pi/4
    source=(np.cos(theta)*x*v,np.sin(theta)*x*v)
    # A short interaural delay is present in close stationary sources.
    delay=round(.00049*R*float(p)) if np.ndim(p)==0 else 0
    for ch in (0,1):
        i=round(s*R)+max(0,delay*(1-2*ch))
        a=max(-i,0)
        n=min(x.size,N-i)
        if n>a:mix[ch,i+a:i+n]+=source[ch][a:n]

def burst(s,d,p,v,lo,hi,attack=.002,decay=None):
    t=clock(d)
    y=air(t,lo,hi)*rise(t,attack,d*.49)
    if decay:y*=np.exp(-t/decay)
    pan(s,y,v,p)

def impact(s,p,v,bands,attack=.00061,d=.17):
    t=clock(d)
    x=np.zeros_like(t)
    for f,level,loss in bands:
        x+=level*np.sin(t*tau*f+u(0,tau))*np.exp(-loss*t)
    pan(s,x*rise(t,attack,d*.33),v,p)

def clack(s,p,v,scale=1):
    impact(s,p,v,[(scale*f,a,k) for f,a,k in [(251,.37,63),(357,.55,52),
        (705,.40,81),(1392,.32,106),(2530,.23,125),(3927,.28,180)]])
    burst(s,.056,p,v*.45,720,6120,.00036,.013)

def airbed(s,end,v,leaf=.26,inside=False):
    d=end-s
    t=clock(d)
    swell=np.clip(.80+.17*flutter(t,.78)+.057*flutter(t,.19),.36,1.21)
    for p in (-.78,.74):
        # Three sizes of eddy: distant traffic, canopy, and leaf rustle.
        deep=air(t,85,238)
        low=air(t,183,714)
        rustle=air(t,880,3390)
        wind=swell+.082*flutter(t,.26)+.053*flutter(t,.049)
        fray=1+.149*flutter(t,.015)+.29*flutter(t,.47)
        if inside:
            y=.80*deep+.47*low+.081*rustle
        else:
            y=(.73*deep+.52*low)*wind+leaf*rustle*fray*wind
        pan(s,y*rise(t,min(.54,d*.23),min(1.17,d*.33)),v,p)
    # Short gusts shaking small groups of leaves without mechanical looping.
    if leaf>.18 and not inside:
        for _ in range(int(2.34*d)):
            start=u(s+.14,end-.42)
            p=u(-.82,.82)
            for j in range(7):
                burst(start+u(0,.112),u(.033,.177),p+u(-.16,.16),
                      v*leaf*u(.39,.99),u(520,1500),u(2300,5600),u(.005,.034))

def birds(s,p,v,dialect=0):
    # Short chirrups with separate attacks and unequal gaps.
    calls=[[(0,.174,1760,2510,2080),(.226,.134,2120,2570,1790),(.41,.16,1950,2540,2080)],
           [(0,.227,2380,1620,1580),(.327,.171,1680,2310,1880)],
           [(0,.104,2560,2850,1640),(.138,.085,2410,2740,1610),(.304,.16,2130,2750,1480)]]
    pitch=u(.88,1.18)
    for dt,d,f0,f1,f2 in calls[dialect]:
        t=clock(d)
        h=t/d
        f=shape(h,0,f0,.43,f1,.85,f2,1,f2*.98)
        f*=pitch*(1+.014*np.sin(193*t)+.009*flutter(t,.008))
        phi=np.cumsum(f)*tau/R
        x=np.sin(phi)+.12*np.sin(2*phi)+.076*air(t,2400,4800)
        x*=rise(t,d*.21,d*.54)*(.9+.085*np.sin(t*172))
        pan(s+dt,x,v*u(.59,1),p+dt*.038)
        pan(s+dt+.078,x,v*.093,-p)

def lap(s,d,p,v,depth=1):
    # A receding wave is made up of an attack, a return and many short
    # bubbles which rise in pitch as their radii contract.
    t=clock(d)
    level=shape(t/d,0,0,.19,.81,.34,1,.52,.63,.69,.79,.85,.26,1,0)
    body=.63*air(t,198,731)+.47*air(t,479,1330)+.21*air(t,1270,4970)
    pan(s,body*level*(.86+.18*flutter(t,.034)+.22*flutter(t,.134)),v,p)
    for _ in range(round(88*d)):
        frac=u(.05,.97)
        at=s+d*frac
        x=clock(u(.027,.094))
        f=depth*np.exp(u(np.log(345),np.log(2180)))
        a=f*x*tau*(1+u(.41,2.62)*x)
        y=(np.sin(a)+.124*np.sin(2*a))*np.exp(-x*(26+.018*f))
        pan(at,y*rise(x,.0015,.011),v*level[int(len(t)*frac)]*u(.23,1.35),p+u(-.19,.19))

def stroke(s,p,v):
    # Blade entry, pull under water, oarlock and a drip on lifting clear.
    impact(s-.065,p,v,[(138,.57,14),(219,.41,24),(486,.24,44)],.004,.29)
    burst(s,.136,p,v*.71,270,2800,.024,.11)
    lap(s-.02,.78,p,v,.83)
    lap(s+.465,.83,p-.026,v*.55,1.16)
    for j in range(7):
        t=clock(.143)
        f=u(560,1650)
        y=np.sin(tau*f*t*(1+1.76*t))*np.exp(-t*44)
        pan(s+.82+.057*j+u(-.02,.02),y*rise(t,.002,.024),v*u(.33,.93),p+u(-.14,.11))

def bus():
    # The campus model has an electric bus. Its tyres, motor and two axles
    # pass leftwards, with most of the weight falling away by 18.4 seconds.
    s=15.57
    t=clock(3.16)
    q=(t-.65)*1.69
    p=-.83*np.tanh(q)
    level=rise(t,.52,.77)/(1+q*q)**.62
    rev=np.cumsum((109+3.1*t)*(1-.019*np.tanh(q)))*tau/R
    whine=.41*np.sin(rev)+.184*np.sin(2*rev)+.09*np.sin(6*rev)
    rolling=.63*air(t,111,342)+.48*air(t,270,997)+.14*air(t,810,3620)
    pan(s,(whine+rolling)*level,.039,p)
    for axle in (16.01,16.86):
        g=.035 if axle<16.5 else .021
        impact(axle,-.22,g,[(69,1,16),(138,.68,25),(237,.39,38)],.009,.37)
        burst(axle-.024,.29,-.26,g*.83,81,641,.035,.188)
    burst(16.32,.73,-.55,.0069,960,4190,.069,.32)

def bike(s,d,p,q,v):
    t=clock(d)
    phase=6*(t/d-.5)
    side=p+(q-p)*(.5+.5*np.tanh(phase))
    weight=rise(t,.22*d,.26*d)/(1+phase**2)**.827
    spoke=1.71*t+.053*np.sin(5.9*t)
    y=air(t,249,1020)*(.68+.14*np.cos(tau*spoke))+.31*air(t,1200,4680)
    y+=.29*np.cos(tau*spoke*47)+.114*np.sin(tau*spoke*85)
    pan(s,y*weight,v,side)
    at=.08
    while at<d-.15:
        i=int(at*R)
        clack(s+at,side[i],v*weight[i]*u(.47,1.18),u(1.06,1.39))
        at+=u(.022,.039)*(1+.11*at/d)

def ring(s,p,v,move=0,spacing=.313,ratio=1):
    for j in range(2):
        t=clock(2.36)
        at=s+j*spacing
        pos=p+j*move
        clack(at-.016,pos,v*.35)
        x=np.zeros_like(t)
        for f,a,r in [(1140,.56,1.86),(1145,.29,1.97),(1722,.15,2.53),
                      (2241,.21,3.04),(2253,.18,3.71),(3190,.18,4.02),(4370,.115,6.63)]:
            phi=tau*f*(ratio+.0034*j)*(1-.009*abs(move)*t)*t
            x+=a*np.sin(phi+u(-.91,.91))*np.exp(-r*t)
        x*=rise(t,.0016,.61)
        if j==0:x*=1-.36*ramp(t,spacing,.022)
        pan(at,x,v*(.93 if j==0 else 1),pos+move*.92*t)
        pan(at+.071,x,.105*v,-pos)
    clack(s+spacing+.09,p+move,.14*v,.89)

def shoe(s,p,v,soil=False):
    q=u(.88,1.09)
    impact(s,p,v,[(103*q,.81,28),(184*q,.77,32),(333*q,.39,41),(716*q,.26,58)],.003,.24)
    burst(s,.17,p,.39*v,144,786,.006,.059)
    burst(s+u(.051,.095),.146,p,v*.197,482,2110,.012,.054)
    for _ in range(8 if soil else 3):
        burst(s+u(.008,.093),.03,p,v*u(.09,.19),1180,4150,.001,.012)
    if not soil:clack(s+.004,p,.199*v,.68)
    burst(s+.24,.15,p,.067*v,770,2790,.031)

def walk(start,end,p,q,v,spacing=.54):
    s=start
    while s<end:
        k=(s-start)/(end-start)
        shoe(s,p+k*(q-p),v*u(.79,1.03)*(.57+.43*np.sin(np.pi*k)))
        s+=spacing*u(.93,1.06)

def guide(start,end,a,b,p,v):
    # Source stride length 1.32 m. The character walks 1.27 m/s and the
    # shot time remaps linearly from the walking animation into this edit.
    for step in range(220):
        source=step*.66/1.27-2
        if not a<=source<b:continue
        k=(source-a)/(b-a)
        shoe(start+k*(end-start),p+.067*(-1)**step,v*(.82+.16*np.sin(np.pi*k))*u(.92,1.07))

def dance():
    # In dance.js the left and right feet alternate as b crosses integers.
    # The first pair misses a step before finding their rhythm together.
    for j in range(1,12):
        s=120.93+(7*j/12-.04)*7.07/6.93
        zoom=1-.54*np.clip((j-3)/7,0,1)
        if j!=4:
            shoe(s,-.21,.060*zoom,True)
            shoe(s+.022,.13,.048*zoom,True)
        else:
            burst(s-.083,.36,-.15,.0091,361,1850,.067)
        for _ in range(8):
            shoe(s+u(-.064,.071),u(-.75,.75),u(.008,.018)*zoom,True)
        if j in (3,6,9):
            burst(s+.123,.26,.31,.0084*zoom,414,2130,.059)

def cloth(s,p,v):
    for delay in (0,.14):
        burst(s+delay,.26,p,.74*v,287,1370,.054)
        burst(s+delay,.21,p,.26*v,1470,4120,.052)

def paper(s,p,v):
    t=clock(.603)
    level=shape(t,0,0,.042,.21,.14,.85,.22,.26,.29,.91,.36,.36,.48,.71,.599,0)
    y=air(t,690,4170)*level*(.84+.206*flutter(t,.008)+.16*flutter(t,.024))
    y+=.62*air(t,136,630)*np.exp(-((t-.28)/.078)**2)
    pan(s,y*rise(t,.014,.044),v,p-.41*t)
    for t0 in [.117,.128,.225,.286,.433,.496]:
        burst(s+t0,.061,p,.66*v,2130,5610,.002,.021)
    clack(s+.519,p,.76*v,.674)

def hall():
    walk(72.23,76.17,-.16,.27,.049,.49)
    for _ in range(28):
        cloth(u(73.58,79.92),u(-.87,.87),u(.0014,.0046))
    for s,p in [(74.38,-.47),(75.18,.59),(76.86,-.23),(78.62,.61)]:
        impact(s,p,.024,[(96,.69,17),(178,.73,19),(367,.53,44)],.006,.32)
        burst(s+.01,.18,p,.012,136,561,.013,.063)
    paper(75.89,.32,.009)
    # A modest, short ripple of applause. Independent hands, no people audio.
    for _ in range(21):
        s=u(79.07,79.44)
        p=u(-.85,.85)
        f=u(.81,1.29)
        while s<80.64:
            strength=np.interp(s,[79.06,79.61,80.16,80.64],[.31,1,.82,.16])
            v=u(.009,.018)*strength
            impact(s,p,v,[(f*642,.51,61),(f*1083,.48,96),(f*1740,.36,115)])
            burst(s,.106,p,v*.89,618*f,2670*f,.0017,.017)
            s+=u(.212,.353)

def shutter():
    # First curtain exactly 168.400 s. Second curtain and the wind-on lever
    # remain slight enough for the following interior to be heard.
    s=168.400
    assert round(s*R)==8083200
    for d,v,r in [(0,.093,1.06),(.012,.038,1.12),(.069,.072,.86),(.105,.046,.71)]:
        clack(s+d,0,v,r)
    burst(s+.001,.137,0,.026,710,5280,.001,.041)
    impact(s+.004,0,.057,[(174,.81,22),(337,.73,47),(684,.51,58)],.001,.249)
    for j in range(12):
        clack(s+.18+j*.014,.073,.007+.004*np.sin(np.pi*j/12),1.25-j*.022)
    clack(s+.365,.061,.021,.79)

def fan(s,d,v,p,speed=1):
    t=clock(d)
    rev=t*speed*(1+.00032*np.sin(3*t))
    y=.57*air(t,201,810)+.26*air(t,770,2790)
    y+=.27*np.sin(tau*50*t)+.33*np.sin(tau*100*t)+.32*np.sin(tau*163*rev)
    y+=.17*np.sin(tau*327*rev)
    pan(s,y*rise(t,.71,.73),v,p)

def servo(s,d,v,p):
    t=clock(d)
    load=rise(t,d*.29,d*.36)
    frequency=185+148*load+4*flutter(t,.073)
    ph=tau*np.cumsum(frequency)/R
    y=.77*np.sin(ph)+.35*np.sin(2*ph)+.21*np.sin(4*ph)+.72*air(t,381,1460)
    pan(s,y*load,v,p)
    clack(s+d-.031,p,.91*v,.91)

def lab():
    fan(169.17,13.1,.0107,-.36,.91)
    fan(171.24,11.18,.0072,.48,1.03)
    cloth(171.87,-.36,.0096)
    paper(172.51,.25,.012)
    for at,v in [(173.41,.022),(173.57,.017),(174.41,.026),(175.88,.031),
                 (176.34,.026),(176.48,.034),(177.42,.024),(178.11,.031),
                 (178.89,.035),(179.87,.042),(180.07,.031),(180.51,.033),
                 (181.17,.047),(181.49,.029),(181.75,.053),(182.01,.031)]:
        p=u(-.29,.19)
        clack(at,p,v,u(.84,1.13))
        clack(at+.041,p,.49*v,u(.79,1.17))
        impact(at+.011,p,v*.54,[(96,.77,26),(233,.61,41),(456,.33,62)])
    burst(179.14,.27,-.26,.0071,398,1450,.055)
    # A second room, different year. The output terminal works in groups
    # of impacts and briefly advances the paper between lines.
    fan(187.96,7.08,.0085,.34,1.07)
    cloth(188.55,-.19,.0073)
    walk(188.04,189.89,.47,.21,.022,.46)
    for at,count in [(190.53,7),(191.58,11),(192.83,8),(193.85,9)]:
        for k in range(count):
            x=at+k*.082+u(-.003,.003)
            v=u(.021,.033)*(1 if at>191 else .61)
            p=-.17+.022*k
            impact(x,p,v,[(219,.6,73),(473,.56,79),(945,.35,108),
                          (1432,.61,121),(3107,.57,163)])
            burst(x,.041,p,.53*v,1361,4387,.00029,.009)
            clack(x+.023,p,.52*v,1.18)
        step=at+count*.082+.043
        burst(step-.003,.15,-.13,.0072,396,2390,.025)
        for j in range(4):
            clack(step+.019*j,-.13,.012,.77+j*.044)
    fan(212.07,15.96,.007,.45)
    paper(212.84,.45,.011)
    for s in (213.78,213.91,214.13,214.36,214.67,214.91,215.11):
        clack(s,-.13,.016,.92)
    servo(216.71,1.02,.011,-.19)
    servo(218.55,1.34,.008,.22)
    servo(220.52,.76,.009,-.11)
    servo(222.64,1.25,.010,.23)
    cloth(224.16,-.37,.011)
    servo(225.49,1.03,.009,-.12)
    cloth(226.58,.23,.009)
    servo(227.03,.63,.007,.16)

def cards():
    # Cues for the split register cards. Short pencil strokes bridge a cut
    # to the students exchanging a book without adding any spoken words.
    for s in (103.36,104.09,105.62,107.74,110.75,114.42,116.87):
        paper(s,.21,.019 if s<108 else .013)
    for s in (103.31,104.41,106.19,107.13,109.97,115.27):
        clack(s,-.04,.017,.72)
        burst(s+.036,.28,.09,.009,339,1340,.041)
    for s in (105.11,106.43,108.92,113.51,115.96):
        for i in range(5):
            t=clock(.124)
            f=1680+190*flutter(t,.063)
            y=.21*np.sin(tau*np.cumsum(f)/R)+air(t,1210,4920)*(.48+.21*flutter(t,.011))
            pan(s+i*u(.101,.132),y*rise(t,.027,.061),.0097,.066*i-.26)

def place(s,end,rt,wet,delays):
    # Localised early reflections preserve the room change at each edit.
    i=round(s*R)
    n=round((end-s)*R)
    source=mix[:,i:i+n].mean(0)
    source*=rise(clock(end-s),.16,.15)
    t=clock(rt)
    m=1<<(n+len(t)-1).bit_length()
    mono=np.fft.rfft(source,m)
    for c in (0,1):
        ir=(air(t,185,1760)*np.exp(-6.38*t/rt)+air(t,810,4300)*np.exp(-9.8*t/rt))
        ir*=ramp(t,delays[1],delays[-1])
        ir/=np.sqrt(ir@ir)
        for j,d in enumerate(delays):
            ir[round((d+u(-.002,.002))*R)]+=u(.23,.48)*(.86**j)
        z=np.fft.irfft(mono*np.fft.rfft(ir,m),n=m)
        count=min(len(z),N-i,n+len(t))
        mix[c,i:i+count]+=z[:count]*wet

def cues():
    # Air and water start before a picture cut and outlive it briefly. A
    # lighter canopy and a smaller soundstage accompany the high views.
    for s,e,v,l in [
        (0,5.18,.010,.15),(4.34,16.64,.0086,.09),(15.69,22.16,.012,.22),
        (20.91,32.31,.010,.24),(31.26,44.78,.014,.41),(43.69,49.46,.0087,.17),
        (48.5,56.53,.012,.38),(55.02,61.15,.0082,.12),(59.61,65.19,.008,.13),
        (64.03,70.81,.0097,.25),(69.32,74.64,.0091,.22),(80.63,88.91,.012,.31),
        (87.7,94.6,.0092,.16),(93.21,100.91,.0097,.29),(99.79,103.47,.0091,.17),
        (117.63,121.91,.009,.14),(120.48,128.84,.011,.25),(127.67,136.84,.009,.31),
        (135.49,145.71,.0092,.19),(144.69,156.81,.011,.21),(155.53,163.07,.0071,.17),
        (161.48,169.48,.0098,.33),(181.98,188.48,.0087,.16),(194.69,200.84,.0087,.12),
        (199.73,207.37,.0087,.15),(206.06,212.67,.011,.29),(227.69,236.96,.0076,.12),
        (235.89,241.79,.0083,.12),(240.41,246.55,.0087,.18),(245.43,250.67,.0084,.17),
        (249.4,253.53,.009,.28),(252.23,260.71,.011,.31),(259.58,264.97,.011,.33),
        (263.96,270.05,.010,.20),(268.61,276,.0076,.13)]:
        airbed(s,e,v,l)
    for s,e,v in [(73.77,81.2,.0073),(102.77,118.42,.0076),(168.87,182.59,.0056),
                  (187.74,195.43,.0053),(211.77,228.41,.0064)]:
        airbed(s,e,v,inside=True)
    for s,p,v,k in [(.18,-.48,.017,0),(2.47,.56,.012,1),(11.52,-.67,.006,2),
                    (22.31,.64,.009,1),(30.73,-.63,.012,0),(38.71,.66,.016,2),
                    (44.61,.51,.006,2),(48.89,.53,.011,1),(52.23,-.34,.011,0),
                    (68.91,.67,.009,2),(83.07,.61,.011,0),(87.11,-.71,.012,0),
                    (96.47,.56,.010,1),(102.03,-.36,.008,0),(129.49,-.56,.012,0),
                    (135.62,.41,.014,1),(144.01,-.63,.011,2),(151.41,.57,.014,1),
                    (162.61,-.59,.009,0),(185.31,.48,.006,1),(207.12,.58,.012,2),
                    (210.14,-.41,.011,1),(251.01,.33,.007,2),(255.71,.42,.013,0),
                    (265.28,-.55,.012,1),(268.35,.35,.012,0)]:
        birds(s,p,v,k)
    for s,d,p,v in [(-.06,1.73,-.43,.019),(.61,1.35,.52,.012),(1.92,2.14,-.18,.016),
                    (3.24,1.31,.45,.012),(4.06,1.31,-.26,.006),
                    (128.1,1.83,-.41,.006),(130,1.45,.57,.007),(132.12,1.67,-.23,.008),
                    (134.31,1.97,-.41,.008),(135.75,1.83,.52,.009),(137.27,1.37,-.44,.012),
                    (138.13,1.64,.56,.010),(139.57,1.17,-.42,.011),(140.57,1.66,.53,.011),
                    (142.18,1.73,-.43,.012),(143.63,1.39,.38,.009),(145.19,2.02,.54,.015),
                    (147.05,2.11,-.35,.012),(149.32,2.16,.52,.012),(151.38,1.66,.47,.009),
                    (153.21,1.45,-.17,.007),(154.46,1.85,.47,.009),(264.11,1.58,-.54,.013),
                    (264.93,1.27,.34,.015),(266.17,1.36,-.46,.014),(267.36,1.92,.32,.015),
                    (269.94,1.64,-.51,.011),(271.35,1.78,.31,.009),(273.16,2.42,.31,.010)]:
        lap(s,d,p,v)
    bus()
    bike(18.17,3.08,-.55,.71,.011)
    ring(18.62,-.43,.034,.127,.283,1.06)
    walk(19.39,21.36,.42,.12,.026)
    walk(23.29,26.39,-.65,.37,.029,.524)
    cloth(27.15,-.47,.0097)
    bike(29.85,4.48,.67,-.61,.015)
    ring(31.44,.31,.052,-.136,.312,.97)
    guide(31.65,35.21,48.3,52.1,.05,.036)
    guide(35.21,41.27,54,59.84,-.12,.052)
    guide(41.27,44,60.13,61.84,-.04,.039)
    cloth(37.06,-.29,.014)
    bike(39.52,3.84,-.72,.51,.014)
    walk(49.24,53.85,-.61,.39,.033,.61)
    paper(51.03,-.31,.017)
    # A receding pair of shoes as the campus in memory empties.
    walk(59.84,63.29,-.22,.64,.026,.494)
    walk(60.15,63.08,.07,.22,.022,.517)
    cloth(61.02,-.31,.013)
    walk(70.71,74.02,.67,.32,.033)
    hall()
    walk(81.12,86.89,-.65,.44,.039,.493)
    walk(81.37,86.93,-.39,.17,.027,.473)
    walk(81.59,86.04,.11,.57,.029,.477)
    paper(83.04,.41,.015)
    cloth(85.42,.19,.015)
    paper(87.71,.35,.023)
    # Bindings set down on a table in the library memory.
    for s in (90.48,90.88):
        impact(s,-.16,.028,[(97,.73,17),(249,.56,37),(418,.27,49)],.003,.27)
        burst(s,.104,-.16,.012,218,711,.0017,.031)
    paper(93.47,.12,.020)
    paper(97.81,-.16,.013)
    cards()
    dance()
    # Four pulls under the wake, with a slight leftward drift.
    stroke(136.04,-.19,.021)
    stroke(138.36,-.29,.024)
    stroke(140.86,-.38,.021)
    stroke(143.04,-.47,.019)
    paper(137.36,-.46,.013)
    paper(141.85,-.32,.009)
    guide(145,151.92,62.1,68.73,-.03,.045)
    bike(151.53,4.62,.03,.84,.024)
    ring(153.34,.19,.053,.21,.275,1.09)
    # Movement settles as the class poses before the camera.
    for _ in range(17):
        cloth(u(162.38,166.27),u(-.53,.53),u(.003,.009))
    walk(162.08,164.51,.38,.11,.021,.586)
    shutter()
    lab()
    walk(207.41,211.73,-.18,.12,.043,.464)
    clack(211.68,.16,.025,.63)
    walk(253.91,257.57,-.49,.34,.026,.47)
    bike(258.87,2.78,.48,-.85,.019)
    ring(259.97,-.24,.058,-.19,.314,.97)
    guide(260,264.21,90.61,94.6,-.06,.052)
    cloth(261.07,-.17,.011)
    # Distance, wood, glass. The hall has a longer tail than either lab.
    for s,e in [(0,5),(15.69,21.6),(29.85,44),(135.66,156),(258.18,269.26)]:
        place(s,e,.89,.17,[.019,.034,.059,.085,.109])
    place(72.8,80.91,1.62,.45,[.016,.027,.033,.056,.085,.096,.145])
    place(103.01,117.93,.59,.19,[.017,.027,.043,.056])
    place(162.09,168.99,.73,.23,[.021,.035,.057,.071])
    place(188.11,194.99,.93,.27,[.013,.036,.055,.086])
    place(169.14,182.12,.57,.24,[.009,.017,.023,.043])
    place(211.91,227.97,.71,.27,[.011,.018,.031,.042,.067])

def save():
    # No forward-backward filtering, to preserve the camera shutter transient.
    t=clock(276)
    mix[:]*=rise(t,.11,2.97)
    mix[:]*=.0121/np.sqrt(np.mean(mix.astype(float)**2))
    peak=np.max(np.abs(mix))
    print('RMS, peak dBFS',*(round(float(20*np.log10(a)),2) for a in (np.sqrt(np.mean(mix**2)),peak)))
    assert peak<.89 and np.isfinite(mix).all()
    with wave.open(str(Path(__file__).with_name('foley.wav')),'wb') as w:
        w.setparams((2,2,R,N,'NONE','not compressed'))
        for i in range(0,N,R):
            w.writeframes((32767*mix[:,i:i+R].T).round().astype('<i2').tobytes())
if __name__=='__main__':
    cues()
    save()
