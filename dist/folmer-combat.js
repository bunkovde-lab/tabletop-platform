import {COMBAT_RULES,MATCHUP_RULES,matchupStrike,weaponFamily} from './combat-matchups.js';
import {TECHNIQUES,chooseTechnique} from './combat-techniques.js';
import {Duel as LegacyDuel} from './combat.js';
export const TARGETS={head:{name:'Голова',icon:0,accuracy:.76,damage:1.13},body:{name:'Корпус',icon:1,accuracy:.96,damage:1},arms:{name:'Руки',icon:2,accuracy:.85,damage:.82},legs:{name:'Ноги',icon:3,accuracy:.88,damage:.86}};
export const STYLES={attack:{name:'Атака',icon:4,interval:.85,damage:1.12,guard:-.08},balance:{name:'Баланс',icon:5,interval:1,damage:1,guard:0},guard:{name:'Защита',icon:6,interval:1.24,damage:.9,guard:.13}};
export const PACES={slow:{name:'Размеренный',icon:7,interval:1.25,cost:.8,regen:6},normal:{name:'Обычный',icon:8,interval:1,cost:1,regen:4},fast:{name:'Высокий',icon:9,interval:.76,cost:1.35,regen:2.5}};
const MATCHUP_PACES={slow:{interval:1.18,cost:.91,regen:5.6},normal:{interval:1,cost:1,regen:4.8},fast:{interval:.78,cost:1.19,regen:3.9}};
const ENEMY_TARGETS=['head','body','arms','legs'];
function enemyTarget(roll,preferred){
 if(!Object.hasOwn(TARGETS,preferred))return ENEMY_TARGETS[Math.floor(roll*4)];
 return roll<.5?preferred:ENEMY_TARGETS[Math.floor((roll-.5)*8)];
}
const tacticsFor=(duel,f,index)=>index===0?duel.folmer:
 (f.enraged?f.profile.enragedTactics:null)||f.profile.arenaTactics;
const paceFor=(duel,f,index)=>{
 const preferred=tacticsFor(duel,f,index)?.pace;
 const key=index===1&&preferred==='fast'&&f.stamina<34?'normal':preferred;
 const paces=duel.folmer.version>=MATCHUP_RULES?MATCHUP_PACES:PACES;
 return paces[key]||paces.normal;
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const config=p=>({blood:!!p?.blood,magic:!!p?.magic,mutation:['none','arm','legs','head'].includes(p?.mutation)?p.mutation:'none'});
export class Duel extends LegacyDuel{
 makeFighter(...args){
  const f=super.makeFighter(...args);
  return Object.assign(f,{technique:null,techniqueCooldown:0,pushVelocity:0,trip:0,shieldDamage:0,
   shieldIntegrity:f.heavy?(f.profile.visualEquipment?.offhand?.condition??100):0});
 }
 beginAttack(f,distance){
  f.technique=f.techniqueCooldown===0?chooseTechnique(f,distance):null;
  if(f.technique==='spear_drive'&&this.folmer.version>=MATCHUP_RULES&&distance<245){
   const index=this.fighters.indexOf(f);
   const enemy=this.fighters[1-index];
   const own=tacticsFor(this,f,index);
   const counter=this.extendedThrust(f.technique)&&own?.style==='guard'&&
    (weaponFamily(enemy)==='mace'||tacticsFor(this,enemy,1-index)?.style==='attack');
   if(!counter&&own?.target!=='legs'&&!(enemy.zones.legs>=1.6&&enemy.stamina<38))f.technique=null;
  }
  const move=TECHNIQUES[f.technique];
  const extendedThrust=this.extendedThrust(f.technique);
  f.duration=extendedThrust?1.08:(move?.duration??(f.heavy?1:1.08));
  if(move){if(!extendedThrust)f.stamina-=move.cost;f.techniqueCooldown=7;}
  super.beginAttack(f);
 }
 extendedThrust(technique){return technique==='spear_drive'&&this.folmer.version>=COMBAT_RULES;}
 attackReach(f){return this.extendedThrust(f.technique)?super.attackReach(f):(TECHNIQUES[f.technique]?.reach??super.attackReach(f));}
 interrupt(f){f.attack=0;f.hit=false;f.moving=0;f.technique=null;}
 react(i,id,blocked){
  const f=this.fighters[i],e=this.fighters[1-i];
  if(id==='mace_crush'&&blocked&&e.heavy&&e.shieldIntegrity>0){
   const wear=Math.min(e.shieldIntegrity,38);
   e.shieldIntegrity-=wear;e.shieldDamage+=wear;
   this.emit('shieldDamage',{i,target:1-i,broken:e.shieldIntegrity===0});
  }
  if(blocked)return;
  if(id==='shield_bash'&&!e.stunResist){
   e.stun=.8;e.stunResist=4;this.interrupt(e);
   this.emit('injury',{i:1-i,zone:'head',label:'ОГЛУШЕНИЕ'});
  }
  if(id==='spear_drive'&&!e.stunResist){
   const trip=e.zones.legs>=1.6&&e.stamina<38;
   e.stun=trip?1.15:.32;e.stunResist=4;e.trip=trip?1.15:0;
   e.pushVelocity=(Math.sign(e.x-f.x)||1)*(trip?350:290)/(1+(e.profile.effectiveWeight||0)*.025);
   this.interrupt(e);
   this.emit('impactTechnique',{i,target:1-i,trip});
  }
 }
 reset(){super.reset();this.folmer={version:COMBAT_RULES,target:'body',style:'balance',pace:'normal'};for(const f of this.fighters){f.zones={head:0,body:0,arms:0,legs:0};f.stun=0;f.stunResist=0;f.parry=0;f.dodge=0;f.blood=0;f.mana=60;f.ward=0;f.skillClock=0;f.skillCooldown={blood:0,magic:0,mutation:0};f.config=config(f.profile.folmer);}}
 setTactic(kind,value){const choices={target:TARGETS,style:STYLES,pace:PACES};if(!choices[kind]?.[value]||!['ready','fighting'].includes(this.phase))return false;this.folmer[kind]=value;this.emit('tactic',{kind,value});return true;}
 tick(dt){
  const originals=this.fighters.map(f=>({tempo:f.tempo,damageScale:f.damageScale,blockBonus:f.blockBonus,regenBonus:f.regenBonus,enraged:f.enraged,x:f.x}));
  this.fighters.forEach((f,i)=>{const style=STYLES[tacticsFor(this,f,i)?.style]||STYLES.balance,pace=paceFor(this,f,i);f.techniqueCooldown=Math.max(0,f.techniqueCooldown-dt);f.trip=Math.max(0,f.trip-dt);f.parry=Math.max(0,f.parry-dt*3);f.dodge=Math.max(0,f.dodge-dt*3);f.stun=Math.max(0,f.stun-dt);f.stunResist=Math.max(0,f.stunResist-dt);if(f.stun>0)f.cooldown=Math.max(f.cooldown,f.stun);f.tempo*=style.interval*pace.interval*(1+f.zones.arms*.1+f.zones.legs*(this.folmer.version>=MATCHUP_RULES?.12:.06));f.damageScale*=style.damage*(1-f.zones.arms*.12);f.blockBonus-=f.heavy&&f.shieldIntegrity===0?(f.profile.shieldBlock||0):0;f.blockBonus+=style.guard+(f.ward>0?.12:0)-f.zones.arms*(this.folmer.version>=MATCHUP_RULES?.047:.025);f.regenBonus=(f.regenBonus||0)+pace.regen-5-f.zones.body*.7;

   f.mana=clamp(f.mana+dt*1.5,0,60);f.ward=Math.max(0,f.ward-dt);for(const k in f.skillCooldown)f.skillCooldown[k]=Math.max(0,f.skillCooldown[k]-dt);
  });
  const index=this.fighters.map(f=>f.attackIndex);super.tick(dt);
  this.fighters.forEach((f,i)=>{const pace=paceFor(this,f,i);if(f.attackIndex>index[i])f.stamina=clamp(f.stamina-17*(pace.cost-1),0,100);const state=originals[i],x=f.stun>0?state.x:state.x+(f.x-state.x)*(1-f.zones.legs*.16),enraged=f.enraged;Object.assign(f,{tempo:state.tempo,damageScale:state.damageScale*(!state.enraged&&enraged?1.18:1),blockBonus:state.blockBonus,regenBonus:state.regenBonus});f.x=clamp(x+f.pushVelocity*dt,270,1330);f.pushVelocity*=Math.exp(-7*dt);if(Math.abs(f.pushVelocity)<1)f.pushVelocity=0;});
  if(this.phase==='fighting')this.skills(dt);
 }
 skills(dt){this.fighters.forEach((f,i)=>{const e=this.fighters[1-i];f.skillClock+=dt;
  if(f.config.magic&&f.mana>=20&&f.ward<=0&&f.skillCooldown.magic===0&&f.hp<f.maxHp*.85){f.mana-=20;f.ward=3;f.skillCooldown.magic=10;this.emit('ability',{i,skill:'magic',label:'РУННЫЙ ЗАСЛОН'});}
  if(f.config.blood&&f.blood>=25&&f.hp<f.maxHp*.75&&f.skillCooldown.blood===0){f.blood-=25;const heal=Math.min(f.maxHp-f.hp,f.maxHp*.08);f.hp+=heal;f.skillCooldown.blood=9;this.emit('ability',{i,skill:'blood',label:'КРОВАВОЕ ВОССТАНОВЛЕНИЕ'});}
  if(f.config.mutation!=='none'&&f.skillClock>=9&&f.stamina>=18&&f.skillCooldown.mutation===0&&Math.abs(f.x-e.x)<260&&f.stun<=0){f.skillClock=0;f.stamina-=18;f.skillCooldown.mutation=9;const damage=Math.min(e.hp,4*f.damageScale);e.hp-=damage;f.damage+=damage;f.hits++;e.hurt=1;this.emit('ability',{i,skill:'mutation',label:'МУТАЦИЯ'});this.emit('hit',{i,target:1-i,damage,critical:false,zone:'body'});}
 });if(this.fighters.some(f=>f.hp<=0))this.finish(this.fighters[0].hp>0?0:1,'submission');}
 resolve(i,inRange){
  const f=this.fighters[i],e=this.fighters[1-i];
  const technique=f.technique;
  const chosen=i===0?this.folmer.target:enemyTarget(this.rng.next(),f.profile.arenaTactics?.target);
  const extendedThrust=this.extendedThrust(technique);
  const zone=technique==='shield_bash'?'head':technique==='spear_drive'&&!extendedThrust?'legs':chosen;
  const target=TARGETS[zone];
  const current=this.folmer.version>=MATCHUP_RULES;
  const matchup=current?matchupStrike(f,e,zone,tacticsFor(this,f,i),tacticsFor(this,e,1-i),Math.abs(f.x-e.x),technique):null;
  const accuracy=target.accuracy+e.zones.legs*.025-f.zones.arms*.025+(matchup?.accuracy||0);
  if(!inRange||f.stun>0||(technique==='shield_bash'&&f.shieldIntegrity===0)||this.rng.next()>clamp(accuracy,.45,.99)){
   e.dodge=1;
   this.emit('miss',{i,target:1-i,zone});
   return;
  }
  const before=this.events.length;
  const damageScale=f.damageScale,blockBonus=e.blockBonus;
  const ward=e.profile.damageReduction||0;
  const pierced=ward*(matchup?.armorPiercing||0);
  const armorFactor=pierced>0&&ward<1?(1-ward+pierced)/(1-ward):1;
  const techniqueDamage=extendedThrust?1:(TECHNIQUES[technique]?.damage??1);
  f.damageScale*=target.damage*techniqueDamage;
  if(matchup){f.damageScale*=matchup.damage*armorFactor;e.blockBonus+=matchup.block;}
  super.resolve(i,true);
  f.damageScale=damageScale;
  e.blockBonus=blockBonus;
  const event=this.events.slice(before).find(x=>x.type==='hit');
  if(!event){
   if(matchup){
    e.stamina=Math.max(0,e.stamina-matchup.blockedCost);
    f.stamina=Math.max(0,f.stamina-matchup.recoil);
   }
   if(technique)this.react(i,technique,true);
   if(e.block>0&&this.rng.next()<.45){e.parry=1;this.emit('parry',{i,target:1-i});}
   return;
  }
  event.zone=zone;
  e.zones[zone]=clamp(e.zones[zone]+event.damage/e.maxHp*7,0,3);
  if(technique!=='shield_bash'&&zone==='head'&&e.stunResist===0&&this.rng.next()<.22*(e.profile.helmet?.5:1)){
   e.stun=.65;e.stunResist=4;
   this.emit('injury',{i:1-i,zone,label:'ОГЛУШЕНИЕ'});
  }
  if(zone==='body')e.stamina=clamp(e.stamina-event.damage*(current?.38:.8),0,100);
  if(f.config.blood)f.blood=clamp(f.blood+event.damage*.65,0,100);
  this.emit('zone',{i:1-i,zone,level:e.zones[zone]});
  if(technique&&e.hp>0)this.react(i,technique,false);
 }
 snapshot(){return {...super.snapshot(),folmer:structuredClone(this.folmer)};}
 static restore(data){const old=LegacyDuel.restore(data),d=new Duel(data.seed,data.profiles);Object.assign(d,old);d.folmer={version:1,target:'body',style:'balance',pace:'normal',...(data.folmer||{})};if(![1,MATCHUP_RULES,COMBAT_RULES].includes(d.folmer.version)||!TARGETS[d.folmer.target]||!STYLES[d.folmer.style]||!PACES[d.folmer.pace])throw Error('Повреждены боевые настройки');d.fighters=d.fighters.map((f,i)=>({...new Duel(data.seed,data.profiles).fighters[i],...f,config:config(f.config||f.profile.folmer)}));for(const f of d.fighters){if(!Object.values(f.zones).every(n=>Number.isFinite(n)&&n>=0&&n<=3)||!['blood','mana','ward','stun','stunResist','parry','dodge','skillClock'].every(k=>Number.isFinite(f[k])&&f[k]>=0)||!Object.values(f.skillCooldown).every(n=>Number.isFinite(n)&&n>=0))throw Error('Повреждено состояние способностей');if((f.technique!==null&&!Object.hasOwn(TECHNIQUES,f.technique))||!['techniqueCooldown','trip','shieldDamage','shieldIntegrity'].every(k=>Number.isFinite(f[k])&&f[k]>=0)||f.shieldIntegrity>100||!Number.isFinite(f.pushVelocity))throw Error('Повреждено состояние боевого приёма');}return d;}
}
