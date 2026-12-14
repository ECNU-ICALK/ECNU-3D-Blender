"""Fit editable Blender relative shape keys to the original anonymous extras.
One small SVD per material part keeps the source .blend portable and seekable.
"""
from pathlib import Path
import numpy as np
import os,json
root=Path(__file__).resolve().parents[1]
d=Path(os.getenv("STAGES",root/"build/geometry"))/"motion"
def process(f):
 meta=json.loads(f.read_text())
 name=f.stem
 let=len(meta['frames'])
 poses=np.memmap(d/(name+'.delta'),dtype='<f4',mode='r',shape=(let,meta['size']))
 keys=0;total=0.;err=0.;maxerr=0.
 with (d/(name+'.keys')).open('wb') as out:
    for c in meta['chunks']:
        n=c['n']*3;q=c['offset']
        block=poses[:,q:q+n].copy()
        if not np.isfinite(block).all():raise RuntimeError(c['key'])
        if np.max(np.abs(block))<.00004:continue
        # Approximate left singular vectors from evenly distributed columns.
        sub=block[:,np.random.default_rng(1946).choice(n,min(n,1556),replace=False)].astype(np.float64)
        w,U=np.linalg.eigh(sub@sub.T)
        r=min(12,max(2,int(np.count_nonzero(w>max(w[-1]*.00000009,1.e-11)))))
        A=U[:,-r:].astype(np.float32);B=A.T@block
        s=np.maximum(np.max(np.abs(A),axis=0),1e-7)
        R=block-A@B
        err+=np.sum(R*R);total+=R.size;maxerr=max(maxerr,float(np.abs(R).max()))
        c['keys']=r;c['start']=out.tell()
        (B*s[:,None]).astype('<f4').tofile(out)
        (A/s).T.astype('<f4').tofile(out)
        keys+=r
 print(name,'parts',len(meta['chunks']),'modes',keys,'RMS mm',round(1000*np.sqrt(err/total),4),'max',round(1000*maxerr,3),flush=True)
 (d/(name+'.rig')).write_text(json.dumps(meta,ensure_ascii=False))
for f in sorted(d.glob('*.json')):process(f)
