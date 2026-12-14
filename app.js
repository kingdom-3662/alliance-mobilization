
const D = window.ALLIANCE_DATA;
const app = document.getElementById("app");
let playerPageState="0";
function updateTableSortHeaders(table,col,direction){
 if(!table)return;
 table.querySelectorAll('th.sortable').forEach(th=>{
  const active=Number(th.dataset.col)===col;
  th.classList.toggle('sort-asc',active&&direction==='asc');
  th.classList.toggle('sort-desc',active&&direction==='desc');
  th.setAttribute('aria-sort',active?(direction==='asc'?'ascending':'descending'):'none');
 });
}
function sortTable(tableId,col,type,options={}){
  if(tableId==='dashboardTopTable'){sortDashboardTop(col,options.direction);return;}
  if(tableId==='eventPlayersTable'){sortEventResults(col,type,options);return;}
  const table=document.getElementById(tableId); if(!table) return;
  const tbody=table.tBodies[0]; if(!tbody) return;
  const rows=Array.from(tbody.rows);
  const current=table.dataset.sortCol;
  const direction=options.direction||((current===String(col) && table.dataset.sortDir==="asc") ? "desc" : "asc");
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
  updateTableSortHeaders(table,col,direction);
}
function tableSortIcon(){return '<svg class="sort-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path class="sort-up" d="M5 12V3M2 6l3-3 3 3"/><path class="sort-down" d="M11 4v9m-3-3 3 3 3-3"/><path class="sort-single-up" d="M8 13V3M4 7l4-4 4 4"/><path class="sort-single-down" d="M8 3v10m-4-4 4 4 4-4"/></svg>'}
function sortHead(label,table,col,type="text"){
 const alignRight=(table==="dashboardTopTable" && col===5) || (table==="playersTable" && col===7) || (type==="number" && label!=="#" && !(label==="Rank" && table==="eventPlayersTable") && !(label==="Event" && table==="playerEventsTable"));
 const sortIcon=tableSortIcon();
 const initial=table==='dashboardTopTable'?dashboardSort:table==='playerEventsTable'?{col:0,dir:'desc'}:null;
 const active=initial?.col===col;
 return `<th scope="col" class="sortable${active?' sort-'+initial.dir:''}${alignRight?' num':''}" aria-sort="${active?(initial.dir==='asc'?'ascending':'descending'):'none'}" data-table="${table}" data-col="${col}" data-type="${type}"><button type="button">${esc(uiText(label))}${sortIcon}</button></th>`;
}


// Placement colors are opt-in, reserved for the player profile event history.
function rankValue(r){return `<span class="rank-number">${esc(r)}</span>`}

/* Average percentage of each eligible event's minimum requirement reached.
   Every included event has equal weight; a zero-point participation is 0%.
   Excluded scoring-exception rows are already absent from player.events.
   A missing/non-positive requirement is not a meaningful denominator.
   At least 3 eligible participations are needed before assigning a score. */
const requirementScoreMinEvents=3;
function playerRequirementScore(p){
 const {percent,count,category,dna}=buildPlayerRequirementScore(historicalProfileFor(p));
 return {percent,count,category,label:performanceLabels[category],dna};
}
function listingPageInfo(page,size,total){
 return total?uiText('Showing {first}–{last} of {total}').replace('{first}',page*size+1).replace('{last}',Math.min((page+1)*size,total)).replace('{total}',total):uiText('No results');
}
// Compact and full views share the same actual table, sorting and pagination.
const mobileListingModes=new Map();
function mobileListingScope(key){
 return key.startsWith('compare-')?'#compare|'+key:(location.hash||'#dashboard')+'|'+key;
}
function mobileListingDescription(key,mode){return uiText(mode==='full'?'All columns shown.':key.startsWith('compare-')?'All subjects shown in a stacked layout.':'Essential columns only.');}
function mobileListingStart(key,classes,label){
 const mode=mobileListingModes.get(mobileListingScope(key))||(matchMedia('(max-width:680px)').matches?'compact':'full');
 return '<div class="mobile-listing-toolbar" data-mobile-toolbar="'+key+'"><div class="mobile-listing-choice"><span class="muted mobile-listing-caption" id="listingModeLabel-'+key+'" data-ui-text="Table view">Table view</span><div class="watchlist-filters mobile-listing-options" role="group" aria-labelledby="listingModeLabel-'+key+'">'+[['compact','Compact'],['full','Full table']].map(([value,name])=>'<button type="button" class="watchlist-filter mobile-listing-toggle" data-mobile-toggle="'+key+'" data-listing-mode="'+value+'" aria-controls="mobileListing-'+key+'" aria-pressed="'+(mode===value)+'" onclick="setMobileListing(\''+key+'\',\''+value+'\')">'+esc(uiText(name))+'</button>').join('')+'</div></div><p class="muted mobile-listing-description" aria-live="polite">'+(mobileListingDescription(key,mode))+'</p></div><p class="listing-scroll-hint muted" data-ui-text="Scroll horizontally to see more columns.">Scroll horizontally to see more columns.</p><div id="mobileListing-'+key+'" class="table-scroll '+classes+'" data-mobile-listing="'+key+'" data-mobile-mode="'+mode+'" tabindex="0" role="region" aria-label="'+esc(uiText(label))+'">';
}
function setMobileListing(key,mode){
 const scroll=document.getElementById('mobileListing-'+key),toolbar=document.querySelector('[data-mobile-toolbar="'+key+'"]');
 if(!scroll||!toolbar||!['compact','full'].includes(mode)||scroll.dataset.mobileMode===mode)return;
 scroll.dataset.mobileMode=mode;
 mobileListingModes.set(mobileListingScope(key),mode);
 scroll.scrollLeft=0;
 toolbar.querySelectorAll('[data-listing-mode]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.listingMode===mode)));
 toolbar.querySelector('.mobile-listing-description').textContent=mobileListingDescription(key,mode);
 syncReviewScrollHint(scroll);
}
// Sticky, scroll-aware section navigation: independent of SPA routing and filter state.
let sectionNavFrame=0,sectionNavJump=null;
function inPageNavigation(items){
 if(items.length<2)return '';
 sectionNavJump=null;
 scheduleSectionNavigation();
 return '<div class="in-page-navigation" role="navigation" aria-label="'+esc(uiText('On this page'))+'"><div class="in-page-nav-track"><span class="section-overflow-cue start" aria-hidden="true">‹</span><div class="in-page-nav-items">'+items.map(([id,label],i)=>'<button type="button" class="in-page-nav-action" data-page-section="'+esc(id)+'" aria-controls="'+esc(id)+'"'+(i===0?' aria-current="location"':'')+' onclick="jumpToSection(this.dataset.pageSection)">'+esc(uiText(label))+'</button>').join('')+'</div><span class="section-overflow-cue end" aria-hidden="true">›</span></div></div>';
}
function sectionNavOffset(nav){
 const header=document.querySelector('.topbar');
 return Math.ceil((header?.getBoundingClientRect().height||0)+(nav?.getBoundingClientRect().height||0)+12);
}
// Reveal a control horizontally, accounting for an optional sticky identity cell.
function revealHorizontalControl(container,target,occlusion=0){
 const a=container.getBoundingClientRect(),b=target.getBoundingClientRect();
 const left=a.left+container.clientLeft+occlusion,right=a.left+container.clientLeft+container.clientWidth;
 if(right<=left)return;
 // If the control is wider than the available viewport, expose its leading edge.
 if(b.width>right-left||b.left<left)container.scrollLeft+=b.left-left;
 else if(b.right>right)container.scrollLeft+=b.right-right;
}
function revealSectionButton(button){
 const items=button.closest('.in-page-nav-items');
 if(!items)return;
 revealHorizontalControl(items,button);
 syncSectionOverflow(items.closest('.in-page-navigation'));
}
function revealTableControl(target){
 const container=target.closest('.table-scroll,.compare-table-scroll');
 const cell=target.closest('th,td');
 if(!container||!cell||container.scrollWidth<=container.clientWidth+1)return;
 // A sticky identity cell is already anchored in the viewport.
 if(getComputedStyle(cell).position==='sticky')return;
 const left=container.getBoundingClientRect().left+container.clientLeft;
 let occlusion=0;
 for(const sibling of cell.parentElement.cells){
  const style=getComputedStyle(sibling);
  if(style.position!=='sticky'||style.left==='auto')continue;
  const r=sibling.getBoundingClientRect();
  if(r.left<=left+occlusion+2&&r.right>left)occlusion=Math.max(occlusion,r.right-left);
 }
 revealHorizontalControl(container,target,occlusion);
}
function setCurrentSection(nav,id,reveal=true){
 const items=nav.querySelector('.in-page-nav-items');
 const previous=nav.querySelector('[aria-current="location"]');
 const current=Array.from(nav.querySelectorAll('[data-page-section]')).find(b=>b.dataset.pageSection===id);
 if(!current||current===previous)return;
 previous?.removeAttribute('aria-current');
 current.setAttribute('aria-current','location');
 // Reveal the active button horizontally only. Never scroll the document or steal focus.
 if(reveal&&items&&!items.contains(document.activeElement)){
  revealSectionButton(current);
 }
 syncSectionOverflow(nav);
}
function syncSectionOverflow(nav){
 const items=nav?.querySelector('.in-page-nav-items');
 if(!items)return;
 const max=Math.max(0,items.scrollWidth-items.clientWidth);
 nav.toggleAttribute('data-overflow-start',items.scrollLeft>1);
 nav.toggleAttribute('data-overflow-end',max-items.scrollLeft>1);
}
function refreshSectionNavigation(){
 sectionNavFrame=0;
 const nav=app.querySelector(':scope > .in-page-navigation');
 if(!nav)return;
 syncSectionOverflow(nav);
 const buttons=Array.from(nav.querySelectorAll('[data-page-section]'));
 if(!buttons.length)return;
 if(sectionNavJump?.nav===nav&&Math.abs(window.scrollY-sectionNavJump.y)<2){
  setCurrentSection(nav,sectionNavJump.id);return;
 }
 sectionNavJump=null;
 const offset=sectionNavOffset(nav)+2;
 let active=buttons[0].dataset.pageSection;
 for(const button of buttons){
  const target=document.getElementById(button.dataset.pageSection);
  if(target&&target.getBoundingClientRect().top<=offset)active=button.dataset.pageSection;
 }
 const maxScroll=document.documentElement.scrollHeight-innerHeight;
 if(maxScroll>2&&scrollY>=maxScroll-2){
  const last=buttons.at(-1),target=document.getElementById(last.dataset.pageSection);
  if(target&&target.getBoundingClientRect().top<innerHeight)active=last.dataset.pageSection;
 }
 setCurrentSection(nav,active);
}
function scheduleSectionNavigation(){
 if(!sectionNavFrame)sectionNavFrame=requestAnimationFrame(refreshSectionNavigation);
}
window.addEventListener('scroll',scheduleSectionNavigation,{passive:true});
window.addEventListener('resize',scheduleSectionNavigation,{passive:true});
app.addEventListener('scroll',e=>{
 if(e.target instanceof Element&&e.target.matches('.in-page-nav-items'))syncSectionOverflow(e.target.closest('.in-page-navigation'));
},{capture:true,passive:true});
// Ensure ordinary keyboard traversal does not leave a focused control behind either sticky bar.
app.addEventListener('focusin',e=>{
 const target=e.target;
 if(target.matches?.('.in-page-nav-action')&&target.matches(':focus-visible')){
  // Native focus scrolling does not consistently reveal controls inside sticky horizontal navigation.
  requestAnimationFrame(()=>{if(document.activeElement===target&&target.isConnected)revealSectionButton(target);});
  return;
 }
 if(!target.matches?.('a[href],button,input,select,textarea,summary,[tabindex="0"]')||target.closest('.in-page-navigation')||target.dataset.sectionFocus||!target.matches(':focus-visible'))return;
 requestAnimationFrame(()=>{
  if(document.activeElement!==target||!target.isConnected)return;
  revealTableControl(target);
  const header=document.querySelector('.topbar')?.getBoundingClientRect();
  const nav=app.querySelector(':scope > .in-page-navigation')?.getBoundingClientRect();
  const clearance=Math.max(header?.bottom||0,nav&&nav.top<=(header?.bottom||0)+2?nav.bottom:0)+8;
  const rect=target.getBoundingClientRect(),bottom=window.innerHeight-12;
  // Reveal ordinary keyboard focus in either direction without moving pointer focus.
  if(rect.top<clearance)window.scrollBy({top:rect.top-clearance,behavior:'instant'});
  else if(rect.bottom>bottom&&rect.height<=bottom-clearance)window.scrollBy({top:rect.bottom-bottom,behavior:'instant'});
 });
});
function jumpToSection(id){
 const target=document.getElementById(id),nav=app.querySelector(':scope > .in-page-navigation');
 if(!target||!nav||!app.contains(target))return;
 hideChartTooltip();
 if(!target.matches('a[href],button,summary,input,select,textarea,[tabindex]'))target.setAttribute('tabindex','-1');
 target.dataset.sectionFocus=routeInputModality;
 routeInputModality='programmatic';
 target.focus({preventScroll:true});
 target.addEventListener('blur',()=>{delete target.dataset.sectionFocus},{once:true});
 window.scrollTo({top:Math.max(0,window.scrollY+target.getBoundingClientRect().top-sectionNavOffset(nav)),behavior:'instant'});
 sectionNavJump={nav,id,y:window.scrollY};
 setCurrentSection(nav,id);
 scheduleSectionNavigation();
}
function listingSearch(id,query,handler,label){
 return '<div class="listing-search">'+signalMetricIcon('search')+'<input id="'+id+'" type="search" aria-label="'+esc(uiText(label))+'" placeholder="Search players…" data-ui-placeholder="Search players…" value="'+esc(query)+'" oninput="'+esc(handler)+'"></div>';
}
function listingFooter(infoId,paginationId,label,info,buttons){
 return '<div class="listing-footer"><span class="muted" id="'+infoId+'">'+esc(info)+'</span><div class="pagination" id="'+paginationId+'" role="navigation" aria-label="'+esc(uiText(label))+'">'+buttons+'</div></div>';
}
function nav(view){
 document.querySelectorAll(".nav-btn").forEach(b=>{
  const active=b.dataset.view===view;
  b.classList.toggle("active",active);
  if(active)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
 });
}
// Only explicitly approved, single-target aliases are resolved; split legacy
// histories deliberately fall through to the existing neutral route recovery.
// Exact registry routes take precedence over old analytical identifiers.
function assessmentRouteCandidates(id,data=D){
 const registry=data.assessmentRegistry,key=String(id);
 if(registry?.schemaVersion!==1||!Array.isArray(registry.assessments))return null;
 const direct=registry.assessments.find(a=>a.id===key);
 if(direct)return [direct];
 if(!registry.legacyRoutes||!Object.hasOwn(registry.legacyRoutes,key))return null;
 return registry.legacyRoutes[key].map(id=>registry.assessments.find(a=>a.id===id)).filter(Boolean).sort((a,b)=>Number(b.period==='current')-Number(a.period==='current')||a.label.localeCompare(b.label)||a.id.localeCompare(b.id));
}
function assessmentPublicId(p,data=D){
 const id=String(typeof p==='object'?p.id:p);
 return data.assessmentRegistry?.assessments?.find(a=>a.profileId===id)?.id||id;
}
function assessmentRouteChoice(candidates,href){
 return '<ul class="search-result-list">'+candidates.map(a=>'<li><a class="search-result-link" href="'+esc(href(a.id))+'"><span class="global-search-identity"><strong><bdi>'+esc(assessmentDisplayName(a))+'</bdi></strong>'+assessmentMetadataInline(a)+(a.profileId===null?'<small class="muted">'+esc(uiText('No recorded results'))+'</small>':'')+'</span>'+signalMetricIcon('chevronRight')+'</a></li>').join('')+'</ul>';
}
function ambiguousAssessmentView(candidates){
 nav('players');
 app.innerHTML='<section class="hero"><h1>'+esc(uiText('Choose an assessment'))+'</h1></section><section class="card search-results-card"><p class="muted">'+esc(uiText('This link refers to multiple assessments. Select the intended assessment.'))+'</p>'+assessmentRouteChoice(candidates,id=>'#player/'+encodeURIComponent(id))+'</section>';
 setPageTitle('Choose an assessment');
}
function emptyAssessmentView(a){
 nav('players');
 app.innerHTML='<section class="detail-head back-first player-profile-header">'+pageActionRow(detailBackButton('players'))+'<div>'+profileIdentityHeading(assessmentDisplayName(a),null,a)+'</div></section><section class="card"><h2>'+esc(uiText('Not rated'))+'</h2><p class="muted">'+esc(uiText('No recorded results for this assessment.'))+'</p><p class="muted">'+esc(uiText('At least three eligible results and all six comparable metrics are required.'))+'</p></section>';
 const related=assessmentHistorySection(a);
 if(related)app.insertAdjacentHTML('beforeend','<details class="card profile-character-family"><summary class="disclosure-row">'+esc(uiText('Characters & history'))+'</summary><div class="character-family-content">'+related+'</div></details>');
 setPageTitle(uiMessage('Player: {name}',{name:assessmentDisplayName(a)}));
}
function playerForPublicId(id,data=D){
 const key=String(id),candidates=assessmentRouteCandidates(key,data);
 if(candidates!==null)return candidates.length===1&&candidates[0].profileId!==null?data.players.find(p=>p.id===candidates[0].profileId):undefined;
 const direct=data.players.find(p=>String(p.id)===key);
 if(direct)return direct;
 const aliases=data.profileRedirects;
 if(data.eventMembership?.schemaVersion!==2||!aliases||!Object.hasOwn(aliases,key)||!reviewedParticipationProfile(data,aliases[key]))return undefined;
 return data.players.find(p=>String(p.id)===aliases[key]);
}
function playerById(id){try{return playerForPublicId(decodeURIComponent(id));}catch{return undefined;}}
function eventById(id){return D.events.find(e=>e.id===id);}
// One shared chart presentation lifecycle; the page controller owns navigation and redraw timing.
const {hideChartTooltip,resetChartTooltip,shortEventLabel,chartPercentageChange,percentagePointHelp,chartTooltipAttributes,chartMarkerSvg,syncReviewScrollHint,bindReviewScrollHints,bindSvgChartMarkers}=initializeChartUI(app);

// Shared analytical presentation; values and scope are supplied by each caller.
function recordedKpi(label,value,note,valueTone='',noteTone='',icon=''){
 return '<div class="dashboard-overview-item analytical-kpi"><span class="kpi-label">'+esc(uiText(label))+'</span><strong class="dashboard-overview-value '+esc(valueTone)+'">'+kpiValueIcon(icon)+esc(value)+'</strong><span class="kpi-note '+esc(noteTone)+'">'+esc(uiEventName(uiText(note)))+'</span></div>';
}
function chartSummary(value,caption,extraClass='',icon=''){
 return '<div class="chart-summary analytical-chart-summary '+esc(extraClass)+'"><strong>'+kpiValueIcon(icon)+esc(value)+'</strong><span class="muted">'+esc(uiText(caption))+'</span></div>';
}
function trendMetricBadge(change,unit='%',decimals=1,showPrefix=true,reference=''){
 const prefix=showPrefix?'<span class="trend-metric-prefix" data-ui-text="Change:">Change:</span> ':'';
 if(change===null||change===undefined||!Number.isFinite(change))return `<span class="trend-metric-badge neutral">${prefix}${esc(uiText('No comparison'))}</span>`;
 const rounded=Number(change.toFixed(decimals)),sign=rounded>0?'+':'',status=rounded>0?'positive':rounded<0?'negative':'neutral';
 const detail=[reference?uiMessage('Compared with {event}.',{event:uiEventName(reference)}):'',unit.trim()==='pp'?uiText(percentagePointHelp):uiText('Relative percentage change.')].filter(Boolean).join(' ');
 const hasHelp=unit.trim()==='pp'||reference;
 const help=hasHelp?' type="button" '+chartTooltipAttributes(uiText('Change'),sign+rounded.toFixed(decimals)+unit,detail):'';
 const tag=hasHelp?'button':'span';
 return `<${tag} class="trend-metric-badge ${status}"${help}>${prefix}${sign}${rounded.toFixed(decimals)}${unit}</${tag}>`;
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
 return '<span class="classification-label">'+classificationIcon(category)+'<span>'+esc(uiText((short?performanceShortLabels:performanceLabels)[category]))+'</span></span>';
}

let recentClassificationCache=null;
function recentPlayerPerformance(player){
 if(!recentClassificationCache){
  if(!historicalProfileCache)historicalProfileCache=buildHistoricalProfiles(D);
  recentClassificationCache=buildRecentProfiles(D,recentPerformanceEventWindow,historicalProfileCache.profiles);
 }
 return recentClassificationCache.get(String(player.id))||null;
}
function recentPerformancePlayers(){
 return orderRecentPerformancePlayers(D.players.map(recentPlayerPerformance),performanceCategories);
}

function classificationTransition(player){
 return buildClassificationTransition(player,playerRequirementScore(player),recentPlayerPerformance(player));
}
function transitionBadge(category,short=false){
 return '<span class="watchlist-status '+category+'">'+classificationLabel(category,short)+'</span>';
}
function performancePercent(number){
 return number.toLocaleString('en-US',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
}
// Shared proportional bars: ten equal cells, with an exact fractional final cell.
function analyticalBarSegments(value){
 const share=Number.isFinite(value)?Math.max(0,Math.min(100,value)):0;
 return Array.from({length:10},(_,i)=>'<span class="analytical-bar-segment" style="--bar-fill:'+Math.max(0,Math.min(100,share*10-i*100))+'%"></span>').join('');
}
function assessmentCoverage(rated,total,denominator,missingLabel,context=''){
 const unavailable=total-rated,share=total?100*rated/total:null;
 return '<div class="assessment-coverage"><div class="assessment-coverage-heading"><span class="kpi-label">'+esc(uiText('Assessment coverage'))+'</span><strong>'+(share===null?'—':performancePercent(share))+'</strong></div><div class="assessment-coverage-track segmented-analytical-bar" aria-hidden="true">'+analyticalBarSegments(share)+'</div><p class="muted assessment-coverage-note">'+esc(uiMessage(denominator==='baseline-qualified players'?'{rated} of {total} baseline-qualified players assessed · {unavailable} unavailable':denominator==='profiles'?'{rated} of {total} profiles assessed · {unavailable} not rated':'{rated} of {total} players assessed · {unavailable} not rated',{rated:fmt(rated),total:fmt(total),unavailable:fmt(unavailable)}))+'</p>'+(context?'<p class="muted assessment-coverage-note">'+esc(uiText(context))+'</p>':'')+'</div>';
}
// Dashboard and Signals present the same assessment population and thresholds.
function performanceSignalSummary(report,variant,coverageContext){
 const counts=signalOverviewCounts(report),dashboard=variant==='dashboard';
 const items=[['Players assessed',counts.assessed,'Comparable aggregate signal','neutral','assessedPlayers'],['Improving',counts.up,'At least +5 pp','positive','outcomeUp'],['Stable',counts.stable,'Between −5 and +5 pp','neutral','outcomeStable'],['Declining',counts.down,'At most −5 pp','negative','outcomeDown']];
 return '<section class="card performance-summary-card '+(dashboard?'dashboard-pulse-card':'signal-summary-card')+'" aria-labelledby="'+(dashboard?'dashboardPulseHeading':'signalSummaryHeading')+'"><div class="performance-summary-context"><span class="muted">'+(dashboard?esc(uiText('Latest event vs. previous 3'))+' · '+esc(uiEventName(report.events.at(-1).name)):esc(uiText('Comparable aggregate signals · six metrics')))+'</span>'+percentagePointInfo()+'</div><div class="dashboard-overview-strip performance-summary-strip '+(dashboard?'dashboard-pulse-strip':'signal-overview-strip')+'">'+items.map(([l,v,n,t,icon])=>recordedKpi(l,fmt(v),n,t,'',icon)).join('')+'</div>'+assessmentCoverage(counts.assessed,report.entries.length,'baseline-qualified players','unavailable',coverageContext)+'</section>';
}
// Dashboard-specific state and rendering are defined in dashboard.js.

/* Latest-event signals are independent of the historical listing period.
   Every metric has its own meaningful-change threshold; absence is not zero. */
/* Shared outline iconography for metric identity and additional signals. */
function percentagePointInfo(){
 return '<button type="button" class="profile-signals-info pp-info" '+chartTooltipAttributes(uiText('Percentage points'),'pp',uiText(percentagePointHelp))+'>'+signalMetricIcon('info')+'</button>';
}
function signalSigned(value,suffix){
 if(!Number.isFinite(value))return '—';
 return (value>0?'+':value<0?'−':'')+Math.abs(value).toFixed(1)+suffix;
}
/* Historical profile: independent metrics, no composite rating. Use the same
   eligible scoring records as the other player views and explicit sample limits. */

// Workbook data is a static document snapshot, replaced only on a full load.
// Share the read-only derived report across workspaces; never cache inside the pure builder.
let performanceSignalReportCache=null;
function performanceSignalReport(){
 if(performanceSignalReportCache===null)performanceSignalReportCache=buildPerformanceSignals(D);
 return performanceSignalReportCache;
}
let historicalProfileCache=null;
function historicalProfileFor(player){
 if(!historicalProfileCache)historicalProfileCache=buildHistoricalProfiles(D);
 return historicalProfileCache.profiles.get(String(player.id));
}
// Shared two-word radar labels: icon, first word, second word, optional value.
function radarAxisLabel(axis,x,y,value=null){
 const icon='<g class="profile-dna-icon '+axis.group+'" aria-hidden="true" transform="translate('+(x-7)+' '+(y-30)+') scale('+(14/24)+')">'+signalMetricIcons[axis.icon]+'</g>';
 return icon+'<text class="profile-dna-label '+axis.group+'" x="'+x+'" y="'+y+'" data-label-y="'+y+'" text-anchor="middle">'+uiMetricLines(axis).map((line,j)=>'<tspan x="'+x+'" dy="'+(j?13:0)+'">'+esc(line)+'</tspan>').join('')+(value===null?'':'<tspan class="profile-dna-value" x="'+x+'" dy="16">'+esc(value)+'</tspan>')+'</text>';
}
/* Momentum is a change measure, not another historical rating. All six
   comparable metrics are required; correlated volume axes share one weight. */
function performanceMomentumLabel(value,category){
 const below=category==='developing'||category==='underperformer';
 return !Number.isFinite(value)?'Unavailable':value>=5?(below?'Recovering':'Improving'):value<=-5?(below?'Deteriorating':'Declining'):(below?'Below expectations':'Stable');
}
function profileSelectedPeriod(player,period){
 if(period!=='recent')return historicalProfileFor(player);
 const recent=recentPlayerPerformance(player);
 return recent?.profile||{player,period:'recent',minimumEvents:2,eligible:false,count:0,axes:profileAxes.map(a=>({...a,value:null,score:null,evidence:'No eligible recent results'})),dnaScore:null,reliabilityScore:null,contributionScore:null};
}
function listingPagination(page,pages,handler){
 if(pages<=1)return '';
 const button=(target,label,disabled=false,current=false,ariaLabel='')=>'<button type="button" data-list-page="'+target+'"'+(current?' class="active" aria-current="page"':'')+(disabled?' disabled':'')+(ariaLabel?' aria-label="'+esc(ariaLabel)+'"':'')+' onclick="'+handler+'('+target+')">'+label+'</button>';
 const indices=Array.from({length:pages},(_,i)=>i).filter(i=>pages<=7||i===0||i===pages-1||Math.abs(i-page)<=1);
 let previous=-1;
 const numbers=indices.map(i=>{const gap=i-previous>1?'<span class="pagination-gap" aria-hidden="true">…</span>':'';previous=i;return gap+button(i,String(i+1),false,i===page,uiMessage('Page {number}',{number:uiNumber(i+1)}));}).join('');
 return button(page-1,'‹',page===0,false,uiText('Previous page'))+numbers+button(page+1,'›',page>=pages-1,false,uiText('Next page'));
}
// Preserve per-route view state for in-app Back navigation.
// Legacy Watchlist bookmarks now open the consolidated Players recent view.
function redirectLegacyRoutes(){
 const hash=location.hash;
 if(hash==='#events-beta-analysis'||hash==='#events-beta'){history.replaceState(history.state,'','#events');return true;}
 if(hash.startsWith('#event-beta/')){history.replaceState(history.state,'','#event/'+hash.slice('#event-beta/'.length));return true;}
 if(location.hash==='#trends'){
  history.replaceState(history.state,'','#signals');
  return true;
 }
 if(location.hash!=='#watchlist')return false;
 history.replaceState(history.state,'','#players');
 playersPeriod='recent';
 playersCategoryFilter='all';
 playerPageState='0';
 return true;
}
redirectLegacyRoutes();
const routeState=new Map();
let currentRouteKey=location.hash||'#dashboard';
const routeTrail=[currentRouteKey];
let routeTrailPosition=0;
const routeSession=Date.now().toString(36)+Math.random().toString(36).slice(2);
function markRouteHistory(){
 history.replaceState({...history.state,amRouteSession:routeSession,amRoutePosition:routeTrailPosition},'',location.href);
}
markRouteHistory();
if('scrollRestoration' in history)history.scrollRestoration='manual';
function saveRouteState(){
 routeState.set(currentRouteKey,{scrollY:window.scrollY,playerFilter:document.getElementById('playerFilter')?.value||'',playerPage:playerPageState||'0',playersPeriod,playersCategoryFilter,playersAssessmentScope,signalState:{...signalState},playerSort:{...playerSort},playerRecentSort:{...playerRecentSort},requirementFilter:document.getElementById('eventPlayersTable')?.dataset.requirementFilter||'all',tableSorts:Array.from(document.querySelectorAll('table[data-sort-col]')).map(t=>({id:t.id,col:Number(t.dataset.sortCol),dir:t.dataset.sortDir,type:t.querySelector('th.sortable[data-col="'+t.dataset.sortCol+'"]')?.dataset.type||'text'}))});
}
function restoreRouteState(key,restoreScroll=true){
 const state=routeState.get(key);
 if(state&&key==='#players'){playersPeriod=state.playersPeriod||'all';playersCategoryFilter=state.playersCategoryFilter||'all';playersAssessmentScope=state.playersAssessmentScope||'current';if(state.playerSort)playerSort={...state.playerSort};if(state.playerRecentSort)playerRecentSort={...state.playerRecentSort};playerPageState=state.playerPage;playersView(state.playerFilter)}
 if(state&&key==='#signals'&&state.signalState){Object.assign(signalState,state.signalState);signalsView()}
 for(const sort of state?.tableSorts||[]){
  // Event listings restore their own query, requirement filter, sort and page.
  if(sort.id==='eventPlayersTable')continue;
  const table=document.getElementById(sort.id);
  if(!table)continue;
  // Restore the saved direction explicitly, rather than toggling the current sort.
  sortTable(sort.id,sort.col,sort.type,{direction:sort.dir})
 }
 // Locale changes restore their own viewport anchor after rebuilding the
 // current route. Do not schedule a competing navigation-to-top in that case.
 if(restoreScroll===null)return;
 // Only actual history traversal restores the old scroll position. Guard the
 // deferred scroll against a newer navigation occurring before the next frame.
 const position=routeTrailPosition;
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(currentRouteKey===key&&routeTrailPosition===position)window.scrollTo(0,restoreScroll?(state?.scrollY||0):0);
 }));
}
function routeBackLabel(key){
 const name=String(key||'').replace(/^#/,'');
 if(name==='compare'||name.startsWith('compare?'))return 'Compare';
 if(name==='search'||name.startsWith('search?'))return 'Search results';
 if(name.startsWith('event/'))return 'Event detail';
 if(name.startsWith('player/'))return 'Player profile';
 return ({dashboard:'Dashboard',events:'Events',players:'Players',signals:'Signals'})[name]||'Dashboard';
}
function detailBackButton(fallback){
 const target=routeTrailPosition>0?routeTrail[routeTrailPosition-1]:fallback;
 return '<button type="button" class="back detail-back" onclick="goBack(\''+fallback+'\')"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m12 19-7-7 7-7M5 12h14"/></svg>'+esc(uiMessage('Back to {page}',{page:uiText(routeBackLabel(target))}))+'</button>';
}
function goBack(fallback){
 saveRouteState();
 if(routeTrailPosition>0)history.back();
 else location.hash=fallback;
}
function closeMobileMenu(){document.querySelector('.topbar')?.classList.remove('menu-open');document.getElementById('mobileMenuButton')?.setAttribute('aria-expanded','false')}
function setPageTitle(label){document.title=uiText(label)+' · '+uiText('Alliance Mobilization')+' · Kingdom 3662';}
function missingRoute(kind,destination){
 nav(destination);
 const label=destination==='players'?'Players':destination==='events'?'Events':'Dashboard';
 app.innerHTML='<section class="hero"><div><div class="eyebrow" data-ui-text="Navigation">Navigation</div><h1>'+esc(uiText(kind+' not found'))+'</h1><p class="sub" data-ui-text="This link may be outdated, incomplete or no longer available.">This link may be outdated, incomplete or no longer available.</p></div></section><section class="card route-recovery"><h2 data-ui-text="Find your way back">Find your way back</h2><p class="muted">'+esc(uiMessage('Use player search or return to {page} to continue.',{page:uiText(label)}))+'</p><a class="watchlist-filter" href="#'+destination+'">'+esc(uiMessage('Go to {page}',{page:uiText(label)}))+'</a></section>';
 setPageTitle(kind+' not found');
}
// Preserve actual focus for assistive technology; distinguish pointer-driven
// route focus from keyboard navigation, which retains a visible focus marker.
let routeInputModality='programmatic';
document.addEventListener('pointerdown',()=>{routeInputModality='pointer'},{capture:true});
document.addEventListener('keydown',e=>{if(!['Shift','Control','Alt','Meta'].includes(e.key))routeInputModality='keyboard'},{capture:true});
function focusRouteHeading(){
 const heading=app.querySelector('h1'),modality=routeInputModality;
 routeInputModality='programmatic';
 if(heading){
  heading.setAttribute('tabindex','-1');
  heading.dataset.routeFocus=modality;
  heading.focus({preventScroll:true});
  heading.addEventListener('blur',()=>{delete heading.dataset.routeFocus},{once:true});
 }else app.focus({preventScroll:true});
}

/* Comparison presentation reuses the established profile and event calculations. */
/* Crawler-readable sharing links. Keep hash navigation and route state unchanged.
   UTF-8 hex tokens are filesystem-safe and reversible, even for decorated names. */
function shareIdentity(id){
 return Array.from(new TextEncoder().encode(String(id)),b=>b.toString(16).padStart(2,'0')).join('');
}
function pageShareUrl(){
 const h=location.hash.slice(1)||'dashboard';
 if(h==='compare'||h.startsWith('compare?')){
  const state=compareState(),query=new URLSearchParams(compareUrl(state).split('?')[1]);
  query.delete('mode');
  const url=new URL('share/compare/'+state.mode+'/',location.href);
  url.search=query.toString();return url.href;
 }
 if(h.startsWith('player/')){
  let key;try{key=decodeURIComponent(h.slice(7))}catch{return null}
  const candidates=assessmentRouteCandidates(key);
  if(candidates?.length)return new URL('share/player/'+shareIdentity(candidates.length===1?candidates[0].id:key)+'/',location.href).href;
  const p=playerById(h.slice(7));if(p)return new URL('share/player/'+shareIdentity(assessmentPublicId(p))+'/',location.href).href;
 }
 if(h.startsWith('event/')){
  const e=eventById(h.slice(6));if(e)return new URL('share/event/'+shareIdentity(e.id)+'/',location.href).href;
 }
 if(h==='search'||h.startsWith('search?'))return new URL(location.href).href;
 if(['dashboard','events','players','signals'].includes(h))return new URL('share/'+h+'/',location.href).href;
 return null;
}
function pageShareAction(comparison=false,disabled=false){
 const label=esc(uiText(comparison?'Copy comparison link':'Copy page link'));
 return '<div class="page-share-action"><button type="button" class="watchlist-filter page-action-button page-action-copy" '+(comparison?'id="compareCopy"':'data-copy-page')+(disabled?' disabled':'')+' aria-label="'+label+'" title="'+label+'">'+signalMetricIcon('link')+'</button><span class="muted page-share-status" '+(comparison?'id="compareStatus"':'')+' role="status"></span></div>';
}
function pageActionRow(back='',compare='',share=pageShareAction()){
 return '<div class="page-action-row">'+back+'<div class="detail-title-actions">'+compare+share+'</div></div>';
}
async function copyShareLink(status,url){
 if(!status||!url)return;
 status.replaceChildren();
 try{await navigator.clipboard.writeText(url);status.textContent=uiText('Link copied');
  const button=status.parentElement.querySelector('.page-action-copy');
  if(button){button.innerHTML=signalMetricIcon('check');clearTimeout(button.copyFeedbackTimer);button.copyFeedbackTimer=setTimeout(()=>{if(button.isConnected)button.innerHTML=signalMetricIcon('link');},1800);}
 }
 catch{
  // Preserve the richer URL even when clipboard access is unavailable.
  const label=document.createElement('span');label.textContent=uiText('Copy this share link:')+' ';
  const field=document.createElement('input');field.type='text';field.readOnly=true;field.value=url;field.setAttribute('aria-label',uiText('Share link'));
  status.append(label,field);field.focus();field.select();
 }
}
app.addEventListener('click',e=>{
 const button=e.target.closest('[data-copy-page]');if(!button)return;
 copyShareLink(button.parentElement.querySelector('.page-share-status'),pageShareUrl());
});

// Compare workspace functions are defined in compare.js; interaction and route lifecycle remain here.
function updateCompare(patch,focus){
 const s={...compareState(),...patch};
 s.unresolvedRoutes={...s.unresolvedRoutes};for(const side of compareSides)if(Object.hasOwn(patch,side))delete s.unresolvedRoutes[side];
 const seen=new Set();for(const side of compareSides){if(s[side]&&seen.has(s[side]))s[side]='';if(s[side])seen.add(s[side]);}
 if(s.c)s.third=true;
 const keepAnalysis=s.mode==='events'&&!!app.querySelector('.compare-quality-details[open]')&&!('mode' in patch);
 const oldKey=currentRouteKey,url=compareUrl(s),y=scrollY;
 history.replaceState(history.state,'',url);
 currentRouteKey=url;routeTrail[routeTrailPosition]=url;
 if(oldKey!==url&&routeState.has(oldKey))routeState.delete(oldKey);
 resetChartTooltip();
 compareView();
 if(keepAnalysis){const details=app.querySelector('.compare-quality-details');if(details)details.open=true;}
 // replaceState bypasses route(); normalize and observe the newly rendered charts before paint.
 bindSvgChartMarkers();
 if(focus)document.querySelector(focus)?.focus({preventScroll:true});
 window.scrollTo({top:y,behavior:'instant'});
 scheduleSectionNavigation();
}
app.addEventListener('input',e=>{
 const input=e.target.closest('[data-compare-search]');if(!input||e.isComposing)return;
 renderComparePicker(input,input.value);
});
app.addEventListener('compositionend',e=>{
 const input=e.target.closest('[data-compare-search]');if(input)renderComparePicker(input,input.value);
});
app.addEventListener('click',e=>{
 const input=e.target.closest('[data-compare-search]');
 if(input&&input.getAttribute('aria-expanded')!=='true'){
  renderComparePicker(input,'');input.select();return;
 }
 const close=e.target.closest('[data-compare-close]');if(close){const field=close.closest('.compare-combobox-wrap').querySelector('[data-compare-search]');closeComparePicker(field);field.focus({preventScroll:true});return;}
 const option=e.target.closest('[data-compare-option]');
 if(option){const field=option.closest('.compare-combobox-wrap').querySelector('[data-compare-search]');chooseCompareOption(field,option.dataset.compareOption)}
});
app.addEventListener('pointerdown',e=>{if(e.target.closest('[data-compare-option],[data-compare-close]'))e.preventDefault()});
app.addEventListener('keydown',e=>{
 const input=e.target.closest('[data-compare-search]');if(!input||e.isComposing)return;
 const open=input.getAttribute('aria-expanded')==='true';
 if(e.key==='Escape'){if(open){e.preventDefault();e.stopPropagation();closeComparePicker(input)}return}
 if(e.key==='Tab'){if(open)closeComparePicker(input);return}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
  e.preventDefault();if(!open)renderComparePicker(input,'');moveCompareActive(input,e.key==='ArrowDown'?1:-1);return;
 }
 if(e.key==='Enter'){
  e.preventDefault();if(!open){renderComparePicker(input,'');return}
  const active=document.getElementById(input.getAttribute('aria-activedescendant')),list=document.getElementById(input.getAttribute('aria-controls'));
  const options=[...list.querySelectorAll('[data-compare-option]:not(.compare-option-clear)')],exactMatches=options.filter(o=>o.querySelector('strong')?.textContent===input.value.trim()),exact=exactMatches.length===1?exactMatches[0]:null;
  const choice=active||exact||(options.length===1?options[0]:null);
  if(choice)chooseCompareOption(input,choice.dataset.compareOption);
 }
});
app.addEventListener('focusout',e=>{
 const input=e.target.closest('[data-compare-search]');if(input&&input.getAttribute('aria-expanded')==='true'&&!input.closest('.compare-combobox-wrap').contains(e.relatedTarget))closeComparePicker(input);
});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.compare-combobox-wrap'))closeComparePickers()});
function refreshOpenComparePicker(){syncComparePickerGeometry(app.querySelector('[data-compare-search][aria-expanded="true"]'));}
window.addEventListener('resize',refreshOpenComparePicker);window.visualViewport?.addEventListener('resize',refreshOpenComparePicker);window.visualViewport?.addEventListener('scroll',refreshOpenComparePicker);
app.addEventListener('click',async e=>{
 const button=e.target.closest('[data-compare-key],[data-compare-swap],#compareCopy,#compareAdd,#compareRemove,[data-compare-series-toggle]');if(!button||button.disabled)return;
 const key=button.dataset.compareKey,value=button.dataset.compareValue;
 if(key==='mode'){
  const s=compareState();
  if(s.mode!==value)updateCompare({mode:value,a:'',b:'',c:'',third:false},'[data-compare-key="mode"][data-compare-value="'+value+'"]');
 }else if(key)updateCompare({[key]:value},'[data-compare-key="'+key+'"][data-compare-value="'+value+'"]');
 else if(button.dataset.compareSwap){
  const s=compareState(),[left,right]=button.dataset.compareSwap;updateCompare({[left]:s[right],[right]:s[left]},'#'+button.id);
 }else if(button.id==='compareAdd'){
  updateCompare({third:true},'#compare-c');
 }else if(button.id==='compareRemove'){
  updateCompare({c:'',third:false},'#compareAdd');
 }else if(button.dataset.compareSeriesToggle){
  const side=button.dataset.compareSeriesToggle,card=button.closest('.compare-player-radar-card'),shown=button.getAttribute('aria-pressed')==='true';
  if(shown&&card.querySelectorAll('[data-compare-series-toggle][aria-pressed="true"]').length===1)return;
  button.setAttribute('aria-pressed',String(!shown));
  button.innerHTML=signalMetricIcon(shown?'eyeOff':'attention')+'<span>'+esc(uiText(shown?'Hidden':'Shown'))+'</span>';
  const state=compareState(),a=compareSubject(state.mode,state.a),b=compareSubject(state.mode,state.b),c=compareSubject(state.mode,state.c);
  const subject={a,b,c}[side];if(subject)button.setAttribute('aria-label',uiMessage(shown?'Show {name} on radar':'Hide {name} on radar',{name:subject.currentName}));
  const players=[a,b,...(c?[c]:[])],visible=[...card.querySelectorAll('[data-compare-series-toggle][aria-pressed="true"]')].map(control=>control.dataset.compareSeriesToggle);
  resetChartTooltip();
  card.querySelector('.compare-radar').outerHTML=compareRadar(players.map(p=>profileSelectedPeriod(p,state.period)),a,b,c,visible);
  // Replacing an SVG also replaces its measured label layout and observer registration.
  bindSvgChartMarkers();
 }else if(button.id==='compareCopy'){
  await copyShareLink(document.getElementById('compareStatus'),pageShareUrl());
 }
});

function route(){
 resetChartTooltip();closeGlobalSearch();
 const h=location.hash.replace(/^#/,'');
 if(h==='search'||h.startsWith('search?')){const q=new URLSearchParams(h.split('?')[1]||'');searchResultsView(q.get('q')||'',q.get('scope')||'all');setPageTitle('Search results');}
 else if(h==='compare'||h.startsWith('compare?')){compareView();}
 else if(h.startsWith('player/')){
  const id=h.slice(7);let candidates=null;try{candidates=assessmentRouteCandidates(decodeURIComponent(id))}catch{}
  const player=playerById(id);
  if(candidates?.length>1)ambiguousAssessmentView(candidates);
  else if(candidates?.length===1&&candidates[0].profileId===null)emptyAssessmentView(candidates[0]);
  else if(player){playerView(id);setPageTitle(uiMessage('Player: {name}',{name:profileDisplayName(player)}));}
  else missingRoute('Player','players');
 }else if(h.startsWith('event/')){
  const id=h.slice(6),event=eventById(id);
  if(event){eventView(id);setPageTitle(uiMessage('Event: {name}',{name:uiEventName(event.name)}));}
  else missingRoute('Event','events');
 }else if(h==='players'){playersView();setPageTitle('Players');}
 else if(h==='events'){eventsView();setPageTitle('Events');}

 else if(h==='signals'){signalsView();setPageTitle('Signals');}
 else if(!h||h==='dashboard'){dashboard();setPageTitle('Dashboard');}
 else missingRoute('Page','dashboard');
 closeMobileMenu();
 // Chart nodes were just replaced by view rendering; observe the fresh SVGs.
 requestAnimationFrame(bindSvgChartMarkers);
}
// Enhance the static navigation and search with the shared icon registry.
const navigationIcons={dashboard:'dashboard',events:'calendar',players:'users',signals:'signal',compare:'compare'};
document.querySelectorAll('.nav-btn').forEach(button=>{
 const key=navigationIcons[button.dataset.view];
 if(key)button.insertAdjacentHTML('afterbegin',signalMetricIcon(key));
});
document.querySelector('.search-wrap')?.insertAdjacentHTML('afterbegin',signalMetricIcon('search','search-icon'));
document.querySelectorAll('.nav-btn').forEach(link=>link.addEventListener('click',e=>{
 // Let native links handle navigation, including modified clicks and new tabs.
 if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 closeMobileMenu();
 if(location.hash===link.hash){e.preventDefault();window.scrollTo(0,0);focusRouteHeading();}
}));
document.getElementById('mobileMenuButton')?.addEventListener('click',()=>{
 const open=document.querySelector('.topbar').classList.toggle('menu-open');
 document.getElementById('mobileMenuButton').setAttribute('aria-expanded',String(open));
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&document.querySelector('.topbar')?.classList.contains('menu-open')){
  closeMobileMenu();document.getElementById('mobileMenuButton')?.focus();
 }
});
document.addEventListener('click',e=>{
 if(document.querySelector('.topbar')?.classList.contains('menu-open')&&!e.target.closest('.topbar'))closeMobileMenu();
});
// Search every canonical identity, independently of the directory's filters.
const globalSearch=document.getElementById('globalSearch'),globalSearchPopup=document.getElementById('globalSearchPopup'),globalSearchResults=document.getElementById('globalSearchResults'),globalSearchStatus=document.getElementById('globalSearchStatus');
let globalSearchMatches=[],globalSearchActive=-1;
function governorSearchMatches(query,includeEmpty=true){
 const empty=includeEmpty?(D.assessmentRegistry?.assessments||[]).filter(a=>a.profileId===null).map(a=>({id:a.id,currentName:a.label,names:[a.label],events:[]})):[];
 return [...D.players,...empty].flatMap(player=>{
  const match=profileNameSearchMatch(player,query);
  return match?[{player,...match}]:[];
 }).sort((a,b)=>a.score-b.score||assessmentSearchPriority(a.player)-assessmentSearchPriority(b.player)||a.player.currentName.localeCompare(b.player.currentName)||String(a.player.id).localeCompare(String(b.player.id)));
}
// Group without combining identities. The group containing the highest-ranked match comes first.
function identityMatchGroups(matches, getPlayer=x=>x.player){
 const groups=new Map();
 for(const match of matches){
  const a=assessmentForPlayer(getPlayer(match)),key=a?.period==='historical'?'historical':a?.period==='current'?'current':'unqualified';
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(match);
 }
 return [...groups].map(([key,items])=>({key,label:key==='historical'?'Previous profiles':key==='current'?'Current profiles':'Unqualified profiles',items}));
}
function identityResultContent(player,former=null){
 const a=assessmentForPlayer(player),role=({main:'Main character',farm:'Farm character',secondary:'Secondary character'})[a?.role]||'Character role not established';
 const detail=[uiText(role)];
 // A group identifies the period; a previous row must also preserve the operation context.
 if(a?.period==='historical')detail.push(uiText(a.operation==='individual'?'Previous individual performance profile':a.operation==='joint'?'Previous joint performance profile':'Previous assessment'));
 else if(a?.operation==='joint')detail.push(uiText('Jointly operated'));
 if(a?.operation==='unqualified')detail.push(uiText('Unqualified operation'));
 if(a?.profileId===null)detail.push(uiText('No recorded results'));
 return '<span class="identity-result-symbol">'+profileRoleSymbol(a)+'</span><span class="global-search-identity"><strong><bdi>'+esc(profileDisplayName(player))+'</bdi></strong><small>'+esc(detail.join(' · '))+'</small>'+(former?'<small>'+esc(uiText('Matched former name:'))+' <bdi>'+esc(former)+'</bdi></small>':'')+'</span>';
}
function identityResultGroupHeading(label,count){
 return '<span class="identity-result-group-heading"><span>'+esc(uiText(label))+'</span><span>'+esc(uiNumber(count))+'</span></span>';
}
function closeGlobalSearch(){
 globalSearchPopup.hidden=true;globalSearch.setAttribute('aria-expanded','false');globalSearch.removeAttribute('aria-activedescendant');globalSearchActive=-1;
}
function setGlobalSearchActive(index){
 const options=[...globalSearchResults.querySelectorAll('[role="option"]')];
 globalSearchActive=index<0?-1:Math.min(index,options.length-1);
 options.forEach((option,i)=>option.setAttribute('aria-selected',String(i===globalSearchActive)));
 if(globalSearchActive>=0){
  globalSearch.setAttribute('aria-activedescendant',options[globalSearchActive].id);
  options[globalSearchActive].scrollIntoView({block:'nearest'});
 }else globalSearch.removeAttribute('aria-activedescendant');
}
function renderGlobalSearch(){
 const query=globalSearch.value.trim();if(!query){closeGlobalSearch();return}
 const matches=governorSearchMatches(query),groups=identityMatchGroups(matches.slice(0,6));
 globalSearchMatches=groups.flatMap(g=>g.items);
 globalSearchStatus.textContent=matches.length?uiMessage('{count} matching profiles',{count:uiNumber(matches.length)}):uiText('No matching profiles');
 let i=0;
 globalSearchResults.innerHTML=groups.map(g=>'<div class="identity-result-group" role="group" aria-label="'+esc(uiText(g.label))+'">'+identityResultGroupHeading(g.label,g.items.length)+g.items.map(({player,former})=>'<div id="globalSearchOption-'+i+'" role="option" aria-selected="false" class="global-search-option identity-result-row" data-global-option="'+i+++'">'+identityResultContent(player,former)+signalMetricIcon('chevronRight')+'</div>').join('')+'</div>').join('')+'<div id="globalSearchOption-'+globalSearchMatches.length+'" role="option" aria-selected="false" class="global-search-option global-search-all" data-global-option="'+globalSearchMatches.length+'">'+esc(uiText('View all matching profiles'))+' <span aria-hidden="true">→</span></div>';
 globalSearchPopup.hidden=false;globalSearch.setAttribute('aria-expanded','true');setGlobalSearchActive(-1);
}
function searchResultsRoute(query,scope='all'){
 const q=new URLSearchParams({q:String(query).trim()});if(['current','historical','unqualified'].includes(scope))q.set('scope',scope);
 return '#search?'+q.toString();
}
function submitPlayerSearch(query,scope='all'){
 const destination=searchResultsRoute(query,scope);
 closeGlobalSearch();
 if(location.hash===destination){searchResultsView(String(query).trim(),scope);window.scrollTo(0,0);focusRouteHeading()}
 else location.hash=destination;
}
function searchResultsView(query,scope='all'){
 nav('search');
 const all=governorSearchMatches(query),groups=identityMatchGroups(all),valid=['current','historical','unqualified'];
 if(!valid.includes(scope))scope='all';
 const shown=groups.filter(g=>scope==='all'||g.key===scope),matches=shown.flatMap(g=>g.items);
 const rows=shown.map(g=>'<section class="search-results-group" aria-label="'+esc(uiText(g.label))+'"><h2 class="search-group-title">'+identityResultGroupHeading(g.label,g.items.length)+'</h2><ul class="search-result-list">'+g.items.map(({player,former})=>'<li><a class="search-result-link identity-result-row" href="#player/'+encodeURIComponent(assessmentPublicId(player))+'">'+identityResultContent(player,former)+signalMetricIcon('chevronRight')+'</a></li>').join('')+'</ul></section>').join('');
 const scopes=[['all','All profiles'],['current','Current profiles'],['historical','Previous profiles'],['unqualified','Unqualified profiles']];
 const filters=scopes.filter(([key])=>key!=='unqualified'||groups.some(g=>g.key===key)||scope===key).map(([key,label])=>'<a class="watchlist-filter'+(scope===key?' active':'')+'" '+(scope===key?'aria-current="true"':'')+' href="'+esc(searchResultsRoute(query,key))+'">'+esc(uiText(label))+'</a>').join('');
 app.innerHTML='<section class="hero"><div><div class="eyebrow">'+esc(uiText('Player index'))+'</div><h1>'+esc(uiText('Search results'))+'</h1><p class="sub">'+esc(uiMessage('Matching profiles for “{query}”',{query}))+'</p></div>'+pageShareAction()+'</section>'+
 '<section class="card search-results-card" aria-label="'+esc(uiText('Search results'))+'"><form id="searchResultsForm" class="search-results-form"><label class="search-results-label" for="searchResultsQuery">'+esc(uiText('Search players'))+'</label><input id="searchResultsQuery" type="search" value="'+esc(query)+'" placeholder="'+esc(uiText('Search…'))+'"><button type="submit" class="watchlist-filter">'+signalMetricIcon('search')+' '+esc(uiText('Search players'))+'</button></form><div class="watchlist-filters search-results-scopes" role="group" aria-label="'+esc(uiText('Assessment scope'))+'">'+filters+'</div><p class="muted" id="searchResultsCount" role="status">'+esc(matches.length?uiMessage('{count} matching profiles',{count:uiNumber(matches.length)}):uiText('No matching profiles'))+'</p>'+
 (matches.length?rows:'<p class="muted">'+esc(uiText('No matching profiles. Try a different name or clear the filters.'))+'</p>')+
 '<a class="search-directory-link" href="#players">'+esc(uiText('Player directory'))+'</a></section>';
 document.getElementById('searchResultsForm').addEventListener('submit',e=>{e.preventDefault();submitPlayerSearch(document.getElementById('searchResultsQuery').value,scope)});
}
function chooseGlobalSearch(index){
 const match=globalSearchMatches[index],query=globalSearch.value.trim();
 closeGlobalSearch();closeMobileMenu();saveRouteState();
 if(match){
  const destination='#player/'+encodeURIComponent(assessmentPublicId(match.player));
  if(location.hash===destination){focusRouteHeading();window.scrollTo(0,0)}
  else location.hash=destination;
 }else{
  submitPlayerSearch(query);
 }
}
globalSearch.addEventListener('input',renderGlobalSearch);
globalSearch.addEventListener('focus',renderGlobalSearch);
globalSearch.addEventListener('keydown',e=>{
 if(e.isComposing)return;
 if(e.key==='Escape'){if(!globalSearchPopup.hidden){e.preventDefault();e.stopPropagation();closeGlobalSearch()}return}
 if(e.key==='Tab'){closeGlobalSearch();return}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
  if(!globalSearch.value.trim())return;
  e.preventDefault();if(globalSearchPopup.hidden)renderGlobalSearch();
  const length=globalSearchMatches.length+1,step=e.key==='ArrowDown'?1:-1;
  setGlobalSearchActive(globalSearchActive<0?(step===1?0:length-1):(globalSearchActive+step+length)%length);return;
 }
 if(e.key==='Enter'){e.preventDefault();if(globalSearchPopup.hidden&&globalSearch.value.trim())renderGlobalSearch();chooseGlobalSearch(globalSearchActive<0?globalSearchMatches.length:globalSearchActive)}
});
// Activate a completed touch directly, not the optional synthetic click
// that mobile browsers may discard when their virtual keyboard dismisses.
let globalSearchGesture=null;
function searchOptionAt(target){return target instanceof Element?target.closest('[data-global-option]'):null}
function startSearchGesture(id,x,y,option){
 if(!option||globalSearchPopup.hidden)return;
 globalSearchGesture={id,x,y,index:Number(option.dataset.globalOption),scrollTop:globalSearchPopup.scrollTop,moved:false};
}
function moveSearchGesture(id,x,y){
 const g=globalSearchGesture;
 if(g&&g.id===id&&Math.hypot(x-g.x,y-g.y)>10)g.moved=true;
}
function finishSearchGesture(id,x,y,cancelled=false){
 const g=globalSearchGesture;if(!g||g.id!==id)return false;
 globalSearchGesture=null;
 const hit=searchOptionAt(document.elementFromPoint(x,y));
 const tapped=!cancelled&&!g.moved&&Math.hypot(x-g.x,y-g.y)<=10&&Math.abs(globalSearchPopup.scrollTop-g.scrollTop)<=2&&hit&&Number(hit.dataset.globalOption)===g.index&&!globalSearchPopup.hidden;
 if(tapped){globalSearch.blur();chooseGlobalSearch(g.index);return true;}
 return false;
}
// Touch events are the primary mobile path (including Safari). Keep pointer
// handlers for mouse/pen, with native click as the accessibility fallback.
globalSearchResults.addEventListener('touchstart',e=>{
 if(e.touches.length!==1){globalSearchGesture=null;return;}
 const t=e.changedTouches[0];startSearchGesture(t.identifier,t.clientX,t.clientY,searchOptionAt(e.target));
},{capture:true,passive:true});
globalSearchResults.addEventListener('touchmove',e=>{
 for(const t of e.changedTouches)moveSearchGesture(t.identifier,t.clientX,t.clientY);
},{passive:true});
globalSearchResults.addEventListener('touchend',e=>{
 for(const t of e.changedTouches)if(finishSearchGesture(t.identifier,t.clientX,t.clientY)){if(e.cancelable)e.preventDefault();break;}
},{capture:true,passive:false});
globalSearchResults.addEventListener('touchcancel',()=>{globalSearchGesture=null});
globalSearchResults.addEventListener('pointerdown',e=>{
 if(e.pointerType==='mouse'&&searchOptionAt(e.target))e.preventDefault();
},true);
globalSearchResults.addEventListener('click',e=>{
 const option=searchOptionAt(e.target);
 if(option&&!globalSearchPopup.hidden)chooseGlobalSearch(Number(option.dataset.globalOption));
});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.search-wrap')){globalSearchGesture=null;closeGlobalSearch()}});
document.addEventListener('touchstart',e=>{if(!e.target.closest('.search-wrap')){globalSearchGesture=null;closeGlobalSearch()}},{capture:true,passive:true});
// Blur alone is not dismissal on touch devices. The keyboard can close before
// touchend, and removing the hit target here would lose that selection.
// Outside interaction, Escape, Tab and route changes still close the popup.
globalSearch.addEventListener('blur',()=>{if(!matchMedia('(any-pointer:coarse)').matches&&!globalSearchGesture)closeGlobalSearch()});
document.getElementById('skipToContent').addEventListener('click',()=>{focusRouteHeading();window.scrollTo(0,0)});
function updateLocalizedFooter(){document.getElementById('footerUpdated').textContent=D.updatedFromWorkbook?uiEventName(D.updatedFromWorkbook):uiText('No recorded event')}
updateLocalizedFooter();
// Locale selection is a presentation change, not a navigation. Capture the
// view before the localization notice/header can change its geometry.
let pendingLocaleView=null,localeMenuPosition=null,localeViewRevision=0;
function localeNodeAddress(el){
 if(!el||!app.contains(el))return null;
 const path=[];let node=el;
 while(node!==app&&!node.id){
  const parent=node.parentElement;if(!parent)return null;
  path.unshift({index:[...parent.children].indexOf(node),tag:node.tagName});
  node=parent;
 }
 return {id:node===app?null:node.id,path,tag:el.tagName};
}
function localeNodeAt(address){
 if(!address)return null;
 let node=address.id?document.getElementById(address.id):app;
 if(!node||!app.contains(node))return null;
 for(const step of address.path){
  node=node.children[step.index];
  if(!node||node.tagName!==step.tag)return null;
 }
 return node.tagName===address.tag?node:null;
}
function localeViewportAnchor(){
 if(window.scrollY<2)return null;
 const rect=app.getBoundingClientRect();
 const header=document.querySelector('.topbar')?.getBoundingClientRect(),nav=app.querySelector(':scope > .in-page-navigation')?.getBoundingClientRect();
 const sticky=Math.max(0,header?.bottom||0,nav&&nav.top<=(header?.bottom||0)+2?nav.bottom:0);
 const y=Math.min(innerHeight-1,sticky+12);
 const left=Math.max(0,rect.left),right=Math.min(innerWidth,rect.right);
 // Prefer an actual visible heading or disclosure header at the reading
 // edge over a giant enclosing section or an obscured hit-test result.
 const visible=[...app.querySelectorAll('h1,h2,h3,h4,summary')].filter(el=>!el.closest('.in-page-navigation')&&el.checkVisibility()).map(el=>({el,rect:el.getBoundingClientRect()})).filter(x=>x.rect.bottom>sticky&&x.rect.top<innerHeight&&x.rect.height>0);
 const nearest=visible.sort((a,b)=>Math.abs(a.rect.top-y)-Math.abs(b.rect.top-y))[0];
 if(nearest&&Math.abs(nearest.rect.top-y)<=Math.min(96,innerHeight*.18)){
  const address=localeNodeAddress(nearest.el);if(address)return {address,top:nearest.rect.top};
 }
 // Use a real visible content block near the reading edge. The structural
 // address and stable IDs are language independent, unlike rendered labels.
 for(const x of [left+(right-left)*.3,left+(right-left)*.6,left+12]){
  if(x<0||x>=innerWidth)continue;
  const hit=document.elementsFromPoint(x,y).find(n=>app.contains(n)&&!n.closest('.in-page-navigation'));
  const anchor=hit?.closest('summary,tr,li,h1,h2,h3,h4,p,.character-family-featured,.identity-history-item,section');
  if(anchor&&app.contains(anchor)&&anchor.checkVisibility()){
   const address=localeNodeAddress(anchor);
   if(address)return {address,top:anchor.getBoundingClientRect().top};
  }
 }
 return null;
}
function captureLocaleView(){
 const nodes=selector=>[...app.querySelectorAll(selector)];
 return {key:currentRouteKey,trail:routeTrailPosition,y:window.scrollY,x:window.scrollX,anchor:localeViewportAnchor(),focus:document.activeElement,
  disclosures:nodes('details').map(el=>({address:localeNodeAddress(el),open:el.open})),
  characterQueries:nodes('.identity-character-search').map(el=>({address:localeNodeAddress(el),value:el.value,preSearchOpen:el.closest('.identity-character-list')?.dataset.preSearchOpen})),
  scrollers:nodes('*').filter(el=>el.scrollLeft||el.scrollTop).map(el=>({address:localeNodeAddress(el),left:el.scrollLeft,top:el.scrollTop}))};
}
function restoreLocaleView(view){
 // Restore exact open AND closed states, even for nested hidden disclosures.
 for(const item of view.disclosures){const el=localeNodeAt(item.address);if(el?.tagName==='DETAILS')el.open=item.open;}
 for(const item of view.characterQueries){
  const el=localeNodeAt(item.address);if(!el?.matches('.identity-character-search'))continue;
  const root=el.closest('.identity-character-list');
  if(item.preSearchOpen!==undefined)root.dataset.preSearchOpen=item.preSearchOpen;
  el.value=item.value;filterCharacterList(el);
 }
 // Search restoration may open a nested batch; retain the user's exact state.
 for(const item of view.disclosures){const el=localeNodeAt(item.address);if(el?.tagName==='DETAILS')el.open=item.open;}
 for(const el of app.querySelectorAll('.character-family-more'))syncCharacterMore(el);
 for(const el of app.querySelectorAll('.profile-participation-history'))syncParticipationYears(el);
 for(const item of view.scrollers){const el=localeNodeAt(item.address);if(el){el.scrollLeft=item.left;el.scrollTop=item.top;}}
 const place=()=>{
  const el=localeNodeAt(view.anchor?.address);
  const target=el?.checkVisibility()?window.scrollY+el.getBoundingClientRect().top-view.anchor.top:view.y;
  window.scrollTo({top:target,left:view.x,behavior:'instant'});
 };
 place();
 // The language control owns focus after selection; refocusing its radio
 // while the popup is still open can cause native scroll in some engines.
 if(view.focus?.isConnected&&!view.focus.closest('#languageControl'))view.focus.focus({preventScroll:true});
 // Chart binding and localized layout may settle on the following frame.
 // Guard against a newer language choice or actual route navigation.
 const revision=++localeViewRevision;
 // The sticky picker is now closed. Prevent browser scroll anchoring from
 // competing with our explicit restoration while the rebuilt view settles.
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(revision!==localeViewRevision)return;
  if(view.key===currentRouteKey&&view.trail===routeTrailPosition){place();scheduleSectionNavigation();}
  document.documentElement.removeAttribute('data-locale-transition');
 }));
}
document.addEventListener('am:languagecontrolstart',()=>{
 // Pointer, keyboard and programmatic activation all use the same snapshot.
 // Do not replace it when the picker receives focus or opens.
 if(localeMenuPosition?.key===currentRouteKey&&localeMenuPosition.trail===routeTrailPosition)return;
 localeMenuPosition={key:currentRouteKey,trail:routeTrailPosition,y:window.scrollY,x:window.scrollX,anchor:localeViewportAnchor()};
 document.documentElement.setAttribute('data-locale-transition','');
});
document.addEventListener('am:beforelanguagechange',()=>{
 pendingLocaleView=captureLocaleView();
 // Opening or focusing the sticky language popup may cause browser-native
 // scrolling before the change event. Preserve the pre-picker reading view.
 if(localeMenuPosition?.key===currentRouteKey&&localeMenuPosition.trail===routeTrailPosition){
  Object.assign(pendingLocaleView,{y:localeMenuPosition.y,x:localeMenuPosition.x,anchor:localeMenuPosition.anchor});
 }
 localeMenuPosition=null;
 document.documentElement.setAttribute('data-locale-transition','');
 saveRouteState();
});
document.addEventListener('am:languagecontrolend',()=>{
 localeMenuPosition=null;
 if(!pendingLocaleView&&!document.getElementById('languageControl')?.open){
  // If a language transition is in progress, its own settled frame clears
  // the anchoring guard. A dismissed picker needs no persistent state.
  const revision=localeViewRevision;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(revision===localeViewRevision&&!document.getElementById('languageControl')?.open)document.documentElement.removeAttribute('data-locale-transition');
  }));
 }
});
document.addEventListener('am:languagechange',()=>{
 const view=pendingLocaleView||captureLocaleView();pendingLocaleView=null;
 if(!routeState.has(currentRouteKey))saveRouteState();
 route();restoreRouteState(currentRouteKey,null);updateLocalizedFooter();restoreLocaleView(view);
});
document.addEventListener('click',e=>{
 const th=e.target.closest('th.sortable');
 if(th){if(th.dataset.table==='playersTable')sortPlayers(Number(th.dataset.col));else sortTable(th.dataset.table,Number(th.dataset.col),th.dataset.type)}
 const link=e.target.closest('a[href^="#"],[onclick*="location.hash"],[onclick*="goBack"],.brand,.nav-btn');
 if(link)saveRouteState();
},true);
window.addEventListener('hashchange',()=>{
 saveRouteState();
 const redirected=redirectLegacyRoutes();
 const key=location.hash||'#dashboard',state=history.state;
 const position=state?.amRoutePosition;
 const historyTraversal=state?.amRouteSession===routeSession&&Number.isInteger(position)&&position!==routeTrailPosition&&routeTrail[position]===key;
 if(historyTraversal){
  routeTrailPosition=position;
 }else{
  routeTrail.splice(routeTrailPosition+1);routeTrail.push(key);routeTrailPosition++;
 }
 markRouteHistory();
 currentRouteKey=key;route();
 if(!redirected){
  restoreRouteState(key,historyTraversal);
  if(historyTraversal&&routeState.has(key)){routeInputModality='programmatic';app.focus({preventScroll:true});}
  else{window.scrollTo(0,0);focusRouteHeading()}
 }
 else{window.scrollTo(0,0);focusRouteHeading()}
});
route();
