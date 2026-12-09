import assert from 'node:assert/strict';
import {Duel} from '../dist/combat.js';
let wins=[0,0],maxTime=0;
for(let seed=1;seed<=60;seed++){
 const d=new Duel(seed*773+7341);assert.equal(d.phase,'ready');assert.equal(d.order('attack'),false);d.start();
 if(seed%3===0){assert.ok(d.order('attack'));assert.equal(d.order('guard'),false);assert.equal(d.orders,1);while(d.modeLeft>0)d.step(1/60);assert.ok(d.order('guard'));assert.equal(d.orders,0);assert.equal(d.order('show'),false);}
 if(seed===1){d.togglePause();d.step(.1);assert.equal(d.time,0);assert.equal(d.order('guard'),true);assert.equal(d.time,0);d.togglePause();d.toggleSpeed();d.step(.1);assert.ok(Math.abs(d.time-.2)<.0001);d.toggleSpeed();}
 let frames=0;while(d.phase==='fighting'&&frames++<7000)d.step(1/60);
 assert.equal(d.phase,'finished');assert.ok(d.time<=100.1);assert.ok(d.fighters.every(f=>f.hp>=0&&f.stamina>=0&&f.stamina<=100));assert.ok(d.fighters.reduce((s,f)=>s+f.hits,0)>0);assert.ok(d.fighters.every(f=>f.x>=270&&f.x<=1330));wins[d.winner]++;maxTime=Math.max(maxTime,d.time);
}
assert.ok(wins[0]>0&&wins[1]>0,'Both fighters must have a route to victory');
const a=new Duel(123),b=new Duel(123);a.start();b.start();for(let i=0;i<6000;i++){a.step(1/60);b.step(1/60);}assert.deepEqual(a.fighters,b.fighters);
const s=new Duel();s.start();assert.ok(s.surrender());assert.equal(s.winner,1);assert.equal(s.reason,'surrender');assert.equal(s.surrender(),false);
console.log(JSON.stringify({passed:true,duels:60,wins,maxDuration:maxTime,checks:['finish','orders','pause','speed','surrender','bounds','seed replay']}));
