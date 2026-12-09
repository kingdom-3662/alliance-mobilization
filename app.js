
const D = window.ALLIANCE_DATA;
const app = document.getElementById("app");
const fmt = n => new Intl.NumberFormat("en-US").format(Math.round(n || 0));
const avg = n => Number(n || 0).toLocaleString("en-US",{maximumFractionDigits:1});
const esc = s => String(s).replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
function sortValue(text,type){
  const t=String(text ?? "").trim();
  if(type === "number") { const n=parseFloat(t.replace(/[^0-9.\-]/g,"")); return Number.isNaN(n) ? -Infinity : n; }
  return t.toLocaleLowerCase();
}
function sortTable(tableId,col,type){
  if(tableId==='dashboardTopTable'){sortDashboardTop(col);return;}
  const table=document.getElementById(tableId); if(!table) return;
  const tbody=table.tBodies[0]; if(!tbody) return;
  const rows=Array.from(tbody.rows);
  const current=table.dataset.sortCol;
  const direction=(current===String(col) && table.dataset.sortDir==="asc") ? "desc" : "asc";
  rows.sort((a,b)=>{
    // Unrated requirement scores are missing data, not low scores.
    // Always place them after rated values in either sort direction.
    const aMissing=a.cells[col]?.dataset.sortMissing==='true';
    const bMissing=b.cells[col]?.dataset.sortMissing==='true';
    if(aMissing!==bMissing)return aMissing?1:-1;
    const av=sortValue(a.cells[col]?.dataset.value ?? a.cells[col]?.textContent,type);
    const bv=sortValue(b.cells[col]?.dataset.value ?? b.cells[col]?.textContent,type);
    if(av<bv) return direction==="asc"?-1:1;
    if(av>bv) return direction==="asc"?1:-1;
    return 0;
  });
  rows.forEach(r=>tbody.appendChild(r));
  table.dataset.sortCol=col; table.dataset.sortDir=direction;
  table.querySelectorAll("th.sortable").forEach(th=>th.classList.remove("sort-asc","sort-desc"));
  const active=table.querySelector(`th.sortable[data-col="${col}"]`);
  if(active) active.classList.add(direction==="asc"?"sort-asc":"sort-desc");
}
function sortHead(label,table,col,type="text"){
 const alignRight=(table==="dashboardTopTable" && col===5) || (table==="playersTable" && col===(playersPeriod==="recent"?4:8)) || (type==="number" && label!=="#" && !(label==="Rank" && table==="eventPlayersTable") && !(label==="Event" && table==="playerEventsTable"));
 const sortIcon='<span class="sort-icon" aria-hidden="true">↕</span>';
 return `<th class="sortable${(table==="playerEventsTable"&&col===0)||(table==="dashboardTopTable"&&col===2)?' sort-desc':''}${alignRight?' num':''}" data-table="${table}" data-col="${col}" data-type="${type}"><button type="button">${label}${sortIcon}</button></th>`;
}


// Placement colors are opt-in, reserved for the player profile event history.
function rankPill(r){return `<span class="rank-pill">${esc(r)}</span>`}

/* Average percentage of each eligible event's minimum requirement reached.
   Every included event has equal weight; a zero-point participation is 0%.
   Excluded scoring-exception rows are already absent from player.events.
   A missing/non-positive requirement is not a meaningful denominator.
   At least 3 eligible participations are needed before assigning a score. */
const requirementScoreMinEvents=3;
const requirementMinimumById=new Map(D.events.map(e=>[String(e.id),Number(e.minimumPoints)]));
const requirementMinimumByName=new Map(D.events.map(e=>[String(e.name),Number(e.minimumPoints)]));
/* Classification measures absolute expectations first, relative excellence second. */
const classificationRules={minimumReliability:80,minimumAttainment:100,minimumMetRate:200/3,eliteReliability:95,eliteContribution:90,eliteMetRate:90,strongReliability:90,strongContribution:75,strongMetRate:80,severeReliability:60,severeAttainment:60,severeMetRate:100/3};
const classificationMethod='Reliable: Reliability ≥80, average requirement attainment ≥100%, and minimum met in at least two-thirds of eligible results. Strong additionally requires Reliability ≥90, Contribution ≥75 and requirements met ≥80%; Elite requires ≥95, ≥90 and ≥90%, respectively. Below Reliable: Underperformer if Reliability <60, average attainment <60%, or requirements met <one-third; otherwise Inconsistent. Relative contribution alone never causes a below-expectations classification. All six DNA metrics required.';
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
function playerRequirementScore(p){
 const profile=historicalProfileFor(p);
 const category=classifyPerformance(profile,profile.count>=profileMinimumEvents);
 return {percent:profile.count>=profileMinimumEvents?profile.attainment:null,count:profile.count,category,label:performanceLabels[category],dna:profile.dnaScore};
}
const requirementPercentLabel=score=>score.percent===null?'Not rated':score.percent.toLocaleString('en-US',{maximumFractionDigits:1})+'%';
function requirementScoreBadge(score){
 const explanation=score.percent===null
  ?`Insufficient data — ${score.count} of ${requirementScoreMinEvents} eligible events`
  :score.label;
 return `<span class="requirement-score requirement-score-${score.category}" title="${esc(explanation)}" aria-label="${esc(explanation)}">${esc(requirementPercentLabel(score))}</span>`;
}
let playerSort={col:7,dir:'desc'};
let playersPeriod='all';
let playersCategoryFilter='all';
let playerRecentSort={col:3,dir:'desc'};
const currentPlayersSort=()=>playersPeriod==='recent'?playerRecentSort:playerSort;
function sortedPlayers(query=''){
 const q=query.trim().toLowerCase();
 // Assign stable global ranks from the default requirement-based order before filtering or pagination.
 const ranked=D.players.map((p,i)=>({...p,sourcePosition:i+1,requirementScore:playerRequirementScore(p)}))
  .sort((a,b)=>{
   const av=a.requirementScore.percent,bv=b.requirementScore.percent;
   if((av===null)!==(bv===null))return av===null?1:-1;
   return (bv-av)||a.currentName.localeCompare(b.currentName)||a.sourcePosition-b.sourcePosition;
  })
  .map((p,i)=>({...p,originalPosition:i+1}));
 const list=ranked.filter(p=>(!q||p.currentName.toLowerCase().includes(q)||p.names.some(n=>n.toLowerCase().includes(q)))
  &&(playersCategoryFilter==='all'||p.requirementScore.category===playersCategoryFilter));
 const get=[p=>p.originalPosition,p=>p.currentName.toLowerCase(),p=>Number(p.totalPoints),p=>Number(p.eventsParticipated),p=>Number(p.averagePoints),p=>Number(p.averagePPQ),p=>p.bestRank==null?Infinity:Number(p.bestRank),p=>p.requirementScore.percent,p=>p.requirementScore.category==='unavailable'?null:p.requirementScore.label.toLocaleLowerCase()][playerSort.col];
 return list.sort((a,b)=>{
  const av=get(a),bv=get(b);
  if(playerSort.col===7||playerSort.col===8){
   // No score is neither 0% nor a poor performance: put unrated last.
   if((av===null)!==(bv===null))return av===null?1:-1;
  }
  return ((av<bv?-1:av>bv?1:0)*(playerSort.dir==='asc'?1:-1))||a.originalPosition-b.originalPosition;
 });
}
function playerTableRow(p){const score=playerRequirementScore(p);return `<tr class="clickable performance-row-${score.category}" onclick="location.hash='player/${encodeURIComponent(p.id)}'"><td data-value="${p.originalPosition}">${rankPill(p.originalPosition)}</td><td><button class="player-link">${esc(p.currentName)}</button></td><td class="num">${fmt(p.totalPoints)}</td><td class="num">${p.eventsParticipated}</td><td class="num">${fmt(p.averagePoints)}</td><td class="num">${avg(p.averagePPQ)}</td><td class="num">${p.bestRank??'—'}</td><td class="num" data-value="${score.percent??''}" data-sort-missing="${score.percent===null}">${score.percent===null?'—':esc(requirementPercentLabel(score))}</td><td class="num" data-sort-missing="${score.category==='unavailable'}"><span class="watchlist-status ${score.category}">${classificationLabel(score.category)}</span></td></tr>`;}
function playerPagination(page,pages){return Array.from({length:pages},(_,i)=>`<button class="${i===page?'active':''}" onclick="sessionStorage.setItem('playerPage',${i});filterPlayersLive(document.getElementById('playerFilter').value)">${i+1}</button>`).join('')}
function updatePlayerSortHeaders(){const sort=currentPlayersSort();document.querySelectorAll('#playersTable th.sortable').forEach(th=>{th.classList.remove('sort-asc','sort-desc');if(Number(th.dataset.col)===sort.col)th.classList.add(sort.dir==='asc'?'sort-asc':'sort-desc')})}
function sortPlayers(col){const sort=currentPlayersSort();sort.dir=sort.col===col&&sort.dir==='asc'?'desc':'asc';sort.col=col;sessionStorage.setItem('playerPage','0');filterPlayersLive(document.getElementById('playerFilter')?.value||'')}

function nav(view){ document.querySelectorAll(".nav-btn").forEach(b=>b.classList.toggle("active",b.dataset.view===view)); }
function playerById(id){return D.players.find(p=>p.id===decodeURIComponent(id));}
function eventById(id){return D.events.find(e=>e.id===id);}
function playerRows(p){const order=new Map(D.events.map((e,i)=>[e.name,i]));return p.events.slice().sort((a,b)=>(order.get(b.event)??-1)-(order.get(a.event)??-1)).map(x=>`<tr><td data-value="${order.get(x.event)??-1}">${esc(x.event)}</td><td class="num" data-value="${x.rank}">${rankPill(x.rank)}</td><td class="num">${fmt(x.points)}</td><td class="num">${x.started}</td><td class="num">${x.completed}</td><td class="num">${avg(x.ppq)}</td></tr>`).join("")}

/* One delegated tooltip layer works across views replaced by app.innerHTML.
   Native textContent prevents event/player names from becoming HTML. */
const chartTip=document.createElement('div');
chartTip.className='chart-hover-tooltip';
chartTip.setAttribute('role','status');
chartTip.setAttribute('aria-live','off');
chartTip.hidden=true;
const tipTitle=document.createElement('div'),tipValue=document.createElement('strong'),tipDetail=document.createElement('small');
tipTitle.className='chart-tip-title';tipValue.className='chart-tip-value';tipDetail.className='chart-tip-detail';
chartTip.append(tipTitle,tipValue,tipDetail);
document.body.appendChild(chartTip);
let chartTipTarget=null,chartTouchTarget=null,lastChartTouch=0;
document.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')lastChartTouch=Date.now()});
function hideChartTooltip(){
 chartTip.hidden=true;
 chartTipTarget?.classList.remove('is-chart-hovered');
 chartTipTarget=null;
}
function showChartTooltip(target){
 if(!target||!target.isConnected)return;
 if(chartTipTarget!==target){
  chartTipTarget?.classList.remove('is-chart-hovered');
  chartTipTarget=target;target.classList.add('is-chart-hovered');
 }
 tipTitle.textContent=target.dataset.tipTitle||'';
 tipValue.textContent=target.dataset.tipValue||'';
 tipDetail.textContent=target.dataset.tipDetail||'';
 tipDetail.hidden=!tipDetail.textContent;
 chartTip.hidden=false;
 placeChartTooltip(target);
}
function placeChartTooltip(target){
 if(chartTip.hidden||!target?.isConnected)return;
 const r=target.getBoundingClientRect(),t=chartTip.getBoundingClientRect();
 const preferredX=r.left+r.width/2-t.width/2;
 const x=Math.max(8,Math.min(window.innerWidth-t.width-8,preferredX));
 const y=r.top-t.height-11>=8?r.top-t.height-11:Math.min(window.innerHeight-t.height-8,r.bottom+11);
 chartTip.style.left=Math.round(x)+'px';
 chartTip.style.top=Math.round(Math.max(8,y))+'px';
}
document.addEventListener('pointerover',e=>{
 if(e.pointerType==='touch')return;
 const target=e.target.closest?.('[data-chart-tip]');
 if(target)showChartTooltip(target);
});
document.addEventListener('pointerout',e=>{
 if(e.pointerType==='touch'||!chartTipTarget)return;
 if(chartTipTarget.contains(e.relatedTarget))return;
 const next=e.relatedTarget?.closest?.('[data-chart-tip]');
 if(next){showChartTooltip(next);return}
 if(document.activeElement!==chartTipTarget)hideChartTooltip();
});
document.addEventListener('focusin',e=>{const t=e.target.closest?.('[data-chart-tip]');if(t)showChartTooltip(t)});
document.addEventListener('focusout',e=>{
 if(chartTipTarget&&chartTipTarget.contains(e.target)&&!chartTipTarget.contains(e.relatedTarget))hideChartTooltip();
});
document.addEventListener('click',e=>{
 const target=e.target.closest?.('[data-chart-tip]');
 if(!target){chartTouchTarget=null;hideChartTooltip();return}
 // First tap previews a linked event; a second tap follows its original href.
 if(e.detail&&Date.now()-lastChartTouch<900){
  if(chartTouchTarget!==target){
   chartTouchTarget=target;showChartTooltip(target);
   if(target.closest('a[href]')){e.preventDefault();e.stopPropagation()}
  }else{chartTouchTarget=null;if(!target.closest('a[href]'))hideChartTooltip()}
 }else if(!target.closest('a[href]'))showChartTooltip(target);
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){chartTouchTarget=null;hideChartTooltip()}});
window.addEventListener('scroll',()=>hideChartTooltip(),{passive:true});
window.addEventListener('resize',()=>hideChartTooltip());
function shortEventLabel(name){
 return String(name||'').replace(/^([A-Za-z]{3})[A-Za-z]* (\d{4})$/,(_match,month,year)=>month+" '"+year.slice(2));
}
/* Tooltips preserve exact values and explain relative change, rather than
   presenting raw points or entries as misleading percentages. */
function chartPercentageChange(current,previous,unit='event'){
 if(previous===undefined||previous===null)return 'First recorded '+unit;
 const prev=Number(previous),now=Number(current);
 if(!Number.isFinite(prev)||!Number.isFinite(now)||prev===0)return 'Change unavailable (previous value: 0)';
 const delta=100*(now-prev)/Math.abs(prev);
 return 'vs previous '+unit+': '+(delta>0?'+':'')+delta.toFixed(1)+'%';
}
function chartTooltipAttributes(title,value,detail=''){
 const label=[title,value,detail].filter(Boolean).join(' · ');
 return `data-chart-tip data-tip-title="${esc(title)}" data-tip-value="${esc(value)}" data-tip-detail="${esc(detail)}" aria-label="${esc(label)}"`;
}
/* One marker renderer for every line and lollipop chart on every page.
   Regular point: r=3.5, latest: r=5.5, hover ring: r=13, final halo: r=9.
   All radii represent screen pixels, not scale-dependent SVG user units. */
const chartDotRadius=3.5,chartLatestDotRadius=5.5,chartHoverRingRadius=13;
const chartLastHaloRadius=9;
function chartMarkerSvg(x,y,latest,type){
 const classes={
  line:['unified-chart-point','chart-point-hit','chart-latest-halo'],
  player:['player-lollipop-dot','player-lollipop-hit','player-lollipop-halo'],
  requirement:['trend-lollipop-svg-dot','trend-lollipop-svg-hit','trend-lollipop-svg-halo']
 }[type];
 if(!classes)throw new Error('Unknown chart marker type: '+type);
 const [dot,hit,halo]=classes;
 const circle=(name,r)=>`<circle class="${name}" cx="${x}" cy="${y}" r="${r}" data-chart-px-radius="${r}"/>`;
 return (latest?circle('chart-marker-halo '+halo,chartLastHaloRadius):'')
  +circle('chart-marker-hit '+hit,chartHoverRingRadius)
  +circle('chart-marker-dot '+dot,latest?chartLatestDotRadius:chartDotRadius);
}
/* Normalize SVG circles to physical CSS pixels when any chart changes size.
   The fixed-size SVG in the HTML Requirements chart also uses this renderer. */
const svgChartObserver=typeof ResizeObserver!=='undefined'
 ?new ResizeObserver(entries=>entries.forEach(entry=>normalizeSvgChartMarkers(entry.target)))
 :null;
function normalizeSvgChartMarkers(svg){
 if(!svg?.isConnected||!svg.viewBox?.baseVal?.width)return;
 const bounds=svg.getBoundingClientRect();
 const scale=bounds.width/svg.viewBox.baseVal.width;
 if(!(scale>0))return;
 svg.querySelectorAll('circle[data-chart-px-radius]').forEach(circle=>{
  const radius=Number(circle.dataset.chartPxRadius);
  if(Number.isFinite(radius)&&radius>0)circle.setAttribute('r',String(radius/scale));
 });
}
function bindSvgChartMarkers(){
 svgChartObserver?.disconnect();
 app.querySelectorAll('svg[data-chart-pixel-markers]').forEach(svg=>{
  normalizeSvgChartMarkers(svg);
  svgChartObserver?.observe(svg);
 });
}
window.addEventListener('resize',()=>requestAnimationFrame(bindSvgChartMarkers));

/* Shared responsive line-chart renderer used throughout the site. */
function unifiedLineChart(values,options={}){
 if(!values.length)return '<div class="empty">No event data</div>';
 const nums=values.map(v=>Number(v)||0);
 const labels=options.labels||D.events.map(e=>e.name);
 const format=options.format||'number';
 const tone=['gold','purple','steel-blue','white'].includes(options.tone)?options.tone:'gold';
 const exact=v=>format==='decimal'?v.toFixed(1):fmt(v);
 const short=v=>format==='decimal'?v.toFixed(1):(Math.abs(v)>=1000?(v/1000).toFixed(Math.abs(v)>=100000?0:1)+'k':fmt(v));
 const minimum=Math.min(...nums),maximum=Math.max(...nums),spread=maximum-minimum||Math.max(1,Math.abs(maximum)*.1);
 const rawStep=spread/3.5;
 const power=Math.pow(10,Math.floor(Math.log10(rawStep)));
 const normalized=rawStep/power;
 const nice=normalized<=1?1:normalized<=2?2:normalized<=2.5?2.5:normalized<=5?5:10;
 const step=nice*power;
 const axisMin=Math.max(0,Math.floor((minimum-step*.25)/step)*step);
 const axisMax=Math.max(axisMin+step,Math.ceil((maximum+step*.25)/step)*step);
 const w=620,h=192,left=55,right=14,top=16,bottom=150;
 const x=i=>left+i*(w-left-right)/Math.max(1,nums.length-1);
 const y=v=>bottom-(v-axisMin)/(axisMax-axisMin)*(bottom-top);
 const pts=nums.map((v,i)=>`${x(i)},${y(v)}`).join(' ');
 const gradientId='unified-line-'+tone;
 const grid=Array.from({length:5},(_,i)=>{
  const value=axisMin+(axisMax-axisMin)*i/4,yy=y(value);
  return `<line class="unified-chart-grid" x1="${left}" x2="${w-right}" y1="${yy}" y2="${yy}"/>${i%2===0?`<text class="unified-chart-y" text-anchor="end" x="${left-9}" y="${yy+4}">${short(value)}</text>`:""}`;
 }).join('');
 // First / middle / last labels stay readable in compact cards.
 const labelPositions=[0,Math.floor((nums.length-1)/2),nums.length-1].filter((v,i,a)=>a.indexOf(v)===i);
 const xLabels=labelPositions.map(i=>`<text class="unified-chart-x" text-anchor="${i===0?'start':i===nums.length-1?'end':'middle'}" x="${x(i)}" y="${h-9}">${esc(shortEventLabel(labels[i]))}</text>`).join('');
 const marks=nums.map((v,i)=>{
  const detail=[chartPercentageChange(v,i?nums[i-1]:null),options.pointDetails?.[i]].filter(Boolean).join(' · ');
  const value=exact(v)+(options.unit?' '+options.unit:'');
  return `<g class="chart-tooltip-target" tabindex="0" focusable="true" role="img" ${chartTooltipAttributes(labels[i]||'Event',value,detail)}>
   ${chartMarkerSvg(x(i),y(v),i===nums.length-1,'line')}
  </g>`;
 }).join('');
 const lastX=x(nums.length-1),lastY=y(nums[nums.length-1]);
 return `<svg class="unified-line-chart tone-${tone}" data-chart-pixel-markers viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(options.label||'Recorded event trend')}; values: ${esc(nums.map(exact).join(', '))}">
 <defs><linearGradient id="${gradientId}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--chart-line-color)" stop-opacity=".22"/><stop offset="1" stop-color="var(--chart-line-color)" stop-opacity="0"/></linearGradient></defs>
 ${grid}
 <line class="unified-chart-x-axis" x1="${left}" x2="${w-right}" y1="${bottom}" y2="${bottom}"/>
 <polygon points="${left},${bottom} ${pts} ${lastX},${bottom}" fill="url(#${gradientId})"/>
 <polyline class="chart-series-line" points="${pts}" fill="none" stroke="var(--chart-line-color)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
 ${marks}
 ${xLabels}
 </svg>`;
}
function alliancePointsChange(){
 const values=D.events.map(e=>Number(e.alliancePoints)||0);
 const previous=values[values.length-2],last=values[values.length-1];
 return values.length>1&&previous>0?100*(last-previous)/previous:null;
}
// Equal-weighted average of the displayed event-level metrics; missing values are excluded.
function eventMetricMean(values){
 const valid=values.filter(value=>Number.isFinite(value));
 return valid.length?valid.reduce((sum,value)=>sum+value,0)/valid.length:null;
}
function allianceChart(showBadge=true,summary='latest',tone='white'){
 const values=D.events.map(e=>Number(e.alliancePoints)||0);
 if(!values.length)return '<div class="empty">No event data</div>';
 const latest=D.events[D.events.length-1];
 const last=values[values.length-1];
 const mean=eventMetricMean(values);
 const isAverage=summary==='average';
 return `<div class="chart-metric-head alliance-points-summary"><div class="chart-summary"><strong>${fmt(isAverage?Math.round(mean):last)}</strong><span class="muted">${isAverage?'Average alliance points per event':'alliance points · '+esc(latest.name)}</span></div>${showBadge?trendMetricBadge(alliancePointsChange()):''}</div>
 ${unifiedLineChart(values,{tone,unit:'points',label:'Alliance points by event'})}`;
}

/* Trends are derived from the deployed event and player data, never a separate data source. */
const trendEvents=()=>D.events.map((e,i)=>{
 const rows=e.rows||[],minimum=Number(e.minimumPoints)||0;
 const active=rows.filter(r=>Number(r.points)>0).length;
 const qualifying=minimum>0?rows.filter(r=>Number(r.points)>=minimum).length:0;
 const previous=D.events[i-1];
 const prevPoints=Number(previous?.alliancePoints)||0;
 return {event:e,index:i,active,qualifying,total:rows.length,
  requirementRate:minimum>0&&rows.length?100*qualifying/rows.length:null,
  points:Number(e.alliancePoints)||0,ppq:Number(e.averagePPQ)||0,
  pointsChange:i&&prevPoints?100*((Number(e.alliancePoints)||0)-prevPoints)/prevPoints:null,
  rank:Number.parseInt(e.allianceRank,10)};
});
function playerMomentum(p){
 // All included event results count, even when the player scored zero points.
 // Scoring-exception exclusions are already removed from p.events by the builder.
 const recorded=p.events||[];
 if(recorded.length<6)return null;
 const recent=recorded.slice(-3),prior=recorded.slice(-6,-3);
 const mean=(rows,key)=>rows.reduce((sum,e)=>sum+Number(e[key]||0),0)/rows.length;
 const before=mean(prior,'points'),now=mean(recent,'points');
 if(!before)return null;
 const pct=100*(now-before)/before;
 return {player:p,pct,prior:before,recent:now,
  priorRank:mean(prior,'rank'),recentRank:mean(recent,'rank'),
  priorPPQ:mean(prior,'ppq'),recentPPQ:mean(recent,'ppq'),
  label:pct>5?'Improving':pct< -5?'Declining':'Stable'};
}
function trendChange(pct,decimals=1,colorBySign=false){
 if(pct===null||pct===undefined||!Number.isFinite(pct))return '<span class="muted">—</span>';
 const sign=pct>0?'+':'';
 const state=colorBySign?(pct>0?'up':pct<0?'down':'flat'):(pct>5?'up':pct< -5?'down':'flat');
 return `<span class="trend-delta ${state}">${sign}${pct.toFixed(decimals)}%</span>`;
}
function trendMetricBadge(change,unit='%',decimals=1,showPrefix=true){
 const prefix=showPrefix?'<span class="trend-metric-prefix">last:</span> ':'';
 if(change===null||change===undefined||!Number.isFinite(change))return `<span class="trend-metric-badge neutral">${prefix}No comparison</span>`;
 const rounded=Number(change.toFixed(decimals)),sign=rounded>0?'+':'',status=rounded>0?'positive':rounded<0?'negative':'neutral';
 return `<span class="trend-metric-badge ${status}">${prefix}${sign}${rounded.toFixed(decimals)}${unit}</span>`;
}
function trendLine(values,caption,format='number',tone='gold'){
 const details=caption==='Active scoring entries'?trendEvents().map(st=>st.total?`${(100*st.active/st.total).toFixed(1)}% of ${fmt(st.total)} recorded entries`:'No recorded entries'):undefined;
 return unifiedLineChart(values,{format,tone,label:caption,unit:format==='decimal'?'points per quest':'entries',pointDetails:details});
}
/* Recent player performance uses the latest three alliance-wide events, not the last
   three events of each individual player. Older events cannot fill gaps. */
const recentPerformanceMinEvents=requirementScoreMinEvents;
const recentPerformanceEventWindow=D.events.slice(-recentPerformanceMinEvents);
const performanceLabels={elite:'Elite Performer',strong:'Strong Performer',reliable:'Reliable Performer',developing:'Inconsistent Performer',underperformer:'Underperformer',unavailable:'Not rated'};
const performanceCategories=Object.keys(performanceLabels);
const performanceShortLabels={elite:'Elite',strong:'Strong',reliable:'Reliable',developing:'Inconsistent',underperformer:'Underperformer',unavailable:'Not rated'};

// One monochrome, scalable icon family for the five classification levels.
function classificationIcon(category){
 const level={elite:5,strong:4,reliable:3,developing:2,underperformer:1}[category]||0;
 const shield='<path d="M5 5H37V28Q37 34 21 42Q5 34 5 28Z"'+(level?'':' stroke-dasharray="3 3"')+'/>';
 const marks=level?Array.from({length:level},(_,i)=>'<path d="M13 '+(30-i*5)+'L21 '+(25-i*5)+'L29 '+(30-i*5)+'"/>').join(''):'<path d="M15 22H27"/>';
 return '<svg class="classification-icon" viewBox="0 0 42 46" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+shield+marks+'</svg>';
}
function classificationLabel(category,short=false){
 return '<span class="classification-label">'+classificationIcon(category)+'<span>'+esc((short?performanceShortLabels:performanceLabels)[category])+'</span></span>';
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
let recentClassificationCache=null;
function recentPlayerPerformance(player){
 if(!recentClassificationCache){
  const benchmarks=profileEventBenchmarks(D);
  recentClassificationCache=new Map(D.players.map(p=>{
   const recent=playerEventRequirementResults(p,recentPerformanceEventWindow);
   const h=historicalProfileMetrics(p,{events:recentPerformanceEventWindow},benchmarks,{fixedWindow:true});
   const axes=profileAxes.map(a=>({...a,value:h.raw[a.key],score:profileMetricScore(a,h.comparable[a.key]),evidence:h.evidence[a.key]}));
   const score=group=>signalMean(axes.filter(a=>a.group===group).map(a=>a.score));
   const profile={...h,reliabilityScore:score('reliability'),contributionScore:score('contribution')};
   const eligible=historicalProfileFor(p).count>=profileMinimumEvents&&h.count>=2;
   const category=classifyPerformance(profile,eligible);
   return [String(p.id),h.count?{player:p,percent:h.attainment,category,count:h.count,recent,profile:{...profile,axes:axes.map(a=>({...a,score:eligible?a.score:null})),dnaScore:eligible?signalMean(axes.map(a=>a.score)):null,reliabilityScore:eligible?profile.reliabilityScore:null,contributionScore:eligible?profile.contributionScore:null,period:'recent',minimumEvents:2,eligible},reliabilityScore:eligible?profile.reliabilityScore:null,contributionScore:eligible?profile.contributionScore:null,dna:eligible?signalMean(axes.map(a=>a.score)):null}:null];
  }));
 }
 return recentClassificationCache.get(String(player.id))||null;
}
function recentPerformancePlayers(){
 const group=Object.fromEntries(performanceCategories.map((k,i)=>[k,i]));
 return D.players.map(recentPlayerPerformance).filter(Boolean).sort((a,b)=>
  group[a.category]-group[b.category]
  ||(a.percent===null?b.count-a.count:b.percent-a.percent)
  ||a.player.currentName.localeCompare(b.player.currentName)
 );
}

const transitionRanks={underperformer:0,developing:1,reliable:2,strong:3,elite:4};
const transitionLabels={up:'Improved',same:'Unchanged',down:'Declined',unavailable:'Not comparable'};
function classificationTransition(player){
 const historical=playerRequirementScore(player),recent=recentPlayerPerformance(player);
 const from=historical.category,to=recent?.category||'unavailable';
 const delta=Number.isFinite(transitionRanks[from])&&Number.isFinite(transitionRanks[to])?transitionRanks[to]-transitionRanks[from]:null;
 return {player,historical,recent,from,to,direction:delta===null?'unavailable':delta>0?'up':delta<0?'down':'same'};
}
function transitionBadge(category,short=false){
 return '<span class="watchlist-status '+category+'">'+classificationLabel(category,short)+'</span>';
}
function transitionPair(t,short=false){
 return '<span class="classification-pair">'+transitionBadge(t.from,short)+'<span class="classification-direction '+t.direction+'" aria-label="'+transitionLabels[t.direction]+'" title="'+transitionLabels[t.direction]+'">'+(t.direction==='up'?'↑':t.direction==='down'?'↓':t.direction==='same'?'=':'—')+'</span>'+transitionBadge(t.to,short)+'</span>';
}
function profilePeriodClassification(player,period){
 const t=classificationTransition(player),recent=period==='recent',category=recent?t.to:t.from,score=recent?t.recent:t.historical;
 const title=recent?'Last 3 events':'All-time';
 return '<button type="button" class="profile-classification-title requirement-score-'+category+'" '+chartTooltipAttributes(title+' classification',performanceLabels[category],classificationMethod+' · Average requirement attainment: '+(Number.isFinite(score?.percent)?performancePercent(score.percent):'Unavailable')+' · '+(score?.count||0)+' eligible results.')+'>'+classificationLabel(category)+'<svg class="profile-classification-info" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h.01"/></svg></button>';
}
let transitionFilter='all',transitionQuery='';
function transitionEntries(){return D.players.filter(p=>recentPlayerPerformance(p)!==null).map(classificationTransition)}
function transitionMatches(t,filter){return filter==='all'||filter===t.direction||filter===t.from+':'+t.to}
function transitionListing(entries){
 const q=transitionQuery.trim().toLowerCase();
 const rows=entries.filter(t=>transitionMatches(t,transitionFilter)&&(!q||[t.player.currentName,...(t.player.names||[])].some(n=>n.toLowerCase().includes(q))));
 return '<div class="muted transition-count">'+rows.length+' of '+entries.length+' governors</div><div class="table-scroll"><table><thead><tr><th>Governor</th><th>All-time → Last 3 events</th><th>Direction</th></tr></thead><tbody>'+rows.map(t=>'<tr class="clickable" onclick="location.hash=\'player/'+encodeURIComponent(t.player.id)+'\'"><td><button class="player-link">'+esc(t.player.currentName)+'</button></td><td>'+transitionPair(t,true)+'</td><td class="classification-direction '+t.direction+'">'+transitionLabels[t.direction]+'</td></tr>').join('')+(rows.length?'':'<tr><td colspan="3" class="muted">No matching governors.</td></tr>')+'</tbody></table></div>';
}
function classificationTransitionsSection(){
 const entries=transitionEntries(),cats=performanceCategories.filter(k=>k!=='unavailable');
 const short=performanceShortLabels;
 const counts=Object.fromEntries(Object.keys(transitionLabels).map(k=>[k,entries.filter(t=>t.direction===k).length]));
 const button=(key,label,count,cls)=>'<button type="button" class="transition-filter '+cls+(transitionFilter===key?' active':'')+'" data-transition-filter="'+key+'" aria-pressed="'+(transitionFilter===key)+'" onclick="setTransitionFilter(\''+key+'\')"><span>'+label+'</span><strong>'+count+'</strong></button>';
 const cells=cats.map(from=>'<div class="transition-axis-label">'+classificationLabel(from,true)+'</div>'+cats.map(to=>{const key=from+':'+to,dir=transitionRanks[to]>transitionRanks[from]?'up':transitionRanks[to]<transitionRanks[from]?'down':'same';return button(key,short[from]+' → '+short[to],entries.filter(t=>t.from===from&&t.to===to).length,dir)}).join('')).join('');
 return '<section class="section-heading trend-section-title"><h2>Classification transitions</h2><span class="muted">All-time vs. last 3 events</span></section><p class="muted trend-method">Long-term vs. recent performance, not a before-and-after measurement: all-time includes the latest three events. Governors with no recent eligible results are excluded; incomplete ratings are not comparable.</p><div class="transition-summary">'+Object.keys(transitionLabels).map(k=>button(k,transitionLabels[k],counts[k],k)).join('')+'</div><section class="card transition-matrix-card"><h2>Classification transition matrix</h2><div class="transition-matrix"><div></div>'+cats.map(k=>'<div class="transition-axis-label">'+classificationLabel(k,true)+'</div>').join('')+cells+'</div><p class="muted">Rows: all-time · Columns: last 3 events · Select a cell to filter the listing.</p></section><section class="card table-card transition-list-card"><div class="table-head"><h2>Governor transitions</h2><button class="watchlist-filter" type="button" onclick="setTransitionFilter(\'all\')">Show all</button></div><div class="filter-row player-filter-row"><input type="search" placeholder="Filter players…" value="'+esc(transitionQuery)+'" oninput="setTransitionQuery(this.value)"></div><div id="transitionListing">'+transitionListing(entries)+'</div></section>';
}
function setTransitionFilter(key){
 transitionFilter=key;
 document.querySelectorAll('[data-transition-filter]').forEach(b=>{const active=b.dataset.transitionFilter===key;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});
 const list=document.getElementById('transitionListing');if(list)list.innerHTML=transitionListing(transitionEntries());
}
function setTransitionQuery(query){transitionQuery=query;setTransitionFilter(transitionFilter)}

function performancePercent(number){
 return number.toLocaleString('en-US',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
}
function recentPerformanceRow(entry){
 const player=entry.player;
 const recentItems=entry.recent.map(item=>
  `<span class="watchlist-result-item${item.percentage===null?' watchlist-result-missing':''}" title="${esc(item.event)}: ${item.percentage===null?'No eligible participation':performancePercent(item.percentage)+' of requirement'}"><small>${esc(shortEventLabel(item.event))}</small><strong>${item.percentage===null?'—':performancePercent(item.percentage)}</strong></span>`
 ).join('');
 const recentDescription=entry.category==='unavailable'
  ?`<span class="watchlist-insufficient">${entry.count} of ${recentPerformanceMinEvents} most recent alliance events</span>`
  :'';
 return `<tr class="clickable performance-row-${entry.category}" onclick="location.hash='player/${encodeURIComponent(player.id)}'">
   <td><button class="player-link">${esc(player.currentName)}</button></td>
   <td class="num" data-value="${entry.count}">${entry.count}</td>
   <td><div class="watchlist-recent-results">${recentItems}</div>${recentDescription}</td>
   <td class="num" data-value="${entry.percent??''}" data-sort-missing="${entry.percent===null}">${entry.percent===null?'—':performancePercent(entry.percent)}</td>
   <td class="num">${transitionPair(classificationTransition(player),true)}</td>
 </tr>`;
}
/* One classification distribution per selected assessment period. */
function performanceMixChart(entries,eventWindow=recentPerformanceEventWindow,period='recent'){
 const counts=Object.fromEntries(performanceCategories.map(k=>[k,0]));
 for(const entry of entries)counts[entry.category]++;
 const total=entries.length;
 const rows=performanceCategories.map(k=>{
  const share=total?100*counts[k]/total:0;
  return '<div class="classification-distribution-row">'+classificationLabel(k)+'<div class="classification-distribution-track" role="img" aria-label="'+esc(performanceLabels[k]+': '+counts[k]+' governors, '+performancePercent(share))+'"><div class="classification-distribution-fill '+k+'" style="width:'+share+'%"></div></div><strong>'+fmt(counts[k])+'</strong><span class="muted">'+performancePercent(share)+'</span></div>';
 }).join('');
 return '<section class="card watchlist-mix-card" aria-labelledby="performanceMixHeading"><div class="watchlist-mix-header"><div><h2 id="performanceMixHeading">'+(period==='recent'?'Recent performance mix':'All-time performance mix')+'</h2><p class="muted">Share of governors by performance classification · '+fmt(total)+' governors</p></div></div><div class="classification-distribution">'+rows+'</div><p class="watchlist-mix-note muted">Each governor is counted once; incomplete assessments are shown as Not rated.</p></section>';
}

function recentPerformanceCards(entries,activeFilter,handler,tableId,period='recent'){
 const descriptions={elite:'Exceptional reliability and contribution',strong:'Above-average contribution',reliable:'Meets absolute expectations',developing:'Below absolute expectations',underperformer:'Substantially below expectations',unavailable:'Insufficient comparable data'};
 const categories=Object.fromEntries(performanceCategories.map(k=>[k,0]));
 for(const entry of entries)categories[entry.category]++;
 return `<section class="grid watchlist-summary" aria-label="${period==='recent'?'Recent':'All-time'} player performance categories">
  ${performanceCategories.map(key=>`<button type="button" class="card interactive-card watchlist-summary-card ${key}${activeFilter===key?' active':''}" data-filter="${key}" aria-controls="${tableId}" aria-pressed="${activeFilter===key}" onclick="${handler}('${key}')"><span class="watchlist-summary-label">${classificationLabel(key)}</span><strong>${categories[key]}</strong><small>${descriptions[key]}</small></button>`).join('')}
 </section>`;
}
function recentPerformanceFilters(activeFilter,handler,tableId,allLabel='All',period='recent'){
 return `<div class="watchlist-filters" role="group" aria-label="Filter by ${period==='recent'?'recent':'all-time'} performance classification">
 ${['all',...performanceCategories].map(key=>`<button type="button" class="watchlist-filter ${activeFilter===key?'active':''}" data-filter="${key}" aria-controls="${tableId}" aria-pressed="${activeFilter===key}" onclick="${handler}('${key}')">${key==='all'?allLabel:classificationLabel(key)}</button>`).join('')}
 </div>`;
}
function syncRecentPerformanceFilters(tableId,next){
 document.querySelectorAll(`.watchlist-filter[aria-controls="${tableId}"], .watchlist-summary-card[data-filter][aria-controls="${tableId}"]`).forEach(button=>{
  const selected=button.dataset.filter===next;
  button.classList.toggle('active',selected);
  button.setAttribute('aria-pressed',String(selected));
 });
}
function setPlayersCategoryFilter(next){
 if(!['all',...performanceCategories].includes(next))return;
 playersCategoryFilter=next;
 sessionStorage.setItem('playerPage','0');
 filterPlayersLive(document.getElementById('playerFilter')?.value||'');
 syncRecentPerformanceFilters('playersTable',next);
}

function setPlayersPeriod(next){
 if(!['all','recent'].includes(next)||next===playersPeriod)return;
 const query=document.getElementById('playerFilter')?.value||'';
 playersPeriod=next;
 playersCategoryFilter='all';
 sessionStorage.setItem('playerPage','0');
 playersView(query);
 document.querySelector('.players-period-toggle [data-period="'+next+'"]')?.focus({preventScroll:true});
}
function sortedRecentPlayers(query=''){
 const q=query.trim().toLowerCase();
 const sort=playerRecentSort;
 const list=recentPerformancePlayers().filter(entry=>(playersCategoryFilter==='all'||entry.category===playersCategoryFilter)
  &&(!q||entry.player.currentName.toLowerCase().includes(q)||entry.player.names.some(n=>n.toLowerCase().includes(q))));
 const value=[entry=>entry.player.currentName.toLocaleLowerCase(),entry=>entry.count,null,entry=>entry.percent,entry=>entry.category==='unavailable'?null:performanceLabels[entry.category].toLocaleLowerCase()][sort.col];
 if(!value)return list;
 return list.sort((a,b)=>{
  const av=value(a),bv=value(b);
  if((av===null)!==(bv===null))return av===null?1:-1;
  return ((av<bv?-1:av>bv?1:0)*(sort.dir==='asc'?1:-1));
 });
}
function playersList(query=''){
 return playersPeriod==='recent'?sortedRecentPlayers(query):sortedPlayers(query);
}
function playersListRows(list,page,size){
 const recent=playersPeriod==='recent';
 return list.slice(page*size,(page+1)*size).map(recent?recentPerformanceRow:playerTableRow).join('')
  ||'<tr><td colspan="'+(recent?5:9)+'" class="muted">No matching governors.</td></tr>';
}
function playersTableHeading(){
 const id='playersTable';
 if(playersPeriod==='recent')return [
  sortHead('Governor',id,0),sortHead('Last 3 played',id,1,'number'),'<th scope="col">Latest alliance events</th>',
  sortHead('Last 3 Ø',id,3,'number'),sortHead('All-time → Recent',id,4)
 ].join('');
 return [sortHead('#',id,0,'number'),sortHead('Governor',id,1),sortHead('Total',id,2,'number'),sortHead('Events',id,3,'number'),sortHead('Avg/event',id,4,'number'),sortHead('Ø Pts/Quest',id,5,'number'),sortHead('Best rank',id,6,'number'),sortHead('Ø Req. (%)',id,7,'number'),sortHead('Classification',id,8)].join('');
}

function signalsCta(){
 return '<a href="#signals" class="trend-promo interactive-card card"><span><strong class="trend-promo-title"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M2 12h5l3-7 4 14 3-7h5"/></svg><span>Performance signals</span></strong><span class="muted">Identify significant player improvements, declines and participation changes</span></span><span class="trend-promo-action">Explore signals →</span></a>';
}


let dashboardPeriod='all',dashboardExpanded=false,dashboardSort={col:2,dir:'desc'};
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
 const rows=pool.slice(0,25),sort=dashboardSort;
 const val=e=>[e.rank,e.p.currentName.toLocaleLowerCase(),e.profile.dnaScore,e.profile.reliabilityScore,e.profile.contributionScore,transitionRanks[dashboardPeriod==='recent'?e.transition.to:e.transition.from]][sort.col];
 return rows.sort((a,b)=>{
  const x=val(a),y=val(b);
  if(x==null||y==null)return x==null?(y==null?a.rank-b.rank:1):-1;
  return (x<y?-1:x>y?1:0)*(sort.dir==='asc'?1:-1)||a.rank-b.rank;
 }).slice(0,dashboardExpanded?25:10).map(({p,profile,transition,rank})=>{
  const category=dashboardPeriod==='recent'?transition.to:transition.from;
  return '<tr class="clickable" onclick="location.hash=\'player/'+encodeURIComponent(p.id)+'\'"><td data-value="'+rank+'">'+rankPill(rank)+'</td><td><button class="player-link">'+esc(p.currentName)+'</button></td><td class="num dashboard-dna">'+profile.dnaScore.toFixed(1)+'</td><td class="num dashboard-reliability">'+profile.reliabilityScore.toFixed(1)+'</td><td class="num dashboard-contribution">'+profile.contributionScore.toFixed(1)+'</td><td class="dashboard-classification-cell">'+transitionBadge(category)+'</td></tr>';
 }).join('')||'<tr><td colspan="6" class="muted">No governors meet the selected period’s eligibility criteria.</td></tr>';
}
function setDashboardPeriod(period){
 if(!['all','recent'].includes(period)||period===dashboardPeriod)return;
 dashboardPeriod=period;dashboardSort={col:2,dir:'desc'};dashboard();document.querySelector('[data-dashboard-period="'+period+'"]')?.focus({preventScroll:true});
}
function refreshDashboardTop(){
 const pool=dashboardPerformancePool(dashboardPeriod);
 const tbody=document.querySelector('#dashboardTopTable tbody');if(tbody)tbody.innerHTML=dashboardTopRows(pool);
 document.querySelectorAll('#dashboardTopTable th.sortable').forEach(th=>{th.classList.remove('sort-asc','sort-desc');if(Number(th.dataset.col)===dashboardSort.col)th.classList.add('sort-'+dashboardSort.dir)});
 const toggle=document.getElementById('dashboardTopToggle');if(toggle){toggle.textContent=dashboardExpanded?'Show first 10':'Show all '+Math.min(25,pool.length)+' performers';toggle.setAttribute('aria-expanded',String(dashboardExpanded))}
}
function toggleDashboardTop(){dashboardExpanded=!dashboardExpanded;refreshDashboardTop()}
function sortDashboardTop(col){dashboardSort={col,dir:dashboardSort.col===col&&dashboardSort.dir==='desc'?'asc':'desc'};refreshDashboardTop()}
function dashboard(){
 nav("dashboard");
 const latest=D.events[D.events.length-1];
 const latestStats=trendEvents().at(-1);
 const pointsChange=alliancePointsChange();
 const overviewItems=[
  {label:'Recorded events',value:fmt(D.events.length),note:'All-time'},
  {label:'Active governors',value:fmt(latestStats.active),note:'Scored points in latest event'},
  {label:'Alliance points',value:fmt(latest.alliancePoints),note:Number.isFinite(pointsChange)?(pointsChange>0?'+':'')+pointsChange.toFixed(1)+'% vs. previous event':'Latest event',tone:Number.isFinite(pointsChange)?pointsChange>0?'positive':pointsChange<0?'negative':'neutral':'neutral'},
  {label:'Alliance placement',value:latest.allianceRank??'—',note:'Latest event'},
  {label:'Requirement met',value:Number.isFinite(latestStats.requirementRate)?latestStats.requirementRate.toFixed(1)+'%':'—',note:Number.isFinite(latestStats.requirementRate)?fmt(latestStats.qualifying)+' of '+fmt(latestStats.total)+' recorded entries':'No eligible requirement'}
 ];
 const pool=dashboardPerformancePool(dashboardPeriod);
 const history=D.events.slice(-5).reverse();
 const dnaLeader=dashboardMetricLeader(pool,'dnaScore'),reliabilityLeader=dashboardMetricLeader(pool,'reliabilityScore'),contributionLeader=dashboardMetricLeader(pool,'contributionScore');
 // Decorative, consistent outline symbols: no platform-specific emoji rendering.
 const leaderCard=(label,entry,key,note,icon,tone)=>{
  const p=entry?.p,score=entry?.profile[key],valid=Number.isFinite(score),value=valid?score.toFixed(1):'—';
  return `<${p?'a':'div'} ${p?`href="#player/${encodeURIComponent(p.id)}"`:''} class="card leader-card dashboard-metric-leader ${tone} ${p?'interactive-card':''}"><div class="leader-label">${signalMetricIcon(icon)}<span>${label}</span></div><div class="leader-identity"><span class="leader-identity-kicker">Leading governor</span><strong class="leader-name">${p?esc(p.currentName):'—'}</strong></div><div class="leader-achievement-score"><div class="leader-score-row"><strong class="leader-value">${value}</strong>${valid?'<span class="muted leader-score-max">/ 100</span>':''}</div><div class="leader-progress" aria-hidden="true"><span style="width:${valid?Math.max(0,Math.min(100,score)):0}%"></span></div><span class="kpi-note">${note}${entry?.ties>1?` · ${entry.ties} tied, highest DNA shown`:''}</span></div></${p?'a':'div'}>`;
 };
 app.innerHTML=`
 <section class="hero"><div><div class="eyebrow">Rise of Kingdoms · Kingdom 3662</div><h1>Alliance Mobilization</h1><p class="sub">${D.events.length} recorded events · latest: ${esc(latest.name)}</p></div>
 </section>
 <section class="dashboard-overview" aria-labelledby="dashboardOverviewHeading"><div class="section-heading dashboard-overview-heading"><h2 id="dashboardOverviewHeading">Alliance overview</h2><span class="muted">${esc(latest.name)}</span></div><div class="card dashboard-overview-strip">${overviewItems.map(item=>`<div class="dashboard-overview-item"><div class="kpi-label">${esc(item.label)}</div><strong class="dashboard-overview-value">${esc(item.value)}</strong><span class="kpi-note ${item.tone||''}">${esc(item.note)}</span></div>`).join('')}</div></section>
 ${signalsCta()}
 <section class="dashboard-section dashboard-player-section" aria-labelledby="dashboardPlayerHeading"><div class="dashboard-period-heading"><div class="section-heading"><h2 id="dashboardPlayerHeading">Player performance</h2><span class="muted">${pool.length} eligible governors</span></div><div class="watchlist-filters" role="group" aria-label="Dashboard assessment period">${[['all','All-time'],['recent','Last 3 events']].map(([key,label])=>`<button class="watchlist-filter${dashboardPeriod===key?' active':''}" type="button" data-dashboard-period="${key}" aria-pressed="${dashboardPeriod===key}" onclick="setDashboardPeriod('${key}')">${label}</button>`).join('')}</div></div>
 <div class="leader-section"><div class="grid leader-grid" aria-label="Player leaders">
 ${leaderCard('Highest Performance DNA',dnaLeader,'dnaScore','Overall performance','gauge','dna')}
 ${leaderCard('Highest Reliability',reliabilityLeader,'reliabilityScore','Dependability','target','reliability')}
 ${leaderCard('Highest Contribution',contributionLeader,'contributionScore','Relative alliance value','bars','contribution')}
 </div></div>
 <div class="dashboard-ranking">
   <div class="card table-card dashboard-top-card"><div class="table-head"><div><h3>Top 25 performers</h3><span class="muted">${dashboardPeriod==='recent'?'Ranked by recent DNA · recent Reliable or better':'Ranked by historical DNA · historical and recent Reliable or better'} · minimum 3 historical eligible events</span></div></div>
    <div class="table-scroll"><table id="dashboardTopTable" data-sort-col="2" data-sort-dir="desc"><thead><tr>${sortHead("#","dashboardTopTable",0,"number")}${sortHead("Governor","dashboardTopTable",1)}${sortHead("Performance DNA","dashboardTopTable",2,"number")}${sortHead("Reliability","dashboardTopTable",3,"number")}${sortHead("Contribution","dashboardTopTable",4,"number")}${sortHead("Performance classification","dashboardTopTable",5,"number")}</tr></thead><tbody>${dashboardTopRows(pool)}</tbody></table></div>
    <div class="dashboard-top-footer"><span class="muted">Scores and classification reflect the selected period.</span>${pool.length>10?`<button id="dashboardTopToggle" type="button" class="watchlist-filter" aria-expanded="${dashboardExpanded}" onclick="toggleDashboardTop()">${dashboardExpanded?'Show first 10':'Show all '+Math.min(25,pool.length)+' performers'}</button>`:''}</div>
   </div>

 </div></section>
 <section class="dashboard-section dashboard-alliance-section" aria-labelledby="dashboardAllianceHeading">
 <div class="section-heading"><h2 id="dashboardAllianceHeading">Alliance performance</h2><span class="muted">All recorded events</span></div>
 <div class="dashboard-alliance-grid">
    <div class="card chart-card"><div class="table-head compact comparison-metric-header"><h3>Alliance points</h3>${trendMetricBadge(alliancePointsChange())}</div>${allianceChart(false)}</div>
    <div class="card"><div class="table-head compact"><h3>Event history</h3><span class="muted">last 5 events</span></div><div class="event-list dashboard-event-list">
    ${history.map(e=>`<a class="event-card interactive-card" href="#event/${e.id}"><div class="event-title"><strong>${esc(e.name)}</strong><span class="badge alliance-placement-badge">${esc(e.allianceRank)}</span></div><div class="event-stat"><span class="muted">Alliance points</span><b>${fmt(e.alliancePoints)}</b></div><div class="event-meta"><span>Top player: <strong>${esc(e.topPlayer||'—')}</strong></span></div><div class="event-meta"><span>${esc(e.start)} → ${esc(e.end)} · Reward: ${esc(e.reward||'—')}</span></div></a>`).join("")}
    </div></div>
   </div>
 </section>`;
}

function eventsView(){
 nav("events");
 const eventStats=trendEvents();
 const latest=eventStats[eventStats.length-1],prior=eventStats[eventStats.length-2];
 const rate=latest?.requirementRate;
 const averageRate=eventMetricMean(eventStats.map(st=>st.requirementRate));
 const averageEfficiency=eventMetricMean(eventStats.map(st=>st.ppq));
 const rateText=averageRate===null?'—':averageRate.toFixed(1)+'%';
 const efficiencyChange=prior?.ppq?100*(latest.ppq-prior.ppq)/prior.ppq:null;
 const previousRate=prior?.requirementRate;
 const completionRateChange=rate!=null&&previousRate!=null?rate-previousRate:null;
 const rateBars=eventStats.map((st,i)=>{
  const value=st.requirementRate,pct=value===null?'—':value.toFixed(1)+'%';
  const shortName=st.event.name.replace(/^([A-Za-z]{3})[A-Za-z]* (\d{4})$/,(_whole,month,year)=>month+" '"+year.slice(2));
  const valid=value!==null&&Number.isFinite(value);
  const position=valid?Math.max(0,Math.min(100,value)):0;
  const marker=valid?`<span class="trend-lollipop-stem"></span>
   <svg class="trend-lollipop-svg" data-chart-pixel-markers viewBox="0 0 40 40" width="40" height="40" aria-hidden="true" focusable="false">
    ${chartMarkerSvg(20,20,i===eventStats.length-1,'requirement')}
   </svg>
   <span class="trend-lollipop-value">${pct}</span>`:'<span class="trend-lollipop-empty">—</span>';
  const tipDetail=valid?`${fmt(st.qualifying)} of ${fmt(st.total)} entries met the minimum`:'Completion rate unavailable';
  return `<a href="#event/${encodeURIComponent(st.event.id)}" class="trend-lollipop-item chart-tooltip-target" ${chartTooltipAttributes(st.event.name,valid?'Requirement completion: '+pct:'No rate recorded',tipDetail)}>
   <span class="trend-lollipop-track" style="--lollipop-position:${position}%">
     <span class="trend-lollipop-plot">${marker}</span>
   </span>
   <span class="trend-lollipop-label">${esc(shortName)}</span>
  </a>`;
 }).join('');
 const bestEvent=D.events.reduce((best,e)=>!best || Number(e.alliancePoints)>Number(best.alliancePoints)?e:best,null);
 app.innerHTML=`<section class="hero back-first"><button class="back" onclick="goBack('dashboard')">← Back</button><div><div class="eyebrow">History</div><h1>Events</h1><p class="sub">Every recorded Alliance Mobilization result.</p></div></section>
 <section class="event-overview-charts" aria-label="Alliance event performance charts">
   <div class="card chart-card event-overview-chart"><div class="table-head compact comparison-metric-header"><h2>Alliance points</h2>${trendMetricBadge(alliancePointsChange())}</div>${allianceChart(false,'average','white')}</div>
   <div class="card chart-card event-overview-chart"><div class="table-head compact comparison-metric-header"><h2>Quest efficiency</h2>${trendMetricBadge(efficiencyChange)}</div>
   <div class="chart-metric-head"><div class="chart-summary"><strong>${averageEfficiency===null?'—':avg(averageEfficiency)}</strong><span class="muted">Average points per completed quest across events</span></div></div>
   ${trendLine(eventStats.map(st=>st.ppq),'Alliance average points per quest','decimal','white')}</div>
  <div class="card chart-card event-overview-chart trends-wide trend-metric-card collective-requirement-card"><div class="table-head compact comparison-metric-header"><h2>Requirement completion</h2>${trendMetricBadge(completionRateChange,' pp')}</div>
   <div class="chart-metric-head"><div class="chart-summary"><strong>${rateText}</strong><span class="muted">Average share of entries meeting the minimum per event</span></div></div>
   <div class="trend-bar-scroll"><div class="trend-lollipop-chart"><div class="trend-lollipop-y-axis" aria-hidden="true"><span class="trend-lollipop-y-tick" style="top:0">100%</span><span class="trend-lollipop-y-tick" style="top:50%">50%</span><span class="trend-lollipop-y-tick" style="top:100%">0%</span></div>${rateBars}</div></div>
   </div>
  </section>
 <section class="event-list events-overview-list">${eventStats.slice().reverse().map(({event:e,pointsChange})=>`
 <a href="#event/${e.id}" class="card event-card interactive-card ${e.id===bestEvent?.id?'best-event':''}">
   <div class="event-title"><strong>${esc(e.name)}</strong>${pointsChange===null?'':`<span title="Points change vs. previous recorded event">${trendMetricBadge(pointsChange,'%',1,false)}</span>`}</div>
   <div class="event-stat"><span class="muted">Alliance rank: ${esc(e.allianceRank??'—')}${e.id===bestEvent?.id?' <span class="badge gold-badge">All-time best</span>':''}</span><b title="Alliance points">${fmt(e.alliancePoints)}</b></div>
   <div class="event-meta"><span>${esc(e.start)} → ${esc(e.end)}</span><span>Minimum requirement: ${fmt(e.minimumPoints)}</span><span>Levels completed: ${e.level ?? "—"}</span></div>
   <div class="event-top-player"><span class="muted">Top scorer</span><strong>${esc(e.topPlayer||"—")}</strong><span>${fmt(e.topPlayerPoints)} pts</span></div>
 </a>`).join("")}</section>`;
}


/* Latest-event signals are independent of the historical listing period.
   Every metric has its own meaningful-change threshold; absence is not zero. */
const profileContributionTarget=150;
const profileAxes=[
 {key:'reliability',icon:'target',group:'reliability',label:'Requirement met',lines:['Requirement met'],description:'Eligible recorded events meeting their minimum requirement divided by all eligible recorded events.'},
 {key:'participation',icon:'participation',group:'reliability',label:'Event participation',lines:['Event','participation'],description:'Recorded eligible events divided by events since the first eligible recorded result, through the latest alliance event. Actual membership dates are unknown.'},
 {key:'completion',icon:'completion',group:'reliability',label:'Quest completion',lines:['Quest','completion'],description:'Pooled completed quests divided by started quests, excluding incomplete or inconsistent quest records.'},
 {key:'points',icon:'bars',group:'contribution',label:'Points contribution',lines:['Points contribution'],description:'Total points divided by the sum of alliance mean points per recorded governor in the same eligible events.'},
 {key:'efficiency',icon:'efficiency',group:'contribution',label:'Quest efficiency',lines:['Quest','efficiency'],description:'Pooled player points per completed quest compared with the alliance pooled efficiency for the same events, weighted by player quest counts.'},
 {key:'attainment',icon:'gauge',group:'contribution',label:'Requirement attainment',lines:['Requirement','attainment'],description:'Mean player requirement attainment divided by mean alliance requirement attainment over the same eligible events.'}
];
const profileMinimumEvents=3,profileMinimumQuests=15;
const signalThreshold=10,signalMinorThreshold=5;
const signalShortLabels={reliability:'Met',participation:'Part.',completion:'Compl.',points:'Points',efficiency:'Eff.',attainment:'Attain.'};
const signalMetrics=profileAxes.map(axis=>({...axis,short:signalShortLabels[axis.key],unit:'%',deltaUnit:' pp',binary:axis.key==='reliability'||axis.key==='participation'}));

/* Shared outline iconography for metric identity and additional signals. */
const signalMetricIcons={
 signal:'<path d="M2 12h4l3-7 5 14 3-7h5"/>',
 target:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
 bars:'<path d="M5 20V10m7 10V4m7 16v-7"/>',
 quests:'<path d="m3 6 2 2 4-4M11 6h10M3 13l2 2 4-4m2 2h10M3 20l2 2 4-4m2 2h10"/>',
 efficiency:'<path d="m13 2-9 12h7l-1 8 10-12h-7l1-8Z"/>',
 completion:'<path d="m2 12 5 5L17 7m-5 10 5 0 5-5"/>',
 rank:'<path d="M8 21h8m-4-4v4M7 4h10v6a5 5 0 0 1-10 0V4ZM7 6H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4"/>',
 threshold:'<path d="M7 21V3m-4 4 4-4 4 4m6-4v18m-4-4 4 4 4-4"/>',
 participation:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-13 5 2 2 4-4"/>',
 gauge:'<path d="M3 19a9 9 0 1 1 18 0M12 12l4-4M7 16h.01M17 16h.01"/><circle cx="12" cy="12" r="1"/>',
 missing:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m7 4 4 4m0-4-4 4"/>'
};
function signalMetricIcon(key){
 const shape=signalMetricIcons[key];
 return shape?'<svg class="signal-metric-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+shape+'</svg>':'';
}
function signalMetricHeading(metric){
 return '<th scope="col" class="signal-metric-column"><button type="button" class="signal-metric-heading '+metric.group+'" '+chartTooltipAttributes(metric.label,metric.group==='reliability'?'Reliability':'Contribution',metric.description)+'>'+signalMetricIcon(metric.icon)+'<span>'+esc(metric.short)+'</span></button></th>';
}
function signalAlertBadge(alert){
 const style=alert.direction==='up'?'positive':alert.direction==='down'?'negative':'neutral';
 const icon=alert.kind==='threshold'?'threshold':alert.kind==='missing'?'missing':'participation';
 return '<span class="trend-metric-badge '+style+' signal-alert-badge">'+signalMetricIcon(icon)+esc(alert.label)+'</span>';
}

const signalState={metric:'all',direction:'all',scope:'signals',query:'',page:0};
const signalPageSize=25;
function signalNumber(value){
 return value===null||value===undefined||value===''||!Number.isFinite(Number(value))?null:Number(value);
}
function signalMean(values){
 return values.length&&values.every(Number.isFinite)?values.reduce((sum,v)=>sum+v,0)/values.length:null;
}
function signalSum(values){
 return values.every(Number.isFinite)?values.reduce((sum,v)=>sum+v,0):null;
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
 if(events.length<4)return {events,entries:[],assessed:0,metricPlayers:0,missing:0,zero:0,thresholdCrossings:0};
 const priorEvents=events.slice(0,3),latestEvent=events[3],benchmarks=profileEventBenchmarks(data);
 const recordedLatest=new Set((latestEvent.rows||[]).map(r=>String(r.playerId??'')));
 const records=(p,e)=>(p.events||[]).find(r=>String(r.eventId)===String(e.id)||(!r.eventId&&String(r.event)===String(e.name)));
 const entries=[];
 for(const player of data.players){
  const prior=historicalProfileMetrics(player,{events:priorEvents},benchmarks,{fixedWindow:true,minimumQuests:15});
  if(prior.count!==3)continue;
  const last=historicalProfileMetrics(player,{events:[latestEvent]},benchmarks,{fixedWindow:true,minimumQuests:5});
  const record=records(player,latestEvent);
  const missing=!record&&!recordedLatest.has(String(player.id));
  if(!last.count&&!missing)continue;
  const metrics=Object.fromEntries(signalMetrics.map(m=>[m.key,signalCompare(m,prior.comparable[m.key],missing&&m.key!=='participation'?null:last.comparable[m.key])]));
  const alerts=[];
  if(missing)alerts.push({kind:'missing',direction:'neutral',label:'Missed latest event'});
  else{
   if(signalNumber(record.points)===0)alerts.push({kind:'zero',direction:'down',label:'Zero-point result'});
   if(Number.isFinite(prior.attainment)&&Number.isFinite(last.attainment)){
    if(prior.attainment>=100&&last.attainment<100)alerts.push({kind:'threshold',direction:'down',label:'Below requirement'});
    if(prior.attainment<100&&last.attainment>=100)alerts.push({kind:'threshold',direction:'up',label:'Recovered'});
   }
  }
  entries.push({player,missing,assessed:!missing,metrics,alerts});
 }
 const isSignal=m=>m.direction==='up'||m.direction==='down';
 const assessed=entries.filter(e=>e.assessed);
 return {events,entries,assessed:assessed.length,metricPlayers:assessed.filter(e=>Object.values(e.metrics).some(isSignal)).length,
  missing:entries.filter(e=>e.missing).length,zero:assessed.filter(e=>e.alerts.some(a=>a.kind==='zero')).length,
  thresholdCrossings:assessed.filter(e=>e.alerts.some(a=>a.kind==='threshold')).length};
}
function signalDistinctCount(entry,direction){
 const flags=new Set();
 for(const [key,m] of Object.entries(entry.metrics)){
  if((m.direction==='up'||m.direction==='down')&&(!direction||m.direction===direction))flags.add((key==='points'||key==='attainment'?'volume':key)+':'+m.direction);
 }
 return flags.size;
}
function signalMatches(entry,state){
 const q=state.query.trim().toLowerCase();
 if(q&&![entry.player.currentName,...(entry.player.names||[])].some(n=>n.toLowerCase().includes(q)))return false;
 const matchesDirection=dir=>state.direction==='all'||dir===state.direction;
 const matchesMetric=(key)=>state.metric==='all'||state.metric===key;
 const metricHit=Object.entries(entry.metrics).some(([key,m])=>matchesMetric(key)&&matchesDirection(m.direction)&&(m.direction==='up'||m.direction==='down'));
 const alertHit=entry.alerts.some(a=>matchesMetric(a.kind==='threshold'?'threshold':a.kind==='missing'?'participation':'zero')&&matchesDirection(a.direction));
 return metricHit||alertHit||(state.scope==='assessed'&&state.metric==='all'&&state.direction==='all'&&entry.assessed);
}
function performanceSignalRows(report,state){
 const count=e=>signalDistinctCount(e);
 // Number of flagged dimensions is for display order only, not a severity score.
 return report.entries.filter(e=>signalMatches(e,state)).sort((a,b)=>count(b)-count(a)||a.player.currentName.localeCompare(b.player.currentName));
}
function signalSigned(value,suffix){
 if(!Number.isFinite(value))return '—';
 return (value>0?'+':value<0?'−':'')+Math.abs(value).toFixed(1)+suffix;
}
function signalValue(value,metric){
 return Number.isFinite(value)?value.toLocaleString('en-US',{maximumFractionDigits:1})+metric.unit:'Unavailable';
}
function signalIcon(direction){
 const path=direction==='up'?'M12 19V5m-6 6 6-6 6 6':direction==='down'?'M12 5v14m-6-6 6 6 6-6':direction==='stable'?'M5 9h14M5 15h14':'M5 12h14';
 return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="'+path+'"/></svg>';
}
function signalPresentation(entry,metric){
 const m=entry.metrics[metric.key]||{direction:'unavailable',baseline:null,latest:null,delta:null,displayDelta:null};
 const direction=m.direction,style=direction==='up'?'positive':direction==='down'?'negative':'neutral';
 const change=signalSigned(m.delta,' pp');
 const threshold=metric.binary?'Any change in recorded status':signalThreshold+' pp significant · '+signalMinorThreshold+' pp minor';
 const extra=metric.key==='efficiency'?' · Minimum 15 baseline completed quests and 5 latest completed quests.':metric.key==='completion'?' · Minimum 15 baseline started quests and 5 latest started quests.':'';
 const raw=metric.group==='contribution'?' · Uncapped alliance-relative values: '+signalValue(m.baselineRaw,metric)+' → '+signalValue(m.latestRaw,metric)+' · '+profileContributionTarget+'% target; change measured on uncapped DNA scale.':'';
 const detail='Previous 3 DNA: '+signalValue(m.baseline,metric)+' · Latest DNA: '+signalValue(m.latest,metric)+raw+' · Threshold: '+threshold+extra;
 const label=direction==='up'?'Improved':direction==='down'?'Declined':direction==='unavailable'?'Unavailable':m.minor?(m.delta>0?'Minor improvement':'Minor decline'):'No significant change';
 return {m,direction,style,change,detail,label};
}
function signalCell(entry,metric){
 const {direction,style,change,detail,label}=signalPresentation(entry,metric);
 return '<td class="signal-cell"><button type="button" class="trend-metric-badge '+style+' signal-marker signal-'+direction+'" '+chartTooltipAttributes(entry.player.currentName+' · '+metric.label,label+(direction==='unavailable'?'':' · '+change),detail)+'>'+signalIcon(direction)+'</button></td>';
}
function signalAlertCell(entry){
 if(!entry.alerts.length)return '<td><span class="muted">—</span></td>';
 return '<td><div class="signal-alerts">'+entry.alerts.map(signalAlertBadge).join('')+'</div></td>';
}
function signalTableRows(rows){
 return rows.map(e=>'<tr class="clickable signal-row" onclick="if(!event.target.closest(\'a,button\'))location.hash=this.querySelector(\'a\').hash"><td><a class="player-link" href="#player/'+encodeURIComponent(e.player.id)+'">'+esc(e.player.currentName)+'</a></td>'+signalMetrics.map(m=>signalCell(e,m)).join('')+signalAlertCell(e)+'</tr>').join('')||'<tr><td colspan="8" class="muted">No matching performance signals.</td></tr>';
}
function signalPagination(page,pages){
 return pages>1?Array.from({length:pages},(_,i)=>'<button type="button" class="'+(i===page?'active':'')+'" '+(i===page?'aria-current="page"':'')+' onclick="setSignalPage('+i+')">'+(i+1)+'</button>').join(''):'';
}
function signalTableContent(report,state){
 const rows=performanceSignalRows(report,state),pages=Math.max(1,Math.ceil(rows.length/signalPageSize)),page=Math.min(Math.max(0,state.page),pages-1);
 return {rows:signalTableRows(rows.slice(page*signalPageSize,(page+1)*signalPageSize)),pagination:signalPagination(page,pages),count:rows.length+' matching governors',page};
}
function signalControls(){
 const options=[['all','All metrics'],...signalMetrics.map(m=>[m.key,m.label]),['threshold','Requirement status change'],['zero','Zero-point result']];
 return '<div class="signal-controls"><label>Metric<select id="signalMetric" onchange="setSignalFilter(\'metric\',this.value)">'+options.map(([key,label])=>'<option value="'+key+'"'+(signalState.metric===key?' selected':'')+'>'+label+'</option>').join('')+'</select></label>'
  +'<label>Direction<select id="signalDirection" onchange="setSignalFilter(\'direction\',this.value)">'+[['all','All directions'],['up','Positive'],['down','Negative'],['neutral','Missing']].map(([key,label])=>'<option value="'+key+'"'+(signalState.direction===key?' selected':'')+'>'+label+'</option>').join('')+'</select></label>'
  +'<label>Show<select id="signalScope" onchange="setSignalFilter(\'scope\',this.value)"><option value="signals"'+(signalState.scope==='signals'?' selected':'')+'>Signals only</option><option value="assessed"'+(signalState.scope==='assessed'?' selected':'')+'>All assessed + missing</option></select></label>'
  +'<label>Governor<input id="signalQuery" value="'+esc(signalState.query)+'" placeholder="Filter players…" oninput="setSignalFilter(\'query\',this.value)"></label></div>';
}
function performanceSignalsSection(report){
 if(report.events.length<4)return '';
 const content=signalTableContent(report,signalState),latest=report.events[3].name,baseline=report.events.slice(0,3).map(e=>e.name).join(' · ');
 const summaries=[['Players assessed',report.assessed,'Latest + previous 3 recorded results'],['Players with metric signals',report.metricPlayers,'At least one significant metric change'],['Missing regular players',report.missing,'Previous 3 played; latest not recorded']];
 return '<section class="section-heading trend-section-title"><h2>Performance signals</h2><span class="muted">Latest event vs. previous 3</span></section>'
  +'<p class="muted trend-method">'+esc(latest)+' vs. '+esc(baseline)+'. Same six DNA metrics. Continuous changes of at least 10 percentage points are significant; requirement and participation status changes use any difference. Three eligible baseline results required.</p>'
  +'<section class="grid signal-summary">'+summaries.map(([label,value,note])=>'<div class="card"><div class="kpi-label">'+label+'</div><div class="kpi-value">'+value+'</div><div class="kpi-note">'+note+'</div></div>').join('')+'</section>'
  +'<section class="card table-card signal-matrix"><div class="table-head watchlist-table-head"><div><h2>Performance signal matrix</h2><span id="signalCount" class="muted" aria-live="polite">'+content.count+'</span></div><div class="signal-legend"><span>↑ Improved</span><span>↓ Declined</span><span>= No significant change</span><span>— Unavailable</span></div></div>'
  +signalControls()+'<p class="muted signal-note">Select or hover a marker for values and thresholds. Contribution changes use uncapped DNA values; capped values remain visible in tooltips. Points and attainment count as one signal per direction. Additional alerts provide context, not extra counts.</p>'
  +'<div class="table-scroll"><table id="signalTable"><thead><tr class="signal-group-head"><th rowspan="2" scope="col">Governor</th><th colspan="3" scope="colgroup" class="reliability">Reliability</th><th colspan="3" scope="colgroup" class="contribution">Contribution</th><th rowspan="2" scope="col">Additional signals</th></tr><tr>'+signalMetrics.map(signalMetricHeading).join('')+'</tr></thead><tbody id="signalTbody">'+content.rows+'</tbody></table></div><div class="pagination" id="signalPagination">'+content.pagination+'</div></section>';
}
function signalsView(){
 nav('signals');
 const report=buildPerformanceSignals(D);
 app.innerHTML=`<section class="hero back-first"><button class="back" onclick="goBack('dashboard')">← Back</button><div><div class="eyebrow">Performance intelligence</div><h1>Signals</h1><p class="sub">Identify significant changes in the six Performance DNA metrics across Reliability and Contribution.</p></div></section>
 ${classificationTransitionsSection()}
 ${report.events.length<4?'<section class="card"><h2>Performance signals</h2><p class="muted">At least four recorded alliance events are required for performance signal analysis.</p></section>':performanceSignalsSection(report)}
  ${performanceMatrix(report)}`;
}
function refreshPerformanceSignals(){
 const tbody=document.getElementById('signalTbody');
 if(!tbody)return;
 hideChartTooltip();
 const content=signalTableContent(buildPerformanceSignals(D),signalState);
 signalState.page=content.page;
 tbody.innerHTML=content.rows;
 document.getElementById('signalCount').textContent=content.count;
 document.getElementById('signalPagination').innerHTML=content.pagination;
}
function setSignalFilter(key,value){
 const allowed={metric:['all',...signalMetrics.map(m=>m.key),'threshold','zero'],direction:['all','up','down','neutral'],scope:['signals','assessed']};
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
function setSignalPage(page){signalState.page=page;refreshPerformanceSignals()}

function playersView(query=''){
 nav('players');
 const recent=playersPeriod==='recent';
 const eventWindow=recent?recentPerformanceEventWindow:D.events;
 const entries=recent?recentPerformancePlayers():D.players.map(player=>({...playerRequirementScore(player),player}));
 const windowNames=recentPerformanceEventWindow.map(event=>esc(event.name)).join(' · ');
 const list=playersList(query),size=25,pages=Math.max(1,Math.ceil(list.length/size));
 const page=Math.min(Math.max(0,Number(sessionStorage.getItem('playerPage')||0)),pages-1);
 app.innerHTML=`<section class="hero back-first"><button class="back" onclick="goBack('dashboard')">← Back</button><div><div class="eyebrow">Player index</div><h1>Players</h1><p class="sub" id="playersCount">${list.length} matching unique identities</p></div></section>
 <div class="players-period-toggle watchlist-filters" role="group" aria-label="Player performance time period">
  ${[['all','All-time'],['recent','Last 3 events']].map(([key,label])=>`<button type="button" class="watchlist-filter${playersPeriod===key?' active':''}" data-period="${key}" aria-pressed="${playersPeriod===key}" onclick="setPlayersPeriod('${key}')">${label}</button>`).join('')}
 </div>
 <section class="section-heading trend-section-title"><h2>${recent?'Recent':'All-time'} player performance</h2><span class="muted">${recent?'Last three alliance events':eventWindow.length+' recorded alliance events'}</span></section>
 <p class="muted trend-method">${recent?windowNames+' · Classifications use the same DNA-based expectations in the latest three alliance events. Established governors need at least two eligible results and all six comparable metrics; missed events reduce participation. Governors who missed all three are excluded.':'Classifications combine absolute expectations and DNA-based excellence. At least three eligible results and all six comparable metrics are required. All historical governors are included.'} ${esc(classificationMethod)}</p>
 ${recentPerformanceCards(entries,playersCategoryFilter,'setPlayersCategoryFilter','playersTable',playersPeriod)}
 ${performanceMixChart(entries,eventWindow,playersPeriod)}
 <section class="card table-card${recent?' watchlist-table-card':''}"><div class="table-head watchlist-table-head"><div><h2>${recent?'Recent governors':'All governors'}</h2><span class="muted">${recent?'Requirement attainment in the last three alliance events':'Ø Req. (%) and Classification reflect all-time performance'}</span></div>
 ${recentPerformanceFilters(playersCategoryFilter,'setPlayersCategoryFilter','playersTable','All',playersPeriod)}
 </div>
 <div class="filter-row player-filter-row"><input id="playerFilter" value="${esc(query)}" placeholder="Filter players…" oninput="sessionStorage.setItem('playerPage','0');filterPlayersLive(this.value)"></div>
 <div class="table-scroll"><table id="playersTable"><thead><tr>${playersTableHeading()}</tr></thead><tbody id="playersTbody">${playersListRows(list,page,size)}</tbody></table></div><div class="pagination" id="playersPagination">${playerPagination(page,pages)}</div></section>`;
 updatePlayerSortHeaders();
}
function filterPlayersLive(query=''){
 const list=playersList(query),size=25,pages=Math.max(1,Math.ceil(list.length/size));
 const page=Math.min(Math.max(0,Number(sessionStorage.getItem('playerPage')||0)),pages-1);
 const tbody=document.getElementById('playersTbody'),pagination=document.getElementById('playersPagination'),count=document.getElementById('playersCount');
 if(tbody)tbody.innerHTML=playersListRows(list,page,size);
 if(pagination)pagination.innerHTML=playerPagination(page,pages);
 if(count)count.textContent=`${list.length} matching unique identities`;
 updatePlayerSortHeaders();
}

/* Player results: a zero-based bar plot with named axes and event-value labels. */
function playerRequirementHistory(p){
 return (p.events||[]).flatMap(result=>{
  const minimum=requirementMinimumById.get(String(result.eventId))??requirementMinimumByName.get(String(result.event));
  const points=signalNumber(result.points);
  if(!Number.isFinite(minimum)||minimum<=0||points===null)return [];
  return [{event:result.event,points,minimum,percentage:100*points/minimum}];
 });
}
function playerRequirementChart(events){
 if(!events.length)return '<div class="empty">No eligible requirement results yet.</div>';
 const values=events.map(e=>e.percentage);
 const max=Math.max(...values,100),step=Math.max(50,Math.ceil(max/4/50)*50),ceiling=4*step;
 const w=620,h=242,left=65,right=18,top=25,bottom=195;
 const y=v=>bottom-(v/ceiling)*(bottom-top);
 const plotWidth=w-left-right;
 const gap=plotWidth/events.length;
 const ticks=Array.from({length:5},(_,i)=>{
  const v=i*step,yy=y(v);
  return `<line class="metric-grid-line" x1="${left}" x2="${w-right}" y1="${yy}" y2="${yy}"/>${i%2===0?`<text class="metric-axis-tick" x="${left-9}" y="${yy+4}" text-anchor="end">${fmt(v)}%</text>`:""}`;
 }).join('');
 const valueLabelEvery=Math.max(1,Math.ceil(events.length/9));
 const eventLabelMiddle=Math.floor((events.length-1)/2);
 const bars=events.map((event,i)=>{
  const value=values[i],x=left+gap*(i+.5),yy=y(value);
  const latest=i===events.length-1;
  const showValue=latest||(i%valueLabelEvery===0&&events.length-1-i>=valueLabelEvery);
  const showEventLabel=events.length<=8||i===0||i===eventLabelMiddle||latest;
  return `<g class="player-lollipop-point chart-tooltip-target" tabindex="0" focusable="true" role="img" ${chartTooltipAttributes(event.event,performancePercent(value),`${fmt(event.points)} of ${fmt(event.minimum)} required points · ${i?'vs previous eligible event: '+signalSigned(value-values[i-1],' pp'):'First eligible recorded event'}`)}>
   <line class="player-lollipop-stem" x1="${x}" y1="${bottom}" x2="${x}" y2="${yy}"/>
   ${chartMarkerSvg(x,yy,latest,'player')}
   ${showValue?`<text class="metric-data-label" x="${x}" y="${yy-12}" text-anchor="middle">${performancePercent(value)}</text>`:""}
   ${showEventLabel?`<text class="metric-axis-event" x="${x}" y="${h-17}" text-anchor="middle">${esc(shortEventLabel(event.event))}</text>`:""}
  </g>`;
 }).join('');
 return `<div class="chart-axis-scroll player-axis-scroll"><svg class="metric-axis-chart player-axis-chart" data-chart-pixel-markers viewBox="0 0 ${w} ${h}" role="img" aria-label="Player requirement completion rate by event as lollipop markers with percentage values, event axis, and a zero-based percentage axis">
  ${ticks}
  <line class="metric-axis-line" x1="${left}" y1="${bottom}" x2="${w-right}" y2="${bottom}"/>
  ${bars}
 </svg></div>`;
}


/* Historical profile: independent metrics, no composite rating. Use the same
   eligible scoring records as the other player views and explicit sample limits. */

function profileNonnegative(v){const n=signalNumber(v);return n!==null&&n>=0;}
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
function historicalProfileMetrics(player,data,benchmarks=profileEventBenchmarks(data),options={}){
 const records=player.events||[];
 const rows=data.events.map(event=>({event,result:records.find(r=>String(r.eventId)===String(event.id)||(!r.eventId&&String(r.event)===String(event.name))),bench:benchmarks.get(String(event.id))}));
 const present=rows.filter(x=>x.result);
 const eligible=present.filter(({event,result:r})=>profileNonnegative(r.points)&&signalNumber(event.minimumPoints)>0);
 const first=rows.findIndex(x=>eligible.includes(x)),window=options.fixedWindow?rows:first<0?[]:rows.slice(first);
 const played=window.filter(x=>eligible.includes(x)).length;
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
 const raw={reliability:signalRatio(met,eligible.length,100),participation:signalRatio(played,window.length,100),completion:signalRatio(completed,started,100),
  points:signalRatio(points,expectedPoints,100),efficiency:signalRatio(efficiencyPoints,expectedEfficiencyPoints,100),attainment:signalRatio(attainment,expectedAttainment,100)};
 const minQuests=options.minimumQuests??profileMinimumQuests;
 const comparable={...raw,completion:started>=minQuests?raw.completion:null,efficiency:efficiencyQuests>=minQuests?raw.efficiency:null};
 const evidence={
  reliability:met+' of '+eligible.length+' eligible requirements met',
  participation:played+' of '+window.length+(options.fixedWindow?' events in selected window':' events since first eligible result'),
  completion:completed+' of '+started+' valid started quests completed'+(present.length!==qc.length?' · '+(present.length-qc.length)+' inconsistent or incomplete records excluded':''),
  points:points.toLocaleString('en-US')+' points / '+(Number.isFinite(expectedPoints)?expectedPoints.toFixed(1):'—')+' expected points',
  efficiency:(efficiencyQuests? (efficiencyPoints/efficiencyQuests).toFixed(1):'—')+' pts/quest / '+(efficiencyQuests?(expectedEfficiencyPoints/efficiencyQuests).toFixed(1):'—')+' matched alliance pts/quest',
  attainment:(Number.isFinite(attainment)?attainment.toFixed(1):'—')+'% mean attainment / '+(Number.isFinite(expectedAttainment)?expectedAttainment.toFixed(1):'—')+'% matched alliance mean'
 };
 return {player,raw,comparable,evidence,attainment,count:eligible.length,met,played,window:window.length,started,completed,efficiencyQuests,excludedCompletionRows:present.length-qc.length};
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
let historicalProfileCache=null;
function historicalProfileFor(player){
 if(!historicalProfileCache)historicalProfileCache=buildHistoricalProfiles(D);
 return historicalProfileCache.profiles.get(String(player.id));
}
function historicalProfileValue(axis){
 return Number.isFinite(axis.value)?axis.value.toFixed(1)+'%':'Unavailable';
}
function historicalProfileFindings(profile){
 if(profile.eligible===false||profile.count<(profile.minimumEvents??profileMinimumEvents))return {strengths:'There is not enough event history to identify a reliable strength yet.',weaknesses:'Build a larger performance history by participating in upcoming events.'};
 const a=Object.fromEntries(profile.axes.map(x=>[x.key,x]));
 const valid=key=>Number.isFinite(a[key]?.score)&&Number.isFinite(a[key]?.value);
 const pct=key=>a[key].value.toFixed(1)+'%';
 const strengths=[],weaknesses=[],opportunities=[];
 const add=(list,priority,phrase)=>list.push({priority,phrase});
 const reliability=[
  ['reliability','meets the minimum requirement in '+profile.met+' of '+profile.count+' eligible events','meet the minimum requirement more consistently (currently '+(valid('reliability')?pct('reliability'):'—')+' of eligible events)'],
  ['participation','has recorded participation in '+(valid('participation')?pct('participation'):'—')+' of '+(profile.period==='recent'?'the latest three alliance events':'events since the first eligible result'),'participate in more alliance events (currently '+(valid('participation')?pct('participation'):'—')+' recorded participation)'],
  ['completion','completes '+(valid('completion')?pct('completion'):'—')+' of valid started quests','finish more of the quests started (currently '+(valid('completion')?pct('completion'):'—')+' completed)']
 ];
 for(const [key,positive,negative] of reliability){
  if(!valid(key))continue;
  const v=a[key].value;
  if(v>=90)add(strengths,v-90,positive);
  else add(weaknesses,90-v,negative);
  if(v<100)add(opportunities,100-v,negative);
 }
 // Treat points and attainment as one contribution dimension.
 const volume=['points','attainment'].filter(valid);
 if(volume.length){
  const high=volume.slice().sort((x,y)=>a[y].value-a[x].value)[0];
  const low=volume.slice().sort((x,y)=>a[x].value-a[y].value)[0];
  const label=key=>key==='points'?'points contribution':'requirement attainment';
  if(a[high].value>=125&&a[low].value>=90)add(strengths,(a[high].value-125)/1.5,'achieves '+pct(high)+' of the matched alliance benchmark for '+label(high));
  if(a[low].value<90)add(weaknesses,(90-a[low].value)/1.5,'raise '+label(low)+' (currently '+pct(low)+' of the matched alliance benchmark)');
  if(a[low].value<150)add(opportunities,(150-a[low].value)/1.5,'raise '+label(low)+' (currently '+pct(low)+' of the matched alliance benchmark)');
 }
 if(valid('efficiency')){
  const v=a.efficiency.value;
  if(v>=100)add(strengths,(v-100)/1.5,'earns '+pct('efficiency')+' of the matched alliance points-per-quest benchmark');
  if(v<90)add(weaknesses,(90-v)/1.5,'earn more points per completed quest (currently '+pct('efficiency')+' of the matched alliance benchmark)');
  if(v<150)add(opportunities,(150-v)/1.5,'improve points per completed quest (currently '+pct('efficiency')+' of the matched alliance benchmark)');
 }
 const top=list=>list.slice().sort((x,y)=>y.priority-x.priority).slice(0,2).map(x=>x.phrase);
 const join=phrases=>phrases.join(' and ');
 const good=top(strengths),bad=top(weaknesses),next=top(opportunities).slice(0,1);
 const incomplete=profile.axes.some(x=>!Number.isFinite(x.score));
 return {
  strengths:good.length?'The player '+join(good)+'.':'No clear strength in this assessment period reaches the established assessment thresholds yet.',
  weaknesses:bad.length?'The player should '+join(bad)+'.':next.length?'The player could '+join(next)+' while maintaining current strengths.':incomplete?'More valid quest or event results are needed to identify further improvement opportunities.':'The player should maintain this level of performance, as no measurable improvement priority stands out.'
 };
}

function profileDnaChart(profile){
 const center=[210,158],radius=104;
 const point=(i,value)=>{const a=i*Math.PI/3-Math.PI/2;return [center[0]+Math.cos(a)*radius*value/100,center[1]+Math.sin(a)*radius*value/100]};
 const polygon=values=>values.map((v,i)=>point(i,v).join(',')).join(' ');
 const grid=[25,50,75,100].map(v=>'<polygon class="profile-dna-grid'+(v===50?' profile-dna-mid':'')+'" points="'+polygon(Array(6).fill(v))+'"/>').join('');
 const spokes=profile.axes.map((axis,i)=>{const [x,y]=point(i,100);return '<line class="profile-dna-spoke" x1="'+center[0]+'" y1="'+center[1]+'" x2="'+x+'" y2="'+y+'"/>'}).join('');
 const scores=profile.axes.map(a=>a.score);
 const complete=scores.every(Number.isFinite);
 // Incomplete profiles display only observed markers and adjacent known segments.
 const shape=complete?'<polygon class="profile-dna-shape" points="'+polygon(scores)+'"/>':scores.map((v,i)=>{
  const j=(i+1)%scores.length;
  if(!Number.isFinite(v)||!Number.isFinite(scores[j]))return '';
  const [x1,y1]=point(i,v),[x2,y2]=point(j,scores[j]);
  return '<line class="profile-dna-segment" x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'"/>';
 }).join('');
 const labelPositions=[[210,23],[347,80],[347,226],[210,279],[73,226],[73,80]];
 const labels=profile.axes.map((axis,i)=>{
  const [x,y]=labelPositions[i],value=axis.score;
  const tooltip=chartTooltipAttributes(axis.label,Number.isFinite(value)?value.toFixed(1)+'% DNA metric':'Not rated',historicalProfileValue(axis)+(axis.group==='contribution'?' of matched alliance benchmark · 150% target = 100% DNA metric':' actual reliability')+' · '+axis.evidence+' · '+axis.description+(Number.isFinite(value)?'':' · Insufficient data: '+(profile.period==='recent'?'minimum two of the latest three eligible events and three historical eligible results':'minimum three eligible events')+'; quest metrics require at least 15 valid starts or completed quests, respectively.'));
  const marker=Number.isFinite(value)?chartMarkerSvg(...point(i,value),false,'player'):'';
  const iconX=x-axis.lines[0].length*3.2-7;
  const icon='<g class="profile-dna-icon '+axis.group+'" aria-hidden="true" transform="translate('+iconX+' '+(y-10)+') scale(.5)">'+signalMetricIcons[axis.icon]+'</g>';
  return '<g class="chart-tooltip-target profile-dna-target '+axis.group+'" tabindex="0" focusable="true" role="img" '+tooltip+'>'+marker+icon+'<text class="profile-dna-label '+axis.group+'" x="'+x+'" y="'+y+'" text-anchor="middle">'+axis.lines.map((line,j)=>'<tspan x="'+(j?x:x+8)+'" dy="'+(j?13:0)+'">'+esc(line)+'</tspan>').join('')+'<tspan class="profile-dna-value" x="'+x+'" dy="14">'+(Number.isFinite(value)?value.toFixed(1)+'%':'—')+'</tspan></text></g>';
 }).join('');
 return '<svg class="profile-dna-chart" data-chart-pixel-markers viewBox="0 0 420 320" role="img" aria-label="Performance DNA: six reliability and contribution metrics, each 0–100%">'+grid+spokes+shape+labels+'</svg>';
}
function profileRequirementHistory(history){
 const latest=history[history.length-1],previous=history[history.length-2];
 const delta=latest&&previous?latest.percentage-previous.percentage:null;
 return `<div class="profile-requirement-history"><div class="chart-metric-head"><h3 class="assessment-heading">Requirement completion rate</h3>${trendMetricBadge(delta,' pp')}</div>
    <div class="player-points-summary"><strong>${latest?performancePercent(latest.percentage):'—'}</strong><span class="muted">requirement reached · ${esc(latest?.event||'no eligible event')}</span></div>
    ${playerRequirementChart(history)}
    <div class="chart-metric-foot">Requirement completion rate by event · 100% = minimum requirement</div></div>`;
}
function profilePerformanceProfile(profile,period){
 if(!profile)return '';
 const rated=profile.eligible!==false&&profile.count>=(profile.minimumEvents??profileMinimumEvents);
 const findings=historicalProfileFindings(profile);
 const heading=(tone,label,path)=>'<h3 class="assessment-heading '+tone+'"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+path+'</svg>'+label+'</h3>';

 const help=chartTooltipAttributes('Performance profile',(period==='recent'?'Last 3 events':'All-time')+' · Reliability and Contribution','Reliability: actual requirement fulfillment, recorded participation and quest completion. Contribution: points, quest efficiency and requirement attainment against matched event alliance averages; all three need 150% of the benchmark for a 100% DNA metric. Cap after aggregation. All six equally weighted; minimum three historical eligible events, plus at least two of the last three for recent assessment, and 15 valid started or completed quests for the respective quest metric. Missing values are unavailable. Findings use actual reliability and alliance-relative values, not the normalized DNA scores: reliability strengths at least 90%, below 90% areas for improvement; contribution strength at least 125%, below 90% area for improvement; efficiency strength at least 100%, below 90% area for improvement. Related contribution findings combined. Each sentence highlights up to two strongest threshold findings; if no weakness is flagged, the largest remaining gap to the metric target is an optional opportunity.');
 const dna=rated?profileDnaChart(profile)+'<p class="muted profile-dna-caption">0–100% · Contribution target: 150% of matched alliance benchmarks. Select or hover a metric for underlying values and calculation details.</p>':'<p class="muted profile-dna-unavailable">Performance DNA requires '+(period==='recent'?'at least two of the last three eligible results and three historical eligible results':'at least three eligible event results')+' ('+profile.count+' recorded in selected period).</p>';
 const findingsMarkup='<div class="assessment-columns profile-findings"><div>'+heading('positive','Strengths','<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>')+'<p class="muted profile-assessment-sentence">'+esc(findings.strengths)+'</p></div><div>'+heading('negative','Areas for improvement','<path d="M12 3 2 21h20L12 3ZM12 10v4m0 3h.01"/>')+'<p class="muted profile-assessment-sentence">'+esc(findings.weaknesses)+'</p></div></div>';
 return '<section class="card player-assessment player-performance-profile" aria-label="Performance profile"><div class="table-head compact profile-signals-header"><div><h2>Performance profile</h2><span class="muted">'+(period==='recent'?'Last 3 events':'All-time')+' · '+profile.count+' eligible events</span></div><button type="button" class="profile-signals-info" '+help+'><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h.01"/></svg></button></div><div class="profile-period-analysis"><div><div class="profile-dna-heading"><h3 class="assessment-heading">Performance DNA</h3></div>'+dna+'</div>'+findingsMarkup+'</div></section>';
}

/* Momentum is a change measure, not another historical rating. All six
   comparable metrics are required; correlated volume axes share one weight. */
function performanceMomentum(entry){
 if(!entry||!entry.assessed)return null;
 const d=Object.fromEntries(signalMetrics.map(m=>[m.key,entry.metrics[m.key]?.delta]));
 if(!signalMetrics.every(m=>Number.isFinite(d[m.key])))return null;
 const reliability=signalMean([d.reliability,d.participation,d.completion]);
 const volume=signalMean([d.points,d.attainment]);
 const contribution=signalMean([volume,d.efficiency]);
 return {value:signalMean([reliability,contribution]),reliability,contribution};
}
function performanceMomentumLabel(value,category){
 const below=category==='developing'||category==='underperformer';
 return !Number.isFinite(value)?'Unavailable':value>=5?(below?'Recovering':'Improving'):value<=-5?(below?'Deteriorating':'Declining'):(below?'Below expectations':'Stable');
}
function performanceScoreCards(profile,period){
 const items=[
  {label:'Performance DNA',value:profile?.dnaScore,tone:'dna',note:'Overall performance',icon:'gauge'},
  {label:'Reliability',value:profile?.reliabilityScore,tone:'reliability',note:'Dependability',icon:'target'},
  {label:'Contribution',value:profile?.contributionScore,tone:'contribution',note:'Relative value',icon:'bars'}
 ];
 return '<div class="profile-score-strip" aria-label="Performance scores">'+items.map(item=>{
  const valid=Number.isFinite(item.value);
  return '<div class="performance-score-card '+item.tone+(valid?'':' unavailable')+'"><span class="performance-score-label">'+signalMetricIcon(item.icon)+esc(item.label)+'</span><strong class="performance-score-value">'+(valid?item.value.toFixed(1)+'<small> / 100</small>':'—')+'</strong><span class="kpi-note">'+esc(item.note)+'</span></div>';
 }).join('')+'</div>';
}
function profileSignalCard(player,entry){
 const momentum=performanceMomentum(entry),valid=Number.isFinite(momentum?.value),tone=!valid?'unavailable':momentum.value>=5?'positive':momentum.value<=-5?'negative':'stable';
 return '<div class="card performance-score-card signal '+tone+'"><span class="performance-score-label">'+signalMetricIcon('signal')+'Performance signal</span><strong class="performance-score-value">'+(valid?esc(signalSigned(momentum.value,' pp')):'—')+'</strong><span class="kpi-note">'+esc(performanceMomentumLabel(momentum?.value,recentPlayerPerformance(player)?.category))+' · latest vs. previous 3</span></div>';
}
function profileSelectedPeriod(player,period){
 if(period!=='recent')return historicalProfileFor(player);
 const recent=recentPlayerPerformance(player);
 return recent?.profile||{player,period:'recent',minimumEvents:2,eligible:false,count:0,axes:profileAxes.map(a=>({...a,value:null,score:null,evidence:'No eligible recent results'})),dnaScore:null,reliabilityScore:null,contributionScore:null};
}
function profileRawOverview(player,period){
 const recent=period==='recent',window=recent?D.events.slice(-3):D.events;
 const rows=(player.events||[]).filter(r=>window.some(e=>String(r.eventId)===String(e.id)||(!r.eventId&&String(r.event)===String(e.name))));
 const pts=rows.reduce((sum,r)=>sum+Number(r.points||0),0),quests=rows.reduce((sum,r)=>sum+Number(r.completed||0),0),ranks=rows.map(r=>signalNumber(r.rank)).filter(r=>r!==null&&r>0),ppq=rows.filter(r=>Number(r.completed)>0).map(r=>signalNumber(r.ppq)).filter(Number.isFinite);
 const values=recent?[fmt(pts),rows.length?fmt(pts/rows.length):'—',rows.length,ranks.length?Math.min(...ranks):'—',fmt(quests),ppq.length?avg(ppq.reduce((a,b)=>a+b,0)/ppq.length):'—']:[fmt(player.totalPoints),fmt(player.averagePoints),player.eventsParticipated,player.bestRank??'—',fmt(player.questsCompleted),avg(player.averagePPQ)];
 const labels=['Total points','Average / event','Events participated','Best event rank','Quests completed','Ø points / quest'];
 return '<section class="profile-period-statistics"><h3 class="assessment-heading">Recorded results</h3><div class="profile-stat-strip">'+labels.map((l,i)=>'<div class="profile-stat-item"><span class="kpi-label">'+l+'</span><strong class="dashboard-overview-value">'+esc(values[i])+'</strong>'+(i===5?'<span class="kpi-note">Average across events</span>':'')+'</div>').join('')+'</div></section>';
}
function profilePeriodContent(player,period){
 const profile=profileSelectedPeriod(player,period),title=period==='recent'?'Last 3 events':'All-time';
 return '<div class="profile-period-header"><div><h2>Performance overview</h2><span class="muted">'+profile.count+' eligible events · '+title+'</span></div><div class="watchlist-filters" role="group" aria-label="Player assessment period">'+[['all','All-time'],['recent','Last 3 events']].map(([key,label])=>'<button type="button" class="watchlist-filter'+(period===key?' active':'')+'" data-profile-period="'+key+'" aria-pressed="'+(period===key)+'" onclick="setProfilePeriod(\''+key+'\')">'+label+'</button>').join('')+'</div></div><div class="profile-period-classification">'+profilePeriodClassification(player,period)+'</div>'+performanceScoreCards(profile,period)+profileRawOverview(player,period)+profilePerformanceProfile(profile,period);
}
const profilePeriodByPlayer=new Map();
let displayedProfilePlayer=null;
function setProfilePeriod(period){
 if(!['all','recent'].includes(period)||!displayedProfilePlayer)return;
 const player=displayedProfilePlayer,root=document.getElementById('profilePeriodOverview');
 if(!root)return;
 profilePeriodByPlayer.set(String(player.id),period);
 root.innerHTML=profilePeriodContent(player,period);
 root.querySelector('[data-profile-period="'+period+'"]')?.focus({preventScroll:true});
 requestAnimationFrame(bindSvgChartMarkers);
}
function performanceMatrix(report){
 const profiles=historicalProfileCache||(historicalProfileCache=buildHistoricalProfiles(D));
 const entries=new Map(report.entries.map(e=>[String(e.player.id),e]));
 const rated=[...profiles.profiles.values()].filter(p=>Number.isFinite(p.reliabilityScore)&&Number.isFinite(p.contributionScore));
 if(!rated.length)return '<section class="card performance-matrix"><h2>Performance matrix</h2><p class="muted">No complete historical profiles available.</p></section>';
 const left=48,top=18,width=470,height=300,bottom=top+height;
 const x=v=>left+width*v/100,y=v=>bottom-height*v/100;
 const ticks=[0,25,50,75,100].map(v=>'<line x1="'+x(v)+'" x2="'+x(v)+'" y1="'+top+'" y2="'+bottom+'" class="performance-matrix-grid"/><line x1="'+left+'" x2="'+(left+width)+'" y1="'+y(v)+'" y2="'+y(v)+'" class="performance-matrix-grid"/><text x="'+x(v)+'" y="'+(bottom+16)+'" text-anchor="middle" class="performance-matrix-tick">'+v+'</text><text x="'+(left-8)+'" y="'+(y(v)+4)+'" text-anchor="end" class="performance-matrix-tick">'+v+'</text>').join('');
 const points=rated.map(p=>{
  const momentum=performanceMomentum(entries.get(String(p.player.id)));
  const tone=!momentum?'unavailable':momentum.value>=5?'positive':momentum.value<=-5?'negative':'stable';
  const label=p.player.currentName,detail=performanceLabels[classifyPerformance(p,p.count>=profileMinimumEvents)]+' · Reliability '+p.reliabilityScore.toFixed(1)+' · Contribution '+p.contributionScore.toFixed(1)+' · Performance signal '+(momentum?signalSigned(momentum.value,' pp')+' ('+performanceMomentumLabel(momentum.value,recentPlayerPerformance(p.player)?.category)+')':'unavailable');
  return '<a href="#player/'+encodeURIComponent(p.player.id)+'" class="performance-matrix-point '+tone+'" data-matrix-name="'+esc([label,...(p.player.names||[])].join(' ').toLowerCase())+'" '+chartTooltipAttributes(label,'DNA '+p.dnaScore.toFixed(1),detail)+'><circle cx="'+x(p.reliabilityScore)+'" cy="'+y(p.contributionScore)+'" r="4.5"/><title>'+esc(label+' · '+detail)+'</title></a>';
 }).join('');
 const options=rated.slice().sort((a,b)=>a.player.currentName.localeCompare(b.player.currentName)).map(p=>'<option value="'+esc(encodeURIComponent(p.player.id))+'">'+esc(p.player.currentName)+' · '+p.reliabilityScore.toFixed(1)+' / '+p.contributionScore.toFixed(1)+'</option>').join('');
 return '<section class="card performance-matrix" aria-label="Performance matrix"><div class="table-head compact"><div><h2>Performance matrix</h2><span class="muted">'+rated.length+' rated historical profiles · '+(D.players.length-rated.length)+' incomplete</span></div></div><p class="muted">Reliability vs. Contribution (all-time). Marker color represents the recent performance signal. Reference lines: 90 reliability and 66.7 contribution (100% of the alliance benchmark); classification also depends on absolute requirement attainment and requirement-met rate.</p><div class="performance-matrix-controls"><label>Highlight governor <input type="search" placeholder="Search name…" oninput="filterPerformanceMatrix(this.value)"></label><label>Open profile <select onchange="if(this.value)location.hash=\'player/\'+this.value"><option value="">Choose governor…</option>'+options+'</select></label></div><div class="performance-matrix-chart"><svg viewBox="0 0 540 365" role="group" aria-label="Interactive scatter plot of historical reliability and contribution">'+ticks+'<line class="performance-matrix-reference" x1="'+x(90)+'" x2="'+x(90)+'" y1="'+top+'" y2="'+bottom+'"/><line class="performance-matrix-reference" x1="'+left+'" x2="'+(left+width)+'" y1="'+y(100/1.5)+'" y2="'+y(100/1.5)+'"/>'+points+'<text class="performance-matrix-axis reliability" x="'+(left+width/2)+'" y="354" text-anchor="middle">Reliability score</text><text class="performance-matrix-axis contribution" transform="translate(13 '+(top+height/2)+') rotate(-90)" text-anchor="middle">Contribution score</text></svg></div><div class="performance-matrix-legend"><span class="positive">Improving</span><span class="negative">Declining</span><span class="stable">Stable</span><span class="unavailable">Unavailable</span></div><p class="muted" id="performanceMatrixMatches" aria-live="polite">'+rated.length+' visible governors</p></section>';
}
function filterPerformanceMatrix(value){
 const q=value.trim().toLowerCase();
 let count=0;
 document.querySelectorAll('.performance-matrix-point').forEach(p=>{
  const match=!q||p.dataset.matrixName.includes(q);
  p.classList.toggle('matrix-filtered',!match);
  p.setAttribute('tabindex',match?'0':'-1');
  if(match)count++;
 });
 const label=document.getElementById('performanceMatrixMatches');
 if(label)label.textContent=count+' visible governors';
 hideChartTooltip();
}

function profileNameHistory(player){
 const names=player.names||[];
 if(names.length<=1)return '<p class="sub">No recorded name changes</p>';
 return '<details class="profile-name-history"><summary>Name history · '+(names.length-1)+' former '+(names.length===2?'name':'names')+'</summary><div>'+names.slice().reverse().map((n,i)=>'<div class="name-history-row"><span class="badge '+(i===0?'current-name-badge':'former-name-badge')+'">'+(i===0?'Current':'Former')+'</span><strong>'+esc(n)+'</strong></div>').join('')+'</div></details>';
}

function playerView(id){
 const p=playerById(id); if(!p){dashboard();return}
 nav("");
 displayedProfilePlayer=p;
 const period=profilePeriodByPlayer.get(String(p.id))||'all';
 const requirementHistory=playerRequirementHistory(p);
 const signalReport=buildPerformanceSignals(D);
 app.innerHTML=`<section class="detail-head back-first"><button class="back" onclick="goBack('players')">← Back</button><div><div class="eyebrow">Player profile</div><h1>${esc(p.currentName)}</h1>
 ${profileNameHistory(p)}</div></section>
 <section id="profilePeriodOverview" class="card profile-period-overview" aria-label="Player performance overview">${profilePeriodContent(p,period)}</section>
 <section class="profile-development"><div class="section-heading"><h2>Performance development</h2><span class="muted">Independent of selected assessment period</span></div><div class="profile-development-grid">${profileSignalCard(p,signalReport.entries.find(e=>String(e.player.id)===String(p.id)))}<div class="card">${profileRequirementHistory(requirementHistory)}</div></div></section>
 <section class="card table-card" style="margin-top:16px"><div class="table-head"><h2>Event-by-event results</h2><span class="muted">All recorded results</span></div><div class="table-scroll"><table id="playerEventsTable" data-sort-col="0" data-sort-dir="desc"><thead><tr>${sortHead("Event","playerEventsTable",0,"number")}${sortHead("Rank","playerEventsTable",1,"number")}${sortHead("Points","playerEventsTable",2,"number")}${sortHead("Started","playerEventsTable",3,"number")}${sortHead("Completed","playerEventsTable",4,"number")}${sortHead("Pts/quest","playerEventsTable",5,"number")}</tr></thead><tbody>${playerRows(p)}</tbody></table></div></section>`;
}

function eventView(id){
 const e=eventById(id); if(!e){dashboard();return}
 nav("");
 const sorted=e.rows.slice().sort((a,b)=>a.rank-b.rank);
 const index=D.events.findIndex(ev=>ev.id===e.id),prev=D.events[index-1];
 const previousPoints=Number(prev?.alliancePoints)||0;
 const pointsDelta=prev&&previousPoints?100*(Number(e.alliancePoints)-previousPoints)/previousPoints:null;
 const ppqChange=prev?Number(e.averagePPQ)-Number(prev.averagePPQ):null;
 const eventComparisonPanel=prev?`<a href="#events" class="card event-trend-card interactive-card"><div><span class="kpi-label">Change vs. previous recorded event · ${esc(prev.name)}</span><div class="event-trend-metrics"><span>Alliance points ${trendChange(pointsDelta)}</span><span>Points / quest <strong>${ppqChange>=0?'+':''}${avg(ppqChange)}</strong></span></div></div><span class="trend-promo-action">Explore event history →</span></a>`:
 `<a href="#events" class="card event-trend-card interactive-card"><div><span class="kpi-label">Event comparison</span><span class="muted">First recorded event · no earlier event available</span></div><span class="trend-promo-action">Events overview →</span></a>`;
 app.innerHTML=`<section class="detail-head back-first"><button class="back" onclick="goBack('events')">← Back</button><div><div class="eyebrow">Event detail</div><h1>${esc(e.name)}</h1><p class="sub">${esc(e.start)} → ${esc(e.end)}</p></div></section>
 <section class="stat-grid">
  <div class="card"><div class="kpi-label">Alliance points</div><div class="kpi-value">${fmt(e.alliancePoints)}</div></div>
  <div class="card"><div class="kpi-label">Alliance rank</div><div class="kpi-value">${esc(e.allianceRank)}</div></div>
  <div class="card"><div class="kpi-label">Levels completed</div><div class="kpi-value">${e.level ?? "—"}</div></div>
  <div class="card"><div class="kpi-label">Minimum requirement</div><div class="kpi-value">${fmt(e.minimumPoints)}</div></div>
  <div class="card"><div class="kpi-label">Reward</div><div class="kpi-value" style="font-size:20px">${esc(e.reward)}</div></div>
  <div class="card"><div class="kpi-label">Ø points / quest</div><div class="kpi-value">${avg(e.averagePPQ)}</div><div class="kpi-note">all completed quests in this event</div></div>
 </section>
 ${eventComparisonPanel}
  <section class="card table-card"><div class="table-head event-results-head"><div><h2>Player results</h2><span class="muted">${sorted.length} players · ${sorted.filter(r=>Number(r.points)>=Number(e.minimumPoints)).length} met requirement · ${sorted.filter(r=>Number(r.points)<Number(e.minimumPoints)).length} below requirement</span></div></div><div class="requirement-legend"><span><i class="legend-dot met"></i> Requirement met</span><span><i class="legend-dot unmet"></i> Below requirement</span></div><div class="requirement-filter-row"><button type="button" class="filter-toggle" id="belowRequirementToggle" onclick="toggleBelowRequirement()">Show players below requirement</button></div><div class="table-scroll"><table id="eventPlayersTable"><thead><tr>${sortHead("Rank","eventPlayersTable",0,"number")}${sortHead("Governor","eventPlayersTable",1)}${sortHead("Points","eventPlayersTable",2,"number")}${sortHead("Started","eventPlayersTable",3,"number")}${sortHead("Completed","eventPlayersTable",4,"number")}${sortHead("Pts/quest","eventPlayersTable",5,"number")}</tr></thead><tbody>
 ${sorted.map(r=>{const below=Number(r.points)<Number(e.minimumPoints);return `<tr class="clickable ${below?'below-requirement':'met-requirement'}" data-below-requirement="${below?'true':'false'}" onclick="location.hash='player/${encodeURIComponent(r.playerId)}'"><td class="rank" data-value="${r.rank}">${rankPill(r.rank)}</td><td><button class="player-link">${esc(r.name)}</button>${(()=>{const linked=D.players.find(p=>p.id===r.playerId);return linked && linked.currentName!==r.name?` <span class="current-name-note">now: ${esc(linked.currentName)}</span>`:""})()}</td><td class="num">${fmt(r.points)}</td><td class="num">${r.started}</td><td class="num">${r.completed}</td><td class="num">${avg(r.ppq)}</td></tr>`}).join("")}
 </tbody></table></div></section>`;
}

function toggleBelowRequirement(){
 const table=document.getElementById("eventPlayersTable");
 const button=document.getElementById("belowRequirementToggle");
 if(!table || !button) return;
 const showingOnly=table.dataset.requirementFilter==="below";
 table.querySelectorAll("tbody tr").forEach(row=>{
   const below=row.dataset.belowRequirement==="true";
   row.hidden=!showingOnly && !below;
 });
 table.dataset.requirementFilter=showingOnly?"all":"below";
 button.textContent=showingOnly?"Show players below requirement":"Show all players";
 button.classList.toggle("active",!showingOnly);
}

// Preserve per-route view state for in-app Back navigation.
// Legacy Watchlist bookmarks now open the consolidated Players recent view.
function redirectLegacyRoutes(){
 if(location.hash==='#trends'){
  history.replaceState(history.state,'','#signals');
  return true;
 }
 if(location.hash!=='#watchlist')return false;
 history.replaceState(history.state,'','#players');
 playersPeriod='recent';
 playersCategoryFilter='all';
 sessionStorage.setItem('playerPage','0');
 return true;
}
redirectLegacyRoutes();
const routeState=new Map();
let currentRouteKey=location.hash||'#dashboard';
const routeTrail=[currentRouteKey];
let routeTrailPosition=0;
if('scrollRestoration' in history)history.scrollRestoration='manual';
function saveRouteState(){
 routeState.set(currentRouteKey,{scrollY:window.scrollY,playerFilter:document.getElementById('playerFilter')?.value||'',playerPage:sessionStorage.getItem('playerPage')||'0',playersPeriod,playersCategoryFilter,signalState:{...signalState},playerSort:{...playerSort},playerRecentSort:{...playerRecentSort},requirementFilter:document.getElementById('eventPlayersTable')?.dataset.requirementFilter||'all',tableSorts:Array.from(document.querySelectorAll('table[data-sort-col]')).map(t=>({id:t.id,col:Number(t.dataset.sortCol),dir:t.dataset.sortDir,type:t.querySelector('th.sortable[data-col="'+t.dataset.sortCol+'"]')?.dataset.type||'text'}))});
}
function restoreRouteState(key){
 const state=routeState.get(key);
 if(state&&key==='#players'){playersPeriod=state.playersPeriod||'all';playersCategoryFilter=state.playersCategoryFilter||'all';if(state.playerSort)playerSort={...state.playerSort};if(state.playerRecentSort)playerRecentSort={...state.playerRecentSort};sessionStorage.setItem('playerPage',state.playerPage);playersView(state.playerFilter)}
 if(state&&key==='#signals'&&state.signalState){Object.assign(signalState,state.signalState);signalsView()}
 if(state?.requirementFilter==='below'&&document.getElementById('eventPlayersTable'))toggleBelowRequirement();
 for(const sort of state?.tableSorts||[]){
  const table=document.getElementById(sort.id);
  if(!table)continue;
  // Reset the initial sort metadata so restoration is deterministic, even on pre-sorted tables.
  delete table.dataset.sortCol;delete table.dataset.sortDir;
  sortTable(sort.id,sort.col,sort.type);if(sort.dir==='desc')sortTable(sort.id,sort.col,sort.type)
 }
 requestAnimationFrame(()=>requestAnimationFrame(()=>window.scrollTo(0,state?.scrollY||0)));
}
function goBack(fallback){
 if(routeTrailPosition>0)history.back();
 else location.hash=fallback;
}
function closeMobileMenu(){document.querySelector('.topbar')?.classList.remove('menu-open');document.getElementById('mobileMenuButton')?.setAttribute('aria-expanded','false')}
function setPageTitle(label){document.title=label+' · Alliance Mobilization · Kingdom 3662';}
function route(){
 hideChartTooltip();chartTouchTarget=null;
 const h=location.hash.replace(/^#/,'');
 if(h.startsWith('player/')){
  const id=h.slice(7),player=playerById(id);
  if(player){playerView(id);setPageTitle('Player: '+player.currentName);}
  else{dashboard();setPageTitle('Dashboard');}
 }else if(h.startsWith('event/')){
  const id=h.slice(6),event=eventById(id);
  if(event){eventView(id);setPageTitle('Event: '+event.name);}
  else{dashboard();setPageTitle('Dashboard');}
 }else if(h==='players'){playersView();setPageTitle('Players');}
 else if(h==='events'){eventsView();setPageTitle('Events');}
 else if(h==='signals'){signalsView();setPageTitle('Signals');}
 else{dashboard();setPageTitle('Dashboard');}
 closeMobileMenu();
 // Chart nodes were just replaced by view rendering; observe the fresh SVGs.
 requestAnimationFrame(bindSvgChartMarkers);
}
document.querySelectorAll('.nav-btn').forEach(b=>b.onclick=()=>{location.hash=b.dataset.view;closeMobileMenu()});
document.getElementById('mobileMenuButton')?.addEventListener('click',()=>{
 const open=document.querySelector('.topbar').classList.toggle('menu-open');
 document.getElementById('mobileMenuButton').setAttribute('aria-expanded',String(open));
});
document.getElementById('globalSearch').addEventListener('keydown',e=>{if(e.key==='Enter'){
 const query=e.target.value;sessionStorage.setItem('playerPage','0');
 if(location.hash==='#players'){playersView(query);window.scrollTo(0,0)}
 else{location.hash='players';setTimeout(()=>{playersView(query);window.scrollTo(0,0)},0)}
 e.target.blur();closeMobileMenu();
}});
document.getElementById('footerUpdated').textContent='Source: alliance-mobilization.xlsx · '+D.updatedFromWorkbook;
document.addEventListener('click',e=>{
 const th=e.target.closest('th.sortable');
 if(th){if(th.dataset.table==='playersTable')sortPlayers(Number(th.dataset.col));else sortTable(th.dataset.table,Number(th.dataset.col),th.dataset.type)}
 const link=e.target.closest('a[href^="#"],[onclick*="location.hash"],[onclick*="goBack"],.brand,.nav-btn');
 if(link)saveRouteState();
},true);
window.addEventListener('hashchange',()=>{
 const redirected=redirectLegacyRoutes();
 const key=location.hash||'#dashboard';
 if(routeTrail[routeTrailPosition-1]===key)routeTrailPosition--;
 else if(routeTrail[routeTrailPosition+1]===key)routeTrailPosition++;
 else{routeTrail.splice(routeTrailPosition+1);routeTrail.push(key);routeTrailPosition++}
 currentRouteKey=key;route();if(!redirected)restoreRouteState(key);else window.scrollTo(0,0);
});
route();
