import {BRANCH_TALENTS} from './perk-branches.js';
import {PERKS} from './perks.js';
// Data shared by the campaign model and UI. No dependency on the renderer.
export const TRAITS={
 sturdy:{name:'Крепкий',description:'+8 к максимальному здоровью',hp:8},
 fierce:{name:'Неистовый',description:'+6% к урону',attack:.06},
 quick:{name:'Проворный',description:'Атаки на 5% чаще',tempo:.95},
 careful:{name:'Расчётливый',description:'+4 п.п. к шансу блока',block:.04},
 beloved:{name:'Любимец трибун',description:'+1 к любви публики за своё попадание',favor:1},
 tireless:{name:'Выносливый',description:'+1 ед. восстановления сил в секунду',regen:1},
 brittle:{name:'Хрупкий',description:'−6 к максимальному здоровью.',hp:-6},
 rash:{name:'Порывистый',description:'+6% урона, но −4 п.п. к блоку.',attack:.06,block:-.04},
 slow:{name:'Медлительный',description:'Интервал между атаками выше на 6%.',tempo:1.06},
 nervous:{name:'Нервный',description:'Вероятность критического удара врага выше на 4 п.п.',critResist:-.04},
 diligent:{name:'Способный ученик',description:'+12% получаемого опыта за бои.',xp:.12}
};
export const TALENTS=PERKS;
export const ALL_TALENTS=[...PERKS,...BRANCH_TALENTS];
export function innate(id){let hash=0;for(const c of id)hash=(hash*31+c.charCodeAt(0))>>>0;return Object.keys(TRAITS)[hash%6];}
export const CUP_ROUNDS=[
 {name:'Отборочный бой',rival:'Тит «Красный песок»',role:'murmillo',head:'head1',scale:.85,health:100,appearance:50,prize:70,fame:5,xp:24,danger:0,brief:'Щитоносец выдерживает удары. Сохрани силы и ищи момент для натиска.'},
 {name:'Полуфинал',rival:'Север «Прилив»',role:'retiarius',head:'head3',scale:1.08,health:108,appearance:70,prize:110,fame:9,xp:34,danger:1,brief:'Мастер приёмы сковывания контролирует дистанцию. Защита помогает переждать его сильную серию.'},
 {name:'Финал',rival:'Каменный Лев',role:'murmillo',head:'head2',scale:1.24,health:125,appearance:100,prize:180,fame:15,xp:48,danger:2,brief:'При половине здоровья Лев впадает в ярость: +18% урона и прилив сил. Оставь приказ для второй половины боя.'}
];
export const CUP_BONUS={gold:300,fame:25};
export const EVENTS=[
 {id:'patron',title:'Цена покровительства',kicker:'ПОСЛАНИЕ ИЗ ГОРОДА',description:'Торговец предлагает убежище помощь, если его имя появится на ваших знамёнах. Покровитель богат, но его репутация сомнительна.',choices:[
  {id:'accept',name:'Принять покровительство',detail:'+100 монет · −3 славы',gold:100,fame:-3},
  {id:'festival',name:'Поддержать городской праздник',detail:'−60 монет · +5 славы',cost:60,fame:5},
  {id:'decline',name:'Остаться независимыми',detail:'Без изменения казны и славы'}]},
 {id:'mentor',title:'Гость тренировочного двора',kicker:'УРОК ВЕТЕРАНА',description:'Старый боец готов провести занятие с выбранным бойцом. Его приёмы просты, но за ними годы на песке.',choices:[
  {id:'lesson',name:'Оплатить личный урок',detail:'−80 монет · +1 техники выбранному бойцу',cost:80,stat:'technique'},
  {id:'spar',name:'Устроить тяжёлый спарринг',detail:'+8 опыта · +12 усталости выбранному бойцу',xp:8,fatigue:12},
  {id:'decline',name:'Поблагодарить и отпустить',detail:'Без изменений'}]},
 {id:'medic',title:'Лекарь на тракте',kicker:'ЛАГЕРЬ',description:'Странствующий лекарь предлагает осмотреть бойцов и обработать раны до следующего выступления.',choices:[
  {id:'company',name:'Вызвать лекаря для компании',detail:'−50 монет · всем +18 здоровья и −15 усталости',cost:50,all:true,hp:18,fatigue:-15},
  {id:'consult',name:'Осмотр выбранного бойца',detail:'+10 здоровья выбранному бойцу',hp:10},
  {id:'decline',name:'Отказаться от осмотра',detail:'Без изменений'}]}
];
