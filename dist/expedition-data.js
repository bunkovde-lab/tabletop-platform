export const REGIONS = {
 heartland: 'Средний Рель', west: 'Западный берег', coast: 'Соляное побережье', heights: 'Северные высоты',
};
export const PLACES = {
 aurelia:{region:'heartland',market:'Рельмские ряды',price:1,focus:['weapon','armor'],art:'location-relm'},
 lyssa:{region:'coast',market:'Рынок причала',price:.95,focus:['weapon','offhand'],art:'location-ferry'},
 vesper:{region:'heights',market:'Крепостная оружейная',price:1.10,focus:['helmet','armor'],art:'location-mavel'},
 kard:{region:'west',market:'Мельничный ряд',price:.9,focus:['armor','legs'],art:'location-kard'},
 gardens:{region:'heartland',market:'Ярмарка садов',price:.88,focus:['armor','legs'],art:'location-estara'},
 ruins:{region:'west',art:'location-kard'},
 narrows:{region:'heights',art:'location-lentor'},
 marsh:{region:'heartland',art:'location-estara'},
 beacon:{region:'coast',market:'Маячные склады',price:1.06,focus:['offhand','helmet'],art:'location-mavel'},
 ford:{region:'west',market:'Торг у брода',price:.93,focus:['weapon','legs'],art:'location-ferry'},
};

export const JOB_KINDS={delivery:'Доставка',survey:'Разведка',duel:'Поединок',relief:'Помощь'};
const job=(id,title,kind,origin,target,days,pay,description,extra={})=>
 ({id,title,kind,origin,target,days,pay,description,fame:0,...extra});
export const JOBS=[
 job('sealed','Опечатанный счёт','delivery','aurelia','gardens',4,125,'Доставь сверенные книги старосте. Печати проверят при тебе.'),
 job('west-recon','Столбы над заболоченной дорогой','survey','aurelia','marsh',5,150,'Отметь сохранившиеся межевые знаки и вернись с маршрутной записью.'),
 job('guild-blade','Вопрос о клейме','duel','aurelia','aurelia',5,185,'Ремесленная палата требует публичного поединка против своего представителя.',{rank:1}),
 job('charter','Западная хартия','delivery','aurelia','kard',6,230,'На западном берегу ждут грамоту на восстановление торга.',{fame:15}),
 job('stones','Каменные лица','survey','kard','ruins',5,155,'Запиши последовательность знаков на северных воротах руин. Староста оплатит возвращение.'),
 job('mill','Мельничный спор','duel','kard','kard',5,175,'Два владельца оспаривают право на водосброс. Компания выставит представителя арендаторов.',{rank:1}),
 job('west-tools','Лом и скобы','relief','kard','ford',5,170,'Оплати землекопам инструменты для восстановления сходней к броду.',{cost:35}),
 job('garden-medic','Долг лекарю','relief','gardens','gardens',4,145,'Оплати лечение рабочим. Староста рассчитает долю компании после осмотра.',{cost:50}),
 job('supply-seal','Печать сборщика','delivery','gardens','lyssa',5,155,'Передай ведомость речному сборщику прежде, чем его сменят.'),
 job('mud-names','Имена на сваях','survey','gardens','marsh',4,150,'Перепиши метки затопленной перевалочной станции и принеси их старосте.'),
 job('ferry-oath','Клятва переправы','duel','lyssa','lyssa',5,225,'Капитан оспаривает право перевозчика. Спор решат перед свидетелями.',{rank:2,fame:10}),
 job('storm','После шторма','relief','lyssa','beacon',6,210,'Закупи масло и канаты для маячной смены.',{cost:55}),
 job('harbor-log','Журнал сигнальщика','delivery','lyssa','beacon',5,145,'Отнеси маячнику копию журнала пропавших судов.'),
 job('pass-lights','Огни за Перевалом','survey','vesper','narrows',6,260,'Найди следы старой сигнальной линии и вернись с привязками к дороге.',{fame:20}),
 job('iron-witness','Железный свидетель','duel','vesper','vesper',5,330,'Гарнизон требует проверку боем, прежде чем поручить компании охрану тракта.',{rank:3,fame:30}),
 job('winter-order','Совет перед зимой','delivery','vesper','aurelia',6,230,'Доставь городу условия пополнения крепостного запаса.',{fame:20}),
 job('beacon-keeper','Право зажечь огонь','duel','beacon','beacon',5,245,'Один из купцов выставил бойца против смотрителя маяка.',{rank:2,fame:12}),
 job('local-signal','Метки на утёсах','survey','beacon','vesper',6,230,'Проследи сигналы между крепостью и морем. Вернись с записью наблюдений.',{fame:10}),
 job('ford-token','Медный жетон','delivery','ford','kard',5,140,'Верни жетон проводника мельнику. Он узнает, что последняя группа прошла брод.'),
 job('ford-debt','Залог переправы','duel','ford','ford',5,205,'Ростовщик согласился на поединок за списание долга бродникам.',{rank:2}),
 job('brass-lantern','Свет в часовне','relief','ford','ruins',5,195,'Привези лампу и материалы тем, кто разыскивает семьи пропавших.',{cost:45}),
 job('old-debt','Дело Соляной палаты','duel','lyssa','lyssa',7,480,'Палата выставляет чемпиона. На кону договор о свободном судоходстве.',{rank:4,fame:50}),
 job('silent-ridge','Тихий гребень','survey','vesper','narrows',5,340,'Проверь запасной путь вдоль осыпи. Гарнизон заплатит за отчёт.',{fame:40}),
 job('council-seal','Четыре печати','duel','aurelia','aurelia',8,610,'Четыре округа созывают открытый поединок за охрану дорог Реля.',{rank:4,fame:60}),
];
export const JOB_BY_ID=Object.fromEntries(JOBS.map(entry=>[entry.id,entry]));

export const ROAD_EVENTS=[
 {id:'carts',title:'Сломанная ось',text:'У возницы треснула ось. Он предлагает остаться и помочь ему перед вечерним переходом.',choices:[
  {label:'Дать плотнику 25 ден.',cost:25,standing:2},{label:'Оплатить место в обозе',cost:14,fatigue:-12},{label:'Проехать дальше'}]},
 {id:'patrol',title:'Старый счёт дозора',text:'Патруль просит свидетельство о лишнем дорожном сборе.',choices:[
  {label:'Оплатить пересмотр · 18 ден.',cost:18,standing:2},{label:'Потребовать вернуть сбор · +24 ден.',gold:24,standing:-1},{label:'Покинуть пост'}]},
 {id:'guide',title:'Проводница у развилки',text:'Проводница предлагает укрытие от непогоды и карту короткого пути.',choices:[
  {label:'Нанять проводницу · 28 ден.',cost:28,fatigue:-18},{label:'Помочь отметить тропу',fatigue:8,standing:2},{label:'Продолжить путь'}]},
 {id:'pedlar',title:'Странствующий лудильщик',text:'Мастер хочет отработать долг. Ему нужен уголь, чтобы заправить горн.',choices:[
  {label:'Оплатить уголь · 26 ден.',cost:26,repair:16},{label:'Выкупить долговую расписку',cost:12,standing:1},{label:'Отказаться'}]},
 {id:'pilgrims',title:'Ночлег на общей стоянке',text:'Паломники просят уступить часть навеса. Места на всех не хватает.',choices:[
  {label:'Разделить навес',fatigue:9,standing:2},{label:'Снять второй навес · 17 ден.',cost:17,fatigue:-10,standing:1},{label:'Свернуть лагерь'}]},
 {id:'ledger',title:'Купеческая бирка',text:'Под дорожным камнем зажата бирка с клеймом местной торговой палаты.',choices:[
  {label:'Вернуть владельцу',standing:2},{label:'Сдать медь в переплавку · +20 ден.',gold:20,standing:-1},{label:'Оставить на месте'}]},
];
export const FACILITIES={
 bunks:{name:'Стоянка',cost:130,detail:'Каждый уровень усиливает отдых свободных бойцов в лагере.'},
 forge:{name:'Походная кузня',cost:175,detail:'Усиливает ремонт снаряжения отряда во время стоянки.'},
 drills:{name:'Учебный двор',cost:160,detail:'Увеличивает опыт выбранного бойца за день учений.'},
};
