"""Validate durations, stems and headroom of the three stereo WAVs."""
from pathlib import Path
import numpy as np, wave
def read(name):
    with wave.open(str(Path(__file__).with_name(name+'.wav')),'rb') as f:
        assert f.getnchannels()==2 and f.getframerate()==48000
        assert f.getnframes()==4608000 and f.getsampwidth()==2
        data=np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').reshape((-1,2)).astype(float)/32768
        assert np.abs(data).max()<.9, name
        return data
def db(a):return np.round(10*np.log10(a+1e-14),1)
score,fx,mix=[read(n) for n in ('score','foley','bell')]
assert np.abs(score+fx-mix).max()<=1/32768
print('Seconds     RMS music    RMS Foley    RMS mix    True sample peak    L/R corr.')
for start,stop in zip([0,6,16,26,36,48,60,72,84,91,95.95],[6,16,26,36,48,60,72,84,91,95.95,96]):
    s=slice(int(start*48000),int(stop*48000))
    print(start,stop,*(db((d[s]**2).mean()) for d in (score,fx,mix)),db(np.abs(mix[s]).max()**2),round(np.corrcoef(mix[s].T)[0,1],2))
for s in (0,5.59,15.58,25.6,35.6,47.6,59.6,71.6,83.6,91.7):
    sample=fx[round(s*48000):round((s+.4)*48000)]
    print('Foley prelap',s,'peak',db(np.abs(sample).max()**2),'rms',db((sample**2).mean()))
print('PASS')
