// Approved public release construction. Private inputs are read only by prepare.
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const {review,evaluate}=require('./review-ownership.cjs');
const root=path.resolve(__dirname,'..');
const requireThat=(ok,message)=>{if(!ok)throw Error(message)};
const canonical=x=>Array.isArray(x)?'['+x.map(canonical).join(',')+']':x!==null&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}':JSON.stringify(x);
const digest=x=>crypto.createHash('sha256').update(x).digest('hex');
const hashObject=x=>digest(canonical(x));
const same=(a,b)=>canonical(a)===canonical(b);
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const exact=(x,keys)=>object(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const fields=(x,required,optional=[])=>object(x)&&required.every(k=>Object.hasOwn(x,k))&&Object.keys(x).every(k=>required.includes(k)||optional.includes(k));
const nonempty=x=>typeof x==='string'&&x.trim().length>0;
const publicId=x=>typeof x==='string'&&/^profile-[a-f0-9]{32}$/.test(x);
const statuses=new Set(['confirmed_member','confirmed_outside','likely_member','likely_outside','observed_member','uncertain','before_joining','after_leaving','outside_ownership']);
const outsideStatuses=new Set(['confirmed_outside','likely_outside','before_joining','after_leaving','outside_ownership']);
const rowKey=(eventId,i)=>JSON.stringify([eventId,i]);
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
function readSource(raw){
 const text=raw.toString('utf8'),match=/^window\.ALLIANCE_DATA\s*=\s*([\s\S]*);\s*$/.exec(text);
 requireThat(match,'Expected generated JSON data.js');
 return JSON.parse(match[1]);
}
function familyContract(families,ids){
 requireThat(object(families),'Invalid character-family selection');
 const opaque=x=>typeof x==='string'&&/^character-[a-f0-9]{32}$/.test(x);
 for(const [id,f] of Object.entries(families)){
  requireThat(ids.has(id)&&fields(f,['characters'],['currentGovernorId','currentCharacterKey','history','teams'])&&Array.isArray(f.characters)&&f.characters.length,'Invalid family profile');
  const governors=new Set(),keys=new Set();
  for(const c of f.characters){
   requireThat(fields(c,['name','role'],['governorId','characterKey','profileId','relationshipStatus','from','until'])&&nonempty(c.name)&&['main','secondary','farm','unknown'].includes(c.role)&&(!Object.hasOwn(c,'profileId')||ids.has(c.profileId)),'Invalid family character or unapproved field');
   requireThat((!Object.hasOwn(c,'relationshipStatus')||['current','confirmed','historical'].includes(c.relationshipStatus))&&(!Object.hasOwn(c,'from')||date(c.from))&&(!Object.hasOwn(c,'until')||date(c.until))&&(!c.from||!c.until||c.from<=c.until)&&(!c.until||c.relationshipStatus==='historical'),'Invalid relationship status or dates');
   requireThat(!Object.hasOwn(c,'governorId')||typeof c.governorId==='string'&&/^[1-9]\d*$/.test(c.governorId)&&!governors.has(c.governorId),'Invalid or duplicate governor ID');
   requireThat(!Object.hasOwn(c,'characterKey')||opaque(c.characterKey),'Invalid public character key');
   const key=c.characterKey||c.governorId;
   requireThat(key&&!keys.has(key),'Missing or duplicate public character key');
   keys.add(key);if(c.governorId)governors.add(c.governorId);
  }
  requireThat(!Object.hasOwn(f,'currentGovernorId')||governors.has(f.currentGovernorId),'Invalid current governor');
  requireThat(!Object.hasOwn(f,'currentCharacterKey')||keys.has(f.currentCharacterKey),'Invalid current character key');
  requireThat(!Object.hasOwn(f,'currentCharacterKey')||!Object.hasOwn(f,'currentGovernorId')||f.characters.some(c=>(c.characterKey||c.governorId)===f.currentCharacterKey&&c.governorId===f.currentGovernorId),'Conflicting current character references');
  if(Object.hasOwn(f,'history')){
   requireThat(Array.isArray(f.history),'Invalid family history');
   for(const h of f.history){
    requireThat(fields(h,['kind','name'],['governorId','characterKey','from','until','operation','direction','counterparty'])&&['previous_name','previous_owner','role_changed','transferred','joined','left','rejoined','operation_changed'].includes(h.kind)&&nonempty(h.name)&&(!Object.hasOwn(h,'governorId')||governors.has(h.governorId))&&(!Object.hasOwn(h,'characterKey')||keys.has(h.characterKey))&&(!Object.hasOwn(h,'from')||date(h.from))&&(!Object.hasOwn(h,'until')||date(h.until))&&(!h.from||!h.until||h.from<=h.until),'Invalid family history entry or unapproved field');
    requireThat(!Object.hasOwn(h,'characterKey')||!Object.hasOwn(h,'governorId')||f.characters.some(c=>(c.characterKey||c.governorId)===h.characterKey&&c.governorId===h.governorId),'Conflicting history references');
    requireThat((!Object.hasOwn(h,'direction')&&!Object.hasOwn(h,'counterparty'))||(h.kind==='transferred'&&['from','to'].includes(h.direction)&&nonempty(h.counterparty)),'Invalid transfer direction or counterparty');
    requireThat(h.kind==='operation_changed'?['joint','individual'].includes(h.operation)&&(Object.hasOwn(h,'characterKey')||Object.hasOwn(h,'governorId')):!Object.hasOwn(h,'operation'),'Invalid operation history');
   }
  }
  if(Object.hasOwn(f,'teams')){
   requireThat(Array.isArray(f.teams),'Invalid family teams');
   for(const t of f.teams){
    requireThat(fields(t,['name','status'],['operation','dissolved','members','jointCharacters','established','dissolvedOn'])&&nonempty(t.name)&&['current','former'].includes(t.status)&&(!Object.hasOwn(t,'operation')||['joint','individual'].includes(t.operation))&&(!Object.hasOwn(t,'dissolved')||typeof t.dissolved==='boolean'),'Invalid team or unapproved field');
    requireThat(!t.dissolved||t.status==='former','Dissolved team cannot be current');
    requireThat(!Object.hasOwn(t,'members')||Array.isArray(t.members)&&t.members.every(nonempty)&&new Set(t.members).size===t.members.length,'Invalid team member labels');
    requireThat(!Object.hasOwn(t,'jointCharacters')||Array.isArray(t.jointCharacters)&&t.jointCharacters.every(k=>keys.has(k))&&new Set(t.jointCharacters).size===t.jointCharacters.length&&t.operation!=='individual','Invalid jointly operated character references');
    requireThat((!Object.hasOwn(t,'established')||date(t.established))&&(!Object.hasOwn(t,'dissolvedOn')||t.dissolved===true&&date(t.dissolvedOn))&&(!t.established||!t.dissolvedOn||t.established<=t.dissolvedOn),'Invalid team dates');
   }
  }
 }
}
function makeProfile(id,label,results){
 const names=[...new Set(results.map(r=>r.displayName))].filter(n=>n!==label);names.push(label);
 const n=results.length,points=results.reduce((s,r)=>s+r.points,0),ranks=results.map(r=>r.rank).filter(Number.isFinite);
 const avg=xs=>xs.length?Number((xs.reduce((s,x)=>s+x,0)/xs.length).toFixed(1)):0;
 return {id,currentName:label,names,nameHistory:names,events:results,totalPoints:points,averagePoints:avg(results.map(r=>r.points)),eventsParticipated:n,questsCompleted:results.reduce((s,r)=>s+r.completed,0),bestPoints:n?Math.max(...results.map(r=>r.points)):0,bestRank:ranks.length?Math.min(...ranks):null,averageRank:avg(ranks),averagePPQ:avg(results.map(r=>r.ppq))};
}
function apply(data,release,fingerprint,analyticsFingerprint){
 requireThat(exact(release,['schemaVersion','sourceFingerprint','analyticsFingerprint','publicationApproved','scoringApproved','familyPublicationApproved','periods','redirects','families'])&&release.schemaVersion===1&&release.sourceFingerprint===fingerprint&&release.analyticsFingerprint===analyticsFingerprint&&release.publicationApproved===true&&release.scoringApproved===true&&typeof release.familyPublicationApproved==='boolean','Stale, unapproved or invalid release');
 requireThat(Array.isArray(release.periods)&&object(release.redirects)&&object(release.families)&&(release.familyPublicationApproved||!Object.keys(release.families).length),'Invalid public release structure or unapproved family fields');
 requireThat(!data.eventMembership&&!data.characterFamilies&&!data.profileRedirects&&!data.retiredProfileIds,'Expected baseline data');
 const players=new Map(data.players.map(p=>[String(p.id),p])),events=new Map(data.events.map(e=>[String(e.id),e])),original=canonical(data);
 const rows=new Map(),bySource=new Map(),records=new Map(),assigned=new Map(),groups=new Map(),touched=new Set(),newPlayers=[],membership=Object.create(null);
 for(const p of data.players)for(const r of p.events)records.set(rowKey(String(p.id),String(r.eventId)),r);
 for(const [eid,e] of events)e.rows.forEach((r,i)=>{
  const k=rowKey(eid,i),pid=String(r.playerId);rows.set(k,r);
  if(!bySource.has(pid))bySource.set(pid,[]);bySource.get(pid).push(k);
 });
 for(const g of release.periods){
  requireThat(exact(g,['id','label','rows','events'])&&publicId(g.id)&&!players.has(g.id)&&!groups.has(g.id)&&nonempty(g.label)&&Array.isArray(g.rows)&&g.rows.length&&object(g.events)&&Object.keys(g.events).length===events.size&&[...events.keys()].every(id=>Object.hasOwn(g.events,id)&&statuses.has(g.events[id])),'Invalid public period');
  groups.set(g.id,g);const result=[],seen=new Set();
  for(const ref of g.rows){
   requireThat(exact(ref,['eventId','rowIndex'])&&typeof ref.eventId==='string'&&Number.isInteger(ref.rowIndex),'Invalid release row selector');
   const k=rowKey(ref.eventId,ref.rowIndex),r=rows.get(k);requireThat(r&&!assigned.has(k)&&!seen.has(ref.eventId)&&!outsideStatuses.has(g.events[ref.eventId]),'Duplicate, missing or ineligible release row');
   assigned.set(k,g.id);seen.add(ref.eventId);const pid=String(r.playerId);touched.add(pid);
   if(r.includeInPlayerStats!==false){
    const old=records.get(rowKey(pid,ref.eventId));
    requireThat(old&&['rank','points','started','completed','ppq','displayName'].every(f=>same(old[f],r[f])),'Raw row and profile result differ');
    result.push(old);
   }
  }
  result.sort((a,b)=>[...events.keys()].indexOf(String(a.eventId))-[...events.keys()].indexOf(String(b.eventId)));
  newPlayers.push(makeProfile(g.id,g.label,result));membership[g.id]=g.events;
 }
 for(const pid of touched)requireThat(bySource.get(pid).every(k=>assigned.has(k)),'Partial legacy partition');
 const retained=data.players.filter(p=>!touched.has(String(p.id)));
 for(const p of retained)membership[String(p.id)]='legacy';
 const outputPlayers=[...retained,...newPlayers],ids=new Set(outputPlayers.map(p=>String(p.id)));
 const redirects=Object.create(null);
 for(const [old,id] of Object.entries(release.redirects)){
  requireThat(touched.has(old)&&players.has(old)&&groups.has(id)&&bySource.get(old).every(k=>assigned.get(k)===id),'Redirect would cross a split history or unknown profile');
  redirects[old]=id;
 }
 const retired=[...touched].filter(id=>players.has(id)&&!Object.hasOwn(redirects,id));
 const outputEvents=data.events.map(e=>{
  const mapped=e.rows.map((r,i)=>assigned.has(rowKey(String(e.id),i))?{...r,playerId:assigned.get(rowKey(String(e.id),i))}:r);
  const best=mapped.reduce((b,r)=>!b||r.points>b.points?r:b,null);
  return {...e,rows:mapped,topPlayer:best?best.playerId:'',topPlayerId:best?best.playerId:''};
 });
 familyContract(release.families,ids);
 // Do not preserve old alias chains which cross ownership boundaries.
 const touchedNames=new Set([...touched].flatMap(id=>[id,...(players.get(id)?.names||[])]));
 const nameChains=(data.nameChains||[]).filter(c=>![c.currentName,...c.formerNames].some(n=>touchedNames.has(n)));
 const nameChanges=(data.nameChanges||[]).filter(c=>![c.oldName,c.newName,c.canonical].some(n=>touchedNames.has(n)));
 requireThat(outputPlayers.reduce((s,p)=>s+p.events.length,0)===data.players.reduce((s,p)=>s+p.events.length,0),'Included result count changed');
 requireThat(canonical(data)===original,'Source was modified');
 return {...data,events:outputEvents,players:outputPlayers.sort((a,b)=>b.totalPoints-a.totalPoints||a.currentName.localeCompare(b.currentName)),nameChains,nameChanges,eventMembership:{schemaVersion:2,publicationApproved:true,scoringApproved:true,profiles:membership},profileRedirects:redirects,retiredProfileIds:retired,...(Object.keys(release.families).length?{characterFamilies:{schemaVersion:1,publicationApproved:true,profiles:release.families}}:{})};
}
function prepare(data,manifest,approval,analytics,fingerprint){
 const report=review(data,manifest,analytics,fingerprint);
 requireThat(exact(approval,['schemaVersion','sourceFingerprint','manifestFingerprint','impactFingerprint','analyticsFingerprint','publicationApproved','scoringApproved','familyPublicationApproved','periodIds','redirects','families'])&&approval.schemaVersion===1&&approval.sourceFingerprint===fingerprint&&approval.manifestFingerprint===hashObject(manifest)&&approval.impactFingerprint===hashObject(report)&&approval.analyticsFingerprint===digest(analytics)&&approval.publicationApproved===true&&approval.scoringApproved===true&&typeof approval.familyPublicationApproved==='boolean','Explicit approval must match current source, private manifest, impact and analytics');
 requireThat(object(approval.periodIds)&&Object.keys(approval.periodIds).length===manifest.groups.length&&manifest.groups.every(g=>Object.hasOwn(approval.periodIds,g.id)&&publicId(approval.periodIds[g.id])),'Missing explicit stable public IDs');
 requireThat(object(approval.redirects)&&object(approval.families)&&(approval.familyPublicationApproved||!Object.keys(approval.families).length),'Family publication not approved');
 const release={schemaVersion:1,sourceFingerprint:fingerprint,analyticsFingerprint:digest(analytics),publicationApproved:true,scoringApproved:true,familyPublicationApproved:approval.familyPublicationApproved,periods:manifest.groups.map(g=>({id:approval.periodIds[g.id],label:g.label,rows:g.rows.map(r=>({eventId:r.eventId,rowIndex:r.rowIndex})),events:Object.fromEntries(Object.entries(g.events).map(([id,e])=>[id,e.status]))})),redirects:approval.redirects,families:approval.families};
 const output=apply(data,release,fingerprint,digest(analytics)),actual=evaluate(output,analytics);
 for(const kind of ['profiles','signals']){
  const byId=new Map(actual[kind].map(p=>[p.id,p]));
  requireThat(byId.size===report.candidate[kind].length,'Public cohort differs from reviewed impact');
  for(const p of report.candidate[kind]){
   const id=Object.hasOwn(approval.periodIds,p.id)?approval.periodIds[p.id]:p.id;
   requireThat(same({...p,id},byId.get(id)),'Public assessment differs from approved impact');
  }
 }
 return release;
}
// Preserve the exact approved historical release. New event rows are never
// assigned to a reviewed ownership period based on a display name alone.
function appendApproved(data,release,baselineRaw,analyticsFingerprint){
 const baseline=readSource(baselineRaw),approved=apply(baseline,release,digest(baselineRaw),analyticsFingerprint);
 requireThat(data.kingdom===baseline.kingdom&&same(data.nameChains,baseline.nameChains)&&same(data.nameChanges,baseline.nameChanges),'Historical identity mapping changed');
 // Explicitly approved mobile/desktop display correction for this one
 // physical character. Compare every other field against the frozen baseline.
 const chess={id:'ᵂᴵMrChess',mobile:'Mr Chess',canonical:'亗Mr Chess亗',event:'november-2026'};
 const historicalEvents=JSON.parse(JSON.stringify(data.events.slice(0,baseline.events.length)));
 const chessEvent=historicalEvents.find(e=>e.id===chess.event),originalChessEvent=baseline.events.find(e=>e.id===chess.event);
 const originalChessRow=originalChessEvent?.rows.find(r=>r.displayName===chess.mobile);
 const chessRows=chessEvent?.rows.filter(r=>[chess.mobile,chess.canonical].includes(r.displayName))||[];
 requireThat(originalChessRow&&chessRows.length===1,'Missing or ambiguous approved November Chess observation');
 const chessRow=chessRows[0],chessName=chessRow.displayName;
 requireThat(chessRow.name===chessName&&chessRow.playerId===chessName,'Unexpected November Chess identity');
 Object.assign(chessRow,{name:chess.mobile,displayName:chess.mobile,playerId:chess.mobile});
 requireThat(data.events.length>=baseline.events.length&&same(historicalEvents,baseline.events),'Historical event rows or metadata changed; explicit review required');
 const eventIds=new Set(baseline.events.map(e=>String(e.id)));
 const historicalNames=new Set(),reviewedNames=new Set(),legacy=new Map(),output=new Map();
 for(const p of baseline.players)for(const n of [p.id,p.currentName,...p.names])historicalNames.add(String(n));
 for(const p of approved.players){
  const id=String(p.id);output.set(id,{...p,events:p.events.slice()});
  if(approved.eventMembership.profiles[id]==='legacy'&&id===p.currentName)legacy.set(id,p);
  else for(const n of [id,p.currentName,...p.names])reviewedNames.add(String(n));
 }
 for(const id of [...approved.retiredProfileIds,...Object.keys(approved.profileRedirects)])reviewedNames.add(id);
 // Names reused by different qualified physical characters are not safe joins.
 const keysByName=new Map();
 for(const f of Object.values(release.families))for(const c of f.characters){
  const keys=keysByName.get(c.name)||new Set();keys.add(c.characterKey||c.governorId);keysByName.set(c.name,keys);
 }
 const membership={...approved.eventMembership.profiles},events=approved.events.slice(),pending=new Set(),changed=new Set();
 const qualificationPath=path.join(root,'december-2026-qualification.json');
 const qualification=fs.existsSync(qualificationPath)?JSON.parse(fs.readFileSync(qualificationPath,'utf8')):null;
 if(qualification)requireThat(qualification.schemaVersion===1&&qualification.publicationApproved===true&&object(qualification.assignments)&&Array.isArray(qualification.newFamilies)&&Array.isArray(qualification.existingFamilyLinks)&&Array.isArray(qualification.transfers),'Invalid appended-event qualification');
 const applied=new Set(),renamed=new Map();
 // Consolidate the single confirmed historical observation, not any other
 // case-insensitive Chess name. Keep the approved baseline immutable.
 const chessTarget=output.get(chess.id),chessAlias=output.get(chess.mobile);
 requireThat(chessTarget&&chessAlias&&chessAlias.events.length===1&&chessAlias.events[0].eventId===chess.event&&membership[chess.id]==='legacy'&&membership[chess.mobile]==='legacy'&&!chessTarget.events.some(r=>r.eventId===chess.event),'Unexpected Chess historical profile partition');
 const chessResult=chessAlias.events[0];
 requireThat(['rank','points','started','completed','ppq','displayName'].every(k=>same(chessResult[k],originalChessRow[k])),'Chess historical result mismatch');
 chessTarget.events.push({...chessResult,displayName:chess.canonical});
 output.delete(chess.mobile);legacy.delete(chess.mobile);delete membership[chess.mobile];
 changed.add(chess.id);renamed.set(chess.id,chess.canonical);
 const chessIndex=events.findIndex(e=>e.id===chess.event);
 events[chessIndex]={...events[chessIndex],rows:events[chessIndex].rows.map(r=>r.playerId===chess.mobile?{...r,name:chess.canonical,displayName:chess.canonical,playerId:chess.id}:r)};
 const profileRedirects={...approved.profileRedirects,[chess.mobile]:chess.id,[chess.canonical]:chess.id};
 const resultFields=['rank','points','started','completed','ppq','displayName'];
 for(const e of data.events.slice(baseline.events.length)){
  const eid=String(e.id);requireThat(!eventIds.has(eid),'Duplicate appended event');eventIds.add(eid);
  for(const [id,status] of Object.entries(membership))if(status!=='legacy')membership[id]={...status,[eid]:'uncertain'};
  const seen=new Set(),mapped=e.rows.map(r=>{
   let name=r.displayName;
   requireThat(nonempty(name)&&r.playerId===name&&r.name===name,'Appended result requires exact observed name');
   requireThat(Number.isFinite(r.points)&&r.points>=0&&Number.isInteger(r.started)&&Number.isInteger(r.completed)&&r.completed>=0&&r.started>=r.completed&&Number.isFinite(r.ppq)&&r.ppq>=0,'Invalid appended result');
   const corrections=qualification?.eventId===eid?qualification.transcriptionCorrections||{}:{};
   if(Object.hasOwn(corrections,name)){
    const corrected=corrections[name];
    requireThat(nonempty(corrected)&&!output.has(corrected)&&!historicalNames.has(corrected)&&!reviewedNames.has(corrected),'Transcription correction conflicts with an existing identity');
    name=corrected;r={...r,name,displayName:name};
   }
   // Both device renderings are accepted for the explicitly qualified December row.
   const qualificationName=eid==='december-2026'&&name===chess.mobile?chess.canonical:name;
   const assignment=qualification?.eventId===eid&&Object.hasOwn(qualification.assignments,qualificationName)?qualification.assignments[qualificationName]:null;
   if(assignment&&qualificationName!==name){name=qualificationName;r={...r,name,displayName:name};}
   if(assignment){
    requireThat(!applied.has(name)&&output.has(assignment.profileId)&&['continuity','rename','transcription'].includes(assignment.kind)&&r.includeInPlayerStats!==false,'Invalid or duplicate qualified result');
    applied.add(name);
    if(assignment.name){requireThat(nonempty(assignment.name),'Invalid qualified name');if(assignment.kind==='transcription')r={...r,name:assignment.name,displayName:assignment.name};renamed.set(assignment.profileId,assignment.name);name=assignment.name;}
   }
   const uncertain=!assignment&&(reviewedNames.has(name)||(!legacy.has(name)&&historicalNames.has(name))||(keysByName.get(name)?.size||0)>1);
   // Keep ambiguous rows separately addressable unless explicitly qualified.
   const id=assignment?assignment.profileId:uncertain?'unreviewed-'+digest(JSON.stringify([eid,name])).slice(0,32):name;
   if(uncertain)pending.add(eid+': '+name);
   if(assignment&&membership[id]!=='legacy')membership[id][eid]='observed_member';
   requireThat(r.includeInPlayerStats===false||!seen.has(id),'Duplicate included appended result');
   if(r.includeInPlayerStats!==false){
    seen.add(id);
    if(!output.has(id)){
     output.set(id,makeProfile(id,name,[]));
     membership[id]=uncertain?Object.fromEntries([...eventIds].map(k=>[k,k===eid?'observed_member':'uncertain'])):'legacy';
    }
    const p=output.get(id);p.events.push({eventId:eid,event:e.name,...Object.fromEntries(resultFields.map(k=>[k,r[k]]))});changed.add(id);
   }else if(!output.has(id)){
    // An excluded event row still needs a resolvable public route.
    output.set(id,makeProfile(id,name,[]));membership[id]=uncertain?Object.fromEntries([...eventIds].map(k=>[k,'uncertain'])):'legacy';
   }
   return {...r,playerId:id};
  });
  const best=mapped.reduce((b,r)=>!b||r.points>b.points?r:b,null);
  events.push({...e,rows:mapped,topPlayer:best?best.playerId:'',topPlayerId:best?best.playerId:''});
 }
 const players=[...output.values()].map(p=>{
  if(!changed.has(p.id))return p;
  const label=renamed.get(p.id)||p.currentName,rebuilt=makeProfile(p.id,label,p.events);
  const names=[...new Set([...p.names,...rebuilt.names])].filter(n=>n!==label);names.push(label);
  return {...rebuilt,names,nameHistory:names};
 }).sort((a,b)=>b.totalPoints-a.totalPoints||a.currentName.localeCompare(b.currentName));
 const included=events.reduce((n,e)=>n+e.rows.filter(r=>r.includeInPlayerStats!==false).length,0);
 requireThat(players.reduce((n,p)=>n+p.events.length,0)===included,'Appended included result count changed');
 const families=JSON.parse(JSON.stringify(release.families)),playerIds=new Set(players.map(p=>String(p.id)));
 if(qualification&&eventIds.has(qualification.eventId)){
  requireThat(applied.size===Object.keys(qualification.assignments).length,'Missing qualified December result');
  const qrows=events.find(e=>e.id===qualification.eventId).rows,byName=new Map(qrows.map(r=>[r.displayName,r.playerId]));
  // Update current character labels on all copies of the same physical family record.
  for(const [id,label] of renamed){
   const f=families[id],key=f?.currentCharacterKey;
   if(!key)continue;
   for(const family of Object.values(families))for(const c of family.characters)if(c.characterKey===key&&c.relationshipStatus!=='historical'&&c.name!==label){
    if(qualification.assignments[label]?.kind==='rename'||id==='ᵂᴵMrChess'){
     family.history=family.history||[];
     if(!family.history.some(h=>h.kind==='previous_name'&&h.name===c.name&&h.characterKey===key))family.history.push({kind:'previous_name',name:c.name,characterKey:key});
    }
    c.name=label;c.profileId=id;
   }
  }
  for(const name of qualification.existingFamilyLinks){
   const id=byName.get(name);requireThat(id&&playerIds.has(id),'Missing newly recorded family character');
   const matches=Object.values(families).flatMap(f=>f.characters.filter(c=>c.name===name&&c.relationshipStatus==='current'));
   const keys=new Set(matches.map(c=>c.characterKey));requireThat(keys.size===1,'Existing family link is ambiguous');
   const key=[...keys][0];let template;
   for(const f of Object.values(families))for(const c of f.characters)if(c.characterKey===key&&c.relationshipStatus==='current'){c.profileId=id;template=f;}
   requireThat(template&&!families[id],'Conflicting new family profile');
   const linked=JSON.parse(JSON.stringify(template));delete linked.currentGovernorId;linked.currentCharacterKey=key;families[id]=linked;
  }
  // Existing family links added in sequence must be synchronized in every copy.
  for(const name of qualification.existingFamilyLinks)for(const f of Object.values(families))for(const c of f.characters)if(c.name===name&&c.relationshipStatus==='current')c.profileId=byName.get(name);
  for(const group of qualification.newFamilies){
   requireThat(Array.isArray(group)&&group.filter(c=>c.role==='main').length===1,'Invalid new family');
   const characters=group.map(c=>{const id=byName.get(c.name);requireThat(id&&playerIds.has(id)&&!families[id]&&['main','secondary','farm'].includes(c.role),'New family conflicts with existing profile');return {name:c.name,role:c.role,profileId:id,characterKey:'character-'+digest('qualified-december-family:'+id).slice(0,32),relationshipStatus:'current'};});
   for(const c of characters)families[c.profileId]={characters:JSON.parse(JSON.stringify(characters)),currentCharacterKey:c.characterKey};
  }
  for(const t of qualification.transfers){
   requireThat(playerIds.has(t.from)&&playerIds.has(t.to)&&t.from!==t.to&&!families[t.from]&&!families[t.to],'Transfer conflicts with existing profiles');
   const key='character-'+digest('qualified-december-transfer:'+t.from).slice(0,32);
   families[t.from]={characters:[{name:t.from,role:'main',characterKey:key,relationshipStatus:'historical',profileId:t.from}],history:[{kind:'transferred',name:t.from,characterKey:key,direction:'to',counterparty:t.to}]};
   families[t.to]={characters:[{name:t.to,role:'main',characterKey:key,relationshipStatus:'current',profileId:t.to}],currentCharacterKey:key,history:[{kind:'previous_name',name:t.from,characterKey:key},{kind:'transferred',name:t.to,characterKey:key,direction:'from',counterparty:t.from}]};
  }
 }
 familyContract(families,playerIds);
 console.log('Append-only publication: '+(events.length-baseline.events.length)+' new events; '+pending.size+' ownership/name conflicts kept separate for review.');
 for(const item of pending)console.log('Review unresolved result: '+item);
 return {...approved,events,players,updatedFromWorkbook:data.updatedFromWorkbook,averagePPQ:data.averagePPQ,eventMembership:{...approved.eventMembership,profiles:membership},profileRedirects,characterFamilies:{...approved.characterFamilies,profiles:families}};
}
function privatePath(file){
 const p=path.resolve(file),parent=fs.realpathSync(path.dirname(p)),resolved=path.join(parent,path.basename(p)),rel=path.relative(fs.realpathSync(root),resolved);
 requireThat(rel&&(rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel)),'Private input and output must be outside checkout');
 requireThat(!fs.existsSync(p)||!fs.lstatSync(p).isSymbolicLink(),'Private symlink paths not allowed');
 return resolved;
}
if(require.main===module){
 const [mode,...args]=process.argv.slice(2);
 if(mode==='prepare'){
  requireThat(args.length===3,'Usage: node scripts/ownership-release.cjs prepare /private/manifest.json /private/approval.json /private/new-release.json');
  const raw=fs.readFileSync(path.join(root,'data.js')),analytics=fs.readFileSync(path.join(root,'analytics.js'),'utf8');
  const release=prepare(readSource(raw),JSON.parse(fs.readFileSync(privatePath(args[0]),'utf8')),JSON.parse(fs.readFileSync(privatePath(args[1]),'utf8')),analytics,digest(raw));
  fs.writeFileSync(privatePath(args[2]),JSON.stringify(release,null,2)+'\n',{flag:'wx',mode:0o600});console.log('Approved minimal release prepared outside checkout; nothing published.');
 }else if(mode==='fingerprints'){
  requireThat(args.length===2,'Usage: node scripts/ownership-release.cjs fingerprints /private/manifest.json /private/impact.json');
  const raw=fs.readFileSync(path.join(root,'data.js')),analytics=fs.readFileSync(path.join(root,'analytics.js'),'utf8'),fingerprint=digest(raw);
  const manifest=JSON.parse(fs.readFileSync(privatePath(args[0]),'utf8')),report=JSON.parse(fs.readFileSync(privatePath(args[1]),'utf8'));
  const current=review(readSource(raw),manifest,analytics,fingerprint);
  requireThat(same(current,report),'Impact report does not match current replay');
  console.log(JSON.stringify({sourceFingerprint:fingerprint,manifestFingerprint:hashObject(manifest),impactFingerprint:hashObject(report),analyticsFingerprint:digest(analytics)},null,2));
 }else if(mode==='apply'){
  requireThat(args.length===3&&path.resolve(args[0])!==path.resolve(args[2]),'Usage: node scripts/ownership-release.cjs apply baseline-data.js ownership-release.json new-data.js');
  const raw=fs.readFileSync(args[0]),release=JSON.parse(fs.readFileSync(args[1],'utf8')),analyticsFingerprint=digest(fs.readFileSync(path.join(root,'analytics.js')));
  const out=digest(raw)===release.sourceFingerprint?apply(readSource(raw),release,digest(raw),analyticsFingerprint):appendApproved(readSource(raw),release,fs.readFileSync(path.join(root,'approved-event-baseline.js')),analyticsFingerprint);
  fs.writeFileSync(args[2],'window.ALLIANCE_DATA = '+JSON.stringify(out)+';',{flag:'wx'});console.log('Approved release applied to separate deployment data.');
 }else throw Error('Expected prepare or apply');
}
module.exports={prepare,apply,appendApproved,readSource,hashObject,digest};
