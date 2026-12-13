// Private shadow analysis only. Never import this script into the website.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const requireThat=(ok,message)=>{if(!ok)throw Error(message)};
const canonical=x=>Array.isArray(x)?'['+x.map(canonical).join(',')+']':x!==null&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}':JSON.stringify(x);
const same=(a,b)=>canonical(a)===canonical(b);
const nonempty=x=>typeof x==='string'&&x.trim().length>0;
const statuses=new Set(['confirmed_member','confirmed_outside','likely_member','likely_outside','observed_member','uncertain','before_joining','after_leaving','outside_ownership']);
const memberStatuses=new Set(['confirmed_member','likely_member','observed_member']);
const outsideStatuses=new Set(['confirmed_outside','likely_outside','before_joining','after_leaving','outside_ownership']);
const rowFields=['rank','points','started','completed','ppq','displayName'];
const key=(a,b)=>JSON.stringify([String(a),b]);
function evaluate(data,analytics){
 const context=vm.createContext({data});
 vm.runInContext(analytics,context);
 return vm.runInContext(`(()=>{
  const historical=buildHistoricalProfiles(data).profiles;
  const recent=buildRecentProfiles(data,data.events.slice(-3),historical);
  const metric=(p,classification)=>p?{played:p.played,assessed:p.window,raw:p.raw,reliability:p.reliabilityScore,contribution:p.contributionScore,overall:p.dnaScore,classification}:null;
  return {profiles:data.players.map(p=>{
   const a=historical.get(String(p.id)),b=recent.get(String(p.id));
   return {id:String(p.id),label:p.currentName,allTime:metric(a,classifyPerformance(a,a.count>=profileMinimumEvents)),recent:b?metric(b.profile,b.category):null,events:assessParticipation(p,data).items.map(x=>({eventId:x.event.id,played:x.played,assessed:x.assessed,status:x.status,evidenceStatus:x.detail}))};
  }),signals:buildPerformanceSignals(data).entries.map(x=>({id:String(x.player.id),missing:x.missing,assessed:x.assessed,metrics:x.metrics}))};
 })()`,context);
}
function review(data,manifest,analytics,sourceFingerprint,runAnalytics=evaluate){
 requireThat(manifest&&manifest.schemaVersion===1&&manifest.purpose==='private_ownership_review_only'&&nonempty(sourceFingerprint)&&manifest.sourceFingerprint===sourceFingerprint,'Stale or invalid private review manifest');
 requireThat(Array.isArray(manifest.groups)&&Array.isArray(data.players)&&Array.isArray(data.events),'Missing review inputs');
 const baseline={...data};delete baseline.eventMembership;delete baseline.participationEvents;
 const sourceSnapshot=canonical(data);
 const players=new Map(),events=new Map(),records=new Map(),raw=new Map(),rawByProfile=new Map();
 for(const p of data.players){
  const pid=String(p.id);requireThat(!players.has(pid),'Duplicate source profile');players.set(pid,p);
  for(const record of p.events||[]){const k=key(pid,String(record.eventId));requireThat(!records.has(k),'Duplicate source profile/event result');records.set(k,record);}
 }
 for(const e of data.events){
  const eid=String(e.id);requireThat(!events.has(eid),'Duplicate source event');events.set(eid,e);
  e.rows.forEach((r,i)=>{
   const pid=String(r.playerId),k=key(eid,i);raw.set(k,{eid,i,row:r,pid});
   if(!rawByProfile.has(pid))rawByProfile.set(pid,[]);rawByProfile.get(pid).push(k);
   if(r.includeInPlayerStats!==false){
    const record=records.get(key(pid,eid));
    requireThat(record&&rowFields.every(f=>same(record[f],r[f])),'Source record does not match raw row');
   }
  });
 }
 const included=[...raw.values()].filter(x=>x.row.includeInPlayerStats!==false);
 requireThat(included.length===records.size&&new Set(included.map(x=>key(x.pid,x.eid))).size===records.size,'Source included-row parity failed');
 const assigned=new Map(),groupIds=new Set(),governorEvents=new Set(),assessedGovernorEvents=new Map(),touched=new Set(),groups=[],privateProfiles=[],membership=Object.create(null);
 for(const g of manifest.groups){
  requireThat(g&&typeof g.id==='string'&&/^period-[A-Za-z0-9_-]+$/.test(g.id)&&!players.has(g.id)&&!groupIds.has(g.id),'Invalid or duplicate period ID');
  requireThat(typeof g.characterId==='string'&&/^[1-9][0-9]*$/.test(g.characterId)&&nonempty(g.ownerRef)&&nonempty(g.label)&&nonempty(g.periodEvidence),'Missing qualified period evidence');
  requireThat(Array.isArray(g.rows)&&g.rows.length&&g.events&&Object.keys(g.events).length===events.size,'Missing period rows or complete membership review');
  groupIds.add(g.id);const statusesForGroup=Object.create(null);
  for(const eid of events.keys()){
   const entry=g.events[eid];
   requireThat(Object.hasOwn(g.events,eid)&&entry&&statuses.has(entry.status)&&nonempty(entry.evidence),'Invalid or unreviewed period/event status');
   requireThat(['within','outside','attributed','unresolved'].includes(entry.ownership),'Missing ownership evidence state');
   requireThat(entry.ownership==='outside'?entry.status==='outside_ownership':entry.ownership==='unresolved'?entry.status==='uncertain':entry.status!=='outside_ownership','Contradictory ownership and membership status');
   statusesForGroup[eid]=entry.status;
   if(memberStatuses.has(entry.status)){
    const k=key(g.characterId,eid);requireThat(!assessedGovernorEvents.has(k)||assessedGovernorEvents.get(k)===g.id,'Multiple periods assessed for one character/event');assessedGovernorEvents.set(k,g.id);
   }
  }
  const sources=new Set(),resultRows=[],rowRefs=[];
  for(const ref of g.rows){
   const eid=String(ref.eventId),k=key(eid,ref.rowIndex),source=raw.get(k);
   requireThat(Number.isInteger(ref.rowIndex)&&source&&same(ref.row,source.row)&&nonempty(ref.evidence)&&!assigned.has(k),'Stale, duplicate or unqualified row assignment');
   requireThat(!governorEvents.has(key(g.characterId,eid)),'Multiple rows assigned to one character in one event');
   governorEvents.add(key(g.characterId,eid));
   requireThat(['within','attributed'].includes(g.events[eid].ownership),'Assigned row lacks qualified ownership for event');
   const assessmentKey=key(g.characterId,eid);
   requireThat(!assessedGovernorEvents.has(assessmentKey)||assessedGovernorEvents.get(assessmentKey)===g.id,'Multiple periods assessed for one character/event');
   assessedGovernorEvents.set(assessmentKey,g.id);
   requireThat(!outsideStatuses.has(statusesForGroup[eid]),'Assigned row contradicts period eligibility');
   assigned.set(k,g.id);sources.add(source.pid);touched.add(source.pid);
   rowRefs.push({eventId:eid,rowIndex:ref.rowIndex,sourceProfile:source.pid,included:source.row.includeInPlayerStats!==false});
   if(source.row.includeInPlayerStats!==false)resultRows.push(records.get(key(source.pid,eid)));
  }
  resultRows.sort((a,b)=>[...events.keys()].indexOf(String(a.eventId))-[...events.keys()].indexOf(String(b.eventId)));
  const names=[...new Set(resultRows.map(r=>r.displayName))];
  privateProfiles.push({id:g.id,currentName:g.label,names,events:resultRows});
  membership[g.id]=statusesForGroup;
  groups.push({id:g.id,characterId:g.characterId,ownerRef:g.ownerRef,periodEvidence:g.periodEvidence,sourceProfiles:[...sources],rows:rowRefs,eventEvidence:g.events});
 }
 // A partly qualified legacy profile must remain entirely legacy, not lose rows.
 for(const pid of touched)requireThat(rawByProfile.get(pid).every(k=>assigned.has(k)),'Incomplete legacy-profile partition; retain entire profile provisionally');
 const shadowEvents=data.events.map(e=>({...e,rows:e.rows.map((r,i)=>assigned.has(key(e.id,i))?{...r,playerId:assigned.get(key(e.id,i))}:r)}));
 for(let i=0;i<data.events.length;i++){
  const before=data.events[i],after=shadowEvents[i];
  requireThat(before.rows.length===after.rows.length,'Event row count changed');
  before.rows.forEach((r,j)=>requireThat(same(r,{...after.rows[j],playerId:r.playerId}),'Original event row changed'));
 }
 const fallback=data.players.filter(p=>!touched.has(String(p.id)));
 const baselineReport=runAnalytics(baseline,analytics);
 // Legacy fallback deliberately uses the exact original analytical policy,
 // including fixed recent windows and existing exclusion behavior.
 const fallbackReport=runAnalytics({...baseline,players:fallback},analytics);
 const qualifiedReport=runAnalytics({...baseline,events:shadowEvents,players:privateProfiles,eventMembership:{schemaVersion:1,publicationApproved:true,scoringApproved:true,profiles:membership}},analytics);
 // A single mixed dataset must reproduce both independent analytical passes.
 // Approval flags are used only inside this private in-memory simulation.
 const mixedMembership={...Object.fromEntries(fallback.map(p=>[String(p.id),'legacy'])),...membership};
 const mixedReport=runAnalytics({...baseline,events:shadowEvents,players:[...fallback,...privateProfiles],eventMembership:{schemaVersion:2,publicationApproved:true,scoringApproved:true,profiles:mixedMembership}},analytics);
 const verifyMixed=(kind,expected)=>{
  const actual=new Map(mixedReport[kind].map(p=>[p.id,p]));
  requireThat(actual.size===expected.length&&mixedReport[kind].length===expected.length,'Mixed '+kind+' cohort changed');
  for(const p of expected)requireThat(same(p,actual.get(p.id)),'Mixed '+kind+' differs from independent review');
 };
 verifyMixed('profiles',[...fallbackReport.profiles,...qualifiedReport.profiles]);
 verifyMixed('signals',[...fallbackReport.signals,...qualifiedReport.signals]);
 const baselineById=new Map(baselineReport.profiles.map(p=>[p.id,p]));
 const baseSignals=new Map(baselineReport.signals.map(p=>[p.id,p]));
 const fallbackSignals=new Map(fallbackReport.signals.map(p=>[p.id,p]));
 for(const p of fallbackReport.profiles){
  requireThat(same(p,baselineById.get(p.id)),'Legacy profile score or event assessment changed');
  requireThat(same(baseSignals.get(p.id),fallbackSignals.get(p.id)),'Legacy profile signal changed');
 }
 requireThat(fallback.reduce((s,p)=>s+(p.events||[]).length,0)+privateProfiles.reduce((s,p)=>s+p.events.length,0)===records.size,'Included result count changed');
 requireThat(canonical(data)===sourceSnapshot,'Source data was mutated');
 return {schemaVersion:1,purpose:'private_ownership_impact_review_only',publicationApproved:false,scoringApproved:false,sourceFingerprint,
  summary:{events:events.size,rawRows:raw.size,includedResults:records.size,sourceProfiles:players.size,retainedLegacyProfiles:fallback.length,qualifiedPeriods:groups.length,affectedLegacyProfiles:touched.size,assignedRows:assigned.size,candidateProfiles:fallback.length+groups.length},
  baseline:baselineReport,candidate:mixedReport,groups};
}
function outside(file){
 const p=path.resolve(file),parent=fs.realpathSync(path.dirname(p)),resolved=path.join(parent,path.basename(p)),rel=path.relative(fs.realpathSync(root),resolved);
 requireThat(rel&&((rel.startsWith('..'+path.sep)||rel==='..')||path.isAbsolute(rel)),'Private input/output must be outside repository');
 requireThat(!fs.existsSync(p)||!fs.lstatSync(p).isSymbolicLink(),'Private symlink paths not allowed');return resolved;
}
if(require.main===module){
 requireThat(process.argv.length===4,'Usage: node scripts/review-ownership.cjs /private/manifest.json /private/new-report.json');
 const raw=fs.readFileSync(path.join(root,'data.js'),'utf8'),fingerprint=crypto.createHash('sha256').update(raw).digest('hex');
 const ctx={window:{}};vm.runInNewContext(raw,ctx,{timeout:10000});
 const manifest=JSON.parse(fs.readFileSync(outside(process.argv[2]),'utf8'));
 const report=review(ctx.window.ALLIANCE_DATA,manifest,fs.readFileSync(path.join(root,'analytics.js'),'utf8'),fingerprint);
 fs.writeFileSync(outside(process.argv[3]),JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('Private ownership review generated; production data unchanged.');
}
module.exports={review,evaluate};
