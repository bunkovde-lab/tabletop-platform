from pathlib import Path
from PIL import Image
import json
R=Path(__file__).resolve().parents[2];A=R/'dist/assets';p=A/'packs/reference/manifest.json';m=json.loads(p.read_text());out=A/'equipment/armor/reference';out.mkdir(parents=True,exist_ok=True)
# Existing generated equipment is retained for technical validation, separate from clean anatomy.
entries=[('chest','base-torso.png',['chest_armor'],[.47,.95],.92),('waist','base-hips.png',['waist_armor'],[.48,.12],.8),('shoulder','base-upperFront.png',['shoulder_armor_l','shoulder_armor_r'],[.5,.1],.62),('bracer','base-foreFront.png',['bracer_l','bracer_r'],[.5,.08],.53),('glove','base-handFront.png',['glove_l','glove_r'],[.5,.15],.4),('thigh_guard','base-thighFront.png',['thigh_armor_l','thigh_armor_r'],[.5,.06],.6),('greave','base-shinFront.png',['shin_armor_l','shin_armor_r'],[.34,.06],.48),('helmet','helmet.png',['helmet'],[.5,.85],.42),('sword','base-weapon.png',['weapon_r','weapon_l'],[.5,.83],.95),('shield','base-offhand.png',['shield'],[.5,.38],.85),('spear','spear.png',['weapon_r','weapon_l'],[.5,.8],1.3),('buckler','buckler.png',['shield'],[.5,.5],.4)]
m['equipment']=[]
for id,source,slots,pivot,scale in entries:
 im=Image.open(A/'folmer'/source).convert('RGBA');
 if id=='spear':im=im.crop((105,0,205,im.height))  # isolate the spear from neighboring atlas-cell fragments
 if id=='greave':im=im.crop((0,0,im.width,round(im.height*.65)))
 im.save(out/(id+'.png'));w,h=im.size
 m['equipment'].append({'id':id,'image':'../../equipment/armor/reference/'+id+'.png','slots':slots,'pivot':[round(w*pivot[0]),round(h*pivot[1])],'sourceSize':[w,h],'scale':scale,'offset':[0,0],'angle':0,'depth':6.5 if id=='chest' else 10,'sockets':{'grip':[round(w*pivot[0]),round(h*pivot[1])]} if id in ['sword','spear'] else {}})
# Footwear can be removed independently from the shins, sharing one symmetric image.
im=Image.open(A/'folmer/base-shinFront.png').convert('RGBA');im=im.crop((0,round(im.height*.58),im.width,im.height));b=im.getchannel('A').getbbox();im=im.crop(b);im.save(out/'boot.png');w,h=im.size;m['equipment'].append({'id':'boot','image':'../../equipment/armor/reference/boot.png','slots':['boot_l','boot_r'],'sourceSize':[w,h],'pivot':[round(w*.3),round(h*.12)],'scale':.5,'offset':[0,0],'angle':0,'depth':10,'sockets':{}})
m['mutationResources']=[]
for id,source,anatomy in [('chitin_forearm','foreFront','forearm'),('claw_hand','handFront','hand'),('chitin_shin','shinFront','shin'),('crown_head','head','head')]:
 im=Image.open(A/'folmer'/f'{source}.png');w,h=im.size;baseline=next(x for x in m['parts'] if x['anatomy']==anatomy);pivot=[w*.5,h*(.12 if anatomy in ['forearm','shin'] else .2 if anatomy=='hand' else .94)];r={'id':id,'image':'../../folmer/'+source+'.png','anatomy':anatomy,'sourceSize':[w,h],'pivot':pivot,'proximal':pivot,'distal':[w*.5,h*.91] if anatomy in ['forearm','shin'] else None,'scale':baseline['scale'],'offset':[0,0],'angle':0,'depth':0,'sockets':{}}
 if anatomy=='head':r['scale']=120/h
 if anatomy=='hand':r['scale']=55/h
 m['mutationResources'].append(r)
m['mutations']=[{'id':'arm','name':'Костяной хват','replacements':{'arm_r_lower':'chitin_forearm','hand_r':'claw_hand'}},{'id':'hand','name':'Только правая кисть','replacements':{'hand_r':'claw_hand'}},{'id':'forearm','name':'Только правое предплечье','replacements':{'arm_r_lower':'chitin_forearm'},'boneOverrides':{'arm_r_lower':{'length':146}}},{'id':'legs','name':'Жильные ноги','replacements':{'leg_l_lower':'chitin_shin','leg_r_lower':'chitin_shin'}},{'id':'head','name':'Костяной венец','replacements':{'head':'crown_head'},'hideSlots':['helmet']}]
p.write_text(json.dumps(m,indent=2));(R/'docs/anim-001/manifest.example.json').write_text(json.dumps(m,indent=2))
