import {fighterVitals,STAT_HELP} from './fighter-ui.js?v=arena1';
import {perkTree} from './perk-ui.js';
import {STAT_NAMES,ROLES} from './school.js?v=expedition1';
import {BACKGROUNDS} from './recruits.js?v=expedition1';
import {TRAITS,ALL_TALENTS} from './progression.js?v=expedition1';
import {CATALOG,QUALITIES,SLOTS,itemSpec} from './shop.js?v=expedition1';
import {escapeText as e} from './company-ui.js?v=roster-nav1';
import {armoryIcon,slotIcon} from './armory-icons.js';

const labelSlot = (fighter,slot) => slot==='offhand' ?
  (fighter.role==='retiarius'?'Сковывание':'Щит') : SLOTS[slot];

function silhouette(school,fighter,canvas) {
  return `<section class="hero-look alpha-panel">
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

export function heroView(options) {
  const {school,fighter,canvas,selectBar,tab}=options;
  const points = school.talentPoints(fighter);
  return `<section class="alpha-page hero-page">
    <header class="hero-heading"><div><button class="hero-back" data-do="company" aria-label="Назад к отряду">‹ Отряд</button><h1 tabindex="-1">${e(fighter.name)}</h1>
      <p>${ROLES[fighter.role]} · Уровень ${fighter.level} · Опыт ${fighter.xp}/${school.xpGoal(fighter)} · Очки перков ${points}</p>
      <p>${e(school.status(fighter))} · Усталость ${fighter.fatigue}%</p></div></header>
    ${selectBar()}
    ${fighterVitals(school,fighter)}
    <nav class="hero-tabs" aria-label="Разделы героя">${[['overview','Обзор'],['items','Снаряжение'],['skills','Навыки']].map(([id,label])=>
      `<button data-hero-tab="${id}" aria-pressed="${tab===id}">${label}${id==='skills'&&points?` <span class="skill-tab-points" aria-label="Свободных очков: ${points}">${points}</span>`:''}</button>`).join('')}</nav>
    ${tab==='skills'?perkTree(school,fighter):tab==='items'?
      `<div class="hero-layout">${silhouette(school,fighter,canvas)}${inventory(school,options)}</div>`:overview(school,fighter)}
  </section>`;
}
