// Extend the immutable, approved ten-event release without guessing identity.
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {stage}=require('./stage-hybrid-release.cjs');
const {qualify}=require('./apply-ms2-qualification.cjs');
const {readSource,appendApproved}=require('./ownership-release.cjs');
const {makeProfile}=require('./review-hybrid.cjs');
const {fingerprint}=require('./prepare-hybrid-assessments.cjs');
const {validatePopulation}=require('./hybrid-assessment-identity.cjs');
const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
const requireThat=(ok,message)=>{if(!ok)throw Error(message);};
const same=(a,b)=>fingerprint(a)===fingerprint(b);
const serialize=d=>'window.ALLIANCE_DATA = '+JSON.stringify(d)+';';
const fields=['rank','points','started','completed','ppq','displayName'];
const monthOrder=id=>{const m=/^([a-z]+)-(\d{4})$/.exec(id),i=m?['january','february','march','april','may','june','july','august','september','october','november','december'].indexOf(m[1]):-1;requireThat(i>=0,'Invalid AM event identity');return Number(m[2])*12+i;};
function append(raw,release,analytics,frozenRaw,legacy,legacyFrozen){
 // The exact approved path stays byte-for-byte unchanged.
 if(digest(raw)===release.sourceFingerprint)return qualify(stage(raw,release,analytics));
 const source=readSource(raw),frozen=appendApproved(readSource(frozenRaw),legacy,legacyFrozen,digest(analytics));
 const baseline=qualify(stage(serialize(frozen),release,analytics)),n=baseline.events.length;
 requireThat(source.events.length>n&&same(source.events.slice(0,n),frozen.events),'Historical event snapshot changed; explicit review required');
 for(const field of ['kingdom','nameChains','nameChanges','profileRedirects','retiredProfileIds','characterFamilies'])requireThat(same(source[field],frozen[field]),'Historical identity snapshot changed: '+field);
 const out=structuredClone(baseline),registry=out.assessmentRegistry,index=validatePopulation(registry,out.players);
 const players=new Map(out.players.map(p=>[p.id,p])),incoming=new Map(source.players.map(p=>[p.id,p])),known=new Map(frozen.players.map(p=>[p.id,p])),newContexts=new Map(),byId=new Map(registry.assessments.map(a=>[a.id,a])),membership=out.eventMembership.profiles,changed=new Set();
 const route=(key,id)=>{requireThat(!byId.has(key),'Legacy route collides with assessment ID');if(!Object.hasOwn(registry.legacyRoutes,key))Object.defineProperty(registry.legacyRoutes,key,{value:[],enumerable:true,writable:true,configurable:true});if(!registry.legacyRoutes[key].includes(id))registry.legacyRoutes[key].push(id);};
 // Do not change the previously approved legacy denominators. Only future
 // events outside already-historical assessments are excluded from them.
 out.legacyAssessmentWindowEnd=Object.fromEntries(registry.assessments.filter(a=>a.profileId!==null&&a.period==='historical'&&membership[a.profileId]==='legacy').map(a=>[a.profileId,baseline.events.at(-1).id]));
 let prev=monthOrder(out.events.at(-1).id);
 for(const event of source.events.slice(n)){
  const eid=event.id,order=monthOrder(eid);requireThat(order>prev,'Events must append chronologically');prev=order;
  for(const a of registry.assessments)if(a.profileId!==null&&membership[a.profileId]!=='legacy')membership[a.profileId][eid]=a.period==='historical'?'outside_ownership':'uncertain';
  const seen=new Set(),rows=event.rows.map(r=>{
   const src=incoming.get(r.playerId);requireThat(src&&typeof r.displayName==='string'&&r.displayName.trim()&&Number.isFinite(r.points)&&r.points>=0&&Number.isInteger(r.started)&&Number.isInteger(r.completed)&&r.completed>=0&&r.started>=r.completed&&Number.isFinite(r.ppq)&&r.ppq>=0,'Invalid appended result');
   const resolution=index.resolve(r.playerId),a=resolution.status==='resolved'?resolution.assessment:null;
   // Reuse only an existing exact, unambiguous continuation from the legacy
   // importer. A name alone cannot identify a former or jointly operated owner.
   let target=a&&a.period!=='historical'&&a.profileId!==null&&known.has(r.playerId)&&a.label===r.displayName&&!seen.has(a.profileId)?a:null;
   if(!target){
    const ref=JSON.stringify([release.sourceFingerprint,r.playerId,r.displayName]);
    target=newContexts.get(ref);
    if(!target){
     // This is a deterministic address for an unqualified imported source
     // context, NOT a physical identity, ownership or reviewed allocation.
     const profileId='imported-'+digest('profile:'+ref).slice(0,32),id='assessment-'+digest('assessment:'+ref).slice(0,32);
     requireThat(!players.has(profileId)&&!byId.has(id),'Imported context ID collision');
     target={id,label:r.displayName,role:'unqualified',operation:'unqualified',period:'unqualified',characterKeys:[],profileId};
     registry.assessments.push(target);byId.set(id,target);newContexts.set(ref,target);
     players.set(profileId,makeProfile(profileId,target.label,[]));
     membership[profileId]=Object.fromEntries([...out.events.map(e=>e.id),eid].map(k=>[k,'uncertain']));
     for(const key of [profileId,r.playerId,r.displayName])route(key,id);
    }
   }
   const pid=target.profileId,p=players.get(pid);requireThat(p&&(!seen.has(pid)||r.includeInPlayerStats===false),'Duplicate included appended assessment result');
   if(r.includeInPlayerStats!==false){
    const result=src.events.find(x=>x.eventId===eid);requireThat(result&&fields.every(k=>same(result[k],r[k])),'Appended source/profile result mismatch');
    seen.add(pid);p.events.push(result);changed.add(pid);if(membership[pid]!=='legacy')membership[pid][eid]='observed_member';
   }
   return {...r,playerId:pid};
  });
  const best=rows.reduce((b,r)=>!b||r.points>b.points?r:b,null);out.events.push({...event,rows,topPlayer:best?best.playerId:'',topPlayerId:best?best.playerId:''});
 }
 out.players=[...players.values()].map(p=>{if(!changed.has(p.id))return p;const rebuilt=makeProfile(p.id,p.currentName,p.events),names=[...new Set([...p.names,...rebuilt.names])].filter(n=>n!==p.currentName);names.push(p.currentName);return {...rebuilt,names,nameHistory:names};});
 out.updatedFromWorkbook=source.updatedFromWorkbook;out.averagePPQ=source.averagePPQ;
 requireThat(same(out.events.slice(0,n),baseline.events),'Approved event rows mutated');
 const ids=new Set(out.players.map(p=>p.id));requireThat(out.events.every(e=>e.rows.every(r=>ids.has(r.playerId))),'Unmapped appended result');
 const records=out.players.flatMap(p=>p.events),included=out.events.flatMap(e=>e.rows.filter(r=>r.includeInPlayerStats!==false));
 requireThat(records.length===included.length&&['points','started','completed'].every(k=>records.reduce((s,r)=>s+r[k],0)===included.reduce((s,r)=>s+r[k],0)),'Appended result conservation failed');
 requireThat(Object.keys(membership).length===out.players.length&&out.players.every(p=>membership[p.id]==='legacy'||Object.keys(membership[p.id]).length===out.events.length&&out.events.every(e=>Object.hasOwn(membership[p.id],e.id))),'Incomplete appended membership map');
 validatePopulation(registry,out.players);
 console.log('Hybrid append: '+(out.events.length-n)+' new events; '+newContexts.size+' unqualified imported contexts. Previously allocated IDs retained.');return out;
}
if(require.main===module){const [source,projection,out]=process.argv.slice(2),root=path.join(__dirname,'..');requireThat(process.argv.length===5&&path.resolve(source)!==path.resolve(out),'Usage: node scripts/append-hybrid-release.cjs ownership-site-data.js hybrid-release.json new-data.js');const read=p=>fs.readFileSync(p,'utf8'),json=p=>JSON.parse(read(p));const data=append(read(source),json(projection),read(path.join(root,'analytics.js')),read(path.join(root,'approved-hybrid-source.js')),json(path.join(root,'ownership-release.json')),read(path.join(root,'approved-event-baseline.js')));fs.writeFileSync(out,serialize(data),{flag:'wx'});}
module.exports={append};
