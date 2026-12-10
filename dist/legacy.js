// School strategy, optional patron contracts and one-time milestones.
export const DOCTRINES=[
 {id:'iron',name:'Железная дисциплина',motto:'Выдержать. Ответить. Победить.',description:'За каждый ранг: +4 п.п. к блоку всем бойцам убежища и на 1 меньше износа экипировки за бой.',seal:'I'},
 {id:'spectacle',name:'Искусство зрелища',motto:'Пусть город запомнит ваши имена.',description:'За каждый ранг: +0,75 любви публики за своё попадание и +15% к денежному бонусу публики.',seal:'II'},
 {id:'academy',name:'Убежище мастерства',motto:'Каждый выход — новый урок.',description:'За каждый ранг: +10% опыта за бой, обучение дешевле на 5 монет и на 2 меньше усталости за состоявшийся бой.',seal:'III'}
];
export const SPONSORS=[
 {id:'guild',name:'Кузнечная гильдия',title:'Испытание на песке',description:'Заверши 3 обычных или турнирных боя без сдачи. Учебный круг не считается.',target:3,days:5,gold:280,fame:5,head:'head1'},
 {id:'valerius',name:'Дом Серого Знака',title:'Ставка на победителей',description:'Выиграй 2 обычных или турнирных боя без сдачи. Учебный круг не считается.',target:2,days:5,gold:320,fame:8,head:'head2'},
 {id:'audience',name:'Совет устроителей',title:'Голос трибун',description:'Заверши 2 обычных или турнирных боя без сдачи с любовью публики не ниже 70. Учебный круг не считается.',target:2,days:5,gold:260,fame:6,head:'head3'},
 {id:'magistrate',name:'Магистрат Пепельного двора',title:'Кубок для города',description:'Завоюй Кубок Пепла после принятия задания. Пройденные раньше раунды сохраняются, но сам финал должен быть впереди.',target:1,days:8,gold:450,fame:15,head:'head0'}
];
export const MILESTONES=[
 {id:'first-win',name:'Первый венок',description:'Одержать первую победу',target:1,gold:100,value:s=>s.wins},
 {id:'roster',name:'Полная скамья',description:'Собрать состав из четырёх бойцов',target:4,gold:120,value:s=>s.roster.length},
 {id:'armory',name:'Своя оружейная',description:'Купить три предмета экипировки',target:3,gold:120,value:s=>s.inventory.length},
 {id:'veteran',name:'Закалённый боец',description:'Развить одного бойца до уровня 3',target:3,gold:150,value:s=>Math.max(...s.roster.map(f=>f.level))},
 {id:'buildings',name:'Крепкий фундамент',description:'Довести сумму уровней зданий до 6',target:6,gold:180,value:s=>Object.values(s.buildings).reduce((n,v)=>n+v,0)},
 {id:'fame',name:'Имя в городе',description:'Набрать 40 славы убежища',target:40,gold:150,value:s=>s.fame},
 {id:'cup',name:'Кубок над воротами',description:'Завоевать Кубок Пепла',target:1,gold:200,value:s=>s.cupsWon},
 {id:'lessons',name:'Ни дня без учёбы',description:'Завершить восемь обучений после обновления',target:8,gold:140,value:s=>s.legacy.metrics.training},
 {id:'patrons',name:'Надёжный партнёр',description:'Выполнить три задания спонсоров',target:3,gold:200,value:s=>s.legacy.patronage.completed},
 {id:'legend',name:'Легенда Пепельного двора',description:'Набрать 150 славы убежища',target:150,gold:400,value:s=>s.fame}
];
const check=(ok,message)=>{if(!ok)throw new Error(message);};
export const newLegacy=()=>({doctrine:null,patronage:{active:null,history:[],taken:{},completed:0},claimed:[],metrics:{training:0,recovery:0}});
export function validateLegacy(s){const l=s.legacy;check(l&&l.metrics&&Object.values(l.metrics).every(n=>Number.isInteger(n)&&n>=0)&&Number.isInteger(l.metrics.training)&&Number.isInteger(l.metrics.recovery),'Неверные цели убежища.');
 check(Array.isArray(l.claimed)&&new Set(l.claimed).size===l.claimed.length&&l.claimed.every(id=>MILESTONES.some(m=>m.id===id)),'Неверные награды убежища.');
 if(l.doctrine)check(DOCTRINES.some(d=>d.id===l.doctrine.id)&&[1,2,3].includes(l.doctrine.rank)&&Number.isInteger(l.doctrine.changedDay)&&l.doctrine.changedDay>=1&&l.doctrine.changedDay<=s.day,'Неверная специализация убежища.');
 const p=l.patronage;check(p&&Number.isInteger(p.completed)&&p.completed>=0&&Array.isArray(p.history)&&p.history.length<=10&&p.taken&&Object.entries(p.taken).every(([id,day])=>SPONSORS.some(x=>x.id===id)&&Number.isInteger(day)&&day>=1&&day<=s.day),'Неверные задания спонсоров.');
 if(p.active){const a=p.active,def=SPONSORS.find(x=>x.id===a.type);check(def&&typeof a.id==='string'&&['active','ready','expired'].includes(a.status)&&Number.isInteger(a.progress)&&a.progress>=0&&a.progress<=def.target&&Number.isInteger(a.startedDay)&&a.startedDay>=1&&a.startedDay<=s.day&&a.deadline===a.startedDay+def.days-1&&(a.status!=='ready'||a.progress===def.target),'Неверный договор спонсора.');}
}
export const LegacyMethods={
 doctrineBonus(policy=this.state.legacy.doctrine){const r=policy?.rank||0;return {block:policy?.id==='iron'?.04*r:0,wear:policy?.id==='iron'?r:0,favor:policy?.id==='spectacle'?.75*r:0,spectacle:policy?.id==='spectacle'?.15*r:0,xp:policy?.id==='academy'?.10*r:0,training:policy?.id==='academy'?5*r:0,fatigue:policy?.id==='academy'?2*r:0};},
 chooseDoctrine(id){this.assertIdle();check(DOCTRINES.some(d=>d.id===id),'Путь убежища не найден.');const old=this.state.legacy.doctrine;check(old?.id!==id,'Убежище уже следует этому пути.');check(!old||this.state.day>=old.changedDay+3,'Изменить путь можно через три игровых дня после выбора.');if(old)this.spend(100,'development');this.state.legacy.doctrine={id,rank:old?.rank||1,changedDay:this.state.day};this.log('Выбран путь убежища: '+DOCTRINES.find(d=>d.id===id).name+'.');return this.state.legacy.doctrine;},
 doctrineUpgrade(){this.assertIdle();const d=this.state.legacy.doctrine;check(d,'Сначала выбери путь убежища.');check(d.rank<3,'Достигнут высший ранг.');check(this.state.fame>=(d.rank===1?20:60),d.rank===1?'Нужно 20 славы убежища.':'Нужно 60 славы убежища.');this.spend(d.rank===1?200:450,'development');d.rank++;this.log('Путь убежища улучшен до ранга '+d.rank+'.');return d;},
 milestones(){return MILESTONES.map(m=>{const claimed=this.state.legacy.claimed.includes(m.id),value=claimed?m.target:Math.min(m.target,m.value(this.state));return {...m,value,claimed,ready:!claimed&&value>=m.target};});},
 claimMilestone(id){this.assertIdle();const m=this.milestones().find(x=>x.id===id);check(m?.ready,'Цель ещё не выполнена или награда уже получена.');this.state.legacy.claimed.push(id);this.credit(m.gold,'patrons');this.log(`Цель «${m.name}»: получено ${m.gold} ден.`);return m;},
 sponsorAvailable(id){const def=SPONSORS.find(s=>s.id===id);if(!def)return false;const taken=this.state.legacy.patronage.taken[id];return !this.state.legacy.patronage.active&&(!taken||this.state.day>=taken+def.days);},
 acceptSponsor(id){this.assertIdle();check(this.sponsorAvailable(id),'Заверши текущий договор или дождись нового предложения.');const def=SPONSORS.find(s=>s.id===id),p=this.state.legacy.patronage;p.active={id:`sponsor-${++this.state.sequence}`,type:id,status:'active',startedDay:this.state.day,deadline:this.state.day+def.days-1,progress:0};p.taken[id]=this.state.day;this.log(`${def.name}: принято задание «${def.title}» до дня ${p.active.deadline} включительно.`);return p.active;},
 trackSponsor(battle){const a=this.state.legacy.patronage.active;if(!a||a.status!=='active'||this.state.day>a.deadline||!battle.fullBout||battle.contractId==='practice')return null;const ok=a.type==='guild'||a.type==='valerius'&&battle.won||a.type==='audience'&&battle.favor>=70||a.type==='magistrate'&&battle.champion;if(!ok)return null;const def=SPONSORS.find(s=>s.id===a.type);a.progress=Math.min(def.target,a.progress+1);if(a.progress===def.target){a.status='ready';this.log(`Задание «${def.title}» выполнено. Награда ждёт в разделе «Развитие».`);}return {title:def.title,progress:a.progress,target:def.target,ready:a.status==='ready'};},
 expireSponsor(){const a=this.state.legacy.patronage.active;if(a?.status==='active'&&this.state.day>a.deadline){a.status='expired';const text='Истёк срок задания: '+SPONSORS.find(s=>s.id===a.type).title+'. Штрафа нет.';return text;}return null;},
 claimSponsor(){this.assertIdle();const p=this.state.legacy.patronage,a=p.active;check(a?.status==='ready','Задание ещё не выполнено.');const def=SPONSORS.find(s=>s.id===a.type);this.credit(def.gold,'patrons');this.state.fame+=def.fame;p.completed++;p.history.unshift({...a,status:'claimed',endedDay:this.state.day});p.history=p.history.slice(0,10);p.active=null;this.log(`${def.name}: +${def.gold} ден. и +${def.fame} славы.`);return def;},
 dismissSponsor(){this.assertIdle();const p=this.state.legacy.patronage,a=p.active;check(a,'Нет активного договора.');check(a.status!=='ready','Сначала забери заслуженную награду.');p.history.unshift({...a,status:a.status==='expired'?'expired':'abandoned',endedDay:this.state.day});p.history=p.history.slice(0,10);p.active=null;this.log('Договор закрыт. Штрафа нет.');return true;}
};
