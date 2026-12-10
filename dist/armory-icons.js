import {ICON_IDS,ICON_ROWS} from './armory-icon-layout.js';
import {QUALITIES} from './shop.js?v=classic-armory';

const positions = new Map(ICON_IDS.map((id,index)=>[id,index]));
export function armoryIcon(spec) {
  const index=positions.get(spec?.id ?? spec?.catalogId);
  if(index===undefined)return '<span class="armory-icon armory-empty" aria-hidden="true"></span>';
  const color=QUALITIES.find(quality=>quality.id===spec.quality)?.color || '#817059';
  return '<span class="armory-icon" aria-hidden="true" style="--item-color:'+color+
    ';--item-x:'+(index%8)*100/7+'%;--item-y:'+Math.floor(index/8)*100/(ICON_ROWS-1)+'%"></span>';
}

export function slotIcon(school, fighter, slot) {
  const equipped=school.gear(fighter,slot);
  if(equipped)return armoryIcon(equipped);
  const id=slot==='weapon'?(fighter.role==='retiarius'?'base-spear':'base-sword'):
    slot==='offhand'&&fighter.role==='murmillo'?'base-shield':null;
  return armoryIcon({id});
}
