import {ARENAS} from './journey.js?v=expedition1';
import {WORLD_POINTS,worldRoute} from './world-map-data.js?v=expedition1';
import {FACILITIES,JOB_BY_ID,JOBS,PLACES,REGIONS,ROAD_EVENTS} from './expedition-data.js';

const check=(condition,message)=>{if(!condition)throw new Error(message);};
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const isInt=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const at=(state)=>PLACES[state.world.position];
const owns=(object,key)=>Object.hasOwn(object,key);

export const newExpedition=position=>({
 position, visited:[...new Set(['aurelia',position])], active:[], archive:[],
 standing:Object.fromEntries(Object.keys(REGIONS).map(region=>[region,0])),
 camp:{bunks:0,forge:0,drills:0}, roadEvent:null, trips:0,
});

export function validateExpedition(state){
 const w=state.world??(state.world=newExpedition(state.circuit.location));
 check(owns(PLACES,w.position)&&Array.isArray(w.visited)&&w.visited.length<=Object.keys(PLACES).length&&
  w.visited.includes(w.position)&&new Set(w.visited).size===w.visited.length&&w.visited.every(id=>owns(PLACES,id)),
 'Неверная позиция компании.');
 check(w.standing&&Object.keys(REGIONS).every(id=>isInt(w.standing[id],-20,30))&&
  w.camp&&Object.keys(FACILITIES).every(id=>isInt(w.camp[id],0,2))&&isInt(w.trips,0,Number.MAX_SAFE_INTEGER),
 'Неверный прогресс компании.');
 check(Array.isArray(w.active)&&w.active.length<=2&&Array.isArray(w.archive)&&w.archive.length<=JOBS.length,
  'Неверный список поручений.');
 const ids=new Set();
 for(const entry of [...w.active,...w.archive]){
  check(entry&&owns(JOB_BY_ID,entry.id)&&!ids.has(entry.id),'Неверное поручение.');
  ids.add(entry.id);
 }
 for(const entry of w.active){
  const job=JOB_BY_ID[entry.id];
  check(isInt(entry.accepted,1,state.day)&&entry.deadline===entry.accepted+job.days&&
   state.day<=entry.deadline&&typeof entry.surveyed==='boolean'&&(!entry.surveyed||job.kind==='survey'),
  'Неверный срок поручения.');
 }
 for(const entry of w.archive)check(['won','failed','expired','abandoned'].includes(entry.result)&&
  isInt(entry.day,1,state.day),'Неверная история поручений.');
 if(w.sales)check(isInt(w.sales.epoch,0,Math.floor((state.day-1)/3))&&Array.isArray(w.sales.keys)&&w.sales.keys.length<=260*Object.keys(PLACES).length&&new Set(w.sales.keys).size===w.sales.keys.length&&w.sales.keys.every(key=>typeof key==='string'&&key.length<100),'Неверные покупки.');
 if(w.roadEvent)check(ROAD_EVENTS.some(e=>e.id===w.roadEvent.id)&&owns(REGIONS,w.roadEvent.region),
  'Неверная дорожная встреча.');
 if(state.pendingBattle?.expeditionId)check(w.active.some(job=>job.id===state.pendingBattle.expeditionId)&&
  JOB_BY_ID[state.pendingBattle.expeditionId]?.kind==='duel'&&
  JOB_BY_ID[state.pendingBattle.expeditionId]?.target===w.position,'Неверный поединок по поручению.');
}

export const ExpeditionMethods={
 worldPosition(){return this.state.world.position;},
 worldTravelStatus(to){
  const s=this.state, from=this.worldPosition(), point=WORLD_POINTS[to];
  if(!point)return {allowed:false,reason:'Точка не найдена.'};
  if(from===to)return {allowed:false,current:true,point,reason:'Компания уже здесь.'};
  const route=worldRoute(from,to);
  const total=route.fare+route.days*this.upkeep();
  const arena=ARENAS.find(a=>a.id===to);
  const fame=arena?.fame||0;
  let reason='';
  if(s.pendingBattle)reason='Сначала заверши бой.';
  else if(s.world.roadEvent)reason='Сначала разреши дорожную встречу.';
  else if(s.fame<fame)reason='Нужно '+fame+' славы.';
  else if(s.gold<total && to!=='aurelia')reason='Не хватает '+(total-s.gold)+' ден.';
  return {...route,total,point,allowed:!reason,reason,upkeep:route.days*this.upkeep(),
    freeReturn:to==='aurelia'&&s.gold<total};
 },
 travelWorld(id){
  this.assertIdle();
  const plan=this.worldTravelStatus(id);
  check(plan.allowed,plan.reason);
  const s=this.state,w=s.world;
  const fare=plan.freeReturn?0:plan.fare;
  this.spend(fare,'travel');
  const report=[];
  for(let day=0;day<plan.days;day++)report.push(...this.nextDay());
  this.arriveWorld(id);
  w.trips++;
  if(w.trips%3!==1){
   const event=ROAD_EVENTS[(w.trips+s.day+Object.keys(PLACES).indexOf(id))%ROAD_EVENTS.length];
   w.roadEvent={id:event.id,region:PLACES[id].region};
  }
  this.log('Дорога в '+plan.point.name+' · '+plan.days+' дн. · '+fare+' ден.');
  return {report,plan,event:w.roadEvent,fare};
 },
 arriveWorld(id){
  const w=this.state.world;
  w.position=id;
  if(!w.visited.includes(id))w.visited.push(id);
  if(ARENAS.some(a=>a.id===id)){
   const c=this.state.circuit;
   c.location=id;
   if(!c.visited.includes(id))c.visited.push(id);
  }
 },
 currentRoadEvent(){
  const active=this.state.world.roadEvent;
  return active?ROAD_EVENTS.find(event=>event.id===active.id):null;
 },
 resolveRoadEvent(index){
  this.assertIdle();
  const w=this.state.world,event=this.currentRoadEvent(),choice=event?.choices[index];
  check(choice,'Встреча завершена или выбор недоступен.');
  this.spend(choice.cost||0,'events');
  this.credit(choice.gold||0,'events');
  const region=w.roadEvent.region;
  if(choice.standing)this.changeStanding(region,choice.standing);
  for(const fighter of this.state.roster)fighter.fatigue=clamp(fighter.fatigue+(choice.fatigue||0),0,100);
  if(choice.repair)this.repairInCamp(choice.repair);
  w.roadEvent=null;
  this.log(event.title+' · '+choice.label);
 },
 changeStanding(region,amount){
  const standings=this.state.world.standing;
  standings[region]=clamp(standings[region]+amount,-20,30);
 },
 localJobs(){
  const w=this.state.world;
  return JOBS.filter(job=>job.origin===w.position&&!w.active.some(a=>a.id===job.id)&&!w.archive.some(a=>a.id===job.id));
 },
 worldJobBlock(job){
  if(this.state.fame<job.fame)return 'Нужно '+job.fame+' славы.';
  if(job.id==='council-seal'&&Object.values(this.state.world.standing).filter(value=>value>=4).length<3)
   return 'Нужно не меньше 4 репутации в трёх округах.';
  return '';
 },
 takeWorldJob(id){
  this.assertIdle();
  const w=this.state.world,job=this.localJobs().find(entry=>entry.id===id);
  check(job,'Поручение уже принято или заказчик в другом месте.');
  check(w.active.length<2,'Компания может одновременно вести два поручения.');
  const reason=this.worldJobBlock(job);
  check(!reason,reason);
  w.active.push({id,accepted:this.state.day,deadline:this.state.day+job.days,surveyed:false});
  this.log('Принято поручение «'+job.title+'».');
 },
 worldJobAction(entry){
  const job=JOB_BY_ID[entry.id],here=this.worldPosition();
  if(job.kind==='survey')return entry.surveyed?(here===job.origin?'deliver':null):(here===job.target?'survey':null);
  return here!==job.target?null:job.kind==='duel'?'duel':'deliver';
 },
 performWorldJob(id){
  this.assertIdle();
  const entry=this.state.world.active.find(a=>a.id===id);
  check(entry,'Поручение уже закрыто.');
  const job=JOB_BY_ID[id],action=this.worldJobAction(entry);
  check(action==='survey'||action==='deliver','Сначала отправься к цели поручения.');
  if(action==='survey'){
   entry.surveyed=true;
   this.log('Разведка завершена. Отчитайся о поручении «'+job.title+'».');
   return;
  }
  this.spend(job.cost||0,'contracts');
  this.completeWorldJob(id,'won');
 },
 completeWorldJob(id,result){
  const w=this.state.world,active=w.active.find(entry=>entry.id===id);
  check(active,'Поручение уже закрыто.');
  const job=JOB_BY_ID[id];
  w.active=w.active.filter(entry=>entry!==active);
  w.archive.unshift({id,result,day:this.state.day});
  this.changeStanding(PLACES[job.origin].region,result==='won'?4:result==='expired'?-1:-2);
  if(result==='won'&&job.kind!=='duel'){
   this.credit(job.pay,'contracts');
   this.state.fame+=job.kind==='survey'?5:4;
   this.addXp(this.state.roster[0],job.kind==='survey'?22:15);
  }
  this.log('Поручение «'+job.title+'» · '+({won:'выполнено',failed:'провалено',expired:'срок прошёл',abandoned:'оставлено'}[result])+'.');
 },
 abandonWorldJob(id){this.assertIdle();this.completeWorldJob(id,'abandoned');},
 expireWorldJobs(){
  for(const entry of this.state.world.active)if(this.state.day>entry.deadline)this.completeWorldJob(entry.id,'expired');
 },
 prepareWorldDuel(fighterId,id){
  this.assertIdle();
  const job=JOB_BY_ID[id];
  const entry=this.state.world.active.find(a=>a.id===id);
  check(entry&&this.worldJobAction(entry)==='duel','Поединок доступен на месте поручения.');
  const f=this.fighter(fighterId);
  check(this.available(f),this.status(f));
  const rank=job.rank;
  const role=rank%2===0?'murmillo':'retiarius';
  const rating=4+rank*2;
  const opponent=this.makeFighter('expedition-'+id,
   ['','Местный поединщик','Ветеран тракта','Гарнизонный мастер','Чемпион округа'][rank],
   role,'head'+(rank-1),{strength:rating,technique:rating,endurance:rating,agility:rating},rank);
  const arenaId=ARENAS.find(a=>a.id===job.target)?.id||'aurelia';
  const profile=this.profile(opponent);
  const offer={id:'duel',name:job.title,description:job.description,arenaId,arenaName:WORLD_POINTS[job.target].name,
   arenaCondition:'Поединок по поручению',appearance:0,prize:job.pay,fee:0,danger:rank>2?2:1,
   fame:6+rank*2,xp:26+rank*7,opponent,profile};
  return {fighter:f,offer,profiles:this.arenaProfiles([this.profile(f),profile],arenaId)};
 },
 worldMarket(){
  const place=at(this.state);
  return place.market?{...place,id:this.worldPosition(),standing:this.state.world.standing[place.region]}:null;
 },
 campUpgradeCost(id){return FACILITIES[id]?.cost*(1+this.state.world.camp[id]);},
 upgradeExpeditionCamp(id){
  this.assertIdle();
  check(owns(FACILITIES,id)&&this.state.world.camp[id]<2,'Это улучшение недоступно.');
  this.spend(this.campUpgradeCost(id),'development');
  this.state.world.camp[id]++;
  this.log('Лагерь · '+FACILITIES[id].name+' ур. '+this.state.world.camp[id]+'.');
 },
 repairInCamp(amount){
  const ids=new Set(this.state.roster.flatMap(f=>Object.values(f.equipment)));
  for(const item of this.state.inventory)if(ids.has(item.id))item.condition=Math.min(100,item.condition+amount);
 },
 campActivityCost(activity){
  return {rest:0,repair:25,drill:30}[activity];
 },
 runCampActivity(activity,fighterId){
  this.assertIdle();
  check(['rest','repair','drill'].includes(activity),'Неизвестное занятие.');
  const f=this.fighter(fighterId),camp=this.state.world.camp;
  const cost=this.campActivityCost(activity);
  check(!cost||this.state.gold>=cost+this.upkeep(),'Нужно оплатить занятие и содержание лагеря.');
  check(activity!=='drill'||!f.task&&!f.injuryDays&&f.fatigue<75,'Для учений нужен свободный боец без травмы.');
  this.spend(cost,activity==='repair'?'repairs':activity==='drill'?'training':'camp');
  const report=this.nextDay();
  if(activity==='rest')for(const member of this.state.roster)if(!member.task){
   member.hp=Math.min(this.maxHp(member),member.hp+6+8*camp.bunks);
   member.fatigue=Math.max(0,member.fatigue-8-5*camp.bunks);
  }
  if(activity==='repair')this.repairInCamp(15+10*camp.forge);
  if(activity==='drill'){this.addXp(f,14+10*camp.drills);f.fatigue=Math.min(100,f.fatigue+15);}
  this.log('Лагерь · '+{rest:'отдых',repair:'общий ремонт',drill:'учения'}[activity]+'.');
  return report;
 },
};
