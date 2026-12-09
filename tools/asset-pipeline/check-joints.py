"""Pixel-level attachment regression against actual alpha, using runtime bone transforms."""
from pathlib import Path
import subprocess,json,math
from PIL import Image
R=Path(__file__).resolve().parents[2];A=R/'dist/assets';m=json.loads((A/'packs/reference/manifest.json').read_text());rig=json.loads((A/'rigs/humanoid_v1.json').read_text());by={r['anatomy']:r for r in m['parts']};bones={b['id']:b for b in rig['bones']};alpha={r['id']:Image.open((A/'packs/reference'/r['image']).resolve()).getchannel('A') for r in m['parts']}
script="""import fs from 'node:fs';import {AnimationController} from './dist/animation/controller.js';const j=p=>JSON.parse(fs.readFileSync('dist/assets/'+p));const rig=j('rigs/humanoid_v1.json'),m=j('animations/humanoid_motions_v1.json').motions,profiles=j('animations/weapon_profiles_v1.json').profiles,poses=[];for(const id of Object.keys(m))for(const t of [0,.16,.32,.48,.6,.8,1]){const c=new AnimationController(rig,m,profiles,id==='unarmed'?'unarmed':'sword');for(let n=0;n<20;n++)c.update({animOverride:id,animPhase:t},1/60);poses.push({id,t,world:c.world});}console.log(JSON.stringify(poses));"""
poses=json.loads(subprocess.check_output(['node','--input-type=module','-e',script],cwd=R));failures=[];count=0

def opacity(bone,w,x,y):
 r=by[bone['anatomy']];s=r['scale'];
 if bone['length'] and r.get('distal'):s=bone['length']/math.dist(r['proximal'],r['distal'])
 dx=x-w['x'];dy=y-w['y'];c=math.cos(w['angle']);ss=math.sin(w['angle']);u=round((dx*c+dy*ss)/s+r['pivot'][0]);v=round((-dx*ss+dy*c)/s+r['pivot'][1]);im=alpha[r['id']]
 return im.getpixel((u,v)) if 0<=u<im.width and 0<=v<im.height else 0
for p in poses:
 for b in rig['bones']:
  parent=bones.get(b['parent']);
  if not b['anatomy'] or not parent or not parent['anatomy']:continue
  w=p['world'][b['id']];pw=p['world'][parent['id']];overlap=0;cx=w['x'];cy=w['y']
  if b['id']=='torso':cx=pw['x'];cy=pw['y']-6  # waist seam; the spine pivot is inside the abdomen, above the pelvis image
  for dx in range(-10,11,2):
   for dy in range(-10,11,2):
    if dx*dx+dy*dy>100:continue
    x=cx+dx;y=cy+dy
    if opacity(b,w,x,y)>80 and opacity(parent,pw,x,y)>80:overlap+=1
  count+=1
  if overlap<8:failures.append((p['id'],p['t'],b['id'],overlap))
report={'ok':not failures,'jointSamples':count,'poses':len(poses),'failures':failures};print(json.dumps(report,ensure_ascii=False));
if failures:raise SystemExit(1)
