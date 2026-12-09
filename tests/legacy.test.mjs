import {assertPreserved} from './migration-assert.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {School} from '../dist/school.js';
import {Duel} from '../dist/combat.js';
import {SPONSORS} from '../dist/legacy.js';
const finish=d=>{d.start();while(d.phase==='fighting'){if(d.time>5&&d.orders===2)d.order('attack');if(d.time>20&&d.orders===1)d.order('guard');d.step(1/60);}return d;};
{
 const s=new School(),f=s.fighter('g1'),before=s.profile(f),enemy=s.offer('duel').profile,gold=s.state.gold;s.chooseDoctrine('iron');assert.equal(s.state.gold,gold);assert(Math.abs(s.profile(f).blockBonus-before.blockBonus-.04)<1e-8);assert.deepEqual(s.offer('duel').profile,enemy,'The opponent must not inherit school policy');assert.throws(()=>s.chooseDoctrine('academy'));assert.throws(()=>s.doctrineUpgrade());s.state.fame=20;s.doctrineUpgrade();assert.equal(s.state.legacy.doctrine.rank,2);s.nextDay();s.nextDay();s.nextDay();const old=s.state.gold;s.chooseDoctrine('academy');assert.equal(s.state.gold,old-100);assert.equal(s.state.legacy.doctrine.rank,2);assert.equal(s.trainingCost(),30);assert.equal(s.profile(f).blockBonus,before.blockBonus);assert.throws(()=>s.chooseDoctrine('spectacle'));
}
{
 const plain=new School(),boost=new School();boost.chooseDoctrine('spectacle');const p=plain.begin('g1','practice'),q=boost.begin('g1','practice');assert(boost.profile(boost.fighter('g1')).favorBonus>plain.profile(plain.fighter('g1')).favorBonus);const a=finish(new Duel(p.seed,p.profiles)),b=Duel.restore(a.snapshot());const ra=plain.settle(a),rb=boost.settle(b);assert(rb.spectacle>ra.spectacle);assert.equal(rb.prize,ra.prize);
 const academy=new School();academy.chooseDoctrine('academy');const k=academy.begin('g1','practice'),d=finish(new Duel(k.seed,k.profiles));assert.throws(()=>academy.chooseDoctrine('iron'));assert.throws(()=>academy.acceptSponsor('guild'));const saved=new School(academy.export());const r=saved.settle(d);assert.equal(r.xp,Math.floor((r.won?12:6)*1.1));assert.equal(saved.fighter('g1').fatigue,20);
}
{
 const s=new School();s.state.wins=1;const g=s.state.gold;s.claimMilestone('first-win');assert.equal(s.state.gold,g+100);assert.throws(()=>s.claimMilestone('first-win'));assert.throws(()=>s.claimMilestone('cup'));const loaded=new School(s.export());assert(loaded.milestones().find(m=>m.id==='first-win').claimed);assert.throws(()=>loaded.claimMilestone('first-win'));s.train('g1','strength');s.nextDay();assert.equal(s.state.legacy.metrics.training,1);
}
{
 let s=new School();s.acceptSponsor('guild');assert.throws(()=>s.acceptSponsor('valerius'));assert.equal(s.trackSponsor({fullBout:true,contractId:'practice'}),null);assert.equal(s.trackSponsor({fullBout:false,contractId:'duel'}),null);assert.equal(s.state.legacy.patronage.active.progress,0);
 for(let n=0;n<3;n++){s.trackSponsor({fullBout:true,contractId:'duel',won:false,favor:50});s=new School(s.export());}assert.equal(s.state.legacy.patronage.active.status,'ready');for(let i=0;i<7;i++)s.nextDay();assert.equal(s.state.legacy.patronage.active.status,'ready');const gold=s.state.gold,fame=s.state.fame;s.claimSponsor();assert.equal(s.state.gold,gold+280);assert.equal(s.state.fame,fame+5);assert.equal(s.state.legacy.patronage.completed,1);assert.throws(()=>s.claimSponsor());assert.equal(s.state.legacy.patronage.history[0].status,'claimed');
}
{
 const s=new School();s.acceptSponsor('valerius');s.trackSponsor({fullBout:true,contractId:'duel',won:false,favor:90});assert.equal(s.state.legacy.patronage.active.progress,0);s.trackSponsor({fullBout:true,contractId:'duel',won:true,favor:40});assert.equal(s.state.legacy.patronage.active.progress,1);for(let i=0;i<4;i++)s.nextDay();assert.equal(s.state.legacy.patronage.active.status,'active');s.nextDay();assert.equal(s.state.legacy.patronage.active.status,'expired');assert.throws(()=>s.claimSponsor());s.dismissSponsor();assert(s.sponsorAvailable('valerius'));s.acceptSponsor('audience');s.trackSponsor({fullBout:true,contractId:'duel',won:false,favor:69.9});assert.equal(s.state.legacy.patronage.active.progress,0);s.trackSponsor({fullBout:true,contractId:'show',won:false,favor:70});assert.equal(s.state.legacy.patronage.active.progress,1);s.dismissSponsor();assert(!s.sponsorAvailable('audience'));
}
{
 let s=new School();s.acceptSponsor('magistrate');s.enterCup();const f=s.fighter('g1');for(const key in f.stats)f.stats[key]=18;f.level=5;
 for(let round=0;round<3;round++){const g=s.fighter('g1');g.hp=s.maxHp(g);g.fatigue=0;g.injuryDays=0;const p=s.begin('g1','cup');const d=finish(new Duel(p.seed,p.profiles));assert.equal(d.winner,0);const r=s.settle(d);if(round<2){assert.equal(s.state.legacy.patronage.active.progress,0);s.nextDay();}else assert(r.sponsorUpdate.ready);s=new School(s.export());}assert.equal(s.state.legacy.patronage.active.status,'ready');const gold=s.state.gold;s.claimSponsor();assert.equal(s.state.gold,gold+450);assert.throws(()=>s.claimSponsor());
}
{
 const s=new School();s.acceptSponsor('guild');const p=s.begin('g1','duel'),d=new Duel(p.seed,p.profiles);d.start();for(let n=0;n<150;n++)d.step(1/60);s.state.pendingBattle.checkpoint=d.snapshot();let loaded=new School(s.export());const restored=Duel.restore(loaded.state.pendingBattle.checkpoint);finish(restored);loaded.settle(restored);assert.equal(loaded.state.legacy.patronage.active.progress,1);assert.throws(()=>loaded.settle(restored));
 loaded.nextDay();const q=loaded.begin('g2','duel'),quit=new Duel(q.seed,q.profiles);quit.start();for(let n=0;n<500;n++)quit.step(1/60);quit.surrender();loaded.settle(quit);assert.equal(loaded.state.legacy.patronage.active.progress,1);
}
{
 const old=JSON.parse(readFileSync(new URL('./fixtures/stage3-save.json',import.meta.url)));const s=new School(old);assert.equal(s.state.version,7);for(const key of ['gold','fame','roster','inventory','cup','cupsWon','pendingBattle'])(key==='roster'?assertPreserved:assert.deepEqual)(s.state[key],old[key]);assert(s.milestones().find(g=>g.id==='first-win').ready);assert.equal(s.state.legacy.doctrine,null);assert.deepEqual(new School(s.export()).export(),s.export());
 const invalid=s.export();invalid.legacy.claimed=['first-win','first-win'];assert.throws(()=>new School(invalid));
}
{
 const a=new School(),b=new School();for(const school of [a,b]){const item=school.buy('sword-1');school.equip('g1','weapon',item.id);}b.chooseDoctrine('iron');const p=a.begin('g1','duel');b.begin('g1','duel');const d=finish(new Duel(p.seed,p.profiles));a.settle(d);b.settle(Duel.restore(d.snapshot()));assert.equal(b.state.inventory[0].condition,a.state.inventory[0].condition+1);
 const low=new School();low.chooseDoctrine('academy');low.state.fame=60;low.doctrineUpgrade();low.doctrineUpgrade();assert.equal(low.trainingCost(),25);assert.equal(low.state.legacy.doctrine.rank,3);assert.throws(()=>low.doctrineUpgrade());
}
console.log('Legacy: doctrine isolation and bonuses, costs/cooldowns, milestone claims, sponsor deadlines, exclusions, single rewards, tournament integration, restore and v3 migration passed.');
