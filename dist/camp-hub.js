import {escapeText as e} from './company-ui.js?v=arena1';
import {fighterHealth} from './fighter-ui.js?v=arena1';
import {EVENTS} from './progression.js?v=expedition1';
import {WORLD_POINTS} from './world-map-data.js?v=expedition1';
import {expeditionCamp} from './expedition-ui.js';
const icon=(id)=>'<img alt="" src="assets/'+id+'">';
const zones=[
 ['hq','Штаб','campaign-ui/icon-company.webp',50,13,'Управление компанией, покровители и цели.',[['Дела компании','extra','council'],['Открыть отряд','camp-go','company']]],
 ['clinic','Лазарет','ui/clinic.svg',20,29,'Лечение выбранного бойца и расширение лечебницы.',[['Лечить бойца','do','clinic']]],
 ['barracks','Казармы','ui/helmet.svg',22,49,'Состав и восстановление бойцов.',[['Отряд','camp-go','company'],['Отдых отряда','world-action','camp','rest']]],
 ['forge','Кузня','ui/gear.svg',79,29,'Ремонт и обслуживание экипировки.',[['Ремонт снаряжения','extra','workshop'],['Общий ремонт','world-action','camp','repair']]],
 ['training','Тренировка','ui/train.svg',77,49,'Обучение и полевые учения.',[['Обучение','do','train'],['Учения','world-action','camp','drill'],['Навыки','camp-go','skills']]],
 ['stock','Склад','campaign-ui/icon-character.webp',21,73,'Кладовая компании и снаряжение.',[['Открыть кладовую','camp-go','items'],['Экипировка','do','gear']]],
 ['contracts','Контракты','campaign-ui/icon-contract.webp',50,79,'Местные поручения, сроки и награды.',[['Доска поручений','do','contracts'],['Афиша арены','do','arena']]],
 ['ritual','Ритуалы','campaign-ui/icon-knowledge.webp',79,73,'Магия, кровь и мутации.',[['Магия и мутации','do','folmer-build']]],
 ['road','Дороги','campaign-ui/icon-map.webp',50,94,'Путешествия и местные заведения.',[['На карту','do','settlement-map'],['Поселение','do','settlement']]]
];
export function campHub({school,fighter,portrait,zone='forge'}){
 const z=zones.find(x=>x[0]===zone)||zones[3], s=school.state;
 const urgent=s.roster.find(f=>f.injuryDays>0)||s.roster.find(f=>f.hp<school.maxHp(f)||f.fatigue>=70);
 const event=EVENTS.find(x=>x.id===s.event?.type);
 const offers=school.localJobs();
 const action=([label,key,value,id])=>'<button type="button" data-'+key+'="'+value+'"'+(id?' data-id="'+id+'"':'')+'>'+e(label)+' <span aria-hidden="true">›</span></button>';
 return `<section class="camp-hub" aria-label="Лагерь компании">
 <div class="camp-top"><article class="camp-frame camp-roster"><h2>Отряд <small>${s.roster.length}/6</small></h2><div class="camp-faces">${s.roster.map(f=>{const {hp,maxHp}=fighterHealth(school,f);return `<button data-select="${e(f.id)}" aria-pressed="${f.id===fighter.id}" title="${e(school.status(f))}"><span class="camp-face">${portrait(f)}</span><strong>${e(f.name)}</strong><progress value="${hp}" max="${maxHp}" aria-label="Здоровье"></progress><small>${hp}/${maxHp} · ${f.fatigue}%</small><small>${e(school.status(f))}</small></button>`}).join('')}</div></article>
 <article class="camp-frame camp-alert"><h2>События лагеря</h2>${event?`<strong>${e(event.title)}</strong><button data-extra="event">Подробнее ›</button>`:urgent?`<strong>${e(urgent.name)} · ${e(school.status(urgent))}</strong><p>Здоровье ${fighterHealth(school,urgent).hp}/${school.maxHp(urgent)} · усталость ${urgent.fatigue}%</p><button data-camp-heal="${e(urgent.id)}">В лазарет ›</button>`:'<p>Новых событий нет.</p>'}</article></div>
 <div class="camp-scene"><div class="camp-scene-heading"><h1>Лагерь компании</h1><small>${e(WORLD_POINTS[school.worldPosition()].name)}</small></div>
 ${zones.map(([id,name,art,x,y])=>`<button type="button" class="camp-hotspot" style="--x:${x}%;--y:${y}%" data-camp-zone="${id}" aria-pressed="${z[0]===id}">${icon(art)}<span>${name}</span></button>`).join('')}</div>
 <div class="camp-bottom"><article class="camp-frame camp-contracts"><h2>Доступные контракты <small>${offers.length}</small></h2>${offers.slice(0,3).map(j=>`<button class="camp-contract" data-do="contracts"><strong>${e(j.title)}</strong><small>${e(j.description)}</small><span>${j.pay} ден. · ${j.days} дн.</span></button>`).join('')||'<p>Новых поручений здесь нет.</p>'}<button data-do="contracts">Все поручения ›</button></article>
 <article class="camp-frame camp-zone"><h2>${icon(z[2])} ${z[1]}</h2><p>${z[5]}</p><div class="camp-zone-actions">${z[6].map(action).join('')}</div><button data-camp-zone="ritual" class="camp-quick">Ритуалы ›</button><button data-do="folmer-build" class="camp-quick">Магия и мутации</button></article></div>
 <details class="camp-frame camp-works"><summary>Работы и улучшения лагеря</summary>${expeditionCamp(school,fighter)}</details>
 </section>`;
}
