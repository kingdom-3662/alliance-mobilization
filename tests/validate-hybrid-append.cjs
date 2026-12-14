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
// A previous assessment must never overwrite the selected physical
// character's approved name, role, current relationship or team membership.
const families=base.characterFamilies.profiles, registry=base.assessmentRegistry.assessments;
const character=(id,key)=>families[id]?.characters.find(c=>c.characterKey===key);
const facts=c=>{assert.ok(c,'Expected approved character');const {profileId,...rest}=c;return {...rest,relationshipStatus:rest.relationshipStatus||'current'};};
for(const [former,current] of [['review-fireball-main','Symphоny'],['review-fireball-f1','Symphony F1'],['review-fireball-f2','Symphony F2']]){
 const a=registry.find(a=>a.profileId===former), b=registry.find(a=>a.profileId===current),k=a.characterKeys[0];
 assert.equal(b.characterKeys[0],k);
 const before=character(former,k),now=character(current,k);
 assert.deepEqual(facts(before),facts(now),'Previous assessment changes current character facts');
 assert.equal(before.profileId,current);
 assert.equal(before.relationshipStatus||'current','current');
 assert.equal(families[former].currentCharacterKey,k);
 assert.deepEqual(families[former].teams,families[current].teams);
 assert.ok(families[former].teams.some(t=>t.jointCharacters.includes(k)));
}
for(const label of ['Symphony F3','Symphony F4']){
 const a=registry.find(a=>a.label===label), k=a.characterKeys[0], c=character('Symphоny',k);
 assert.equal(a.profileId,null);assert.equal(c.relationshipStatus||'current','current');assert.equal(c.name,label);
 assert.equal(c.profileId,undefined,'Unrecorded current farm must not link to previous individual results');
 const prev=registry.find(x=>x.period==='historical'&&x.characterKeys.includes(k));
 assert.deepEqual(facts(character(prev.profileId,k)),facts(c));
 assert.equal(character(prev.profileId,k).profileId,undefined);
}
const andzia=families['亗Andzia亗'];assert.equal(andzia.characters.length,45);
assert.equal(andzia.characters.filter(c=>c.role==='farm'&&(c.relationshipStatus||'current')==='current').length,43);
const ares=families['・Ares・'];assert.equal(ares.characters.filter(c=>c.relationshipStatus==='historical').length,11);
const swioniu=families['świoniu'];assert.equal(swioniu.characters.filter(c=>(c.relationshipStatus||'current')==='current').length,4);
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

// Confirmed ms2 names use existing physical keys; no score or route merge.
const {qualify}=require('../scripts/apply-ms2-qualification.cjs');
const ms2Mappings=json('ms2-farm-qualification.json');
for(const {formerName,confirmedName} of ms2Mappings.mappings){
 if(formerName===confirmedName)continue;
 const family=base.characterFamilies.profiles['・Ares・'];
 const c=family.characters.find(c=>c.name===confirmedName);
 assert.ok(c&&family.history.some(h=>h.kind==='previous_name'&&h.name===formerName&&h.characterKey===c.characterKey));
 const previous=base.assessmentRegistry.assessments.find(a=>a.profileId===formerName);
 if(previous){assert.equal(previous.period,'historical');assert.deepEqual(previous.characterKeys,[c.characterKey]);assert.equal(previous.role,'farm');}
}
assert.deepEqual(base.assessmentRegistry.assessments.find(a=>a.profileId==='ms2 F2').characterKeys,[]);
assert.ok(!base.characterFamilies.profiles['ms2 F2']);
assert.ok(Object.values(base.characterFamilies.profiles).every(f=>!(f.history||[]).some(h=>h.name==='ms2 F2')&&!f.characters.some(c=>c.name==='ms2 F2')));
assert.equal(ms2Mappings.mappings.length,7);
assert.ok(base.events.find(e=>e.id==='november-2025').rows.some(r=>r.displayName==='ms2 F2'),'Frozen historical event record must remain intact');
assert.throws(()=>qualify(base,{...ms2Mappings,mappings:ms2Mappings.mappings.slice(1)}));

const farmId='profile-73bda701bee44c38be57ef601f3c40be',farmKey='character-a659f44b9703c2e6416029c03e6c72cd';
const farmAssessment=base.assessmentRegistry.assessments.find(a=>a.profileId===farmId);
assert.equal(farmAssessment.label,'Aresf0');assert.equal(base.players.find(p=>p.id===farmId).currentName,'Aresf0');
for(const name of ['ms2 F1','Aresfff1','・Icefarm・'])assert.ok(base.characterFamilies.profiles[farmId].history.some(h=>h.kind==='previous_name'&&h.characterKey===farmKey&&h.name===name));
const mainFamily=base.characterFamilies.profiles['・Ares・'];
for(const name of ['RamONa','Aresツ'])assert.ok(mainFamily.characters.some(c=>c.name===name&&c.characterKey==='character-d7d07162a8ea1d4471e76457ebab6d0a')||mainFamily.history.some(h=>h.kind==='previous_name'&&h.name===name&&h.characterKey==='character-d7d07162a8ea1d4471e76457ebab6d0a'));
for(const name of ['✗ Ares ✗','・Iceball・'])assert.ok(mainFamily.history.some(h=>h.kind==='previous_name'&&h.name===name&&h.characterKey==='character-bfa44a7c475c60f10dd37191bda08e1c'));
assert.ok(!mainFamily.history.some(h=>h.kind==='previous_name'&&h.name==='RamONa'&&h.characterKey==='character-bfa44a7c475c60f10dd37191bda08e1c'));
