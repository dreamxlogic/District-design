"""Download/pack CC0 Poly Haven glTF meshes into self-contained, optimized GLBs.
Preserve authored UVs, PBR normal/roughness/AO, scale and material names.
"""
from fetch_scans import metadata,fetch,neutral,ROOT,OUT
from pathlib import Path
from PIL import Image
from io import BytesIO
import concurrent.futures,json,gzip,struct,re
MODELS={
 'linden_scan':('modern_arm_chair_01','leather'),
 'caspian':('modern_coffee_table_01','relative'),
 'ceramic':('ceramic_vase_01','relative'),
 'havenplant':('potted_plant_02','relative'),
}
def build(local,asset,mode):
    model=metadata(asset)['gltf']['1k']['gltf']
    g=json.loads(fetch(model));deps=model['include']
    # glTF material texture roles (texture map source URI) determine neutralization.
    tint_sources=set()
    for m in g.get('materials',[]):
        name=m.get('name','').lower()
        is_leather=('pillow' in name or 'leather' in name or 'cushion' in name or 'upholstery' in name)
        if mode=='leather' and is_leather:
            m['name']='scan_tint_leather'
            p=m.setdefault('pbrMetallicRoughness',{})
            p['baseColorFactor']=[1,1,1,1]
            if 'baseColorTexture' in p:
                t=g['textures'][p['baseColorTexture']['index']];tint_sources.add(t['source'])
        elif mode=='relative':
            m['name']='scan_relative_'+m.get('name','surface')
        else:m['name']='scan_fixed_'+m.get('name','surface')
    binary=bytearray()
    offsets=[]
    for b in g['buffers']:
        while len(binary)%4:binary.append(0)
        offsets.append(len(binary));binary.extend(fetch(deps[b['uri']]))
    for bv in g['bufferViews']:
        bv['byteOffset']=offsets[bv.get('buffer',0)]+bv.get('byteOffset',0);bv['buffer']=0
    for i,im in enumerate(g['images']):
        uri=im.pop('uri')
        raw=fetch(deps[uri])
        src=Image.open(BytesIO(raw)); alpha=src.mode=='RGBA' or 'transparency' in src.info
        if i in tint_sources:src=neutral(raw,.88,.62,768)
        else:
            src=src.convert('RGBA' if alpha else 'RGB')
            src.thumbnail((768,768),Image.Resampling.LANCZOS)
        out=BytesIO()
        if alpha:
            src.save(out,'PNG',optimize=True);mime='image/png'
        else:
            src.save(out,'JPEG',quality=87 if 'nor_gl' in uri.lower() else 84,optimize=True,subsampling=0);mime='image/jpeg'
        content=out.getvalue()
        while len(binary)%4:binary.append(0)
        idx=len(g['bufferViews']);g['bufferViews'].append({'buffer':0,'byteOffset':len(binary),'byteLength':len(content)})
        im['bufferView']=idx;im['mimeType']=mime;binary.extend(content)
    while len(binary)%4:binary.append(0)
    g['buffers']=[{'byteLength':len(binary)}]
    # Keep local docs and official attribution in provenance.
    g.setdefault('asset',{})['copyright']='CC0-1.0 Poly Haven: '+asset
    payload=json.dumps(g,separators=(',',':')).encode('utf-8')
    while len(payload)%4:payload+=b' '
    glb=struct.pack('<III',0x46546c67,2,12+8+len(payload)+8+len(binary))+struct.pack('<II',len(payload),0x4E4F534A)+payload+struct.pack('<II',len(binary),0x004E4942)+binary
    dest=ROOT/'public'/'models'/(local+'.glb.gz')
    packed=gzip.compress(glb,compresslevel=8,mtime=0)
    if local=='havenplant':
        for i in range(0,len(packed),850000):Path(str(dest)+'.part'+str(i//850000)).write_bytes(packed[i:i+850000])
    else:dest.write_bytes(packed)
    print('MODEL',local,asset,len(glb),len(packed),'materials',[m.get('name') for m in g['materials']],flush=True)
    return {'id':asset,'local':local,'source':'https://polyhaven.com/a/'+asset,'license':'CC0-1.0','parts':[{**v,'path':k} for k,v in deps.items()]}
def task(p):
    local,(asset,mode)=p
    try:return build(local,asset,mode)
    except Exception as e:print('FAILED',local,repr(e),flush=True);return None
if __name__=='__main__':
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
        results=list(ex.map(task,MODELS.items()))
    (OUT/'models-provenance.json').write_text(json.dumps([x for x in results if x],indent=2)+'\n')
