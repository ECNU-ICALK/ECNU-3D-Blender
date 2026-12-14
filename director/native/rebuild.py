"""Rebuild and reopen the native director's cut. Run with Python 3 + NumPy."""
import argparse
from pathlib import Path
import subprocess
import sys
import tempfile
import shutil

HERE = Path(__file__).resolve().parent


def rebuild():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('master',type=Path,help='ECNU-Lesson-Detail.blend')
    parser.add_argument('output',type=Path,help='New .blend file')
    parser.add_argument('--blender',default='blender',help='Blender 4.5 LTS executable')
    parser.add_argument('--lesson',type=Path,default=Path.cwd(),help='Web project with src, assets and node_modules')
    parser.add_argument('--frames',type=Path,help='Optional exported frame table, otherwise use track.js')
    parser.add_argument('--audio',type=Path,help='Defaults to assets/bell.m4a')
    parser.add_argument('--silent',action='store_true',help='Generate without audio')
    args = parser.parse_args()
    master,output = args.master.resolve(),args.output.resolve()
    if output.suffix!='.blend' or output.exists():
        parser.error('The output must be a new .blend file')
    guide = args.lesson.resolve()/'src'/'river'/'guide.js'
    sound = (args.audio or args.lesson/'assets'/'bell.m4a').resolve()
    for path in [master,guide]+([] if args.silent else [sound]):
        if not path.is_file():parser.error(f'Missing file {path}')
    output.parent.mkdir(exist_ok=True,parents=True)

    def call(*argv):
        subprocess.run(list(map(str,argv)),check=True)

    def blender(file,script,*argv):
        call(args.blender,'-b',file,'--python-exit-code','1','-P',HERE/script,'--',*argv)

    with tempfile.TemporaryDirectory(prefix='bell-') as tmp:
        folder = Path(tmp)
        frames = args.frames or folder/'frames.json'
        call('node',HERE/'sample_guide.mjs',args.frames or '-',guide,folder)
        call(sys.executable,HERE/'compress_motion.py',folder)
        # VSE stores a second path on the strip. Stage the master and track
        # together so both the strip and the packed sound have portable paths.
        base = folder/'campus.blend'
        shutil.copyfile(master,base)
        packed = folder/'assets'/('bell'+sound.suffix)
        if not args.silent:
            packed.parent.mkdir()
            shutil.copyfile(sound,packed)
        blender(base,'build_bell.py',frames,folder,output,*([] if args.silent else [packed]))
        blender(output,'verify_bell.py',frames,folder,*([] if args.silent else [sound]))


if __name__=='__main__':
    rebuild()
