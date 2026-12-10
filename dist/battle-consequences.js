import {itemSpec} from './shop.js?v=expedition1';

export const INJURY_LABELS = {
  head: 'голова',
  body: 'корпус',
  arms: 'руки',
  legs: 'ноги',
};

export function worstZone(combatant) {
  return Object.keys(INJURY_LABELS).reduce((worst, zone) =>
    (combatant.zones?.[zone] ?? 0) > (combatant.zones?.[worst] ?? 0) ? zone : worst, null);
}

export function applyBattleWear(school, fighter, combatant, {fought, danger, workshop, policy, localized}) {
  if (!fought) return [];
  const baseWear = Math.max(2, 8 + danger * 2 - workshop * 2 - policy);
  const zoneWear = {
    weapon: Math.min(8, Math.floor(combatant.hits / 2)),
    offhand: Math.min(8, combatant.blocks) + Math.floor((combatant.zones?.arms ?? 0) * 2),
    armor: Math.floor((combatant.zones?.body ?? 0) * 3),
    helmet: Math.floor((combatant.zones?.head ?? 0) * 3),
    legs: Math.floor((combatant.zones?.legs ?? 0) * 3),
  };
  const changes = [];
  for (const [slot, id] of Object.entries(fighter.equipment)) {
    if (!id) continue;
    const item = school.item(id);
    const before = item.condition;
    item.condition = Math.max(0, before - (slot==='offhand'?(combatant.shieldDamage||0):0) - baseWear - (localized ? (zoneWear[slot] || 0) : 0));
    if (item.condition < before) {
      changes.push({name: itemSpec(item).name, loss: before - item.condition, condition: item.condition});
    }
  }
  return changes;
}
