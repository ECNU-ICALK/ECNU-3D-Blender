# SPDX-License-Identifier: MIT
"""Check a full set of uncaptioned stills, using Pillow's JPEG decoder."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageStat,ImageChops
import sys
root=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parent.parent/'campus'
names='bridge oldhall leave return46 found welcome class55 lesson61 build72 dance defense lib89 gate94 boat gate walk air back today reunion90 approach invite posed'.split()
def verify(name):
    folder=root/name
    frames=list(sorted(folder.glob('*.jpg')))
    assert [p.name for p in frames]==[f'{i:05d}.jpg' for i in range(192)],name
    old=None
    peak=(0,0)
    size=0
    for n,path in enumerate(frames):
        size+=path.stat().st_size
        with Image.open(path) as image:
            assert image.size==(1920,1080),path
            image.draft('L',(224,126))
            gray=image.convert('L').resize((96,54),Image.Resampling.BILINEAR).crop((0,4,96,49))
            stats=ImageStat.Stat(gray)
            assert 15<stats.mean[0]<245 and stats.stddev[0]>6,path
        if old is not None:
            avg=ImageStat.Stat(ImageChops.difference(gray,old)).mean[0]
            peak=max(peak,(avg,n))
        old=gray
    print(f'{name:10} 192 frames, maximum change {peak[0]:.1f} / 255 at frame {peak[1]}',flush=True)
    assert peak[0]<30,name
    return size
if __name__=='__main__':
    with ThreadPoolExecutor(max_workers=4) as pool:
        size=sum(pool.map(verify,names))
    print(f'OK {len(names)} shots, {192*len(names)} JPEGs, {size:,} bytes')
