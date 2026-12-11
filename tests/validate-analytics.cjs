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

// Directory ranking uses period rows assembled by the caller, independent of the DOM.
const directory=vm.runInContext(`(()=>{
 const data=window.ALLIANCE_DATA,profiles=buildHistoricalProfiles(data).profiles;
 const windowEvents=data.events.slice(-3),recent=buildRecentProfiles(data,windowEvents,profiles);
 const finite=v=>Number.isFinite(v)?v:null;
 const allRows=data.players.map(player=>{
  const p=profiles.get(String(player.id));
  return {...player,eventsParticipated:(player.events||[]).length,overall:finite(p.dnaScore),reliability:finite(p.reliabilityScore),contribution:finite(p.contributionScore),requirementScore:{category:classifyPerformance(p,p.count>=profileMinimumEvents),percent:p.count>=profileMinimumEvents?p.attainment:null}};
 });
 const recentRows=data.players.map(player=>{
  const r=recent.get(String(player.id));if(!r)return null;
  const count=(player.events||[]).filter(row=>windowEvents.some(e=>String(row.eventId)===String(e.id)||(!row.eventId&&String(row.event)===String(e.name)))).length;
  return {...player,eventsParticipated:count,overall:finite(r.profile.dnaScore),reliability:finite(r.profile.reliabilityScore),contribution:finite(r.profile.contributionScore),requirementScore:{category:r.category,percent:r.percent}};
 });
 const categories=['all','elite','strong','reliable','developing','underperformer','unavailable'];
 const cases=[
  ['2','Alpha',80,'reliable',['Former Alpha']],['1','Alpha',80,'strong',[]],
  ['3','Beta',90,'elite',[]],['4','Gamma',null,'unavailable',['Old Gamma']],
  ['5','Delta',60,'developing',[]],['6','Echo',null,'unavailable',[]]
 ];
 const fixture=cases.map(([id,currentName,overall,category,names])=>({id,currentName,overall,names,reliability:overall,contribution:overall,eventsParticipated:2,requirementScore:{category,percent:overall}}));
 const summarize=rows=>rows.map(r=>({id:String(r.id),name:r.currentName,names:r.names||[],rank:r.originalPosition,overall:r.overall,reliability:r.reliability,contribution:r.contribution,percent:r.requirementScore.percent,count:r.eventsParticipated,category:r.requirementScore.category}));
 const actual=[];
 for(const [period,rows] of [['all',allRows],['recent',recentRows]]){
  const before=JSON.stringify(rows),baseline=summarize(rankPlayerDirectory(rows,'','all',{col:2,dir:'desc'}));
  const alias=baseline.flatMap(r=>r.names.filter(n=>n!==r.name))[0]||baseline[0]?.name||'';
  const lists=[];
  for(const category of categories)for(let col=0;col<8;col++)for(const dir of ['asc','desc']){
   const state={category,col,dir,query:''};
   lists.push({state,rows:summarize(rankPlayerDirectory(rows,'',category,{col,dir}))});
  }
  for(const query of [alias,'__no_matching_governor__'])lists.push({state:{category:'all',col:2,dir:'desc',query},rows:summarize(rankPlayerDirectory(rows,query,'all',{col:2,dir:'desc'}))});
  actual.push({period,baseline,lists,unchanged:before===JSON.stringify(rows),population:rows.filter(Boolean).length});
 }
 const run=(q,cat,col,dir)=>summarize(rankPlayerDirectory(fixture,q,cat,{col,dir}));
 return {actual,fixture:{rank:run('','all',2,'desc'),ascending:run('','all',2,'asc'),alias:run(' FORMER ALPHA ','all',2,'desc'),filtered:run('','reliable',2,'desc'),category:run('','all',7,'desc')}};
})()`,context,{timeout:10000});
const rowIds=rows=>Array.from(rows,r=>r.id);
assert.deepEqual(rowIds(directory.fixture.rank),['3','1','2','5','6','4']);
assert.deepEqual(rowIds(directory.fixture.ascending),['5','1','2','3','6','4']);
assert.deepEqual(rowIds(directory.fixture.alias),['2']);
assert.equal(directory.fixture.alias[0].rank,3);
assert.deepEqual(rowIds(directory.fixture.filtered),['2']);
assert.equal(directory.fixture.filtered[0].rank,3);
assert.deepEqual(rowIds(directory.fixture.category),['3','1','2','5','6','4']);
const categoryRank={underperformer:0,developing:1,reliable:2,strong:3,elite:4};
const sortValue=(r,col)=>[r.rank,r.name.toLowerCase(),r.overall,r.reliability,r.contribution,r.percent,r.count,categoryRank[r.category]??null][col];
for(const {period,baseline,lists,unchanged,population} of directory.actual){
 assert.ok(unchanged,'Directory input mutated: '+period);
 assert.equal(baseline.length,population);
 const byId=new Map(baseline.map(r=>[r.id,r]));
 assert.equal(byId.size,baseline.length);
 let rank=0;
 for(const r of baseline)assert.equal(r.rank,r.overall===null?null:++rank,'Global rank: '+period);
 for(const {state,rows} of lists){
  const q=state.query.trim().toLowerCase();
  const expected=baseline.filter(r=>(state.category==='all'||r.category===state.category)&&(!q||[r.name,...r.names].some(n=>n.toLowerCase().includes(q))));
  assert.equal(rows.length,expected.length);
  assert.equal(new Set(rowIds(rows)).size,rows.length);
  const expectedIds=new Set(rowIds(expected));
  for(const row of rows){assert.ok(expectedIds.has(row.id));assert.equal(row.rank,byId.get(row.id).rank);}
  for(let i=1;i<rows.length;i++){
   const a=sortValue(rows[i-1],state.col),b=sortValue(rows[i],state.col);
   assert.ok(a!==null||b===null,'Nulls must sort last');
   if(a!==null&&b!==null)assert.ok(state.dir==='asc'?a<=b:a>=b,'Directory sort: '+period+' '+JSON.stringify(state));
  }
 }
}
console.log('ANALYTICAL_DIRECTORY_DIGEST '+require('node:crypto').createHash('sha256').update(JSON.stringify(directory.actual.map(({period,baseline,lists})=>({period,baseline,lists})))).digest('hex'));
