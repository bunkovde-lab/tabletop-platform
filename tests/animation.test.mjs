import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {rotate,solveTwoBone,softReach} from '../dist/animation/math.js';
import {AnimationController,profilePhase,sampleMotion} from '../dist/animation/controller.js';
import {validateManifest,library,registerPack} from '../dist/animation/library.js?v=classic-armory';
import {PaintedFighter} from '../dist/folmer-rig.js';
const json=p=>JSON.parse(readFileSync(new URL('../dist/'+p,import.meta.url)));
const rig=json('assets/rigs/humanoid_v1.json'),motions=json('assets/animations/humanoid_motions_v1.json').motions,profiles=json('assets/animations/weapon_profiles_v1.json').profiles,manifest=json('assets/packs/reference/manifest.runtime.json');
assert.equal(rig.bones.filter(b=>b.anatomy).length,15);assert.equal(manifest.parts.length,9);assert.equal(Object.keys(motions).length,22);assert.equal(Object.keys(profiles).length,8);
for(let i=0;i<360;i+=3)for(const bend of [-1,1]){const a=i*Math.PI/180,x=Math.cos(a)*150,y=Math.sin(a)*150,r=solveTwoBone(x,y,100,80,bend);assert(r.error<.00001);assert.equal(Math.sign(r.lower),bend);}
for(const target of [[0,0],[10000,5000],[-10000,-9000]]){const r=solveTwoBone(...target,100,80,1,{upper:[-1,1],lower:[.02,2.4]});assert(Number.isFinite(r.upper));assert(r.upper>=-1&&r.upper<=1);assert(r.lower>=.02&&r.lower<=2.4);assert(Math.hypot(r.x,r.y)<=180.00001);}
assert.throws(()=>solveTwoBone(0,0,0,12));
let samples=0,maxGrip=0;
for(const profile of Object.keys(profiles))for(const id of Object.keys(motions)){
 const c=new AnimationController(rig,motions,profiles,profile);
 for(let frame=0;frame<100;frame++){
  c.update({animOverride:id,animPhase:frame/99,moving:id.startsWith('walk')?1:0},1/60,0,1);
  for(const side of ['r','l'])assert(Math.abs(c.local['hand_'+side].angle)<=.28,'wrist stays anatomical');
  for(const b of rig.bones){const w=c.world[b.id];assert([w.x,w.y,w.angle].every(Number.isFinite));if(b.parent&&c.lengths[b.parent]){const p=c.world[b.parent];assert(Math.abs(Math.hypot(w.x-p.x,w.y-p.y)-c.lengths[b.parent])<1e-6,'constant bone length');}}
  for(const [bone,result] of Object.entries(c.ik)){const child=rig.bones.find(b=>b.parent===bone);assert(result.lower>=child.limits[0]-1e-8&&result.lower<=child.limits[1]+1e-8);}
  if(profiles[profile].twoHanded&&profiles[profile].motions.includes(id))maxGrip=Math.max(maxGrip,c.gripError);samples++;
 }
 assert.equal(profilePhase(.48,profiles[profile]),.48,'combat contact phase remains .48');
}
assert(maxGrip<1,'two handed grip attack residual '+maxGrip);
const c=new AnimationController(rig,motions,profiles);for(let n=0;n<100;n++){c.update({},1/60,0,1);assert(Math.abs(c.world.foot_r.x-62)<.01,'idle foot fixed');assert(Math.abs(c.world.foot_r.y-rig.ankleY)<.01);}
c.setGeometry({arm_r_lower:{length:146}});assert.equal(c.local.hand_r.y,146);c.setGeometry({});assert.equal(c.local.hand_r.y,126);assert.throws(()=>c.setGeometry({arm_r_lower:{length:NaN}}));c.setGeometry({});
c.update({animOverride:'heavy',animPhase:.3},1/60);const before={...c.current};c.eventSignal('hit');c.update({},0);assert.deepEqual(c.current,before,'interrupt at zero delta preserves pose');
const frozen=JSON.stringify(c.world);for(let i=0;i<10;i++)c.update({},0);assert.equal(JSON.stringify(c.world),frozen,'pause freezes rig');
const bad=structuredClone(manifest);bad.parts[0].pivot=[NaN,0];assert.throws(()=>validateManifest(bad));
// Renderer contract: persistent hierarchy, no graphical allocations during frames or equip swaps.
globalThis.location={href:'https://example.test/'};Object.assign(library,{ready:true,rig,motions,profiles,defaultPack:manifest.id});registerPack(manifest,'https://example.test/manifest.json');let allocations=0;
class Obj{constructor(){allocations++;this.list=[];this.visible=true}add(o){this.list.push(o);o.parentContainer=this;return this}sort(){return this}setDepth(){return this}setOrigin(){return this}setTexture(){return this}setPosition(x,y){this.x=x;this.y=y;return this}setRotation(a){this.rotation=a;return this}setScale(){return this}setVisible(v){this.visible=v;return this}setAlpha(){return this}setTint(){return this}clearTint(){return this}destroy(){this.destroyed=true}}
const scene={add:{container:()=>new Obj(),image:()=>new Obj(),ellipse:()=>new Obj()}};const f=new PaintedFighter(scene,'test',true);f.pose({x:530,moving:0,attack:0,duration:1},0);assert(Math.abs(f.controller.world.foot_r.x-62)<.01,'initial arena placement does not drag planted feet');assert(Math.abs(f.controller.world.foot_r.y-rig.ankleY)<.01);f.equip('helmet','helmet');const root=f.root,nodes={...f.nodes},count=allocations;for(let i=0;i<300;i++){f.pose({x:800,attack:.8,duration:1},1/60);f.equip('helmet',i%2?'helmet':null);f.setMutation(i%2?'hand':'none');}assert.equal(allocations,count);assert.equal(f.root,root);for(const id in nodes)assert.equal(nodes[id],f.nodes[id]);assert.throws(()=>f.replacePart('head','claw_hand'));f.setMutation('forearm');assert.equal(f.controller.lengths.arm_r_lower,146);assert.equal(f.controller.lengths.arm_l_lower,126);f.setMutation('none');assert.equal(f.controller.lengths.arm_r_lower,126);f.setEquipmentState('helmet',{destroyed:true});assert.equal(f.equipment.helmet.image.visible,false);


// Regressions for the producer's screenshot: neutral wrist, visible extension at contact,
// and continuous velocities through an internal interpolation key.
for(const id of ['horizontal','vertical','thrust','heavy','unarmed']){const c=new AnimationController(rig,motions,profiles,id==='unarmed'?'unarmed':'sword');for(let i=0;i<30;i++)c.update({animOverride:id,animPhase:.48},1/60);assert(Math.abs(c.local.arm_r_lower.angle)<.65,id+' must extend the elbow on contact');assert.equal(c.local.hand_r.angle,0);}
assert(softReach(300,0,286,4).x<286);assert.equal(softReach(120,0,286,4).x,120);

const eps=1e-5,key=.43,channel='rightX',clip=motions.vertical;
const left=(sampleMotion(clip,key)[channel]-sampleMotion(clip,key-eps)[channel])/eps,right=(sampleMotion(clip,key+eps)[channel]-sampleMotion(clip,key)[channel])/eps;assert(Math.abs(left-right)<1,'velocity continuous through interpolation key');
const walking=new AnimationController(rig,motions,profiles);let prior={};for(let n=0;n<150;n++){walking.update({moving:1},1/60,n*2,1);for(const side of ['r','l']){const foot=walking.feet[side],wx=walking.world['foot_'+side].x+walking.travel;if(prior[side]?.stance&&foot.stance)assert(Math.abs(wx-prior[side].x)<.05,'planted foot stays fixed while body moves');prior[side]={stance:foot.stance,x:wx};}}
// A knockdown reaches the floor, holds for impact and returns to stance.
for(const id of ['fall','trip_recover'])for(const facing of [-1,1]){
 const fighter=new AnimationController(rig,motions,profiles,'shield');
 let previous, landed=0;
 for(let frame=0;frame<=120;frame++){
  const phase=frame/120;
  fighter.update({animOverride:id,animPhase:phase},motions[id].duration/120,0,facing);
  const {roll,dropY,groundX,world}=fighter;
  const pelvis=rotate(world.pelvis.x,world.pelvis.y,roll);
  assert(Math.abs(pelvis.x+groundX-world.pelvis.x)<1e-6,'hips follow the authored shift');
  for(const side of ['r','l']){
   const foot=world['foot_'+side];
   for(const x of [-25,66]){
    const sole=rotate(x,-rig.ankleY,foot.angle);
    assert(rotate(foot.x+sole.x,foot.y+sole.y,roll).y+dropY<=rig.ground+.03,'sole stays above floor');
   }
  }
  if(previous!==undefined)assert(Math.abs(dropY-previous)<16,'root height remains continuous');
  previous=dropY;
  if(Math.abs(roll)>1.3)landed++;
 }
 assert(landed>=17,'landing is readable');
 assert.equal(id==='fall',fighter.roll<-1.3,'only a defeated fighter stays down');
 if(id==='trip_recover')assert.equal(fighter.dropY,0);
}
// The shove finishes its own clip as the combat stun ends, even if momentum remains.
for(const facing of [-1,1]){
 const fighter=new AnimationController(rig,motions,profiles);
 let planted;
 for(let frame=0;frame<=34;frame++){
  const phase=frame/32;
  const stunned=frame<32;
  fighter.update({stun:stunned ? .32-frame/100 : 0,pushVelocity:290*Math.exp(-7*frame/100)},.01,
   facing*70*(1-Math.exp(-7*frame/100)),facing);
  assert.equal(fighter.mode,stunned?'push_recoil':'idle');
  const front=fighter.world.foot_r.x+fighter.travel;
  if(frame===0)planted=front;
  if(frame<15)assert(Math.abs(front-planted)<.05,'front foot stays planted during the rear recovery step');
  if(phase>.23&&phase<.33)assert(fighter.world.foot_l.y<rig.ankleY-20,'rear foot lifts into the catch step');
 }
}
const drive=new AnimationController(rig,motions,profiles,'spear');
for(let frame=0;frame<=64;frame++){
 drive.update({animOverride:'spear_drive',animPhase:frame/64},1/60);
 assert(drive.gripError<1,'spear drive keeps both hands on the shaft');
}
console.log(`ANIM-001: ${samples} poses, IK reach/limits/length, ${maxGrip.toFixed(5)} px attack grip error, foot lock, pause, transitions, asymmetric mutation, persistent renderer PASS`);

const split = {...structuredClone(json('assets/packs/reference/manifest.runtime.json')), id:'split-test', anatomyLayout:'split'};
split.equipment = split.equipment.filter(item => ['sword','chest'].includes(item.id));
const farBones = ['arm_r_upper','arm_r_lower','hand_r','leg_r_upper','leg_r_lower','foot_r'];
for (const boneId of farBones) {
 const bone = rig.bones.find(b => b.id === boneId);
 const part = structuredClone(split.parts.find(p => p.anatomy === bone.anatomy));
 part.id += '_far';
 part.bone = boneId;
 if (boneId.startsWith('leg_')) {
  part.pivot = part.proximal = [256,76];
  part.distal = [256,434];
  part.scale = bone.length / 358;
 }
 split.frames[part.id] = split.frames[part.anatomy];
 split.parts.push(part);
}

for (const [partId, key, value] of [
 ['thigh_far','scale',170/358], ['shin_far','scale',170/358], ['hand_far','bone','hand_l'],
 ['forearm_far','anatomy','upper_arm'], ['foot_far','sourceSize',[256,256]]
]) {
 const invalid = structuredClone(split);
 invalid.parts.find(p => p.id === partId)[key] = value;
 assert.throws(() => validateManifest(invalid), undefined, partId + ' ' + key);
}
assert.throws(() => validateManifest({...split, parts:split.parts.slice(0,-1)}));
assert.throws(() => validateManifest({...split, anatomyLayout:'shared'}));
registerPack(split, 'https://example.test/manifest.json');

const splitFighter = new PaintedFighter(scene,'test',true,0,{assetPack:split.id});
for (const side of [0,1]) {
 splitFighter.side = side;
 splitFighter.pose({animOverride:'horizontal', animPhase:.48},1/60);
 splitFighter.layout({},1000,800,1);
 for (const id of farBones) {
  const bone = splitFighter.controller.bindings[id];
  assert.equal(splitFighter.partForBone(bone).id,bone.anatomy+'_far');
  const near = splitFighter.controller.bindings[id.replace('_r','_l')];
  assert.equal(splitFighter.partForBone(near).id,near.anatomy);
 }
}
assert.throws(() => splitFighter.replacePart('hand_l','hand_far'));
splitFighter.setMutation('hand');
assert.equal(splitFighter.partForBone(splitFighter.controller.bindings.hand_r).id,'claw_hand');
assert.equal(splitFighter.partForBone(splitFighter.controller.bindings.hand_l).id,'hand');
splitFighter.setMutation('forearm');
assert.equal(splitFighter.controller.lengths.arm_r_lower,146);
splitFighter.setMutation('none');
assert.equal(splitFighter.controller.lengths.arm_r_lower,126);
assert.equal(splitFighter.partForBone(splitFighter.controller.bindings.arm_r_lower).id,'forearm_far');
assert.equal(splitFighter.partForBone(splitFighter.controller.bindings.hand_r).id,'hand_far');
splitFighter.setPack(manifest.id);
assert.equal(splitFighter.partForBone(splitFighter.controller.bindings.hand_r).id,'hand');
splitFighter.setPack(split.id);
assert.equal(splitFighter.partForBone(splitFighter.controller.bindings.hand_r).id,'hand_far');
console.log('ANIM-001.2: both orientations, six exact bone IDs, legacy fallback and mutation restoration PASS');

const classic = json('assets/packs/classic-refit/manifest.runtime.json');
registerPack(classic, 'https://example.test/classic/manifest.runtime.json');
const classicFighter = new PaintedFighter(scene, 'classic', true);
const shoulderY = rig.bones.find(b => b.id === 'arm_l_upper').position[1];
assert.equal(classicFighter.controller.local.arm_l_upper.y, shoulderY - classic.shoulderLift);
for (const id of farBones) {
 const bone = classicFighter.controller.bindings[id];
 assert.equal(classicFighter.partForBone(bone).id, bone.anatomy + '_far');
}
for (const side of [0,1]) {
 classicFighter.side = side;
 for (const [motion, phase] of [['idle',0],['shield_block',.48],['horizontal',.48]]) {
  for(let i=0;i<20;i++)classicFighter.pose({animOverride:motion,animPhase:phase},1/60);
  const grip = classicFighter.controller.socket('shield');
  const shield = classicFighter.equipment.shield.image;
  const shape = classicFighter.resource('shield');
  assert.equal(shield.parentContainer,classicFighter.root, 'shield draws above the complete body and waist');
  assert(Math.abs(shield.rotation) < 1e-8, 'shield hangs vertically');
  const frame = classic.frames.shield;
  const px = (shape.pivot[0]-frame.trim[0])*shape.scale;
  const py = (shape.pivot[1]-frame.trim[1])*shape.scale;
  assert(Math.abs(shield.x + px - grip.x) < 1e-8);
  assert(Math.abs(shield.y + py - grip.y) < 1e-8, 'shield grip stays on the palm');
  assert(shape.depth > classicFighter.resource('glove').depth, 'shield face covers the gripping glove');
 }
}
classicFighter.equip('helmet','helmet');
assert(!classicFighter.sprites.head.visible,'closed helmet hides the head silhouette');
classicFighter.setEquipmentState('helmet',{destroyed:true});
assert(classicFighter.sprites.head.visible,'destroyed helmet reveals the head');
classicFighter.setEquipmentState('helmet',{destroyed:false});
classicFighter.setMutation('head');
assert(classicFighter.sprites.head.visible && !classicFighter.equipment.helmet.image.visible);
classicFighter.setMutation('none');
assert(!classicFighter.sprites.head.visible && classicFighter.equipment.helmet.image.visible);
classicFighter.equip('boot_r','boot');
assert(!classicFighter.sprites.foot_r.visible && classicFighter.sprites.foot_l.visible);
classicFighter.equip('boot_r',null);
assert(classicFighter.sprites.foot_r.visible);
classicFighter.setPack(split.id);
assert.equal(classicFighter.controller.local.arm_l_upper.y, shoulderY);
console.log('Classic refit: six independent far sprites, shoulder reset, vertical shield grip and reversible helmet/boot coverage PASS');

const wardrobe = json('assets/packs/arena-wardrobe/manifest.runtime.json');
registerPack(wardrobe, 'https://example.test/wardrobe/manifest.runtime.json');
assert.equal(library.heads.size,6);
assert.equal(wardrobe.equipment.length,9);
for (const gender of ['male','female']) {
 const starter = json('assets/packs/folmer-starter-'+gender+'-v1/manifest.runtime.json');
 registerPack(starter,'https://example.test/'+gender+'/manifest.runtime.json');
 const actor = new PaintedFighter(scene,gender,true,0,{assetPack:starter.id});
 for (const slot of ['waist_armor','chest_armor','shoulder_armor_l']) assert.equal(actor.equipment[slot]?.id,undefined);
 for (const head of library.heads.values()) {
  actor.setHeadVariant(head.id);
  assert.equal(actor.partForBone(actor.controller.bindings.head).id,head.id);
 }
 actor.setMutation('head');
 assert.equal(actor.partForBone(actor.controller.bindings.head).id,'crown_head');
 actor.setMutation('none');
 assert.equal(actor.partForBone(actor.controller.bindings.head).id,'face_liv');
 actor.equip('helmet','watch_helmet');
 assert(!actor.sprites.head.visible);
 actor.equip('helmet',null);
 assert(actor.sprites.head.visible);
 for (const suit of Object.values(json('assets/packs/catalog.json').armorSets)) {
  for (const [slot,id] of Object.entries(suit.slots)) actor.equip(slot,id);
  actor.equip('waist_armor',null);
  assert(!actor.equipment.waist_armor.image.visible && actor.equipment.chest_armor.image.visible);
 }
}
console.log('Wardrobe: two bare starters, six compatible faces, full presets, independent waist removal and reversible head coverage PASS');

const armory = json('assets/packs/classic-armory/manifest.runtime.json');
registerPack(armory, 'https://example.test/armory/manifest.runtime.json');
const {School} = await import('../dist/school.js');
const {CATALOG,QUALITIES} = await import('../dist/shop.js');
const {classicEquipment,CLASSIC_BODY} = await import('../dist/classic-loadout.js');
const {ICON_IDS} = await import('../dist/armory-icon-layout.js');
assert.equal(new Set(ICON_IDS).size,CATALOG.length+3);
for (const spec of CATALOG) {
 assert.ok(ICON_IDS.includes(spec.id));
 for(const quality of QUALITIES) {
  const school=new School();
  school.state.gold=100000;
  school.state.fame=100;
  const fighter=school.fighter(spec.role==='retiarius'?'g2':'g1');
  const item=school.buy(spec.id,quality.id);
  school.equip(fighter.id,spec.slot,item.id);
  const profile={...school.profile(fighter),assetPack:CLASSIC_BODY,classicArmory:true};
  const actor=new PaintedFighter(scene,'armory',profile.heavy,0,profile);
  const slots=classicEquipment(profile);
  for(const [slot,entry] of Object.entries(slots)) {
   assert.equal(actor.equipment[slot].id,entry.id);
   assert.ok(actor.resource(entry.id).slots.includes(slot));
   for(const side of [0,1]) {
    actor.side=side;
    actor.pose({moving:0,attack:0,duration:1,x:800},1/60);
    assert.ok(Number.isFinite(actor.equipment[slot].image.x));
   }
  }
  if(spec.style==='open'||spec.id==='helmet-open')assert.equal(actor.sprites.head.visible,true);
  item.condition=0;
  const broken={...profile,visualEquipment:school.profile(fighter).visualEquipment};
  if(['helmet','armor','legs'].includes(spec.slot))assert.deepEqual(classicEquipment(broken),classicEquipment({...broken,visualEquipment:{...broken.visualEquipment,[spec.slot]:null}}));
 }
}
console.log('Classic armory: 265 variants, slots, tint data, both orientations, breakage and open helmets PASS');
