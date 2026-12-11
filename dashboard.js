/* Dashboard workspace: rendering, ranking and its independent assessment state.
   Loaded before app.js. Shared data and helpers resolve when functions are called;
   routing, shared summaries, delegated events and initialization remain in app.js. */
function dashboardPerformancePulse(){
 const report=buildPerformanceSignals(D);
 if(report.events.length<4)return '<section class="dashboard-section" aria-labelledby="dashboardPulseHeading"><div class="section-heading dashboard-section-heading"><h2 id="dashboardPulseHeading" class="semantic-heading">'+signalMetricIcon('signal')+'Performance pulse</h2><a class="section-action" href="#signals">Signals<svg class="section-action-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></a></div><div class="card empty">At least four recorded events are required for comparable performance signals.</div></section>';
 return '<section class="dashboard-section dashboard-pulse" aria-labelledby="dashboardPulseHeading"><div class="section-heading dashboard-section-heading"><h2 id="dashboardPulseHeading" class="semantic-heading">'+signalMetricIcon('signal')+'Performance pulse</h2><a class="section-action" href="#signals">Signals<svg class="section-action-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></a></div>'+performanceSignalSummary(report,'dashboard','Independent of the selected player assessment period.')+'</section>';
}


let dashboardPeriod='all',dashboardSort={col:2,dir:'desc'};
function dashboardPerformancePool(period,report=buildPerformanceSignals(D)){
 const signalEntries=new Map(report.entries.map(e=>[String(e.player.id),e]));
 const meets=category=>['elite','strong','reliable'].includes(category);
 return D.players.flatMap(p=>{
  const historical=historicalProfileFor(p),recent=recentPlayerPerformance(p);
  const transition=classificationTransition(p);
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
function dashboardTopRows(pool){
 const rows=pool.slice(0,10),sort=dashboardSort;
 const val=e=>[e.rank,e.p.currentName.toLocaleLowerCase(),e.profile.dnaScore,e.profile.reliabilityScore,e.profile.contributionScore,transitionRanks[dashboardPeriod==='recent'?e.transition.to:e.transition.from]][sort.col];
 return rows.sort((a,b)=>{
  const x=val(a),y=val(b);
  if(x==null||y==null)return x==null?(y==null?a.rank-b.rank:1):-1;
  return (x<y?-1:x>y?1:0)*(sort.dir==='asc'?1:-1)||a.rank-b.rank;
 }).map(({p,profile,transition,rank})=>{
  const category=dashboardPeriod==='recent'?transition.to:transition.from;
  return '<tr class="clickable" onclick="location.hash=\'player/'+encodeURIComponent(p.id)+'\'"><td data-value="'+rank+'">'+rankValue(rank)+'</td><td><button class="player-link">'+esc(p.currentName)+'</button><span class="mobile-listing-meta">'+classificationLabel(category)+'</span></td><td class="num dashboard-dna">'+profile.dnaScore.toFixed(1)+'</td><td class="num dashboard-reliability">'+profile.reliabilityScore.toFixed(1)+'</td><td class="num dashboard-contribution">'+profile.contributionScore.toFixed(1)+'</td><td class="dashboard-classification-cell">'+transitionBadge(category)+'</td></tr>';
 }).join('')||'<tr><td colspan="6" class="muted">No players meet the selected period’s eligibility criteria.</td></tr>';
}
function setDashboardPeriod(period){
 if(!['all','recent'].includes(period)||period===dashboardPeriod)return;
 dashboardPeriod=period;dashboardSort={col:2,dir:'desc'};dashboard();requestAnimationFrame(bindSvgChartMarkers);document.querySelector('[data-dashboard-period="'+period+'"]')?.focus({preventScroll:true});
}
function refreshDashboardTop(){
 const pool=dashboardPerformancePool(dashboardPeriod);
 const tbody=document.querySelector('#dashboardTopTable tbody');if(tbody)tbody.innerHTML=dashboardTopRows(pool);
 const table=document.getElementById('dashboardTopTable');
 if(table){table.dataset.sortCol=dashboardSort.col;table.dataset.sortDir=dashboardSort.dir;updateTableSortHeaders(table,dashboardSort.col,dashboardSort.dir)}
}
function sortDashboardTop(col,direction){dashboardSort={col,dir:direction||(dashboardSort.col===col&&dashboardSort.dir==='desc'?'asc':'desc')};refreshDashboardTop()}
// Reuse the event-level absolute mean attainment, not the requirement-met share or normalized player score.
function dashboardRecentAttainment(records){
 const recent=records.slice(-5),values=recent.map(r=>r.metrics.requirementAttainment),max=Math.max(125,...values.filter(Number.isFinite));
 const labels=recent.map((r,i)=>r.event.name+': '+(Number.isFinite(values[i])?performancePercent(values[i]):'Unavailable'));
 return '<figure class="dashboard-recent-attainment"><figcaption class="dashboard-recent-heading"><span class="dashboard-recent-title"><span>Recent requirement attainment</span><button type="button" class="profile-signals-info dashboard-attainment-info" '+chartTooltipAttributes('Recent requirement attainment','Average relative to each event minimum','Average points per valid recorded account entry divided by the event minimum × 100. Includes zero-point entries; invalid point records are excluded. 100% equals the minimum; 125% means the average is 25% above it. This is not the share of players meeting the requirement. Missing or nonpositive minimums and events without valid point entries are unavailable.')+'>'+signalMetricIcon('info')+'</button></span><span class="muted">Last '+recent.length+' recorded events</span></figcaption><div class="dashboard-mini-series" role="img" aria-label="'+esc('Average requirement attainment of valid point entries relative to each event minimum; '+labels.join('; ')+'; latest event highlighted; zero baseline; 100% = minimum requirement')+'" style="--mini-reference-top:'+(24+88*(1-100/max))+'px"><span class="dashboard-mini-reference" aria-hidden="true"></span>'+recent.map((r,i)=>{
  const v=values[i],available=Number.isFinite(v),latest=i===recent.length-1,short=r.event.name.replace(/^([A-Za-z]{3})[A-Za-z]*\s+\d{2}(\d{2})$/,'$1 ’$2');
  return '<div class="dashboard-mini-observation'+(latest?' latest':'')+(available?'':' unavailable')+'" aria-hidden="true" title="'+esc(labels[i])+'"><span class="dashboard-mini-track" style="--mini-height:'+(available?100*v/max:0)+'%"><span class="dashboard-mini-value">'+(available?performancePercent(v):'—')+'</span><span class="dashboard-mini-stem"></span></span><span class="dashboard-mini-label">'+esc(short)+'</span></div>';
 }).join('')+'</div><div class="dashboard-mini-reference-caption"><span class="attainment-reference-key" aria-hidden="true"></span>100% = minimum requirement</div></figure>';
}
function dashboardLatestEvent(records){
 const latest=records.at(-1),previous=records.at(-2);
 if(!latest)return '';
 const m=latest.metrics,points=allianceDevelopmentValue(latest,'points'),priorPoints=allianceDevelopmentValue(previous,'points'),placement=allianceDevelopmentValue(latest,'placement'),priorPlacement=allianceDevelopmentValue(previous,'placement');
 const pointDelta=points!==null&&priorPoints!==null&&priorPoints>0?100*(points-priorPoints)/priorPoints:null;
 const rankDelta=placement!==null&&priorPlacement!==null?priorPlacement-placement:null;
 const changeTone=delta=>delta===null||delta===0?'':delta>0?'positive':'negative';
 const scope=previous?' vs. '+previous.event.name:'';
 const num=v=>Number.isFinite(v)?fmt(v):'—',pct=v=>Number.isFinite(v)?v.toFixed(1)+'%':'—';
 const items=[
  ['Alliance points',num(points),pointDelta===null?'No comparison':(pointDelta>0?'+':'')+pointDelta.toFixed(1)+'%'+scope,changeTone(pointDelta)],
  ['Alliance placement',num(placement),rankDelta===null?'No comparison':alliancePlacementChange(placement,priorPlacement)+scope,changeTone(rankDelta)],
  ['Requirement met',pct(m.requirementRate),'Share of valid point entries'+(m.invalidPointEntries?' · '+fmt(m.invalidPointEntries)+' excluded':''),''],
  ['Quest completion',pct(m.questCompletion),'Completed / started quests'+(m.invalidQuestRows?' · '+fmt(m.invalidQuestRows)+' excluded':''),'']
 ];
 return '<section class="dashboard-section dashboard-latest-event" aria-labelledby="dashboardLatestHeading"><div class="section-heading dashboard-section-heading"><h2 id="dashboardLatestHeading" class="semantic-heading">'+signalMetricIcon('results')+'Latest event</h2><a class="section-action" href="#events">Events<svg class="section-action-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></a></div><div class="card dashboard-latest-card"><div class="dashboard-latest-context"><div><h3 id="dashboardLatestEventName"><a class="player-link" href="#event/'+encodeURIComponent(latest.event.id)+'">'+esc(latest.event.name)+'</a></h3><span class="muted">'+esc(formatEventDateRange(latest.event.start,latest.event.end))+'</span></div></div><div class="dashboard-overview-strip dashboard-latest-strip">'+items.map(([l,v,n,t],i)=>recordedKpi(l,v,n,'',t)+(i===0?dashboardRecentAttainment(records):'')).join('')+'</div></div></section>';
}
function dashboard(){
 nav("dashboard");
 const latest=D.events[D.events.length-1];
 const pool=dashboardPerformancePool(dashboardPeriod);
 const dnaLeader=dashboardMetricLeader(pool,'dnaScore'),reliabilityLeader=dashboardMetricLeader(pool,'reliabilityScore'),contributionLeader=dashboardMetricLeader(pool,'contributionScore');
 // Decorative, consistent outline symbols: no platform-specific emoji rendering.
 const leaderCard=(label,entry,key,note,icon,tone)=>{
  const p=entry?.p,score=entry?.profile[key],valid=Number.isFinite(score),value=valid?score.toFixed(1):'—';
  return `<${p?'a':'div'} ${p?`href="#player/${encodeURIComponent(p.id)}"`:''} class="card leader-card dashboard-metric-leader ${tone} ${p?'interactive-card':''}"><div class="leader-label">${signalMetricIcon(icon)}<span>${label}</span></div><div class="leader-identity"><strong class="leader-name">${p?esc(p.currentName):'—'}</strong></div><div class="leader-achievement-score"><div class="leader-score-row"><strong class="leader-value">${value}</strong>${valid?'<span class="muted leader-score-max">/ 100</span>':''}</div><div class="leader-progress segmented-analytical-bar" aria-hidden="true">${analyticalBarSegments(score)}</div><span class="kpi-note">${note}${entry?.ties>1?` · ${entry.ties} tied; highest Overall shown`:''}</span></div></${p?'a':'div'}>`;
 };
 app.innerHTML=`
 <section class="hero"><div><div class="eyebrow">Rise of Kingdoms · Kingdom 3662</div><h1>Alliance Mobilization</h1><p class="sub">${D.events.length} recorded events · latest: ${esc(latest.name)}</p></div>
 ${pageShareAction()}</section>
 ${inPageNavigation([['dashboardLatestHeading','Latest event'],['dashboardPulseHeading','Performance pulse'],['dashboardPlayerHeading','Player performance']])}
 ${dashboardLatestEvent(eventDeepRecords())}
 ${dashboardPerformancePulse()}
 <section class="dashboard-section dashboard-player-section" aria-labelledby="dashboardPlayerHeading"><div class="section-heading dashboard-section-heading"><h2 id="dashboardPlayerHeading" class="semantic-heading">${signalMetricIcon("users")}Player performance</h2><a class="section-action" href="#players">Players<svg class="section-action-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></a></div><div class="dashboard-period-heading dashboard-assessment-scope"><span class="muted" id="dashboardAssessmentLabel">Assessment period</span><div class="watchlist-filters" role="group" aria-labelledby="dashboardAssessmentLabel" aria-controls="dashboardLeadersHeading dashboardTopHeading">${[['all','All-time'],['recent','Last 3 events']].map(([key,label])=>`<button class="watchlist-filter${dashboardPeriod===key?' active':''}" type="button" data-dashboard-period="${key}" aria-pressed="${dashboardPeriod===key}" onclick="setDashboardPeriod('${key}')">${label}</button>`).join('')}</div></div>
 <section class="leader-section" aria-labelledby="dashboardLeadersHeading"><h3 id="dashboardLeadersHeading" class="semantic-heading analytical-subheading">${signalMetricIcon("rank")}Performance leaders</h3><div class="grid leader-grid" role="group" aria-label="Player leaders">
 ${leaderCard('Overall leader',dnaLeader,'dnaScore','Combined Reliability and Contribution','gauge','dna')}
 ${leaderCard('Reliability leader',reliabilityLeader,'reliabilityScore','Dependability','target','reliability')}
 ${leaderCard('Contribution leader',contributionLeader,'contributionScore','Relative alliance value','bars','contribution')}
 </div></section>
 <div class="dashboard-ranking">
   <section class="card table-card dashboard-top-card" aria-labelledby="dashboardTopHeading"><div class="table-head"><div><h3 id="dashboardTopHeading" class="semantic-heading">${signalMetricIcon("rank")}Top 10 overall performers</h3><span class="muted">${dashboardPeriod==='recent'?'Ranked by recent overall score · recent Reliable or better':'Ranked by historical overall score · historical and recent Reliable or better'} · minimum 3 historical eligible events</span></div></div>
    ${mobileListingStart('dashboard','dashboard-history-scroll','Scrollable top performers')}<table id="dashboardTopTable" data-sort-col="${dashboardSort.col}" data-sort-dir="${dashboardSort.dir}"><thead><tr>${sortHead("#","dashboardTopTable",0,"number")}${sortHead("Player","dashboardTopTable",1)}${sortHead("Overall","dashboardTopTable",2,"number")}${sortHead("Reliability","dashboardTopTable",3,"number")}${sortHead("Contribution","dashboardTopTable",4,"number")}${sortHead("Performance classification","dashboardTopTable",5,"number")}</tr></thead><tbody>${dashboardTopRows(pool)}</tbody></table></div>
    <div class="dashboard-top-footer"><span class="muted">Scores and classification reflect the selected period.</span></div>
   </section>

 </div></section>`;
}

