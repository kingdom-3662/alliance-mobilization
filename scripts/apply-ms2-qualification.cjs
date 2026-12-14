// Approved physical name continuity only. Apply after immutable R07 scoring validation.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {validatePopulation}=require('./hybrid-assessment-identity.cjs');
const assert=require('node:assert/strict');
const keys=['character-a659f44b9703c2e6416029c03e6c72cd',null,'character-a84813be83dba70ab1879a450c981a68','character-e4a52da6ba1825cf37c0d57bfb47c2b1','character-65e5cab7a5367ba9555a69bcc76b19f1','character-8c90c3d99a6d0ad11cfc87a983c7b156','character-adb47621827539a49db5fb77a6437c29','character-894324fc7b8a8c8783b38d903d40d1b1'];
const expected=['Aresf0','ms2 F2','Aresafarma1','Aresfffa2','Aresfffa3','Aresfafa','AresfffQ','Aresfar3'];
function qualify(data,confirmation=JSON.parse(fs.readFileSync(path.join(__dirname,'../ms2-farm-qualification.json'),'utf8'))){
 assert.equal(confirmation.schemaVersion,1);assert.equal(confirmation.confirmedOn,'2026-12-14');
 assert.deepEqual(confirmation.mappings,expected.flatMap((confirmedName,i)=>keys[i]?[{formerName:'ms2 F'+(i+1),confirmedName}]:[]));
 const out=structuredClone(data),families=out.characterFamilies.profiles,registry=out.assessmentRegistry;
 const ares=families['・Ares・'],ms2=families.ms2;
 assert.ok(ares&&ms2);
 // F2 has left the kingdom and was explicitly removed from active identity
 // qualification. Preserve its frozen November 2025 result, not a family link.
 for(const family of Object.values(families)){
  if(family.history)family.history=family.history.filter(h=>h.name!=='ms2 F2');
 }
 assert.ok(!families['ms2 F2'],'Unexpected active family for excluded character');
 for(const [i,key] of keys.entries()){
  if(!key)continue;
  const old='ms2 F'+(i+1),confirmed=expected[i],canonical=i===0?'・Icefarm・':confirmed;
  assert.equal(ares.characters.filter(c=>c.characterKey===key&&c.name===canonical).length,1,'Missing exact confirmed character');
  const previous=i===0?[old,'Aresfff1','・Icefarm・']:[old];
  for(const family of Object.values(families)){
   if(!family.characters.some(c=>c.characterKey===key))continue;
   family.history||=[];
   for(const name of previous)if(!family.history.some(h=>h.kind==='previous_name'&&h.name===name&&h.characterKey===key))family.history.push({kind:'previous_name',name,characterKey:key});
   for(const h of family.history)if(h.kind==='transferred'&&h.name===old&&!h.characterKey)h.characterKey=key;
  }
  // Existing scored historical farms remain separate; register their
  // confirmed physical key without changing their scoring group or operation.
  const a=registry.assessments.find(a=>a.profileId===old);
  if(a){
   assert.equal(a.period,'historical');assert.deepEqual(a.characterKeys,[]);
   a.characterKeys=[key];a.role='farm';
   const source=structuredClone(ms2);
   const existing=source.characters.find(c=>c.characterKey===key);
   if(existing){existing.name=old;existing.relationshipStatus='historical';existing.profileId=old;}
   else source.characters.push({name:old,role:'farm',characterKey:key,relationshipStatus:'historical',profileId:old});
   source.currentCharacterKey=key;
   // Historical name is selected on the historical profile; the current
   // physical name is still available through the exact keyed registry.
   families[old]=source;
  }
 }
 // The confirmed main display-name history spans two physical characters.
 // Never copy the former main's names to the former ms2 character.
 const mainOld='character-d7d07162a8ea1d4471e76457ebab6d0a',mainNow='character-bfa44a7c475c60f10dd37191bda08e1c';
 const farmKey=keys[0],farmId='profile-73bda701bee44c38be57ef601f3c40be';
 const histories=confirmation.confirmedNameHistories;
 assert.deepEqual(histories.main.names,['RamONa','Aresツ','✗ Ares ✗','・Iceball・','・Ares・']);assert.equal(histories.main.latestName,'・Ares・');
 assert.deepEqual(histories.farm.names,['ms2 F1','Aresfff1','・Icefarm・','Aresf0']);assert.equal(histories.farm.latestName,'Aresf0');
 const main=registry.assessments.find(a=>a.profileId==='・Ares・');
 assert.ok(main&&main.characterKeys.includes(mainOld)&&main.characterKeys.includes(mainNow));
 for(const family of Object.values(families)){
  for(const [key,names] of [[mainOld,['RamONa','Aresツ']],[mainNow,['✗ Ares ✗','・Iceball・']]]){
   const c=family.characters.find(c=>c.characterKey===key);if(!c)continue;
   family.history||=[];
   for(const name of names)if(name!==c.name&&!family.history.some(h=>h.kind==='previous_name'&&h.name===name&&h.characterKey===key))family.history.push({kind:'previous_name',name,characterKey:key});
  }
  for(const c of family.characters)if(c.characterKey===farmKey&&c.relationshipStatus==='current'){
   assert.equal(c.name,'・Icefarm・');c.name='Aresf0';
  }
 }
 const farm=registry.assessments.find(a=>a.profileId===farmId);
 assert.ok(farm&&farm.period==='current'&&farm.characterKeys.length===1&&farm.characterKeys[0]===farmKey);
 assert.equal(farm.label,'・Icefarm・');farm.label='Aresf0';
 const p=out.players.find(p=>p.id===farmId);assert.equal(p.currentName,'・Icefarm・');
 p.currentName='Aresf0';
 p.names=[...new Set([...histories.farm.names.slice(0,-1),...(p.names||[]).filter(n=>n!=='Aresf0'),'Aresf0'])];p.nameHistory=[...p.names];
 // Keep the historical name's direct route and every established ID.
 assert.ok(registry.legacyRoutes['Aresf0'].includes(farm.id)&&registry.legacyRoutes['・Icefarm・'].includes(farm.id));
 validatePopulation(registry,out.players);
 const originalFarm=data.players.find(p=>p.id===farmId);
 const restored=out.players.map(p=>p.id===farmId?{...p,currentName:originalFarm.currentName,names:originalFarm.names,nameHistory:originalFarm.nameHistory}:p);
 assert.deepEqual(restored,data.players);assert.deepEqual(out.events,data.events);assert.deepEqual(out.eventMembership,data.eventMembership);assert.deepEqual(registry.legacyRoutes,data.assessmentRegistry.legacyRoutes);
 return out;
}
module.exports={qualify};
