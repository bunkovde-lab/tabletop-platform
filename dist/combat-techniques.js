export const TECHNIQUES = {
 shield_bash:{label:'Удар щитом',perk:'wall-hold',interval:4,cost:12,duration:.8,reach:224,damage:.68},
 mace_crush:{label:'Дробящий удар',perk:'edge-close',interval:3,cost:10,duration:1.25,reach:210,damage:1.12},
 spear_drive:{label:'Толчок копьём',perk:'edge-close',interval:4,cost:9,duration:1.06,reach:315,damage:.88},
};

export function chooseTechnique(fighter, distance) {
 const {profile}=fighter;
 const id=profile.visualEquipment?.weapon?.style==='mace'?'mace_crush':
  !fighter.heavy?'spear_drive':fighter.shieldIntegrity>0?'shield_bash':null;
 const move=TECHNIQUES[id];
 if(move && profile.talents?.includes(move.perk) && (fighter.attackIndex+1)%move.interval===0 &&
  fighter.stamina>=22+move.cost && distance<=move.reach)return id;
 return null;
}
