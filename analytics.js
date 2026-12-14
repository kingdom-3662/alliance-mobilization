// Shared analytical calculations. Data is supplied by callers; no DOM or application state.
/* Classification measures absolute expectations first, relative excellence second. */
const classificationRules={minimumReliability:80,minimumAttainment:100,minimumMetRate:200/3,eliteReliability:95,eliteContribution:90,eliteMetRate:90,strongReliability:90,strongContribution:75,strongMetRate:80,severeReliability:60,severeAttainment:60,severeMetRate:100/3};
const classificationMethod='Reliable: Reliability ≥80, average requirement attainment ≥100%, and minimum met in at least two-thirds of eligible results. Strong additionally requires Reliability ≥90, Contribution ≥75 and requirements met ≥80%; Elite requires ≥95, ≥90 and ≥90%, respectively. Below Reliable: Underperformer if Reliability <60, average attainment <60%, or requirements met <one-third; otherwise Inconsistent. Relative contribution alone never causes a below-expectations classification. All six performance metrics required.';
function classifyPerformance(profile,eligible=true){
 if(!eligible||!profile||![profile.reliabilityScore,profile.contributionScore,profile.attainment,profile.raw?.reliability].every(Number.isFinite))return 'unavailable';
 const r=profile.reliabilityScore,c=profile.contributionScore,a=profile.attainment,m=profile.raw.reliability,t=classificationRules;
 if(r>=t.minimumReliability&&a>=t.minimumAttainment&&m+1e-9>=t.minimumMetRate){
  if(r>=t.eliteReliability&&c>=t.eliteContribution&&m>=t.eliteMetRate)return 'elite';
  if(r>=t.strongReliability&&c>=t.strongContribution&&m>=t.strongMetRate)return 'strong';
  return 'reliable';
 }
 return r<t.severeReliability||a<t.severeAttainment||m+1e-9<t.severeMetRate?'underperformer':'developing';
}

const profileContributionTarget=150;
const profileAxes=[
 {key:'reliability',icon:'target',group:'reliability',label:'Requirement met',lines:['Requirement','met'],description:'Eligible recorded events meeting their minimum requirement divided by all eligible recorded events.'},
 {key:'participation',icon:'participation',group:'reliability',label:'Event participation',lines:['Event','participation'],description:'Recorded eligible events divided by events since the first eligible recorded result, through the latest alliance event. Actual membership dates are unknown.'},
 {key:'completion',icon:'completion',group:'reliability',label:'Quest completion',lines:['Quest','completion'],description:'Pooled completed quests divided by started quests, excluding incomplete or inconsistent quest records.'},
 {key:'points',icon:'bars',group:'contribution',label:'Points contribution',lines:['Points','contribution'],description:'Total points divided by the sum of alliance mean points per recorded player in the same eligible events.'},
 {key:'efficiency',icon:'efficiency',group:'contribution',label:'Quest efficiency',lines:['Quest','efficiency'],description:'Pooled player points per completed quest compared with the alliance pooled efficiency for the same events, weighted by player quest counts.'},
 {key:'attainment',icon:'gauge',group:'contribution',label:'Requirement attainment',lines:['Requirement','attainment'],description:'Mean player requirement attainment divided by mean alliance requirement attainment over the same eligible events.'}
];
const profileMinimumEvents=3,profileMinimumQuests=15;
const signalThreshold=10,signalMinorThreshold=5;
const signalMetrics=profileAxes.map(axis=>({...axis,unit:'%',deltaUnit:' pp',binary:axis.key==='reliability'||axis.key==='participation'}));


function signalNumber(value){
 return value===null||value===undefined||value===''||!Number.isFinite(Number(value))?null:Number(value);
}
function signalMean(values){
 return values.length&&values.every(Number.isFinite)?values.reduce((sum,v)=>sum+v,0)/values.length:null;
}
function signalRatio(numerator,denominator,scale=1){
 return Number.isFinite(numerator)&&Number.isFinite(denominator)&&denominator>0?scale*numerator/denominator:null;
}
function signalCompare(metric,baselineRaw,latestRaw){
 const baseline=profileMetricScore(metric,baselineRaw),latest=profileMetricScore(metric,latestRaw);
 const baseScale=profileMetricScale(metric,baselineRaw),lastScale=profileMetricScale(metric,latestRaw);
 const valid=Number.isFinite(baseScale)&&Number.isFinite(lastScale);
 const delta=valid?lastScale-baseScale:null,displayDelta=valid?latest-baseline:null;
 const significant=valid&&(metric.binary?Math.abs(delta)>1e-9:Math.abs(delta)+1e-9>=signalThreshold);
 const minor=valid&&!significant&&Math.abs(delta)+1e-9>=signalMinorThreshold;
 return {baseline,latest,baselineRaw,latestRaw,delta,displayDelta,minor,direction:!valid?'unavailable':significant?(delta>0?'up':'down'):'stable'};
}
function buildPerformanceSignals(data){
 const events=data.events.slice(-4);
 if(events.length<4)return {events,entries:[],assessed:0,metricPlayers:0,missing:0,zero:0};
 const priorEvents=events.slice(0,3),latestEvent=events[3],benchmarks=profileEventBenchmarks(data);
 const recordedLatest=new Set((latestEvent.rows||[]).map(r=>String(r.playerId??'')));
 const records=(p,e)=>(p.events||[]).find(r=>String(r.eventId)===String(e.id)||(!r.eventId&&String(r.event)===String(e.name)));
 const entries=[];
 for(const player of data.players){
  const prior=historicalProfileMetrics(player,{...data,events:priorEvents,participationEvents:data.events},benchmarks,{fixedWindow:true,minimumQuests:15});
  if(prior.count!==3)continue;
  const last=historicalProfileMetrics(player,{...data,events:[latestEvent],participationEvents:data.events},benchmarks,{fixedWindow:true,minimumQuests:5});
  const record=records(player,latestEvent);
  const missing=!record&&!recordedLatest.has(String(player.id))&&last.window>0;
  if(!last.count&&!missing)continue;
  const metrics=Object.fromEntries(signalMetrics.map(m=>[m.key,signalCompare(m,prior.comparable[m.key],missing&&m.key!=='participation'?null:last.comparable[m.key])]));
  const alerts=[];
  if(missing)alerts.push({kind:'missing',direction:'neutral',label:'Missed latest event'});
  else{
   if(signalNumber(record.points)===0)alerts.push({kind:'zero',direction:'down',label:'Zero-point result'});
  }
  entries.push({player,missing,assessed:!missing,metrics,alerts});
 }
 const isSignal=m=>m.direction==='up'||m.direction==='down';
 const assessed=entries.filter(e=>e.assessed);
 return {events,entries,assessed:assessed.length,metricPlayers:assessed.filter(e=>Object.values(e.metrics).some(isSignal)).length,
  missing:entries.filter(e=>e.missing).length,zero:assessed.filter(e=>e.alerts.some(a=>a.kind==='zero')).length};
}

function profileNonnegative(v){const n=signalNumber(v);return n!==null&&n>=0;}
/* Event analytics foundation: raw account rows, not canonical player histories.
   No membership denominator or composite event score is inferred. */
function eventAnalytics(event){
 const rows=event.rows||[],validPoints=rows.filter(r=>profileNonnegative(r.points));
 const n=validPoints.length,positive=validPoints.filter(r=>Number(r.points)>0),zero=validPoints.filter(r=>Number(r.points)===0);
 const points=validPoints.reduce((sum,r)=>sum+Number(r.points),0),reported=signalNumber(event.alliancePoints),minimum=signalNumber(event.minimumPoints);
 const hasMinimum=minimum!==null&&minimum>0;
 const met=hasMinimum?validPoints.filter(r=>Number(r.points)>=minimum).length:null;
 const questRows=rows.filter(r=>profileNonnegative(r.started)&&profileNonnegative(r.completed)&&Number(r.completed)<=Number(r.started));
 const started=questRows.reduce((sum,r)=>sum+Number(r.started),0),completed=questRows.reduce((sum,r)=>sum+Number(r.completed),0);
 const efficiencyRows=validPoints.filter(r=>profileNonnegative(r.completed)&&Number(r.completed)>0);
 const efficiencyPoints=efficiencyRows.reduce((sum,r)=>sum+Number(r.points),0),efficiencyQuests=efficiencyRows.reduce((sum,r)=>sum+Number(r.completed),0);
 const descending=validPoints.map(r=>Number(r.points)).sort((a,b)=>b-a),ascending=descending.slice().reverse();
 const median=n?(ascending[Math.floor((n-1)/2)]+ascending[Math.floor(n/2)])/2:null;
 const topShare=k=>signalRatio(descending.slice(0,k).reduce((sum,v)=>sum+v,0),points,100);
 const bandKeys=['zero','below75','below100','below150','below200','atLeast200','unavailable'];
 const bands=Object.fromEntries(bandKeys.map(k=>[k,{count:0,points:0}]));
 for(const r of rows){
  const p=signalNumber(r.points);
  const k=p===null||p<0?'unavailable':p===0?'zero':!hasMinimum?'unavailable':p<.75*minimum?'below75':p<minimum?'below100':p<1.5*minimum?'below150':p<2*minimum?'below200':'atLeast200';
  bands[k].count++;if(p!==null&&p>=0)bands[k].points+=p;
 }
 return {id:event.id,name:event.name,reportedPoints:reported,recordedPoints:n?points:null,pointsDiscrepancy:reported!==null&&n?reported-points:null,
  placement:signalNumber(Number.parseInt(event.allianceRank,10)),levels:signalNumber(event.level),minimum,recordedEntries:rows.length,validPointEntries:n,invalidPointEntries:rows.length-n,
  activeEntries:positive.length,zeroEntries:zero.length,activeShare:signalRatio(positive.length,n,100),zeroShare:signalRatio(zero.length,n,100),
  metEntries:met,requirementRate:hasMinimum?signalRatio(met,n,100):null,
  validQuestRows:questRows.length,invalidQuestRows:rows.length-questRows.length,validStartedQuests:started,validCompletedQuests:completed,
  questCompletion:signalRatio(completed,started,100),efficiencyQuests,efficiencyPoints,questEfficiency:signalRatio(efficiencyPoints,efficiencyQuests),
  averagePoints:signalRatio(points,n),medianPoints:median,requirementAttainment:hasMinimum?signalRatio(points,n*minimum,100):null,
  top10Share:topShare(10),top20PercentEntries:Math.ceil(n*.2),top20PercentShare:topShare(Math.ceil(n*.2)),bands};
}
function profileEventBenchmarks(data){
 return new Map(data.events.map(event=>{
  const rows=(event.rows||[]).filter(r=>profileNonnegative(r.points));
  const points=rows.map(r=>Number(r.points)),mean=signalMean(points);
  const minimum=signalNumber(event.minimumPoints);
  const q=rows.filter(r=>profileNonnegative(r.completed)&&Number(r.completed)>0);
  const ppq=signalRatio(q.reduce((s,r)=>s+Number(r.points),0),q.reduce((s,r)=>s+Number(r.completed),0));
  return [String(event.id),{points:mean,attainment:signalRatio(mean,minimum,100),ppq}];
 }));
}
// One read-only participation assessment for every scoring and presentation path.
const participationReviewStatuses=new Set(['confirmed_member','confirmed_outside','likely_member','likely_outside','observed_member','uncertain','before_joining','after_leaving','outside_ownership']);
function approvedParticipationPolicy(data){
 const source=data.eventMembership;
 if(!source||![1,2].includes(source.schemaVersion)||source.publicationApproved!==true||source.scoringApproved!==true||!source.profiles||!Array.isArray(data.players))return false;
 // Version 1 is the existing complete review. Version 2 explicitly declares
 // every profile reviewed or legacy. No missing entry is an implicit opt-in.
 const events=data.participationEvents||data.events;
 if(!Array.isArray(events))return false;
 const ids=data.players.map(p=>String(p.id));
 if(source.schemaVersion===2&&(new Set(ids).size!==ids.length||Object.keys(source.profiles).length!==ids.length))return false;
 return ids.every(id=>{
  if(!Object.hasOwn(source.profiles,id))return false;
  const profile=source.profiles[id];
  if(source.schemaVersion===2&&profile==='legacy')return true;
  return profile&&typeof profile==='object'&&!Array.isArray(profile)&&
   (source.schemaVersion!==2||Object.keys(profile).length===events.length)&&events.every(e=>
    Object.hasOwn(profile,String(e.id))&&participationReviewStatuses.has(profile[String(e.id)]));
 });
}
function reviewedParticipationProfile(data,id){
 if(!approvedParticipationPolicy(data)||!Object.hasOwn(data.eventMembership.profiles,String(id)))return false;
 return data.eventMembership.profiles[String(id)]!=='legacy';
}
function assessParticipation(player,data,options={}){
 const reviewed=reviewedParticipationProfile(data,player.id);
 const records=player.events||[];
 const rows=data.events.map(event=>{
  const result=records.find(r=>String(r.eventId)===String(event.id)||(!r.eventId&&String(r.event)===String(event.name)));
  const eligible=Boolean(result&&profileNonnegative(result.points)&&signalNumber(event.minimumPoints)>0);
  const excluded=(event.rows||[]).some(r=>String(r.playerId)===String(player.id)&&r.includeInPlayerStats===false);
  return {event,result,eligible,excluded};
 });
 const first=rows.findIndex(x=>x.eligible);
 const fullEvents=data.participationEvents||data.events;
 const cutoff=!reviewed&&data.legacyAssessmentWindowEnd?.[String(player.id)],cutoffIndex=cutoff?fullEvents.findIndex(e=>String(e.id)===cutoff):-1;
 const items=rows.map((row,index)=>{
  const {event,result,eligible,excluded}=row;
  const evidence=reviewed?data.eventMembership.profiles[String(player.id)][String(event.id)]:null;
  let status='uncertain',assessed=false,detail=evidence;
  if(eligible){status='recorded';assessed=true}
  else if(!reviewed&&cutoffIndex>=0&&fullEvents.findIndex(e=>String(e.id)===String(event.id))>cutoffIndex){status='outside_ownership';detail='outside_ownership'}
  else if(!reviewed){
   assessed=Boolean(options.fixedWindow||first>=0&&index>=first);
   status=excluded?'excluded':result?'invalid':assessed?'legacy_missed':'before_assessment';
  }else if(excluded){status='excluded'}
  else if(result){status='invalid'}
  else if(['confirmed_member','likely_member','observed_member'].includes(evidence)){status='missed';assessed=true}
  else status=evidence;
  return {event,status,detail,assessed,played:eligible};
 });
 const played=items.filter(x=>x.played).length,window=items.filter(x=>x.assessed).length;
 return {reviewed,items,played,window,missed:window-played,percent:signalRatio(played,window,100)};
}

function historicalProfileMetrics(player,data,benchmarks=profileEventBenchmarks(data),options={}){
 const records=player.events||[];
 const rows=data.events.map(event=>({event,result:records.find(r=>String(r.eventId)===String(event.id)||(!r.eventId&&String(r.event)===String(event.name))),bench:benchmarks.get(String(event.id))}));
 const present=rows.filter(x=>x.result);
 const eligible=present.filter(({event,result:r})=>profileNonnegative(r.points)&&signalNumber(event.minimumPoints)>0);
 const participation=assessParticipation(player,data,options),played=participation.played,window=participation.window;
 const met=eligible.filter(({event,result:r})=>Number(r.points)>=Number(event.minimumPoints)).length;
 const qc=present.filter(({result:r})=>profileNonnegative(r.started)&&profileNonnegative(r.completed)&&Number(r.completed)<=Number(r.started));
 const started=qc.reduce((s,{result:r})=>s+Number(r.started),0),completed=qc.reduce((s,{result:r})=>s+Number(r.completed),0);
 const points=eligible.reduce((s,{result:r})=>s+Number(r.points),0);
 const expectedPoints=eligible.every(x=>Number.isFinite(x.bench?.points))?eligible.reduce((s,x)=>s+x.bench.points,0):null;
 const attainment=signalMean(eligible.map(({event,result:r})=>100*Number(r.points)/Number(event.minimumPoints)));
 const expectedAttainment=signalMean(eligible.map(x=>x.bench?.attainment));
 const q=eligible.filter(({result:r,bench})=>profileNonnegative(r.completed)&&Number(r.completed)>0&&Number.isFinite(bench?.ppq)&&bench.ppq>0);
 const efficiencyQuests=q.reduce((s,{result:r})=>s+Number(r.completed),0);
 const efficiencyPoints=q.reduce((s,{result:r})=>s+Number(r.points),0);
 const expectedEfficiencyPoints=q.reduce((s,{result:r,bench})=>s+Number(r.completed)*bench.ppq,0);
 const raw={reliability:signalRatio(met,eligible.length,100),participation:participation.percent,completion:signalRatio(completed,started,100),
  points:signalRatio(points,expectedPoints,100),efficiency:signalRatio(efficiencyPoints,expectedEfficiencyPoints,100),attainment:signalRatio(attainment,expectedAttainment,100)};
 const minQuests=options.minimumQuests??profileMinimumQuests;
 const comparable={...raw,completion:started>=minQuests?raw.completion:null,efficiency:efficiencyQuests>=minQuests?raw.efficiency:null};
 const evidence={
  reliability:met+' of '+eligible.length+' eligible requirements met',
  participation:played+' of '+window+(participation.reviewed?' assessed events':options.fixedWindow?' events in selected window':' events since first eligible result'),
  completion:completed+' of '+started+' valid started quests completed'+(present.length!==qc.length?' · '+(present.length-qc.length)+' inconsistent or incomplete records excluded':''),
  points:points.toLocaleString('en-US')+' points / '+(Number.isFinite(expectedPoints)?expectedPoints.toFixed(1):'—')+' expected points',
  efficiency:(efficiencyQuests? (efficiencyPoints/efficiencyQuests).toFixed(1):'—')+' pts/quest / '+(efficiencyQuests?(expectedEfficiencyPoints/efficiencyQuests).toFixed(1):'—')+' matched alliance pts/quest',
  attainment:(Number.isFinite(attainment)?attainment.toFixed(1):'—')+'% mean attainment / '+(Number.isFinite(expectedAttainment)?expectedAttainment.toFixed(1):'—')+'% matched alliance mean'
 };
 return {player,raw,comparable,evidence,attainment,count:eligible.length,met,played,window,started,completed,efficiencyQuests,excludedCompletionRows:present.length-qc.length};
}
function profileMetricScale(axis,value){return Number.isFinite(value)?(axis.group==='contribution'?value*100/profileContributionTarget:value):null;}
function profileMetricScore(axis,value){const scaled=profileMetricScale(axis,value);return scaled===null?null:Math.max(0,Math.min(100,scaled));}
function buildHistoricalProfiles(data){
 const benchmarks=profileEventBenchmarks(data);
 const profiles=new Map(data.players.map(player=>{
  const profile=historicalProfileMetrics(player,data,benchmarks);
  const axes=profileAxes.map(axis=>{
   const value=profile.raw[axis.key],valid=profile.comparable[axis.key];
   const score=profile.count>=profileMinimumEvents?profileMetricScore(axis,valid):null;
   return {...axis,value,score,evidence:profile.evidence[axis.key]};
  });
  const groupScore=group=>signalMean(axes.filter(a=>a.group===group).map(a=>a.score));
  const dnaScore=signalMean(axes.map(a=>a.score));
  return [String(player.id),{...profile,axes,dnaScore,reliabilityScore:groupScore('reliability'),contributionScore:groupScore('contribution')}];
 }));
 return {profiles};
}

function performanceMomentum(entry){
 if(!entry||!entry.assessed)return null;
 const d=Object.fromEntries(signalMetrics.map(m=>[m.key,entry.metrics[m.key]?.delta]));
 if(!signalMetrics.every(m=>Number.isFinite(d[m.key])))return null;
 const reliability=signalMean([d.reliability,d.participation,d.completion]);
 const volume=signalMean([d.points,d.attainment]);
 const contribution=signalMean([volume,d.efficiency]);
 return {value:signalMean([reliability,contribution]),reliability,contribution};
}

function signalDistinctCount(entry,direction){
 const flags=new Set();
 for(const [key,m] of Object.entries(entry.metrics)){
  if((m.direction==='up'||m.direction==='down')&&(!direction||m.direction===direction))flags.add((key==='points'||key==='attainment'?'volume':key)+':'+m.direction);
 }
 return flags.size;
}
function aggregateSignalDirection(entry){
 const value=performanceMomentum(entry)?.value;
 return !Number.isFinite(value)?'unavailable':value>=5?'up':value<=-5?'down':'stable';
}
function signalOverviewCounts(report){
 const counts={assessed:0,up:0,stable:0,down:0,unavailable:0};
 for(const entry of report.entries){
  const dir=aggregateSignalDirection(entry);counts[dir]++;
  if(dir!=='unavailable')counts.assessed++;
 }
 return counts;
}

// Equal-weighted average of the displayed event-level metrics; missing values are excluded.
function eventMetricMean(values){
 const valid=values.filter(value=>Number.isFinite(value));
 return valid.length?valid.reduce((sum,value)=>sum+value,0)/valid.length:null;
}

function playerEventRequirementResults(player,eventWindow){
 return eventWindow.map(event=>{
  const result=(player.events||[]).find(row=>
   String(row.eventId)===String(event.id)
   ||(!row.eventId&&String(row.event)===String(event.name))
  );
  const minimum=Number(event.minimumPoints),points=Number(result?.points);
  const percentage=result&&Number.isFinite(minimum)&&minimum>0&&Number.isFinite(points)
   ?100*points/minimum:null;
  return {event:event.name,percentage};
 });
}
// Build recent assessments from supplied records; cache ownership stays with the application.
function buildRecentProfiles(data,eventWindow,historicalProfiles){
  const benchmarks=profileEventBenchmarks(data);
  return new Map(data.players.map(p=>{
   const recent=playerEventRequirementResults(p,eventWindow);
   const h=historicalProfileMetrics(p,{...data,events:eventWindow,participationEvents:data.events},benchmarks,{fixedWindow:true});
   const axes=profileAxes.map(a=>({...a,value:h.raw[a.key],score:profileMetricScore(a,h.comparable[a.key]),evidence:h.evidence[a.key]}));
   const score=group=>signalMean(axes.filter(a=>a.group===group).map(a=>a.score));
   const profile={...h,reliabilityScore:score('reliability'),contributionScore:score('contribution')};
   const eligible=historicalProfiles.get(String(p.id)).count>=profileMinimumEvents&&h.count>=2;
   const category=classifyPerformance(profile,eligible);
   return [String(p.id),h.count?{player:p,percent:h.attainment,category,count:h.count,recent,profile:{...profile,axes:axes.map(a=>({...a,score:eligible?a.score:null})),dnaScore:eligible?signalMean(axes.map(a=>a.score)):null,reliabilityScore:eligible?profile.reliabilityScore:null,contributionScore:eligible?profile.contributionScore:null,period:'recent',minimumEvents:2,eligible},reliabilityScore:eligible?profile.reliabilityScore:null,contributionScore:eligible?profile.contributionScore:null,dna:eligible?signalMean(axes.map(a=>a.score)):null}:null];
  }));
}
function signalMatches(entry,state){
 const q=state.query.trim().toLowerCase();
 if(q&&![entry.player.currentName,...(entry.player.names||[])].some(n=>n.toLowerCase().includes(q)))return false;
 const matchesDirection=dir=>state.direction==='all'||dir===state.direction;
 const matchesMetric=key=>state.metric==='all'||state.metric===key;
 const aggregate=aggregateSignalDirection(entry);
 if(state.metric==='aggregate')return aggregate!=='unavailable'&&matchesDirection(aggregate);
 const metricHit=Object.entries(entry.metrics).some(([key,m])=>matchesMetric(key)&&matchesDirection(m.direction)&&(m.direction==='up'||m.direction==='down'));
 const alertHit=entry.alerts.some(a=>matchesMetric(a.kind==='missing'?'participation':'zero')&&matchesDirection(a.direction));
 const aggregateHit=state.metric==='all'&&(aggregate==='up'||aggregate==='down'||state.direction==='stable'&&aggregate==='stable')&&matchesDirection(aggregate);
 return metricHit||alertHit||aggregateHit||(state.scope==='assessed'&&state.metric==='all'&&state.direction==='all');
}
function performanceSignalRows(report,state){
 const count=e=>signalDistinctCount(e);
 return report.entries.filter(e=>signalMatches(e,state)).sort((a,b)=>{
  if(state.sort==='asc'||state.sort==='desc'){
   const av=performanceMomentum(a)?.value,bv=performanceMomentum(b)?.value;
   if(Number.isFinite(av)!==Number.isFinite(bv))return Number.isFinite(av)?-1:1;
   if(Number.isFinite(av)&&av!==bv)return (av-bv)*(state.sort==='asc'?1:-1);
  }
  return count(b)-count(a)||a.player.currentName.localeCompare(b.player.currentName);
 });
}

// Group recent players by assessment and momentum; callers supply the ordered population.
function buildAttentionAssessment(report,recentPlayers){
 const entries=new Map(report.entries.map(e=>[String(e.player.id),e])),groups={priority:[],warning:[],recovering:[],positive:[]};
 let stable=0,unavailable=0,active=0;
 for(const recent of recentPlayers){
  active++;const player=recent.player,momentum=performanceMomentum(entries.get(String(player.id)));
  const below=['developing','underperformer'].includes(recent.category),meets=['elite','strong','reliable'].includes(recent.category);
  if(!Number.isFinite(momentum?.value)||(!below&&!meets)){unavailable++;continue;}
  const value=momentum.value;
  if(value>-5&&value<5){stable++;continue;}
  groups[value<=-5?(below?'priority':'warning'):(below?'recovering':'positive')].push({player,recent,momentum});
 }
 for(const key of Object.keys(groups))groups[key].sort((a,b)=>((key==='recovering'||key==='positive')?b.momentum.value-a.momentum.value:a.momentum.value-b.momentum.value)||a.player.currentName.localeCompare(b.player.currentName));
 return {groups,stable,unavailable,active};
}

// Rank the complete period population before applying directory filters or alternative sorting.
const transitionRanks={underperformer:0,developing:1,reliable:2,strong:3,elite:4};
function rankPlayerDirectory(rows,query,categoryFilter,sort){
 const q=query.trim().toLowerCase();
 const byIdentity=(a,b)=>a.currentName.localeCompare(b.currentName)||String(a.id).localeCompare(String(b.id));
 const ranked=rows.filter(Boolean)
  .sort((a,b)=>{
   if((a.overall===null)!==(b.overall===null))return a.overall===null?1:-1;
   return (b.overall-a.overall)||byIdentity(a,b);
  }).map((p,i)=>({...p,originalPosition:p.overall===null?null:i+1}));
 const list=ranked.filter(p=>(!q||p.currentName.toLowerCase().includes(q)||(p.names||[]).some(n=>n.toLowerCase().includes(q)))&&(categoryFilter==='all'||p.requirementScore.category===categoryFilter));
 const get=[p=>p.originalPosition,p=>p.currentName.toLowerCase(),p=>p.overall,p=>p.reliability,p=>p.contribution,p=>p.requirementScore.percent,p=>p.eventsParticipated,p=>transitionRanks[p.requirementScore.category]??null][sort.col];
 return list.sort((a,b)=>{
  const av=get(a),bv=get(b);
  if((av===null)!==(bv===null))return av===null?1:-1;
  return ((av<bv?-1:av>bv?1:0)*(sort.dir==='asc'?1:-1))||((a.originalPosition??Infinity)-(b.originalPosition??Infinity))||byIdentity(a,b);
 });
}

// Player assessment summaries and period-specific directory rows; no application state or display labels.
function buildPlayerRequirementScore(profile){
 const eligible=profile.count>=profileMinimumEvents;
 return {percent:eligible?profile.attainment:null,count:profile.count,category:classifyPerformance(profile,eligible),dna:profile.dnaScore};
}
function buildPlayerPeriodStats(player,period,historical,recent,eventWindow){
 if(period==='recent'&&!recent)return null;
 const profile=recent?recent.profile:historical;
 const requirementScore=recent?{percent:recent.percent,category:recent.category}:buildPlayerRequirementScore(historical);
 const rows=recent?(player.events||[]).filter(r=>eventWindow.some(e=>String(r.eventId)===String(e.id)||(!r.eventId&&String(r.event)===String(e.name)))):(player.events||[]);
 const value=v=>Number.isFinite(v)?v:null;
 return {...player,eventsParticipated:rows.length,requirementScore,overall:value(profile?.dnaScore),reliability:value(profile?.reliabilityScore),contribution:value(profile?.contributionScore)};
}
function orderRecentPerformancePlayers(rows,categories){
 const group=Object.fromEntries(categories.map((k,i)=>[k,i]));
 return rows.filter(Boolean).sort((a,b)=>
  group[a.category]-group[b.category]
  ||(a.percent===null?b.count-a.count:b.percent-a.percent)
  ||a.player.currentName.localeCompare(b.player.currentName)
 );
}
function buildClassificationTransition(player,historical,recent){
 const from=historical.category,to=recent?.category||'unavailable';
 const delta=Number.isFinite(transitionRanks[from])&&Number.isFinite(transitionRanks[to])?transitionRanks[to]-transitionRanks[from]:null;
 return {player,historical,recent,from,to,direction:delta===null?'unavailable':delta>0?'up':delta<0?'down':'same'};
}

function allianceDevelopmentValue(record,mode){
 const value=record?.metrics[mode==='placement'?'placement':'reportedPoints'];
 return Number.isFinite(value)&&(mode==='placement'?Number.isInteger(value)&&value>0:value>=0)?value:null;
}
function eventComparisonMetricScale(key,values,unit){
 const highest=Math.max(0,...values.filter(Number.isFinite));
 if(key==='requirementAttainment')return Math.max(150,Math.ceil(highest/50)*50);
 if(unit==='%')return 100;
 if(highest===0)return 1;
 const magnitude=10**Math.floor(Math.log10(highest)),step=magnitude/2;
 return Math.ceil(highest/step)*step;
}
// Event comparison data uses native units and explicit subject keys, without UI state.
function buildEventComparison(events,measure,sides){
 const m=events.map(eventAnalytics),p=m.map(x=>allianceDevelopmentValue({metrics:x},'points')),rank=m.map(x=>allianceDevelopmentValue({metrics:x},'placement'));
 const row=(key,label,unit,kind)=>({label,unit,kind,...Object.fromEntries(m.map((x,i)=>[sides[i],x[key]]))});
 const concentration=[row('medianPoints','Median points','count','neutral'),row('top20PercentShare','Top 20% share','%','neutral')];
 concentration.push({label:'150% or more',unit:'%',kind:'neutral',...Object.fromEntries(m.map((x,i)=>[sides[i],x.minimum>0?signalRatio(x.bands.below200.count+x.bands.atLeast200.count,x.validPointEntries,100):null]))});
 const bands=[['zero','Zero points'],['below75','Below 75%'],['below100','75–<100%'],['below150','100–<150%'],['below200','150–<200%'],['atLeast200','200% or more'],['unavailable','Unavailable']];
 const bandRows=bands.map(([key,label])=>({label,threshold:key==='below150',...Object.fromEntries(m.map((x,i)=>[sides[i],signalRatio(x.bands[key][measure==='points'?'points':'count'],measure==='points'?x.recordedPoints:x.recordedEntries,100)]))}));
 const quality=[row('recordedEntries','Recorded account entries','count','neutral'),row('validPointEntries','Valid point entries','count','neutral'),row('invalidPointEntries','Invalid point entries','count','neutral'),row('invalidQuestRows','Invalid quest rows','count','neutral'),row('recordedPoints','Reconstructed points','count','neutral'),row('pointsDiscrepancy','Reported minus reconstructed','count','neutral')];
 const metaRows=[row('minimum','Minimum requirement','count','neutral'),{label:'Levels completed',unit:'text',...Object.fromEntries(events.map((e,i)=>[sides[i],e.level??null]))},{label:'Reward',unit:'text',...Object.fromEntries(events.map((e,i)=>[sides[i],e.reward??null]))}];
 return {m,p,rank,concentration,bandRows,quality,metaRows};
}

// Reference differences remain numeric; the comparison renderer owns wording and formatting.
function comparisonDifference(value,reference){
 return Number.isFinite(value)&&Number.isFinite(reference)?value-reference:null;
}
function roundedComparisonDifference(value,reference,unit,kind='higher'){
 const delta=comparisonDifference(value,reference);
 if(delta===null)return null;
 const d=delta*(kind==='rank'?-1:1);
 return unit==='count'?Math.round(d):Math.round(d*10)/10;
}
function eventPointComparisonDifference(value,reference){
 const delta=comparisonDifference(value,reference),relative=delta!==null&&reference>0?100*delta/reference:null,round=relative===null?null:Math.round(relative*10)/10;
 return {delta,relative,round};
}
function buildPlayerComparison(players,profiles,sides){
 const raw=[['Average points / event','averagePoints','count','higher'],['Recorded events','eventsParticipated','count','neutral'],['Best event rank','bestRank','count','rank'],['Average points / quest','averagePPQ','decimal','higher']].map(([label,key,unit,kind])=>({label,unit,kind,...Object.fromEntries(players.map((p,i)=>[sides[i],signalNumber(p[key])]))}));
 const scores=profiles.map(p=>p.dnaScore),spread=scores.every(Number.isFinite)?Math.max(...scores)-Math.min(...scores):null;
 return {raw,scores,spread};
}

// Dashboard leaderboard eligibility, ordering and top-ten selection.
function buildDashboardPerformancePool(rows,period,report){
 const signalEntries=new Map(report.entries.map(e=>[String(e.player.id),e]));
 const meets=category=>['elite','strong','reliable'].includes(category);
 return rows.flatMap(({p,historical,recent,transition})=>{
  if(!recent||!meets(recent.category)||(period==='all'&&!meets(transition.from)))return [];
  const profile=period==='recent'?{dnaScore:recent.dna,reliabilityScore:recent.reliabilityScore,contributionScore:recent.contributionScore}:historical;
  if(![profile.dnaScore,profile.reliabilityScore,profile.contributionScore].every(Number.isFinite))return [];
  const momentum=performanceMomentum(signalEntries.get(String(p.id)));
  return [{p,profile,transition,momentum}];
 }).sort((a,b)=>b.profile.dnaScore-a.profile.dnaScore||a.p.currentName.localeCompare(b.p.currentName)||String(a.p.id).localeCompare(String(b.p.id))).map((entry,i)=>({...entry,rank:i+1}));
}
function dashboardMetricLeader(pool,key){
 const sorted=pool.slice().sort((a,b)=>b.profile[key]-a.profile[key]||b.profile.dnaScore-a.profile.dnaScore||a.p.currentName.localeCompare(b.p.currentName)||String(a.p.id).localeCompare(String(b.p.id)));
 const first=sorted[0];
 return first?{...first,ties:sorted.filter(e=>Math.abs(e.profile[key]-first.profile[key])<1e-9).length}:null;
}
function sortDashboardTopRows(pool,period,sort){
 const rows=pool.slice(0,10);
 const val=e=>[e.rank,e.p.currentName.toLocaleLowerCase(),e.profile.dnaScore,e.profile.reliabilityScore,e.profile.contributionScore,transitionRanks[period==='recent'?e.transition.to:e.transition.from]][sort.col];
 return rows.sort((a,b)=>{
  const x=val(a),y=val(b);
  if(x==null||y==null)return x==null?(y==null?a.rank-b.rank:1):-1;
  return (x<y?-1:x>y?1:0)*(sort.dir==='asc'?1:-1)||a.rank-b.rank;
 });
}
