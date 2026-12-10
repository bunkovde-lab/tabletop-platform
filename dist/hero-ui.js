import {fighterVitals,STAT_HELP} from './fighter-ui.js';
import {BRANCH_TALENTS,PERK_PATHS} from './perk-branches.js';
import {STAT_NAMES,ROLES} from './school.js?v=expedition1';
import {BACKGROUNDS} from './recruits.js?v=expedition1';
import {TRAITS,TALENTS,ALL_TALENTS} from './progression.js?v=expedition1';
import {CATALOG,QUALITIES,SLOTS,itemSpec} from './shop.js?v=expedition1';
import {perkStatus} from './interface-extras.js?v=interaction1';
import {escapeText as e} from './company-ui.js?v=expedition1';
import {armoryIcon,slotIcon} from './armory-icons.js';

const labelSlot = (fighter,slot) => slot==='offhand' ?
  (fighter.role==='retiarius'?'Сковывание':'Щит') : SLOTS[slot];

function silhouette(school,fighter,canvas,headPicker) {
  return `<section class="hero-look alpha-panel">
    ${headPicker(fighter)}
    ${canvas(fighter)}
    <h2>На бойце</h2>
    <div class="hero-slots">${Object.keys(SLOTS).map(slot=>{
      const equipped=school.gear(fighter,slot);
      return `<button data-slot="${slot}">${slotIcon(school,fighter,slot)}
        <span><small>${labelSlot(fighter,slot)}</small><strong>${e(equipped?.name||school.baseEquipment(fighter,slot)||'Свободно')}</strong>
        ${equipped?`<small style="color:${equipped.color}">${equipped.qualityName} · ${equipped.condition}%</small>`:''}</span></button>`;
    }).join('')}</div>
  </section>`;
}

function inventory(school,{trader,category,quality,availableOnly,compatibleOnly,fighter}) {
  const offers=trader?CATALOG.flatMap(item=>QUALITIES.map(q=>school.shopOffer(item.id,q.id,true))):
    school.state.inventory.map(item=>({...itemSpec(item),item}));
  const visible=offers.filter(item=>(category==='all'||item.slot===category)&&
    (quality==='all'||item.quality===quality)&&
    (!trader||item.listed&&(!availableOnly||(!item.sold&&!item.locked)))&&
    (!compatibleOnly||item.role==='all'||item.role===fighter.role));
  const options=(entries,current)=>entries.map(([id,label])=>
    `<option value="${id}"${id===current?' selected':''}>${label}</option>`).join('');
  const market=school.worldMarket();
  return `<section class="alpha-panel hero-inventory"><div class="alpha-heading">
    <h2>${trader?e(market?.market||'Полевой лагерь'):'Кладовая компании'}</h2>
    <button data-do="toggle-trader">${trader?'К кладовой':'К торговцу'}</button>
    </div><div class="hero-filters">
      <label>Категория<select id="category">${options([['all','Все'],...Object.entries(SLOTS)],category)}</select></label>
      <label>Качество<select id="quality">${options([['all','Все'],...QUALITIES.map(q=>[q.id,q.name])],quality)}</select></label>
      <label class="hero-check"><input id="compatible-only" type="checkbox"${compatibleOnly?' checked':''}> Подходит герою</label>
      ${trader?`<label class="hero-check"><input id="available-only" type="checkbox"${availableOnly?' checked':''}> В продаже</label>`:''}
    </div>
    <p class="alpha-muted">${visible.length} / ${offers.length} · ${trader?(market?'Казна '+school.state.gold+' ден. · поставка через '+(3-(school.state.day-1)%3)+' дн.':'В этой точке нет торговли.'):'Общий инвентарь'}</p>
    <div class="hero-items">${visible.map(item=>{
      const owner=item.item&&school.state.roster.find(member=>Object.values(member.equipment).includes(item.item.id));
      const status=item.sold?'Продано':item.locked?'Слава '+item.fame:owner?'Надето · '+owner.name:'';
      return `<button data-item="${e(item.item?.id||item.id)}" data-trader="${trader}" data-quality="${item.quality}" class="armory-item">
        ${armoryIcon(item)}<strong>${e(item.name)}</strong><small style="color:${item.color}">${item.qualityName}</small>
        <small>${trader?item.price+' ден.':item.condition+'%'}${status?' · '+e(status):''}</small></button>`;
    }).join('')||(trader||offers.length?'<p>Вещей с такими фильтрами нет.</p>':'<p>Кладовая пока пуста.</p>')}</div>
  </section>`;
}

function overview(school,fighter){
  const profile=school.profile(fighter);
  const origin=BACKGROUNDS.find(background=>background.id===fighter.background);
  const traitNames=[fighter.trait,fighter.quirk].filter(Boolean).map(id=>e(TRAITS[id]?.name));
  const learned=ALL_TALENTS.filter(perk=>fighter.talents.includes(perk.id));
  const stats=Object.entries(STAT_NAMES).map(([id,label])=>
    `<div><dt>${label}</dt><dd>${fighter.stats[id]}</dd><dd class="stat-note">${STAT_HELP[id]}</dd></div>`).join('');
  const effects=[
    ['Урон','×'+profile.damageScale.toFixed(2)],['Темп','×'+(1/profile.tempo).toFixed(2)],
    ['Снижение урона',Math.round(profile.damageReduction*100)+'%'],['Вес экипировки',profile.weight],
  ];
  const rows=entries=>entries.map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join('');
  return `<section class="alpha-panel hero-overview">
    <h2>Характеристики</h2><dl class="hero-stat-guide">${stats}</dl>
    <h2>В бою</h2><dl class="alpha-stats">${rows(effects)}</dl><p class="alpha-muted">Тяжёлое снаряжение замедляет атаки и восстановление выносливости.</p>
    <p>${e(origin?.name)} · ${traitNames.join(' · ')}</p>
    <h2>Изученные перки</h2><p>${learned.length?learned.map(perk=>e(perk.name)).join(' · '):'Пока нет'}</p>
    <div class="alpha-actions"><button data-extra="growth"><img class="icon" src="assets/campaign-ui/icon-knowledge.webp" alt="">Повышения${fighter.growth.length?' · '+fighter.growth.length:''}</button>
      <button data-do="train"><img class="icon" src="assets/ui/train.svg" alt="">Обучить</button><button data-do="clinic"><img class="icon" src="assets/campaign-ui/icon-health.webp" alt="">Лечение</button><button data-extra="workshop"><img class="icon" src="assets/ui/gear.svg" alt="">Ремонт</button></div>
  </section>`;
}

function skills(school,fighter){
 const card=perk=>{
  const status=perkStatus(school,fighter,perk);
  return `<button data-perk="${perk.id}" class="hero-perk ${status.state}"><strong>${e(perk.name)}</strong><small>${e(status.label)}</small></button>`;
 };
 return `<section class="alpha-panel hero-perks"><div class="alpha-heading">
   <h2>Перки и навыки</h2><button data-do="folmer-build">Трактаты, магия и мутации</button></div>
   <p>Свободных очков: ${school.talentPoints(fighter)}</p>
   ${Object.entries(PERK_PATHS).map(([id,path])=>`<h3>${path.name}</h3><p>${path.detail}</p><div class="hero-perk-tier">${BRANCH_TALENTS.filter(perk=>perk.branch===id).map(card).join('')}</div>`).join('')}
   <details><summary>Общие перки и приёмы школ</summary>
   ${[...new Set(TALENTS.map(perk=>perk.tier))].map(tier=>`<h3>Ступень ${tier}</h3><div class="hero-perk-tier">${TALENTS.filter(perk=>perk.tier===tier).map(card).join('')}</div>`).join('')}
   </details></section>`;
}
export function heroView(options) {
  const {school,fighter,canvas,headPicker,selectBar,tab}=options;
  return `<section class="alpha-page hero-page">
    <header class="hero-heading"><div><h1>${e(fighter.name)}</h1>
      <p>${ROLES[fighter.role]} · Уровень ${fighter.level} · Опыт ${fighter.xp}/${school.xpGoal(fighter)}</p>
      <p>${e(school.status(fighter))} · Усталость ${fighter.fatigue}%</p></div>
      ${selectBar()}</header>
    ${fighterVitals(school,fighter)}
    <nav class="hero-tabs" aria-label="Разделы героя">${[['overview','Обзор'],['items','Снаряжение'],['skills','Навыки']].map(([id,label])=>
      `<button data-hero-tab="${id}" aria-pressed="${tab===id}">${label}</button>`).join('')}</nav>
    ${tab==='skills'?skills(school,fighter):`<div class="hero-layout">
      ${tab==='items'?silhouette(school,fighter,canvas,headPicker)+inventory(school,options):overview(school,fighter)+silhouette(school,fighter,canvas,headPicker)}
    </div>`}
  </section>`;
}
