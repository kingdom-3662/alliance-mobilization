const { test, expect } = require('@playwright/test');
const { semanticColor, expectSemanticColor } = require('./semantic-colors.cjs');
const axe = require('axe-core');
const fs = require('node:fs/promises');
const path = require('node:path');

// Independent fixture lookup from the published registry, not the application URL helper.
async function publicAssessmentId(page,id){
 return page.evaluate(id=>window.ALLIANCE_DATA.assessmentRegistry?.assessments.find(a=>a.profileId===String(id))?.id||String(id),id);
}

const { installContrastTools } = require('./contrast-tools.cjs');

// Capture neutral overviews only after interaction assertions have completed.
async function captureLightOverview(page,file){
 await page.evaluate(async()=>{
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
  window.scrollTo({top:0,left:0,behavior:'instant'});
  await document.fonts.ready;
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 });
 expect(await page.evaluate(()=>window.scrollY)).toBeLessThanOrEqual(1);
 expect(await page.evaluate(()=>document.activeElement===document.body||document.activeElement===document.documentElement)).toBe(true);
 await page.screenshot({path:file,fullPage:true,animations:'disabled'});
}
// Independently check the opaque label background that axe cannot resolve
// through the Dashboard mini-chart pseudo-elements.
async function checkDashboardMiniContrast(page){
 const labels=page.locator('.dashboard-mini-value');
 if(!await labels.count())return;
 const evidence=await labels.evaluateAll(nodes=>{
  const {rgba,luminance:luminance}=window.__qaContrastTools();
  return nodes.map(el=>{const s=getComputedStyle(el),fg=rgba(s.color),bg=rgba(s.backgroundColor),a=luminance(fg),b=luminance(bg);return {text:el.textContent,foreground:s.color,background:s.backgroundColor,opaque:fg[3]===255&&bg[3]===255,ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};});
 });
 for(const entry of evidence){
  expect(entry.opaque,'Mini-chart value uses opaque foreground/background').toBe(true);
  expect(entry.ratio,entry.text+' mini-chart value contrast').toBeGreaterThanOrEqual(4.5);
 }
 console.log('Dashboard mini-chart computed contrast: '+JSON.stringify(evidence));
}
// SVG text is often inconclusive in axe. Check the actual computed fill
// against the nearest opaque ancestor surface; retain axe's independent findings.
async function checkSvgTextContrast(page,route){
 const selector='svg :is(.unified-chart-x,.unified-chart-y,.metric-axis-tick,.metric-axis-event,.profile-dna-label,.profile-dna-value,.compare-radar-value)';
 const evidence=await page.locator(selector).evaluateAll(nodes=>{
  const {rgba,luminance:luminance}=window.__qaContrastTools();
  return nodes.filter(el=>el.getBoundingClientRect().width>0&&getComputedStyle(el).visibility==='visible'&&el.textContent.trim()).map(el=>{
   const style=getComputedStyle(el),fg=rgba(style.fill);
   let surface=el.closest('svg'),background=null,reason=null;
   for(let p=surface;p;p=p.parentElement){
    const s=getComputedStyle(p),bg=rgba(s.backgroundColor);
    if(s.backgroundImage!=='none'||Number(s.opacity)!==1){reason='complex surface';break;}
    if(bg[3]===255){background=s.backgroundColor;break;}
    if(bg[3]!==0){reason='translucent surface';break;}
   }
   const opaque=fg[3]===255&&Number(style.fillOpacity)===1&&Number(style.opacity)===1;
   const a=luminance(fg),b=background?luminance(rgba(background)):null;
   return {text:el.textContent.trim(),role:el.getAttribute('class'),fill:style.fill,background,opaque,reason,ratio:b===null?null:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
  });
 });
 if(['events','player-profile','compare-players'].includes(route))expect(evidence.length,route+' visible SVG text coverage').toBeGreaterThan(0);
 for(const entry of evidence){
  expect(entry.background,route+' '+entry.role+' opaque surface: '+entry.reason).not.toBeNull();
  expect(entry.opaque,route+' '+entry.role+' opaque fill').toBe(true);
  expect(entry.ratio,route+' '+entry.text+' SVG text contrast').toBeGreaterThanOrEqual(4.5);
 }
 const pairs=[...new Map(evidence.map(e=>[e.role+'|'+e.fill+'|'+e.background,e])).values()].map(({text,...e})=>e);
 console.log('SVG text computed contrast '+route+': '+JSON.stringify(pairs));
}
// Essential marks use the non-text contrast threshold against their chart surface.
async function checkSvgMarkContrast(page,route){
 const selector='svg :is(.profile-dna-shape,.profile-dna-segment,.compare-radar-shape,.compare-radar-line,.compare-radar-dot,.compare-distribution-bar,.compare-distribution-zero,.chart-marker-dot,.compare-grouped-distribution text)';
 const evidence=await page.locator(selector).evaluateAll(nodes=>{
  const {rgba,luminance:luminance}=window.__qaContrastTools();
  return nodes.filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility==='visible').map(el=>{
   const style=getComputedStyle(el),isText=el.matches('text'),stroke=el.matches('.profile-dna-shape,.profile-dna-segment,.compare-radar-shape,.compare-radar-line,.compare-radar-dot.b,.compare-radar-dot.c,.compare-distribution-zero'),paint=stroke?style.stroke:style.fill;
   let background=null;
   for(let p=el.closest('svg');p;p=p.parentElement){
    const s=getComputedStyle(p),bg=rgba(s.backgroundColor);
    if(s.backgroundImage!=='none'||Number(s.opacity)!==1)break;
    if(bg[3]===255){background=s.backgroundColor;break;}
    if(bg[3]!==0)break;
   }
   const fg=rgba(paint),opaque=paint!=='none'&&fg[3]===255&&Number(stroke?style.strokeOpacity:style.fillOpacity)===1&&Number(style.opacity)===1;
   const a=luminance(fg),b=background?luminance(rgba(background)):null;
   return {role:el.getAttribute('class')||'distribution text',paint,background,opaque,minimum:isText?4.5:3,ratio:b===null?null:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
  });
 });
 if(['player-profile','compare-players','compare-events-expanded'].includes(route))expect(evidence.length,route+' visible graphical coverage').toBeGreaterThan(0);
 const pairs=[...new Map(evidence.map(e=>[JSON.stringify(e),e])).values()];
 for(const entry of pairs){
  expect(entry.background,route+' '+entry.role+' opaque surface').not.toBeNull();
  expect(entry.opaque,route+' '+entry.role+' opaque paint').toBe(true);
  expect(entry.ratio,route+' '+entry.role+' contrast').toBeGreaterThanOrEqual(entry.minimum);
 }
 console.log('SVG mark computed contrast '+route+': '+JSON.stringify(pairs));
}
// Collapsed route scans cannot exercise content hidden by native details.
// Keep the original route observations and add separately labelled expanded states.
async function scanExpandedDisclosures(page,name,theme,testInfo,summarize,findings,persist){
 const selectors=name==='event-detail'?[
  ['.event-detail-diagnostics','#eventDetailDistribution'],
  ['.event-intelligence-quality','.event-intelligence-metrics']
 ]:name==='compare-events'?[['.compare-quality-details','.compare-quality-content']]:[];
 if(!selectors.length)return;
 const opened=[];
 for(const [selector,content] of selectors){
  const details=page.locator(selector),summary=details.locator('summary');
  await expect(details).not.toHaveAttribute('open','');
  await expect(details.locator(content)).toBeHidden();
  await summary.press('Enter');
  await expect(details).toHaveAttribute('open','');
  await expect(details.locator(content)).toBeVisible();
  opened.push({details,summary,content});
 }
 const route=name+'-expanded';
 const screenshots=path.join('screenshots',testInfo.project.name,theme==='light'?'light':'dark');
 await fs.mkdir(screenshots,{recursive:true});
 // Neutralize keyboard focus and scroll before collecting the resting expanded state.
 await captureLightOverview(page,path.join(screenshots,route+'-accessibility.png'));
 expect.soft(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth),route+' document reflow').toBeLessThanOrEqual(2);
 const result=await page.evaluate(async()=>window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']}}));
 logAxeEvidence(result,testInfo.project.name,theme,route);
 findings.push({route,passes:result.passes.length,violations:summarize(result.violations),incomplete:summarize(result.incomplete)});
 await persist();
 expect(result.passes.length,route+' applicable axe checks').toBeGreaterThan(0);
 expect.soft(result.violations.map(r=>({id:r.id,nodes:r.nodes.map(n=>n.target)})),route+' '+theme+' confirmed axe violations').toEqual([]);
 expect.soft(result.incomplete.filter(r=>r.id==='aria-prohibited-attr').map(r=>r.nodes.map(n=>n.target)),route+' '+theme+' unresolved prohibited ARIA').toEqual([]);
 for(const {details,summary,content} of opened.reverse()){
  await summary.press('Enter');
  await expect(details).not.toHaveAttribute('open','');
  await expect(details.locator(content)).toBeHidden();
  await expect(summary).toBeFocused();
 }
 await page.evaluate(async()=>{if(document.activeElement instanceof HTMLElement)document.activeElement.blur();window.scrollTo({top:0,left:0,behavior:'instant'});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
}
async function checkExpandedDistributionContrast(page){
 const details=page.locator('.compare-quality-details');
 await expect(details).toBeVisible();
 const wasOpen=await details.evaluate(el=>el.open);
 if(!wasOpen)await details.locator('summary').click();
 await expect(details.locator('.compare-grouped-distribution')).toBeVisible();
 await checkSvgMarkContrast(page,'compare-events-expanded');
 if(!wasOpen)await details.locator('summary').click();
}
// Exercise native keyboard scrolling in the explicit Full table view at a narrow viewport.
async function checkKeyboardTableScroll(page){
 const region=page.locator('[data-mobile-listing="directory"]');
 await expect(region).toBeVisible();
 const full=page.locator('[data-mobile-toggle="directory"][data-listing-mode="full"]');
 await full.click();
 await expect(region).toHaveAttribute('data-mobile-mode','full');
 await expect(region).toHaveAttribute('tabindex','0');
 await expect(region).toHaveAttribute('role','region');
 await expect(region).toHaveAttribute('aria-label',/\S/);
 await page.keyboard.press('Tab');
 await region.focus();
 await expect(region).toBeFocused();
 await expect(region).toHaveCSS('outline-style','solid');
 await region.evaluate(el=>el.scrollLeft=0);
 const max=await region.evaluate(el=>el.scrollWidth-el.clientWidth);
 expect(max,'Full player table has horizontal overflow at 320px').toBeGreaterThan(2);
 // Native arrow scrolling can be animated even with reduced motion enabled.
 // Observe a settled position before reversing direction; do not assume equal
 // displacement for opposite native key presses across engines.
 const settledScroll=async()=>region.evaluate(el=>new Promise(resolve=>{
  let previous=el.scrollLeft,lastChange=performance.now(),started=lastChange;
  const sample=now=>{
   const current=el.scrollLeft;
   if(Math.abs(current-previous)>.1){previous=current;lastChange=now;}
   if(now-lastChange>=150||now-started>=2000)resolve(current);
   else requestAnimationFrame(sample);
  };
  requestAnimationFrame(sample);
 }));
 await region.press('ArrowRight');
 await expect.poll(()=>region.evaluate(el=>el.scrollLeft)).toBeGreaterThan(0);
 const right=await settledScroll();
 await region.press('ArrowLeft');
 await expect.poll(()=>region.evaluate(el=>el.scrollLeft)).toBeLessThan(right);
 // Continue native keyboard scrolling to the starting edge if the browser
 // uses asymmetric key increments; retain the original one-pixel tolerance.
 for(let i=0;i<5;i++){
  if(await settledScroll()<=1)break;
  await region.press('ArrowLeft');
 }
 await expect.poll(()=>region.evaluate(el=>el.scrollLeft)).toBeLessThanOrEqual(1);
 await expect(region).toBeFocused();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
 await page.locator('[data-mobile-toggle="directory"][data-listing-mode="compact"]').click();
 await expect(region).toHaveAttribute('data-mobile-mode','compact');
}
// Check text runs, not merely the header cell's inherited color: nested
// category headings and sortable controls can have different foregrounds.
async function checkHeaderNavigationContrast(page,route){
 const evidence=await page.locator('#app thead th,#app .in-page-nav-action').evaluateAll(nodes=>{
  const {rgba,luminance:luminance}=window.__qaContrastTools();
  const out=[];
  for(const root of nodes){
   if(root.closest('thead')&&root.closest('thead').getBoundingClientRect().width<=1)continue;
   for(const el of [root,...root.querySelectorAll('button,span,strong,small,a')]){
    // Sort glyphs are non-text indicators; retain the button's visible label check.
    // Their graphical contrast and aria-sort state are verified separately.
    if(el.closest('[aria-hidden="true"]'))continue;
    const s=getComputedStyle(el),rect=el.getBoundingClientRect();
    const label=[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim();
    if(!label||rect.width<=1||rect.height<=1||s.visibility!=='visible'||s.display==='none')continue;
    let background=null;
    for(let p=el;p;p=p.parentElement){
     const surface=getComputedStyle(p),bg=rgba(surface.backgroundColor);
     if(surface.backgroundImage!=='none'||Number(surface.opacity)!==1)break;
     if(bg[3]===255){background=surface.backgroundColor;break;}
     if(bg[3]!==0)break;
    }
    const fg=rgba(s.color),a=luminance(fg),b=background?luminance(rgba(background)):null;
    out.push({role:root.matches('th')?'table header':root.hasAttribute('aria-current')?'active navigation':'navigation',label,foreground:s.color,background,opaque:fg[3]===255&&Number(s.opacity)===1,ratio:b===null?null:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)});
   }
  }
  return out;
 });
 if(['dashboard','events','players'].includes(route))expect(evidence.length,route+' visible header/navigation coverage').toBeGreaterThan(0);
 for(const entry of evidence){
  expect(entry.background,route+' '+entry.label+' opaque surface').not.toBeNull();
  expect(entry.opaque,route+' '+entry.label+' opaque foreground').toBe(true);
  expect(entry.ratio,route+' '+entry.label+' '+entry.role+' contrast').toBeGreaterThanOrEqual(4.5);
 }
 const pairs=[...new Map(evidence.map(({label,...e})=>[JSON.stringify(e),e])).values()];
 console.log('Header/navigation computed contrast '+route+': '+JSON.stringify(pairs));
}
// Sort direction is conveyed by aria-sort and an independent visual glyph.
async function checkSortIndicatorContrast(page,route){
 const evidence=await page.locator('#app thead .sort-icon,#app thead .signal-aggregate-sort span[aria-hidden="true"]').evaluateAll(nodes=>{
  const {rgba,luminance:lum}=window.__qaContrastTools();
  return nodes.filter(el=>el.getBoundingClientRect().width>0&&el.getBoundingClientRect().height>0&&getComputedStyle(el).visibility==='visible'&&el.closest('thead').getBoundingClientRect().width>1).map(el=>{
   const style=getComputedStyle(el),pseudo=getComputedStyle(el,'::after'),paint=pseudo.content!=='none'&&pseudo.content!=='normal'?pseudo:style,fg=rgba(paint.color);
   let background=null,opacity=Number(style.opacity)*(paint===style?1:Number(paint.opacity));
   for(let p=el.parentElement;p;p=p.parentElement){
    const s=getComputedStyle(p),bg=rgba(s.backgroundColor);
    if(s.backgroundImage!=='none'||Number(s.opacity)!==1)break;
    if(bg[3]===255){background=s.backgroundColor;break;}
    if(bg[3]!==0)break;
   }
   const bg=background?rgba(background):null,alpha=opacity*fg[3]/255;
   const composite=bg?fg.slice(0,3).map((v,i)=>v*alpha+bg[i]*(1-alpha)):null;
   const a=composite?lum(composite):null,b=bg?lum(bg):null;
   return {state:el.closest('th').getAttribute('aria-sort'),foreground:paint.color,background,opacity,ratio:bg?(Math.max(a,b)+.05)/(Math.min(a,b)+.05):null};
  });
 });
 for(const entry of evidence){
  expect(entry.background,route+' sort indicator surface').not.toBeNull();
  expect(['ascending','descending','none']).toContain(entry.state);
  expect(entry.ratio,route+' sort indicator '+entry.state+' graphical contrast').toBeGreaterThanOrEqual(3);
 }
 console.log('Sort indicator computed contrast '+route+': '+JSON.stringify([...new Map(evidence.map(e=>[JSON.stringify(e),e])).values()]));
}
// Tab through the real section navigation sequence in both directions.
async function checkSectionKeyboardReveal(page){
 const nav=page.locator('#app > .in-page-navigation'),items=nav.locator('.in-page-nav-items'),buttons=nav.locator('.in-page-nav-action');
 await expect(nav).toBeVisible();
 const count=await buttons.count();
 expect(count).toBeGreaterThan(1);
 const max=await items.evaluate(el=>el.scrollWidth-el.clientWidth);
 expect(max,'Events section navigation overflows at 320 CSS px').toBeGreaterThan(2);
 await items.evaluate(el=>el.scrollLeft=0);
 await page.keyboard.press('Tab');
 await buttons.first().focus();
 const hash=await page.evaluate(()=>location.hash);
 const check=async i=>{
  const button=buttons.nth(i);
  await expect(button).toBeFocused();
  await expect(button).toHaveCSS('outline-style','solid');
  await expect.poll(()=>button.evaluate(el=>{
   const r=el.getBoundingClientRect(),p=el.closest('.in-page-nav-items').getBoundingClientRect();
   return Math.max(p.left-r.left,r.right-p.right,0);
  }), 'Focused section navigation label is fully revealed').toBeLessThanOrEqual(2);
 };
 for(let i=0;i<count;i++){
  if(i)await page.keyboard.press('Tab');
  await check(i);
 }
 expect(await items.evaluate(el=>el.scrollLeft)).toBeGreaterThan(0);
 for(let i=count-2;i>=0;i--){
  await page.keyboard.press('Shift+Tab');
  await check(i);
 }
 expect(await items.evaluate(el=>el.scrollLeft)).toBeLessThanOrEqual(2);
 expect(await page.evaluate(()=>location.hash)).toBe(hash);
 await expect(nav.locator('[aria-current="location"]')).toHaveCount(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
}
// A sticky identity column must not hide a focused sortable heading.
async function checkStickyTableFocus(page){
 const region=page.locator('[data-mobile-listing="profile"]');
 await expect(region).toBeVisible();
 await page.locator('[data-mobile-toggle="profile"][data-listing-mode="full"]').click();
 await expect(region).toHaveAttribute('data-mobile-mode','full');
 const headers=region.locator('thead th.sortable button');
 expect(await headers.count()).toBeGreaterThan(2);
 await region.evaluate(el=>el.scrollLeft=0);
 await page.keyboard.press('Tab');
 await headers.first().focus();
 const count=await headers.count();
 const check=async i=>{
  const button=headers.nth(i);
  await expect(button).toBeFocused();
  await expect(button).toHaveCSS('outline-style','solid');
  await expect.poll(()=>button.evaluate(el=>{
   const region=el.closest('[data-mobile-listing]'),r=el.getBoundingClientRect();
   const box=region.getBoundingClientRect(),left=box.left+region.clientLeft,right=left+region.clientWidth;
   const cell=el.closest('th'),sticky=cell.parentElement.querySelector('th:first-child');
   const stickyRight=getComputedStyle(sticky).position==='sticky'&&cell!==sticky?sticky.getBoundingClientRect().right:left;
   const availableLeft=Math.max(left,stickyRight);
   return Math.max(0,Math.min(r.width,right-availableLeft)-Math.max(0,Math.min(r.right,right)-Math.max(r.left,availableLeft)));
  }), 'Focused heading '+i+' is revealed outside the sticky identity column').toBeLessThanOrEqual(2);
 };
 for(let i=0;i<count;i++){if(i)await page.keyboard.press('Tab');await check(i);}
 for(let i=count-2;i>=0;i--){await page.keyboard.press('Shift+Tab');await check(i);}
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
 await page.locator('[data-mobile-toggle="profile"][data-listing-mode="compact"]').click();
 await expect(region).toHaveAttribute('data-mobile-mode','compact');
}
// Preserve inconclusive findings in the existing artifacts and expose compact,
// reproducible evidence in CI logs without treating incomplete checks as passes.
function logAxeEvidence(result,project,theme,route){
 const incomplete=result.incomplete.map(rule=>({
  id:rule.id,
  nodes:rule.nodes.length,
  reasons:Object.entries(rule.nodes.reduce((counts,node)=>{
   const checks=[...(node.any||[]),...(node.all||[]),...(node.none||[])];
   const reasons=[...new Set(checks.filter(c=>c.result===undefined||c.result===null).map(c=>c.data?.messageKey||c.id))];
   for(const reason of reasons.length?reasons:['unclassified'])counts[reason]=(counts[reason]||0)+1;
   return counts;
  },{})).sort(([a],[b])=>a.localeCompare(b))
 }));
 console.log('AXE_EVIDENCE '+JSON.stringify({project,theme,route,passes:result.passes.length,violations:result.violations.length,incomplete}));
}
// Score-card text can be inconclusive in axe because of decorative dividers.
async function checkScoreCardContrast(page,route){
 const selector='.profile-score-strip .performance-score-value small,.compare-player-summary .compare-player-overall small,.compare-series-toggle span:not([aria-hidden]),.compare-event-subject .compare-subject-label,.compare-event-subject .kpi-label,.compare-event-subject .compare-summary-value,.compare-event-point-delta,.compare-event-identity h3 a,.compare-event-identity>.muted,.compare-event-subject [data-compare-placement],.compare-event-subject [data-compare-rank-delta],.compare-event-subject .compare-reference-label';
 const evidence=await page.locator(selector).evaluateAll(nodes=>{
  const {rgba,luminance:lum}=window.__qaContrastTools();
  return nodes.filter(el=>el.getBoundingClientRect().width>0&&el.getBoundingClientRect().height>0&&getComputedStyle(el).visibility==='visible'&&el.textContent.trim()).map(el=>{
   const style=getComputedStyle(el),fg=rgba(style.color);
   let background=null;
   for(let p=el;p;p=p.parentElement){
    const s=getComputedStyle(p),bg=rgba(s.backgroundColor);
    if(s.backgroundImage!=='none'||Number(s.opacity)!==1)break;
    if(bg[3]===255){background=s.backgroundColor;break;}
    if(bg[3]!==0)break;
   }
   const a=lum(fg),b=background?lum(rgba(background)):null;
   return {role:el.hasAttribute('data-compare-placement')?'event placement':el.hasAttribute('data-compare-rank-delta')?'event placement difference '+el.className:el.className||el.tagName.toLowerCase(),text:el.textContent.trim(),foreground:style.color,background,opaque:fg[3]===255&&Number(style.opacity)===1,ratio:b===null?null:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
  });
 });
 if(['player-profile','compare-events','compare-players'].includes(route))expect(evidence.length,route+' score-card coverage').toBeGreaterThan(0);
 if(route.startsWith('compare-events')){
  const subjects=await page.locator('.compare-event-subject').count();
  expect(subjects).toBeGreaterThanOrEqual(2);
  expect(evidence.filter(e=>e.role==='event placement')).toHaveLength(subjects);
  expect(evidence.filter(e=>e.role.startsWith('event placement difference '))).toHaveLength(subjects-1);
 }
 for(const entry of evidence){
  expect(entry.background,route+' '+entry.role+' '+entry.text+' surface').not.toBeNull();
  expect(entry.opaque,route+' '+entry.role+' opaque foreground').toBe(true);
  expect(entry.ratio,route+' '+entry.role+' '+entry.text+' text contrast').toBeGreaterThanOrEqual(4.5);
 }
 console.log('Score card computed contrast '+route+': '+JSON.stringify([...new Map(evidence.map(({text,...e})=>[JSON.stringify(e),e])).values()]));
}
async function fixtures(page){
 await page.addInitScript(installContrastTools);
 await page.goto('/');
 return page.evaluate(()=>{
  const d=window.ALLIANCE_DATA;
  return {events:d.events.slice(-3).reverse().map(e=>({id:String(e.id),name:e.name})),
   players:d.players.filter(p=>p.events?.length>=3).slice(0,3).map(p=>({id:String(p.id),name:p.currentName})),hasSignals:d.events.length>=4};
 });
}
function comparison(mode,subjects){
 const params=new URLSearchParams({mode,a:subjects[0].id,b:subjects[1].id});
 if(subjects[2])params.set('c',subjects[2].id);
 return '#compare?'+params;
}
function routes(data){
 const e=data.events[0],p=data.players[0];
 return [
  ['dashboard','#dashboard','Alliance Mobilization'],
  ['events','#events','Events'],
  ['event-detail','#event/'+encodeURIComponent(e.id),e.name],
  ['players','#players','Players'],
  ['player-profile','#player/'+encodeURIComponent(p.id),p.name],
  ['signals','#signals','Signals'],
  ['compare','#compare','Compare players'],
  ['compare-events',comparison('events',data.events),'Compare events'],
  ['compare-players',comparison('players',data.players),'Compare players']
 ];
}
async function checkDisclosureAlignment(page,route){
 const compact=page.locator('.profile-name-history .disclosure-row');
 if(route==='player-profile'&&await compact.count()){
  const gap=await compact.evaluate(el=>el.querySelector('.disclosure-chevron').getBoundingClientRect().left-el.querySelector('.disclosure-copy').getBoundingClientRect().right);
  expect(gap).toBeGreaterThanOrEqual(10);expect(gap).toBeLessThanOrEqual(14);
  await expect(compact).toHaveClass(/disclosure-compact/);
 }
 for(const summary of await page.locator('.card > .disclosure-row').all()){
  const gap=await summary.evaluate(el=>{const icon=el.querySelector('.disclosure-chevron');const previous=icon.style.transform,transition=icon.style.transition;icon.style.transition='none';icon.style.transform='none';const gap=el.getBoundingClientRect().right-icon.getBoundingClientRect().right;icon.style.transform=previous;icon.getBoundingClientRect();icon.style.transition=transition;return gap;});
  expect(Math.round(Math.abs(gap)*100)/100).toBeLessThanOrEqual(3);
 }
}
async function checkVisualizationStates(page,route){
 if(route==='player-profile'||route==='compare-players'){
  const groups=page.locator(route==='player-profile'?'.profile-dna-target':'.compare-radar-target');
  if(await groups.count()) {
   await expect(groups).toHaveCount(6);
   for(const g of await groups.all()){
    const geometry=await g.evaluate(el=>{
     const label=el.querySelector('.profile-dna-label'),spans=[...label.querySelectorAll('tspan')],icon=el.querySelector('.profile-dna-icon');
     const transform=icon.transform.baseVal.consolidate().matrix;
     return {lines:spans.slice(0,2).map(s=>s.textContent),x:[...spans].map(s=>Number(s.getAttribute('x'))),center:Number(label.getAttribute('x')),iconCenter:transform.e+12*transform.a,iconBottom:transform.f+24*transform.d,labelY:Number(label.getAttribute('y'))};
    });
    expect(geometry.lines.every(line=>line.trim()&&!/\s/.test(line.trim()))).toBe(true);
    expect(geometry.x.every(x=>x===geometry.center)).toBe(true);
    expect(Math.abs(geometry.iconCenter-geometry.center)).toBeLessThan(.1);
    expect(geometry.iconBottom).toBeLessThan(geometry.labelY-5);
    if(route==='compare-players'){
     const layout=await g.evaluate(el=>{
      const svg=el.ownerSVGElement,view=svg.viewBox.baseVal;
      const label=el.querySelector('.profile-dna-label').getBBox();
      const grid=svg.querySelector('.profile-dna-grid:last-of-type')||[...svg.querySelectorAll('.profile-dna-grid')].at(-1);
      const plot=grid.getBBox();
      const rows=[...el.querySelectorAll('.compare-radar-values > .compare-radar-value-row')].map(e=>{const b=e.getBBox(),m=e.transform.baseVal.consolidate().matrix;return {x:b.x+m.e,y:b.y+m.f,right:b.x+b.width+m.e,bottom:b.y+b.height+m.f,text:e.querySelector('[data-compare-value-side]').textContent}});
      return {rows,plot:{x:plot.x,y:plot.y,right:plot.x+plot.width,bottom:plot.y+plot.height},width:view.width,height:view.height,labelBottom:label.y+label.height};
     });
     expect(layout.plot.bottom-layout.plot.y).toBeCloseTo(200,1);
     expect(layout.rows.length).toBeGreaterThanOrEqual(2);
     expect(layout.rows.length).toBeLessThanOrEqual(3);
     for(const [i,row] of layout.rows.entries()){
      expect(row.text).toMatch(/^(\d+\.\d%|—)$/);
      expect(row.x).toBeGreaterThanOrEqual(0);
      expect(row.right).toBeLessThanOrEqual(layout.width);
      expect(row.bottom).toBeLessThanOrEqual(layout.height);
      expect(row.y).toBeGreaterThanOrEqual((i?layout.rows[i-1].bottom:layout.labelBottom)-1);
      const p=layout.plot;
      expect(row.right<=p.x||row.x>=p.right||row.bottom<=p.y||row.y>=p.bottom).toBe(true);
     }
    }
   }
  }
 }
 const selector={events:'.unified-line-chart .chart-tooltip-target:has(.chart-marker-hit)', 'player-profile':'.profile-dna-target:has(.chart-marker-hit)', 'compare-players':'.compare-radar-target', 'compare-events':'.compare-distribution-target'}[route];
 if(!selector)return;
 const target=page.locator(selector).first();
 if(!await target.count()||!await target.isVisible())return;
 const scroll=await page.evaluate(()=>({x:window.scrollX,y:window.scrollY}));
 await expect(target).toHaveAttribute('aria-label',/\S/);
 await page.keyboard.press('Tab');await target.focus();
 await expect.poll(()=>target.evaluate(el=>el.matches(':focus-visible'))).toBe(true);
 const ring=target.locator('.chart-marker-hit,.compare-distribution-hit').first();
 if(await ring.count()){
  await expectSemanticColor(ring,'stroke','--ui-focus');
  await expect(ring).toHaveCSS('stroke-opacity','1');
  await expect(ring).toHaveCSS('stroke-width','2px');
 }
 if(route==='player-profile'||route==='compare-players')await expect(target.locator('.profile-dna-label')).toHaveCSS('text-decoration-line','underline');
 if(route==='compare-events'){
  const all=page.locator('.compare-distribution-target');
  await expect(page.locator('.compare-distribution-hit')).toHaveCount(await all.count());
  for(const zero of await page.locator('.compare-distribution-zero.b,.compare-distribution-zero.c').all()){
   const side=await zero.evaluate(el=>el.classList.contains('b')?'b':'c');
   await expectSemanticColor(zero,'stroke','--compare-'+side+'-mark');
  }
 }
 await page.keyboard.press('Escape');
 await target.evaluate(el=>el.blur());
 await page.mouse.move(0,0);
 // Restore the entry viewport before the resting-state axe scan; focus behavior is checked above.
 await page.evaluate(async ({x,y})=>{window.scrollTo({left:x,top:y,behavior:'instant'});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));},scroll);
}
async function checkInteractionStates(page,route){
 const selector={players:'.classification-filter-row',signals:'.attention-group',events:'.event-integrated-metric'}[route];
 if(!selector)return;
 const controls=page.locator(selector);
 if(!await controls.count())return;
 // Check real controls without changing filters, scope or route.
 const snapshot=async locator=>locator.evaluate(el=>{
  const s=getComputedStyle(el),probe=document.createElement('span');
  probe.style.cssText='position:fixed;visibility:hidden;pointer-events:none';
  el.append(probe);
  const color=token=>{probe.style.color='var('+token+')';return getComputedStyle(probe).color;};
  const result={background:s.backgroundColor,border:s.borderTopColor,outline:s.outlineColor,outlineWidth:s.outlineWidth,outlineStyle:s.outlineStyle,focus:color('--ui-focus'),hover:color('--control-hover-surface'),pressed:color('--control-pressed-surface'),stateBorder:color('--control-state-border'),hoverBorder:color('--hover-border')};
  probe.remove();return result;
 });
 const selected=controls.and(page.locator('[aria-pressed="true"]')).first();
 if(await selected.count()){
  const state=await snapshot(selected);
  expect(state.background).toBe(state.pressed);expect(state.border).toBe(state.stateBorder);
 }
 const unselected=controls.and(page.locator('[aria-pressed="false"]')).first();
 if(await unselected.count()){
  // Force keyboard modality before focusing the actual control.
  await page.keyboard.press('Tab');await unselected.focus();
  const state=await snapshot(unselected);
  expect(state.outlineStyle).toBe('solid');expect(state.outlineWidth).toBe('2px');expect(state.outline).toBe(state.focus);
  if(await page.evaluate(()=>matchMedia('(hover: hover)').matches)){
   await unselected.hover();
   await expect.poll(async()=>{const s=await snapshot(unselected);return [s.background,s.border];}).toEqual([state.hover,state.hoverBorder]);
   if(await selected.count()){
    await selected.hover();
    await expect.poll(async()=>{const s=await snapshot(selected);return [s.background,s.border];}).toEqual([state.pressed,state.stateBorder]);
   }
  }
  await unselected.evaluate(el=>el.blur());
  await page.mouse.move(0,0);
 }
 for(const button of await page.locator('.listing-footer .pagination button:disabled,.listing-reset:disabled,.distribution-footer button:disabled').all()){
  if(!await button.isVisible())continue;
  await expect(button).toHaveCSS('opacity','1');
  await expectSemanticColor(button,'color','--ui-secondary');
 }
}
// Axe can report overlap on rowspan header cells even when their text is
// unobstructed. Probe the actual rendered text positions and topmost hit
// targets at the relevant scroll endpoints, without changing the table.
async function checkSignalHeaderVisibility(page){
 const region=page.locator('[data-mobile-listing="signals"]');
 if(!await region.count())return;
 const full=page.locator('[data-mobile-toggle="signals"][data-listing-mode="full"]');
 const compact=page.locator('[data-mobile-toggle="signals"][data-listing-mode="compact"]');
 const previous=await region.getAttribute('data-mobile-mode');
 const position=await region.evaluate(el=>({x:el.scrollLeft,y:window.scrollY}));
 if(await full.isVisible()&&previous!=='full')await full.click();
 const measure=async end=>region.evaluate(async(el,end)=>{
  const table=el.querySelector('#signalTable'),thead=table.tHead;
  el.scrollLeft=end?el.scrollWidth:0;
  window.scrollTo({top:window.scrollY+thead.getBoundingClientRect().top-(window.innerHeight-thead.getBoundingClientRect().height)/2,behavior:'instant'});
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const bounds=el.getBoundingClientRect();
  const sticky=thead.querySelector('th:first-child'),last=thead.querySelector('.signal-group-head th:last-child');
  const headers=[sticky,last].map(th=>{
   const range=document.createRange();range.selectNodeContents(th);
   const rects=[...range.getClientRects()].filter(r=>r.width>0&&r.height>0);
   const left=Math.max(0,bounds.left),right=Math.min(innerWidth,bounds.right);
   const points=rects.flatMap(r=>[.2,.5,.8].map(f=>({x:r.left+r.width*f,y:(r.top+r.bottom)/2})));
   return {label:th.textContent,visible:points.length>0&&points.every(p=>p.x>=left&&p.x<right&&p.y>=0&&p.y<innerHeight),hits:points.map(p=>{const hit=document.elementFromPoint(p.x,p.y);return !!hit&&th.contains(hit)})};
  });
  return {headers,scroll:el.scrollLeft,max:el.scrollWidth-el.clientWidth};
 },end);
 const start=await measure(false),end=await measure(true);
 expect(start.headers[0].label).toBe('Player');
 expect(end.headers[1].label).toBe('Exceptions');
 // At the configured viewports (390px and wider) each endpoint's relevant
 // header text fits; ordinary off-screen columns are not required to hit.
 for(const header of [start.headers[0],end.headers[1]]){
  expect(header.visible,header.label+' endpoint visibility').toBe(true);
  expect(header.hits.every(Boolean),header.label+' text unobstructed').toBe(true);
 }
 if(start.max<=2){
  expect(start.headers[1].visible).toBe(true);
  expect(start.headers[1].hits.every(Boolean)).toBe(true);
 }
 console.log('Signal rowspan header hit-test '+JSON.stringify({theme:await page.locator('html').getAttribute('data-theme'),start,end}));
 if(previous==='compact'&&await compact.isVisible())await compact.click();
 await region.evaluate(async(el,position)=>{el.scrollLeft=position.x;window.scrollTo({top:position.y,behavior:'instant'});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))},position);
}
async function checkSharedHierarchy(page,route){
 if(route==='signals'){
  const headers=page.locator('#signalTable .signal-metric-heading');
  if(await headers.count()){
   await expect(headers).toHaveCount(6);
   const names=['Requirement met','Event participation','Quest completion','Points contribution','Quest efficiency','Requirement attainment'];
   for(const [i,heading] of (await headers.all()).entries()){
    const token='--ui-primary';
    await expect(heading.locator('.signal-metric-name')).toHaveText(names[i]);
    await expect(heading.locator('.signal-metric-name>span')).toHaveCount(2);
    await expectSemanticColor(heading,'color',token);
    await expectSemanticColor(heading.locator('.signal-metric-icon'),'color',token);
    const geometry=await heading.evaluate(el=>{
     const icon=el.querySelector('svg').getBoundingClientRect(),lines=[...el.querySelectorAll('.signal-metric-name>span')].map(n=>n.getBoundingClientRect()),cell=el.closest('th').getBoundingClientRect();
     return {visible:cell.width>0,stack:icon.bottom<=lines[0].top+.5&&lines[0].bottom<=lines[1].top+.5,fit:[...el.querySelectorAll('.signal-metric-name>span')].every(word=>{const range=document.createRange();range.selectNodeContents(word);const r=range.getBoundingClientRect();return r.left>=cell.left-.5&&r.right<=cell.right+.5&&range.getClientRects().length===1;}),center:Math.max(...lines.map(r=>Math.abs((r.left+r.right-icon.left-icon.right)/2)))};
    });
    if(geometry.visible){expect(geometry.stack).toBe(true);expect(geometry.fit).toBe(true);expect(geometry.center).toBeLessThanOrEqual(1);}
   }
  }
  await checkSignalHeaderVisibility(page);
 }
 const neutral=page.locator('.dashboard-overview-value:not(.positive):not(.negative)');
 for(const value of await neutral.all())await expectSemanticColor(value,'color','--ui-primary');
 for(const [tone,token] of [['positive','--outcome-positive'],['negative','--outcome-negative']]){
  for(const value of await page.locator('.performance-summary-strip .dashboard-overview-value.'+tone).all())await expectSemanticColor(value,'color',token);
 }
 for(const value of await page.locator('.assessment-coverage-heading strong').all())await expectSemanticColor(value,'color','--ui-primary');
 if(route==='signals'){
  const groups=page.locator('.attention-group');
  if(await groups.count()){
   await expect(groups).toHaveCount(4);
   for(const [tone,token,count] of [['negative','--outcome-negative',1],['neutral','--ui-primary',1],['positive','--outcome-positive',2]]){
    const values=page.locator('.attention-group.'+tone+' .attention-count');
    await expect(values).toHaveCount(count);
    for(const value of await values.all())await expectSemanticColor(value,'color',token);
   }
  }
  const summary=page.locator('.signal-overview-strip');
  if(await summary.count())await expect(summary.locator('.dashboard-overview-value')).toHaveCount(4);
 }
 if(route==='players'){
  const rows=page.locator('.classification-filter-row');
  await expect(rows).toHaveCount(6);
  for(const row of await rows.all()){
   await expectSemanticColor(row.locator(':scope > strong'),'color','--ui-primary');
   await expectSemanticColor(row.locator(':scope > .muted'),'color','--ui-secondary');
  }
  for(const dimension of ['reliability','contribution']){
   for(const cell of await page.locator('#playersTable .players-'+dimension).all())await expectSemanticColor(cell,'color','--ui-primary');
  }
 }
}
async function checkProfileHierarchy(page,route){
 const recorded=page.locator('.profile-recorded-strip .dashboard-overview-value');
 if(route==='events'||route==='player-profile')await expect(recorded).toHaveCount(4);
 for(const value of await recorded.all())await expectSemanticColor(value,'color','--ui-primary');
 if(route==='player-profile'){
  for(const [tone,token] of [['dna','--ui-primary'],['reliability','--ui-primary'],['contribution','--ui-primary']]){
   const card=page.locator('.profile-score-strip .performance-score-card.'+tone);
   await expect(card).toHaveCount(1);
   await expectSemanticColor(card.locator('.performance-score-label'),'color',token);
   const unavailable=await card.evaluate(el=>el.classList.contains('unavailable'));
   await expectSemanticColor(card.locator('.performance-score-value'),'color',unavailable?'--ui-secondary':token);
  }
  const radar=page.locator('.profile-dna-chart');
  if(await radar.count()){
   for(const mark of await radar.locator('.profile-dna-shape,.profile-dna-segment').all())await expectSemanticColor(mark,'stroke','--chart-focus-mark');
   for(const label of await radar.locator('.profile-dna-target .profile-dna-label,.profile-dna-target .profile-dna-value').all())await expectSemanticColor(label,'fill','--ui-primary');
  }
  const history=page.locator('.profile-requirement-history .player-requirement-line');
  if(await history.count()){
   for(const line of await history.locator('.chart-series-line').all())await expectSemanticColor(line,'stroke','--chart-support-mark');
   const markers=history.locator('.chart-marker-dot');
   if(await markers.count()){
    const outcome=await markers.last().evaluate(el=>el.closest('[data-progression-outcome]').dataset.progressionOutcome);
    await expectSemanticColor(markers.last(),'fill',({up:'--progression-positive-mark',down:'--progression-negative-mark',stable:'--neutral-chart','not-comparable':'--chart-support-mark'})[outcome]);
    for(const mark of (await markers.all()).slice(0,-1))await expectSemanticColor(mark,'fill','--chart-support-mark');
   }
  }
  const signal=page.locator('.profile-development-signal');
  if(await signal.count()){
   const tone=await signal.evaluate(el=>['positive','negative','stable','unavailable'].find(t=>el.classList.contains(t)));
   await expectSemanticColor(signal.locator(':scope > .performance-score-value'),'color',{'positive':'--outcome-positive','negative':'--outcome-negative','stable':'--ui-primary','unavailable':'--ui-secondary'}[tone]);
   for(const dimension of ['reliability','contribution']){
    const component=signal.locator('.profile-signal-dimension.'+dimension);
    await expectSemanticColor(component.locator('strong'),'color',await component.locator('strong').textContent()==='—'?'--ui-secondary':'--ui-primary');
   }
  }
 }else{
  for(const dimension of ['reliability','contribution']){
   const group=page.locator('.event-profile-metric-group.event-metric-'+dimension);
   await expect(group).toHaveCount(1);
   await expectSemanticColor(group.locator('h3'),'color','--ui-primary');
   const values=group.locator('.event-profile-metrics strong');
   await expect(values).toHaveCount(3);
   for(const value of await values.all())await expectSemanticColor(value,'color','--ui-primary');
   if(route==='events'){
    const selected=group.locator('.event-integrated-metric[aria-pressed="true"]');
    await expect(selected).toHaveCount(1);
    await expectSemanticColor(selected.locator('strong'),'color','--ui-primary');
   }
  }
 }
}
async function checkNeutralPrimaryNavigation(page){
 const menu=page.locator('#mobileMenuButton');
 const open=await menu.isVisible();
 if(open)await menu.click();
 const active=page.locator('#mainNavigation a[aria-current="page"]');
 await expect(active).toHaveCount(1);
 await expect(active).toBeVisible();
 await expectSemanticColor(active,'background-color','--ui-selected');
 await expectSemanticColor(active,'color','--ui-primary');
 await expect(active).toHaveCSS('box-shadow','none');
 await expectSemanticColor(active.locator('.signal-metric-icon'),'color','--ui-primary');
 await active.hover();
 await expect(active).toHaveCSS('box-shadow','none');
 if(open){await page.keyboard.press('Escape');await expect(page.locator('#mainNavigation')).toBeHidden();}
}
async function checkDashboardFocalMarks(page){
 // Resolve the actual pseudo-element paint and its backing track, not merely
 // the token declaration. This preserves the graphical contrast contract.
 const evidence=await page.evaluate(()=>{
  const root=getComputedStyle(document.documentElement);
  const rgb=color=>color.match(/[\d.]+/g).slice(0,3).map(Number);
  const lum=color=>rgb(color).map(x=>x/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
  const contrast=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
  const resolve=token=>{const el=document.createElement('span');el.style.color='var('+token+')';document.body.append(el);const color=getComputedStyle(el).color;el.remove();return color;};
  const focal=resolve('--chart-focus-mark'),support=resolve('--chart-support-mark');
  const panel=getComputedStyle(document.querySelector('.dashboard-latest-card')).backgroundColor;
  const bars=['dna','reliability','contribution'].map(tone=>{
   const el=document.querySelector('.dashboard-metric-leader.'+tone+' .analytical-bar-segment');
   const mark=getComputedStyle(el,'::before').backgroundColor,track=getComputedStyle(el).backgroundColor;
   return {role:tone,mark,track,expected:tone==='dna'?focal:support,ratio:contrast(mark,track)};
  });
  const stems=[...document.querySelectorAll('.dashboard-mini-observation:not(.unavailable) .dashboard-mini-stem')].map(el=>{
   const latest=el.closest('.dashboard-mini-observation').classList.contains('latest');
   const mark=getComputedStyle(el).backgroundColor,tip=getComputedStyle(el,'::before').backgroundColor;
   const outcome=el.closest('.dashboard-mini-observation').dataset.progressionOutcome;
   const expected=latest?resolve(({up:'--progression-positive-mark',down:'--progression-negative-mark',stable:'--neutral-chart','not-comparable':'--chart-support-mark'})[outcome]):support;
   return {role:latest?'latest':'historical',mark,tip,expected,ratio:contrast(mark,panel)};
  });
  return {bars,stems};
 });
 const latestLabel=page.locator('.dashboard-mini-observation.latest .dashboard-mini-value');
 await expect(latestLabel).toHaveCount(1);
 const labelState=await latestLabel.evaluate(el=>{const obs=el.closest('.dashboard-mini-observation');return {unavailable:obs.classList.contains('unavailable'),outcome:obs.dataset.progressionOutcome}});
 await expectSemanticColor(latestLabel,'color',labelState.unavailable?'--ui-secondary':({up:'--outcome-positive',down:'--outcome-negative',stable:'--ui-secondary','not-comparable':'--chart-support-text'})[labelState.outcome]);
 for(const label of await page.locator('.dashboard-mini-observation:not(.latest) .dashboard-mini-value').all())await expectSemanticColor(label,'color',(await label.evaluate(el=>el.closest('.dashboard-mini-observation').classList.contains('unavailable')))?'--ui-secondary':'--chart-support-text');
 expect(evidence.bars).toHaveLength(3);
 expect(evidence.stems.filter(x=>x.role==='latest')).toHaveLength(evidence.stems.length?1:0);
 for(const item of [...evidence.bars,...evidence.stems]){
  expect(item.mark,item.role+' actual mark').toBe(item.expected);
  if(item.tip)expect(item.tip,item.role+' terminal mark').toBe(item.expected);
  expect(item.ratio,item.role+' graphical contrast').toBeGreaterThanOrEqual(3);
 }
 console.log('Dashboard focal and context marks '+JSON.stringify(evidence));
 for(const cell of await page.locator('#dashboardTopTable :is(.dashboard-reliability,.dashboard-contribution)').all())await expectSemanticColor(cell,'color','--ui-primary');
}
async function checkDashboardHierarchy(page){
 for(const [selector,token,count] of [
  ['.dashboard-latest-strip .dashboard-overview-value','--ui-primary',4],
  ['.dashboard-metric-leader.dna .leader-value','--ui-primary',1],
  ['.dashboard-metric-leader.reliability .leader-value','--ui-primary',1],
  ['.dashboard-metric-leader.contribution .leader-value','--ui-primary',1],
  ['.dashboard-pulse-strip .dashboard-overview-value.neutral','--ui-primary',2],
  ['.dashboard-pulse-strip .dashboard-overview-value.positive','--outcome-positive',1],
  ['.dashboard-pulse-strip .dashboard-overview-value.negative','--outcome-negative',1]
 ]){
  const values=page.locator(selector);
  if(selector.includes('dashboard-pulse-strip')&&await page.locator('.dashboard-pulse-strip').count()===0)continue;
  await expect(values).toHaveCount(count);
  for(const value of await values.all())await expectSemanticColor(value,'color',token);
 }
 for(const tone of ['dna','reliability','contribution']){
  const card=page.locator('.dashboard-metric-leader.'+tone);
  const actual=await card.evaluate(el=>{
   const style=s=>getComputedStyle(el.querySelector(s));
   return {label:style('.leader-label').color,value:style('.leader-value').color,valueSize:parseFloat(style('.leader-value').fontSize),labelSize:parseFloat(style('.leader-label').fontSize)};
  });
  expect(actual.value).toBe(actual.label);expect(actual.valueSize).toBeGreaterThan(actual.labelSize);
 }
}
// Verify the actual symbols beside the numerical radar values, not the plotted points.
async function checkRadarOutlineParity(page,count){
 const rows=page.locator('.compare-radar-value-row');
 await expect(rows).toHaveCount(count*6);
 // Value-row markers are outside the plotted polygon. Measure their actual
 // resolved paint and the accompanying text against the opaque chart surface.
 const contrast=await rows.evaluateAll(nodes=>{
  const {rgba,luminance}=window.__qaContrastTools();
  return nodes.map(row=>{
   const marker=row.querySelector('.compare-radar-value-symbol > *'),value=row.querySelector('.compare-radar-value');
   const side=value.dataset.compareValueSide,ms=getComputedStyle(marker),vs=getComputedStyle(value),stroke=side!=='a';
   const paint=stroke?ms.stroke:ms.fill,fill=vs.fill;
   let background=null;
   for(let p=row.closest('svg');p;p=p.parentElement){
    const s=getComputedStyle(p),bg=rgba(s.backgroundColor);
    if(s.backgroundImage!=='none'||Number(s.opacity)!==1)break;
    if(bg[3]===255){background=s.backgroundColor;break;}
    if(bg[3]!==0)break;
   }
   const ratio=color=>{if(!background)return null;const a=luminance(rgba(color)),b=luminance(rgba(background));return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
   const opaque=(color,opacity,style)=>color!=='none'&&rgba(color)[3]===255&&Number(opacity)===1&&Number(style.opacity)===1;
   return {side,paint,fill,background,markerOpaque:opaque(paint,stroke?ms.strokeOpacity:ms.fillOpacity,ms),textOpaque:opaque(fill,vs.fillOpacity,vs),markerRatio:ratio(paint),textRatio:ratio(fill)};
  });
 });
 for(const entry of contrast){
  expect(entry.background,'radar '+entry.side+' opaque surface').not.toBeNull();
  expect(entry.markerOpaque,'radar '+entry.side+' opaque symbol').toBe(true);
  expect(entry.textOpaque,'radar '+entry.side+' opaque value').toBe(true);
  expect(entry.paint,'radar '+entry.side+' symbol/value color parity').toBe(entry.fill);
  expect(entry.markerRatio,'radar '+entry.side+' symbol contrast').toBeGreaterThanOrEqual(3);
  expect(entry.textRatio,'radar '+entry.side+' value contrast').toBeGreaterThanOrEqual(4.5);
 }
 console.log('Radar value-row computed contrast '+count+': '+JSON.stringify([...new Map(contrast.map(e=>[JSON.stringify(e),e])).values()]));
 for(const side of ['b',...(count===3?['c']:[])]){
  const marks=page.locator('.compare-radar-value-symbol.'+side+' > '+(side==='b'?'rect':'path'));
  await expect(marks).toHaveCount(6);
  for(const marker of await marks.all()){
   await expect(marker).toHaveCSS('stroke-width','1.5px');
   await expect(marker).toHaveCSS('vector-effect','non-scaling-stroke');
   await expect(marker).toHaveCSS('fill','none');
   const geometry=await marker.evaluate(el=>{
    const row=el.closest('.compare-radar-value-row'),m=el.getBoundingClientRect(),t=row.querySelector('text').getBoundingClientRect();
    const s=getComputedStyle(el),value=getComputedStyle(row.querySelector('text'));
    return {gap:t.left-m.right,stroke:s.stroke,fill:value.fill,offset:Math.abs((m.top+m.bottom-t.top-t.bottom)/2)};
   });
   expect(geometry.gap).toBeGreaterThan(0);
   expect(geometry.offset).toBeLessThan(5);
   expect(geometry.stroke).toBe(geometry.fill);
  }
 }
}
async function checkComparisonHierarchy(page,mode,count){
 // Each slot has the same subject-colored heading and tinted border contract.
 for(const side of ['a','b',...(count===3?['c']:[])]){
  const selector=page.locator('.compare-selector.'+side);
  await expect(selector).toHaveCount(1);
  await expectSemanticColor(selector.locator('label'),'color','--compare-subject-'+side);
  await expectSemanticColor(selector.locator('input'),'color','--ui-primary');
  const border=await selector.evaluate((el,slot)=>{
   const probe=document.createElement('span');
   probe.style.border='1px solid';
   probe.style.borderColor='color-mix(in srgb,var(--compare-subject-'+slot+') 40%,var(--line))';
   el.append(probe);
   const expected=getComputedStyle(probe).borderTopColor;
   const actual=getComputedStyle(el).borderTopColor;
   probe.remove();
   return {expected,actual};
  },side);
  expect(border.actual,side+' selector border color').toBe(border.expected);
 }
 if(mode==='players')await checkRadarOutlineParity(page,count);
 if(mode==='events')await checkScoreCardContrast(page,'compare-events-'+count+'-subjects');
 const rows=page.locator(mode==='players'?'.compare-player-summary':'.compare-event-subject');
 await expect(rows).toHaveCount(count);
 for(const row of await rows.all()){
  const name=row.locator('h3 a'),value=row.locator('.compare-summary-value');
  await expect(name).toBeVisible();await expect(value).toBeVisible();
  const actual=await row.evaluate(el=>{
   const name=getComputedStyle(el.querySelector('h3 a')),value=getComputedStyle(el.querySelector('.compare-summary-value'));
   const slot=['a','b','c'].find(s=>el.classList.contains(s));
   const probe=document.createElement('span');probe.style.color='var(--compare-subject-'+slot+')';el.append(probe);
   const expected=getComputedStyle(probe).color;probe.remove();
   const rgb=s=>s.match(/[\d.]+/g).slice(0,3).map(Number);
   const lum=s=>rgb(s).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
   let background=el;while(background&&getComputedStyle(background).backgroundColor==='rgba(0, 0, 0, 0)')background=background.parentElement;
   const bg=background?getComputedStyle(background).backgroundColor:getComputedStyle(document.body).backgroundColor;
   const l1=lum(value.color),l2=lum(bg);
   return {name:name.color,value:value.color,expected,ratio:(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05),nameSize:parseFloat(name.fontSize),valueSize:parseFloat(value.fontSize)};
  });
  expect(actual.name).toBe(actual.expected);expect(actual.value).toBe(actual.expected);
  expect(actual.ratio).toBeGreaterThanOrEqual(4.5);expect(actual.valueSize).toBeGreaterThan(actual.nameSize);
 }
}
async function ready(page,hash,heading){
 await page.goto('/'+hash);
 await expect(page.locator('#app h1')).toHaveText(heading);
 await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
}
test('compatibility: routes, native controls, keyboard and reflow',async({page},testInfo)=>{
 test.setTimeout(180000);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const data=await fixtures(page);
 expect(data.events.length).toBeGreaterThanOrEqual(2);
 expect(data.players.length).toBeGreaterThanOrEqual(2);
 for(const [name,hash,heading] of routes(data)){
  await test.step(name,async()=>{
   await ready(page,hash,heading);
   await expect(page.locator('#app h1')).toHaveCount(1);
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
   expect.soft(overflow,name+' document overflow').toBeLessThanOrEqual(2);
   if(name==='compare-events'){
    await expect(page.locator('.compare-event-subject')).toHaveCount(data.events.length);
    await expect(page.locator('.compare-metric-dimension')).toHaveCount(2);
    await expect(page.locator('.compare-key-metric')).toHaveCount(6);
    await expect(page.locator('.compare-key-metric-row')).toHaveCount(6*data.events.length);
    await expect(page.locator('.compare-event-metric-table')).toHaveCount(0);
    await expect(page.locator('.compare-distribution-band')).toHaveCount(7);
    const details=page.locator('.compare-quality-details');
    const summary=details.locator('summary');
    await expect(details).not.toHaveAttribute('open','');
    await summary.focus();await summary.press('Enter');
    await expect(details).toHaveAttribute('open','');
    const labelFit=await page.locator('.compare-metric-group').evaluateAll(nodes=>nodes.map(el=>el.scrollWidth-el.clientWidth));
    for(const delta of labelFit)expect.soft(delta,'metric group label overflow').toBeLessThanOrEqual(2);
    await summary.press('Enter');await expect(details).not.toHaveAttribute('open','');
   }
   if(name==='compare-players')await expect(page.locator('[data-compare-axis]')).toHaveCount(6);
   await checkSharedHierarchy(page,name);
   await checkInteractionStates(page,name);
   await checkVisualizationStates(page,name);
   await checkDisclosureAlignment(page,name);
   if(['events','event-detail','player-profile'].includes(name))await checkProfileHierarchy(page,name);
   if(name==='compare-players'||name==='compare-events')await checkComparisonHierarchy(page,name==='compare-players'?'players':'events',name==='compare-players'?data.players.length:data.events.length);
  });
 }
 // The canonical populated route covers three players where available; also
 // measure the two-player value-row symbols in dark mode.
 if(data.players.length>=2){
  await ready(page,comparison('players',data.players.slice(0,2)),'Compare players');
  await checkRadarOutlineParity(page,2);
 }
 // Check both reference orders on a two-event comparison; the populated
 // three-subject route above also verifies the C placement and delta.
 for(const subjects of [data.events.slice(0,2),data.events.slice(0,2).reverse()]){
  await ready(page,comparison('events',subjects),'Compare events');
  await checkComparisonHierarchy(page,'events',2);
 }
 // 320 CSS pixels approximates the layout viewport at 400% zoom on a 1280px display.
 // This is a reflow check, not a physical-device or actual browser-zoom simulation.
 const originalViewport=page.viewportSize();
 await page.setViewportSize({width:320,height:800});
 for(const [name,hash,heading] of routes(data)){
  await test.step('320px reflow: '+name,async()=>{
   await ready(page,hash,heading);
   const measurements=await page.evaluate(()=>{
    const width=document.documentElement.clientWidth;
    const visible=el=>el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden';
    const targets=[...document.querySelectorAll('#globalSearch,.topbar .appearance-control>summary,.topbar .mobile-menu-button,.page-share-action>button,#compareCopy,.compare-add')].filter(visible).map(el=>{
     const r=el.getBoundingClientRect();
     return {name:el.id||el.className,width:r.width,height:r.height,left:r.left,right:r.right};
    });
    return {width,overflow:document.documentElement.scrollWidth-width,targets};
   });
   expect.soft(measurements.width,name+' narrow CSS viewport').toBe(320);
   expect.soft(measurements.overflow,name+' narrow document overflow').toBeLessThanOrEqual(2);
   for(const t of measurements.targets){
    expect.soft(t.height,name+' '+t.name+' height').toBeGreaterThanOrEqual(43);
    expect.soft(t.width,name+' '+t.name+' width').toBeGreaterThanOrEqual(43);
    expect.soft(t.left,name+' '+t.name+' left edge').toBeGreaterThanOrEqual(-1);
    expect.soft(t.right,name+' '+t.name+' right edge').toBeLessThanOrEqual(321);
   }
  });
 }
 await ready(page,'#players','Players');
 await checkKeyboardTableScroll(page);
 await ready(page,'#events','Events');
 await checkSectionKeyboardReveal(page);
 await ready(page,'#player/'+encodeURIComponent(data.players[0].id),data.players[0].name);
 await checkStickyTableFocus(page);
 await page.setViewportSize(originalViewport);
 await ready(page,'#dashboard','Alliance Mobilization');
 const search=page.locator('#globalSearch');
 await search.fill(data.players[0].name);
 await expect(search).toHaveAttribute('aria-expanded','true');
 await search.press('ArrowDown');
 await expect(search).toHaveAttribute('aria-activedescendant',/globalSearchOption-/);
 await search.press('Escape');
 await expect(search).toHaveAttribute('aria-expanded','false');
 expect(errors,'Runtime errors across compatibility routes').toEqual([]);
});

test('accessibility baseline: WCAG A/AA findings by route',async({page},testInfo)=>{
 test.setTimeout(180000);
 const data=await fixtures(page),findings=[];
 const dir=path.join('accessibility-reports',testInfo.project.name);
 await fs.mkdir(dir,{recursive:true});
 const file=path.join(dir,'axe-baseline.json');
 const persist=async()=>fs.writeFile(file,JSON.stringify({engine:axe.version,project:testInfo.project.name,findings},null,2));
 for(const [name,hash,heading] of routes(data)){
  await test.step(name,async()=>{
   await ready(page,hash,heading);
   if(name==='dashboard')await checkDashboardMiniContrast(page);
   await checkSvgTextContrast(page,name);
   await checkSvgMarkContrast(page,name);
   await checkHeaderNavigationContrast(page,name);
   await checkSortIndicatorContrast(page,name);
   await checkScoreCardContrast(page,name);
   await page.addScriptTag({content:axe.source});
   const result=await page.evaluate(async()=>window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']}}));
   logAxeEvidence(result,testInfo.project.name,'dark',name);
   const summarize=rules=>rules.map(rule=>({id:rule.id,impact:rule.impact,description:rule.description,help:rule.help,helpUrl:rule.helpUrl,nodes:rule.nodes.map(n=>({target:n.target,impact:n.impact,html:n.html,failureSummary:n.failureSummary}))}));
   findings.push({route:name,passes:result.passes.length,violations:summarize(result.violations),incomplete:summarize(result.incomplete)});
   await persist();
   console.log(testInfo.project.name+' / '+name+': '+result.violations.length+' violation rules; '+result.incomplete.length+' incomplete rules');
   expect(result.passes.length,'axe ran applicable checks').toBeGreaterThan(0);
   expect.soft(result.violations.map(rule=>({id:rule.id,impact:rule.impact,nodes:rule.nodes.map(n=>n.target)})),name+' confirmed axe violations').toEqual([]);
   expect.soft(result.incomplete.filter(rule=>rule.id==='aria-prohibited-attr').map(rule=>rule.nodes.map(n=>n.target)),name+' unresolved prohibited ARIA attribute checks').toEqual([]);
   if(name==='compare-events')await checkExpandedDistributionContrast(page);
   await scanExpandedDisclosures(page,name,'dark',testInfo,summarize,findings,persist);
  });
 }
 await testInfo.attach('axe-baseline',{path:file,contentType:'application/json'});
 // Confirmed violations and the remediated ARIA pattern are regression gates.
 // Other incomplete checks remain visible for manual review; this is not a compliance claim.
});

test('appearance: system default, live changes and persistent explicit preference',async({page})=>{
 await page.emulateMedia({colorScheme:'light'});
 await page.goto('/');
 const html=page.locator('html'),control=page.locator('#appearanceControl'),summary=control.locator('summary');
 const choose=async value=>{if(!await control.evaluate(el=>el.open))await summary.click();await control.locator('label').filter({has:page.locator('input[value="'+value+'"]')}).click();await expect(control.locator('input[value="'+value+'"]')).toBeChecked();};
 await expect(html).toHaveAttribute('data-theme','light');
 await expect(html).toHaveAttribute('data-appearance','system');
 const logo=page.locator('.topbar .brand-mark');
 const checkLogo=async(theme)=>{
  await expect(logo).toBeVisible();
  await expect(logo).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
  const rendered=await logo.evaluate(el=>({color:getComputedStyle(el,'::before').backgroundColor,composite:getComputedStyle(el,'::before').maskComposite}));
  expect(rendered.color).toBe(theme==='light'?'rgb(177, 132, 16)':'rgb(232, 198, 109)');
  expect(rendered.composite).not.toContain('exclude');
  await expect(logo).toHaveCSS('border-radius','8px');
  const asset=await logo.evaluate(async el=>{const mask=getComputedStyle(el,'::before').maskImage;const url=mask.match(/url\(["']?(.*?)["']?\)/)?.[1];if(!url)throw new Error('Logo mask missing');const response=await fetch(url);if(!response.ok)throw new Error('Logo mask failed to load');const svg=new DOMParser().parseFromString(await response.text(),'image/svg+xml');return {width:svg.documentElement.getAttribute('width'),height:svg.documentElement.getAttribute('height'),rects:svg.querySelectorAll('rect').length,paths:svg.querySelectorAll('path').length,rule:svg.querySelector('path').getAttribute('fill-rule'),gold:getComputedStyle(document.documentElement).getPropertyValue('--brand-mark-color').trim()};});
  expect(asset.width).toBe('100');expect(asset.height).toBe('100');
  expect(asset.rects).toBe(0);expect(asset.paths).toBe(1);expect(asset.rule).toBe('evenodd');
  expect(asset.gold).toBe(theme==='light'?'#b18410':'#e8c66d');
 };
 await checkLogo('light');
 await checkNeutralPrimaryNavigation(page);
 await checkDashboardFocalMarks(page);
 await expectSemanticColor(page.locator('h1'),'color','--ui-primary');
 const neutralRoles=await page.evaluate(()=>{const s=getComputedStyle(document.documentElement);return Object.fromEntries(['--performance-overall','--compare-subject-a','--performance-overall-mark','--compare-a-mark'].map(k=>[k,s.getPropertyValue(k).trim()]));});
 expect(neutralRoles).toEqual({'--performance-overall':'#49525c','--compare-subject-a':'#876318','--performance-overall-mark':'#606b74','--compare-a-mark':'#ab7e10'});
 await expect(summary).toHaveAccessibleName('Appearance settings: Automatic — follows device settings');
 await summary.click();
 await expect(control.locator('label').filter({has:page.locator('input[value="system"]')})).toContainText('Follows device settings');
 await expect(control.getByRole('radio',{name:'Automatic Follows device settings'})).toBeVisible();
 await summary.click();
 await expectSemanticColor(html, 'background-color', '--bg');
 await expectSemanticColor(page.locator('.dashboard-latest-card'), 'background-color', '--panel');
 await expect(page.locator('.dashboard-latest-card')).not.toHaveCSS('box-shadow','none');
 const lightSurfaces=await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,getComputedStyle(document.documentElement).getPropertyValue(k).trim()])),["--bg","--panel","--surface-recessed","--ui-selected","--line","--control-selected","--neutral-fill"]);
 expect(lightSurfaces).toEqual({"--bg":"#f1f3f5","--panel":"#ffffff","--surface-recessed":"#f3f5f7","--ui-selected":"#e6eaee","--line":"#dce1e6","--control-selected":"#ffffff","--neutral-fill":"#f0f3f5"});
 const lightColors=await page.evaluate(()=>{const s=getComputedStyle(document.documentElement);return Object.fromEntries(['--ui-primary','--ui-secondary','--performance-reliability','--performance-contribution','--compare-subject-b','--compare-subject-c','--outcome-positive','--outcome-negative','--analytical-reliability-mark','--analytical-contribution-mark','--compare-b-mark','--compare-c-mark','--positive-mark','--negative-mark'].map(k=>[k,s.getPropertyValue(k).trim()]));});
 expect(lightColors).toEqual({'--ui-primary':'#49525c','--ui-secondary':'#5d6772','--performance-reliability':'#486b8e','--performance-contribution':'#876318','--compare-subject-b':'#486b8e','--compare-subject-c':'#785d96','--outcome-positive':'#21754d','--outcome-negative':'#b24450','--analytical-reliability-mark':'#5e87b1','--analytical-contribution-mark':'#ab7e10','--compare-b-mark':'#5e87b1','--compare-c-mark':'#9f7bc2','--positive-mark':'#26935e','--negative-mark':'#d45a65'});
 const luminance=hex=>{const [r,g,b]=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b;};
 const ratio=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
 for(const [key,value] of Object.entries(lightColors)){
  const mark=key.endsWith('-mark');
  for(const background of mark?['#ffffff','#f0f3f5']:['#ffffff','#f1f3f5','#e6eaee'])expect(ratio(value,background),key+' on '+background).toBeGreaterThanOrEqual(mark?3:4.5);
 }

 const series=await page.evaluate(()=>{const s=getComputedStyle(document.documentElement);return ['--series-gold-mark','--series-steel-blue-mark','--series-purple-mark','--series-teal-mark'].map(k=>s.getPropertyValue(k).trim())});
 expect(series).toEqual(['#b18410','#628fbc','#9f7bc2','#0099b1']);
 for(const color of series)for(const surface of ['#ffffff','#f1f3f5'])expect(ratio(color,surface),color+' on '+surface).toBeGreaterThanOrEqual(3);
 // Gold is available for focal graphical marks, not primary navigation selection.
 // Contribution trend markers also appear on recessed chart surfaces.
 for(const background of ['#f3f5f7','#ecf0f3'])expect(ratio(lightColors['--analytical-contribution-mark'],background),'Contribution graphical gold on '+background).toBeGreaterThanOrEqual(3);
 const whiteRoles=await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,getComputedStyle(document.documentElement).getPropertyValue(k).trim()])),["--performance-reliability-white","--performance-contribution-white","--compare-subject-b-white","--compare-subject-c-white","--outcome-positive-white","--outcome-negative-white"]);
 expect(whiteRoles).toEqual({"--performance-reliability-white":"#5178a0","--performance-contribution-white":"#966e10","--compare-subject-b-white":"#5178a0","--compare-subject-c-white":"#8668a7","--outcome-positive-white":"#237a50","--outcome-negative-white":"#b34450"});
 for(const [key,value] of Object.entries(whiteRoles))expect(ratio(value,'#ffffff'),key+' on white').toBeGreaterThanOrEqual(4.6);
 const displayValues=await page.locator('.dashboard-metric-leader.reliability .leader-value,.dashboard-metric-leader.contribution .leader-value').evaluateAll(nodes=>nodes.map(el=>{const s=getComputedStyle(el);return {size:parseFloat(s.fontSize),weight:Number(s.fontWeight),color:s.color};}));
 expect(displayValues).toHaveLength(2);
 for(const value of displayValues){expect(value.size).toBeGreaterThanOrEqual(18.67);expect(value.weight).toBeGreaterThanOrEqual(700);}
 expect(displayValues.map(v=>v.color)).toEqual(['rgb(73, 82, 92)','rgb(73, 82, 92)']);
 await checkDashboardHierarchy(page);
 await expectSemanticColor(page.locator('.dashboard-latest-strip>.dashboard-overview-item:first-child>.dashboard-overview-value'),'color','--ui-primary');
 const badgeColors=await page.evaluate(()=>['positive','negative'].map(tone=>{const el=document.createElement('span');el.className='trend-metric-badge '+tone;document.body.append(el);const s=getComputedStyle(el),canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d');const hex=color=>{ctx.clearRect(0,0,1,1);ctx.fillStyle=color;ctx.fillRect(0,0,1,1);return '#'+Array.from(ctx.getImageData(0,0,1,1).data).slice(0,3).map(v=>v.toString(16).padStart(2,'0')).join('');};const result={tone,foreground:hex(s.color),background:hex(s.backgroundColor)};el.remove();return result;}));
 for(const badge of badgeColors)expect(ratio(badge.foreground,badge.background),badge.tone+' trend badge contrast').toBeGreaterThanOrEqual(4.5);
 await expectSemanticColor(page.locator('.dashboard-assessment-scope .watchlist-filter[aria-pressed="true"]'), 'background-color', '--control-selected');
 await expect(summary).toBeVisible();
 await expect(control.locator('input[value="system"]')).toBeChecked();
 await page.emulateMedia({colorScheme:'dark'});
 await expect(html).toHaveAttribute('data-theme','dark');
 await checkLogo('dark');
 await checkNeutralPrimaryNavigation(page);
 await checkDashboardFocalMarks(page);
 await checkDashboardHierarchy(page);
 await expectSemanticColor(html, 'background-color', '--bg');
 await expectSemanticColor(page.locator('.dashboard-latest-card'), 'background-color', '--panel');
 await expectSemanticColor(page.locator('.dashboard-assessment-scope .watchlist-filter[aria-pressed="true"]'), 'background-color', '--control-selected');
 const darkSurfaces=await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,getComputedStyle(document.documentElement).getPropertyValue(k).trim()])),["--bg","--panel","--surface-recessed","--ui-selected","--line","--control-selected","--neutral-fill"]);
 expect(darkSurfaces).toEqual({"--bg":"#191e24","--panel":"#252c34","--surface-recessed":"#20262e","--ui-selected":"#303945","--line":"#3b4551","--control-selected":"#303945","--neutral-fill":"#3b4551"});
 const darkColors=await page.evaluate(()=>{const s=getComputedStyle(document.documentElement);return Object.fromEntries(['--ui-primary','--ui-secondary','--performance-reliability','--performance-contribution','--compare-subject-b','--compare-subject-c','--outcome-positive','--outcome-negative','--analytical-reliability-mark','--analytical-contribution-mark','--compare-b-mark','--compare-c-mark'].map(k=>[k,s.getPropertyValue(k).trim()]));});
 expect(darkColors).toEqual({'--ui-primary':'#f0f3f6','--ui-secondary':'#adb7c2','--performance-reliability':'#8baed3','--performance-contribution':'#e8c66d','--compare-subject-b':'#8baed3','--compare-subject-c':'#b79ad8','--outcome-positive':'#8ad8af','--outcome-negative':'#f0a0aa','--analytical-reliability-mark':'#8baed3','--analytical-contribution-mark':'#e8c66d','--compare-b-mark':'#8baed3','--compare-c-mark':'#b79ad8'});
 for(const [key,value] of Object.entries(darkColors)){
  const mark=key.endsWith('-mark');
  for(const background of mark?['#252c34','#3b4551']:['#252c34','#191e24','#303945'])expect(ratio(value,background),key+' on '+background).toBeGreaterThanOrEqual(mark?3:4.5);
 }
 await choose('light');
 expect(await page.evaluate(()=>localStorage.getItem('am-appearance-remembered'))).toBeNull();
 await control.locator('[name="remember-appearance"]').check();
 expect(await page.evaluate(()=>localStorage.getItem('am-appearance-remembered'))).toBe('light');
 await expect(html).toHaveAttribute('data-theme','light');
 await checkLogo('light');
 await page.reload();
 await expect(control.locator('input[value="light"]')).toBeChecked();
 await expect(html).toHaveAttribute('data-theme','light');
 await checkLogo('light');
 await page.emulateMedia({colorScheme:'light'});
 await choose('dark');
 await expect(html).toHaveAttribute('data-theme','dark');
 await checkLogo('dark');
 await page.reload();
 await expect(control.locator('input[value="dark"]')).toBeChecked();
 await choose('system');
 await expect(html).toHaveAttribute('data-theme','light');
 await checkLogo('light');
 await page.emulateMedia({colorScheme:'dark'});
 await expect(html).toHaveAttribute('data-theme','dark');
 await checkLogo('dark');
 await summary.press('Escape');
 await expect(control).not.toHaveAttribute('open','');
 await expect(summary).toBeFocused();
});
test('light appearance: route reflow and accessibility evidence',async({page},testInfo)=>{
 test.setTimeout(180000);
 await page.emulateMedia({colorScheme:'light'});
 const data=await fixtures(page),findings=[];
 const dir=path.join('accessibility-reports',testInfo.project.name);
 await fs.mkdir(dir,{recursive:true});
 for(const [name,hash,heading] of routes(data)){
  await test.step(name,async()=>{
   await ready(page,hash,heading);
   await expect(page.locator('html')).toHaveAttribute('data-theme','light');
   await checkSharedHierarchy(page,name);
   await checkInteractionStates(page,name);
   await checkVisualizationStates(page,name);
   await checkDisclosureAlignment(page,name);
   if(['events','event-detail','player-profile'].includes(name))await checkProfileHierarchy(page,name);
   if(name==='compare-players'||name==='compare-events')await checkComparisonHierarchy(page,name==='compare-players'?'players':'events',name==='compare-players'?data.players.length:data.events.length);
   // Resting-state accessibility evidence must start at the route entry, not an arbitrary
   // scroll position left by keyboard/hover probes underneath sticky navigation.
   const screenshots=path.join('screenshots',testInfo.project.name,'light');
   await fs.mkdir(screenshots,{recursive:true});
   await captureLightOverview(page,path.join(screenshots,name+'.png'));
   // Preserve the original three-subject route scan; collect additional neutral states below.

   expect.soft(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth),name+' reflow').toBeLessThanOrEqual(2);
   if(name==='dashboard')await checkDashboardMiniContrast(page);
   await checkSvgTextContrast(page,name);
   await checkSvgMarkContrast(page,name);
   await checkHeaderNavigationContrast(page,name);
   await checkSortIndicatorContrast(page,name);
   await checkScoreCardContrast(page,name);
   await page.addScriptTag({content:axe.source});
   const result=await page.evaluate(async()=>window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']}}));
   logAxeEvidence(result,testInfo.project.name,'light',name);
   const summarize=rules=>rules.map(rule=>({id:rule.id,impact:rule.impact,nodes:rule.nodes.map(n=>({target:n.target,html:n.html,failureSummary:n.failureSummary}))}));
   findings.push({route:name,violations:summarize(result.violations),incomplete:summarize(result.incomplete)});
   await fs.writeFile(path.join(dir,'axe-light.json'),JSON.stringify({engine:axe.version,project:testInfo.project.name,findings},null,2));
   expect.soft(result.violations.map(r=>({id:r.id,nodes:r.nodes.map(n=>n.target)})),name+' light confirmed violations').toEqual([]);
   expect.soft(result.incomplete.filter(r=>r.id==='aria-prohibited-attr').map(r=>r.nodes.map(n=>n.target)),name+' light prohibited ARIA').toEqual([]);
   if(name==='compare-events')await checkExpandedDistributionContrast(page);
   await scanExpandedDisclosures(page,name,'light',testInfo,summarize,findings,()=>fs.writeFile(path.join(dir,'axe-light.json'),JSON.stringify({engine:axe.version,project:testInfo.project.name,findings},null,2)));
  });
 }
 for(const mode of ['players','events']){
  for(const count of [2,3]){
   if(data[mode].length<count)continue;
   await test.step('light comparison evidence '+mode+' '+count,async()=>{
    await ready(page,comparison(mode,data[mode].slice(0,count)),mode==='players'?'Compare players':'Compare events');
    const screenshots=path.join('screenshots',testInfo.project.name,'light');
    const capture=async filename=>{
     expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
     await captureLightOverview(page,path.join(screenshots,filename+'.png'));
    };
    await checkComparisonHierarchy(page,mode,count);
    await checkVisualizationStates(page,'compare-'+mode);
    if(count===2)await capture('compare-two-'+mode);
    if(mode==='events'&&count===2){
     await ready(page,comparison('events',data.events.slice(0,2).reverse()),'Compare events');
     await checkComparisonHierarchy(page,'events',2);
     await ready(page,comparison('events',data.events.slice(0,2)),'Compare events');
    }
    if(mode==='events'){
     const details=page.locator('.compare-quality-details');
     await details.locator('summary').click();
     await expect(details).toHaveAttribute('open','');
     await capture('compare-'+(count===2?'two':'three')+'-events-expanded');
    }
   });
  }
 }
});


test('language disclosure is keyboard accessible and localized without changing the route',async({page})=>{
 await page.goto('/#dashboard');
 const control=page.locator('#languageControl'),summary=control.locator('summary');
 await summary.focus();await page.keyboard.press('Enter');
 await expect(control).toHaveAttribute('open','');
 await expect(control.getByText('Français',{exact:true})).toBeVisible();
 await expect(control.locator('.language-option span')).toHaveText(['Deutsch','English','Español','Français','Polski']);
 await control.locator('input[value="fr"]').check();
 await expect(page.locator('html')).toHaveAttribute('lang','fr');
 await expect(page.locator('#app h1')).toHaveText('Mobilisation de l’alliance');
 await expect(summary).toBeFocused();
 await summary.click();await page.keyboard.press('Escape');
 await expect(control).not.toHaveAttribute('open','');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(2);
});

test('language changes preserve reading position, nested disclosure state and character search',async({page})=>{
 test.setTimeout(90000);
 await page.goto('/?lang=en#players');
 await page.goto('/?lang=en#player/'+encodeURIComponent(await publicAssessmentId(page,'AndziaCAV')));
 const card=page.locator('.profile-character-identity'),summary=card.locator(':scope > summary');
 await summary.click();
 const more=card.locator('.character-family-more').first(),search=card.locator('.identity-character-search').first();
 await more.locator(':scope > summary').click();await expect(more).toHaveAttribute('open','');
 // Preserve both explicitly closed years and open nested family batches.
 const year=page.locator('.participation-year').first();
 if(await year.evaluate(el=>el.open))await year.locator(':scope > summary').click();
 await expect(year).not.toHaveAttribute('open','');
 await search.fill('AndziaARCHmini9');
 const expectedRows=await card.locator('tr[data-identity-search-name]:not([hidden])').count();
 expect(expectedRows).toBeGreaterThan(0);
 const control=page.locator('#languageControl');
 const anchor=card.locator('#profileCharacterFamilyHeading');
 // Playwright's locator.click/check automatically scroll a sticky/fixed
 // element into view before pointer input, even when it is already visible.
 // In Chromium this moved the underlying document 481 px before any event
 // reached the language control. Exercise the visible control with real
 // pointer coordinates instead, and assert hit-testing (never force a click).
 async function clickVisible(locator){
  await expect(locator).toBeVisible();
  const point=await locator.evaluate(el=>{
   const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
   const hit=document.elementFromPoint(x,y);
   return {x,y,inside:x>=0&&y>=0&&x<innerWidth&&y<innerHeight,hit:hit===el||el.contains(hit)};
  });
  expect(point.inside&&point.hit,'Language control must be visible and unobstructed').toBe(true);
  await page.mouse.click(point.x,point.y);
 }
 const position=await anchor.evaluate(async el=>{
  // The search and native details toggles settle asynchronously in browsers.
  // Position the heading after both, then measure the actual clamped offset.
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  const sticky=Math.max(document.querySelector('.topbar').getBoundingClientRect().bottom,document.querySelector('#app > .in-page-navigation').getBoundingClientRect().bottom);
  window.scrollTo({top:window.scrollY+el.getBoundingClientRect().top-sticky-8,behavior:'instant'});
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  return {top:el.getBoundingClientRect().top,y:window.scrollY,hash:location.hash};
 });
 expect(position.y).toBeGreaterThan(100);
 for(const lang of ['de','es','fr','pl','en']){
  await clickVisible(control.locator('summary'));
  await expect(control).toHaveAttribute('open','');
  const picker=await page.evaluate(()=>({
   snapshot:localeMenuPosition?{y:localeMenuPosition.y,anchor:localeNodeAt(localeMenuPosition.anchor?.address)?.outerHTML.slice(0,220)}:null,
   y:window.scrollY,heading:document.getElementById('profileCharacterFamilyHeading').getBoundingClientRect().top
  }));
  expect(picker.snapshot,'Reading snapshot must be retained while the picker is open').not.toBeNull();
  expect(Math.abs(picker.heading-position.top),'Opening the language menu must not move the reading position').toBeLessThanOrEqual(32);
  await clickVisible(control.locator('label.language-option').filter({has:page.locator('input[value="'+lang+'"]')}));
  await expect(page.locator('html')).toHaveAttribute('lang',lang);
  await expect(control).not.toHaveAttribute('open','');
  await expect(card).toHaveAttribute('open','');
  await expect(more).toHaveAttribute('open','');
  await expect(year).not.toHaveAttribute('open','');
  await expect(search).toHaveValue('AndziaARCHmini9');
  await expect(card.locator('tr[data-identity-search-name]:not([hidden])')).toHaveCount(expectedRows);
  await expect(summary.locator('.disclosure-title')).toHaveText(await page.evaluate(()=>uiText('Characters & history')));
  await expect.poll(()=>anchor.evaluate((el,top)=>{
   const actual=el.getBoundingClientRect().top,max=document.scrollingElement.scrollHeight-innerHeight;
   const desired=window.scrollY+actual-top,clamped=Math.max(0,Math.min(max,desired));
   return Math.abs(window.scrollY-clamped);
  },position.top),{message:'Same character heading or nearest reachable scroll position after '+lang}).toBeLessThanOrEqual(32);
  expect(await page.evaluate(()=>location.hash)).toBe(position.hash);
  expect(await page.evaluate(()=>window.scrollY)).toBeGreaterThan(100);
 }
 // Changing remembrance alone must not replace the live disclosure nodes.
 const liveSummary=await summary.elementHandle();
 await clickVisible(control.locator('summary'));
 await clickVisible(control.locator('.language-remember'));await expect(control.locator('[name="remember-language"]')).toBeChecked();
 expect(await liveSummary.evaluate(el=>el.isConnected)).toBe(true);
 await expect(search).toHaveValue('AndziaARCHmini9');
 await expect(more).toHaveAttribute('open','');
 await clickVisible(control.locator('.language-remember'));await expect(control.locator('[name="remember-language"]')).not.toBeChecked();
 expect(await liveSummary.evaluate(el=>el.isConnected)).toBe(true);
 await clickVisible(control.locator('summary'));
 await search.fill('');await expect(more).toHaveAttribute('open','');
 await more.locator(':scope > summary').click();
 await clickVisible(control.locator('summary'));await clickVisible(control.locator('label.language-option').filter({has:page.locator('input[value="de"]')}));
 await expect(more).not.toHaveAttribute('open','');
});

test('optional appearance storage can be withdrawn; pagination stays in memory',async({page})=>{
 await page.emulateMedia({colorScheme:'light'});await page.goto('/?lang=en#players');
 const control=page.locator('#appearanceControl');
 await control.locator('summary').click();
 await control.locator('input[name="appearance"][value="dark"]').check();
 expect(await page.evaluate(()=>localStorage.getItem('am-appearance-remembered'))).toBeNull();
 await control.locator('[name="remember-appearance"]').check();
 expect(await page.evaluate(()=>localStorage.getItem('am-appearance-remembered'))).toBe('dark');
 await control.locator('[name="remember-appearance"]').uncheck();
 expect(await page.evaluate(()=>localStorage.getItem('am-appearance-remembered'))).toBeNull();
 await control.locator('summary').click();
 const next=page.locator('#playerPagination [data-list-page="1"]').first();
 if(await next.count())await next.click();
 expect(await page.evaluate(()=>sessionStorage.getItem('playerPage'))).toBeNull();
 await page.reload();await expect(page.locator('html')).toHaveAttribute('data-appearance','system');
});


test('expanded real character families: both appearances, keyboard, 320px and accessibility',async({page},testInfo)=>{
 test.setTimeout(150000);
 const dir=path.join('screenshots',testInfo.project.name,'character-families');await fs.mkdir(dir,{recursive:true});
 const original=page.viewportSize();
 const findings=[];
 await page.goto('/?lang=en#dashboard');
 // A former combined link must offer both histories rather than silently choose one.
 const split=await page.evaluate(()=>window.ALLIANCE_DATA.assessmentRegistry?.legacyRoutes['Symphоny']||[]);
 if(split.length>1){
  await page.goto('/?lang=en#player/'+encodeURIComponent('Symphоny'));
  await expect(page.locator('#app h1')).toHaveText('Choose an assessment');
  await expect(page.locator('#app .search-result-list a')).toHaveCount(split.length);
  for(const id of split)await expect(page.locator('#app a[href="#player/'+encodeURIComponent(id)+'"]')).toBeVisible();
 }
 for(const theme of ['dark','light']){
  await page.emulateMedia({colorScheme:theme});
  for(const [label,id] of [['large','AndziaCAV'],['uncertain','㋡MonkeyDbroutch'],['transferred','świoniu'],['joint','Symphоny']]){
   await page.goto('/?lang=en#player/'+encodeURIComponent(await publicAssessmentId(page,id)));
   await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
   const card=page.locator('.profile-character-family'),summary=card.locator(':scope > summary');
   await expect(card).not.toHaveAttribute('open','');
   await summary.press('Enter');await expect(card).toHaveAttribute('open','');
   // Current teams may already be open. Do not toggle them closed.
   for(const disclosure of await card.locator('.character-family-disclosure > summary').all()){
    if(await disclosure.isVisible()&&!(await disclosure.evaluate(el=>el.parentElement.open)))await disclosure.press('Enter');
   }
   const checkGeometry=async()=>{
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
    const geometry=await card.evaluate(el=>({width:innerWidth,pairs:[...el.querySelectorAll('.character-family-pair')].filter(n=>n.checkVisibility()&&n.getBoundingClientRect().width>0&&n.getBoundingClientRect().height>0).map(n=>getComputedStyle(n).gridTemplateColumns.split(' ').length),overflow:[...el.querySelectorAll('.character-family-table')].filter(n=>n.getClientRects().length).some(n=>n.scrollWidth-n.clientWidth>2),minSummary:Math.min(...[...el.querySelectorAll('summary')].filter(n=>n.getClientRects().length).map(n=>n.getBoundingClientRect().height))}));
    expect(geometry.pairs,theme+' '+label+' visible column geometry').toEqual(geometry.pairs.map(()=>geometry.width>=768?2:1));
    expect(geometry.overflow).toBe(false);expect(geometry.minSummary).toBeGreaterThanOrEqual(44);
   };
   await checkGeometry();
   // Keyboard traversal may scroll the outer summary behind the sticky navigation
   // while a nested disclosure has focus. Verify focus visibility independently,
   // then scan from a stable, unobscured family entry position in every viewport.
   await expect.poll(()=>page.evaluate(()=>{const el=document.activeElement;if(!el?.closest('.profile-character-family'))return false;const r=el.getBoundingClientRect(),header=document.querySelector('.topbar')?.getBoundingClientRect(),nav=document.querySelector('#app > .in-page-navigation')?.getBoundingClientRect();const top=Math.max(header?.bottom||0,nav?.bottom||0);return r.top>=top-1&&r.bottom<=innerHeight+1;})).toBe(true);
   await summary.evaluate(async el=>{
    // Avoid competing scrollIntoView/scrollBy operations on WebKit.
    for(let i=0;i<5;i++){
     const r=el.getBoundingClientRect(),header=document.querySelector('.topbar')?.getBoundingClientRect(),nav=document.querySelector('#app > .in-page-navigation')?.getBoundingClientRect();
     const top=Math.max(header?.bottom||0,nav?.bottom||0)+8;
     if(r.top>=top&&r.bottom<=innerHeight-4)break;
     window.scrollTo({top:window.scrollY+r.top-top,left:0,behavior:'instant'});
     await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    }
   });
   await expect.poll(()=>summary.evaluate(el=>{const r=el.getBoundingClientRect(),header=document.querySelector('.topbar')?.getBoundingClientRect(),nav=document.querySelector('#app > .in-page-navigation')?.getBoundingClientRect();return r.top>=Math.max(header?.bottom||0,nav?.bottom||0)-1&&r.bottom<=innerHeight+1;})).toBe(true);
   // The participation links immediately above the family can be intersected
   // by sticky navigation at this precise scroll offset. Verify their actual
   // hit areas and move the scan to a stable position if needed; keep the
   // full-document axe checks (including all expanded family descendants).
   const links=await page.locator('.profile-participation-history .participation-event').evaluateAll(nodes=>nodes.filter(n=>n.checkVisibility()).map(n=>({id:n.dataset.eventId,width:n.getBoundingClientRect().width,height:n.getBoundingClientRect().height})));
   expect(links.every(n=>n.width>=24&&n.height>=24),JSON.stringify(links)).toBe(true);
   await summary.evaluate(async el=>{
    for(let i=0;i<5;i++){
     const top=Math.max(document.querySelector('.topbar')?.getBoundingClientRect().bottom||0,document.querySelector('#app > .in-page-navigation')?.getBoundingClientRect().bottom||0);
     const clipped=[...document.querySelectorAll('.profile-participation-history .participation-event')].filter(n=>n.checkVisibility()).map(n=>n.getBoundingClientRect()).filter(r=>r.top<top&&r.bottom>0&&r.bottom>top);
     if(!clipped.length)break;
     window.scrollBy({top:Math.min(...clipped.map(r=>r.top))-top-8,left:0,behavior:'instant'});
     await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    }
   });
   await page.addScriptTag({content:axe.source});
   const result=await page.evaluate(async()=>window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']}}));
   findings.push({theme,label,passes:result.passes.length,violations:result.violations.map(r=>({id:r.id,nodes:r.nodes.map(n=>n.target)})),incomplete:result.incomplete.map(r=>({id:r.id,nodes:r.nodes.map(n=>n.target)}))});
   await fs.writeFile(path.join(dir,'axe-families.json'),JSON.stringify(findings,null,2));
   expect.soft(result.violations.map(r=>({id:r.id,nodes:r.nodes.map(n=>({target:n.target,detail:n.failureSummary}))})),theme+' '+label+' axe').toEqual([]);
   expect.soft(result.incomplete.filter(r=>r.id==='aria-prohibited-attr').map(r=>r.id)).toEqual([]);
   expect(result.passes.length).toBeGreaterThan(0);
   await card.screenshot({path:path.join(dir,theme+'-'+label+'.png'),animations:'disabled'});
   if(label==='large'){await page.setViewportSize({width:320,height:800});await checkGeometry();await page.setViewportSize(original)}
   await summary.press('Enter');await expect(card).not.toHaveAttribute('open','');await expect(summary).toBeFocused();
  }
 }
 await testInfo.attach('character-family-accessibility',{path:path.join(dir,'axe-families.json'),contentType:'application/json'});
});


test('touch search opens profiles and the mobile document cannot pan horizontally',async({page},testInfo)=>{
 test.skip(!testInfo.project.use.hasTouch,'Touch-enabled browser projects only');
 await page.goto('/?lang=en#dashboard');
 const player=await page.evaluate(()=>ALLIANCE_DATA.players.find(p=>p.currentName&&p.events.length));
 const publicId=await publicAssessmentId(page,player.id);
 const input=page.locator('#globalSearch'),popup=page.locator('#globalSearchPopup');
 await input.tap();await input.fill(player.currentName);
 await expect(popup).toBeVisible();
 const option=page.locator('#globalSearchResults [role="option"]').filter({has:page.locator('strong',{hasText:player.currentName})}).first();
 await expect(option).toBeVisible();
 // Emulate the browser ordering which caused the real-device defect:
 // the focused input blurs after touch starts, but before activation.
 // Suppress the synthetic click entirely, as on the affected physical device.
 await option.evaluate(el=>{
  el.addEventListener('pointerdown',()=>document.getElementById('globalSearch').blur(),{once:true});
  document.addEventListener('click',e=>{if(e.target.closest('[data-global-option]')){e.preventDefault();e.stopImmediatePropagation()}},true);
 });
 await option.tap();
 await expect.poll(()=>page.evaluate(()=>location.hash)).toBe('#player/'+encodeURIComponent(publicId));
 await expect(page.locator('#app h1')).toHaveText(player.currentName);
 await expect(popup).toBeHidden();
 for(const width of [320,390,430]){
  await page.setViewportSize({width,height:844});
  for(const route of ['dashboard','players','events','signals','compare','player/'+encodeURIComponent(publicId)]){
   await page.goto('/?lang=en#'+route);
   await expect(page.locator('#app h1')).toBeVisible();
   const geometry=await page.evaluate(async()=>{
    window.scrollTo({left:500,top:0,behavior:'instant'});
    await new Promise(resolve=>requestAnimationFrame(resolve));
    const root=document.documentElement;
    const controls=[...document.querySelectorAll('input,textarea,select,[contenteditable=true]')].filter(el=>el.getClientRects().length).map(el=>({id:el.id||el.className,size:parseFloat(getComputedStyle(el).fontSize)}));
    const result={overflow:root.scrollWidth-root.clientWidth,x:window.scrollX,viewport:visualViewport?.width||innerWidth,layout:root.clientWidth,controls};
    window.scrollTo({left:0,top:0,behavior:'instant'});return result;
   });
   for(const c of geometry.controls)expect(c.size,route+' '+c.id+' focus font').toBeGreaterThanOrEqual(16);
   expect(geometry.overflow,route+' at '+width).toBeLessThanOrEqual(1);
   expect(Math.abs(geometry.x),route+' root horizontal scroll').toBeLessThanOrEqual(1);
   expect(Math.abs(geometry.viewport-geometry.layout),route+' viewport scale').toBeLessThanOrEqual(1);
  }
 }
 await input.tap();await input.fill(player.currentName);await expect(popup).toBeVisible();
 await expect(input).toHaveCSS('font-size','16px');
 // Tap an exposed page point, not a heading legitimately covered by the popup.
 const outside=await page.evaluate(()=>{
  for(let y=innerHeight-30;y>100;y-=20)for(const x of [12,Math.floor(innerWidth/2),innerWidth-12]){
   const el=document.elementFromPoint(x,y);
   if(el&&el.closest('#app')&&!el.closest('a,button,input,select,summary,[role="button"],[onclick]')&&!el.closest('.search-wrap'))return {x,y};
  }
  throw Error('No exposed page point outside search');
 });
 await page.touchscreen.tap(outside.x,outside.y);await expect(popup).toBeHidden();
});


test('C3 header icons and relationship controls activate by mouse keyboard and touch',async({page},testInfo)=>{
 await page.goto('/?lang=en#players');
 const examples=await page.evaluate(()=>{const list=D.assessmentRegistry.assessments.filter(a=>a.profileId!==null),model=a=>profileHeaderModel(a,D.players.find(p=>p.id===a.profileId),D),farm=list.find(a=>a.role==='farm'&&a.period==='current'&&model(a).mainLink),main=model(farm).mainLink,secondary=list.find(a=>a.role==='secondary'&&a.period==='current'),historical=list.find(a=>a.period==='historical'&&model(a).related.length);return {farm:farm.id,main:main.id,secondary:secondary?.id,historical:historical?.id}});
 const touch=!!testInfo.project.use.hasTouch,activate=async el=>{if(touch)await el.tap();else await el.click()};
 const go=async id=>{await page.goto('/?lang=en#player/'+encodeURIComponent(id));await expect(page.locator('.player-profile-header h1')).toBeVisible()};
 const target=async el=>{await expect(el).toBeVisible();const size=await el.boundingBox();expect(size.width).toBeGreaterThanOrEqual(43.5);expect(size.height).toBeGreaterThanOrEqual(43.5)};
 const route=async href=>await expect.poll(()=>page.evaluate(()=>location.hash)).toBe(href);
 const dir=path.join('screenshots',testInfo.project.name,'identity-headers');await fs.mkdir(dir,{recursive:true});
 for(const theme of ['dark','light']){
  await page.emulateMedia({colorScheme:theme});
  for(const [role,id] of [['main',examples.main],['farm',examples.farm],['secondary',examples.secondary],['history',examples.historical]]){
   if(!id)continue;await go(id);const symbol=page.locator('.profile-identity-heading > .profile-role-symbol');
   await expect(symbol).toHaveAttribute('data-profile-symbol',role);await expect(symbol).toHaveCSS('pointer-events','none');
   await expect(symbol.locator('svg')).toHaveCSS('width',(testInfo.project.use.viewport.width<=680?30:32)+'px');
   await page.locator('.player-profile-header').screenshot({path:path.join(dir,theme+'-'+role+'.png'),animations:'disabled'});
  }
  await go(examples.farm);let relation=page.locator('.profile-main-link a');await target(relation);const href=await relation.getAttribute('href');await activate(relation);await route(href);await go(examples.farm);
  relation=page.locator('.profile-main-link a');await relation.focus();await relation.press('Enter');await route(href);
  await go(examples.farm);const compare=page.locator('.page-action-row').getByRole('link',{name:'Compare',exact:true});await target(compare);await activate(compare);await expect.poll(()=>page.evaluate(()=>location.hash.startsWith('#compare?'))).toBe(true);
  await go(examples.farm);const copy=page.locator('.page-action-row').getByRole('button',{name:'Copy page link',exact:true});await target(copy);await activate(copy);await expect(page.locator('.page-action-row .page-share-status')).not.toBeEmpty();
  await go(examples.farm);const disclosure=page.locator('.profile-character-family > summary');await target(disclosure);await activate(disclosure);await expect(page.locator('.profile-character-family')).toHaveAttribute('open','');
  const familyLink=page.locator('.profile-character-family a.player-link:visible').first();if(await familyLink.count()){await target(familyLink);const href=await familyLink.getAttribute('href');await activate(familyLink);await route(href);}
  if(examples.historical){await go(examples.historical);const related=page.locator('.profile-related-link').first();await target(related);const href=await related.getAttribute('href');await activate(related);await route(href);}
 }
});


test('current physical character links exclude former main coverage and activate on all devices',async({page},testInfo)=>{
 await page.goto('/?lang=en#players');
 const ids=await page.evaluate(()=>{const a=D.assessmentRegistry.assessments;return {former:a.find(x=>x.profileId==='świoniu farm').id,current:a.find(x=>x.profileId==='3Andzia3').id,main:a.find(x=>x.profileId==='świoniu').id}});
 const href='#player/'+encodeURIComponent(ids.current),go=async()=>{await page.goto('/?lang=en#player/'+encodeURIComponent(ids.former));await expect(page.locator('.player-profile-header h1')).toBeVisible()};
 const activate=async el=>{if(testInfo.project.use.hasTouch)await el.tap();else await el.click()};
 await go();const links=page.locator('.profile-current-links .profile-related-link');await expect(links).toHaveCount(1);await expect(links).toHaveAttribute('href',href);
 const current=page.locator('.profile-header-current-name a.current-character-name-link');await expect(current).toHaveAttribute('href',href);await expect(current).toContainText('3Andzia3');
 const dimensions=await current.boundingBox();expect(dimensions.width).toBeGreaterThanOrEqual(43.5);expect(dimensions.height).toBeGreaterThanOrEqual(43.5);
 if(!testInfo.project.use.hasTouch){await current.hover();await expect(current).toHaveCSS('text-decoration-line','none')}
 await activate(current);await expect.poll(()=>page.evaluate(()=>location.hash)).toBe(href);
 await go();await current.focus();await current.press('Enter');await expect.poll(()=>page.evaluate(()=>location.hash)).toBe(href);
 await go();await activate(page.locator('.profile-character-family > summary'));const overview=page.locator('.profile-identity-overview a.current-character-name-link');await expect(overview).toHaveAttribute('href',href);await activate(overview);await expect.poll(()=>page.evaluate(()=>location.hash)).toBe(href);
 await page.goto('/?lang=en'+href);const main=page.locator('.profile-main-link a');await expect(main).toBeVisible();if(!testInfo.project.use.hasTouch){await main.hover();await expect(main).toHaveCSS('text-decoration-line','none')}
});

test('current character link resolves selected physical character rather than earlier main assessment keys',async({page},testInfo)=>{
 await page.goto('/?lang=en#player/'+encodeURIComponent('świoniu farm'));
 const result=await page.evaluate(()=>{const a=D.assessmentRegistry.assessments.find(a=>a.profileId==='świoniu farm'),p=D.players.find(p=>p.id===a.profileId),m=profileHeaderModel(a,p,D),current=D.assessmentRegistry.assessments.find(a=>a.profileId==='3Andzia3');return {name:m.physical,related:m.related.map(x=>x.profileId),id:current.id}});
 expect(result.name).toBe('3Andzia3');expect(result.related).toEqual(['3Andzia3']);
 const header=page.locator('.player-profile-header'),link=header.locator('.profile-header-current-name a');
 await expect(link.locator('bdi')).toHaveText('3Andzia3');await expect(link).toHaveAttribute('href','#player/'+result.id);await expect(header.locator('.profile-related-link')).toHaveCount(1);await expect(header.locator('.profile-header-current-name a.profile-related-link')).toHaveCount(1);
 if(testInfo.project.use.hasTouch)await link.tap();else await link.click();
 await expect.poll(()=>page.evaluate(()=>location.hash)).toBe('#player/'+result.id);await expect(page.locator('#app h1')).toHaveText('3Andzia3');
 const main=page.locator('.profile-main-link a');await expect(main).toBeVisible();await main.focus();await expect(main).toHaveCSS('text-decoration-line','none');
 if(!testInfo.project.use.hasTouch){await main.hover();await expect(main).toHaveCSS('text-decoration-line','none');}
 await page.goto('/?lang=en#player/'+encodeURIComponent('świoniu farm'));await page.locator('.profile-header-current-name a').press('Enter');await expect.poll(()=>page.evaluate(()=>location.hash)).toBe('#player/'+result.id);
});


test('character family names link to exact keyed assessment pages including missing profile references',async({page},testInfo)=>{
 await page.goto('/?lang=en#players');
 const examples=await page.evaluate(()=>{
  const a=D.assessmentRegistry.assessments,main=a.find(x=>x.profileId==='Spelaktor'),farm=a.find(x=>x.profileId==='Spelaktorfarm2'),former=a.find(x=>x.profileId==='świoniu farm'),current=a.find(x=>x.profileId==='3Andzia3');
  const key=farm.characterKeys[0],fake={characterKey:key},conflict={...farm,id:'assessment-fixture-conflict'};
  const ambiguous={...D,assessmentRegistry:{...D.assessmentRegistry,assessments:[...a,conflict]}};
  return {main:main.id,farm:farm.id,former:former.id,current:current.id,wrongKey:characterNameAssessment({characterKey:'character-'+'f'.repeat(32)},farm.label,D),wrongExplicitKey:characterNameAssessment({characterKey:'character-'+'f'.repeat(32)},farm.label,D,farm.profileId),ambiguous:characterNameAssessment(fake,farm.label,ambiguous)};
 });
 expect(examples.wrongKey).toBeNull();expect(examples.wrongExplicitKey).toBeNull();expect(examples.ambiguous).toBeNull();
 const go=async id=>{await page.goto('/?lang=en#player/'+encodeURIComponent(id));await expect(page.locator('.player-profile-header h1')).toBeVisible();const disclosure=page.locator('.profile-character-family > summary');if(!await disclosure.evaluate(el=>el.parentElement.open))await disclosure.click()};
 const activate=async el=>{if(testInfo.project.use.hasTouch)await el.tap();else await el.click()};
 const route=async id=>await expect.poll(()=>page.evaluate(()=>location.hash)).toBe('#player/'+encodeURIComponent(id));
 await go(examples.main);
 const farm=page.locator('.character-family-identity a.character-name-link').filter({hasText:'Spelaktorfarm2'}).first();
 await expect(farm).toHaveAttribute('href','#player/'+examples.farm);const size=await farm.boundingBox();expect(size.width).toBeGreaterThanOrEqual(43.5);expect(size.height).toBeGreaterThanOrEqual(43.5);await activate(farm);await route(examples.farm);
 await go(examples.current);
 const former=page.locator('.identity-former-name a.character-name-link').filter({hasText:'świoniu farm'});await expect(former).toHaveAttribute('href','#player/'+examples.former);await former.focus();await former.press('Enter');await route(examples.former);
 await go(examples.current);await activate(page.locator('.identity-former-name a.character-name-link').filter({hasText:'świoniu farm'}));await route(examples.former);
});

test('quality follow-up: identity and footer label contrast, former help and mobile picker',async({page},testInfo)=>{
 test.setTimeout(120000);
 await page.goto('/?lang=en#players');
 const fireball=await page.evaluate(()=>D.assessmentRegistry.assessments.find(a=>a.period==='historical'&&assessmentDisplayName(a)==='Firebаll').id);
 for(const theme of ['dark','light']){
  await page.emulateMedia({colorScheme:theme});await page.goto('/?lang=en#player/'+encodeURIComponent(fireball));
  await page.evaluate(installContrastTools);
  const check=async(selector,context)=>{
   const evidence=await page.locator(selector).evaluateAll(nodes=>{
    const {rgba,luminance}=window.__qaContrastTools();
    return nodes.filter(n=>n.getClientRects().length&&getComputedStyle(n).visibility==='visible').map(el=>{
     const s=getComputedStyle(el),fg=rgba(s.color);let bg=null;
     for(let p=el;p;p=p.parentElement){const c=getComputedStyle(p),b=rgba(c.backgroundColor);if(c.backgroundImage!=='none'||Number(c.opacity)!==1)break;if(b[3]===255){bg=b;break;}if(b[3]!==0)break;}
     const a=luminance(fg),b=bg?luminance(bg):null;
     return {role:el.className||el.tagName,opaque:fg[3]===255,ratio:b===null?null:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
    });
   });
   expect(evidence.length,context+' coverage').toBeGreaterThan(0);
   for(const x of evidence){expect(x.opaque,context+' '+x.role).toBe(true);expect(x.ratio,context+' '+x.role+' opaque background').not.toBeNull();expect(x.ratio,context+' '+x.role+' text contrast').toBeGreaterThanOrEqual(4.5);}
   console.log(context+' '+theme+' computed contrast: '+JSON.stringify(evidence));
  };
  await check('.profile-assessment-context,.profile-relation-copy small,.profile-relation-copy strong,.profile-relation-note,.site-footer-community,.site-footer-links a','identity/footer');
  const help=page.locator('.profile-context-help');await expect(help).toBeVisible();await expect(help).toHaveAccessibleName(/earlier assessment context/);
  const size=await help.boundingBox();expect(size.width).toBeGreaterThanOrEqual(44);expect(size.height).toBeGreaterThanOrEqual(44);
  await help.focus();await expect(page.locator('.chart-hover-tooltip')).toBeVisible();await help.press('Escape');await expect(page.locator('.chart-hover-tooltip')).toBeHidden();
  if(testInfo.project.use.hasTouch){await help.tap();await expect(page.locator('.chart-hover-tooltip')).toBeVisible();const outside=await help.evaluate(el=>{const tip=document.querySelector('.chart-hover-tooltip'),header=el.closest('.player-profile-header');for(const candidate of [header.querySelector('h1'),header,...header.querySelectorAll('p,span,div')]){if(!candidate)continue;const r=candidate.getBoundingClientRect();for(const fy of [.2,.5,.8])for(const fx of [.1,.5,.9]){const x=r.left+r.width*fx,y=r.top+r.height*fy;if(x<1||y<1||x>=innerWidth||y>=innerHeight)continue;const hit=document.elementFromPoint(x,y);if(hit&&header.contains(hit)&&!tip.contains(hit)&&!hit.closest('a,button,input,[data-chart-tip],[role="button"]'))return {x,y};}}return null;});expect(outside,'visible noninteractive point outside the tooltip').not.toBeNull();await page.touchscreen.tap(outside.x,outside.y);await expect(page.locator('.chart-hover-tooltip')).toBeHidden();}
  await page.goto('/?lang=en#compare');await page.evaluate(installContrastTools);
  await page.locator('#compare-a').click();await expect(page.locator('.compare-search-popup:visible')).toBeVisible();
  await check('.compare-search-popup:visible .compare-picker-title strong,.compare-search-popup:visible .global-search-status,.compare-search-popup:visible .global-search-identity small','picker');
  await page.locator('#compare-a').press('Escape');await expect(page.locator('.compare-search-popup:visible')).toHaveCount(0);
 }
});


test('shared component integrity: canonical icons, listing searches and static shell',async({page})=>{
 test.setTimeout(120000);
 await page.goto('/?lang=en#dashboard');
 const ids=await page.evaluate(()=>({event:D.events.at(-1).id,player:assessmentPublicId(D.players[0])}));
 for(const theme of ['dark','light']){
  await page.emulateMedia({colorScheme:theme});
  for(const [route,selector,key] of [
   ['dashboard','.section-action-chevron','chevronRight'],
   ['event/'+encodeURIComponent(ids.event),'.disclosure-chevron','chevronDown'],
   ['players','.classification-filter-chevron','chevronRight'],
   ['player/'+encodeURIComponent(ids.player),'.disclosure-chevron','chevronDown'],
   ['signals','.attention-chevron','chevronRight']
  ]){
   await page.goto('/?lang=en#'+route);
   const icons=page.locator(selector);
   expect(await icons.count(),route).toBeGreaterThan(0);
   const result=await icons.evaluateAll((nodes,key)=>nodes.map(el=>el.innerHTML===(()=>{const template=document.createElement('template');template.innerHTML=signalMetricIcon(key);return template.content.firstElementChild.innerHTML;})()&&el.getAttribute('viewBox')==='0 0 24 24'&&el.getAttribute('aria-hidden')==='true'&&el.getAttribute('focusable')==='false'),key);
   expect(result.every(Boolean),route).toBe(true);
  }
  for(const [route,id] of [['players','playerFilter'],['signals','signalQuery'],['event/'+encodeURIComponent(ids.event),'eventPlayerSearch']]){
   await page.goto('/?lang=en#'+route);
   const input=page.locator('#'+id);await expect(input).toBeVisible();
   await expect(input).toHaveAttribute('type','search');
   await expect(input).toHaveAttribute('data-ui-placeholder','Search players…');
   await expect(input).toHaveAttribute('aria-label',/Search/);
   await expect(page.locator('.listing-search').filter({has:input}).locator('svg')).toHaveCount(1);
  }
  const back=await page.locator('.detail-back-icon').first().evaluate(el=>el.innerHTML);
  for(const route of ['legal.html','privacy.html']){
   await page.goto('/'+route+'?lang=en');
   await expect(page.locator('.topbar')).toHaveAttribute('data-navigation-initialized','true');
   await expect(page.locator('.topbar .nav-btn svg')).toHaveCount(5);
   await expect(page.locator('#globalSearch')).toHaveCount(0);
   await expect(page.locator('.legal-back svg')).toHaveCount(1);
   expect(await page.locator('.legal-back svg').evaluate(el=>el.innerHTML)).toBe(back);
   await expect(page.locator('.site-footer-links [aria-current="page"]')).toHaveCount(1);
   expect(await page.evaluate(()=>typeof window.ALLIANCE_DATA)).toBe('undefined');
  }
 }
});

// Shared full-width segmented controls: audit all live route families, not
// only the player profile. Keep the intentional compact controls intrinsic.
test('full-width segmented controls divide space equally across routes and locales',async({page},testInfo)=>{
 test.setTimeout(180000);
 await page.goto('/?lang=en#players');
 const ids=await page.evaluate(()=>({
  player:D.assessmentRegistry.assessments.find(a=>a.profileId!==null&&a.role==='main'&&a.period==='current').id,
  second:D.assessmentRegistry.assessments.filter(a=>a.profileId!==null&&a.role==='main'&&a.period==='current')[1].id,
  events:D.events.slice(-2).map(e=>e.id)
 }));
 const routes=[
  ['dashboard','.dashboard-assessment-scope .watchlist-filters'],
  ['players','.players-assessment-scope'],
  ['player/'+encodeURIComponent(ids.player),'#profilePeriodOverview .watchlist-filters'],
  ['events','[aria-label] .watchlist-filters, .watchlist-filters'],
  ['event/'+encodeURIComponent(ids.events[1]),'.event-results-head .watchlist-filters'],
  ['compare?'+new URLSearchParams({mode:'players',a:ids.player,b:ids.second}),'.compare-period-control .watchlist-filters'],
  ['compare?'+new URLSearchParams({mode:'events',a:ids.events[0],b:ids.events[1]}),'.compare-evidence-chart .watchlist-filters'],
  ['search?q=Ares','.search-results-scopes']
 ];
 const widthsSeen=new Set();
 const audit=async(lang,theme)=>{
  for(const [route,required] of routes){
   await page.goto('/?lang='+lang+'#'+route);
   // Open the real disclosure before measuring its controls.
   if(route.startsWith('compare?mode=events')){
    const disclosure=page.locator('.compare-quality-details');
    if(!await disclosure.evaluate(el=>el.open))await disclosure.locator('summary').click();
    await expect(disclosure).toHaveAttribute('open','');
   }
   await expect(page.locator(required).first(),route+' expected segmented control').toBeVisible();
   await page.evaluate(()=>document.fonts.ready);
   const report=await page.locator('.watchlist-filters').evaluateAll(groups=>groups.flatMap(el=>{
    const rect=el.getBoundingClientRect();
    if(!rect.width||!rect.height)return [];
    const cs=getComputedStyle(el),parent=el.parentElement,p=getComputedStyle(parent),pr=parent.getBoundingClientRect();
    const available=pr.width-parseFloat(p.paddingLeft)-parseFloat(p.paddingRight)-parseFloat(p.borderLeftWidth)-parseFloat(p.borderRightWidth);
    const directory=el.classList.contains('players-assessment-scope');
    const width=rect.width+(directory?parseFloat(cs.marginLeft)+parseFloat(cs.marginRight):0);
    const compact=el.matches('.mobile-listing-options,.dashboard-assessment-scope .watchlist-filters');
    // A compact desktop comparison period wrapper is itself content-sized.
    const intrinsicWrapper=el.closest('.compare-period-control')&&innerWidth>680;
    const full=!compact&&!intrinsicWrapper&&Math.abs(width-available)<=2;
    const segments=[...el.querySelectorAll(':scope > .watchlist-filter')].map(b=>{
     const r=b.getBoundingClientRect(),s=getComputedStyle(b);
     return {width:r.width,top:r.top,height:r.height,overflow:b.scrollWidth-b.clientWidth,
       start:parseFloat(s.paddingInlineStart),end:parseFloat(s.paddingInlineEnd)};
    });
    return [{name:el.getAttribute('aria-label')||el.getAttribute('aria-labelledby')||el.className,
      classes:el.className,full,compact,basis:cs.getPropertyValue('--segment-basis').trim(),
      width:rect.width,available,segments}];
   }));
   expect(report.length,route).toBeGreaterThan(0);
   for(const g of report){
    const context=[testInfo.project.name,innerWidthLabel(page),lang,theme,route,g.name].join(' / ');
    if(g.compact)expect(g.basis,context+' compact sizing').toBe('auto');
    if(!g.full||g.segments.length<2)continue;
    widthsSeen.add(route.split('?')[0]);
    const widths=g.segments.map(x=>x.width);
    expect(Math.max(...widths)-Math.min(...widths),context+' equal segment width').toBeLessThanOrEqual(1);
    expect(g.segments.every(x=>x.overflow<=1),context+' labels fit').toBe(true);
    expect(g.segments.every(x=>Math.abs(x.start-x.end)<=1),context+' symmetric segment padding').toBe(true);
   }
   if(route==='players'){
    const period=report.find(g=>g.classes.includes('players-period-toggle'));
    const scope=report.find(g=>g.classes.includes('players-assessment-scope'));
    expect(scope?.full,lang+' directory is full width').toBe(true);
    if(page.viewportSize().width<=680)expect(period?.full,lang+' Players period is full width').toBe(true);
   }
   expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),route+' page overflow').toBeLessThanOrEqual(2);
  }
 };
 function innerWidthLabel(page){return page.viewportSize()?.width||'default'}
 const narrow=page.viewportSize().width<=680;
 for(const lang of ['en','de','es','fr','pl'])await audit(lang,'default');
 // Test the opposite appearance without repeating the full locale matrix.
 await page.emulateMedia({colorScheme:'light'});
 await audit('en','light');
 if(narrow)expect(widthsSeen.size).toBeGreaterThanOrEqual(6);
 else expect(widthsSeen.has('players')&&widthsSeen.has('search')).toBe(true);
});
