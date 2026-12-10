import {PaintedFighter} from './folmer-rig.js?v=techniques1';import {prepareAnimationLibrary,preloadAnimationPacks,registerAnimationFrames,library,loadRuntimePack} from './animation/library.js?v=classic-armory';import {importFiles} from './animation/browser-import.js?v=classic-armory';
import {matchesBone} from './animation/anatomy.js?v=arena-outfits';
const $=id=>document.getElementById(id);let scene,paused=false,step=false,activePack;
const report=x=>$('report').textContent=typeof x==='string'?x:JSON.stringify(x,null,2);
function download(name,data,type='application/json'){const a=document.createElement('a'),url=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function packOptions() {
 const picker = $('pack');
 picker.replaceChildren(...[...library.packs.values()].filter(pack => pack.kind !== 'equipment').map(pack => new Option(pack.displayName || (pack.id === library.defaultPack ? 'Классический · эталон' : pack.id), pack.id)));
 picker.value = activePack || library.defaultPack;
}
function rig(){return scene?.rigs[0]}
function populate() {
 const fighter = rig(), pack = fighter.pack, bone = fighter.controller.bindings[$('bone').value];
 const active = fighter.partForBone(bone);
 const resources = new Map([[active.id, active]]);
 for (const part of pack.resources.values()) {
  if (matchesBone(part, bone)) resources.set(part.id, part);
 }
 const picker = $('resource');
 picker.replaceChildren(...[...resources.values()].map(part => new Option(part.id, part.id)));
 picker.value = active.id;
 $('active-part').textContent = active.packId + ' / ' + active.id;
 showAttachment(active);
 $('damage').value = (fighter.controller.damage[bone.id] || 0) * 100;
 const slot = $('slot').value;
 const equipment = new Map();
 for (const part of [...library.sharedResources.values(), ...fighter.defaultPack.resources.values(), ...pack.resources.values()]) {
  if (part.slots?.includes(slot)) equipment.set(part.id, part);
 }
 const current = fighter.resource(fighter.equipment[slot]?.id);
 if (current) equipment.set(current.id, current);
 $('equipment').replaceChildren(new Option('Не надето', ''), ...[...equipment.values()].map(part =>
  new Option(part.displayName || part.id, part.id)));
 $('equipment').value = current?.id || '';
}
function showAttachment(part) {
 $('pivot-x').value = part.pivot[0]; $('pivot-y').value = part.pivot[1];
 $('offset-x').value = part.offset?.[0] || 0; $('offset-y').value = part.offset?.[1] || 0;
}
function mutations() {
 const fighter = rig(), pack = fighter.pack;
 const list = pack.mutations?.length ? pack.mutations : fighter.defaultPack.mutations || [];
 $('mutation').replaceChildren(new Option('Нет', 'none'), ...list.map(m => new Option(m.name || m.id, m.id)));
 $('mutation').value = fighter.mutation?.id || 'none';
}
function showLabArmor(fighter) {
 const selected = library.armorSets[$('armor-set').value]?.slots || {};
 for (const slot of Object.keys(fighter.spec.slots)) {
  if (!['weapon_l','weapon_r','shield'].includes(slot)) fighter.equip(slot, selected[slot] || null);
 }
}
function headOptions(selected='') {
 const picker = $('head-variant');
 picker.replaceChildren(new Option('Голова базового комплекта',''), ...[...library.heads.values()]
  .map(part => new Option(part.displayName || part.id, part.id)));
 picker.value = library.heads.has(selected) ? selected : '';
}
function adoptImportedPack(pack) {
 if (pack.kind !== 'equipment') {
  activePack = pack.id;
  packOptions();
  all(r => { r.setPack(pack.id); showLabArmor(r); });
  mutations();
 }
 headOptions($('head-variant').value);
 populate();
}
function all(fn){for(const r of scene.rigs)fn(r)}
class Lab extends Phaser.Scene{
 constructor(){super('lab');this.rigs=[];this.previewPhase=null;this.clock=0;this.frames=0;this.ms=0;this.samples=0;this.renderMs=0}
 preload(){preloadAnimationPacks(this);this.load.image('lab-bg','assets/folmer/arena.png')}
 create(){scene=this;registerAnimationFrames(this);this.bg=this.add.image(0,0,'lab-bg').setOrigin(0);this.debug=this.add.graphics().setDepth(100);this.rebuild();setup();compatibleMotion();this.scale.on('resize',()=>this.layout());const box=$('lab');new ResizeObserver(()=>this.scale.resize(box.clientWidth,box.clientHeight)).observe(box);report({ok:true,standard:library.rig.id,baseSprites:rig().pack.parts?.length||0,segments:library.rig.bones.filter(b=>b.anatomy).length,pack:rig().pack.id})}
 rebuild(){for(const r of this.rigs)r.destroy();this.rigs=[];const count=Number($('count').value);for(let i=0;i<count;i++){const r=new PaintedFighter(this,'cassius',true,Number($('side').value),{assetPack:activePack||library.defaultPack,animationProfile:$('profile').value||'shield',headVariant:$('head-variant').value});this.rigs.push(r);showLabArmor(r);if($('mutation').value&&$('mutation').value!=='none')r.setMutation($('mutation').value);}this.layout();if($('bone').options.length){mutations();populate()}}
 layout() {
  const count = this.rigs.length;
  const columns = count === 1 ? 1 : 2;
  const rows = count === 4 ? 2 : 1;
  const width = this.scale.width / columns;
  const height = this.scale.height / rows;
  const motion = $('animation').value;
  const profile = $('profile').value;
  const armed = profile !== 'unarmed';
  // The falling silhouette swings away from the feet, so it needs a wider
  // frame than even a full weapon extension. Keep the margin on both sides.
  const frameWidth = ['fall','trip_recover'].includes(motion) ? 1680
   : library.motions[motion]?.attack ? (profile === 'spear' ? 1460 : armed ? 1260 : 980)
   : armed ? 860 : 540;
  const fit = Math.min(width / frameWidth, height / (armed ? 985 : 900));
  this.bg.setScale(Math.max(this.scale.width / this.bg.width, this.scale.height / this.bg.height));
  for (const [index, fighter] of this.rigs.entries()) {
   this.arenaFoot = Math.floor(index / columns) * height + height * .92;
   fighter.layout({x: 800}, width, height, fit * (768 / 450));
   fighter.root.x = index % columns * width + width * .5;
   fighter.shadow.x = fighter.root.x;
  }
 }
 update(t,delta){if(!this.rigs.length)return;delta=Number.isFinite(delta)?delta:16.667;const start=performance.now(),dt=paused?(step?1/60:0):Math.min(delta/1000,.1)*Number($('speed').value);step=false;this.clock+=dt;const id=$('animation').value,m=library.motions[id],p=this.previewPhase??(this.endPose?1:(this.clock/m.duration)%1);for(const r of this.rigs)r.root.setRotation(r.controller.roll*(r.side===0?1:-1));this.debug.clear();for(const r of this.rigs){r.pose({x:id.startsWith('walk')?800+this.clock*(id==='walk_forward'?110:-90):800,animOverride:id,animPhase:p,moving:id.startsWith('walk')?1:0,attack:0,duration:1},dt);if((this.endPose||this.previewPhase!==null)&&!this.endSettled){for(let k=0;k<12;k++)r.pose({x:id.startsWith('walk')?800+this.clock*(id==='walk_forward'?110:-90):800,animOverride:id,animPhase:p},1/60);}r.root.setRotation(r.controller.roll*(r.side===0?1:-1));r.root.y=r.shadow.y+r.controller.dropY*r.rootScale;if($('joints').checked){this.debug.lineStyle(1,0xdac6a0,.8);this.debug.fillStyle(0xdac6a0);const scale=r.rootScale,sign=r.side===0?1:-1;for(const b of library.rig.bones){const w=r.controller.world[b.id],co=Math.cos(r.controller.roll),si=Math.sin(r.controller.roll),x=r.root.x+(w.x*co-w.y*si)*scale*sign,y=r.root.y+(w.x*si+w.y*co)*scale;this.debug.fillCircle(x,y,3);if(b.parent){const a=r.controller.world[b.parent];this.debug.lineBetween(x,y,r.root.x+(a.x*co-a.y*si)*scale*sign,r.root.y+(a.x*si+a.y*co)*scale)}}for(const name of Object.keys(library.rig.sockets)){const p=r.socketWorld(name);this.debug.lineStyle(1,0xba7575);this.debug.strokeCircle(p.x,p.y,5)}}}this.endSettled=this.endPose||this.previewPhase!==null;this.frames++;this.ms+=delta;this.renderMs+=performance.now()-start;if(this.ms>=500){const r=this.rigs[0],errors=Object.values(r.controller.ik).map(x=>x.error);$('metrics').textContent=`${this.rigs.length} бойцов · ${(this.frames/this.ms*1000).toFixed(1)} FPS · controller ${(this.renderMs/this.frames).toFixed(2)} ms/frame\n${id} · phase ${p.toFixed(2)} · two-hand grip error ${r.controller.gripError.toFixed(2)} px\n${r.pack.parts?.length||0} base resources · scene objects ${countObjects(this.children.list)} · max IK residual ${Math.max(...errors).toFixed(2)} px`;this.frames=0;this.ms=0;this.renderMs=0;}}
}
function compatibleMotion(){const profile=library.profiles[$('profile').value];for(const o of $('animation').options)o.disabled=!!library.motions[o.value].attack&&!profile.motions.includes(o.value)&&({shield_bash:'shield',mace_crush:'mace',spear_drive:'spear'}[o.value]!==$('profile').value)||o.value==='shield_block'&&$('profile').value!=='shield';if($('animation').selectedOptions[0]?.disabled){$('animation').value=profile.motions[0];scene.clock=0;scene.previewPhase=null;scene.endPose=false;scene.layout();}}
function countObjects(list){let n=0;for(const e of list){n++;if(e.list)n+=countObjects(e.list)}return n;}
function setup(){packOptions();$('bone').innerHTML=library.rig.bones.filter(b=>b.anatomy).map(b=>`<option value="${b.id}">${b.id}</option>`).join('');$('slot').innerHTML=Object.keys(library.rig.slots).map(s=>`<option>${s}</option>`).join('');mutations();populate();
 $('animation').onchange=()=>{scene.clock=0;scene.endPose=false;scene.previewPhase=null;all(r=>{r.controller.lastWorldX=null;r.controller.travel=0;for(const f of Object.values(r.controller.feet)){f.anchor=null;f.landingY=library.rig.ankleY;}r.controller.lastWalking=false;});scene.layout()};$('profile').onchange=()=>{all(r=>r.setWeaponProfile($('profile').value));compatibleMotion();scene.layout();populate()};$('side').onchange=()=>{all(r=>{r.side=Number($('side').value)});scene.layout()};$('count').onchange=()=>scene.rebuild();$('pack').onchange=()=>{activePack=$('pack').value;all(r=>{r.setPack(activePack);showLabArmor(r)});mutations();populate()};$('bone').onchange=populate;$('slot').onchange=populate;$('resource').onchange=()=>showAttachment(rig().resource($('resource').value));
 $('mutation').onchange=()=>{all(r=>r.setMutation($('mutation').value));populate()};$('replace').onclick=()=>guard(()=>{all(r=>r.replacePart($('bone').value,$('resource').value));populate()});
 $('apply-pivot').onclick=()=>guard(()=>{const id=$('resource').value,r=rig().resource(id),values=['pivot-x','pivot-y','offset-x','offset-y'].map(id=>Number($(id).value));if(!values.every(Number.isFinite))throw Error('Некорректные координаты');r.pivot=values.slice(0,2);r.offset=values.slice(2);for(const list of ['parts','mutationResources','equipment']){const raw=library.packs.get(r.packId)[list]?.find(x=>x.id===id);if(raw)Object.assign(raw,{pivot:[...r.pivot],offset:[...r.offset]})}all(r=>r.refreshAnatomy());report('Крепления обновлены без пересоздания скелета.')});
 $('damage').oninput=()=>all(r=>r.controller.setDamage($('bone').value,Number($('damage').value)/100));$('equip').onclick=()=>guard(()=>{all(r=>r.equip($('slot').value,$('equipment').value||null));populate()});$('hide').onclick=()=>{const slot=$('slot').value;all(r=>r.setEquipmentState(slot,{hidden:!r.equipment[slot]?.hidden}))};$('break').onclick=()=>{const slot=$('slot').value;all(r=>r.setEquipmentState(slot,{destroyed:!r.equipment[slot]?.destroyed}));all(r=>r.controller.eventSignal('disarm'))};$('condition').oninput=()=>all(r=>r.setEquipmentState($('slot').value,{condition:Number($('condition').value)}));
 $('armor-set').onchange=()=>{all(showLabArmor);populate()};
 $('remove-waist').onclick=()=>{all(r=>r.equip('waist_armor',null));$('slot').value='waist_armor';populate()};
 $('head-variant').onchange=()=>{all(r=>r.setHeadVariant($('head-variant').value));$('bone').value='head';populate()};
 $('pose-phase').oninput=()=>{scene.previewPhase=Math.max(0,Math.min(1,Number($('pose-phase').value)/100));scene.endSettled=false;paused=true;step=true;$('freeze').textContent='Продолжить'};$('contact-pose').onclick=()=>{$('pose-phase').value=48;$('pose-phase').oninput()};$('last-pose').onclick=()=>{scene.previewPhase=null;scene.endPose=true;scene.endSettled=false;paused=true;step=true;$('freeze').textContent='Продолжить'};$('freeze').onclick=()=>{scene.endPose=false;scene.previewPhase=null;paused=!paused;$('freeze').textContent=paused?'Продолжить':'Пауза'};$('step').onclick=()=>{scene.previewPhase=null;scene.endPose=false;paused=true;step=true;$('freeze').textContent='Продолжить'};
 $('load-url').onclick=async()=>{try{const url=new URL($('pack-url').value,location.href);if(url.origin!==location.origin)throw Error('Импорт URL поддерживает только файлы этого сайта. Для локальных файлов выбери manifest и PNG.');const p=await loadRuntimePack(scene,url);adoptImportedPack(p);report({ok:true,id:p.id,resources:p.resources.size})}catch(e){report(e.message)}};
 $('files').onchange=async()=>{try{const result=await importFiles(scene,$('files').files);adoptImportedPack(result.pack);report(result.report)}catch(e){report(e.message)}};
 $('export').onclick=()=>{const p=rig().pack,out={};for(const k of ['id','revision','version','standard','kind','anatomyLayout','shoulderLift','displayName','starterEquipment','imageBudgetJustification','author','license','rig','parts','equipment','mutationResources','mutations','effects','atlas','frames','resourceCount'])if(p[k]!==undefined)out[k]=p[k];download('manifest.runtime.json',JSON.stringify(out,null,2));report('JSON экспортирован. Pivot и trim сохранены в исходных координатах.')};$('export-atlas').onclick=()=>{const texture=scene.textures.get('anim-pack:'+rig().pack.id),source=texture.getSourceImage(),c=document.createElement('canvas');c.width=source.width;c.height=source.height;c.getContext('2d').drawImage(source,0,0);c.toBlob(blob=>download('atlas.png',blob,'image/png'))};
}
function guard(fn){try{fn()}catch(e){report(e.message)}}
try {
 await prepareAnimationLibrary();
 const options = new URLSearchParams(location.search);
 const requested = options.get('pack');
 activePack = [requested, library.labPreviewPack, library.defaultPack].find(id =>
  library.packs.has(id) && library.packs.get(id).kind !== 'equipment');
 $('armor-set').replaceChildren(new Option('Без брони', ''), ...Object.entries(library.armorSets)
  .map(([id, set]) => new Option(set.name, id)));
 headOptions(options.get('head'));
 $('animation').innerHTML = Object.values(library.motions).map(m => `<option value="${m.id}">${m.name}</option>`).join('');
 $('profile').innerHTML = Object.entries(library.profiles).map(([id,p]) =>
  `<option value="${id}" ${id === 'unarmed' ? 'selected' : ''}>${p.name}</option>`).join('');
 const armor = options.get('armor') === 'full' ? 'classic' : options.get('armor');
 if (Object.hasOwn(library.armorSets, armor)) {
  $('armor-set').value = armor;
  $('profile').value = 'shield';
 }
 if (Object.hasOwn(library.profiles, options.get('profile'))) $('profile').value = options.get('profile');
 const box = $('lab');
 new Phaser.Game({type:Phaser.AUTO,parent:'lab',width:box.clientWidth,height:box.clientHeight,
  backgroundColor:'#100c10',scale:{mode:Phaser.Scale.RESIZE},scene:[Lab]});
} catch (error) {
 report(error.message);
}

window.addEventListener('error',e=>report('Ошибка: '+e.message));
window.addEventListener('unhandledrejection',e=>report('Ошибка: '+(e.reason?.message||e.reason)));
