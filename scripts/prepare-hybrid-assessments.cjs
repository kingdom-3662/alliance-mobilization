// Private allocation and reviewed crosswalk preparation. Not part of runtime.
'use strict';
const crypto=require('node:crypto');
const {validatePopulation}=require('./hybrid-assessment-identity.cjs');
const own=(o,k)=>Object.hasOwn(o,k);
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const exact=(o,keys)=>obj(o)&&Object.keys(o).length===keys.length&&keys.every(k=>own(o,k));
const str=x=>typeof x==='string'&&x.trim().length>0;
const stable=x=>typeof x==='string'&&/^assessment-[a-f0-9]{32}$/.test(x);
const requireThat=(ok,message)=>{if(!ok)throw new Error(message)};
const canonical=x=>Array.isArray(x)?'['+x.map(canonical).join(',')+']':obj(x)?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}':JSON.stringify(x);
const fingerprint=x=>crypto.createHash('sha256').update(canonical(x)).digest('hex');
// Private assessment references must be assigned by reviewed evidence, not generated
// from display names, current physical character, membership or a score.
function prepare({players,manifest,ledger},allocate=()=> 'assessment-'+crypto.randomBytes(16).toString('hex')){
 requireThat(Array.isArray(players)&&players.every(p=>obj(p)&&str(p.id)),'Invalid profile input');
 requireThat(exact(manifest,['schemaVersion','purpose','populationFingerprint','assessments','legacyRoutes'])&&manifest.schemaVersion===1&&manifest.purpose==='private_assessment_crosswalk'&&manifest.populationFingerprint===fingerprint(players)&&Array.isArray(manifest.assessments)&&obj(manifest.legacyRoutes),'Invalid or stale private crosswalk');
 requireThat(exact(ledger,['schemaVersion','allocations'])&&ledger.schemaVersion===1&&obj(ledger.allocations),'Invalid persistent ledger');
 const allocations=new Map(Object.entries(ledger.allocations)),ids=new Set();
 for(const [ref,id] of allocations){
  requireThat(str(ref)&&stable(id)&&!ids.has(id),'Invalid or duplicate existing allocation');ids.add(id);
 }
 const refs=new Set(),assessments=[];
 for(const a of manifest.assessments){
  requireThat(exact(a,['ref','label','role','operation','period','characterKeys','profileId','evidence'])&&str(a.ref)&&!refs.has(a.ref)&&str(a.evidence),'Missing or duplicate qualified assessment reference');
  refs.add(a.ref);
  if(!allocations.has(a.ref)){
   const id=allocate();requireThat(stable(id)&&!ids.has(id),'New assessment ID collision or invalid allocation');
   ids.add(id);allocations.set(a.ref,id);
  }
  const {ref,evidence,...publicFields}=a;
  assessments.push({id:allocations.get(ref),...publicFields});
 }
 const legacyRoutes=Object.create(null);
 for(const [route,targets] of Object.entries(manifest.legacyRoutes)){
  requireThat(Array.isArray(targets)&&targets.every(ref=>refs.has(ref)),'Legacy route refers to an absent assessment');
  legacyRoutes[route]=targets.map(ref=>allocations.get(ref));
 }
 const registry={schemaVersion:1,assessments,legacyRoutes};
 const index=validatePopulation(registry,players);
 // Every existing analytical route must resolve to its own assessment or include
 // that assessment among the explicit historical choices. No silent redirection.
 for(const p of players){
  const result=index.resolve(p.id),matches=result.status==='resolved'?[result.assessment]:result.status==='ambiguous'?result.candidates:[];
  requireThat(matches.some(a=>a.profileId===p.id),'Missing or incorrect analytical profile route');
 }
 // Ledger entries survive retirement. IDs cannot be recycled even when a
 // reference is absent from the current crosswalk.
 return {schemaVersion:1,purpose:'private_assessment_allocation_review',publicationApproved:false,scoringApproved:false,manifestFingerprint:fingerprint(manifest),ledger:{schemaVersion:1,allocations:Object.fromEntries(allocations)},registry};
}
module.exports={prepare,fingerprint};
