"""Map local deformation samples to editable Blender relative shape keys.

Run with Python 3 and NumPy. No input pictures, external motion caches,
drivers or Python execution are needed to use the resulting .blend file.
"""
import json
from pathlib import Path
import sys
import numpy as np


def compress(folder):
    actors=json.loads((folder/'guide.json').read_text(encoding='utf-8'))
    for look in actors:
        length=len(look['timeline'])
        for part in look['parts']:
            if not part.get('deform'):continue
            fn=folder/part['id']
            samples=np.fromfile(fn.with_suffix('.motion'),'<f4').reshape(length,-1)
            assert samples.shape[1]==part['n']*3 and np.isfinite(samples).all()
            center=samples.mean(axis=0,dtype=np.float64).astype('f')
            samples-=center
            # Double-precision temporal Gram matrix. Use blocks so memory is
            # bounded by the actor data, not by all vertices squared.
            cov=np.zeros((length,length),'d')
            for i in range(0,samples.shape[1],6000):
                block=samples[:,i:i+6000].astype('d')
                cov+=block@block.T
            eig,U=np.linalg.eigh(cov)
            basis=U[:,::-1].astype('f')
            usable=int((eig>max(eig[-1]*1e-12,1e-14)).sum())
            # Compare every source coordinate against the reconstructed motion.
            # Prefer a 0.35 mm component-wise error budget to a fixed rank.
            for target in [4,8,12,16,24,32,48,64]:
                r=min(target,usable)
                coeff=basis[:,:r].copy()
                delta=coeff.T@samples
                err=float(np.max(np.abs(coeff@delta-samples)))
                if err<=.00035 or r==usable:break
            if r:
                scale=np.abs(coeff).max(axis=0)
                delta*=scale[:,None]
                coeff/=scale
            np.savez(fn.with_suffix('.npz'),center=center,delta=delta,coeff=coeff,err=err)
            print(part['id'],part['name'],'vertices',part['n'],'rank',r,
                  'max axis error (mm)',round(err*1000,4),flush=True)


if __name__=='__main__':
    compress(Path(sys.argv[1]))
