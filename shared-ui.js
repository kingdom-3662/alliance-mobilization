// Shared formatting, sort normalization and icon vocabulary.
// Independent of data, routing and DOM initialization.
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
 if(typeof uiLanguage==='function'&&uiLanguage()!=='en'){
  const format=new Intl.DateTimeFormat(uiLanguage(),{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
  const x=new Date(Date.UTC(a.year,a.month,a.day)),y=new Date(Date.UTC(b.year,b.month,b.day));
  return x.getTime()===y.getTime()?format.format(x):typeof format.formatRange==='function'?format.formatRange(x,y):format.format(x)+' – '+format.format(y);
 }
 if(a.year===b.year&&a.month===b.month)return a.day===b.day?label(a):a.day+'–'+b.day+' '+b.short+' '+b.year;
 return a.year===b.year?a.day+' '+a.short+' – '+label(b):label(a)+' – '+label(b);
}
function sortValue(text,type){
  const t=String(text ?? "").trim();
  if(type === "number") { const n=parseFloat(t.replace(/[^0-9.\-]/g,"")); return Number.isNaN(n) ? -Infinity : n; }
  return t.toLocaleLowerCase();
}

// Presentation-only assessment language. Keep calculation rules in analytics.js.
function assessmentWindowHelp(period){
 return period==='recent'
  ?uiText('Last 3 events means the alliance’s latest three recorded events, not a player’s last three participations. A rating requires at least two eligible results in that fixed window and at least three eligible results historically.')
  :uiText('All-time requires at least three eligible results. Participation is measured from the first eligible result through the latest alliance event.');
}
function assessmentInterpretationHelp(){
 return uiText('Overall is a normalized score from 0 to 100. Average requirement attainment is the mean of actual event attainment percentages and can exceed 100%. Classification is not determined by Overall alone; absolute expectations come first. Not rated means insufficient comparable evidence, not zero or poor performance.');
}
function signalInterpretationHelp(){
 return uiText('The signal is not a difference between two displayed Overall scores. Contribution changes are uncapped; points and attainment share one weight. Both dimensions have equal weight.');
}
function assessmentMetricDescription(axis,scope){
 if(axis.key!=='participation')return uiText(axis.description);
 if(scope==='signals')return uiText('Eligible results divided by recorded alliance events in each comparison window: the previous three alliance events and the latest event. Actual membership dates are unknown.');
 if(scope==='recent')return uiText('Eligible results divided by the alliance’s latest three recorded events, including missed events in that fixed window. Actual membership dates are unknown.');
 return uiText(axis.description);
}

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
 arrowLeft:'<path d="m12 19-7-7 7-7M5 12h14"/>',
 chevronDown:'<path d="m6 9 6 6 6-6"/>',
 chevronRight:'<path d="m9 6 6 6-6 6"/>',
 results:'<path d="M4 4h16v16H4zM4 9h16M9 9v11"/>',
 users:'<circle cx="9" cy="7" r="3"/><path d="M3 20v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v3"/>',
 history:'<path d="M3 12a9 9 0 1 0 3-7M3 4v6h6m3-4v6l4 2"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
 cross:'<path d="m6 6 12 12M18 6 6 18"/>',

 signal:'<path d="M2 12h4l3-7 5 14 3-7h5"/>',
 assessedPlayers:'<circle cx="9" cy="7" r="3"/><path d="M3 20v-3a6 6 0 0 1 12 0v3m1-8 2 2 4-4"/>',
 latestResult:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 bestRecord:'<circle cx="12" cy="8" r="5"/><path d="m8 12-2 9 6-3 6 3-2-9"/>',
 outcomeUp:'<path d="M12 19V5m-6 6 6-6 6 6"/>',
 outcomeDown:'<path d="M12 5v14m-6-6 6 6 6-6"/>',
 outcomeStable:'<path d="M5 9h14M5 15h14"/>',
 outcomeUnavailable:'<path d="M5 12h14"/>',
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

// Outcome symbols are shared across the signal matrix and summary KPIs; metric symbols remain independent.
function outcomeIconKey(direction){return ({up:'outcomeUp',down:'outcomeDown',stable:'outcomeStable',unavailable:'outcomeUnavailable'})[direction]||'outcomeUnavailable';}
function kpiValueIcon(key){return key?signalMetricIcon(key,'kpi-value-icon kpi-icon-'+key):'';}

// Compare at the displayed metric precision; never bridge an unavailable preceding observation.
function progressionOutcome(values,index,decimals=1,lowerIsBetter=false){
 if(index<1||!Number.isFinite(values[index])||!Number.isFinite(values[index-1]))return 'not-comparable';
 const delta=(Number(values[index].toFixed(decimals))-Number(values[index-1].toFixed(decimals)))*(lowerIsBetter?-1:1);
 return delta>0?'up':delta<0?'down':'stable';
}
function progressionOutcomeLabel(outcome){return uiText(({up:'Improved',down:'Declined',stable:'Unchanged at displayed precision','not-comparable':'No comparable preceding observation'})[outcome]||'Unavailable');}

// Use explicit authored metric labels, never infer language from a player name.
function uiMetricLines(metric){
 if(typeof uiLanguage!=='function'||uiLanguage()==='en')return metric.lines;
 const words=uiText(metric.label).split(/\s+/),split=Math.ceil(words.length/2);
 return words.length<2?[words[0],'']:[words.slice(0,split).join(' '),words.slice(split).join(' ')];
}

// Localize the existing analytical evidence contract at presentation time.
// This keeps the pure analytics digests and raw numerical records unchanged.
function uiMetricEvidence(evidence){
 if(uiLanguage()==='en')return evidence;
 const patterns=[
 [/^(\d+) of (\d+) eligible requirements met$/,'{met} of {total} eligible requirements met',['met','total']],
 [/^(\d+) of (\d+) events in selected window$/,'{played} of {total} events in selected window',['played','total']],
 [/^(\d+) of (\d+) events since first eligible result$/,'{played} of {total} events since first eligible result',['played','total']],
 [/^(\d+) of (\d+) assessed events$/,'{played} of {total} assessed events',['played','total']],
 [/^(\d+) of (\d+) valid started quests completed$/,'{completed} of {started} valid started quests completed',['completed','started']],
 [/^(\d+) inconsistent or incomplete records excluded$/,'{count} inconsistent or incomplete records excluded',['count']],
 [/^([\d,.]+) points \/ ([\d.]+|—) expected points$/,'{points} points / {expected} expected points',['points','expected']],
 [/^([\d.]+|—) pts\/quest \/ ([\d.]+|—) matched alliance pts\/quest$/,'{value} pts/quest / {expected} matched alliance pts/quest',['value','expected']],
 [/^([\d.]+|—)% mean attainment \/ ([\d.]+|—)% matched alliance mean$/,'{value}% mean attainment / {expected}% matched alliance mean',['value','expected']]
 ];
 return String(evidence||'').split(' · ').map(part=>{
  for(const [regex,key,fields] of patterns){const m=part.match(regex);if(m)return uiMessage(key,Object.fromEntries(fields.map((f,i)=>[f,m[i+1]==='—'?'—':uiNumber(Number(m[i+1].replace(/,/g,'')),{maximumFractionDigits:1})])));}
  return uiText(part);
 }).join(' · ');
}

// Canonical sortable table indicator; aria-sort selects the visible paths in CSS.
function tableSortIcon(){return '<svg class="sort-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path class="sort-up" d="M5 12V3M2 6l3-3 3 3"/><path class="sort-down" d="M11 4v9m-3-3 3 3 3-3"/><path class="sort-single-up" d="M8 13V3M4 7l4-4 4 4"/><path class="sort-single-down" d="M8 3v10m-4-4 4 4 4-4"/></svg>'}

// Shared header enhancement. Static markup remains usable without scripts.
function closeMobileMenu(){document.querySelector('.topbar')?.classList.remove('menu-open');document.getElementById('mobileMenuButton')?.setAttribute('aria-expanded','false')}
function initializeSharedNavigation(){
 const header=document.querySelector('.topbar'),button=document.getElementById('mobileMenuButton');
 if(!header||!button||header.dataset.navigationInitialized)return;
 header.dataset.navigationInitialized='true';
 const keys={dashboard:'dashboard',events:'calendar',players:'users',signals:'signal',compare:'compare'};
 header.querySelectorAll('.nav-btn').forEach(link=>{const key=keys[link.dataset.view];if(key)link.insertAdjacentHTML('afterbegin',signalMetricIcon(key))});
 header.querySelector('.search-wrap')?.insertAdjacentHTML('afterbegin',signalMetricIcon('search','search-icon'));
 button.addEventListener('click',()=>button.setAttribute('aria-expanded',String(header.classList.toggle('menu-open'))));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&header.classList.contains('menu-open')){closeMobileMenu();button.focus()}});
 document.addEventListener('click',e=>{if(header.classList.contains('menu-open')&&!header.contains(e.target))closeMobileMenu()});
}
// Preserve compact status mark geometry in both rows and their legend.
function requirementStatusIcon(below){return '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">'+(below?'<path d="m4 4 8 8m0-8-8 8"/>':'<path d="m3 8 3 3 7-7"/>')+'</svg>'}
