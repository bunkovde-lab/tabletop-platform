import {TECHNIQUES} from './combat-techniques.js';
import {CATALOG,SLOTS} from './shop.js?v=expedition1';
import {JOB_BY_ID} from './expedition-data.js';
import {drawPortrait} from './animation/canvas-preview.js?v=helmet-fit1';
import {CLASSIC_BODY} from './classic-loadout.js';
import {armoryIcon} from './armory-icons.js';
import {INJURY_LABELS} from './battle-consequences.js?v=expedition1';
import {escapeText} from './company-ui.js?v=expedition1';
import {EffectPool} from './animation/effect-pool.js?v=1.1.1-r2';
import {prepareAnimationLibrary,preloadAnimationPacks,registerAnimationFrames} from './animation/library.js?v=classic-armory';
import {PaintedFighter} from './folmer-rig.js?v=helmet-fit1';
import {mutationParts} from './asset-standard.js?v=1.1.1-r2';
import {installBattleUI} from './folmer-ui.js?v=mobile-alpha1';
import {RIG_ART} from './visual-loadout.js?v=classic-armory';
import {coverFrame,lockOverlay,mayResume} from './tablet-ui.js?v=1.1.1-r2';
import {SurrenderConfirmation} from './surrender.js?v=1.1.1-r2';
import { ARENAS,BATTLE_SITES,battleSite } from './journey.js?v=arena-season';
import { TRAITS,TALENTS,CUP_ROUNDS,CUP_BONUS } from './progression.js?v=expedition1';
import { Duel } from './folmer-combat.js?v=finals1';
import { Campaign } from './campaign.js?v=mobile-alpha1';
import { ROLES,CONTRACTS } from './school.js?v=arena-season';
const campaign=new Campaign();
const $=id=>document.getElementById(id);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t);
const clock=t=>`${String(Math.floor(t/60)).padStart(2,'0')}:${String(Math.floor(t%60)).padStart(2,'0')}`;
let names=['Бренн','Корен'];
let folmerUI;
let checkpointAt=0;
let scene,duel=new Duel(7341),round=0,cinema=false,modal='',modalPaused=false,surrenderPrompt=null,focusEpoch=0,modalEpoch=0,managerPause=null;
let soundEnabled=true,record={wins:0,losses:0,bouts:0},noticeTimer;
try{record={...record,...JSON.parse(localStorage.getItem('lanista-record')||'{}')};soundEnabled=localStorage.getItem('lanista-sound')!=='off';}catch{}
const reduced=localStorage.getItem('lanista-reduce-effects')==='true'||matchMedia('(prefers-reduced-motion: reduce)').matches;


class ArenaScene extends Phaser.Scene {
  constructor(){super('Arena');this.fx=[];this.ambient=[];this.ambientT=0;}
  preload(){preloadAnimationPacks(this);
    this.load.on('progress',p=>{
      $('load-progress').value=p;
      if($('reload').hidden)$('load-text').textContent=p<.65?'Загружаем арену и бойцов…':'Готовим поединок…';
    });
    this.load.on('loaderror',file=>{showError('Не удалось загрузить ресурсы. Проверь соединение и попробуй снова.');console.error('Asset failed',file.key);});
    this.load.image('items','./assets/equipment-atlas.png');
    const pending=campaign.school.state.pendingBattle;
    const activeSite=battleArena();
    const backgrounds=pending?[...new Set([ARENAS[0],activeSite])]:ARENAS;
    for(const site of backgrounds)this.load.image(site.asset,'./assets/'+site.image);
    this.load.image('ludus','./assets/ludus.png');
    for(const key of ['cassius','nereus','heads']){this.load.image(key,`./assets/${key}.png`);this.load.json(key+'Frames',`./assets/${key}-frames.json`);}
    for(const key of ['foreFront','handFront','shinFront','head'])this.load.image('mut-'+key,'./assets/folmer/'+key+'.png');
    for(const key of ['impact','block','swing','crowd','drums','victory'])this.load.audio(key,`./assets/${key}.wav`);
  }
  create(){
    scene=this;registerAnimationFrames(this);
    for(const key of ['cassius','nereus','heads']){const texture=this.textures.get(key);for(const [name,rect] of Object.entries(this.cache.json.get(key+'Frames')))texture.add(name,0,...rect);}
    for(const cfg of Object.values(RIG_ART))if(cfg.source==='items')this.textures.get('items').add(cfg.frame,0,...cfg.rect);
    this.bg=this.add.image(0,0,'arena').setOrigin(0).setDepth(0);
    this.fighters=[new PaintedFighter(this,'cassius',true),new PaintedFighter(this,'nereus',false,1)];
    const g=this.make.graphics({x:0,y:0,add:false});g.fillStyle(0xffffff);g.fillCircle(8,8,8);g.generateTexture('mote',16,16);g.destroy();this.effectPool=new EffectPool(this);
    for(let i=0;i<(reduced?12:38);i++){const p=this.add.image(Math.random()*this.scale.width,Math.random()*this.scale.height,'mote').setTint(0xffdf9f).setAlpha(Math.random()*.2).setScale(.05+Math.random()*.11).setDepth(2);this.ambient.push({sprite:p,speed:5+Math.random()*10,phase:Math.random()*6});}
    this.crowd=this.sound.add('crowd',{loop:true,volume:.25});this.drums=this.sound.add('drums',{loop:true,volume:.13});this.sound.mute=!soundEnabled;
    this.scale.on('resize',()=>this.layout());this.layout();
    $('start').disabled=false;$('app').dataset.phase='ready';
    this.input.keyboard?.on('keydown',ev=>{if(ev.repeat||modal||campaign.view!=='arena'||!$('campaign-modal').hidden||['SELECT','INPUT'].includes(ev.target.tagName))return;if(ev.code==='Space'){ev.preventDefault();pause();}if(ev.code==='KeyH')toggleCinema();});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)focusEpoch++;if(document.hidden&&duel.phase==='fighting'&&!duel.paused){duel.togglePause();this.sound.pauseAll();campaign.checkpoint(duel);syncUI();}});
    this.game.events.on(Phaser.Core.Events.BLUR,()=>{focusEpoch++;if(duel.phase==='fighting'&&!duel.paused){duel.togglePause();this.sound.pauseAll();campaign.checkpoint(duel);syncUI();}});
    window.addEventListener('blur',()=>{focusEpoch++;if(duel.phase==='fighting'&&!duel.paused){duel.togglePause();this.sound.pauseAll();campaign.checkpoint(duel);syncUI();}});
    campaign.mount({prepare:prepareBattle,restore:restoreBattle,managerOpen:()=>{if(!managerPause){managerPause={paused:duel.paused,epoch:focusEpoch};if(duel.phase==='fighting'&&!duel.paused){duel.togglePause();this.sound.pauseAll();campaign.checkpoint(duel);}}},managerClose:()=>{if(managerPause&&mayResume(managerPause.paused,managerPause.epoch,focusEpoch)&&duel.phase==='fighting'&&duel.paused){duel.togglePause();if(soundEnabled)this.sound.resumeAll();}managerPause=null;syncUI();},view:view=>{
      this.bg.setTexture(view==='arena'?battleArena().asset:'ludus');document.querySelector('.stage-caption span:nth-child(2)').textContent=battleArena().name.toUpperCase();requestAnimationFrame(()=>this.layout());
      for(const f of this.fighters){f.root.setVisible(view==='arena');f.shadow.setVisible(view==='arena');}
      if(view!=='arena'){this.crowd.stop();this.drums.stop();$('show-result').hidden=true;if(cinema)toggleCinema();}
    }},this);
    const observer=new ResizeObserver(()=>this.layout());for(const el of [document.querySelector('.fighters-hud'),$('battle-controls'),$('preparation')])observer.observe(el);window.addEventListener('lanista-layout',()=>requestAnimationFrame(()=>this.layout()));
    folmerUI=installBattleUI(()=>duel,()=>campaign.checkpoint(duel));new ResizeObserver(()=>this.layout()).observe(document.getElementById('folmer-dock'));syncUI();this.layout();$('loader').hidden=true;
  }
  layout(){
    const w=this.scale.width,h=this.scale.height;
    const image=this.bg.texture.getSourceImage();
    const area=BATTLE_SITES.find(arena=>arena.asset===this.bg.texture.key);
    const frame=coverFrame(w,h,image.width,image.height,area?.composition||{x:.5,y:.5});
    this.bg.setScale(frame.scale).setPosition(frame.x,frame.y);
    const inArena=campaign.view==='arena';
    const hud=document.querySelector('.fighters-hud').getBoundingClientRect();
    const dock=document.getElementById('folmer-dock');
    const controls=dock&&!dock.hidden?dock:$(duel.phase==='ready'?'preparation':'battle-controls');
    const bounds=controls.getBoundingClientRect();
    const sideDock=inArena&&dock&&!dock.hidden&&matchMedia('(orientation: landscape) and (max-height: 520px) and (max-width: 1050px)').matches;
    this.stageWidth=sideDock?bounds.left-8:w;
    const top=inArena?hud.bottom+6:130;
    const bottom=!inArena?h-120:sideDock?h-16:!controls.hidden?bounds.top-12:h-56;
    this.arenaFoot=Math.max(top+38,bottom);
    const groundY=(area?.ground??.70)*image.height;
    const groundScale=Math.max(w/image.width,this.arenaFoot/groundY,(h-this.arenaFoot)/(image.height-groundY));
    this.bg.setScale(groundScale).setPosition((w-image.width*groundScale)/2,this.arenaFoot-groundY*groundScale);
    document.documentElement.style.setProperty('--hud-bottom',Math.max(100,hud.bottom)+'px');
    this.stageFit=Math.max(.12,Math.min(this.stageWidth/880,(this.arenaFoot-top)/470));
    this.offset=0;
    this.frameFighters(w,h);
  }
  frameFighters(w,h){
    w=this.stageWidth||w;
    const [first,second]=duel.fighters;
    const left=Math.min(first.x,second.x),right=Math.max(first.x,second.x);
    const margin=Math.min(w*.045,35);
    const tilt=Math.max(...this.fighters.map(fighter=>Math.abs(fighter.controller.roll)));
    // Widen the frame with the rolling silhouette so the camera follows the fall.
    const reach=mix(220,460,ease(clamp(tilt/1.2,0,1)));
    this.fit=Math.min(this.stageFit,(w-2*margin)/(right-left+2*reach));
    const available=(w/2-margin)/this.fit-reach;
    const target=((left+right)/2-800)*.65;
    this.offset=clamp(mix(this.offset,target,.045),right-800-available,left-800+available);
    for(let i=0;i<2;i++)this.fighters[i].layout(duel.fighters[i],w,h,this.fit,this.offset);
  }
  update(t,delta){
    if(!this.fighters)return;
    const now=performance.now();const dt=Math.min(.25,Math.max(0,(now-(this.lastTick??now-16.667))/1000));this.lastTick=now;this.ambientT+=dt;
    if(campaign.view!=='arena')return;
    duel.step(dt);
    for(const event of duel.drain())handleEvent(event);
    const animDelta=duel.paused?0:dt*(duel.phase==='fighting'?duel.speed:1);
    const w=this.scale.width,h=this.scale.height;
    for(let i=0;i<2;i++)this.fighters[i].pose(duel.fighters[i],animDelta,this.ambientT,i===0?duel.mode:'');
    this.frameFighters(w,h);
    for(const p of this.ambient){p.sprite.x+=Math.sin(this.ambientT*.4+p.phase)*dt*6;p.sprite.y-=p.speed*dt;if(p.sprite.y<0){p.sprite.y=h;p.sprite.x=Math.random()*w;}}
    for(let i=this.fx.length-1;i>=0;i--){const f=this.fx[i];f.life-=animDelta;if(f.life<=0){this.effectPool.release(f.obj);this.fx.splice(i,1);continue;}f.obj.x+=f.vx*animDelta;f.obj.y+=f.vy*animDelta;f.vy+=f.gravity*animDelta;f.obj.alpha=Math.min(1,f.life/f.fade)*f.alpha;}
    if(duel.phase==='fighting'&&!duel.paused&&!reduced&&Math.random()<dt*7){const i=duel.fighters[0].moving?0:1;if(duel.fighters[i].moving)this.dust(i,3);}
    if(duel.phase==='fighting'&&now-checkpointAt>2000){campaign.checkpoint(duel);checkpointAt=now;}
    syncUI();
  }
  point(i,y=260){const f=this.fighters[i];return {x:f.root.x,y:f.root.y-y*this.fit};}
  text(i,txt,color='#f5e7c8'){const p=this.point(i,420);const obj=this.effectPool.acquire('text');if(!obj)return;obj.setPosition(p.x,p.y).setText(txt).setColor(color).setFontSize(Math.max(17,25*this.fit)).setDepth(30);this.fx.push({obj,life:1.05,fade:.5,vx:0,vy:-35,gravity:0,alpha:1});}
  dust(i,count=10,spark=false){const p=this.point(i,spark?260:6);for(let j=0;j<count;j++){const obj=this.effectPool.acquire('image');if(!obj)break;obj.setTexture('mote').setPosition(p.x+(Math.random()-.5)*28,p.y).setTint(spark?0xffd894:0xd2b078).setScale((spark?.09:.15)+Math.random()*.13).setAlpha(spark?.9:.35).setDepth(21);this.fx.push({obj,life:.4+Math.random()*.35,fade:.6,vx:(Math.random()-.5)*(spark?170:90),vy:-Math.random()*(spark?120:50),gravity:spark?180:30,alpha:spark?1:.4});}}
  strike(i){if(reduced)return;const p=this.point(i,290);const g=this.effectPool.acquire('graphics');if(!g)return;g.setDepth(22);g.lineStyle(3,0xffe3ab,.7);g.beginPath();g.arc(p.x,p.y,70*this.fit,Phaser.Math.DegToRad(-45),Phaser.Math.DegToRad(70));g.strokePath();this.fx.push({obj:g,life:.18,fade:.18,vx:0,vy:0,gravity:0,alpha:.8});}
  net(i){const p=this.point(i,115);const g=this.effectPool.acquire('graphics');if(!g)return;g.setDepth(15);g.lineStyle(1,0xc3ac78,.7);for(let j=0;j<8;j++){const off=(j-3.5)*15*this.fit;g.lineBetween(p.x-65*this.fit,p.y+off*.35,p.x+65*this.fit,p.y+off*.35+15*this.fit);g.lineBetween(p.x+off,p.y-35*this.fit,p.x+off+20*this.fit,p.y+35*this.fit);}this.fx.push({obj:g,life:duel.fighters[i].net||1.8,fade:.4,vx:0,vy:0,gravity:0,alpha:.8});}
  audio(key,config={}){if(soundEnabled)this.sound.play(key,{volume:key==='swing'?.16:.4,rate:.92+Math.random()*.16,...config});}
}

function syncUI(){
  $('app').dataset.phase=duel.phase;folmerUI?.sync();
  for(let i=0;i<2;i++){const f=duel.fighters[i];$('hp-'+i).style.width=`${f.hp/f.maxHp*100}%`;$('stamina-'+i).style.width=`${f.stamina}%`;$('health-'+i).textContent=`${Math.ceil(f.hp)} / ${f.maxHp}`;}
  $('clock').textContent=clock(duel.time);$('favor-fill').style.width=`${duel.favor}%`;$('favor-value').textContent=Math.round(duel.favor);
  $('phase-text').textContent=duel.phase==='ready'?'КОНТРАКТ ГОТОВ':duel.phase==='finished'?'ПОЕДИНОК ОКОНЧЕН':duel.paused?'ПАУЗА':'ДУЭЛЬ НАЧАЛАСЬ';
  $('match-rule').textContent=duel.phase==='finished'?'ОБА БОЙЦА ЖИВЫ':duel.fighters.some(f=>f.enraged)?'ЯРОСТЬ ЧЕМПИОНА':'ДО СДАЧИ';
  $('preparation').hidden=duel.phase!=='ready';$('battle-controls').hidden=duel.phase!=='fighting';
  $('pause').textContent=duel.paused?'Продолжить':'Ⅱ';$('pause').setAttribute('aria-label',duel.paused?'Продолжить бой':'Пауза');$('speed').textContent='×'+duel.speed;
  const activeNames={attack:'Натиск',guard:'Защита',show:'Игра на публику'};
  $('order-reason').textContent=duel.modeLeft>0?'Дождись окончания приказа':duel.orders?'Доступно приказов: '+duel.orders:'Приказы использованы';
  $('order-active').textContent=duel.modeLeft>0?`${activeNames[duel.mode]} · ${Math.ceil(duel.modeLeft)} сек.`:'Нет активного приказа';
  document.querySelectorAll('#orders-count i').forEach((el,i)=>el.classList.toggle('used',i>=duel.orders));
  document.querySelectorAll('[data-order]').forEach(el=>{const active=duel.modeLeft>0&&el.dataset.order===duel.mode,blocked=duel.modeLeft>0;el.disabled=duel.phase!=='fighting'||blocked||duel.orders<=0;el.classList.toggle('active',active);el.setAttribute('aria-pressed',String(active));const hint=active?'Идёт':blocked?'Жди':duel.orders<=0?'Нет зарядов':'Готов';el.querySelector('small').textContent=hint;el.setAttribute('aria-describedby','order-reason order-active');});
}
function notice(text){clearTimeout(noticeTimer);$('notice').textContent=text;$('notice').classList.add('visible');noticeTimer=setTimeout(()=>$('notice').classList.remove('visible'),2700);}
function handleEvent(e){
  for(let i=0;i<scene.fighters.length;i++)scene.fighters[i].onCombatEvent(e,i);
  switch(e.type){
    case 'ability':scene.text(e.i,e.label,e.skill==='magic'?'#c3a0ef':'#e0adac');scene.dust(e.i,8,e.skill==='mutation');break;
    case 'parry':scene.text(e.target,'ПАРИРОВАНИЕ','#d7d0bc');break;
    case 'injury':scene.text(e.i,e.label,'#f1a2a2');break;
    case 'start':notice(battleArena().name+' · '+battleArena().condition);break;
    case 'swing':{
      scene.audio('swing');
      const move=TECHNIQUES[duel.fighters[e.i].technique];
      if(move)scene.text(e.i,move.label,'#ebce91');
      break;
    }
    case 'shieldDamage':scene.text(e.target,e.broken?'ЩИТ СЛОМАН':'ЩИТ ТРЕСНУЛ','#e6bc83');scene.dust(e.target,6,true);break;
    case 'impactTechnique':scene.text(e.target,e.trip?'СБИТ С НОГ':'ОТТОЛКНУТ','#ebce91');break;
    case 'miss':scene.text(e.target,'УКЛОНЕНИЕ','#a9d3cd');break;
    case 'block':scene.text(e.target,'БЛОК','#e1c78f');scene.dust(e.target,9,true);scene.audio('block');break;
    case 'hit':scene.text(e.target,`${e.critical?'КРИТ! ': '−'}${Math.round(e.damage)}`,e.critical?'#ffb49b':'#ffedc4');scene.dust(e.target,7,true);scene.strike(e.target);scene.audio('impact');if(e.critical){notice(names[e.i]+': точное попадание!');if(!reduced)scene.cameras.main.shake(110,.0014);}break;
    case 'net':scene.dust(e.target,4);scene.text(e.target,'СКОВАН','#dbca9e');notice('Сковывание: '+names[e.target]+' теряет подвижность');break;
    case 'order':notice({attack:'Дави! '+names[0]+' переходит в натиск.',guard:'Осторожно! '+names[0]+' бережёт силы.',show:'Публика ждёт зрелища. Сделай это красиво.'}[e.mode]);break;
    case 'perkTrigger':notice(names[e.i]+': второе дыхание! +30 сил.');scene.text(e.i,'ВТОРОЕ ДЫХАНИЕ','#bfe6b2');break;
    case 'bossPhase':notice(names[e.i]+' впадает в ярость! Урон +18%.');scene.text(e.i,'ЯРОСТЬ','#ffad7c');scene.fighters[e.i].weapon.setTint(0xffad7c);scene.audio('drums',{volume:.3});break;
    case 'finish':finish(e);break;
  }
}
function lineup(profiles){
  scene.fighters.forEach(f=>f.destroy());
  scene.fighters=profiles.map((p,i)=>new PaintedFighter(scene,p.heavy?'cassius':'nereus',p.heavy,i,{...p,assetPack:CLASSIC_BODY,classicArmory:true}));
  names=profiles.map(p=>p.name);
  duel.fighters.forEach((f,i)=>{if(f.enraged)scene.fighters[i].weapon.setTint(0xffad7c);});
  for(let i=0;i<2;i++){
    $('fighter-name-'+i).textContent=names[i];$('nickname-'+i).textContent='';
    const panel=$(i===0?'inspect-cassius':'inspect-nereus');panel.setAttribute('aria-label','Осмотреть бойца '+names[i]);
    panel.querySelector('.fighter-kicker').textContent=(i===0?'ВАШЕ УБЕЖИЩЕ':profiles[i].schoolName||'СОПЕРНИК')+' · '+ROLES[profiles[i].role].toUpperCase();
    const portrait=panel.querySelector('.portrait');portrait.className='portrait';portrait.style.backgroundImage='none';
    portrait.innerHTML='<canvas class="duel-portrait-canvas" width="176" height="176" aria-hidden="true"></canvas>';
    drawPortrait(portrait.firstElementChild,profiles[i],id=>scene.textures.get('anim-pack:'+id).getSourceImage(),i===0?1:-1);
  }
  campaign.paint();scene.fx.forEach(f=>scene.effectPool.release(f.obj));scene.fx=[];scene.layout();
}
function battleArena(){
  const pending=campaign.school.state.pendingBattle;
  return battleSite(pending?.terms?.siteId||JOB_BY_ID[pending?.expeditionId]?.target||pending?.arenaId||duel.fighters[0].profile.arenaId);
}
function prepareBattle(p){
  duel=new Duel(7341,p.profiles);lineup(p.profiles);
  $('show-result').hidden=true;$('app').classList.remove('has-result');
  $('offer-title').textContent=p.offer.name;$('offer-subtitle').textContent=p.offer.description+' · '+p.offer.arenaName+': '+p.offer.arenaCondition;
  $('offer-fee').textContent=`Взнос: ${p.offer.fee} ден. · Победа: ${p.offer.appearance+p.offer.prize} ден. + публика`;
  document.querySelector('.preparation-copy .eyebrow').textContent='КОНТРАКТ · '+p.offer.arenaName.toUpperCase();syncUI();
}
function restoreBattle(p){
  const recovered=!!p.checkpoint;
  try{duel=p.checkpoint?Duel.restore(p.checkpoint):new Duel(p.seed,p.profiles);}catch{duel=new Duel(p.seed,p.profiles);}
  if(duel.phase==='ready')duel.start();duel.drain();
  campaign.prepared={fighterId:p.fighterId,contractId:p.contractId};lineup(p.profiles);
  if(duel.phase==='fighting'){
    duel.paused=recovered||document.hidden;
    if(!recovered)campaign.checkpoint(duel);
  }
  if(duel.phase==='finished')finish({winner:duel.winner,reason:duel.reason});
  else if(recovered)notice('Поединок восстановлен. Нажми «Продолжить».');syncUI();
}
function start(){if(!scene||campaign.view!=='arena'||duel.phase!=='ready')return;
  try{const p=campaign.begin();duel=new Duel(p.seed,p.profiles);lineup(p.profiles);}catch(err){notice(err.message);return;}
  closeModal();$('show-result').hidden=true;$('app').classList.remove('has-result');duel.start();campaign.checkpoint(duel);
  if(scene.sound.locked)scene.sound.unlock();
  if(soundEnabled){if(!scene.crowd.isPlaying)scene.crowd.play();if(!scene.drums.isPlaying)scene.drums.play();}syncUI();
}
function order(mode){if(modal||campaign.view!=='arena')return;if(duel.order(mode))campaign.checkpoint(duel);syncUI();}
function pause(){if(modal||campaign.view!=='arena')return;duel.togglePause();if(duel.paused)scene.sound.pauseAll();else if(soundEnabled){scene.sound.resumeAll();if(!scene.crowd.isPlaying)scene.crowd.play();if(!scene.drums.isPlaying)scene.drums.play();}campaign.checkpoint(duel);syncUI();}
function finish(e){
  const venue=battleArena();
  let result;try{result=campaign.settle(duel);}catch(err){notice(err.message);return;}
  scene.drums.stop();scene.audio('victory',{volume:.45,rate:1});
  $('result-title').textContent=result.surrendered?'Добровольная сдача':e.winner===0?names[0]+' приносит победу':'Победа: '+names[1];
  $('result-description').textContent=`${venue.name}. ${result.contract}. ${result.name}: ${result.health} / ${result.maxHp} здоровья. `+(result.injuryDays?'Травма'+(result.injuryZone?' ('+INJURY_LABELS[result.injuryZone]+')':'')+': '+result.injuryDays+' дн. Нужен отдых или лазарет.':'Боец жив. Следующее выступление — после отдыха.');
  $('result-time').textContent=clock(duel.time);$('result-favor').textContent=Math.round(duel.favor)+' / 100';$('result-record').textContent=campaign.school.state.wins+' : '+campaign.school.state.losses;
  const a=duel.fighters[0],b=duel.fighters[1];$('result-detail').innerHTML=`<div class="reward-row"><strong>+${result.income} ден.</strong><strong>+${result.fame} славы</strong><strong>+${result.xp} опыта</strong></div>${result.rewardSuppressed?'<p class="surrender-result">При добровольной сдаче награда, опыт и слава не начисляются. Уплаченный взнос не возвращается. Повреждения и ограничения дня сохранены.</p>':result.surrendered?'<p class="surrender-result">Этот бой начат до обновления и рассчитан по прежним условиям. В новых боях сдача не оплачивается.</p>':''}<p>Гонорар ${result.appearance} · премия ${result.prize} · публика ${result.spectacle}</p>${result.stake?`<p>Ставка ${result.stake} ден. · выплата ${result.stakePayout} ден.</p>`:''}<p>${escapeText(names[0])}: ${a.hits} попаданий · ${a.blocks} блоков. ${escapeText(names[1])}: ${b.hits} попаданий · ${b.blocks} блоков.</p>${result.wear.length?'<p>Износ: '+result.wear.map(item=>escapeText(item.name)+' −'+item.loss+'% ('+item.condition+'%)').join(' · ')+'</p>':''}${result.leveled?'<p class="ready-badge">Новый уровень: '+result.level+'! В убежище можно выбрать характеристики и доступные перки.</p>':''}${result.arenaTrophy?'<p class="cup-result">ЗНАК АРЕНЫ «'+result.arenaTrophy.name+'»: ещё +'+result.arenaTrophy.gold+' ден. и +'+result.arenaTrophy.fame+' славы!</p>':''}${result.leagueUpdate?'<p class="league-result">Лига школ · сезон '+result.leagueUpdate.season+': '+(result.leagueUpdate.limited?'дневной лимит достигнут': '+'+result.leagueUpdate.points+' очк. · всего '+result.leagueUpdate.total+(result.leagueUpdate.rivalChange?' · '+result.leagueUpdate.rivalName+': '+(result.leagueUpdate.rivalChange>0?'+':'')+result.leagueUpdate.rivalChange+' очк.':''))+'</p>':''}${result.sponsorUpdate?'<p class="sponsor-result">Спонсор: '+result.sponsorUpdate.title+' · '+result.sponsorUpdate.progress+' / '+result.sponsorUpdate.target+(result.sponsorUpdate.ready?' · задание выполнено!':'')+'</p>':''}${result.tournament?'<p class="cup-result">'+(result.tournament.champion?'КУБОК ЗАВОЁВАН! Ещё +'+CUP_BONUS.gold+' ден. и +'+CUP_BONUS.fame+' славы.':result.tournament.status==='lost'?'Попытка завершена. Новая запись — завтра.':'Раунд пройден. Следующий — со следующего дня.')+'</p>':''}`;
  const fighter=campaign.school.fighter(a.id);
  const points=campaign.school.talentPoints(fighter);
  const skills=$('result-skills');
  if(skills){
    skills.hidden=!result.leveled||!points;
    skills.textContent='К навыкам · '+points+' своб. очк.';
  }
  $('close-result').textContent=campaign.school.state.lastResult?.expeditionId?'К поручениям':'В лагерь';
  $('app').classList.add('has-result');if(cinema)toggleCinema();openModal('result');
}
function leaveResult(offers=false){if(location.pathname.endsWith('/battle.html')){closeModal();campaign.afterBattle();location.href=campaign.school.state.lastResult?.expeditionId?'index.html#contracts':offers?'index.html#arena':'index.html';return;}const cup=campaign.school.state.lastResult?.tournament;closeModal();campaign.afterBattle();if(offers)campaign.show(cup?'cup':'offers');}
function requestSurrender(){if(modal||campaign.view!=='arena'||duel.phase!=='fighting')return;const prompt=new SurrenderConfirmation(duel);if(!prompt.open())return;surrenderPrompt=prompt;scene.sound.pauseAll();openModal('surrender');campaign.checkpoint(duel);}
function confirmSurrender(){if(modal!=='surrender'||!surrenderPrompt)return;const prompt=surrenderPrompt;surrenderPrompt=null;const confirmed=prompt.confirm();closeModal();if(confirmed)campaign.checkpoint(duel);}
function openModal(kind){modalEpoch=focusEpoch;if(modal==='surrender'&&kind!=='surrender')return;if(duel.phase==='fighting'&&!duel.paused){duel.togglePause();modalPaused=true;scene.sound.pauseAll();}else modalPaused=false;modal=kind;lockOverlay('dialog-backdrop');$('dialog-backdrop').hidden=false;$('result-dialog').hidden=kind!=='result';$('info-dialog').hidden=kind!=='info';$('surrender-dialog').hidden=kind!=='surrender';const focus=kind==='result'?'rematch':kind==='surrender'?'cancel-surrender':'close-info';setTimeout(()=>{if(modal===kind)$(focus).focus();},30);syncUI();}
function closeModal(){const old=modal;modal='';lockOverlay(null);$('dialog-backdrop').hidden=true;$('result-dialog').hidden=true;$('info-dialog').hidden=true;$('surrender-dialog').hidden=true;if(old==='surrender'&&surrenderPrompt){if(modalEpoch!==focusEpoch)surrenderPrompt.wasPaused=true;surrenderPrompt.cancel();surrenderPrompt=null;if(duel.phase==='fighting'&&!duel.paused&&soundEnabled)scene.sound.resumeAll();campaign.checkpoint(duel);}if(mayResume(!modalPaused,modalEpoch,focusEpoch)&&duel.phase==='fighting'&&duel.paused){duel.togglePause();if(soundEnabled)scene.sound.resumeAll();}modalPaused=false;if(old==='result'&&duel.phase==='finished')$('show-result').hidden=false;syncUI();}
function info(kind){
  if(modal==='surrender'||!$('campaign-modal').hidden)return;
  if(kind==='help'){campaign.help();return;}
  const i=kind==='cassius'?0:1,f=duel.fighters[i],p=f.profile;
  $('info-kicker').textContent=i===0?'ВАШЕ УБЕЖИЩЕ':'СОПЕРНИК';$('info-title').textContent=names[i];
  const loadout=Object.entries(p.visualEquipment||{}).flatMap(([slot,item])=>{
    const entry=CATALOG.find(spec=>spec.id===item.id);
    return entry?[`<span title="${escapeText(entry.name+' · '+SLOTS[slot])}">${armoryIcon(item)}</span>`]:[];
  }).join('');
  $('info-content').innerHTML=`<p>${f.heavy?'Щитоносец — меч, щит и ближняя дистанция.':'Копейщик — копьё, сковывание и контроль дистанции.'}</p><dl><dt>Здоровье</dt><dd>${Math.ceil(f.hp)} / ${f.maxHp}</dd><dt>Урон</dt><dd>×${f.damageScale.toFixed(2)}</dd><dt>Доп. броня</dt><dd>${p.armor?'Есть':'Нет'}</dd><dt>Врождённая черта</dt><dd>${TRAITS[p.trait]?.name||'Нет данных'}</dd><dt>Таланты</dt><dd>${(p.talents||[]).map(id=>TALENTS.find(t=>t.id===id)?.name).join(', ')||'Пока нет'}</dd></dl>${loadout?'<div class="armory-line">'+loadout+'</div>':''}${p.boss?'<p class="boss-warning">Каменный Лев: при половине здоровья — ярость, +18% к урону и +25 сил.</p>':''}<p>Выбирай цель ударов, стиль и темп независимо. Голова: оглушение; корпус: дыхание; руки: хват; ноги: подвижность. Способности работают автоматически, если включены в убежище. Высокий темп расходует больше сил. ×2 ускоряет просмотр, сохраняя правила боя.</p>`;openModal('info');
}
function toggleCinema(){if(campaign.view!=='arena'&&!cinema)return;cinema=!cinema;$('app').classList.toggle('cinema',cinema);$('return-hud').hidden=!cinema;}
function toggleSound(){soundEnabled=!soundEnabled;if(scene){scene.sound.mute=!soundEnabled;if(soundEnabled&&duel.phase==='fighting'&&!duel.paused){if(scene.sound.locked)scene.sound.unlock();scene.sound.resumeAll();if(!scene.crowd.isPlaying)scene.crowd.play();if(!scene.drums.isPlaying)scene.drums.play();}}$('sound').classList.toggle('muted',!soundEnabled);$('sound').setAttribute('aria-label',soundEnabled?'Выключить звук':'Включить звук');try{localStorage.setItem('lanista-sound',soundEnabled?'on':'off');}catch{}}
function showError(text){$('loader').hidden=false;$('load-text').textContent=text;$('load-progress').hidden=true;$('reload').hidden=false;}
$('start').addEventListener('click',start);$('rematch').addEventListener('click',()=>leaveResult(true));$('pause').addEventListener('click',pause);$('speed').addEventListener('click',()=>{duel.toggleSpeed();campaign.checkpoint(duel);syncUI();});$('surrender').addEventListener('click',requestSurrender);$('confirm-surrender').addEventListener('click',confirmSurrender);$('cancel-surrender').addEventListener('click',closeModal);$('close-surrender').addEventListener('click',closeModal);
for(const b of document.querySelectorAll('[data-order]'))b.addEventListener('click',()=>order(b.dataset.order));
$('help').addEventListener('click',()=>info('help'));$('inspect-cassius').addEventListener('click',()=>info('cassius'));$('inspect-nereus').addEventListener('click',()=>info('nereus'));
$('result-skills')?.addEventListener('click',()=>{
  const id=duel.fighters[0].id;
  try{localStorage.setItem('sample-selected',id)}catch{}
  location.href='index.html#skills';
});
$('close-info').addEventListener('click',closeModal);$('info-done').addEventListener('click',closeModal);$('close-result').addEventListener('click',()=>leaveResult());$('show-result').addEventListener('click',()=>openModal('result'));
$('dialog-backdrop').addEventListener('click',e=>{if(e.target===$('dialog-backdrop'))closeModal();});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal)closeModal();});
$('cinema').addEventListener('click',toggleCinema);$('return-hud').addEventListener('click',toggleCinema);$('sound').addEventListener('click',toggleSound);$('reload').addEventListener('click',()=>location.reload());
$('fullscreen').addEventListener('click',async()=>{try{if(!document.fullscreenElement)await $('app').requestFullscreen();else await document.exitFullscreen();}catch{notice('На этом устройстве используй полноэкранный режим браузера.');}});
$('sound').classList.toggle('muted',!soundEnabled);$('sound').setAttribute('aria-label',soundEnabled?'Выключить звук':'Включить звук');
window.addEventListener('pagehide',()=>{if(duel.phase==='finished'&&campaign.school.state.pendingBattle)campaign.settle(duel);else campaign.checkpoint(duel);});
window.addEventListener('error',e=>{console.error('Game error',e.message);if(!scene)showError('Не удалось открыть арену. Перезагрузи страницу.');});
async function boot(){await document.fonts.ready;await prepareAnimationLibrary({gameOnly:true});if(!window.Phaser){showError('Не удалось загрузить движок. Перезагрузи страницу.');return;}new Phaser.Game({type:Phaser.AUTO,parent:'stage',width:innerWidth,height:innerHeight,backgroundColor:'#231e17',transparent:false,antialias:true,powerPreference:'high-performance',scale:{mode:Phaser.Scale.RESIZE,autoCenter:Phaser.Scale.CENTER_BOTH},audio:{disableWebAudio:false},scene:[ArenaScene],render:{roundPixels:false},fps:{target:60,smoothStep:true}});}
boot().catch(error=>{console.error(error);showError('Не удалось открыть арену. Проверь соединение.');});
