import {itemSpec, SLOTS} from './shop.js?v=expedition1';

const ROSTERS = {
  aurelia: [
    ['ardt','Ардт «Уголь»','vale','murmillo','guard'],
    ['vesna','Весна «Медная»','runa','retiarius','attack'],
    ['enod','Энод «Клёпаный»','merek','murmillo','attack'],
    ['lenir','Ленир «Зола»','soren','retiarius','balance'],
    ['tessa','Тесса «Клятва»','liv','murmillo','guard'],
    ['nerys','Нэйрис «Пламенная»','nara','murmillo','balance'],
  ],
  lyssa: [
    ['sella','Сэлла «Морская соль»','nara','retiarius','guard'],
    ['marel','Марэль «Гребень»','liv','murmillo','balance'],
    ['dovan','Дован «Двойной крюк»','soren','retiarius','attack'],
    ['kaira','Кайра «Парус»','runa','retiarius','balance'],
    ['orkan','Оркан «Отлив»','merek','murmillo','guard'],
    ['valarn','Валарн «Лом воды»','vale','retiarius','attack'],
  ],
  vesper: [
    ['harda','Харда «Камнелом»','liv','murmillo','attack'],
    ['norr','Норр «Иней»','merek','murmillo','guard'],
    ['vela','Вела «Круча»','nara','retiarius','balance'],
    ['tirven','Тирвен «Чёрная рука»','vale','murmillo','balance'],
    ['reina','Рейна «Северный ветер»','runa','murmillo','guard'],
    ['strom','Стром «Ледоруб»','soren','retiarius','attack'],
  ],
};

const VENUES = {
  aurelia: {
    murmillo: [['militia-blade','buckler'],['duelist-sica','duel-plate'],['foundry-falx','red-standard'],['sword-2','red-standard']],
    retiarius: [['reed-spear'],['boar-spear','hook-river'],['ash-pike','hook-chain'],['ash-pike','hook-chain']],
    armor: ['leather','quilted-vest','red-lamellar','cuirass'],
    helmet: ['helmet-open','ash-mask'],
    legs: ['runner-wraps','arena-greaves'],
  },
  lyssa: {
    murmillo: [['militia-blade','buckler'],['coast-sabre','coast-oval'],['coast-sabre','duel-plate'],['coast-sabre','coast-oval']],
    retiarius: [['reed-spear'],['fork-tide','hook-river'],['fork-tide','hook-tide'],['trident-2','hook-tide']],
    armor: ['quilted-vest','runners-coat','salt-coat','salt-coat'],
    helmet: ['watch-cap','watch-cap'],
    legs: ['runner-wraps','march-boots'],
  },
  vesper: {
    murmillo: [['militia-blade','buckler'],['watch-sword','shield-1'],['watch-sword','rampart'],['foundry-falx','rampart']],
    retiarius: [['reed-spear'],['trident-long','hook-river'],['trident-long','hook-chain'],['trident-2','hook-chain']],
    armor: ['leather','armor-1','black-mail','black-mail'],
    helmet: ['watch-cap','watch-cap'],
    legs: ['greaves-leather','black-greaves'],
  },
};

const MODES = {
  practice: {rank:0,index:0},
  duel: {rank:1,index:1},
  show: {rank:1,index:2},
  challenge: {rank:2,index:3},
  champion: {rank:3,index:4},
};
const DIFFICULTIES = ['Учебный','Обычный','Трудный','Титульный'];
const QUALITY = ['rough','common','fine','master','named'];
const QUALITY_RENOWN = [Infinity,46,86,110];
const TACTICS = {
  guard:{name:'Выжидает и блокирует', style:'guard', pace:'slow', target:'arms', strength:0, technique:2, endurance:1, agility:-1},
  balance:{name:'Держит дистанцию', style:'balance', pace:'normal', target:'legs', strength:0, technique:1, endurance:0, agility:1},
  attack:{name:'Давит быстрыми сериями', style:'attack', pace:'fast', target:'body', strength:1, technique:0, endurance:-1, agility:2},
};
const CHAMPIONS = {
  aurelia:['rhegan','Рейган «Кузнечный молот»','merek','murmillo','attack'],
  lyssa:['mora','Мора «Голос Прилива»','nara','retiarius','attack'],
  vesper:['torv','Торв «Глухая башня»','soren','murmillo','guard'],
};
const ROAD_FIGHTERS = {
  'guild-blade':['ravel','Равель, клинок палаты','vale','murmillo','guard','aurelia'],
  mill:['milla','Милла «Жернов»','liv','retiarius','balance','aurelia'],
  'ferry-oath':['brina','Брина «Трос»','runa','retiarius','attack','lyssa'],
  'iron-witness':['garn','Гарн, десятник Перевала','merek','murmillo','guard','vesper'],
  'beacon-keeper':['omern','Омерн «Смотритель»','soren','retiarius','balance','lyssa'],
  'ford-debt':['arda','Арда «Медный долг»','nara','murmillo','attack','aurelia'],
  'old-debt':['tarel','Тарэль «Солёная сталь»','vale','murmillo','attack','lyssa'],
  'council-seal':['ormia','О́рмия Четырёх Печатей','liv','murmillo','guard','vesper'],
};

function createOpponent(school, fighter, region, rank, renown, id, health) {
  const [,name,face,role,tactic] = fighter;
  const {name:plan,style,pace,target,...bias} = TACTICS[tactic];
  const localRank = region === 'aurelia' ? 0 : region === 'lyssa' ? 1 : 2;
  const profileRank = rank === 0 ? 0 : Math.min(2,Math.floor(renown/60));
  const level = Math.min(8,1+rank+profileRank);
  const physique = 4+rank+profileRank+(role==='murmillo'&&rank!==0?1:0);
  const stats = Object.fromEntries(Object.entries(bias).map(([key,offset])=>[key,Math.min(14,Math.max(3,physique+offset))]));
  const opponent = school.makeFighter(id,name,role,'head1',stats,level);
  opponent.headVariant = 'face_'+face;
  const venue = VENUES[region];
  const [weapon,offhand] = venue[role][rank];
  const kit = [
    weapon,offhand,rank>0?venue.armor[rank]:null,
    rank>=2?region==='vesper'&&rank===3&&role==='murmillo'?'fortress-helm':venue.helmet[rank-2]:null,
    rank>=2?venue.legs[rank-2]:null,
  ];
  const quality = QUALITY[Math.min(4,rank+(renown>=QUALITY_RENOWN[rank]?1:0))];
  const gear = Object.fromEntries(Object.keys(SLOTS).map((slot,index)=>[slot,kit[index]?itemSpec({
    catalogId:kit[index],quality,condition:Math.min(100,76+rank*7+localRank*4),
  }):null]));
  const profile = school.profile(opponent,gear);
  if (health !== undefined) profile.maxHp = health;
  profile.hp = profile.maxHp;
  Object.assign(profile,{arenaTactics:{style,pace,target},renown});
  opponent.visualEquipment = profile.visualEquipment;
  return {opponent,profile,enemyFame:renown,enemyPlan:plan,difficulty:DIFFICULTIES[rank],
    enemyGear:Object.values(gear).filter(Boolean).map(item=>({name:item.name,quality:item.qualityName,slot:item.slot}))};
}

export function arenaOpponent(school, arenaId, contract) {
  const {rank,index} = MODES[contract.id];
  const {day,fame} = school.state;
  const roster = ROSTERS[arenaId];
  const fighter = contract.id==='champion' ? CHAMPIONS[arenaId] : roster[(day-1+index)%roster.length];
  const renown = rank===0 ? (day%4) : 5+rank*19+(arenaId==='vesper'?18:arenaId==='lyssa'?8:0)+Math.min(rank===1?25:55,Math.floor(fame/3));
  const result = createOpponent(school,fighter,arenaId,rank,renown,'arena-'+fighter[0]);
  result.profile.damageScale *= contract.scale;
  result.profile.maxHp = Math.round(result.profile.maxHp*(.85+contract.scale*.15));
  if (contract.id==='champion') {
    result.profile.boss='lion';
    if (arenaId==='vesper') {
      // The tower shield and guard already make Torv the hardest target to hit.
      // Avoid stacking their full effective health with title-level burst damage.
      result.profile.maxHp=Math.round(result.profile.maxHp*.84);
      result.profile.damageScale*=.68;
      result.profile.blockBonus=Math.min(.21,result.profile.blockBonus);
    }
  }
  result.profile.hp = result.profile.maxHp;
  return result;
}

export function cupOpponent(school, round, index) {
  const faces = ['vale','soren','merek'];
  const plans = ['guard','balance','attack'];
  const result = createOpponent(school,
    ['cup',round.rival,faces[index],round.role,plans[index]],
    'aurelia',index,[18,45,90][index],'cup-opponent',round.health);
  result.profile.damageScale *= round.scale;
  if(index===2) result.profile.boss='lion';
  return result;
}

export function roadOpponent(school, job) {
  const fighter = ROAD_FIGHTERS[job.id];
  const renown = 6+job.rank*15+job.fame;
  return createOpponent(school,fighter,fighter[5],job.rank-1,renown,'expedition-'+job.id);
}
