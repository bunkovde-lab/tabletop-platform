import {SEASON_DAYS,LEAGUE_PRIZES} from './league.js';
import {fighterVitals} from './fighter-ui.js?v=arena1';
import {battleVenue,leagueLabel,opponentGear,opponentPortrait,opponentSummary} from './arena-ui.js?v=arena-season';
import {branchRequirement} from './perk-branches.js';
import {armoryIcon} from './armory-icons.js';
import {SLOTS,itemSpec,effectsText} from './shop.js?v=interaction1';
import {STAT_NAMES,ROLES,SAVE_KEY} from './school.js?v=arena-season';
import {ALL_TALENTS as TALENTS,TRAITS,EVENTS} from './progression.js?v=expedition1';
import {DOCTRINES,SPONSORS} from './legacy.js';
import {ARENAS} from './journey.js?v=arena-season';
import {originSummary} from './recruit-ui.js';
import {comparison} from './shop-ui.js?v=interaction1';
import {trainingView} from './training-ui.js?v=interaction1';
const icon=(name)=>`<img class="icon" src="assets/ui/${name}.svg" alt="">`;
export function perkStatus(s,f,t){if(f.talents.includes(t.id))return {allowed:false,label:'Изучен',state:'learned'};const requirement=branchRequirement(t,f,STAT_NAMES);if(requirement)return{allowed:false,label:requirement,state:'locked'};if(t.role&&t.role!==f.role)return{allowed:false,label:'Нужен класс: '+ROLES[t.role],state:'locked'};if(t.exclusive&&f.talents.includes(t.exclusive))return{allowed:false,label:'Несовместим с «'+TALENTS.find(p=>p.id===t.exclusive).name+'»',state:'locked'};if(f.talents.length<t.tier-1)return{allowed:false,label:'Нужно потратить '+(t.tier-1)+' очк.; потрачено '+f.talents.length,state:'locked'};if(!s.talentPoints(f))return{allowed:false,label:'Нет свободных очков перков',state:'locked'};return{allowed:true,label:'Доступен',state:'available'}}
export function installExtras(c){const {school:s,$,e,modal,render,fighter,canvas,save,go}=c;let chosen=localStorage.getItem('lanista-selected-perk')||null,growth=[];const button=(name,action,id='',disabled=false)=>`<button data-extra="${action}" data-id="${id}"${action==='growth-stat'?' aria-pressed="'+growth.includes(id)+'"':''}${disabled?' disabled':''}>${name}</button>`;const cards=items=>`<div class="detail-cards">${items.join('')}</div>`;
function open(title,body,actions=[]){modal(title,body,actions)}
function act(fn){try{fn();save();$('modal').close();render()}catch(err){open('Действие недоступно',`<p>${e(err.message)}</p>`)}}
function prepare(id, f=fighter(), stake=0){
 const o=s.offer(id);
 const reason=o.used?'Сегодня этот бой уже сыгран.':o.locked?'Требуется слава: '+o.requiredFame+'.':
   s.state.gold<o.fee?'Не хватает '+(o.fee-s.state.gold)+' ден. на взнос.':
   !s.available(f)?s.status(f)+'. Выбери другого бойца или вернись позже.':'Боец готов к выступлению.';
 const ready=s.available(f)&&!o.used&&!o.locked&&s.state.gold>=o.fee;
 const stakeOptions=['practice','cup'].includes(id)?'':`<label class="duel-choice">Ставка на победу
  <select id="arena-stake">${[0,25,50,100].map(n=>`<option value="${n}"${n===stake?' selected':''}${n&&n+o.fee>s.state.gold?' disabled':''}>${n?n+' ден. · выплата '+(n*2)+' ден.':'Без ставки'}</option>`).join('')}</select></label>`;
 const fighters=`<label class="duel-choice">Боец компании
   <select id="arena-fighter">${s.state.roster.map(g=>`<option value="${e(g.id)}" data-help="${e(s.status(g))} · Здоровье ${Math.ceil(g.hp)}/${s.maxHp(g)}"${g.id===f.id?' selected':''}>${e(g.name)}</option>`).join('')}</select></label>`;
 const payouts=[['Гонорар',o.appearance],['Премия за победу',o.prize],['Взнос',o.fee]];
 open(o.name,`<div class="duel-prep">
  ${battleVenue(o)}<p class="duel-arena">${e(o.difficulty)} · ${e(leagueLabel(s,o))}</p>
  ${fighters}
  <p class="duel-readiness${ready?' ready':''}">${e(reason)}</p>
  <figure class="duel-enemy"><figcaption class="arena-opponent-data">${opponentSummary(o)}</figcaption>
    ${opponentPortrait(o.opponent,canvas)}</figure>
  ${opponentGear(o)}
  ${fighterVitals(s,f)}
  <dl class="duel-terms">${payouts.map(([label,value])=>`<div><dt>${label}</dt><dd>${value} ден.</dd></div>`).join('')}</dl>
  ${stakeOptions}<p class="alpha-muted">При сдаче выплаты за бой сгорают.</p>
 </div>`,[
  ['Начать бой',()=>{s.begin(f.id,id,Number($('arena-stake')?.value||0));c.select(f.id);save();location.href='battle.html'},!ready],
 ]);
 $('arena-fighter').onchange=ev=>prepare(id,s.fighter(ev.target.value),Number($('arena-stake')?.value||0));
}
function training(f){
 open('Тренировочный двор · '+f.name,trainingView(s,f).replace(/<button[^>]*>[\s\S]*?<\/button>/,'')+
  `<p>Двор уровня ${s.state.buildings.yard}. Обучение прибавит до ${s.state.buildings.yard} к показателю.</p>`+
  button('Улучшить двор · '+s.upgradeCost('yard')+' ден.','upgrade','yard',s.state.buildings.yard>=3),
  [['Назначить обучение · '+s.trainingCost()+' ден.',()=>s.train(f.id,$('training-stat').value),!s.trainingStatus(f.id,'strength').allowed]]);
 $('training-stat').onchange=()=>{
  const state=s.trainingStatus(f.id,$('training-stat').value);
  $('training-reason').textContent=state.reason||'Обучение доступно. Завершится завтра.';
  $('actions').querySelector('button').disabled=!state.allowed;
 };
}
function clinic(f){const occupied=s.state.roster.filter(g=>g.task?.kind==='clinic'),cost=s.clinicCost(f);let reason=f.task?'Боец занят':f.hp>=s.maxHp(f)&&!f.injuryDays&&!f.fatigue?'Боец здоров и отдохнул':occupied.length>=s.state.buildings.clinic?'Нет свободных мест':s.state.gold<cost?'Не хватает '+(cost-s.state.gold)+' ден.':'';open('Лечебница',`<p>${occupied.length} из ${s.state.buildings.clinic} мест занято.</p>${occupied.map(g=>`<p>${e(g.name)}: ${g.task.days} дн.</p>`).join('')}<h3>${e(f.name)}</h3><p>Здоровье ${Math.ceil(f.hp)}/${s.maxHp(f)} · усталость ${f.fatigue}%</p><p>${e(reason||'Лечение доступно')}. Стоимость ${cost} ден.</p>`+button('Улучшить лечебницу · '+s.upgradeCost('clinic')+' ден.','upgrade','clinic',s.state.buildings.clinic>=3),[['Лечить выбранного бойца',()=>s.heal(f.id),!!reason]])}
function item(b,f,art){
 const buying=b.dataset.trader==='true';
 const raw=buying?null:s.item(b.dataset.item);
 if(!buying&&!raw)return;
 const g=buying?s.shopOffer(b.dataset.item,b.dataset.quality,true):itemSpec(raw);
 const owner=raw?s.state.roster.find(member=>Object.values(member.equipment).includes(raw.id)):null;
 const compatible=g.role==='all'||g.role===f.role;
 const buyBlock=!g.listed?'У местного торговца этой вещи нет.':g.sold?'Продано до следующей поставки.':
   g.locked?'Требуется слава: '+g.fame+'.':s.state.gold<g.price?'Не хватает '+(g.price-s.state.gold)+' ден.':'';
 const slotName=g.slot==='offhand'?(g.role==='retiarius'?'Сковывание':'Щит'):SLOTS[g.slot];
 const condition=g.condition===0?'Сломано. Численные бонусы отключены.':
   g.condition<35?'Сильный износ. Численные бонусы действуют на 70%.':'Бонусы действуют полностью.';
 let actions;
 if(buying)actions=[
   ['Купить в кладовую · '+g.price+' ден.',()=>s.buy(g.id,g.quality,true),!!buyBlock],
   ['Купить и надеть · '+g.price+' ден.',()=>{const n=s.buy(g.id,g.quality,true);s.equip(f.id,g.slot,n.id)},!!buyBlock||!compatible],
 ];
 else if(owner)actions=[['Снять с '+owner.name,()=>s.equip(owner.id,g.slot,null)]];
 else actions=[
   ['Надеть на '+f.name,()=>s.equip(f.id,g.slot,raw.id),!compatible],
   ['Продать · '+s.sellPrice(raw,true)+' ден.',()=>setTimeout(()=>{
    open('Продать «'+g.name+'»?',`<p>Торговец заплатит ${s.sellPrice(raw,true)} ден. Предмет уйдёт из кладовой.</p>
      <button data-item="${e(raw.id)}" data-trader="false">Назад к предмету</button>`,
     [['Подтвердить продажу',()=>s.sellItem(raw.id,true)]]);
   },0),!s.worldMarket()],
 ];
 const notes=[buying?buyBlock:owner?'Чтобы продать вещь, сними её с бойца.':!s.worldMarket()?'Продажа доступна у местного торговца.':'',
   !compatible?'Для надевания нужен класс «'+ROLES[g.role]+'».':''].filter(Boolean);
 open(g.name,`<div class="item-summary">${art(g)}<div><strong>${e(slotName)} · ${e(g.qualityName)}</strong>
   <p>Вес ${g.weight} · состояние ${g.condition}%</p><small>${condition}</small></div></div>
   <h3>Свойства при полной прочности</h3><ul class="item-property-list">${effectsText(g).map(value=>`<li>${e(value)}</li>`).join('')}</ul>
   ${owner?`<p>Надето на бойца ${e(owner.name)}.</p>`:''}
   ${compatible?`<h3>Замена для бойца ${e(f.name)}</h3>${comparison({school:s},f,g,true)}`:''}
   ${notes.map(note=>`<p class="notice">${e(note)}</p>`).join('')}`,actions);
}
function slot(f,id,art){
 const equipped=s.gear(f,id);
 const items=s.state.inventory.filter(i=>{const spec=itemSpec(i);return spec.slot===id&&(spec.role==='all'||spec.role===f.role)});
 const sources=[c.school.worldMarket()?button(icon('gear')+'К торговцу','slot-market',id):'',
   button('Кладовая','slot-stock',id)].join('');
 return `<p>Сейчас: <strong>${e(equipped?.name||s.baseEquipment(f,id)||'Свободно')}</strong></p>
  <div class="slot-links">${sources}</div>
  <h3>Подходящие вещи компании</h3><div class="inventory">${items.map(i=>{
    const g=itemSpec(i);
    const owner=s.state.roster.find(x=>Object.values(x.equipment).includes(i.id));
    return `<button data-item="${e(i.id)}" data-trader="false">${art(g)}<small>${e(g.name)} · ${owner?e(owner.name):'В кладовой'}</small></button>`;
  }).join('')||'<p>В этом слоте пока нет вещей.</p>'}</div>`;
}
function growthDialog(){const f=fighter(),g=f.growth[0],count=Math.min(3,Object.keys(STAT_NAMES).filter(k=>f.stats[k]<30).length);open('Характеристики · '+f.name,`${originSummary(f)}<p>Уровень ${f.level} · опыт ${f.xp}/${s.xpGoal(f)} · повышений ${f.growth.length}</p>${cards(Object.entries(STAT_NAMES).map(([id,name])=>button(`${growth.includes(id)?'Выбрано · ':''}${name}: ${f.stats[id]} · потенциал ${f.stars[id]}/3${g?' +'+g.rolls[id]:''}`,'growth-stat',id,!g||f.stats[id]>=30)))}<p>${g?'Выбери '+count+' разных показателя. Затем подтверди.':'Новых повышений пока нет. Обучение доступно в тренировочном дворе.'}</p><p>Черты: ${[f.trait,f.quirk].filter(Boolean).map(id=>e(TRAITS[id].name)+': '+e(TRAITS[id].description)).join(' · ')}</p>`,g?[['Подтвердить повышение',()=>{s.applyGrowth(f.id,growth);growth=[]},growth.length!==count]]:[])}
function recruit(){const market=s.market();open('Найм бойца',cards(market.candidates.map(f=>`<article>${canvas(f)}<h3>${e(f.name)}</h3><p>${ROLES[f.role]} · уровень ${f.level} · ${f.price} ден.</p>${originSummary(f)}<p>${Object.entries(STAT_NAMES).map(([id,n])=>n+' '+f.stats[id]+' · потенциал '+f.stars[id]+'/3').join('<br>')}</p>${button('Нанять','hire',f.id,s.state.gold<f.price||s.state.roster.length>=6)}</article>`)))}
function league(){
 const l=s.state.league;
 const table=s.leagueTable();
 const prizeList=LEAGUE_PRIZES.map((prize,index)=>
  `<li>${index+1}-е место · ${prize.gold} ден. · +${prize.fame} славы</li>`).join('');
 open('Лига школ · сезон '+l.season,`
  <p>День сезона ${s.leagueDay()} из ${SEASON_DAYS}. Сегодня засчитано ${l.dailyBouts} из 2 боёв.</p>
  <p>Победа даёт 6 очков, поражение 2. При поддержке публики от 60 добавляется 1 очко.
  Для зачёта нужно хотя бы одно своё попадание. Сдача, учебные бои, Кубок и поединки по поручениям идут вне лиги.</p>
  <h3>Таблица сезона</h3><ol>${table.map(row=>`<li>${row.you?'<strong>'+e(row.name)+'</strong>':e(row.name)} · ${row.points} очк.</li>`).join('')}</ol>
  <details><summary>Призы сезона</summary><p>Для приза сыграй минимум 3 зачётных боя. Слава сохраняется между сезонами.</p><ol>${prizeList}</ol></details>
  ${l.history.map(h=>`<p>Сезон ${h.season} · ${h.place}-е место</p>`+
    button(h.claimed?'Приз получен':'Забрать приз','league-claim',h.season,!h.eligible||h.claimed)).join('')}`);
}

function cup(){const cup=s.state.cup;if(cup?.status==='active'){const o=s.cupOffer();open('Кубок Пепла',`<p>Раунд ${cup.round+1}/3. ${e(o.name)}</p><p>Боец: ${e(fighter().name)}. ${e(s.status(fighter()))}</p>`,[['Подготовить раунд',()=>setTimeout(()=>prepare('cup'),0),o.used]])}else open('Кубок Пепла',`<p>Три победы подряд на Пепельном дворе. Один раунд в день. Кубок идёт вне зачёта лиги. Взнос 80 ден. Бойца можно менять между раундами.</p><p>${cup?'Предыдущая попытка: '+(cup.status==='won'?'победа':'поражение'):'Новая попытка'}</p>`,[['Записать убежище · 80 ден.',()=>s.enterCup(),s.state.gold<80||cup?.endedDay===s.state.day]])}
function journey(){open('Арены и путешествия',cards(ARENAS.map(a=>`<article style="background-image:linear-gradient(#201d19d9,#201d19f0),url(assets/${a.image});background-size:cover"><h3>${e(a.name)}</h3><p>${e(a.rule||a.condition)}</p><p>Дорога ${a.fare} ден. · нужна слава ${a.fame} · путь занимает день</p>${button(s.state.circuit.location===a.id?'Текущая арена':'Отправиться','travel',a.id,s.state.circuit.location===a.id||s.state.fame<a.fame||s.state.gold<a.fare+s.upkeep())}</article>`)))}
function council(){const active=s.state.legacy.patronage.active;open('Дела компании',`${button(s.state.event?'Новое событие':'События','event')}${button(icon('gear')+'Мастерская','workshop')}<h3>Путь убежища</h3>${cards(DOCTRINES.map(d=>`<article><h3>${e(d.name)}</h3><p>${e(d.description)}</p>${button(s.state.legacy.doctrine?.id===d.id?'Выбран · ранг '+s.state.legacy.doctrine.rank:'Выбрать путь','doctrine',d.id,s.state.legacy.doctrine?.id===d.id)}</article>`))}${button('Повысить ранг пути','doctrine-upgrade')}<h3>Покровители</h3>${active?`<p>${e(SPONSORS.find(x=>x.id===active.type).name)}: ${active.progress} · срок до дня ${active.deadline} · ${active.status}</p>${button('Забрать награду','sponsor-claim','',active.status!=='ready')}${button('Закрыть договор','sponsor-dismiss','',active.status==='ready')}`:cards(SPONSORS.map(p=>`<article><h3>${e(p.name)}</h3><p>${e(p.description)}</p><p>${p.gold} ден. · ${p.fame} славы</p>${button('Принять','sponsor',p.id,!s.sponsorAvailable(p.id))}</article>`))}<h3>Цели убежища</h3>${cards(s.milestones().map(m=>`<article><h3>${e(m.name)}</h3><p>${m.value}/${m.target} · ${m.gold} ден.</p>${button(m.claimed?'Получено':'Получить','milestone',m.id,!m.ready)}</article>`))}`)}
function event(){const current=s.state.event;if(!current)return open('События убежища','<p>Новых событий нет.</p>');const spec=EVENTS.find(x=>x.id===current.type);open(spec.title,`<p>${e(spec.description)}</p><p>Выбран ${e(fighter().name)}</p>`,spec.choices.map(x=>[x.name+' · '+x.detail,()=>s.resolveEvent(current.id,x.id,fighter().id),s.state.gold<(x.cost||0)]))}
function workshop(){const f=fighter(),cost=s.repairCost(f);open('Мастерская',`<p>Ремонт экипировки ${e(f.name)}: ${cost} ден. После ремонта состояние 100%.</p>`+button('Улучшить мастерскую · '+s.upgradeCost('workshop')+' ден.','upgrade','workshop',s.state.buildings.workshop>=3),[['Ремонтировать',()=>s.repair(f.id),!cost||s.state.gold<cost]])}
function backup(){const url=URL.createObjectURL(new Blob([JSON.stringify(s.export(),null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='Folmer_day_'+s.state.day+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function system(){open('Фольмер · настройки',`<p>Вольная компания · альфа. Прогресс хранится в этом браузере.</p><label>Масштаб интерфейса<select id="scale-choice">${[100,115,130].map(n=>`<option value="${n}"${+(localStorage.getItem('lanista-scale-v10')||100)===n?' selected':''}>${n}%</option>`).join('')}</select></label>${button('Скачать сохранение','backup')}${button('История убежища','history')}${button('Как играть','help')}<label class="setting"><input type="checkbox" id="reduce-effects"${localStorage.getItem('lanista-reduce-effects')==='true'?' checked':''}>Уменьшить эффекты боя</label>`);$('scale-choice').onchange=ev=>{localStorage.setItem('lanista-scale-v10',ev.target.value);document.documentElement.style.setProperty('--ui',+ev.target.value/100);let old={};try{old=JSON.parse(localStorage.getItem('lanista-interface-v1')||'{}')}catch{}localStorage.setItem('lanista-interface-v1',JSON.stringify({...old,scale:+ev.target.value}))};$('reduce-effects').onchange=ev=>localStorage.setItem('lanista-reduce-effects',ev.target.checked)}
function handle(b,f){if(b.dataset.contract){prepare(b.dataset.contract);return true}if(b.dataset.perk){chosen=b.dataset.perk;localStorage.setItem('lanista-selected-perk',chosen);const t=TALENTS.find(x=>x.id===chosen),state=perkStatus(s,f,t);render();open(t.name,`${icon(t.tier%3===0?'attack':t.tier%3===1?'guard':'show')}<p>${e(t.description)}</p><p>Стоимость 1 очко. ${e(state.label)}.</p><p>Требуется потратить ${t.tier-1} очк.; потрачено ${f.talents.length}. ${t.role?'Класс: '+ROLES[t.role]:'Любой класс'}.</p>${t.exclusive?'<p>Несовместим с «'+e(TALENTS.find(x=>x.id===t.exclusive).name)+'».</p>':''}`,[['Изучить',()=>s.learnTalent(f.id,t.id),!state.allowed]]);return true}
const a=b.dataset.extra;if(!a)return false;const id=b.dataset.id;if(a==='slot-stock'||a==='slot-market')c.openInventory(id,a==='slot-market');if(a==='recruit')recruit();if(a==='hire')act(()=>{const n=s.hire(id);c.select(n.id)});if(a==='league')league();if(a==='cup')cup();if(a==='journey')go('map');if(a==='council')council();if(a==='event')event();if(a==='workshop')workshop();if(a==='upgrade')act(()=>s.upgrade(id));if(a==='travel')act(()=>s.travel(id));if(a==='league-claim')act(()=>s.claimLeague(+id));if(a==='doctrine')act(()=>s.chooseDoctrine(id));if(a==='doctrine-upgrade')act(()=>s.doctrineUpgrade());if(a==='sponsor')act(()=>s.acceptSponsor(id));if(a==='sponsor-claim')act(()=>s.claimSponsor());if(a==='sponsor-dismiss')act(()=>s.dismissSponsor());if(a==='milestone')act(()=>s.claimMilestone(id));if(a==='growth'){growth=[];growthDialog()}if(a==='growth-stat'){const count=Math.min(3,Object.keys(STAT_NAMES).filter(k=>f.stats[k]<30).length);if(growth.includes(id))growth=growth.filter(x=>x!==id);else if(growth.length<count)growth.push(id);growthDialog()}if(a==='backup')backup();if(a==='history')open('История убежища',s.state.history.map(h=>`<p>День ${h.day} · ${e(h.text)}</p>`).join(''));if(a==='help')open('Как играть','<p>Выбери бойца во дворе. Тренировочный двор назначает обучение, лечебница восстанавливает бойцов, оружейная открывает вещи убежища.</p><p>В снаряжении нажми вещь, прочитай сравнение и подтверди надевание. Торговец доступен рядом с инвентарём.</p><p>В развитии выбирай узлы дерева и читай условия. Изучение всегда отдельным нажатием.</p><p>Ворота открывают контракты, лигу и кубок. Во время автобоя независимо выбирай цель ударов, стиль и темп. Кровь, магия и мутации настраиваются в убежище и срабатывают автоматически. Сдача сохраняет бойца, но не даёт наград. Следующий день завершает лечение/обучение и списывает содержание.</p>');return true}
$('content').addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;if(b.dataset.item)item(b,fighter(),armoryIcon);else handle(b,fighter())});
let oldPreferences={};try{oldPreferences=JSON.parse(localStorage.getItem('lanista-interface-v1')||'{}')}catch{}const chosenScale=+(localStorage.getItem('lanista-scale-v10')||oldPreferences.scale||100);const initialScale=[100,115,130].includes(chosenScale)?chosenScale:100;document.documentElement.style.setProperty('--ui',initialScale/100);try{localStorage.setItem('lanista-scale-v10',initialScale);localStorage.setItem('lanista-interface-v1',JSON.stringify({...oldPreferences,scale:initialScale}))}catch{}
return{handle,training,clinic,item,slot,system,schoolTools:()=>`<div class="school-tools">${button(icon('school')+'Найм','recruit')}${button('Дела убежища','council')}</div>`}
}
