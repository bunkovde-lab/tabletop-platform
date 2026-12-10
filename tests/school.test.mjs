import assert from 'node:assert/strict';
import {School} from '../dist/school.js';
import {Duel} from '../dist/combat.js';
const run=(s,id,c)=>{const p=s.begin(id,c),d=new Duel(p.seed,p.profiles);d.start();while(d.phase==='fighting'){if(d.time>4&&d.orders===2)d.order('attack');if(d.time>17&&d.orders===1)d.order('guard');d.step(1/60);}return {d,r:s.settle(d)};};
{
 const s=new School(),m=s.market(),candidate=m.candidates[0],price=candidate.price;
 const f=s.hire(candidate.id);assert.equal(s.state.gold,1200-price);assert.equal(s.state.roster.length,3);assert.throws(()=>s.hire(candidate.id));
 const before=s.profile(f),item=s.buy('sword-1');s.equip(f.id,'weapon',item.id);assert(s.profile(f).damageScale>before.damageScale);assert.throws(()=>s.equip('g1','weapon',item.id));assert.throws(()=>s.equip('g2','weapon',item.id));s.equip(f.id,'weapon',null);s.equip('g1','weapon',item.id);
 const armor=s.buy('armor-1'),hp=s.maxHp(f);s.equip(f.id,'armor',armor.id);assert.equal(s.maxHp(f),hp+12);assert.equal(f.hp,hp); // equipping does not heal
 const saved=s.export();assert.deepEqual(new School(saved).export(),saved);
}
{
 const s=new School(),f=s.fighter('g1'),old=f.stats.strength;s.train(f.id,'strength');assert(!s.available(f));s.nextDay();assert.equal(f.stats.strength,old+1);assert.equal(f.task,null);
 s.upgrade('yard');s.train(f.id,'strength');s.nextDay();assert.equal(f.stats.strength,old+3);
 f.hp=18;f.injuryDays=2;f.fatigue=90;s.heal(f.id);assert.throws(()=>s.train(f.id,'strength'));s.nextDay();assert(f.task);s.nextDay();assert.equal(f.hp,s.maxHp(f));assert.equal(f.injuryDays,0);assert.equal(f.fatigue,0);assert(s.available(f));
}
{
 const s=new School();assert.throws(()=>s.begin('g1','champion'));s.fighter('g1').assetPack='split-test';s.fighter('g1').headVariant='face_soren';
 const start=s.state.gold,p=s.begin('g1','show');
 assert.equal(p.profiles[0].assetPack,'split-test');assert.equal(p.profiles[0].headVariant,'face_soren');assert.equal(p.profiles[1].assetPack,undefined);
 assert.equal(s.state.gold,start-20);assert.throws(()=>s.begin('g2','duel'));assert.throws(()=>s.nextDay());assert.throws(()=>s.buy('sword-1'));
 let d=new Duel(p.seed,p.profiles);d.start();d.order('guard');for(let i=0;i<777;i++)d.step(1/60);
 s.state.pendingBattle.checkpoint=d.snapshot();const saved=new School(s.export());let restored=Duel.restore(saved.state.pendingBattle.checkpoint);
 assert.equal(restored.fighters[0].profile.assetPack,'split-test');assert.equal(restored.fighters[0].profile.headVariant,'face_soren');
 while(d.phase==='fighting'){d.step(1/60);restored.step(1/60);}assert.deepEqual(restored.snapshot(),d.snapshot());
 const r=saved.settle(restored);assert(r.income>=80);assert.equal(saved.state.gold,start-20+r.income);assert.equal(saved.state.pendingBattle,null);assert.throws(()=>saved.settle(restored));assert.throws(()=>saved.begin('g1','duel'));assert.throws(()=>saved.begin('g2','show'));
}
{
 const s=new School(),p=s.begin('g1','practice'),d=new Duel(p.seed,p.profiles);d.start();d.surrender();const r=s.settle(d);assert.equal(r.income,0);assert.equal(r.xp,0);assert.equal(r.fame,0);
 s.state.gold=0;s.nextDay();assert(s.state.roster.some(f=>s.available(f)));const {r:next}=run(s,'g2','practice');assert(next.income>=45);assert(s.state.gold>0);
}
{
 const s=new School();s.market();const baseBlock=s.profile(s.fighter('g1')).blockBonus;const item=s.buy('shield-1');s.equip('g1','offhand',item.id);item.condition=20;assert(s.profile(s.fighter('g1')).blockBonus<baseBlock+.07);s.repair('g1');assert.equal(item.condition,100);assert(Math.abs(s.profile(s.fighter('g1')).blockBonus-baseBlock-.07)<1e-9);
 const bad=s.export();delete bad.roster[0].equipment;assert.throws(()=>new School(bad));
 const bad2=s.export();bad2.roster[0].task={kind:'training',stat:'bogus',days:1};assert.throws(()=>new School(bad2));
}
{
 let s=new School(),bouts=0;
 for(let day=0;day<30;day++){
   for(const f of s.state.roster){if(s.available(f)){const c=s.state.usedContracts.includes('practice')?'duel':'practice';run(s,f.id,c);bouts++;}}
   s.nextDay();s=new School(s.export());assert(s.state.gold>=0);assert(s.state.roster.every(f=>f.hp>0&&f.hp<=s.maxHp(f)));
 }
 assert(bouts>=20);assert(s.state.wins>0);assert(s.state.fame>0);assert(s.state.roster.some(f=>f.level>1));console.log(`30-day campaign: ${bouts} bouts, ${s.state.wins} wins, ${s.state.gold} denarii, ${s.state.fame} fame.`);
}
console.log('School: recruitment, equipment, calendar, recovery, economy, persistence and resume passed.');
