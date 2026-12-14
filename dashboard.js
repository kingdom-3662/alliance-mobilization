/* Dashboard workspace: rendering, ranking and its independent assessment state.
   Loaded before app.js. Shared data and helpers resolve when functions are called;
   routing, shared summaries, delegated events and initialization remain in app.js. */
function dashboardPerformancePulse(){
 const report=performanceSignalReport();
 if(report.events.length<4)return '<section class="dashboard-section" aria-labelledby="dashboardPulseHeading"><div class="section-heading dashboard-section-heading"><h2 id="dashboardPulseHeading" class="semantic-heading">'+signalMetricIcon('signal')+esc(uiText('Performance pulse'))+'</h2><a class="section-action" href="#signals">'+esc(uiText('Signals'))+'<svg class="section-action-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></a></div><div class="card empty" data-ui-text="At least four recorded events are required for comparable performance signals.">At least four recorded events are required for comparable performance signals.</div></section>';
 return '<section class="dashboard-section dashboard-pulse" aria-labelledby="dashboardPulseHeading"><div class="section-heading dashboard-section-heading"><h2 id="dashboardPulseHeading" class="semantic-heading">'+signalMetricIcon('signal')+esc(uiText('Performance pulse'))+'</h2><a class="section-action" href="#signals">'+esc(uiText('Signals'))+'<svg class="section-action-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></a></div>'+performanceSignalSummary(report,'dashboard','Independent of the selected player assessment period.')+'</section>';
}


let dashboardPeriod='all',dashboardSort={col:2,dir:'desc'};
function dashboardPerformancePool(period,report=performanceSignalReport()){
 const rows=D.players.map(p=>({p,historical:historicalProfileFor(p),recent:recentPlayerPerformance(p),transition:classificationTransition(p)}));
 return buildDashboardPerformancePool(rows,period,report);
}
function dashboardTopRows(pool){
 return sortDashboardTopRows(pool,dashboardPeriod,dashboardSort).map(({p,profile,transition,rank})=>{
  const category=dashboardPeriod==='recent'?transition.to:transition.from;
  return '<tr class="clickable" onclick="location.hash=\'player/'+encodeURIComponent(assessmentPublicId(p))+'\'"><td data-value="'+rank+'">'+rankValue(rank)+'</td><td><button class="player-link">'+esc(p.currentName)+'</button><span class="mobile-listing-meta">'+classificationLabel(category)+'</span></td><td class="num dashboard-dna">'+uiNumber(profile.dnaScore,{minimumFractionDigits:1,maximumFractionDigits:1})+'</td><td class="num dashboard-reliability">'+uiNumber(profile.reliabilityScore,{minimumFractionDigits:1,maximumFractionDigits:1})+'</td><td class="num dashboard-contribution">'+uiNumber(profile.contributionScore,{minimumFractionDigits:1,maximumFractionDigits:1})+'</td><td class="dashboard-classification-cell">'+transitionBadge(category)+'</td></tr>';
 }).join('')||'<tr><td colspan="6" class="muted" data-ui-text="No players meet the selected period’s eligibility criteria.">No players meet the selected period’s eligibility criteria.</td></tr>';
}
function setDashboardPeriod(period){
 if(!['all','recent'].includes(period)||period===dashboardPeriod)return;
 const section=app.querySelector('.dashboard-player-section');
 if(!section)return;
 dashboardPeriod=period;dashboardSort={col:2,dir:'desc'};
 resetChartTooltip();
 section.innerHTML=dashboardPlayerPerformanceContent();
 // Only the table was replaced; the independent charts retain their nodes and observers.
 bindReviewScrollHints();
 scheduleSectionNavigation();
 section.querySelector('[data-dashboard-period="'+period+'"]')?.focus({preventScroll:true});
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
 const latestAvailable=values.findLastIndex(Number.isFinite),focalIndex=latestAvailable<0?recent.length-1:latestAvailable;
 const outcome=progressionOutcome(values,latestAvailable,1);
 const labels=recent.map((r,i)=>uiEventName(r.event.name)+': '+(Number.isFinite(values[i])?uiPercent(values[i]):uiText('Unavailable')));
 return '<figure class="dashboard-recent-attainment"><figcaption class="dashboard-recent-heading"><span class="dashboard-recent-title"><span>'+esc(uiText('Recent requirement attainment'))+'</span><button type="button" class="profile-signals-info dashboard-attainment-info" '+chartTooltipAttributes(uiText('Recent requirement attainment'),uiText('Average relative to each event minimum'),uiText('Average points per valid recorded account entry divided by the event minimum × 100. Includes zero-point entries; invalid point records are excluded. 100% equals the minimum; 125% means the average is 25% above it. This is not the share of players meeting the requirement. Missing or nonpositive minimums and events without valid point entries are unavailable.'))+'>'+signalMetricIcon('info')+'</button></span><span class="muted">'+esc(uiMessage('Last {count} recorded events',{count:uiNumber(recent.length)}))+'</span></figcaption><div class="dashboard-mini-series" role="img" aria-label="'+esc(uiText('Average requirement attainment')+' · '+uiText('Average relative to each event minimum')+'; '+labels.join('; ')+'; '+uiText('Latest available observation:')+' '+progressionOutcomeLabel(outcome)+'; '+uiText('Zero baseline')+'; '+uiText('100% = minimum requirement'))+'" style="--mini-reference-top:'+(44+88*(1-100/max))+'px"><span class="dashboard-mini-reference" aria-hidden="true"></span>'+recent.map((r,i)=>{
  const v=values[i],available=Number.isFinite(v),latest=i===focalIndex,short=uiEventName(r.event.name,true);
  return '<div class="dashboard-mini-observation'+(latest?' latest progression-'+outcome:'')+(available?'':' unavailable')+'" aria-hidden="true"'+(latest?' data-progression-outcome="'+outcome+'"':'')+' title="'+esc(labels[i]+(latest?' · '+progressionOutcomeLabel(outcome):''))+'"><span class="dashboard-mini-track" style="--mini-height:'+(available?100*v/max:0)+'%"><span class="dashboard-mini-value">'+(latest&&available&&outcome!=='not-comparable'?signalMetricIcon(outcomeIconKey(outcome),'dashboard-mini-direction'):'')+(available?uiPercent(v):'—')+'</span><span class="dashboard-mini-stem"></span></span><span class="dashboard-mini-label">'+esc(short)+'</span></div>';
 }).join('')+'</div><div class="dashboard-mini-reference-caption"><span class="attainment-reference-key" aria-hidden="true"></span>'+esc(uiText('100% = minimum requirement'))+'</div></figure>';
}
function dashboardLatestEvent(records){
 const latest=records.at(-1),previous=records.at(-2);
 if(!latest)return '';
 const m=latest.metrics,points=allianceDevelopmentValue(latest,'points'),priorPoints=allianceDevelopmentValue(previous,'points'),placement=allianceDevelopmentValue(latest,'placement'),priorPlacement=allianceDevelopmentValue(previous,'placement');
 const pointDelta=points!==null&&priorPoints!==null&&priorPoints>0?100*(points-priorPoints)/priorPoints:null;
 const rankDelta=placement!==null&&priorPlacement!==null?priorPlacement-placement:null;
 const changeTone=delta=>delta===null||delta===0?'':delta>0?'positive':'negative';
 const scope=previous?' '+uiText('vs.')+' '+uiEventName(previous.event.name):'';
 const num=v=>Number.isFinite(v)?uiNumber(Math.round(v)):'—',pct=v=>Number.isFinite(v)?uiPercent(v):'—';
 const items=[
  ['Alliance points',num(points),pointDelta===null?'No comparison':(pointDelta>0?'+':'')+pointDelta.toFixed(1)+'%'+scope,changeTone(pointDelta)],
  ['Alliance placement',num(placement),rankDelta===null?'No comparison':alliancePlacementChange(placement,priorPlacement)+scope,changeTone(rankDelta)],
  ['Requirement met',pct(m.requirementRate),uiText('Share of valid point entries')+(m.invalidPointEntries?' · '+uiMessage('{count} excluded',{count:fmt(m.invalidPointEntries)}):''),''],
  ['Quest completion',pct(m.questCompletion),uiText('Completed / started quests')+(m.invalidQuestRows?' · '+uiMessage('{count} excluded',{count:fmt(m.invalidQuestRows)}):''),'']
 ];
 return '<section class="dashboard-section dashboard-latest-event" aria-labelledby="dashboardLatestHeading"><div class="section-heading dashboard-section-heading"><h2 id="dashboardLatestHeading" class="semantic-heading">'+signalMetricIcon('results')+esc(uiText('Latest event'))+'</h2><a class="section-action" href="#events">'+esc(uiText('Events'))+'<svg class="section-action-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></a></div><div class="card dashboard-latest-card"><div class="dashboard-latest-context"><div><h3 id="dashboardLatestEventName"><a class="player-link" href="#event/'+encodeURIComponent(latest.event.id)+'">'+esc(uiEventName(latest.event.name))+'</a></h3><span class="muted">'+esc(formatEventDateRange(latest.event.start,latest.event.end))+'</span></div></div><div class="dashboard-overview-strip dashboard-latest-strip">'+items.map(([l,v,n,t],i)=>recordedKpi(l,v,n,'',t)+(i===0?dashboardRecentAttainment(records):'')).join('')+'</div></div></section>';
}
// The period-dependent content is rendered identically on route entry and section refresh.
function dashboardPlayerPerformanceContent(){
 const pool=dashboardPerformancePool(dashboardPeriod);
 const dnaLeader=dashboardMetricLeader(pool,'dnaScore'),reliabilityLeader=dashboardMetricLeader(pool,'reliabilityScore'),contributionLeader=dashboardMetricLeader(pool,'contributionScore');
 // Decorative, consistent outline symbols: no platform-specific emoji rendering.
 const leaderCard=(label,entry,key,note,icon,tone)=>{
  const p=entry?.p,score=entry?.profile[key],valid=Number.isFinite(score),value=valid?uiNumber(score,{minimumFractionDigits:1,maximumFractionDigits:1}):'—';
  return `<${p?'a':'div'} ${p?`href="#player/${encodeURIComponent(assessmentPublicId(p))}"`:''} class="card leader-card dashboard-metric-leader ${tone} ${p?'interactive-card':''}"><div class="leader-label">${signalMetricIcon(icon)}<span>${esc(uiText(label))}</span></div><div class="leader-identity"><strong class="leader-name">${p?esc(p.currentName):'—'}</strong></div><div class="leader-achievement-score"><div class="leader-score-row"><strong class="leader-value">${value}</strong>${valid?'<span class="muted leader-score-max">/ 100</span>':''}</div><div class="leader-progress segmented-analytical-bar" aria-hidden="true">${analyticalBarSegments(score)}</div><span class="kpi-note">${esc(uiText(note))}${entry?.ties>1?` · ${esc(uiMessage('{count} tied; highest Overall shown',{count:entry.ties}))}`:''}</span></div></${p?'a':'div'}>`;
 };
 return `<div class="section-heading dashboard-section-heading"><h2 id="dashboardPlayerHeading" class="semantic-heading">${signalMetricIcon("users")}${esc(uiText('Player performance'))}</h2><a class="section-action" href="#players">${esc(uiText('Players'))}<svg class="section-action-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></a></div><div class="dashboard-period-heading dashboard-assessment-scope"><span class="muted" id="dashboardAssessmentLabel">${esc(uiText('Assessment period'))}</span><div class="watchlist-filters" role="group" aria-labelledby="dashboardAssessmentLabel" aria-controls="dashboardLeadersHeading dashboardTopHeading">${[['all','All-time'],['recent','Last 3 events']].map(([key,label])=>`<button class="watchlist-filter${dashboardPeriod===key?' active':''}" type="button" data-dashboard-period="${key}" aria-pressed="${dashboardPeriod===key}" onclick="setDashboardPeriod('${key}')">${esc(uiText(label))}</button>`).join('')}</div></div>
 <section class="leader-section" aria-labelledby="dashboardLeadersHeading"><h3 id="dashboardLeadersHeading" class="semantic-heading analytical-subheading">${signalMetricIcon("rank")}${esc(uiText('Performance leaders'))}</h3><div class="grid leader-grid" role="group" aria-label="Player leaders" data-ui-label="Player leaders">
 ${leaderCard('Overall leader',dnaLeader,'dnaScore','Combined Reliability and Contribution','gauge','dna')}
 ${leaderCard('Reliability leader',reliabilityLeader,'reliabilityScore','Dependability','target','reliability')}
 ${leaderCard('Contribution leader',contributionLeader,'contributionScore','Relative alliance value','bars','contribution')}
 </div></section>
 <div class="dashboard-ranking">
   <section class="card table-card dashboard-top-card" aria-labelledby="dashboardTopHeading"><div class="table-head"><div><h3 id="dashboardTopHeading" class="semantic-heading">${signalMetricIcon("rank")}${esc(uiText('Top 10 overall performers'))}</h3><span class="muted">${esc(uiText(dashboardPeriod==='recent'?'Ranked by recent overall score · recent Reliable or better':'Ranked by historical overall score · historical and recent Reliable or better'))} · ${esc(uiText('minimum 3 historical eligible events'))}</span></div></div>
    ${mobileListingStart('dashboard','dashboard-history-scroll','Scrollable top performers')}<table id="dashboardTopTable" data-sort-col="${dashboardSort.col}" data-sort-dir="${dashboardSort.dir}"><thead><tr>${sortHead("#","dashboardTopTable",0,"number")}${sortHead("Player","dashboardTopTable",1)}${sortHead("Overall","dashboardTopTable",2,"number")}${sortHead("Reliability","dashboardTopTable",3,"number")}${sortHead("Contribution","dashboardTopTable",4,"number")}${sortHead("Performance classification","dashboardTopTable",5,"number")}</tr></thead><tbody>${dashboardTopRows(pool)}</tbody></table></div>
    <div class="dashboard-top-footer"><span class="muted">${esc(uiText('Scores and classification reflect the selected period.'))}</span></div>
   </section>

 </div>`;
}
function dashboard(){
 nav("dashboard");
 const scope=uiRecordedScope(D.events);
 app.innerHTML=`
 <section class="hero"><div><div class="eyebrow">Rise of Kingdoms · Kingdom 3662</div><h1>${esc(uiText('Alliance Mobilization'))}</h1><p class="sub dashboard-data-scope">${signalMetricIcon("calendar")}<span>${esc(scope)}</span></p></div>
 ${pageShareAction()}</section>
 ${inPageNavigation([['dashboardLatestHeading','Latest event'],['dashboardPulseHeading','Performance pulse'],['dashboardPlayerHeading','Player performance']])}
 ${dashboardLatestEvent(eventDeepRecords())}
 ${dashboardPerformancePulse()}
 <section class="dashboard-section dashboard-player-section" aria-labelledby="dashboardPlayerHeading">${dashboardPlayerPerformanceContent()}</section>`;
}

