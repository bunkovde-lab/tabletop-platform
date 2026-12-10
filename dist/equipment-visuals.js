import {CATALOG,itemSpec} from './shop.js?v=classic-armory';
// Presentation only. Unknown visual IDs always fall back to the actual item type.
export const EQUIPMENT_VISUALS=Object.fromEntries(CATALOG.map(item=>[item.id,{slot:item.slot,shape:item.slot==='weapon'?(item.role==='retiarius'?'trident':item.id==='sica'?'curved-sword':item.id==='cleaver'?'cleaver':'gladius'):item.slot==='offhand'?(item.role==='retiarius'?'net':item.id==='buckler'?'round-shield':item.id==='tower'?'tower-shield':'oval-shield'):item.slot,material:'worn-metal'}]));
export function visualLoadout(school,f){
 return Object.fromEntries(['weapon','offhand','armor','helmet','legs'].map(slot=>{
 const item=school.item(f.equipment[slot]);
 if(!item)return [slot,slot==='weapon'?{shape:f.role==='retiarius'?'trident':'gladius',base:true}:slot==='offhand'?{shape:f.role==='retiarius'?'net':'oval-shield',base:true}:null];
 const spec=itemSpec(item),visual=EQUIPMENT_VISUALS[spec.id]||{shape:slot==='weapon'?(f.role==='retiarius'?'trident':'gladius'):slot==='offhand'?(f.role==='retiarius'?'net':'oval-shield'):slot};
 return [slot,{...visual,itemId:item.id,catalogId:spec.id,quality:spec.quality,condition:spec.condition,base:false}];
 }));
}
