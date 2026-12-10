import {escapeText as e} from './company-ui.js?v=arena1';
import {fighterHealth} from './fighter-ui.js?v=arena1';
import {EVENTS} from './progression.js?v=expedition1';
import {WORLD_POINTS} from './world-map-data.js?v=expedition1';
import {expeditionCamp} from './expedition-ui.js';
const icon=(id)=>'<img alt="" src="assets/'+id+'">';
const zones=[
 ['hq','Штаб','camp-ui/icon-hq.webp',50,22,[['Дела компании','extra','council'],['Открыть отряд','camp-go','company']]],
 ['clinic','Лазарет','camp-ui/icon-clinic.webp',18,31,[['Лечить бойца','do','clinic']]],
 ['barracks','Казармы','camp-ui/icon-camp.webp',19,49,[['Отряд','camp-go','company'],['Отдых отряда','world-action','camp','rest']]],
 ['forge','Кузня','camp-ui/icon-forge.webp',82,31,[['Ремонт снаряжения','extra','workshop'],['Общий ремонт','world-action','camp','repair']]],
 ['training','Тренировка','camp-ui/icon-training.webp',81,51,[['Обучение','do','train'],['Учения','world-action','camp','drill'],['Навыки','camp-go','skills']]],
 ['stock','Склад','camp-ui/icon-stock.webp',17,76,[['Открыть кладовую','camp-go','items'],['Экипировка','do','gear']]],
 ['contracts','Контракты','camp-ui/icon-contracts.webp',50,77,[['Доска поручений','do','contracts'],['Афиша арены','do','arena']]],
 ['ritual','Ритуалы','camp-ui/icon-ritual.webp',82,77,[['Магия и мутации','do','folmer-build']]],
 ['road','Дороги','campaign-ui/icon-map.webp',50,94,[['Карта локации','do','settlement'],['Глобальная карта','do','settlement-map']]]
];
export function campHub({school,fighter,portrait,zone='forge'}){
 const z=zones.find(x=>x[0]===zone)||zones[3], s=school.state;
 const urgent=s.roster.find(f=>f.injuryDays>0)||s.roster.find(f=>f.hp<school.maxHp(f)||f.fatigue>=70);
 const event=EVENTS.find(x=>x.id===s.event?.type);
 const offers=school.localJobs();
 const place=WORLD_POINTS[school.worldPosition()];
 const firstBout=place.arena==='aurelia'&&!s.wins&&!s.losses&&school.available(fighter)&&!school.offer('practice').used;
 const primary=firstBout?'data-contract="practice"':place.arena?'data-do="arena"':'data-do="contracts"';
 const primaryLabel=firstBout?'Учебный бой':place.arena?'К боям на арене':'Местные поручения';
 const action=([label,key,value,id])=>'<button type="button" data-'+key+'="'+value+'"'+(id?' data-id="'+id+'"':'')+'>'+e(label)+' <span aria-hidden="true">›</span></button>';
 return `<section class="camp-hub" aria-label="Лагерь компании">
 <div class="camp-intro"><div><h1>Лагерь компании</h1><p>${e(place.name)}</p></div>
 <button class="camp-primary" ${primary}>${primaryLabel}</button></div>
 <div class="camp-scene" role="group" aria-label="Зоны лагеря">
 ${zones.map(([id,name,art,x,y])=>`<button type="button" class="camp-hotspot" style="--x:${x}%;--y:${y}%" data-camp-zone="${id}" aria-pressed="${z[0]===id}">${icon(art)}<span>${name}</span></button>`).join('')}</div>
 <article class="camp-frame camp-zone" id="camp-zone" tabindex="-1"><h2>${icon(z[2])} ${z[1]}</h2><div class="camp-zone-actions">${z[5].map(action).join('')}</div></article>
 <div class="camp-top"><article class="camp-frame camp-roster"><h2>Бойцы <small>${s.roster.length}/6</small></h2><div class="camp-faces">${s.roster.map(f=>{const {hp,maxHp}=fighterHealth(school,f);return `<button data-select="${e(f.id)}" aria-pressed="${f.id===fighter.id}" title="${e(school.status(f))}"><span class="camp-face">${portrait(f)}</span><strong>${e(f.name)}</strong><progress value="${hp}" max="${maxHp}" aria-label="Здоровье"></progress><small>${hp}/${maxHp} · ${f.fatigue}%</small><small>${e(school.status(f))}</small></button>`}).join('')}</div></article>
 <article class="camp-frame camp-alert"><h2>События лагеря</h2>${event?`<strong>${e(event.title)}</strong><button data-extra="event">Подробнее ›</button>`:urgent?`<strong>${e(urgent.name)} · ${e(school.status(urgent))}</strong><p>Здоровье ${fighterHealth(school,urgent).hp}/${school.maxHp(urgent)} · усталость ${urgent.fatigue}%</p><button data-camp-heal="${e(urgent.id)}">В лазарет ›</button>`:'<p>Новых событий нет.</p>'}</article></div>
 <details class="camp-frame camp-works"><summary>Доступные поручения · ${offers.length}</summary><div class="camp-contracts">
 ${offers.slice(0,3).map(j=>`<button class="camp-contract" data-do="contracts" data-job="${e(j.id)}"><strong>${e(j.title)}</strong><span>${j.pay} ден. · ${j.days} дн.</span></button>`).join('')||'<p>Новых поручений здесь нет.</p>'}
 <button data-do="contracts">Все поручения</button></div></details>
 <details class="camp-frame camp-works"><summary>Работы и улучшения лагеря</summary>${expeditionCamp(school,fighter)}</details>
 </section>`;
}
