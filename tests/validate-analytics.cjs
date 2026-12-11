// Exercise the extracted calculation module without browser globals.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const context=vm.createContext({window:{}});
vm.runInContext(fs.readFileSync('data.js','utf8'),context,{timeout:10000});
vm.runInContext(fs.readFileSync('analytics.js','utf8'),context,{timeout:10000});
const result=vm.runInContext(`(()=>{
 const data=window.ALLIANCE_DATA,profiles=buildHistoricalProfiles(data).profiles;
 return {
  events:data.events.map(eventAnalytics),
  profiles:Array.from(profiles,([id,p])=>[id,{raw:p.raw,comparable:p.comparable,axes:p.axes.map(a=>[a.key,a.score]),count:p.count,attainment:p.attainment,dna:p.dnaScore,reliability:p.reliabilityScore,contribution:p.contributionScore,category:classifyPerformance(p,p.count>=profileMinimumEvents)}]),
  signals:buildPerformanceSignals(data).entries.map(e=>({id:e.player.id,metrics:e.metrics,missing:e.missing,momentum:performanceMomentum(e)}))
 };
})()`,context,{timeout:10000});
assert.equal(result.events.length,context.window.ALLIANCE_DATA.events.length);
assert.equal(result.profiles.length,context.window.ALLIANCE_DATA.players.length);
for(const [,p] of result.profiles)for(const value of [p.dna,p.reliability,p.contribution,...p.axes.map(a=>a[1])])assert.ok(value===null||Number.isFinite(value)&&value>=0&&value<=100,'Score outside 0–100');
const digest=require('node:crypto').createHash('sha256').update(JSON.stringify(result)).digest('hex');
console.log('ANALYTICAL_CORE_DIGEST '+digest);

// Keep the original core digest stable; record recent/filter coverage separately.
const extended=vm.runInContext(`(()=>{
 const data=window.ALLIANCE_DATA,profiles=buildHistoricalProfiles(data).profiles;
 const windowEvents=data.events.slice(-3),recent=buildRecentProfiles(data,windowEvents,profiles);
 const report=buildPerformanceSignals(data);
 const filters=[];
 for(const metric of ['all','aggregate',...signalMetrics.map(m=>m.key),'zero'])
  for(const direction of ['all','up','down','stable'])
   for(const sort of ['default','asc','desc']){
    const state={metric,direction,sort,scope:'assessed',query:''};
    filters.push({state,ids:performanceSignalRows(report,state).map(e=>String(e.player.id))});
   }
 return {recent:Array.from(recent,([id,p])=>[id,p?{count:p.count,category:p.category,percent:p.percent,eligible:p.profile.eligible,axes:p.profile.axes.map(a=>[a.key,a.score]),dna:p.dna,reliability:p.reliabilityScore,contribution:p.contributionScore,recent:p.recent}:null]),filters,summary:signalOverviewCounts(report)};
})()`,context,{timeout:10000});
assert.equal(extended.recent.length,result.profiles.length);
for(const [id,p] of extended.recent){
 if(!p)continue;
 assert.ok(p.count>=1&&p.count<=3,'Recent event window: '+id);
 for(const value of [p.dna,p.reliability,p.contribution,...p.axes.map(a=>a[1])])
  assert.ok(value===null||Number.isFinite(value)&&value>=0&&value<=100,'Recent score outside 0–100: '+id);
 if(!p.eligible)assert.ok(p.axes.every(a=>a[1]===null)&&p.dna===null&&p.category==='unavailable','Ineligible recent player rated: '+id);
}
for(const {ids} of extended.filters)assert.equal(new Set(ids).size,ids.length,'Duplicate filtered identity');
console.log('ANALYTICAL_RECENT_DIGEST '+require('node:crypto').createHash('sha256').update(JSON.stringify(extended)).digest('hex'));

// Exercise grouping independently of the browser and preserve existing digests.
const attention=vm.runInContext(`(()=>{
 const data=window.ALLIANCE_DATA,profiles=buildHistoricalProfiles(data).profiles;
 const categories=['elite','strong','reliable','developing','underperformer','unavailable'];
 const recent=Array.from(buildRecentProfiles(data,data.events.slice(-3),profiles).values()).filter(Boolean).sort((a,b)=>
  categories.indexOf(a.category)-categories.indexOf(b.category)
  ||(a.percent===null?b.count-a.count:b.percent-a.percent)
  ||a.player.currentName.localeCompare(b.player.currentName));
 const summarize=a=>({groups:Object.fromEntries(Object.entries(a.groups).map(([key,rows])=>[key,rows.map(r=>({id:String(r.player.id),category:r.recent.category,momentum:r.momentum.value}))])),stable:a.stable,unavailable:a.unavailable,active:a.active});
 const cases=[
  ['p5','Zed','developing',-5],['p10','Alpha','underperformer',-10],['p5a','Alpha','developing',-5],
  ['w','Warning','reliable',-5],['r5','Recovery','developing',5],['r10','Better','underperformer',10],
  ['good','Good','elite',5],['stable1','Stable low','strong',-4.9],['stable2','Stable high','reliable',4.9],
  ['noSignal','No signal','reliable',null],['noRating','No rating','unavailable',10],['partial','Partial','strong',5]
 ];
 const players=cases.map(([id,currentName,category])=>({player:{id,currentName},category}));
 const entries=cases.flatMap(([id,name,category,delta],i)=>delta===null?[]:[{player:players[i].player,assessed:true,metrics:Object.fromEntries(signalMetrics.map(m=>[m.key,{delta:id==='partial'&&m.key==='efficiency'?null:delta}]))}]);
 return {actual:summarize(buildAttentionAssessment(buildPerformanceSignals(data),recent)),fixture:summarize(buildAttentionAssessment({entries},players))};
})()`,context,{timeout:10000});
const ids=(a,key)=>Array.from(a.groups[key],row=>row.id);
assert.deepEqual(ids(attention.fixture,'priority'),['p10','p5a','p5']);
assert.deepEqual(ids(attention.fixture,'warning'),['w']);
assert.deepEqual(ids(attention.fixture,'recovering'),['r10','r5']);
assert.deepEqual(ids(attention.fixture,'positive'),['good']);
assert.equal(attention.fixture.stable,2);
assert.equal(attention.fixture.unavailable,3);
assert.equal(attention.fixture.active,12);
for(const a of [attention.actual,attention.fixture]){
 const rows=Object.values(a.groups).flat();
 assert.equal(rows.length+a.stable+a.unavailable,a.active,'Attention population must reconcile');
 assert.equal(new Set(rows.map(r=>r.id)).size,rows.length,'Attention groups must be disjoint');
 for(const [key,group] of Object.entries(a.groups)){
  const below=key==='priority'||key==='recovering',positive=key==='recovering'||key==='positive';
  for(const row of group){
   assert.ok((below?['developing','underperformer']:['elite','strong','reliable']).includes(row.category),'Attention category: '+key);
   assert.ok(positive?row.momentum>=5:row.momentum<=-5,'Attention direction: '+key);
  }
  for(let i=1;i<group.length;i++)assert.ok(positive?group[i-1].momentum>=group[i].momentum:group[i-1].momentum<=group[i].momentum,'Attention ordering: '+key);
 }
}
console.log('ANALYTICAL_ATTENTION_DIGEST '+require('node:crypto').createHash('sha256').update(JSON.stringify(attention.actual)).digest('hex'));
