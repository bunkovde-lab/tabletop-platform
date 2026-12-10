const baseAnatomy = ['head', 'torso', 'pelvis', 'upper_arm', 'forearm', 'hand', 'thigh', 'shin', 'foot'];
const farAnatomy = {
 arm_r_upper: 'upper_arm', arm_r_lower: 'forearm', hand_r: 'hand',
 leg_r_upper: 'thigh', leg_r_lower: 'shin', foot_r: 'foot'
};

export function validateAnatomyLayout(manifest, rig) {
 const {anatomyLayout = 'shared', kind = 'body', parts = []} = manifest;
 const shared = parts.filter(part => !Object.hasOwn(part, 'bone'));
 const far = parts.filter(part => Object.hasOwn(part, 'bone'));
 if (anatomyLayout === 'shared') {
  if (far.length) throw Error('Для частей с bone укажи anatomyLayout: split');
  if (kind === 'body' && !baseAnatomy.every(type => shared.some(part => part.anatomy === type))) {
   throw Error('Пакет должен содержать девять общих частей тела');
  }
  return;
 }
 if (anatomyLayout !== 'split') throw Error('Неизвестный anatomyLayout');
 if (kind !== 'body' || shared.length !== 9 || far.length !== 6 ||
     !baseAnatomy.every(type => shared.some(part => part.anatomy === type)) ||
     !Object.keys(farAnatomy).every(bone => far.some(part => part.bone === bone))) {
  throw Error('Раздельная анатомия требует девять общих частей и шесть дальних костей');
 }
 for (const part of far) {
  if (part.anatomy !== farAnatomy[part.bone] ||
      part.sourceSize?.length !== 2 || !part.sourceSize.every(size => size === 512)) {
   throw Error('Тип анатомии или размер ячейки не соответствует кости ' + part.bone);
  }
  const length = rig?.bones.find(bone => bone.id === part.bone)?.length;
  if (length && (!part.proximal || !part.distal || !part.pivot.every((p, i) => p === part.proximal[i]) ||
      Math.abs(length - segmentDistance(part) * part.scale) > .01)) {
   throw Error('Крепления или масштаб не соответствуют кости ' + part.bone);
  }
 }
}

export function matchesBone(resource, bone) {
 return !!resource && !!bone?.anatomy && resource.anatomy === bone.anatomy &&
  (!Object.hasOwn(resource, 'bone') || resource.bone === bone.id);
}

export function anatomyResource(pack, fallback, bone) {
 return pack.byBone.get(bone.id) || pack.byAnatomy.get(bone.anatomy) ||
  fallback.byBone.get(bone.id) || fallback.byAnatomy.get(bone.anatomy);
}

export function findMutation(pack, fallback, id) {
 return (pack.mutations?.length ? pack.mutations : fallback.mutations)?.find(m => m.id === id);
}

function segmentDistance(resource) {
 return Math.hypot(resource.distal[0] - resource.proximal[0], resource.distal[1] - resource.proximal[1]);
}

export function spriteTransform(resource, frame, length = 0, angle = resource.angle || 0) {
 const scale = length && resource.proximal && resource.distal ? length / segmentDistance(resource) : resource.scale;
 const x = (frame.trim[0] - resource.pivot[0]) * scale;
 const y = (frame.trim[1] - resource.pivot[1]) * scale;
 const cos = Math.cos(angle), sin = Math.sin(angle);
 const [offsetX, offsetY] = resource.offset || [0, 0];
 return {scale, angle, x: x * cos - y * sin + offsetX, y: x * sin + y * cos + offsetY};
}

// Resize the classic shell around its brow so the open visor keeps its eye line.
const classicHelmetFits = {
 'armory-open': [1.21, 1.13, 57, -72],
 helmet: [1.16, 1.11, 29, -50],
 watch_helmet: [1.12, 1.11, 30, -54]
};

export function classicHelmetTransform(resource, frame) {
 const t = spriteTransform(resource, frame);
 const fit = classicHelmetFits[resource.id];
 if (!fit) return t;
 const [width, height, browX, browY] = fit;
 return {...t, scaleX:t.scale * width, scaleY:t.scale * height,
  x:browX + (t.x - browX) * width, y:browY + (t.y - browY) * height};
}

export function heldItemTransform(resource, frame, slot, controller) {
 const bone = controller.rig.slots[slot];
 const weapon = slot.startsWith('weapon_');
 const worldAngle = weapon ? controller.weaponAngle : resource.angle || 0;
 const angle = worldAngle - controller.world[bone].angle;
 const [x, y] = controller.rig.sockets[slot].position;
 const result = spriteTransform(resource, frame, 0, angle);
 return {...result, x:result.x + x, y:result.y + y};
}

export function shieldTransform(resource, frame, controller) {
 const socket = controller.rig.sockets.shield;
 const hand = controller.world[socket.bone];
 const angle = (resource.upright ? 0 : hand.angle) + (resource.angle || 0);
 const t = spriteTransform(resource, frame, 0, angle);
 const [x, y] = socket.position;
 const cos = Math.cos(hand.angle), sin = Math.sin(hand.angle);
 return {...t, x:t.x + hand.x + x*cos - y*sin, y:t.y + hand.y + x*sin + y*cos};
}
