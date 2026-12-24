"""Fetch CC0 photographs; rescale linear HDR without clipping via Blender."""
from fetch_scans import metadata,fetch,OUT,CACHE
from PIL import Image
from io import BytesIO
import subprocess,tempfile,json
asset='homecoming_center_rooftop';studio='brown_photostudio_04'
entry=metadata(asset)['tonemapped'];raw=fetch(entry)
photo=Image.open(BytesIO(raw)).convert('RGB');photo.thumbnail((2560,1280),Image.Resampling.LANCZOS)
photo.save(OUT/'city-panorama.jpg','JPEG',quality=90,optimize=True)
hdr=metadata(studio)['hdri']['1k']['hdr']
with tempfile.TemporaryDirectory() as tmp:
 from pathlib import Path
 file=Path(tmp)/'light.hdr';file.write_bytes(fetch(hdr))
 script=Path(tmp)/'scale.py'
 script.write_text(f"import bpy\ni=bpy.data.images.load({str(file)!r})\ni.scale(512,256)\ni.file_format='HDR'\ni.filepath_raw={str(OUT/'studio-light.hdr')!r}\ni.save()\n")
 subprocess.run(['blender','-b','-t','2','-P',str(script)],check=True)
(OUT/'environment-provenance.json').write_text(json.dumps([
 {'id':asset,'local':'city-panorama.jpg','source':'https://polyhaven.com/a/'+asset,'license':'CC0-1.0','original':entry},
 {'id':studio,'local':'studio-light.hdr','source':'https://polyhaven.com/a/'+studio,'license':'CC0-1.0','original':hdr}
],indent=2)+'\n')
