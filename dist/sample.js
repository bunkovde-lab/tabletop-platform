import {library} from './animation/library.js?v=arena-outfits';
import {preparePreviews,drawPreview} from './animation/canvas-preview.js?v=arena-outfits';
import {mutationParts,MUTATIONS} from './asset-standard.js?v=1.1.1-r2';
import {equipmentVisuals,RIG_ART} from './visual-loadout.js?v=1.1.1-r2';
import {installExtras} from './interface-extras.js?v=mobile2';
import {School,SAVE_KEY,CONTRACTS,STAT_NAMES,ROLES} from './school.js?v=alpha1';
import {CATALOG,QUALITIES,SLOTS,itemSpec,effectsText} from './shop.js?v=1.1.1-r2';
import {TALENTS,EVENTS} from './progression.js?v=1.1.1-r2';
import {comparison} from './shop-ui.js?v=1.1.1-r2';
import {trainingView} from './training-ui.js?v=1.1.1-r2';
import {campaignMapView,routeStatus} from './campaign-map.js?v=mobile2';
import {settlementView} from './settlement-ui.js?v=ui005';
import {MANUALS} from './company-knowledge.js';
import {campView, companyView, creatorView, escapeText, journalView, menuView} from './company-ui.js?v=alpha1';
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
const scrolls={},treeScrolls={};let preferences={};
try{preferences=JSON.parse(localStorage.getItem('lanista-ui-v10')||'{}')||{}}catch{}
let renderedKey='',category=preferences.category||'all',quality=preferences.quality||'all';
const campaignViews=['arena','school','settlement','company','gear','journal','skills','map'];
const hashView=location.hash.slice(1);
const linkedView=campaignViews.includes(hashView) ? hashView : 'map';
let selected=school.state.roster[0].id;
try { selected=localStorage.getItem('sample-selected')||selected; } catch {}
let view=hasSave&&hashView!=='menu'?linkedView:'menu',trader=false,perk=null;
let draft;
let hasBackup=false;
try { hasBackup=!!localStorage.getItem(PREVIOUS_SAVE); } catch {}
let mapChoice=school.state.circuit.location,mapZoom=1,mapScroll=null;
if(!school.state.roster.some(f=>f.id===selected))selected=school.state.roster[0].id;
const figures=new Map();
function fighter(){return school.state.roster.find(f=>f.id===selected)||school.state.roster[0]}
function save(){if(!hasSave)return;try{if(saveEnabled){localStorage.setItem(SAVE_KEY,JSON.stringify(school.export()));localStorage.setItem('sample-selected',selected)}}catch{saveEnabled=false}const warning=$('save-warning');warning.hidden=saveEnabled;warning.textContent=saveEnabled?'':'Автосохранение недоступно. Скачай копию через меню.'}
function art(spec){spec={...spec,art:({weapon:13,offhand:6,armor:14,helmet:15,legs:3})[spec.slot]??13};return `<span class="art" style="background-position:${spec.art%4*100/3}% ${Math.floor(spec.art/4)*100/3}%"></span>`}
function canvas(f,key=f.id){figures.set(key,f);return `<canvas width="400" height="500" data-fighter="${e(key)}" aria-label="${e(f.name)} · оснащение бойца"></canvas>`}
await preparePreviews();
function paint(){for(const canvas of document.querySelectorAll('canvas[data-fighter]')){const f=figures.get(canvas.dataset.fighter);if(f)drawPreview(canvas,f)}}

function modal(title,body,actions=[]){$('title').textContent=title;$('content').innerHTML=body;$('content').scrollTop=0;$('actions').innerHTML='';for(const [label,fn,disabled] of actions){const b=document.createElement('button');b.textContent=label;b.disabled=!!disabled;b.onclick=()=>{try{fn();save();$('modal').close();render()}catch(err){$('content').insertAdjacentHTML('afterbegin',`<p class="notice">${e(err.message)}</p>`)}};$('actions').append(b)}if(!$('modal').open)$('modal').showModal();paint()}
function appearancePicker(fighter) {
 const choices = [...library.packs.values()].filter(pack => pack.id === library.defaultPack || pack.starterEquipment);
 const current = library.packs.has(fighter.assetPack) ? fighter.assetPack : library.defaultPack;
 return `<label class="appearance-picker">Облик <select id="fighter-appearance">${choices.map(pack =>
  `<option value="${e(pack.id)}"${pack.id===current?' selected':''}>${e(pack.displayName || 'Классический')}</option>`
 ).join('')}</select></label>`;
}
function headPicker(fighter) {
 const faces = [...library.heads.values()];
 if (!faces.length) return '';
 return `<label class="appearance-picker">Лицо <select id="fighter-face"><option value="">Базовое</option>${faces.map(face =>
  `<option value="${e(face.id)}"${face.id===fighter.headVariant?' selected':''}>${e(face.displayName || face.id)}</option>`
 ).join('')}</select></label>`;
}
function selectBar(){return `<div class="toolbar"><label>Боец <select id="fighter-select">${school.state.roster.map(f=>`<option value="${e(f.id)}"${f.id===fighter().id?' selected':''}>${e(f.name)}</option>`).join('')}</select></label><span>${school.talentPoints(fighter())} очк. перков</span></div>`}
function render(){
 if(hasSave){const hash=view==='creator'?'menu':view;if(location.hash!=='#'+hash)history.replaceState(null,'','#'+hash);}
 figures.clear();const previousMap=document.querySelector('.campaign-map-viewport');if(previousMap)mapScroll=[previousMap.scrollLeft,previousMap.scrollTop];if(renderedKey){scrolls[renderedKey]=$('screen').scrollTop;const tree=document.querySelector('.tree-viewport');if(tree)treeScrolls[renderedKey]=[tree.scrollLeft,tree.scrollTop];}const key=[view,selected,trader,category,quality].join(':');save();$('day').innerHTML='<img class="campaign-icon" src="assets/campaign-ui/icon-day.webp" alt=""><span>День +1 · '+school.upkeep()+' ден.</span>';$('resources').innerHTML=`<span><img class="campaign-icon" src="assets/campaign-ui/icon-day.webp" alt="">День ${school.state.day}</span><span><img class="campaign-icon" src="assets/campaign-ui/icon-coins.webp" alt="">${school.state.gold} ден.</span><span><img src="assets/ui/fame.svg?v=mobile2" alt="">Слава ${school.state.fame}</span>${school.state.event?'<button class="alpha-event" data-header-event aria-label="Открыть событие"><img src="assets/campaign-ui/icon-contract.webp" alt=""><span>Событие</span></button>':''}`;document.querySelectorAll('footer [data-view]').forEach(b=>{const active=b.dataset.view===view;b.classList.toggle('selected',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});sectionsToggle.classList.toggle('section-active',!!secondarySections.querySelector('[aria-current=page]'));const f=fighter();let html='';if(view==='map')html=campaignMapView({school,chosen:mapChoice,selected:f.id,canvas,zoom:mapZoom});if(view==='settlement')html=settlementView({school,selected:f.id,canvas});if(view==='menu')html=menuView({hasSave,hasBackup});
if(view==='creator')html=createHeroView();
if(view==='company')html=companyView({school,selected:f.id,canvas});
if(view==='school')html=selectBar()+campView({school,fighter:f});
if(view==='journal')html=journalView(school);
if(view==='gear'){const list=(trader?CATALOG.flatMap(x=>(quality==='all'?QUALITIES:QUALITIES.filter(q=>q.id===quality)).map(q=>school.shopOffer(x.id,q.id))):school.state.inventory.map(i=>({...itemSpec(i),item:i}))).filter(g=>(category==='all'||g.slot===category)&&(quality==='all'||g.quality===quality));html=selectBar()+`<div class="sheet"><section class="hero">${appearancePicker(f)}${headPicker(f)}${canvas(f)}<div class="slots">${Object.entries(SLOTS).map(([slot,name])=>`<button data-slot="${slot}">${slot==='offhand'?(f.role==='retiarius'?'Сковывание':'Щит'):name}<br><small>${e(school.gear(f,slot)?.name||school.baseEquipment(f,slot)||'Не надето')}</small></button>`).join('')}</div></section><section><div class="toolbar"><h2>${trader?'Торговец':'Вещи убежища'}</h2><button data-do="toggle-trader">${trader?'Общий инвентарь':'К торговцу'}</button></div><div class="filters"><label>Категория<select id="category">${[['all','Все вещи'],...Object.entries(SLOTS)].map(([id,name])=>`<option value="${id}"${category===id?' selected':''}>${name}</option>`).join('')}</select></label><label>Качество<select id="quality">${[{id:'all',name:'Все качества'},...QUALITIES].map(q=>`<option value="${q.id}"${quality===q.id?' selected':''}>${q.name}</option>`).join('')}</select></label></div><div class="inventory">${list.map(g=>`<button class="item" data-item="${e(g.item?.id||g.id)}" data-trader="${trader}" data-quality="${g.quality}">${art(g)}<small>${e(g.name)}<br>${g.qualityName} · ${g.condition}%${trader?' · '+g.price+' ден.':''}</small>${!trader?'<span class="owner">'+e(school.state.roster.find(owner=>Object.values(owner.equipment).includes(g.item.id))?.name||'В кладовой')+'</span>':''}</button>`).join('')||'<p>Инвентарь пуст. Предметы можно купить у торговца.</p>'}</div></section></div>`}
if(view==='arena')html=selectBar()+extras.arenaTools()+`<div class="contracts">${CONTRACTS.filter(c=>c.description).map(c=>{const o=school.offer(c.id);return `<button class="contract" data-contract="${c.id}">${canvas(o.opponent)}<h2>${e(c.name)}</h2><p>${e(o.opponent.name)} · ${e(ROLES[o.opponent.role])}</p><p>Гонорар ${o.appearance} · победа +${o.prize} · взнос ${o.fee}</p><small>${e(c.tag)} · ${['Без риска травм','Обычный риск травмы','Высокий риск травмы'][c.danger]} · ${o.used?'Сыграно сегодня':o.locked?'Нужно славы '+c.requiredFame:'Доступно'}</small></button>`}).join('')}</div>`;
if(view==='skills')html='<div class="alpha-actions alpha-knowledge"><button data-do="folmer-build">Трактаты, магия и мутации</button></div>'+extras.skills(f,canvas,selectBar);$('screen').innerHTML=html;$('screen').dataset.view=view;renderedKey=key;const mapViewport=document.querySelector('.campaign-map-viewport');if(mapViewport){
 const stage=mapViewport.querySelector('.campaign-map-stage'),pin=stage.querySelector('[aria-pressed="true"]');
 if(mapScroll)mapViewport.scrollTo(...mapScroll);else centerMapPin(mapViewport,pin);
 let drag=null;mapViewport.addEventListener('pointerdown',ev=>{if(ev.pointerType!=='mouse'||ev.button!==0||ev.target.closest('button'))return;drag={x:ev.clientX,y:ev.clientY,left:mapViewport.scrollLeft,top:mapViewport.scrollTop};mapViewport.setPointerCapture(ev.pointerId);mapViewport.classList.add('dragging')});
 mapViewport.addEventListener('pointermove',ev=>{if(!drag)return;mapViewport.scrollLeft=drag.left+drag.x-ev.clientX;mapViewport.scrollTop=drag.top+drag.y-ev.clientY});
 const release=()=>{drag=null;mapViewport.classList.remove('dragging')};mapViewport.addEventListener('pointerup',release);mapViewport.addEventListener('pointercancel',release);mapViewport.addEventListener('lostpointercapture',release);
}$('screen').scrollTop=scrolls[key]||0;const tree=document.querySelector('.tree-viewport');if(tree&&treeScrolls[key])tree.scrollTo(...treeScrolls[key]);for(const id of ['category','quality'])$(id)?.addEventListener('change',ev=>{if(id==='category')category=ev.target.value;else quality=ev.target.value;localStorage.setItem('lanista-ui-v10',JSON.stringify({category,quality}));render()});$('fighter-select')?.addEventListener('change',ev=>{selected=ev.target.value;render()});$('fighter-appearance')?.addEventListener('change',ev=>{f.assetPack=ev.target.value;render()});$('fighter-face')?.addEventListener('change',ev=>{f.headVariant=ev.target.value;render()});paint()}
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
$('screen').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;const f=fighter();if(b.dataset.mapSelect){mapChoice=b.dataset.mapSelect;render();return}if(b.dataset.mapZoom){const viewport=document.querySelector('.campaign-map-viewport'),stage=viewport?.querySelector('.campaign-map-stage'),cx=stage?(viewport.scrollLeft+viewport.clientWidth/2)/stage.offsetWidth:.5,cy=stage?(viewport.scrollTop+viewport.clientHeight/2)/stage.offsetHeight:.5;mapZoom=Math.max(1,Math.min(2,mapZoom+Number(b.dataset.mapZoom)*.25));render();const v=document.querySelector('.campaign-map-viewport'),st=v?.querySelector('.campaign-map-stage');if(st){v.scrollTo(cx*st.offsetWidth-v.clientWidth/2,cy*st.offsetHeight-v.clientHeight/2)}return}if(b.dataset.mapTravel){const id=b.dataset.mapTravel,status=routeStatus(school,id);if(!status.allowed)return;modal('Путешествие · '+status.arena.name,'<p>Путь займёт один день. Дорога '+status.arena.fare+' ден., жалование и лагерь '+status.upkeep+' ден.</p><p>'+(status.freeReturn?'Город оплатит минимальное содержание; слава уменьшится.':'Всего '+status.total+' ден. Действующие занятия и лечение продвинутся на день.')+'</p>',[['Отправиться',()=>{school.travel(id);mapChoice=id}]]);return}if (b.dataset.do==='main-menu') { view='menu'; render(); return; }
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
if(extras.handle(b,f))return;if(b.dataset.select){selected=b.dataset.select;render();return}if(b.dataset.do==='folmer-build'){openBuild();return}if(b.dataset.do==='settlement'){view='settlement';render();return}if(b.dataset.do==='settlement-map'){view='map';mapChoice=school.state.circuit.location;render();return}if(b.dataset.do==='settlement-market'){trader=true;view='gear';render();return}if(b.dataset.do==='journal'){view='journal';render();return}if(b.dataset.do==='school'){view='school';render();return}if(b.dataset.do==='gear'){view='gear';render()}if(b.dataset.do==='arena'){view='arena';render()}if(b.dataset.do==='toggle-trader'){trader=!trader;render()}if(b.dataset.do==='center-node')document.getElementById('node-'+perk)?.scrollIntoView({block:'center',behavior:'smooth'});if(b.dataset.do==='tree-top')$('screen').scrollTo({top:0,left:0,behavior:'smooth'});
if(b.dataset.do==='train'){extras.training(f);return;}
if(b.dataset.do==='clinic'){extras.clinic(f);return;}
if(b.dataset.slot){const slot=b.dataset.slot;modal(SLOTS[slot]+' · '+f.name,extras.slot(f,slot,art),[['Снять',()=>school.equip(f.id,slot,null),!school.gear(f,slot)]])}
if(b.dataset.item){extras.item(b,f,art);return;}
}
function startCreation() {
 draft={name:'Бренн',role:'murmillo',origin:'soldier',assetPack:'folmer-starter-male-v1',headVariant:''};
 view='creator';
 render();
}

function createHeroView() {
 const preview=School.foundCompany({...draft,name:draft.name.trim()||'Командир'}).state.roster[0];
 const packs=[...library.packs.values()].filter(pack=>pack.id===library.defaultPack||pack.starterEquipment)
  .map(pack=>[pack.id,pack.displayName||'Классический']);
 const faces=[['','Базовое'],...[...library.heads.values()].map(face=>[face.id,face.displayName||face.id])];
 return creatorView({draft,preview,canvas,packs,faces});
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
  $('company-creator').elements.namedItem(ev.target.name).focus();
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
$('close').onclick=()=>$('modal').close();$('day').onclick=()=>{showSections(false);try{const report=school.nextDay();save();render();modal('Новый день',report.map(x=>`<p>${e(x)}</p>`).join(''))}catch(err){modal('Недоступно',`<p>${e(err.message)}</p>`)}};document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{showSections(false);view=b.dataset.view;render()});$('system').onclick=()=>{showSections(false);view='menu';render()};$('resources').addEventListener('click',ev=>{if(ev.target.closest('[data-header-event]'))extras.handle({dataset:{extra:'event'}},fighter());});const extras=installExtras({school,$,e,modal,render,fighter,canvas,paint,save,select:id=>{selected=id},go:v=>{view=v;render()}});window.addEventListener('hashchange',()=>{
 if(!hasSave)return;
 const target=location.hash.slice(1);
 if(target==='menu'||campaignViews.includes(target)){view=target;render();}
});
if(school.state.pendingBattle&&view!=='menu'){location.replace('battle.html')}else render();
