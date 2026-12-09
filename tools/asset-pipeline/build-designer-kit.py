"""Build precise integration diagrams from shipped coordinates; never used as game art."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,math,shutil,zipfile,subprocess
R=Path(__file__).resolve().parents[2];A=R/'dist/assets';D=R/'docs/anim-001';D.mkdir(exist_ok=True)
m=json.loads((A/'packs/reference/manifest.json').read_text());rig=json.loads((A/'rigs/humanoid_v1.json').read_text());font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';f=lambda n:ImageFont.truetype(font,n)
shutil.copy(A/'rigs/humanoid_v1.json',D/'humanoid_v1.json');shutil.copy(A/'packs/reference/manifest.json',D/'manifest.example.json')
# Neutral FK reference, anatomy only. Positions are canonical (parent offsets, no animation).
# Use the runtime stance, including IK-grounded feet, instead of an ungrounded zero-angle FK pose.
script="import fs from 'node:fs';import {AnimationController} from './dist/animation/controller.js';const j=p=>JSON.parse(fs.readFileSync('dist/assets/'+p));const c=new AnimationController(j('rigs/humanoid_v1.json'),j('animations/humanoid_motions_v1.json').motions,j('animations/weapon_profiles_v1.json').profiles);console.log(JSON.stringify(c.world));"
worldPose=json.loads(subprocess.check_output(['node','--input-type=module','-e',script],cwd=R));world={k:[v['x'],v['y']] for k,v in worldPose.items()}
base=Image.new('RGBA',(700,900));resources={r['anatomy']:r for r in m['parts']}
for b in sorted((b for b in rig['bones'] if b['anatomy']),key=lambda b:b['depth']):
 r=resources[b['anatomy']];im=Image.open((A/'packs/reference'/r['image']).resolve());s=r['scale'];w,h=round(im.width*s),round(im.height*s);im=im.resize((w,h),Image.Resampling.LANCZOS);x,y=world[b['id']];layer=Image.new('RGBA',base.size);layer.alpha_composite(im,(round(300+x-r['pivot'][0]*s),round(820+y-r['pivot'][1]*s)));layer=layer.rotate(-worldPose[b['id']]['angle']*180/math.pi,resample=Image.Resampling.BICUBIC,center=(300+x,820+y));base.alpha_composite(layer)
base.save(D/'humanoid_v1_template.png')
# Exact 512x512 cell sheets; grid and labels are references only and must never ship inside a game sprite.
def sheet(entries,cols,path):
 rows=math.ceil(len(entries)/cols);im=Image.new('RGBA',(cols*512,rows*512),(25,23,26,255));draw=ImageDraw.Draw(im)
 for i,r in enumerate(entries):
  x=i%cols*512;y=i//cols*512;p=Image.open((A/'packs/reference'/r['image']).resolve()).convert('RGBA');ratio=1 if p.size==(512,512) else min(1,440/p.width,430/p.height);p=p.resize((round(p.width*ratio),round(p.height*ratio)),Image.Resampling.LANCZOS);ox=x+(512-p.width)//2;oy=y if p.size==(512,512) else y+30;im.alpha_composite(p,(ox,oy));draw.rectangle((x,y,x+511,y+511),outline='#a58c6c',width=2);draw.text((x+15,y+470),r['id'],font=f(23),fill='#e8dfd3');px=ox+r['pivot'][0]*ratio;py=oy+r['pivot'][1]*ratio;draw.ellipse((px-5,py-5,px+5,py+5),fill='#ef735c')
 im.save(path)
sheet(m['parts'],3,D/'sprite_sheet_template.png');sheet(m['equipment'],4,D/'armor_sheet_template.png')
im=Image.new('RGBA',(1100,900),(25,23,26,255));im.alpha_composite(base,(100,0));draw=ImageDraw.Draw(im)
for i,(name,s) in enumerate(rig['sockets'].items()):
 x,y=world[s['bone']];x+=s['position'][0]+400;y+=s['position'][1]+820;draw.ellipse((x-5,y-5,x+5,y+5),outline='#f19a7b',width=2);labelY=50+i*90;draw.line((x,y,790,labelY+16),fill='#bf8f6e',width=1);draw.text((800,labelY),name,font=f(18),fill='#f0ded0');draw.text((800,labelY+24),s['bone']+' '+str(s['position']),font=f(12),fill='#b9b2b0')
draw.line((60,820,760,820),fill='#bcb2a0');draw.text((40,835),'Ground y=0 | +X right | +Y down | canonical height 768 px',font=f(16),fill='#ddd1c0');im.save(D/'sockets_reference.png')
# Self-contained example keeps the manifest's relative paths intact.
kit=R/'build/anim-001-designer-kit';shutil.rmtree(kit,ignore_errors=True);kit.mkdir(parents=True)
for p in D.iterdir():
 if p.is_file():shutil.copy(p,kit/p.name)
for p in (A/'rigs').glob('*.json'):
 target=kit/'example/assets/rigs'/p.name;target.parent.mkdir(parents=True,exist_ok=True);shutil.copy(p,target)
for group in ['parts','equipment','mutationResources','effects']:
 for r in m.get(group,[]):
  source=(A/'packs/reference'/r['image']).resolve();relative=source.relative_to(A);target=kit/'example/assets'/relative;target.parent.mkdir(parents=True,exist_ok=True);shutil.copy(source,target)
for name in ['manifest.json','manifest.runtime.json','atlas.png','diagnostics.json']:
 source=A/'packs/reference'/name;target=kit/'example/assets/packs/reference'/name;target.parent.mkdir(parents=True,exist_ok=True);shutil.copy(source,target)
for p in (R/'tools/asset-pipeline').glob('*.py'):
 target=kit/'tools/asset-pipeline'/p.name;target.parent.mkdir(parents=True,exist_ok=True);shutil.copy(p,target)
# Include the actual integration code for the next programmer/designer conversation.
for pattern in ['dist/animation/*.js','dist/folmer-rig.js','dist/rig-lab.js','dist/rig-lab.html','dist/game.js','tests/animation.test.mjs','tests/asset-pipeline.test.py']:
 for source in R.glob(pattern):
  target=kit/'runtime'/source.relative_to(R);target.parent.mkdir(parents=True,exist_ok=True);shutil.copy(source,target)
public=R/'dist/anim-001';shutil.rmtree(public,ignore_errors=True);shutil.copytree(D,public)
# CLI is also executable in a detached kit: its canonical validation rig lives at dist/assets/rigs.
target=kit/'dist/assets/rigs';target.mkdir(parents=True,exist_ok=True);shutil.copy(A/'rigs/humanoid_v1.json',target/'humanoid_v1.json')
with zipfile.ZipFile(R/'dist/anim-001-designer-kit.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in kit.rglob('*'):
  if p.is_file():z.write(p,p.relative_to(kit))
print('Designer kit built')
