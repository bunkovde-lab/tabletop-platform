import {EQUIPMENT_VISUALS} from './equipment-visuals.js?v=classic-armory';
export const VISUAL_KEYS=['gladius','curved-sword','cleaver','trident','oval-shield','round-shield','tower-shield','net','helmet','closed-helmet','armor','legs'];
export function equipmentVisuals(s,f,getGear=slot=>s.gear(f,slot)){return Object.fromEntries(['weapon','offhand','armor','helmet','legs'].map(slot=>{const item=getGear(slot);let shape=item?(EQUIPMENT_VISUALS[item.id]?.shape||(slot==='weapon'?(f.role==='retiarius'?'trident':'gladius'):slot==='offhand'?(f.role==='retiarius'?'net':'oval-shield'):slot)):slot==='weapon'?(f.role==='retiarius'?'trident':'gladius'):slot==='offhand'?(f.role==='retiarius'?'net':'oval-shield'):null;if(item?.id==='helmet-closed')shape='closed-helmet';return[slot,{shape,quality:item?.quality||'base',id:item?.id||null,condition:item?.condition??100,...(item?.style?{style:item.style}:{}),...(item?.finish?{finish:item.finish}:{})}]}))}
// The same source frames, grips and sizes are used by Canvas and Phaser.
export const RIG_ART={
 gladius:{source:'cassius',frame:'weapon',w:34,h:160,ox:.5,oy:.83},
 trident:{source:'nereus',frame:'weapon',w:58,h:345,ox:.5,oy:.8},
 'oval-shield':{source:'cassius',frame:'offhand',w:98,h:177,ox:.5,oy:.5},
 net:{source:'nereus',frame:'offhand',w:92,h:95,ox:.5,oy:.5},
 'curved-sword':{source:'items',frame:'curved-sword',rect:[0,0,320,320],w:175,h:175,ox:.7,oy:.22,rotation:2.467},
 cleaver:{source:'items',frame:'cleaver',rect:[320,0,320,320],w:175,h:175,ox:.7,oy:.22,rotation:2.467},
 'round-shield':{source:'items',frame:'round-shield',rect:[0,320,320,300],w:125,h:125,ox:.5,oy:.5},
 'tower-shield':{source:'items',frame:'tower-shield',rect:[355,320,235,300],w:110,h:185,ox:.5,oy:.5},
 helmet:{source:'items',frame:'helmet',rect:[0,640,320,280],w:90,h:90,ox:.5,oy:.5},
 'closed-helmet':{source:'items',frame:'closed-helmet',rect:[320,640,320,280],w:90,h:90,ox:.5,oy:.5},
 armor:{source:'items',frame:'armor',rect:[320,960,320,320],w:65,h:68,ox:.5,oy:.1},
 legs:{source:'items',frame:'legs',rect:[960,640,150,280],w:38,h:90,ox:.5,oy:.5}
};
