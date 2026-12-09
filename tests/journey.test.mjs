import {assertPreserved} from './migration-assert.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {School} from '../dist/school.js';import {Duel} from '../dist/combat.js';
const finish=d=>{d.start();while(d.phase==='fighting'){if(d.time>5&&d.orders===2)d.order('attack');if(d.time>20&&d.orders===1)d.order('guard');d.step(1/60);}return d;};
{
 const s=new School(),before=s.export();assert.throws(()=>s.travel('lyssa'));assert.deepEqual(s.export(),before);assert.throws(()=>s.travel('aurelia'));s.state.fame=20;s.train('g1','strength');s.acceptSponsor('guild');const gold=s.state.gold,upkeep=s.upkeep(),old=s.fighter('g1').stats.strength;s.travel('lyssa');assert.equal(s.state.day,2);assert.equal(s.state.gold,gold-40-upkeep);assert.equal(s.fighter('g1').stats.strength,old+1);assert.equal(s.state.legacy.patronage.active.deadline,5);s.state.gold=0;s.travel('aurelia');assert.equal(s.state.gold,0);assert.equal(s.state.circuit.location,'aurelia');
}
{
 const s=new School();s.state.fame=50;s.state.gold=50;const snapshot=s.export();assert.throws(()=>s.travel('lyssa'));assert.deepEqual(s.export(),snapshot);
}
{
 const a=new School(),b=new School();a.state.fame=50;b.state.fame=50;b.travel('lyssa');a.nextDay();const home=a.offer('duel'),port=b.offer('duel');assert.equal(port.appearance,Math.floor(home.appearance*1.2));assert.equal(port.prize,Math.floor(home.prize*1.2));assert(port.profile.damageScale>home.profile.damageScale);assert(port.profile.maxHp>home.profile.maxHp);const prep=b.prepare('g2','duel');assert.equal(prep.profiles[0].netBonus,b.profile(b.fighter('g2')).netBonus+.8);assert.equal(prep.profiles[1].netBonus,port.profile.netBonus+.8);assert.equal(b.offer('practice').arenaId,'aurelia');b.enterCup();assert.equal(b.offer('cup').arenaId,'aurelia');assert.equal(b.prepare('g2','cup').profiles[0].netBonus,b.profile(b.fighter('g2')).netBonus);
}
{
 let s=new School();s.state.fame=50;s.travel('vesper');const p=s.begin('g1','duel');assert.equal(p.arenaId,'vesper');assert.equal(p.profiles[0].regenBonus,s.profile(s.fighter('g1')).regenBonus+1);assert(p.terms.xp>30);assert.throws(()=>s.travel('aurelia'));const d=new Duel(p.seed,p.profiles);d.start();for(let i=0;i<600;i++)d.step(1/60);s.state.pendingBattle.checkpoint=d.snapshot();s=new School(s.export());const restored=Duel.restore(s.state.pendingBattle.checkpoint);finish(d);finish(restored);assert.deepEqual(restored.snapshot(),d.snapshot());s.settle(restored);assert.equal(s.state.circuit.records.vesper.bouts,1);assert.throws(()=>s.settle(restored));
}
{
 let s=new School();s.state.fame=20;s.travel('lyssa');const f=s.fighter('g1');for(const key in f.stats)f.stats[key]=18;f.level=5;let rewards=0;for(let i=0;i<4;i++){const g=s.fighter('g1');g.hp=s.maxHp(g);g.fatigue=0;g.injuryDays=0;const p=s.begin('g1','duel'),d=finish(new Duel(p.seed,p.profiles));assert.equal(d.winner,0);const gold=s.state.gold,r=s.settle(d);assert.equal(s.state.gold,gold+r.income+(i===2?180:0));if(r.arenaTrophy)rewards++;s=new School(s.export());s.nextDay();}assert.equal(rewards,1);assert.equal(s.state.circuit.records.lyssa.wins,4);const p=s.begin('g2','show'),d=new Duel(p.seed,p.profiles);d.start();for(let i=0;i<600;i++)d.step(1/60);d.surrender();s.settle(d);assert.equal(s.state.circuit.records.lyssa.bouts,4);
}
{
 const s=new School();s.acceptSponsor('audience');for(let i=0;i<4;i++)s.nextDay();s.state.fame=20;s.travel('lyssa');assert.equal(s.state.legacy.patronage.active.status,'expired');
}
{
 const old=JSON.parse(readFileSync(new URL('./fixtures/stage4-save.json',import.meta.url)));const s=new School(old);assert.equal(s.state.version,7);for(const key of ['gold','fame','day','roster','inventory','legacy','cup','pendingBattle'])(key==='roster'?assertPreserved:assert.deepEqual)(s.state[key],old[key]);assert.equal(s.state.circuit.location,'aurelia');const d=Duel.restore(s.state.pendingBattle.checkpoint);finish(d);s.settle(d);assert.equal(s.state.legacy.patronage.active.progress,1);assert.deepEqual(new School(s.export()).export(),s.export());
}
console.log('Journey: travel, calendar, expiry, venue rules, home-only practice/cup, restore, medal uniqueness, surrender exclusions and old saves passed.');
