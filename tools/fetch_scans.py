"""Fetch and optimize CC0 Poly Haven scans for District Design (no paid assets).
Official file metadata is queried at api.polyhaven.com; MD5 checked before conversion.
Run: python tools/fetch_scans.py (Pillow + NumPy).
"""
from pathlib import Path
from urllib.request import Request,urlopen
import hashlib,json,concurrent.futures,re,gzip,struct
from io import BytesIO
from PIL import Image
import numpy as np
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'public'/'scans';OUT.mkdir(parents=True,exist_ok=True)
CACHE=Path('/tmp/district-design-cc0');CACHE.mkdir(exist_ok=True)
USER_AGENT='DistrictDesign/0.4 (free open-source CC0 assets)'
def get(url):
    return urlopen(Request(url,headers={'User-Agent':USER_AGENT}),timeout=60).read()
def metadata(asset):
    return json.loads(get('https://api.polyhaven.com/files/'+asset))
def fetch(entry):
    path=CACHE/(entry['md5']+'-'+entry['url'].split('/')[-1])
    if path.exists() and hashlib.md5(path.read_bytes()).hexdigest()==entry['md5']:return path.read_bytes()
    data=get(entry['url'])
    if hashlib.md5(data).hexdigest()!=entry['md5']:raise ValueError('Integrity check failed: '+entry['url'])
    path.write_bytes(data);return data
# Scans are neutralized for user paint and upholstery presets, preserving grain and variation.
# Floor retains photographed grain and seams, with neutralized tonal values for finishing colors.
SETS={
    'linen':('rough_linen',768,.88,.39),
    'leather':('brown_leather',768,.86,.56),
    'wool':('poly_wool_herringbone',1024,.845,1.65),
    'knit':('wool_boucle',768,.87,.60),
    'wood':('natural_walnut_veneer',1024,.88,.78),
    'floor':('wood_floor',1024,.83,.92),
    'plaster':('white_plaster_02',768,.96,.16),
    'stone':('marble_01',768,.94,.35),
}
def neutral(data,target,variation,size):
    im=Image.open(BytesIO(data)).convert('RGB').resize((size,size),Image.Resampling.LANCZOS)
    v=np.asarray(im,dtype=np.float32)/255
    # Compute neutral luminance and normalize diffuse contrast around a useful tint datum.
    l=v@np.array([.2126,.7152,.0722],np.float32)
    l=np.clip(target+variation*(l-np.median(l)),.30,1)
    return Image.fromarray(np.uint8(l*255),'L').convert('RGB')
def save_image(im,path,quality=88):
    im.save(path,'WEBP',quality=quality,method=5)
def process(kind,profile):
    asset,size,target,variation=profile;data=metadata(asset)
    keys={k.lower():k for k in data}
    results=[]
    for name,possible in [('base',['diffuse','diff']),('normal',['nor_gl']),('rough',['rough','roughness'])]:
        key=next((keys[p] for p in possible if p in keys),None)
        if key is None:raise ValueError((asset,name,list(data)))
        entry=data[key]['1k']['jpg'];raw=fetch(entry);results.append({'map':name,'url':entry['url'],'md5':entry['md5']})
        if name=='base':im=neutral(raw,target,variation,size)
        elif name=='rough':im=Image.open(BytesIO(raw)).convert('L').resize((512,512),Image.Resampling.LANCZOS).convert('RGB')
        else:im=Image.open(BytesIO(raw)).convert('RGB').resize((size,size),Image.Resampling.LANCZOS)
        save_image(im,OUT/(kind+'-'+name+'.webp'),92 if name=='normal' else 88)
    print('SCAN',kind,asset,flush=True)
    return {'id':asset,'local':kind,'source':'https://polyhaven.com/a/'+asset,'license':'CC0-1.0','maps':results}
def main():
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as executor:
        scans=list(executor.map(lambda p:process(*p),SETS.items()))
    (OUT/'provenance.json').write_text(json.dumps(scans,indent=2)+'\n')
if __name__=='__main__':main()
