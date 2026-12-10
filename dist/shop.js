import {regionalQuote,recordRegionalSale,regionalSalePrice} from './regional-shop.js';
import {ARMORY_STOCK} from './armory-stock.js';

export const CATALOG=[
 {id:'sword-1',name:'Закалённый меч',slot:'weapon',role:'murmillo',price:140,attack:.10,fame:0,description:'+10% к урону'},
 {id:'sword-2',name:'Меч ветерана',slot:'weapon',role:'murmillo',price:280,attack:.20,fame:20,description:'+20% к урону'},
 {id:'trident-1',name:'Уравновешенное копьё',slot:'weapon',role:'retiarius',price:150,attack:.10,fame:0,description:'+10% к урону'},
 {id:'trident-2',name:'Копьё мастера',slot:'weapon',role:'retiarius',price:300,attack:.20,fame:20,description:'+20% к урону'},
 {id:'shield-1',name:'Усиленный щит',slot:'offhand',role:'murmillo',price:120,block:.07,fame:0,description:'+7 п.п. к шансу блока'},
 {id:'shield-2',name:'Щит чемпиона',slot:'offhand',role:'murmillo',price:260,block:.12,fame:30,description:'+12 п.п. к шансу блока'},
 {id:'net-1',name:'Баклер с крюком',slot:'offhand',role:'retiarius',price:110,net:.6,fame:0,description:'Сковывание держит на 0,6 сек. дольше'},
 {id:'net-2',name:'Баклер мастера',slot:'offhand',role:'retiarius',price:240,net:1.1,fame:30,description:'Сковывание держит на 1,1 сек. дольше'},
 {id:'armor-1',name:'Защита наплечника',slot:'armor',role:'all',price:100,hp:12,fame:0,description:'+12 к максимальному здоровью'},
 {id:'armor-2',name:'Стальной наплечник',slot:'armor',role:'all',price:210,hp:25,fame:20,description:'+25 к максимальному здоровью'}
];
// Older IDs remain valid so existing inventories and assigned equipment survive.
CATALOG.push(
 {id:'sica',name:'Изогнутая сика',slot:'weapon',role:'murmillo',price:180,attack:.08,tempo:.94,fame:0,weight:1,art:0},
 {id:'cleaver',name:'Тяжёлый фалькат',slot:'weapon',role:'murmillo',price:230,attack:.25,tempo:1.08,fame:15,weight:5,art:1},
 {id:'trident-long',name:'Длинное копьё',slot:'weapon',role:'retiarius',price:220,attack:.18,block:.025,fame:10,weight:3,art:2},
 {id:'trident-light',name:'Лёгкое копьё',slot:'weapon',role:'retiarius',price:170,attack:.06,tempo:.94,fame:0,weight:1,art:3},
 {id:'buckler',name:'Круглый пармул',slot:'offhand',role:'murmillo',price:110,block:.055,fame:0,weight:2,art:4},
 {id:'tower',name:'Высокий скутум',slot:'offhand',role:'murmillo',price:250,block:.15,fame:20,weight:8,art:5},
 {id:'net-light',name:'Сковывание ловчего',slot:'offhand',role:'retiarius',price:135,net:.45,regen:.25,fame:0,weight:1,art:6},
 {id:'net-heavy',name:'Сковывание с грузилами',slot:'offhand',role:'retiarius',price:220,net:1.3,fame:20,weight:4,art:7},
 {id:'leather',name:'Кожаная маника',slot:'armor',role:'all',price:110,hp:8,ward:.025,fame:0,weight:3,art:12},
 {id:'cuirass',name:'Бронзовый панцирь',slot:'armor',role:'all',price:310,hp:28,ward:.06,fame:20,weight:12,art:13},
 {id:'helmet-open',name:'Открытый шлем',slot:'helmet',role:'all',price:100,hp:7,critResist:.035,fame:0,weight:3,art:8},
 {id:'helmet-closed',name:'Закрытый шлем',slot:'helmet',role:'murmillo',price:210,hp:14,critResist:.07,fame:15,weight:6,art:9},
 {id:'greaves-leather',name:'Кожаные поножи',slot:'legs',role:'all',price:80,hp:5,fame:0,weight:2,art:10},
 {id:'greaves-bronze',name:'Бронзовые поножи',slot:'legs',role:'all',price:165,hp:10,ward:.02,fame:10,weight:4,art:11}
);
CATALOG.push(...ARMORY_STOCK);
for(const c of CATALOG){if(c.weight===undefined)c.weight=c.slot==='armor'?(c.id==='armor-2'?8:4):c.slot==='offhand'?(c.role==='murmillo'?4:1):2;if(c.art===undefined)c.art=c.slot==='weapon'?(c.role==='murmillo'?14:15):c.slot==='armor'?13:c.role==='murmillo'?5:6;}
export const QUALITIES=[
 {id:'rough',name:'Грубое',color:'#a9b2a0',scale:.8,price:.65,fame:0},
 {id:'common',name:'Обычное',color:'#d8c9a8',scale:1,price:1,fame:0},
 {id:'fine',name:'Добротное',color:'#82b99a',scale:1.18,price:1.8,fame:10},
 {id:'master',name:'Мастерское',color:'#8eaed2',scale:1.4,price:3.1,fame:30},
 {id:'named',name:'Именное',color:'#dab57c',scale:1.65,price:5.5,fame:70}
];
export const SLOTS={weapon:'Оружие',offhand:'Щит / сковывание',armor:'Корпус',helmet:'Шлем',legs:'Поножи'};
export const SIGNATURES=[{id:'lion',name:'Львиное сердце',hp:8},{id:'serpent',name:'Зуб змеи',attack:.035},{id:'tide',name:'Голос Прилива',regen:.4},{id:'laurel',name:'Лавр победителя',favor:.5}];
const round=n=>Math.round(n*1000)/1000;
export function itemSpec(item){const c=CATALOG.find(c=>c.id===item.catalogId);if(!c)return null;const q=QUALITIES.find(q=>q.id===(item.quality||'common')),sig=SIGNATURES.find(s=>s.id===item.signature);if(!q)return null;const out={...c,quality:q.id,qualityName:q.name,color:q.color,signature:item.signature||null,condition:item.condition,instanceId:item.id,effect:item.condition===0?0:item.condition<35?.7:1};for(const key of ['attack','hp','block','net','regen','ward','critResist','favor'])out[key]=round((c[key]||0)*q.scale+(sig?.[key]||0));out.hp=Math.round(out.hp);out.price=Math.ceil(c.price*q.price/5)*5;out.fame=Math.max(c.fame,q.fame);out.name=q.id==='named'&&sig?`«${sig.name}» · ${c.name}`:c.name;return out;}
export function effectsText(spec){const list=[];if(spec.attack)list.push(`Урон +${round(spec.attack*100)}%`);if(spec.favor)list.push(`Публика +${spec.favor} за попадание`);if(spec.hp)list.push(`Макс. здоровье +${spec.hp}`);if(spec.block)list.push(`Шанс блока +${round(spec.block*100)} п.п.`);if(spec.net)list.push(`Сковывание +${spec.net} сек.`);if(spec.regen)list.push(`Восстановление выносливости ${spec.regen>0?'+':''}${spec.regen}/сек.`);if(spec.ward)list.push(`Входящий урон −${round(spec.ward*100)}%`);if(spec.critResist)list.push(`Риск получить критический удар −${round(spec.critResist*100)} п.п.`);if(spec.tempo&&spec.tempo!==1)list.push(spec.tempo<1?`Интервал между атаками −${Math.round((1-spec.tempo)*100)}%`:`Интервал между атаками +${Math.round((spec.tempo-1)*100)}%`);return list;}
const check=(ok,msg)=>{if(!ok)throw new Error(msg);};
export const ShopMethods={
 shopOffer(catalogId,quality='common',regional=false){const c=CATALOG.find(c=>c.id===catalogId),q=QUALITIES.find(q=>q.id===quality);check(c&&q,'Предмет или качество не найдены.');const epoch=Math.floor((this.state.day-1)/(regional?3:2));let n=0;for(const ch of catalogId)n=(n*31+ch.charCodeAt(0))>>>0;const signature=quality==='named'?SIGNATURES[(n+epoch)%SIGNATURES.length].id:null;const spec=itemSpec({catalogId,quality,signature,condition:100});const key=quality==='common'?catalogId:catalogId+'@'+quality;const listing=regional?regionalQuote(this,spec,quality,key):{key,sold:this.market().bought.includes(key),listed:true};return {...spec,...listing,signature,locked:this.state.fame<spec.fame};},
 buy(catalogId,quality='common',regional=false){this.assertIdle();const offer=this.shopOffer(catalogId,quality,regional);check(offer.listed,'Этой вещи нет в местной поставке.');check(!offer.locked,`Нужно ${offer.fame} славы убежища.`);check(!offer.sold,'Этот экземпляр уже продан. Новая поставка — через два игровых дня.');this.spend(offer.price,'equipment');const item={id:'item'+(++this.state.sequence),catalogId,quality,signature:offer.signature,condition:100};this.state.inventory.push(item);if(regional)recordRegionalSale(this,offer.key);else this.market().bought.push(offer.key);this.log(`${offer.name} (${offer.qualityName}) куплен за ${offer.price} ден.`);return item;},
 sellPrice(item,regional=false){const spec=itemSpec(item),base=Math.max(1,Math.floor(spec.price*.35*item.condition/100));return regional?regionalSalePrice(this,base,spec):base;},
 sellItem(id,regional=false){this.assertIdle();check(!regional||this.worldMarket(),'Здесь нет торговца.');const item=this.item(id);check(item,'Предмет не найден.');check(!this.state.roster.some(f=>Object.values(f.equipment).includes(id)),'Сначала сними предмет с бойца.');const price=this.sellPrice(item,regional),name=itemSpec(item).name;this.state.inventory=this.state.inventory.filter(i=>i.id!==id);this.credit(price,'equipment');this.log(`${name} продан за ${price} ден.`);return price;},
 compareItem(f,spec){const previous=f.equipment[spec.slot],inventory=this.state.inventory,before=this.profile(f);let after;try{const temp={id:'__comparison__',catalogId:spec.id,quality:spec.quality,signature:spec.signature||null,condition:spec.condition??100};this.state.inventory=[...inventory,temp];f.equipment[spec.slot]=temp.id;after=this.profile(f);}finally{f.equipment[spec.slot]=previous;this.state.inventory=inventory;}return {hp:after.maxHp-before.maxHp,damage:(after.damageScale/before.damageScale-1)*100,block:(after.blockBonus-before.blockBonus)*100,weight:after.weight-before.weight,regen:after.regenBonus-before.regenBonus,ward:(after.damageReduction-before.damageReduction)*100,crit:(after.critResist-before.critResist)*100,net:after.netBonus-before.netBonus,favor:after.favorBonus-before.favorBonus,tempo:(before.tempo/after.tempo-1)*100};}
};
