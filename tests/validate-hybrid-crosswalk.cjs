'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const {reconcile}=require('../scripts/reconcile-hybrid-assessments.cjs');
const {review}=require('../scripts/review-hybrid.cjs');
const {fingerprint}=require('../scripts/prepare-hybrid-assessments.cjs');
const analytics='fictional analytics',sourceFingerprint='fixture';
const hash=crypto.createHash('sha256').update(analytics).digest('hex');
const events=['e0','e1'].map((id,i)=>({id,name:id,rows:[{rank:1,points:100+i,started:1,completed:1,ppq:100+i,displayName:'Old name',playerId:'old'}]}));
const records=events.map(e=>({eventId:e.id,event:e.name,...Object.fromEntries(['rank','points','started','completed','ppq','displayName'].map(k=>[k,e.rows[0][k]]))}));
const data={events,players:[{id:'old',currentName:'Old name',events:records}],eventMembership:{schemaVersion:2,publicationApproved:true,scoringApproved:true,profiles:{old:'legacy'}}};
const groups=events.map((e,i)=>({id:'group'+i,label:'Period '+i,kind:i?'joint':'main',rows:[{eventId:e.id,rowIndex:0,expectedRow:e.rows[0],include:true,evidence:'fictional qualification'}],membership:Object.fromEntries(events.map(x=>[x.id,x.id===e.id?'observed_member':'outside_ownership']))}));
const hybridManifest={schemaVersion:1,purpose:'private_hybrid_review_only',sourceFingerprint,analyticsFingerprint:hash,groups,unresolved:[]};
const evaluate=d=>({profiles:d.players.map(p=>({id:p.id,label:p.currentName,allTime:null,recent:null})),signals:[]});
let candidate;
review(data,hybridManifest,analytics,sourceFingerprint,evaluate,d=>{candidate=d});
const crosswalk={schemaVersion:1,purpose:'private_assessment_crosswalk',populationFingerprint:fingerprint(candidate.players),assessments:groups.map((g,i)=>({ref:'private-'+i,label:g.label,role:'main',operation:i?'joint':'individual',period:i?'current':'historical',characterKeys:['character-'+'a'.repeat(32)],profileId:g.id,evidence:'fictional private evidence'})),legacyRoutes:{old:['private-0','private-1'],group0:['private-0'],group1:['private-1']}};
const ledger={schemaVersion:1,allocations:{}};
const input={data,hybridManifest,analytics,sourceFingerprint,crosswalk,ledger};
const snapshot=JSON.stringify(input),options=()=>{let n=0;return {evaluate,allocate:()=> 'assessment-'+String(++n).repeat(32)}};
const result=reconcile(input,options());
assert.equal(JSON.stringify(input),snapshot);
assert.equal(result.publicationApproved,false);
assert.equal(result.scoringApproved,false);
assert.equal(result.eventLinks.length,2);
assert.notEqual(result.eventLinks[0].assessmentId,result.eventLinks[1].assessmentId);
assert.equal(result.allocation.registry.legacyRoutes.old.length,2);
assert.equal(result.populationFingerprint,crosswalk.populationFingerprint);
assert.doesNotMatch(JSON.stringify(result.allocation.registry),/fictional private evidence|private-0|private-1/);
for(const mutate of [
 x=>{x.crosswalk.legacyRoutes.old.pop()},
 x=>{delete x.crosswalk.legacyRoutes.old},
 x=>{x.crosswalk.assessments[1].operation='individual'},
 x=>{x.crosswalk.assessments[0].role='farm'},
 x=>{x.crosswalk.populationFingerprint='stale'}
]){
 const bad=JSON.parse(snapshot);mutate(bad);assert.throws(()=>reconcile(bad,options()));
}
review(data,hybridManifest,analytics,sourceFingerprint,evaluate,d=>{d.players.length=0;d.events[0].rows[0].points=0});
assert.equal(JSON.stringify(input),snapshot);
console.log('Hybrid candidate crosswalk: lineage, event links, context and privacy checks passed.');
