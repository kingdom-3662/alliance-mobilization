// Signals workspace: attention centre, signal matrix, and independent review state.
// Shared assessment adapters, signed-value formatting and route orchestration resolve at call time.
function signalMetricHeading(metric){
 return '<th scope="col" class="signal-metric-column"><button type="button" class="signal-metric-heading '+metric.group+'" '+chartTooltipAttributes(uiText(metric.label),uiText(metric.group==='reliability'?'Reliability':'Contribution'),assessmentMetricDescription(metric,'signals'))+'>'+signalMetricIcon(metric.icon)+'<span class="signal-metric-name">'+uiMetricLines(metric).map(line=>'<span>'+esc(line)+'</span>').join(' ')+'</span></button></th>';
}
function signalAlertBadge(alert){
 const style=alert.direction==='up'?'positive':alert.direction==='down'?'negative':'neutral';
 return '<span class="trend-metric-badge '+style+' signal-alert-badge">'+signalIcon(alert.direction)+'<span>'+esc(uiText(alert.label))+'</span></span>';
}

const signalState={metric:'all',direction:'all',scope:'signals',query:'',page:0,sort:'default'};
const signalPageSize=25;

function signalValue(value,metric){
 return Number.isFinite(value)?value.toLocaleString('en-US',{maximumFractionDigits:1})+metric.unit:uiText('Unavailable');
}
function signalIcon(direction){
 return signalMetricIcon(outcomeIconKey(direction),'signal-direction-icon');
}
function signalPresentation(entry,metric){
 const m=entry.metrics[metric.key]||{direction:'unavailable',baseline:null,latest:null,delta:null,displayDelta:null};
 const direction=m.direction,style=direction==='up'?'positive':direction==='down'?'negative':'neutral';
 const change=signalSigned(m.delta,' pp');
 const threshold=metric.binary?uiText('Any change in recorded status'):uiMessage('{significant} pp significant · {minor} pp minor',{significant:signalThreshold,minor:signalMinorThreshold});
 const extra=metric.key==='efficiency'?' · '+uiText('Minimum 15 baseline completed quests and 5 latest completed quests.'):metric.key==='completion'?' · '+uiText('Minimum 15 baseline started quests and 5 latest started quests.'):'';
 const displayedChange=metric.group==='contribution'&&Number.isFinite(m.displayDelta)?' · '+uiText('Displayed score change:')+' '+signalSigned(m.displayDelta,' pp'):'';
 const raw=metric.group==='contribution'?' · '+uiText('Uncapped alliance-relative values:')+' '+signalValue(m.baselineRaw,metric)+' → '+signalValue(m.latestRaw,metric)+' · '+uiMessage('{target}% target; change measured on uncapped performance scale.',{target:profileContributionTarget}):'';
 const detail=uiText('Previous 3 displayed score:')+' '+signalValue(m.baseline,metric)+' · '+uiText('Latest displayed score:')+' '+signalValue(m.latest,metric)+displayedChange+raw+' · '+uiText('Threshold:')+' '+threshold+extra;
 const label=direction==='up'?'Improved':direction==='down'?'Declined':direction==='unavailable'?'Unavailable':m.minor?(m.delta>0?'Minor improvement':'Minor decline'):'No significant change';
 return {m,direction,style,change,detail,label};
}
function signalCell(entry,metric){
 const {direction,style,change,detail,label}=signalPresentation(entry,metric);
 return '<td class="signal-cell"><button type="button" class="trend-metric-badge '+style+' signal-marker signal-'+direction+'" '+chartTooltipAttributes(entry.player.currentName+' · '+uiText(metric.label),uiText(label)+(direction==='unavailable'?'':' · '+change),detail)+'>'+signalIcon(direction)+'</button></td>';
}
function signalAlertCell(entry){
 if(!entry.alerts.length)return '<td><span class="muted">—</span></td>';
 return '<td><div class="signal-alerts">'+entry.alerts.map(signalAlertBadge).join('')+'</div></td>';
}
function aggregateSignalCell(entry){
 const momentum=performanceMomentum(entry),value=momentum?.value;
 const label=performanceMomentumLabel(value,recentPlayerPerformance(entry.player)?.category);
 const tone=aggregateSignalDirection(entry)==='up'?'positive':aggregateSignalDirection(entry)==='down'?'negative':'neutral';
 return '<td class="aggregate-signal-cell"><strong class="'+tone+'">'+esc(signalSigned(value,' pp'))+'</strong><span class="muted">'+esc(uiText(label))+'</span></td>';
}
function aggregateSignalHeading(){
 const sort=signalState.sort,dir=sort==='asc'?'ascending':sort==='desc'?'descending':'none';
 return '<th rowspan="2" scope="col" class="aggregate-signal-heading" aria-sort="'+dir+'"><button id="aggregateSignalSort" type="button" class="signal-aggregate-sort" onclick="sortAggregateSignal()">'+esc(uiText('Performance signal'))+' <span aria-hidden="true">'+(sort==='asc'?'↑':sort==='desc'?'↓':'↕')+'</span></button></th>';
}
function sortAggregateSignal(){
 signalState.sort=signalState.sort==='desc'?'asc':'desc';
 signalState.page=0;refreshPerformanceSignals();
}
function signalTableRows(rows){
 return rows.map(e=>'<tr class="clickable signal-row" onclick="if(!event.target.closest(\'a,button\'))location.hash=this.querySelector(\'a\').hash"><td><a class="player-link" href="#player/'+encodeURIComponent(e.player.id)+'">'+esc(e.player.currentName)+'</a>'+(e.alerts.length?'<span class="mobile-listing-meta mobile-signal-exceptions">'+e.alerts.map(signalAlertBadge).join('')+'</span>':'')+'</td>'+signalMetrics.map(m=>signalCell(e,m)).join('')+aggregateSignalCell(e)+signalAlertCell(e)+'</tr>').join('')||'<tr><td colspan="9" class="muted" data-ui-text="No matching performance signals.">No matching performance signals.</td></tr>';
}
function signalPagination(page,pages){return listingPagination(page,pages,'setSignalPage')}

function signalTableContent(report,state){
 const rows=performanceSignalRows({...report,entries:report.entries.map(e=>({...e,player:{...e.player,names:profileSearchNames(e.player)}}))},state),pages=Math.max(1,Math.ceil(rows.length/signalPageSize)),page=Math.min(Math.max(0,state.page),pages-1);
 return {rows:signalTableRows(rows.slice(page*signalPageSize,(page+1)*signalPageSize)),pagination:signalPagination(page,pages),count:uiMessage('{count} of {total} matching players',{count:uiNumber(rows.length),total:uiNumber(report.entries.length)}),info:listingPageInfo(page,signalPageSize,rows.length),page};
}
function signalControls(){
 const options=[['all','All metrics'],...signalMetrics.map(m=>[m.key,m.label]),['aggregate','Performance signal'],['zero','Zero-point result']];
 return '<div class="signal-controls"><label><span data-ui-text="Metric">Metric</span><select id="signalMetric" onchange="setSignalFilter(\'metric\',this.value)">'+options.map(([key,label])=>'<option value="'+key+'"'+(signalState.metric===key?' selected':'')+'>'+esc(uiText(label))+'</option>').join('')+'</select></label>'
  +'<label><span data-ui-text="Direction">Direction</span><select id="signalDirection" onchange="setSignalFilter(\'direction\',this.value)">'+[['all','All directions'],['up','Positive'],['down','Negative'],['stable','Stable'],['neutral','Missing']].map(([key,label])=>'<option value="'+key+'"'+(signalState.direction===key?' selected':'')+'>'+esc(uiText(label))+'</option>').join('')+'</select></label>'
  +'<label><span data-ui-text="Show">Show</span><select id="signalScope" onchange="setSignalFilter(\'scope\',this.value)"><option value="signals"'+(signalState.scope==='signals'?' selected':'')+' data-ui-text="Signals only">Signals only</option><option value="assessed"'+(signalState.scope==='assessed'?' selected':'')+' data-ui-text="All baseline-qualified players">All baseline-qualified players</option></select></label>'
  +'</div><div class="listing-toolbar">'+listingSearch('signalQuery',signalState.query,"setSignalFilter('query',this.value)",'Search signal players')+'<button type="button" class="watchlist-filter listing-reset" id="signalListingReset" onclick="clearSignalListingFilters()" '+(signalListingIsDefault()?'disabled':'')+' data-ui-text="Clear filters">Clear filters</button></div>';
}
function signalReviewScope(report){
 if(report.events.length<4)return '';
 const latest=uiEventName(report.events[3].name),baseline=report.events.slice(0,3).map(e=>uiEventName(e.name)).join(' · ');
 return '<div class="signal-review-scope" role="group" aria-label="Signal comparison period" data-ui-label="Signal comparison period"><span class="signal-period-item"><span class="muted" data-ui-text="Latest event:">Latest event:</span> <strong>'+esc(latest)+'</strong></span><span class="signal-period-item"><span class="muted" data-ui-text="Baseline:">Baseline:</span> <span>'+esc(baseline)+'</span></span></div>';
}
function performanceSignalsSection(report){
 if(report.events.length<4)return '';
 const content=signalTableContent(report,signalState);
 const coverageContext=uiText('Baseline-qualified population: three eligible baseline results. Assessed: all six metric changes available. This differs from the recent-player population used in the attention centre.');
 return '<section class="section-heading trend-section-title"><h2 id="signalSummaryHeading" class="semantic-heading">'+signalMetricIcon('signal')+esc(uiText('Performance change overview'))+'</h2></section>'
  +'<div class="signal-analysis-stack">'+performanceSignalSummary(report,'signals',coverageContext)
  +'<section class="card table-card signal-matrix shared-listing" aria-labelledby="signalMatrixHeading"><div class="table-head watchlist-table-head"><div><h2 id="signalMatrixHeading" class="semantic-heading" tabindex="-1">'+signalMetricIcon('matrix')+esc(uiText('Performance signal matrix'))+'</h2><span id="signalCount" class="muted" aria-live="polite">'+content.count+'</span></div><div class="signal-legend"><span data-ui-text="↑ Improved">↑ Improved</span><span data-ui-text="↓ Declined">↓ Declined</span><span data-ui-text="= No significant change">= No significant change</span><span data-ui-text="— Unavailable">— Unavailable</span></div></div>'
  +signalControls()+'<p class="muted signal-note">'+esc(uiText("Select a marker for values and thresholds · pp = percentage points."))+' '+percentagePointInfo()+'</p><details class="signal-method"><summary data-ui-text="How to read the signals">How to read the signals</summary><div class="muted"><p>'+esc(uiText("Eligible results in all three preceding alliance events are required; the baseline does not skip missed events. Continuous changes of at least 10 percentage points are significant; requirement and participation status changes use any difference. Aggregate signal thresholds are ±5 percentage points (pp)."))+'</p><p>'+esc(signalInterpretationHelp())+' '+esc(uiText("The metric tooltips show displayed scores and, for Contribution, the displayed score change separately from the uncapped signal change. Points and attainment count as one signal per direction. Exceptions provide context, not extra counts."))+'</p></div></details>'
  +''+ mobileListingStart('signals','signal-listing-scroll','Scrollable performance signal matrix') +'<table id="signalTable"><colgroup><col class="signal-player-col"><col span="6" class="signal-metric-col"><col class="signal-aggregate-col"><col class="signal-exceptions-col"></colgroup><thead><tr class="signal-group-head"><th rowspan="2" scope="col" data-ui-text="Player">Player</th><th colspan="3" scope="colgroup" class="reliability"><span class="signal-dimension-heading">'+signalMetricIcon('target')+'<span data-ui-text="Reliability">Reliability</span></span></th><th colspan="3" scope="colgroup" class="contribution"><span class="signal-dimension-heading">'+signalMetricIcon('bars')+'<span data-ui-text="Contribution">Contribution</span></span></th>'+aggregateSignalHeading()+'<th rowspan="2" scope="col" data-ui-text="Exceptions">Exceptions</th></tr><tr>'+signalMetrics.map(signalMetricHeading).join('')+'</tr></thead><tbody id="signalTbody">'+content.rows+'</tbody></table></div>'+listingFooter('signalPageInfo','signalPagination','Performance signal pages',content.info,content.pagination)+'</section></div>';
}
function signalsView(){
 nav('signals');
 const report=performanceSignalReport();
 app.innerHTML=`<section class="hero"><div><div class="eyebrow" data-ui-text="Performance intelligence">Performance intelligence</div><h1>${esc(uiText('Signals'))}</h1><p class="sub" data-ui-text="Identify players who may need support, monitoring or recognition, then explore their performance changes.">Identify players who may need support, monitoring or recognition, then explore their performance changes.</p></div>${pageShareAction()}</section>
 ${report.events.length>=4?inPageNavigation([['attentionHeading','Attention centre'],['signalSummaryHeading','Change overview'],['signalMatrixHeading','Signal matrix']]):''}
 ${signalReviewScope(report)}
 ${report.events.length<4?'<section class="card"><h2 data-ui-text="Performance change overview">Performance change overview</h2><p class="muted" data-ui-text="At least four recorded alliance events are required for performance signal analysis.">At least four recorded alliance events are required for performance signal analysis.</p></section>':''}
 ${performanceAttentionCentre(report)}
 ${performanceSignalsSection(report)}`;
}
function refreshPerformanceSignals(){
 const tbody=document.getElementById('signalTbody');
 if(!tbody)return;
 hideChartTooltip();
 const content=signalTableContent(performanceSignalReport(),signalState);
 signalState.page=content.page;
 tbody.innerHTML=content.rows;
 const head=document.querySelector('.aggregate-signal-heading');if(head){head.outerHTML=aggregateSignalHeading();}
 document.getElementById('signalCount').textContent=content.count;
 document.getElementById('signalPagination').innerHTML=content.pagination;
 document.getElementById('signalPageInfo').textContent=content.info;
 document.getElementById('signalListingReset').disabled=signalListingIsDefault();
}
function setSignalFilter(key,value){
 const allowed={metric:['all',...signalMetrics.map(m=>m.key),'aggregate','zero'],direction:['all','up','down','stable','neutral'],scope:['signals','assessed']};
 if(key!=='query'&&!allowed[key]?.includes(value))return;
 signalState[key]=String(value);
 // An explicit metric/direction selection requests signals, not every assessed row.
 if((key==='metric'||key==='direction')&&value!=='all'){signalState.scope='signals';const scope=document.getElementById('signalScope');if(scope)scope.value='signals'}
 if(key==='scope'&&value==='assessed'){
  signalState.metric='all';signalState.direction='all';
  const metric=document.getElementById('signalMetric'),direction=document.getElementById('signalDirection');if(metric)metric.value='all';if(direction)direction.value='all';
 }
 signalState.page=0;refreshPerformanceSignals();
}
function setSignalPage(page){signalState.page=page;refreshPerformanceSignals();document.querySelector('#signalPagination [aria-current="page"]')?.focus({preventScroll:true})}
function signalListingIsDefault(){return signalState.metric==='all'&&signalState.direction==='all'&&signalState.scope==='signals'&&!signalState.query.trim()}
function clearSignalListingFilters(){
 Object.assign(signalState,{metric:'all',direction:'all',scope:'signals',query:'',page:0});
 for(const [id,value] of [['signalMetric','all'],['signalDirection','all'],['signalScope','signals'],['signalQuery','']]){const el=document.getElementById(id);if(el)el.value=value;}
 refreshPerformanceSignals();document.getElementById('signalQuery')?.focus({preventScroll:true});
}


const attentionGroups=[
 ['priority','Priority attention','Below expectations and deteriorating','Review the decline and offer targeted support.','negative'],
 ['warning','Early warning','Meeting expectations but declining','Check in to understand the decline and help maintain performance.','neutral'],
 ['recovering','Recovering players','Below expectations but improving','Encourage progress and monitor sustained recovery.','positive'],
 ['positive','Positive development','Meeting expectations and continuing to improve','Recognize progress and reinforce good performance.','positive']
];
function attentionAssessment(report){
 return buildAttentionAssessment(report,recentPerformancePlayers());
}
let attentionSelection='priority';
function attentionList(assessment,key){
 const g=attentionGroups.find(g=>g[0]===key),rows=assessment.groups[key]||[];
 if(!g)return '';
 return '<div class="attention-list-head"><div><h3>'+esc(uiText(g[1]))+'</h3><span class="muted"><strong data-ui-text="Suggested action:">Suggested action:</strong> '+esc(uiText(g[3]))+'</span></div><span class="muted">'+esc(uiMessage('{count} players',{count:fmt(rows.length)}))+'</span></div>'+ mobileListingStart('attention','attention-listing-scroll','Scrollable attention group players') +'<table class="attention-table"><thead><tr><th data-ui-text="Player">Player</th><th data-ui-text="Recent classification">Recent classification</th><th class="num" data-ui-text="Overall">Overall</th><th class="num">'+esc(uiText('Performance signal'))+' '+percentagePointInfo()+'</th></tr></thead><tbody>'+(rows.map(({player,recent,momentum})=>'<tr><td><a class="player-link" href="#player/'+encodeURIComponent(player.id)+'">'+esc(player.currentName)+'</a><span class="mobile-listing-meta">'+classificationLabel(recent.category)+'<span class="mobile-attention-overall">'+esc(uiText('Overall'))+' '+(Number.isFinite(recent.dna)?recent.dna.toFixed(1):'—')+'</span></span></td><td>'+transitionBadge(recent.category)+'</td><td class="num">'+(Number.isFinite(recent.dna)?recent.dna.toFixed(1):'—')+'</td><td class="num attention-signal '+(momentum.value>=5?'positive':'negative')+'">'+esc(signalSigned(momentum.value,' pp'))+'</td></tr>').join('')||'<tr><td colspan="4" class="muted" data-ui-text="No players in this group.">No players in this group.</td></tr>')+'</tbody></table></div>';
}
function performanceAttentionCentre(report){
 const assessment=attentionAssessment(report);
 const help=chartTooltipAttributes(uiText('Attention centre methodology'),uiText('Recent classification + Performance signal'),uiText('Recent classification uses the latest three alliance events. Performance signal compares the latest alliance event with the preceding three alliance events, all of which require eligible baseline results; at least +5 pp is improving, at most −5 pp is declining. Below expectations means Inconsistent Performer or Underperformer; meeting expectations means Reliable, Strong or Elite Performer. Stable means both assessments are comparable and the signal is strictly between −5 and +5 pp; it does not mean expectations are met. Unavailable means a comparable recent classification or signal is missing. Both are excluded from the action groups, but neither establishes that a player needs no support. The recent population includes players with at least one eligible result in the latest three alliance events, not verified kingdom membership. Review the player profile and relevant context before acting. No new score or automatic penalty.'));
 const icons=['<path d="M12 3 2 21h20L12 3zM12 9v5M12 17h.01"/>','<path d="m3 6 6 6 4-4 8 8m-6 0h6v-6"/>','<path d="m3 18 6-6 4 4 8-8m-6 0h6v6"/>','<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>'];
 return '<section class="card attention-centre" aria-labelledby="attentionHeading"><div class="table-head compact attention-centre-heading"><h2 id="attentionHeading" class="semantic-heading">'+signalMetricIcon('attention')+esc(uiText('Performance attention centre'))+'</h2><span class="muted" data-ui-text="Review priorities for recognition, monitoring or support; check player context before acting.">Review priorities for recognition, monitoring or support; check player context before acting.</span><button type="button" class="profile-signals-info" '+help+'>'+signalMetricIcon('info')+'</button></div><div class="attention-groups" role="group" aria-label="Select attention group" data-ui-label="Select attention group">'+attentionGroups.map((g,i)=>'<button type="button" class="attention-group '+g[4]+(attentionSelection===g[0]?' active':'')+'" data-attention-group="'+g[0]+'" aria-controls="attentionList" aria-pressed="'+(attentionSelection===g[0])+'" onclick="setAttentionGroup(\''+g[0]+'\')"><svg class="attention-icon" viewBox="0 0 24 24" aria-hidden="true">'+icons[i]+'</svg><span class="attention-group-text"><strong>'+esc(uiText(g[1]))+'</strong><small>'+esc(uiText(g[2]))+'</small><small class="attention-action">'+esc(uiText(['Review and support','Check in early','Monitor recovery','Recognize progress'][i]))+'</small></span><strong class="attention-count">'+fmt(assessment.groups[g[0]].length)+'</strong><svg class="attention-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>').join('')+'</div><p class="muted attention-coverage">'+esc(uiMessage('Recent population: {active} players · {stable} with stable signal · {unavailable} without comparable classification or signal',{active:fmt(assessment.active),stable:fmt(assessment.stable),unavailable:fmt(assessment.unavailable)}))+'</p><div id="attentionList" aria-live="polite">'+attentionList(assessment,attentionSelection)+'</div></section>';
}
function setAttentionGroup(key){
 if(!attentionGroups.some(g=>g[0]===key))return;
 attentionSelection=key;
 document.querySelectorAll('[data-attention-group]').forEach(button=>{const selected=button.dataset.attentionGroup===key;button.classList.toggle('active',selected);button.setAttribute('aria-pressed',String(selected));});
 const list=document.getElementById('attentionList');if(list){list.innerHTML=attentionList(attentionAssessment(performanceSignalReport()),key);bindReviewScrollHints();}
}
