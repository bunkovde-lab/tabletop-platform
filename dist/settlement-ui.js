import {PLACES,REGIONS} from './expedition-data.js';
import {WORLD_POINTS} from './world-map-data.js?v=expedition1';
import {ARENAS} from './journey.js?v=expedition1';

const A='assets/campaign-ui/';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=id=>'<img src="'+A+id+'.webp" alt="">';
const CONFIG={
 aurelia:{title:'Торговый город',intro:'Каменные улицы ведут к Пепельному двору. Здесь компания ищет работу, пополняет состав и готовится к следующим выступлениям.',district:'Городские ворота'},
 lyssa:{title:'Речная переправа',intro:'У пристани встречаются торговцы и путники. Соляной причал принимает выступления, а компания может восстановить силы перед дорогой.',district:'Пристань'},
 vesper:{title:'Горная крепость',intro:'За стенами Чёрного перевала укрываются бойцы и путники. Арена высокогорья испытывает их выносливость.',district:'Крепостные ворота'}
};
export function settlementInfo(school){
 const id=school.worldPosition?.()||school.state.circuit.location,point=WORLD_POINTS[id],arena=ARENAS.find(a=>a.id===id),place=PLACES[id];
 if(!point||!place||!school.state.world)return null;
 const config=CONFIG[id]||{title:point.kind,intro:point.brief,district:REGIONS[place.region]};
 return {...config,point,arena,place,art:A+place.art+'.webp'};
}
export function settlementServices(school,f){
 const info=settlementInfo(school);
 const ready=school.available(f),heal=school.clinicCost(f),repair=school.repairCost(f);
 const jobs=school.state.roster.filter(g=>g.task?.kind==='clinic').length,places=school.state.buildings.clinic;
 return [
 {id:'jobs',name:'Доска поручений',icon:'icon-contract',attr:'data-do="contracts"',description:'Местные заказы, сроки, цели и расчёт.',detail:'В работе: '+school.state.world.active.length+'/2'},
 ...(info.arena?[{id:'arena' ,name:'Арена и контракты',icon:'icon-arena',attr:'data-do="arena"',description:'Выбрать поединок и узнать условия выступления.',detail:ready?'Боец готов к бою':school.status(f)}]:[]),
 ...(info.place.market?[{id:'market',name:'Торговые ряды',icon:'icon-coins',attr:'data-do="settlement-market"',description:'Купить оружие и броню у действующего торговца.',detail:'Казна: '+school.state.gold+' ден.'},
 {id:'recruit',name:'Таверна · найм',icon:'icon-company',attr:'data-extra="recruit"',description:'Знакомство с доступными кандидатами и условиями найма.',detail:'В компании: '+school.state.roster.length}]:[]),
 {id:'clinic',name:'Лечебница',icon:'icon-health',attr:'data-do="clinic"',description:'Лечение травм и восстановление выбранного бойца.',detail:'От '+heal+' ден. для выбранного бойца · '+jobs+'/'+places+' мест занято'},
 {id:'workshop',name:'Кузница',icon:'icon-character',attr:'data-extra="workshop"',description:'Ремонт имеющегося снаряжения и улучшение мастерской.',detail:repair?'Ремонт: '+repair+' ден.':'Ремонт не требуется'},
 {id:'training',name:'Учителя и школы',icon:'icon-knowledge',attr:'data-do="train"',description:'Назначить тренировку выбранной характеристики.',detail:'Обучение: '+school.trainingCost()+' ден.'},
 {id:'council',name:'Доска поручений',icon:'icon-contract',attr:'data-extra="council"',description:'Действующие события, покровители и цели убежища.',detail:school.state.event?'Есть событие':'Дела компании'},
 {id:'camp',name:'Убежище',icon:'icon-camp',attr:'data-do="school"',description:'Вернуться к бойцам и подготовке снаряжения.',detail:'Содержание: '+school.upkeep()+' ден. / день'}
 ];
}
export function settlementView({school,selected,canvas}){
 const info=settlementInfo(school);
 if(!info)return '<section class="settlement-unavailable"><p>В этом месте нет доступного поселения.</p><button data-do="settlement-map">Вернуться на карту</button></section>';
 const s=school.state,f=s.roster.find(g=>g.id===selected)||s.roster[0],services=settlementServices(school,f);
 return '<section class="settlement-screen" aria-label="Поселение"><div class="settlement-landscape" style="--settlement-art:url(\''+esc(info.art)+'\')"><div class="settlement-top"><button class="settlement-action" data-do="settlement-map">'+icon('icon-map')+'На карту</button><span>'+esc(info.district)+'</span></div><div class="settlement-heading"><div class="settlement-type">'+esc(info.title)+' · Вольный Рель</div><h1>'+esc(info.point.name)+'</h1><p>'+esc(info.intro)+'</p><div class="settlement-status">День '+s.day+' · Слава '+s.fame+' · '+esc(info.arena?.name||REGIONS[info.place.region])+'</div></div></div><section class="settlement-services"><div class="settlement-service-heading"><h2>Заведения</h2><small>Доступные действия компании</small></div><div class="settlement-service-grid">'+services.map(x=>'<button class="settlement-service" '+x.attr+'><div class="settlement-service-icon">'+icon(x.icon)+'</div><div><strong>'+esc(x.name)+'</strong><p>'+esc(x.description)+'</p><small>'+esc(x.detail)+'</small></div><span class="settlement-chevron" aria-hidden="true">›</span></button>').join('')+'</div></section><aside class="settlement-roster"><h2>Компания · '+s.roster.length+'</h2><p>Выбери бойца для лечения, тренировки, ремонта и арены.</p>'+s.roster.map(g=>'<button class="settlement-fighter" data-select="'+esc(g.id)+'" aria-pressed="'+(f.id===g.id)+'"><div class="settlement-portrait">'+canvas(g)+'</div><div><strong>'+esc(g.name)+'</strong><small>Ур. '+g.level+' · '+Math.ceil(g.hp)+' / '+school.maxHp(g)+'</small><small>'+esc(school.status(g))+'</small></div></button>').join('')+'<div class="settlement-economy">'+icon('icon-coins')+'<span>Казна<strong>'+s.gold+' ден.</strong></span></div><div class="settlement-economy">'+icon('icon-day')+'<span>Содержание<strong>'+school.upkeep()+' ден. / день</strong></span></div></aside></section>';
}
