'use strict';
const assert=require('node:assert/strict');
const {prepare,fingerprint}=require('../scripts/prepare-hybrid-assessments.cjs');
const id=n=>'assessment-'+n.repeat(32),key=n=>'character-'+n.repeat(32);
const players=[{id:'current',events:[]},{id:'historic',events:[]}];
const make=(ref,label,role,operation,period,characterKeys,profileId)=>({ref,label,role,operation,period,characterKeys,profileId,evidence:'PRIVATE EVIDENCE SENTINEL'});
const manifest={schemaVersion:1,purpose:'private_assessment_crosswalk',populationFingerprint:fingerprint(players),assessments:[
 make('private-current','Current','main','individual','current',[key('a'),key('b')],'current'),
 make('private-historical','Former','main','individual','historical',[key('a')],'historic'),
 make('private-empty','Joint farm','farm','joint','current',[key('c')],null)
],legacyRoutes:{current:['private-current','private-historical'],historic:['private-historical']}};
const ledger={schemaVersion:1,allocations:{'private-current':id('a'),'private-retired':id('f')}};
const input={players,manifest,ledger},snapshot=JSON.stringify(input);
const queue=[id('b'),id('c')];
const result=prepare(input,()=>queue.shift());
assert.equal(JSON.stringify(input),snapshot);
assert.equal(result.publicationApproved,false);
assert.equal(result.scoringApproved,false);
assert.equal(result.ledger.allocations['private-current'],id('a'));
assert.equal(result.ledger.allocations['private-retired'],id('f'));
assert.equal(result.registry.assessments[2].profileId,null);
assert.deepEqual(result.registry.legacyRoutes.current,[id('a'),id('b')]);
assert.doesNotMatch(JSON.stringify(result.registry),/PRIVATE EVIDENCE|private-current|private-historical|private-empty/);
const again=prepare({...input,ledger:result.ledger},()=>{throw Error('Existing ID was not reused')});
assert.deepEqual(again.registry,result.registry);
const renamed=JSON.parse(JSON.stringify(manifest));renamed.assessments[0].label='Renamed';
assert.equal(prepare({...input,manifest:renamed,ledger:result.ledger}).registry.assessments[0].id,id('a'));
for(const mutate of [
 x=>{x.manifest.populationFingerprint='stale'},
 x=>{x.manifest.assessments[0].evidence=''},
 x=>{x.manifest.assessments[1].ref='private-current'},
 x=>{x.manifest.assessments[1].profileId='current'},
 x=>{x.manifest.legacyRoutes.current=['private-historical']},
 x=>{delete x.manifest.legacyRoutes.historic},
 x=>{x.manifest.legacyRoutes.current.push('unknown')},
 x=>{x.ledger.allocations['collision']=id('a')},
 x=>{x.manifest.assessments[0].privateOwner='not allowed'}
]){
 const bad=JSON.parse(snapshot);mutate(bad);let n=0;assert.throws(()=>prepare(bad,()=>[id('b'),id('c')][n++]));
}
assert.throws(()=>prepare(input,()=>id('f')),/collision/);
console.log('Hybrid allocation: persistent IDs, explicit crosswalk and privacy checks passed.');
