/* Compare workspace: state, selection, and view rendering.
   Loaded before app.js. Functions resolve shared application helpers at call time;
   event binding and route lifecycle remain in app.js. No initialization side effects. */
function compareUrl(s){
 const q=new URLSearchParams({mode:s.mode==='events'?'events':'players'});
 for(const key of ['a','b','c']){if(s[key])q.set(key,s.mode==='events'?String(s[key]):assessmentPublicId(s[key]));else if(s.mode!=='events'&&s.unresolvedRoutes?.[key])q.set(key,s.unresolvedRoutes[key]);}
 if(s.third&&!s.c)q.set('third','1');
 if(s.mode!=='events'&&s.period==='recent')q.set('period','recent');
 if(s.mode==='events'&&s.measure==='points')q.set('measure','points');
 return '#compare?'+q.toString();
}
function compareEntryLink(mode,id,period='all'){
 return '<a class="watchlist-filter page-action-button compare-entry" href="'+esc(compareUrl({mode,a:id,period}))+'">'+signalMetricIcon('compare')+esc(uiText('Compare'))+'</a>';
}
function compareSubjects(mode){
 return mode==='events'?D.events.slice().reverse():D.players.slice().sort((a,b)=>profileDisplayName(a).localeCompare(profileDisplayName(b))||String(a.id).localeCompare(String(b.id)));
}
function compareSubject(mode,id){return mode==='players'?(D.players.find(p=>String(p.id)===String(id))||playerForPublicId(id)):compareSubjects(mode).find(x=>String(x.id)===String(id));}
function compareName(subject,mode){return mode==='events'?uiEventName(subject.name):profileDisplayName(subject);}
function compareState(){
 const q=new URLSearchParams(location.hash.split('?').slice(1).join('?'));
 const mode=q.get('mode')==='events'?'events':'players',seen=new Set(),ids={},ambiguities={},unresolvedRoutes={};
 for(const side of ['a','b','c']){
  const requested=q.get(side)||'',subject=requested?(mode==='players'?playerForPublicId(requested):compareSubject(mode,requested)):null;
  const candidates=mode==='players'&&requested?assessmentRouteCandidates(requested):null;
  if(candidates?.length>1){ambiguities[side]=candidates;unresolvedRoutes[side]=requested;}
  const id=subject?String(subject.id):'';
  ids[side]=id&&!seen.has(id)?id:'';
  if(ids[side])seen.add(id);
 }
 return {mode,...ids,ambiguities,unresolvedRoutes,third:q.get('third')==='1'||!!ids.c||!!ambiguities.c,period:q.get('period')==='recent'?'recent':'all',measure:q.get('measure')==='points'?'points':'entries'};
}
function compareSlotLabel(mode,side){
 return uiText(mode==='events'?'Event':'Player')+' '+side.toUpperCase();
}
// Reuse the global search's ranked current/former-name matching for players.
function compareMatches(s,side,query=''){
 const others=['a','b','c'].filter(k=>k!==side).map(k=>s[k]),q=query.trim().toLowerCase();
 const matches=s.mode==='players'&&q?governorSearchMatches(query,false).map(x=>({subject:x.player,former:x.former})):
  compareSubjects(s.mode).filter(x=>!q||compareName(x,s.mode).toLowerCase().includes(q)||(s.mode==='events'&&x.name.toLowerCase().includes(q))).map(subject=>({subject,former:null}));
 return matches.filter(x=>!others.includes(String(x.subject.id)));
}
function compareAmbiguityChoice(s,side){
 const candidates=s.ambiguities?.[side];if(!candidates)return '';
 return '<div class="compare-ambiguity"><p class="muted">'+esc(uiText('This link refers to multiple assessments. Select the intended assessment.'))+'</p>'+assessmentRouteChoice(candidates.filter(a=>a.profileId!==null&&!['a','b','c'].some(k=>k!==side&&s[k]===a.profileId)),id=>{const q=new URLSearchParams(location.hash.split('?').slice(1).join('?'));q.set(side,id);return '#compare?'+q.toString()})+'</div>';
}
function compareSelector(s,side){
 const role=compareSlotLabel(s.mode,side),kind=s.mode==='events'?'event':'player',id='compare-'+side,subject=compareSubject(s.mode,s[side]),name=subject?compareName(subject,s.mode):'';
 return '<div class="compare-selector '+side+'"><div class="compare-selector-heading"><label for="'+id+'">'+role+'</label>'+(side==='c'?'<button type="button" class="watchlist-filter compare-remove" id="compareRemove" aria-label="'+esc(uiMessage('Remove {subject}',{subject:role}))+'">'+signalMetricIcon('cross')+'</button>':'')+'</div><div class="compare-combobox-wrap"><input id="'+id+'" type="text" role="combobox" aria-autocomplete="list" aria-controls="'+id+'-options" aria-expanded="false" aria-describedby="'+id+'-status" placeholder="'+esc(uiText(kind==='event'?'Search or select event…':'Search or select player…'))+'" autocomplete="off" spellcheck="false" data-compare-search="'+side+'" data-compare-id="'+esc(s[side])+'" data-compare-name="'+esc(name)+'" value="'+esc(name)+'">'+signalMetricIcon('chevronDown','signal-metric-icon compare-combobox-chevron')+'<div class="compare-picker-backdrop" data-compare-dismiss aria-hidden="true"></div><div class="compare-search-popup" hidden><div class="compare-picker-title"><strong>'+esc(uiMessage('Select {subject}',{subject:role}))+'</strong><button type="button" class="watchlist-filter compare-picker-close" aria-label="'+esc(uiText('Close'))+'" data-compare-close>'+signalMetricIcon('cross')+'</button></div><p id="'+id+'-status" class="muted global-search-status" role="status"></p><div id="'+id+'-options" role="listbox" aria-label="'+esc(uiMessage('{subject} options',{subject:role}))+'" class="compare-search-options"></div></div></div>'+(subject&&s.mode==='players'?'<p class="compare-selected-context muted">'+esc(assessmentContextText(subject))+'</p>':'<p class="compare-selected-context" aria-hidden="true"></p>')+compareAmbiguityChoice(s,side)+'</div>';
}
function closeComparePicker(input){
 const popup=input.closest('.compare-combobox-wrap')?.querySelector('.compare-search-popup');if(!popup)return;
 const grid=input.closest('.compare-selector-grid');if(grid)grid.style.removeProperty('--compare-picker-space');
 popup.hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');
 input.value=input.dataset.compareName||'';
}
function closeComparePickers(except=null){
 app.querySelectorAll('[data-compare-search][aria-expanded="true"]').forEach(input=>{if(input!==except)closeComparePicker(input)});
}
function syncComparePickerGeometry(input){
 if(!input||input.getAttribute('aria-expanded')!=='true')return;
 const grid=input.closest('.compare-selector-grid'),popup=input.parentElement.querySelector('.compare-search-popup');
 const vv=window.visualViewport,height=vv?.height||innerHeight,bottom=Math.max(0,innerHeight-((vv?.offsetTop||0)+height));
 grid.style.setProperty('--compare-sheet-bottom',bottom+'px');
 grid.style.setProperty('--compare-sheet-height',Math.max(0,Math.min(440,height-8,Math.max(220,Math.floor(height*.66))))+'px');
 grid.style.setProperty('--compare-picker-space',(popup.offsetHeight+12)+'px');
}
function renderComparePicker(input,query=''){
 closeComparePickers(input);
 const s=compareState(),side=input.dataset.compareSearch,wrap=input.closest('.compare-combobox-wrap'),popup=wrap.querySelector('.compare-search-popup'),list=wrap.querySelector('[role="listbox"]'),status=wrap.querySelector('[role="status"]');
 const matches=compareMatches(s,side,query);
 status.textContent=matches.length?uiMessage(s.mode==='events'?'{count} matching events':'{count} matching profiles',{count:uiNumber(matches.length)}):uiText(s.mode==='events'?'No matching events':'No matching profiles');
 const clear=s[side]&&!query.trim()?'<div id="'+input.id+'-option-clear" role="option" aria-selected="false" class="global-search-option compare-option compare-option-clear" data-compare-option="" tabindex="-1" data-ui-text="Clear selection">Clear selection</div>':'';
 let i=0;
 const row=({subject,former})=>'<div id="'+input.id+'-option-'+i+++'" role="option" aria-selected="false" class="global-search-option compare-option identity-result-row" data-compare-option="'+esc(String(subject.id))+'" tabindex="-1">'+(s.mode==='players'?identityResultContent(subject,former):'<span class="identity-result-symbol">'+signalMetricIcon('calendar')+'</span><span class="global-search-identity"><strong>'+esc(compareName(subject,s.mode))+'</strong></span>')+(String(subject.id)===s[side]?signalMetricIcon('check'):'')+'</div>';
 list.innerHTML=clear+(s.mode==='players'?identityMatchGroups(matches,x=>x.subject).map(g=>'<div role="group" class="identity-result-group" aria-label="'+esc(uiText(g.label))+'">'+identityResultGroupHeading(g.label,g.items.length)+g.items.map(row).join('')+'</div>').join(''):matches.map(row).join(''));
 popup.hidden=false;input.setAttribute('aria-expanded','true');input.removeAttribute('aria-activedescendant');
 popup.scrollTop=0;list.scrollTop=0;syncComparePickerGeometry(input);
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
 const id=left==='a'?'compareSwap':'compareSwapBC',label=uiMessage('Swap {left} and {right}',{left:compareSlotLabel(s.mode,left),right:compareSlotLabel(s.mode,right)});
 return '<button type="button" id="'+id+'" class="watchlist-filter compare-swap" data-compare-swap="'+left+right+'" aria-label="'+label+'" title="'+label+'" '+(!s[left]||!s[right]?'disabled':'')+'>'+signalMetricIcon('compare')+'</button>';
}
function compareSegment(key,options,selected,label){
 return '<div class="watchlist-filters" role="group" aria-label="'+esc(uiText(label))+'">'+options.map(([value,name])=>'<button type="button" class="watchlist-filter'+(selected===value?' active':'')+'" data-compare-key="'+key+'" data-compare-value="'+value+'" aria-pressed="'+(selected===value)+'">'+esc(uiText(name))+'</button>').join('')+'</div>';
}
function compareFormat(v,unit){
 if(!Number.isFinite(v))return '—';
 return unit==='score'||unit==='decimal'?v.toFixed(1):unit==='%'?v.toFixed(1)+'%':fmt(v);
}
function compareDelta(a,b,unit,kind='higher'){
 const round=roundedComparisonDifference(a,b,unit,kind);
 if(round===null)return '<span class="muted">—</span>';
 const tone=round===0||kind==='neutral'?'muted':round>0?'positive':'negative';
 const label=kind==='rank'?(round===0?uiText('Unchanged'):uiMessage(round>0?(Math.abs(round)===1?'Up {count} place':'Up {count} places'):(Math.abs(round)===1?'Down {count} place':'Down {count} places'),{count:fmt(Math.abs(round))})):(round>0?'+':'')+(unit==='count'?fmt(round):round.toFixed(1))+(unit==='%'?' pp':unit==='score'?' pts':'');
 return '<span class="'+tone+'">'+label+'</span>';
}
const compareSides=['a','b','c'];
function compareLegend(a,b,mode,c){
 return '<div class="compare-legend '+(mode==='players'?'compare-radar-legend':'')+'">'+[a,b,...(c?[c]:[])].map((p,i)=>'<span><i class="compare-swatch '+compareSides[i]+'"></i>'+esc(compareName(p,mode))+' · '+compareSlotLabel(mode,compareSides[i])+'</span>').join('')+'</div>';
}
function compareSection(id,title,icon,body,note='',controls='',info=''){
 return '<section class="compare-section" aria-labelledby="'+id+'"><div class="section-heading">'+(info?'<div class="compare-heading-with-info">':'')+'<h2 id="'+id+'" class="semantic-heading">'+signalMetricIcon(icon)+esc(uiText(title))+'</h2>'+(info?info+'</div>':'')+(note?'<span class="muted">'+esc(uiText(note))+'</span>':'')+controls+'</div>'+body+'</section>';
}
function compareRadarInfo(period,count=2){
 const title=period==='recent'?'Last 3 events':'All-time';
 const detail=uiText('The radar compares six normalized scores from 0 to 100%. Reliability measures actual requirement fulfillment, event participation and quest completion. Contribution measures points, quest efficiency and requirement attainment against matched alliance benchmarks; 150% of the benchmark earns 100%, capped after aggregation. Overall is the equally weighted mean of all six scores.')+' '+(count===3?uiText('Score spread is the highest minus lowest Overall score, available only when all three scores are rated.'):uiText('The difference is Player A minus Player B in score points.'))+' '+assessmentWindowHelp(period)+' '+(period==='recent'?uiText('The alliance event window is identical for all players; eligible results may differ.'):uiText('The starting event may differ by player.'))+' '+uiText('Quest metrics require at least 15 valid started or comparable completed quests, respectively.')+' '+uiText('Missing scores remain unavailable.')+' '+uiText(count===3?'Filled circles identify Player A, outlined squares Player B and outlined diamonds Player C; select an axis for underlying values and evidence.':'Filled circles identify Player A, outlined squares Player B; select an axis for underlying values and evidence.')+(count===3?' '+uiText('Hiding a player removes that player’s path, markers, axis values and tooltip details from the radar only. Overall scores and recorded results remain available.'):'');
 return '<button type="button" class="profile-signals-info pp-info compare-radar-info" '+chartTooltipAttributes(uiText('Metric comparison methodology'),uiText(title)+' · '+uiText('Six equally weighted metrics'),detail)+'>'+signalMetricIcon('info')+'</button>';
}
function compareTable(rows,label,subjects=[],mode='events'){
 const three=subjects.length===3;
 const sides=compareSides.slice(0,three?3:2);
 const column=i=>'<th scope="col" class="num compare-column-'+sides[i]+'"><span class="compare-evidence-column"><i class="compare-swatch '+sides[i]+'" aria-hidden="true"></i><span'+(subjects[i]?' title="'+esc(compareName(subjects[i],mode))+'"':'')+'>'+compareSlotLabel(mode,sides[i])+'</span></span></th>';
 const cell=(r,side,i)=>{
  const value=compareFormat(r[side],r.unit);
  const prefix='<span class="compare-compact-cell-label" aria-hidden="true"><i class="compare-swatch '+side+'"></i>'+compareSlotLabel(mode,side)+'</span>';
  if(!three||i===0)return '<td class="num compare-column-'+side+(side==='b'?' compare-reference':'')+'">'+prefix+'<span class="compare-cell-value">'+value+'</span></td>';
  const d=comparisonDifference(r.a,r[side]);
  const detail=d===null?uiText('Difference unavailable'):r.kind==='rank'?(d===0?uiText('Unchanged'):uiMessage(d<0?'{subject} is up {count} places':'{subject} is down {count} places',{subject:compareSlotLabel(mode,'a'),count:fmt(Math.abs(d))})):(d>0?'+':'')+(r.unit==='count'?fmt(Math.round(d)):d.toFixed(1))+(r.unit==='%'?' pp':r.unit==='score'?' pts':'');
  return '<td class="num compare-column-'+side+'">'+prefix+'<button type="button" class="compare-table-value" '+chartTooltipAttributes(uiText(r.label)+' · '+compareName(subjects[i],mode),value,uiMessage('{left} minus {right}:',{left:compareSlotLabel(mode,'a'),right:compareSlotLabel(mode,side)})+' '+detail)+'>'+value+'</button></td>';
 };
 return '<div class="card table-card compare-table-card">'+mobileListingStart('compare-player-recorded','compare-table-scroll',label)+'<table class="compare-table'+(three?' compare-table-three':'')+'" data-subject-count="'+sides.length+'"><thead><tr><th scope="col">'+esc(uiText('Metric'))+'</th>'+sides.map((_,i)=>column(i)).join('')+(three?'':'<th scope="col" class="num compare-table-delta">A − B</th>')+'</tr></thead><tbody>'+rows.map(r=>'<tr><th scope="row">'+esc(uiText(r.label))+'</th>'+sides.map((side,i)=>cell(r,side,i)).join('')+(three?'':'<td class="num compare-table-delta"><span class="compare-compact-cell-label" aria-hidden="true">A − B</span><span class="compare-cell-value">'+compareDelta(r.a,r.b,r.unit,r.kind)+'</span></td>')+'</tr>').join('')+'</tbody></table></div></div>';
}
// Same six axes, full names, icons and direct metric values as the player profile.
// Distinct circle, square and diamond markers remain visible at coincident scores.
function compareRadar(profiles,a,b,c,visibleSides=compareSides){
 const players=[a,b,...(c?[c]:[])],three=players.length===3,sides=compareSides.slice(0,players.length),visibleIndexes=sides.map((side,i)=>i).filter(i=>visibleSides.includes(sides[i]));
 const center=[210,250],radius=100;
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
 const names=players.map(p=>compareName(p,'players'));
 const labelPositions=[[210,42],[357,147],[357,310],[210,390],[63,310],[63,147]];
 const labels=profileAxes.map((axis,i)=>{
  const [x,y]=labelPositions[i];
  const details=visibleIndexes.map(j=>{
   const metric=profiles[j].axes.find(x=>x.key===axis.key);
   return names[j]+': '+(Number.isFinite(metric?.value)?uiMessage('{value}% underlying value',{value:metric.value.toFixed(1)}):uiText('Underlying value unavailable'))+(metric?.evidence?' · '+uiMetricEvidence(metric.evidence):'');
  }).join(' | ');
  const tooltip=chartTooltipAttributes(uiText(axis.label),visibleIndexes.map(j=>names[j]+': '+fmtScore(values[j][i])).join(' · '),details+' · '+assessmentMetricDescription(axis,profiles[0].period)+(axis.group==='contribution'?' · '+uiText('150% of matched benchmark = 100% performance score.'):''));
  const markers=visibleIndexes.map(j=>{
   const value=values[j][i];if(!Number.isFinite(value))return '';
   const [mx,my]=point(i,value),side=sides[j],attrs='class="compare-radar-dot '+side+'" data-compare-series="'+side+'"';
   return j===2?'<path '+attrs+' d="M'+mx+' '+(my-8)+'L'+(mx+8)+' '+my+' '+mx+' '+(my+8)+' '+(mx-8)+' '+my+'Z"/>':j===1?'<rect '+attrs+' x="'+(mx-5.3)+'" y="'+(my-5.3)+'" width="10.6" height="10.6" rx=".7"/>':'<circle '+attrs+' cx="'+mx+'" cy="'+my+'" r="3.1"/>';
  }).join('');
  const lastY=y+13;
  return '<g class="chart-tooltip-target compare-radar-target '+axis.group+'" data-compare-axis="'+axis.key+'" tabindex="0" focusable="true" role="img" '+tooltip+'>'+markers+radarAxisLabel(axis,x,y)+
   '<g class="compare-radar-values">'+visibleIndexes.map((j,k)=>{
    const side=sides[j],symbol=j===0?'<circle r="3"/>':j===1?'<rect x="-4" y="-4" width="8" height="8" rx=".4"/>':'<path d="M0 -5.5L5.5 0 0 5.5 -5.5 0Z"/>';
    return '<g class="compare-radar-value-row '+side+'" transform="translate('+x+' '+(lastY+17+k*16)+')"><g class="compare-radar-value-symbol '+side+'" aria-hidden="true" focusable="false">'+symbol+'</g><text x="0" y="0" text-anchor="middle" class="compare-radar-value '+side+'" data-compare-value-side="'+side+'">'+fmtScore(values[j][i])+'</text></g>';
   }).join('')+'</g></g>';
 }).join('');
 const desc=profileAxes.map((axis,i)=>uiText(axis.label)+': '+visibleIndexes.map(j=>names[j]+' '+fmtScore(values[j][i])).join(', ')).join('; ');
 return '<svg class="profile-dna-chart compare-radar'+(three?' compare-radar-three':'')+'" data-chart-pixel-markers viewBox="0 0 420 510" role="img" aria-label="'+esc(uiText('Six performance metrics, each 0–100%:')+' '+desc)+'">'+grid+spokes+shapes+labels+'</svg>';
}
// Descriptive table scope follows the shared comparison period; normalized profiles remain independent.
function compareRecordedPlayerPeriod(player,period){
 if(period!=='recent')return player;
 const rows=(player.events||[]).filter(r=>recentPerformanceEventWindow.some(e=>String(r.eventId)===String(e.id)||(!r.eventId&&String(r.event)===String(e.name))));
 const values=key=>rows.map(r=>signalNumber(r[key])).filter(v=>v!==null&&v>=0);
 const ranks=values('rank').filter(v=>v>0&&Number.isInteger(v));
 return {...player,eventsParticipated:rows.length,averagePoints:signalMean(values('points')),bestRank:ranks.length?Math.min(...ranks):null,averagePPQ:signalMean(values('ppq'))};
}
function comparePlayerContent(a,b,s,c){
 const players=[a,b,...(c?[c]:[])],three=players.length===3,profiles=players.map(p=>profileSelectedPeriod(p,s.period)),period=s.period==='recent'?'Last 3 events':'All-time';
 const subjects=players.map((p,i)=>{
  const profile=profiles[i],side=compareSides[i],category=s.period==='recent'?recentPlayerPerformance(p)?.category||'unavailable':playerRequirementScore(p).category;
  const score=compareFormat(profile.dnaScore,'score');
  const help=chartTooltipAttributes(uiText(period)+' · '+uiText('Classification'),uiText(performanceLabels[category]),assessmentInterpretationHelp()+' '+uiText(classificationMethod)+' · '+uiMessage('{count} eligible events',{count:profile.count}));
  return '<div class="compare-player-summary '+side+'" data-compare-subject="'+side+'"><span class="compare-subject-label"><i class="compare-swatch '+side+'" aria-hidden="true"></i>'+compareSlotLabel('players',side)+'</span><h3><a href="#player/'+encodeURIComponent(assessmentPublicId(p))+'">'+esc(compareName(p,'players'))+'</a></h3>'+assessmentContextInline(p)+'<button type="button" class="compare-player-classification" data-compare-classification="'+side+'" '+help+'>'+classificationLabel(category)+'</button><span class="kpi-label" data-ui-text="Overall score">Overall score</span><strong class="compare-player-overall compare-summary-value" data-compare-score="'+side+'">'+score+(Number.isFinite(profile.dnaScore)?'<small> / 100</small>':'')+'</strong><span class="muted compare-coverage">'+esc(uiMessage('{count} eligible events',{count:uiNumber(profile.count)}))+'</span>'+(three?'<button type="button" class="watchlist-filter compare-series-toggle" data-compare-series-toggle="'+side+'" aria-pressed="true" aria-label="'+esc(uiMessage('Hide {name} on radar',{name:p.currentName}))+'">'+signalMetricIcon('attention')+'<span data-ui-text="Shown">Shown</span></button>':'')+'</div>';
 }).join('');
 const {raw,scores,spread}=buildPlayerComparison(players.map(p=>compareRecordedPlayerPeriod(p,s.period)),profiles,compareSides);
 const diff=three?'<div class="compare-inline-difference"><span class="muted" data-ui-text="Overall score spread · Highest minus lowest">Overall score spread · Highest minus lowest</span><strong data-compare-spread>'+ (spread===null?'—':spread.toFixed(1)+' pts')+'</strong></div>':'<div class="compare-inline-difference"><span class="muted" data-ui-text="Overall score difference · A − B">Overall score difference · A − B</span><strong data-compare-delta="overall">'+compareDelta(scores[0],scores[1],'score')+'</strong></div>';
 return compareSection('compareMetrics','Metric comparison','radar','<div class="card compare-chart-card compare-player-radar-card'+(three?' compare-three':'')+'"><div class="compare-player-summaries">'+subjects+'</div>'+diff+compareRadar(profiles,a,b,c)+'<p class="muted profile-dna-caption" data-ui-text="0–100% · Contribution target: 150% of matched alliance benchmarks. Select or hover a metric for underlying values and calculation details.">0–100% · Contribution target: 150% of matched alliance benchmarks. Select or hover a metric for underlying values and calculation details.</p><p class="muted compare-assessment-note">'+esc(uiText(s.period==='recent'?'Same latest three alliance events; eligible results may differ.':'All-time: individual starting events may differ.'))+' '+esc(uiText('Unavailable scores remain unavailable.'))+'</p></div>','', '<div class="compare-period-control">'+compareSegment('period',[['all','All-time'],['recent','Last 3 events']],s.period,'Shared player assessment period')+'</div>',compareRadarInfo(s.period,players.length))+
 compareSection('compareRecorded','Recorded results','results',compareLegend(a,b,'players',c)+compareTable(raw,period+' recorded player results',players,'players'),period);
}
function compareEventMetricScale(key,values){return eventComparisonMetricScale(key,values,eventProfileMetrics[key]?.[1]);}
function compareEventKeyMetrics(m,events){
 const sides=compareSides.slice(0,events.length);
 return '<div class="compare-key-metrics" role="group" aria-label="Key event performance metrics" data-ui-label="Key event performance metrics">'+eventProfileGroups.map(([group,title,keys])=>'<section class="compare-metric-dimension '+group+'" aria-label="'+esc(uiText(title))+'"><h3 class="semantic-heading">'+signalMetricIcon(group==='reliability'?'target':'bars')+esc(uiText(title))+'</h3>'+keys.map(key=>{
  const values=m.map(x=>x[key]),max=compareEventMetricScale(key,values),unit=eventProfileMetrics[key][1],label=key==='requirementAttainment'?'Average requirement attainment':eventProfileMetrics[key][0],format=v=>eventProfileValue(v,key),scale='0–'+(unit==='%'?fmt(max)+'%':unit==='ppq'?fmt(max)+' pts/quest':fmt(max)+' pts');
  return '<div class="compare-key-metric" data-compare-key-metric="'+key+'" data-scale-max="'+max+'"><div class="compare-key-metric-heading"><h4>'+esc(uiText(label))+'</h4><span class="muted">'+scale+'</span></div>'+values.map((v,i)=>{
   const side=sides[i],valid=Number.isFinite(v),delta=comparisonDifference(v,values[0]),detail=uiText(eventMetricDefinitions[key])+(i===0?' · '+uiText('Reference event A'):delta===null?' · '+uiText('Difference unavailable'):' · '+uiMessage('Event {side} minus Event A:',{side:side.toUpperCase()})+' '+(delta>0?'+':'')+(unit==='points'?fmt(Math.round(delta)):delta.toFixed(1))+(unit==='%'?' pp':unit==='ppq'?' pts/quest':' pts')),tip=chartTooltipAttributes(uiEventName(events[i].name)+' · '+uiText(label),format(v),detail);
   return '<div class="compare-key-metric-row '+side+'" data-compare-metric-side="'+side+'"><span class="compare-key-slot"><i class="compare-swatch '+side+'" aria-hidden="true"></i><span>'+side.toUpperCase()+'</span></span><span class="segmented-analytical-bar compare-key-bar'+(valid?'':' compare-key-unavailable')+'" aria-hidden="true">'+analyticalBarSegments(valid?100*v/max:0)+'</span><button type="button" class="compare-key-value" '+tip+' aria-label="'+esc(uiEventName(events[i].name)+' · '+uiText(label)+': '+format(v))+'">'+format(v)+'</button></div>';
  }).join('')+'</div>';
 }).join('')+'</section>').join('')+'</div>';
}
function compareEventPointDifference(value,reference,side){
 if(side==='a')return '<span class="muted compare-reference-label" data-ui-text="Reference">Reference</span>';
 const {delta,relative,round}=eventPointComparisonDifference(value,reference);
 const tone=delta===null||delta===0?'muted':delta>0?'positive':'negative',absolute=delta===null?'—':(delta>0?'+':'')+fmt(delta),label=round===null?(delta===null?'—':absolute+' pts'):(round>0?'+':'')+round.toFixed(1)+'%';
 const detail=delta===null?uiText('Reported points unavailable'):uiMessage('{count} points',{count:absolute})+' · '+uiMessage('Event {side} minus Event A:',{side:side.toUpperCase()}).replace(/:$/,'')+(relative===null?' · '+uiText('Relative difference unavailable (reference is zero)'):' · '+uiText('Relative to Event A reported points'));
 return '<button type="button" class="compare-event-point-delta '+tone+'" data-compare-point-delta="'+side+'" '+chartTooltipAttributes(uiText('Points difference vs. Event A'),label,detail)+'>'+label+'</button>';
}
function compareEventRankDifference(value,reference,side){
 if(side==='a')return '<span class="muted compare-reference-label" data-ui-text="Reference">Reference</span>';
 const d=comparisonDifference(reference,value);
 if(d===null)return '<span class="muted" data-compare-rank-delta="'+side+'">—</span>';
 const n=Math.abs(d),label=d===0?uiText('Unchanged'):uiMessage(d>0?(n===1?'{count} place higher':'{count} places higher'):(n===1?'{count} place lower':'{count} places lower'),{count:fmt(n)});
 return '<span class="'+(d===0?'muted':d>0?'positive':'negative')+'" data-compare-rank-delta="'+side+'">'+label+'</span>';
}
// Event evidence uses one consistent native-unit table, regardless of subject count.
function compareEventEvidenceTable(rows,label,events,key){
 const sides=compareSides.slice(0,events.length),format=(row,value)=>row.unit==='text'?(value==null?'—':row.label==='Reward'?uiText(String(value)):String(value)):compareFormat(value,row.unit);
 return mobileListingStart(key,'compare-table-scroll compare-evidence-scroll',label)+'<table class="compare-table compare-evidence-table" data-subject-count="'+events.length+'"><colgroup><col class="compare-evidence-label">'+sides.map(()=>'<col class="compare-evidence-value">').join('')+'</colgroup><thead><tr><th scope="col">'+esc(uiText('Metric'))+'</th>'+sides.map((side,i)=>'<th scope="col" class="num compare-column-'+side+'"><span class="compare-evidence-column"><i class="compare-swatch '+side+'" aria-hidden="true"></i><span title="'+esc(uiEventName(events[i].name))+'">'+esc(compareSlotLabel('events',side))+'</span></span></th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr><th scope="row">'+esc(uiText(row.label))+'</th>'+sides.map((side,i)=>{
  const value=format(row,row[side]),reference=row.a;
  const delta=i>0&&row.unit!=='text'?comparisonDifference(row[side],reference):null;
  const detail=delta===null?uiText('Difference unavailable'):(delta>0?'+':'')+(row.unit==='count'?fmt(Math.round(delta)):delta.toFixed(1))+(row.unit==='%'?' pp':'');
  return '<td class="'+(row.unit==='text'?'compare-text-cell':'num')+' compare-column-'+side+'"><span class="compare-compact-cell-label" aria-hidden="true"><i class="compare-swatch '+side+'"></i>'+esc(compareSlotLabel('events',side))+'</span>'+(i>0&&row.unit!=='text'?'<button type="button" class="compare-table-value" '+chartTooltipAttributes(uiText(row.label)+' · '+uiEventName(events[i].name),value,uiMessage('Event {side} minus Event A:',{side:side.toUpperCase()})+' '+detail)+'>'+esc(value)+'</button>':'<span class="compare-cell-value">'+esc(value)+'</span>')+'</td>';
 }).join('')+'</tr>').join('')+'</tbody></table></div>';
}
function compareEventEvidenceSection(id,title,icon,body,note=''){
 return '<section class="compare-evidence-section" aria-labelledby="'+id+'"><h3 id="'+id+'" class="semantic-heading">'+signalMetricIcon(icon)+esc(uiText(title))+'</h3>'+body+(note?'<p class="muted compare-evidence-note">'+esc(uiText(note))+'</p>':'')+'</section>';
}
function compareEventContent(a,b,s,c){
 const events=[a,b,...(c?[c]:[])],three=events.length===3,sides=compareSides.slice(0,events.length);
 const {m,p,rank,concentration,bandRows,quality,metaRows}=buildEventComparison(events,s.measure,sides);
 const subjects=events.map((e,i)=>{
  const side=compareSides[i];
  return '<article class="compare-event-subject '+side+'"><div class="compare-event-identity"><span class="compare-subject-label"><i class="compare-swatch '+side+'" aria-hidden="true"></i>'+compareSlotLabel('events',side)+'</span><h3><a href="#event/'+encodeURIComponent(e.id)+'">'+esc(uiEventName(e.name))+'</a></h3><span class="muted">'+esc(formatEventDateRange(e.start,e.end))+'</span></div><div class="compare-event-points"><span class="kpi-label" data-ui-text="Reported points">Reported points</span><strong class="compare-summary-value" data-compare-points="'+side+'">'+compareFormat(p[i],'count')+'</strong>'+compareEventPointDifference(p[i],p[0],side)+'</div><div class="compare-event-placement"><span class="kpi-label" data-ui-text="Placement">Placement</span><strong data-compare-placement="'+side+'">'+compareFormat(rank[i],'count')+'</strong>'+compareEventRankDifference(rank[i],rank[0],side)+'</div></article>';
 }).join('');

 const metadata=compareEventEvidenceTable(metaRows,'Recorded event metadata',events,'compare-event-metadata');
 const distribution='<div class="compare-evidence-chart"><div class="compare-chart-header"><div class="attainment-distribution-heading"><span class="muted">'+esc(uiText(s.measure==='points'?'Share of reconstructed valid points':'Share of all recorded account entries'))+' · '+esc(uiText('100% attainment threshold'))+'</span>'+attainmentDistributionInfo()+'</div>'+compareSegment('measure',[['entries','Entry share'],['points','Point share']],s.measure,'Distribution measure')+'</div><div class="compare-compact-legend">'+sides.map(side=>'<span><i class="compare-swatch '+side+'" aria-hidden="true"></i>'+esc(compareSlotLabel('events',side))+'</span>').join('')+'</div>'+compareGroupedDistribution(bandRows,events,s.measure)+'</div>';
 const evidence=compareEventEvidenceSection('compareDistribution','Contribution distribution','distribution',distribution)+compareEventEvidenceSection('compareConcentration','Contribution profile','bars',compareEventEvidenceTable(concentration,'Contribution concentration comparison',events,'compare-event-concentration'))+compareEventEvidenceSection('compareMetadata','Recorded results','results',metadata)+compareEventEvidenceSection('compareDataQuality','Data quality','database',compareEventEvidenceTable(quality,'Event data quality',events,'compare-event-quality'),'Account entries are not historical membership rosters. Missing or invalid observations are excluded only from the affected metric. Reported totals and reconstructed totals are not interchangeable.');
 const help='<button type="button" class="profile-signals-info" '+chartTooltipAttributes(uiText('Event comparison methodology'),uiText('Recorded results · Native units'),uiText('Event metrics are descriptive, not normalized player scores. Active scoring share is not membership participation. Requirement attainment can exceed 100%; the bars use a shared scale for each metric, not a common performance score. Event A is the reference. Headline points differences compare each event minus A, divided by A for relative percentages; exact point changes are available in the tooltip. Metric differences in tooltips use native units, or percentage points (pp) for rates. Smaller placement numbers are better. Missing values are unavailable. No composite event score.'))+'>'+signalMetricIcon('info')+'</button>';
 return compareSection('compareOutcome','Event comparison','results','<div class="card compare-event-outcome compact-event-comparison"><div class="compare-event-subjects'+(three?' compare-three':'')+'">'+subjects+'</div><p class="compare-event-reference-note muted" data-ui-text="Differences relative to Event A">Differences relative to Event A</p><section class="compare-event-metric-summary" aria-labelledby="compareKeyMetrics"><div class="compare-chart-header"><h3 id="compareKeyMetrics" class="semantic-heading">'+signalMetricIcon('gauge')+esc(uiText('Metric comparison'))+'</h3><span class="muted" data-ui-text="Exact values · shared scale per metric">Exact values · shared scale per metric</span></div>'+compareEventKeyMetrics(m,events)+'</section></div>','','',help)+
 '<section class="compare-section" aria-labelledby="compareQuality"><details class="card compare-quality-details"><summary id="compareQuality" class="disclosure-row"><h2 class="disclosure-heading">'+signalMetricIcon('database','disclosure-icon')+'<span class="disclosure-copy"><span class="disclosure-title" data-ui-text="Additional event analysis">Additional event analysis</span><span class="disclosure-meta" data-ui-text="Distribution, recorded results and data quality">Distribution, recorded results and data quality</span></span><svg class="disclosure-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></h2></summary><div class="compare-quality-content">'+evidence+'</div></details></section>';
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
   const tip=chartTooltipAttributes(uiEventName(events[j].name)+' · '+uiText(r.label),compareFormat(v,'%'),uiText(measure==='points'?'Share of reconstructed valid points':'Share of all recorded account entries'));
   return '<g tabindex="0" role="img" class="chart-tooltip-target compare-distribution-target" '+tip+' data-compare-band-side="'+side+'"><rect class="compare-distribution-hit" aria-hidden="true" x="'+(px-2)+'" y="'+Math.min(base-18,base-(h||0))+'" width="16" height="'+Math.max(20,(h||0)+2)+'" rx="2"/>'+(h===null?'<text x="'+(px+6)+'" y="'+(base-4)+'" text-anchor="middle">—</text>':h===0?'<line x1="'+px+'" x2="'+(px+12)+'" y1="'+(base-1)+'" y2="'+(base-1)+'" class="compare-distribution-zero '+side+'"/>':'<rect class="compare-distribution-bar '+side+'" x="'+px+'" y="'+(base-h)+'" width="12" height="'+h+'" rx="2"/>')+'</g>';
  }).join('');
  return '<g class="compare-distribution-band">'+bars+'<text x="'+(x(i)+22)+'" y="197" text-anchor="middle">'+esc(uiText(labels[i]))+'</text></g>';
 }).join('');
 const desc=rows.map(r=>uiText(r.label)+': '+events.map((e,i)=>uiEventName(e.name)+' '+compareFormat(r[compareSides[i]],'%')).join(', ')).join('; ');
 return '<div class="compare-distribution-scroll" role="region" aria-label="Grouped requirement attainment distribution" data-ui-label="Grouped requirement attainment distribution" tabindex="0"><svg class="compare-grouped-distribution" viewBox="0 0 590 212" role="img" aria-label="'+esc(desc)+'">'+grid+'<line class="compare-distribution-threshold" x1="260" x2="260" y1="27" y2="'+base+'"/><text x="265" y="21">'+esc(uiText('100% threshold'))+'</text>'+groups+'</svg></div><p class="muted">'+esc(uiText('Select a column for the exact value. — means unavailable.'))+'</p>';
}

function compareView(){
 nav('compare');
 const s=compareState(),a=compareSubject(s.mode,s.a),b=compareSubject(s.mode,s.b),c=compareSubject(s.mode,s.c),ready=!!(a&&b);
 const title=s.mode==='events'?'Compare events':'Compare players';
 setPageTitle(uiLanguage()==='en'?title:s.mode==='events'?'Event comparison':'Player comparison');
 const sections=s.mode==='events'?[['compareOutcome','Event comparison'],['compareQuality','Additional analysis']]: [['compareMetrics','Metric comparison'],['compareRecorded','Recorded results']];
 const hasBack=routeTrailPosition>0&&/^#(?:player|event)\//.test(routeTrail[routeTrailPosition-1]||'');
 app.innerHTML='<section class="detail-head '+(hasBack?'back-first':'compare-primary-heading')+'">'+(hasBack?pageActionRow(detailBackButton(s.mode),'',pageShareAction(true,!ready)):'')+'<div><div class="eyebrow" data-ui-text="Performance intelligence">Performance intelligence</div><h1>'+esc(uiLanguage()==='en'?title:uiText(s.mode==='events'?'Event comparison':'Player comparison'))+'</h1><p class="sub">'+esc(uiText(s.mode==='events'?'Compare two or three recorded alliance events.':'Compare two or three players.'))+'</p></div>'+(hasBack?'':pageActionRow('','',pageShareAction(true,!ready)))+'</section>'+
 (ready?inPageNavigation([['compareSelection','Comparison selection'],...sections]):'')+
 '<section class="card compare-setup" aria-labelledby="compareSelection"><div class="compare-chart-header"><h2 id="compareSelection" class="semantic-heading">'+signalMetricIcon('compare')+esc(uiText('Comparison selection'))+'</h2>'+compareSegment('mode',[['players','Players'],['events','Events']],s.mode,'Comparison type')+'</div><div class="compare-selector-grid'+(s.third?' compare-selector-three':'')+'">'+compareSelector(s,'a')+compareSwapButton(s,'a','b')+compareSelector(s,'b')+(s.third?compareSwapButton(s,'b','c')+compareSelector(s,'c'):'')+'</div><div class="compare-setup-footer">'+(!s.third?'<button type="button" class="watchlist-filter compare-add" id="compareAdd">'+esc(uiText(s.mode==='events'?'+ Add another event':'+ Add another player'))+'</button>':'')+'</div></section>'+
 (ready?'<div id="compareResults">'+(s.mode==='players'?comparePlayerContent(a,b,s,c):compareEventContent(a,b,s,c))+'</div>':'<section class="card compare-empty" aria-label="Comparison results" data-ui-label="Comparison results"><h2>'+esc(uiText(s.mode==='players'?'Choose two players':'Choose two events'))+'</h2><p class="muted" data-ui-text="Select two different subjects above to see their differences. Search or select a name directly in each field.">Select two different subjects above to see their differences. Search or select a name directly in each field.</p></section>');
}
