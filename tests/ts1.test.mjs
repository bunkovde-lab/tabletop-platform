import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {School} from '../dist/school.js';
import {Duel} from '../dist/combat.js';
import {SurrenderConfirmation} from '../dist/surrender.js';
const outcomes=[];
const record=(scenario,fn)=>{fn();outcomes.push({scenario,result:'PASS'});};
const step=(d,seconds)=>{for(let i=0;i<Math.ceil(seconds*60)&&d.phase==='fighting';i++)d.step(1/60);};
const finish=d=>{d.start();d.paused=false;while(d.phase==='fighting')d.step(1/60);return d;};
function zero(r){for(const key of ['income','appearance','prize','spectacle','xp','fame'])assert.equal(r[key],0,key);assert.equal(r.outcome,'surrender');assert(r.surrendered&&r.rewardSuppressed);assert.equal(r.arenaTrophy,null);assert.equal(r.leagueUpdate,null);assert.equal(r.sponsorUpdate,null);assert.equal(r.leveled,false);}
record('Immediate surrender: zero rewards, paid fee retained, no extra fine, day limits retained',()=>{
 const s=new School(),gold=s.state.gold,p=s.begin('g1','show'),d=new Duel(p.seed,p.profiles);d.start();assert.equal(p.settlementRules,2);d.surrender();const r=s.settle(d);zero(r);assert.equal(s.state.gold,gold-20);assert.equal(s.state.losses,1);assert.equal(s.fighter('g1').losses,1);assert(s.state.history[0].text.includes('Сдача'));assert.throws(()=>s.begin('g1','duel'));assert.throws(()=>s.begin('g2','show'));assert.throws(()=>s.settle(d));
});
record('Surrender after 3–4 seconds with zero own hits: zero rewards',()=>{
 const s=new School(),p=s.begin('g1','practice'),d=new Duel(p.seed,p.profiles);d.start();for(const fighter of d.fighters)fighter.cooldown=5;step(d,3.13);assert.equal(d.fighters[0].hits,0);assert(d.time>=3&&d.time<4);d.surrender();zero(s.settle(d));
});
record('Surrender after own hits: zero rewards, damage and equipment wear retained',()=>{
 const s=new School();const item=s.buy('sword-1');s.equip('g1','weapon',item.id);const p=s.begin('g1','duel'),d=new Duel(p.seed,p.profiles);d.start();while(d.fighters[0].hits<2&&d.phase==='fighting')d.step(1/60);assert.equal(d.phase,'fighting');const hp=d.fighters[0].hp,gold=s.state.gold;d.surrender();zero(s.settle(d));assert.equal(s.state.gold,gold);assert.equal(s.fighter('g1').hp,Math.max(18,hp));assert.equal(s.fighter('g1').injuryDays,2);assert(s.fighter('g1').fatigue>0);assert(item.condition<100);
});
record('High audience surrender: no audience premium, fame, sponsor, arena or victory progress',()=>{
 const s=new School();s.state.fame=40;s.travel('lyssa');s.acceptSponsor('guild');const p=s.begin('g1','show'),d=new Duel(p.seed,p.profiles);d.start();step(d,5);d.favor=100;const before={gold:s.state.gold,fame:s.state.fame,legacy:structuredClone(s.state.legacy),circuit:structuredClone(s.state.circuit),league:structuredClone(s.state.league),wins:s.state.wins};d.surrender();zero(s.settle(d));assert.equal(s.state.gold,before.gold);assert.equal(s.state.fame,before.fame);assert.equal(s.state.wins,before.wins);assert.deepEqual(s.state.legacy,before.legacy);assert.deepEqual(s.state.circuit,before.circuit);assert.deepEqual(s.state.league,before.league);
});
record('Ordinary defeat: previous payments and XP preserved',()=>{
 const s=new School(),p=s.begin('g1','duel'),d=new Duel(p.seed,[{...p.profiles[0],damageScale:.01},p.profiles[1]]);finish(d);assert.equal(d.winner,1);assert.notEqual(d.reason,'surrender');const favor=d.favor,r=s.settle(d);assert.equal(r.appearance,p.terms.appearance);assert.equal(r.spectacle,Math.floor(favor/10)*3);assert.equal(r.prize,0);assert.equal(r.xp,13);assert.equal(r.fame,1);assert.equal(r.outcome,'defeat');
});
record('Fast legal victory below 3 seconds: full contract payments and XP',()=>{
 const s=new School(),p=s.begin('g1','duel'),d=new Duel(p.seed,[{...p.profiles[0],damageScale:100,tempo:.1},p.profiles[1]]);finish(d);assert.equal(d.winner,0);assert(d.time<3);assert(d.fighters[0].hits>0);const r=s.settle(d);assert.equal(r.appearance,p.terms.appearance);assert.equal(r.prize,p.terms.prize);assert.equal(r.xp,p.terms.xp);assert.equal(r.fame,p.terms.fame);assert.equal(r.outcome,'victory');
});
record('Double order and alternate order while active: only one charge, no timer extension',()=>{
 const d=new Duel();d.start();assert(d.order('attack'));step(d,.5);const before=d.snapshot();assert.equal(d.order('attack'),false);assert.equal(d.order('guard'),false);assert.equal(d.order('show'),false);assert.deepEqual(d.snapshot(),before);assert.equal(d.orders,1);assert(d.modeLeft<8);while(d.modeLeft>0&&d.phase==='fighting')d.step(1/60);assert(d.order('guard'));assert.equal(d.orders,0);assert.equal(d.mode,'guard');
});
record('Order on pause: timer waits for resume, duplicates rejected',()=>{
 const d=new Duel();d.start();d.togglePause();assert(d.order('guard'));const before=d.snapshot();step(d,10);assert.deepEqual(d.snapshot(),before);assert.equal(d.order('show'),false);d.togglePause();step(d,.5);assert(d.modeLeft<8&&d.modeLeft>7);assert.equal(d.orders,1);
});
record('Checkpoint during active order: charges, mode, exact remainder and deterministic continuation',()=>{
 let s=new School();const p=s.begin('g1','practice'),d=new Duel(p.seed,p.profiles);d.start();d.order('guard');step(d,2);s.state.pendingBattle.checkpoint=d.snapshot();s=new School(s.export());const restored=Duel.restore(s.state.pendingBattle.checkpoint);assert.equal(restored.orders,1);assert.equal(restored.mode,'guard');assert.equal(restored.modeLeft,d.modeLeft);assert.equal(restored.order('attack'),false);finish(d);finish(restored);assert.deepEqual(restored.snapshot(),d.snapshot());s.settle(restored);assert.throws(()=>s.settle(restored));
});
record('Cancel surrender: running resumes, paused remains paused; confirmation works only once',()=>{
 for(const paused of [false,true]){const d=new Duel();d.start();d.paused=paused;const prompt=new SurrenderConfirmation(d);assert(prompt.open());assert(d.paused);step(d,1);assert.equal(d.time,0);assert(prompt.cancel());assert.equal(d.paused,paused);assert.equal(prompt.confirm(),false);assert.equal(d.phase,'fighting');}
 const d=new Duel();d.start();const prompt=new SurrenderConfirmation(d);assert(prompt.open());assert(prompt.confirm());assert.equal(prompt.confirm(),false);assert.equal(prompt.cancel(),false);assert.equal(d.phase,'finished');assert.equal(d.reason,'surrender');
});
record('Destitute school: all injured, exhausted, low HP, no money — rest then free practice restores income',()=>{
 const s=new School();s.state.gold=0;for(const f of s.state.roster){f.hp=1;f.fatigue=100;f.injuryDays=3;}assert(s.state.roster.every(f=>!s.available(f)));for(let i=0;i<4;i++)s.nextDay();const f=s.state.roster.find(f=>s.available(f));assert(f);assert.equal(s.state.gold,0);assert.equal(s.offer('practice').fee,0);const p=s.begin(f.id,'practice'),d=finish(new Duel(p.seed,p.profiles)),r=s.settle(d);assert(r.income>=45);assert(s.state.gold>0);
});
record('Existing 0.8.0 pending fight: frozen legacy surrender rules, no double payout after loading',()=>{
 const old=JSON.parse(readFileSync(new URL('./fixtures/stage7-before-ts1.json',import.meta.url)));assert.equal(old.pendingBattle.settlementRules,undefined);let s=new School(old);assert.deepEqual(s.state.pendingBattle,old.pendingBattle);const d=Duel.restore(s.state.pendingBattle.checkpoint);d.surrender();s.state.pendingBattle.checkpoint=d.snapshot();s=new School(s.export());const r=s.settle(Duel.restore(s.state.pendingBattle.checkpoint));assert.equal(r.settlementRules,1);assert.equal(r.income,51);assert.equal(r.xp,6);assert.equal(r.fame,1);assert.equal(r.rewardSuppressed,false);const paid=s.state.gold;s=new School(s.export());assert.equal(s.state.pendingBattle,null);assert.throws(()=>s.settle(d));assert.equal(s.state.gold,paid);
});
record('Cup surrender: used round, loss, no cup completion or positive rewards',()=>{
 const s=new School();s.enterCup();const p=s.begin('g1','cup'),d=new Duel(p.seed,p.profiles);d.start();step(d,5);d.surrender();zero(s.settle(d));assert.equal(s.state.cup.status,'lost');assert.equal(s.state.cupsWon,0);assert.throws(()=>s.begin('g2','cup'));
});
console.log(JSON.stringify({suite:'TZ #1',checks:outcomes},null,2));
