from fetch_ph_models import task,concurrent,json,ROOT
assets={'atelier':'mid_century_lounge_chair','botanic':'potted_plant_04','loft':'sofa_03'}
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as ex:
 for entry in ex.map(task,[(k,(v,'relative')) for k,v in assets.items()]):
  if entry:(ROOT/'public/models'/(entry['local']+'.json')).write_text(json.dumps(entry,indent=2))
