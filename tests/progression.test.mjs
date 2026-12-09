import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {School} from '../dist/school.js';
import {Duel} from '../dist/combat.js';
import {CUP_BONUS} from '../dist/progression.js';
{const old=JSON.parse(readFileSync(new URL('./fixtures/stage2-save.json',import.meta.url)));const migrated=new School(old);assert.equal(migrated.state.gold,old.gold);assert.deepEqual(migrated.state.inventory,old.inventory);assert.equal(migrated.state.roster[1].stats.technique,8);assert.equal(migrated.state.pendingBattle.checkpoint.time,old.pendingBattle.checkpoint.time);const d=Duel.restore(migrated.state.pendingBattle.checkpoint);d.paused=false;while(d.phase==='fighting')d.step(1/60);const r=migrated.settle(d);assert(r.income>=80);assert.equal(migrated.state.gold,old.gold+r.income);assert.deepEqual(new School(migrated.export()).export(),migrated.export());}
const simulate=d=>{d.start();while(d.phase==='fighting'){if(d.time>5&&d.orders===2)d.order('attack');if(d.time>20&&d.orders===1)d.order('guard');d.step(1/60);}return d;};
{
 const original=new School();original.market();const item=original.buy('sword-1');original.equip('g1','weapon',item.id);original.hire(original.market().candidates[0].id);
 const p=original.begin('g2','duel'),d=new Duel(p.seed,p.profiles);d.start();for(let i=0;i<300;i++)d.step(1/60);original.state.pendingBattle.checkpoint=d.snapshot();
 const legacy=original.export();legacy.version=2;for(const key of ['cup','cupsWon','event','eventCount','nextEventDay'])delete legacy[key];for(const f of [...legacy.roster,...legacy.market.candidates]){delete f.trait;delete f.talents;}
 const loaded=new School(legacy);assert.equal(loaded.state.version,7);assert.equal(loaded.state.gold,original.state.gold);assert.deepEqual(loaded.state.inventory,original.state.inventory);assert.equal(loaded.state.roster.length,3);assert.equal(loaded.state.day,original.state.day);assert.deepEqual(loaded.state.pendingBattle.checkpoint,legacy.pendingBattle.checkpoint);assert(loaded.state.roster.every(f=>f.trait&&f.talents.length===0));
 const resumed=Duel.restore(loaded.state.pendingBattle.checkpoint);simulate(resumed);const r=loaded.settle(resumed);assert(r.income>0);assert.equal(loaded.state.wins+loaded.state.losses,1);
}
{
 const s=new School(),f=s.fighter('g1');assert.throws(()=>s.learnTalent(f.id,'power'));s.addXp(f,45);assert.equal(f.level,2);assert.equal(s.talentPoints(f),1);const before=s.profile(f);s.learnTalent(f.id,'power');assert(s.profile(f).damageScale>before.damageScale);assert.equal(s.talentPoints(f),0);assert.throws(()=>s.learnTalent(f.id,'power'));assert.throws(()=>s.learnTalent(f.id,'defender'));
 s.addXp(f,65);s.learnTalent(f.id,'defender');assert.equal(s.maxHp(f),before.maxHp+4+8);s.addXp(f,85);s.learnTalent(f.id,'performer');assert(s.profile(f).favorBonus>=1.5);assert.equal(s.talentPoints(f),0);assert.deepEqual(new School(s.export()).export(),s.export());
}
{
 const s=new School(),id=s.state.event.id,gold=s.state.gold;s.resolveEvent(id,'accept','g1');assert.equal(s.state.gold,gold+100);assert.equal(s.state.event,null);assert.throws(()=>s.resolveEvent(id,'accept','g1'));s.nextDay();s.nextDay();assert.equal(s.state.event,null);s.nextDay();assert.equal(s.state.event.type,'mentor');const eventId=s.state.event.id;s.nextDay();assert.equal(s.state.event.id,eventId);s.state.gold=0;const before=s.export();assert.throws(()=>s.resolveEvent(eventId,'lesson','g1'));assert.deepEqual(s.export(),before);
 s.state.gold=100;const stat=s.fighter('g1').stats.technique;s.resolveEvent(eventId,'lesson','g1');assert.equal(s.fighter('g1').stats.technique,stat+1);assert.equal(s.state.gold,20);
}
{
 let s=new School();assert.throws(()=>s.begin('g1','cup'));const gold=s.state.gold;s.enterCup();assert.equal(s.state.gold,gold-80);assert.throws(()=>s.enterCup());
 const p=s.begin('g1','cup'),d=new Duel(p.seed,p.profiles);d.start();d.surrender();const r=s.settle(d);assert.equal(r.income,0);assert.equal(s.state.cup.status,'lost');assert.equal(s.state.cupsWon,0);assert.throws(()=>s.begin('g2','cup'));assert.throws(()=>s.enterCup());s.nextDay();s.enterCup();assert.equal(s.state.cup.attempt,2);assert.equal(s.state.cup.round,0);
}
{
 let s=new School();const f=s.fighter('g1');for(const k in f.stats)f.stats[k]=16;f.level=4;f.hp=s.maxHp(f);s.learnTalent(f.id,'power');s.learnTalent(f.id,'defender');s.learnTalent(f.id,'performer');f.hp=s.maxHp(f);s.enterCup();
 for(let round=0;round<3;round++){
  const p=s.begin('g1','cup');assert.equal(p.cupRound,round);assert.equal(p.terms.fee,0);const d=new Duel(p.seed,p.profiles);d.start();for(let n=0;n<450;n++)d.step(1/60);s.state.pendingBattle.checkpoint=d.snapshot();s=new School(s.export());const resume=Duel.restore(s.state.pendingBattle.checkpoint);simulate(resume);assert.equal(resume.winner,0,'Prepared veteran should clear the test cup');const gold=s.state.gold,fame=s.state.fame,r=s.settle(resume);assert.equal(s.state.gold,gold+r.income+(round===2?CUP_BONUS.gold:0));assert.equal(s.state.fame,fame+r.fame+(round===2?CUP_BONUS.fame:0));assert.throws(()=>s.settle(resume));assert.equal(s.state.cup.results.length,round+1);if(round<2){assert.throws(()=>s.begin('g2','cup'));s.nextDay();s.fighter('g1').hp=s.maxHp(s.fighter('g1'));s.fighter('g1').fatigue=0;s.fighter('g1').injuryDays=0;}
 }
 assert.equal(s.state.cup.status,'won');assert.equal(s.state.cupsWon,1);assert.throws(()=>s.enterCup());assert.equal(new School(s.export()).state.cupsWon,1);
}
{
 const s=new School();s.enterCup();s.state.cup.round=2;const offer=s.cupOffer(),p=s.profile(s.fighter('g1'));p.damageScale=1.9;p.maxHp=400;p.hp=400;const d=new Duel(993,[p,offer.profile]);d.start();let events=0,snapshot;
 while(d.phase==='fighting'){d.step(1/60);for(const ev of d.drain())if(ev.type==='bossPhase'){events++;snapshot=d.snapshot();}}
 assert.equal(events,1);assert(snapshot.fighters[1].enraged);const resumed=Duel.restore(snapshot);let repeat=0;while(resumed.phase==='fighting'){resumed.step(1/60);repeat+=resumed.drain().filter(e=>e.type==='bossPhase').length;}assert.equal(repeat,0);assert.deepEqual(resumed.snapshot(),d.snapshot());
}
console.log('Progression: old saves, talents, persistent choices, tournament win/loss, daily locks, single payouts, boss phase and resume passed.');
