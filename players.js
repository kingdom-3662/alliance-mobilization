// Player directory and profile workspace: presentation and independent player state.
// Shared assessment caches, classification, chart labels and routing remain in the application controller.
const requirementMinimumById=new Map(window.ALLIANCE_DATA.events.map(e=>[String(e.id),Number(e.minimumPoints)]));
const requirementMinimumByName=new Map(window.ALLIANCE_DATA.events.map(e=>[String(e.name),Number(e.minimumPoints)]));

const requirementPercentLabel=score=>score.percent===null?'Not rated':score.percent.toLocaleString('en-US',{maximumFractionDigits:1})+'%';
let playerSort={col:2,dir:'desc'};
let playersPeriod='all';
let playersCategoryFilter='all';
let playersAssessmentScope='current';
const assessmentDirectoryEnabled=()=>D.assessmentRegistry?.schemaVersion===1&&Array.isArray(D.assessmentRegistry.assessments);
function assessmentDirectoryMatches(p){
 if(!assessmentDirectoryEnabled()||playersAssessmentScope==='all')return true;
 const a=D.assessmentRegistry.assessments.find(a=>a.profileId===p.id);
 return playersAssessmentScope==='historical'?a?.period==='historical':a?.period!=='historical';
}
function setPlayersAssessmentScope(next){
 if(!assessmentDirectoryEnabled()||!['current','historical','all'].includes(next)||next===playersAssessmentScope)return;
 playersAssessmentScope=next;playerPageState='0';
 filterPlayersLive(document.getElementById('playerFilter')?.value||'');
 document.querySelectorAll('.players-assessment-scope [data-scope]').forEach(b=>{const active=b.dataset.scope===next;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
}
function playersAssessmentScopeControl(){
 if(!assessmentDirectoryEnabled())return '';
 return '<div class="players-assessment-scope watchlist-filters" role="group" aria-label="'+esc(uiText('Assessment scope'))+'">'+[['current','Current profiles'],['historical','Previous profiles'],['all','All profiles']].map(([key,label])=>'<button type="button" class="watchlist-filter'+(playersAssessmentScope===key?' active':'')+'" data-scope="'+key+'" aria-pressed="'+(playersAssessmentScope===key)+'" onclick="setPlayersAssessmentScope(\''+key+'\')">'+assessmentScopeLabel(label)+'</button>').join('')+'</div>';
}
let playerRecentSort={col:2,dir:'desc'};
const currentPlayersSort=()=>playersPeriod==='recent'?playerRecentSort:playerSort;
function playerPeriodStats(player,period){
 const recent=period==='recent'?recentPlayerPerformance(player):null;
 if(period==='recent'&&!recent)return null;
 const row=buildPlayerPeriodStats(player,period,recent?null:historicalProfileFor(player),recent,recentPerformanceEventWindow);
 row.requirementScore.label=performanceLabels[row.requirementScore.category];
 return row;
}
function sortedPlayers(query=''){
 return rankPlayerDirectory(D.players.map(p=>playerPeriodStats(p,playersPeriod)),'',playersCategoryFilter,currentPlayersSort()).filter(p=>assessmentDirectoryMatches(p)&&profileMatchesQuery(p,query));
}
function playerTableRow(p){
 const score=p.requirementScore,display=v=>Number.isFinite(v)?v.toFixed(1):'—';
 return `<tr class="clickable performance-row-${score.category}" onclick="location.hash='player/${encodeURIComponent(assessmentPublicId(p))}'"><td data-value="${p.originalPosition??''}">${p.originalPosition===null?'—':rankValue(p.originalPosition)}</td><td><button class="player-link">${esc(profileDisplayName(p))}</button>${assessmentContextInline(p)}<span class="mobile-listing-meta">${classificationLabel(score.category)}</span></td><td class="num players-overall" data-value="${Number.isFinite(p.overall)?p.overall:'' }"><span class="players-overall-inner">${Number.isFinite(p.overall)?'<span class="players-overall-track segmented-analytical-bar" aria-hidden="true">'+analyticalBarSegments(p.overall)+'</span>':''}<span class="players-overall-value">${display(p.overall)}</span></span></td><td class="num players-reliability">${display(p.reliability)}</td><td class="num players-contribution">${display(p.contribution)}</td><td class="num">${score.percent===null?'—':esc(requirementPercentLabel(score))}</td><td class="num">${p.eventsParticipated}</td><td class="num"><span class="watchlist-status ${score.category}">${classificationLabel(score.category)}</span></td></tr>`;
}
function playerPagination(page,pages){return listingPagination(page,pages,'setPlayerListingPage')}
function setPlayerListingPage(page){
 playerPageState=String(page);filterPlayersLive(document.getElementById('playerFilter')?.value||'');
 document.querySelector('#playersPagination [aria-current="page"]')?.focus({preventScroll:true});
}
function clearPlayerListingFilters(){
 const input=document.getElementById('playerFilter');if(input)input.value='';
 if(assessmentDirectoryEnabled()&&playersAssessmentScope!=='current')setPlayersAssessmentScope('current');
 setPlayersCategoryFilter('all');input?.focus({preventScroll:true});
}
function playerListingCount(list){
 const total=(playersPeriod==='recent'?recentPerformancePlayers().map(entry=>entry.player):D.players).filter(assessmentDirectoryMatches).length;
 return uiMessage('{count} of {total} matching profiles',{count:uiNumber(list.length),total:uiNumber(total)});
}

function updatePlayerSortHeaders(){const sort=currentPlayersSort();document.querySelectorAll('#playersTable th.sortable').forEach(th=>{th.classList.remove('sort-asc','sort-desc');const active=Number(th.dataset.col)===sort.col;th.setAttribute('aria-sort',active?(sort.dir==='asc'?'ascending':'descending'):'none');if(active)th.classList.add(sort.dir==='asc'?'sort-asc':'sort-desc')})}
function sortPlayers(col){const sort=currentPlayersSort();sort.dir=sort.col===col&&sort.dir==='asc'?'desc':'asc';sort.col=col;playerPageState='0';filterPlayersLive(document.getElementById('playerFilter')?.value||'')}


// Read-only participation evidence from the existing public AM profile.
// Neither a missing row nor an excluded row establishes kingdom membership.
// Keep event identities, row inclusion and scoring completely unchanged.
// Optional membership presentation data must be explicitly released after
// event-scoped identity and privacy review. The private evidence compiler
// never creates this public contract. Missing or invalid entries stay uncertain.
function participationMembershipStatus(data,profileId,eventId){
 const source=data.eventMembership;
 if(!source||![1,2].includes(source.schemaVersion)||source.publicationApproved!==true)return 'uncertain';
 if(source.schemaVersion===2&&!reviewedParticipationProfile(data,profileId))return 'uncertain';
 const profiles=source.profiles;
 if(!profiles||!Object.hasOwn(profiles,profileId))return 'uncertain';
 const events=profiles[profileId];
 if(!events||!Object.hasOwn(events,eventId))return 'uncertain';
 const status=events[eventId];
 return ['confirmed_member','confirmed_outside','likely_member','likely_outside','observed_member','uncertain'].includes(status)?status:'uncertain';
}
function participationEventStatus(event,profileId,data){
 const rows=event.rows.filter(row=>String(row.playerId)===String(profileId));
 const included=rows.some(row=>row.includeInPlayerStats!==false);
 const excluded=rows.some(row=>row.includeInPlayerStats===false);
 return included?(excluded?'mixed':'recorded'):(excluded?'excluded':participationMembershipStatus(data,String(profileId),String(event.id)));
}
function participationHistoryLabel(item){
 const status=item.status;
 const label={recorded:'Participated',missed:'Missed',legacy_missed:'Missed',excluded:'Excluded result',invalid:'No eligible result',before_assessment:'Before assessed period',before_joining:'Before joining',after_leaving:'After leaving',outside_ownership:'Outside ownership period',confirmed_outside:'Outside kingdom',likely_outside:'Outside kingdom',uncertain:'Kingdom status unknown'}[status]||'Not assessed';
 const detail=status==='legacy_missed'?'No result · current scoring rule':item.detail==='likely_member'?'Estimated presence':item.detail==='likely_outside'?'Estimated absence':item.detail==='observed_member'?'Presence observed':item.assessed&&!item.played&&status!=='missed'?'No result · current scoring rule':'';
 return uiText(label)+(detail?' · '+uiText(detail):'');
}
function participationYear(event){
 const m=String(event.name).match(/(\d{4})$/);
 return m?m[1]:'';
}
function participationMonth(event){
 const m=String(event.name).match(/^([A-Za-z]+) (\d{4})$/),months=['January','February','March','April','May','June','July','August','September','October','November','December'];
 const n=m?months.indexOf(m[1]):-1;
 return n<0?uiEventName(event.name,true):new Intl.DateTimeFormat(uiLanguage(),{month:'short',timeZone:'UTC'}).format(new Date(Date.UTC(Number(m[2]),n,1)));
}
// Match the existing shared SVG icon vocabulary for every disclosure and marker.
function participationMarker(item){
 return signalMetricIcon(item.played?'check':item.assessed?'outcomeUnavailable':item.status==='outside_ownership'?'compare':item.status==='uncertain'?'info':item.status==='excluded'?'cross':'outcomeUnavailable','participation-state-icon');
}
function participationTile(item){
 const {event,status}=item,label=uiEventName(event.name)+' · '+participationHistoryLabel(item);
 return '<li><a class="participation-event" data-participation-status="'+status+'" data-assessed="'+item.assessed+'" data-played="'+item.played+'" data-event-id="'+esc(String(event.id))+'" href="#event/'+encodeURIComponent(event.id)+'" aria-label="'+esc(label)+'" title="'+esc(label)+'"><span class="participation-marker-track"><span class="participation-mark" aria-hidden="true">'+participationMarker(item)+'</span></span><span class="participation-date" aria-hidden="true">'+esc(participationMonth(event))+'</span></a></li>';
}
function participationBar(value){
 return '<div class="segmented-analytical-bar participation-bar" aria-hidden="true">'+analyticalBarSegments(value)+'</div>';
}
function participationHistoryCount(played,window){
 return esc(uiMessage('{played} of {total} assessed events',{played:uiNumber(played),total:uiNumber(window)}));
}
function syncParticipationYears(section){
 const button=section?.querySelector('.participation-expand-all');
 if(!button)return;
 const expanded=[...section.querySelectorAll('.participation-year')].every(y=>y.open);
 const label=uiText(expanded?'Collapse all years':'Expand all years');
 button.setAttribute('aria-expanded',String(expanded));
 button.setAttribute('aria-label',label);
 button.querySelector('span').textContent=label;
}
function toggleParticipationYears(button){
 const section=button.closest('.profile-participation-history'),years=[...section.querySelectorAll('.participation-year')],expand=years.some(y=>!y.open);
 years.forEach(y=>y.open=expand);
 syncParticipationYears(section);
}
function profileParticipationHistory(player,data=D){
 const assessment=assessParticipation(player,data),{items,played,window,missed,percent,reviewed}=assessment;
 if(!items.length)return '';
 const first=items.findIndex(x=>x.assessed),last=items.findLastIndex(x=>x.assessed);
 const active=items.filter((x,i)=>x.assessed||first>=0&&i>=first&&i<=last);
 const outside=items.filter(x=>!active.includes(x));
 const groups=new Map();
 for(const x of active){
  const year=participationYear(x.event);
  if(!groups.has(year))groups.set(year,[]);
  groups.get(year).push(x);
 }
 const years=[...groups].reverse(),expandAll=active.length<=24;
 const annual=years.map(([year,entries],index)=>{
  const n=entries.filter(x=>x.assessed).length,p=entries.filter(x=>x.played).length,rate=signalRatio(p,n,100);
  return '<details class="participation-year"'+(expandAll||index===0?' open':'')+' ontoggle="syncParticipationYears(this.closest(\'.profile-participation-history\'))"><summary class="disclosure-row participation-year-summary"><strong>'+esc(year||uiText('Event history'))+'</strong>'+participationBar(rate)+'<span class="muted participation-year-count">'+esc(uiNumber(p))+'/'+esc(uiNumber(n))+'</span><strong class="participation-year-percent">'+(rate===null?'—':esc(uiPercent(rate,1)))+'</strong>'+signalMetricIcon('chevronDown','disclosure-chevron')+'</summary><ul class="participation-timeline" aria-label="'+esc(year)+'">'+entries.map(participationTile).join('')+'</ul></details>';
 }).join('');
 const contexts=[];
 for(const item of outside){
  const index=items.indexOf(item);
  const label=item.status==='before_joining'?'Before joining':item.status==='after_leaving'?'After leaving':item.status==='outside_ownership'&&last>=0&&index>last?'After character transfer':item.status==='outside_ownership'?'Outside ownership period':item.status==='confirmed_outside'||item.status==='likely_outside'?'Outside kingdom':item.status==='uncertain'?'Kingdom status unknown':first>=0&&index<first?'Before assessed period':last>=0&&index>last?'After assessed period':'Not assessed';
  const previous=contexts.at(-1);
  if(previous?.label===label)previous.entries.push(item);
  else contexts.push({label,entries:[item]});
 }
 const contextHtml=contexts.map(({label,entries})=>'<details class="participation-context"><summary class="disclosure-row"><span><strong>'+esc(uiText(label))+'</strong><small class="muted">'+esc(uiMessage('{count} events not assessed',{count:uiNumber(entries.length)}))+'</small></span>'+signalMetricIcon('chevronDown','disclosure-chevron')+'</summary><p class="muted">'+esc(uiEventName(entries[0].event.name))+(entries.length>1?' – '+esc(uiEventName(entries.at(-1).event.name)):'')+'</p><ul class="participation-context-events">'+entries.map(item=>'<li><a href="#event/'+encodeURIComponent(item.event.id)+'">'+esc(uiEventName(item.event.name))+'</a><span class="muted">'+esc(participationHistoryLabel(item))+'</span></li>').join('')+'</ul></details>').join('');
 const legend='<div class="participation-legend"><span class="participation-legend-item"><span class="participation-legend-mark" data-played="true" aria-hidden="true">'+participationMarker({played:true})+'</span>'+esc(uiText('Participated'))+'</span><span class="participation-legend-item"><span class="participation-legend-mark" data-assessed="true" aria-hidden="true">'+participationMarker({assessed:true})+'</span>'+esc(uiText('Missed'))+'</span>'+(items.some(x=>!x.assessed)?'<span class="participation-legend-item"><span class="participation-legend-mark" data-assessed="false" aria-hidden="true">'+participationMarker({})+'</span>'+esc(uiText('Not assessed'))+'</span>':'')+'</div>';
 const note=reviewed?uiText('Estimates are based on dated observations; exact arrival and departure dates are not inferred.'):uiText('Current scoring uses the recorded event window until the reviewed kingdom and ownership data are approved.');
 return '<section class="profile-participation-history" aria-labelledby="profileParticipationHeading"><div class="participation-overall"><div class="participation-heading"><div><h3 id="profileParticipationHeading">'+esc(uiText('Event participation'))+'</h3><span class="muted">'+esc(uiMessage('{played} participated · {missed} missed',{played:uiNumber(played),missed:uiNumber(missed)}))+'</span></div><strong class="participation-overall-percent">'+(percent===null?'—':esc(uiPercent(percent,1)))+'</strong></div>'+participationBar(percent)+'<p class="muted participation-count">'+participationHistoryCount(played,window)+'</p></div><div class="participation-years">'+annual+'</div><div class="participation-controls">'+legend+(years.length>1?'<button type="button" class="profile-signals-toggle participation-expand-all" aria-expanded="'+expandAll+'" aria-label="'+esc(uiText(expandAll?'Collapse all years':'Expand all years'))+'" onclick="toggleParticipationYears(this)"><span>'+esc(uiText(expandAll?'Collapse all years':'Expand all years'))+'</span>'+signalMetricIcon('chevronDown','disclosure-chevron')+'</button>':'')+'</div>'+contextHtml+'<p class="muted participation-note">'+esc(note)+'</p></section>';
}

function playerRows(p){const order=new Map(D.events.map((e,i)=>[e.name,i]));return p.events.slice().sort((a,b)=>(order.get(b.event)??-1)-(order.get(a.event)??-1)).map(x=>`<tr><td data-value="${order.get(x.event)??-1}">${esc(uiEventName(x.event))}</td><td class="num" data-value="${x.rank}">${rankValue(x.rank)}</td><td class="num">${fmt(x.points)}</td><td class="num">${x.started}</td><td class="num">${x.completed}</td><td class="num">${avg(x.ppq)}</td></tr>`).join("")}


function profilePeriodClassification(player,period){
 const t=classificationTransition(player),recent=period==='recent',category=recent?t.to:t.from,score=recent?t.recent:t.historical;
 const title=recent?'Last 3 events':'All-time';
 return '<button type="button" class="profile-classification-title requirement-score-'+category+'" '+chartTooltipAttributes(uiText(title)+' · '+uiText('Classification'),uiText(performanceLabels[category]),assessmentInterpretationHelp()+' '+uiText(classificationMethod)+' · '+uiText('Average requirement attainment:')+' '+(Number.isFinite(score?.percent)?performancePercent(score.percent):uiText('Unavailable'))+' · '+uiMessage('{count} eligible results.',{count:score?.count||0}))+'>'+classificationLabel(category)+signalMetricIcon('info','profile-classification-info')+'</button>';
}

/* One classification distribution per selected assessment period. */
function performanceMixChart(entries,period='recent'){
 const descriptions={elite:'Exceptional reliability and contribution',strong:'Above-average contribution with strong reliability',reliable:'Meets absolute expectations',developing:'Below absolute expectations',underperformer:'Substantially below expectations',unavailable:'Insufficient comparable data'};
 const counts=Object.fromEntries(performanceCategories.map(k=>[k,0]));
 for(const entry of entries)counts[entry.category]++;
 const total=entries.length;
 const rows=performanceCategories.map(k=>{
  const share=total?100*counts[k]/total:0,active=playersCategoryFilter===k;
  return '<button type="button" class="classification-distribution-row classification-filter-row'+(active?' active':'')+'" data-filter="'+k+'" aria-controls="playersTable" aria-pressed="'+active+'" '+chartTooltipAttributes(uiText(performanceLabels[k]),uiMessage('{count} profiles',{count:fmt(counts[k])})+' · '+performancePercent(share),uiText(descriptions[k])+' · '+uiText('Select to filter the listing. Select again to clear.'))+' onclick="togglePlayersCategoryFilter(\''+k+'\')">'+classificationLabel(k)+'<span class="classification-distribution-track segmented-analytical-bar'+(k==='unavailable'?' hatched':'')+'" aria-hidden="true">'+analyticalBarSegments(share)+'</span><strong>'+fmt(counts[k])+'</strong><span class="muted">'+performancePercent(share)+'</span>'+signalMetricIcon('chevronRight','classification-filter-chevron')+'</button>';
 }).join('');
 const scope=period==='recent'?recentPerformanceEventWindow.map(e=>uiEventName(e.name)).join(' · ')+'. '+assessmentWindowHelp('recent')+' '+uiText('All six metrics must be comparable; missed events reduce participation. Players with no eligible result in this window are excluded.'):uiText('Current and previous recorded profiles are included. At least three eligible results and all six comparable metrics are required.');
 const help=chartTooltipAttributes(uiText('Performance classification'),uiText(period==='recent'?'Last 3 events':'All-time'),scope+' '+assessmentInterpretationHelp()+' '+uiText(classificationMethod)+' '+uiText('Each performance profile is counted once.'));
 return '<section class="card watchlist-mix-card interactive-distribution" aria-labelledby="performanceMixHeading"><div class="watchlist-mix-header"><div><h3 id="performanceMixHeading" class="semantic-heading">'+signalMetricIcon('distribution')+esc(uiText('Performance distribution'))+'</h3><p class="muted">'+esc(uiMessage('{count} profiles in scope',{count:uiNumber(total)}))+' · '+esc(uiText(period==='recent'?'Last 3 events':'All-time'))+'</p></div><button type="button" class="profile-signals-info" '+help+'>'+signalMetricIcon('info')+'</button></div><div class="classification-distribution" role="group" aria-label="Filter by performance classification" data-ui-label="Filter by performance classification"><div class="classification-distribution-head"><span data-ui-text="Classification">Classification</span><span></span><span data-ui-text="Profiles">Profiles</span><span data-ui-text="Share">Share</span><span></span></div>'+rows+'</div>'+assessmentCoverage(total-counts.unavailable,total,'profiles','not rated','A complete rating requires eligible history and all six comparable metrics.')+'<div class="distribution-footer"><span class="muted" data-ui-text="Select a classification to filter the listing.">Select a classification to filter the listing.</span><button type="button" class="watchlist-filter" id="clearClassificationFilter" onclick="setPlayersCategoryFilter(\'all\')" '+(playersCategoryFilter==='all'?'disabled':'')+' data-ui-text="Clear filter">Clear filter</button></div></section>';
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
 playerPageState='0';
 filterPlayersLive(document.getElementById('playerFilter')?.value||'');
 syncRecentPerformanceFilters('playersTable',next);
 const clear=document.getElementById('clearClassificationFilter');if(clear)clear.disabled=next==='all';
 const scope=document.getElementById('playersListingScope');if(scope)scope.textContent=uiText(next==='all'?({current:'Current profiles',historical:'Previous profiles',all:'All profiles'})[playersAssessmentScope]:performanceLabels[next])+' · '+uiText(playersPeriod==='recent'?'Last 3 events':'All-time');
}

function setPlayersPeriod(next){
 if(!['all','recent'].includes(next)||next===playersPeriod)return;
 const query=document.getElementById('playerFilter')?.value||'';
 playersPeriod=next;
 playerPageState='0';
 playersView(query);
 document.querySelector('.players-period-toggle [data-period="'+next+'"]')?.focus({preventScroll:true});
}
function playersList(query=''){return sortedPlayers(query);}
function playersListRows(list,page,size){
 return list.slice(page*size,(page+1)*size).map(playerTableRow).join('')||'<tr><td colspan="8" class="muted" data-ui-text="No matching players.">No matching players.</td></tr>';
}
function playersTableHeading(){
 const id='playersTable';
 return [sortHead('#',id,0,'number'),sortHead('Player',id,1),sortHead('Overall',id,2,'number'),sortHead('Reliability',id,3,'number'),sortHead('Contribution',id,4,'number'),sortHead('Attainment (%)',id,5,'number'),sortHead('Events',id,6,'number'),sortHead('Classification',id,7,'number')].join('');
}


function playersView(query=''){
 nav('players');
 const recent=playersPeriod==='recent';
 const eventWindow=recent?recentPerformanceEventWindow:D.events;
 const entries=recent?recentPerformancePlayers():D.players.map(player=>({...playerRequirementScore(player),player}));
 const list=playersList(query),size=25,pages=Math.max(1,Math.ceil(list.length/size));
 const page=Math.min(Math.max(0,Number(playerPageState||0)),pages-1);
 app.innerHTML=`<section class="hero"><div><div class="eyebrow" data-ui-text="Player index">Player index</div><h1>${esc(uiText('Players'))}</h1><p class="sub" id="playersCount">${uiMessage('{count} matching profiles',{count:uiNumber(list.length)})}</p></div>${pageShareAction()}</section>
 ${inPageNavigation([['playersPerformanceHeading','Player performance'],['playersListingHeading','Player directory']])}
 <section class="players-assessment-section" aria-labelledby="playersPerformanceHeading">
 <div class="dashboard-period-heading players-assessment-heading"><div class="section-heading"><h2 id="playersPerformanceHeading" class="semantic-heading">${signalMetricIcon("users")}${esc(uiText('Player performance'))}</h2><span class="muted">${esc(recent?uiText('Last three alliance events'):uiMessage('{count} recorded alliance events',{count:uiNumber(eventWindow.length)}))}</span></div><div class="players-period-toggle watchlist-filters" role="group" aria-label="Player performance time period" data-ui-label="Player performance time period">
  ${[['all','All-time'],['recent','Last 3 events']].map(([key,label])=>`<button type="button" class="watchlist-filter${playersPeriod===key?' active':''}" data-period="${key}" aria-pressed="${playersPeriod===key}" onclick="setPlayersPeriod('${key}')">${esc(uiText(label))}</button>`).join('')}
 </div></div>
 ${performanceMixChart(entries,playersPeriod)}
 <section class="card table-card players-period-table-card shared-listing" aria-labelledby="playersListingHeading"><div class="table-head watchlist-table-head"><div><h3 id="playersListingHeading" class="semantic-heading">${signalMetricIcon("results")}${esc(uiText('Player directory'))}</h3><span id="playersListingScope" class="muted">${playersCategoryFilter==='all'?esc(uiText(({current:'Current profiles',historical:'Previous profiles',all:'All profiles'})[playersAssessmentScope])):esc(uiText(performanceLabels[playersCategoryFilter]))} · ${esc(uiText(recent?'Last 3 events':'All-time'))}</span></div>
 </div>
 ${playersAssessmentScopeControl()}
 <div class="listing-toolbar">${listingSearch('playerFilter',query,"playerPageState='0';filterPlayersLive(this.value)",'Search player directory')}<button type="button" class="watchlist-filter listing-reset" id="playersListingReset" onclick="clearPlayerListingFilters()" ${!query.trim()&&playersCategoryFilter==='all'&&(!assessmentDirectoryEnabled()||playersAssessmentScope==='current')?'disabled':''} data-ui-text="Clear filters">Clear filters</button><span class="muted listing-count" id="playersListingCount" aria-live="polite">${playerListingCount(list)}</span></div>
 ${mobileListingStart('directory','directory-listing-scroll','Scrollable player directory')}<table id="playersTable"><thead><tr>${playersTableHeading()}</tr></thead><tbody id="playersTbody">${playersListRows(list,page,size)}</tbody></table></div>${listingFooter('playersPageInfo','playersPagination','Player directory pages',listingPageInfo(page,size,list.length),playerPagination(page,pages))}</section></section>`;
 updatePlayerSortHeaders();
 bindReviewScrollHints();
}
function filterPlayersLive(query=''){
 const list=playersList(query),size=25,pages=Math.max(1,Math.ceil(list.length/size));
 const page=Math.min(Math.max(0,Number(playerPageState||0)),pages-1);
 const tbody=document.getElementById('playersTbody'),pagination=document.getElementById('playersPagination'),count=document.getElementById('playersCount');
 if(tbody)tbody.innerHTML=playersListRows(list,page,size);
 if(pagination)pagination.innerHTML=playerPagination(page,pages);
 if(count)count.textContent=`${uiMessage('{count} matching profiles',{count:uiNumber(list.length)})}`;
 playerPageState=String(page);
 const listingCount=document.getElementById('playersListingCount');if(listingCount)listingCount.textContent=playerListingCount(list);
 const info=document.getElementById('playersPageInfo');if(info)info.textContent=listingPageInfo(page,size,list.length);
 const reset=document.getElementById('playersListingReset');if(reset)reset.disabled=!query.trim()&&playersCategoryFilter==='all'&&(!assessmentDirectoryEnabled()||playersAssessmentScope==='current');
 const listingScope=document.getElementById('playersListingScope');if(listingScope)listingScope.textContent=uiText(({current:'Current profiles',historical:'Previous profiles',all:'All profiles'})[playersAssessmentScope])+' · '+uiText(playersPeriod==='recent'?'Last 3 events':'All-time');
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
 if(!events.length)return '<div class="empty" data-ui-text="No eligible requirement results yet.">No eligible requirement results yet.</div>';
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
 const latestIndex=events.length-1,outcome=progressionOutcome(values,latestIndex,1);
 const marks=events.map((event,i)=>{
  const value=values[i];
  return '<g class="chart-tooltip-target'+(i===latestIndex?' progression-latest progression-'+outcome:'')+'" tabindex="0" focusable="true" role="img" '+chartTooltipAttributes(uiEventName(event.event),performancePercent(value),uiMessage('{points} of {minimum} required points',{points:fmt(event.points),minimum:fmt(event.minimum)})+' · '+(i?uiMessage('vs previous eligible event: {change}',{change:signalSigned(value-values[i-1],' pp')}):uiText('First eligible recorded event'))+(i===latestIndex?' · '+progressionOutcomeLabel(outcome):''))+(i===latestIndex?' data-progression-outcome="'+outcome+'"':'')+'>'+chartMarkerSvg(x(i),y(value),i===latestIndex,'line',outcome)+'</g>';
 }).join('');
 const labelPositions=[0,Math.floor((events.length-1)/2),events.length-1].filter((v,i,a)=>a.indexOf(v)===i);
 const labels=labelPositions.map(i=>'<text class="unified-chart-x" x="'+x(i)+'" y="'+(h-10)+'" text-anchor="'+(events.length===1?'middle':i===0?'start':i===events.length-1?'end':'middle')+'">'+esc(shortEventLabel(events[i].event))+'</text>').join('');
 return '<svg class="unified-line-chart player-requirement-line" data-chart-pixel-markers viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+esc(uiText('Player requirement attainment by eligible event; 100% is the minimum requirement;')+' '+events.map((e,i)=>uiEventName(e.event)+': '+performancePercent(values[i])).join('; '))+'">'+ticks+'<line class="attainment-reference-line" x1="'+left+'" x2="'+(w-right)+'" y1="'+y(100)+'" y2="'+y(100)+'" data-reference-value="100" aria-hidden="true"/><line class="unified-chart-x-axis" x1="'+left+'" x2="'+(w-right)+'" y1="'+bottom+'" y2="'+bottom+'"/>'+line+marks+labels+'</svg>';
}



function historicalProfileValue(axis){
 return Number.isFinite(axis.value)?axis.value.toFixed(1)+'%':'Unavailable';
}
function historicalProfileFindings(profile){
 if(profile.eligible===false||profile.count<(profile.minimumEvents??profileMinimumEvents))return {strengths:uiText('There is not enough event history to identify a reliable strength yet.'),weaknesses:uiText('Build a larger performance history by participating in upcoming events.')};
 const a=Object.fromEntries(profile.axes.map(x=>[x.key,x]));
 const valid=key=>Number.isFinite(a[key]?.score)&&Number.isFinite(a[key]?.value);
 const pct=key=>a[key].value.toFixed(1)+'%';
 const strengths=[],weaknesses=[],opportunities=[];
 const add=(list,priority,phrase)=>list.push({priority,phrase});
 const reliability=[
  ['reliability',uiMessage('meets the minimum requirement in {met} of {count} eligible events',{met:profile.met,count:profile.count}),uiMessage('meet the minimum requirement more consistently (currently {value} of eligible events)',{value:valid('reliability')?pct('reliability'):'—'})],
  ['participation',uiMessage('has recorded participation in {value} of {scope}',{value:valid('participation')?pct('participation'):'—',scope:uiText(profile.period==='recent'?'the latest three alliance events':'events since the first eligible result')}),uiMessage('participate in more alliance events (currently {value} recorded participation)',{value:valid('participation')?pct('participation'):'—'})],
  ['completion',uiMessage('completes {value} of valid started quests',{value:valid('completion')?pct('completion'):'—'}),uiMessage('finish more of the quests started (currently {value} completed)',{value:valid('completion')?pct('completion'):'—'})]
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
  const label=key=>uiLanguage()==='en'?(key==='points'?'points contribution':'requirement attainment'):uiText(key==='points'?'Points contribution':'Requirement attainment');
  if(a[high].value>=125&&a[low].value>=90)add(strengths,(a[high].value-125)/1.5,uiMessage('achieves {value} of the matched alliance benchmark for {metric}',{value:pct(high),metric:label(high)}));
  if(a[low].value<90)add(weaknesses,(90-a[low].value)/1.5,uiMessage('raise {metric} (currently {value} of the matched alliance benchmark)',{metric:label(low),value:pct(low)}));
  if(a[low].value<150)add(opportunities,(150-a[low].value)/1.5,uiMessage('raise {metric} (currently {value} of the matched alliance benchmark)',{metric:label(low),value:pct(low)}));
 }
 if(valid('efficiency')){
  const v=a.efficiency.value;
  if(v>=100)add(strengths,(v-100)/1.5,uiMessage('earns {value} of the matched alliance points-per-quest benchmark',{value:pct('efficiency')}));
  if(v<90)add(weaknesses,(90-v)/1.5,uiMessage('earn more points per completed quest (currently {value} of the matched alliance benchmark)',{value:pct('efficiency')}));
  if(v<150)add(opportunities,(150-v)/1.5,uiMessage('improve points per completed quest (currently {value} of the matched alliance benchmark)',{value:pct('efficiency')}));
 }
 const top=list=>list.slice().sort((x,y)=>y.priority-x.priority).slice(0,2).map(x=>x.phrase);
 const join=phrases=>new Intl.ListFormat(uiLanguage(),{style:'long',type:'conjunction'}).format(phrases);
 const good=top(strengths),bad=top(weaknesses),next=top(opportunities).slice(0,1);
 const incomplete=profile.axes.some(x=>!Number.isFinite(x.score));
 return {
  opportunityOnly:!bad.length&&(next.length>0||!incomplete),
  strengths:good.length?uiMessage('The player {findings}.',{findings:join(good)}):uiText('No clear strength in this assessment period reaches the established assessment thresholds yet.'),
  weaknesses:bad.length?uiMessage('The player should {findings}.',{findings:join(bad)}):next.length?uiMessage('The player could {findings} while maintaining current strengths.',{findings:join(next)}):incomplete?uiText('More valid quest or event results are needed to identify further improvement opportunities.'):uiText('The player should maintain this level of performance, as no measurable improvement priority stands out.')
 };
}


function profileDnaChart(profile){
 const center=[210,180],radius=100;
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
 const labelPositions=[[210,40],[347,103],[347,254],[210,326],[73,254],[73,103]];
 const labels=profile.axes.map((axis,i)=>{
  const [x,y]=labelPositions[i],value=axis.score;
  const tooltip=chartTooltipAttributes(uiText(axis.label),Number.isFinite(value)?uiMessage('{value}% performance metric',{value:value.toFixed(1)}):uiText('Not rated'),historicalProfileValue(axis)+(axis.group==='contribution'?' '+uiText('of matched alliance benchmark')+' · '+uiText('150% target = 100% performance metric'):' '+uiText('actual reliability'))+' · '+uiMetricEvidence(axis.evidence)+' · '+assessmentMetricDescription(axis,profile.period)+(Number.isFinite(value)?'':' · '+uiText('Insufficient data.')+' '+assessmentWindowHelp(profile.period)+' '+uiText('Quest metrics require at least 15 valid started or comparable completed quests, respectively.')));
  const marker=Number.isFinite(value)?chartMarkerSvg(...point(i,value),false,'player'):'';
  return '<g class="chart-tooltip-target profile-dna-target '+axis.group+'" tabindex="0" focusable="true" role="img" '+tooltip+'>'+marker+radarAxisLabel(axis,x,y,Number.isFinite(value)?value.toFixed(1)+'%':'—')+'</g>';
 }).join('');
 return '<svg class="profile-dna-chart" data-chart-pixel-markers viewBox="0 0 420 380" role="img" aria-label="'+esc(uiText('Six performance metrics, each 0–100%:')+' '+profile.axes.map(a=>uiText(a.label)+' '+(Number.isFinite(a.score)?a.score.toFixed(1)+'%':uiText('Not rated'))).join('; '))+'">'+grid+spokes+shape+labels+'</svg>';
}
function profileRequirementHistory(history){
 const latest=history[history.length-1],previous=history[history.length-2];
 const delta=latest&&previous?latest.percentage-previous.percentage:null;
 return `<div class="profile-requirement-history"><div class="chart-metric-head"><h3 class="assessment-heading" data-ui-text="Requirement attainment">Requirement attainment</h3>${trendMetricBadge(delta,' pp',1,true,previous?.event||'')}</div>
    ${chartSummary(latest?performancePercent(latest.percentage):'—',uiText('Of the minimum requirement')+' · '+(latest?uiEventName(latest.event):uiText('No eligible event')),'player-points-summary')}
    ${playerRequirementChart(history)}
    <div class="chart-metric-foot"><span class="attainment-reference-key" aria-hidden="true"></span>${esc(uiText('100% = minimum requirement'))} · ${esc(uiText('Recorded eligible events in sequence'))}${previous?' · '+esc(uiText('Change'))+' '+esc(uiText('vs.'))+' '+esc(uiEventName(previous.event)):''}</div></div>`;
}
function profilePerformanceProfile(profile,period){
 if(!profile)return '';
 const rated=profile.eligible!==false&&profile.count>=(profile.minimumEvents??profileMinimumEvents);
 const findings=historicalProfileFindings(profile);
 const heading=(tone,label,path)=>'<h4 class="assessment-heading '+tone+'"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+path+'</svg>'+esc(uiText(label))+'</h4>';

 const help=chartTooltipAttributes(uiText('Performance profile'),uiText(period==='recent'?'Last 3 events':'All-time')+' · '+uiText('Reliability and Contribution'),uiText('Reliability: actual requirement fulfillment, recorded participation and quest completion. Contribution: points, quest efficiency and requirement attainment against matched event alliance averages; all three need 150% of the benchmark for a 100% performance metric. Cap after aggregation. All six equally weighted.')+' '+assessmentWindowHelp(period)+' '+uiText('Quest metrics require at least 15 valid started or comparable completed quests, respectively.')+' '+uiText('Missing values are unavailable. Findings use actual reliability and alliance-relative values, not the normalized performance scores: reliability strengths at least 90%, below 90% areas for improvement; contribution strength at least 125%, below 90% area for improvement; efficiency strength at least 100%, below 90% area for improvement. Related contribution findings combined. Each sentence highlights up to two strongest threshold findings; if no weakness is flagged, the largest remaining gap to the metric target is an optional opportunity.'));
 const dna=rated?profileDnaChart(profile)+'<p class="muted profile-dna-caption">' +esc(uiText('0–100% · Contribution target: 150% of matched alliance benchmarks. Select or hover a metric for underlying values and calculation details.'))+'</p>':'<p class="muted profile-dna-unavailable">'+esc(uiText('Not rated'))+'. '+esc(assessmentWindowHelp(period))+' '+esc(uiMessage('{count} eligible results in the selected period. All six comparable metrics are required.',{count:profile.count}))+'</p>';
 const findingsMarkup='<div class="assessment-columns profile-findings"><div>'+heading('positive','Strengths','<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>')+'<p class="muted profile-assessment-sentence">'+esc(findings.strengths)+'</p></div><div>'+heading('negative',findings.opportunityOnly?'Further opportunities':'Areas for improvement','<path d="M12 3 2 21h20L12 3ZM12 10v4m0 3h.01"/>')+'<p class="muted profile-assessment-sentence">'+esc(findings.weaknesses)+'</p></div></div>';
 return '<section class="card player-assessment player-performance-profile" aria-labelledby="playerPerformanceProfileHeading"><div class="table-head compact profile-signals-header"><div><h3 id="playerPerformanceProfileHeading" class="semantic-heading profile-card-title">'+signalMetricIcon('radar')+esc(uiText('Performance profile'))+'</h3></div><button type="button" class="profile-signals-info" '+help+'>'+signalMetricIcon('info')+'</button></div><div class="profile-period-analysis"><div class="profile-metric-detail">'+dna+'</div>'+findingsMarkup+'</div></section>';
}


function performanceScoreCards(profile,period){
 const items=[
  {label:'Overall',value:profile?.dnaScore,tone:'dna',note:'Combined assessment of Reliability and Contribution',icon:'gauge'},
  {label:'Reliability',value:profile?.reliabilityScore,tone:'reliability',note:'Requirement fulfillment, participation and quest completion',icon:'target'},
  {label:'Contribution',value:profile?.contributionScore,tone:'contribution',note:'Contribution relative to alliance benchmarks',icon:'bars'}
 ];
 return '<div class="profile-score-strip" role="group" aria-label="Performance scores" data-ui-label="Performance scores">'+items.map(item=>{
  const valid=Number.isFinite(item.value);
  return '<div class="performance-score-card '+item.tone+(valid?'':' unavailable')+'"><span class="performance-score-label">'+signalMetricIcon(item.icon)+esc(uiText(item.label))+'</span><strong class="performance-score-value">'+(valid?item.value.toFixed(1)+'<small> / 100</small>':'—')+'</strong><span class="kpi-note">'+esc(uiText(item.note))+'</span></div>';
 }).join('')+'</div>';
}
function profileSignalCard(player,entry,report){
 const momentum=performanceMomentum(entry),valid=Number.isFinite(momentum?.value),tone=!valid?'unavailable':momentum.value>=5?'positive':momentum.value<=-5?'negative':'stable';
 const scope=report.events.length>=4?'<div class="profile-signal-scope"><span class="muted" data-ui-text="Latest event">Latest event</span><strong>'+esc(uiEventName(report.events[3].name))+'</strong><span class="muted" data-ui-text="Baseline events">Baseline events</span><span>'+esc(report.events.slice(0,3).map(e=>uiEventName(e.name)).join(' · '))+'</span></div>':'<p class="muted profile-signal-scope" data-ui-text="At least four recorded alliance events are required.">At least four recorded alliance events are required.</p>';
 const dimensions=[['Reliability change','reliability','target',momentum?.reliability],['Contribution change','contribution','bars',momentum?.contribution]];
 return '<div class="card performance-score-card signal '+tone+' profile-development-signal"><div class="profile-signal-heading"><h3 class="performance-score-label">'+signalMetricIcon('signal')+esc(uiText('Performance signal'))+'</h3>'+percentagePointInfo()+'</div><strong class="performance-score-value">'+(valid?kpiValueIcon(outcomeIconKey(tone==='positive'?'up':tone==='negative'?'down':'stable'))+esc(signalSigned(momentum.value,' pp')):'—')+'</strong><span class="kpi-note">'+esc(uiText(performanceMomentumLabel(momentum?.value,recentPlayerPerformance(player)?.category)))+' · '+esc(uiText('Latest event vs. previous 3'))+'</span><div class="profile-signal-dimensions" role="group" aria-label="Performance signal components" data-ui-label="Performance signal components">'+dimensions.map(([label,key,icon,value])=>'<div class="profile-signal-dimension '+key+'"><span class="profile-signal-dimension-label">'+signalMetricIcon(icon)+'<span>'+esc(uiText(label))+'</span></span><strong'+(Number.isFinite(value)?'':' class="unavailable"')+' data-signal-component="'+key+'">'+(Number.isFinite(value)?esc(signalSigned(value,' pp')):'—')+'</strong></div>').join('')+'</div><p class="muted profile-signal-explanation">'+(valid?signalInterpretationHelp():esc(uiText('A comparable signal requires all six metric changes. Missing comparisons are not treated as zero.')))+'</p>'+scope+'</div>';
}

function profileRawOverview(player){
 const items=[
  {label:'Average / event',value:fmt(player.averagePoints),note:'Points per recorded event'},
  {label:'Events participated',value:player.eventsParticipated,note:'Recorded participation'},
  {label:'Best event rank',value:player.bestRank??'—',note:'Highest placement'},
  {label:'Average points / quest',value:avg(player.averagePPQ),note:'Average across events'}
 ];
 return '<section class="profile-recorded-overview" aria-labelledby="profileRecordedHeading"><div class="section-heading dashboard-overview-heading"><h2 id="profileRecordedHeading" class="semantic-heading">'+signalMetricIcon('results')+esc(uiText('Recorded results'))+'</h2><span class="muted" data-ui-text="All-time">All-time</span></div><div class="card dashboard-overview-strip profile-recorded-strip">'+items.map(item=>recordedKpi(item.label,item.value,item.note)).join('')+'</div></section>';
}
function profilePeriodContent(player,period){
 const profile=profileSelectedPeriod(player,period),title=period==='recent'?'Last 3 events':'All-time';
 return '<div class="profile-period-header"><div><h2 id="profilePeriodHeading" class="semantic-heading">'+signalMetricIcon('gauge')+esc(uiText('Performance overview'))+'</h2><span class="muted">'+esc(uiMessage('{count} eligible events',{count:uiNumber(profile.count)}))+' · '+esc(uiText(title))+'</span></div><div class="watchlist-filters" role="group" aria-label="Player assessment period" data-ui-label="Player assessment period">'+[['all','All-time'],['recent','Last 3 events']].map(([key,label])=>'<button type="button" class="watchlist-filter'+(period===key?' active':'')+'" data-profile-period="'+key+'" aria-pressed="'+(period===key)+'" onclick="setProfilePeriod(\''+key+'\')">'+esc(uiText(label))+'</button>').join('')+'</div></div><div class="profile-period-classification">'+profilePeriodClassification(player,period)+'</div>'+performanceScoreCards(profile,period)+profilePerformanceProfile(profile,period);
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

function approvedCharacterFamily(player,data=D){
 const source=data.characterFamilies,profileId=String(player.id);
 if(!source||source.schemaVersion!==1||source.publicationApproved!==true||!source.profiles||!Object.hasOwn(source.profiles,profileId)||!Array.isArray(data.players))return null;
 const family=source.profiles[profileId],roles=['main','secondary','farm','unknown'];
 const fields=(x,required,optional=[])=>x&&typeof x==='object'&&!Array.isArray(x)&&required.every(k=>Object.hasOwn(x,k))&&Object.keys(x).every(k=>required.includes(k)||optional.includes(k));
 const nonempty=x=>typeof x==='string'&&x.trim().length>0;
 const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
 if(!fields(family,['characters'],['currentGovernorId','currentCharacterKey','history','teams'])||!Array.isArray(family.characters)||!family.characters.length)return null;
 const governors=new Set(),keys=new Set(),profiles=new Set(data.players.map(p=>String(p.id)));
 for(const c of family.characters){
  if(!fields(c,['name','role'],['governorId','characterKey','profileId','relationshipStatus','from','until'])||!nonempty(c.name)||!roles.includes(c.role)||Object.hasOwn(c,'profileId')&&!profiles.has(c.profileId))return null;
  if(Object.hasOwn(c,'relationshipStatus')&&!['current','confirmed','historical'].includes(c.relationshipStatus)||Object.hasOwn(c,'from')&&!date(c.from)||Object.hasOwn(c,'until')&&!date(c.until)||c.from&&c.until&&c.from>c.until||c.until&&c.relationshipStatus!=='historical')return null;
  if(Object.hasOwn(c,'governorId')&&(typeof c.governorId!=='string'||!/^[1-9]\d*$/.test(c.governorId)||governors.has(c.governorId)))return null;
  if(Object.hasOwn(c,'characterKey')&&(typeof c.characterKey!=='string'||!/^character-[a-f0-9]{32}$/.test(c.characterKey)))return null;
  const key=c.characterKey||c.governorId;
  if(!key||keys.has(key))return null;
  keys.add(key);if(c.governorId)governors.add(c.governorId);
 }
 const consistent=(key,governor)=>family.characters.some(c=>(c.characterKey||c.governorId)===key&&c.governorId===governor);
 if(Object.hasOwn(family,'currentGovernorId')&&!governors.has(family.currentGovernorId)||Object.hasOwn(family,'currentCharacterKey')&&!keys.has(family.currentCharacterKey)||family.currentCharacterKey&&family.currentGovernorId&&!consistent(family.currentCharacterKey,family.currentGovernorId))return null;
 const history=Object.hasOwn(family,'history')?family.history:[],teams=Object.hasOwn(family,'teams')?family.teams:[];
 if(!Array.isArray(history)||!Array.isArray(teams))return null;
 const kinds=['previous_name','previous_owner','role_changed','transferred','joined','left','rejoined','operation_changed'];
 for(const h of history){
  if(!fields(h,['kind','name'],['governorId','characterKey','from','until','operation','direction','counterparty'])||!kinds.includes(h.kind)||!nonempty(h.name)||Object.hasOwn(h,'governorId')&&!governors.has(h.governorId)||Object.hasOwn(h,'characterKey')&&!keys.has(h.characterKey)||h.characterKey&&h.governorId&&!consistent(h.characterKey,h.governorId)||Object.hasOwn(h,'from')&&!date(h.from)||Object.hasOwn(h,'until')&&!date(h.until)||h.from&&h.until&&h.from>h.until)return null;
  if((Object.hasOwn(h,'direction')||Object.hasOwn(h,'counterparty'))&&(h.kind!=='transferred'||!['from','to'].includes(h.direction)||!nonempty(h.counterparty)))return null;
  if(h.kind==='operation_changed'?(!['joint','individual'].includes(h.operation)||!h.characterKey&&!h.governorId):Object.hasOwn(h,'operation'))return null;
 }
 for(const t of teams){
  if(!fields(t,['name','status'],['operation','dissolved','members','jointCharacters','established','dissolvedOn'])||!nonempty(t.name)||!['current','former'].includes(t.status)||Object.hasOwn(t,'operation')&&!['joint','individual'].includes(t.operation)||Object.hasOwn(t,'dissolved')&&typeof t.dissolved!=='boolean'||t.dissolved&&t.status!=='former')return null;
  if(Object.hasOwn(t,'members')&&(!Array.isArray(t.members)||!t.members.every(nonempty)||new Set(t.members).size!==t.members.length))return null;
  if(Object.hasOwn(t,'jointCharacters')&&(!Array.isArray(t.jointCharacters)||!t.jointCharacters.every(k=>keys.has(k))||new Set(t.jointCharacters).size!==t.jointCharacters.length||t.operation==='individual'))return null;
  if(Object.hasOwn(t,'established')&&!date(t.established)||Object.hasOwn(t,'dissolvedOn')&&(t.dissolved!==true||!date(t.dissolvedOn))||t.established&&t.dissolvedOn&&t.established>t.dissolvedOn)return null;
 }
 return family;
}
// One identity projection for display and name search. Scoring profiles remain
// independent, and only explicitly keyed history is attributed to the selected
// physical character. AM aliases retain their own provenance.
// Exact keyed history and a single-character previous assessment corroborated
// by its event records establish earlier character names, not rename dates.
const identityEvidenceCache=new WeakMap();
function identityEvidence(data=D){
 const source=data.characterFamilies,registry=data.assessmentRegistry,players=data.players;
 if(!source||source.publicationApproved!==true||!Array.isArray(players))return {current:new Map(),former:new Map(),previous:new Map(),teams:new Map()};
 const cached=identityEvidenceCache.get(source);
 if(cached?.registry===registry&&cached.players===players)return cached;
 const current=new Map(),former=new Map(),previous=new Map(),teams=new Map(),byPlayer=new Map(players.map(p=>[p.id,p]));
 const add=(map,key,value)=>{if(!map.has(key))map.set(key,[]);map.get(key).push(value)};
 for(const player of players){
  const family=approvedCharacterFamily(player,data);if(!family)continue;
  for(const c of family.characters){
   const key=c.characterKey||c.governorId;
   if((c.relationshipStatus||'current')==='current')add(current,key,c.name);
  }
  for(const h of family.history||[])if(h.kind==='previous_name'&&(h.characterKey||h.governorId))add(former,h.characterKey||h.governorId,h);
  for(const team of family.teams||[])if(team.status==='current'&&!team.dissolved&&team.operation==='joint')for(const key of team.jointCharacters||[])add(teams,key,team);
 }
 for(const assessment of registry?.assessments||[]){
  if(assessment.period!=='historical'||assessment.characterKeys?.length!==1||assessment.profileId===null)continue;
  const name=assessmentDisplayName(assessment,'',data),player=byPlayer.get(assessment.profileId);
  if(player?.events?.some(r=>r.displayName===name||r.name===name))add(previous,assessment.characterKeys[0],name);
 }
 const index={current,former,previous,teams,registry,players};identityEvidenceCache.set(source,index);return index;
}
function identityCurrentCharacter(character,data=D){
 const key=character?.characterKey||character?.governorId;if(!key)return null;
 const names=[...new Set(identityEvidence(data).current.get(key)||[])];
 return names.length===1?names[0]:null;
}
function reviewedCharacterNameRecords(character,family,data=D){
 const key=character?.characterKey||character?.governorId;if(!key)return [];
 const index=identityEvidence(data),current=identityCurrentCharacter(character,data);
 const local=(family.history||[]).filter(h=>h.kind==='previous_name'&&(h.characterKey||h.governorId)===key);
 // Across contexts, only accept evidence attached to precisely this key.
 // A former relationship has no authority to assign a current name.
 const explicit=current?[...local,...(index.former.get(key)||[])]:local;
 const records=[...new Map(explicit.filter(h=>h.name!==(current||character.name)).map(h=>[JSON.stringify([h.name,h.from||'',h.until||'']),h])).values()];
 if(current)for(const name of index.previous.get(key)||[]){
  if(name===current||records.some(r=>r.name===name))continue;
  records.push({kind:'previous_name',name,characterKey:key});
 }
 return records;
}
// Reviewed public label-to-assessment aliases are reference data only.
 // All relationship, role and display decisions use the same generic resolver.
 // New exact registry labels and unique legacy routes need no alias entry.
const reviewedIdentityPeople=Object.freeze({
 Donnata:'assessment-0bd3ba9066ed66789e70f0dc85dce3bc',
 Fireball:'assessment-11b4a353467c89bcb5672e8fd99781a3',
 Ares:'assessment-8206b2f2e823f01bad964f9e10092960',
 Andzia:'assessment-090f7153b69744d0fac8cab5a5f66fac',
 ANS:'assessment-e5015fbbcc87d43005217650dd988abd',
 MonkeyDbroutch:'assessment-e297b46c0937fbe3d7d33c3b3041f208'
});
function identityPersonAssessment(label,data=D){
 const registry=data.assessmentRegistry;if(!registry)return null;
 const explicit=Object.hasOwn(reviewedIdentityPeople,label)?reviewedIdentityPeople[label]:null;
 const legacy=registry.legacyRoutes?.[label]||[];
 const eligible=a=>a.profileId!==null&&(a.role==='main'||a.role==='unqualified')&&data.players.some(p=>p.id===a.profileId);
 const candidates=registry.assessments.filter(a=>eligible(a)&&(a.label===label||a.profileId===label||legacy.includes(a.id)));
 // A reviewed alias is not authority to override a newly conflicting exact
 // registry entry. Fail closed if distinct candidates exist.
 if(explicit){
  const reviewed=registry.assessments.find(a=>eligible(a)&&a.id===explicit);
  if(!reviewed||candidates.some(a=>a.id!==reviewed.id))return null;
  return reviewed;
 }
 return candidates.length===1?candidates[0]:null;
}
function identityPersonLink(label,data=D,selfId=null){
 const a=identityPersonAssessment(label,data);
 const description=a?assessmentMetadataText(a):'';
 const content='<span class="identity-person-copy"><strong><bdi>'+esc(label)+'</bdi></strong>'+(description?'<small class="muted">'+esc(description)+'</small>':'')+'</span>';
 return a&&a.profileId!==selfId?'<a class="identity-person-link player-link" href="#player/'+encodeURIComponent(a.id)+'">'+content+signalMetricIcon('chevronRight','identity-person-chevron')+'</a>':'<span class="identity-person-link identity-person-static">'+content+'</span>';
}
function profileIdentity(player,data=D){
 const family=approvedCharacterFamily(player,data);
 const key=c=>c.characterKey||c.governorId;
 const selected=family?.characters.find(c=>key(c)===(family.currentCharacterKey||family.currentGovernorId))||family?.characters.find(c=>String(c.profileId)===String(player.id))||null;
 const selectedKey=selected?key(selected):null;
 const ownHistory=selectedKey?[...(family.history||[]).filter(h=>(h.characterKey||h.governorId)===selectedKey&&h.kind!=='previous_name'),...reviewedCharacterNameRecords(selected,family,data)]:[];
 const assessment=data.assessmentRegistry?.assessments?.find(a=>a.profileId===player.id);
 const rawName=String(player.currentName),currentName=assessment?.label===rawName?assessmentDisplayName(assessment,rawName,data):rawName;
 const physicalName=identityCurrentCharacter(selected,data);
 const previousNames=[...new Set(ownHistory.filter(h=>h.kind==='previous_name').map(h=>h.name))].filter(n=>n!==(physicalName||selected?.name));
 const observedNames=[...new Set([...(player.names||[]),...(player.events||[]).map(r=>r.displayName).filter(Boolean)])].filter(n=>n!==currentName&&n!==rawName&&!previousNames.includes(n));
 const searchNames=[...new Set([currentName,rawName,...previousNames,...observedNames])];
 return {family,selected,currentName,physicalName,previousNames,observedNames,ownHistory,searchNames,assessment};
}
const profileIdentitySearchCache=new WeakMap();
function profileSearchNames(player,data=D){
 const source=data.characterFamilies;
 if(!source||typeof source!=='object')return [...new Set([player.currentName,...(player.names||[]),...(player.events||[]).map(r=>r.displayName).filter(Boolean)])];
 let cache=profileIdentitySearchCache.get(source);
 if(!cache){cache=new Map();profileIdentitySearchCache.set(source,cache);}
 const id=String(player.id);
 if(!cache.has(id))cache.set(id,profileIdentity(player,data).searchNames);
 return cache.get(id);
}
// Search-only Unicode folding. Never use these keys as IDs, aliases,
// transcription corrections, ownership evidence or scoring assignments.
const nameSearchGlyphs=Object.create(null);
for(const [latin,glyphs] of Object.entries({
 a:'ɑɐаα',b:'ɓƀʙв',c:'ƈȼсϲ',d:'đðɗɖԁ',e:'ɛɜəеε',f:'ƒ',g:'ɠɢɡ',h:'ħɦһн',
 i:'ıɨɪіι',j:'ʝј',k:'ƙкκ',l:'łƚɫʟ',m:'ɱм',n:'ŋɲɳɴ',o:'øɔɵоο',p:'ƥрρ',
 q:'ɋ',r:'ɍɽʀ',s:'ʂѕ',t:'ƭŧтτ',u:'ʉʊ',v:'ʋν',w:'ᴡ',x:'хχ',y:'ƴɏу',z:'ƶʐᴢ',
 ss:'ß',ae:'æ',oe:'œ',th:'þ'
}))for(const glyph of glyphs)nameSearchGlyphs[glyph]=latin;
function foldPlayerSearchName(value){
 const normalized=String(value).normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'');
 const folded=[...normalized].map(c=>nameSearchGlyphs[c]||c).join('').replace(/[^\p{L}\p{N}]/gu,'');
 // These glyphs occur as ornamental name separators in the reviewed dataset.
 // Strip them only alongside Latin letters or digits; preserve standalone
 // non-Latin names and do not transliterate genuine words in other scripts.
 return /[a-z0-9]/.test(folded)?folded.replace(/[メ乂亗忍ツッʚɞ乙ヤ侍义〤]/gu,''):folded;
}
function playerNameMatchRank(name,query,foldedQuery){
 const raw=String(name),lower=raw.toLowerCase(),q=query.toLowerCase();
 if(raw===query)return 0;
 if(lower===q)return 1;
 const folded=foldPlayerSearchName(raw);
 if(foldedQuery&&folded===foldedQuery)return 2;
 if(lower.startsWith(q))return 3;
 if(foldedQuery&&folded.startsWith(foldedQuery))return 4;
 if(lower.includes(q))return 5;
 if(foldedQuery&&folded.includes(foldedQuery))return 6;
 return null;
}
function profileNameSearchMatch(player,query,data=D){
 const q=String(query).trim();if(!q)return null;
 const foldedQuery=foldPlayerSearchName(q),current=String(player.currentName),a=data.assessmentRegistry?.assessments?.find(x=>x.profileId===player.id||x.id===player.id);
 const display=a?.label===current?assessmentDisplayName(a,current,data):current;
 const currentRank=[playerNameMatchRank(display,q,foldedQuery),playerNameMatchRank(current,q,foldedQuery)].filter(x=>x!==null);
 if(currentRank.length)return {score:Math.min(...currentRank),former:null};
 let best=null;
 for(const name of profileSearchNames(player,data)){
  if(name===current)continue;
  const rank=playerNameMatchRank(name,q,foldedQuery);
  if(rank!==null&&(!best||rank+7<best.score))best={score:rank+7,former:name};
 }
 return best;
}
function profileMatchesQuery(player,query){return !String(query).trim()||profileNameSearchMatch(player,query)!==null;}
// Name history remains a character-level presentation: only explicitly keyed
// previous-name records establish a former character name. AM observations
// alone do not establish a rename date, operator or a new identity.
function identityNameHistory(identity){
 const {selected,currentName,physicalName,previousNames,observedNames,ownHistory,assessment}=identity;
 const display=assessmentDisplayName(assessment,currentName);
 const physical=physicalName||null;
 const records=previousNames.filter(n=>n!==physical).map(name=>({
  name,periods:ownHistory.filter(h=>h.kind==='previous_name'&&h.name===name)
   .map(h=>({from:h.from||'',until:h.until||''}))
   .filter(h=>h.from||h.until)
 }));
 records.sort((a,b)=>{
  const latest=r=>r.periods.map(h=>h.until||h.from).sort().at(-1)||'';
  return latest(b).localeCompare(latest(a));
 });
 const observed=observedNames.filter(n=>n!==display&&n!==physical&&!records.some(r=>r.name===n));
 return {physical,records,observed};
}
function profileIdentityOverview(identity,groupedHistory=new Set(),data=D){
 const {selected,currentName,previousNames,observedNames,ownHistory,assessment}=identity;
 const roles={main:'Main character',secondary:'Secondary character',farm:'Farm',unknown:'Unknown role',unqualified:'Character role not established'};
 const line=(label,content)=>'<div class="identity-detail-row"><span class="muted">'+esc(label)+'</span><div class="identity-detail-value">'+content+'</div></div>';
 const names=identityNameHistory(identity);
 const displayed=assessmentDisplayName(assessment,currentName);
 const knownNames=names.records.length||names.observed.length;
 const former=names.records.map(r=>'<li class="identity-former-name">'+characterNameLink(selected,r.name,data,assessment?.id)+r.periods.map(h=>{
  const dates=[h.from?uiMessage('From {date}',{date:familyDate(h.from)}):'',h.until?uiMessage('Until {date}',{date:familyDate(h.until)}):''].filter(Boolean).join(' · ');
  return dates?'<span class="muted">'+esc(dates)+'</span>':'';
 }).join('')+'</li>').join('');
 const nameHistory=knownNames?'<section class="identity-name-history" aria-label="'+esc(uiText('Name history'))+'"><h4>'+esc(uiText('Name history'))+'</h4><p class="muted identity-explanation">'+esc(uiText('Earlier names belong to this character, not necessarily to the same player or performance profile.'))+'</p>'+
  (names.physical?line(uiText('Current character'),currentCharacterNameLink(selected,names.physical,data,assessment?.id)):'')+
  (former?line(uiText('Previous names'),'<ul class="identity-name-list">'+former+'</ul>'):'')+
  (names.observed.length?line(uiText('Other names recorded in AM events'),'<ul class="identity-name-list identity-observed-names">'+names.observed.map(n=>'<li><bdi>'+esc(n)+'</bdi></li>').join('')+'</ul>'):'')+
  '</section>':'';

 const changes=ownHistory.filter(h=>h.kind!=='previous_name'&&!groupedHistory.has(h)).sort((a,b)=>(b.from||b.until||'').localeCompare(a.from||a.until||''));
 return '<section class="profile-identity-overview"><h3>'+esc(uiText('Character overview'))+'</h3><div class="profile-identity-subject">'+(selected?'<span class="muted">'+esc(uiText(roles[assessment?.role]||roles[selected.role]))+(assessment?.operation==='joint'?' · '+esc(uiText('Jointly operated')):'')+'</span>':'')+'<strong><bdi>'+esc(assessmentDisplayName(assessment,currentName))+'</bdi></strong>'+
 (!knownNames&&names.physical&&names.physical!==displayed?line(uiText('Current character'),currentCharacterNameLink(selected,names.physical,data,assessment?.id)):'')+
 (selected?.relationshipStatus==='confirmed'?'<span class="character-family-status identity-ownership-exception">'+esc(uiText('Current operator unknown'))+'</span>':'')+
 nameHistory+
 (!knownNames&&(!names.physical||names.physical===displayed)?'<span class="muted">'+esc(uiText('No recorded name changes'))+'</span>':'')+
 changes.map(h=>line(h.direction?uiMessage(h.direction==='to'?'Transferred to {name}':'Taken over from {name}',{name:h.counterparty}):uiText(({previous_owner:'Previous owner',role_changed:'Role changed',joined:'Joined kingdom',left:'Left kingdom',rejoined:'Rejoined kingdom',operation_changed:'Operation changed',transferred:'Character transferred'})[h.kind]),(h.operation?'<span>'+esc(uiText(h.operation==='joint'?'Jointly operated':'Individual operation'))+'</span>':characterNameLink(selected,h.name,data,assessment?.id))+([familyDate(h.from),familyDate(h.until)].filter(Boolean).length?'<span class="muted">'+esc([familyDate(h.from),familyDate(h.until)].filter(Boolean).join(' – '))+'</span>':'')+(h.counterparty?identityPersonLink(h.counterparty,data,assessment?.profileId):''))).join('')+
 '</div></section>';
}
function familyDisclosure(title,meta,body,icon='history',extra='',values=null,open=false){
 return '<details class="character-family-disclosure '+extra+'"'+(open?' open':'')+'><summary class="disclosure-row">'+signalMetricIcon(icon,'disclosure-icon')+'<span class="disclosure-copy"><span class="disclosure-title">'+esc(values?uiMessage(title,values):uiText(title))+'</span>'+(meta?'<span class="disclosure-meta">'+esc(meta)+'</span>':'')+'</span>'+signalMetricIcon('chevronDown','disclosure-chevron')+'</summary><div class="character-family-content">'+body+'</div></details>';
}
function familyDate(value){
 if(!value)return '';
 const m=String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
 if(!m)return '';
 const date=new Date(Date.UTC(+m[1],+m[2]-1,+m[3]));
 return date.toISOString().slice(0,10)===value?new Intl.DateTimeFormat(uiLanguage(),{dateStyle:'medium',timeZone:'UTC'}).format(date):'';
}
// Group only explicitly dated changes of the same kind, direction, counterparty
// and operation. Unknown dates remain separate, never a fabricated chronology.
function groupedCharacterHistory(history,ownHistory){
 const own=new Set(ownHistory),groups=new Map();
 for(const h of history){
  const dated=h.from||h.until;
  const groupable=dated&&(h.kind==='transferred'||h.kind==='operation_changed');
  const key=groupable?JSON.stringify([h.kind,h.from||'',h.until||'',h.direction||'',h.counterparty||'',h.operation||'']):Symbol();
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(h);
 }
 return [...groups.values()].filter(items=>items.length>1||!own.has(items[0]))
  .sort((a,b)=>(b[0].from||b[0].until||'').localeCompare(a[0].from||a[0].until||''));
}
function filterCharacterList(input){
 const root=input.closest('.identity-character-list'),query=input.value.trim(),folded=foldPlayerSearchName(query);
 const rows=[...root.querySelectorAll('tr[data-identity-search-name]')],more=root.querySelector('.character-family-more');
 if(query&&more&&!Object.hasOwn(root.dataset,'preSearchOpen'))root.dataset.preSearchOpen=more.open?'1':'0';
 let matches=0;
 for(const row of rows){
  const names=[row.dataset.identitySearchName,...JSON.parse(row.dataset.identitySearchAliases||'[]')],match=!query||names.some(name=>playerNameMatchRank(name,query,folded)!==null);
  row.hidden=!match;if(match)matches++;
 }
 if(more){
  if(query){more.hidden=!more.querySelector('tr[data-identity-search-name]:not([hidden])');more.open=!more.hidden;}
  else{more.hidden=false;if(Object.hasOwn(root.dataset,'preSearchOpen'))more.open=root.dataset.preSearchOpen==='1';delete root.dataset.preSearchOpen;}
 }
 const clear=root.querySelector('.identity-search-clear');if(clear)clear.hidden=!input.value;
 const status=root.querySelector('.identity-search-status');
 status.textContent=query?(matches?uiMessage('Matching characters: {count}',{count:uiNumber(matches)}):uiText('No matching characters')):'';
}
function clearCharacterSearch(button){
 const input=button.closest('.identity-character-list').querySelector('.identity-character-search');input.value='';filterCharacterList(input);input.focus({preventScroll:true});
}
function syncCharacterMore(details){
 const label=details.querySelector('summary .disclosure-title');
 if(label)label.textContent=details.open?uiText('Show fewer characters'):details.dataset.moreLabel;
}
// Physical history is a navigation projection, never a second scoring population.
// A continuous main-performance profile can cover several physical
// characters. Its current period does not make all of those characters
// current under that operator. Require the candidate's actual selected
// current character, not mere historical key overlap.
function currentAssessmentForCharacter(character,data=D,excludeId=null){
 const key=character?.characterKey||character?.governorId;
 const name=identityCurrentCharacter(character,data);
 if(!key||!name)return null;
 const matches=(data.assessmentRegistry?.assessments||[]).filter(a=>{
  if(a.id===excludeId||a.period!=='current'||!a.characterKeys?.includes(key))return false;
  if(a.profileId===null)return a.characterKeys.length===1&&a.label===name;
  const player=data.players.find(p=>p.id===a.profileId),family=player&&approvedCharacterFamily(player,data);
  const selected=family?.characters.find(c=>(c.characterKey||c.governorId)===(family.currentCharacterKey||family.currentGovernorId))||family?.characters.find(c=>c.profileId===a.profileId);
  return !!selected&&(selected.characterKey||selected.governorId)===key&&(selected.relationshipStatus||'current')==='current'&&selected.name===name;
 });
 return matches.length===1?matches[0]:null;
}
// A character name is a navigation label, not a new identity assertion.
// Prefer a unique exact assessment label on the same physical key. An
// explicit family profile reference may disambiguate its own named row.
// Never route a former name solely because a similar current name exists.
function characterNameAssessment(character,name,data=D,explicitProfileId=null){
 const key=character?.characterKey||character?.governorId;
 const registry=data.assessmentRegistry;
 if(!registry||!key||!name)return null;
 const matches=registry.assessments.filter(a=>a.characterKeys?.includes(key)&&assessmentDisplayName(a,'',data)===name);
 if(explicitProfileId!==null){
  const explicit=matches.filter(a=>a.profileId===explicitProfileId);
  if(explicit.length===1)return explicit[0];
 }
 if(matches.length===1)return matches[0];
 if(matches.length>1)return null;
 return null;
}
function characterNameLink(character,name,data=D,selfId=null,explicitProfileId=null){
 const a=characterNameAssessment(character,name,data,explicitProfileId);
 const label='<bdi>'+esc(name)+'</bdi>';
 return a&&a.id!==selfId?'<a class="player-link character-name-link" href="#player/'+encodeURIComponent(a.id)+'">'+label+signalMetricIcon('chevronRight','identity-person-chevron')+'</a>':label;
}
function currentCharacterNameLink(character,name,data=D,excludeId=null){
 const a=currentAssessmentForCharacter(character,data,excludeId);
 const label='<bdi>'+esc(name)+'</bdi>';
 return a?'<a class="player-link current-character-name-link profile-current-name-link" href="#player/'+encodeURIComponent(a.id)+'">'+label+signalMetricIcon('chevronRight','identity-person-chevron')+'</a>':label;
}
function relatedAssessmentHistory(assessment,data=D){
 if(!assessment||!Array.isArray(assessment.characterKeys)||!assessment.characterKeys.length)return [];
 const keys=new Set(assessment.characterKeys);
 const player=assessment.profileId===null?null:data.players.find(p=>p.id===assessment.profileId);
 const selected=player?profileIdentity(player,data).selected:null;
 const current=assessment.period==='historical'?currentAssessmentForCharacter(selected,data,assessment.id):null;
 return (data.assessmentRegistry?.assessments||[]).filter(a=>{
  if(a.id===assessment.id||!Array.isArray(a.characterKeys)||!a.characterKeys.some(k=>keys.has(k)))return false;
  if(assessment.period==='historical'&&a.period==='current')return a.id===current?.id;
  return true;
 }).sort((a,b)=>Number(b.period==='current')-Number(a.period==='current')||a.label.localeCompare(b.label)||a.id.localeCompare(b.id));
}
function assessmentHistorySection(assessment,data=D){
 const related=relatedAssessmentHistory(assessment,data);
 if(!related.length)return '';
 return '<section class="character-family-group"><div class="character-family-group-heading"><h3>'+esc(uiText('Related performance profiles'))+'</h3></div>'+assessmentRouteChoice(related,id=>'#player/'+encodeURIComponent(id))+'</section>';
}
function profileCharacterFamily(player,data=D){
 const projection=profileIdentity(player,data),family=projection.family;
 const presentedNames=identityNameHistory(projection),nameCount=presentedNames.records.length+presentedNames.observed.length;
 const nameSummary=[presentedNames.records.length?uiMessage(presentedNames.records.length===1?'{count} former name':'{count} former names',{count:uiNumber(presentedNames.records.length)}):'',presentedNames.observed.length?uiMessage('Recorded event names: {count}',{count:uiNumber(presentedNames.observed.length)}):''].filter(Boolean).join(' · ')||uiText('No recorded name changes');
 const teamEvents=(family?.teams||[]).flatMap(t=>[
  ...(t.established?[{kind:'team_established',name:t.name,from:t.established}]:[]),
  ...(t.dissolved||t.status==='former'?[{kind:'team_dissolved',name:t.name,until:t.dissolvedOn}]:[])
 ]);
 const historyGroups=groupedCharacterHistory([...(family?.history||[]),...teamEvents],projection.ownHistory);
 const overview=profileIdentityOverview(projection,new Set(historyGroups.flat()),data);
 const assessmentHistory=assessmentHistorySection(data.assessmentRegistry?.assessments?.find(a=>a.profileId===player.id),data);
 const wrap=(summary,content)=>'<details class="card profile-character-family profile-character-identity" aria-labelledby="profileCharacterFamilyHeading"><summary class="disclosure-row"><h2 class="disclosure-heading" id="profileCharacterFamilyHeading">'+signalMetricIcon('users','disclosure-icon')+'<span class="disclosure-copy"><span class="disclosure-title">'+esc(uiText('Characters & history'))+'</span><span class="disclosure-meta">'+esc(summary)+'</span></span>'+signalMetricIcon('chevronDown','disclosure-chevron')+'</h2></summary><div class="character-family-content">'+content+'</div></details>';
 if(!family)return wrap(nameSummary,overview+assessmentHistory);
 const roleLabels={main:'Main character',secondary:'Secondary character',farm:'Farm',unknown:'Unknown role'};
 const role=c=>esc(uiText(roleLabels[c.role]));
 const name=c=>characterNameLink(c,c.name,data,projection.assessment?.id,c.profileId??null);
 const key=c=>c.characterKey||c.governorId;
 const status=c=>c.relationshipStatus||'current';
 const selected=c=>projection.selected&&key(c)===key(projection.selected);
 const count=n=>uiNumber(n);
 const dateDetails=c=>(c.governorId?'<span class="muted">'+esc(uiText('Governor ID'))+' · '+esc(c.governorId)+'</span>':'')+(c.from?'<span class="muted">'+esc(uiMessage('From {date}',{date:familyDate(c.from)}))+'</span>':'')+(c.until?'<span class="muted">'+esc(uiMessage('Until {date}',{date:familyDate(c.until)}))+'</span>':'');
 const formerNames=c=>[...new Set(reviewedCharacterNameRecords(c,family,data).map(h=>h.name))];
 const formerNameNote=c=>{const names=selected(c)?[]:formerNames(c);return names.length?'<span class="muted identity-related-former-names">'+esc(uiText('Previous names'))+' · '+names.map(n=>characterNameLink(c,n,data,projection.assessment?.id)).join(' · ')+'</span>':'';};
 const identity=c=>'<div class="character-family-identity"><strong>'+name(c)+'</strong>'+formerNameNote(c)+dateDetails(c)+(selected(c)?'<span class="character-family-profile-label muted">'+esc(uiText('This character'))+'</span>':'')+'</div>';
 const exception=c=>status(c)==='confirmed'?'<span class="character-family-status character-family-exception" data-relationship-status="confirmed">'+esc(uiText('Current operator unknown'))+'</span>':'';
 const featuredRow=(c,joint)=>'<div class="character-family-row character-family-featured"><span class="character-family-featured-label">'+(joint?esc(uiText('Jointly operated'))+' · ':'')+role(c)+'</span>'+identity(c) +exception(c)+'</div>';
 const featuredList=(items,joint)=>items.length?'<div class="character-family-featured-list">'+items.map(c=>featuredRow(c,joint)).join('')+'</div>':'';
 const sortRoles=items=>items.slice().sort((a,b)=>(status(a)==='current'?0:1)-(status(b)==='current'?0:1)||a.name.localeCompare(b.name,undefined,{numeric:true}));
 const row=(c,kind)=>'<tr class="character-family-row" data-relationship-status="'+status(c)+'" data-identity-search-name="'+esc(c.name)+'" data-identity-search-aliases="'+esc(JSON.stringify(formerNames(c)))+'"><td>'+identity(c)+(kind==='role'?'':exception(c))+'</td>'+(kind==='role'?'<td class="character-family-status">'+role(c)+'</td>':'')+'</tr>';
 const table=(items,kind)=>items.length?'<table class="character-family-table'+(kind==='role'?'':' character-family-name-table')+'"><thead><tr><th scope="col">'+esc(uiText('Character'))+'</th>'+(kind==='role'?'<th scope="col">'+esc(uiText('Former role'))+'</th>':'')+'</tr></thead><tbody>'+items.map(c=>row(c,kind)).join('')+'</tbody></table>':'';
 const list=(items,kind='ownership')=>{
  const ordered=sortRoles(items).sort((a,b)=>Number(!!selected(b))-Number(!!selected(a))),initial=6;
  if(!ordered.length)return '';
  const moreKey=ordered.every(c=>c.role==='farm')?'Show {count} more farms':'Show {count} more characters';
  const values={count:count(ordered.length-initial)};
  const more=ordered.length>initial?familyDisclosure(moreKey,'',table(ordered.slice(initial),kind),'users','character-family-more',values).replace('class="character-family-disclosure character-family-more"','class="character-family-disclosure character-family-more" data-more-label="'+esc(uiMessage(moreKey,values))+'" ontoggle="syncCharacterMore(this)"'):'';
  const search=ordered.length>=12?'<div class="identity-search-control"><label class="identity-search-label"><span class="muted">'+esc(uiText('Search characters'))+'</span><span class="identity-search-field">'+signalMetricIcon('search','identity-search-icon')+'<input type="search" class="identity-character-search" placeholder="'+esc(uiText('Search characters'))+'" oninput="filterCharacterList(this)"></span></label><button type="button" class="identity-search-clear" aria-label="'+esc(uiText('Clear search'))+'" onclick="clearCharacterSearch(this)" hidden>'+signalMetricIcon('cross')+'</button></div><p class="muted identity-search-help">'+esc(uiText('Search current and confirmed former names.'))+'</p><p class="muted identity-search-status" aria-live="polite"></p>':'';
  return '<div class="identity-character-list">'+search+table(ordered.slice(0,initial),kind)+more+'</div>';
 };
 const group=(title,body,n=null)=>body?'<section class="character-family-group"><div class="character-family-group-heading"><h3>'+esc(uiText(title))+'</h3>'+(n===null?'':'<span class="character-family-count muted">'+esc(count(n))+'</span>')+'</div>'+body+'</section>':'';
 const paired=(left,right)=>left&&right?'<div class="character-family-pair">'+left+right+'</div>':left||right||'';
 const roleLayout=(items,joint=false)=>{
  const main=sortRoles(items.filter(c=>c.role==='main'||c.role==='secondary')).sort((a,b)=>(a.role==='main'?0:1)-(b.role==='main'?0:1)),farms=items.filter(c=>c.role==='farm'),other=items.filter(c=>c.role==='unknown');
  return paired(group(joint?'Joint main and secondary characters':'Main and secondary characters',featuredList(main,joint),main.length),group(joint?'Joint farm characters':'Farm characters',list(farms,joint?'joint':'ownership'),farms.length))+group('Unknown role',list(other,joint?'joint':'ownership'),other.length);
 };
 const activeTeams=(family.teams||[]).filter(t=>t.status==='current'&&!t.dissolved);
 const activeJoint=new Set(activeTeams.flatMap(t=>t.jointCharacters||[]));
 const individual=family.characters.filter(c=>!activeJoint.has(key(c))&&status(c)==='current');
 const unconfirmed=family.characters.filter(c=>!activeJoint.has(key(c))&&status(c)==='confirmed');
 const historical=family.characters.filter(c=>status(c)==='historical');
 const historyLabels={previous_name:'Previous name',previous_owner:'Previous owner',role_changed:'Role changed',transferred:'Character transferred',joined:'Joined kingdom',left:'Left kingdom',rejoined:'Rejoined kingdom',operation_changed:'Operation changed',team_established:'Team established',team_dissolved:'Team dissolved'};
 const operationLabel=operation=>uiText(operation==='joint'?'Jointly operated':'Individual operation');
 const historyLabel=h=>h.direction?uiMessage(h.direction==='to'?'Transferred to {name}':'Taken over from {name}',{name:h.counterparty}):uiText(historyLabels[h.kind]);
 const historyItem=items=>{
  const h=items[0],date=[familyDate(h.from),familyDate(h.until)].filter(Boolean).join(' – ');
  // For a recorded former name, show the currently qualified character as
  // a separate field, not an asserted direct rename edge or inferred date.
  const currentNameNote=x=>{
   if(x.kind!=='previous_name')return '';
   const k=x.characterKey||x.governorId,c=k?family.characters.find(c=>key(c)===k&&status(c)==='current'):null;
   return c&&c.name!==x.name?'<span class="muted identity-history-current-name">'+esc(uiText('Current character'))+' · '+currentCharacterNameLink(c,c.name,data,projection.assessment?.id)+'</span>':'';
  };
  // A transfer date is not a rename date. Show related names under the
  // transfer without dating the name change. Resolve only the exact key in
  // the approved destination family; unkeyed transfers stay plain text.
  const transferNameNote=x=>{
   if(x.kind!=='transferred')return '';
   const k=x.characterKey||x.governorId;if(!k)return '';
   if(x.direction==='to'){
    const a=identityPersonAssessment(x.counterparty,data),dest=a&&data.players.find(p=>p.id===a.profileId);
    const target=dest&&approvedCharacterFamily(dest,data);
    const c=target?.characters.find(c=>key(c)===k&&status(c)==='current');
    return c&&c.name!==x.name?'<span class="muted identity-history-current-name">'+esc(uiText('Current character'))+' · '+currentCharacterNameLink(c,c.name,data,projection.assessment?.id)+'</span>':'';
   }
   const c=family.characters.find(c=>key(c)===k),former=c?formerNames(c):[];
   return former.length?'<span class="muted identity-history-current-name">'+esc(uiText('Previous names'))+' · '+former.map(n=>characterNameLink(c,n,data,projection.assessment?.id)).join(' · ')+'</span>':'';
  };
  const historyName=x=>{
   const k=x.characterKey||x.governorId,c=k?family.characters.find(c=>key(c)===k):null;
   return characterNameLink(c,x.name,data,projection.assessment?.id);
  };
  const characters=items.map(x=>'<li>'+historyName(x)+currentNameNote(x)+transferNameNote(x)+'</li>').join('');
  const summary=esc(historyLabel(h))+(items.length>1?' · '+esc(uiMessage('Characters: {count}',{count:count(items.length)})):'');
  const icon=({previous_name:'history',previous_owner:'users',role_changed:'threshold',transferred:'compare',joined:'calendar',left:'calendar',rejoined:'calendar',operation_changed:'users',team_established:'users',team_dissolved:'users'})[h.kind]||'history';
  return '<li class="identity-history-item">'+signalMetricIcon(icon,'identity-history-icon')+'<div class="muted identity-history-date">'+esc(date||uiText('Date unknown'))+'</div>'+
   (items.length>1?'<details class="identity-history-batch"><summary class="disclosure-row"><strong>'+summary+'</strong>'+signalMetricIcon('chevronDown','disclosure-chevron')+'</summary><ul>'+characters+'</ul></details>':'<strong>'+summary+'</strong><span>'+historyName(h)+'</span>'+currentNameNote(h)+transferNameNote(h))+
   (h.counterparty?identityPersonLink(h.counterparty,data,player.id):'')+
   (h.operation?'<span class="muted">'+esc(operationLabel(h.operation))+'</span>':'')+'</li>';
 };
 const dated=historyGroups.filter(items=>items[0].from||items[0].until),undated=historyGroups.filter(items=>!items[0].from&&!items[0].until);
 const history=(dated.length?'<ol class="identity-history-timeline">'+dated.map(historyItem).join('')+'</ol>':'')+(undated.length?'<h4 class="identity-undated-heading">'+esc(uiText('Date unknown'))+'</h4><ul class="identity-history-timeline identity-history-undated">'+undated.map(historyItem).join('')+'</ul>':'');
 const teamContent=t=>{
  const former=t.status==='former'||t.dissolved;
  const joined=family.characters.filter(c=>(t.jointCharacters||[]).includes(key(c))&&(former||status(c)!=='historical'));
  const dates=[t.operation?operationLabel(t.operation):'',t.established?uiText('Team established')+' · '+familyDate(t.established):'',t.dissolved?uiText('Team dissolved')+(t.dissolvedOn?' · '+familyDate(t.dissolvedOn):' · '+uiText('Date unknown')):''].filter(Boolean).join(' · ');
  const members=t.members?.length?group('Team members','<div class="character-family-members">'+t.members.map(m=>identityPersonLink(m,data,player.id)).join('')+'</div>'):'';
  const joint=joined.length?(former?group('Jointly operated characters',list(joined,'role'),joined.length):roleLayout(joined,true)):'';
  const meta=[t.name,t.members?.join(' · '),joined.length?uiMessage('Characters: {count}',{count:count(joined.length)}):''].filter(Boolean).join(' · ');
  return familyDisclosure(former?'Former team':'Current team',meta,'<div class="character-family-team"><strong><bdi>'+esc(t.name)+'</bdi></strong>'+(dates?'<span class="muted">'+esc(dates)+'</span>':'')+'<p class="muted identity-explanation">'+esc(uiText('Team members have separate individual and joint performance profiles.'))+'</p></div>'+members+joint,'users',former?'character-family-former-team':'character-family-active-team',null,!former&&joined.some(selected));
 };
 const summaryParts=[];
 for(const [role,label] of [['main','Main characters: {count}'],['secondary','Secondary characters: {count}'],['farm','Farms: {count}'],['unknown','Unknown roles: {count}']]){
  const n=individual.filter(c=>c.role===role).length;if(n)summaryParts.push(uiMessage(label,{count:count(n)}));
 }
 const jointCount=family.characters.filter(c=>activeJoint.has(key(c))&&status(c)==='current').length;
 if(jointCount)summaryParts.push(uiMessage('Team characters: {count}',{count:count(jointCount)}));
 if(nameCount||!summaryParts.length)summaryParts.push(nameSummary);
 for(const [state,label] of [['confirmed','Unconfirmed operators: {count}'],['historical','Former relationships: {count}']]){
  const n=family.characters.filter(c=>status(c)===state).length;if(n)summaryParts.push(uiMessage(label,{count:count(n)}));
 }
 if(activeTeams.length)summaryParts.push(uiMessage('Active teams: {count}',{count:count(activeTeams.length)}));
 const formerTeams=(family.teams||[]).filter(t=>t.status==='former'||t.dissolved);
 const familyContent=(individual.length&&activeTeams.length?'<section class="identity-individual-section"><h3>'+esc(uiText('Individually operated'))+'</h3>'+roleLayout(individual)+'</section>':roleLayout(individual))+activeTeams.map(teamContent).join('')+group('Current operator unknown',unconfirmed.length?'<p class="muted identity-explanation">'+esc(uiText('The relationship is confirmed, but the current operator is not established.'))+'</p>'+list(unconfirmed):'',unconfirmed.length)+group('Previously operated characters',list(historical,'role'),historical.length)+formerTeams.map(teamContent).join('');
 const content=overview+(family.characters.length>1||activeTeams.length||formerTeams.length||!projection.selected?'<div class="identity-family-section"><h3>'+esc(uiText('Related characters'))+'</h3>'+familyContent+'</div>':'')+(history?familyDisclosure('Character history',uiMessage('Changes: {count}',{count:count(historyGroups.flat().length)}),history,'history','character-family-history'):'')+'<p class="muted character-family-note">'+signalMetricIcon('info','identity-note-icon')+esc(uiText('Character relationships do not combine separate performance profiles.'))+'</p>';
 return wrap(summaryParts.join(' · '),content+assessmentHistory);
}

// Assessment context is explicit release metadata, never inferred from names or activity.
function assessmentForPlayer(p){return D.assessmentRegistry?.assessments?.find(a=>a.profileId===p.id||a.id===p.id);}
// Strip only a generated context suffix corroborated by the actual recorded names.
// Keep literal in-game suffixes, source labels, IDs and legacy route aliases intact.
function assessmentDisplayName(a,fallback='',data=D){
 const label=String(a?.label??fallback);
 if(a?.period!=='historical')return label;
 const suffixes=[' (historical)',...(['main','secondary','farm'].includes(a.role)?[' ('+a.role+')']:[])];
 const suffix=suffixes.find(x=>label.endsWith(x));
 if(!suffix)return label;
 const base=label.slice(0,-suffix.length),player=data.players?.find(p=>p.id===a.profileId);
 const observed=new Set((player?.events||[]).map(r=>r.displayName||r.name).filter(Boolean));
 return observed.has(base)&&!observed.has(label)?base:label;
}
function profileDisplayName(p){
 const a=assessmentForPlayer(p);
 return a&&a.label===p.currentName?assessmentDisplayName(a):p.currentName;
}
function assessmentSearchPriority(p){
 return assessmentForPlayer(p)?.period==='historical'?1:0;
}
function assessmentContextText(p){
 return assessmentMetadataText(assessmentForPlayer(p));
}
function assessmentUncertaintyLabels(a){
 if(!a)return [];
 return [a.role==='unqualified'?'Character role not established':null,
  a.operation==='unqualified'?'Operating arrangement not established':null,
  a.period==='unqualified'?'Assessment period not established':null].filter(Boolean);
}
function assessmentMetadataText(a){
 if(!a)return '';
 const roles={main:'Main character',farm:'Farm character',secondary:'Secondary character',unqualified:'Character role not established'};
 const parts=[roles[a.role]||roles.unqualified];
 if(a.operation==='joint')parts.push('Jointly operated');
 if(a.operation==='unqualified')parts.push('Operating arrangement not established');
 if(a.period==='historical')parts.push(a.operation==='individual'?'Previous individual performance profile':a.operation==='joint'?'Previous joint performance profile':'Previous assessment');
 if(a.period==='unqualified')parts.push('Assessment period not established');
 return parts.map(t=>uiText(t)).join(' · ');
}
// Header semantics follow the assessment, not the physical character's
// present role. No special-case layout for a particular player or team.
function profileHeaderModel(a,p=null,data=D){
 const previous=a?.period==='historical',uncertainties=assessmentUncertaintyLabels(a),uncertain=uncertainties.length>0;
 const role=({main:'Main character',farm:'Farm character',secondary:'Secondary character'})[a?.role]||null;
 const identity=p?profileIdentity(p,data):null;
 const physical=identity?.physicalName||null;
 const selectedKey=identity?.selected?.characterKey||identity?.selected?.governorId;
 const teamKeys=selectedKey?[selectedKey]:(a?.characterKeys||[]);
 const teamRecords=teamKeys.flatMap(key=>identityEvidence(data).teams.get(key)||[]);
 const teams=[...new Map(teamRecords.map(t=>[JSON.stringify([t.name,[...(t.members||[])].sort(),[...(t.jointCharacters||[])].sort(),t.established||'']),t])).values()];
 const jointTeam=a?.period==='current'&&a?.operation==='joint'&&teams.length===1?teams[0]:null;
 const team=jointTeam?.name||null;
 // A related main character is contextual navigation, not a new assertion
 // of ownership. Resolve only a unique qualified current main in the same
 // explicitly approved family or joint team.
 let mainLink=null;
 if(a?.period==='current'&&['farm','secondary'].includes(a.role)){
  const activeJoint=new Set((identity?.family?.teams||[]).filter(t=>t.status==='current'&&!t.dissolved).flatMap(t=>t.jointCharacters||[]));
  const keys=jointTeam?jointTeam.jointCharacters||[]:a.operation==='individual'?(identity?.family?.characters||[]).filter(c=>c.role==='main'&&(c.relationshipStatus||'current')==='current'&&!activeJoint.has(c.characterKey||c.governorId)).map(c=>c.characterKey||c.governorId):[];
  const candidates=(data.assessmentRegistry?.assessments||[]).filter(x=>x.id!==a.id&&x.role==='main'&&x.period==='current'&&x.operation===a.operation&&x.profileId!==null&&x.characterKeys.some(k=>keys.includes(k)));
  if(candidates.length===1)mainLink=candidates[0];
 }
 const status=previous?(a.operation==='individual'?'Previous individual performance profile':a.operation==='joint'?'Previous joint performance profile':'Previous assessment'):
  a?.operation==='joint'?'Jointly operated':null;
 const currentCharacter=previous?currentAssessmentForCharacter(identity?.selected,data,a.id):null;
 const related=currentCharacter?[currentCharacter]:[];
 return {role,status,previous,uncertain,uncertainties,team,mainLink,related,physical,character:identity?.selected,currentCharacter,operatorUnknown:identity?.selected?.relationshipStatus==='confirmed',empty:a?.profileId===null};
}
// Neutral role symbol; never encodes performance, rank or ownership certainty.
function profileRoleSymbol(a){
 const kind=a?.period==='historical'?'history':a?.operation==='joint'&&a?.role==='main'?'team':a?.role||'unknown';
 // Lucide 0.456.0, exact upstream geometry; see THIRD-PARTY-LUCIDE-LICENSE.txt.
 const paths={
   "main": "<path d=\"M22 20v-9H2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2Z\"/><path d=\"M18 11V4H6v7\"/><path d=\"M15 22v-4a3 3 0 0 0-3-3a3 3 0 0 0-3 3v4\"/><path d=\"M22 11V9\"/><path d=\"M2 11V9\"/><path d=\"M6 4V2\"/><path d=\"M18 4V2\"/><path d=\"M10 4V2\"/><path d=\"M14 4V2\"/>",
   "secondary": "<polyline points=\"14.5 17.5 3 6 3 3 6 3 17.5 14.5\"/><line x1=\"13\" x2=\"19\" y1=\"19\" y2=\"13\"/><line x1=\"16\" x2=\"20\" y1=\"16\" y2=\"20\"/><line x1=\"19\" x2=\"21\" y1=\"21\" y2=\"19\"/><polyline points=\"14.5 6.5 18 3 21 3 21 6 17.5 9.5\"/><line x1=\"5\" x2=\"9\" y1=\"14\" y2=\"18\"/><line x1=\"7\" x2=\"4\" y1=\"17\" y2=\"20\"/><line x1=\"3\" x2=\"5\" y1=\"19\" y2=\"21\"/>",
   "farm": "<path d=\"M2 22 16 8\"/><path d=\"M3.47 12.53 5 11l1.53 1.53a3.5 3.5 0 0 1 0 4.94L5 19l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z\"/><path d=\"M7.47 8.53 9 7l1.53 1.53a3.5 3.5 0 0 1 0 4.94L9 15l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z\"/><path d=\"M11.47 4.53 13 3l1.53 1.53a3.5 3.5 0 0 1 0 4.94L13 11l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z\"/><path d=\"M20 2h2v2a4 4 0 0 1-4 4h-2V6a4 4 0 0 1 4-4Z\"/><path d=\"M11.47 17.47 13 19l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L5 19l1.53-1.53a3.5 3.5 0 0 1 4.94 0Z\"/><path d=\"M15.47 13.47 17 15l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L9 15l1.53-1.53a3.5 3.5 0 0 1 4.94 0Z\"/><path d=\"M19.47 9.47 21 11l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L13 11l1.53-1.53a3.5 3.5 0 0 1 4.94 0Z\"/>",
   "team": "<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><path d=\"M22 21v-2a4 4 0 0 0-3-3.87\"/><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"/>",
   "history": "<path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\"/><path d=\"M3 3v5h5\"/><path d=\"M12 7v5l4 2\"/>",
   "unknown": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3\"/><path d=\"M12 17h.01\"/>"
 };
 return '<span class="profile-role-symbol" data-profile-symbol="'+esc(paths[kind]?kind:'unknown')+'" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" focusable="false">'+(paths[kind]||paths.unknown)+'</svg></span>';
}
function profileIdentityHeading(name,p,a=assessmentForPlayer(p)){
 return '<div class="profile-identity-heading">'+profileRoleSymbol(a)+'<div class="profile-identity-copy"><h1><bdi>'+esc(name)+'</bdi></h1>'+profileAssessmentContext(p,a)+'</div></div>';
}
// Adaptive C: context first, one title axis on narrow screens, a compact
// relationship column on larger screens. Only the primary role glyph remains.
function profileRelationCopy(label,name,linked,note=null){
 return '<span class="profile-relation-copy"><small class="muted">'+esc(uiText(label))+'</small><span class="profile-relation-name"><strong><bdi>'+esc(name)+'</bdi></strong>'+(linked?signalMetricIcon('chevronRight','identity-person-chevron'):'')+'</span>'+(note?'<span class="profile-relation-note muted">'+esc(uiText(note))+'</span>':'')+'</span>';
}
function profileHeaderRelationRow(label,name,assessment,physical=false){
 const note=assessment?.profileId===null?'No recorded results':assessment?.operation==='joint'?'Jointly operated':assessment?.operation==='unqualified'?'Operating arrangement not established':null;
 const copy=profileRelationCopy(label,name,!!assessment,note);
 const content=assessment?'<a class="player-link profile-related-link'+(physical?' current-character-name-link profile-current-name-link':'')+'" href="#player/'+encodeURIComponent(assessment.id)+'">'+copy+'</a>':'<div class="profile-relation-static">'+copy+'</div>';
 return '<div class="profile-relation-item">'+content+'</div>';
}
function profileAssessmentContext(p,a=assessmentForPlayer(p),data=D){
 if(!a)return '';
 const m=profileHeaderModel(a,p,data);
 const help=m.previous?'<span class="profile-context-help-slot"><button type="button" class="profile-signals-info pp-info profile-context-help" '+chartTooltipAttributes(uiText(m.status||'Previous assessment'),'',uiText('This profile shows an earlier assessment context, not whether the player is still active.'))+'>'+signalMetricIcon('info')+'</button></span>':'';
 const status=m.status?uiText(m.status):'';
 const statusCopy=help&&status?esc(status.slice(0,status.lastIndexOf(' ')+1))+'<span class="profile-context-tail">'+esc(status.slice(status.lastIndexOf(' ')+1))+help+'</span>':esc(status);
 const parts=[m.role?esc(uiText(m.role)):'',statusCopy,...m.uncertainties.map(key=>esc(uiText(key))),m.empty?esc(uiText('No recorded results')):''].filter(Boolean);
 const context=parts.length?'<div class="profile-context-line"><p class="profile-assessment-context muted">'+parts.map(t=>'<span class="profile-context-part">'+t+'</span>').join('')+'</p></div>':'';
 const main=m.mainLink?'<div class="profile-main-link"><a class="player-link" href="#player/'+encodeURIComponent(m.mainLink.id)+'">'+profileRelationCopy(m.mainLink.operation==='joint'?'Team main character':'Related main character',assessmentDisplayName(m.mainLink,'',data),true)+'</a></div>':'';
 const uncertain=m.uncertain&&!m.empty?'<p class="profile-assessment-explanation muted">'+esc(uiText('Recorded results remain available.'))+'</p>':'';
 const unknown=m.operatorUnknown?'<p class="profile-assessment-explanation muted">'+esc(uiText('Current operator unknown'))+'</p>':'';
 const hasPhysical=m.previous&&m.physical&&m.physical!==assessmentDisplayName(a,'',data);
 const sameDestination=hasPhysical&&m.currentCharacter&&m.related.length===1&&m.related[0].id===m.currentCharacter.id;
 const physical=hasPhysical?'<div class="profile-header-current-name">'+profileHeaderRelationRow('Current character name',m.physical,m.currentCharacter,true)+'</div>':'';
 const related=sameDestination?'':m.related.map(x=>profileHeaderRelationRow('Current profile of this character',assessmentDisplayName(x,'',data),x)).join('');
 const links=physical||related?'<div class="profile-current-links">'+physical+related+'</div>':'';
 const relations=main||links?'<div class="profile-identity-relations profile-identity-inline">'+main+links+'</div>':'';
 return '<div class="profile-identity-context"><div class="profile-context-copy">'+context+uncertain+unknown+'</div>'+relations+'</div>';
}
function assessmentMetadataInline(a){
 const context=assessmentMetadataText(a);
 return context?'<small class="assessment-context-inline muted">'+esc(context)+'</small>':'';
}
function assessmentContextInline(p){
 const context=assessmentContextText(p);
 return context?'<small class="assessment-context-inline muted">'+esc(context)+'</small>':'';
}
function playerView(id){
 const p=playerById(id); if(!p){dashboard();return}
 nav("players");
 displayedProfilePlayer=p;
 const period=profilePeriodByPlayer.get(String(p.id))||'all';
 const requirementHistory=playerRequirementHistory(p);
 const signalReport=performanceSignalReport();
 app.innerHTML=`<section class="detail-head back-first player-profile-header">${pageActionRow(detailBackButton('players'),compareEntryLink('players',p.id,period))}<div>${profileIdentityHeading(profileDisplayName(p),p,assessmentForPlayer(p))}</div></section>
 ${inPageNavigation([['profilePeriodHeading','Performance overview'],['profileDevelopmentHeading','Performance development'],['profileRecordedHeading','Recorded results'],['profileEventHistoryHeading','Event history'],['profileCharacterFamilyHeading','Characters & history']])}
 <section id="profilePeriodOverview" class="card profile-period-overview" aria-labelledby="profilePeriodHeading">${profilePeriodContent(p,period)}</section>
 <section class="profile-development" aria-labelledby="profileDevelopmentHeading"><div class="section-heading"><h2 id="profileDevelopmentHeading" class="semantic-heading">${signalMetricIcon("signal")}${esc(uiText('Performance development'))}</h2><span class="muted" data-ui-text="Independent of selected assessment period">Independent of selected assessment period</span></div><div class="profile-development-grid">${profileSignalCard(p,signalReport.entries.find(e=>String(e.player.id)===String(p.id)),signalReport)}<div class="card">${profileRequirementHistory(requirementHistory)}</div></div></section>
 ${profileRawOverview(p)}
 <section class="card table-card profile-event-history" aria-labelledby="profileEventHistoryHeading"><div class="table-head"><h2 id="profileEventHistoryHeading" class="semantic-heading">${signalMetricIcon("history")}${esc(uiText('Event history'))}</h2><span class="muted" data-ui-text="All recorded results">All recorded results</span></div>${profileParticipationHistory(p)}${mobileListingStart('profile','profile-history-scroll','Scrollable player event history')}<table id="playerEventsTable" data-sort-col="0" data-sort-dir="desc"><thead><tr>${sortHead("Event","playerEventsTable",0,"number")}${sortHead("Rank","playerEventsTable",1,"number")}${sortHead("Points","playerEventsTable",2,"number")}${sortHead("Started","playerEventsTable",3,"number")}${sortHead("Completed","playerEventsTable",4,"number")}${sortHead("Pts/quest","playerEventsTable",5,"number")}</tr></thead><tbody>${playerRows(p)}</tbody></table></div></section>
 ${profileCharacterFamily(p)}`;
}
