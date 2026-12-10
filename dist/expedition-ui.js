import {WORLD_POINTS} from './world-map-data.js';
import {FACILITIES,JOB_BY_ID,JOB_KINDS,PLACES,REGIONS} from './expedition-data.js';

const e=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const place=id=>WORLD_POINTS[id].name;
const button=(label,action,id,disabled=false)=>
 `<button data-world-action="${action}" data-id="${id}"${disabled?' disabled':''}>${label}</button>`;

export function contractBoard(school){
 const {state}=school,w=state.world;
 const offers=school.localJobs();
 const active=w.active.map(entry=>{
  const j=JOB_BY_ID[entry.id],action=school.worldJobAction(entry);
  const target=entry.surveyed?j.origin:j.target;
  const label={deliver:'Выполнить',survey:'Провести разведку',duel:'Подготовить поединок'}[action];
  return `<article class="alpha-panel world-job">
    <h3>${j.title}</h3><p>${j.description}</p><p>${place(target)} · до дня ${entry.deadline} · ${j.pay} ден.</p>
    <div class="alpha-actions">${action?button(label,action,j.id):`<button data-world-focus="${target}">Показать цель</button>`}${button('Оставить','abandon',j.id)}</div>
  </article>`;
 });
 const local=offers.map(j=>`<article class="alpha-panel world-job" data-job-card="${e(j.id)}" tabindex="-1">
   <small>${JOB_KINDS[j.kind]} · ${place(j.target)}</small><h3>${j.title}</h3><p>${j.description}</p>
   <p>${j.days} дн. · ${j.pay} ден.${j.cost?' · расходы '+j.cost+' ден.':''}${j.fame?' · слава от '+j.fame:''}</p>
   ${school.worldJobBlock(j)?'<small>'+school.worldJobBlock(j)+'</small>':''}${button('Принять','accept',j.id,w.active.length>=2||!!school.worldJobBlock(j))}
  </article>`);
 return `<section class="alpha-page world-board"><div class="alpha-heading">
   <div><h1>Поручения</h1><p>${place(w.position)} · выполнено ${w.archive.filter(j=>j.result==='won').length}</p></div>
   <button data-do="settlement-map">К карте</button></div>
   <h2>В работе · ${w.active.length}/2</h2><div class="world-grid">${active.join('')||'<p>Активных поручений нет.</p>'}</div>
   <h2>Местная доска</h2><div class="world-grid">${local.join('')||'<p>Новых поручений здесь сейчас нет.</p>'}</div>
   ${w.archive.length?`<details><summary>Архив · ${w.archive.length}</summary><ul>${w.archive.map(j=>
     '<li>'+e(JOB_BY_ID[j.id].title)+' · день '+j.day+' · '+{won:'выполнено',failed:'провалено',expired:'срок прошёл',abandoned:'оставлено'}[j.result]+'</li>').join('')}</ul></details>`:''}
 </section>`;
}

export function expeditionCamp(school,fighter){
 const w=school.state.world;
 const actions=[
  ['rest','Отдых отряда','Восстановить здоровье и снять усталость за день.'],
  ['repair','Общий ремонт','Починить надетые предметы всей компании за день.'],
  ['drill','Учения · '+e(fighter.name),'Получить опыт за день и немного устать.'],
 ];
 return `<section class="alpha-page world-camp"><h2>Работы на стоянке</h2>
  <div class="world-grid">${actions.map(([id,label,detail])=>`<article class="alpha-panel"><h3>${label}</h3>
   <p>${detail}</p><p>Доплата ${school.campActivityCost(id)} ден. · содержание ${school.upkeep()} ден.</p>
   ${button('Начать','camp',id)}</article>`).join('')}</div>
  <h2>Походное оснащение</h2><div class="world-grid">${Object.entries(FACILITIES).map(([id,facility])=>
   `<article class="alpha-panel"><h3>${facility.name} · ${w.camp[id]}/2</h3><p>${facility.detail}</p>
   ${button(w.camp[id]>=2?'Оснащено':'Улучшить · '+school.campUpgradeCost(id)+' ден.','upgrade',id,w.camp[id]>=2||school.state.gold<school.campUpgradeCost(id))}</article>`).join('')}</div></section>`;
}

export function regionalStanding(school){
 const world=school.state.world;
 return `<article class="alpha-panel"><h2>Отношения с округами</h2><ul>${Object.entries(REGIONS).map(([id,name])=>
  '<li>'+name+' · '+world.standing[id]+'</li>').join('')}</ul>
  <p>Посещено ${world.visited.length} из ${Object.keys(PLACES).length}</p></article>`;
}
