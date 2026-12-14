"""《这一程，我带你》96 秒对白与拟音混录。Python 3、NumPy 和 ./ff 或 ffmpeg。
输入 lines.json、voice/00.mp3 … 17.mp3、music/{score,foley}.wav。
python3 mix.py --subs 只校正及生成字幕；python3 mix.py 生成完整混音并测量输出。
"""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import numpy as np

BASE = Path(__file__).resolve().parent
FF = str(BASE/'ff') if (BASE/'ff').is_file() else shutil.which('ffmpeg')
SR = 48000
N = SR * 96
LINES = json.loads((BASE/'lines.json').read_text(encoding='utf8'))
M4A = BASE/'../lesson/assets/bell.m4a'
WAV = BASE/'mix.wav'
CUES = BASE/'../lesson/src/river/bellLines.json'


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


def diction(index, samples):
    # Target these three takes only, so replacement voices pass through unchanged.
    from hashlib import sha256
    takes={3:'9caba619078c2119',4:'6cf5ce9127e8a2e3',8:'fa82dd4cc338e090'}
    if index not in takes or not sha256((BASE/'voice'/f'{index:02}.mp3').read_bytes()).hexdigest().startswith(takes[index]):
        return samples
    x = samples.astype(float)
    ms = SR//1000
    if index == 3:
        # Revoice only the voiced portion of 夏 by pitch-synchronous overlap-add.
        # Return the extra 30 ms to the unvoiced onset of 学.
        start, stop, extra = 432*ms, 530*ms, 30*ms
        y = np.zeros(stop-start+extra)
        w = np.hanning(311)
        dst = 0
        while dst < len(y):
            u = dst/len(y)
            f = np.interp(u,[0,.24,.61,.94,1],[370,370,327,267,258])
            k = round((u*(stop-start))/131)*131+start
            a,b = max(0,dst-155),min(len(y),dst+156)
            y[a:b] += x[k+a-dst:k+b-dst]*w[a-dst+155:b-dst+155]
            dst += round(SR/f)
        y[:ms*6] = y[:ms*6]*np.linspace(0,1,ms*6)+x[start:start+ms*6]*np.linspace(1,0,ms*6)
        y[-ms*3:] *= np.linspace(1,0,ms*3)
        splice = 765*ms
        x[stop:stop+ms] *= np.linspace(0,1,ms)
        x[splice-ms:splice] *= np.linspace(1,0,ms)
        x[splice+extra:splice+extra+ms] *= np.linspace(0,1,ms)
        return np.r_[x[:start],y,x[stop:splice],x[splice+extra:]]
    t = np.arange(len(x))/ms
    if index == 4:
        # Use the existing pauses either side of 思群堂 for the aspiration of 群.
        x *= gain(np.interp(t,[0,475,706,855,870,890,930,985,1050,1320,1490],
                            [0,0,1,2,-35,9,4,3,3.4,3.5,0]))
        body = x[625*ms:1365*ms]
        raw = ff('-f','f32le','-ar',SR,'-ac',1,'-i','-','-af','atempo=0.86','-f','f32le','-',raw=body.astype('<f4').tobytes())
        y = np.frombuffer(raw,'<f4')
        x[500*ms:1450*ms]=0
        a=555*ms
        x[a:a+len(y)] = y
    else:
        # Shorten the slow breath at the onset of 借 to release the affricate.
        x *= gain(np.interp(t,[0,212,242,244,249,260,285,305,365,432,710,813,855],
                            [-90,-90,-90,1,1,-1,-2,-1,-1,1,3,0,0]))
        x[190*ms:190*ms+len(x[242*ms:])] = x[242*ms:]
    return x


def trim(index):
    # First and last audible 10 ms blocks, keeping fricatives and a short safety handle.
    name = LINES[index][1]
    hp = 78 if name in ('Yunyang', 'Yunxi') else 95
    fx = f'highpass=f={hp},equalizer=f=3350:t=q:w=1.2:g=-1.2,equalizer=f=6800:t=q:w=1.3:g=-1.8'
    src = read(BASE/'voice'/f'{index:02}.mp3', True, fx)
    tuned = diction(index, src)
    trimmed_ms = 50 if index == 8 and tuned is not src else 0
    src = tuned
    step = SR//100
    blocks = src[:len(src)//step*step].reshape(-1, step)
    active = np.flatnonzero((blocks**2).mean(axis=1) > 1e-5)
    a = int(active[0])*step
    b = (int(active[-1])+1)*step
    offset = min(a, int(.065*SR))
    y = src[a-offset:b+int(.12*SR)].astype(float)
    win = np.sin(np.linspace(0, np.pi/2, 480))**2
    y[:480] *= win
    y[-480:] *= win[::-1]
    return y, offset, (b-a)/SR + trimmed_ms/1000


def srt_time(t):
    total, msec = divmod(round(1000*t), 1000)
    return f'00:{total//60:02}:{total%60:02},{msec:03}'


def subtitles(voices):
    # Cue tails are reading time, including the half-beats after questions.
    tails = [.36, .42, .81, .62, .42, .62, .47, .47, .61, .64, .42,
             .55, .49, .61, .40, .56, .53, .73]
    # Break on the measured breaths after 思群堂, 这样 and 到了.
    splits = {4: ('快，思群堂，', 1.25), 13: ('那年，也有人这样，', 2.02), 14: ('到了。', 1.08)}
    cues = []
    for i, ((at, _, words, *_), (_, _, duration)) in enumerate(zip(LINES, voices)):
        start, end = at-.055, at+duration+tails[i]
        if i in splits:
            first, gap = splits[i]
            assert words.startswith(first)
            cues.append([round(start, 3), round(at+gap-.07, 3), first])
            words, start = words[len(first):], at+gap
        cues.append([round(start, 3), round(end, 3), words])
    assert ''.join(c[2] for c in cues) == ''.join(row[2] for row in LINES)
    assert all(a[1] < b[0] for a,b in zip(cues, cues[1:]))
    assert all(0 <= a < b <= 96 for a,b,_ in cues)
    CUES.parent.mkdir(parents=True, exist_ok=True)
    CUES.write_text('[\n '+',\n '.join(json.dumps(c,ensure_ascii=False) for c in cues)+'\n]\n', encoding='utf8')
    (BASE/'film.srt').write_text(''.join(f'{n}\n{srt_time(a)} --> {srt_time(b)}\n{text}\n\n'
                                for n,(a,b,text) in enumerate(cues,1)), encoding='utf8')
    print(f'{len(cues)} captions', flush=True)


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


def mix(voices):
    music, foley = (read(BASE/'music'/f'{stem}.wav') for stem in ('score','foley'))
    assert music.shape == foley.shape == (N,2)
    bus = np.zeros((N,2), dtype=np.float32)
    duck = np.zeros(N, dtype=np.float32)
    # Follow the cyclist across the frame. The new guide ends where her mentor began.
    pans = [.08,-.126,.039,.051,(.26,.13),.08,-.101,-.04,(.39,.196),.08,
            .083,.065,.078,(.144,.053),(.083,-.109),.05,.14,-.126]
    levels = [-.35,.18,-1.,-.3,.8,.2,-.3,-.08,.35,.36,.1,.15,-.27,-.59,.65,-.45,.32,.16]
    for i, ((at,*_), (y, offset, length)) in enumerate(zip(LINES, voices)):
        y = speech_level(y.copy())*gain(levels[i])
        p = pans[i]
        if isinstance(p, tuple):
            p = p[0]+(p[1]-p[0])*smoothstep(np.linspace(0,1,len(y)))
        dry = np.column_stack([y*np.sqrt(1-p), y*np.sqrt(1+p)])
        wet = courtyard(y, i) * (1.86 if i in (4,8) else 1.18 if i in (3,14,16) else .89)
        a = round(at*SR)-offset
        bus[a:a+len(dry)] += dry
        bus[a:a+len(wet)] += wet
        # One long envelope per utterance avoids breathing between words.
        a = max(0, round((at-.40)*SR))
        b = min(N, round((at+length+.84)*SR))
        t = np.arange(a,b)/SR-at
        env = smoothstep((t+.40)/.38)*smoothstep((length+.84-t)/.79)
        bed = music[round(at*SR):round((at+length)*SR)]
        depth = np.clip(5.0+.42*(10*np.log10(np.mean(bed*bed)+1e-11)+25.), 3.7, 6.4)
        duck[a:b] = np.maximum(duck[a:b], env*depth)
    # Keep movement and bridge sounds audible beneath the music, let the bells breathe.
    fader = np.interp(np.arange(N)/SR,[0,1.8,5,15,23,25,33,35,38,46,49,53,59,63,71,76,83,86,91,96],
                      [1.4,2,3,3.5,2.6,4,4,1.9,2.6,2.4,1.6,3,4,4.2,3.9,3.4,3.5,2.7,2.0,2.0])
    bus += gain(fader[:,None])*foley
    bus += gain(-duck[:,None])*music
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
        dest = Path(scratch)/'bell.m4a'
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


if __name__ == '__main__':
    voices = [trim(i) for i in range(len(LINES))]
    subtitles(voices)
    if '--subs' not in sys.argv:
        master(mix(voices))
