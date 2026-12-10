import {upgradePickers} from './pickers.js';
import {contractBoard,expeditionCamp,regionalStanding} from './expedition-ui.js';
import {WORLD_POINTS} from './world-map-data.js?v=expedition1';
import {library} from './animation/library.js?v=classic-armory';
import {heroView} from './hero-ui.js?v=interaction1';
import {armoryIcon as art} from './armory-icons.js';
import {preparePreviews,drawPreview} from './animation/canvas-preview.js?v=classic-armory';
import {MUTATIONS} from './asset-standard.js?v=1.1.1-r2';
import {equipmentVisuals} from './visual-loadout.js?v=classic-armory';
import {installExtras} from './interface-extras.js?v=interaction1';
import {School,SAVE_KEY,CONTRACTS,ROLES} from './school.js?v=expedition1';
import {SLOTS} from './shop.js?v=expedition1';
import {campaignMapView,routeStatus} from './campaign-map.js?v=expedition1';
import {settlementView} from './settlement-ui.js?v=expedition1';
import {MANUALS} from './company-knowledge.js';
import {campView, companyView, creatorView, escapeText, journalView, menuView} from './company-ui.js?v=interaction1';
const $=id=>document.getElementById(id),e=escapeText;
const sectionsToggle = $('sections-toggle');
const secondarySections = $('secondary-sections');
function showSections(open, restoreFocus=false) {
 sectionsToggle.setAttribute('aria-expanded', String(open));
 if(restoreFocus)sectionsToggle.focus();
}
sectionsToggle.onclick=()=>showSections(sectionsToggle.getAttribute('aria-expanded')!=='true');
document.addEventListener('click',event=>{
 if(sectionsToggle.getAttribute('aria-expanded')==='true'&&!event.target.closest('#sections-toggle,#secondary-sections'))showSections(false);
});
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&sectionsToggle.getAttribute('aria-expanded')==='true')showSections(false,true);
});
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
const linkedView=heroRoutes[hashView]?'gear':campaignViews.includes(hashView)?hashView:'map';
let selected=school.state.roster[0].id;
try { selected=localStorage.getItem('sample-selected')||selected; } catch {}
let view=hasSave&&hashView!=='menu'?linkedView:'menu',trader=false;
let draft;
let hasBackup=false;
try { hasBackup=!!localStorage.getItem(PREVIOUS_SAVE); } catch {}
let mapChoice=school.worldPosition(),mapZoom=1,mapScroll=null;
if(!school.state.roster.some(f=>f.id===selected))selected=school.state.roster[0].id;
const figures=new Map();
function fighter(){return school.state.roster.find(f=>f.id===selected)||school.state.roster[0]}
function save(){if(!hasSave)return;try{if(saveEnabled){localStorage.setItem(SAVE_KEY,JSON.stringify(school.export()));localStorage.setItem('sample-selected',selected)}}catch{saveEnabled=false}const warning=$('save-warning');warning.hidden=saveEnabled;warning.textContent=saveEnabled?'':'Автосохранение недоступно. Скачай копию через меню.'}
function canvas(f,key=f.id){figures.set(key,{...f,visualEquipment:equipmentVisuals(school,f),folmer:school.powerProfile(f)});return `<canvas width="400" height="500" data-fighter="${e(key)}" aria-label="${e(f.name)} · оснащение бойца"></canvas>`}
await preparePreviews();
function paint(){for(const canvas of document.querySelectorAll('canvas[data-fighter]')){const f=figures.get(canvas.dataset.fighter);if(f)drawPreview(canvas,f)}}

function modal(title,body,actions=[]){$('title').textContent=title;$('content').innerHTML=body;upgradePickers($('content'));$('content').scrollTop=0;$('actions').innerHTML='';for(const [label,fn,disabled] of actions){const b=document.createElement('button');b.textContent=label;b.disabled=!!disabled;b.onclick=()=>{try{fn();save();$('modal').close();render()}catch(err){$('content').insertAdjacentHTML('afterbegin',`<p class="notice">${e(err.message)}</p>`)}};$('actions').append(b)}if(!$('modal').open)$('modal').showModal();paint()}
function headPicker(fighter) {
 const faces = [...library.heads.values()];
 if (!faces.length) return '';
 return `<label class="appearance-picker">Лицо <select id="fighter-face"><option value="">Базовое</option>${faces.map(face =>
  `<option value="${e(face.id)}"${face.id===fighter.headVariant?' selected':''}>${e(face.displayName || face.id)}</option>`
 ).join('')}</select></label>`;
}
function selectBar(){return `<div class="toolbar"><label>Боец <select id="fighter-select">${school.state.roster.map(f=>`<option value="${e(f.id)}"${f.id===fighter().id?' selected':''}>${e(f.name)}</option>`).join('')}</select></label><span>${school.talentPoints(fighter())} очк. перков</span></div>`}
function render(){
 if(hasSave){const hash=view==='creator'?'menu':view==='gear'?heroHashes[heroTab]:view;if(location.hash!=='#'+hash)history.replaceState(null,'','#'+hash);}
 figures.clear();const previousMap=document.querySelector('.campaign-map-viewport');if(previousMap)mapScroll=[previousMap.scrollLeft,previousMap.scrollTop];if(renderedKey){scrolls[renderedKey]=$('screen').scrollTop;}const key=[view,selected,heroTab,trader,category,quality].join(':');save();$('day').innerHTML='<img class="campaign-icon" src="assets/campaign-ui/icon-day.webp" alt=""><span>День +1 · '+school.upkeep()+' ден.</span>';$('resources').innerHTML=`<span><img class="campaign-icon" src="assets/campaign-ui/icon-day.webp" alt="">День ${school.state.day}</span><span><img class="campaign-icon" src="assets/campaign-ui/icon-coins.webp" alt="">${school.state.gold} ден.</span><span><img src="assets/ui/fame.svg?v=mobile2" alt="">Слава ${school.state.fame}</span>${school.state.event?'<button class="alpha-event" data-header-event aria-label="Открыть событие"><img src="assets/campaign-ui/icon-contract.webp" alt=""><span>Событие</span></button>':''}`;document.querySelectorAll('footer [data-view]').forEach(b=>{const active=b.dataset.view===view;b.classList.toggle('selected',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});sectionsToggle.classList.toggle('section-active',!!secondarySections.querySelector('[aria-current=page]'));const f=fighter();$('road-event').hidden=!school.currentRoadEvent();let html='';if(view==='map')html=campaignMapView({school,chosen:mapChoice,selected:f.id,canvas,zoom:mapZoom});if(view==='settlement')html=settlementView({school,selected:f.id,canvas});if(view==='menu')html=menuView({hasSave,hasBackup});
if(view==='creator')html=createHeroView();
if(view==='company')html=companyView({school,selected:f.id,canvas});
if(view==='school')html=selectBar()+campView({school,fighter:f})+expeditionCamp(school,f);
if(view==='journal')html=journalView(school)+'<div class="alpha-page">'+regionalStanding(school)+'</div>';
if(view==='contracts')html=selectBar()+contractBoard(school);
if(view==='gear')html=heroView({school,fighter:f,canvas,headPicker,selectBar,tab:heroTab,trader,category,quality,availableOnly,compatibleOnly});
if(view==='arena'&&!WORLD_POINTS[school.worldPosition()].arena)html='<section class="alpha-page"><h1>Полевая стоянка</h1><p>Афиша открывается на Рельмской арене, Соляном причале и Чёрном перевале.</p><button data-do="contracts">Поручения</button> <button data-do="settlement-map">На карту</button></section>';
else if(view==='arena')html=selectBar()+extras.arenaTools()+`<div class="contracts">${CONTRACTS.filter(c=>c.description).map(c=>{const o=school.offer(c.id);return `<button class="contract" data-contract="${c.id}">${canvas(o.opponent)}<h2>${e(c.name)}</h2><p>${e(o.opponent.name)} · ${e(ROLES[o.opponent.role])}</p><p>Гонорар ${o.appearance} · победа +${o.prize} · взнос ${o.fee}</p><small>${e(c.tag)} · ${['Без риска травм','Обычный риск травмы','Высокий риск травмы'][c.danger]} · ${o.used?'Сыграно сегодня':o.locked?'Нужно славы '+c.requiredFame:'Доступно'}</small></button>`}).join('')}</div>`;
$('screen').innerHTML=html;upgradePickers($('screen'));$('screen').dataset.view=view;renderedKey=key;const mapViewport=document.querySelector('.campaign-map-viewport');if(mapViewport){
 const stage=mapViewport.querySelector('.campaign-map-stage'),pin=stage.querySelector('[aria-pressed="true"]');
 if(mapScroll)mapViewport.scrollTo(...mapScroll);else centerMapPin(mapViewport,pin);
 let drag=null;mapViewport.addEventListener('pointerdown',ev=>{if(ev.pointerType!=='mouse'||ev.button!==0||ev.target.closest('button'))return;drag={x:ev.clientX,y:ev.clientY,left:mapViewport.scrollLeft,top:mapViewport.scrollTop};mapViewport.setPointerCapture(ev.pointerId);mapViewport.classList.add('dragging')});
 mapViewport.addEventListener('pointermove',ev=>{if(!drag)return;mapViewport.scrollLeft=drag.left+drag.x-ev.clientX;mapViewport.scrollTop=drag.top+drag.y-ev.clientY});
 const release=()=>{drag=null;mapViewport.classList.remove('dragging')};mapViewport.addEventListener('pointerup',release);mapViewport.addEventListener('pointercancel',release);mapViewport.addEventListener('lostpointercapture',release);
}$('screen').scrollTop=scrolls[key]||0;for(const id of ['category','quality'])$(id)?.addEventListener('change',ev=>{if(id==='category')category=ev.target.value;else quality=ev.target.value;localStorage.setItem('lanista-ui-v10',JSON.stringify({category,quality}));renderInventory()});$('fighter-select')?.addEventListener('change',ev=>{selected=ev.target.value;render()});$('available-only')?.addEventListener('change',ev=>{availableOnly=ev.target.checked;render()});$('compatible-only')?.addEventListener('change',ev=>{compatibleOnly=ev.target.checked;render()});$('fighter-face')?.addEventListener('change',ev=>{f.headVariant=ev.target.value;render()});paint()}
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
$('screen').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;const f=fighter();if(b.dataset.heroTab){heroTab=b.dataset.heroTab;render();return}if(b.dataset.mapSelect){mapChoice=b.dataset.mapSelect;render();return}if(b.dataset.mapZoom){const viewport=document.querySelector('.campaign-map-viewport'),stage=viewport?.querySelector('.campaign-map-stage'),cx=stage?(viewport.scrollLeft+viewport.clientWidth/2)/stage.offsetWidth:.5,cy=stage?(viewport.scrollTop+viewport.clientHeight/2)/stage.offsetHeight:.5;mapZoom=Math.max(1,Math.min(2,mapZoom+Number(b.dataset.mapZoom)*.25));render();const v=document.querySelector('.campaign-map-viewport'),st=v?.querySelector('.campaign-map-stage');if(st){v.scrollTo(cx*st.offsetWidth-v.clientWidth/2,cy*st.offsetHeight-v.clientHeight/2)}return}if(b.dataset.mapTravel){
 const id=b.dataset.mapTravel,plan=routeStatus(school,id);
 if(!plan.allowed)return;
 modal('Дорога · '+plan.point.name,'<p>'+plan.stops.map(stop=>e(WORLD_POINTS[stop].name)).join(' → ')+'</p><p>'+plan.days+' дн. · '+(plan.freeReturn?'Город оплатит недостачу. Слава снизится, если не хватит на содержание.':'Всего '+plan.total+' ден., включая жалование и лагерь.')+'</p>',
  [['Отправиться',()=>{const trip=school.travelWorld(id);mapChoice=id;if(trip.event)setTimeout(openRoadEvent,0)}]]);
 return;
}
if(b.dataset.worldFocus){mapChoice=b.dataset.worldFocus;view='map';mapScroll=null;render();return}
if(b.dataset.worldAction){runWorldAction(b.dataset.worldAction,b.dataset.id,f);return}
if(b.dataset.do==='contracts'){view='contracts';render();return}
if(b.dataset.do==='road-event'){openRoadEvent();return}
if (b.dataset.do==='main-menu') { view='menu'; render(); return; }
if (b.dataset.do==='continue') { if(school.state.pendingBattle)location.href='battle.html';else{view='map';render()}return; }
if (b.dataset.do==='new-company') { startCreation(); return; }
if (b.dataset.do==='restore-previous') { restorePrevious(); return; }
if (b.dataset.do==='settings') { extras.system(); return; }
if (b.dataset.do==='dismiss') {
 modal('Отпустить бойца?',`<p>${e(f.name)} уйдёт из компании. Его предметы останутся в кладовой.</p>`,[
  ['Отпустить',()=>{school.dismiss(f.id);selected=school.state.roster[0].id}],
 ]);
 return;
}
if(extras.handle(b,f))return;if(b.dataset.select){selected=b.dataset.select;render();return}if(b.dataset.do==='folmer-build'){openBuild();return}if(b.dataset.do==='settlement'){view='settlement';render();return}if(b.dataset.do==='settlement-map'){view='map';mapChoice=school.worldPosition();render();return}if(b.dataset.do==='settlement-market'){openInventory('all',true);return}if(b.dataset.do==='journal'){view='journal';render();return}if(b.dataset.do==='school'){view='school';render();return}if(b.dataset.do==='gear'){trader=false;heroTab='overview';view='gear';render();return}if(b.dataset.do==='arena'){view='arena';render()}if(b.dataset.do==='toggle-trader'){openInventory(category,!trader);return}if(b.dataset.do==='train'){extras.training(f);return;}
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
$('road-event').onclick=openRoadEvent;
function runWorldAction(action,id,fighter){
 try{
  if(action==='duel'){
   const prep=school.prepareWorldDuel(fighter.id,id);
   modal(prep.offer.name,'<p>'+e(prep.offer.description)+'</p><p>'+e(prep.offer.opponent.name)+' · награда за победу '+prep.offer.prize+' ден.</p>',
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
 return creatorView({draft,preview,canvas,faces});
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
 else {history.replaceState(null,'','index.html#map');location.reload();}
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
$('close').onclick=()=>$('modal').close();$('day').onclick=()=>{showSections(false);try{const report=school.nextDay();save();render();modal('Новый день',report.map(x=>`<p>${e(x)}</p>`).join(''))}catch(err){modal('Недоступно',`<p>${e(err.message)}</p>`)}};document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{showSections(false);if(b.dataset.view==='gear'&&view!=='gear'){heroTab='overview';trader=false}view=b.dataset.view;render()});$('system').onclick=()=>{showSections(false);view='menu';render()};$('resources').addEventListener('click',ev=>{if(ev.target.closest('[data-header-event]'))extras.handle({dataset:{extra:'event'}},fighter());});const extras=installExtras({school,$,e,modal,render,fighter,canvas,paint,save,select:id=>{selected=id},go:v=>{view=v;render()},openInventory});window.addEventListener('hashchange',()=>{
 if(!hasSave)return;
 const target=location.hash.slice(1);
 if(heroRoutes[target]){heroTab=heroRoutes[target];view='gear';render();}
 else if(target==='menu'||campaignViews.includes(target)){view=target;render();}
});
if(school.state.pendingBattle&&view!=='menu'){location.replace('battle.html')}else render();
