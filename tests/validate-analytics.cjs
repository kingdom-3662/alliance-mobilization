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
