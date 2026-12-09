from pathlib import Path
import json,shutil
from PIL import Image
R=Path(__file__).resolve().parents[2];D=R/'dist'; A=D/'assets';gen=R.parent.parent/'generated_images';src=R/'art/anim-001/anatomy-source-v2.png'
(A/'characters/bodies/reference').mkdir(parents=True,exist_ok=True);(R/'art/anim-001').mkdir(parents=True,exist_ok=True);
parts=['head','torso','pelvis','upper_arm','forearm','hand','thigh','shin','foot'];im=Image.open(src).convert('RGBA');resources=[]
# Each source is an untrimmed 512-square canonical cell. Pixels outside the part remain transparent.
for i,n in enumerate(parts):
 box=(round(i%3*im.width/3),round(i//3*im.height/3),round((i%3+1)*im.width/3),round((i//3+1)*im.height/3));p=im.crop(box);b=p.getchannel('A').point(lambda a:255 if a>35 else 0).getbbox();p=p.crop(b)
 if n=='torso':
  p=Image.open(R/'art/anim-001/torso-neck-blend.png').convert('RGBA');p=p.crop(p.getchannel('A').point(lambda a:255 if a>35 else 0).getbbox())
 if n in ['upper_arm','forearm','thigh','shin']:
  p=p.resize((round(p.width*404/p.height),404),Image.Resampling.LANCZOS);x=(512-p.width)//2;y=24;prox=[256,80];dist=[256,386];pivot=prox;scale={'upper_arm':142/306,'forearm':126/306,'thigh':186/306,'shin':182/306}[n]
 elif n=='hand':p.thumbnail((160,220));x=(512-p.width)//2;y=30;prox=[256,65];dist=[256,210];pivot=prox;scale=.25
 elif n=='foot':p.thumbnail((340,190));x=94;y=180;prox=[146,222];dist=[390,315];pivot=prox;scale=.27
 elif n=='head':p=p.resize((round(p.width*340/p.height),340),Image.Resampling.LANCZOS);x=(512-p.width)//2;y=40;prox=[216,340];dist=None;pivot=prox;scale=.46
 elif n=='torso':p=p.resize((252,448),Image.Resampling.LANCZOS);x=(512-p.width)//2;y=34;prox=[256,380];dist=None;pivot=prox;scale=.64
 else:p.thumbnail((310,240));x=(512-p.width)//2;y=140;prox=[256,174];dist=None;pivot=prox;scale=.4
 canvas=Image.new('RGBA',(512,512));canvas.alpha_composite(p,(x,y));canvas.save(A/'characters/bodies/reference'/f'{n}.png')
 resources.append({'id':n,'anatomy':n,'image':f'../../characters/bodies/reference/{n}.png','sourceSize':[512,512],'pivot':pivot,'proximal':prox,'distal':dist,'scale':scale,'offset':[0,0],'angle':0,'depth':0,'sockets':{},'pack':'folmer-reference-v1','standard':'FOLMER_HUMANOID_V1'})
bones=[{'id':'root','parent':None,'position':[0,0],'length':0,'limits':[-3.14,3.14],'anatomy':None,'depth':0},
 {'id':'pelvis','parent':'root','position':[0,-388],'length':0,'limits':[-.18,.18],'anatomy':'pelvis','depth':4},
 {'id':'torso','parent':'pelvis','position':[0,-58],'length':0,'limits':[-.5,.5],'anatomy':'torso','depth':6},
 {'id':'head','parent':'torso','position':[4,-184],'length':0,'limits':[-.65,.65],'anatomy':'head','depth':2}]
for side,x,z in [('r',-6,1),('l',-43,7)]:
 bones +=[{'id':f'arm_{side}_upper','parent':'torso','position':[x,-145 if side=='r' else -132],'length':142,'limits':[-2.8,1.3],'anatomy':'upper_arm','depth':z}, {'id':f'arm_{side}_lower','parent':f'arm_{side}_upper','position':[0,142],'length':126,'limits':[-2.65,-.04],'anatomy':'forearm','depth':z}, {'id':f'hand_{side}','parent':f'arm_{side}_lower','position':[0,126],'length':0,'limits':[-.28,.28],'anatomy':'hand','depth':z+1}]
for side,x,z in [('r',24,0),('l',-24,5)]:
 bones +=[{'id':f'leg_{side}_upper','parent':'pelvis','position':[x,0],'length':186,'limits':[-1.6,1.6],'anatomy':'thigh','depth':z},{'id':f'leg_{side}_lower','parent':f'leg_{side}_upper','position':[0,186],'length':182,'limits':[.015,2.4],'anatomy':'shin','depth':z},{'id':f'foot_{side}','parent':f'leg_{side}_lower','position':[0,182],'length':0,'limits':[-2.8,2.8],'anatomy':'foot','depth':z+1}]
slots={'helmet':'head','chest_armor':'torso','waist_armor':'pelvis','shield':'hand_l','cloak':'torso'}
for side in ['l','r']:
 for prefix,bone in [('shoulder_armor','arm_'+side+'_upper'),('bracer','arm_'+side+'_lower'),('glove','hand_'+side),('thigh_armor','leg_'+side+'_upper'),('shin_armor','leg_'+side+'_lower'),('boot','foot_'+side),('weapon','hand_'+side)]:slots[prefix+'_'+side]=bone
rig={'id':'FOLMER_HUMANOID_V1','version':1,'height':768,'gripOffset':18,'orientation':'right','axis':'y-down','ground':0,'ankleY':-39.96,'bones':bones,'slots':slots,'sockets':{'weapon_r':{'bone':'hand_r','position':[0,18]},'weapon_l':{'bone':'hand_l','position':[0,18]},'shield':{'bone':'hand_l','position':[0,18]},'cloak':{'bone':'torso','position':[-28,-215]},'head_fx':{'bone':'head','position':[0,-70]},'chest_fx':{'bone':'torso','position':[0,-120]},'impact':{'bone':'torso','position':[55,-100]},'feet_fx':{'bone':'root','position':[0,0]}}}
(A/'rigs/humanoid_v1.json').write_text(json.dumps(rig,indent=2));(A/'packs/reference').mkdir(exist_ok=True)
manifest={'revision':4,'id':'folmer-reference-v1','version':1,'standard':'FOLMER_HUMANOID_V1','author':'Folmer project / generated reference','license':'Project-owned generated art','rig':'../../rigs/humanoid_v1.json','parts':resources,'equipment':[],'mutations':[],'effects':[]}
(A/'packs/reference/manifest.json').write_text(json.dumps(manifest,indent=2));(R/'docs/anim-001/manifest.example.json').write_text(json.dumps(manifest,indent=2))
