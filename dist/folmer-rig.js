import {CLASSIC_BODY,classicEquipment} from './classic-loadout.js';
import {library} from './animation/library.js?v=classic-armory';
import {anatomyResource, classicHelmetTransform, findMutation, heldItemTransform, matchesBone, shieldTransform, spriteTransform} from './animation/anatomy.js?v=helmet-fit1';
import {AnimationController} from './animation/controller.js?v=grounded1';
const SCALE=768/450;
export class PaintedFighter{
 constructor(scene,key,heavy,side=0,profile={}){
  if(!library.ready)throw Error('Animation library not prepared');this.s=scene;this.key=key;this.heavy=heavy;this.side=side;this.profile=profile;this.pack=library.packs.get(profile.assetPack)||library.packs.get(library.defaultPack);this.spec=library.rig;this.controller=new AnimationController(this.spec,library.motions,library.profiles,profile.animationProfile||(heavy?'shield':'spear'));this.nodes={};this.sprites={};this.equipment={};this.headVariant=profile.headVariant;this.partOverrides={};this.mutation=null;this.lastState={x:800,moving:0,attack:0,duration:1};this.root=scene.add.container(0,0).setDepth(10+side);this.shadow=scene.add.ellipse(0,0,166,21,0x100b10,.35).setDepth(3);this.rootScale=1;this.dead=false;
  for (const bone of this.spec.bones) {
   const node = bone.id === 'root' ? this.root : scene.add.container(...bone.position);
   if (bone.parent) this.nodes[bone.parent].add(node);
   this.nodes[bone.id] = node;
   if (!bone.anatomy) continue;
   const resource = this.partForBone(bone);
   const image = scene.add.image(0, 0, 'anim-pack:' + resource.packId, resource.id).setOrigin(0);
   image.setDepth(bone.depth);
   node.add(image);
   this.sprites[bone.id] = image;
  }
  this.body=this.nodes.pelvis;this.head=this.sprites.head;
  // Keep the hierarchy immutable; sorting children changes only render order.
  for(const b of this.spec.bones){const node=this.nodes[b.id];if(node.parentContainer){node.setDepth(b.depth);node.parentContainer.sort('depth');}}
  this.controller.setShoulderLift(this.pack.shoulderLift);
  this.refreshAnatomy();this.setLoadout(profile.visualEquipment||{});this.setMutation(profile.folmer?.mutation||'none');this.pose(this.lastState,0,0);this.controller.lastWorldX=null;
 }
 get defaultPack() { return library.packs.get(library.defaultPack); }
 resource(id) { return this.pack.resources.get(id) || this.defaultPack.resources.get(id) || library.sharedResources.get(id); }
 partForBone(bone) {
  return this.resource(this.partOverrides[bone.id]) ||
   (bone.id === 'head' ? library.heads.get(this.headVariant) : null) || anatomyResource(this.pack, this.defaultPack, bone);
 }
 setHeadVariant(id) {
  this.headVariant = library.heads.has(id) ? id : undefined;
  this.skin(this.sprites.head, this.partForBone(this.controller.bindings.head), 'head');
 }
 skin(sprite, resource, boneId = null, slot = null) {
  const resourcePack = library.packs.get(resource.packId);
  const frame = resourcePack.frames[resource.id];
  if (!frame) throw Error('Missing atlas frame ' + resource.id);
  const t = slot === 'helmet' && this.pack.id === CLASSIC_BODY
   ? classicHelmetTransform(resource, frame)
   : spriteTransform(resource, frame, this.controller.lengths[boneId]);
  sprite.setTexture('anim-pack:' + resourcePack.id, resource.id).setOrigin(0);
  sprite.setScale(t.scaleX ?? t.scale, t.scaleY ?? t.scale).setPosition(t.x,t.y).setRotation(t.angle);
 }
 refreshAnatomy() {
  for (const bone of this.spec.bones) {
   if (bone.anatomy) this.skin(this.sprites[bone.id], this.partForBone(bone), bone.id);
  }
 }
 setMutation(id) {
  const mutation = findMutation(this.pack, this.defaultPack, id);
  this.mutation = mutation || null;
  this.partOverrides = {...mutation?.replacements};
  this.controller.setGeometry(mutation?.boneOverrides || {});
  this.refreshAnatomy();
  this.refreshEquipmentVisibility();
 }
 refreshEquipmentVisibility() {
  const covered = new Set();
  for (const [slot, equipment] of Object.entries(this.equipment)) {
   const visible = !!equipment.id && !equipment.hidden && !equipment.destroyed &&
    !this.mutation?.hideSlots?.includes(slot);
   equipment.image.setVisible(visible);
   if (visible && this.resource(equipment.id)?.coversAnatomy) covered.add(this.spec.slots[slot]);
  }
  for (const [bone, sprite] of Object.entries(this.sprites)) sprite.setVisible(!covered.has(bone));
 }
 replacePart(boneId, resourceId) {
  const resource = this.resource(resourceId), bone = this.controller.bindings[boneId];
  if (!this.sprites[boneId] || !matchesBone(resource, bone)) throw Error('Incompatible anatomy replacement');
  this.partOverrides[boneId] = resourceId;
  const overrides = {...this.controller.overrides};
  const geometry = {...this.mutation?.boneOverrides?.[boneId]};
  if (resource.boneLength) geometry.length = resource.boneLength;
  if (Object.keys(geometry).length) overrides[boneId] = geometry;
  else delete overrides[boneId];
  this.controller.setGeometry(overrides);
  this.refreshAnatomy();
 }
 setPack(id) {
  const next = library.packs.get(id);
  if (!next) throw Error('Unknown pack');
  const previous = this.pack;
  this.pack = next;
  this.controller.setShoulderLift(next.shoulderLift);
  for (const [slot, equipment] of Object.entries(this.equipment)) {
   const previousStarter = previous.starterEquipment?.[slot];
   const id = previousStarter === equipment.id || (slot === 'waist_armor' && equipment.id === 'waist')
    ? next.starterEquipment?.[slot] : equipment.id;
   const resource = this.resource(id);
   this.equip(slot, resource?.slots?.includes(slot) ? resource.id : null, equipment);
  }
  for (const [slot, item] of Object.entries(next.starterEquipment || {waist_armor:'waist'})) {
   if (!this.equipment[slot]?.id) this.equip(slot, item);
  }
  this.setMutation(this.mutation?.id || 'none');
 }
 equip(slot, id, state = {}) {
  const boneId = this.spec.slots[slot];
  if (!boneId) throw Error('Unknown equipment slot ' + slot);
  let equipped = this.equipment[slot];
  if (!id) {
   if (equipped) {
    equipped.id = null;
    this.refreshEquipmentVisibility();
   }
   return;
  }
  const resource = this.resource(id);
  if (!resource?.slots?.includes(slot)) throw Error('Incompatible equipment ' + id + ' / ' + slot);
  if (!equipped) {
   const image = this.s.add.image(0,0,'anim-pack:' + resource.packId,id).setOrigin(0);
   (slot === 'shield' ? this.root : this.nodes[boneId]).add(image);
   equipped = this.equipment[slot] = {image};
  }
  Object.assign(equipped, {id, hidden:!!state.hidden, destroyed:!!state.destroyed, condition:state.condition ?? 100,tint:state.tint});
  this.skin(equipped.image, resource, null, slot);
  equipped.image.setDepth(resource.depth ?? 10).setAlpha(equipped.condition < 30 ? .7 : 1);
  if(state.tint){const [red,green,blue]=state.tint;equipped.image.setTint((red<<16)|(green<<8)|blue);}
  else equipped.image.clearTint();
  if (slot === 'shield') this.root.sort('depth');
  else this.nodes[boneId].sort('depth');
  if (slot === 'weapon_r') this.weapon = equipped.image;
  if (slot === 'shield') this.offhand = equipped.image;
  this.refreshEquipmentVisibility();
 }
 setEquipmentState(slot,state){const e=this.equipment[slot];if(e?.id)this.equip(slot,e.id,{...e,...state});}
 setLoadout(v){
  if(this.profile.classicArmory){
   this.setWeaponProfile(v.weapon?.style==='mace'?'mace':this.heavy?'shield':'spear');
   const slots=classicEquipment(this.profile);
   for(const slot of new Set([...Object.keys(this.equipment),...Object.keys(slots)])){
    const resource=slots[slot];
    this.equip(slot,resource?.id||null,resource);
   }
   return;
  }
  const mapping={gladius:'sword','curved-sword':'sword',cleaver:'sword',trident:'spear','oval-shield':'shield','round-shield':'buckler','tower-shield':'shield',net:'buckler',armor:'chest',helmet:'helmet','closed-helmet':'helmet',legs:'greave'};
  const profile = this.profile.animationProfile || (this.heavy ? 'shield' : 'spear');
  this.setWeaponProfile(profile);
  if (!this.profile.animationProfile) {
   if (mapping[v.weapon?.shape]) this.equip('weapon_r', mapping[v.weapon.shape]);
   if (profile === 'shield' && mapping[v.offhand?.shape]) this.equip('shield', mapping[v.offhand.shape]);
  }
  const starter = this.pack.starterEquipment;
  for (const [slot, id] of Object.entries(starter || {waist_armor:'waist'})) this.equip(slot, id);
  for(const [slot,source]of [['chest_armor','armor'],['helmet','helmet'],['shin_armor_l','legs'],['shin_armor_r','legs']]){
   this.equip(slot, mapping[v[source]?.shape] || starter?.[slot] || null);
  }
  if(this.profile.armor && !starter){for(const side of ['l','r']){this.equip('shoulder_armor_'+side,'shoulder');this.equip('bracer_'+side,'bracer');this.equip('thigh_armor_'+side,'thigh_guard');this.equip('boot_'+side,'boot');}}
 }
 setWeaponProfile(id){this.controller.setProfile(id);if(id==='unarmed'){this.equip('weapon_r',null);this.equip('shield',null)}else if(id==='spear'){this.equip('weapon_r','spear');this.equip('shield',null)}else if(id==='mace'){this.equip('weapon_r','armory-mace');this.equip('shield',null)}else if(id==='shield'){this.equip('weapon_r','sword');this.equip('shield','shield')}else{this.equip('weapon_r','sword');this.equip('shield',null)}this.weapon=this.equipment.weapon_r?.image||this.sprites.hand_r;this.offhand=this.equipment.shield?.image||this.sprites.hand_l;}
 onCombatEvent(e,index){if(e.target===index&&['hit','miss','block','parry'].includes(e.type))this.controller.eventSignal(e.type);if(e.i===index&&e.type==='disarm'){this.equip(e.hand==='l'?'weapon_l':'weapon_r',null);this.controller.eventSignal('disarm');}if(e.i===index&&e.type==='injury')this.controller.eventSignal('injury');if(e.i===index&&e.type==='ability'&&e.skill==='mutation')this.controller.eventSignal('mutation');}
 pose(f,dt){this.lastState=f;
  const shield=this.equipment.shield;
  if (this.heavy&&shield?.id&&f.shieldDamage>0&&shield.condition!==f.shieldIntegrity) {
   this.setEquipmentState('shield',{condition:f.shieldIntegrity,destroyed:f.shieldIntegrity===0});
  }
  if(f.anatomyDamage)for(const [id,value] of Object.entries(f.anatomyDamage))this.controller.setDamage(id,value);if(f.zones&&!f.anatomyDamage)for(const side of ['l','r']){this.controller.setDamage('arm_'+side+'_lower',f.zones.arms/3);this.controller.setDamage('leg_'+side+'_lower',f.zones.legs/3);}this.controller.update({...f,equipmentMass:1+(this.profile.weight||0)/30},dt,(f.x??800)*SCALE,this.side===0?1:-1);for(const b of this.spec.bones){if(b.id==='root')continue;const l=this.controller.local[b.id],node=this.nodes[b.id];node.setPosition(l.x,l.y).setRotation(l.angle);}
  for (const [slot, equipment] of Object.entries(this.equipment)) {
   if (!equipment.id) continue;
   const resource = this.resource(equipment.id);
   if (slot.startsWith('weapon_') || slot === 'shield') {
    const frame = library.packs.get(resource.packId).frames[resource.id];
    const transform = slot === 'shield'
     ? shieldTransform(resource, frame, this.controller)
     : heldItemTransform(resource, frame, slot, this.controller);
    equipment.image.setRotation(transform.angle).setPosition(transform.x, transform.y);
   }
   if (slot === 'cloak') equipment.image.setRotation((resource.angle || 0) + this.controller.cloakAngle);
  }
  for(const [id,sp]of Object.entries(this.sprites)){const severity=this.controller.damage[id]||0;if(severity>.1)sp.setTint(0xd3a4a4);else sp.clearTint();}
 }
 layout(f,w,h,s,offset=0){
  const x=w/2+((f.x??800)-800-offset)*s,y=this.s.arenaFoot??Math.min(h*.79,h-150);
  this.rootScale=s/SCALE;
  this.floorY=y;
  this.shadow.setPosition(x,y+3*s).setScale(s);
  this.placeRoot();
 }
 placeRoot(){
  const sign=this.side===0?1:-1,scale=this.rootScale;
  this.root.setPosition(this.shadow.x+this.controller.groundX*scale*sign,this.floorY+this.controller.dropY*scale)
   .setRotation(this.controller.roll*sign).setScale(scale*sign,scale);
 }
 socketWorld(name,out={}){const p=this.controller.socket(name);const a=this.controller.roll,c=Math.cos(a),s=Math.sin(a),x=p.x*c-p.y*s,y=p.x*s+p.y*c;out.x=this.root.x+x*this.rootScale*(this.side===0?1:-1);out.y=this.root.y+y*this.rootScale;out.angle=p.angle;return out;}
 reset(){this.controller.event=null;this.controller.fallTime=0;}
 destroy(){if(this.dead)return;this.dead=true;this.root.destroy();this.shadow.destroy();}
}
