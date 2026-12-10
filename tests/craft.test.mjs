import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {School} from '../dist/school.js';
import {Duel} from '../dist/combat.js';
import {TALENTS} from '../dist/progression.js';
import {STATS,BACKGROUNDS,starMap,growthRolls} from '../dist/recruits.js';
import {CATALOG,QUALITIES,itemSpec} from '../dist/shop.js';
import {assertPreserved} from './migration-assert.mjs';
const run=d=>{d.start();d.paused=false;while(d.phase==='fighting')d.step(1/60);return d;};
// Backgrounds and potential are distinct, readable before hiring, and deterministic.
{
 const a=new School(),b=new School();assert.deepEqual(a.market(),b.market());assert.equal(BACKGROUNDS.length,6);for(const f of [...a.state.roster,...a.market().candidates]){assert.equal(Object.keys(f.stats).length,6);assert.equal(Object.values(f.stars).filter(n=>n>0).length,3);assert.deepEqual(f.stars,starMap(f.id));assert(BACKGROUNDS.some(x=>x.id===f.background));}const f=a.hire(a.market().candidates[0].id),stars={...f.stars};assert.deepEqual(new School(a.export()).fighter(f.id).stars,stars);assert.equal(a.fighter('g1').stats.technique,8);assert.equal(a.fighter('g2').stats.agility,9);
}
// Level gains wait for player choice; saved rolls cannot be rerolled and three distinct stats are required.
{
 let s=new School(),f=s.fighter('g1');const before={...f.stats},hp=f.hp;s.addXp(f,45);assert.equal(f.level,2);assert.deepEqual(f.stats,before);assert.equal(f.growth.length,1);const rolls={...f.growth[0].rolls};assert.deepEqual(rolls,growthRolls(f,2));s=new School(s.export());f=s.fighter('g1');assert.deepEqual(f.growth[0].rolls,rolls);let snapshot=s.export();for(const keys of [['strength'],['strength','strength','will'],['strength','bogus','will']]){assert.throws(()=>s.applyGrowth(f.id,keys));assert.deepEqual(s.export(),snapshot);}s.applyGrowth(f.id,['strength','endurance','will']);assert.equal(f.stats.strength,before.strength+rolls.strength);assert.equal(f.stats.endurance,before.endurance+rolls.endurance);assert.equal(f.stats.will,before.will+rolls.will);assert.equal(f.stats.technique,before.technique);assert.equal(f.hp,hp);assert.throws(()=>s.applyGrowth(f.id,['strength','endurance','will']));s.addXp(f,1000);const levels=f.growth.map(g=>g.level);assert.deepEqual(levels,[3,4,5,6,7,8,9]);
}
// Stars improve future gain, not starting stats. Veteran levels do not grant extra perk points.
{
 const s=new School(),f=s.fighter('g1');for(let level=2;level<=11;level++){const r=growthRolls(f,level);for(const k of Object.keys(STATS)){const stars=f.stars[k];assert(stars===0?r[k]>=1&&r[k]<=2:stars===1?r[k]===2:stars===2?r[k]>=2&&r[k]<=3:r[k]===3);}}f.level=11;s.addXp(f,s.xpGoal(f));assert.equal(f.level,12);assert.equal(s.talentPoints(f),10);assert(Object.values(f.growth[0].rolls).every(n=>n===1));for(const k in f.stats)f.stats[k]=30;assert.equal(s.applyGrowth(f.id,[]).growth.length,0);
}
// Tier gates, exclusive armor builds and role restrictions make perk selection meaningful.
{
 const s=new School(),f=s.fighter('g1');f.level=11;assert.throws(()=>s.learnTalent(f.id,'colossus'));s.learnTalent(f.id,'power');s.learnTalent(f.id,'breathing');assert.throws(()=>s.learnTalent(f.id,'netmaster'));s.learnTalent(f.id,'brawny');s.learnTalent(f.id,'colossus');s.learnTalent(f.id,'nimble');assert.throws(()=>s.learnTalent(f.id,'forged'));s.learnTalent(f.id,'secondwind');s.learnTalent(f.id,'relentless');assert.equal(s.talentPoints(f),3);assert.throws(()=>s.learnTalent(f.id,'power'));assert.equal(TALENTS.length,18);assert.equal(s.profile(f).secondWind,true);assert.equal(s.profile(f).clutchAttack,.15);assert(s.profile(f).damageReduction>=.12);assert.equal(new School(s.export()).fighter(f.id).talents.length,7);
}
// All item-quality combinations exist; different quality has independent stock and stable named bonuses.
{
 const s=new School();s.state.gold=20000;s.state.fame=100;assert.equal(CATALOG.length,52);assert.equal(QUALITIES.length,5);for(const c of CATALOG)for(const q of QUALITIES){const offer=s.shopOffer(c.id,q.id);assert(offer.price>0);assert(Number.isFinite(offer.hp));}const common=s.shopOffer('sword-1'),master=s.shopOffer('sword-1','master');assert(master.attack>common.attack&&master.price>common.price);s.buy('sword-1');assert.throws(()=>s.buy('sword-1'));s.buy('sword-1','fine');const named=s.buy('helmet-open','named');assert(named.signature);assert.deepEqual(itemSpec(new School(s.export()).item(named.id)),itemSpec(named));s.nextDay();assert.throws(()=>s.buy('sword-1'));s.nextDay();assert(s.buy('sword-1'));const snapshot=s.export();assert.throws(()=>s.buy('sword-1','bogus'));assert.deepEqual(s.export(),snapshot);
}
// Comparisons leave the whole save unchanged; armor tradeoffs, new slots and class compatibility work.
{
 const s=new School();s.state.gold=10000;s.state.fame=100;const f=s.fighter('g1'),before=s.profile(f),spec=s.shopOffer('cuirass','master'),snap=s.export(),delta=s.compareItem(f,spec);assert(delta.hp>0&&delta.weight>0&&delta.tempo<0&&delta.regen<0);assert.deepEqual(s.export(),snap);const armor=s.buy('cuirass','master');s.equip(f.id,'armor',armor.id);const helmet=s.buy('helmet-closed');s.equip(f.id,'helmet',helmet.id);const legs=s.buy('greaves-bronze');s.equip(f.id,'legs',legs.id);assert.throws(()=>s.equip('g2','helmet',helmet.id));assert(s.profile(f).maxHp>before.maxHp);assert(s.profile(f).damageReduction>before.damageReduction);assert(s.profile(f).critResist>before.critResist);assert.equal(s.profile(f).weight,22);assert.equal(f.hp,before.hp);f.level=11;for(const id of ['power','defender','brawny','colossus','forged'])s.learnTalent(f.id,id);assert.equal(s.profile(f).effectiveWeight,22*.6);assert(s.profile(f).damageReduction>=.12);const saved=s.export();assert.deepEqual(new School(saved).export(),saved);
}
// Selling an assigned item fails without side effects; a detached item sells once at a loss.
{
 const s=new School(),f=s.fighter('g1'),item=s.buy('helmet-open'),gold=s.state.gold;s.equip(f.id,'helmet',item.id);const snapshot=s.export();assert.throws(()=>s.sellItem(item.id));assert.deepEqual(s.export(),snapshot);s.equip(f.id,'helmet',null);const price=s.sellItem(item.id);assert(price<100);assert.equal(s.state.gold,gold+price);assert.throws(()=>s.sellItem(item.id));assert.equal(s.item(item.id),undefined);s.state.fame=0;const before=s.export();assert.throws(()=>s.buy('sword-1','named'));assert.deepEqual(s.export(),before);
}
// Combat perks trigger only once and are replay-safe; damage reduction really reduces incoming damage.
{
 const s=new School(),a=s.profile(s.fighter('g1')),b=s.profile(s.fighter('g2'));a.hp=a.maxHp=300;a.secondWind=true;a.damageScale=.3;b.damageScale=2;const d=new Duel(991,[a,b]);d.start();let triggers=0,snapshot;while(d.phase==='fighting'){d.step(1/60);for(const e of d.drain())if(e.type==='perkTrigger'){triggers++;snapshot=d.snapshot();}}assert.equal(triggers,1);assert(snapshot.fighters[0].secondWindUsed);const resumed=Duel.restore(snapshot);let repeated=0;while(resumed.phase==='fighting'){resumed.step(1/60);repeated+=resumed.drain().filter(e=>e.type==='perkTrigger').length;}assert.equal(repeated,0);assert.deepEqual(resumed.snapshot(),d.snapshot());const raw=new Duel(123,[{...a,secondWind:false},b]),ward=new Duel(123,[{...a,secondWind:false,damageReduction:.4},b]);raw.start();ward.start();for(let i=0;i<600;i++){raw.step(1/60);ward.step(1/60);}assert(ward.fighters[0].hp>raw.fighters[0].hp);
}
// Version 0.7 migration preserves every existing field, including a regional pending battle and learned perks.
{
 const old=JSON.parse(readFileSync(new URL('./fixtures/stage6-save.json',import.meta.url)));const s=new School(old);assert.equal(s.state.version,7);for(const key of Object.keys(old).filter(k=>k!=='version'))assertPreserved(s.state[key],old[key]);assert.equal(s.fighter('g1').growth.length,0);assert.equal(s.fighter('g1').stats.will,5);assert.equal(s.fighter('g1').equipment.helmet,null);assert(s.fighter('g1').talents.includes('power'));const a=run(Duel.restore(old.pendingBattle.checkpoint)),b=run(Duel.restore(s.state.pendingBattle.checkpoint));assert.deepEqual(a.snapshot(),b.snapshot());s.settle(b);assert.deepEqual(new School(s.export()).export(),s.export());
}
// Corrupt new metadata is rejected, not silently rerolled.
{
 const s=new School();for(const mutate of [x=>x.roster[0].stars.will=9,x=>x.roster[0].background='invalid',x=>x.roster[0].quirk='invalid',x=>x.roster[0].growth=[{level:2,rolls:{}}]]){const bad=s.export();mutate(bad);assert.throws(()=>new School(bad));}s.buy('sword-1');const bad=s.export();bad.inventory[0].quality='mythic';assert.throws(()=>new School(bad));
}
console.log('Craft: backgrounds, stars, manual growth, saved rolls, veterans, 18 perks, tier/role/exclusive gates, 260 shop variants, stock, comparisons, weight, new slots, unique sales, second-wind replay, damage reduction and v6 migration passed.');
