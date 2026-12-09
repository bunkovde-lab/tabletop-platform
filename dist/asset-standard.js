// Folmer Asset Contract 1.0: logical pixels, y-down; shared by renderers and packs.
export const ASSET_VERSION=1;
export const JOINTS={shoulder:[24,-350],elbow:[0,73],wrist:[0,63],hip:[17,-202],knee:[0,94],ankle:[0,100]};
export const MUTATIONS={none:{name:'Без мутации',parts:{}},arm:{name:'Костяной хват',parts:{foreBack:'foreFront',handBack:'handFront'}},legs:{name:'Жильные ноги',parts:{shinFront:'shinFront',shinBack:'shinFront'}},head:{name:'Костяной венец',parts:{head:'head'}}};
export function mutationParts(id){return MUTATIONS[id]?.parts||{};}
export function validatePack(pack){if(pack.version!==ASSET_VERSION||typeof pack.id!=='string'||!Array.isArray(pack.parts))throw Error('Неверный пакет');const names=new Set();for(const p of pack.parts){if(names.has(p.id)||!p.image||!Array.isArray(p.pivot)||p.pivot.length!==2||!p.pivot.every(Number.isFinite)||!Number.isFinite(p.width)||p.width<=0||!Number.isFinite(p.height)||p.height<=0)throw Error('Неверная часть '+p.id);names.add(p.id);}return true;}
