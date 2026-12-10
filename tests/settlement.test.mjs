import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {School} from '../dist/school.js';
import {ARENAS} from '../dist/journey.js';
import {settlementInfo,settlementServices,settlementView} from '../dist/settlement-ui.js';
import {campaignMapView} from '../dist/campaign-map.js';
const s=new School();s.state.fame=100;s.state.gold=10000;
const f=s.state.roster[0],render=()=>settlementView({school:s,selected:f.id,canvas:()=>'<canvas></canvas>'});
for(const a of ARENAS){
 if(s.state.circuit.location!==a.id)s.travel(a.id);
 const before=s.export(),info=settlementInfo(s),html=render(),services=settlementServices(s,f);
 assert.equal(info.arena.id,a.id);
 assert(existsSync(new URL('../dist/'+info.art,import.meta.url)));
 assert(html.includes(info.point.name));
 assert.equal(services.length,9);
 for(const service of services)assert(html.includes(service.attr));
 assert.equal((html.match(/data-select=/g)||[]).length,0);
 assert.doesNotMatch(html,/settlement-roster|settlement-service-grid|settlement-fighter|<canvas/);
 assert.equal((html.match(/data-local-service=/g)||[]).length,services.length);
 assert(html.includes('data-do="settlement-map"'));
 assert.match(html,/Глобальная карта/);
 for(const service of services){assert(html.includes('data-local-service="'+service.id+'" '+service.attr));assert.equal(html.split('data-local-service="'+service.id+'"').length,2);}
 assert.deepEqual(s.export(),before,'Opening a settlement must not advance time or spend gold');
 assert.equal(settlementInfo(new School(s.export())).point.id,a.id);
 const map=campaignMapView({school:s,chosen:a.id,selected:f.id,canvas:()=>''});
 assert(map.includes('data-do="settlement"'));
}
const old=s.export();assert(!settlementView({school:{state:{circuit:{location:'kard'}}},selected:'',canvas:()=>''}).includes('data-extra="recruit"'));assert.deepEqual(s.export(),old);
s.state.roster[0].name='<img src=x onerror=alert(1)>';assert(!render().includes('<img src=x'));
console.log('Settlement: 3 arena destinations, 9 existing service actions, asset paths, save roundtrip, no side effects, single interactive map, no duplicate venues or roster PASS');
