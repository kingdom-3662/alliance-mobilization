'use strict';
// Fictional fixtures only. No private identity information.
const assert=require('node:assert/strict');
const {buildIndex,validatePopulation}=require('../scripts/hybrid-assessment-identity.cjs');
const id=n=>'assessment-'+n.repeat(32),key=n=>'character-'+n.repeat(32);
const make=(n,label,role,operation,period,characterKeys,profileId)=>({id:id(n),label,role,operation,period,characterKeys,profileId});
const registry={schemaVersion:1,assessments:[
 make('a','Current main','main','individual','current',[key('a'),key('b')],'main'),
 make('b','Former main farm','farm','individual','current',[key('a')],'farm'),
 make('c','Former operator','main','individual','historical',[key('b')],'former'),
 make('d','Joint farm','farm','joint','current',[key('c')],null),
 make('e','Unknown role','unqualified','unqualified','unqualified',[],'unknown')
],legacyRoutes:{'Old main':[id('b'),id('a')],'Former operator':[id('c')],'Old shared name':[id('c'),id('a')]}};
const snapshot=JSON.stringify(registry);
const idx=validatePopulation(registry,['main','farm','former','unknown'].map(id=>({id})));
assert.equal(idx.resolve(id('a')).assessment.profileId,'main');
assert.equal(idx.resolve('Former operator').assessment.id,id('c'));
assert.equal(idx.resolve('Old shared name').status,'ambiguous');
assert.deepEqual(idx.resolve('Old shared name').candidates.map(a=>a.id),[id('a'),id('c')]);
assert.equal(idx.resolve('old shared name').status,'missing');
assert.equal(idx.resolve('constructor').status,'missing');
assert.equal(idx.resolve('__proto__').status,'missing');
assert.equal(idx.resolve(id('d')).assessment.profileId,null);
assert.deepEqual(idx.forCharacter(key('a')).map(a=>a.id),[id('a'),id('b')]);
assert.equal(idx.list('current').length,4);
assert.equal(idx.list('historical').length,1);
assert.equal(idx.list('all').length,5);
assert.throws(()=>idx.list('invalid'));
assert.throws(()=>idx.resolve(id('a')).assessment.characterKeys.push(key('c')));
assert.equal(JSON.stringify(registry),snapshot);
const copy=()=>JSON.parse(snapshot);
for(const mutate of [
 r=>r.assessments.push(r.assessments[0]),
 r=>r.assessments[0].id='temporary',
 r=>r.assessments[0].role='unknown',
 r=>r.assessments[0].characterKeys.push(key('a')),
 r=>r.assessments[1].characterKeys.push(key('c')),
 r=>r.assessments[3].characterKeys=[],
 r=>r.assessments[3].profileId='main',
 r=>r.assessments[0].privateEvidence='sentinel',
 r=>r.legacyRoutes['Bad']=[id('f')],
 r=>r.legacyRoutes[id('a')]=[id('c')],
 r=>r.legacyRoutes['Bad']=[id('a'),id('a')],
 r=>r.legacyRoutes['Bad']=[]
]){
 const r=copy();mutate(r);assert.throws(()=>buildIndex(r));
}
assert.throws(()=>validatePopulation(registry,[{id:'main'}]));
assert.throws(()=>validatePopulation(registry,['main','farm','former','unknown','joint'].map(id=>({id}))));
console.log('Hybrid assessment identity: all synthetic contract checks passed.');
