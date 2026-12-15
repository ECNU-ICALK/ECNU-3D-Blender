"""Mix speech, synthesized location sounds and music in 48 kHz stereo."""
import numpy as np
from pathlib import Path
import os, shutil, json, subprocess
FF=os.getenv('FF') or shutil.which("ffmpeg")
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
        y0=read("voice/%02d.mp3"%s["i"],True,'highpass=f=78,equalizer=f=6900:width_type=o:width=1:g=-1.4')
        y=speech_level(y0[2*a:2*b].copy())
        y[:480]*=np.linspace(0,1,480)
        y[-720:]*=np.linspace(1,0,720)
        j=(s["start"]+s["offset"])*2000
        k=j+len(y)
        assert k<=(s["start"]+s["len"])*2000
        matrix[j:k]+=y[:,None]
        for ch,dt,level in [(0,635,.036),(1,880,.038),(1,1450,-.022),(0,2010,-.019)]:
            matrix[j+dt:k+dt,ch]+=y*level
        m=max(0,j-19200);n=min(N,k+34000)
        t=np.arange(m,n)
        duck[m:n]=np.maximum(duck[m:n],smoothstep((t-m)/(j-m+1))*smoothstep((n-t)/(n-k)))
    return matrix,duck

rng=np.random.default_rng(1958)
t0=[s['start']/24 for s in shots]
dur=[s['len']/24 for s in shots]
fx=np.zeros((N,2),np.float32)

def put(start,snd,level,pan):
    i=round(start*SR)
    a=np.array(snd)*gain(level)/max(np.max(abs(snd)),1e-8)
    fx[i:i+len(a)]+=a[:,None]*np.sqrt([1-pan,1+pan])

def strike(i,sec,freq,level,pan,wood=False):
    # Modal transients with a filtered impact and a short bounce.
    t=np.arange(int(.19*SR))/SR
    f=freq*rng.uniform(.94,1.06)
    m=3 if wood else 2
    hiss=np.convolve(rng.normal(size=len(t)),np.ones(m*3)/(m*1.8),'same')
    z=.89*hiss*np.exp(-t*173)
    for r,weight in [(1,1.),(1.59,.42),(3.11,.23),(4.71,.18)]:
        z+=np.sin(2*np.pi*r*f*t)*np.exp(-t*(42 if wood else 23)*r)*weight
    put(t0[i]+sec,z*smoothstep(t/.00048),level,pan)
def key(i,p,level=-24):
    pan=rng.uniform(-.32,.32)
    strike(i,p*dur[i],416,level,pan,True)
    strike(i,p*dur[i]+.049,949,level-6,pan)
def air(i,last,hum,level):
    n=int((t0[last]+dur[last]-t0[i])*SR)
    t=np.arange(n)/SR
    window=smoothstep(t/.65)*smoothstep((t[-1]-t)/.81)
    for ch in range(2):
        a=np.convolve(rng.standard_normal(n),np.ones(50)/7,mode='same')
        if hum:a+=1.28*np.sin(2*np.pi*hum*t+.25*ch)+.51*np.sin(2*np.pi*2*hum*t)
        fx[shots[i]['start']*2000:shots[i]['start']*2000+n,ch]+=gain(level)*a*window

def foley():
    for i,j,h,db in [(0,1,0,-49),(2,2,100,-46),(3,4,0,-46),(5,6,100,-49),(7,7,0,-46),
       (8,13,100,-49),(14,14,0,-46),(15,16,100,-47),(17,18,100,-48),(21,22,0,-48),(23,24,0,-49),
       (25,26,50,-47),(27,28,73,-44),(30,31,0,-49),
       (32,32,0,-46),(33,34,0,-53),(35,36,0,-46),(37,37,0,-46),(38,42,100,-48),(43,44,0,-45)]:
        air(i,j,h,db)
    for i in [0,43]:
        for k,t in enumerate([.18,.41,.78]):
            strike(i,t,163,-17 if not i else -24,-.24,True)
            strike(i,t+.009,291,-23 if not i else -28,-.17,True)
            strike(i,t+.057,151,-32,.27,True)
    strike(43,1.41,674,-25,-.14)
    strike(43,1.5,254,-22,-.24,True)
    for p in [.146,.184,.226,.345,.471,.534,.6,.68,.738,.812]:
        key(11,p,-25)
    for i in [5,8,9,39]:
        for j in [1,2,3]:key(i,j*.24,-29)
    for i in [12,13]:
        for j,t in enumerate(np.arange(.05,dur[i]-.12,.092 if i==12 else .149)):
            strike(i,t,423 if j%3 else 912,rng.uniform(-39,-31),.29-.52*t/dur[i],True)
    # Each burst of pins ends in a low carriage return. Timing mirrors printer.js.
    def clock(cycle):
        return 2.94*cycle if cycle<6.25/2.94 else 6.25+(.83*4.75)*(cycle-6.25/2.94)/(4.003-6.25/2.94)
    for row in range(4):
        for v in np.arange(.065,.665,.011):
            strike(15,clock(row+v),rng.uniform(747,908),rng.uniform(-36,-31),v-.32,True)
        strike(15,clock(row+.78),324,-24,.31,True)
        strike(15,clock(row+.98),251,-26,-.29,True)
    for i in [19,20,23,31]:
        t=np.arange(20160)/SR
        noise=np.convolve(rng.normal(size=len(t)),np.ones(14)/4,'same')
        put(t0[i]+.19,noise*np.sin(np.pi*t/t[-1])**3,-29,-.28)
    # Passing traffic and the quiet electrical servos of the robotics lab.
    t=np.arange(SR*4)/SR
    snd=np.sin(2*np.pi*(84*t-1.8*t*t))+.72*np.sin(4*np.pi*(84*t-1.8*t*t))
    put(t0[27]+1.68,snd*np.sin(np.pi*t/4)**2,-34,.15)
    for j in [0.,2.8]:
        t=np.arange(int(SR*2.11))/SR
        put(t0[41]+.28+j,np.sin(2*np.pi*(361*t-11*np.sin(4*t)))*np.sin(np.pi*t/2.11)**4,-43,.28 if j else -.28)
    # Echo the six characters of the university name and the testing keystrokes.
    for i in (17,18,29,34,35):
        for a in ([.176,.267,.321,.389,.445,.527] if i==17 else [.083,.13,.17,.239,.34,.51,.57,.71]):
            key(i,a,-29 if i!=35 else -31)
    # A motor, a departing plane and a train passing the listener.
    for i,f0,f1,g in [(21,83,62,-33),(22,143,105,-32),(25,89,44,-26),(26,44,61,-29)]:
        d=dur[i]
        t=np.arange(round(SR*d))/SR
        a=t/d
        noise=rng.normal(size=len(t))
        lo=np.convolve(noise,np.ones(105)/10.247,'same')
        mid=np.convolve(noise,np.ones(15)/3.873,'same')
        phase=2*np.pi*(f0*t+(f1-f0)*t*t/(2*d))
        engine=(np.sin(phase)+.28*np.sin(phase*3)+.36*np.sin(phase*1.03)+1.5*lo+.54*mid)
        if i in (25,26):
            engine+=.41*np.sin(phase*7)+lo*np.maximum(0,np.sin(t*(8 if i==25 else 14)))**8
        window=smoothstep(a*5)*smoothstep(6.5*(1-a))*(.16+.84*np.sin(np.pi*a)**2)
        for ch in (0,1):
            j=shots[i]['start']*2000
            fx[j:j+len(t),ch]+=engine*gain(g-9)*window*np.sqrt(.17+(a if ch else 1-a))
    for sec in (-3,-2,-1,0):
        t=np.arange(int(SR*(.81 if not sec else .111)))/SR
        tone=(np.sin(2*np.pi*(880 if not sec else 660)*t)+.13*np.sin(2*np.pi*1760*t))
        env=np.exp(-t*(4 if not sec else 28))*smoothstep(t/.009)*smoothstep((t[-1]-t)/.043)
        put(t0[22]+.52*dur[22]+sec,tone*env,-28 if not sec else -36,.15)
    # Small mechanical key clicks match H, J, C and L on the scoreboard.
    for k,pos in enumerate([.234,.418,.545,.671]):key(36,pos,-25+k*.6)

if __name__=='__main__':
    matrix,duck=speech()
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
