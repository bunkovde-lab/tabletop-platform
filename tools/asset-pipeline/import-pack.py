#!/usr/bin/env python3
"""Folmer ANIM-001 importer: validate, slice, trim with pivot preservation, atlas, catalog, report."""
from pathlib import Path
from PIL import Image
import json, argparse, re, sys, shutil, math
P=Path(__file__).resolve().parents[2]; AS=P/'dist/assets'
BASE_ANATOMY = {'head', 'torso', 'pelvis', 'upper_arm', 'forearm', 'hand', 'thigh', 'shin', 'foot'}
FAR_ANATOMY = {
 'arm_r_upper': 'upper_arm', 'arm_r_lower': 'forearm', 'hand_r': 'hand',
 'leg_r_upper': 'thigh', 'leg_r_lower': 'shin', 'foot_r': 'foot',
}


def validate_layout(manifest, bones):
 layout = manifest.get('anatomyLayout', 'shared')
 parts = manifest.get('parts', [])
 if layout not in ('shared', 'split'):
  raise ValueError('Unknown anatomyLayout')
 if layout == 'shared':
  if any('bone' in part for part in parts):
   raise ValueError('Bone-specific parts require anatomyLayout: split')
  if manifest.get('kind', 'body') == 'body' and not BASE_ANATOMY.issubset({r.get('anatomy') for r in parts}):
   raise ValueError('Nine base anatomy types are required')
  return
 shared = [part.get('anatomy') for part in parts if 'bone' not in part]
 far = {part['bone']: part for part in parts if 'bone' in part}
 if (manifest.get('kind', 'body') != 'body' or len(parts) != 15 or len(shared) != 9
     or set(shared) != BASE_ANATOMY or set(far) != set(FAR_ANATOMY)):
  raise ValueError('Split anatomy requires nine base parts and six unique far bones')
 for skeleton_id, anatomy in FAR_ANATOMY.items():
  part, bone = far[skeleton_id], bones[skeleton_id]
  if part.get('anatomy') != anatomy or part.get('sourceSize') != [512, 512]:
   raise ValueError('Wrong anatomy or sourceSize for ' + skeleton_id)
  if bone['length'] and (
      not part.get('distal') or not part.get('proximal') or part.get('pivot') != part['proximal']
      or not math.isclose(part.get('scale', 0) * math.dist(part['proximal'], part['distal']),
                          bone['length'], abs_tol=0.01)):
   raise ValueError('Joint distance or scale does not match ' + skeleton_id)

def run(args):
 manifest_path=Path(args.input).resolve();m=json.loads(manifest_path.read_text());root=Path(args.root).resolve() if args.root else manifest_path.parent;warnings=[]
 def inside(name):
  p=(manifest_path.parent/name).resolve()
  if not p.is_relative_to(root):raise ValueError('Image path escapes source root: '+name)
  if not p.is_file():raise ValueError('Missing file: '+str(p))
  return p
 if m.get('standard')!='FOLMER_HUMANOID_V1' or m.get('version')!=1:raise ValueError('Unsupported standard/version')
 if not re.fullmatch(r'[a-z0-9][a-z0-9_-]{1,63}',m.get('id','')):raise ValueError('Invalid pack ID')
 entries=m.get('parts',[])+m.get('equipment',[])+m.get('mutationResources',[])+m.get('effects',[])
 if not entries:raise ValueError('Empty pack')
 rig=json.loads((AS/'rigs/humanoid_v1.json').read_text());bones={b['id']:b for b in rig['bones']}
 resources={r.get('id'):r for r in entries}
 for r in entries:
  if any(s not in rig['slots'] for s in r.get('slots',[])):raise ValueError('Unknown equipment slot: '+str(r.get('id')))
  for field in ['proximal','distal']:
   v=r.get(field)
   if v is not None and (not isinstance(v,list) or len(v)!=2 or not all(isinstance(n,(int,float)) and math.isfinite(n) for n in v)):raise ValueError('Invalid joint '+str(r.get('id')))
  if r.get('proximal') and r.get('distal') and r['proximal']==r['distal']:raise ValueError('Zero-length sprite joints')
 for mutation in m.get('mutations',[]):
  for bone,id in mutation.get('replacements',{}).items():
   if bone not in bones or id not in resources or bones[bone]['anatomy']!=resources[id].get('anatomy') or resources[id].get('bone',bone)!=bone:raise ValueError('Incompatible mutation: '+bone)
  for bone,o in mutation.get('boneOverrides',{}).items():
   if bone not in bones or 'length' in o and (not isinstance(o['length'],(int,float)) or not math.isfinite(o['length']) or not 0<o['length']<=500):raise ValueError('Invalid mutation geometry: '+bone)
 ids=[r.get('id') for r in entries]
 if len(ids)!=len(set(ids)) or any(not re.fullmatch(r'[a-z0-9][a-z0-9_-]*',x or '') for x in ids):raise ValueError('Duplicate/invalid resource IDs')
 validate_layout(m, bones)
 lift = m.get('shoulderLift', 0)
 if type(lift) not in (int, float) or not math.isfinite(lift) or abs(lift) > 24:
  raise ValueError('Invalid shoulderLift')
 for item in m.get('equipment', []):
  if 'upright' in item and (type(item['upright']) is not bool or 'shield' not in item.get('slots', [])):
   raise ValueError('Only shields can use upright equipment: ' + item['id'])
  if 'coversAnatomy' in item and type(item['coversAnatomy']) is not bool:
   raise ValueError('Invalid coversAnatomy: ' + item['id'])
 equipment = {part['id']: part for part in m.get('equipment', [])}
 for slot, resource in m.get('starterEquipment', {}).items():
  if slot not in equipment.get(resource, {}).get('slots', []):
   raise ValueError('Invalid starter equipment slot: ' + slot)
 if len(entries)>30 and not m.get('imageBudgetJustification'):raise ValueError('More than 30 sprites requires imageBudgetJustification')
 output=Path(args.output).resolve() if args.output else AS/'packs'/m['id'];output.mkdir(parents=True,exist_ok=True)
 sheet=m.get('sheet');sheetImage=Image.open(inside(sheet['image'])) if sheet else None
 if sheetImage and (sheetImage.format != 'PNG' or sheetImage.mode != 'RGBA'):
  raise ValueError('Sheet must be PNG RGBA')
 if m.get('anatomyLayout') == 'split' and sheetImage and (
     sheetImage.size != (2048, 2048) or sheet['columns'] != 4 or sheet['rows'] != 4):
  raise ValueError('Split sheet must use a 4×4 grid of 512px cells')
 items=[]
 for r in entries:
  if r.get('image'):im=Image.open(inside(r['image']))
  elif sheetImage is not None:
   if 'cell' in r:
    col,row=r['cell'];cols,rows=sheet['columns'],sheet['rows']
    if not all(type(v) is int for v in (col,row,cols,rows)) or not (0<=col<cols and 0<=row<rows):
     raise ValueError('Invalid sheet cell: '+r['id'])
    w=sheetImage.width/cols;h=sheetImage.height/rows;rect=[round(col*w),round(row*h),round((col+1)*w),round((row+1)*h)]
   else:
    x,y,w,h=r['rect'];rect=[x,y,x+w,y+h]
   if min(rect)<0 or rect[2]>sheetImage.width or rect[3]>sheetImage.height:raise ValueError('Slice out of sheet: '+r['id'])
   im=sheetImage.crop(rect)
  else:raise ValueError('No image or sheet coordinates: '+r['id'])
  if im.mode!='RGBA':raise ValueError('PNG RGBA required: '+r['id'])
  alpha=im.getchannel('A');low,high=alpha.getextrema()
  if high==0:raise ValueError('Empty sprite: '+r['id'])
  if low==255 and not r.get('allowOpaque',False):raise ValueError('No transparent background: '+r['id'])
  if r.get('sourceSize') and r['sourceSize']!=list(im.size):raise ValueError('sourceSize mismatch: '+r['id'])
  for field in ['pivot','offset']:
   values=r.get(field,[0,0] if field=='offset' else None)
   if not isinstance(values,list) or len(values)!=2 or not all(isinstance(v,(int,float)) and abs(v)<100000 for v in values):raise ValueError('Invalid '+field+': '+r['id'])
  if not isinstance(r.get('scale'),(int,float)) or not math.isfinite(r['scale']) or r['scale']<=0:raise ValueError('Invalid scale: '+r['id'])
  b=alpha.getbbox();crop=im.crop(b);items.append((r,im.size,b,crop))
 # Shelf packing with 2px extrusion and 2px transparent gutter per side.
 page=Image.new('RGBA',(2048,2048));frames={};x=y=rowH=4
 for r,size,b,im in sorted(items,key=lambda q:-q[3].height):
  w,h=im.size
  if x+w+4>2048:x=4;y+=rowH+8;rowH=0
  if y+h+4>2048:raise ValueError('Atlas exceeds 2048px. Split pack into smaller packs.')
  page.alpha_composite(im,(x,y))
  for t in (1,2):
   page.paste(im.crop((0,0,1,h)).resize((1,h)),(x-t,y));page.paste(im.crop((w-1,0,w,h)),(x+w-1+t,y));page.paste(im.crop((0,0,w,1)),(x,y-t));page.paste(im.crop((0,h-1,w,h)),(x,y+h-1+t))
  frames[r['id']]={'rect':[x,y,w,h],'trim':[b[0],b[1]],'sourceSize':list(size)};x+=w+8;rowH=max(rowH,h)
 height=min(2048,y+rowH+4);page=page.crop((0,0,2048,height));page.save(output/'atlas.png',optimize=True)
 runtime=json.loads(json.dumps(m));runtime['atlas']='atlas.png';runtime['frames']=frames;runtime['resourceCount']=len(entries)
 (output/'manifest.runtime.json').write_text(json.dumps(runtime,indent=2));report={'ok':True,'id':m['id'],'standard':m['standard'],'resourceCount':len(entries),'uniqueBaseSprites':len(m.get('parts',[])),'atlasSize':[2048,height],'trimPreservesPivots':True,'warnings':warnings};(output/'diagnostics.json').write_text(json.dumps(report,indent=2))
 if args.register:
  if not output.is_relative_to(P/'dist'):raise ValueError('Registered pack must be inside dist')
  cat=AS/'packs/catalog.json';catalog=json.loads(cat.read_text()) if cat.exists() else {'version':1,'defaultPack':m['id'],'packs':[]};url=output.relative_to(AS).as_posix()+'/manifest.runtime.json';catalog['packs']=[e for e in catalog['packs'] if e['id']!=m['id']]+[{'id':m['id'],'url':url}];cat.write_text(json.dumps(catalog,indent=2))
 print(json.dumps(report));return report
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--input',required=True);p.add_argument('--root');p.add_argument('--output');p.add_argument('--register',action='store_true');args=p.parse_args()
 try:run(args)
 except Exception as e:
  print(json.dumps({'ok':False,'error':str(e)}),file=sys.stderr);sys.exit(1)
