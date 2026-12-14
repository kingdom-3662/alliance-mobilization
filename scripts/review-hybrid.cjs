// Read-only private hybrid performance review. Never imported by the website.
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {evaluate}=require('./review-ownership.cjs');
const root=path.resolve(__dirname,'..');
const requireThat=(ok,message)=>{if(!ok)throw Error(message);};
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const text=x=>typeof x==='string'&&x.trim().length>0;
const canonical=x=>Array.isArray(x)?'['+x.map(canonical).join(',')+']':object(x)?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}':JSON.stringify(x);
const same=(a,b)=>canonical(a)===canonical(b);
const digest=x=>crypto.createHash('sha256').update(x).digest('hex');
const key=(a,b)=>JSON.stringify([String(a),b]);
const kinds=new Set(['main','farm','secondary','joint','unresolved']);
const statuses=new Set(['confirmed_member','confirmed_outside','likely_member','likely_outside','observed_member','uncertain','before_joining','after_leaving','outside_ownership']);
const observed=new Set(['confirmed_member','likely_member','observed_member']);
const resultFields=['rank','points','started','completed','ppq','displayName'];
const exact=(x,fields)=>object(x)&&Object.keys(x).length===fields.length&&fields.every(k=>Object.hasOwn(x,k));
const sum=(rows,k)=>rows.reduce((s,r)=>s+r[k],0);
const measures=rows=>({count:rows.length,points:sum(rows,'points'),started:sum(rows,'started'),completed:sum(rows,'completed')});
function makeProfile(id,label,results){
 const names=[...new Set(results.map(r=>r.displayName))].filter(n=>n!==label);names.push(label);
 const ranks=results.map(r=>r.rank).filter(Number.isFinite),n=results.length;
 const avg=xs=>xs.length?Number((xs.reduce((s,x)=>s+x,0)/xs.length).toFixed(1)):0;
 return {id,currentName:label,names,nameHistory:names,events:results,totalPoints:sum(results,'points'),averagePoints:avg(results.map(r=>r.points)),eventsParticipated:n,questsCompleted:sum(results,'completed'),bestPoints:n?Math.max(...results.map(r=>r.points)):0,bestRank:ranks.length?Math.min(...ranks):null,averageRank:avg(ranks),averagePPQ:avg(results.map(r=>r.ppq))};
}
function validMembership(value,events){
 return value==='legacy'||(object(value)&&Object.keys(value).length===events.size&&[...events.keys()].every(id=>Object.hasOwn(value,id)&&statuses.has(value[id])));
}
function rankings(report,period){
 return report.profiles.filter(p=>Number.isFinite(p[period]?.overall)).slice().sort((a,b)=>b[period].overall-a[period].overall||a.label.localeCompare(b.label)||a.id.localeCompare(b.id)).map((p,i)=>({id:p.id,label:p.label,rank:i+1,overall:p[period].overall}));
}
function review(data,manifest,analytics,sourceFingerprint,runAnalytics=evaluate,inspectCandidate=null){
 requireThat(inspectCandidate===null||typeof inspectCandidate==='function','Invalid private candidate inspector');
 requireThat(exact(manifest,['schemaVersion','purpose','sourceFingerprint','analyticsFingerprint','groups','unresolved'])&&manifest.schemaVersion===1&&manifest.purpose==='private_hybrid_review_only'&&text(sourceFingerprint)&&manifest.sourceFingerprint===sourceFingerprint&&manifest.analyticsFingerprint===digest(analytics)&&Array.isArray(manifest.groups)&&manifest.groups.length&&Array.isArray(manifest.unresolved)&&manifest.unresolved.every(text),'Invalid or stale hybrid manifest');
 const sourceSnapshot=canonical(data);
 const players=new Map(data.players.map(p=>[String(p.id),p])),events=new Map(data.events.map(e=>[String(e.id),e]));
 const policy=data.eventMembership;
 requireThat(players.size===data.players.length&&events.size===data.events.length&&policy?.schemaVersion===2&&policy.publicationApproved===true&&policy.scoringApproved===true&&Object.keys(policy.profiles).length===players.size&&[...players.keys()].every(id=>Object.hasOwn(policy.profiles,id)&&validMembership(policy.profiles[id],events)),'Expected complete approved deployed baseline');
 const raw=new Map(),sourceRows=new Map(),records=new Map(),recordKeys=new Set();
 for(const [id,p] of players)for(const r of p.events||[]){
  const k=key(id,String(r.eventId));requireThat(!records.has(k)&&events.has(String(r.eventId)),'Duplicate or unknown baseline result');records.set(k,r);
 }
 for(const [eid,e] of events)e.rows.forEach((r,i)=>{
  const k=key(eid,i),pid=String(r.playerId);
  requireThat(players.has(pid),'Unresolvable baseline row');
  raw.set(k,{r,eid,i,pid});if(!sourceRows.has(pid))sourceRows.set(pid,[]);sourceRows.get(pid).push(k);
  if(r.includeInPlayerStats!==false){
   const rk=key(pid,eid),old=records.get(rk);
   requireThat(old&&!recordKeys.has(rk)&&resultFields.every(f=>same(old[f],r[f])),'Baseline included row/profile mismatch');
   recordKeys.add(rk);
  }
 });
 requireThat(recordKeys.size===records.size,'Unmatched baseline profile record');
 const assigned=new Map(),touched=new Set(),groups=new Map(),reinstated=[],candidates=[],membership=Object.create(null),lineage=[];
 for(const g of manifest.groups){
  requireThat(exact(g,['id','label','kind','rows','membership'])&&text(g.id)&&text(g.label)&&kinds.has(g.kind)&&!groups.has(g.id)&&Array.isArray(g.rows)&&g.rows.length&&validMembership(g.membership,events),'Invalid hybrid group');
  groups.set(g.id,g);const included=[],seen=new Set(),sources=new Set();
  for(const s of g.rows){
   requireThat(exact(s,['eventId','rowIndex','expectedRow','include','evidence'])&&typeof s.eventId==='string'&&Number.isInteger(s.rowIndex)&&s.rowIndex>=0&&typeof s.include==='boolean'&&text(s.evidence),'Invalid row qualification');
   const k=key(s.eventId,s.rowIndex),x=raw.get(k);
   requireThat(x&&!assigned.has(k)&&same(x.r,s.expectedRow),'Missing, duplicate or stale row qualification');
   const wasIncluded=x.r.includeInPlayerStats!==false;
   requireThat(!wasIncluded||s.include,'Review must not drop an existing included result');
   assigned.set(k,{id:g.id,include:s.include});touched.add(x.pid);sources.add(x.pid);
   if(s.include){
    requireThat(!seen.has(x.eid)&&(g.membership==='legacy'||observed.has(g.membership[x.eid])),'Duplicate event or unqualified membership in candidate profile');
    seen.add(x.eid);
    if(wasIncluded)included.push(records.get(key(x.pid,x.eid)));
    else{
     const r={eventId:x.eid,event:events.get(x.eid).name,...Object.fromEntries(resultFields.map(f=>[f,x.r[f]]))};
     included.push(r);reinstated.push({eventId:x.eid,rowIndex:x.i,from:x.pid,to:g.id,result:r,evidence:s.evidence});
    }
   }
  }
  const order=[...events.keys()];included.sort((a,b)=>order.indexOf(a.eventId)-order.indexOf(b.eventId));
  candidates.push(makeProfile(g.id,g.label,included));membership[g.id]=g.membership;
  lineage.push({id:g.id,label:g.label,kind:g.kind,sourceProfileIds:[...sources],results:measures(included)});
 }
 for(const pid of touched)requireThat(sourceRows.get(pid).every(k=>assigned.has(k)),'Incomplete source-profile partition');
 const retained=data.players.filter(p=>!touched.has(String(p.id)));
 for(const p of retained){
  const id=String(p.id);requireThat(!groups.has(id),'Candidate ID collides with retained profile');membership[id]=policy.profiles[id];
 }
 const outputEvents=data.events.map(e=>{
  const rows=e.rows.map((r,i)=>{
   const a=assigned.get(key(e.id,i));if(!a)return r;
   const out={...r,playerId:a.id};
   if(a.include&&r.includeInPlayerStats===false)out.includeInPlayerStats=true;
   return out;
  });
  rows.forEach((r,i)=>{
   const before=e.rows[i],restore={...r,playerId:before.playerId};
   if(Object.hasOwn(before,'includeInPlayerStats'))restore.includeInPlayerStats=before.includeInPlayerStats;
   else delete restore.includeInPlayerStats;
   requireThat(same(restore,before),'Raw recorded result changed');
  });
  const best=rows.reduce((b,r)=>!b||r.points>b.points?r:b,null);
  return {...e,rows,topPlayer:best?best.playerId:'',topPlayerId:best?best.playerId:''};
 });
 const outputPlayers=[...retained,...candidates],beforeRecords=data.players.flatMap(p=>p.events),afterRecords=outputPlayers.flatMap(p=>p.events),expected=measures([...beforeRecords,...reinstated.map(x=>x.result)]);
 requireThat(same(measures(afterRecords),expected)&&outputEvents.reduce((s,e)=>s+e.rows.filter(r=>r.includeInPlayerStats!==false).length,0)===afterRecords.length,'Included result conservation failed');
 const candidate={...data,events:outputEvents,players:outputPlayers,eventMembership:{schemaVersion:2,publicationApproved:true,scoringApproved:true,profiles:membership}};
 // Approval flags above enable the existing engine only inside this simulation.
 const baselineReport=runAnalytics(data,analytics),candidateReport=runAnalytics(candidate,analytics);
 const index=(report,kind)=>new Map(report[kind].map(p=>[String(p.id),p]));
 const bProfiles=index(baselineReport,'profiles'),cProfiles=index(candidateReport,'profiles'),bSignals=index(baselineReport,'signals'),cSignals=index(candidateReport,'signals');
 requireThat(bProfiles.size===players.size&&cProfiles.size===outputPlayers.length,'Analytical cohort mismatch');
 for(const p of retained){
  const id=String(p.id);
  requireThat(same(bProfiles.get(id),cProfiles.get(id))&&same(bSignals.get(id),cSignals.get(id)),'Unchanged profile assessment or signal changed: '+id);
 }
 const ranks={};for(const period of ['allTime','recent']){
  const before=rankings(baselineReport,period),after=rankings(candidateReport,period),a=new Map(after.map(r=>[r.id,r]));
  ranks[period]={before,after,commonChanges:before.filter(r=>a.has(r.id)&&a.get(r.id).rank!==r.rank).map(r=>({id:r.id,before:r.rank,after:a.get(r.id).rank}))};
 }
 // Pass a detached snapshot only after all review invariants have passed.
 if(inspectCandidate)inspectCandidate(JSON.parse(JSON.stringify(candidate)));
 requireThat(canonical(data)===sourceSnapshot,'Source data mutated');
 return {schemaVersion:1,purpose:'private_hybrid_impact_review_only',publicationApproved:false,scoringApproved:false,sourceFingerprint,analyticsFingerprint:manifest.analyticsFingerprint,unresolved:manifest.unresolved,
  summary:{events:events.size,rawRows:raw.size,before:measures(beforeRecords),after:measures(afterRecords),baselineProfiles:players.size,candidateProfiles:outputPlayers.length,touchedProfiles:touched.size,unchangedProfiles:retained.length,reinstatedRows:reinstated.length},
  lineage,reinstated,baseline:baselineReport,candidate:candidateReport,rankings:ranks};
}
function outside(file){
 const p=path.resolve(file),parent=fs.realpathSync(path.dirname(p)),resolved=path.join(parent,path.basename(p)),rel=path.relative(fs.realpathSync(root),resolved);
 requireThat(rel&&(rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel)),'Private input/output must be outside repository');
 requireThat(!fs.existsSync(p)||!fs.lstatSync(p).isSymbolicLink(),'Private symlink paths not allowed');return resolved;
}
if(require.main===module){
 requireThat(process.argv.length===5,'Usage: node scripts/review-hybrid.cjs /private/deployed-data.js /private/manifest.json /private/new-report.json');
 const raw=fs.readFileSync(outside(process.argv[2]),'utf8'),match=/^window\.ALLIANCE_DATA\s*=\s*([\s\S]*);\s*$/.exec(raw);
 requireThat(match,'Expected generated deployed data.js');
 const manifest=JSON.parse(fs.readFileSync(outside(process.argv[3]),'utf8')),analytics=fs.readFileSync(path.join(root,'analytics.js'),'utf8');
 const report=review(JSON.parse(match[1]),manifest,analytics,digest(raw));
 fs.writeFileSync(outside(process.argv[4]),JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('Private hybrid review generated; production data unchanged.');
}
module.exports={review,makeProfile};
