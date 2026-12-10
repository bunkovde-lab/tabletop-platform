export const PERK_PATHS={
 edge:{name:'Клинок и дистанция',detail:'Урон и темп. Нужна растущая техника.'},
 wall:{name:'Стойкость',detail:'Блок, здоровье и защита. Нужна растущая стойкость.'},
 breath:{name:'Боевой ритм',detail:'Восстановление сил и работа из усталости. Нужно развитое дыхание.'},
 renown:{name:'Лицо компании',detail:'Репутация на арене и обучение. Нужно хладнокровие.'},
};
const path=(id,name,branch,tier,description,bonus,require=null,stat=null,minimum=0)=>
 ({id,name,branch,tier,description,...bonus,require,stat,minimum});
export const BRANCH_TALENTS=[
 path('edge-read','Чтение дистанции','edge',1,'+4% к урону.',{attack:.04}),
 path('edge-tempo','Опережение','edge',2,'Атаки на 5% быстрее.',{tempo:.95},'edge-read','technique',7),
 path('edge-close','Контроль сближения','edge',3,'+8% к урону и +2 п.п. к блоку. Копьё отталкивает примерно каждой четвёртой подходящей атакой, сохраняя выбранную цель и обычный расход сил. Вблизи приём срабатывает при выборе ног, в защитной стойке против натиска или булавы, либо против ослабленного соперника. Соперник с повреждёнными ногами и низкой выносливостью может упасть. Булава каждой третьей подходящей атакой повреждает заблокировавший удар щит.',{attack:.08,block:.02},'edge-tempo','technique',10),
 path('wall-base','Твёрдая опора','wall',1,'+5 к здоровью.',{hp:5}),
 path('wall-turn','Смена опоры','wall',2,'+4 п.п. к блоку.',{block:.04},'wall-base','endurance',7),
 path('wall-hold','Выдержать натиск','wall',3,'+10 к здоровью, −3 п.п. к получению критического удара. Мечник со щитом иногда бьёт щитом и кратко оглушает при попадании.',{hp:10,critResist:.03},'wall-turn','endurance',10),
 path('breath-reset','Вдох между атаками','breath',1,'+0,35 к восстановлению сил в секунду.',{regen:.35}),
 path('breath-pace','Длинный ритм','breath',2,'+0,50 к восстановлению сил в секунду.',{regen:.5},'breath-reset','breath',7),
 path('breath-return','Возврат инициативы','breath',3,'+10% к урону при срабатывании бонуса отчаянной атаки.',{clutchAttack:.1},'breath-pace','breath',10),
 path('renown-voice','Знакомый голос','renown',1,'+0,40 к реакции публики за попадание.',{favor:.4}),
 path('renown-composure','Публичная выдержка','renown',2,'+10% к опыту за поединки.',{xp:.1},'renown-voice','will',7),
 path('renown-master','Имя на афише','renown',3,'+0,75 к реакции публики и +10% к опыту за поединки.',{favor:.75,xp:.10},'renown-composure','will',10),
];
export function branchRequirement(perk,fighter,statNames){
 if(perk.require&&!fighter.talents.includes(perk.require))
  return 'Сначала изучи «'+BRANCH_TALENTS.find(parent=>parent.id===perk.require).name+'».';
 if(perk.stat&&fighter.stats[perk.stat]<perk.minimum)return statNames[perk.stat]+' · минимум '+perk.minimum+'.';
 return '';
}
