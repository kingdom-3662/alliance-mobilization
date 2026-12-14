// Fictional data only. No private register or approval is stored in this repository.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {prepare,apply,hashObject,digest}=require('../scripts/ownership-release.cjs');
const {review,evaluate}=require('../scripts/review-ownership.cjs');
const analytics=fs.readFileSync(path.join(__dirname,'..','analytics.js'),'utf8'),fingerprint=digest('fictional source'),af=digest(analytics);
const events=Array.from({length:5},(_,i)=>({id:'e'+i,name:'Event '+i,minimumPoints:100,rows:[]}));
const players=new Map();
function row(i,id,name,points,excluded=false){
 const r={rank:1,name,displayName:name,points,started:10,completed:10,ppq:points/10,playerId:id};
 if(excluded)r.includeInPlayerStats=false;
 const e=events[i],index=e.rows.push(r)-1;
 if(!players.has(id))players.set(id,{id,currentName:id,names:[id],events:[],totalPoints:0});
 if(!excluded){players.get(id).events.push({eventId:e.id,event:e.name,rank:r.rank,points:r.points,started:r.started,completed:r.completed,ppq:r.ppq,displayName:r.displayName});players.get(id).totalPoints+=points;}
 return {eventId:e.id,rowIndex:index,row:{...r},evidence:'PRIVATE EVIDENCE SENTINEL'};
}
const a=[row(0,'legacy','Earlier',120),row(1,'legacy','Earlier',80),row(2,'legacy','Later',150),row(3,'legacy','Later',130)],b=row(4,'new-label','Renamed',160);
const ex=row(1,'legacy','Other character',99,true);
row(0,'fallback','fallback',110);row(3,'fallback','fallback',110);
for(const e of events){const best=e.rows.reduce((a,b)=>!a||b.points>a.points?b:a,null);e.topPlayer=e.topPlayerId=best.playerId;e.topPlayerPoints=best.points;}
const data={events,players:[...players.values()],nameChains:[{currentName:'legacy',formerNames:['Earlier','Later']},{currentName:'fallback',formerNames:['Former fallback']}],nameChanges:[{oldName:'Earlier',newName:'legacy',canonical:'legacy'}]};
const group=(id,characterId,ownerRef,label,rows,eligible)=>({id,characterId,ownerRef,label,periodEvidence:'PRIVATE EVIDENCE SENTINEL',rows,events:Object.fromEntries(events.map((e,i)=>[e.id,{status:eligible.includes(i)?'likely_member':'outside_ownership',ownership:eligible.includes(i)?'within':'outside',evidence:'PRIVATE EVIDENCE SENTINEL'}]))});
const groups=[group('period-old','100','PRIVATE OWNER A','Earlier',a.slice(0,2),[0,1]),group('period-new','100','PRIVATE OWNER B','Renamed',[...a.slice(2),b],[2,3,4]),group('period-excluded','101','PRIVATE OWNER A','Other character',[ex],[1])];
const manifest={schemaVersion:1,purpose:'private_ownership_review_only',sourceFingerprint:fingerprint,groups};
const report=review(data,manifest,analytics,fingerprint);
const ids=Object.fromEntries(groups.map((g,i)=>[g.id,'profile-'+String(i+1).repeat(32)])),target=ids['period-new'];
const approval={schemaVersion:1,sourceFingerprint:fingerprint,manifestFingerprint:hashObject(manifest),impactFingerprint:hashObject(report),analyticsFingerprint:af,publicationApproved:true,scoringApproved:true,familyPublicationApproved:true,periodIds:ids,redirects:{'new-label':target},families:{[target]:{characters:[{governorId:'100',name:'Renamed',role:'main',profileId:target}],currentGovernorId:'100',teams:[{name:'Fictional former team',status:'former',dissolved:true}]}}};
const copy=x=>JSON.parse(JSON.stringify(x)),snapshot=JSON.stringify(data);
const release=prepare(data,manifest,approval,analytics,fingerprint),out=apply(data,release,fingerprint,af);
assert.equal(JSON.stringify(data),snapshot);
assert.equal(out.players.length,4);assert.equal(out.players.find(p=>p.id===target).events.length,3);
assert.equal(out.players.find(p=>p.id===target).totalPoints,440);
assert.equal(out.players.find(p=>p.id===ids['period-excluded']).events.length,0);
assert.deepEqual(out.retiredProfileIds,['legacy']);
assert.equal(out.profileRedirects['new-label'],target);assert.equal(out.profileRedirects.legacy,undefined);
assert.equal(out.events[4].topPlayerId,target);
assert.equal(out.events[1].rows.find(r=>r.includeInPlayerStats===false).playerId,ids['period-excluded']);
assert.equal(out.nameChains.length,1);assert.equal(out.nameChanges.length,0);
assert.equal(out.eventMembership.profiles.fallback,'legacy');
assert.equal(out.characterFamilies.profiles[target].teams[0].dissolved,true);
for(const obj of [release,out])assert.doesNotMatch(JSON.stringify(obj),/PRIVATE EVIDENCE|PRIVATE OWNER|period-old|period-new|period-excluded|ownerRef|periodEvidence/);
for(let i=0;i<events.length;i++)for(let j=0;j<events[i].rows.length;j++)assert.deepEqual({...out.events[i].rows[j],playerId:events[i].rows[j].playerId},events[i].rows[j]);
assert.deepEqual(copy(evaluate(out,analytics).profiles.find(p=>p.id==='fallback')),copy(report.baseline.profiles.find(p=>p.id==='fallback')));
for(const mutation of [
 a=>{a.publicationApproved=false},a=>{a.scoringApproved=false},a=>{a.manifestFingerprint='stale'},a=>{a.impactFingerprint='stale'},a=>{a.analyticsFingerprint='stale'},
 a=>{delete a.periodIds['period-new']},a=>{a.periodIds['period-new']=a.periodIds['period-old']},a=>{a.familyPublicationApproved=false},
 a=>{a.redirects.legacy=target},a=>{a.families[target].characters[0].ownerRef='PRIVATE'}
]){
 const bad=copy(approval);mutation(bad);assert.throws(()=>prepare(data,manifest,bad,analytics,fingerprint));
}
assert.throws(()=>apply(data,release,'stale',af),/Stale/);
assert.throws(()=>apply(data,release,fingerprint,'stale'),/Stale/);
const partial=copy(release);partial.periods[0].rows.pop();assert.throws(()=>apply(data,partial,fingerprint,af),/Partial/);
const extra=copy(release);extra.periods[0].ownerRef='PRIVATE';assert.throws(()=>apply(data,extra,fingerprint,af),/Invalid public period/);
const familyGate=copy(release);familyGate.familyPublicationApproved=false;assert.throws(()=>apply(data,familyGate,fingerprint,af),/unapproved family/);
const unapprovedFamily=copy(release);unapprovedFamily.families[target].history=[{kind:'transferred',name:'Name',from:'2026-02-31'}];assert.throws(()=>apply(data,unapprovedFamily,fingerprint,af),/Invalid family history/);
const noFamily=copy(approval);noFamily.familyPublicationApproved=false;noFamily.families={};assert.equal(apply(data,prepare(data,manifest,noFamily,analytics,fingerprint),fingerprint,af).characterFamilies,undefined);
// Explicitly selected team fields, with opaque keys for a reduced ID scope.
const joint=copy(approval),k='character-'+'a'.repeat(32),j='character-'+'b'.repeat(32);
joint.families[target]={characters:[{characterKey:k,name:'Renamed',role:'main',profileId:target},{characterKey:j,name:'Other farm',role:'farm'}],currentCharacterKey:k,history:[{kind:'operation_changed',characterKey:j,name:'Other farm',operation:'joint',from:'2026-12-12'}],teams:[{name:'Joint team',status:'current',members:['Member A','Member B'],jointCharacters:[j],established:'2026-10-28'},{name:'Former team',status:'former',dissolved:true,dissolvedOn:'2026-10-01',jointCharacters:[k]}]};
const jointRelease=prepare(data,manifest,joint,analytics,fingerprint),jointOut=apply(data,jointRelease,fingerprint,af);
assert.deepEqual(jointOut.characterFamilies.profiles[target],joint.families[target]);
assert.equal(Object.hasOwn(jointOut.characterFamilies.profiles[target].characters[0],'governorId'),false);
for(const mutate of [
 f=>{f.characters[0].characterKey='p-000024'},
 f=>{f.characters[1].characterKey=k},
 f=>{delete f.characters[0].characterKey},
 f=>{f.currentCharacterKey='unknown'},
 f=>{f.history[0].characterKey='unknown'},
 f=>{delete f.history[0].operation},
 f=>{f.history[0].operation='ownership'},
 f=>{f.teams[0].members.push('Member A')},
 f=>{f.teams[0].jointCharacters.push('unknown')},
 f=>{f.teams[0].jointCharacters.push(j)},
 f=>{f.teams[0].operation='individual'},
 f=>{f.teams[0].dissolved=true},
 f=>{f.teams[0].established='2026-02-31'},
 f=>{f.teams[0].ownerRef='PRIVATE'}
]){
 const bad=copy(jointRelease);mutate(bad.families[target]);assert.throws(()=>apply(data,bad,fingerprint,af));
}
// R06: confirmed non-AM and historical relationships are orthogonal to scoring.
const expanded=copy(jointRelease);
expanded.families[target].characters.push({characterKey:'character-'+'c'.repeat(32),name:'Historical fictional farm',role:'farm',relationshipStatus:'historical',until:'2026-08-08'},{characterKey:'character-'+'d'.repeat(32),name:'Confirmed fictional non-AM farm',role:'farm',relationshipStatus:'confirmed'});
expanded.families[target].history.push({kind:'transferred',name:'Historical fictional farm',characterKey:'character-'+'c'.repeat(32),direction:'to',counterparty:'Fictional recipient',from:'2026-08-08'});
const expandedOut=apply(data,expanded,fingerprint,af);
assert.deepEqual(expandedOut.players,jointOut.players);
assert.deepEqual(expandedOut.events,jointOut.events);
assert.deepEqual(expandedOut.eventMembership,jointOut.eventMembership);
assert.deepEqual(expandedOut.characterFamilies.profiles[target],expanded.families[target]);
for(const change of [c=>{c.relationshipStatus='unqualified'},c=>{c.until='2026-02-31'},c=>{c.relationshipStatus='current'},c=>{c.from='2026-09-01'}]){
 const bad=copy(expanded);change(bad.families[target].characters[2]);assert.throws(()=>apply(data,bad,fingerprint,af),/relationship status or dates/);
}
for(const change of [h=>{h.direction='unknown'},h=>{delete h.counterparty},h=>{h.counterparty=''},h=>{h.kind='role_changed'}]){
 const bad=copy(expanded);change(bad.families[target].history.at(-1));assert.throws(()=>apply(data,bad,fingerprint,af),/transfer direction or counterparty/);
}
// Exact release-specific regression: once the reviewed R06 data is regenerated
// from Excel, verify the live projection, not just synthetic fixtures.
const root=path.join(__dirname,'..'),releasePath=path.join(root,'ownership-release.json');
if(fs.existsSync(releasePath)){
 const publicRelease=JSON.parse(fs.readFileSync(releasePath,'utf8'));
 if(publicRelease.sourceFingerprint==='241f0d1342c535c4ba0d26f637ca5601e5f5e656b86b0b1ed9f8035fa223feba'){
  const {readSource,appendApproved}=require('../scripts/ownership-release.cjs');
  const source=fs.readFileSync(path.join(root,'data.js')),baseline=fs.readFileSync(path.join(root,'approved-event-baseline.js'));
  const historical=readSource(baseline),current=readSource(source);
  const actual=apply(historical,publicRelease,digest(baseline),af);
  const appended=appendApproved(current,publicRelease,baseline,af);
  const chessId='ᵂᴵMrChess',chessCanonical='亗Mr Chess亗',chessMobile='Mr Chess';
  const expectedHistory=copy(actual.events);
  const oldChess=actual.players.find(p=>p.id===chessMobile);
  const oldMain=actual.players.find(p=>p.id===chessId);
  assert.equal(oldChess.events.length,1);
  const chessNovember=expectedHistory.find(e=>e.id==='november-2026');
  const chessRaw=chessNovember.rows.find(r=>r.playerId===chessMobile);
  assert.deepEqual([chessRaw.rank,chessRaw.points,chessRaw.started,chessRaw.completed],[54,2310,14,14]);
  Object.assign(chessRaw,{playerId:chessId,name:chessCanonical,displayName:chessCanonical});
  assert.deepEqual(appended.events.slice(0,actual.events.length),expectedHistory);
  const chessProfile=appended.players.find(p=>p.id===chessId);
  assert.equal(chessProfile.currentName,chessCanonical);
  assert.ok(!appended.players.some(p=>p.id===chessMobile||p.id===chessCanonical));
  assert.deepEqual(chessProfile.events.slice(0,oldMain.events.length+1),[...oldMain.events,{...oldChess.events[0],displayName:chessCanonical}]);
  assert.deepEqual(chessProfile.names,[chessId,chessCanonical]);
  for(const id of [chessId,'Chess Farma','MrCHESS','MrCHESS2','MrCHESS6','MrChess5']){
   const f=appended.characterFamilies.profiles[id];
   assert.equal(f.characters.length,6);
   const main=f.characters.find(c=>c.role==='main');
   assert.equal(main.name,chessCanonical);assert.equal(main.profileId,chessId);
   assert.deepEqual(f.history.filter(h=>h.kind==='previous_name'&&h.characterKey===main.characterKey).map(h=>h.name),[chessId]);
  }
  const qualification=JSON.parse(fs.readFileSync(path.join(root,'december-2026-qualification.json'),'utf8'));
  const dec=appended.events.find(e=>e.id===qualification.eventId);
  if(dec){
   assert.equal(chessProfile.events.length,6);
   assert.equal(chessProfile.totalPoints,chessProfile.events.reduce((sum,r)=>sum+r.points,0));
   for(const [name,a] of Object.entries(qualification.assignments)){
    const row=dec.rows.find(r=>r.displayName===(a.name||name));
    assert.ok(row,name);assert.equal(row.playerId,a.profileId,name);
    assert.ok(appended.players.find(p=>p.id===a.profileId).events.some(r=>r.eventId===dec.id));
   }
   for(const group of qualification.newFamilies)for(const c of group){
    const family=appended.characterFamilies.profiles[c.name];
    assert.equal(family.characters.length,group.length);
    assert.equal(family.characters.find(x=>x.profileId===c.name).role,c.role);
    assert.equal(appended.players.find(p=>p.id===c.name).events.filter(r=>r.eventId===dec.id).length,1);
   }
   for(const name of qualification.existingFamilyLinks)assert.ok(appended.characterFamilies.profiles[name].characters.some(c=>c.profileId===name));
   for(const t of qualification.transfers){
    assert.notEqual(t.from,t.to);assert.ok(appended.players.find(p=>p.id===t.from).events.every(r=>r.eventId!==dec.id));
    assert.ok(appended.players.find(p=>p.id===t.to).events.some(r=>r.eventId===dec.id));
    assert.equal(appended.characterFamilies.profiles[t.from].characters[0].characterKey,appended.characterFamilies.profiles[t.to].characters[0].characterKey);
   }
   for(const name of qualification.protectedNames)assert.ok(dec.rows.some(r=>r.displayName===name));
   assert.ok(!dec.rows.some(r=>r.displayName==='・ Ares ・'));
   for(const [wrong,right] of Object.entries(qualification.transcriptionCorrections||{})){
    assert.ok(!dec.rows.some(r=>r.displayName===wrong));
    const p=appended.players.find(p=>p.id===right);assert.ok(p&&p.currentName===right);assert.ok(!p.names.includes(wrong));
    assert.ok(!appended.players.some(p=>p.id===wrong));
   }
  }else assert.deepEqual(appended.characterFamilies,actual.characterFamilies);
  assert.deepEqual(appended.profileRedirects,{...actual.profileRedirects,[chessMobile]:chessId,[chessCanonical]:chessId});
  assert.deepEqual(appended.retiredProfileIds,actual.retiredProfileIds);
  assert.equal(appended.events.length,current.events.length);
  assert.equal(appended.players.reduce((n,p)=>n+p.events.length,0),current.events.reduce((n,e)=>n+e.rows.filter(r=>r.includeInPlayerStats!==false).length,0));
  for(const p of actual.players){
   if(p.id===chessMobile)continue;
   const next=appended.players.find(q=>q.id===p.id);assert.ok(next,p.id);
   assert.deepEqual(next.events.filter(r=>historical.events.some(e=>e.id===r.eventId)),p.id===chessId?[...p.events,{...oldChess.events[0],displayName:chessCanonical}]:p.events);
   const prior=actual.eventMembership.profiles[p.id],after=appended.eventMembership.profiles[p.id];
   if(prior!=='legacy'){for(const [id,status] of Object.entries(prior))assert.equal(after[id],status);assert.equal(next.events.length,p.events.length+(dec?Object.values(qualification.assignments).filter(a=>a.profileId===p.id).length:0));}
  }
  for(const change of [d=>{d.events[0].rows[0].points++},d=>{d.events[0].minimumPoints++},d=>{d.nameChains.pop()},d=>{d.events.reverse()},d=>{d.events.find(e=>e.id==='november-2026').rows.find(r=>r.displayName===chessCanonical||r.displayName===chessMobile).points++}]){
   const bad=copy(current);change(bad);assert.throws(()=>appendApproved(bad,publicRelease,baseline,af));
  }
  for(const e of appended.events.slice(actual.events.length)){
   const raw=current.events.find(x=>x.id===e.id);
   assert.equal(e.rows.length,raw.rows.length);
   e.rows.forEach((r,i)=>{const a=e.id===qualification.eventId?qualification.assignments[raw.rows[i].displayName===chessMobile?chessCanonical:raw.rows[i].displayName]:null;const correction=e.id===qualification.eventId?qualification.transcriptionCorrections?.[raw.rows[i].displayName]:null;const label=correction||(a?.kind==='transcription'||(a?.profileId===chessId&&raw.rows[i].displayName===chessMobile)?a.name:null);const expected=label?{...raw.rows[i],name:label,displayName:label}:raw.rows[i];assert.deepEqual({...r,playerId:raw.rows[i].playerId},expected);});
  }
  // A two-sided, keyed transfer with unambiguous old/current names must
  // preserve the former name on every card showing the current character.
  function assertTransferNameHistory(families){
   const keys=new Map();
   for(const f of Object.values(families))for(const c of f.characters){
    if(!c.characterKey)continue;
    if(!keys.has(c.characterKey))keys.set(c.characterKey,{current:new Set(),old:new Set(),from:new Set(),to:new Set()});
    const k=keys.get(c.characterKey);
    if(c.relationshipStatus==='current')k.current.add(c.name);
    if(c.relationshipStatus==='historical')k.old.add(c.name);
   }
   for(const f of Object.values(families))for(const h of f.history||[]){
    const k=keys.get(h.characterKey);
    if(k&&h.kind==='transferred'&&['from','to'].includes(h.direction))k[h.direction].add(h.name);
   }
   let verified=0;
   for(const [key,k] of keys){
    if(k.current.size!==1||k.old.size!==1)continue;
    const [current]=k.current,[old]=k.old;
    if(current===old||!k.from.has(current)||!k.to.has(old))continue;
    for(const [id,f] of Object.entries(families))if(f.characters.some(c=>c.characterKey===key&&c.relationshipStatus==='current'&&c.name===current)){
     assert.ok((f.history||[]).some(h=>h.kind==='previous_name'&&h.characterKey===key&&h.name===old),'Missing former name '+old+' on '+id);
    }
    verified++;
   }
   return verified;
  }
  assert.ok(assertTransferNameHistory(actual.characterFamilies.profiles)>=9);
  assert.ok(assertTransferNameHistory(appended.characterFamilies.profiles)>=9);
  // Negative control: ensure removing a known entry really trips the gate.
  const broken=copy(actual.characterFamilies.profiles);
  broken['3Andzia3'].history=broken['3Andzia3'].history.filter(h=>!(h.kind==='previous_name'&&h.name==='świoniu farm'));
  assert.throws(()=>assertTransferNameHistory(broken),/Missing former name/);
  const ares=actual.characterFamilies.profiles['・Ares・'],świoniu=actual.characterFamilies.profiles.świoniu;
  assert.ok(ares&&świoniu&&actual.characterFamilies.profiles.swioniu);
  assert.equal(actual.players.length,300);
  assert.equal(actual.players.find(p=>p.id==='swioniu').events.length,6);
  assert.equal(actual.players.find(p=>p.id==='świoniu').events.length,3);
  assert.equal(actual.events.reduce((s,e)=>s+e.rows.length,0),1191);
  assert.equal(Object.keys(actual.characterFamilies.profiles).length,219);
  // Missing acquisition dates do not invalidate explicitly qualified current ownership.
  const adrianFamily=actual.characterFamilies.profiles['profile-ef205384fc0a4cf48201a2c528c9d199'];
  assert.ok(adrianFamily.characters.every(c=>c.relationshipStatus==='current'));
  assert.equal(adrianFamily.characters.length,7);
  assert.ok(actual.characterFamilies.profiles['メ Gingi メ'].characters.every(c=>c.relationshipStatus==='current'));
  const andzia=actual.characterFamilies.profiles.AndziaCAV;
  assert.equal(andzia.characters.length,45);
  assert.equal(andzia.characters.filter(c=>c.role==='main').length,1);
  assert.equal(andzia.characters.filter(c=>c.role==='secondary').length,1);
  assert.equal(andzia.characters.filter(c=>c.role==='farm').length,43);
  assert.ok(andzia.characters.every(c=>c.relationshipStatus==='current'));
  const andziaKeys=new Set(andzia.characters.map(c=>c.characterKey));
  assert.ok(Object.values(actual.characterFamilies.profiles).every(f=>f.characters.every(c=>!andziaKeys.has(c.characterKey)||c.relationshipStatus!=='confirmed')));
  const uncertain=Object.values(actual.characterFamilies.profiles).flatMap(f=>f.characters.filter(c=>c.relationshipStatus==='confirmed'));
  assert.equal(new Set(uncertain.map(c=>c.characterKey)).size,10);
  assert.equal(actual.characterFamilies.profiles['㋡MonkeyDbroutch'].characters.filter(c=>c.relationshipStatus==='confirmed').length,8);
  assert.equal(actual.characterFamilies.profiles.LanweiiF.characters.filter(c=>c.relationshipStatus==='confirmed').length,2);
  // Native character name transitions do not create extra physical characters or merge scored profiles.
  for(const [id,n] of [['profile-9704d9611f6743e2bfa79cabe6ad6b10',3],['profile-21c0d9c40ecb4481a11ec51dd1edbece',3],['ᵂᴵMrChess',6],['Chess Farma',6],['Angela D Pinili',3],['ᴾᴴSheeeshhh',3],['Sheeesshh  Food',3],['FIGHTIERS',9],['FIGHTIER F2',9],['FIGHTIER F3',9],['FIGHTIER F4',9],['FIGHTIER F5',9]])assert.equal(actual.characterFamilies.profiles[id].characters.length,n,id);
  for(const [id,oldName,newName] of [['FIGHTIER F2','FIGHTIER F2','FIGHTIERメF6'],['FIGHTIER F3','FIGHTIER F3','FIGHTIERメF7'],['FIGHTIER F4','FIGHTIER F4','FIGHTIERメF1'],['FIGHTIER F5','FIGHTIER F5','FIGHTIERメF2'],['ᵂᴵMrChess','ᵂᴵMrChess','亗Mr Chess亗'],['Angela D Pinili','Angela D Pinili','ᴾᴴSheeeshhh']]){
   const f=actual.characterFamilies.profiles[id],c=f.characters.find(c=>c.name===newName);
   assert.ok(c&&f.currentCharacterKey===c.characterKey);
   assert.ok(f.history.some(h=>h.kind==='previous_name'&&h.name===oldName&&h.characterKey===c.characterKey));
   assert.ok(actual.players.some(p=>String(p.id)===id));
  }
  const ansFamily=actual.characterFamilies.profiles['profile-21c0d9c40ecb4481a11ec51dd1edbece'];
  assert.ok(ansFamily.history.some(h=>h.kind==='role_changed'&&h.name==='ANS أ'&&h.characterKey===ansFamily.currentCharacterKey));
  assert.equal(actual.characterFamilies.profiles['・Ares・'].characters.find(c=>c.name==='Aresツ').relationshipStatus,'historical');
  assert.equal(actual.characterFamilies.profiles['・Ares・'].characters.find(c=>c.name==='・Icefarm・').relationshipStatus,'current');
  const formerMain=ares.characters.find(c=>c.name==='Aresツ'),newMain=świoniu.characters.find(c=>c.name==='świoniu');
  assert.equal(formerMain.relationshipStatus,'historical');assert.equal(formerMain.until,'2026-08-08');
  assert.equal(newMain.relationshipStatus,'current');assert.equal(newMain.from,'2026-08-08');
  assert.equal(formerMain.characterKey,newMain.characterKey);
  assert.ok(świoniu.history.some(h=>h.kind==='transferred'&&h.direction==='from'&&h.counterparty==='Ares'&&h.from==='2026-08-08'));
  assert.ok(Object.values(actual.characterFamilies.profiles).some(f=>f.characters.some(c=>!c.profileId&&c.relationshipStatus==='confirmed')));
  assert.doesNotMatch(JSON.stringify(actual.characterFamilies),/"governorId"|"ownerRef"|"characterId"|"evidence"/);
 }
}
console.log('Ownership release construction, approvals, privacy allowlist, row parity and old-link policy passed.');
