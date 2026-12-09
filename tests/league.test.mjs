import {assertPreserved} from './migration-assert.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {School} from '../dist/school.js';
import {Duel} from '../dist/combat.js';
import {leagueView} from '../dist/league-ui.js';
import {RIVALS,LEAGUE_PRIZES} from '../dist/league.js';
const finish=d=>{d.start();while(d.phase==='fighting'){if(d.time>5&&d.orders===2)d.order('attack');if(d.time>20&&d.orders===1)d.order('guard');d.step(1/60);}return d;};
function bout(s,id='duel',winner=0,favor=65){const f=s.fighter('g1');f.hp=s.maxHp(f);f.fatigue=0;f.injuryDays=0;f.actedDay=0;const p=s.begin('g1',id),d=finish(new Duel(p.seed,p.profiles));d.winner=winner;d.favor=favor;d.fighters[0].hits=Math.max(1,d.fighters[0].hits);return {p,d,result:s.settle(d)};}
// Exact season boundary: 10 playable days, rival updates once per completed day.
{
 let s=new School();for(let i=0;i<9;i++)s.nextDay();assert.equal(s.leagueDay(),10);assert.equal(s.state.league.season,1);assert.equal(s.state.league.history.length,0);assert(s.leagueTable().find(r=>r.id==='eagle').points>0);const before=s.export();s=new School(before);assert.deepEqual(s.export(),before);const report=s.nextDay();assert(report.some(t=>t.includes('Сезон 1 завершён')));assert.equal(s.state.league.season,2);assert.equal(s.leagueDay(),1);assert.equal(s.state.league.startDay,11);assert.equal(s.state.league.history[0].endDay,10);assert.equal(s.state.league.history[0].eligible,false);assert.equal(s.state.league.titles,0);assert.throws(()=>s.claimLeague(1));assert(s.leagueTable().every(r=>r.points===0));const settled=s.export();s.advanceLeague();assert.deepEqual(s.export(),settled);s.nextDay();assert.equal(s.state.league.history.length,1);
}
// Only two eligible bouts daily, school opponent is frozen; score is separate from fame.
{
 let s=new School();s.state.fame=100;s.nextDay();const enemy=s.leagueOpponent('duel');const old=s.state.league.rivals[enemy.id];let r=bout(s).result;assert.equal(r.leagueUpdate.points,7);assert.equal(s.state.league.points,7);assert.equal(s.state.league.rivals[enemy.id],Math.max(0,old-2));assert.equal(r.leagueUpdate.rivalName,enemy.name);r=bout(s,'show',1,59).result;assert.equal(r.leagueUpdate.points,2);assert.equal(s.state.league.points,9);assert.equal(s.state.league.dailyBouts,2);const scores={...s.state.league.rivals};r=bout(s,'challenge').result;assert.equal(r.leagueUpdate.limited,true);assert.equal(s.state.league.points,9);assert.deepEqual(s.state.league.rivals,scores);assert.equal(s.state.league.bouts,2);s=new School(s.export());assert.equal(s.state.league.dailyBouts,2);s.nextDay();assert.equal(s.state.league.dailyBouts,0);assert.equal(bout(s).result.leagueUpdate.points,7);
}
// Practice, cup, surrender and hitless bouts do not consume quota or affect rivals.
{
 const s=new School();const snap=JSON.stringify(s.state.league);assert.equal(bout(s,'practice').result.leagueUpdate,null);assert.equal(JSON.stringify(s.state.league),snap);s.enterCup();assert.equal(bout(s,'cup').result.leagueUpdate,null);assert.equal(JSON.stringify(s.state.league),snap);let p=s.begin('g2','duel'),d=new Duel(p.seed,p.profiles);d.start();for(let i=0;i<600;i++)d.step(1/60);d.surrender();s.settle(d);assert.equal(JSON.stringify(s.state.league),snap);const f=s.fighter('g1');f.actedDay=0;f.hp=s.maxHp(f);f.fatigue=0;f.injuryDays=0;p=s.begin('g1','show');d=finish(new Duel(p.seed,p.profiles));d.fighters[0].hits=0;s.settle(d);assert.equal(JSON.stringify(s.state.league),snap);
}
// A paused final-day battle blocks travel/calendar, reload scores exactly once in that season.
{
 let s=new School();s.state.fame=50;for(let i=0;i<9;i++)s.nextDay();const p=s.begin('g1','duel');const d=new Duel(p.seed,p.profiles);d.start();for(let i=0;i<600;i++)d.step(1/60);s.state.pendingBattle.checkpoint=d.snapshot();const before=s.export();assert.throws(()=>s.nextDay());assert.throws(()=>s.travel('lyssa'));assert.deepEqual(s.export(),before);s=new School(before);assert.equal(s.state.pendingBattle.leagueSeason,1);assert.equal(s.state.pendingBattle.terms.rivalId,p.terms.rivalId);const restored=finish(Duel.restore(s.state.pendingBattle.checkpoint));restored.fighters[0].hits=Math.max(1,restored.fighters[0].hits);assert(s.settle(restored).leagueUpdate);const points=s.state.league.points;assert.throws(()=>s.settle(restored));s.nextDay();assert.equal(s.state.league.history[0].points,points);assert.equal(s.state.league.season,2);
}
// Travel advances the league and daily quota; all regions award the same season points.
{
 const a=new School(),b=new School();a.state.fame=b.state.fame=50;a.nextDay();b.travel('vesper');assert.equal(a.leagueDay(),b.leagueDay());assert.deepEqual(a.state.league.rivals,b.state.league.rivals);assert.equal(bout(a).result.leagueUpdate.points,bout(b).result.leagueUpdate.points);
}
// Eligible rewards survive multiple seasons, cannot be claimed twice; ties favor the player.
{
 let s=new School();for(let i=0;i<3;i++){bout(s);s.nextDay();}assert.equal(s.state.league.bouts,3);s.state.league.points=150;for(let i=0;i<7;i++)s.nextDay();assert.equal(s.state.league.history[0].place,1);assert.equal(s.state.league.titles,1);assert.equal(s.state.league.history[0].eligible,true);for(let i=0;i<10;i++)s.nextDay();s=new School(s.export());const context={school:s,heading:()=>''};assert(leagueView(context).includes('data-action="claim-league" data-id="1"'));const gold=s.state.gold,fame=s.state.fame;const prize=s.claimLeague(1);assert.deepEqual(prize,{...LEAGUE_PRIZES[0],place:1});assert.equal(s.state.gold,gold+350);assert.equal(s.state.fame,fame+12);assert(!leagueView(context).includes('data-action="claim-league"'));const snapshot=s.export();assert.throws(()=>s.claimLeague(1));assert.throws(()=>s.claimLeague(2));assert.throws(()=>s.claimLeague(99));assert.deepEqual(s.export(),snapshot);assert.equal(s.leagueTable()[0].id,'you');assert.equal(s.state.league.titles,1);
}
// Real version 0.6 save with a regional checkpoint migrates without changing frozen combat.
{
 const old=JSON.parse(readFileSync(new URL('./fixtures/stage5-save.json',import.meta.url)));let s=new School(old);assert.equal(s.state.version,7);for(const key of ['gold','fame','day','roster','inventory','circuit','legacy','cup','pendingBattle'])(key==='roster'?assertPreserved:assert.deepEqual)(s.state[key],old[key]);assert.equal(s.state.league.startDay,old.day);assert.equal(s.leagueDay(),1);const d=finish(Duel.restore(s.state.pendingBattle.checkpoint));const result=s.settle(d);assert.equal(result.leagueUpdate,null);assert.equal(s.state.league.points,0);assert.deepEqual(new School(s.export()).export(),s.export());
}
// Reject invalid league state and unknown school scores on import.
{
 const s=new School();for(const mutate of [x=>x.league.dailyBouts=3,x=>x.league.points=-1,x=>x.league.rivals.eagle=NaN,x=>x.league.startDay=2,x=>x.league.history.push({}),x=>x.league.wins=2]){const data=s.export();mutate(data);assert.throws(()=>new School(data));}assert.equal(RIVALS.length,4);
}
console.log('League: season boundaries, deterministic rivals, daily quota, scoring, exclusions, frozen checkpoint, regional parity, unique prizes, migration and validation passed.');
