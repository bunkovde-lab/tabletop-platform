export const CLASSIC_BODY = 'folmer-reference-v1';

const MATERIALS = {
 steel: [255,255,255],
 silver: [209,237,255],
 brass: [255,213,151],
 iron: [164,183,203],
 tide: [146,212,225],
 ash: [255,158,145],
 hide: [218,167,123],
};
const QUALITY = {
 base: [255,255,255], rough: [192,179,159], common: [255,255,255],
 fine: [230,255,219], master: [213,236,255], named: [255,227,171],
};
const STYLES = {
 'sword-2': 'falx', sica: 'sica', cleaver: 'falx',
 'trident-2': 'fork', 'trident-light': 'pike', 'trident-long': 'pike',
 'shield-2': 'tower', buckler: 'buckler', tower: 'tower',
 'armor-1':'shoulder', leather:'manica', cuirass:'cuirass', 'helmet-open':'open', 'greaves-leather':'watch',
};
const FINISHES = {
 'sword-1':'silver','sword-2':'brass',sica:'hide',cleaver:'iron',
 'trident-1':'silver','trident-2':'brass','trident-light':'hide','trident-long':'iron',
 'shield-1':'silver','shield-2':'brass',buckler:'iron',tower:'ash',
 'net-1':'hide','net-2':'brass','net-light':'tide','net-heavy':'iron',
 'armor-1':'hide','armor-2':'silver',leather:'ash',cuirass:'brass',
 'helmet-open':'silver','helmet-closed':'iron','greaves-leather':'hide','greaves-bronze':'brass',
};

const pair = (first, second, id) => [[first,id],[second,id]];
export function equipmentParts(slot, role, item) {
  const style = item?.style || STYLES[item?.id];
  if(slot==='weapon') {
    const weapon = role==='retiarius' ? {pike:'armory-pike',fork:'armory-fork'}[style] || 'spear'
      : {sica:'armory-sica',falx:'armory-falx',mace:'armory-mace'}[style] || 'sword';
    return [['weapon_r',weapon]];
  }
  if(slot==='offhand') {
    if(role==='retiarius')return item?.id?[['shield','armory-hook']]:[];
    return [['shield',{buckler:'buckler',tower:'armory-tower'}[style]||'shield']];
  }
  if(!item?.id)return [];
  if(slot==='helmet')return [['helmet',style==='open'?'armory-open':style==='watch'?'watch_helmet':'helmet']];
  if(slot==='legs')return [
    ...pair('shin_armor_l','shin_armor_r',style==='watch'?'watch_greave':'greave'),
    ...pair('boot_l','boot_r',style==='watch'?'watch_boot':'boot'),
  ];
  if(style==='shoulder')return pair('shoulder_armor_l','shoulder_armor_r','shoulder');
  if(style==='manica')return [['shoulder_armor_l','watch_shoulder'],['bracer_l','watch_bracer']];
  if(style==='quilt')return [['chest_armor','watch_chest'],['waist_armor','watch_waist']];
  if(style==='cuirass')return [['chest_armor','chest'],...pair('shoulder_armor_l','shoulder_armor_r','shoulder')];
  const watch = style==='watch';
  return [
    ['chest_armor',watch?'watch_chest':'chest'],
    ['waist_armor',watch?'watch_waist':'waist'],
    ...pair('shoulder_armor_l','shoulder_armor_r',watch?'watch_shoulder':'shoulder'),
    ...pair('bracer_l','bracer_r',watch?'watch_bracer':'bracer'),
    ...pair('thigh_armor_l','thigh_armor_r',watch?'watch_thigh':'thigh_guard'),
  ];
}

export function equipmentTint(item) {
  const material = MATERIALS[item?.finish || FINISHES[item?.id]] || MATERIALS.steel;
  const quality = QUALITY[item?.quality] || QUALITY.base;
  return material.map((channel,index)=>Math.round(channel*quality[index]/255));
}

export function classicEquipment(profile) {
  const role = profile.role || (profile.heavy?'murmillo':'retiarius');
  const visual = profile.visualEquipment || {};
  const slots = {waist_armor:{id:'waist'}};
  for (const slot of ['weapon','offhand','armor','helmet','legs']) {
    const item = visual[slot];
    const condition = item?.condition ?? 100;
    const tint = equipmentTint(item);
    for (const [rigSlot,id] of equipmentParts(slot,role,condition===0?null:item)) {
      slots[rigSlot]={id,tint:condition===0?[255,255,255]:tint,condition:condition===0?100:condition};
    }
  }
  return slots;
}
