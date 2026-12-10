import assert from 'node:assert/strict';
import {Duel} from '../dist/folmer-combat.js';
import {chooseTechnique} from "../dist/combat-techniques.js";
import {matchupStrike} from "../dist/combat-matchups.js";
import {School} from '../dist/school.js';
import {applyBattleWear} from '../dist/battle-consequences.js';

const school=new School();
school.state.fame=40;
const fighter=school.fighter('g1');
fighter.level=10;
fighter.stats.endurance=12;
for(const perk of ['wall-base','wall-turn','wall-hold'])school.learnTalent(fighter.id,perk);
const shield=school.buy('tower');
school.equip(fighter.id,'offhand',shield.id);
const heavy=school.profile(fighter);
const light=school.profile(school.fighter('g2'));

const bash=new Duel(10,[heavy,light]);
bash.fighters[0].attackIndex=3;
bash.beginAttack(bash.fighters[0],200);
assert.equal(bash.fighters[0].technique,'shield_bash');
assert.equal(bash.fighters[0].stamina,88);
bash.rng.next=()=>.56;
bash.resolve(0,true);
assert.equal(bash.fighters[1].stun,.8);
assert.equal(bash.fighters[1].attack,0);
assert.deepEqual(Duel.restore(bash.snapshot()).snapshot(),bash.snapshot());
bash.beginAttack(bash.fighters[0],200);
assert.equal(bash.fighters[0].technique,null);

const mace=school.buy('guard-mace');
school.equip(fighter.id,'weapon',mace.id);
fighter.talents.push('edge-close');
const breaker=new Duel(5,[school.profile(fighter),heavy]);
breaker.fighters[0].attackIndex=2;
breaker.beginAttack(breaker.fighters[0],200);
assert.equal(breaker.fighters[0].technique,'mace_crush');
breaker.rng.next=()=>0;
for(let n=0;n<3;n++)breaker.resolve(0,true);
assert.equal(breaker.fighters[1].shieldIntegrity,0);
assert.equal(breaker.fighters[1].shieldDamage,100);
assert.ok(breaker.drain().some(e=>e.type==='shieldDamage'&&e.broken));
applyBattleWear(school,fighter,breaker.fighters[1],{fought:true,danger:1,workshop:1,policy:0,localized:true});
assert.equal(shield.condition,0);

const spear=new Duel(28,[{...light,talents:['edge-close']},heavy]);
spear.fighters[0].attackIndex=3;
spear.beginAttack(spear.fighters[0],275);
assert.equal(spear.fighters[0].technique,'spear_drive');
const victim=spear.fighters[1];
victim.zones.legs=2;
victim.stamina=24;
victim.x=1300;
spear.rng.next=()=>.54;
spear.resolve(0,true);
assert.ok(victim.trip>0);
assert.ok(victim.pushVelocity>0);
assert.equal(victim.attack,0);
const restored=Duel.restore(spear.snapshot());
assert.deepEqual(restored.snapshot(),spear.snapshot());
restored.start();
restored.step(.1);
assert.ok(restored.fighters[1].x>1300&&restored.fighters[1].x<=1330);
assert.ok(restored.fighters[1].trip<victim.trip);
console.log('Techniques: skill unlock, stun interruption, shield break and wear, shove, knockdown and checkpoint PASS');

const brokenStart=new Duel(72,[{...heavy,visualEquipment:{offhand:{condition:0}}},light]);
assert.equal(brokenStart.fighters[0].shieldIntegrity,0);
assert.equal(chooseTechnique(brokenStart.fighters[0],200),null);
assert.equal(Duel.restore(brokenStart.snapshot()).fighters[0].shieldIntegrity,0);

const matchDuel=new Duel(5,[{...heavy,visualEquipment:{weapon:{style:'mace'}}},heavy]);
const [striker,defender]=matchDuel.fighters;
const guard={style:'guard',pace:'slow'}, charge={style:'attack',pace:'fast'};
const shieldPressure=matchupStrike(striker,defender,'arms',charge,guard,200,null);
assert.ok(shieldPressure.block<0&&shieldPressure.blockedCost>0&&shieldPressure.armorPiercing>0);
defender.shieldIntegrity=0;
assert.equal(matchupStrike(striker,defender,'arms',charge,guard,200,null).blockedCost,0);
const spearFighter=new Duel(9,[light,heavy]).fighters[0];
assert.ok(matchupStrike(spearFighter,striker,'legs',guard,charge,240,null).damage>
  matchupStrike(spearFighter,striker,'legs',guard,charge,195,null).damage);
assert.ok(matchupStrike(defender,spearFighter,'body',charge,guard,210,null).damage>
  matchupStrike(defender,spearFighter,'body',charge,guard,275,null).damage);

const old=new Duel(9).snapshot();
old.folmer.version=1;
assert.equal(Duel.restore(old).folmer.version,1);

const closeSpear=new Duel(83,[{...light,talents:['edge-close']},heavy]);
closeSpear.fighters[0].attackIndex=3;
closeSpear.beginAttack(closeSpear.fighters[0],210);
assert.equal(closeSpear.fighters[0].technique,null,'A close spear keeps the selected body target');
closeSpear.setTactic('target','legs');
closeSpear.beginAttack(closeSpear.fighters[0],210);
assert.equal(closeSpear.fighters[0].technique,'spear_drive');

const spearman={...light,talents:['edge-close']};
const ordinary=new Duel(72,[spearman,heavy]);
const thrust=new Duel(72,[spearman,heavy]);
const v2=new Duel(72,[spearman,heavy]);
v2.folmer.version=2;
for(const d of [ordinary,thrust,v2]){
 d.fighters[0].attackIndex=d===ordinary?2:3;
 d.beginAttack(d.fighters[0],260);
 d.drain();
 d.rng.next=()=>.54;
 d.resolve(0,true);
}
assert.equal(thrust.fighters[0].technique,'spear_drive');
assert.equal(thrust.fighters[0].stamina,ordinary.fighters[0].stamina);
assert.equal(thrust.fighters[1].hp,ordinary.fighters[1].hp);
assert.ok(thrust.fighters[1].zones.body>0&&thrust.fighters[1].zones.legs===0);
assert.ok(thrust.fighters[1].pushVelocity>0);
assert.ok(v2.fighters[1].zones.legs>0&&v2.fighters[1].zones.body===0);
assert.ok(v2.fighters[0].stamina<thrust.fighters[0].stamina);

const counterDrive=new Duel(91,[spearman,{...heavy,visualEquipment:{weapon:{style:'mace'}}}]);
counterDrive.setTactic('style','guard');
counterDrive.fighters[0].attackIndex=3;
counterDrive.beginAttack(counterDrive.fighters[0],210);
assert.equal(counterDrive.fighters[0].technique,'spear_drive');
assert.equal(Duel.restore(counterDrive.snapshot()).folmer.version,3);
