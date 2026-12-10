import {hash} from './recruits.js?v=expedition1';
import {PLACES} from './expedition-data.js';

export function regionalQuote(school,spec,quality,key){
 const market=school.worldMarket();
 if(!market)return {key,listed:false,sold:false};
 const epoch=Math.floor((school.state.day-1)/3);
 const saleKey=market.id+':'+key;
 const standing=1-Math.max(-.08,Math.min(.12,market.standing*.008));
 const specialty=market.focus.includes(spec.slot);
 const supply=hash(market.id+':'+epoch+':'+key)%100;
 const basic=['rough','common'].includes(quality);
 const listed=market.id==='aurelia'&&basic||supply<(specialty?83:45);
 const price=Math.max(5,Math.ceil(spec.price*market.price*(specialty?.91:1.07)*standing/5)*5);
 const sold=school.state.world.sales?.epoch===epoch&&school.state.world.sales.keys.includes(saleKey);
 return {key:saleKey,listed,price,sold:!!sold,market:market.market};
}

export function recordRegionalSale(school,key){
 const world=school.state.world,epoch=Math.floor((school.state.day-1)/3);
 if(world.sales?.epoch!==epoch)world.sales={epoch,keys:[]};
 world.sales.keys.push(key);
}

export function regionalSalePrice(school,base,spec){
 const market=school.worldMarket();
 if(!market)return base;
 return Math.max(1,Math.round(base*(market.focus.includes(spec.slot)?1.25:1.06)*(1+market.standing*.005)));
}

export const marketCount=Object.keys(PLACES).filter(id=>PLACES[id].market).length;
