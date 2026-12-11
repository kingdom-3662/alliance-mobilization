
const D = window.ALLIANCE_DATA;
const app = document.getElementById("app");
const fmt = n => new Intl.NumberFormat("en-US").format(Math.round(n || 0));
const avg = n => Number(n || 0).toLocaleString("en-US",{maximumFractionDigits:1});
const esc = s => String(s).replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
// Format recorded event dates without guessing or altering source values.
function formatEventDateRange(start,end){
 const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
 const parse=value=>{
  const match=String(value??'').trim().match(/^(\d{1,2})(?:st|nd|rd|th)?(?:\s+of)?\s+([A-Za-z]+)\s+(\d{4})$/i);
  if(!match)return null;
  const month=months.findIndex(m=>m.toLowerCase()===match[2].toLowerCase()),day=Number(match[1]),year=Number(match[3]);
  if(month<0||day<1||day>new Date(Date.UTC(year,month+1,0)).getUTCDate())return null;
  return {day,month,year,short:months[month].slice(0,3)};
 };
 const a=parse(start),b=parse(end),label=d=>d.day+' '+d.short+' '+d.year;
 if(!a||!b)return [start,end].filter(v=>v!=null&&String(v).trim()).join(' → ')||'—';
 if(a.year===b.year&&a.month===b.month)return a.day===b.day?label(a):a.day+'–'+b.day+' '+b.short+' '+b.year;
 return a.year===b.year?a.day+' '+a.short+' – '+label(b):label(a)+' – '+label(b);
}
function sortValue(text,type){
  const t=String(text ?? "").trim();
  if(type === "number") { const n=parseFloat(t.replace(/[^0-9.\-]/g,"")); return Number.isNaN(n) ? -Infinity : n; }
  return t.toLocaleLowerCase();
}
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
  if(tableId==='eventPlayersTable'){
    const state=eventResultsState();
    state.sort={col,type,dir:direction};
    if(!options.preservePage)state.page=0;
    refreshEventResults();
  }
}
function sortHead(label,table,col,type="text"){
 const alignRight=(table==="dashboardTopTable" && col===5) || (table==="playersTable" && col===7) || (type==="number" && label!=="#" && !(label==="Rank" && table==="eventPlayersTable") && !(label==="Event" && table==="playerEventsTable"));
 const sortIcon='<span class="sort-icon" aria-hidden="true">↕</span>';
 const initial=table==='dashboardTopTable'?dashboardSort:table==='playerEventsTable'?{col:0,dir:'desc'}:null;
 const active=initial?.col===col;
 return `<th scope="col" class="sortable${active?' sort-'+initial.dir:''}${alignRight?' num':''}" aria-sort="${active?(initial.dir==='asc'?'ascending':'descending'):'none'}" data-table="${table}" data-col="${col}" data-type="${type}"><button type="button">${label}${sortIcon}</button></th>`;
}


// Placement colors are opt-in, reserved for the player profile event history.
function rankValue(r){return `<span class="rank-number">${esc(r)}</span>`}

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
function playerRequirementScore(p){
 const profile=historicalProfileFor(p);
 const category=classifyPerformance(profile,profile.count>=profileMinimumEvents);
 return {percent:profile.count>=profileMinimumEvents?profile.attainment:null,count:profile.count,category,label:performanceLabels[category],dna:profile.dnaScore};
}
const requirementPercentLabel=score=>score.percent===null?'Not rated':score.percent.toLocaleString('en-US',{maximumFractionDigits:1})+'%';
let playerSort={col:2,dir:'desc'};
let playersPeriod='all';
let playersCategoryFilter='all';
let playerRecentSort={col:2,dir:'desc'};
const currentPlayersSort=()=>playersPeriod==='recent'?playerRecentSort:playerSort;
function playerPeriodStats(player,period){
 const recent=period==='recent'?recentPlayerPerformance(player):null;
 if(period==='recent'&&!recent)return null;
 const profile=recent?recent.profile:historicalProfileFor(player);
 const requirementScore=recent?{percent:recent.percent,category:recent.category,label:performanceLabels[recent.category]}:playerRequirementScore(player);
 const rows=recent?(player.events||[]).filter(r=>recentPerformanceEventWindow.some(e=>String(r.eventId)===String(e.id)||(!r.eventId&&String(r.event)===String(e.name)))):(player.events||[]);
 const value=v=>Number.isFinite(v)?v:null;
 return {...player,eventsParticipated:rows.length,requirementScore,overall:value(profile?.dnaScore),reliability:value(profile?.reliabilityScore),contribution:value(profile?.contributionScore)};
}
function sortedPlayers(query=''){
 const q=query.trim().toLowerCase(),sort=currentPlayersSort();
 const byIdentity=(a,b)=>a.currentName.localeCompare(b.currentName)||String(a.id).localeCompare(String(b.id));
 const ranked=D.players.map(p=>playerPeriodStats(p,playersPeriod)).filter(Boolean)
  .sort((a,b)=>{
   if((a.overall===null)!==(b.overall===null))return a.overall===null?1:-1;
   return (b.overall-a.overall)||byIdentity(a,b);
  }).map((p,i)=>({...p,originalPosition:p.overall===null?null:i+1}));
 const list=ranked.filter(p=>(!q||p.currentName.toLowerCase().includes(q)||(p.names||[]).some(n=>n.toLowerCase().includes(q)))&&(playersCategoryFilter==='all'||p.requirementScore.category===playersCategoryFilter));
 const get=[p=>p.originalPosition,p=>p.currentName.toLowerCase(),p=>p.overall,p=>p.reliability,p=>p.contribution,p=>p.requirementScore.percent,p=>p.eventsParticipated,p=>transitionRanks[p.requirementScore.category]??null][sort.col];
 return list.sort((a,b)=>{
  const av=get(a),bv=get(b);
  if((av===null)!==(bv===null))return av===null?1:-1;
  return ((av<bv?-1:av>bv?1:0)*(sort.dir==='asc'?1:-1))||((a.originalPosition??Infinity)-(b.originalPosition??Infinity))||byIdentity(a,b);
 });
}
function playerTableRow(p){
 const score=p.requirementScore,display=v=>Number.isFinite(v)?v.toFixed(1):'—';
 return `<tr class="clickable performance-row-${score.category}" onclick="location.hash='player/${encodeURIComponent(p.id)}'"><td data-value="${p.originalPosition??''}">${p.originalPosition===null?'—':rankValue(p.originalPosition)}</td><td><button class="player-link">${esc(p.currentName)}</button><span class="mobile-listing-meta">${classificationLabel(score.category)}</span></td><td class="num players-overall">${display(p.overall)}</td><td class="num players-reliability">${display(p.reliability)}</td><td class="num players-contribution">${display(p.contribution)}</td><td class="num">${score.percent===null?'—':esc(requirementPercentLabel(score))}</td><td class="num">${p.eventsParticipated}</td><td class="num"><span class="watchlist-status ${score.category}">${classificationLabel(score.category)}</span></td></tr>`;
}
function playerPagination(page,pages){return listingPagination(page,pages,'setPlayerListingPage')}
function setPlayerListingPage(page){
 sessionStorage.setItem('playerPage',String(page));filterPlayersLive(document.getElementById('playerFilter')?.value||'');
 document.querySelector('#playersPagination [aria-current="page"]')?.focus({preventScroll:true});
}
function clearPlayerListingFilters(){
 const input=document.getElementById('playerFilter');if(input)input.value='';
 setPlayersCategoryFilter('all');input?.focus({preventScroll:true});
}
function playerListingCount(list){
 const total=playersPeriod==='recent'?recentPerformancePlayers().length:D.players.length;
 return list.length+' of '+total+' matching governors';
}
function listingPageInfo(page,size,total){
 return total?'Showing '+(page*size+1)+'–'+Math.min((page+1)*size,total)+' of '+total:'No results';
}
// Compact and full views share the same actual table, sorting and pagination.
const mobileListingModes=new Map();
function mobileListingStart(key,classes,label){
 const mode=mobileListingModes.get((location.hash||'#dashboard')+'|'+key)||(matchMedia('(max-width:680px)').matches?'compact':'full');
 return '<div class="mobile-listing-toolbar" data-mobile-toolbar="'+key+'"><div class="mobile-listing-choice"><span class="muted mobile-listing-caption" id="listingModeLabel-'+key+'">Table view</span><div class="watchlist-filters mobile-listing-options" role="group" aria-labelledby="listingModeLabel-'+key+'">'+[['compact','Compact'],['full','Full table']].map(([value,name])=>'<button type="button" class="watchlist-filter mobile-listing-toggle" data-mobile-toggle="'+key+'" data-listing-mode="'+value+'" aria-controls="mobileListing-'+key+'" aria-pressed="'+(mode===value)+'" onclick="setMobileListing(\''+key+'\',\''+value+'\')">'+name+'</button>').join('')+'</div></div><p class="muted mobile-listing-description" aria-live="polite">'+(mode==='full'?'All columns shown.':'Essential columns only.')+'</p></div><p class="listing-scroll-hint muted">Scroll horizontally to see more columns.</p><div id="mobileListing-'+key+'" class="table-scroll '+classes+'" data-mobile-listing="'+key+'" data-mobile-mode="'+mode+'" tabindex="0" role="region" aria-label="'+esc(label)+'">';
}
function setMobileListing(key,mode){
 const scroll=document.getElementById('mobileListing-'+key),toolbar=document.querySelector('[data-mobile-toolbar="'+key+'"]');
 if(!scroll||!toolbar||!['compact','full'].includes(mode)||scroll.dataset.mobileMode===mode)return;
 scroll.dataset.mobileMode=mode;
 mobileListingModes.set((location.hash||'#dashboard')+'|'+key,mode);
 scroll.scrollLeft=0;
 toolbar.querySelectorAll('[data-listing-mode]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.listingMode===mode)));
 toolbar.querySelector('.mobile-listing-description').textContent=mode==='full'?'All columns shown.':'Essential columns only.';
 syncReviewScrollHint(scroll);
}
// Sticky, scroll-aware section navigation: independent of SPA routing and filter state.
let sectionNavFrame=0,sectionNavJump=null;
function inPageNavigation(items){
 if(items.length<2)return '';
 sectionNavJump=null;
 scheduleSectionNavigation();
 return '<div class="in-page-navigation" role="navigation" aria-label="On this page"><span class="in-page-nav-label" aria-hidden="true">On this page</span><div class="in-page-nav-track"><span class="section-overflow-cue start" aria-hidden="true">‹</span><div class="in-page-nav-items">'+items.map(([id,label],i)=>'<button type="button" class="in-page-nav-action" data-page-section="'+esc(id)+'" aria-controls="'+esc(id)+'"'+(i===0?' aria-current="location"':'')+' onclick="jumpToSection(this.dataset.pageSection)">'+esc(label)+'</button>').join('')+'</div><span class="section-overflow-cue end" aria-hidden="true">›</span></div></div>';
}
function sectionNavOffset(nav){
 const header=document.querySelector('.topbar');
 return Math.ceil((header?.getBoundingClientRect().height||0)+(nav?.getBoundingClientRect().height||0)+12);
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
  const a=items.getBoundingClientRect(),b=current.getBoundingClientRect();
  if(b.left<a.left)items.scrollLeft+=b.left-a.left-4;
  else if(b.right>a.right)items.scrollLeft+=b.right-a.right+4;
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
 if(!target.matches?.('a[href],button,input,select,textarea,summary,[tabindex="0"]')||target.closest('.in-page-navigation')||target.dataset.sectionFocus||!target.matches(':focus-visible'))return;
 requestAnimationFrame(()=>{
  if(document.activeElement!==target||!target.isConnected)return;
  const header=document.querySelector('.topbar')?.getBoundingClientRect();
  const nav=app.querySelector(':scope > .in-page-navigation')?.getBoundingClientRect();
  const clearance=Math.max(header?.bottom||0,nav&&nav.top<=(header?.bottom||0)+2?nav.bottom:0)+8;
  const top=target.getBoundingClientRect().top;
  if(top<clearance)window.scrollBy({top:top-clearance,behavior:'instant'});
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
 return '<div class="listing-search">'+signalMetricIcon('search')+'<input id="'+id+'" type="search" aria-label="'+esc(label)+'" placeholder="Search governors…" value="'+esc(query)+'" oninput="'+esc(handler)+'"></div>';
}
function listingFooter(infoId,paginationId,label,info,buttons){
 return '<div class="listing-footer"><span class="muted" id="'+infoId+'">'+esc(info)+'</span><div class="pagination" id="'+paginationId+'" role="navigation" aria-label="'+esc(label)+'">'+buttons+'</div></div>';
}
function updatePlayerSortHeaders(){const sort=currentPlayersSort();document.querySelectorAll('#playersTable th.sortable').forEach(th=>{th.classList.remove('sort-asc','sort-desc');const active=Number(th.dataset.col)===sort.col;th.setAttribute('aria-sort',active?(sort.dir==='asc'?'ascending':'descending'):'none');if(active)th.classList.add(sort.dir==='asc'?'sort-asc':'sort-desc')})}
function sortPlayers(col){const sort=currentPlayersSort();sort.dir=sort.col===col&&sort.dir==='asc'?'desc':'asc';sort.col=col;sessionStorage.setItem('playerPage','0');filterPlayersLive(document.getElementById('playerFilter')?.value||'')}

function nav(view){
 document.querySelectorAll(".nav-btn").forEach(b=>{
  const active=b.dataset.view===view;
  b.classList.toggle("active",active);
  if(active)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
 });
}
function playerById(id){try{return D.players.find(p=>String(p.id)===decodeURIComponent(id));}catch{return undefined;}}
function eventById(id){return D.events.find(e=>e.id===id);}
function playerRows(p){const order=new Map(D.events.map((e,i)=>[e.name,i]));return p.events.slice().sort((a,b)=>(order.get(b.event)??-1)-(order.get(a.event)??-1)).map(x=>`<tr><td data-value="${order.get(x.event)??-1}">${esc(x.event)}</td><td class="num" data-value="${x.rank}">${rankValue(x.rank)}</td><td class="num">${fmt(x.points)}</td><td class="num">${x.started}</td><td class="num">${x.completed}</td><td class="num">${avg(x.ppq)}</td></tr>`).join("")}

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
let chartTipTarget=null,chartTouchTarget=null,lastChartTouch=0,chartTipDismissTimer=0;
document.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')lastChartTouch=Date.now()});
function hideChartTooltip(){
 clearTimeout(chartTipDismissTimer);
 chartTip.hidden=true;
 chartTipTarget?.classList.remove('is-chart-hovered');
 chartTipTarget=null;
}
function showChartTooltip(target){
 if(!target||!target.isConnected)return;
 clearTimeout(chartTipDismissTimer);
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
 if(document.activeElement!==chartTipTarget){
  clearTimeout(chartTipDismissTimer);
  chartTipDismissTimer=setTimeout(()=>{if(!chartTip.matches(':hover')&&document.activeElement!==chartTipTarget)hideChartTooltip()},240);
 }
});
chartTip.addEventListener('pointerenter',()=>clearTimeout(chartTipDismissTimer));
chartTip.addEventListener('pointerleave',e=>{if(!chartTipTarget?.contains(e.relatedTarget)&&document.activeElement!==chartTipTarget)hideChartTooltip()});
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
window.addEventListener('scroll',()=>{
 // Keyboard focus can scroll a help button into view. Preserve its open
 // tooltip while the focused control is visible; ordinary chart hover
 // tooltips still dismiss on scroll, and Escape never reopens a tooltip.
 const target=chartTipTarget;
 if(target?.matches('.pp-info,[data-chart-tip].trend-metric-badge')&&document.activeElement===target&&target.isConnected){
  const r=target.getBoundingClientRect();
  if(r.bottom>0&&r.top<window.innerHeight&&r.right>0&&r.left<window.innerWidth){
   placeChartTooltip(target);return;
  }
 }
 hideChartTooltip();
},{passive:true});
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
const percentagePointHelp='pp means percentage points: the absolute difference between two percentage values. For example, 60% to 75% is +15 pp, not +15% (relative change is +25%).';
function chartTooltipAttributes(title,value,detail=''){
 if(/\bpp\b/.test([title,value,detail].join(' '))&&!detail.includes(percentagePointHelp))detail=[detail,percentagePointHelp].filter(Boolean).join(' · ');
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
 // SVG viewBox scaling must not shrink axis labels below a readable screen size.
 svg.querySelectorAll('.unified-chart-x,.unified-chart-y,.metric-axis-tick').forEach(label=>{
  label.style.fontSize=String(Math.min(25,11/scale))+'px';
 });
 // Radar labels and their values retain a readable screen size, including tablet split layouts.
 if(svg.classList.contains('profile-dna-chart')){
  const font=Math.max(12,Math.min(20,11/scale)),lineHeight=Math.max(13,font*1.15);
  const iconSize=Math.max(12,Math.min(17,10/scale)),gap=3;
  svg.querySelectorAll('.profile-dna-target').forEach((group,i)=>{
   const label=group.querySelector('.profile-dna-label'),icon=group.querySelector('.profile-dna-icon');
   const spans=Array.from(label.querySelectorAll('tspan')),first=spans[0];
   const x=Number(label.getAttribute('x'));
   const y=[23,80,226,279,226,80][i]+(scale<.9?([0,-8,6,0,6,-8][i]):0);
   label.setAttribute('y',String(y));label.style.fontSize=font+'px';
   spans.forEach((span,j)=>{
    span.setAttribute('x',String(j===0?x+(iconSize+gap)/2:x));
    span.setAttribute('dy',String(j===0?0:lineHeight));
    span.style.fontSize=font+'px';
   });
   const textWidth=first.getComputedTextLength();
   icon.setAttribute('transform','translate('+(x-(textWidth+iconSize+gap)/2)+' '+(y-iconSize*.83)+') scale('+(iconSize/24)+')');
  });
 }
 // The player lollipop chart has more event labels: retain first/middle/last on narrow charts.
 const events=Array.from(svg.querySelectorAll('.metric-axis-event'));
 events.forEach((label,i)=>{
  const sparse=bounds.width<480&&events.length>3;
  label.style.visibility=sparse&&i!==0&&i!==Math.floor((events.length-1)/2)&&i!==events.length-1?'hidden':'';
  label.style.fontSize=String(Math.min(25,11/scale))+'px';
 });
 svg.querySelectorAll('circle[data-chart-px-radius]').forEach(circle=>{
  const radius=Number(circle.dataset.chartPxRadius);
  if(Number.isFinite(radius)&&radius>0)circle.setAttribute('r',String(radius/scale));
 });
}
function syncReviewScrollHint(scroll){
 if(!scroll?.isConnected)return;
 const overflow=scroll.scrollWidth>scroll.clientWidth+2;
 const hint=scroll.previousElementSibling;
 if(hint?.classList.contains('listing-scroll-hint'))hint.classList.toggle('has-horizontal-overflow',overflow);
}
const reviewScrollObserver=typeof ResizeObserver!=='undefined'?new ResizeObserver(entries=>{
 entries.forEach(entry=>syncReviewScrollHint(entry.target.closest('[data-mobile-listing]')));
}):null;
function bindReviewScrollHints(){
 reviewScrollObserver?.disconnect();
 app.querySelectorAll('[data-mobile-listing]').forEach(scroll=>{
  syncReviewScrollHint(scroll);reviewScrollObserver?.observe(scroll);
  const table=scroll.querySelector('table');if(table)reviewScrollObserver?.observe(table);
 });
}
function bindSvgChartMarkers(){
 bindReviewScrollHints();
 svgChartObserver?.disconnect();
 app.querySelectorAll('svg[data-chart-pixel-markers]').forEach(svg=>{
  normalizeSvgChartMarkers(svg);
  svgChartObserver?.observe(svg);
 });
}
window.addEventListener('resize',()=>requestAnimationFrame(bindSvgChartMarkers));

// Equal-weighted average of the displayed event-level metrics; missing values are excluded.
function eventMetricMean(values){
 const valid=values.filter(value=>Number.isFinite(value));
 return valid.length?valid.reduce((sum,value)=>sum+value,0)/valid.length:null;
}
// Shared analytical presentation; values and scope are supplied by each caller.
function recordedKpi(label,value,note,valueTone='',noteTone=''){
 return '<div class="dashboard-overview-item analytical-kpi"><span class="kpi-label">'+esc(label)+'</span><strong class="dashboard-overview-value '+esc(valueTone)+'">'+esc(value)+'</strong><span class="kpi-note '+esc(noteTone)+'">'+esc(note)+'</span></div>';
}
function chartSummary(value,caption,extraClass=''){
 return '<div class="chart-summary analytical-chart-summary '+esc(extraClass)+'"><strong>'+esc(value)+'</strong><span class="muted">'+esc(caption)+'</span></div>';
}
function trendMetricBadge(change,unit='%',decimals=1,showPrefix=true,reference=''){
 const prefix=showPrefix?'<span class="trend-metric-prefix">Change:</span> ':'';
 if(change===null||change===undefined||!Number.isFinite(change))return `<span class="trend-metric-badge neutral">${prefix}No comparison</span>`;
 const rounded=Number(change.toFixed(decimals)),sign=rounded>0?'+':'',status=rounded>0?'positive':rounded<0?'negative':'neutral';
 const detail=[reference?'Compared with '+reference+'.':'',unit.trim()==='pp'?percentagePointHelp:'Relative percentage change.'].filter(Boolean).join(' ');
 const hasHelp=unit.trim()==='pp'||reference;
 const help=hasHelp?' type="button" '+chartTooltipAttributes('Change',sign+rounded.toFixed(decimals)+unit,detail):'';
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
function classificationTransition(player){
 const historical=playerRequirementScore(player),recent=recentPlayerPerformance(player);
 const from=historical.category,to=recent?.category||'unavailable';
 const delta=Number.isFinite(transitionRanks[from])&&Number.isFinite(transitionRanks[to])?transitionRanks[to]-transitionRanks[from]:null;
 return {player,historical,recent,from,to,direction:delta===null?'unavailable':delta>0?'up':delta<0?'down':'same'};
}
function transitionBadge(category,short=false){
 return '<span class="watchlist-status '+category+'">'+classificationLabel(category,short)+'</span>';
}
function profilePeriodClassification(player,period){
 const t=classificationTransition(player),recent=period==='recent',category=recent?t.to:t.from,score=recent?t.recent:t.historical;
 const title=recent?'Last 3 events':'All-time';
 return '<button type="button" class="profile-classification-title requirement-score-'+category+'" '+chartTooltipAttributes(title+' classification',performanceLabels[category],classificationMethod+' · Average requirement attainment: '+(Number.isFinite(score?.percent)?performancePercent(score.percent):'Unavailable')+' · '+(score?.count||0)+' eligible results.')+'>'+classificationLabel(category)+'<svg class="profile-classification-info" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h.01"/></svg></button>';
}
function performancePercent(number){
 return number.toLocaleString('en-US',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
}
/* One classification distribution per selected assessment period. */
function performanceMixChart(entries,period='recent'){
 const descriptions={elite:'Exceptional reliability and contribution',strong:'Above-average contribution with strong reliability',reliable:'Meets absolute expectations',developing:'Below absolute expectations',underperformer:'Substantially below expectations',unavailable:'Insufficient comparable data'};
 const counts=Object.fromEntries(performanceCategories.map(k=>[k,0]));
 for(const entry of entries)counts[entry.category]++;
 const total=entries.length;
 const rows=performanceCategories.map(k=>{
  const share=total?100*counts[k]/total:0,active=playersCategoryFilter===k;
  return '<button type="button" class="classification-distribution-row classification-filter-row'+(active?' active':'')+'" data-filter="'+k+'" aria-controls="playersTable" aria-pressed="'+active+'" '+chartTooltipAttributes(performanceLabels[k],fmt(counts[k])+' governors · '+performancePercent(share),descriptions[k]+' · Select to filter the listing. Select again to clear.')+' onclick="togglePlayersCategoryFilter(\''+k+'\')">'+classificationLabel(k)+'<span class="classification-distribution-track" aria-hidden="true"><span class="classification-distribution-fill '+k+'" style="width:'+share+'%"></span></span><strong>'+fmt(counts[k])+'</strong><span class="muted">'+performancePercent(share)+'</span><svg class="classification-filter-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>';
 }).join('');
 const scope=period==='recent'?recentPerformanceEventWindow.map(e=>e.name).join(' · ')+'. Established governors require at least two eligible results and all six comparable metrics; missed events reduce participation. Governors who missed all three are excluded.':'All historical governors are included. At least three eligible results and all six comparable metrics are required.';
 const help=chartTooltipAttributes('Performance classification',period==='recent'?'Last 3 events':'All-time',scope+' '+classificationMethod+' Each governor is counted once; incomplete assessments are Not rated.');
 return '<section class="card watchlist-mix-card interactive-distribution" aria-labelledby="performanceMixHeading"><div class="watchlist-mix-header"><div><h3 id="performanceMixHeading" class="semantic-heading">'+signalMetricIcon('distribution')+'Performance distribution</h3><p class="muted">'+fmt(total)+' governors · '+(period==='recent'?'Last 3 events':'All-time')+'</p></div><button type="button" class="profile-signals-info" '+help+'>'+signalMetricIcon('info')+'</button></div><div class="classification-distribution" role="group" aria-label="Filter by performance classification"><div class="classification-distribution-head"><span>Classification</span><span></span><span>Players</span><span>Share</span><span></span></div>'+rows+'</div>'+assessmentCoverage(total-counts.unavailable,total,'governors','not rated','A complete rating requires eligible history and all six comparable metrics.')+'<div class="distribution-footer"><span class="muted">Select a classification to filter the listing.</span><button type="button" class="watchlist-filter" id="clearClassificationFilter" onclick="setPlayersCategoryFilter(\'all\')" '+(playersCategoryFilter==='all'?'disabled':'')+'>Clear filter</button></div></section>';
}
function togglePlayersCategoryFilter(key){
 setPlayersCategoryFilter(playersCategoryFilter===key?'all':key);
}
function syncRecentPerformanceFilters(tableId,next){
 document.querySelectorAll(`.watchlist-filter[aria-controls="${tableId}"], .watchlist-summary-card[data-filter][aria-controls="${tableId}"], .classification-filter-row[aria-controls="${tableId}"]`).forEach(button=>{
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
 const clear=document.getElementById('clearClassificationFilter');if(clear)clear.disabled=next==='all';
 const scope=document.getElementById('playersListingScope');if(scope)scope.textContent=(next==='all'?(playersPeriod==='recent'?'Recent governors':'All governors'):performanceLabels[next])+' · '+(playersPeriod==='recent'?'Last 3 events':'All-time');
}

function setPlayersPeriod(next){
 if(!['all','recent'].includes(next)||next===playersPeriod)return;
 const query=document.getElementById('playerFilter')?.value||'';
 playersPeriod=next;
 sessionStorage.setItem('playerPage','0');
 playersView(query);
 document.querySelector('.players-period-toggle [data-period="'+next+'"]')?.focus({preventScroll:true});
}
function playersList(query=''){return sortedPlayers(query);}
function playersListRows(list,page,size){
 return list.slice(page*size,(page+1)*size).map(playerTableRow).join('')||'<tr><td colspan="8" class="muted">No matching governors.</td></tr>';
}
function playersTableHeading(){
 const id='playersTable';
 return [sortHead('#',id,0,'number'),sortHead('Governor',id,1),sortHead('Overall',id,2,'number'),sortHead('Reliability',id,3,'number'),sortHead('Contribution',id,4,'number'),sortHead('Attainment (%)',id,5,'number'),sortHead('Events',id,6,'number'),sortHead('Classification',id,7,'number')].join('');
}

function assessmentCoverage(rated,total,denominator,missingLabel,context=''){
 const unavailable=total-rated,share=total?100*rated/total:null;
 return '<div class="assessment-coverage"><div class="assessment-coverage-heading"><span class="kpi-label">Assessment coverage</span><strong>'+(share===null?'—':performancePercent(share))+'</strong></div><div class="assessment-coverage-track" aria-hidden="true"><span style="width:'+(share??0)+'%"></span></div><p class="muted assessment-coverage-note">'+fmt(rated)+' of '+fmt(total)+' '+esc(denominator)+' assessed · '+fmt(unavailable)+' '+esc(missingLabel)+'</p>'+(context?'<p class="muted assessment-coverage-note">'+esc(context)+'</p>':'')+'</div>';
}
// Dashboard and Signals present the same assessment population and thresholds.
function performanceSignalSummary(report,variant,coverageContext){
 const counts=signalOverviewCounts(report),dashboard=variant==='dashboard';
 const items=[['Governors assessed',counts.assessed,'Comparable aggregate signal','neutral'],['Improving',counts.up,'At least +5 pp','positive'],['Stable',counts.stable,'Between −5 and +5 pp','neutral'],['Declining',counts.down,'At most −5 pp','negative']];
 return '<section class="card performance-summary-card '+(dashboard?'dashboard-pulse-card':'signal-summary-card')+'" aria-labelledby="'+(dashboard?'dashboardPulseHeading':'signalSummaryHeading')+'"><div class="performance-summary-context"><span class="muted">'+(dashboard?'Latest event vs. previous 3 · '+esc(report.events.at(-1).name):'Comparable aggregate signals · six metrics')+'</span>'+percentagePointInfo()+'</div><div class="dashboard-overview-strip performance-summary-strip '+(dashboard?'dashboard-pulse-strip':'signal-overview-strip')+'">'+items.map(([l,v,n,t])=>recordedKpi(l,fmt(v),n,t)).join('')+'</div>'+assessmentCoverage(counts.assessed,report.entries.length,'baseline-qualified governors','unavailable',coverageContext)+'</section>';
}
function dashboardPerformancePulse(){
 const report=buildPerformanceSignals(D);
 if(report.events.length<4)return '<section class="dashboard-section" aria-labelledby="dashboardPulseHeading"><div class="section-heading"><h2 id="dashboardPulseHeading" class="semantic-heading">'+signalMetricIcon('signal')+'Performance pulse</h2></div><div class="card empty">At least four recorded events are required for comparable performance signals.</div></section>';
 return '<section class="dashboard-section dashboard-pulse" aria-labelledby="dashboardPulseHeading"><div class="section-heading"><h2 id="dashboardPulseHeading" class="semantic-heading">'+signalMetricIcon('signal')+'Performance pulse</h2><a class="section-action" href="#signals">Explore signals →</a></div>'+performanceSignalSummary(report,'dashboard','Independent of the selected player assessment period.')+'</section>';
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
 }).join('')||'<tr><td colspan="6" class="muted">No governors meet the selected period’s eligibility criteria.</td></tr>';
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
// A small, zero-based context graphic, not a duplicate of the interactive Events chart.
function dashboardRecentPoints(records){
 const recent=records.slice(-5),values=recent.map(r=>allianceDevelopmentValue(r,'points')),max=Math.max(1,...values.filter(Number.isFinite));
 const compact=new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1});
 const labels=recent.map((r,i)=>r.event.name+': '+(values[i]===null?'Unavailable':fmt(values[i])+' points'));
 return '<figure class="dashboard-recent-points"><figcaption class="dashboard-recent-heading"><span>Recent alliance points</span><span class="muted">Last '+recent.length+' recorded events</span></figcaption><div class="dashboard-mini-series" role="img" aria-label="'+esc(labels.join('; ')+'; latest event highlighted; zero baseline')+'">'+recent.map((r,i)=>{
  const v=values[i],latest=i===recent.length-1,short=r.event.name.replace(/^([A-Za-z]{3})[A-Za-z]*\s+\d{2}(\d{2})$/,'$1 ’$2');
  return '<div class="dashboard-mini-observation'+(latest?' latest':'')+(v===null?' unavailable':'')+'" aria-hidden="true" title="'+esc(labels[i])+'"><span class="dashboard-mini-track" style="--mini-height:'+(v===null?0:100*v/max)+'%"><span class="dashboard-mini-value">'+(v===null?'—':compact.format(v))+'</span><span class="dashboard-mini-stem"></span></span><span class="dashboard-mini-label">'+esc(short)+'</span></div>';
 }).join('')+'</div></figure>';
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
 return '<section class="dashboard-section dashboard-latest-event" aria-labelledby="dashboardLatestHeading"><div class="section-heading"><h2 id="dashboardLatestHeading" class="semantic-heading">'+signalMetricIcon('results')+'Latest event</h2><a class="section-action" href="#events">Explore events →</a></div><div class="card dashboard-latest-card"><div class="dashboard-latest-context"><div><h3 id="dashboardLatestEventName"><a class="player-link" href="#event/'+encodeURIComponent(latest.event.id)+'">'+esc(latest.event.name)+'</a></h3><span class="muted">'+esc(formatEventDateRange(latest.event.start,latest.event.end))+'</span></div></div><div class="dashboard-overview-strip dashboard-latest-strip">'+items.map(([l,v,n,t],i)=>recordedKpi(l,v,n,'',t)+(i===0?dashboardRecentPoints(records):'')).join('')+'</div></div></section>';
}
function dashboard(){
 nav("dashboard");
 const latest=D.events[D.events.length-1];
 const pool=dashboardPerformancePool(dashboardPeriod);
 const dnaLeader=dashboardMetricLeader(pool,'dnaScore'),reliabilityLeader=dashboardMetricLeader(pool,'reliabilityScore'),contributionLeader=dashboardMetricLeader(pool,'contributionScore');
 // Decorative, consistent outline symbols: no platform-specific emoji rendering.
 const leaderCard=(label,entry,key,note,icon,tone)=>{
  const p=entry?.p,score=entry?.profile[key],valid=Number.isFinite(score),value=valid?score.toFixed(1):'—';
  return `<${p?'a':'div'} ${p?`href="#player/${encodeURIComponent(p.id)}"`:''} class="card leader-card dashboard-metric-leader ${tone} ${p?'interactive-card':''}"><div class="leader-label">${signalMetricIcon(icon)}<span>${label}</span></div><div class="leader-identity"><strong class="leader-name">${p?esc(p.currentName):'—'}</strong></div><div class="leader-achievement-score"><div class="leader-score-row"><strong class="leader-value">${value}</strong>${valid?'<span class="muted leader-score-max">/ 100</span>':''}</div><div class="leader-progress" aria-hidden="true"><span style="width:${valid?Math.max(0,Math.min(100,score)):0}%"></span></div><span class="kpi-note">${note}${entry?.ties>1?` · ${entry.ties} tied; highest Overall shown`:''}</span></div></${p?'a':'div'}>`;
 };
 app.innerHTML=`
 <section class="hero"><div><div class="eyebrow">Rise of Kingdoms · Kingdom 3662</div><h1>Alliance Mobilization</h1><p class="sub">${D.events.length} recorded events · latest: ${esc(latest.name)}</p></div>
 ${pageShareAction()}</section>
 ${inPageNavigation([['dashboardLatestHeading','Latest event'],['dashboardPulseHeading','Performance pulse'],['dashboardPlayerHeading','Player performance']])}
 ${dashboardLatestEvent(eventDeepRecords())}
 ${dashboardPerformancePulse()}
 <section class="dashboard-section dashboard-player-section" aria-labelledby="dashboardPlayerHeading"><div class="dashboard-period-heading"><div class="section-heading"><h2 id="dashboardPlayerHeading" class="semantic-heading">${signalMetricIcon("users")}Player performance</h2><span class="muted">${pool.length} eligible governors</span></div><div class="watchlist-filters" role="group" aria-label="Dashboard assessment period">${[['all','All-time'],['recent','Last 3 events']].map(([key,label])=>`<button class="watchlist-filter${dashboardPeriod===key?' active':''}" type="button" data-dashboard-period="${key}" aria-pressed="${dashboardPeriod===key}" onclick="setDashboardPeriod('${key}')">${label}</button>`).join('')}</div></div>
 <section class="leader-section" aria-labelledby="dashboardLeadersHeading"><h3 id="dashboardLeadersHeading" class="semantic-heading analytical-subheading">${signalMetricIcon("rank")}Performance leaders</h3><div class="grid leader-grid" role="group" aria-label="Player leaders">
 ${leaderCard('Overall leader',dnaLeader,'dnaScore','Combined Reliability and Contribution','gauge','dna')}
 ${leaderCard('Reliability leader',reliabilityLeader,'reliabilityScore','Dependability','target','reliability')}
 ${leaderCard('Contribution leader',contributionLeader,'contributionScore','Relative alliance value','bars','contribution')}
 </div></section>
 <div class="dashboard-ranking">
   <section class="card table-card dashboard-top-card" aria-labelledby="dashboardTopHeading"><div class="table-head"><div><h3 id="dashboardTopHeading" class="semantic-heading">${signalMetricIcon("rank")}Top 10 overall performers</h3><span class="muted">${dashboardPeriod==='recent'?'Ranked by recent overall score · recent Reliable or better':'Ranked by historical overall score · historical and recent Reliable or better'} · minimum 3 historical eligible events</span></div></div>
    ${mobileListingStart('dashboard','dashboard-history-scroll','Scrollable top performers')}<table id="dashboardTopTable" data-sort-col="${dashboardSort.col}" data-sort-dir="${dashboardSort.dir}"><thead><tr>${sortHead("#","dashboardTopTable",0,"number")}${sortHead("Governor","dashboardTopTable",1)}${sortHead("Overall","dashboardTopTable",2,"number")}${sortHead("Reliability","dashboardTopTable",3,"number")}${sortHead("Contribution","dashboardTopTable",4,"number")}${sortHead("Performance classification","dashboardTopTable",5,"number")}</tr></thead><tbody>${dashboardTopRows(pool)}</tbody></table></div>
    <div class="dashboard-top-footer"><span class="muted">Scores and classification reflect the selected period.</span><a class="section-action" href="#players">View all players →</a></div>
   </section>

 </div></section>`;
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
// Shared outline icon vocabulary for navigation, headings and analytical metrics.
const signalMetricIcons={
 dashboard:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 compare:'<path d="M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4"/>',
 link:'<path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.72M14 11a5 5 0 0 0-7.07 0l-3 3A5 5 0 0 0 11 21.07l1.72-1.72"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18M8 14h2m4 0h2m-8 3h2m4 0h2"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
 distribution:'<path d="M4 5h16M4 10h11M4 15h7M4 20h3"/>',
 matrix:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/>',
 attention:'<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
 eyeOff:'<path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.8 5.2A12 12 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.1 3.8M6.1 6.1C3.5 8.2 2 12 2 12s3.5 7 10 7a10 10 0 0 0 4.1-.9"/>',
 radar:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 12 19 5M12 3v2M3 12h2M19 12h2M12 19v2"/>',
 database:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h.01"/>',
 chevronDown:'<path d="m6 9 6 6 6-6"/>',
 results:'<path d="M4 4h16v16H4zM4 9h16M9 9v11"/>',
 users:'<circle cx="9" cy="7" r="3"/><path d="M3 20v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v3"/>',
 history:'<path d="M3 12a9 9 0 1 0 3-7M3 4v6h6m3-4v6l4 2"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
 cross:'<path d="m6 6 12 12M18 6 6 18"/>',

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
function signalMetricIcon(key,cssClass="signal-metric-icon"){
 const shape=signalMetricIcons[key];
 return shape?'<svg class="'+cssClass+'" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+shape+'</svg>':'';
}
function percentagePointInfo(){
 return '<button type="button" class="profile-signals-info pp-info" '+chartTooltipAttributes('Percentage points','pp',percentagePointHelp)+'>'+signalMetricIcon('info')+'</button>';
}
function signalMetricHeading(metric){
 return '<th scope="col" class="signal-metric-column"><button type="button" class="signal-metric-heading '+metric.group+'" '+chartTooltipAttributes(metric.label,metric.group==='reliability'?'Reliability':'Contribution',metric.description)+'>'+signalMetricIcon(metric.icon)+'<span>'+esc(metric.short)+'</span></button></th>';
}
function signalAlertBadge(alert){
 const style=alert.direction==='up'?'positive':alert.direction==='down'?'negative':'neutral';
 return '<span class="trend-metric-badge '+style+' signal-alert-badge">'+signalIcon(alert.direction)+'<span>'+esc(alert.label)+'</span></span>';
}

const signalState={metric:'all',direction:'all',scope:'signals',query:'',page:0,sort:'default'};
const signalPageSize=25;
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
  }
  entries.push({player,missing,assessed:!missing,metrics,alerts});
 }
 const isSignal=m=>m.direction==='up'||m.direction==='down';
 const assessed=entries.filter(e=>e.assessed);
 return {events,entries,assessed:assessed.length,metricPlayers:assessed.filter(e=>Object.values(e.metrics).some(isSignal)).length,
  missing:entries.filter(e=>e.missing).length,zero:assessed.filter(e=>e.alerts.some(a=>a.kind==='zero')).length};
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
 const raw=metric.group==='contribution'?' · Uncapped alliance-relative values: '+signalValue(m.baselineRaw,metric)+' → '+signalValue(m.latestRaw,metric)+' · '+profileContributionTarget+'% target; change measured on uncapped performance scale.':'';
 const detail='Previous 3 score: '+signalValue(m.baseline,metric)+' · Latest score: '+signalValue(m.latest,metric)+raw+' · Threshold: '+threshold+extra;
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
function aggregateSignalCell(entry){
 const momentum=performanceMomentum(entry),value=momentum?.value;
 const label=performanceMomentumLabel(value,recentPlayerPerformance(entry.player)?.category);
 const tone=aggregateSignalDirection(entry)==='up'?'positive':aggregateSignalDirection(entry)==='down'?'negative':'neutral';
 return '<td class="aggregate-signal-cell"><strong class="'+tone+'">'+esc(signalSigned(value,' pp'))+'</strong><span class="muted">'+esc(label)+'</span></td>';
}
function aggregateSignalHeading(){
 const sort=signalState.sort,dir=sort==='asc'?'ascending':sort==='desc'?'descending':'none';
 return '<th rowspan="2" scope="col" class="aggregate-signal-heading" aria-sort="'+dir+'"><button id="aggregateSignalSort" type="button" class="signal-aggregate-sort" onclick="sortAggregateSignal()">Performance signal <span aria-hidden="true">'+(sort==='asc'?'↑':sort==='desc'?'↓':'↕')+'</span></button></th>';
}
function sortAggregateSignal(){
 signalState.sort=signalState.sort==='desc'?'asc':'desc';
 signalState.page=0;refreshPerformanceSignals();
}
function signalTableRows(rows){
 return rows.map(e=>'<tr class="clickable signal-row" onclick="if(!event.target.closest(\'a,button\'))location.hash=this.querySelector(\'a\').hash"><td><a class="player-link" href="#player/'+encodeURIComponent(e.player.id)+'">'+esc(e.player.currentName)+'</a>'+(e.alerts.length?'<span class="mobile-listing-meta mobile-signal-exceptions">'+e.alerts.map(signalAlertBadge).join('')+'</span>':'')+'</td>'+signalMetrics.map(m=>signalCell(e,m)).join('')+aggregateSignalCell(e)+signalAlertCell(e)+'</tr>').join('')||'<tr><td colspan="9" class="muted">No matching performance signals.</td></tr>';
}
function signalPagination(page,pages){return listingPagination(page,pages,'setSignalPage')}

function signalTableContent(report,state){
 const rows=performanceSignalRows(report,state),pages=Math.max(1,Math.ceil(rows.length/signalPageSize)),page=Math.min(Math.max(0,state.page),pages-1);
 return {rows:signalTableRows(rows.slice(page*signalPageSize,(page+1)*signalPageSize)),pagination:signalPagination(page,pages),count:rows.length+' of '+report.entries.length+' matching governors',info:listingPageInfo(page,signalPageSize,rows.length),page};
}
function signalControls(){
 const options=[['all','All metrics'],...signalMetrics.map(m=>[m.key,m.label]),['aggregate','Performance signal'],['zero','Zero-point result']];
 return '<div class="signal-controls"><label>Metric<select id="signalMetric" onchange="setSignalFilter(\'metric\',this.value)">'+options.map(([key,label])=>'<option value="'+key+'"'+(signalState.metric===key?' selected':'')+'>'+label+'</option>').join('')+'</select></label>'
  +'<label>Direction<select id="signalDirection" onchange="setSignalFilter(\'direction\',this.value)">'+[['all','All directions'],['up','Positive'],['down','Negative'],['stable','Stable'],['neutral','Missing']].map(([key,label])=>'<option value="'+key+'"'+(signalState.direction===key?' selected':'')+'>'+label+'</option>').join('')+'</select></label>'
  +'<label>Show<select id="signalScope" onchange="setSignalFilter(\'scope\',this.value)"><option value="signals"'+(signalState.scope==='signals'?' selected':'')+'>Signals only</option><option value="assessed"'+(signalState.scope==='assessed'?' selected':'')+'>All baseline-qualified governors</option></select></label>'
  +'</div><div class="listing-toolbar">'+listingSearch('signalQuery',signalState.query,"setSignalFilter('query',this.value)",'Search signal governors')+'<button type="button" class="watchlist-filter listing-reset" id="signalListingReset" onclick="clearSignalListingFilters()" '+(signalListingIsDefault()?'disabled':'')+'>Clear filters</button></div>';
}
function signalReviewScope(report){
 if(report.events.length<4)return '';
 const latest=report.events[3].name,baseline=report.events.slice(0,3).map(e=>e.name).join(' · ');
 return '<section class="card signal-review-scope" aria-label="Signal comparison period"><div><strong>Latest event: '+esc(latest)+'</strong><span class="muted">Baseline: '+esc(baseline)+'</span></div></section>';
}
function performanceSignalsSection(report){
 if(report.events.length<4)return '';
 const content=signalTableContent(report,signalState);
 const coverageContext='Baseline-qualified population: three eligible baseline results. Assessed: all six metric changes available. This differs from the recent-governor population used in the attention centre.';
 return '<section class="section-heading trend-section-title"><h2 id="signalSummaryHeading" class="semantic-heading">'+signalMetricIcon('signal')+'Performance change overview</h2></section>'
  +'<div class="signal-analysis-stack">'+performanceSignalSummary(report,'signals',coverageContext)
  +'<section class="card table-card signal-matrix shared-listing" aria-labelledby="signalMatrixHeading"><div class="table-head watchlist-table-head"><div><h2 id="signalMatrixHeading" class="semantic-heading" tabindex="-1">'+signalMetricIcon('matrix')+'Performance signal matrix</h2><span id="signalCount" class="muted" aria-live="polite">'+content.count+'</span></div><div class="signal-legend"><span>↑ Improved</span><span>↓ Declined</span><span>= No significant change</span><span>— Unavailable</span></div></div>'
  +signalControls()+'<p class="muted signal-note">Select a marker for values and thresholds · pp = percentage points. '+percentagePointInfo()+'</p><details class="signal-method"><summary>How to read the signals</summary><div class="muted"><p>Three eligible baseline results are required. Continuous changes of at least 10 percentage points are significant; requirement and participation status changes use any difference. Aggregate signal thresholds are ±5 percentage points (pp).</p><p>Contribution changes use uncapped performance scores; capped values remain visible in tooltips. Points and attainment count as one signal per direction. Aggregate signals use the same calculation as player profiles. Exceptions provide context, not extra counts.</p></div></details>'
  +''+ mobileListingStart('signals','signal-listing-scroll','Scrollable performance signal matrix') +'<table id="signalTable"><thead><tr class="signal-group-head"><th rowspan="2" scope="col">Governor</th><th colspan="3" scope="colgroup" class="reliability"><span class="signal-dimension-heading">'+signalMetricIcon('target')+'Reliability</span></th><th colspan="3" scope="colgroup" class="contribution"><span class="signal-dimension-heading">'+signalMetricIcon('bars')+'Contribution</span></th>'+aggregateSignalHeading()+'<th rowspan="2" scope="col">Exceptions</th></tr><tr>'+signalMetrics.map(signalMetricHeading).join('')+'</tr></thead><tbody id="signalTbody">'+content.rows+'</tbody></table></div>'+listingFooter('signalPageInfo','signalPagination','Performance signal pages',content.info,content.pagination)+'</section></div>';
}
function signalsView(){
 nav('signals');
 const report=buildPerformanceSignals(D);
 app.innerHTML=`<section class="hero"><div><div class="eyebrow">Performance intelligence</div><h1>Signals</h1><p class="sub">Identify governors who may need support, monitoring or recognition, then explore their performance changes.</p></div>${pageShareAction()}</section>
 ${report.events.length>=4?inPageNavigation([['attentionHeading','Attention centre'],['signalSummaryHeading','Change overview'],['signalMatrixHeading','Signal matrix']]):''}
 ${signalReviewScope(report)}
 ${report.events.length<4?'<section class="card"><h2>Performance change overview</h2><p class="muted">At least four recorded alliance events are required for performance signal analysis.</p></section>':''}
 ${performanceAttentionCentre(report)}
 ${performanceSignalsSection(report)}`;
}
function refreshPerformanceSignals(){
 const tbody=document.getElementById('signalTbody');
 if(!tbody)return;
 hideChartTooltip();
 const content=signalTableContent(buildPerformanceSignals(D),signalState);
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

function playersView(query=''){
 nav('players');
 const recent=playersPeriod==='recent';
 const eventWindow=recent?recentPerformanceEventWindow:D.events;
 const entries=recent?recentPerformancePlayers():D.players.map(player=>({...playerRequirementScore(player),player}));
 const list=playersList(query),size=25,pages=Math.max(1,Math.ceil(list.length/size));
 const page=Math.min(Math.max(0,Number(sessionStorage.getItem('playerPage')||0)),pages-1);
 app.innerHTML=`<section class="hero"><div><div class="eyebrow">Player index</div><h1>Players</h1><p class="sub" id="playersCount">${list.length} matching unique identities</p></div>${pageShareAction()}</section>
 ${inPageNavigation([['playersPerformanceHeading','Player performance'],['playersListingHeading','Governor directory']])}
 <section class="players-assessment-section" aria-labelledby="playersPerformanceHeading">
 <div class="dashboard-period-heading players-assessment-heading"><div class="section-heading"><h2 id="playersPerformanceHeading" class="semantic-heading">${signalMetricIcon("users")}Player performance</h2><span class="muted">${recent?"Last three alliance events":eventWindow.length+" recorded alliance events"}</span></div><div class="players-period-toggle watchlist-filters" role="group" aria-label="Player performance time period">
  ${[['all','All-time'],['recent','Last 3 events']].map(([key,label])=>`<button type="button" class="watchlist-filter${playersPeriod===key?' active':''}" data-period="${key}" aria-pressed="${playersPeriod===key}" onclick="setPlayersPeriod('${key}')">${label}</button>`).join('')}
 </div></div>
 ${performanceMixChart(entries,playersPeriod)}
 <section class="card table-card players-period-table-card shared-listing" aria-labelledby="playersListingHeading"><div class="table-head watchlist-table-head"><div><h3 id="playersListingHeading" class="semantic-heading">${signalMetricIcon("results")}Governor directory</h3><span id="playersListingScope" class="muted">${playersCategoryFilter==='all'?(recent?'Recent governors':'All governors'):esc(performanceLabels[playersCategoryFilter])} · ${recent?'Last 3 events':'All-time'}</span></div>
 </div>
 <div class="listing-toolbar">${listingSearch('playerFilter',query,"sessionStorage.setItem('playerPage','0');filterPlayersLive(this.value)",'Search player directory')}<button type="button" class="watchlist-filter listing-reset" id="playersListingReset" onclick="clearPlayerListingFilters()" ${!query.trim()&&playersCategoryFilter==='all'?'disabled':''}>Clear filters</button><span class="muted listing-count" id="playersListingCount" aria-live="polite">${playerListingCount(list)}</span></div>
 ${mobileListingStart('directory','directory-listing-scroll','Scrollable player directory')}<table id="playersTable"><thead><tr>${playersTableHeading()}</tr></thead><tbody id="playersTbody">${playersListRows(list,page,size)}</tbody></table></div>${listingFooter('playersPageInfo','playersPagination','Player directory pages',listingPageInfo(page,size,list.length),playerPagination(page,pages))}</section></section>`;
 updatePlayerSortHeaders();
 bindReviewScrollHints();
}
function filterPlayersLive(query=''){
 const list=playersList(query),size=25,pages=Math.max(1,Math.ceil(list.length/size));
 const page=Math.min(Math.max(0,Number(sessionStorage.getItem('playerPage')||0)),pages-1);
 const tbody=document.getElementById('playersTbody'),pagination=document.getElementById('playersPagination'),count=document.getElementById('playersCount');
 if(tbody)tbody.innerHTML=playersListRows(list,page,size);
 if(pagination)pagination.innerHTML=playerPagination(page,pages);
 if(count)count.textContent=`${list.length} matching unique identities`;
 sessionStorage.setItem('playerPage',String(page));
 const listingCount=document.getElementById('playersListingCount');if(listingCount)listingCount.textContent=playerListingCount(list);
 const info=document.getElementById('playersPageInfo');if(info)info.textContent=listingPageInfo(page,size,list.length);
 const reset=document.getElementById('playersListingReset');if(reset)reset.disabled=!query.trim()&&playersCategoryFilter==='all';
 updatePlayerSortHeaders();
}

/* Player results: eligible requirement history with a zero-based percentage line chart. */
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
 const w=620,h=192,left=65,right=18,top=16,bottom=150;
 const x=i=>events.length===1?(left+w-right)/2:left+i*(w-left-right)/(events.length-1);
 const y=v=>bottom-v/ceiling*(bottom-top);
 const ticks=Array.from({length:5},(_,i)=>{
  const v=i*step,yy=y(v);
  return '<line class="unified-chart-grid" x1="'+left+'" x2="'+(w-right)+'" y1="'+yy+'" y2="'+yy+'"/>'+(i%2===0?'<text class="unified-chart-y" x="'+(left-9)+'" y="'+(yy+4)+'" text-anchor="end">'+fmt(v)+'%</text>':'');
 }).join('');
 const points=values.map((v,i)=>x(i)+','+y(v)).join(' ');
 const line=values.length>1?'<polyline class="chart-series-line" points="'+points+'" fill="none" stroke="var(--chart-line-color)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>':'';
 const marks=events.map((event,i)=>{
  const value=values[i];
  return '<g class="chart-tooltip-target" tabindex="0" focusable="true" role="img" '+chartTooltipAttributes(event.event,performancePercent(value),fmt(event.points)+' of '+fmt(event.minimum)+' required points · '+(i?'vs previous eligible event: '+signalSigned(value-values[i-1],' pp'):'First eligible recorded event'))+'>'+chartMarkerSvg(x(i),y(value),i===events.length-1,'line')+'</g>';
 }).join('');
 const labelPositions=[0,Math.floor((events.length-1)/2),events.length-1].filter((v,i,a)=>a.indexOf(v)===i);
 const labels=labelPositions.map(i=>'<text class="unified-chart-x" x="'+x(i)+'" y="'+(h-10)+'" text-anchor="'+(events.length===1?'middle':i===0?'start':i===events.length-1?'end':'middle')+'">'+esc(shortEventLabel(events[i].event))+'</text>').join('');
 return '<svg class="unified-line-chart player-requirement-line" data-chart-pixel-markers viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+esc('Player requirement attainment by eligible event; 100% is the minimum requirement; '+events.map((e,i)=>e.event+': '+performancePercent(values[i])).join('; '))+'">'+ticks+'<line class="attainment-reference-line" x1="'+left+'" x2="'+(w-right)+'" y1="'+y(100)+'" y2="'+y(100)+'" data-reference-value="100" aria-hidden="true"/><line class="unified-chart-x-axis" x1="'+left+'" x2="'+(w-right)+'" y1="'+bottom+'" y2="'+bottom+'"/>'+line+marks+labels+'</svg>';
}


/* Historical profile: independent metrics, no composite rating. Use the same
   eligible scoring records as the other player views and explicit sample limits. */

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
  const tooltip=chartTooltipAttributes(axis.label,Number.isFinite(value)?value.toFixed(1)+'% performance metric':'Not rated',historicalProfileValue(axis)+(axis.group==='contribution'?' of matched alliance benchmark · 150% target = 100% performance metric':' actual reliability')+' · '+axis.evidence+' · '+axis.description+(Number.isFinite(value)?'':' · Insufficient data: '+(profile.period==='recent'?'minimum two of the latest three eligible events and three historical eligible results':'minimum three eligible events')+'; quest metrics require at least 15 valid starts or completed quests, respectively.'));
  const marker=Number.isFinite(value)?chartMarkerSvg(...point(i,value),false,'player'):'';
  const iconX=x-axis.lines[0].length*3.2-7;
  const icon='<g class="profile-dna-icon '+axis.group+'" aria-hidden="true" transform="translate('+iconX+' '+(y-10)+') scale(.5)">'+signalMetricIcons[axis.icon]+'</g>';
  return '<g class="chart-tooltip-target profile-dna-target '+axis.group+'" tabindex="0" focusable="true" role="img" '+tooltip+'>'+marker+icon+'<text class="profile-dna-label '+axis.group+'" x="'+x+'" y="'+y+'" text-anchor="middle">'+axis.lines.map((line,j)=>'<tspan x="'+(j?x:x+8)+'" dy="'+(j?13:0)+'">'+esc(line)+'</tspan>').join('')+'<tspan class="profile-dna-value" x="'+x+'" dy="14">'+(Number.isFinite(value)?value.toFixed(1)+'%':'—')+'</tspan></text></g>';
 }).join('');
 return '<svg class="profile-dna-chart" data-chart-pixel-markers viewBox="0 0 420 320" role="img" aria-label="'+esc('Six performance metrics, each 0–100%: '+profile.axes.map(a=>a.label+' '+(Number.isFinite(a.score)?a.score.toFixed(1)+'%':'not rated')).join('; '))+'">'+grid+spokes+shape+labels+'</svg>';
}
function profileRequirementHistory(history){
 const latest=history[history.length-1],previous=history[history.length-2];
 const delta=latest&&previous?latest.percentage-previous.percentage:null;
 return `<div class="profile-requirement-history"><div class="chart-metric-head"><h3 class="assessment-heading">Requirement attainment</h3>${trendMetricBadge(delta,' pp',1,true,previous?.event||'')}</div>
    ${chartSummary(latest?performancePercent(latest.percentage):'—','Of the minimum requirement · '+(latest?.event||'no eligible event'),'player-points-summary')}
    ${playerRequirementChart(history)}
    <div class="chart-metric-foot"><span class="attainment-reference-key" aria-hidden="true"></span>100% = minimum requirement · Recorded eligible events in sequence${previous?' · Change vs. '+esc(previous.event):''}</div></div>`;
}
function profilePerformanceProfile(profile,period){
 if(!profile)return '';
 const rated=profile.eligible!==false&&profile.count>=(profile.minimumEvents??profileMinimumEvents);
 const findings=historicalProfileFindings(profile);
 const heading=(tone,label,path)=>'<h4 class="assessment-heading '+tone+'"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+path+'</svg>'+label+'</h4>';

 const help=chartTooltipAttributes('Performance profile',(period==='recent'?'Last 3 events':'All-time')+' · Reliability and Contribution','Reliability: actual requirement fulfillment, recorded participation and quest completion. Contribution: points, quest efficiency and requirement attainment against matched event alliance averages; all three need 150% of the benchmark for a 100% performance metric. Cap after aggregation. All six equally weighted; minimum three historical eligible events, plus at least two of the last three for recent assessment, and 15 valid started or completed quests for the respective quest metric. Missing values are unavailable. Findings use actual reliability and alliance-relative values, not the normalized performance scores: reliability strengths at least 90%, below 90% areas for improvement; contribution strength at least 125%, below 90% area for improvement; efficiency strength at least 100%, below 90% area for improvement. Related contribution findings combined. Each sentence highlights up to two strongest threshold findings; if no weakness is flagged, the largest remaining gap to the metric target is an optional opportunity.');
 const dna=rated?profileDnaChart(profile)+'<p class="muted profile-dna-caption">0–100% · Contribution target: 150% of matched alliance benchmarks. Select or hover a metric for underlying values and calculation details.</p>':'<p class="muted profile-dna-unavailable">The overall score requires '+(period==='recent'?'at least two of the last three eligible results and three historical eligible results':'at least three eligible event results')+' ('+profile.count+' recorded in selected period).</p>';
 const findingsMarkup='<div class="assessment-columns profile-findings"><div>'+heading('positive','Strengths','<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>')+'<p class="muted profile-assessment-sentence">'+esc(findings.strengths)+'</p></div><div>'+heading('negative',findings.weaknesses.startsWith('The player could')||findings.weaknesses.startsWith('The player should maintain')?'Further opportunities':'Areas for improvement','<path d="M12 3 2 21h20L12 3ZM12 10v4m0 3h.01"/>')+'<p class="muted profile-assessment-sentence">'+esc(findings.weaknesses)+'</p></div></div>';
 return '<section class="card player-assessment player-performance-profile" aria-labelledby="playerPerformanceProfileHeading"><div class="table-head compact profile-signals-header"><div><h3 id="playerPerformanceProfileHeading" class="semantic-heading profile-card-title">'+signalMetricIcon('radar')+'Performance profile</h3></div><button type="button" class="profile-signals-info" '+help+'>'+signalMetricIcon('info')+'</button></div><div class="profile-period-analysis"><div class="profile-metric-detail">'+dna+'</div>'+findingsMarkup+'</div></section>';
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
  {label:'Overall',value:profile?.dnaScore,tone:'dna',note:'Combined assessment of Reliability and Contribution',icon:'gauge'},
  {label:'Reliability',value:profile?.reliabilityScore,tone:'reliability',note:'Requirement fulfillment, participation and quest completion',icon:'target'},
  {label:'Contribution',value:profile?.contributionScore,tone:'contribution',note:'Contribution relative to alliance benchmarks',icon:'bars'}
 ];
 return '<div class="profile-score-strip" role="group" aria-label="Performance scores">'+items.map(item=>{
  const valid=Number.isFinite(item.value);
  return '<div class="performance-score-card '+item.tone+(valid?'':' unavailable')+'"><span class="performance-score-label">'+signalMetricIcon(item.icon)+esc(item.label)+'</span><strong class="performance-score-value">'+(valid?item.value.toFixed(1)+'<small> / 100</small>':'—')+'</strong><span class="kpi-note">'+esc(item.note)+'</span></div>';
 }).join('')+'</div>';
}
function profileSignalCard(player,entry,report){
 const momentum=performanceMomentum(entry),valid=Number.isFinite(momentum?.value),tone=!valid?'unavailable':momentum.value>=5?'positive':momentum.value<=-5?'negative':'stable';
 const scope=report.events.length>=4?'<div class="profile-signal-scope"><span class="muted">Latest event</span><strong>'+esc(report.events[3].name)+'</strong><span class="muted">Baseline events</span><span>'+esc(report.events.slice(0,3).map(e=>e.name).join(' · '))+'</span></div>':'<p class="muted profile-signal-scope">At least four recorded alliance events are required.</p>';
 const dimensions=[['Reliability change','reliability','target',momentum?.reliability],['Contribution change','contribution','bars',momentum?.contribution]];
 return '<div class="card performance-score-card signal '+tone+' profile-development-signal"><div class="profile-signal-heading"><h3 class="performance-score-label">'+signalMetricIcon('signal')+'Performance signal</h3>'+percentagePointInfo()+'</div><strong class="performance-score-value">'+(valid?esc(signalSigned(momentum.value,' pp')):'—')+'</strong><span class="kpi-note">'+esc(performanceMomentumLabel(momentum?.value,recentPlayerPerformance(player)?.category))+' · latest vs. previous 3</span><div class="profile-signal-dimensions" role="group" aria-label="Performance signal components">'+dimensions.map(([label,key,icon,value])=>'<div class="profile-signal-dimension '+key+'"><span class="profile-signal-dimension-label">'+signalMetricIcon(icon)+'<span>'+esc(label)+'</span></span><strong data-signal-component="'+key+'">'+(Number.isFinite(value)?esc(signalSigned(value,' pp')):'—')+'</strong></div>').join('')+'</div><p class="muted profile-signal-explanation">'+(valid?'Overall change equally weights both dimensions. Points and attainment share one weight within Contribution.':'A comparable signal requires all six metric changes. Missing comparisons are not treated as zero.')+'</p>'+scope+'</div>';
}
function profileSelectedPeriod(player,period){
 if(period!=='recent')return historicalProfileFor(player);
 const recent=recentPlayerPerformance(player);
 return recent?.profile||{player,period:'recent',minimumEvents:2,eligible:false,count:0,axes:profileAxes.map(a=>({...a,value:null,score:null,evidence:'No eligible recent results'})),dnaScore:null,reliabilityScore:null,contributionScore:null};
}
function profileRawOverview(player){
 const items=[
  {label:'Average / event',value:fmt(player.averagePoints),note:'Points per recorded event'},
  {label:'Events participated',value:player.eventsParticipated,note:'Recorded participation'},
  {label:'Best event rank',value:player.bestRank??'—',note:'Highest placement'},
  {label:'Average points / quest',value:avg(player.averagePPQ),note:'Average across events'}
 ];
 return '<section class="profile-recorded-overview" aria-labelledby="profileRecordedHeading"><div class="section-heading dashboard-overview-heading"><h2 id="profileRecordedHeading" class="semantic-heading">'+signalMetricIcon('results')+'Recorded results</h2><span class="muted">All-time</span></div><div class="card dashboard-overview-strip profile-recorded-strip">'+items.map(item=>recordedKpi(item.label,item.value,item.note)).join('')+'</div></section>';
}
function profilePeriodContent(player,period){
 const profile=profileSelectedPeriod(player,period),title=period==='recent'?'Last 3 events':'All-time';
 return '<div class="profile-period-header"><div><h2 id="profilePeriodHeading" class="semantic-heading">'+signalMetricIcon('gauge')+'Performance overview</h2><span class="muted">'+profile.count+' eligible events · '+title+'</span></div><div class="watchlist-filters" role="group" aria-label="Player assessment period">'+[['all','All-time'],['recent','Last 3 events']].map(([key,label])=>'<button type="button" class="watchlist-filter'+(period===key?' active':'')+'" data-profile-period="'+key+'" aria-pressed="'+(period===key)+'" onclick="setProfilePeriod(\''+key+'\')">'+label+'</button>').join('')+'</div></div><div class="profile-period-classification">'+profilePeriodClassification(player,period)+'</div>'+performanceScoreCards(profile,period)+profilePerformanceProfile(profile,period);
}
const profilePeriodByPlayer=new Map();
let displayedProfilePlayer=null;
function setProfilePeriod(period){
 if(!['all','recent'].includes(period)||!displayedProfilePlayer)return;
 const player=displayedProfilePlayer,root=document.getElementById('profilePeriodOverview');
 if(!root)return;
 profilePeriodByPlayer.set(String(player.id),period);
 root.innerHTML=profilePeriodContent(player,period);
 const compareLink=app.querySelector('.compare-entry');if(compareLink)compareLink.href=compareUrl({mode:'players',a:player.id,period});
 root.querySelector('[data-profile-period="'+period+'"]')?.focus({preventScroll:true});
 requestAnimationFrame(bindSvgChartMarkers);
}
const attentionGroups=[
 ['priority','Priority attention','Below expectations and deteriorating','Review the decline and offer targeted support.','negative'],
 ['warning','Early warning','Meeting expectations but declining','Check in before performance falls below expectations.','neutral'],
 ['recovering','Recovering governors','Below expectations but improving','Encourage progress and monitor sustained recovery.','positive'],
 ['positive','Positive development','Meeting expectations and continuing to improve','Recognize progress and reinforce good performance.','positive']
];
function attentionAssessment(report){
 const entries=new Map(report.entries.map(e=>[String(e.player.id),e])),groups=Object.fromEntries(attentionGroups.map(g=>[g[0],[]]));
 let stable=0,unavailable=0,active=0;
 for(const recent of recentPerformancePlayers()){
  active++;const player=recent.player,momentum=performanceMomentum(entries.get(String(player.id)));
  const below=['developing','underperformer'].includes(recent.category),meets=['elite','strong','reliable'].includes(recent.category);
  if(!Number.isFinite(momentum?.value)||(!below&&!meets)){unavailable++;continue;}
  const value=momentum.value;
  if(value>-5&&value<5){stable++;continue;}
  groups[value<=-5?(below?'priority':'warning'):(below?'recovering':'positive')].push({player,recent,momentum});
 }
 for(const g of attentionGroups)groups[g[0]].sort((a,b)=>(g[4]==='positive'?b.momentum.value-a.momentum.value:a.momentum.value-b.momentum.value)||a.player.currentName.localeCompare(b.player.currentName));
 return {groups,stable,unavailable,active};
}
let attentionSelection='priority';
function attentionList(assessment,key){
 const g=attentionGroups.find(g=>g[0]===key),rows=assessment.groups[key]||[];
 if(!g)return '';
 return '<div class="attention-list-head"><div><h3>'+esc(g[1])+'</h3><span class="muted"><strong>Suggested action:</strong> '+esc(g[3])+'</span></div><span class="muted">'+fmt(rows.length)+' governors</span></div>'+ mobileListingStart('attention','attention-listing-scroll','Scrollable attention group governors') +'<table class="attention-table"><thead><tr><th>Governor</th><th>Recent classification</th><th class="num">Overall</th><th class="num">Performance signal '+percentagePointInfo()+'</th></tr></thead><tbody>'+(rows.map(({player,recent,momentum})=>'<tr><td><a class="player-link" href="#player/'+encodeURIComponent(player.id)+'">'+esc(player.currentName)+'</a><span class="mobile-listing-meta">'+classificationLabel(recent.category)+'<span class="mobile-attention-overall">Overall '+(Number.isFinite(recent.dna)?recent.dna.toFixed(1):'—')+'</span></span></td><td>'+transitionBadge(recent.category)+'</td><td class="num">'+(Number.isFinite(recent.dna)?recent.dna.toFixed(1):'—')+'</td><td class="num attention-signal '+(momentum.value>=5?'positive':'negative')+'">'+esc(signalSigned(momentum.value,' pp'))+'</td></tr>').join('')||'<tr><td colspan="4" class="muted">No governors in this group.</td></tr>')+'</tbody></table></div>';
}
function performanceAttentionCentre(report){
 const assessment=attentionAssessment(report);
 const help=chartTooltipAttributes('Attention centre methodology','Recent classification + Performance signal','Recent classification uses the latest three alliance events. Performance signal compares the latest event with the previous three eligible results; at least +5 pp is improving, at most −5 pp is declining. Stable and unavailable assessments are excluded from the four action groups. No new score or automatic penalty.');
 const icons=['<path d="M12 3 2 21h20L12 3zM12 9v5M12 17h.01"/>','<path d="m3 6 6 6 4-4 8 8m-6 0h6v-6"/>','<path d="m3 18 6-6 4 4 8-8m-6 0h6v6"/>','<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>'];
 return '<section class="card attention-centre" aria-labelledby="attentionHeading"><div class="table-head compact"><div><h2 id="attentionHeading" class="semantic-heading">'+signalMetricIcon('attention')+'Performance attention centre</h2><span class="muted">Governors requiring recognition, monitoring or support</span></div><button type="button" class="profile-signals-info" aria-label="Attention centre methodology" '+help+'>'+signalMetricIcon('info')+'</button></div><div class="attention-groups" role="group" aria-label="Select attention group">'+attentionGroups.map((g,i)=>'<button type="button" class="attention-group '+g[4]+(attentionSelection===g[0]?' active':'')+'" data-attention-group="'+g[0]+'" aria-controls="attentionList" aria-pressed="'+(attentionSelection===g[0])+'" onclick="setAttentionGroup(\''+g[0]+'\')"><svg class="attention-icon" viewBox="0 0 24 24" aria-hidden="true">'+icons[i]+'</svg><span class="attention-group-text"><strong>'+esc(g[1])+'</strong><small>'+esc(g[2])+'</small><small class="attention-action">'+['Review and support','Check in early','Monitor recovery','Recognize progress'][i]+'</small></span><strong class="attention-count">'+fmt(assessment.groups[g[0]].length)+'</strong><svg class="attention-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>').join('')+'</div><p class="muted attention-coverage">Recent population: '+fmt(assessment.active)+' governors · '+fmt(assessment.stable)+' stable · '+fmt(assessment.unavailable)+' without comparable classification or signal</p><div id="attentionList" aria-live="polite">'+attentionList(assessment,attentionSelection)+'</div></section>';
}
function setAttentionGroup(key){
 if(!attentionGroups.some(g=>g[0]===key))return;
 attentionSelection=key;
 document.querySelectorAll('[data-attention-group]').forEach(button=>{const selected=button.dataset.attentionGroup===key;button.classList.toggle('active',selected);button.setAttribute('aria-pressed',String(selected));});
 const list=document.getElementById('attentionList');if(list){list.innerHTML=attentionList(attentionAssessment(buildPerformanceSignals(D)),key);bindReviewScrollHints();}
}

function profileNameHistory(player){
 const names=player.names||[];
 if(names.length<=1)return '<p class="sub">No recorded name changes</p>';
 return '<details class="profile-name-history"><summary class="disclosure-row"><svg class="disclosure-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 12a9 9 0 1 1 2.64 6.36M3 12V5m0 7h7"/><path d="M12 7v5l3 2"/></svg><span class="disclosure-copy"><span class="disclosure-title">Name history</span><span class="disclosure-meta">'+(names.length-1)+' former '+(names.length===2?'name':'names')+'</span></span><svg class="disclosure-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg></summary><div class="disclosure-content">'+names.slice().reverse().map((n,i)=>'<div class="name-history-row"><span class="badge '+(i===0?'current-name-badge':'former-name-badge')+'">'+(i===0?'Current':'Former')+'</span><strong>'+esc(n)+'</strong></div>').join('')+'</div></details>';
}

function playerView(id){
 const p=playerById(id); if(!p){dashboard();return}
 nav("players");
 displayedProfilePlayer=p;
 const period=profilePeriodByPlayer.get(String(p.id))||'all';
 const requirementHistory=playerRequirementHistory(p);
 const signalReport=buildPerformanceSignals(D);
 app.innerHTML=`<section class="detail-head back-first">${detailBackButton('players')}<div><div class="eyebrow">Player profile</div><div class="compare-detail-title"><h1>${esc(p.currentName)}</h1><div class="detail-title-actions">${compareEntryLink('players',p.id,period)}${pageShareAction()}</div></div>
 ${profileNameHistory(p)}</div></section>
 ${inPageNavigation([['profilePeriodHeading','Performance overview'],['profileDevelopmentHeading','Performance development'],['profileRecordedHeading','Recorded results'],['profileEventHistoryHeading','Event history']])}
 <section id="profilePeriodOverview" class="card profile-period-overview" aria-labelledby="profilePeriodHeading">${profilePeriodContent(p,period)}</section>
 <section class="profile-development" aria-labelledby="profileDevelopmentHeading"><div class="section-heading"><h2 id="profileDevelopmentHeading" class="semantic-heading">${signalMetricIcon("signal")}Performance development</h2><span class="muted">Independent of selected assessment period</span></div><div class="profile-development-grid">${profileSignalCard(p,signalReport.entries.find(e=>String(e.player.id)===String(p.id)),signalReport)}<div class="card">${profileRequirementHistory(requirementHistory)}</div></div></section>
 ${profileRawOverview(p)}
 <section class="card table-card profile-event-history" aria-labelledby="profileEventHistoryHeading"><div class="table-head"><h2 id="profileEventHistoryHeading" class="semantic-heading">${signalMetricIcon("history")}Event history</h2><span class="muted">All recorded results</span></div>${mobileListingStart('profile','profile-history-scroll','Scrollable player event history')}<table id="playerEventsTable" data-sort-col="0" data-sort-dir="desc"><thead><tr>${sortHead("Event","playerEventsTable",0,"number")}${sortHead("Rank","playerEventsTable",1,"number")}${sortHead("Points","playerEventsTable",2,"number")}${sortHead("Started","playerEventsTable",3,"number")}${sortHead("Completed","playerEventsTable",4,"number")}${sortHead("Pts/quest","playerEventsTable",5,"number")}</tr></thead><tbody>${playerRows(p)}</tbody></table></div></section>`;
}

function eventMetricTone(key){
 if(['activeShare','requirementRate','questCompletion'].includes(key))return 'reliability';
 if(['averagePoints','questEfficiency','requirementAttainment'].includes(key))return 'contribution';
 return 'overall';
}
function eventMetricClass(key){return 'event-metric-'+eventMetricTone(key)}
function eventOverviewTrend(records,key,unit){
 const values=records.map(r=>r.metrics[key]),valid=values.filter(Number.isFinite);
 if(!valid.length)return '<p class="muted event-overview-empty">No comparable recorded values.</p>';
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
 const marks=values.map((v,i)=>Number.isFinite(v)?'<g class="chart-tooltip-target" tabindex="0" focusable="true" role="img" '+chartTooltipAttributes(records[i].event.name,exact(v),i&&Number.isFinite(values[i-1])?'Change vs previous event: '+(v-values[i-1]>0?'+':'')+(v-values[i-1]).toFixed(1)+(unit==='%'?' pp':''):'')+'>'+chartMarkerSvg(x(i),y(v),i===values.length-1,'line')+'</g>':'').join('');
 const labels=[0,Math.floor((records.length-1)/2),records.length-1].filter((v,i,a)=>a.indexOf(v)===i).map(i=>'<text class="unified-chart-x" x="'+x(i)+'" y="'+(h-10)+'" text-anchor="'+(i===0?'start':i===records.length-1?'end':'middle')+'">'+esc(shortEventLabel(records[i].event.name))+'</text>').join('');
 return '<svg class="unified-line-chart tone-'+eventMetricTone(key)+' event-trend-svg" data-chart-pixel-markers viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+esc(records.map((r,i)=>r.event.name+': '+(Number.isFinite(values[i])?exact(values[i]):'unavailable')).join('; '))+'">'+grid+'<line class="unified-chart-x-axis" x1="'+left+'" x2="'+(w-right)+'" y1="'+bottom+'" y2="'+bottom+'"/>'+lines+marks+labels+'</svg>';
}
/* Interactive deeper analysis is isolated to the Events overview. */

function eventDeepRecords(){return D.events.map(event=>({event,metrics:eventAnalytics(event)}))}
const eventProfileState={period:'latest',reliability:'requirementRate',contribution:'requirementAttainment',distributionEvent:null,distributionMode:'entries',sort:{col:0,dir:'desc'}};
const eventProfileMetrics={
 requirementRate:['Requirement met','%','Share meeting the minimum'],
 activeShare:['Active scoring share','%','Share with positive points'],
 questCompletion:['Quest completion','%','Completed / started quests'],
 averagePoints:['Average points','points','Per valid point entry'],
 questEfficiency:['Quest efficiency','ppq','Points / completed quest'],
 requirementAttainment:['Requirement attainment','%','Average relative to minimum'],
 reportedPoints:['Alliance points','points','Reported event totals'],
 medianPoints:['Median points','points','Middle valid entry'],
 top20PercentShare:['Top 20% share','%','Share of reconstructed points']
};
const eventProfileGroups=[['reliability','Reliability',['requirementRate','activeShare','questCompletion']],['contribution','Contribution',['averagePoints','questEfficiency','requirementAttainment']]];
function eventProfileValue(v,key){return !Number.isFinite(v)?'—':eventProfileMetrics[key][1]==='%'?v.toFixed(1)+'%':eventProfileMetrics[key][1]==='ppq'?v.toFixed(1):fmt(Math.round(v))}
// Descriptive alliance development; no composite event score.
const allianceDevelopmentModes={events:'points'};
function allianceDevelopmentValue(record,mode){
 const value=record?.metrics[mode==='placement'?'placement':'reportedPoints'];
 return Number.isFinite(value)&&(mode==='placement'?Number.isInteger(value)&&value>0:value>=0)?value:null;
}
function alliancePlacementChange(current,previous){
 const delta=previous-current;
 return delta===0?'Unchanged':(delta>0?'Up ':'Down ')+Math.abs(delta)+' '+(Math.abs(delta)===1?'place':'places');
}
function alliancePlacementTrend(records){
 const values=records.map(r=>allianceDevelopmentValue(r,'placement')),valid=values.filter(Number.isFinite);
 if(!valid.length)return '<p class="muted event-overview-empty">No recorded alliance placements available.</p>';
 const w=620,h=166,left=57,right=16,top=16,bottom=129;
 const ceiling=Math.max(2,...valid),x=i=>left+i*(w-left-right)/Math.max(1,records.length-1),y=v=>top+(v-1)/(ceiling-1)*(bottom-top);
 const ticks=[1,Math.round((ceiling+1)/2),ceiling].filter((v,i,a)=>a.indexOf(v)===i);
 const grid=ticks.map(v=>'<line class="unified-chart-grid" x1="'+left+'" x2="'+(w-right)+'" y1="'+y(v)+'" y2="'+y(v)+'"/><text class="unified-chart-y" x="'+(left-8)+'" y="'+(y(v)+4)+'" text-anchor="end">'+v+'</text>').join('');
 const segments=[];let segment=[];values.forEach((v,i)=>{if(Number.isFinite(v))segment.push(x(i)+','+y(v));else if(segment.length){segments.push(segment);segment=[]}});if(segment.length)segments.push(segment);
 const lines=segments.filter(p=>p.length>1).map(p=>'<polyline class="chart-series-line" points="'+p.join(' ')+'" fill="none" stroke="var(--chart-line-color)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>').join('');
 const marks=values.map((v,i)=>Number.isFinite(v)?'<g class="chart-tooltip-target" tabindex="0" focusable="true" role="img" '+chartTooltipAttributes(records[i].event.name,'Placement '+v,i&&Number.isFinite(values[i-1])?alliancePlacementChange(v,values[i-1])+' vs. previous event':'')+'>'+chartMarkerSvg(x(i),y(v),i===values.length-1,'line')+'</g>':'').join('');
 const labels=[0,Math.floor((records.length-1)/2),records.length-1].filter((v,i,a)=>a.indexOf(v)===i).map(i=>'<text class="unified-chart-x" x="'+x(i)+'" y="'+(h-10)+'" text-anchor="'+(i===0?'start':i===records.length-1?'end':'middle')+'">'+esc(shortEventLabel(records[i].event.name))+'</text>').join('');
 return '<svg class="unified-line-chart tone-overall event-trend-svg alliance-placement-chart" data-chart-pixel-markers viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+esc('Alliance placement by event, rank 1 is best; '+records.map((r,i)=>r.event.name+': '+(values[i]??'unavailable')).join('; '))+'">'+grid+'<line class="unified-chart-x-axis" x1="'+left+'" x2="'+(w-right)+'" y1="'+bottom+'" y2="'+bottom+'"/>'+lines+marks+labels+'</svg>';
}
function allianceDevelopmentContent(scope,records){
 const mode=allianceDevelopmentModes[scope],placement=mode==='placement',latest=records.at(-1),previous=records.at(-2);
 const values=records.map(r=>allianceDevelopmentValue(r,mode)),valid=values.filter(Number.isFinite);
 const current=allianceDevelopmentValue(latest,mode),prior=allianceDevelopmentValue(previous,mode);
 const best=valid.length?(placement?Math.min(...valid):Math.max(...valid)):null;
 const bestRecords=best===null?[]:records.filter((r,i)=>values[i]===best);
 const delta=current!==null&&prior!==null?(placement?prior-current:prior>0?100*(current-prior)/prior:null):null;
 const deltaText=delta===null?'No comparison':placement?alliancePlacementChange(current,prior):(delta>0?'+':'')+delta.toFixed(1)+'%';
 const format=v=>v===null?'—':fmt(v);
 const caption=(placement?'Alliance placement':'Reported alliance points')+' · '+(latest?.event.name||'No recorded event');
 const context=previous?'vs. '+previous.event.name:'No preceding event';
 const tone=delta===null||delta===0?'neutral':delta>0?'positive':'negative';
 const bestNote=bestRecords.length?(bestRecords.at(-1).event.name+(bestRecords.length>1?' · '+bestRecords.length+' tied events':'')):'No valid record';
 const cleanRecords=records.map(r=>({event:r.event,metrics:{...r.metrics,reportedPoints:allianceDevelopmentValue(r,'points')}}));
 return '<div class="alliance-development-header"><div class="watchlist-filters" role="group" aria-label="Alliance development metric">'+[['points','Alliance points'],['placement','Alliance placement']].map(([key,label])=>'<button type="button" class="watchlist-filter'+(mode===key?' active':'')+'" data-development-mode="'+key+'" aria-pressed="'+(mode===key)+'" onclick="setAllianceDevelopment(\''+scope+'\',\''+key+'\')">'+label+'</button>').join('')+'</div><span class="muted">All recorded events</span></div><div class="alliance-development-summary"><div class="alliance-development-latest">'+chartSummary(format(current),caption,'alliance-points-summary')+'</div><div class="alliance-development-comparison"><span class="kpi-label">'+(placement?'Placement change':'Points change')+'</span><strong class="'+tone+'">'+esc(deltaText)+'</strong><span class="kpi-note">'+esc(context)+'</span></div><div class="alliance-development-best"><span class="kpi-label">All-time best</span><strong>'+format(best)+'</strong><span class="kpi-note">'+esc(bestNote)+'</span></div></div><div class="alliance-development-chart">'+(placement?alliancePlacementTrend(records):eventOverviewTrend(cleanRecords,'reportedPoints','points'))+'</div><p class="muted alliance-development-note">'+(placement?'Rank 1 is best · lower numerical placements appear higher on the chart.':'Reported alliance totals · not reconstructed from governor rows.')+' Missing observations remain gaps.</p>';
}
function allianceDevelopmentSection(scope,records){
 const id='allianceDevelopment-'+scope;
 return '<section class="dashboard-section alliance-development-section" aria-labelledby="'+id+'-heading"><div class="section-heading"><h2 id="'+id+'-heading" class="semantic-heading">'+signalMetricIcon('bars')+'Alliance development</h2>'+''+'</div><div id="'+id+'" class="card alliance-development-card">'+allianceDevelopmentContent(scope,records)+'</div></section>';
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
 return '<section class="profile-recorded-overview" aria-labelledby="eventRecordedHeading"><div class="section-heading dashboard-overview-heading"><h2 id="eventRecordedHeading" class="semantic-heading">'+signalMetricIcon('results')+'Recorded results</h2></div><div class="card dashboard-overview-strip profile-recorded-strip">'+items.map(([l,v,n])=>recordedKpi(l,v,n)).join('')+'</div></section>';
}
function eventProfileOverview(records){
 const period=eventProfileState.period,chosen=period==='all'?records:period==='recent'?records.slice(-3):records.slice(-1),latest=records.at(-1);
 const label=period==='all'?'All-time':period==='recent'?'Last 3 events':'Latest event';
 const groups=eventProfileGroups.map(([tone,title,keys])=>{const selected=eventProfileState[tone];return '<section class="event-profile-metric-group event-integrated-group '+eventMetricClass(keys[0])+'"><h3 class="semantic-heading">'+signalMetricIcon(tone==='reliability'?'target':'bars')+title+'</h3><div class="event-profile-metrics" role="group" aria-label="'+title+' historical metric">'+keys.map(key=>{const values=chosen.map(r=>r.metrics[key]),n=values.filter(Number.isFinite).length;return '<button type="button" class="event-integrated-metric'+(selected===key?' selected':'')+'" aria-pressed="'+(selected===key)+'" data-integrated-metric="'+key+'" onclick="setEventProfileChart(\''+tone+'\',\''+key+'\')"><span class="kpi-label">'+eventProfileMetrics[key][0]+'</span><strong>'+eventProfileValue(eventMetricMean(values),key)+'</strong><span class="kpi-note">'+(period==='latest'&&key==='questCompletion'&&latest.metrics.invalidQuestRows>0?'Valid quest records · '+fmt(latest.metrics.invalidQuestRows)+' excluded':period==='latest'?eventProfileMetrics[key][2]:n+' / '+chosen.length+' events available')+'</span>'+'</button>'}).join('')+'</div><div class="event-integrated-chart"><div class="event-integrated-chart-heading"><h4>'+eventProfileMetrics[selected][0]+'</h4><span class="muted">All recorded events</span></div>'+eventOverviewTrend(records,selected,eventProfileMetrics[selected][1])+'</div></section>'}).join('');
 return '<div class="profile-period-header"><div><h2 id="eventProfileOverviewHeading" class="semantic-heading">'+signalMetricIcon('gauge')+'Performance overview</h2><span class="muted">'+'KPI values · '+(period==='latest'?esc(latest.event.name):chosen.length+' recorded events · '+label)+'</span></div><div class="watchlist-filters" role="group" aria-label="Event assessment period">'+[['all','All-time'],['recent','Last 3 events'],['latest','Latest event']].map(([v,l])=>'<button type="button" class="watchlist-filter'+(period===v?' active':'')+'" data-event-period="'+v+'" aria-pressed="'+(period===v)+'" onclick="setEventProfilePeriod(\''+v+'\')">'+l+'</button>').join('')+'</div></div><div class="event-profile-groups">'+groups+'</div><p class="muted event-profile-note">'+(period==='latest'?'Select a metric to change its all-event chart. Recorded account-level results. <a href="#event/'+encodeURIComponent(latest.event.id)+'">Latest event details →</a>':'Select a metric to change its all-event chart. Equal-weighted event averages · missing metric values excluded.')+'</p>';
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
 const head=(label,i)=>'<th class="sortable'+(i?' num '+eventMetricClass(cols[i-1][1]):'')+(sort.col===i?' sort-'+sort.dir:'')+'" aria-sort="'+(sort.col===i?(sort.dir==='asc'?'ascending':'descending'):'none')+'"><button type="button" data-event-history-sort="'+i+'" onclick="sortEventHistory('+i+')">'+label+'<span class="sort-icon" aria-hidden="true">↕</span></button></th>';
 const rows=ordered.map(({event:e,metrics:m})=>'<tr class="clickable event-history-row" onclick="if(!event.target.closest(\'a\'))location.hash=\'event/'+encodeURIComponent(e.id)+'\'"><td><a class="event-history-link" href="#event/'+encodeURIComponent(e.id)+'">'+esc(e.name)+'</a><span class="muted event-history-date">'+esc(formatEventDateRange(e.start,e.end))+'</span></td>'+cols.map(([label,key,type])=>{const v=m[key];return '<td class="num '+eventMetricClass(key)+'">'+(!Number.isFinite(v)?'—':type==='pct'?v.toFixed(1)+'%':type==='dec'?v.toFixed(1):fmt(Math.round(v)))+'</td>'}).join('')+'</tr>').join('');
 return '<section class="card table-card event-history" aria-labelledby="eventHistoryHeading"><div class="table-head"><div><h2 id="eventHistoryHeading" class="semantic-heading">'+signalMetricIcon('history')+'Event history</h2><span class="muted">All recorded results</span></div></div>'+ mobileListingStart('events','event-history-scroll','Scrollable alliance event history') +'<table><thead><tr>'+head('Event',0)+cols.map(([l],i)=>head(l,i+1)).join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div></section>';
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
function eventDistributionOverview(records,fixedEvent=false){
 const latest=records.at(-1),selected=fixedEvent?latest:records.find(r=>String(r.event.id)===String(eventProfileState.distributionEvent))||latest,m=selected.metrics,mode=fixedEvent?(eventDetailDistributionModes.get(String(selected.event.id))||'entries'):eventProfileState.distributionMode;
 const num=v=>Number.isFinite(v)?fmt(v):'—',pct=v=>Number.isFinite(v)?v.toFixed(1)+'%':'—';
 const high=m.minimum>0?signalRatio(m.bands.below200.count+m.bands.atLeast200.count,m.validPointEntries,100):null;
 const stats=[
 ['Median points',num(m.medianPoints),'Typical recorded score','The middle score after sorting all valid point entries, including zero scores. With an even number of entries, average the two middle scores. Less affected by exceptionally high scores than the average.'],
 ['Average points',num(m.averagePoints),'Points per valid entry','Sum of reconstructed valid points divided by the number of valid point entries, including zero scores. This uses recorded rows rather than the reported alliance total.'],
 ['Top 20% share',pct(m.top20PercentShare),'Share earned by top scorers','Points earned by the highest-scoring 20% of valid entries (rounded up to a whole entry), divided by all reconstructed valid points. '+num(m.top20PercentEntries)+' of '+num(m.validPointEntries)+' valid entries in this event. Higher concentration is not necessarily better or worse.'],
 ['150% or more',pct(high),'Entries well above minimum','Share of all valid point entries scoring at least 150% of the event minimum, including zero scores in the denominator. '+(m.minimum>0?'Event minimum: '+num(m.minimum)+' points; 150% threshold: '+num(m.minimum*1.5)+' points.':'Unavailable because the event minimum is missing or invalid.')]
 ];
 const info=(label,value,detail)=>'<button type="button" class="profile-signals-info distribution-metric-info" '+chartTooltipAttributes(label,value,detail)+'>'+signalMetricIcon('info')+'</button>';
 const bands=[['zero','Zero points'],['below75','Below 75%'],['below100','75–<100%'],['below150','100–<150%'],['below200','150–<200%'],['atLeast200','200% or more'],['unavailable','Unavailable']];
 const bandRows=bands.map(([key,label])=>{const b=m.bands[key],v=mode==='points'?b.points:b.count,share=signalRatio(v,mode==='points'?m.recordedPoints:m.recordedEntries,100);return '<div class="event-deep-band'+(key==='below150'?' attainment-threshold':'')+(key==='unavailable'?' attainment-unavailable':'')+'"><span>'+esc(label)+'</span><div class="event-band-track"><div class="event-band-fill" style="width:'+(share??0)+'%"></div></div><strong>'+num(v)+'</strong><span class="muted">'+pct(share)+'</span></div>'}).join('');
 const select='<label class="event-insight-event-select">Selected event <select data-event-insight="distributionEvent" onchange="setEventInsight(\'distributionEvent\',this.value)">'+records.slice().reverse().map(r=>'<option value="'+esc(String(r.event.id))+'"'+(r===selected?' selected':'')+'>'+esc(r.event.name)+'</option>').join('')+'</select></label>';
 return (fixedEvent?'':'<div class="section-heading event-insights-heading"><h2 id="eventDistributionHeading" class="semantic-heading">'+signalMetricIcon('distribution')+'Contribution distribution</h2>'+select+'</div>')+'<div class="event-distribution-layout"><section class="card event-insight-card distribution-summary-card"><div class="distribution-summary-heading"><h3 class="semantic-heading">'+signalMetricIcon('distribution')+'Contribution profile</h3><p class="muted">Typical scores and how evenly points are shared across recorded entries.</p></div><div class="event-insight-stats">'+stats.map(([l,v,n,detail])=>'<div><div class="distribution-metric-label"><span class="kpi-label">'+esc(l)+'</span>'+info(l,v,detail)+'</div><strong>'+esc(v)+'</strong><span class="kpi-note">'+esc(n)+'</span></div>').join('')+'</div></section><section class="card event-insight-card"><div class="event-deep-heading"><h3 class="semantic-heading">'+signalMetricIcon('distribution')+'Requirement attainment distribution</h3><div class="watchlist-filters" role="group" aria-label="Distribution measure">'+[['entries','Entries'],['points','Points']].map(([v,l])=>'<button type="button" class="watchlist-filter'+(mode===v?' active':'')+'" aria-pressed="'+(mode===v)+'" data-event-insight="distributionMode-'+v+'" onclick="setEventInsight(\'distributionMode\',\''+v+'\','+fixedEvent+')">'+l+'</button>').join('')+'</div></div><p class="muted">'+(mode==='points'?'Share of reconstructed valid points':'Share of recorded account entries')+' · 100% = minimum requirement</p>'+bandRows+'</section></div>';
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
 app.innerHTML='<section class="detail-head"><div><div class="eyebrow">Alliance intelligence</div><h1>Events</h1><p class="sub">Collective performance and development</p></div>'+pageShareAction()+'</section>'+(records.length?inPageNavigation([['eventRecordedHeading','Recorded results'],['allianceDevelopment-events-heading','Alliance development'],['eventProfileOverviewHeading','Performance overview'],['eventDistributionHeading','Contribution distribution'],['eventHistoryHeading','Event history']]):'')+
 (!records.length?'<div class="card empty">No recorded events available.</div>':eventRecordedOverview(records)+allianceDevelopmentSection('events',records)+
 '<section id="eventProfileOverview" class="card profile-period-overview event-profile-overview" aria-labelledby="eventProfileOverviewHeading">'+eventProfileOverview(records)+'</section>'+

 '<section id="eventInsights" class="event-section" aria-labelledby="eventDistributionHeading">'+eventDistributionOverview(records)+'</section>'+
 '<div id="eventHistory" class="event-profile-history">'+eventHistory(records)+'</div>');
}
function eventIntelligencePanel(e){
 const m=eventAnalytics(e);
 const note=key=>{
  if(key==='questCompletion'&&m.invalidQuestRows>0)return 'Valid quest records · '+fmt(m.invalidQuestRows)+' excluded';
  if(['requirementRate','activeShare','averagePoints','requirementAttainment'].includes(key)&&m.invalidPointEntries>0)return eventProfileMetrics[key][2]+' · '+fmt(m.invalidPointEntries)+' invalid point records excluded';
  return eventProfileMetrics[key][2];
 };
 const groups=eventProfileGroups.map(([tone,title,keys])=>'<section class="event-profile-metric-group '+eventMetricClass(keys[0])+'"><h3 class="semantic-heading">'+signalMetricIcon(tone==='reliability'?'target':'bars')+title+'</h3><div class="event-profile-metrics">'+keys.map(key=>'<div><span class="kpi-label">'+eventProfileMetrics[key][0]+'</span><strong>'+eventProfileValue(m[key],key)+'</strong><span class="kpi-note">'+esc(note(key))+'</span></div>').join('')+'</div></section>').join('');
 return '<section class="card profile-period-overview event-profile-overview" aria-labelledby="eventDetailPerformanceHeading"><div class="profile-period-header"><div><h2 id="eventDetailPerformanceHeading" class="semantic-heading">'+signalMetricIcon('gauge')+'Performance overview</h2><span class="muted">Recorded account-level results</span></div></div><div class="event-profile-groups">'+groups+'</div></section>';
}
function eventDetailDiagnostics(e){
 const m=eventAnalytics(e),number=v=>Number.isFinite(v)?fmt(v):'—';
 const metric=(label,value,detail)=>'<div class="event-intelligence-metric"><span class="kpi-label">'+esc(label)+'</span><strong>'+esc(value)+'</strong><span class="muted">'+esc(detail)+'</span></div>';
 const quality='<details class="card event-intelligence-quality"><summary id="eventQualitySummary" class="disclosure-row"><h2 class="disclosure-heading">'+signalMetricIcon('database','disclosure-icon')+'<span class="disclosure-copy"><span class="disclosure-title">Data quality and methodology</span><span class="disclosure-meta">Recorded totals and invalid rows</span></span><svg class="disclosure-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></h2></summary><p class="muted">Recorded entries are account rows, not a membership roster. No composite event score is calculated. Invalid records are excluded only from the affected metric.</p><div class="event-intelligence-metrics">'+metric('Reported points',number(m.reportedPoints),'Source metadata')+metric('Reconstructed points',number(m.recordedPoints),'Sum of valid point entries')+metric('Difference',number(m.pointsDiscrepancy),'Reported minus reconstructed')+metric('Invalid point / quest rows',number(m.invalidPointEntries)+' / '+number(m.invalidQuestRows),'Separate validation populations')+metric('Recorded entries',number(m.recordedEntries),'Original account rows')+metric('Valid quest rows',number(m.validQuestRows),number(m.invalidQuestRows)+' excluded rows')+'</div></details>';
 return quality;
}

function eventView(id){
 const e=eventById(id); if(!e){eventsView();return}
 nav("events");
 const m=eventAnalytics(e),number=v=>Number.isFinite(v)?fmt(v):'—';
 const outcome=[['Alliance points',number(m.reportedPoints),'Reported total'],['Alliance rank',e.allianceRank??'—','Alliance placement'],['Levels completed',e.level??'—','Event reward level'],['Minimum requirement',number(m.minimum),'Points per entry']];
 app.innerHTML=`<section class="detail-head back-first">${detailBackButton('events')}<div><div class="eyebrow">Event detail</div><div class="compare-detail-title"><h1>${esc(e.name)}</h1><div class="detail-title-actions">${compareEntryLink('events',e.id)}${pageShareAction()}</div></div><p class="sub">${esc(formatEventDateRange(e.start,e.end))}</p></div></section>
 ${inPageNavigation([['eventRecordedHeading','Recorded results'],['eventDetailPerformanceHeading','Performance overview'],['eventAdditionalAnalysis','Additional analysis'],['eventResultsHeading','Player results'],['eventQualitySummary','Data quality']])}
 <section class="profile-recorded-overview" aria-labelledby="eventRecordedHeading"><div class="section-heading dashboard-overview-heading"><h2 id="eventRecordedHeading" class="semantic-heading">${signalMetricIcon("results")}Recorded results</h2><div class="event-reward"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8H8.5a2.5 2.5 0 1 1 2.2-3.7L12 8Zm0 0h3.5a2.5 2.5 0 1 0-2.2-3.7L12 8Z"/></svg><span class="event-reward-copy"><span class="muted">Reward</span><strong>${esc(e.reward??'—')}</strong></span></div></div><div class="card dashboard-overview-strip profile-recorded-strip">${outcome.map(([l,val,n])=>recordedKpi(l,val,n)).join('')}</div></section>
 ${eventIntelligencePanel(e)}
 <div class="event-detail-diagnostics-stack"><details class="card event-detail-diagnostics"><summary id="eventAdditionalAnalysis" class="disclosure-row"><h2 class="disclosure-heading">${signalMetricIcon("distribution","disclosure-icon")}<span class="disclosure-copy"><span class="disclosure-title">Additional event analysis</span><span class="disclosure-meta">Contribution profile and requirement attainment distribution</span></span><svg class="disclosure-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></h2></summary><div id="eventDetailDistribution" class="event-detail-distribution" data-event-id="${esc(String(e.id))}">${eventDistributionOverview([{event:e,metrics:m}],true)}</div></details></div>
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
function eventResultsTable(e){
 const state=eventResultsState(),rows=e.rows.slice().sort((a,b)=>a.rank-b.rank);
 const byId=new Map(D.players.map(p=>[p.id,p]));
 const met=rows.filter(r=>Number(r.points)>=Number(e.minimumPoints)).length;
 const belowCount=rows.filter(r=>Number(r.points)<Number(e.minimumPoints)).length;
 const filter='<div class="watchlist-filters" role="group" aria-label="Filter event results">'+[['all','All players'],['below','Below requirement']].map(([key,label])=>'<button type="button" class="watchlist-filter'+(state.mode===key?' active':'')+'" data-requirement-period="'+key+'" aria-pressed="'+(state.mode===key)+'" onclick="setRequirementFilter(\''+key+'\')">'+label+'</button>').join('')+'</div>';
 const headers=[['Rank','number'],['Governor','text'],['Points','number'],['Quests started','number'],['Quests completed','number'],['Points per quest','number']];
 const body=rows.map(r=>{
  const below=Number(r.points)<Number(e.minimumPoints),p=byId.get(r.playerId);
  const names=[r.name,p?.currentName,...(p?.names||[])].filter(Boolean).join('\n').toLowerCase();
  const note=p&&p.currentName!==r.name?' <span class="current-name-note">now: '+esc(p.currentName)+'</span>':'';
  const status=below?'Below requirement':'Requirement met';
  const mark='<span class="event-requirement-indicator '+(below?'unmet':'met')+'" role="img" aria-label="'+status+'" title="'+status+'"><svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">'+(below?'<path d="m4 4 8 8m0-8-8 8"/>':'<path d="m3 8 3 3 7-7"/>')+'</svg></span>';
  const points='<span class="event-points-value">'+mark+fmt(r.points)+'</span>';
  return '<tr class="clickable '+(below?'below-requirement':'met-requirement')+'" data-below-requirement="'+below+'" data-search-names="'+esc(names)+'" onclick="location.hash=\'player/'+encodeURIComponent(r.playerId)+'\'"><td class="rank" data-value="'+esc(r.rank)+'">'+rankValue(r.rank)+'</td><td data-value="'+esc(r.name)+'"><button class="player-link">'+esc(r.name)+'</button>'+note+'</td><td class="num" data-value="'+esc(r.points)+'">'+points+'<span class="mobile-listing-meta mobile-requirement-status '+(below?'negative':'positive')+'">'+status+'</span></td><td class="num" data-value="'+esc(r.started)+'">'+esc(r.started)+'</td><td class="num" data-value="'+esc(r.completed)+'">'+esc(r.completed)+'</td><td class="num" data-value="'+esc(r.ppq)+'">'+avg(r.ppq)+'</td></tr>';
 }).join('');
 const legend='<span><span class="event-requirement-indicator met" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="m3 8 3 3 7-7"/></svg></span> Requirement met</span><span><span class="event-requirement-indicator unmet" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="m4 4 8 8m0-8-8 8"/></svg></span> Below requirement</span>';
 return '<section class="card table-card event-results-listing event-player-results" aria-labelledby="eventResultsHeading"><div class="table-head event-results-head"><div><h2 id="eventResultsHeading" class="semantic-heading">'+signalMetricIcon('users')+'Player results</h2><span class="muted">'+rows.length+' players · '+met+' met requirement · '+belowCount+' below requirement</span></div>'+filter+'</div><div class="listing-toolbar"><div class="listing-search">'+signalMetricIcon('search')+'<input id="eventPlayerSearch" type="search" aria-label="Search event governors" placeholder="Search governors…" value="'+esc(state.query)+'" oninput="setEventResultsQuery(this.value)"></div><button type="button" class="watchlist-filter listing-reset" id="eventResultsReset" onclick="resetEventResults()">Clear filters</button><span id="eventResultsCount" class="muted listing-count" aria-live="polite"></span></div><div class="requirement-legend">'+legend+'</div>'+ mobileListingStart('results','event-results-scroll','Scrollable event player results') +'<table id="eventPlayersTable" data-requirement-filter="'+state.mode+'"><thead><tr>'+headers.map(([label,type],i)=>sortHead(label,'eventPlayersTable',i,type)).join('')+'</tr></thead><tbody>'+body+'</tbody></table></div><div id="eventResultsEmpty" class="empty" hidden>No matching governors. Try a different name or clear the filters.</div><div class="listing-footer"><span class="muted" id="eventResultsPageInfo"></span><div class="pagination" id="eventResultsPagination" role="navigation" aria-label="Event results pages"></div></div></section>';
}
function initializeEventResults(){
 const state=eventResultsState();
 sortTable('eventPlayersTable',state.sort.col,state.sort.type,{direction:state.sort.dir,preservePage:true});
}
function refreshEventResults(){
 const table=document.getElementById('eventPlayersTable');
 if(!table)return;
 const state=eventResultsState(),query=state.query.trim().toLowerCase();
 const rows=Array.from(table.tBodies[0].rows);
 const matches=rows.filter(row=>(state.mode==='all'||row.dataset.belowRequirement==='true')&&(!query||row.dataset.searchNames.includes(query)));
 const pages=Math.max(1,Math.ceil(matches.length/eventResultsPageSize));
 state.page=Math.max(0,Math.min(state.page,pages-1));
 const start=state.page*eventResultsPageSize;
 const visible=new Set(matches.slice(start,start+eventResultsPageSize));
 rows.forEach(row=>row.hidden=!visible.has(row));
 table.dataset.requirementFilter=state.mode;
 table.querySelectorAll('th.sortable').forEach(th=>th.setAttribute('aria-sort',Number(th.dataset.col)===state.sort.col?(state.sort.dir==='asc'?'ascending':'descending'):'none'));
 document.querySelectorAll('[data-requirement-period]').forEach(button=>{
  const selected=button.dataset.requirementPeriod===state.mode;
  button.classList.toggle('active',selected);button.setAttribute('aria-pressed',String(selected));
 });
 document.getElementById('eventResultsCount').textContent=matches.length+' of '+rows.length+' matching results';
 document.getElementById('eventResultsEmpty').hidden=matches.length!==0;
 document.getElementById('eventResultsReset').disabled=!query&&state.mode==='all';
 document.getElementById('eventResultsPageInfo').textContent=matches.length?'Showing '+(start+1)+'–'+Math.min(start+eventResultsPageSize,matches.length)+' of '+matches.length:'No results';
 const pagination=document.getElementById('eventResultsPagination');
 pagination.innerHTML=listingPagination(state.page,pages,'setEventResultsPage');
}
function listingPagination(page,pages,handler){
 if(pages<=1)return '';
 const button=(target,label,disabled=false,current=false,ariaLabel='')=>'<button type="button" data-list-page="'+target+'"'+(current?' class="active" aria-current="page"':'')+(disabled?' disabled':'')+(ariaLabel?' aria-label="'+ariaLabel+'"':'')+' onclick="'+handler+'('+target+')">'+label+'</button>';
 const indices=Array.from({length:pages},(_,i)=>i).filter(i=>pages<=7||i===0||i===pages-1||Math.abs(i-page)<=1);
 let previous=-1;
 const numbers=indices.map(i=>{const gap=i-previous>1?'<span class="pagination-gap" aria-hidden="true">…</span>':'';previous=i;return gap+button(i,String(i+1),false,i===page,'Page '+(i+1));}).join('');
 return button(page-1,'‹',page===0,false,'Previous page')+numbers+button(page+1,'›',page>=pages-1,false,'Next page');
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
 sessionStorage.setItem('playerPage','0');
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
 routeState.set(currentRouteKey,{scrollY:window.scrollY,playerFilter:document.getElementById('playerFilter')?.value||'',playerPage:sessionStorage.getItem('playerPage')||'0',playersPeriod,playersCategoryFilter,signalState:{...signalState},playerSort:{...playerSort},playerRecentSort:{...playerRecentSort},requirementFilter:document.getElementById('eventPlayersTable')?.dataset.requirementFilter||'all',tableSorts:Array.from(document.querySelectorAll('table[data-sort-col]')).map(t=>({id:t.id,col:Number(t.dataset.sortCol),dir:t.dataset.sortDir,type:t.querySelector('th.sortable[data-col="'+t.dataset.sortCol+'"]')?.dataset.type||'text'}))});
}
function restoreRouteState(key,restoreScroll=true){
 const state=routeState.get(key);
 if(state&&key==='#players'){playersPeriod=state.playersPeriod||'all';playersCategoryFilter=state.playersCategoryFilter||'all';if(state.playerSort)playerSort={...state.playerSort};if(state.playerRecentSort)playerRecentSort={...state.playerRecentSort};sessionStorage.setItem('playerPage',state.playerPage);playersView(state.playerFilter)}
 if(state&&key==='#signals'&&state.signalState){Object.assign(signalState,state.signalState);signalsView()}
 for(const sort of state?.tableSorts||[]){
  // Event listings restore their own query, requirement filter, sort and page.
  if(sort.id==='eventPlayersTable')continue;
  const table=document.getElementById(sort.id);
  if(!table)continue;
  // Restore the saved direction explicitly, rather than toggling the current sort.
  sortTable(sort.id,sort.col,sort.type,{direction:sort.dir})
 }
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
 if(name.startsWith('event/'))return 'Event detail';
 if(name.startsWith('player/'))return 'Player profile';
 return ({dashboard:'Dashboard',events:'Events',players:'Players',signals:'Signals'})[name]||'Dashboard';
}
function detailBackButton(fallback){
 const target=routeTrailPosition>0?routeTrail[routeTrailPosition-1]:fallback;
 return '<button type="button" class="back detail-back" onclick="goBack(\''+fallback+'\')"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m12 19-7-7 7-7M5 12h14"/></svg>Back to '+esc(routeBackLabel(target))+'</button>';
}
function goBack(fallback){
 saveRouteState();
 if(routeTrailPosition>0)history.back();
 else location.hash=fallback;
}
function closeMobileMenu(){document.querySelector('.topbar')?.classList.remove('menu-open');document.getElementById('mobileMenuButton')?.setAttribute('aria-expanded','false')}
function setPageTitle(label){document.title=label+' · Alliance Mobilization · Kingdom 3662';}
function missingRoute(kind,destination){
 nav(destination);
 const label=destination==='players'?'Players':destination==='events'?'Events':'Dashboard';
 app.innerHTML='<section class="hero"><div><div class="eyebrow">Navigation</div><h1>'+esc(kind)+' not found</h1><p class="sub">This link may be outdated, incomplete or no longer available.</p></div></section><section class="card route-recovery"><h2>Find your way back</h2><p class="muted">Use governor search or return to '+esc(label)+' to continue.</p><a class="watchlist-filter" href="#'+destination+'">Go to '+esc(label)+'</a></section>';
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
  const p=playerById(h.slice(7));if(p)return new URL('share/player/'+shareIdentity(p.id)+'/',location.href).href;
 }
 if(h.startsWith('event/')){
  const e=eventById(h.slice(6));if(e)return new URL('share/event/'+shareIdentity(e.id)+'/',location.href).href;
 }
 if(['dashboard','events','players','signals'].includes(h))return new URL('share/'+h+'/',location.href).href;
 return null;
}
function pageShareAction(){
 return '<div class="page-share-action"><button type="button" class="watchlist-filter" data-copy-page>'+signalMetricIcon('link')+'<span>Copy page link</span></button><span class="muted page-share-status" role="status"></span></div>';
}
async function copyShareLink(status,url){
 if(!status||!url)return;
 status.replaceChildren();
 try{await navigator.clipboard.writeText(url);status.textContent='Link copied';}
 catch{
  // Preserve the richer URL even when clipboard access is unavailable.
  const label=document.createElement('span');label.textContent='Copy this share link: ';
  const field=document.createElement('input');field.type='text';field.readOnly=true;field.value=url;field.setAttribute('aria-label','Share link');
  status.append(label,field);field.focus();field.select();
 }
}
app.addEventListener('click',e=>{
 const button=e.target.closest('[data-copy-page]');if(!button)return;
 copyShareLink(button.parentElement.querySelector('.page-share-status'),pageShareUrl());
});

function compareUrl(s){
 const q=new URLSearchParams({mode:s.mode==='events'?'events':'players'});
 for(const key of ['a','b','c'])if(s[key])q.set(key,String(s[key]));
 if(s.third&&!s.c)q.set('third','1');
 if(s.mode!=='events'&&s.period==='recent')q.set('period','recent');
 if(s.mode==='events'&&s.measure==='points')q.set('measure','points');
 return '#compare?'+q.toString();
}
function compareEntryLink(mode,id,period='all'){
 return '<a class="watchlist-filter compare-entry" href="'+esc(compareUrl({mode,a:id,period}))+'">'+signalMetricIcon('compare')+'Compare '+(mode==='events'?'event':'player')+'</a>';
}
function compareSubjects(mode){
 return mode==='events'?D.events.slice().reverse():D.players.slice().sort((a,b)=>a.currentName.localeCompare(b.currentName)||String(a.id).localeCompare(String(b.id)));
}
function compareSubject(mode,id){return compareSubjects(mode).find(x=>String(x.id)===String(id));}
function compareName(subject,mode){return mode==='events'?subject.name:subject.currentName;}
function compareState(){
 const q=new URLSearchParams(location.hash.split('?').slice(1).join('?'));
 const mode=q.get('mode')==='events'?'events':'players',seen=new Set(),ids={};
 for(const side of ['a','b','c']){
  const id=q.get(side)||'';
  ids[side]=id&&compareSubject(mode,id)&&!seen.has(id)?id:'';
  if(ids[side])seen.add(id);
 }
 return {mode,...ids,third:q.get('third')==='1'||!!ids.c,period:q.get('period')==='recent'?'recent':'all',measure:q.get('measure')==='points'?'points':'entries'};
}
function compareSlotLabel(mode,side){
 return (mode==='events'?'Event ':'Player ')+side.toUpperCase();
}
// Reuse the global search's ranked current/former-name matching for players.
function compareMatches(s,side,query=''){
 const others=['a','b','c'].filter(k=>k!==side).map(k=>s[k]),q=query.trim().toLowerCase();
 const matches=s.mode==='players'&&q?governorSearchMatches(query).map(x=>({subject:x.player,former:x.former})):
  compareSubjects(s.mode).filter(x=>!q||compareName(x,s.mode).toLowerCase().includes(q)).map(subject=>({subject,former:null}));
 return matches.filter(x=>!others.includes(String(x.subject.id)));
}
function compareSelector(s,side){
 const role=compareSlotLabel(s.mode,side),kind=s.mode==='events'?'event':'player',id='compare-'+side,subject=compareSubject(s.mode,s[side]),name=subject?compareName(subject,s.mode):'';
 return '<div class="compare-selector '+side+'"><div class="compare-selector-heading"><label for="'+id+'">'+role+'</label>'+(side==='c'?'<button type="button" class="watchlist-filter compare-remove" id="compareRemove" aria-label="Remove '+role+'">'+signalMetricIcon('cross')+'</button>':'')+'</div><div class="compare-combobox-wrap"><input id="'+id+'" type="text" role="combobox" aria-autocomplete="list" aria-controls="'+id+'-options" aria-expanded="false" aria-describedby="'+id+'-status" placeholder="Search or select '+kind+'…" autocomplete="off" spellcheck="false" data-compare-search="'+side+'" data-compare-id="'+esc(s[side])+'" data-compare-name="'+esc(name)+'" value="'+esc(name)+'">'+signalMetricIcon('chevronDown','signal-metric-icon compare-combobox-chevron')+'<div class="compare-search-popup" hidden><p id="'+id+'-status" class="muted global-search-status" role="status"></p><div id="'+id+'-options" role="listbox" aria-label="'+role+' options" class="compare-search-options"></div></div></div></div>';
}
function closeComparePicker(input){
 const popup=input.closest('.compare-combobox-wrap')?.querySelector('.compare-search-popup');if(!popup)return;
 popup.hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');
 input.value=input.dataset.compareName||'';
}
function closeComparePickers(except=null){
 app.querySelectorAll('[data-compare-search][aria-expanded="true"]').forEach(input=>{if(input!==except)closeComparePicker(input)});
}
function renderComparePicker(input,query=''){
 closeComparePickers(input);
 const s=compareState(),side=input.dataset.compareSearch,wrap=input.closest('.compare-combobox-wrap'),popup=wrap.querySelector('.compare-search-popup'),list=wrap.querySelector('[role="listbox"]'),status=wrap.querySelector('[role="status"]');
 const matches=compareMatches(s,side,query);
 status.textContent=matches.length?fmt(matches.length)+' matching '+(s.mode==='events'?'event':'player')+(matches.length===1?'':'s'):'No matching '+(s.mode==='events'?'events':'players');
 const clear=s[side]&&!query.trim()?'<div id="'+input.id+'-option-clear" role="option" aria-selected="false" class="global-search-option compare-option compare-option-clear" data-compare-option="" tabindex="-1">Clear selection</div>':'';
 list.innerHTML=clear+matches.map(({subject,former},i)=>'<div id="'+input.id+'-option-'+i+'" role="option" aria-selected="false" class="global-search-option compare-option" data-compare-option="'+esc(String(subject.id))+'" tabindex="-1"><span class="global-search-identity"><strong>'+esc(compareName(subject,s.mode))+'</strong>'+(former?'<small>Former name: '+esc(former)+'</small>':'')+'</span>'+(String(subject.id)===s[side]?signalMetricIcon('check'):'')+'</div>').join('');
 popup.hidden=false;input.setAttribute('aria-expanded','true');input.removeAttribute('aria-activedescendant');
 popup.scrollTop=0;list.scrollTop=0;
}
function chooseCompareOption(input,id){
 const s=compareState(),side=input.dataset.compareSearch;
 if(id&&(!compareSubject(s.mode,id)||compareSides.some(k=>k!==side&&s[k]===id)))return;
 closeComparePicker(input);
 updateCompare({[side]:id},'#'+input.id);
}
function moveCompareActive(input,step){
 const list=document.getElementById(input.getAttribute('aria-controls')),options=[...list.querySelectorAll('[role="option"]')];if(!options.length)return;
 const current=options.findIndex(o=>o.id===input.getAttribute('aria-activedescendant')),index=current<0?(step>0?0:options.length-1):(current+step+options.length)%options.length;
 options.forEach((o,i)=>o.setAttribute('aria-selected',String(i===index)));
 input.setAttribute('aria-activedescendant',options[index].id);
 options[index].scrollIntoView({block:'nearest'});
}
function compareSwapButton(s,left,right){
 const id=left==='a'?'compareSwap':'compareSwapBC',label='Swap '+compareSlotLabel(s.mode,left)+' and '+compareSlotLabel(s.mode,right);
 return '<button type="button" id="'+id+'" class="watchlist-filter compare-swap" data-compare-swap="'+left+right+'" aria-label="'+label+'" title="'+label+'" '+(!s[left]||!s[right]?'disabled':'')+'>'+signalMetricIcon('compare')+'</button>';
}
function compareSegment(key,options,selected,label){
 return '<div class="watchlist-filters" role="group" aria-label="'+esc(label)+'">'+options.map(([value,name])=>'<button type="button" class="watchlist-filter'+(selected===value?' active':'')+'" data-compare-key="'+key+'" data-compare-value="'+value+'" aria-pressed="'+(selected===value)+'">'+esc(name)+'</button>').join('')+'</div>';
}
function compareFormat(v,unit){
 if(!Number.isFinite(v))return '—';
 return unit==='score'||unit==='decimal'?v.toFixed(1):unit==='%'?v.toFixed(1)+'%':fmt(v);
}
function compareDelta(a,b,unit,kind='higher'){
 if(!Number.isFinite(a)||!Number.isFinite(b))return '<span class="muted">—</span>';
 const d=(a-b)*(kind==='rank'?-1:1),round=unit==='count'?Math.round(d):Math.round(d*10)/10;
 const tone=round===0||kind==='neutral'?'muted':round>0?'positive':'negative';
 const label=kind==='rank'?(round===0?'Unchanged':(round>0?'Up ':'Down ')+fmt(Math.abs(round))+' places'):(round>0?'+':'')+(unit==='count'?fmt(round):round.toFixed(1))+(unit==='%'?' pp':unit==='score'?' pts':'');
 return '<span class="'+tone+'">'+label+'</span>';
}
const compareSides=['a','b','c'];
function compareLegend(a,b,mode,c){
 return '<div class="compare-legend '+(mode==='players'?'compare-radar-legend':'')+'">'+[a,b,...(c?[c]:[])].map((p,i)=>'<span><i class="compare-swatch '+compareSides[i]+'"></i>'+esc(compareName(p,mode))+' · '+compareSlotLabel(mode,compareSides[i])+'</span>').join('')+'</div>';
}
function compareSection(id,title,icon,body,note='',controls='',info=''){
 return '<section class="compare-section" aria-labelledby="'+id+'"><div class="section-heading">'+(info?'<div class="compare-heading-with-info">':'')+'<h2 id="'+id+'" class="semantic-heading">'+signalMetricIcon(icon)+esc(title)+'</h2>'+(info?info+'</div>':'')+(note?'<span class="muted">'+esc(note)+'</span>':'')+controls+'</div>'+body+'</section>';
}
function compareRadarInfo(period,count=2){
 const title=period==='recent'?'Last 3 events':'All-time';
 const detail='The radar compares six normalized scores from 0 to 100%. Reliability measures actual requirement fulfillment, event participation and quest completion. Contribution measures points, quest efficiency and requirement attainment against matched alliance benchmarks; 150% of the benchmark earns 100%, capped after aggregation. Overall is the equally weighted mean of all six scores. '+(count===3?'Score spread is the highest minus lowest Overall score, available only when all three scores are rated.':'The difference is Player A minus Player B in score points.')+' All players use the same selected period, but eligible event windows may differ. All-time requires at least three eligible results; Last 3 events also requires at least two of the latest three eligible results. Quest metrics require at least 15 valid started or completed quests, respectively. Missing scores remain unavailable. Filled circles identify Player A, outlined squares Player B'+(count===3?' and outlined diamonds Player C':'')+'; select an axis for underlying values and evidence.'+(count===3?' Hiding a player removes that player’s path, markers, axis values and tooltip details from the radar only. Overall scores and recorded results remain available.':'');
 return '<button type="button" class="profile-signals-info pp-info compare-radar-info" '+chartTooltipAttributes('Metric comparison methodology',title+' · Six equally weighted metrics',detail)+'>'+signalMetricIcon('info')+'</button>';
}
function compareTable(rows,label,subjects=[],mode='events'){
 const three=subjects.length===3;
 const sides=compareSides.slice(0,three?3:2);
 const column=i=>'<th scope="col" class="num compare-column-'+sides[i]+'"><span'+(subjects[i]?' title="'+esc(compareName(subjects[i],mode))+'"':'')+'>'+compareSlotLabel(mode,sides[i])+'</span></th>';
 const cell=(r,side,i)=>{
  const value=compareFormat(r[side],r.unit);
  if(!three||i===0)return '<td class="num compare-column-'+side+(side==='b'?' compare-reference':'')+'">'+value+'</td>';
  const d=Number.isFinite(r.a)&&Number.isFinite(r[side])?r.a-r[side]:null;
  const detail=d===null?'Difference unavailable':r.kind==='rank'?(d===0?'Unchanged':(compareSlotLabel(mode,'a')+(d<0?' is up ':' is down '))+fmt(Math.abs(d))+' places'):(d>0?'+':'')+(r.unit==='count'?fmt(Math.round(d)):d.toFixed(1))+(r.unit==='%'?' pp':r.unit==='score'?' pts':'');
  return '<td class="num compare-column-'+side+'"><button type="button" class="compare-table-value" '+chartTooltipAttributes(r.label+' · '+compareName(subjects[i],mode),value,compareSlotLabel(mode,'a')+' minus '+compareSlotLabel(mode,side)+': '+detail)+'>'+value+'</button></td>';
 };
 return '<div class="card compare-table-card"><div class="compare-table-scroll" role="region" aria-label="'+esc(label)+'" tabindex="0"><table class="compare-table'+(three?' compare-table-three':'')+'"><thead><tr><th scope="col">Metric</th>'+sides.map((_,i)=>column(i)).join('')+(three?'':'<th scope="col" class="num">A − B</th>')+'</tr></thead><tbody>'+rows.map(r=>'<tr><th scope="row">'+esc(r.label)+'</th>'+sides.map((side,i)=>cell(r,side,i)).join('')+(three?'':'<td class="num">'+compareDelta(r.a,r.b,r.unit,r.kind)+'</td>')+'</tr>').join('')+'</tbody></table></div></div>';
}
// Same six axes, full names, icons and direct metric values as the player profile.
// Distinct circle, square and diamond markers remain visible at coincident scores.
function compareRadar(profiles,a,b,c,visibleSides=compareSides){
 const players=[a,b,...(c?[c]:[])],three=players.length===3,sides=compareSides.slice(0,players.length),visibleIndexes=sides.map((side,i)=>i).filter(i=>visibleSides.includes(sides[i]));
 const center=[210,173],radius=104;
 const point=(i,value)=>{const angle=i*Math.PI/3-Math.PI/2;return [center[0]+Math.cos(angle)*radius*value/100,center[1]+Math.sin(angle)*radius*value/100]};
 const polygon=values=>values.map((v,i)=>point(i,v).join(',')).join(' ');
 const grid=[25,50,75,100].map(v=>'<polygon class="profile-dna-grid'+(v===50?' profile-dna-mid':'')+'" points="'+polygon(Array(6).fill(v))+'"/>').join('');
 const spokes=profileAxes.map((axis,i)=>{const [x,y]=point(i,100);return '<line class="profile-dna-spoke" x1="'+center[0]+'" y1="'+center[1]+'" x2="'+x+'" y2="'+y+'"/>'}).join('');
 const values=profiles.map(p=>profileAxes.map(axis=>p.axes.find(x=>x.key===axis.key)?.score));
 const shapes=visibleIndexes.slice().reverse().map(i=>{
  const side=sides[i],vals=values[i];
  return vals.every(Number.isFinite)?'<polygon points="'+polygon(vals)+'" class="compare-radar-shape '+side+'" data-compare-series="'+side+'"/>':vals.map((v,k)=>{
   const j=(k+1)%6;if(!Number.isFinite(v)||!Number.isFinite(vals[j]))return '';
   const [x1,y1]=point(k,v),[x2,y2]=point(j,vals[j]);
   return '<line class="compare-radar-line '+side+'" data-compare-series="'+side+'" x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'"/>';
  }).join('');
 }).join('');
 const fmtScore=v=>Number.isFinite(v)?v.toFixed(1)+'%':'—';
 const names=players.map(p=>p.currentName);
 const labelPositions=[[210,23],[347,82],[347,238],[210,303],[73,238],[73,82]];
 const labels=profileAxes.map((axis,i)=>{
  const [x,y]=labelPositions[i];
  const details=visibleIndexes.map(j=>{
   const metric=profiles[j].axes.find(x=>x.key===axis.key);
   return names[j]+': '+(Number.isFinite(metric?.value)?metric.value.toFixed(1)+'% underlying value':'Underlying value unavailable')+(metric?.evidence?' · '+metric.evidence:'');
  }).join(' | ');
  const tooltip=chartTooltipAttributes(axis.label,visibleIndexes.map(j=>names[j]+': '+fmtScore(values[j][i])).join(' · '),details+' · '+axis.description+(axis.group==='contribution'?' · 150% of matched benchmark = 100% performance score.':''));
  const markers=visibleIndexes.map(j=>{
   const value=values[j][i];if(!Number.isFinite(value))return '';
   const [mx,my]=point(i,value),side=sides[j],attrs='class="compare-radar-dot '+side+'" data-compare-series="'+side+'"';
   return j===2?'<path '+attrs+' d="M'+mx+' '+(my-8)+'L'+(mx+8)+' '+my+' '+mx+' '+(my+8)+' '+(mx-8)+' '+my+'Z"/>':j===1?'<rect '+attrs+' x="'+(mx-5.3)+'" y="'+(my-5.3)+'" width="10.6" height="10.6" rx=".7"/>':'<circle '+attrs+' cx="'+mx+'" cy="'+my+'" r="3.1"/>';
  }).join('');
  const iconX=x-axis.lines[0].length*3.2-7;
  const icon='<g class="profile-dna-icon '+axis.group+'" aria-hidden="true" transform="translate('+iconX+' '+(y-10)+') scale(.5)">'+signalMetricIcons[axis.icon]+'</g>';
  const lastY=y+13*(axis.lines.length-1);
  return '<g class="chart-tooltip-target compare-radar-target '+axis.group+'" data-compare-axis="'+axis.key+'" tabindex="0" focusable="true" role="img" '+tooltip+'>'+markers+icon+
   '<text class="profile-dna-label '+axis.group+'" x="'+x+'" y="'+y+'" text-anchor="middle">'+axis.lines.map((line,j)=>'<tspan x="'+(j?x:x+8)+'" dy="'+(j?13:0)+'">'+esc(line)+'</tspan>').join('')+'</text>'+
   '<text x="'+x+'" y="'+(lastY+17)+'" class="compare-radar-values" text-anchor="middle">'+visibleIndexes.map((j,k)=>(k?'<tspan class="compare-radar-separator"> / </tspan>':'')+'<tspan class="compare-radar-value '+sides[j]+'" data-compare-value-side="'+sides[j]+'">'+(three&&visibleIndexes.length>1&&Number.isFinite(values[j][i])?values[j][i].toFixed(1):fmtScore(values[j][i]))+'</tspan>').join('')+'</text></g>';
 }).join('');
 const desc=profileAxes.map((axis,i)=>axis.label+': '+visibleIndexes.map(j=>names[j]+' '+fmtScore(values[j][i])).join(', ')).join('; ');
 return '<svg class="profile-dna-chart compare-radar'+(three?' compare-radar-three':'')+'" viewBox="0 0 420 340" role="img" aria-label="'+esc('Six performance metrics, each 0–100%: '+desc)+'">'+grid+spokes+shapes+labels+'</svg>';
}
function comparePlayerContent(a,b,s,c){
 const players=[a,b,...(c?[c]:[])],three=players.length===3,profiles=players.map(p=>profileSelectedPeriod(p,s.period)),period=s.period==='recent'?'Last 3 events':'All-time';
 const subjects=players.map((p,i)=>{
  const profile=profiles[i],side=compareSides[i],category=s.period==='recent'?recentPlayerPerformance(p)?.category||'unavailable':playerRequirementScore(p).category;
  const score=compareFormat(profile.dnaScore,'score');
  const help=chartTooltipAttributes(period+' classification',performanceLabels[category],classificationMethod+' · '+profile.count+' eligible events');
  return '<div class="compare-player-summary '+side+'" data-compare-subject="'+side+'"><span class="compare-subject-label"><i class="compare-swatch '+side+'" aria-hidden="true"></i>'+compareSlotLabel('players',side)+'</span><h3><a href="#player/'+encodeURIComponent(p.id)+'">'+esc(p.currentName)+'</a></h3><button type="button" class="compare-player-classification" data-compare-classification="'+side+'" '+help+'>'+classificationLabel(category)+'</button><span class="kpi-label">Overall score</span><strong class="compare-player-overall" data-compare-score="'+side+'">'+score+(Number.isFinite(profile.dnaScore)?'<small> / 100</small>':'')+'</strong><span class="muted compare-coverage">'+profile.count+' eligible events</span>'+(three?'<button type="button" class="watchlist-filter compare-series-toggle" data-compare-series-toggle="'+side+'" aria-pressed="true" aria-label="Show '+esc(p.currentName)+' on radar">'+signalMetricIcon('attention')+'<span>Shown</span></button>':'')+'</div>';
 }).join('');
 const raw=[['Average points / event','averagePoints','count','higher'],['Recorded events','eventsParticipated','count','neutral'],['Best event rank','bestRank','count','rank'],['Average points / quest','averagePPQ','decimal','higher']].map(([label,key,unit,kind])=>({label,unit,kind,...Object.fromEntries(players.map((p,i)=>[compareSides[i],signalNumber(p[key])]))}));
 const scores=profiles.map(p=>p.dnaScore),spread=scores.every(Number.isFinite)?Math.max(...scores)-Math.min(...scores):null;
 const diff=three?'<div class="compare-inline-difference"><span class="muted">Overall score spread · Highest minus lowest</span><strong data-compare-spread>'+ (spread===null?'—':spread.toFixed(1)+' pts')+'</strong></div>':'<div class="compare-inline-difference"><span class="muted">Overall score difference · A − B</span><strong data-compare-delta="overall">'+compareDelta(scores[0],scores[1],'score')+'</strong></div>';
 return compareSection('compareMetrics','Metric comparison','radar','<div class="card compare-chart-card compare-player-radar-card'+(three?' compare-three':'')+'"><div class="compare-player-summaries">'+subjects+'</div>'+diff+compareRadar(profiles,a,b,c)+'<p class="muted profile-dna-caption">0–100% · Contribution target: 150% of matched alliance benchmarks. Select or hover a metric for underlying values and calculation details.</p><p class="muted compare-assessment-note">Same assessment period; individual eligible event windows may differ. Unavailable scores remain unavailable.</p></div>','', '<div class="compare-period-control">'+compareSegment('period',[['all','All-time'],['recent','Last 3 events']],s.period,'Shared player assessment period')+'</div>',compareRadarInfo(s.period,players.length))+
 compareSection('compareRecorded','Recorded results','results',compareLegend(a,b,'players',c)+compareTable(raw,'All-time recorded player results',players,'players'),'All-time · independent of selected period');
}
function compareEventContent(a,b,s,c){
 const events=[a,b,...(c?[c]:[])],three=events.length===3,m=events.map(eventAnalytics),p=m.map(x=>allianceDevelopmentValue({metrics:x},'points')),rank=m.map(x=>allianceDevelopmentValue({metrics:x},'placement'));
 const subjects=events.map((e,i)=>{
  const side=compareSides[i];
  return '<article class="compare-event-subject '+side+'"><div class="compare-event-identity"><span class="compare-subject-label"><i class="compare-swatch '+side+'" aria-hidden="true"></i>'+compareSlotLabel('events',side)+'</span><h3><a href="#event/'+encodeURIComponent(e.id)+'">'+esc(e.name)+'</a></h3><span class="muted">'+esc(formatEventDateRange(e.start,e.end))+'</span></div><div class="compare-event-points"><span class="kpi-label">Reported points</span><strong data-compare-points="'+side+'">'+compareFormat(p[i],'count')+'</strong></div><div class="compare-event-placement"><span class="muted">Placement</span> <strong data-compare-placement="'+side+'">'+compareFormat(rank[i],'count')+'</strong></div></article>';
 }).join('');
 const outcomeDiff=i=>{
  const relative=Number.isFinite(p[0])&&Number.isFinite(p[i])&&p[i]>0?100*(p[0]-p[i])/p[i]:null,side=compareSides[i];
  return '<div class="compare-event-difference-group"><span class="compare-column-'+side+'">A − '+side.toUpperCase()+'</span><div><strong>'+compareDelta(p[0],p[i],'count')+'</strong><span class="muted"> points · '+(relative===null?'Relative change unavailable':(relative>0?'+':'')+relative.toFixed(1)+'%')+'</span></div><div>'+compareDelta(rank[0],rank[i],'count','rank')+'</div></div>';
 };
 const diff='<div class="compare-outcome-differences"><div class="compare-outcome-difference-heading"><span>Event A vs. reference</span><span>Points change</span><span>Placement change</span></div>'+events.slice(1).map((_,i)=>outcomeDiff(i+1)).join('')+'</div>';
 const row=(key,label,unit,kind)=>({label,unit,kind,...Object.fromEntries(m.map((x,i)=>[compareSides[i],x[key]]))});
 const metrics=eventProfileGroups.flatMap(([group,label,keys])=>keys.map((k,i)=>({...row(k,eventProfileMetrics[k][0],eventProfileMetrics[k][1]==='%'?'%':eventProfileMetrics[k][1]==='ppq'?'decimal':'count'),group,groupLabel:i===0?label:''})));
 const concentration=[row('medianPoints','Median points','count','neutral'),row('averagePoints','Average points','count','neutral'),row('top20PercentShare','Top 20% share','%','neutral')];
 concentration.push({label:'150% or more',unit:'%',kind:'neutral',...Object.fromEntries(m.map((x,i)=>[compareSides[i],x.minimum>0?signalRatio(x.bands.below200.count+x.bands.atLeast200.count,x.validPointEntries,100):null]))});
 const bands=[['zero','Zero points'],['below75','Below 75%'],['below100','75–<100%'],['below150','100–<150%'],['below200','150–<200%'],['atLeast200','200% or more'],['unavailable','Unavailable']];
 const bandRows=bands.map(([key,label])=>({label,threshold:key==='below150',...Object.fromEntries(m.map((x,i)=>[compareSides[i],signalRatio(x.bands[key][s.measure==='points'?'points':'count'],s.measure==='points'?x.recordedPoints:x.recordedEntries,100)]))}));
 const quality=[row('recordedEntries','Recorded account entries','count','neutral'),row('validPointEntries','Valid point entries','count','neutral'),row('invalidPointEntries','Invalid point entries','count','neutral'),row('invalidQuestRows','Invalid quest rows','count','neutral'),row('recordedPoints','Reconstructed points','count','neutral'),row('pointsDiscrepancy','Reported minus reconstructed','count','neutral')];
 const sides=compareSides.slice(0,events.length);
 const metaRows=[['Minimum requirement',events.map((_,i)=>compareFormat(m[i].minimum,'count'))],['Levels completed',events.map(e=>e.level??'—')],['Reward',events.map(e=>e.reward??'—')]];
 const metadata='<div class="compare-table-scroll" role="region" aria-label="Recorded event metadata" tabindex="0"><table class="compare-table compare-event-metadata"><thead><tr><th scope="col">Recorded metadata</th>'+sides.map(side=>'<th scope="col" class="num compare-column-'+side+'">Event '+side.toUpperCase()+'</th>').join('')+'</tr></thead><tbody>'+metaRows.map(([label,values])=>'<tr><th scope="row">'+esc(label)+'</th>'+values.map((v,i)=>'<td class="num compare-column-'+sides[i]+'">'+esc(String(v))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 const help='<button type="button" class="profile-signals-info" '+chartTooltipAttributes('Event comparison methodology','Recorded results · Native units','Event metrics are descriptive, not normalized player scores. Differences compare Event A minus the reference event; percentage differences are percentage points (pp). Smaller placement numbers are better. Missing values are unavailable. No composite event score.')+'>'+signalMetricIcon('info')+'</button>';
 return compareSection('compareOutcome','Event comparison','results','<div class="card compare-event-outcome compact-event-comparison"><div class="compare-event-subjects'+(three?' compare-three':'')+'">'+subjects+'</div>'+diff+'<section class="compare-event-metric-summary" aria-labelledby="compareMetrics"><div class="compare-chart-header"><h3 id="compareMetrics" class="semantic-heading">'+signalMetricIcon('gauge')+'Performance comparison</h3><span class="muted">A minus reference · pp for percentages</span></div>'+compareEventMetricTable(metrics,events)+'</section></div>','','',help)+
 compareSection('compareDistribution','Contribution distribution','distribution','<div class="card compare-chart-card compact-event-distribution"><div class="compare-chart-header"><h3 class="semantic-heading">Requirement attainment distribution</h3>'+compareSegment('measure',[['entries','Entries'],['points','Points']],s.measure,'Distribution measure')+'</div><div class="compare-compact-legend">'+sides.map(side=>'<span><i class="compare-swatch '+side+'" aria-hidden="true"></i>Event '+side.toUpperCase()+'</span>').join('')+'</div><p class="muted">'+(s.measure==='points'?'Share of reconstructed valid points':'Share of all recorded account entries')+' · 100% attainment threshold</p>'+compareGroupedDistribution(bandRows,events,s.measure)+'</div>')+
 '<section class="compare-section" aria-labelledby="compareQuality"><details class="card compare-quality-details"><summary id="compareQuality" class="disclosure-row"><h2 class="disclosure-heading">'+signalMetricIcon('database','disclosure-icon')+'<span class="disclosure-copy"><span class="disclosure-title">Additional event analysis</span><span class="disclosure-meta">Recorded metadata, contribution profile and data quality</span></span><svg class="disclosure-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></h2></summary><div class="compare-quality-content">'+metadata+'<h3 class="semantic-heading compare-subheading">Contribution profile</h3>'+compareTable(concentration,'Contribution concentration comparison',events)+'<h3 class="semantic-heading compare-subheading">Data quality</h3>'+compareTable(quality,'Event data quality',events)+'<p class="muted">Account entries are not historical membership rosters. Missing or invalid observations are excluded only from the affected metric. Reported totals and reconstructed totals are not interchangeable.</p></div></details></section>';
}

// A single native-unit table for both subject counts; the reference columns show A-minus-reference directly.
function compareEventMetricTable(rows,events){
 const sides=compareSides.slice(0,events.length);
 return '<div class="compare-table-scroll compare-event-metric-scroll" role="region" aria-label="Six event performance metrics" tabindex="0"><table class="compare-table compare-event-metric-table"><thead><tr><th scope="col">Metric</th>'+sides.map(side=>'<th scope="col" class="num compare-column-'+side+'">Event '+side.toUpperCase()+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr'+(r.groupLabel?' class="compare-metric-group-start"':'')+'><th scope="row">'+(r.groupLabel?'<span class="compare-metric-group '+r.group+'">'+signalMetricIcon(r.group==='reliability'?'target':'bars')+esc(r.groupLabel)+'</span>':'')+'<span>'+esc(r.label)+'</span></th>'+sides.map((side,i)=>{
  const value=compareFormat(r[side],r.unit);
  if(i===0)return '<td class="num compare-column-a"><strong>'+value+'</strong></td>';
  const delta=Number.isFinite(r.a)&&Number.isFinite(r[side])?r.a-r[side]:null;
  const detail=delta===null?'Difference unavailable':(delta>0?'+':'')+(r.unit==='count'?fmt(Math.round(delta)):delta.toFixed(1))+(r.unit==='%'?' pp':'');
  return '<td class="num compare-column-'+side+'"><button type="button" class="compare-table-value compare-native-value" '+chartTooltipAttributes(r.label+' · '+events[i].name,value,'Event A minus Event '+side.toUpperCase()+': '+detail)+'><strong>'+value+'</strong><span class="compare-native-delta">'+compareDelta(r.a,r[side],r.unit)+'</span></button></td>';
 }).join('')+'</tr>').join('')+'</tbody></table></div>';
}

// Grouped columns compare the same seven bands, including unavailable.
// Missing observations have an explicit dash instead of a zero-height bar.
function compareGroupedDistribution(rows,events,measure){
 const sides=compareSides.slice(0,events.length),vals=rows.flatMap(r=>sides.map(side=>r[side])).filter(Number.isFinite);
 const step=Math.max(10,Math.ceil(Math.max(0,...vals)/40)*10),max=step*4;
 const base=180,scale=140/max,x=i=>48+i*76;
 const grid=Array.from({length:5},(_,i)=>'<line x1="38" x2="578" y1="'+(base-i*step*scale)+'" y2="'+(base-i*step*scale)+'" class="compare-distribution-grid"/><text x="32" y="'+(base-i*step*scale+4)+'" text-anchor="end">'+i*step+'%</text>').join('');
 const labels=['Zero','<75%','75–<100%','100–<150%','150–<200%','≥200%','Unavailable'];
 const groups=rows.map((r,i)=>{
  const bars=sides.map((side,j)=>{
   const v=r[side],px=x(i)+(3-sides.length)*8+j*16,h=Number.isFinite(v)?v*scale:null;
   const tip=chartTooltipAttributes(events[j].name+' · '+r.label,compareFormat(v,'%'),'Share of '+(measure==='points'?'reconstructed valid points':'all recorded account entries'));
   return '<g tabindex="0" role="img" class="chart-tooltip-target compare-distribution-target" '+tip+' data-compare-band-side="'+side+'">'+(h===null?'<text x="'+(px+6)+'" y="'+(base-4)+'" text-anchor="middle">—</text>':h===0?'<line x1="'+px+'" x2="'+(px+12)+'" y1="'+(base-1)+'" y2="'+(base-1)+'" class="compare-distribution-zero '+side+'"/>':'<rect class="compare-distribution-bar '+side+'" x="'+px+'" y="'+(base-h)+'" width="12" height="'+h+'" rx="2"/>')+'</g>';
  }).join('');
  return '<g class="compare-distribution-band">'+bars+'<text x="'+(x(i)+22)+'" y="197" text-anchor="middle">'+esc(labels[i])+'</text></g>';
 }).join('');
 const desc=rows.map(r=>r.label+': '+events.map((e,i)=>e.name+' '+compareFormat(r[compareSides[i]],'%')).join(', ')).join('; ');
 return '<div class="compare-distribution-scroll" role="region" aria-label="Grouped requirement attainment distribution" tabindex="0"><svg class="compare-grouped-distribution" viewBox="0 0 590 212" role="img" aria-label="'+esc(desc)+'">'+grid+'<line class="compare-distribution-threshold" x1="260" x2="260" y1="27" y2="'+base+'"/><text x="265" y="21">100% threshold</text>'+groups+'</svg></div><p class="muted">Select a column for the exact value. — means unavailable.</p>';
}

function compareView(){
 nav('compare');
 const s=compareState(),a=compareSubject(s.mode,s.a),b=compareSubject(s.mode,s.b),c=compareSubject(s.mode,s.c),ready=!!(a&&b);
 const sections=s.mode==='events'?[['compareOutcome','Event comparison'],['compareDistribution','Contribution distribution'],['compareQuality','Additional analysis']]: [['compareMetrics','Metric comparison'],['compareRecorded','Recorded results']];
 const hasBack=routeTrailPosition>0&&/^#(?:player|event)\//.test(routeTrail[routeTrailPosition-1]||'');
 app.innerHTML='<section class="detail-head '+(hasBack?'back-first':'')+'">'+(hasBack?detailBackButton(s.mode):'')+'<div><div class="eyebrow">Performance intelligence</div><h1>Compare</h1><p class="sub">Compare two or three governors or recorded alliance events.</p></div></section>'+
 (ready?inPageNavigation([['compareSelection','Comparison selection'],...sections]):'')+
 '<section class="card compare-setup" aria-labelledby="compareSelection"><div class="compare-chart-header"><h2 id="compareSelection" class="semantic-heading">'+signalMetricIcon('compare')+'Comparison selection</h2>'+compareSegment('mode',[['players','Players'],['events','Events']],s.mode,'Comparison type')+'</div><div class="compare-selector-grid'+(s.third?' compare-selector-three':'')+'">'+compareSelector(s,'a')+compareSwapButton(s,'a','b')+compareSelector(s,'b')+(s.third?compareSwapButton(s,'b','c')+compareSelector(s,'c'):'')+'</div><div class="compare-setup-footer">'+(!s.third?'<button type="button" class="watchlist-filter compare-add" id="compareAdd">+ Add another '+(s.mode==='events'?'event':'player')+'</button>':'')+'<button type="button" class="watchlist-filter" id="compareCopy" '+(!ready?'disabled':'')+'>'+signalMetricIcon('link')+'<span>Copy comparison link</span></button><span id="compareStatus" class="muted" role="status"></span></div></section>'+
 (ready?'<div id="compareResults">'+(s.mode==='players'?comparePlayerContent(a,b,s,c):compareEventContent(a,b,s,c))+'</div>':'<section class="card compare-empty" aria-label="Comparison results"><h2>Choose two '+(s.mode==='players'?'governors':'events')+'</h2><p class="muted">Select two different subjects above to see their differences. Search or select a name directly in each field.</p></section>');
}
function updateCompare(patch,focus){
 const s={...compareState(),...patch};
 const seen=new Set();for(const side of compareSides){if(s[side]&&seen.has(s[side]))s[side]='';if(s[side])seen.add(s[side]);}
 if(s.c)s.third=true;
 const oldKey=currentRouteKey,url=compareUrl(s),y=scrollY;
 history.replaceState(history.state,'',url);
 currentRouteKey=url;routeTrail[routeTrailPosition]=url;
 if(oldKey!==url&&routeState.has(oldKey))routeState.delete(oldKey);
 compareView();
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
 const option=e.target.closest('[data-compare-option]');
 if(option){const field=option.closest('.compare-combobox-wrap').querySelector('[data-compare-search]');chooseCompareOption(field,option.dataset.compareOption)}
});
app.addEventListener('pointerdown',e=>{if(e.target.closest('[data-compare-option]'))e.preventDefault()});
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
  const options=[...list.querySelectorAll('[data-compare-option]:not(.compare-option-clear)')],exact=options.find(o=>o.querySelector('strong')?.textContent.toLowerCase()===input.value.trim().toLowerCase());
  const choice=active||exact||(options.length===1?options[0]:null);
  if(choice)chooseCompareOption(input,choice.dataset.compareOption);
 }
});
app.addEventListener('focusout',e=>{
 const input=e.target.closest('[data-compare-search]');if(input&&input.getAttribute('aria-expanded')==='true'&&!input.closest('.compare-combobox-wrap').contains(e.relatedTarget))closeComparePicker(input);
});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.compare-combobox-wrap'))closeComparePickers()});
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
  button.innerHTML=signalMetricIcon(shown?'eyeOff':'attention')+'<span>'+(shown?'Hidden':'Shown')+'</span>';
  const state=compareState(),a=compareSubject(state.mode,state.a),b=compareSubject(state.mode,state.b),c=compareSubject(state.mode,state.c);
  const players=[a,b,...(c?[c]:[])],visible=[...card.querySelectorAll('[data-compare-series-toggle][aria-pressed="true"]')].map(control=>control.dataset.compareSeriesToggle);
  hideChartTooltip();chartTouchTarget=null;
  card.querySelector('.compare-radar').outerHTML=compareRadar(players.map(p=>profileSelectedPeriod(p,state.period)),a,b,c,visible);
 }else if(button.id==='compareCopy'){
  await copyShareLink(document.getElementById('compareStatus'),pageShareUrl());
 }
});

function route(){
 hideChartTooltip();chartTouchTarget=null;closeGlobalSearch();
 const h=location.hash.replace(/^#/,'');
 if(h==='compare'||h.startsWith('compare?')){compareView();setPageTitle('Compare');}
 else if(h.startsWith('player/')){
  const id=h.slice(7),player=playerById(id);
  if(player){playerView(id);setPageTitle('Player: '+player.currentName);}
  else missingRoute('Governor','players');
 }else if(h.startsWith('event/')){
  const id=h.slice(6),event=eventById(id);
  if(event){eventView(id);setPageTitle('Event: '+event.name);}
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
let globalSearchMatches=[],globalSearchActive=-1,pendingGlobalQuery=null;
function governorSearchMatches(query){
 const q=query.trim().toLowerCase();if(!q)return [];
 return D.players.flatMap(p=>{
  const name=String(p.currentName),current=name.toLowerCase(),former=(p.names||[]).filter(n=>n!==name).find(n=>String(n).toLowerCase().includes(q));
  const score=current===q?0:current.startsWith(q)?1:current.includes(q)?2:former?3:4;
  return score===4?[]:[{player:p,former:score===3?former:null,score}];
 }).sort((a,b)=>a.score-b.score||a.player.currentName.localeCompare(b.player.currentName)||String(a.player.id).localeCompare(String(b.player.id)));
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
 const matches=governorSearchMatches(query);globalSearchMatches=matches.slice(0,6);
 globalSearchStatus.textContent=matches.length?fmt(matches.length)+' matching governor'+(matches.length===1?'':'s'):'No matching governors';
 globalSearchResults.innerHTML=globalSearchMatches.map(({player,former},i)=>'<div id="globalSearchOption-'+i+'" role="option" aria-selected="false" class="global-search-option" data-global-option="'+i+'"><span class="global-search-identity"><strong>'+esc(player.currentName)+'</strong>'+(former?'<small>Former name: '+esc(former)+'</small>':'')+'</span><span aria-hidden="true">›</span></div>').join('')+'<div id="globalSearchOption-'+globalSearchMatches.length+'" role="option" aria-selected="false" class="global-search-option global-search-all" data-global-option="'+globalSearchMatches.length+'">View all matching governors <span aria-hidden="true">→</span></div>';
 globalSearchPopup.hidden=false;globalSearch.setAttribute('aria-expanded','true');setGlobalSearchActive(-1);
}
function showGlobalDirectory(query){
 playersPeriod='all';playersCategoryFilter='all';sessionStorage.setItem('playerPage','0');
 playerSort={col:2,dir:'desc'};playersView(query);setPageTitle('Players');window.scrollTo(0,0);focusRouteHeading();
}
function chooseGlobalSearch(index){
 const match=globalSearchMatches[index],query=globalSearch.value.trim();
 closeGlobalSearch();closeMobileMenu();saveRouteState();
 if(match){
  const destination='#player/'+encodeURIComponent(match.player.id);
  if(location.hash===destination){focusRouteHeading();window.scrollTo(0,0)}
  else location.hash=destination;
 }else{
  if(location.hash==='#players')showGlobalDirectory(query);
  else{pendingGlobalQuery=query;location.hash='players'}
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
globalSearchResults.addEventListener('pointerdown',e=>{if(e.target.closest('[data-global-option]'))e.preventDefault()});
globalSearchResults.addEventListener('click',e=>{const option=e.target.closest('[data-global-option]');if(option)chooseGlobalSearch(Number(option.dataset.globalOption))});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.search-wrap'))closeGlobalSearch()});
globalSearch.addEventListener('blur',closeGlobalSearch);
document.getElementById('skipToContent').addEventListener('click',()=>{focusRouteHeading();window.scrollTo(0,0)});
document.getElementById('footerUpdated').textContent='Source: alliance-mobilization.xlsx · Latest data: '+D.updatedFromWorkbook;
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
 if(key==='#players'&&pendingGlobalQuery!==null){const query=pendingGlobalQuery;pendingGlobalQuery=null;showGlobalDirectory(query)}
 else if(!redirected){
  restoreRouteState(key,historyTraversal);
  if(historyTraversal&&routeState.has(key)){routeInputModality='programmatic';app.focus({preventScroll:true});}
  else{window.scrollTo(0,0);focusRouteHeading()}
 }
 else{window.scrollTo(0,0);focusRouteHeading()}
});
route();
