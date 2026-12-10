export const ARENAS=[
 {id:'aurelia',composition:{x:.5,y:.62},name:'Пепельный двор',tag:'ДОМАШНЯЯ АРЕНА',asset:'arena',image:'arenas/ash-courtyard.webp',town:'Рельм',ground:.69,fame:0,fare:0,purse:1,glory:1,xp:1,enemyDamage:1,enemyHealth:1,net:0,regen:0,condition:'Знакомый песок',rule:'Без дополнительных эффектов. Учебный круг и Кубок Пепла всегда проходят здесь.',brief:'Тёплый камень, знакомые лица и первые победы. Убежище может вернуться сюда без платы за дорогу.',medalGold:100,medalFame:3},
 {id:'lyssa',composition:{x:.48,y:.65},name:'Соляной причал',tag:'МОРСКИЕ ГАСТРОЛИ',asset:'arena-lyssa',image:'arenas/salt-wharf.webp',town:'Старый Перевоз',ground:.69,fame:10,fare:40,purse:1.2,glory:1.1,xp:1,enemyDamage:1.05,enemyHealth:1.05,net:.8,regen:0,condition:'Вязкий прибрежный песок',rule:'Приёмы сковывания обоих бойцов держат на 0,8 сек. дольше. Соперники: +5% урона и здоровья.',brief:'Корабли, навесы цвета моря и шумные торговцы на трибунах. Копейщики особенно опасны на влажном песке.',medalGold:180,medalFame:5},
 {id:'vesper',composition:{x:.52,y:.62},name:'Чёрный перевал',tag:'ВЕЧЕРНИЕ ИГРЫ',asset:'arena-vesper',image:'arenas/black-pass.webp',town:'Северные высоты',ground:.69,fame:35,fare:70,purse:1.45,glory:1.3,xp:1.15,enemyDamage:1.18,enemyHealth:1.12,net:0,regen:1,condition:'Прохлада высокогорья',rule:'Оба бойца восстанавливают на 1 ед. сил в секунду больше. Соперники: +18% урона и +12% здоровья.',brief:'Факелы, горные хребты и искушённая публика. Здесь платят щедро, но требуют подготовленных бойцов.',medalGold:250,medalFame:8}
];
// Locations used by expedition duels. Their results stay outside league scoring.
export const ROAD_SITES = [
 {id:'kard',name:'Мельничный двор Карда',asset:'ring-kard',image:'arenas/kard-mill.webp',ground:.69,condition:'Площадка у мельницы'},
 {id:'ford',name:'Медный брод',asset:'ring-ford',image:'arenas/copper-ford.webp',ground:.69,condition:'Утоптанный гравий у переправы'},
 {id:'beacon',name:'Маяк Трёх Огней',asset:'ring-beacon',image:'arenas/three-flames.webp',ground:.69,condition:'Каменная площадка на берегу'},
];
export const BATTLE_SITES=[...ARENAS,...ROAD_SITES];
export function battleSite(id) {
 return BATTLE_SITES.find(site=>site.id===id)||ARENAS[0];
}
const copy=x=>JSON.parse(JSON.stringify(x));
const check=(ok,message)=>{if(!ok)throw new Error(message);};
export const newCircuit=()=>({location:'aurelia',visited:['aurelia'],records:Object.fromEntries(ARENAS.map(a=>[a.id,{wins:0,bouts:0,medal:false}]))});
export function validateCircuit(s){const c=s.circuit;check(c&&ARENAS.some(a=>a.id===c.location)&&Array.isArray(c.visited)&&c.visited.includes(c.location)&&c.visited.includes('aurelia')&&new Set(c.visited).size===c.visited.length&&c.visited.every(id=>ARENAS.some(a=>a.id===id))&&c.records,'Неверные арены убежища.');for(const a of ARENAS){const r=c.records[a.id];check(r&&Number.isInteger(r.wins)&&r.wins>=0&&Number.isInteger(r.bouts)&&r.bouts>=r.wins&&typeof r.medal==='boolean'&&(!r.medal||r.wins>=3),'Неверная история арены.');}}
export const JourneyMethods={
 currentArena(){return ARENAS.find(a=>a.id===this.state.circuit.location);},
 travel(id){this.assertIdle();const arena=ARENAS.find(a=>a.id===id);check(arena,'Арена не найдена.');check(id!==this.state.circuit.location,'Убежище уже выступает здесь.');check(this.state.fame>=arena.fame,`Для приглашения нужно ${arena.fame} славы.`);check(!arena.fare||this.state.gold>=arena.fare+this.upkeep(),'Нужны деньги на дорогу и содержание за день пути.');this.spend(arena.fare,'travel');const report=this.nextDay();this.arriveWorld(id);this.log(`Гастроли: ${arena.name}. Дорога −${arena.fare} ден., прошёл один день.`);return {arena,report,fare:arena.fare,day:this.state.day};},
 arenaOffer(offer){const arena=['practice','cup'].includes(offer.id)?ARENAS[0]:this.currentArena();const o=copy(offer);o.arenaId=arena.id;o.siteId=arena.id;o.arenaName=arena.name;o.arenaCondition=arena.condition;o.appearance=Math.floor(o.appearance*arena.purse);o.prize=Math.floor(o.prize*arena.purse);o.fame=Math.floor(o.fame*arena.glory);o.xp=Math.floor(o.xp*arena.xp);if(arena.id!=='aurelia'){o.profile.damageScale*=arena.enemyDamage;o.profile.maxHp=Math.round(o.profile.maxHp*arena.enemyHealth);o.profile.hp=o.profile.maxHp;}return o;},
 arenaProfiles(profiles,arenaId){const arena=ARENAS.find(a=>a.id===arenaId)||ARENAS[0];return profiles.map(p=>({...copy(p),arenaId:arena.id,netBonus:(p.netBonus||0)+arena.net,regenBonus:(p.regenBonus||0)+arena.regen}));},
 recordArena(pending,duel,fought){const arena=ARENAS.find(a=>a.id===pending.arenaId)||ARENAS[0];if(['practice','cup'].includes(pending.contractId)||!fought||duel.reason==='surrender')return null;const r=this.state.circuit.records[arena.id];r.bouts++;if(duel.winner!==0)return null;r.wins++;if(r.wins>=3&&!r.medal){r.medal=true;this.credit(arena.medalGold,'arena');this.state.fame+=arena.medalFame;this.log(`Знак арены «${arena.name}»: +${arena.medalGold} ден. и +${arena.medalFame} славы.`);return {name:arena.name,gold:arena.medalGold,fame:arena.medalFame};}return null;}
};
