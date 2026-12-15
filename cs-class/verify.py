"""Decode each release in full and check the cut, chapters, colour tags and sound."""
from pathlib import Path
import json,os,re,shutil,subprocess as sp,sys
out=Path(sys.argv[1]) if len(sys.argv)>1 else Path(os.getenv('CS_OUT','release'))
ff=os.getenv('FF') or shutil.which('ffmpeg')
shots=json.loads(Path('shots.json').read_text())
end=0
for i,s in enumerate(shots):
    assert (i,end)==(s['i'],s['start']),s['id']
    end+=s['len']
    for a,b,t in s['subs']:
        assert s['start']<=a<b<=end and t
assert end==2850 and len(shots)==22
for suffix,w,h in [('',1920,1080),('-Share',1280,720)]:
    p=out/('ECNU-CS-Class'+suffix+'.mp4')
    with p.open('rb') as src:
        assert b'moov' in src.read(256),'fast start required'
    print('Decoding',p.name,flush=True)
    result=sp.run([ff,'-nostdin','-hide_banner','-xerror','-nostats','-i',p,
        '-filter:v','blackdetect=d=0.46:pic_th=0.97:pix_th=0.06,freezedetect=n=-55dB:d=2.0',
        '-filter:a','ebur128=peak=true:framelog=verbose','-map','0:v','-map','0:a','-f','null','-'],
        capture_output=True,check=True)
    log=result.stderr.decode('utf-8','replace')
    head=log.split('Output #')[0]
    assert re.search(r'frame=\s*2850\b',log) and 'Duration: 00:01:58.75' in head
    assert head.count('Chapter #0:')==7
    assert f'{w}x{h}' in head and '24 fps' in head and 'bt709' in head
    assert '48000 Hz' in head and 'stereo' in head
    # The final credit remains still by design.
    assert not re.findall(r'black_start:',log)
    assert all(float(t)>113.5 for t in re.findall(r'freeze_start: ([\d.]+)',log))
    print('\n'.join(x.strip() for x in log.splitlines() if 'LUFS' in x or 'Peak:' in x or 'frame=' in x))
print('OK')
