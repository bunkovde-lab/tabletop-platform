import {CLASSIC_BODY,classicEquipment} from '../classic-loadout.js';
import {library, prepareAnimationLibrary} from './library.js?v=classic-armory';
import {AnimationController} from './controller.js?v=arena-outfits';
import {anatomyResource, findMutation, heldItemTransform, shieldTransform, spriteTransform} from './anatomy.js?v=arena-outfits';

const images = new Map();
const tintedFrames = new Map();
let loaded;

export async function preparePreviews() {
 if (!loaded) loaded = (async () => {
  await prepareAnimationLibrary({gameOnly:true});
  await Promise.all([...library.packs.values()].map(async pack => {
   const image = new Image();
   image.src = new URL(pack.atlas, pack.baseURL).href + '?revision=' + (pack.revision || 1);
   await image.decode();
   images.set(pack.id, image);
  }));
 })();
 return loaded;
}

function drawFrame(ctx, part, frame, image, scale, equipment) {
  const [x,y,w,h] = frame.rect;
  if (equipment?.condition < 30) ctx.globalAlpha *= .7;
  const tint = equipment?.tint;
  if (tint && tint.some(channel=>channel!==255)) {
   const key = [part.packId,part.id,...tint].join(':');
   if (!tintedFrames.has(key)) {
    const layer = document.createElement('canvas');
    layer.width = w;
    layer.height = h;
    const ink = layer.getContext('2d');
    ink.drawImage(image,x,y,w,h,0,0,w,h);
    ink.globalCompositeOperation = 'multiply';
    ink.fillStyle = 'rgb('+tint.join(',')+')';
    ink.fillRect(0,0,w,h);
    ink.globalCompositeOperation = 'destination-in';
    ink.drawImage(image,x,y,w,h,0,0,w,h);
    tintedFrames.set(key,layer);
   }
   ctx.drawImage(tintedFrames.get(key),0,0,w*scale,h*scale);
  } else ctx.drawImage(image,x,y,w,h,0,0,w*scale,h*scale);
}

export function drawPortrait(canvas, fighter, atlas = id=>images.get(id), facing = 1) {
 const ctx = canvas.getContext('2d');
 ctx.clearRect(0, 0, canvas.width, canvas.height);
 const pack = library.packs.get(CLASSIC_BODY) || library.packs.get(library.defaultPack);
 const helmet = classicEquipment(fighter).helmet;
 const helmetPart = helmet && (pack.resources.get(helmet.id) || library.sharedResources.get(helmet.id));
 const head = library.heads.get(fighter.headVariant) || pack.byAnatomy.get('head');
 const layers = helmetPart?.coversAnatomy ? [[helmetPart,helmet]] : [[head], [helmetPart,helmet]];
 // The neck socket gives every atlas face the same framing, including equipped helmets.
 const scale = canvas.height / 176;
 ctx.setTransform(facing*scale, 0, 0, scale, canvas.width * (facing===1?.39:.61), canvas.height * .85);
 for (const [part, equipment] of layers) {
  if (!part) continue;
  const frame = library.packs.get(part.packId).frames[part.id];
  const t = spriteTransform(part, frame);
  ctx.save();
  ctx.translate(t.x, t.y);
  ctx.rotate(t.angle);
  drawFrame(ctx, part, frame, atlas(part.packId), t.scale, equipment);
  ctx.restore();
 }
 ctx.resetTransform();
}

export function drawPreview(canvas, fighter) {
 const ctx = canvas.getContext('2d');
 const fallback = library.packs.get(library.defaultPack);
 const pack = library.packs.get(CLASSIC_BODY) || fallback;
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
 function draw(part, boneId, slot = null, equipment = null) {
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
  drawFrame(ctx, part, frame, image, t.scale, equipment);
  ctx.restore();
 }

 const slots = classicEquipment(fighter);
 function visit(bone) {
  const gear = Object.entries(slots).filter(([slot, item]) =>
   item && slot !== 'shield' && rig.slots[slot] === bone.id && !mutation?.hideSlots?.includes(slot));
  const entries = rig.bones.filter(child => child.parent === bone.id);
  if (bone.anatomy && !gear.some(([, item]) => resource(item.id)?.coversAnatomy)) entries.unshift(bone);
  entries.sort((a, b) => a.depth - b.depth);
  for (const entry of entries) {
   if (entry === bone) {
    const head = bone.id === 'head' ? library.heads.get(fighter.headVariant) : null;
    draw(resource(mutation?.replacements?.[bone.id]) || head || anatomyResource(pack, fallback, bone), bone.id);
   } else visit(entry);
  }
  for (const [slot, item] of gear) draw(resource(item.id),bone.id,slot,item);
 }

 visit(rig.bones[0]);
 if (slots.shield && !mutation?.hideSlots?.includes('shield')) {
  draw(resource(slots.shield.id),rig.slots.shield,'shield',slots.shield);
 }
 ctx.restore();
}
