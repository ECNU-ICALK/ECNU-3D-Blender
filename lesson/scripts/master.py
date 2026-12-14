"""Caption the continuous camera render. Requires ffmpeg compiled with libass."""
import os,json,sys
from pathlib import Path
import subprocess
root=Path(__file__).resolve().parents[1]
dst=Path(os.environ.get('OUT',root/'build')).resolve()
dst.mkdir(parents=True,exist_ok=True)
geo=Path(os.environ.get('LESSON_DATA',root/'build/blend')).resolve()
cut=Path(os.environ.get('CUT',root/'build/cut')).resolve()
FF=os.getenv('FFMPEG','ffmpeg')
s=json.loads((geo/'lesson.json').read_text())
def stamp(t):
    u=int(round(100*t)); return f'0:{u//6000:02d}:{u//100%60:02d}.{u%100:02d}'
def srt(t):return '0'+stamp(t).replace('.',',')+'0'
hdr=r'''[Script Info]
Title: 丽娃河畔 · 一堂课有多远
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Line,Heiti SC,36,&H00F1F5FF,&H00FFFFFF,&H001B1812,&H501B1812,0,0,0,0,100,100,0.85,0,1,0,0,5,0,0,0,1
Style: Print,Songti SC,86,&H00EBF8FF,&H00FFFFFF,&HAF120E09,&H91120E09,-1,0,0,0,100,100,9,0,1,1.0,2,5,0,0,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
'''
data=[];subs=[];chapters=[';FFMETADATA1','title=丽娃河畔 · 一堂课有多远','artist=ECNU-ICALK 校园三维建模项目','comment=三维校史演绎。动画中的师生均为虚构群像，室内布景与行进路线并非实测。']
def add(t,e,style,msg):
    data.append('Dialogue: 0,'+stamp(t)+','+stamp(e)+','+style+',,0,0,0,,'+msg)
def window(t,e,main,second):
    add(t,e,'Print',r'{\fad(850,850)\pos(962,473)\blur1.7\bord2.8\shad2\3c&H25201D&}'+main)
    add(t+.34,e,'Line',r'{\fad(700,850)\pos(960,564)\fs34\fsp6\bord1.9\shad1.5}'+second)
window(.25,7.65,'一堂课有多远？','丽娃河畔　／　华东师范大学中北校区')
window(466.8,471.76,'丽娃河畔','三维校史演绎　　虚构师生群像　　合成旁白')
for i,a in enumerate(s['stops']):
    t=a['time']
    end=s['stops'][i+1]['time'] if i+1<len(s['stops']) else 472
    title=f"{i+1:02d} · "+a['title']
    chapters+=['[CHAPTER]','TIMEBASE=1/1000',f'START={round(t*1000)}',f'END={round(end*1000)}','title='+title+' · '+a['name']]
    add(t+.1,end-.1,'Line',r'{\fad(315,315)\an6\pos(1842,31)\fs26\fsp3\c&HCCDACC&}'+title)
for j,(t,year,where) in enumerate(s['sections']):
    end=472 if j+1==len(s['sections']) else s['sections'][j+1][0]
    add(t+.04,end-.07,'Line',r'{\fad(285,285)\an4\pos(78,31)\fs30\fsp3\c&H9ED2F5&}'+year+r'{\fsp2\fs27\c&HF6FBFF&}　　 '+where)
for i,(t,end,txt) in enumerate(json.loads((root/'assets/cues.json').read_text())):
    add(t,end,'Line',r'{\pos(960,1048)\fad(60,60)}'+txt)
    subs.extend([str(i+1),srt(t)+' --> '+srt(end),txt,''])
(dst/'一堂课有多远.srt').write_text('\n'.join(subs)+'\n')
os.chdir(cut)
Path('river.ass').write_text(hdr+'\n'.join(data)+'\n')
Path('chapters.txt').write_text('\n'.join(chapters)+'\n')
vf='scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,setsar=1,pad=1920:1080:0:60:0x080c0f,ass=river.ass,fade=in:st=0:d=0.78,fade=out:st=470.55:d=1.3'
if len(sys.argv)>1:
    for sec in sys.argv[1:]:
        subprocess.run([FF,'-v','warning','-nostdin','-y','-i',f'{round(24*float(sec)):05d}.jpg','-vf','setpts=PTS+'+sec+'/TB,'+vf,'-frames:v','1','-update','1','-q:v','2',str(cut.parent/f'final{sec}.jpg')],check=True)
    sys.exit()
assert all((cut/f'{i:05d}.jpg').is_file() for i in range(11328))
cmd=[FF,'-hide_banner','-nostdin','-y','-loglevel','error','-stats_period','4','-progress','pipe:1','-threads','4','-framerate','24','-i','%05d.jpg','-i',str(root/'assets/lesson.m4a'),'-f','ffmetadata','-i','chapters.txt','-map','0:v:0','-map','1:a:0','-map_metadata','2','-map_chapters','2','-filter_threads','3','-vf',vf,'-c:v','libx264','-preset','veryfast','-crf','18.4','-maxrate','14M','-bufsize','23M','-profile:v','high','-level:v','4.1','-threads','9','-g','48','-pix_fmt','yuv420p','-color_trc','bt709','-colorspace','bt709','-color_primaries','bt709','-c:a','copy','-movflags','+faststart','-t','472',str(dst/'ECNU-Lesson.mp4')]
p=subprocess.Popen(cmd,stdout=subprocess.PIPE,encoding='utf8')
for l in p.stdout:
    if l.startswith('frame='): print(l.strip(),flush=True)
if p.wait():raise SystemExit(1)
