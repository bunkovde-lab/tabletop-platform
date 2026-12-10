import {arenaOpponent,cupOpponent} from './arena-opponents.js';
import {ExpeditionMethods,newExpedition,validateExpedition} from './expedition.js';
import {CLASSIC_BODY} from './classic-loadout.js';
import {INJURY_LABELS,applyBattleWear,worstZone} from './battle-consequences.js?v=expedition1';
import {MANUALS} from './company-knowledge.js';
import {CompanyMethods,validateLedger} from './company.js?v=expedition1';
import {equipmentVisuals} from './visual-loadout.js?v=classic-armory';
import {CATALOG,QUALITIES,SIGNATURES,SLOTS,itemSpec,ShopMethods} from './shop.js?v=expedition1';
import {STATS,STAT_CAP,BACKGROUNDS,enrichFighter,validateRecruit,RecruitMethods} from './recruits.js?v=expedition1';
import {LeagueMethods,newLeague,validateLeague} from './league.js';
import {ARENAS,JourneyMethods,newCircuit,validateCircuit} from './journey.js?v=expedition1';
import {LegacyMethods,newLegacy,validateLegacy} from './legacy.js';
import {TRAITS,ALL_TALENTS as TALENTS,innate,CUP_ROUNDS,CUP_BONUS,EVENTS} from './progression.js?v=expedition1';
import {Random,Duel} from './combat.js';
export const SAVE_KEY='lanista-school-v2';
export const STAT_NAMES=STATS;
export const ROLES={murmillo:'Щитоносец',retiarius:'Копейщик'};
export {CATALOG} from './shop.js?v=expedition1';
export const CONTRACTS=[
 {id:'practice',name:'Учебный круг',tag:'БЕЗОПАСНОЕ НАЧАЛО',description:'Спокойное выступление против неопытного соперника. Подходит для заработка и восстановления убежища.',fee:0,appearance:45,prize:35,fame:2,xp:12,danger:0,scale:.72,requiredFame:0},
 {id:'duel',name:'Провинциальная дуэль',tag:'РЕЙТИНГОВЫЙ БОЙ',description:'Полноценный поединок местных школ. Хороший баланс награды, опыта и риска.',fee:0,appearance:60,prize:130,fame:10,xp:30,danger:1,scale:1,requiredFame:0},
 {id:'show',name:'Любимец трибун',tag:'ПУБЛИКА ХОЧЕТ ЗРЕЛИЩА',description:'Показательное выступление. Бонус публики удвоен, а зрелищность приносит больше славы.',fee:20,appearance:80,prize:90,fame:6,xp:22,danger:1,scale:.95,requiredFame:0},
 {id:'challenge',name:'Вызов фаворита',tag:'ВЫСОКАЯ НАГРАДА',description:'Опытный боец богатой убежища. Выставляй подготовленного бойца с хорошей экипировкой.',fee:50,appearance:110,prize:240,fame:18,xp:40,danger:2,scale:1.22,requiredFame:20},
 {id:'cup',name:'Кубок Пепла',tag:'ТУРНИР',fee:0,appearance:50,prize:70,fame:5,xp:24,danger:0,scale:.85,requiredFame:0},
 {id:'champion',name:'Титульный бой',tag:'ЧЕМПИОН АРЕНЫ',description:'Титульный поединок с чемпионом провинции. Победа прославит убежище далеко за пределами города.',fee:100,appearance:150,prize:450,fame:30,xp:60,danger:2,scale:1.45,requiredFame:60}
];
const clone=x=>JSON.parse(JSON.stringify(x));
const bounded=(n,a,b)=>Math.max(a,Math.min(b,n));
const requireThat=(condition,message)=>{if(!condition)throw new Error(message);};
const names=['Тит','Марцелл','Бренн','Север','Феликс','Дарион','Аврел','Корвин','Варрон','Леон'];
export class School {
 constructor(data){this.state=data?School.validate(data):this.newState();this.ensureEvent();}
 static foundCompany({name,role,origin,assetPack,headVariant}){
 const cleanName=String(name||'').trim();
 requireThat(cleanName.length>=1&&cleanName.length<=40,'Имя должно содержать от 1 до 40 символов.');
 requireThat(Object.hasOwn(ROLES,role)&&BACKGROUNDS.some(bg=>bg.id===origin),'Выбери подготовку и происхождение.');
 const school=new School();
 const base=role==='murmillo'?{strength:7,technique:6,endurance:7,agility:4}:{strength:5,technique:7,endurance:5,agility:7};
 const hero=school.makeFighter('g1',cleanName,role,role==='murmillo'?'cassius':'head0',base,1,origin);
 hero.assetPack=assetPack||CLASSIC_BODY;hero.headVariant=headVariant;
 hero.knowledge=[];
 school.state.roster[1].knowledge=[];
 school.state.roster[0]=hero;
 school.state.history=[{day:1,text:cleanName+' основывает Вольную компанию. В казне 1 200 ден.'}];
 return school;
 }
 newState(){const s={version:7,day:1,gold:1200,ledger:[],fame:0,wins:0,losses:0,sequence:10,roster:[],inventory:[],buildings:{yard:1,clinic:1,workshop:1},market:null,usedContracts:[],pendingBattle:null,history:[],lastResult:null,cup:null,cupsWon:0,event:null,eventCount:0,nextEventDay:1,legacy:newLegacy(),circuit:newCircuit(),world:newExpedition('aurelia'),league:newLeague(1)};
 s.roster=[this.makeFighter('g1','Бренн','murmillo','cassius',{strength:7,technique:6,endurance:7,agility:4}),this.makeFighter('g2','Корен','retiarius','head0',{strength:5,technique:7,endurance:5,agility:7})];
 s.roster[0].assetPack=CLASSIC_BODY;
 s.roster[1].assetPack=CLASSIC_BODY;
 s.history=[{day:1,text:'Убежище открыта. Два бойца и 1 200 монет в казне.'}];return s;}
 makeFighter(id,name,role,head,stats,level=1,origin){const f=enrichFighter({id,name,role,head,trait:innate(id),talents:[],stats:clone(stats),level,xp:0,hp:0,fatigue:0,injuryDays:0,task:null,actedDay:0,equipment:{weapon:null,offhand:null,armor:null},wins:0,losses:0},false,origin);f.hp=85+f.stats.endurance*3+(level-1)*4+this.traitBonus(f,'hp');return f;}
 static validate(data){const s=clone(data);if(s.version===2){s.version=3;s.cup=null;s.cupsWon=0;s.event=null;s.eventCount=0;s.nextEventDay=s.day;for(const f of [...(s.roster||[]),...(s.market?.candidates||[])]){f.trait=innate(f.id);f.talents=[];}}if(s.version===3){s.version=4;s.legacy=newLegacy();}if(s.version===4){s.version=5;s.circuit=newCircuit();}if(s.version===5){s.version=6;s.league=newLeague(s.day);}if(s.version===6){s.version=7;for(const f of [...(s.roster||[]),...(s.market?.candidates||[])])enrichFighter(f,true);}requireThat(s.version===7,'Неподдерживаемый формат сохранения.');validateLegacy(s);validateCircuit(s);validateLeague(s);
 requireThat(Number.isInteger(s.day)&&s.day>=1&&Number.isFinite(s.gold)&&s.gold>=0&&Number.isFinite(s.fame)&&s.fame>=0,'Сохранение повреждено.');
 requireThat(Array.isArray(s.roster)&&s.roster.length>=1&&s.roster.length<=6&&Array.isArray(s.inventory),'Сохранение повреждено.');
 requireThat(Number.isInteger(s.cupsWon)&&s.cupsWon>=0&&Number.isInteger(s.eventCount)&&s.eventCount>=0&&Number.isInteger(s.nextEventDay)&&s.nextEventDay>=1,'Неверное развитие убежища.');
 if(s.cup)requireThat(['active','won','lost'].includes(s.cup.status)&&Number.isInteger(s.cup.round)&&s.cup.round>=0&&s.cup.round<=3&&Array.isArray(s.cup.results)&&s.cup.results.length<=3&&Number.isInteger(s.cup.attempt)&&s.cup.attempt>=1&&Number.isInteger(s.cup.startedDay)&&s.cup.startedDay>=1,'Неверные данные турнира.');
 validateLedger(s);
 validateExpedition(s);
 if(s.event?.type==='provisions')s.event.type='medic';
 if(s.event)requireThat(EVENTS.some(ev=>ev.id===s.event.type)&&typeof s.event.id==='string'&&Number.isInteger(s.event.day),'Неверное событие убежища.');
 const ids=new Set();for(const f of s.roster){requireThat(typeof f.id==='string'&&!ids.has(f.id)&&ROLES[f.role]&&typeof f.name==='string'&&f.name.length<=40,'Неверные данные бойца.');ids.add(f.id);validateRecruit(f);
 if(f.knowledge!==undefined)requireThat(Array.isArray(f.knowledge)&&new Set(f.knowledge).size===f.knowledge.length&&f.knowledge.every(id=>MANUALS.some(book=>book.id===id)),'Неверный список трактатов.');
 requireThat(!f.injuryZone||Object.hasOwn(INJURY_LABELS,f.injuryZone),'Неверная зона травмы.');requireThat(TRAITS[f.trait]&&Array.isArray(f.talents)&&f.talents.length<=Math.min(10,f.level-1)&&new Set(f.talents).size===f.talents.length&&f.talents.every(id=>TALENTS.some(t=>t.id===id)),'Неверные таланты бойца.');requireThat(Object.keys(STAT_NAMES).every(k=>Number.isFinite(f.stats?.[k])&&f.stats[k]>=1&&f.stats[k]<=STAT_CAP),'Неверные характеристики бойца.');requireThat(Number.isFinite(f.hp)&&f.hp>=0&&Number.isFinite(f.fatigue)&&f.fatigue>=0&&f.fatigue<=100&&Number.isFinite(f.level)&&f.level>=1&&f.level<=30&&Number.isFinite(f.xp)&&f.xp>=0&&Number.isFinite(f.injuryDays)&&f.injuryDays>=0,'Неверное состояние бойца.');}
 requireThat(['yard','clinic','workshop'].every(k=>[1,2,3].includes(s.buildings?.[k])),'Неверные здания.');
 const items=new Set();for(const item of s.inventory){requireThat(typeof item.id==='string'&&!items.has(item.id)&&CATALOG.some(c=>c.id===item.catalogId)&&Number.isFinite(item.condition)&&item.condition>=0&&item.condition<=100&&(!item.quality||QUALITIES.some(q=>q.id===item.quality))&&(!item.signature||(item.quality==='named'&&SIGNATURES.some(sig=>sig.id===item.signature))),'Неверное снаряжение.');items.add(item.id);}
 for(const f of s.roster){requireThat(['cassius','nereus','head0','head1','head2','head3'].includes(f.head)&&f.equipment&&Object.keys(SLOTS).every(k=>k in f.equipment),'Неверный облик или экипировка.');requireThat(Number.isInteger(f.actedDay)&&f.actedDay>=0&&Number.isInteger(f.wins)&&f.wins>=0&&Number.isInteger(f.losses)&&f.losses>=0,'Неверная статистика бойца.');if(f.task)requireThat(['clinic','training'].includes(f.task.kind)&&Number.isInteger(f.task.days)&&f.task.days>0&&f.task.days<=2&&(f.task.kind==='clinic'||STAT_NAMES[f.task.stat]),'Неверное назначение бойца.');}
 const assigned=new Set();for(const f of s.roster)for(const [slot,id] of Object.entries(f.equipment||{})){if(!id)continue;requireThat(items.has(id)&&!assigned.has(id),'Снаряжение назначено некорректно.');assigned.add(id);const c=CATALOG.find(c=>c.id===s.inventory.find(i=>i.id===id).catalogId);requireThat(c.slot===slot&&(c.role==='all'||c.role===f.role),'Несовместимое снаряжение.');}
 requireThat(Number.isInteger(s.sequence)&&s.sequence>=1&&Array.isArray(s.usedContracts)&&Array.isArray(s.history),'Сохранение повреждено.');
 requireThat([s.wins,s.losses].every(n=>Number.isInteger(n)&&n>=0)&&s.usedContracts.every(id=>CONTRACTS.some(c=>c.id===id))&&s.history.every(h=>Number.isInteger(h.day)&&typeof h.text==='string'),'Неверная история убежища.');
 if(s.market){requireThat(Number.isInteger(s.market.epoch)&&Array.isArray(s.market.candidates)&&Array.isArray(s.market.bought),'Неверные данные рынка.');for(const f of s.market.candidates){requireThat(Number.isFinite(f.price)&&f.price>0,'Неверная цена бойца.');School.validate({...s,market:null,pendingBattle:null,roster:[f],inventory:[]});}}
 if(s.pendingBattle){const p=s.pendingBattle;requireThat(p.settlementRules===undefined||[1,2].includes(p.settlementRules),'Неверная версия правил расчёта.');requireThat(p.stake===undefined||[0,25,50,100].includes(p.stake),'Неверная ставка на бой.');requireThat(ids.has(p.fighterId)&&CONTRACTS.some(c=>c.id===p.contractId)&&Array.isArray(p.profiles)&&p.profiles.length===2&&p.profiles[0].id===p.fighterId&&Number.isInteger(p.seed),'Неверные данные контракта.');if(p.contractId==='cup')requireThat(s.cup?.status==='active'&&p.cupRound===s.cup.round&&p.terms?.id==='cup','Неверный раунд турнира.');if(p.checkpoint){const d=Duel.restore(p.checkpoint);requireThat(d.fighters[0].id===p.fighterId,'Неверный участник боя.');}}
 s.history=s.history.slice(0,30);s.pendingBattle=s.pendingBattle||null;return s;}
 export(){return clone(this.state);}
 fighter(id){const f=this.state.roster.find(f=>f.id===id);requireThat(f,'Боец не найден.');return f;}
 log(text){this.state.history.unshift({day:this.state.day,text});this.state.history=this.state.history.slice(0,30);}
 spend(cost,category){requireThat(this.state.gold>=cost,'Недостаточно монет в казне.');this.credit(-cost,category);}
 assertIdle(){requireThat(!this.state.pendingBattle,'Сначала заверши текущий поединок.');}
 item(id){return this.state.inventory.find(i=>i.id===id);}
 gear(f,slot){const item=this.item(f.equipment[slot]);return item?itemSpec(item):null;}
 baseEquipment(f,slot){return {weapon:f.role==='murmillo'?'Базовый гладий':'Базовое копьё',offhand:f.role==='murmillo'?'Базовый щит':'Базовое сковывание'}[slot]||null;}
 maxHp(f, getGear=slot=>this.gear(f,slot)){const equipment=Object.keys(SLOTS).reduce((n,slot)=>{const g=getGear(slot);return n+(g?Math.round(g.hp*g.effect):0);},0);return Math.round((85+f.stats.endurance*3+(f.level-1)*4+equipment+this.traitBonus(f,'hp')+this.perkBonus(f,'hp'))*(1+this.perkBonus(f,'hpScale')));}
 upkeep(){const {wages,camp}=this.dailyExpenses();return wages+camp;}
 rank(){return this.state.fame>=100?'Известная убежище':this.state.fame>=40?'Провинциальный убежище':'Начинающая убежище';}
 status(f){if(f.task)return f.task.kind==='clinic'?`Лечение · ${f.task.days} дн.`:`Обучение · ${STAT_NAMES[f.task.stat]}`;if(f.injuryDays)return `Травма${f.injuryZone?' ('+INJURY_LABELS[f.injuryZone]+')':''} · ${f.injuryDays} дн.`;if(f.actedDay===this.state.day)return 'Сегодня уже выступал';if(f.hp<this.maxHp(f)*.35)return 'Нужно восстановиться';if(f.fatigue>=85)return 'Нужен отдых';return 'Готов к бою';}
 available(f){return !f.task&&!f.injuryDays&&f.actedDay!==this.state.day&&f.hp>=this.maxHp(f)*.35&&f.fatigue<85;}
 profile(f, kit=null){const getGear=slot=>kit?kit[slot]:this.gear(f,slot),maxHp=this.maxHp(f,getGear);const schoolBonus=this.state.roster.some(g=>g.id===f.id)?this.doctrineBonus():this.doctrineBonus(null),gear=Object.keys(SLOTS).map(getGear).filter(Boolean),sum=k=>gear.reduce((n,g)=>n+(g[k]||0)*g.effect,0),weight=gear.reduce((n,g)=>n+(g.weight||0),0),effectiveWeight=weight*(f.talents.includes('brawny')?.6:1);const perk=k=>this.perkBonus(f,k),trait=k=>this.traitBonus(f,k),tempo=gear.reduce((n,g)=>n*(1+((g.tempo||1)-1)*g.effect),1)*[f.trait,f.quirk].reduce((n,id)=>n*(TRAITS[id]?.tempo||1),1)*TALENTS.filter(t=>f.talents.includes(t.id)&&(!t.role||t.role===f.role)).reduce((n,t)=>n*(t.tempo||1),1);return {...(f.assetPack?{assetPack:f.assetPack}:{}),...(f.headVariant?{headVariant:f.headVariant}:{}),folmer:this.powerProfile(f),visualEquipment:equipmentVisuals(this,f,getGear),id:f.id,name:f.name,role:f.role,head:f.head,heavy:f.role==='murmillo',maxHp,hp:Math.min(f.hp,maxHp),stamina:100-f.fatigue*.45,favorBonus:schoolBonus.favor+trait('favor')+perk('favor')+sum('favor'),regenBonus:trait('regen')+perk('regen')+sum('regen')+(f.stats.breath-5)*.12-effectiveWeight*.03,trait:f.trait,quirk:f.quirk,talents:f.talents,weight,effectiveWeight,damageReduction:bounded(sum('ward')+(weight<=8?perk('lightWard'):0)+(weight>=18?perk('heavyWard'):0),0,.45),critResist:bounded(trait('critResist')+perk('critResist')+sum('critResist')+(f.stats.will-5)*.006,-.06,.11),secondWind:!!perk('secondWind'),clutchAttack:perk('clutchAttack'),damageScale:(1+trait('attack')+perk('attack'))*(.78+f.stats.strength*.035+f.stats.technique*.015+(f.level-1)*.03)*(1+sum('attack'))*(1-f.fatigue*.002),tempo:bounded((1-(f.stats.agility-5)*.025)*tempo*(1+effectiveWeight*.004),.55,1.5),blockBonus:schoolBonus.block+trait('block')+perk('block')+(f.stats.technique-6)*.01+sum('block'),shieldBlock:(getGear('offhand')?.block||0)*(getGear('offhand')?.effect||0),netBonus:sum('net')+perk('net'),armor:!!getGear('armor')?.effect,helmet:!!getGear('helmet')?.effect,legs:!!getGear('legs')?.effect,weaponTier:getGear('weapon')?['master','named'].includes(getGear('weapon').quality)?2:1:0,offhandTier:getGear('offhand')?['master','named'].includes(getGear('offhand').quality)?2:1:0};}
 market(){const epoch=Math.floor((this.state.day-1)/2);if(this.state.market?.epoch===epoch)return this.state.market;const rng=new Random(17091+epoch*773);const candidates=[];
 for(let i=0;i<6;i++){const role=i%2?'retiarius':'murmillo';const stats={strength:4+Math.floor(rng.next()*4),technique:4+Math.floor(rng.next()*4),endurance:4+Math.floor(rng.next()*4),agility:4+Math.floor(rng.next()*4)};stats[role==='murmillo'?'strength':'agility']++;const level=i===5?2:1;const f=this.makeFighter(`market-${epoch}-${i}`,names[(epoch*3+i)%names.length],role,'head'+(i%4),stats,level);candidates.push({...f,price:Math.max(100,180+Object.values(f.stats).reduce((a,b)=>a+b,0)*5+(level-1)*110+BACKGROUNDS.find(b=>b.id===f.background).price)});}
 this.state.market={epoch,candidates,bought:[]};return this.state.market;}
 hire(id){this.assertIdle();requireThat(this.state.roster.length<6,'В убежище помещается не больше шести бойцов.');const market=this.market(),candidate=market.candidates.find(f=>f.id===id);requireThat(candidate,'Этот боец уже куплен или покинул рынок.');this.spend(candidate.price,'hiring');const f=clone(candidate);delete f.price;if(this.state.roster[0].knowledge)f.knowledge=[];f.id='g'+(++this.state.sequence);this.state.roster.push(f);market.candidates=market.candidates.filter(c=>c.id!==id);this.log(`${f.name} принят в убежище за ${candidate.price} ден.`);return f;}
 equip(fighterId,slot,itemId){this.assertIdle();const f=this.fighter(fighterId);requireThat(Object.keys(SLOTS).includes(slot),'Неизвестный слот.');if(itemId){const item=this.item(itemId);requireThat(item,'Предмет не найден.');const spec=CATALOG.find(c=>c.id===item.catalogId);requireThat(spec.slot===slot&&(spec.role==='all'||spec.role===f.role),'Это снаряжение не подходит бойцу.');requireThat(!this.state.roster.some(other=>other.id!==f.id&&Object.values(other.equipment).includes(itemId)),'Предмет уже использует другой боец.');}f.equipment[slot]=itemId||null;f.hp=Math.min(f.hp,this.maxHp(f));this.log(`${f.name}: снаряжение обновлено.`);return f;}
 trainingCost(){return (this.state.buildings.yard===1?40:this.state.buildings.yard===2?65:85)-this.doctrineBonus().training;}
 trainingStatus(id,stat){const f=this.fighter(id),cost=this.trainingCost();let code='',reason='';if(this.state.pendingBattle){code='battle';reason='Сначала заверши текущий поединок.';}else if(!STAT_NAMES[stat]){code='stat';reason='Выбери характеристику.';}else if(f.task){code='busy';reason='Боец занят. Обучение доступно после завершения задания';}else if(f.injuryDays){code='injury';reason='Сначала вылечите травму';}else if(f.fatigue>=80){code='fatigue';reason='Для обучения усталость должна быть ниже 80%';}else if(f.stats[stat]>=STAT_CAP){code='cap';reason='Достигнут максимум: '+STAT_CAP;}else if(this.state.gold<cost){code='money';reason='Не хватает '+Math.ceil(cost-this.state.gold)+' ден.';}return {allowed:!code,code,reason,cost};}
 train(id,stat){const status=this.trainingStatus(id,stat);requireThat(status.allowed,status.reason);const f=this.fighter(id);this.spend(status.cost,'training');f.task={kind:'training',stat,days:1};this.log(`${f.name}: обучение «${STAT_NAMES[stat]}». Завершение завтра.`);}
 clinicCost(f){return Math.max(25,Math.ceil((30+(1-f.hp/this.maxHp(f))*35)/5)*5-(this.state.buildings.clinic-1)*10);}
 heal(id){this.assertIdle();const f=this.fighter(id);requireThat(!f.task,'Боец уже занят.');requireThat(f.hp<this.maxHp(f)||f.injuryDays||f.fatigue>0,'Боец полностью здоров и отдохнул.');requireThat(this.state.roster.filter(g=>g.task?.kind==='clinic').length<this.state.buildings.clinic,'В лазарете пока нет свободных мест.');const cost=this.clinicCost(f);this.spend(cost,'treatment');f.task={kind:'clinic',days:this.state.buildings.clinic>=2?1:2};this.log(`${f.name} в лазарете. Оплачено ${cost} ден.`);}
 repairCost(f){return Math.ceil(Object.values(f.equipment).filter(Boolean).reduce((total,id)=>total+(100-this.item(id).condition)*.22,0)*(1-(this.state.buildings.workshop-1)*.2));}
 repair(id){this.assertIdle();const f=this.fighter(id),cost=this.repairCost(f);requireThat(cost>0,'Снаряжение не требует ремонта.');this.spend(cost,'repairs');for(const id of Object.values(f.equipment).filter(Boolean))this.item(id).condition=100;this.log(`${f.name}: снаряжение отремонтировано за ${cost} ден.`);}
 upgradeCost(type){return {yard:350,clinic:300,workshop:260}[type]*this.state.buildings[type];}
 upgrade(type){this.assertIdle();requireThat(['yard','clinic','workshop'].includes(type),'Здание не найдено.');requireThat(this.state.buildings[type]<3,'Максимальный уровень здания.');const cost=this.upgradeCost(type);this.spend(cost,'development');this.state.buildings[type]++;this.log(`${{yard:'Тренировочный двор',clinic:'Лазарет',workshop:'Мастерская'}[type]} улучшен до ур. ${this.state.buildings[type]}.`);}
 nextDay(){this.assertIdle();const report=[],{wages,camp}=this.dailyExpenses();
 this.state.day++;
 const paidWages=Math.min(this.state.gold,wages);
 this.spend(paidWages,'wages');
 const paidCamp=Math.min(this.state.gold,camp);
 this.spend(paidCamp,'camp');
 report.push(`Жалование: −${paidWages} ден. Содержание лагеря: −${paidCamp} ден.`);
 if(paidWages+paidCamp<wages+camp){this.state.fame=Math.max(0,this.state.fame-2);report.push('Город покрыл недостачу. Слава компании −2.');}
 for(const f of this.state.roster){f.injuryDays=Math.max(0,f.injuryDays-1);if(!f.injuryDays)delete f.injuryZone;if(f.task?.kind==='clinic'){f.hp=Math.min(this.maxHp(f),f.hp+this.maxHp(f)*.5);f.fatigue=Math.max(0,f.fatigue-40);f.task.days--;if(!f.task.days){f.hp=this.maxHp(f);f.fatigue=0;f.injuryDays=0;delete f.injuryZone;f.task=null;this.state.legacy.metrics.recovery++;report.push(`${f.name} полностью восстановился.`);}}
 else if(f.task?.kind==='training'){this.state.legacy.metrics.training++;const stat=f.task.stat,old=f.stats[stat];f.stats[stat]=Math.min(STAT_CAP,old+this.state.buildings.yard);f.hp=Math.min(this.maxHp(f),f.hp+8);f.fatigue=Math.min(100,f.fatigue+10);f.task=null;report.push(`${f.name}: ${STAT_NAMES[stat]} ${old} → ${f.stats[stat]}.`);}
 else{f.hp=Math.min(this.maxHp(f),f.hp+this.maxHp(f)*.18);f.fatigue=Math.max(0,f.fatigue-25);}}
 this.state.usedContracts=[];this.expireWorldJobs();this.market();this.ensureEvent();const expiry=this.expireSponsor();if(expiry)report.push(expiry);const seasonReport=this.advanceLeague();if(seasonReport)report.push(seasonReport);for(const text of report)this.log(text);return report;}
 offer(id){
  if(id==='cup')return this.arenaOffer(this.cupOffer());
  const contract=CONTRACTS.find(c=>c.id===id);
  requireThat(contract,'Выступление не найдено.');
  const arena=id==='practice'?ARENAS[0]:this.currentArena();
  const encounter=arenaOpponent(this,arena.id,contract);
  const rival=this.leagueOpponent(id);
  if(rival)encounter.profile.schoolName=rival.name;
  return this.arenaOffer({...contract,...encounter,rivalId:rival?.id||null,rivalSchool:rival?.name||null,
   used:this.state.usedContracts.includes(id),locked:this.state.fame<contract.requiredFame});
 }
 prepare(fighterId,contractId){this.assertIdle();requireThat(ARENAS.some(a=>a.id===this.worldPosition()),'Отправься в город с ареной.');const f=this.fighter(fighterId),offer=this.offer(contractId);requireThat(this.available(f),this.status(f));requireThat(!offer.used,'Этот контракт уже сыгран сегодня.');requireThat(!offer.locked,`Нужно ${offer.requiredFame} славы убежища.`);requireThat(this.state.gold>=offer.fee,'Недостаточно денег на взнос.');return {fighter:f,offer,profiles:this.arenaProfiles([this.profile(f),offer.profile],offer.arenaId)};}
 begin(fighterId,contractId,stake=0,expeditionId=null){this.assertIdle();
 requireThat(!expeditionId||contractId==='duel'&&stake===0,'Условия поединка недействительны.');
 const prep=expeditionId?this.prepareWorldDuel(fighterId,expeditionId):this.prepare(fighterId,contractId);
 requireThat([0,25,50,100].includes(stake)&&(!stake||!['practice','cup'].includes(contractId)),'Ставка недоступна для этого боя.');
 requireThat(this.state.gold>=prep.offer.fee+stake,'Не хватает монет на взнос и ставку.');
 this.spend(prep.offer.fee+stake,'arena');prep.fighter.actedDay=this.state.day;if(!expeditionId)this.state.usedContracts.push(contractId);const seed=this.state.day*11003+this.state.sequence*777+CONTRACTS.findIndex(c=>c.id===contractId)*991;this.state.pendingBattle={id:`battle-${this.state.day}-${++this.state.sequence}`,fighterId,contractId,...(expeditionId?{expeditionId}:{}),profiles:clone(prep.profiles),terms:clone(prep.offer),arenaId:prep.offer.arenaId,schoolPolicy:clone(this.state.legacy.doctrine),leagueSeason:this.state.league.season,settlementRules:2,localizedWear:true,stake,cupRound:contractId==='cup'?this.state.cup.round:null,seed,checkpoint:null};this.log(`${prep.fighter.name} выходит на «${prep.offer.name}». Взнос ${prep.offer.fee} ден.`);return clone(this.state.pendingBattle);}
 settle(duel){const pending=this.state.pendingBattle;requireThat(pending&&duel.phase==='finished','Нет завершённого боя для расчёта.');const f=this.fighter(pending.fighterId),c=pending.terms||CONTRACTS.find(c=>c.id===pending.contractId),surrendered=duel.reason==='surrender',won=!surrendered&&duel.winner===0;requireThat(duel.fighters[0].id===f.id,'Боец не совпадает с контрактом.');
 if(pending.contractId==='cup')requireThat(this.state.cup?.status==='active'&&this.state.cup.round===pending.cupRound,'Раунд турнира не совпадает.');
 const policy=this.doctrineBonus(pending.schoolPolicy||null);const fought=duel.time>=3||duel.fighters.some(g=>g.hits>0);const settlementRules=pending.settlementRules??1,paid=settlementRules>=2?!surrendered&&(won||fought):fought;const spectacle=paid&&!pending.expeditionId?Math.floor(Math.floor(duel.favor/10)*(c.id==='show'?6:3)*(1+policy.spectacle)):0;const appearance=paid?c.appearance:0;const stake=pending.stake||0,stakePayout=won&&paid?stake*2:0;const income=appearance+(won&&paid?c.prize:0)+spectacle+stakePayout;const fame=paid?(won?c.fame:1)+(c.id==='show'?Math.floor(duel.favor/20):0):0;const xp=paid?Math.floor((won?c.xp:Math.max(6,Math.floor(c.xp*.45)))*(1+policy.xp+this.traitBonus(f,'xp')+this.perkBonus(f,'xp'))):0;
 this.credit(income,pending.expeditionId?'contracts':'arena');this.state.fame+=fame;this.state[won?'wins':'losses']++;f[won?'wins':'losses']++;f.hp=Math.max(18,Math.min(this.maxHp(f),duel.fighters[0].hp));f.fatigue=Math.min(100,f.fatigue+(fought?22+c.danger*6-policy.fatigue:8));
 const combatant=duel.fighters[0],zone=worstZone(combatant);
 if(fought&&c.danger>0&&(!won||f.hp<this.maxHp(f)*.30||(pending.localizedWear&&combatant.zones?.[zone]>=2.6))){
  f.injuryDays=won?1:2;
  if(zone)f.injuryZone=zone;
 }
 const leveled=xp>0?this.addXp(f,xp):false;
 const wear=applyBattleWear(this,f,combatant,{fought,danger:c.danger,workshop:this.state.buildings.workshop,policy:policy.wear,localized:pending.localizedWear});
 f.hp=Math.min(f.hp,this.maxHp(f));
 const tournament=this.settleCup(pending,won,f.name);if(tournament?.champion){this.credit(CUP_BONUS.gold,'arena');this.state.fame+=CUP_BONUS.fame;}
 const arenaTrophy=pending.expeditionId?null:this.recordArena(pending,duel,fought);
 const leagueUpdate=pending.expeditionId?null:this.scoreLeague(pending,duel,fought);
 const sponsorUpdate=pending.expeditionId?null:this.trackSponsor({contractId:pending.contractId,fullBout:fought&&duel.reason!=='surrender'&&duel.fighters[0].hits>0,won,favor:duel.favor,champion:!!tournament?.champion});
 const result={settlementRules,outcome:surrendered?'surrender':won?'victory':'defeat',surrendered,rewardSuppressed:surrendered&&settlementRules>=2,arenaId:pending.arenaId||'aurelia',arenaTrophy,leagueUpdate,sponsorUpdate,tournament,battleId:pending.id,name:f.name,won,income,stake,stakePayout,appearance,prize:won&&paid?c.prize:0,spectacle,fame,xp,leveled,level:f.level,injuryDays:f.injuryDays,injuryZone:f.injuryZone||null,wear,health:Math.round(f.hp),maxHp:this.maxHp(f),time:duel.time,favor:Math.round(duel.favor),contract:c.name};if(pending.expeditionId)this.completeWorldJob(pending.expeditionId,won?'won':'failed');this.state.pendingBattle=null;this.state.lastResult={...result,...(pending.expeditionId?{expeditionId:pending.expeditionId}:{})};this.log(`${f.name}: ${surrendered?'поражение · Сдача':won?'победа':'поражение'}, +${income} ден., +${fame} славы, +${xp} опыта.`);return result;}
 enterCup(){this.assertIdle();const old=this.state.cup;requireThat(old?.status!=='active','Текущий турнир ещё не завершён.');requireThat(!old||old.endedDay<this.state.day,'Следующая попытка доступна со следующего дня.');this.spend(80,'arena');this.state.cup={status:'active',round:0,attempt:(old?.attempt||0)+1,startedDay:this.state.day,endedDay:null,results:[]};this.log('Убежище вступает в Кубок Пепла. Взнос 80 ден.');return this.state.cup;}
 cupOffer(){
  const cup=this.state.cup;
  requireThat(cup?.status==='active'&&cup.round<3,'Сначала запишись в турнир.');
  const round=CUP_ROUNDS[cup.round],encounter=cupOpponent(this,round,cup.round);
  return {id:'cup',...round,...encounter,name:'Кубок: '+round.name,tag:'КУБОК ПЕПЛА',
   description:round.brief,fee:0,requiredFame:0,used:this.state.usedContracts.includes('cup'),locked:false};
 }
 settleCup(pending,won,name){if(pending.contractId!=='cup')return null;const cup=this.state.cup;requireThat(cup?.status==='active'&&cup.round===pending.cupRound,'Раунд турнира не совпадает.');cup.results.push({round:cup.round,won,name,day:this.state.day,opponent:CUP_ROUNDS[cup.round].rival});if(won){cup.round++;if(cup.round===3){cup.status='won';cup.endedDay=this.state.day;this.state.cupsWon++;this.log(`Кубок Пепла завоёван! +${CUP_BONUS.gold} ден. и +${CUP_BONUS.fame} славы.`);}}else{cup.status='lost';cup.endedDay=this.state.day;this.log('Поражение завершает турнир. Новая попытка — со следующего дня.');}return {round:pending.cupRound,status:cup.status,champion:cup.status==='won'};}
 ensureEvent(){if(!this.state.event&&this.state.day>=this.state.nextEventDay)this.state.event={id:`event-${this.state.eventCount}-${this.state.day}`,type:EVENTS[this.state.eventCount%EVENTS.length].id,day:this.state.day};}
 resolveEvent(eventId,choiceId,fighterId){this.assertIdle();const event=this.state.event;requireThat(event&&event.id===eventId,'Это событие уже завершено.');const spec=EVENTS.find(ev=>ev.id===event.type),choice=spec.choices.find(c=>c.id===choiceId);requireThat(choice,'Выбор не найден.');const f=this.fighter(fighterId);if(choice.stat||choice.xp)requireThat(!f.task&&!f.injuryDays,'Для урока нужен здоровый и свободный боец.');if(choice.stat)requireThat(f.stats[choice.stat]<20,'Характеристика уже максимальная.');this.spend(choice.cost||0,'events');this.credit(choice.gold||0,'events');this.state.fame=Math.max(0,this.state.fame+(choice.fame||0));const targets=choice.all?this.state.roster:[f];for(const g of targets){g.hp=Math.min(this.maxHp(g),g.hp+(choice.hp||0));g.fatigue=bounded(g.fatigue+(choice.fatigue||0),0,100);}if(choice.stat)f.stats[choice.stat]++;if(choice.xp)this.addXp(f,choice.xp);this.state.event=null;this.state.eventCount++;this.state.nextEventDay=this.state.day+3;this.log(`${spec.title}: ${choice.name}${choice.all?'':` (${f.name})`}.`);return choice;}
 xpGoal(f){return 45+(f.level-1)*20;}
 standings(){return this.leagueTable();}
}

Object.assign(School.prototype,LegacyMethods,JourneyMethods,LeagueMethods,RecruitMethods,ShopMethods,CompanyMethods,ExpeditionMethods);
