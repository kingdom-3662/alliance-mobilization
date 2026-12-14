// Private bridge from reviewed analytical candidate to persistent assessment registry.
'use strict';
const {review}=require('./review-hybrid.cjs');
const {prepare,fingerprint}=require('./prepare-hybrid-assessments.cjs');
const requireThat=(ok,message)=>{if(!ok)throw Error(message);};
function reconcile({data,hybridManifest,analytics,sourceFingerprint,crosswalk,ledger},options={}){
 let candidate=null;
 const impact=review(data,hybridManifest,analytics,sourceFingerprint,options.evaluate,copy=>{candidate=copy});
 requireThat(candidate&&impact.publicationApproved===false&&impact.scoringApproved===false,'Expected private reviewed candidate');
 const result=prepare({players:candidate.players,manifest:crosswalk,ledger},options.allocate);
 const byProfile=new Map(result.registry.assessments.filter(a=>a.profileId!==null).map(a=>[a.profileId,a]));
 // A reviewed group must have a compatible assessment context. Do not silently
 // translate unresolved role into main, farm or team.
 for(const g of impact.lineage){
  const a=byProfile.get(g.id);
  requireThat(a,'Missing reviewed assessment');
  if(g.kind==='joint')requireThat(a.operation==='joint','Joint group context mismatch');
  else if(g.kind==='unresolved')requireThat(a.role==='unqualified'||a.operation==='unqualified','Unresolved group context mismatch');
  else requireThat(a.role===g.kind&&a.operation==='individual','Individual group context mismatch');
 }
 // Old analytical profile links must include every successor that inherited
 // a row, not just the currently displayed name. This catches split histories.
 const index=new Map();
 for(const g of impact.lineage)for(const source of g.sourceProfileIds){
  if(!index.has(source))index.set(source,new Set());
  index.get(source).add(byProfile.get(g.id).id);
 }
 for(const p of data.players){
  const expected=index.get(p.id)||new Set([byProfile.get(p.id)?.id]);
  const actual=result.registry.legacyRoutes[p.id]||[];
  requireThat([...expected].every(id=>id&&actual.includes(id)),'Incomplete historical route lineage');
 }
 const eventLinks=candidate.events.flatMap(e=>e.rows.map((r,rowIndex)=>{
  const a=byProfile.get(r.playerId);
  requireThat(a,'Unmapped recorded event result');
  return {eventId:e.id,rowIndex,assessmentId:a.id,included:r.includeInPlayerStats!==false};
 }));
 requireThat(eventLinks.length===impact.summary.rawRows,'Incomplete event-result crosswalk');
 return {schemaVersion:1,purpose:'private_hybrid_crosswalk_review',publicationApproved:false,scoringApproved:false,sourceFingerprint,impactFingerprint:fingerprint(impact),populationFingerprint:fingerprint(candidate.players),impact,allocation:result,eventLinks};
}
module.exports={reconcile};
