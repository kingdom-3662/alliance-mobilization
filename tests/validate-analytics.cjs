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
