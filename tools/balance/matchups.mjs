import assert from 'node:assert/strict';
import {School} from '../../dist/school.js';
import {Duel} from '../../dist/folmer-combat.js';

const builds = {
  sword: {role:'murmillo',origin:'runner',stats:['agility','technique','breath'],
    gear:[['militia-blade','buckler','quilted-vest'],['duelist-sica','duel-plate','runners-coat','helmet-open'],['watch-sword','duel-plate','runners-coat','helmet-open','march-boots']],
    perks:['edge-read','power','edge-tempo','edge-close','swordmaster','breath-reset','breathing','breath-pace']},
  shield: {role:'murmillo',origin:'soldier',stats:['endurance','technique','will'],
    gear:[['sword-1','shield-1','quilted-vest'],['sword-1','red-standard','red-lamellar','helmet-open'],['watch-sword','rampart','black-mail','fortress-helm','black-greaves']],
    perks:['wall-base','defender','wall-turn','wall-hold','vigilant','colossus','brawny','forged']},
  mace: {role:'murmillo',origin:'pit',stats:['strength','technique','endurance'],
    gear:[['guard-mace','buckler','quilted-vest'],['guard-mace','duel-plate','cuirass','helmet-open'],['guard-mace','duel-plate','cuirass','ash-mask','arena-greaves']],
    perks:['edge-read','power','edge-tempo','edge-close','defender','duelist','breath-reset','breathing']},
  spear: {role:'retiarius',origin:'fisher',stats:['technique','agility','breath'],
    gear:[['reed-spear','hook-river','quilted-vest'],['trident-long','hook-river','runners-coat','helmet-open'],['ash-pike','hook-tide','runners-coat','watch-cap','march-boots']],
    perks:['edge-read','breath-reset','edge-tempo','edge-close','netmaster','breathing','duelist','nimble']},
};
const tiers=[{level:3,fame:15,quality:'common'},{level:6,fame:30,quality:'fine'},{level:10,fame:60,quality:'master'}];
const tactics={
  standard:{target:'body',style:'balance',pace:'normal'},
  pressure:{target:'body',style:'attack',pace:'slow'},
  charge:{target:'body',style:'attack',pace:'fast'},
  cover:{target:'body',style:'guard',pace:'slow'},
  control:{target:'arms',style:'balance',pace:'slow'},
  range:{target:'legs',style:'guard',pace:'normal'},
  punish:{target:'head',style:'attack',pace:'normal'},
};
const defenders={sword:tactics.charge,shield:tactics.cover,mace:tactics.pressure,spear:tactics.range};
const slots=['weapon','offhand','armor','helmet','legs'];

function prepare(name,tier) {
  const build=builds[name];
  const {level,fame,quality}=tiers[tier];
  const school=School.foundCompany({name,role:build.role,origin:build.origin});
  school.state.gold=20000;
  school.state.fame=fame;
  const fighter=school.fighter('g1');
  while(fighter.level<level) {
    school.addXp(fighter,school.xpGoal(fighter)-fighter.xp);
    school.applyGrowth(fighter.id,build.stats);
  }
  for(const perk of build.perks.slice(0,level-1))school.learnTalent(fighter.id,perk);
  for(const [index,item] of build.gear[tier].entries())school.equip(fighter.id,slots[index],school.buy(item,quality).id);
  fighter.hp=school.maxHp(fighter);
  return {school,fighter,profile:school.profile(fighter)};
}

const count=Number(process.argv[2]||6);
assert.ok(Number.isInteger(count)&&count>0);
const prepared=tiers.map((_,tier)=>Object.fromEntries(Object.keys(builds).map(name=>[name,prepare(name,tier)])));
let total=0;
function series(ours,opponent,tactic,seedOffset=0,disableTechnique=false) {
  let wins=0,time=0,judges=0,margin=0;
  for(let i=0;i<count;i++) {
    const duel=new Duel(20911+seedOffset+i*40507,[ours,opponent]);
    for(const [key,value] of Object.entries(tactic))duel.setTactic(key,value);
    if(disableTechnique)duel.fighters[0].techniqueCooldown=101;
    duel.start();
    while(duel.phase==='fighting'){duel.step(1/60);duel.drain();}
    assert.ok(duel.time<=100.1);
    wins+=Number(duel.winner===0);
    time+=duel.time;
    judges+=Number(duel.reason==='judges');
    margin+=duel.fighters[0].hp/duel.fighters[0].maxHp-duel.fighters[1].hp/duel.fighters[1].maxHp;
    total++;
  }
  return {n:count,wins,seconds:+(time/count).toFixed(1),judges,margin:+(margin/count).toFixed(3)};
}

if(process.argv.includes('--finals')) {
  const seedOffset=Number(process.argv[4]||0);
  const finals=[];
  for(const tier of [1,2])for(const [ours,{school,profile}] of Object.entries(prepared[tier])){
    school.arriveWorld('vesper');
    school.state.fame=60;
    const offer=school.offer('champion');
    const profiles=school.arenaProfiles([profile,offer.profile],offer.arenaId);
    for(const style of ['standard','pressure','cover','control'])
      finals.push({level:tiers[tier].level,ours,style,...series(...profiles,tactics[style],seedOffset)});
  }
  const {school,fighter,profile}=prepared[1].spear;
  const rival={...prepared[1].mace.profile,id:'enemy',arenaTactics:defenders.mace};
  const experience=[];
  for(const [label,talents] of [['learned',fighter.talents],['noDrive',fighter.talents.filter(id=>id!=='edge-close')],['unspent',[]]]){
    const p=school.profile({...fighter,talents});
    experience.push({label,...series({...p,hp:p.maxHp},rival,tactics.cover,seedOffset)});
  }
  experience.push({label:'samePerksNoTechnique',...series(profile,rival,tactics.cover,seedOffset,true)});
  console.log(JSON.stringify({total,finals,experience}));
  process.exit(0);
}

if(process.argv.includes('--verify')) {
  const checks=[
    ['mace','shield','control','standard'],
    ['spear','mace','cover','pressure'],
    ['spear','sword','cover','pressure'],
    ['sword','spear','pressure','range'],
    ['shield','shield','control','pressure'],
  ];
  const confirm=[];
  for(const [ours,enemy,preferred,alternative] of checks) {
    for(const [tier,roster] of prepared.entries()) {
      const rival={...roster[enemy].profile,id:'enemy',arenaTactics:defenders[enemy]};
      for(const style of [preferred,alternative])
        confirm.push({tier:tiers[tier].level,ours,enemy,style,
          ...series(roster[ours].profile,rival,tactics[style],53897)});
    }
  }
  const experience=[];
  for(const ours of ['mace','spear','shield']) {
    const enemy=ours==='shield'?'sword':ours==='mace'?'shield':'mace';
    const style=ours==='mace'?'control':'cover';
    const {school,fighter,profile}=prepared[1][ours];
    const rival={...prepared[1][enemy].profile,id:'enemy',arenaTactics:defenders[enemy]};
    const without=school.profile({...fighter,talents:[]});
    for(const [label,p] of [['learned',profile],['unspent',without]])
      experience.push({ours,enemy,label,...series({...p,hp:p.maxHp},rival,tactics[style],53897)});
  }
  const reverse=[];
  for(const [a,b] of [[0,1],[1,0],[1,2],[2,1]]) {
    for(const ours of Object.keys(builds))for(const enemy of Object.keys(builds)) {
      const rival={...prepared[b][enemy].profile,id:'enemy',arenaTactics:defenders[enemy]};
      reverse.push({ours,enemy,level:tiers[a].level,enemyLevel:tiers[b].level,
        ...series(prepared[a][ours].profile,rival,tactics.standard,53897)});
    }
  }
  console.log(JSON.stringify({total,confirm,experience,reverse}));
  process.exit(0);
}

const matched=[];
for(const [tier,roster] of prepared.entries()) {
  for(const [ours,{profile}] of Object.entries(roster))for(const [enemy,target] of Object.entries(roster)) {
    for(const [style,tactic] of Object.entries(tactics))matched.push({tier:tiers[tier].level,ours,enemy,style,
      ...series(profile,{...target.profile,id:'enemy',arenaTactics:defenders[enemy]},tactic)});
  }
}
const cross=[];
for(const tier of [0,1])for(const [ours,{profile}] of Object.entries(prepared[tier+1])) {
  for(const [enemy,target] of Object.entries(prepared[tier]))for(const [style,tactic] of Object.entries(tactics))
    cross.push({tier:tiers[tier+1].level,enemyLevel:tiers[tier].level,ours,enemy,style,
      ...series(profile,{...target.profile,id:'enemy',arenaTactics:defenders[enemy]},tactic)});
}
const arenas=[];
for(const [tier,roster] of prepared.entries())for(const [ours,{school,profile}] of Object.entries(roster)){
  for(const arena of ['aurelia','lyssa','vesper'])for(const day of [1,3,5]){
    school.arriveWorld(arena);
    school.state.day=day;
    const contract=['duel','challenge','champion'][tier];
    const offer=school.offer(contract);
    const profiles=school.arenaProfiles([profile,offer.profile],offer.arenaId);
    for(const [style,tactic] of Object.entries(tactics))arenas.push({tier:tiers[tier].level,ours,arena,day,contract,enemy:offer.opponent.name,style,
      ...series(...profiles,tactic,day*10007)});
  }
}
console.log(JSON.stringify({total,matched,cross,arenas}));
