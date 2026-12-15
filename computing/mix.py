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
    for i,j,h,db in [(0,1,60,-49),(2,3,121,-49),(13,16,60,-47),(18,20,100,-47),
           (22,22,0,-45),(23,26,100,-49),(27,28,103,-49),(32,32,0,-47),(33,35,60,-49),
           (39,39,120,-42),(40,40,0,-47),(41,42,50,-51),(44,44,0,-46)]:air(i,j,h,db)
    for p in [.11,.16,.205,.25,.28,.32,.4,.46,.53]:key(0,p,-29)
    key(1,.06,-22)
    for i in [2,3,27,28]:
        tick=.088 if i!=28 else .158
        for j,sec in enumerate(np.arange(.08,dur[i]-.25,tick)):
            strike(i,sec,745 if j%3 else 376,(-36 if i!=28 else -40)+rng.uniform(-3,3),.27-.55*sec/dur[i],True)
    for sec,n in [(2.57,4),(3.96,2)]:
        for j in range(n):strike(5,sec+j*.052,618,-19-3*j,.18 if n==4 else -.21,True)
    for i in [6,9,11,12]:
        dt=dur[i]/12 if i==12 else .315
        for j,sec in enumerate(np.arange(.3,dur[i]-.08,dt)):
            strike(i,sec,804 if j%2 else 452,-30 if i!=12 else -28,.32*np.cos(j/6))
    for sec,f in [(2.42,288),(3.44,573),(3.89,356)]:strike(7,sec,f,-19,.17)
    for sec in [.64,1.89,3.14,4.4]:
        strike(8,sec,251,-23,-.26,True)
        strike(8,sec+.081,370,-25,.29,True)
    for i in [14,18,23,24]:
        for k in range(3):key(i,.18+k*.27,-28)
    for p in [.25,.29,.34,.4,.42,.47,.61,.69,.74,.76,.83]:key(26,p,-25)
    strike(30,2.06,355,-18,.29,True)
    strike(30,2.115,917,-22,.31)
    for p in [.05,.1,.18,.24,.29,.34,.389,.413,.54,.61,.67,.712,.757,.847,.881]:key(33,p,-27)
    for p in [.036,.331,.36,.396,.432,.475]:key(34,p,-19 if p==.475 else -25)
    key(35,.47,-26);key(35,.53,-24)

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
    ff('-y','-i','mix.wav','-c:a','aac','-b:a','192k','mix.m4a')
