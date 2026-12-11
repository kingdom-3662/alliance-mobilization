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
 const recent=orderRecentPerformancePlayers(Array.from(buildRecentProfiles(data,data.events.slice(-3),profiles).values()),categories);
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
 const sharedAll=data.players.map(player=>buildPlayerPeriodStats(player,'all',profiles.get(String(player.id)),null,windowEvents));
 const sharedRecent=data.players.map(player=>buildPlayerPeriodStats(player,'recent',null,recent.get(String(player.id)),windowEvents));
 // Compare the extracted production row builder with the pre-extraction independent formulas.
 const projection=row=>row?{id:row.id,eventsParticipated:row.eventsParticipated,overall:row.overall,reliability:row.reliability,contribution:row.contribution,category:row.requirementScore.category,percent:row.requirementScore.percent}:null;
 const rowParity=JSON.stringify(allRows.map(projection))===JSON.stringify(sharedAll.map(projection))&&JSON.stringify(recentRows.map(projection))===JSON.stringify(sharedRecent.map(projection));
 const categories=['all','elite','strong','reliable','developing','underperformer','unavailable'];
 const cases=[
  ['2','Alpha',80,'reliable',['Former Alpha']],['1','Alpha',80,'strong',[]],
  ['3','Beta',90,'elite',[]],['4','Gamma',null,'unavailable',['Old Gamma']],
  ['5','Delta',60,'developing',[]],['6','Echo',null,'unavailable',[]]
 ];
 const fixture=cases.map(([id,currentName,overall,category,names])=>({id,currentName,overall,names,reliability:overall,contribution:overall,eventsParticipated:2,requirementScore:{category,percent:overall}}));
 const summarize=rows=>rows.map(r=>({id:String(r.id),name:r.currentName,names:r.names||[],rank:r.originalPosition,overall:r.overall,reliability:r.reliability,contribution:r.contribution,percent:r.requirementScore.percent,count:r.eventsParticipated,category:r.requirementScore.category}));
 const actual=[];
 for(const [period,rows] of [['all',sharedAll],['recent',sharedRecent]]){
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
 return {actual,rowParity,fixture:{rank:run('','all',2,'desc'),ascending:run('','all',2,'asc'),alias:run(' FORMER ALPHA ','all',2,'desc'),filtered:run('','reliable',2,'desc'),category:run('','all',7,'desc')}};
})()`,context,{timeout:10000});
assert.ok(directory.rowParity,'Extracted period rows must match independent pre-extraction formulas');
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

// Assessment helper boundaries, transition matrix and name/count ordering.
const assessmentHelpers=vm.runInContext(`(()=>{
 const categories=['elite','strong','reliable','developing','underperformer','unavailable'];
 const profile={count:3,attainment:123,dnaScore:90,reliabilityScore:95,contributionScore:90,raw:{reliability:100}};
 const player={id:'fixture',currentName:'Fixture',events:[{eventId:'1',event:'Renamed'},{event:'Legacy'},{eventId:'other',event:'Legacy'}]};
 const recent={profile,category:'elite',percent:123};
 const events=[{id:'1',name:'Current'},{id:'2',name:'Legacy'}];
 const recentRows=[null,{category:'unavailable',percent:null,count:1,player:{currentName:'B'}},{category:'elite',percent:120,count:3,player:{currentName:'Z'}},{category:'elite',percent:120,count:3,player:{currentName:'A'}},{category:'unavailable',percent:null,count:2,player:{currentName:'A'}}];
 return {
  eligible:buildPlayerRequirementScore(profile),
  ineligible:buildPlayerRequirementScore({...profile,count:2,dnaScore:null}),
  all:buildPlayerPeriodStats(player,'all',profile,null,events),
  recent:buildPlayerPeriodStats(player,'recent',null,recent,events),
  absent:buildPlayerPeriodStats(player,'recent',null,null,events),
  ordered:orderRecentPerformancePlayers(recentRows,categories).map(r=>[r.category,r.player.currentName,r.count]),
  transitions:categories.flatMap(from=>[...categories,null].map(to=>({from,to,direction:buildClassificationTransition(player,{category:from},to?{category:to}:null).direction})))
 };
})()`,context,{timeout:10000});
assert.equal(assessmentHelpers.eligible.category,'elite');
assert.equal(assessmentHelpers.eligible.percent,123);
assert.equal(assessmentHelpers.eligible.count,3);
assert.equal(assessmentHelpers.ineligible.category,'unavailable');
assert.equal(assessmentHelpers.ineligible.percent,null);
assert.equal(assessmentHelpers.all.eventsParticipated,3);
assert.equal(assessmentHelpers.recent.eventsParticipated,2);
assert.equal(assessmentHelpers.absent,null);
assert.equal(JSON.stringify(assessmentHelpers.ordered),JSON.stringify([['elite','A',3],['elite','Z',3],['unavailable','A',2],['unavailable','B',1]]));
for(const {from,to,direction} of assessmentHelpers.transitions){
 const a=categoryRank[from],b=categoryRank[to];
 assert.equal(direction,a===undefined||b===undefined?'unavailable':b>a?'up':b<a?'down':'same');
}

// Native-unit event comparison: exercise production data preparation independently of rendering.
const eventCompare=vm.runInContext(`(()=>{
 const data=window.ALLIANCE_DATA,keys=['zero','below75','below100','below150','below200','atLeast200','unavailable'];
 const units={requirementRate:'%',activeShare:'%',questCompletion:'%',averagePoints:'points',questEfficiency:'ppq',requirementAttainment:'%'};
 const build=(events,measure)=>{
  const sides=['a','b','c'].slice(0,events.length),model=buildEventComparison(events,measure,sides);
  const metrics=events.map(eventAnalytics);
  const ratio=(n,d)=>Number.isFinite(n)&&Number.isFinite(d)&&d>0?100*n/d:null;
  const expected=events.map((event,i)=>{
   const m=metrics[i];
   return {points:Number.isFinite(m.reportedPoints)&&m.reportedPoints>=0?m.reportedPoints:null,
    placement:Number.isInteger(m.placement)&&m.placement>0?m.placement:null,
    concentration:[m.medianPoints,m.top20PercentShare,m.minimum>0?ratio(m.bands.below200.count+m.bands.atLeast200.count,m.validPointEntries):null],
    distribution:keys.map(k=>measure==='points'?ratio(m.bands[k].points,m.recordedPoints):ratio(m.bands[k].count,m.recordedEntries)),
    quality:[m.recordedEntries,m.validPointEntries,m.invalidPointEntries,m.invalidQuestRows,m.recordedPoints,m.pointsDiscrepancy],
    metadata:[m.minimum,event.level??null,event.reward??null]};
  });
  const actual=sides.map((side,i)=>({points:model.p[i],placement:model.rank[i],concentration:model.concentration.map(r=>r[side]),distribution:model.bandRows.map(r=>r[side]),quality:model.quality.map(r=>r[side]),metadata:model.metaRows.map(r=>r[side])}));
  const scales=Object.entries(units).map(([key,unit])=>({key,unit,values:model.m.map(m=>m[key]),max:eventComparisonMetricScale(key,model.m.map(m=>m[key]),unit)}));
  return {ids:events.map(e=>e.id),measure,actual,expected,scales,thresholds:model.bandRows.map(r=>r.threshold),sideKeys:Object.keys(model.bandRows[0]).filter(k=>['a','b','c'].includes(k))};
 };
 const actual=[];
 // Every distinct pair in both reference orders; recent triples with each reference.
 for(let i=0;i<data.events.length;i++)for(let j=0;j<data.events.length;j++)if(i!==j)
  for(const measure of ['entries','points'])actual.push(build([data.events[i],data.events[j]],measure));
 const triple=data.events.slice(-3);
 if(triple.length===3)for(let i=0;i<3;i++)for(const measure of ['entries','points'])
  actual.push(build([...triple.slice(i),...triple.slice(0,i)],measure));
 const fixture=[
  {id:'zero',minimumPoints:100,alliancePoints:0,allianceRank:'1',level:'2/5',reward:'Example',rows:[{points:0,started:0,completed:0}]},
  {id:'mixed',minimumPoints:100,alliancePoints:400,allianceRank:'2',rows:[{points:50},{points:150},{points:200},{points:null}]},
  {id:'empty',minimumPoints:null,alliancePoints:null,allianceRank:'0',rows:[]}
 ];
 return {actual,fixture:['entries','points'].map(measure=>build(fixture,measure)),
  scaleCases:[eventComparisonMetricScale('requirementAttainment',[null,151],'%'),eventComparisonMetricScale('requirementAttainment',[null,0],'%'),eventComparisonMetricScale('activeShare',[0,82],'%'),eventComparisonMetricScale('averagePoints',[0,null],'points'),eventComparisonMetricScale('averagePoints',[123,456],'points')]};
})()`,context,{timeout:10000});
for(const item of [...eventCompare.actual,...eventCompare.fixture]){
 assert.equal(JSON.stringify(item.actual),JSON.stringify(item.expected),'Event comparison parity: '+item.ids.join(',')+' '+item.measure);
 assert.equal(JSON.stringify(item.thresholds),JSON.stringify([false,false,false,true,false,false,false]));
 assert.equal(JSON.stringify(item.sideKeys),JSON.stringify(['a','b','c'].slice(0,item.ids.length)));
 for(const {key,unit,values,max} of item.scales){
  assert.ok(Number.isFinite(max)&&max>0);
  assert.ok(values.every(v=>v===null||max>=v),'Event metric scale: '+key);
  if(unit==='%'&&key!=='requirementAttainment')assert.equal(max,100);
  if(key==='requirementAttainment')assert.ok(max>=150&&max%50===0);
 }
}
const [entryFixture,pointFixture]=eventCompare.fixture;
assert.equal(JSON.stringify(entryFixture.actual[0].distribution),JSON.stringify([100,0,0,0,0,0,0]));
assert.ok(pointFixture.actual[0].distribution.every(v=>v===null));
assert.equal(JSON.stringify(entryFixture.actual[1].distribution),JSON.stringify([0,25,0,0,25,25,25]));
assert.equal(JSON.stringify(pointFixture.actual[1].distribution),JSON.stringify([0,12.5,0,0,37.5,50,0]));
assert.ok(entryFixture.actual[2].distribution.every(v=>v===null));
assert.equal(entryFixture.actual[2].placement,null);
assert.equal(entryFixture.actual[0].metadata[1],'2/5');
assert.equal(entryFixture.actual[1].concentration[2],100*2/3);
assert.equal(JSON.stringify(eventCompare.scaleCases),JSON.stringify([200,150,100,1,500]));
console.log('ANALYTICAL_EVENT_COMPARE_DIGEST '+require('node:crypto').createHash('sha256').update(JSON.stringify(eventCompare.actual.map(({expected,...item})=>item))).digest('hex'));

// Player comparison model and numeric reference differences are independent of HTML.
const comparisonHelpers=vm.runInContext(`(()=>{
 const data=window.ALLIANCE_DATA,profiles=buildHistoricalProfiles(data).profiles;
 const recent=buildRecentProfiles(data,data.events.slice(-3),profiles);
 const players=data.players.slice(0,12),sides=['a','b','c'];
 const selected=(player,period)=>period==='recent'?(recent.get(String(player.id))?.profile||{dnaScore:null}):profiles.get(String(player.id));
 const actual=[];
 for(const period of ['all','recent'])for(let i=0;i<players.length;i++)for(let j=0;j<players.length;j++)if(i!==j){
  const pair=[players[i],players[j]],third=players.find(p=>p!==pair[0]&&p!==pair[1]);
  for(const subjects of [pair,third?[...pair,third]:pair]){
   const pp=subjects.map(p=>selected(p,period)),model=buildPlayerComparison(subjects,pp,sides);
   const scores=pp.map(p=>p.dnaScore),expectedSpread=scores.every(Number.isFinite)?Math.max(...scores)-Math.min(...scores):null;
   const numeric=v=>v===null||v===undefined||v===''||!Number.isFinite(Number(v))?null:Number(v);
   const keys=['averagePoints','eventsParticipated','bestRank','averagePPQ'];
   const expected=keys.map(k=>subjects.map(p=>numeric(p[k])));
   const values=model.raw.map(row=>subjects.map((p,n)=>row[sides[n]]));
   actual.push({period,ids:subjects.map(p=>String(p.id)),model,expectedSpread,expected,values,scores});
  }
 }
 const fixturePlayers=[{averagePoints:20,eventsParticipated:3,bestRank:2,averagePPQ:4.5},{averagePoints:'',eventsParticipated:0,bestRank:null,averagePPQ:'3.2'},{averagePoints:40,eventsParticipated:5,bestRank:1}];
 return {actual,fixture:buildPlayerComparison(fixturePlayers,[{dnaScore:80},{dnaScore:null},{dnaScore:90}],sides),
  differences:[comparisonDifference(20,10),comparisonDifference(10,20),comparisonDifference(null,20),comparisonDifference(0,0),roundedComparisonDifference(2,5,'count','rank'),roundedComparisonDifference(4.24,2,'score'),roundedComparisonDifference(2,4.24,'score'),roundedComparisonDifference(1.5,0,'count'),roundedComparisonDifference(null,0,'count')],
  points:[eventPointComparisonDifference(150,100),eventPointComparisonDifference(50,100),eventPointComparisonDifference(50,0),eventPointComparisonDifference(null,100),eventPointComparisonDifference(100,100)],
  spread:buildPlayerComparison(fixturePlayers,[{dnaScore:80},{dnaScore:70},{dnaScore:90}],sides).spread};
})()`,context,{timeout:10000});
for(const row of comparisonHelpers.actual){
 assert.equal(JSON.stringify(row.values),JSON.stringify(row.expected),'Player comparison recorded results parity');
 assert.equal(JSON.stringify(row.model.scores),JSON.stringify(row.scores));
 assert.equal(row.model.spread,row.expectedSpread);
 assert.equal(JSON.stringify(row.model.raw.map(r=>Object.keys(r).filter(k=>['a','b','c'].includes(k)))),JSON.stringify(Array.from({length:4},()=>['a','b','c'].slice(0,row.ids.length))));
}
assert.equal(comparisonHelpers.fixture.spread,null);
assert.equal(comparisonHelpers.spread,20);
assert.equal(JSON.stringify(comparisonHelpers.fixture.raw.map(r=>[r.a,r.b,r.c])),JSON.stringify([[20,null,40],[3,0,5],[2,null,1],[4.5,3.2,null]]));
assert.equal(JSON.stringify(comparisonHelpers.differences),JSON.stringify([10,-10,null,0,3,2.2,-2.2,2,null]));
assert.equal(JSON.stringify(comparisonHelpers.points),JSON.stringify([{delta:50,relative:50,round:50},{delta:-50,relative:-50,round:-50},{delta:50,relative:null,round:null},{delta:null,relative:null,round:null},{delta:0,relative:0,round:0}]));
console.log('ANALYTICAL_PLAYER_COMPARE_DIGEST '+require('node:crypto').createHash('sha256').update(JSON.stringify(comparisonHelpers.actual.map(({period,ids,model})=>({period,ids,model})))).digest('hex'));

// Dashboard leaderboard: independently verify eligibility, rankings, leaders and top-ten order.
const dashboardChecks=vm.runInContext(`(()=>{
 const data=window.ALLIANCE_DATA,profiles=buildHistoricalProfiles(data).profiles;
 const recent=buildRecentProfiles(data,data.events.slice(-3),profiles),report=buildPerformanceSignals(data);
 const rows=data.players.map(p=>{
  const historical=profiles.get(String(p.id)),r=recent.get(String(p.id))||null;
  return {p,historical,recent:r,transition:buildClassificationTransition(p,buildPlayerRequirementScore(historical),r)};
 });
 const identity=(a,b)=>a.p.currentName.localeCompare(b.p.currentName)||String(a.p.id).localeCompare(String(b.p.id));
 const summarize=pool=>pool.map(e=>({id:String(e.p.id),name:e.p.currentName,rank:e.rank,overall:e.profile.dnaScore,reliability:e.profile.reliabilityScore,contribution:e.profile.contributionScore,from:e.transition.from,to:e.transition.to,momentum:e.momentum}));
 const actual=['all','recent'].map(period=>{
  const pool=buildDashboardPerformancePool(rows,period,report);
  const expected=rows.filter(r=>r.recent&&['elite','strong','reliable'].includes(r.recent.category)&&(period==='recent'||['elite','strong','reliable'].includes(r.transition.from))).map(r=>({
   ...r,profile:period==='recent'?{dnaScore:r.recent.dna,reliabilityScore:r.recent.reliabilityScore,contributionScore:r.recent.contributionScore}:r.historical,
   momentum:performanceMomentum(report.entries.find(e=>String(e.player.id)===String(r.p.id)))
  })).filter(e=>[e.profile.dnaScore,e.profile.reliabilityScore,e.profile.contributionScore].every(Number.isFinite)).sort((a,b)=>b.profile.dnaScore-a.profile.dnaScore||identity(a,b)).map((r,i)=>({...r,rank:i+1}));
  const leaders=['dnaScore','reliabilityScore','contributionScore'].map(key=>{
   const leader=dashboardMetricLeader(pool,key),max=pool.length?Math.max(...pool.map(e=>e.profile[key])):null;
   const tied=pool.filter(e=>max!==null&&Math.abs(e.profile[key]-max)<1e-9);
   return {key,id:leader?String(leader.p.id):null,value:leader?.profile[key]??null,ties:leader?.ties??0,max,expectedTies:tied.length};
  });
  const sorts=[];
  for(let col=0;col<6;col++)for(const dir of ['asc','desc'])sorts.push({col,dir,rows:summarize(sortDashboardTopRows(pool,period,{col,dir}))});
  return {period,pool:summarize(pool),expected:summarize(expected),leaders,sorts};
 });
 const make=(id,name,score,category='reliable',recentCategory=category,valid=true)=>{
  const p={id,currentName:name},historical={dnaScore:score,reliabilityScore:80,contributionScore:75};
  const recent={category:recentCategory,dna:score,reliabilityScore:valid?80:null,contributionScore:75};
  return {p,historical,recent,transition:{from:category,to:recentCategory}};
 };
 const fixture=[make('2','Alpha',90),make('1','Alpha',90),make('3','Beta',85,'developing','reliable'),make('4','Gamma',99,'elite','developing'),make('5','Delta',95,'elite','elite',false),...Array.from({length:10},(_,i)=>make('x'+i,'Extra '+i,70-i))];
 fixture.push({...make('absent','Absent',100),recent:null});
 const all=buildDashboardPerformancePool(fixture,'all',{entries:[]}),last=buildDashboardPerformancePool(fixture,'recent',{entries:[]});
 return {actual,fixture:{all:all.map(e=>e.p.id),recent:last.map(e=>e.p.id),leader:dashboardMetricLeader(last,'dnaScore')?.p.id,ties:dashboardMetricLeader(last,'dnaScore')?.ties,top:sortDashboardTopRows(last,'recent',{col:2,dir:'asc'}).map(e=>e.p.id),empty:dashboardMetricLeader([],'dnaScore')}};
})()`,context,{timeout:10000});
for(const {period,pool,expected,leaders,sorts} of dashboardChecks.actual){
 assert.equal(JSON.stringify(pool),JSON.stringify(expected),'Dashboard population parity: '+period);
 assert.equal(new Set(pool.map(r=>r.id)).size,pool.length);
 for(const l of leaders){assert.equal(l.value,l.max);assert.equal(l.ties,l.expectedTies);}
 const top=pool.slice(0,10),rankById=new Map(top.map(r=>[r.id,r.rank]));
 const value=(r,col)=>[r.rank,r.name.toLocaleLowerCase(),r.overall,r.reliability,r.contribution,categoryRank[period==='recent'?r.to:r.from]][col];
 for(const {col,dir,rows} of sorts){
  assert.equal(rows.length,top.length);
  assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
  for(const row of rows)assert.equal(row.rank,rankById.get(row.id));
  for(let i=1;i<rows.length;i++){
   const a=value(rows[i-1],col),b=value(rows[i],col);
   assert.ok(dir==='asc'?a<=b:a>=b,'Dashboard sort order');
   if(a===b)assert.ok(rows[i-1].rank<rows[i].rank,'Dashboard rank tie-break');
  }
 }
}
assert.equal(JSON.stringify(dashboardChecks.fixture.all.slice(0,3)),JSON.stringify(['5','1','2']));
assert.equal(JSON.stringify(dashboardChecks.fixture.recent.slice(0,3)),JSON.stringify(['1','2','3']));
assert.ok(!dashboardChecks.fixture.recent.includes('5')&&!dashboardChecks.fixture.recent.includes('4')&&!dashboardChecks.fixture.recent.includes('absent'));
assert.equal(dashboardChecks.fixture.leader,'1');
assert.equal(dashboardChecks.fixture.ties,2);
assert.equal(dashboardChecks.fixture.top.length,10);
assert.equal(JSON.stringify(dashboardChecks.fixture.top),JSON.stringify(dashboardChecks.fixture.recent.slice(0,10).map((id,i)=>({id,i})).sort((a,b)=>{
 const score=id=>id==='1'||id==='2'?90:id==='3'?85:70-Number(id.slice(1));
 return score(a.id)-score(b.id)||a.i-b.i;
}).map(x=>x.id)));
assert.equal(dashboardChecks.fixture.empty,null);
console.log('ANALYTICAL_DASHBOARD_DIGEST '+require('node:crypto').createHash('sha256').update(JSON.stringify(dashboardChecks.actual.map(({expected,...row})=>row))).digest('hex'));
