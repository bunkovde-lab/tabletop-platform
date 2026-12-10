import {arenaOverview,arenaOffers,battleVenue,opponentGear,opponentPortrait,opponentSummary} from './arena-ui.js?v=mobile-alpha1';
import {upgradePickers} from './pickers.js';
import {contractBoard,regionalStanding} from './expedition-ui.js?v=mobile-alpha1';
import {WORLD_POINTS} from './world-map-data.js?v=expedition1';
import {library} from './animation/library.js?v=classic-armory';
import {heroView} from './hero-ui.js?v=roster-nav1';
import {armoryIcon as art} from './armory-icons.js';
import {preparePreviews,drawPreview,drawPortrait} from './animation/canvas-preview.js?v=helmet-fit1';
import {MUTATIONS} from './asset-standard.js?v=1.1.1-r2';
import {equipmentVisuals} from './visual-loadout.js?v=classic-armory';
import {installExtras} from './interface-extras.js?v=mobile-alpha1';
import {School,SAVE_KEY} from './school.js?v=mobile-alpha1';
import {SLOTS} from './shop.js?v=expedition1';
import {campaignMapView,routeStatus} from './campaign-map.js?v=local-map1';
import {settlementView} from './settlement-ui.js?v=local-map2';
import {MANUALS} from './company-knowledge.js';
import {campHub} from './camp-hub.js?v=mobile-alpha1';
import {companyView, creatorView, escapeText, journalView, menuView, rosterPicker} from './company-ui.js?v=mobile-alpha1';
const $=id=>document.getElementById(id),e=escapeText;
const PREVIOUS_SAVE = SAVE_KEY + '-previous-company';
let school, saveEnabled=true, hasSave=false;
let original=null;
try {
 original=localStorage.getItem(SAVE_KEY);
 if(original&&!localStorage.getItem('lanista-before-interface-sample'))localStorage.setItem('lanista-before-interface-sample',original);
 school=new School(original ? JSON.parse(original) : null);
 hasSave=!!original;
} catch {
 school=new School();
 saveEnabled=false;
}
const scrolls={};let preferences={};
try{preferences=JSON.parse(localStorage.getItem('lanista-ui-v10')||'{}')||{}}catch{}
let renderedKey='',category=preferences.category||'all',quality=preferences.quality||'all';
const campaignViews=['arena','school','settlement','company','gear','journal','skills','map','contracts'];
const hashView=location.hash.slice(1);
const heroRoutes={gear:'overview','gear-items':'items',skills:'skills'};
const heroHashes={overview:'gear',items:'gear-items',skills:'skills'};
let heroTab=heroRoutes[hashView]||'overview';
let availableOnly=false,compatibleOnly=false;
const linkedView=heroRoutes[hashView]?'gear':campaignViews.includes(hashView)?hashView:'school';
let selected=school.state.roster[0].id;
try { selected=localStorage.getItem('sample-selected')||selected; } catch {}
let view=hasSave&&hashView!=='menu'?linkedView:'menu',trader=false;
let draft;
let campZone='forge';
let hasBackup=false;
try { hasBackup=!!localStorage.getItem(PREVIOUS_SAVE); } catch {}
let mapChoice=school.worldPosition(),mapZoom=1,mapScroll=null;
if(!school.state.roster.some(f=>f.id===selected))selected=school.state.roster[0].id;
const figures=new Map();
function fighter(){return school.state.roster.find(f=>f.id===selected)||school.state.roster[0]}
function save(){if(!hasSave)return;try{if(saveEnabled){localStorage.setItem(SAVE_KEY,JSON.stringify(school.export()));localStorage.setItem('sample-selected',selected)}}catch{saveEnabled=false}const warning=$('save-warning');warning.hidden=saveEnabled;warning.textContent=saveEnabled?'':'Автосохранение недоступно. Скачай копию через меню.'}
function figure(f, full) {
 const key = f.id;
 figures.set(key,{...f,visualEquipment:f.visualEquipment||equipmentVisuals(school,f),folmer:school.powerProfile(f)});
 if(full)return `<canvas width="400" height="500" data-fighter="${e(key)}" aria-label="${e(f.name)} · оснащение бойца"></canvas>`;
 return `<canvas class="fighter-portrait" width="176" height="176" data-fighter="${e(key)}" aria-hidden="true"></canvas>`;
}
const canvas = f => figure(f,true);
const portrait = f => figure(f,false);
await preparePreviews();
function paint(){
 for(const node of document.querySelectorAll('canvas[data-fighter]')){
  const f=figures.get(node.dataset.fighter);
  if(f)(node.classList.contains('fighter-portrait')?drawPortrait:drawPreview)(node,f);
 }
}

function modal(title,body,actions=[]){$('title').textContent=title;$('content').innerHTML=body;upgradePickers($('content'));$('content').scrollTop=0;$('actions').innerHTML='';for(const [label,fn,disabled] of actions){const b=document.createElement('button');b.textContent=label;b.disabled=!!disabled;b.onclick=()=>{try{fn();save();$('modal').close();render()}catch(err){$('content').insertAdjacentHTML('afterbegin',`<p class="notice">${e(err.message)}</p>`)}};$('actions').append(b)}if(!$('modal').open)$('modal').showModal();paint()}
function selectBar(){
 return rosterPicker({school,selected:fighter().id,portrait});
}
function render(){
 if(hasSave){const hash=view==='creator'?'menu':view==='gear'?heroHashes[heroTab]:view;if(location.hash!=='#'+hash)history.replaceState(null,'','#'+hash);}
 figures.clear();const previousMap=document.querySelector('.campaign-map-viewport');if(previousMap)mapScroll=[previousMap.scrollLeft,previousMap.scrollTop];if(renderedKey){scrolls[renderedKey]=$('screen').scrollTop;}const key=[view,selected,heroTab,trader,category,quality].join(':');save();$('day-cost').textContent='−'+school.upkeep()+' ден.';$('resources').innerHTML=`<span><img class="campaign-icon" src="assets/camp-ui/icon-day.webp" alt="">День ${school.state.day}</span><span><img class="campaign-icon" src="assets/camp-ui/icon-coins.webp" alt="">${school.state.gold} ден.</span><span><img src="assets/camp-ui/icon-fame.webp" alt="">Слава ${school.state.fame}</span>${school.state.event?'<button class="alpha-event" data-header-event aria-label="Открыть событие"><img src="assets/campaign-ui/icon-contract.webp" alt=""><span>Событие</span></button>':''}${school.currentRoadEvent()?'<button id="road-event" class="alpha-event" aria-label="Дорожная встреча" title="Дорожная встреча"><img src="assets/campaign-ui/icon-map.webp" alt=""><span>Дорожная встреча</span></button>':''}`;document.querySelectorAll('header [data-view], footer [data-view]').forEach(b=>{const active=b.dataset.view===(view==='gear'?'company':view==='map'?'settlement':view);b.classList.toggle('selected',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});const f=fighter();let html='';if(view==='map')html=campaignMapView({school,chosen:mapChoice,selected:f.id,canvas:portrait,zoom:mapZoom});if(view==='settlement')html=settlementView({school,selected:f.id});if(view==='menu')html=menuView({hasSave,hasBackup});
if(view==='creator')html=createHeroView();
if(view==='company')html=companyView({school,selected:f.id,portrait});
if(view==='school')html=campHub({school,fighter:f,portrait,zone:campZone});
if(view==='journal')html=journalView(school)+'<div class="alpha-page">'+regionalStanding(school)+'</div>';
if(view==='contracts')html=selectBar()+contractBoard(school);
if(view==='gear')html=heroView({school,fighter:f,canvas,selectBar,tab:heroTab,trader,category,quality,availableOnly,compatibleOnly});
if(view==='arena'&&!WORLD_POINTS[school.worldPosition()].arena)html='<section class="alpha-page"><h1>Полевая стоянка</h1><p>Афиша открывается на Рельмской арене, Соляном причале и Чёрном перевале.</p><button data-do="contracts">Поручения</button> <button data-do="settlement-map">На карту</button></section>';
else if(view==='arena')html=arenaOverview(school)+rosterPicker({school,selected:f.id,portrait,showCondition:true})+arenaOffers(school,portrait);
$('screen').innerHTML=html;upgradePickers($('screen'));$('screen').dataset.view=view;renderedKey=key;const mapViewport=document.querySelector('.campaign-map-viewport');if(mapViewport){
 const stage=mapViewport.querySelector('.campaign-map-stage'),pin=stage.querySelector('[aria-pressed="true"]');
 if(mapScroll)mapViewport.scrollTo(...mapScroll);else centerMapPin(mapViewport,pin);
 let drag=null;mapViewport.addEventListener('pointerdown',ev=>{if(ev.pointerType!=='mouse'||ev.button!==0||ev.target.closest('button'))return;drag={x:ev.clientX,y:ev.clientY,left:mapViewport.scrollLeft,top:mapViewport.scrollTop};mapViewport.setPointerCapture(ev.pointerId);mapViewport.classList.add('dragging')});
 mapViewport.addEventListener('pointermove',ev=>{if(!drag)return;mapViewport.scrollLeft=drag.left+drag.x-ev.clientX;mapViewport.scrollTop=drag.top+drag.y-ev.clientY});
 const release=()=>{drag=null;mapViewport.classList.remove('dragging')};mapViewport.addEventListener('pointerup',release);mapViewport.addEventListener('pointercancel',release);mapViewport.addEventListener('lostpointercapture',release);
}$('screen').scrollTop=scrolls[key]||0;for(const id of ['category','quality'])$(id)?.addEventListener('change',ev=>{if(id==='category')category=ev.target.value;else quality=ev.target.value;localStorage.setItem('lanista-ui-v10',JSON.stringify({category,quality}));renderInventory()});$('available-only')?.addEventListener('change',ev=>{availableOnly=ev.target.checked;render()});$('compatible-only')?.addEventListener('change',ev=>{compatibleOnly=ev.target.checked;render()});paint()}
function focusSkillTree() {
 if(view==='gear'&&heroTab==='skills')$('screen').querySelector('.hero-tabs')?.scrollIntoView({block:'start'});
}
function renderInventory() {
 render();
 document.querySelector('.hero-inventory')?.scrollIntoView({block:'start'});
}
function openInventory(slot, sellMode) {
 category=slot||'all';
 quality='all';
 heroTab='items';
 trader=sellMode;
 view='gear';
 if ($('modal').open) $('modal').close();
 renderInventory();
}
function centerMapPin(viewport,pin){
 if(pin)viewport.scrollTo(pin.offsetLeft-viewport.clientWidth/2,pin.offsetTop-viewport.clientHeight/2);
}
$('screen').addEventListener('change',event=>{
 if(event.target.id!=='map-point')return;
 mapChoice=event.target.value;
 render();
 const viewport=document.querySelector('.campaign-map-viewport');
 centerMapPin(viewport,viewport.querySelector('[aria-pressed=true]'));
 $('map-point').focus();
});
$('screen').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;const f=fighter();if(b.dataset.campZone){
 campZone=b.dataset.campZone;render();
 const panel=$('camp-zone');
 panel.focus({preventScroll:true});
 panel.scrollIntoView({block:'nearest'});
 return;
}if(b.dataset.campHeal){selected=b.dataset.campHeal;render();extras.clinic(fighter());return}if(b.dataset.campGo){const to=b.dataset.campGo;if(to==='items'){openInventory('all',false);return}if(to==='skills'){heroTab='skills';trader=false;view='gear'}else view=to;render();focusSkillTree();return}if(b.dataset.heroTab){heroTab=b.dataset.heroTab;render();focusSkillTree();return}if(b.dataset.mapSelect){mapChoice=b.dataset.mapSelect;render();return}if(b.dataset.mapZoom){const viewport=document.querySelector('.campaign-map-viewport'),stage=viewport?.querySelector('.campaign-map-stage'),cx=stage?(viewport.scrollLeft+viewport.clientWidth/2)/stage.offsetWidth:.5,cy=stage?(viewport.scrollTop+viewport.clientHeight/2)/stage.offsetHeight:.5;mapZoom=Math.max(1,Math.min(2,mapZoom+Number(b.dataset.mapZoom)*.25));render();const v=document.querySelector('.campaign-map-viewport'),st=v?.querySelector('.campaign-map-stage');if(st){v.scrollTo(cx*st.offsetWidth-v.clientWidth/2,cy*st.offsetHeight-v.clientHeight/2)}return}if(b.dataset.mapTravel){
 const id=b.dataset.mapTravel,plan=routeStatus(school,id);
 if(!plan.allowed)return;
 modal('Дорога · '+plan.point.name,'<p>'+plan.stops.map(stop=>e(WORLD_POINTS[stop].name)).join(' → ')+'</p><p>'+plan.days+' дн. · '+(plan.freeReturn?'Город оплатит недостачу. Слава снизится, если не хватит на содержание.':'Всего '+plan.total+' ден., включая жалование и лагерь.')+'</p>',
  [['Отправиться',()=>{const trip=school.travelWorld(id);mapChoice=id;mapScroll=null;view='settlement';if(trip.event)setTimeout(openRoadEvent,0)}]]);
 return;
}
if(b.dataset.worldFocus){mapChoice=b.dataset.worldFocus;view='map';mapScroll=null;render();return}
if(b.dataset.worldAction){runWorldAction(b.dataset.worldAction,b.dataset.id,f);return}
if(b.dataset.do==='contracts'){
 view='contracts';render();
 if(b.dataset.job){
  const job=$('screen').querySelector('[data-job-card="'+CSS.escape(b.dataset.job)+'"]');
  job?.focus({preventScroll:true});job?.scrollIntoView({block:'center'});
 }
 return;
}
if(b.dataset.do==='road-event'){openRoadEvent();return}
if (b.dataset.do==='main-menu') { view='menu'; render(); return; }
if (b.dataset.do==='continue') { if(school.state.pendingBattle)location.href='battle.html';else{view='school';render()}return; }
if (b.dataset.do==='new-company') { startCreation(); return; }
if (b.dataset.do==='restore-previous') { restorePrevious(); return; }
if (b.dataset.do==='import') { $('campaign-import').click(); return; }
if (b.dataset.do==='settings') { extras.system(); return; }
if (b.dataset.do==='dismiss') {
 modal('Отпустить бойца?',`<p>${e(f.name)} уйдёт из компании. Его предметы останутся в кладовой.</p>`,[
  ['Отпустить',()=>{school.dismiss(f.id);selected=school.state.roster[0].id}],
 ]);
 return;
}
if(extras.handle(b,f))return;
if(b.dataset.select){
 if(b.hasAttribute('data-open-hero')&&view==='company'){
  if(!school.state.roster.some(member=>member.id===b.dataset.select))return;
  selected=b.dataset.select;heroTab='overview';trader=false;view='gear';render();
  $('screen').scrollTop=0;$('screen').querySelector('h1')?.focus({preventScroll:true});
  return;
 }
 if(selected!==b.dataset.select){
  const restoreFocus=document.activeElement===b;
  selected=b.dataset.select;
  render();
  if(restoreFocus)$('screen').querySelector('button[data-select][aria-pressed=true]')?.focus({preventScroll:true});
 }
 return;
}
if(b.dataset.do==='folmer-build'){openBuild();return}if(b.dataset.do==='settlement'){view='settlement';render();return}if(b.dataset.do==='settlement-map'){view='map';mapChoice=school.worldPosition();render();return}if(b.dataset.do==='settlement-market'){openInventory('all',true);return}if(b.dataset.do==='journal'){view='journal';render();return}if(b.dataset.do==='school'){view='school';render();return}if(b.dataset.do==='company'){view='company';render();return}if(b.dataset.do==='gear'){trader=false;heroTab='overview';view='gear';render();return}if(b.dataset.do==='arena'){view='arena';render()}if(b.dataset.do==='toggle-trader'){openInventory(category,!trader);return}if(b.dataset.do==='train'){extras.training(f);return;}
if(b.dataset.do==='clinic'){extras.clinic(f);return;}
if(b.dataset.slot){const slot=b.dataset.slot;modal(SLOTS[slot]+' · '+f.name,extras.slot(f,slot,art),[['Снять предмет',()=>school.equip(f.id,slot,null),!school.gear(f,slot)]])}
if(b.dataset.item){extras.item(b,f,art);return;}
}
function openRoadEvent(){
 const encounter=school.currentRoadEvent();
 if(!encounter)return;
 modal(encounter.title,'<p>'+e(encounter.text)+'</p>',encounter.choices.map((choice,index)=>
  [choice.label,()=>school.resolveRoadEvent(index),school.state.gold<(choice.cost||0)]));
}

function runWorldAction(action,id,fighter){
 try{
  if(action==='duel'){
   const prep=school.prepareWorldDuel(fighter.id,id);
   modal(prep.offer.name,`${battleVenue(prep.offer)}<p>${e(prep.offer.description)}</p>
    <div class="arena-offer-opponent"><div class="arena-opponent-data">${opponentSummary(prep.offer)}</div>
     ${opponentPortrait(prep.offer.opponent,portrait)}</div>
    ${opponentGear(prep.offer)}<p>Вне зачёта лиги. Награда за победу ${prep.offer.prize} ден.</p>`,
    [['Начать поединок',()=>{school.begin(fighter.id,'duel',0,id);save();location.href='battle.html'}]]);
   return;
  }
  if(action==='abandon'){modal('Оставить поручение?','<p>Отказ ухудшит отношения с нанимателем.</p>',[['Оставить',()=>school.abandonWorldJob(id)]]);return;}
  if(action==='camp'){
   modal('Работы на стоянке','<p>Пройдёт один день. Сроки поручений сдвигаются вместе с календарём.</p>',
     [['Подтвердить',()=>school.runCampActivity(id,fighter.id)]]);
   return;
  }
  if(action==='accept')school.takeWorldJob(id);
  else if(action==='upgrade')school.upgradeExpeditionCamp(id);
  else school.performWorldJob(id);
  render();
 }catch(error){modal('Действие недоступно','<p>'+e(error.message)+'</p>');}
}

function startCreation() {
 draft={name:'Бренн',role:'murmillo',origin:'soldier',headVariant:''};
 view='creator';
 render();
}

function createHeroView() {
 const preview=School.foundCompany({...draft,name:draft.name.trim()||'Командир'}).state.roster[0];
 const faces=[['','Базовое'],...[...library.heads.values()].map(face=>[face.id,face.displayName||face.id])];
 return creatorView({draft,preview,portrait,faces});
}

function activateCompany(replacement, rememberCurrent=true) {
 const raw=localStorage.getItem(SAVE_KEY);
 const previous=localStorage.getItem(PREVIOUS_SAVE);
 if(rememberCurrent&&raw)localStorage.setItem(PREVIOUS_SAVE,raw);
 try {
  localStorage.setItem('sample-selected',replacement.state.roster[0].id);
  localStorage.setItem(SAVE_KEY,JSON.stringify(replacement.export()));
 } catch (error) {
  if(rememberCurrent&&raw){
   if(previous)localStorage.setItem(PREVIOUS_SAVE,previous);
   else localStorage.removeItem(PREVIOUS_SAVE);
  }
  throw error;
 }
 hasSave=false;
 if(replacement.state.pendingBattle)location.href='battle.html';
 else {history.replaceState(null,'','index.html#school');location.reload();}
}

function restorePrevious() {
 modal('Восстановить кампанию?', '<p>Текущая кампания переместится на место предыдущей.</p>',[
  ['Восстановить',()=>{
   const previous=localStorage.getItem(PREVIOUS_SAVE);
   if(!previous)throw new Error('Предыдущая кампания отсутствует.');
   const replacement=new School(School.validate(JSON.parse(previous)));
   activateCompany(replacement);
  }],
 ]);
}

$('screen').addEventListener('input',ev=>{
 if(ev.target.form?.id==='company-creator'&&ev.target.name==='name')draft.name=ev.target.value;
});
$('screen').addEventListener('change',async ev=>{
 if(ev.target.form?.id==='company-creator'&&ev.target.name!=='name'){
  Object.assign(draft,Object.fromEntries(new FormData(ev.target.form)));render();
 }
 if(ev.target.id!=='campaign-import')return;
 const file=ev.target.files[0];if(!file)return;
 try{
  if(file.size>2_000_000)throw new Error('Файл сохранения слишком большой.');
  const replacement=new School(School.validate(JSON.parse(await file.text())));
  modal('Загрузить сохранение?',`<p>День ${replacement.state.day} · ${e(replacement.state.roster[0].name)}. Текущая кампания останется доступна в меню.</p>`,[
   ['Загрузить',()=>activateCompany(replacement)],
  ]);
 }catch(err){modal('Сохранение не загружено',`<p>${e(err.message)}</p>`);}
 ev.target.value='';
});
$('screen').addEventListener('submit',ev=>{
 if(ev.target.id!=='company-creator')return;
 ev.preventDefault();
 try{
  const replacement=School.foundCompany(Object.fromEntries(new FormData(ev.target)));
  if(original||hasSave)modal('Начать новую кампанию?', '<p>Текущую кампанию можно будет восстановить из главного меню.</p>',[
   ['Начать',()=>activateCompany(replacement)],
  ]);
  else activateCompany(replacement);
 }catch(err){modal('Компания не создана',`<p>${e(err.message)}</p>`);}
});

function openBuild(){
 const f=fighter(),cfg=school.powerProfile(f);
 const unknown=id=>f.knowledge&&!f.knowledge.includes(id);
 const manuals=f.knowledge?`<h3>Трактаты</h3><div class="alpha-manuals">${MANUALS.map(book=>{
  const learned=f.knowledge.includes(book.id);
  const disabled=learned||f.task||school.state.fame<book.fame||school.state.gold<book.price;
  return `<article class="alpha-panel"><strong>${e(book.name)}</strong><p>${e(book.effect)}</p>
   <button data-manual="${book.id}"${disabled?' disabled':''}>${learned?'Изучен':'Изучить · '+book.price+' ден.'}</button>
   ${!learned&&school.state.fame<book.fame?'<small>Требуется славы: '+book.fame+'</small>':''}</article>`;
 }).join('')}</div>`:'';
 modal('Тайные искусства · '+f.name,`<div class="f-build">
  <label><input id="f-blood" type="checkbox"${cfg.blood?' checked':''}${unknown('blood')?' disabled':''}> Кровавое восстановление</label>
  <label><input id="f-magic" type="checkbox"${cfg.magic?' checked':''}${unknown('magic')?' disabled':''}> Рунный заслон</label>
  <label>Мутация <select id="f-mutation"${unknown('mutation')?' disabled':''}>${Object.entries(MUTATIONS).map(([id,m])=>`<option value="${id}"${cfg.mutation===id?' selected':''}>${m.name}</option>`).join('')}</select></label>
  ${manuals}</div>`,[['Сохранить настройки боя',()=>{school.assertIdle();f.folmer={blood:$('f-blood').checked,magic:$('f-magic').checked,mutation:$('f-mutation').value}}]]);
}
$('content').addEventListener('click',ev=>{
 const button=ev.target.closest('button[data-manual]');
 if(!button)return;
 try{school.studyManual(fighter().id,button.dataset.manual);render();openBuild();}
 catch(err){$('content').insertAdjacentHTML('afterbegin',`<p class="notice">${e(err.message)}</p>`);}
});
$('close').onclick=()=>$('modal').close();
function reportNextDay(){
 const report=school.nextDay();save();render();
 modal('Новый день',report.map(x=>`<p>${e(x)}</p>`).join(''));
}
$('day').onclick=()=>{
 const state=school.state;
 const unpaid=state.gold<school.upkeep();
 const due=state.world.active.filter(job=>job.deadline===state.day);
 if(due.length||unpaid){
  const warning=[due.length?`<p>Истекают поручения: ${due.length}.</p>`:'',unpaid?'<p>Казны не хватит на содержание. Слава снизится.</p>':''].join('');
  modal('Перейти к дню '+(state.day+1)+'?',`<p>Расходы за день: ${school.upkeep()} ден.</p>${warning}`,[
   ['Перейти',()=>queueMicrotask(attemptNextDay)],
  ]);return;
 }
 attemptNextDay();
};
function attemptNextDay(){
 try{reportNextDay()}catch(err){modal('Недоступно',`<p>${e(err.message)}</p>`)}
}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;render();$('screen').scrollTop=0});$('system').onclick=()=>{view='menu';render()};$('resources').addEventListener('click',ev=>{if(ev.target.closest('#road-event')){openRoadEvent();return}if(ev.target.closest('[data-header-event]'))extras.handle({dataset:{extra:'event'}},fighter());});const extras=installExtras({school,$,e,modal,render,fighter,canvas:portrait,paint,save,select:id=>{selected=id},go:v=>{view=v;render()},openInventory});window.addEventListener('hashchange',()=>{
 if(!hasSave)return;
 const target=location.hash.slice(1);
 if(heroRoutes[target]){heroTab=heroRoutes[target];view='gear';render();focusSkillTree();}
 else if(target==='menu'||campaignViews.includes(target)){view=target;render();}
});
if(school.state.pendingBattle&&view!=='menu'){location.replace('battle.html')}else{render();focusSkillTree();}
