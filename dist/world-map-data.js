// UI-004. Coordinates are source-image pixels (not world distances).
// Traced against the approved generated 1672 x 941 artwork; no invented bridges.
export const MAP_WIDTH=1672,MAP_HEIGHT=941;
export const WORLD_POINTS={
 aurelia:{id:'aurelia',name:'Рельм',point:[1006,368],icon:'marker-city',art:'location-relm.webp',kind:'город · Пепельный двор',arena:'aurelia'},
 lyssa:{id:'lyssa',name:'Старый Перевоз',point:[1218,446],icon:'marker-bridge',art:'location-ferry.webp',kind:'переправа · Соляной причал',arena:'lyssa'},
 vesper:{id:'vesper',name:'Чёрный перевал',point:[1391,229],icon:'marker-fort',kind:'крепость · арена',arena:'vesper'},
 kard:{id:'kard',name:'Кард',point:[286,374],icon:'marker-village',art:'location-kard.webp',kind:'мельничный посёлок',brief:'Небольшое поселение западного берега. Осмотр доступен; местные контракты и переправа будут подключены отдельно.'},
 gardens:{id:'gardens',name:'Речные Сады',point:[1162,680],icon:'marker-village',kind:'земледельческое село',artPosition:'75% 73%',brief:'Дома и поля на южном берегу. Дорога от южных ворот Рельма нанесена на карту. Посещение будет подключено вместе с поселениями.'},
 ruins:{id:'ruins',name:'Старые руины',point:[209,610],icon:'marker-fort',kind:'руины · разведка',artPosition:'10% 66%',brief:'Заброшенные каменные строения в лесистой местности. Пока доступны осмотр карты и обозначение дороги.'}
};
const j=[1071,355];
export const ROAD_SEGMENTS={
 eastGate:[[1006,368],[1020,366],[1037,362],[1053,359],j],
 ferry:[j,[1084,363],[1102,370],[1127,384],[1146,390],[1167,395],[1184,401],[1194,412],[1201,430],[1211,443],[1218,446]],
 fort:[j,[1079,343],[1078,334],[1074,327],[1083,322],[1107,309],[1128,301],[1149,298],[1178,296],[1200,294],[1211,286],[1223,278],[1244,271],[1254,263],[1274,263],[1293,269],[1314,263],[1342,252],[1366,244],[1385,234],[1391,229]],
 south:[[835,427],[853,440],[870,459],[884,475],[902,486],[926,495],[950,504],[966,517],[977,530],[976,543],[964,555],[945,565],[932,575],[930,585],[943,596],[962,603],[983,609],[1003,618],[1026,630],[1045,646],[1054,659],[1068,666],[1092,674],[1112,674],[1136,679],[1162,680]],
 west:[[286,374],[303,381],[321,390],[342,399],[365,406],[374,414],[366,429],[366,440],[380,451],[384,463],[371,475],[372,488],[387,499],[383,514],[367,526],[345,535],[321,541],[292,551],[273,562],[267,575],[271,588],[253,599],[231,605],[209,610]]
};
const rev=p=>[...p].reverse();
const join=(a,b)=>[...a,...b.slice(1)];
const {eastGate,ferry,fort}=ROAD_SEGMENTS;
const routes={
 'aurelia:lyssa':join(eastGate,ferry),
 'aurelia:vesper':join(eastGate,fort),
 'lyssa:vesper':join(rev(ferry),fort)
};
export function roadRoute(from,to){
 if(from===to)return [];
 return routes[from+':'+to]||rev(routes[to+':'+from]||[]);
}
export const pointPercent=([x,y])=>[x/MAP_WIDTH*100,y/MAP_HEIGHT*100];
export const polyline=points=>points.map(([x,y])=>x+','+y).join(' ');

Object.assign(WORLD_POINTS,{
 narrows:{id:'narrows',name:'Волчья седловина',point:[580,145],icon:'marker-fort',kind:'высокогорная тропа',artPosition:'30% 10%',brief:'Потерянный наблюдательный пост над северным трактом.'},
 marsh:{id:'marsh',name:'Тихие топи',point:[612,675],icon:'marker-village',kind:'болота',artPosition:'37% 73%',brief:'По затопленным сваям ещё можно пройти до старой станции.'},
 beacon:{id:'beacon',name:'Маяк Трёх Огней',point:[1550,118],icon:'marker-fort',kind:'прибрежный посёлок',art:'location-mavel.webp',brief:'Три огня указывают дорогу кораблям, пока смотрители держат смену.'},
 ford:{id:'ford',name:'Медный брод',point:[538,337],icon:'marker-bridge',kind:'переправа · рынок',art:'location-lentor.webp',brief:'На броде меняют речных проводников и проверяют жетоны.'},
});
WORLD_POINTS.kard.brief='Мельницы западного берега кормят ярмарку и нанимают охрану.';
WORLD_POINTS.gardens.brief='В садах стоят лекарский двор, торг и перевалочный амбар.';
WORLD_POINTS.ruins.brief='Заброшенная часовня служит ориентиром для разведчиков западного берега.';

const trail=(id,from,to,days,fare,points)=>({id,from,to,days,fare,points});
export const WORLD_TRAILS=[
 trail('ferry','aurelia','lyssa',1,40,roadRoute('aurelia','lyssa')),
 trail('fort','aurelia','vesper',1,70,roadRoute('aurelia','vesper')),
 trail('ridge','lyssa','vesper',1,70,roadRoute('lyssa','vesper')),
 trail('south','aurelia','gardens',1,18,[WORLD_POINTS.aurelia.point,[913,407],...ROAD_SEGMENTS.south]),
 trail('ford-east','aurelia','ford',1,22,[WORLD_POINTS.aurelia.point,[870,380],[768,392],[680,367],[596,340],WORLD_POINTS.ford.point]),
 trail('ford-west','ford','kard',1,12,[WORLD_POINTS.ford.point,[504,318],[455,325],[421,350],[385,367],WORLD_POINTS.kard.point]),
 trail('west','kard','ruins',1,14,ROAD_SEGMENTS.west),
 trail('reed','ford','marsh',1,18,[WORLD_POINTS.ford.point,[507,404],[558,462],[598,537],[605,603],WORLD_POINTS.marsh.point]),
 trail('low-fields','marsh','gardens',2,24,[WORLD_POINTS.marsh.point,[714,680],[831,654],[914,680],[1011,702],[1089,688],WORLD_POINTS.gardens.point]),
 trail('north','ford','narrows',1,24,[WORLD_POINTS.ford.point,[547,287],[555,238],[549,182],WORLD_POINTS.narrows.point]),
 trail('high-path','narrows','vesper',2,48,[WORLD_POINTS.narrows.point,[741,139],[902,163],[1099,183],[1273,207],WORLD_POINTS.vesper.point]),
 trail('coast','lyssa','beacon',2,36,[WORLD_POINTS.lyssa.point,[1302,475],[1424,420],[1498,330],[1506,202],WORLD_POINTS.beacon.point]),
 trail('beacon','vesper','beacon',1,30,[WORLD_POINTS.vesper.point,[1413,192],[1450,180],[1492,150],WORLD_POINTS.beacon.point]),
];

export function worldRoute(from,to){
 if(from===to || !WORLD_POINTS[from] || !WORLD_POINTS[to])return null;
 const routes=new Map([[from,{days:0,fare:0,points:[],stops:[]}]]);
 const open=new Set([from]);
 while(open.size){
  const cost=id=>routes.get(id).days*200+routes.get(id).fare;
  const point=[...open].sort((a,b)=>cost(a)-cost(b))[0];
  open.delete(point);
  const route=routes.get(point);
  if(point===to)return route;
  for(const edge of WORLD_TRAILS){
   const backward=edge.to===point;
   if(!backward && edge.from!==point)continue;
   const next=backward?edge.from:edge.to,days=route.days+edge.days,fare=route.fare+edge.fare;
   if(routes.has(next) && cost(next)<=days*200+fare)continue;
   const segment=backward?rev(edge.points):edge.points;
   routes.set(next,{days,fare,stops:[...route.stops,next],points:route.points.length?join(route.points,segment):segment});
   open.add(next);
  }
 }
 return null;
}
