// Exercise the real approved snapshot and two fictional future imports. No
// private evidence, actual future results, or new qualification is implied.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {append}=require('../scripts/append-hybrid-release.cjs');
const {readSource,appendApproved,digest}=require('../scripts/ownership-release.cjs');
const {validatePopulation}=require('../scripts/hybrid-assessment-identity.cjs');
const read=p=>fs.readFileSync(p,'utf8'),json=p=>JSON.parse(read(p)),serialize=d=>'window.ALLIANCE_DATA = '+JSON.stringify(d)+';';
const release=json('hybrid-release.json'),legacy=json('ownership-release.json'),analytics=read('analytics.js'),frozen=read('approved-hybrid-source.js'),old=read('approved-event-baseline.js');
const legacyStage=d=>appendApproved(d,legacy,old,digest(analytics));
const run=d=>append(serialize(legacyStage(d)),release,analytics,frozen,legacy,old);
const original=readSource(frozen),base=run(original),snapshot=serialize(base);
assert.equal(base.assessmentRegistry.assessments.length,325);assert.equal(base.events.length,10);
assert.equal(base.players.length,323);assert.equal(base.events.flatMap(e=>e.rows).length,1330);
const active=base.assessmentRegistry.assessments.find(a=>a.profileId==='Dede Korkut 1');
const historical=base.assessmentRegistry.assessments.find(a=>a.profileId==='St ArthurDayne');
assert.ok(active&&historical&&historical.period==='historical');
const row=(name,rank)=>({rank,name,displayName:name,playerId:name,points:1500,started:10,completed:10,ppq:150});
function future(id,name){return {...structuredClone(original.events.at(-1)),id,name,rows:['Dede Korkut 1','Symphоny','St ArthurDayne','Fictional imported context'].map((name,i)=>row(name,i+1)),topPlayer:'Dede Korkut 1',topPlayerId:'Dede Korkut 1',topPlayerPoints:1500,alliancePoints:6000,averagePPQ:150};}
const first=structuredClone(original);first.events.push(future('january-2027','January 2027'));first.updatedFromWorkbook='January 2027';
const next=structuredClone(first);next.events.push(future('february-2027','February 2027'));next.updatedFromWorkbook='February 2027';
const a=run(first),b=run(next);assert.equal(serialize(base),snapshot);assert.deepEqual(a.events.slice(0,10),base.events);assert.deepEqual(b.events.slice(0,11),a.events);
const find=(d,id)=>d.assessmentRegistry.assessments.find(x=>x.id===id);
for(const r of base.assessmentRegistry.assessments)assert.deepEqual(find(b,r.id),r);
for(const r of a.assessmentRegistry.assessments)assert.deepEqual(find(b,r.id),r);
assert.deepEqual(a.events.at(-1).rows.map(r=>r.playerId),b.events.at(-2).rows.map(r=>r.playerId));
assert.equal(a.events.at(-1).rows[0].playerId,active.profileId);
for(const r of a.events.at(-1).rows.slice(1)){const ctx=a.assessmentRegistry.assessments.find(x=>x.profileId===r.playerId);assert.equal(ctx.role,'unqualified');assert.equal(ctx.operation,'unqualified');assert.deepEqual(ctx.characterKeys,[]);assert.ok(!base.players.some(p=>p.id===ctx.profileId));}
assert.equal(b.players.find(p=>p.id===historical.profileId).events.length,base.players.find(p=>p.id===historical.profileId).events.length);
assert.equal(b.legacyAssessmentWindowEnd[historical.profileId],'december-2026');
const scores=d=>{const c=vm.createContext({window:{ALLIANCE_DATA:d}});vm.runInContext(analytics,c);return vm.runInContext("(()=>{const d=window.ALLIANCE_DATA,p=d.players.find(p=>p.id==='St ArthurDayne'),h=historicalProfileMetrics(p,d);return JSON.stringify({raw:h.raw,window:h.window,played:h.played,attainment:h.attainment})})()",c);};
assert.equal(scores(base),scores(b),'Historical legacy scoring window must not grow with future events');
assert.equal(b.events.flatMap(e=>e.rows).length,1338);assert.equal(b.players.flatMap(p=>p.events).length,1338);validatePopulation(b.assessmentRegistry,b.players);
assert.equal(serialize(run(next)),serialize(b),'Repeated imports must allocate identical addresses');
const tampered=structuredClone(next);tampered.events[0].rows[0].points++;assert.throws(()=>run(tampered),/Historical/);
const altered=legacyStage(next);altered.events[9].rows[0].points++;assert.throws(()=>append(serialize(altered),release,analytics,frozen,legacy,old),/Historical event snapshot/);
assert.throws(()=>append(serialize(legacyStage(next)),{...release,scoringApproved:false},analytics,frozen,legacy,old),/not explicitly approved/);
console.log('Real hybrid snapshot, two appended events, exact routes, ambiguity isolation, historical score preservation and conservation passed.');
