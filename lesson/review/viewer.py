from pathlib import Path
import json,base64,os
panels=json.loads(Path('panels.json').read_text())
shots=[{i:base64.b64encode((Path(v)/(i+'.jpg')).read_bytes()).decode()for i in {r[10] if v=='before' and len(r)>10 else r[1] for r in panels}}for v in ['before','last']]
s=Path('proof.template').read_text().replace('PANELS_DATA',json.dumps(panels,ensure_ascii=False)).replace('SHOTS_DATA',json.dumps(shots,separators=(',',':')))
o=Path(os.environ['OUT']);(o/'精修前后对照.html').write_text(s)
