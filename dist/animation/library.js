import {matchesBone, validateAnatomyLayout} from './anatomy.js?v=arena-outfits';

export const library={ready:false,rig:null,motions:null,profiles:null,packs:new Map(),sharedResources:new Map(),heads:new Map(),armorSets:{},defaultPack:null,labPreviewPack:null};
let loading;
export async function fetchJSON(url){const response=await fetch(url,{cache:'no-store'});if(!response.ok)throw Error('Не загружен ресурс '+url);return response.json();}
export function validateManifest(m){
 if(m.standard!=='FOLMER_HUMANOID_V1'||m.version!==1||!/^[a-z0-9][a-z0-9_-]{1,63}$/.test(m.id||''))throw Error('Неподдерживаемый стандарт пакета');
 const entries=[...(m.parts||[]),...(m.equipment||[]),...(m.mutationResources||[]),...(m.effects||[])],ids=new Map(),vec=v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite);
 if(!entries.length||entries.length>30&&!m.imageBudgetJustification)throw Error('Пустой пакет или превышен лимит изображений');
 for(const r of entries){if(ids.has(r.id)||!/^[a-z0-9][a-z0-9_-]*$/.test(r.id||'')||!vec(r.pivot)||!Number.isFinite(r.scale)||r.scale<=0||r.offset&&!vec(r.offset)||r.proximal&&!vec(r.proximal)||r.distal&&!vec(r.distal)||r.proximal&&r.distal&&Math.hypot(r.distal[0]-r.proximal[0],r.distal[1]-r.proximal[1])===0)throw Error('Неверные крепления '+r.id);ids.set(r.id,r);for(const socket of Object.values(r.sockets||{}))if(!vec(socket))throw Error('Неверный socket '+r.id);
  if(m.frames){const f=m.frames[r.id];if(!f||!Array.isArray(f.rect)||f.rect.length!==4||!f.rect.every(Number.isFinite)||!vec(f.trim)||!vec(f.sourceSize)||f.rect[2]<=0||f.rect[3]<=0||f.trim.some(n=>n<0)||f.rect[2]+f.trim[0]>f.sourceSize[0]||f.rect[3]+f.trim[1]>f.sourceSize[1])throw Error('Неверный кадр '+r.id);}
  if(library.rig&&r.slots?.some(slot=>!library.rig.slots[slot]))throw Error('Неизвестный слот '+r.id);
 }
 validateAnatomyLayout(m,library.rig);
 if (m.shoulderLift !== undefined && (!Number.isFinite(m.shoulderLift) || Math.abs(m.shoulderLift) > 24)) {
  throw Error('Недопустимое смещение плеча');
 }
 for (const item of m.equipment || []) {
  if (item.upright !== undefined && (typeof item.upright !== 'boolean' || !item.slots?.includes('shield'))) {
   throw Error('Вертикальное крепление доступно только щиту: ' + item.id);
  }
  if (item.coversAnatomy !== undefined && typeof item.coversAnatomy !== 'boolean') {
   throw Error('Некорректное перекрытие сегмента: ' + item.id);
  }
 }
 for (const [slot, id] of Object.entries(m.starterEquipment || {})) {
  if (!m.equipment?.some(part => part.id === id && part.slots?.includes(slot))) {
   throw Error('Несовместимая стартовая экипировка ' + slot);
  }
 }
 for(const mutation of m.mutations||[]){for(const [bone,id] of Object.entries(mutation.replacements||{})){const b=library.rig?.bones.find(b=>b.id===bone),r=ids.get(id);if(!r||library.rig&&!matchesBone(r,b))throw Error('Несовместимая мутация '+bone);}for(const [bone,o] of Object.entries(mutation.boneOverrides||{})){if(library.rig&&!library.rig.bones.some(b=>b.id===bone)||o.length!==undefined&&(!Number.isFinite(o.length)||o.length<=0||o.length>500)||o.limits&&(!vec(o.limits)||o.limits[0]>o.limits[1]))throw Error('Неверная геометрия мутации '+bone);}}
 return true;
}
export function registerPack(m, url) {
 validateManifest(m);
 m.baseURL = new URL(url, location.href);
 m.resources = new Map([...(m.parts || []), ...(m.equipment || []), ...(m.mutationResources || []), ...(m.effects || [])]
  .map(resource => [resource.id, {...resource, packId: m.id}]));
 m.byAnatomy = new Map();
 m.byBone = new Map();
 for (const part of m.parts || []) {
  const resource = m.resources.get(part.id);
  if (part.bone) m.byBone.set(part.bone, resource);
  else m.byAnatomy.set(part.anatomy, resource);
 }
 if (m.kind === 'equipment') {
  for (const resource of m.resources.values()) {
   library.sharedResources.set(resource.id, resource);
   if (resource.selectableHead && resource.anatomy === 'head') library.heads.set(resource.id, resource);
  }
 }
 library.packs.set(m.id, m);
 return m;
}
export async function prepareAnimationLibrary({gameOnly=false}={}){if(loading)return loading;loading=(async()=>{const root=new URL('../assets/',import.meta.url),[rig,motions,profiles,catalog]=await Promise.all(['rigs/humanoid_v1.json','animations/humanoid_motions_v1.json','animations/weapon_profiles_v1.json','packs/catalog.json'].map(p=>fetchJSON(new URL(p,root))));library.rig=rig;library.motions=motions.motions;library.profiles=profiles.profiles;for(const p of catalog.packs){if(gameOnly&&p.id.startsWith('folmer-starter-'))continue;const url=new URL(p.url,root);registerPack(await fetchJSON(url),url);}library.defaultPack=catalog.defaultPack;library.labPreviewPack=catalog.labPreviewPack;library.armorSets=catalog.armorSets||{};library.ready=true;return library})();return loading;}
export function preloadAnimationPacks(scene){for(const p of library.packs.values())scene.load.image('anim-pack:'+p.id,new URL(p.atlas,p.baseURL).href+'?revision='+(p.revision||1));}
export function registerAnimationFrames(scene,pack=null){for(const p of pack?[pack]:library.packs.values()){const texture=scene.textures.get('anim-pack:'+p.id);for(const [id,f] of Object.entries(p.frames))if(!texture.has(id))texture.add(id,0,...f.rect);}}
export async function loadRuntimePack(scene, url) {
 const raw = await fetchJSON(url);
 validateManifest(raw);
 const key = 'anim-pack:' + raw.id;
 if (library.packs.has(raw.id) || scene.textures.exists(key)) throw Error('Пакет с таким ID уже загружен');
 await new Promise((resolve, reject) => {
  const complete = 'filecomplete-image-' + key;
  function failed(file) {
   if (file.key !== key) return;
   scene.load.off(complete, loaded);
   scene.load.off('loaderror', failed);
   reject(Error('Не загружен атлас ' + raw.id));
  }
  function loaded() {
   scene.load.off('loaderror', failed);
   resolve();
  }
  scene.load.once(complete, loaded);
  scene.load.on('loaderror', failed);
  scene.load.image(key, new URL(raw.atlas, url).href + '?revision=' + (raw.revision || 1));
  scene.load.start();
 });
 const pack = registerPack(raw, url);
 registerAnimationFrames(scene, pack);
 return pack;
}
