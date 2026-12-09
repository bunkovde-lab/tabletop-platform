import assert from 'node:assert/strict';
import {normalizePreferences,coverFrame,mayResume,shortStatus} from '../dist/tablet-ui.js';
const prefs={scale:130,selected:'g2',marketTab:'gear',shopSlot:'helmet',shopQuality:'fine',shopAll:true,legacyTab:'sponsors',scrolls:{'market:gear':3575},disclosures:{school:['history']}};
assert.deepEqual(normalizePreferences(JSON.parse(JSON.stringify(prefs))),prefs);
assert.equal(normalizePreferences(null).scale,100);
const invalid=normalizePreferences({scale:999,selected:8,marketTab:'bad',shopSlot:'bad',shopQuality:'bad'});
assert.equal(invalid.scale,100);assert.equal(invalid.selected,null);assert.equal(invalid.marketTab,'fighters');assert.equal(invalid.shopSlot,'all');assert.equal(invalid.shopQuality,'common');
for(const [w,h] of [[1024,768],[1280,800],[1280,720],[960,600],[768,1024]])for(const [iw,ih] of [[1536,1024],[1024,1536]]){
 const f=coverFrame(w,h,iw,ih,{x:.48,y:.65});assert(f.scale>0);assert(iw*f.scale>=w&&ih*f.scale>=h);assert(f.x<=0&&f.y<=0);assert(f.x+iw*f.scale>=w-1e-8);assert(f.y+ih*f.scale>=h-1e-8);
}
assert(mayResume(false,7,7));assert(!mayResume(true,7,7));assert(!mayResume(false,7,8));assert(!mayResume(true,7,8));
const school={state:{day:3},available:f=>!f.tired};
assert.equal(shortStatus(school,{task:{kind:'clinic',days:1}}),'Лечение: 1 дн.');assert.equal(shortStatus(school,{task:{kind:'training'}}),'Обучается');assert.equal(shortStatus(school,{actedDay:3}),'Уже выступал');assert.equal(shortStatus(school,{tired:true}),'Нужен отдых');assert.equal(shortStatus(school,{}),'Готов');
const lum=hex=>{const c=hex.match(/../g).map(s=>parseInt(s,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]};
for(const ink of ['f5efdf','d4dec9','f3d393'])for(const bg of ['14271f','20382c'])assert((lum(ink)+.05)/(lum(bg)+.05)>=4.5);
console.log('Tablet: preferences, proportional cover (10 combinations), pause/focus policy, statuses, 6 contrast pairs PASS');
