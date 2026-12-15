"""Run after compose.py and foley.py. Uses standard Python and NumPy 2."""
import wave
import numpy as np
from pathlib import Path

RATE=48000
CUTS=(0,16,44,88,128,156,200,236,276)

def db(amplitude):
    return round(20*np.log10(max(1.e-9,float(amplitude))),2)

def check(name):
    with wave.open(str(Path(__file__).with_name(name)),'rb') as fp:
        assert fp.getnframes()==276*RATE
        assert (fp.getframerate(),fp.getnchannels(),fp.getsampwidth())==(RATE,2,2)
        print(name,fp.getnframes(), 'samples per channel')
        peak=0.
        for start,end in zip(CUTS,CUTS[1:]):
            x=np.frombuffer(fp.readframes((end-start)*RATE),'<i2').reshape(-1,2).astype(float)/32768
            if start==0:assert np.all(x[0]==0)
            if end==276:assert np.all(x[-1]==0)
            section_peak=np.abs(x).max()
            rms=np.mean(x*x)**.5
            mono_rms=np.mean(x.mean(axis=1)**2)**.5
            assert mono_rms/rms>.64
            assert .002<rms<.19 and section_peak<.92
            print(f'{start:3}–{end:3} s  rms {db(rms):6.2f} dBFS  peak {db(section_peak):6.2f} dBFS  mono change {db(mono_rms/rms):5.2f} dB')
            peak=max(peak,section_peak)
        if name=='foley.wav':
            fp.setpos(168*RATE)
            x=np.frombuffer(fp.readframes(RATE),'<i2').reshape(-1,2)
            onset=np.flatnonzero(np.abs(x).max(axis=1)>32768*.066)[0]/RATE+168
            print(f'Shutter attack {onset:.4f} s')
            assert 168.400<=onset<168.410
        print('PASS',name,'peak',db(peak),'dBFS')
if __name__=='__main__':
    check('score.wav')
    check('foley.wav')
