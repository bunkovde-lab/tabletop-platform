"""Pixel-level attachment regression against actual alpha, using runtime bone transforms."""
from pathlib import Path
import argparse
import subprocess
import json
import math
from PIL import Image

R=Path(__file__).resolve().parents[2]
A=R/'dist/assets'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--manifest', type=Path, default=A/'packs/reference/manifest.json')
args = parser.parse_args()
m = json.loads(args.manifest.read_text())
rig = json.loads((A/'rigs/humanoid_v1.json').read_text())
bones = {bone['id']: bone for bone in rig['bones']}
shared = {part['anatomy']: part for part in m['parts'] if 'bone' not in part}
far = {part['bone']: part for part in m['parts'] if 'bone' in part}
sheet = Image.open(args.manifest.parent / m['sheet']['image']) if m.get('sheet') else None
alpha = {}

for part in m['parts']:
 if part.get('image'):
  with Image.open(args.manifest.parent / part['image']) as image:
   alpha[part['id']] = image.getchannel('A')
 elif 'cell' in part:
  col, row = part['cell']
  w, h = sheet.width / m['sheet']['columns'], sheet.height / m['sheet']['rows']
  box = (round(col*w), round(row*h), round((col+1)*w), round((row+1)*h))
  alpha[part['id']] = sheet.crop(box).getchannel('A')
 else:
  x, y, w, h = part['rect']
  alpha[part['id']] = sheet.crop((x,y,x+w,y+h)).getchannel('A')

def skin(bone):
 return far.get(bone['id']) or shared[bone['anatomy']]

script="""import fs from 'node:fs';import {AnimationController} from './dist/animation/controller.js';const j=p=>JSON.parse(fs.readFileSync('dist/assets/'+p));const rig=j('rigs/humanoid_v1.json'),m=j('animations/humanoid_motions_v1.json').motions,profiles=j('animations/weapon_profiles_v1.json').profiles,poses=[];for(const id of Object.keys(m))for(const t of [0,.16,.32,.48,.6,.8,1]){const c=new AnimationController(rig,m,profiles,id==='unarmed'?'unarmed':'sword');c.setShoulderLift(Number(process.argv[1]));for(let n=0;n<20;n++)c.update({animOverride:id,animPhase:t},1/60);poses.push({id,t,world:c.world});}console.log(JSON.stringify(poses));"""
poses=json.loads(subprocess.check_output(['node','--input-type=module','-e',script,str(m.get('shoulderLift',0))],cwd=R));failures=[];count=0

def opacity(bone,w,x,y):
 r=skin(bone);s=r['scale']
 if bone['length'] and r.get('distal'):s=bone['length']/math.dist(r['proximal'],r['distal'])
 offset_x, offset_y = r.get('offset', [0,0])
 c, ss = math.cos(w['angle']), math.sin(w['angle'])
 dx, dy = x-w['x'], y-w['y']
 u, v = (dx*c+dy*ss-offset_x)/s, (-dx*ss+dy*c-offset_y)/s
 angle = r.get('angle', 0)
 c, ss = math.cos(angle), math.sin(angle)
 u,v = round(u*c+v*ss+r['pivot'][0]), round(-u*ss+v*c+r['pivot'][1])
 im=alpha[r['id']]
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
# Both hands must contain the rig's grip socket. For these neutral poses the
# foot rotation is zero, so the bottom of the opaque sole should meet ground.
attachments = {}
for side in ('r', 'l'):
 hand = skin(bones['hand_'+side])
 foot = skin(bones['foot_'+side])
 grip = rig['sockets']['weapon_'+side]['position']
 pivot_x, pivot_y = hand['pivot']
 grip_pixel = (round(pivot_x + grip[0] / hand['scale']), round(pivot_y + grip[1] / hand['scale']))
 grip_alpha = alpha[hand['id']].getpixel(grip_pixel)
 opaque = alpha[foot['id']].point(lambda a: 255 if a > 80 else 0).getbbox()
 sole_error = abs(rig['ankleY'] + (opaque[3] - foot['pivot'][1]) * foot['scale'])
 attachments[side] = {'gripAlpha':grip_alpha, 'soleErrorPx':round(sole_error, 3)}
 if grip_alpha <= 80 or sole_error > 2:
  failures.append(('grip/sole',side,attachments[side]))

report={'ok':not failures,'jointSamples':count,'poses':len(poses),'attachments':attachments,'failures':failures}
print(json.dumps(report,ensure_ascii=False))
if failures:raise SystemExit(1)
