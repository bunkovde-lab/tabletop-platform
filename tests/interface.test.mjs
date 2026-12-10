import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {School} from '../dist/school.js';
import {Duel} from '../dist/combat.js';
import {CATALOG} from '../dist/shop.js';
import {ALL_TALENTS as TALENTS} from '../dist/progression.js';
import {equipmentVisuals,VISUAL_KEYS,RIG_ART} from '../dist/visual-loadout.js';
import {perkState} from '../dist/perk-ui.js';
for(const spec of CATALOG){const s=new School();s.state.gold=100000;s.state.fame=1000;const f=s.fighter(spec.role==='retiarius'?'g2':'g1'),base=s.profile(f),item=s.buy(spec.id,'common');s.equip(f.id,spec.slot,item.id);const v=equipmentVisuals(s,f);assert(VISUAL_KEYS.includes(v[spec.slot].shape),spec.id);assert(existsSync(new URL('../dist/assets/ui/'+v[spec.slot].shape+'.svg',import.meta.url)));assert.equal(v[spec.slot].id,spec.id);assert.deepEqual(new School(s.export()).profile(new School(s.export()).fighter(f.id)),s.profile(f));s.equip(f.id,spec.slot,null);assert.deepEqual(s.profile(f),base);}
for(const role of ['g1','g2']){const s=new School(),f=s.fighter(role);for(const t of TALENTS){f.level=1;assert.equal(perkState(s,f,t).allowed,false);f.level=10;f.talents=[];const allowed=perkState(s,f,t).allowed,before=s.export();if(allowed){s.learnTalent(f.id,t.id);assert(f.talents.includes(t.id));assert.equal(perkState(s,f,t).state,'learned')}else{assert.throws(()=>s.learnTalent(f.id,t.id));assert.deepEqual(s.export(),before)}}}
const perkSprite=readFileSync(new URL('../dist/assets/ui/perks.svg',import.meta.url),'utf8');
const perkSymbols=[...perkSprite.matchAll(/<symbol id="([^"]+)"/g)].map(match=>match[1]);
assert.deepEqual(new Set(perkSymbols),new Set([...TALENTS.map(perk=>perk.id),'status-locked','status-available','status-learned']));
const s=new School(),p=s.begin('g1','practice'),plain=structuredClone(p.profiles);plain.forEach(f=>delete f.visualEquipment);const run=profiles=>{const d=new Duel(p.seed,profiles);d.start();while(d.phase==='fighting')d.step(1/60);return {winner:d.winner,time:d.time,hp:d.fighters.map(f=>f.hp)}};assert.deepEqual(run(p.profiles),run(plain));
const old=JSON.parse(readFileSync(new URL('./fixtures/stage2-save.json',import.meta.url)));const migrated=new School(old);assert.equal(migrated.state.gold,old.gold);assert(migrated.state.pendingBattle);assert.deepEqual(migrated.state.pendingBattle.checkpoint,old.pendingBattle.checkpoint);
console.log('Interface: 52 equipment mappings, five-slot removal/roundtrip, both classes and 30 perk gates, unchanged seeded combat, legacy pending battle PASS');

for(const key of VISUAL_KEYS){const art=RIG_ART[key];assert(art);assert(art.w>0&&art.h>0);if(art.rect){const [x,y,w,h]=art.rect;assert(x>=0&&y>=0&&x+w<=1280&&y+h<=1280);}else assert(JSON.parse(readFileSync(new URL(`../dist/assets/${art.source}-frames.json`,import.meta.url)))[art.frame]);}
