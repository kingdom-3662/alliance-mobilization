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
  const previous=i===0?[old,confirmed]:[old];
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
 validatePopulation(registry,out.players);
 assert.deepEqual(out.players,data.players);assert.deepEqual(out.events,data.events);assert.deepEqual(out.eventMembership,data.eventMembership);assert.deepEqual(registry.legacyRoutes,data.assessmentRegistry.legacyRoutes);
 return out;
}
module.exports={qualify};
