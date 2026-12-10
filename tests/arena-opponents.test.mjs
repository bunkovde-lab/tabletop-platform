import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {School,CONTRACTS} from '../dist/school.js';
import {Duel} from '../dist/folmer-combat.js';
import {ARENAS,BATTLE_SITES,battleSite} from '../dist/journey.js';
import {JOBS} from '../dist/expedition-data.js';
import {roadOpponent} from '../dist/arena-opponents.js';
import {classicEquipment} from '../dist/classic-loadout.js';

const school=new School();
school.state.gold=10000;
school.state.fame=90;
const regular=CONTRACTS.filter(contract=>contract.description&&contract.id!=='practice');
const names=new Set();
let variants=0;
const faces=new Set();
const manifest=JSON.parse(readFileSync(new URL('../dist/assets/packs/arena-wardrobe/manifest.json',import.meta.url)));
for(const [index,venue] of ARENAS.entries()){
 if(index)school.travel(venue.id);
 const before=school.export();
 const offers=regular.map(({id})=>school.offer(id));
 assert.equal(new Set(offers.map(offer=>offer.opponent.id)).size,offers.length);
 for(const offer of offers){
  const {profile,opponent,enemyGear,enemyFame,enemyPlan}=offer;
  assert.equal(offer.arenaId,venue.id);
  assert.equal(profile.hp,profile.maxHp);
  assert.ok(manifest.mutationResources.some(part=>part.id===profile.headVariant));
  assert.ok(enemyFame>0&&enemyPlan&&enemyGear[0].slot==='weapon');
  assert.ok(classicEquipment(profile).weapon_r.id);
  assert.equal(profile.schoolName,offer.rivalSchool);
  assert.ok(!names.has(opponent.name));
  names.add(opponent.name);
  faces.add(profile.headVariant);
  assert.deepEqual(offer,school.offer(offer.id));
 }
 const [duel,,challenge,champion]=offers;
 assert.ok(champion.profile.maxHp>challenge.profile.maxHp&&challenge.profile.maxHp>duel.profile.maxHp);
 assert.ok(champion.enemyFame>challenge.enemyFame&&challenge.enemyFame>duel.enemyFame);
 assert.ok(champion.enemyGear.length>duel.enemyGear.length);
 assert.equal(champion.profile.boss,'lion');
 assert.equal(school.offer('practice').arenaId,'aurelia');
 assert.deepEqual(school.export(),before);
 let previous=offers[0].opponent.id;
 for(let day=0;day<5;day++){
  school.nextDay();
  const next=regular.map(({id})=>school.offer(id));
  assert.notEqual(previous,next[0].opponent.id,'Daily card rerolls among the local roster');
  assert.equal(new Set(next.map(offer=>offer.opponent.id)).size,next.length);
  previous=next[0].opponent.id;
  variants+=next.length;
 }
}
assert.ok(faces.size>=5);
const junior=new School();
const famous=new School();
famous.state.fame=420;
assert.ok(famous.offer('challenge').profile.damageScale>junior.offer('challenge').profile.damageScale);
assert.ok(famous.offer('challenge').profile.maxHp>junior.offer('challenge').profile.maxHp);
assert.notEqual(famous.offer('challenge').profile.visualEquipment.weapon.quality,junior.offer('challenge').profile.visualEquipment.weapon.quality);
assert.equal(famous.offer('practice').profile.maxHp,junior.offer('practice').profile.maxHp);

const pending=school.begin('g1','duel');
const duel=new Duel(pending.seed,pending.profiles);
duel.start();
for(let n=0;n<240;n++)duel.step(1/60);
school.state.pendingBattle.checkpoint=duel.snapshot();
const loaded=new School(school.export());
assert.deepEqual(loaded.state.pendingBattle.terms,pending.terms);
const back=Duel.restore(loaded.state.pendingBattle.checkpoint);
for(let n=0;n<240;n++){duel.step(1/60);back.step(1/60);}
assert.deepEqual(back.snapshot(),duel.snapshot());

const road=JOBS.filter(job=>job.kind==='duel');
assert.equal(new Set(road.map(job=>roadOpponent(school,job).opponent.name)).size,road.length);
const art=new Set();
for(const site of BATTLE_SITES){
 assert.equal(battleSite(site.id),site);
 const file=readFileSync(new URL('../dist/assets/'+site.image,import.meta.url));
 assert.equal(file.toString('ascii',0,4),'RIFF');
 art.add(createHash('sha256').update(file).digest('hex'));
}
assert.equal(art.size,6);
console.log(`Arena opponents: ${variants} rotating offers, 8 named road fighters, fame and gear tiers, frozen checkpoint, 6 unique battle backgrounds PASS`);

const pass=new School();
pass.state.fame=60;
pass.arriveWorld('vesper');
const torv=pass.offer('champion');
assert.equal(torv.profile.arenaTactics.style,'guard');
assert.deepEqual(torv.profile.enragedTactics,{style:'attack',pace:'normal',target:'body'});
const final=pass.begin('g1','champion');
assert.deepEqual(final.profiles[1].enragedTactics,torv.profile.enragedTactics);
const resumed=new School(pass.export());
assert.deepEqual(resumed.state.pendingBattle.profiles[1].enragedTactics,torv.profile.enragedTactics);
