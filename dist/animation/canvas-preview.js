import {library, prepareAnimationLibrary} from './library.js?v=arena-outfits';
import {AnimationController} from './controller.js?v=arena-outfits';
import {anatomyResource, findMutation, heldItemTransform, shieldTransform, spriteTransform} from './anatomy.js?v=arena-outfits';

const images = new Map();
let loaded;

export async function preparePreviews() {
 if (!loaded) loaded = (async () => {
  await prepareAnimationLibrary();
  await Promise.all([...library.packs.values()].map(async pack => {
   const image = new Image();
   image.src = new URL(pack.atlas, pack.baseURL).href + '?revision=' + (pack.revision || 1);
   await image.decode();
   images.set(pack.id, image);
  }));
 })();
 return loaded;
}

export function drawPreview(canvas, fighter) {
 const ctx = canvas.getContext('2d');
 const fallback = library.packs.get(library.defaultPack);
 const pack = library.packs.get(fighter.assetPack) || fallback;
 const rig = library.rig;
 const isRetiarius = fighter.role === 'retiarius';
 const controller = new AnimationController(rig, library.motions, library.profiles, isRetiarius ? 'spear' : 'shield');
 const mutation = findMutation(pack, fallback, fighter.folmer?.mutation);
 controller.setShoulderLift(pack.shoulderLift);
 controller.setGeometry(mutation?.boneOverrides || {});
 controller.update({moving: 0, attack: 0, duration: 1}, 0, 0, 1);

 ctx.clearRect(0, 0, canvas.width, canvas.height);
 ctx.save();
 ctx.translate(canvas.width / 2, canvas.height - 22);
 const scale = Math.min(canvas.width / 410, (canvas.height - 35) / rig.height);
 ctx.scale(scale, scale);

 const resource = id => pack.resources.get(id) || fallback.resources.get(id) || library.sharedResources.get(id);
 function draw(part, boneId, slot = null) {
  if (!part) return;
  const image = images.get(part.packId);
  if (!image) return;
  const frame = library.packs.get(part.packId).frames[part.id];
  const world = controller.world[boneId];
  const held = slot?.startsWith('weapon_');
  const t = slot === 'shield' ? shieldTransform(part, frame, controller)
   : held ? heldItemTransform(part, frame, slot, controller)
   : spriteTransform(part, frame, part.anatomy ? controller.lengths[boneId] : 0);
  ctx.save();
  if (slot !== 'shield') {
   ctx.translate(world.x, world.y);
   ctx.rotate(world.angle);
  }
  ctx.translate(t.x, t.y);
  ctx.rotate(t.angle);
  ctx.drawImage(image, ...frame.rect, 0, 0, frame.rect[2] * t.scale, frame.rect[3] * t.scale);
  ctx.restore();
 }

 const slots = {
  ...pack.starterEquipment,
  weapon_r: isRetiarius ? 'spear' : 'sword',
  shield: isRetiarius ? null : 'shield',
  waist_armor: pack.starterEquipment ? null : 'waist',
  chest_armor: fighter.equipment?.armor ? 'chest' : pack.starterEquipment?.chest_armor,
  helmet: fighter.equipment?.helmet ? 'helmet' : null,
  shin_armor_l: fighter.equipment?.legs ? 'greave' : null,
  shin_armor_r: fighter.equipment?.legs ? 'greave' : null
 };
 function visit(bone) {
  const gear = Object.entries(slots).filter(([slot, id]) =>
   id && slot !== 'shield' && rig.slots[slot] === bone.id && !mutation?.hideSlots?.includes(slot));
  const entries = rig.bones.filter(child => child.parent === bone.id);
  if (bone.anatomy && !gear.some(([, id]) => resource(id)?.coversAnatomy)) entries.unshift(bone);
  entries.sort((a, b) => a.depth - b.depth);
  for (const entry of entries) {
   if (entry === bone) {
    const head = bone.id === 'head' ? library.heads.get(fighter.headVariant) : null;
    draw(resource(mutation?.replacements?.[bone.id]) || head || anatomyResource(pack, fallback, bone), bone.id);
   } else visit(entry);
  }
  for (const [slot, id] of gear) draw(resource(id), bone.id, slot);
 }

 visit(rig.bones[0]);
 if (slots.shield && !mutation?.hideSlots?.includes('shield')) {
  draw(resource(slots.shield), rig.slots.shield, 'shield');
 }
 ctx.restore();
}
