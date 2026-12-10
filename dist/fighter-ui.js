export const STAT_HELP = {
  strength: 'Увеличивает урон от ударов.',
  technique: 'Увеличивает урон и шанс блока.',
  endurance: 'Повышает максимальное здоровье.',
  agility: 'Ускоряет атаки.',
  will: 'Снижает риск получить критический удар.',
  breath: 'Ускоряет восстановление выносливости в бою.',
};

export function fighterHealth(school, fighter) {
  const maxHp = school.maxHp(fighter);
  const hp = Math.max(0, Math.min(maxHp, Math.ceil(fighter.hp)));
  return {hp,maxHp};
}

export function fighterVitals(school, fighter) {
  const {hp,maxHp} = fighterHealth(school,fighter);
  const stamina = Number((100 - fighter.fatigue * .45).toFixed(2));
  const bar = (label, current, max, kind) =>
    `<div class="vital ${kind}"><span>${label} <strong>${current} / ${max}</strong></span>
    <progress aria-label="${label}" value="${current}" max="${max}"></progress></div>`;
  return `<div class="fighter-vitals">${bar('Здоровье',hp,maxHp,'health')}
    ${bar('Выносливость на старте боя',stamina,100,'stamina')}</div>`;
}
