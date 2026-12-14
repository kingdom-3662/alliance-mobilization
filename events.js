// Events overview and event detail workspace: presentation and independent event state.
// Shared routing, table controls and analytical helpers resolve when functions are called.
function eventMetricTone(key){
 if(['activeShare','requirementRate','questCompletion'].includes(key))return 'reliability';
 if(['averagePoints','questEfficiency','requirementAttainment'].includes(key))return 'contribution';
 return 'overall';
}
function eventMetricClass(key){return 'event-metric-'+eventMetricTone(key)}
function eventOverviewTrend(records,key,unit){
 const values=records.map(r=>r.metrics[key]),valid=values.filter(Number.isFinite);
 if(!valid.length)return '<p class="muted event-overview-empty" data-ui-text="No comparable recorded values.">No comparable recorded values.</p>';
 const w=620,h=166,left=57,right=16,top=16,bottom=129;
 const isRate=unit==='%'&&key!=='requirementAttainment';
 const max=isRate?100:Math.max(...valid,1),step=10**Math.floor(Math.log10(max/4));
 const ceiling=isRate?100:Math.ceil(max/(step*2))*step*2;
 const x=i=>left+i*(w-left-right)/Math.max(1,records.length-1),y=v=>bottom-v/ceiling*(bottom-top);
 const exact=v=>unit==='%'?v.toFixed(1)+'%':unit==='ppq'?v.toFixed(1):fmt(Math.round(v));
 const tick=v=>unit==='%'?Number(v.toFixed(1))+'%':v>=1000?Number((v/1000).toFixed(1))+'k':Number(v.toFixed(1));
 const grid=[0,.25,.5,.75,1].map((p,i)=>'<line class="unified-chart-grid" x1="'+left+'" x2="'+(w-right)+'" y1="'+y(ceiling*p)+'" y2="'+y(ceiling*p)+'"/>'+(i%2===0?'<text class="unified-chart-y" x="'+(left-8)+'" y="'+(y(ceiling*p)+4)+'" text-anchor="end">'+tick(ceiling*p)+'</text>':'')).join('');
 const segments=[];let segment=[];values.forEach((v,i)=>{if(Number.isFinite(v))segment.push(x(i)+','+y(v));else if(segment.length){segments.push(segment);segment=[]}});if(segment.length)segments.push(segment);
 const lines=segments.filter(p=>p.length>1).map(p=>'<polyline class="chart-series-line" points="'+p.join(' ')+'" fill="none" stroke="var(--chart-line-color)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>').join('');
 const latestIndex=values.findLastIndex(Number.isFinite);
 const outcome=progressionOutcome(values,latestIndex,unit==='points'?0:1,false);
 const marks=values.map((v,i)=>Number.isFinite(v)?'<g class="chart-tooltip-target'+(i===latestIndex?' progression-latest progression-'+outcome:'')+'" tabindex="0" focusable="true" role="img" '+chartTooltipAttributes(uiEventName(records[i].event.name),exact(v),i&&Number.isFinite(values[i-1])?uiText('Change vs previous event:')+' '+(v-values[i-1]>0?'+':'')+(v-values[i-1]).toFixed(1)+(unit==='%'?' pp':'')+(i===latestIndex?' · '+progressionOutcomeLabel(outcome):''):(i===latestIndex?progressionOutcomeLabel(outcome):''))+(i===latestIndex?' data-progression-outcome="'+outcome+'"':'')+'>'+chartMarkerSvg(x(i),y(v),i===latestIndex,'line',outcome)+'</g>':'').join('');
 const labels=[0,Math.floor((records.length-1)/2),records.length-1].filter((v,i,a)=>a.indexOf(v)===i).map(i=>'<text class="unified-chart-x" x="'+x(i)+'" y="'+(h-10)+'" text-anchor="'+(i===0?'start':i===records.length-1?'end':'middle')+'">'+esc(shortEventLabel(records[i].event.name))+'</text>').join('');
 return '<svg class="unified-line-chart tone-'+eventMetricTone(key)+' event-trend-svg" data-chart-pixel-markers viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+esc(records.map((r,i)=>uiEventName(r.event.name)+': '+(Number.isFinite(values[i])?exact(values[i]):uiText('Unavailable'))).join('; '))+'">'+grid+'<line class="unified-chart-x-axis" x1="'+left+'" x2="'+(w-right)+'" y1="'+bottom+'" y2="'+bottom+'"/>'+lines+marks+labels+'</svg>';
}
/* Interactive deeper analysis is isolated to the Events overview. */

function eventDeepRecords(){return D.events.map(event=>({event,metrics:eventAnalytics(event)}))}
const eventProfileState={period:'latest',reliability:'requirementRate',contribution:'requirementAttainment',distributionEvent:null,distributionMode:'entries',sort:{col:0,dir:'desc'}};
const eventProfileMetrics={
 requirementRate:['Requirement met','%','Valid entries meeting minimum'],
 activeShare:['Active scoring share','%','Positive points / valid entries'],
 questCompletion:['Quest completion','%','Completed / started quests'],
 averagePoints:['Average points','points','Per valid point entry'],
 questEfficiency:['Quest efficiency','ppq','Points / completed quest'],
 requirementAttainment:['Requirement attainment','%','Average relative to minimum'],
 reportedPoints:['Alliance points','points','Reported event totals'],
 medianPoints:['Median points','points','Middle valid entry'],
 top20PercentShare:['Top 20% share','%','Share of reconstructed points']
};
// Presentation-only definitions for event metrics; calculations remain in analytics.js.
const eventMetricDefinitions={
 requirementRate:'Share of valid point entries meeting the event minimum; zero-point entries are included.',
 activeShare:'Share of valid point entries with positive points, not membership participation.',
 questCompletion:'Completed quests divided by started quests across valid quest rows.',
 averagePoints:'Reconstructed points divided by valid point entries, including zero-point entries.',
 questEfficiency:'Pooled points divided by completed quests for entries with valid points and positive completed quest counts; separate from quest-completion eligibility.',
 requirementAttainment:'Average points per valid point entry relative to the event minimum; 100% equals the minimum and values can exceed 100%.'
};
const eventProfileGroups=[['reliability','Reliability',['requirementRate','activeShare','questCompletion']],['contribution','Contribution',['averagePoints','questEfficiency','requirementAttainment']]];
function eventProfileValue(v,key){return !Number.isFinite(v)?'—':eventProfileMetrics[key][1]==='%'?v.toFixed(1)+'%':eventProfileMetrics[key][1]==='ppq'?v.toFixed(1):fmt(Math.round(v))}
// Descriptive alliance development; no composite event score.
const allianceDevelopmentModes={events:'points'};
function alliancePlacementChange(current,previous){
 const delta=previous-current;
 const n=Math.abs(delta);return delta===0?uiText('Unchanged'):uiMessage(delta>0?(n===1?'Up {count} place':'Up {count} places'):(n===1?'Down {count} place':'Down {count} places'),{count:uiNumber(n)});
}
function alliancePlacementTrend(records){
 const values=records.map(r=>allianceDevelopmentValue(r,'placement')),valid=values.filter(Number.isFinite);
 if(!valid.length)return '<p class="muted event-overview-empty" data-ui-text="No recorded alliance placements available.">No recorded alliance placements available.</p>';
 const w=620,h=166,left=57,right=16,top=16,bottom=129;
 const ceiling=Math.max(2,...valid),x=i=>left+i*(w-left-right)/Math.max(1,records.length-1),y=v=>top+(v-1)/(ceiling-1)*(bottom-top);
 const ticks=[1,Math.round((ceiling+1)/2),ceiling].filter((v,i,a)=>a.indexOf(v)===i);
 const grid=ticks.map(v=>'<line class="unified-chart-grid" x1="'+left+'" x2="'+(w-right)+'" y1="'+y(v)+'" y2="'+y(v)+'"/><text class="unified-chart-y" x="'+(left-8)+'" y="'+(y(v)+4)+'" text-anchor="end">'+v+'</text>').join('');
 const segments=[];let segment=[];values.forEach((v,i)=>{if(Number.isFinite(v))segment.push(x(i)+','+y(v));else if(segment.length){segments.push(segment);segment=[]}});if(segment.length)segments.push(segment);
 const lines=segments.filter(p=>p.length>1).map(p=>'<polyline class="chart-series-line" points="'+p.join(' ')+'" fill="none" stroke="var(--chart-line-color)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>').join('');
 const latestIndex=values.findLastIndex(Number.isFinite);
 const outcome=progressionOutcome(values,latestIndex,0,true);
 const marks=values.map((v,i)=>Number.isFinite(v)?'<g class="chart-tooltip-target'+(i===latestIndex?' progression-latest progression-'+outcome:'')+'" tabindex="0" focusable="true" role="img" '+chartTooltipAttributes(uiEventName(records[i].event.name),uiMessage('Placement {rank}',{rank:uiNumber(v)}),i&&Number.isFinite(values[i-1])?alliancePlacementChange(v,values[i-1])+' '+uiText('vs. previous event')+(i===latestIndex?' · '+progressionOutcomeLabel(outcome):''):(i===latestIndex?progressionOutcomeLabel(outcome):''))+(i===latestIndex?' data-progression-outcome="'+outcome+'"':'')+'>'+chartMarkerSvg(x(i),y(v),i===latestIndex,'line',outcome)+'</g>':'').join('');
 const labels=[0,Math.floor((records.length-1)/2),records.length-1].filter((v,i,a)=>a.indexOf(v)===i).map(i=>'<text class="unified-chart-x" x="'+x(i)+'" y="'+(h-10)+'" text-anchor="'+(i===0?'start':i===records.length-1?'end':'middle')+'">'+esc(shortEventLabel(records[i].event.name))+'</text>').join('');
 return '<svg class="unified-line-chart tone-overall event-trend-svg alliance-placement-chart" data-chart-pixel-markers viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+esc(uiText('Alliance placement by event, rank 1 is best;')+' '+records.map((r,i)=>uiEventName(r.event.name)+': '+(values[i]??uiText('Unavailable'))).join('; '))+'">'+grid+'<line class="unified-chart-x-axis" x1="'+left+'" x2="'+(w-right)+'" y1="'+bottom+'" y2="'+bottom+'"/>'+lines+marks+labels+'</svg>';
}
function allianceDevelopmentContent(scope,records){
 const mode=allianceDevelopmentModes[scope],placement=mode==='placement',latest=records.at(-1),previous=records.at(-2);
 const values=records.map(r=>allianceDevelopmentValue(r,mode)),valid=values.filter(Number.isFinite);
 const current=allianceDevelopmentValue(latest,mode),prior=allianceDevelopmentValue(previous,mode);
 const best=valid.length?(placement?Math.min(...valid):Math.max(...valid)):null;
 const bestRecords=best===null?[]:records.filter((r,i)=>values[i]===best);
 const delta=current!==null&&prior!==null?(placement?prior-current:prior>0?100*(current-prior)/prior:null):null;
 const deltaText=delta===null?uiText('No comparison'):placement?alliancePlacementChange(current,prior):(delta>0?'+':'')+delta.toFixed(1)+'%';
 const format=v=>v===null?'—':fmt(v);
 const caption=uiText(placement?'Alliance placement':'Reported alliance points')+' · '+(latest?uiEventName(latest.event.name):uiText('No recorded event'));
 const context=previous?uiText('vs.')+' '+uiEventName(previous.event.name):uiText('No preceding event');
 const tone=delta===null||delta===0?'neutral':delta>0?'positive':'negative';
 const bestNote=bestRecords.length?(uiEventName(bestRecords.at(-1).event.name)+(bestRecords.length>1?' · '+uiMessage('{count} tied events',{count:uiNumber(bestRecords.length)}):'')):uiText('No valid record');
 const cleanRecords=records.map(r=>({event:r.event,metrics:{...r.metrics,reportedPoints:allianceDevelopmentValue(r,'points')}}));
 return '<div class="alliance-development-header"><div class="watchlist-filters" role="group" aria-label="Alliance development metric" data-ui-label="Alliance development metric">'+[['points','Alliance points'],['placement','Alliance placement']].map(([key,label])=>'<button type="button" class="watchlist-filter'+(mode===key?' active':'')+'" data-development-mode="'+key+'" aria-pressed="'+(mode===key)+'" onclick="setAllianceDevelopment(\''+scope+'\',\''+key+'\')">'+esc(uiText(label))+'</button>').join('')+'</div><span class="muted" data-ui-text="All recorded events">All recorded events</span></div><div class="alliance-development-summary"><div class="alliance-development-latest">'+chartSummary(format(current),caption,'alliance-points-summary',current===null?'':'latestResult')+'</div><div class="alliance-development-comparison"><span class="kpi-label">'+esc(uiText(placement?'Placement change':'Points change'))+'</span><strong class="'+tone+'">'+kpiValueIcon(delta===null?'':outcomeIconKey(delta>0?'up':delta<0?'down':'stable'))+esc(deltaText)+'</strong><span class="kpi-note">'+esc(context)+'</span></div><div class="alliance-development-best"><span class="kpi-label" data-ui-text="All-time best">All-time best</span><strong>'+kpiValueIcon(best===null?'':'bestRecord')+format(best)+'</strong><span class="kpi-note">'+esc(bestNote)+'</span></div></div><div class="alliance-development-chart">'+(placement?alliancePlacementTrend(records):eventOverviewTrend(cleanRecords,'reportedPoints','points'))+'</div><p class="muted alliance-development-note">'+esc(uiText(placement?'Rank 1 is best · lower numerical placements appear higher on the chart.':'Reported alliance totals · not reconstructed from player rows.'))+' '+esc(uiText('Missing observations remain gaps.'))+'</p>';
}
function allianceDevelopmentSection(scope,records){
 const id='allianceDevelopment-'+scope;
 return '<section class="dashboard-section alliance-development-section" aria-labelledby="'+id+'-heading"><div class="section-heading"><h2 id="'+id+'-heading" class="semantic-heading">'+signalMetricIcon('bars')+esc(uiText('Alliance development'))+'</h2>'+''+'</div><div id="'+id+'" class="card alliance-development-card">'+allianceDevelopmentContent(scope,records)+'</div></section>';
}
function setAllianceDevelopment(scope,mode){
 if(!Object.hasOwn(allianceDevelopmentModes,scope)||!['points','placement'].includes(mode))return;
 const root=document.getElementById('allianceDevelopment-'+scope);if(!root)return;
 allianceDevelopmentModes[scope]=mode;hideChartTooltip();
 root.innerHTML=allianceDevelopmentContent(scope,eventDeepRecords());
 root.querySelector('[data-development-mode="'+mode+'"]')?.focus({preventScroll:true});requestAnimationFrame(bindSvgChartMarkers);
}
function eventRecordedOverview(records){
 const latest=records.at(-1),ranks=records.map(r=>r.metrics.placement).filter(v=>Number.isFinite(v)&&v>0),mean=eventMetricMean(records.map(r=>r.metrics.reportedPoints));
 const items=[['Recorded events',fmt(records.length),'Total recorded events'],['Average points',Number.isFinite(mean)?fmt(mean):'—','Reported points / event'],['Best placement',ranks.length?fmt(Math.min(...ranks)):'—','Highest alliance placement'],['Latest placement',Number.isFinite(latest.metrics.placement)?fmt(latest.metrics.placement):'—',latest.event.name]];
 return '<section class="profile-recorded-overview" aria-labelledby="eventRecordedHeading"><div class="section-heading dashboard-overview-heading"><h2 id="eventRecordedHeading" class="semantic-heading">'+signalMetricIcon('results')+esc(uiText('Recorded results'))+'</h2></div><div class="card dashboard-overview-strip profile-recorded-strip">'+items.map(([l,v,n])=>recordedKpi(l,v,n)).join('')+'</div></section>';
}
function eventProfileOverview(records){
 const period=eventProfileState.period,chosen=period==='all'?records:period==='recent'?records.slice(-3):records.slice(-1),latest=records.at(-1);
 const label=period==='all'?'All-time':period==='recent'?'Last 3 events':'Latest event';
 const groups=eventProfileGroups.map(([tone,title,keys])=>{const selected=eventProfileState[tone];return '<section class="event-profile-metric-group event-integrated-group '+eventMetricClass(keys[0])+'"><h3 class="semantic-heading">'+signalMetricIcon(tone==='reliability'?'target':'bars')+esc(uiText(title))+'</h3><div class="event-profile-metrics" role="group" aria-label="'+esc(uiMessage('{metric} historical metric',{metric:uiText(title)}))+'">'+keys.map(key=>{const values=chosen.map(r=>r.metrics[key]),n=values.filter(Number.isFinite).length;return '<button type="button" class="event-integrated-metric'+(selected===key?' selected':'')+'" aria-pressed="'+(selected===key)+'" data-integrated-metric="'+key+'" onclick="setEventProfileChart(\''+tone+'\',\''+key+'\')"><span class="kpi-label">'+esc(uiText(eventProfileMetrics[key][0]))+'</span><strong>'+eventProfileValue(eventMetricMean(values),key)+'</strong><span class="kpi-note">'+(period==='latest'&&key==='questCompletion'&&latest.metrics.invalidQuestRows>0?esc(uiMessage('Valid quest records · {count} excluded',{count:fmt(latest.metrics.invalidQuestRows)})):period==='latest'?esc(uiText(eventProfileMetrics[key][2])):esc(uiMessage('{available} / {total} events available',{available:n,total:chosen.length})))+'</span>'+'</button>'}).join('')+'</div><div class="event-integrated-chart"><div class="event-integrated-chart-heading"><h4>'+esc(uiText(eventProfileMetrics[selected][0]))+'</h4><span class="muted" data-ui-text="All recorded events">All recorded events</span></div>'+eventOverviewTrend(records,selected,eventProfileMetrics[selected][1])+'</div></section>'}).join('');
 return '<div class="profile-period-header"><div><h2 id="eventProfileOverviewHeading" class="semantic-heading">'+signalMetricIcon('gauge')+esc(uiText('Performance overview'))+'</h2><span class="muted">'+esc(uiText('KPI values'))+' · '+(period==='latest'?esc(uiEventName(latest.event.name)):esc(uiMessage('{count} recorded events',{count:uiNumber(chosen.length)}))+' · '+esc(uiText(label)))+'</span></div><div class="watchlist-filters" role="group" aria-label="Event assessment period" data-ui-label="Event assessment period">'+[['all','All-time'],['recent','Last 3 events'],['latest','Latest event']].map(([v,l])=>'<button type="button" class="watchlist-filter'+(period===v?' active':'')+'" data-event-period="'+v+'" aria-pressed="'+(period===v)+'" onclick="setEventProfilePeriod(\''+v+'\')">'+esc(uiText(l))+'</button>').join('')+'</div></div><div class="event-profile-groups">'+groups+'</div><p class="muted event-profile-note">'+(period==='latest'?esc(uiText('Select a metric to change its all-event chart. Descriptive account-level metrics, not normalized player scores or membership participation.'))+' <a href="#event/'+encodeURIComponent(latest.event.id)+'">'+esc(uiText('Latest event details →'))+'</a>':esc(uiText('Select a metric to change its all-event chart. Equal-weighted event averages (not pooled totals); missing metric values excluded. Descriptive metrics, not normalized player scores.')))+'</p>';
}
function setEventProfilePeriod(period){
 if(!['all','recent','latest'].includes(period))return;eventProfileState.period=period;
 const root=document.getElementById('eventProfileOverview');if(!root)return;root.innerHTML=eventProfileOverview(eventDeepRecords());root.querySelector('[data-event-period="'+period+'"]')?.focus({preventScroll:true});requestAnimationFrame(bindSvgChartMarkers);
}
function setEventProfileChart(group,key){
 const allowed=eventProfileGroups.find(g=>g[0]===group)?.[2];
 if(!allowed?.includes(key))return;eventProfileState[group]=key;
 const root=document.getElementById('eventProfileOverview');if(!root)return;
 root.innerHTML=eventProfileOverview(eventDeepRecords());
 root.querySelector('[data-integrated-metric="'+key+'"]')?.focus({preventScroll:true});requestAnimationFrame(bindSvgChartMarkers);
}
function eventHistory(records){
 const cols=[['Alliance rank','placement','num'],['Alliance points','reportedPoints','num'],['Requirement met','requirementRate','pct'],['Requirement attainment','requirementAttainment','pct']],sort=eventProfileState.sort;
 const value=(r,i)=>i===0?records.indexOf(r):r.metrics[cols[i-1][1]];
 const ordered=records.slice().sort((a,b)=>{const x=value(a,sort.col),y=value(b,sort.col);if(!Number.isFinite(x)||!Number.isFinite(y))return Number.isFinite(x)?-1:Number.isFinite(y)?1:records.indexOf(b)-records.indexOf(a);return (sort.dir==='asc'?x-y:y-x)||records.indexOf(b)-records.indexOf(a)});
 const head=(label,i)=>'<th class="sortable'+(i?' num '+eventMetricClass(cols[i-1][1]):'')+(sort.col===i?' sort-'+sort.dir:'')+'" aria-sort="'+(sort.col===i?(sort.dir==='asc'?'ascending':'descending'):'none')+'"><button type="button" data-event-history-sort="'+i+'" onclick="sortEventHistory('+i+')">'+esc(uiText(label))+'<span class="sort-icon" aria-hidden="true">↕</span></button></th>';
 const rows=ordered.map(({event:e,metrics:m})=>'<tr class="clickable event-history-row" onclick="if(!event.target.closest(\'a\'))location.hash=\'event/'+encodeURIComponent(e.id)+'\'"><td><a class="event-history-link" href="#event/'+encodeURIComponent(e.id)+'">'+esc(uiEventName(e.name))+'</a><span class="muted event-history-date">'+esc(formatEventDateRange(e.start,e.end))+'</span></td>'+cols.map(([label,key,type])=>{const v=m[key];return '<td class="num '+eventMetricClass(key)+'">'+(!Number.isFinite(v)?'—':type==='pct'?v.toFixed(1)+'%':type==='dec'?v.toFixed(1):fmt(Math.round(v)))+'</td>'}).join('')+'</tr>').join('');
 return '<section class="card table-card event-history" aria-labelledby="eventHistoryHeading"><div class="table-head"><div><h2 id="eventHistoryHeading" class="semantic-heading">'+signalMetricIcon('history')+esc(uiText('Event history'))+'</h2><span class="muted" data-ui-text="All recorded results">All recorded results</span></div></div>'+ mobileListingStart('events','event-history-scroll','Scrollable alliance event history') +'<table><thead><tr>'+head('Event',0)+cols.map(([l],i)=>head(l,i+1)).join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div></section>';
}

function sortEventHistory(col){
 const prev=eventProfileState.sort;eventProfileState.sort={col,dir:prev.col===col&&prev.dir==='desc'?'asc':'desc'};
 const root=document.getElementById('eventHistory');if(!root)return;
 const scrollLeft=root.querySelector('.event-history-scroll')?.scrollLeft||0;
 root.innerHTML=eventHistory(eventDeepRecords());
 const scroll=root.querySelector('.event-history-scroll');if(scroll)scroll.scrollLeft=scrollLeft;
 bindReviewScrollHints();
 root.querySelector('[data-event-history-sort="'+col+'"]')?.focus({preventScroll:true});
}
const eventDetailDistributionModes=new Map();
function attainmentDistributionInfo(){
 const title=uiText('Requirement attainment distribution'),detail=uiText('Entry share counts all recorded account entries in each attainment group. Point share measures the proportion of reconstructed valid points contributed by each group. 100% is the event minimum.');
 return '<button type="button" class="profile-signals-info distribution-metric-info attainment-distribution-info" '+chartTooltipAttributes(title,'',detail)+'>'+signalMetricIcon('info')+'</button>';
}
function eventDistributionOverview(records,fixedEvent=false){
 const latest=records.at(-1),selected=fixedEvent?latest:records.find(r=>String(r.event.id)===String(eventProfileState.distributionEvent))||latest,m=selected.metrics,mode=fixedEvent?(eventDetailDistributionModes.get(String(selected.event.id))||'entries'):eventProfileState.distributionMode;
 const num=v=>Number.isFinite(v)?fmt(v):'—',pct=v=>Number.isFinite(v)?v.toFixed(1)+'%':'—';
 const high=m.minimum>0?signalRatio(m.bands.below200.count+m.bands.atLeast200.count,m.validPointEntries,100):null;
 const stats=[
 ['Median points',num(m.medianPoints),'Typical recorded score','The middle score after sorting all valid point entries, including zero scores. With an even number of entries, average the two middle scores. Less affected by exceptionally high scores than the average.'],
 ['Average points',num(m.averagePoints),'Points per valid entry','Sum of reconstructed valid points divided by the number of valid point entries, including zero scores. This uses recorded rows rather than the reported alliance total.'],
 ['Top 20% share',pct(m.top20PercentShare),'Share earned by top scorers',uiText('Points earned by the highest-scoring 20% of valid entries (rounded up to a whole entry), divided by all reconstructed valid points.')+' '+uiMessage('{count} of {total} valid entries in this event.',{count:num(m.top20PercentEntries),total:num(m.validPointEntries)})+' '+uiText('Higher concentration is not necessarily better or worse.')],
 ['150% or more',pct(high),'Entries well above minimum',uiText('Share of all valid point entries scoring at least 150% of the event minimum, including zero scores in the denominator.')+' '+(m.minimum>0?uiMessage('Event minimum: {minimum} points; 150% threshold: {threshold} points.',{minimum:num(m.minimum),threshold:num(m.minimum*1.5)}):uiText('Unavailable because the event minimum is missing or invalid.'))]
 ];
 const info=(label,value,detail)=>'<button type="button" class="profile-signals-info distribution-metric-info" '+chartTooltipAttributes(label,value,detail)+'>'+signalMetricIcon('info')+'</button>';
 const bands=[['zero','Zero points'],['below75','Below 75%'],['below100','75–<100%'],['below150','100–<150%'],['below200','150–<200%'],['atLeast200','200% or more'],['unavailable','Unavailable']];
 const bandRows=bands.map(([key,label])=>{const b=m.bands[key],v=mode==='points'?b.points:b.count,share=signalRatio(v,mode==='points'?m.recordedPoints:m.recordedEntries,100);return '<div class="event-deep-band'+(key==='below150'?' attainment-threshold':'')+(key==='unavailable'?' attainment-unavailable':'')+'"><span>'+esc(uiText(label))+'</span><div class="event-band-track segmented-analytical-bar'+(mode==='points'?' is-points-share':'')+(key==='unavailable'?' hatched':'')+'" aria-hidden="true">'+analyticalBarSegments(share)+'</div><strong>'+num(v)+'</strong><span class="muted">'+pct(share)+'</span></div>'}).join('');
 const select='<label class="event-insight-event-select">'+esc(uiText('Selected event'))+' <select data-event-insight="distributionEvent" onchange="setEventInsight(\'distributionEvent\',this.value)">'+records.slice().reverse().map(r=>'<option value="'+esc(String(r.event.id))+'"'+(r===selected?' selected':'')+'>'+esc(uiEventName(r.event.name))+'</option>').join('')+'</select></label>';
 return (fixedEvent?'':'<div class="section-heading event-insights-heading"><h2 id="eventDistributionHeading" class="semantic-heading">'+signalMetricIcon('distribution')+esc(uiText('Contribution distribution'))+'</h2>'+select+'</div>')+'<div class="event-distribution-layout"><section class="card event-insight-card distribution-summary-card"><div class="distribution-summary-heading"><h3 class="semantic-heading">'+signalMetricIcon('distribution')+esc(uiText('Contribution profile'))+'</h3><p class="muted" data-ui-text="Typical scores and how evenly points are shared across recorded entries.">Typical scores and how evenly points are shared across recorded entries.</p></div><div class="event-insight-stats">'+stats.map(([l,v,n,detail])=>'<div><div class="distribution-metric-label"><span class="kpi-label">'+esc(uiText(l))+'</span>'+info(uiText(l),v,uiText(detail))+'</div><strong>'+esc(v)+'</strong><span class="kpi-note">'+esc(uiText(n))+'</span></div>').join('')+'</div></section><section class="card event-insight-card"><div class="event-deep-heading"><div class="attainment-distribution-heading"><h3 class="semantic-heading">'+signalMetricIcon('distribution')+esc(uiText('Requirement attainment distribution'))+'</h3>'+attainmentDistributionInfo()+'</div><div class="watchlist-filters" role="group" aria-label="Distribution measure" data-ui-label="Distribution measure">'+[['entries','Entry share'],['points','Point share']].map(([v,l])=>'<button type="button" class="watchlist-filter'+(mode===v?' active':'')+'" aria-pressed="'+(mode===v)+'" data-event-insight="distributionMode-'+v+'" onclick="setEventInsight(\'distributionMode\',\''+v+'\','+fixedEvent+')">'+esc(uiText(l))+'</button>').join('')+'</div></div><p class="muted">'+esc(uiText(mode==='points'?'Share of reconstructed valid points':'Share of all recorded account entries'))+' · '+esc(uiText('100% = minimum requirement'))+'</p>'+bandRows+'</section></div>';
}
function setEventInsight(key,value,fixedEvent=false){
 if(!['distributionEvent','distributionMode'].includes(key))return;
 if(key==='distributionMode'&&!['entries','points'].includes(value))return;
 const root=document.getElementById(fixedEvent?'eventDetailDistribution':'eventInsights');if(!root)return;
 hideChartTooltip();
 if(fixedEvent){
  if(key!=='distributionMode')return;
  const e=eventById(root.dataset.eventId);if(!e)return;
  eventDetailDistributionModes.set(String(e.id),value);
  root.innerHTML=eventDistributionOverview([{event:e,metrics:eventAnalytics(e)}],true);
 }else{
  eventProfileState[key]=value;
  root.innerHTML=eventDistributionOverview(eventDeepRecords());
 }
 root.querySelector('[data-event-insight="'+(key==='distributionMode'?key+'-'+value:key)+'"]')?.focus({preventScroll:true});
}

function eventsView(){
 nav("events");const records=eventDeepRecords();
 app.innerHTML='<section class="detail-head"><div><div class="eyebrow" data-ui-text="Alliance intelligence">Alliance intelligence</div><h1>'+esc(uiText('Events'))+'</h1><p class="sub" data-ui-text="Collective performance and development">Collective performance and development</p></div>'+pageShareAction()+'</section>'+(records.length?inPageNavigation([['eventRecordedHeading','Recorded results'],['allianceDevelopment-events-heading','Alliance development'],['eventProfileOverviewHeading','Performance overview'],['eventDistributionHeading','Contribution distribution'],['eventHistoryHeading','Event history']]):'')+
 (!records.length?'<div class="card empty" data-ui-text="No recorded events available.">No recorded events available.</div>':eventRecordedOverview(records)+allianceDevelopmentSection('events',records)+
 '<section id="eventProfileOverview" class="card profile-period-overview event-profile-overview" aria-labelledby="eventProfileOverviewHeading">'+eventProfileOverview(records)+'</section>'+

 '<section id="eventInsights" class="event-section" aria-labelledby="eventDistributionHeading">'+eventDistributionOverview(records)+'</section>'+
 '<div id="eventHistory" class="event-profile-history">'+eventHistory(records)+'</div>');
}
function eventDetailGraphReferences(e){
 const valid=(e.rows||[]).filter(r=>profileNonnegative(r.points));
 const efficiency=valid.filter(r=>profileNonnegative(r.completed)&&Number(r.completed)>0);
 return {
  maxIndividualPoints:valid.length?valid.reduce((max,r)=>Math.max(max,Number(r.points)),0):null,
  maxIndividualEfficiency:efficiency.length?efficiency.reduce((max,r)=>Math.max(max,Number(r.points)/Number(r.completed)),0):null
 };
}
function eventDetailMetricBar(m,key,references){
 const value=m[key],percent=!['averagePoints','questEfficiency'].includes(key);
 const attainment=key==='requirementAttainment';
 const max=key==='averagePoints'?references.maxIndividualPoints:key==='questEfficiency'?references.maxIndividualEfficiency:attainment?Math.max(150,Math.ceil((Number.isFinite(value)?value:0)/50)*50):100;
 const valid=Number.isFinite(value)&&Number.isFinite(max)&&max>0;
 const share=valid?100*value/max:null;
 const endpoint=Number.isFinite(max)?(percent?max+'%':key==='questEfficiency'?max.toLocaleString('en-US',{maximumFractionDigits:2}):fmt(max)):'—';
 const reference=attainment?'Minimum requirement':key==='averagePoints'?'Max: highest valid individual points':key==='questEfficiency'?'Max: highest valid individual efficiency':'';
 const label=valid?uiMessage('Scale: 0 to {endpoint}',{endpoint})+(reference?' · '+(attainment?'100% = ':'')+uiText(reference):''):uiText('Graph unavailable: no positive valid scale');
 return '<div class="event-detail-metric-bar" data-metric="'+key+'" data-value="'+(Number.isFinite(value)?value:'')+'" data-scale-max="'+(Number.isFinite(max)?max:'')+'"><div class="segmented-analytical-bar" aria-hidden="true">'+analyticalBarSegments(share)+'</div>'+(attainment&&valid?'<span class="event-detail-metric-reference" aria-hidden="true" style="left:'+(10000/max)+'%"></span>':'')+'<div class="event-detail-metric-scale"><span>'+ (percent?'0%':'0')+'</span>'+(attainment&&valid?'<span class="event-detail-metric-tick" aria-hidden="true" style="left:'+(10000/max)+'%">100%</span>':'')+'<span>'+esc(endpoint)+'</span></div>'+(reference?'<span class="event-detail-metric-reference-label">'+esc(uiText(reference))+'</span>':'')+(!valid?'<span class="event-detail-metric-reference-label" data-ui-text="Graph unavailable">Graph unavailable</span>':'')+'<span class="sr-only">'+esc(uiText(label))+'</span></div>';
}
function eventIntelligencePanel(e){
 const m=eventAnalytics(e),references=eventDetailGraphReferences(e);
 const note=key=>{
  if(key==='questCompletion'&&m.invalidQuestRows>0)return uiMessage('Valid quest records · {count} excluded',{count:fmt(m.invalidQuestRows)});
  if(['requirementRate','activeShare','averagePoints','requirementAttainment'].includes(key)&&m.invalidPointEntries>0)return uiText(eventProfileMetrics[key][2])+' · '+uiMessage('{count} invalid point records excluded',{count:fmt(m.invalidPointEntries)});
  return uiText(eventProfileMetrics[key][2]);
 };
 const groups=eventProfileGroups.map(([tone,title,keys])=>'<section class="event-profile-metric-group '+eventMetricClass(keys[0])+'"><h3 class="semantic-heading">'+signalMetricIcon(tone==='reliability'?'target':'bars')+esc(uiText(title))+'</h3><div class="event-profile-metrics">'+keys.map(key=>'<div><span class="kpi-label">'+esc(uiText(eventProfileMetrics[key][0]))+'</span><strong>'+eventProfileValue(m[key],key)+'</strong>'+eventDetailMetricBar(m,key,references)+'<span class="kpi-note">'+esc(note(key))+'</span></div>').join('')+'</div></section>').join('');
 return '<section class="card profile-period-overview event-profile-overview" aria-labelledby="eventDetailPerformanceHeading"><div class="profile-period-header"><div><h2 id="eventDetailPerformanceHeading" class="semantic-heading">'+signalMetricIcon('gauge')+esc(uiText('Performance overview'))+'</h2><span class="muted" data-ui-text="Recorded account-level metrics · no normalized player scores">Recorded account-level metrics · no normalized player scores</span></div></div><div class="event-profile-groups">'+groups+'</div></section>';
}
function eventDetailDiagnostics(e){
 const m=eventAnalytics(e),number=v=>Number.isFinite(v)?fmt(v):'—';
 const metric=(label,value,detail)=>'<div class="event-intelligence-metric"><span class="kpi-label">'+esc(uiText(label))+'</span><strong>'+esc(value)+'</strong><span class="muted">'+esc(uiText(detail))+'</span></div>';
 const quality='<details class="card event-intelligence-quality"><summary id="eventQualitySummary" class="disclosure-row"><h2 class="disclosure-heading">'+signalMetricIcon('database','disclosure-icon')+'<span class="disclosure-copy"><span class="disclosure-title" data-ui-text="Data quality and methodology">Data quality and methodology</span><span class="disclosure-meta" data-ui-text="Recorded totals and invalid rows">Recorded totals and invalid rows</span></span><svg class="disclosure-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></h2></summary><p class="muted" data-ui-text="Recorded entries are account rows, not a membership roster. Active scoring share is not membership participation. Requirement met counts entries meeting the minimum; requirement attainment measures average points relative to that minimum and can exceed 100%. No composite event score is calculated. Invalid records are excluded only from the affected metric.">Recorded entries are account rows, not a membership roster. Active scoring share is not membership participation. Requirement met counts entries meeting the minimum; requirement attainment measures average points relative to that minimum and can exceed 100%. No composite event score is calculated. Invalid records are excluded only from the affected metric.</p><div class="event-intelligence-metrics">'+metric('Reported points',number(m.reportedPoints),'Source metadata')+metric('Reconstructed points',number(m.recordedPoints),'Sum of valid point entries')+metric('Difference',number(m.pointsDiscrepancy),'Reported minus reconstructed')+metric('Invalid point / quest rows',number(m.invalidPointEntries)+' / '+number(m.invalidQuestRows),'Separate validation populations')+metric('Recorded entries',number(m.recordedEntries),'Original account rows')+metric('Valid quest rows',number(m.validQuestRows),uiMessage('{count} excluded rows',{count:number(m.invalidQuestRows)}))+'</div></details>';
 return quality;
}

function eventView(id){
 const e=eventById(id); if(!e){eventsView();return}
 nav("events");
 const m=eventAnalytics(e),number=v=>Number.isFinite(v)?fmt(v):'—';
 const outcome=[['Alliance points',number(m.reportedPoints),'Reported total'],['Alliance rank',e.allianceRank??'—','Alliance placement'],['Levels completed',e.level??'—','Event reward level'],['Minimum requirement',number(m.minimum),'Points per entry']];
 app.innerHTML=`<section class="detail-head back-first">${detailBackButton('events')}<div><div class="eyebrow" data-ui-text="Event detail">Event detail</div><div class="compare-detail-title"><h1>${esc(uiEventName(e.name))}</h1><div class="detail-title-actions">${compareEntryLink('events',e.id)}${pageShareAction()}</div></div><p class="sub">${esc(formatEventDateRange(e.start,e.end))}</p></div></section>
 ${inPageNavigation([['eventRecordedHeading','Recorded results'],['eventDetailPerformanceHeading','Performance overview'],['eventAdditionalAnalysis','Additional analysis'],['eventResultsHeading','Player results'],['eventQualitySummary','Data quality']])}
 <section class="profile-recorded-overview" aria-labelledby="eventRecordedHeading"><div class="section-heading dashboard-overview-heading"><h2 id="eventRecordedHeading" class="semantic-heading">${signalMetricIcon("results")}${esc(uiText('Recorded results'))}</h2><div class="event-reward"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8H8.5a2.5 2.5 0 1 1 2.2-3.7L12 8Zm0 0h3.5a2.5 2.5 0 1 0-2.2-3.7L12 8Z"/></svg><span class="event-reward-copy"><span class="muted" data-ui-text="Reward">Reward</span><strong>${esc(uiText(e.reward??'—'))}</strong></span></div></div><div class="card dashboard-overview-strip profile-recorded-strip">${outcome.map(([l,val,n])=>recordedKpi(l,val,n)).join('')}</div></section>
 ${eventIntelligencePanel(e)}
 <div class="event-detail-diagnostics-stack"><details class="card event-detail-diagnostics"><summary id="eventAdditionalAnalysis" class="disclosure-row"><h2 class="disclosure-heading">${signalMetricIcon("distribution","disclosure-icon")}<span class="disclosure-copy"><span class="disclosure-title" data-ui-text="Additional event analysis">Additional event analysis</span><span class="disclosure-meta" data-ui-text="Contribution profile and requirement attainment distribution">Contribution profile and requirement attainment distribution</span></span><svg class="disclosure-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></h2></summary><div id="eventDetailDistribution" class="event-detail-distribution" data-event-id="${esc(String(e.id))}">${eventDistributionOverview([{event:e,metrics:m}],true)}</div></details></div>
  ${eventResultsTable(e)}
 <div class="event-detail-diagnostics-stack">${eventDetailDiagnostics(e)}</div>`;
 initializeEventResults();
}

// Event listings retain independent state for each canonical event.
const eventResultsStates=new Map();
const eventResultsPageSize=25;
function eventResultsState(){
 const key=location.hash;
 if(!eventResultsStates.has(key))eventResultsStates.set(key,{query:'',mode:'all',page:0,sort:{col:0,type:'number',dir:'asc'}});
 return eventResultsStates.get(key);
}
// Keep the full sorted data only for the current event; DOM contains the selected page.
let eventResultsModel=null;
function eventResultRow({r,p,below,names}){
  const note=p&&p.currentName!==r.name?' <span class="current-name-note">now: '+esc(p.currentName)+'</span>':'';
  const status=uiText(below?'Below requirement':'Requirement met');
  const mark='<span class="event-requirement-indicator '+(below?'unmet':'met')+'" role="img" aria-label="'+status+'" title="'+status+'"><svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">'+(below?'<path d="m4 4 8 8m0-8-8 8"/>':'<path d="m3 8 3 3 7-7"/>')+'</svg></span>';
  const points='<span class="event-points-value">'+mark+fmt(r.points)+'</span>';
  return '<tr class="clickable '+(below?'below-requirement':'met-requirement')+'" data-below-requirement="'+below+'" data-search-names="'+esc(names)+'" onclick="location.hash=\'player/'+encodeURIComponent(assessmentPublicId(r.playerId))+'\'"><td class="rank" data-value="'+esc(r.rank)+'">'+rankValue(r.rank)+'</td><td data-value="'+esc(r.name)+'"><button class="player-link">'+esc(r.name)+'</button>'+note+'</td><td class="num" data-value="'+esc(r.points)+'">'+points+'<span class="mobile-listing-meta mobile-requirement-status '+(below?'negative':'positive')+'">'+status+'</span></td><td class="num" data-value="'+esc(r.started)+'">'+esc(r.started)+'</td><td class="num" data-value="'+esc(r.completed)+'">'+esc(r.completed)+'</td><td class="num" data-value="'+esc(r.ppq)+'">'+avg(r.ppq)+'</td></tr>';

}
function eventResultsTable(e){
 const state=eventResultsState(),rows=e.rows.slice().sort((a,b)=>a.rank-b.rank);
 const byId=new Map(D.players.map(p=>[p.id,p]));
 // Rebuild rank-ordered data on each route entry, matching the prior DOM sort lifecycle.
 eventResultsModel={rows:rows.map(r=>{
  const p=byId.get(r.playerId);
  return {r,p,below:Number(r.points)<Number(e.minimumPoints),names:[r.name,p?.currentName,...(p?.names||[])].filter(Boolean).join('\n').toLowerCase()};
 })};
 const met=rows.filter(r=>Number(r.points)>=Number(e.minimumPoints)).length;
 const belowCount=rows.filter(r=>Number(r.points)<Number(e.minimumPoints)).length;
 const filter='<div class="watchlist-filters" role="group" aria-label="Filter event results" data-ui-label="Filter event results">'+[['all','All players'],['below','Below requirement']].map(([key,label])=>'<button type="button" class="watchlist-filter'+(state.mode===key?' active':'')+'" data-requirement-period="'+key+'" aria-pressed="'+(state.mode===key)+'" onclick="setRequirementFilter(\''+key+'\')">'+esc(uiText(label))+'</button>').join('')+'</div>';
 const headers=[['Rank','number'],['Player','text'],['Points','number'],['Quests started','number'],['Quests completed','number'],['Points per quest','number']];

 const legend='<span><span class="event-requirement-indicator met" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="m3 8 3 3 7-7"/></svg></span> Requirement met</span><span><span class="event-requirement-indicator unmet" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="m4 4 8 8m0-8-8 8"/></svg></span> Below requirement</span>';
 return '<section class="card table-card event-results-listing event-player-results" aria-labelledby="eventResultsHeading"><div class="table-head event-results-head"><div><h2 id="eventResultsHeading" class="semantic-heading">'+signalMetricIcon('users')+esc(uiText('Player results'))+'</h2><span class="muted">'+esc(uiMessage('{count} players',{count:uiNumber(rows.length)}))+' · '+esc(uiMessage('{count} met requirement',{count:uiNumber(met)}))+' · '+esc(uiMessage('{count} below requirement',{count:uiNumber(belowCount)}))+'</span></div>'+filter+'</div><div class="listing-toolbar"><div class="listing-search">'+signalMetricIcon('search')+'<input id="eventPlayerSearch" type="search" aria-label="Search event players" data-ui-label="Search event players" placeholder="Search players…" data-ui-placeholder="Search players…" data-ui-placeholder="Search players…" value="'+esc(state.query)+'" oninput="setEventResultsQuery(this.value)"></div><button type="button" class="watchlist-filter listing-reset" id="eventResultsReset" onclick="resetEventResults()" data-ui-text="Clear filters">Clear filters</button><span id="eventResultsCount" class="muted listing-count" aria-live="polite"></span></div><div class="requirement-legend">'+legend+'</div>'+ mobileListingStart('results','event-results-scroll','Scrollable event player results') +'<table id="eventPlayersTable" data-requirement-filter="'+state.mode+'"><thead><tr>'+headers.map(([label,type],i)=>sortHead(label,'eventPlayersTable',i,type)).join('')+'</tr></thead><tbody></tbody></table></div><div id="eventResultsEmpty" class="empty" hidden data-ui-text="No matching players. Try a different name or clear the filters.">No matching players. Try a different name or clear the filters.</div><div class="listing-footer"><span class="muted" id="eventResultsPageInfo"></span><div class="pagination" id="eventResultsPagination" role="navigation" aria-label="Event results pages" data-ui-label="Event results pages"></div></div></section>';
}
function sortEventResults(col,type,options={}){
 const table=document.getElementById('eventPlayersTable');
 if(!table||!eventResultsModel)return;
 const state=eventResultsState(),direction=options.direction||((table.dataset.sortCol===String(col)&&table.dataset.sortDir==='asc')?'desc':'asc');
 const value=({r})=>sortValue(String([r.rank,r.name,r.points,r.started,r.completed,r.ppq][col]),type);
 // Stable sort preserves the prior complete ordering for ties, including off-page rows.
 eventResultsModel.rows.sort((a,b)=>{
  const av=value(a),bv=value(b);
  return av<bv?(direction==='asc'?-1:1):av>bv?(direction==='asc'?1:-1):0;
 });
 state.sort={col,type,dir:direction};
 if(!options.preservePage)state.page=0;
 table.dataset.sortCol=col;table.dataset.sortDir=direction;
 refreshEventResults();
}
function initializeEventResults(){
 const state=eventResultsState();
 sortEventResults(state.sort.col,state.sort.type,{direction:state.sort.dir,preservePage:true});
}
function refreshEventResults(){
 const table=document.getElementById('eventPlayersTable');
 if(!table)return;
 const state=eventResultsState(),query=state.query.trim().toLowerCase();
 if(!eventResultsModel)return;
 const rows=eventResultsModel.rows;
 const matches=rows.filter(row=>(state.mode==='all'||row.below)&&(!query||row.names.includes(query)));
 const pages=Math.max(1,Math.ceil(matches.length/eventResultsPageSize));
 state.page=Math.max(0,Math.min(state.page,pages-1));
 const start=state.page*eventResultsPageSize;
 table.tBodies[0].innerHTML=matches.slice(start,start+eventResultsPageSize).map(eventResultRow).join('');
 table.dataset.requirementFilter=state.mode;
 updateTableSortHeaders(table,state.sort.col,state.sort.dir);
 document.querySelectorAll('[data-requirement-period]').forEach(button=>{
  const selected=button.dataset.requirementPeriod===state.mode;
  button.classList.toggle('active',selected);button.setAttribute('aria-pressed',String(selected));
 });
 document.getElementById('eventResultsCount').textContent=uiMessage('{count} of {total} matching results',{count:uiNumber(matches.length),total:uiNumber(rows.length)});
 document.getElementById('eventResultsEmpty').hidden=matches.length!==0;
 document.getElementById('eventResultsReset').disabled=!query&&state.mode==='all';
 document.getElementById('eventResultsPageInfo').textContent=matches.length?uiMessage('Showing {first}–{last} of {total}',{first:uiNumber(start+1),last:uiNumber(Math.min(start+eventResultsPageSize,matches.length)),total:uiNumber(matches.length)}):uiText('No results');
 const pagination=document.getElementById('eventResultsPagination');
 pagination.innerHTML=listingPagination(state.page,pages,'setEventResultsPage');
}
function setEventResultsPage(page){
 const state=eventResultsState();state.page=page;refreshEventResults();
 document.querySelector('#eventResultsPagination [aria-current="page"]')?.focus({preventScroll:true});
}
function setEventResultsQuery(query){
 const state=eventResultsState();state.query=query;state.page=0;refreshEventResults();
}
function resetEventResults(){
 const state=eventResultsState();state.query='';state.mode='all';state.page=0;
 const input=document.getElementById('eventPlayerSearch');if(input)input.value='';
 refreshEventResults();input?.focus({preventScroll:true});
}
function setRequirementFilter(mode){
 if(!document.getElementById('eventPlayersTable')||!['all','below'].includes(mode))return;
 const state=eventResultsState();state.mode=mode;state.page=0;refreshEventResults();
}
