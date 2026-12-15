"""Export the experiment and the EduChat lesson from the original frames."""
from pathlib import Path
import json, os, shutil, subprocess as sp
ff = os.getenv('FF') or shutil.which('ffmpeg')
dest = Path(os.getenv('OUT4', 'release'))
dest.mkdir(exist_ok=True)
frames = {s['id']: s['start'] for s in json.loads(Path('shots.json').read_text())}
start = frames['labcs']
duration = (frames['return'] - start) / 24
sp.run([ff, '-nostdin', '-y', '-v', 'error', '-framerate', '24',
        '-start_number', str(start), '-i', 'frames/%05d.jpg',
        '-ss', str(start / 24), '-i', 'mix.wav', '-t', str(duration),
        '-vf', 'scale=1920:1080:flags=lanczos:in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,fade=in:d=0.20',
        '-af', f'afade=in:d=0.20,afade=out:st={duration-.54}:d=0.54',
        '-metadata', 'title=从实验箱到 EduChat · 华东师范大学计算机学科纪事',
        '-metadata', 'artist=ECNU-ICALK / ECNU-3D-Blender', '-c:v', 'libx264',
        '-threads', '6', '-crf', '20', '-maxrate', '3500k', '-bufsize', '7000k', '-preset', 'fast', '-g', '48',
        '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
        '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart+write_colr',
        str(dest / 'ECNU-CS-EduChat.mp4')], check=True)
