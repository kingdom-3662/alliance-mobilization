// Fictional fixtures only: private ownership review is never a deployment step.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {review}=require('../scripts/review-ownership.cjs');
const analytics=fs.readFileSync(path.join(__dirname,'..','analytics.js'),'utf8');
const events=Array.from({length:5},(_,i)=>({id:'e'+i,name:'Event '+i,minimumPoints:100,rows:[]}));
const players=new Map();
function row(i,id,name,points,excluded=false){
 const r={rank:1,name,displayName:name,points,started:10,completed:10,ppq:points/10,playerId:id};
 if(excluded)r.includeInPlayerStats=false;
 const e=events[i],index=e.rows.push(r)-1;
 if(!players.has(id))players.set(id,{id,currentName:id,names:[id],events:[]});
 if(!excluded)players.get(id).events.push({eventId:e.id,event:e.name,rank:r.rank,points:r.points,started:r.started,completed:r.completed,ppq:r.ppq,displayName:r.displayName});
 return {eventId:e.id,rowIndex:index,row:{...r},evidence:'Synthetic confirmed row'};
}
const a=[row(0,'legacy','Earlier',120),row(1,'legacy','Earlier',80),row(2,'legacy','Later',150),row(3,'legacy','Later',130)];
const b=[row(4,'new-label','Renamed',160)];
const ex=row(1,'legacy','Other character',99,true);
row(0,'fallback','fallback',110);row(3,'fallback','fallback',110);
const data={events,players:[...players.values()]};
const group=(id,characterId,ownerRef,rows,eligible)=>({id,characterId,ownerRef,label:id,periodEvidence:'Synthetic confirmed period',rows,events:Object.fromEntries(events.map((e,i)=>[e.id,{status:eligible.includes(i)?'likely_member':'outside_ownership',ownership:eligible.includes(i)?'within':'outside',evidence:'Synthetic explicit event evidence'}]))});
const groups=[group('period-old','100','owner-a',a.slice(0,2),[0,1]),group('period-new','100','owner-b',[...a.slice(2),...b],[2,3,4]),group('period-excluded','101','owner-a',[ex],[1])];
const manifest={schemaVersion:1,purpose:'private_ownership_review_only',sourceFingerprint:'synthetic',groups};
const source=JSON.stringify(data);
const report=review(data,manifest,analytics,'synthetic');
assert.equal(report.summary.rawRows,8);assert.equal(report.summary.includedResults,7);assert.equal(report.summary.retainedLegacyProfiles,1);assert.equal(report.summary.qualifiedPeriods,3);
assert.equal(report.candidate.profiles.find(p=>p.id==='period-old').allTime.played,2);
assert.equal(report.candidate.profiles.find(p=>p.id==='period-old').allTime.assessed,2);
assert.equal(report.candidate.profiles.find(p=>p.id==='period-new').allTime.played,3);
assert.equal(report.candidate.profiles.find(p=>p.id==='period-new').allTime.assessed,3);
// Each evaluation has a distinct VM realm; compare the JSON report values, not realm-specific prototypes.
const serialized=value=>JSON.parse(JSON.stringify(value));
assert.deepEqual(serialized(report.candidate.profiles.find(p=>p.id==='fallback')),serialized(report.baseline.profiles.find(p=>p.id==='fallback')));
assert.equal(JSON.stringify(data),source);
assert.equal(report.publicationApproved,false);
assert.throws(()=>review(data,manifest,analytics,'stale'),/Stale/);
assert.throws(()=>review(data,{...manifest,groups:[groups[0]]},analytics,'synthetic'),/Incomplete/);
assert.throws(()=>review(data,{...manifest,groups:[{...groups[0],rows:[{...a[0],row:{...a[0].row,points:999}},a[1]]},...groups.slice(1)]},analytics,'synthetic'),/Stale/);
assert.throws(()=>review(data,{...manifest,groups:[...groups.slice(0,2),{...groups[2],characterId:'100'}]},analytics,'synthetic'),/Multiple (rows|periods)/);
assert.throws(()=>review(data,{...manifest,groups:[{...groups[0],events:{...groups[0].events,e0:{status:'confirmed_outside',ownership:'within',evidence:'Synthetic conflict'}}},...groups.slice(1)]},analytics,'synthetic'),/contradicts/);
assert.throws(()=>review(data,{...manifest,groups:[groups[0],{...groups[1],events:{...groups[1].events,e0:{status:'likely_member',ownership:'within',evidence:'Synthetic overlapping assessment'}}},groups[2]]},analytics,'synthetic'),/Multiple periods/);
// The existing fixture now exercises the combined policy via review(), too.
const vm=require('node:vm');
const mixed=JSON.parse(JSON.stringify(data));
mixed.eventMembership={schemaVersion:2,publicationApproved:true,scoringApproved:true,profiles:Object.fromEntries(mixed.players.map(p=>[p.id,p.id==='fallback'?'legacy':Object.fromEntries(mixed.events.map(e=>[e.id,'likely_member']))]))};
const checks=(input,expr)=>{const context=vm.createContext({data:input});vm.runInContext(analytics,context);return vm.runInContext(expr,context);};
const assessment="data.players.map(p=>({id:p.id,reviewed:assessParticipation(p,data).reviewed,window:assessParticipation(p,data).window}))";
assert.equal(checks(mixed,"approvedParticipationPolicy(data)"),true);
assert.equal(checks(mixed,assessment).find(x=>x.id==='fallback').reviewed,false);
assert.equal(checks(mixed,assessment).find(x=>x.id==='legacy').reviewed,true);
const copy=()=>JSON.parse(JSON.stringify(mixed));
for(const mutate of [
 d=>{delete d.eventMembership.profiles.fallback},
 d=>{delete d.eventMembership.profiles.legacy.e0},
 d=>{d.eventMembership.profiles.legacy.e0='invented'},
 d=>{d.eventMembership.profiles.extra='legacy'},
 d=>{d.eventMembership.profiles.legacy.extra='likely_member'},
 d=>{d.eventMembership.scoringApproved=false},
 d=>{d.eventMembership.publicationApproved=false}
]){
 const invalid=copy();mutate(invalid);
 assert.equal(checks(invalid,"approvedParticipationPolicy(data)"),false);
 assert.ok(checks(invalid,assessment).every(x=>!x.reviewed));
}
const legacyOnly=copy();for(const id of Object.keys(legacyOnly.eventMembership.profiles))legacyOnly.eventMembership.profiles[id]='legacy';
assert.equal(checks(legacyOnly,"approvedParticipationPolicy(data)"),true);
assert.equal(checks(legacyOnly,assessment).find(x=>x.id==='fallback').window,checks(data,assessment).find(x=>x.id==='fallback').window);
// Exercise a signal-qualified player missing the latest result in each policy.
const signalPlayers=['legacy-signal','reviewed-signal'].map(id=>({id,currentName:id,names:[id],events:[1,2,3].map(i=>({eventId:'e'+i,event:'Event '+i,rank:1,points:100,started:10,completed:10,ppq:10,displayName:id}))}));
const signalEvents=events.map((event,i)=>({...event,rows:signalPlayers.flatMap(p=>p.events.filter(r=>r.eventId===event.id).map(r=>({...r,playerId:p.id})))}));
const signalData={players:signalPlayers,events:signalEvents,eventMembership:{schemaVersion:2,publicationApproved:true,scoringApproved:true,profiles:{'legacy-signal':'legacy','reviewed-signal':Object.fromEntries(signalEvents.map((e,i)=>[e.id,i===4?'outside_ownership':'likely_member']))}}};
assert.deepEqual(serialized(checks(signalData,"buildPerformanceSignals(data).entries.map(x=>[x.player.id,x.missing])")),[['legacy-signal',true]]);
signalData.eventMembership.profiles['reviewed-signal'].e4='likely_member';
assert.deepEqual(serialized(checks(signalData,"buildPerformanceSignals(data).entries.map(x=>[x.player.id,x.missing])")),[['legacy-signal',true],['reviewed-signal',true]]);
// Exercise the actual current public dataset without embedding any private evidence.
const root=path.join(__dirname,'..'),ctx={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'data.js'),'utf8'),ctx);
const publicData=ctx.window.ALLIANCE_DATA;
const allLegacy={...publicData,eventMembership:{schemaVersion:2,publicationApproved:true,scoringApproved:true,profiles:Object.fromEntries(publicData.players.map(p=>[String(p.id),'legacy']))}};
const {evaluate}=require('../scripts/review-ownership.cjs');
assert.deepEqual(serialized(evaluate(publicData,analytics)),serialized(evaluate(allLegacy,analytics)));
console.log('Ownership-period shadow and mixed-policy validation passed.');
