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
console.log('Ownership-period shadow review: synthetic validation passed.');
