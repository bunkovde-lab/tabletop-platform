import {BRANCH_TALENTS,PERK_PATHS} from './perk-branches.js';
import {ALL_TALENTS,TALENTS} from './progression.js?v=expedition1';
import {ROLES,STAT_NAMES} from './school.js?v=expedition1';
import {escapeText as e} from './company-ui.js?v=arena1';

const STATUS = {available:'Доступен',learned:'Изучен',locked:'Закрыт'};
const sprite = id => `<svg aria-hidden="true" focusable="false"><use href="assets/ui/perks.svg?v=1#${id}"></use></svg>`;

export function perkState(school,fighter,perk) {
  const gates = [];
  if (perk.require) {
    const parent = ALL_TALENTS.find(node => node.id === perk.require);
    gates.push({met:fighter.talents.includes(parent.id),label:`Изучить «${parent.name}»`});
  }
  if (perk.stat) {
    const stat = fighter.stats[perk.stat];
    gates.push({met:stat>=perk.minimum,label:`${STAT_NAMES[perk.stat]} не ниже ${perk.minimum} (сейчас ${stat})`});
  }
  if (perk.role) gates.push({met:fighter.role===perk.role,label:`Класс «${ROLES[perk.role]}»`});
  if (perk.exclusive) {
    const other = ALL_TALENTS.find(node => node.id === perk.exclusive);
    gates.push({met:!fighter.talents.includes(other.id),label:`Несовместим с «${other.name}»`});
  }
  if (perk.tier>1) gates.push({met:fighter.talents.length>=perk.tier-1,label:
    `Вложить ${perk.tier-1} очк. в навыки (вложено ${fighter.talents.length})`});
  const points = school.talentPoints(fighter);
  const learned = fighter.talents.includes(perk.id);
  if (!learned) gates.push({met:points>0,label:`Нужно 1 свободное очко (свободно ${points})`});
  const state = learned?'learned':gates.every(gate=>gate.met)?'available':'locked';
  return {state,label:STATUS[state],allowed:state==='available',gates};
}

function crest(perk,state) {
  return `<span class="perk-crest">
    ${sprite(perk.id)}
    <span class="perk-mark">${sprite('status-'+state)}</span>
  </span>`;
}

export function perkTree(school,fighter) {
  const count = school.talentPoints(fighter);
  const node = perk => {
    const state = perkState(school,fighter,perk);
    return `<button type="button" data-perk="${perk.id}" data-perk-state="${state.state}" class="hero-perk">
      ${crest(perk,state.state)}
      <strong>${e(perk.name)}</strong>
      <small class="perk-state-text">${state.label}</small>
    </button>`;
  };
  return `<section class="alpha-panel hero-perks">
    <div class="alpha-heading">
      <div><h2>Дерево навыков</h2><p class="perk-balance${count?' has-points':''}">Свободных очков: <strong>${count}</strong></p></div>
      <button data-do="folmer-build">Трактаты, магия и мутации</button>
    </div>
    <div class="perk-branches">${Object.entries(PERK_PATHS).map(([id,path]) => `<section class="perk-branch">
      <h3>${e(path.name)}</h3>
      <p>${e(path.detail)}</p>
      <ol class="perk-path">${BRANCH_TALENTS.filter(perk=>perk.branch===id).map(perk=>`<li>${node(perk)}</li>`).join('')}</ol>
    </section>`).join('')}</div>
    <section class="perk-general">
      <h3>Общие навыки</h3>
      <p>Следующая ступень открывается после вложения очков. Требования указаны у каждого навыка.</p>
      ${[...new Set(TALENTS.map(perk=>perk.tier))].map(tier=>`<section class="perk-step">
        <h4>Ступень ${tier}</h4>
        <div class="perk-step-nodes">${TALENTS.filter(perk=>perk.tier===tier).map(node).join('')}</div>
      </section>`).join('')}
    </section>
  </section>`;
}

export function perkDetails(school,fighter,id) {
  const perk = ALL_TALENTS.find(perk=>perk.id===id);
  if (!perk) return null;
  const state = perkState(school,fighter,perk);
  return {perk,state,body:`<div class="perk-detail" data-perk-state="${state.state}">
    <div class="perk-detail-summary">${crest(perk,state.state)}<div><strong class="perk-state-text">${state.label}</strong>
      <small>${e(perk.branch?PERK_PATHS[perk.branch].name:'Общие навыки')} · Ступень ${perk.tier}</small></div></div>
    <p>${e(perk.description)}</p>
    ${state.gates.length?`<h3>Требования</h3><ul class="perk-gates">${state.gates.map(gate=>`<li data-met="${gate.met}">${e(gate.label)}</li>`).join('')}</ul>`:''}
  </div>`};
}
