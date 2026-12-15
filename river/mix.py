"""Mix the 276 second edition. Run cuts.py first to bake the same timing into captions."""
import os, sys, json, subprocess, shutil
from pathlib import Path
from cuts import tracks
import numpy as np
BASE = Path(__file__).resolve().parent
FF = os.getenv('FF') or shutil.which('ffmpeg')
SR = 48000
N = SR * 276
M4A = BASE/'river.m4a'
WAV = BASE/'ECNU-River-Mix.wav'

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


def courtyard(y, index):
    # Two decorrelated open-air returns. Nearby paving is a distinct reflection;
    # the diffuse part is short, filtered by distance, not a concert hall.
    rng = np.random.default_rng(315+index)
    size = int(SR*.56)
    t = np.arange(size)/SR
    shape = np.exp(-t/.075)*smoothstep((t-.023)/.035)
    nfft = 1 << (len(y)+size-2).bit_length()
    out = []
    diff = np.fft.rfft(y,nfft)
    for ch in range(2):
        ir = rng.standard_normal(size)*shape
        ir *= .047/np.linalg.norm(ir)
        for m, amp in zip([12.1,29.4,43.9,83.7,109.9],[.056,-.048,.039,.024,-.018]):
            ir[round(SR*.001*m*(1+.11*ch))] += amp
        ir = np.convolve(ir, np.array([1,2,3,4,3,2,1])/16, mode='same')
        wet = np.fft.irfft(diff*np.fft.rfft(ir,nfft),nfft)[:len(y)+size-1]
        out.append(wet)
    return np.column_stack(out)



def mix():
    bus=np.zeros((N,2),dtype=np.float32)
    envelope=np.zeros(N,dtype=np.float32)
    for i,(start,end,text,v) in enumerate(tracks()):
        y=speech_level(v.copy())
        left=round(start*SR)
        assert (left+len(v))/SR<end+.12, (i,len(v)/SR,end)
        bus[left:left+len(y)]+=y[:,None]
        wet=courtyard(y,i)*(.71 if i in (11,12,15,16,17,21,38) else .44)
        bus[left:left+len(wet)]+=wet
        lo=left-round(.45*SR);hi=left+len(v)+round(.65*SR)
        t=(np.arange(lo,hi)-left)/SR
        q=smoothstep((t+.45)/.43)*smoothstep((len(v)/SR+.65-t)/.65)
        depth=5.9 if 227<start<251 else 4.95
        envelope[lo:hi]=np.maximum(envelope[lo:hi],q*depth)
    music,foley=(read(BASE/'music'/f'{stem}.wav') for stem in ('score','foley'))
    assert music.shape == foley.shape == (N,2)
    bus+=foley*gain(1.9)
    bus+=music*gain(-envelope[:,None])
    return bus

def measure(path):
    result = subprocess.run([FF, '-nostdin', '-hide_banner', '-i', str(path), '-af',
                  'loudnorm=I=-16.5:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'],
                  stderr=subprocess.PIPE, check=True).stderr.decode()
    report = json.loads(result[result.rindex('{'):result.rindex('}')+1])
    loudness, peak = float(report['input_i']), float(report['input_tp'])
    print(f'{path.name}: {loudness:.2f} LUFS, {peak:.2f} dBTP, {report["input_lra"]} LU range',flush=True)
    return loudness, peak


def master(bus):
    import tempfile
    M4A.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=BASE) as scratch:
        draft = Path(scratch)/'draft.wav'
        dest = Path(scratch)/'river.m4a'
        args = ['-f','f32le','-ar',SR,'-ac',2,'-i','-']
        ff(*args, '-c:a', 'pcm_f32le', draft, raw=bus.astype('<f4').tobytes())
        loudness, _ = measure(draft)
        db = -16.53-loudness
        for j in range(3):
            fx = f'volume={db:.5f}dB,aresample=192000,alimiter=limit=0.805:attack=4:release=85:level=0:latency=1,aresample=48000,apad=whole_len={N},atrim=end_sample={N}'
            ff('-y', '-i', draft, '-af', fx, '-c:a','pcm_s24le', WAV)
            ff('-y', '-i', WAV,'-c:a','aac','-b:a','224k','-movflags','+faststart',dest)
            wav_i, wav_tp = measure(WAV)
            aac_i, aac_tp = measure(dest)
            if max(wav_tp,aac_tp) > -1:
                raise RuntimeError('True peak limit exceeded')
            if -17 <= min(wav_i,aac_i) and max(wav_i,aac_i) <= -16:
                assert read(WAV).shape == read(dest).shape == (N, 2)
                os.replace(dest,M4A)
                return
            db += -16.5-(wav_i+aac_i)/2
        raise RuntimeError('Integrated loudness outside target')


if __name__=='__main__':master(mix())
