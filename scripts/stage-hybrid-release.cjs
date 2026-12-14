// Apply only an explicitly approved minimal projection; private evidence never enters deployment.
'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const {review}=require('./review-hybrid.cjs');
const {fingerprint}=require('./prepare-hybrid-assessments.cjs');
const {validatePopulation}=require('./hybrid-assessment-identity.cjs');
const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
const requireThat=(ok,message)=>{if(!ok)throw Error(message);};
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
function projectFamilies(base,candidate,registry,lineage){
 const old=base.characterFamilies?.profiles||{},profiles=Object.create(null),byProfile=new Map(registry.assessments.filter(a=>a.profileId!==null).map(a=>[a.profileId,a]));
 // Relationship records describe the approved character/operator context, not
 // the assessment period of the page displaying them. Resolve links by exact
 // opaque character key, role and relationship status, never by display name.
 const currentByKey=new Map();
 for(const a of registry.assessments)if(a.period==='current')for(const key of a.characterKeys){
  if(!currentByKey.has(key))currentByKey.set(key,[]);
  currentByKey.get(key).push(a);
 }
 const groups=new Map(lineage.map(g=>[g.id,g.sourceProfileIds]));
 const successors=new Map();
 for(const a of byProfile.values())for(const id of groups.get(a.profileId)||[a.profileId]){if(!successors.has(id))successors.set(id,[]);successors.get(id).push(a);}
 for(const p of candidate.players){
  const a=byProfile.get(p.id);
  let source=old[p.id]||(groups.get(p.id)||[]).map(id=>old[id]).find(Boolean);
  // A previous individual assessment of a currently joint character may
  // have no old profile of its own. Use only its exact approved current
  // team counterpart, when unambiguous. Do not copy unrelated families.
  if(!source&&a.period==='historical'&&a.characterKeys.length===1){
   const key=a.characterKeys[0],joint=(currentByKey.get(key)||[]).filter(x=>x.operation==='joint'&&x.profileId!==null);
   if(joint.length===1){
    const f=old[joint[0].profileId];
    if(f?.teams?.some(t=>t.status==='current'&&!t.dissolved&&t.jointCharacters?.includes(key)))source=f;
   }
  }
  if(!source)continue;
  const family=JSON.parse(JSON.stringify(source));
  delete family.currentGovernorId;
  let selected=family.characters.find(c=>c.characterKey===family.currentCharacterKey&&a.characterKeys.includes(c.characterKey));
  if(!selected)selected=family.characters.find(c=>a.characterKeys.includes(c.characterKey)&&c.name===a.label)||family.characters.find(c=>a.characterKeys.includes(c.characterKey)&&c.relationshipStatus==='current')||family.characters.find(c=>a.characterKeys.includes(c.characterKey));
  for(const c of family.characters){
   delete c.governorId;
   const status=c.relationshipStatus||'current';
   const oldId=c.profileId;
   delete c.profileId;
   if(status==='current'){
    const matches=(currentByKey.get(c.characterKey)||[]).filter(x=>x.role===c.role);
    // A current character with no recorded results is deliberately unlinked.
    if(matches.length===1&&matches[0].profileId!==null)c.profileId=matches[0].profileId;
    else if(!matches.length&&oldId!==undefined){
     const unresolved=(successors.get(oldId)||[]).filter(x=>x.period==='unqualified'&&x.characterKeys.includes(c.characterKey));
     if(unresolved.length===1)c.profileId=unresolved[0].profileId;
    }
   }else if(oldId!==undefined){
    const matches=(successors.get(oldId)||[]).filter(x=>x.characterKeys.includes(c.characterKey));
    const preferred=matches.filter(x=>x.period===status&&x.role===c.role);
    if(preferred.length===1)c.profileId=preferred[0].profileId;
    else if(status==='confirmed'&&matches.length===1)c.profileId=matches[0].profileId;
   }
  }
  for(const h of family.history||[])delete h.governorId;
  // Selection identifies the physical character under discussion, not its
  // current operator or role. Keep all approved relationship facts intact.
  if(selected){
   family.currentCharacterKey=selected.characterKey;
   if((selected.relationshipStatus||'current')==='historical'&&a.period==='historical'&&a.role===selected.role)selected.profileId=p.id;
  }
  else delete family.currentCharacterKey;
  profiles[p.id]=family;
 }
 return {...base.characterFamilies,profiles};
}
function stage(raw,release,analytics,{preview=false}={}){
 requireThat(exact(release,['schemaVersion','publicationApproved','scoringApproved','sourceFingerprint','analyticsFingerprint','populationFingerprint','analysisFingerprint','groups','registry'])&&release.schemaVersion===1&&release.sourceFingerprint===digest(raw)&&release.analyticsFingerprint===digest(analytics),'Invalid or stale hybrid release');
 requireThat(preview?release.publicationApproved===false&&release.scoringApproved===false:release.publicationApproved===true&&release.scoringApproved===true,'Hybrid release is not explicitly approved');
 const m=/^window\.ALLIANCE_DATA\s*=\s*([\s\S]*);\s*$/.exec(raw);requireThat(m,'Expected approved deployed baseline');const data=JSON.parse(m[1]);
 requireThat(Array.isArray(release.groups),'Missing release groups');
 const groups=release.groups.map(g=>{requireThat(exact(g,['id','label','kind','rows','membership'])&&Array.isArray(g.rows),'Invalid release group');return {...g,rows:g.rows.map(r=>{requireThat(exact(r,['eventId','rowIndex','include'])&&Number.isInteger(r.rowIndex),'Invalid release row selector');const row=data.events.find(e=>e.id===r.eventId)?.rows[r.rowIndex];requireThat(row,'Missing release row');return {...r,expectedRow:row,evidence:'Qualified minimal release selector'};})};});
 let candidate;const impact=review(data,{schemaVersion:1,purpose:'private_hybrid_review_only',sourceFingerprint:release.sourceFingerprint,analyticsFingerprint:release.analyticsFingerprint,groups,unresolved:[]},analytics,release.sourceFingerprint,undefined,c=>candidate=c);
 requireThat(fingerprint(candidate.players)===release.populationFingerprint&&fingerprint(impact.candidate)===release.analysisFingerprint,'Reviewed candidate population or analytics differ');
 const index=validatePopulation(release.registry,candidate.players),byProfile=new Map(release.registry.assessments.filter(a=>a.profileId!==null).map(a=>[a.profileId,a]));
 for(const p of candidate.players)requireThat((release.registry.legacyRoutes[p.id]||[]).includes(byProfile.get(p.id).id),'Missing analytical route');
 for(const g of impact.lineage){const a=byProfile.get(g.id);requireThat(a&& (g.kind==='joint'?a.operation==='joint':g.kind==='unresolved'?a.role==='unqualified'||a.operation==='unqualified':a.role===g.kind&&a.operation==='individual'),'Assessment context mismatch');for(const id of g.sourceProfileIds)requireThat((release.registry.legacyRoutes[id]||[]).includes(a.id),'Incomplete historical route');}
 for(const e of candidate.events)for(const r of e.rows)requireThat(byProfile.has(r.playerId),'Unmapped event result');
 const current=new Set(candidate.players.map(p=>p.id)),redirects=Object.create(null),retired=new Set();
 for(const id of new Set([...Object.keys(data.profileRedirects||{}),...(data.retiredProfileIds||[]),...data.players.map(p=>p.id)]))if(!current.has(id)){
  const r=index.resolve(id);if(r.status==='resolved'&&r.assessment.profileId!==null)redirects[id]=r.assessment.profileId;else retired.add(id);
 }
 return {...candidate,assessmentRegistry:release.registry,profileRedirects:redirects,retiredProfileIds:[...retired],characterFamilies:projectFamilies(data,candidate,release.registry,impact.lineage)};
}
if(require.main===module){const [source,projection,out]=process.argv.slice(2);requireThat(process.argv.length===5&&path.resolve(source)!==path.resolve(out),'Usage: node scripts/stage-hybrid-release.cjs approved-baseline.js hybrid-release.json new-data.js');const data=stage(fs.readFileSync(source,'utf8'),JSON.parse(fs.readFileSync(projection,'utf8')),fs.readFileSync(path.join(__dirname,'../analytics.js'),'utf8'));fs.writeFileSync(out,'window.ALLIANCE_DATA = '+JSON.stringify(data)+';',{flag:'wx'});console.log('Explicitly approved hybrid release staged.');}
module.exports={stage};
