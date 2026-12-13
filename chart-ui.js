// Shared chart presentation, tooltip lifecycle and responsive layout observers.
// Initialize exactly once from app.js after its earlier delegated listeners.
function initializeChartUI(root){
 /* One delegated tooltip layer works across views replaced by app.innerHTML.
    Native textContent prevents event/player names from becoming HTML. */
 const chartTip=document.createElement('div');
 chartTip.className='chart-hover-tooltip';
 chartTip.setAttribute('role','status');
 chartTip.setAttribute('aria-live','off');
 chartTip.hidden=true;
 const tipTitle=document.createElement('div'),tipValue=document.createElement('strong'),tipDetail=document.createElement('small'),tipScrollHint=document.createElement('small');
 tipTitle.className='chart-tip-title';tipValue.className='chart-tip-value';tipDetail.className='chart-tip-detail';
 tipScrollHint.className='chart-tip-scroll-hint';tipScrollHint.textContent=uiText('Scroll for more · Page Up / Down');tipScrollHint.hidden=true;
 chartTip.append(tipTitle,tipValue,tipScrollHint,tipDetail);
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
  const changed=chartTipTarget!==target;
  if(changed){
   chartTipTarget?.classList.remove('is-chart-hovered');
   chartTipTarget=target;target.classList.add('is-chart-hovered');
  }
  tipScrollHint.textContent=uiText('Scroll for more · Page Up / Down');
  tipTitle.textContent=target.dataset.tipTitle||'';
  tipValue.textContent=target.dataset.tipValue||'';
  tipDetail.textContent=target.dataset.tipDetail||'';
  tipDetail.hidden=!tipDetail.textContent;
  tipScrollHint.hidden=true;
  chartTip.hidden=false;
  if(target.matches('button.profile-signals-info,button.pp-info')&&chartTip.scrollHeight>chartTip.clientHeight+1)tipScrollHint.hidden=false;
  if(changed)chartTip.scrollTop=0;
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
  if(chartTipTarget&&chartTipTarget.contains(e.target)&&!chartTipTarget.contains(e.relatedTarget)&&!chartTip.matches(':hover'))hideChartTooltip();
 });
 document.addEventListener('click',e=>{
  if(chartTip.contains(e.target))return;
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
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){chartTouchTarget=null;hideChartTooltip();return}
  // Long methodology help remains readable without moving focus into the
  // tooltip or scrolling the underlying page. Short chart tips are unchanged.
  if(chartTip.hidden||document.activeElement!==chartTipTarget||!chartTipTarget?.matches('button.profile-signals-info,button.pp-info')||chartTip.scrollHeight<=chartTip.clientHeight+1||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
  const step=Math.max(24,chartTip.clientHeight-24);
  if(e.key==='PageDown')chartTip.scrollTop+=step;
  else if(e.key==='PageUp')chartTip.scrollTop-=step;
  else if(e.key==='Home')chartTip.scrollTop=0;
  else if(e.key==='End')chartTip.scrollTop=chartTip.scrollHeight;
  else return;
  e.preventDefault();
 });
 window.addEventListener('scroll',()=>{
  // Keyboard focus can scroll a help button into view. Preserve its open
  // tooltip while the focused control is visible; ordinary chart hover
  // tooltips still dismiss on scroll, and Escape never reopens a tooltip.
  const target=chartTipTarget;
  if(target?.matches('.pp-info,.profile-signals-info,[data-chart-tip].trend-metric-badge')&&document.activeElement===target&&target.isConnected){
   const r=target.getBoundingClientRect();
   if(r.bottom>0&&r.top<window.innerHeight&&r.right>0&&r.left<window.innerWidth){
    placeChartTooltip(target);return;
   }
  }
  hideChartTooltip();
 },{passive:true});
 window.addEventListener('resize',()=>hideChartTooltip());
 function shortEventLabel(name){
  if(typeof uiLanguage==='function'&&uiLanguage()!=='en')return uiEventName(name,true);
  return String(name||'').replace(/^([A-Za-z]{3})[A-Za-z]* (\d{4})$/,(_match,month,year)=>month+" '"+year.slice(2));
 }
 /* Tooltips preserve exact values and explain relative change, rather than
    presenting raw points or entries as misleading percentages. */
 function chartPercentageChange(current,previous,unit='event'){
  if(previous===undefined||previous===null)return unit==='event'?uiText('First recorded event'):'First recorded '+unit;
  const prev=Number(previous),now=Number(current);
  if(!Number.isFinite(prev)||!Number.isFinite(now)||prev===0)return uiText('Change unavailable (previous value: 0)');
  const delta=100*(now-prev)/Math.abs(prev);
  return unit==='event'?uiMessage('vs previous event: {change}',{change:(delta>0?'+':'')+delta.toFixed(1)+'%'}):'vs previous '+unit+': '+(delta>0?'+':'')+delta.toFixed(1)+'%';
 }
 const percentagePointHelp='pp means percentage points: the absolute difference between two percentage values. For example, 60% to 75% is +15 pp, not +15% (relative change is +25%).';
 function chartTooltipAttributes(title,value,detail=''){
  if(/\bpp\b/.test([title,value,detail].join(' '))&&!detail.includes(uiText(percentagePointHelp)))detail=[detail,uiText(percentagePointHelp)].filter(Boolean).join(' · ');
  if(typeof uiText==='function'){
   // Title and value may contain literal governor names; preserve them.
   detail=detail.split(' · ').map(part=>uiText(part)).join(' · ');
  }
  const label=[title,value,detail].filter(Boolean).join(' · ');
  return `data-chart-tip data-tip-title="${esc(title)}" data-tip-value="${esc(value)}" data-tip-detail="${esc(detail)}" aria-label="${esc(label)}"`;
 }
 /* One marker renderer for every line and lollipop chart on every page.
    Regular point: r=3.5, latest: r=5.5, hover ring: r=13, final halo: r=9.
    All radii represent screen pixels, not scale-dependent SVG user units. */
 const chartDotRadius=3.5,chartLatestDotRadius=5.5,chartHoverRingRadius=13;
 const chartLastHaloRadius=9;
 function chartMarkerSvg(x,y,latest,type,outcome='not-comparable'){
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
   +circle('chart-marker-dot '+dot,latest?chartLatestDotRadius:chartDotRadius)
   +(latest&&outcome!=='not-comparable'?'<g class="chart-progression-icon" aria-hidden="true" data-x="'+x+'" data-y="'+y+'" transform="translate('+(x-12)+' '+(y+12)+') scale(.5)">'+signalMetricIcons[outcomeIconKey(outcome)]+'</g>':'');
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
   svg.querySelectorAll('.profile-dna-target,.compare-radar-target').forEach(group=>{
    const label=group.querySelector('.profile-dna-label'),icon=group.querySelector('.profile-dna-icon');
    const spans=Array.from(label.querySelectorAll('tspan'));
    const x=Number(label.getAttribute('x')),y=Number(label.dataset.labelY);
    label.setAttribute('y',String(y));label.style.fontSize=font+'px';
    spans.forEach((span,j)=>{
     span.setAttribute('x',String(x));span.setAttribute('dy',String(j===0?0:lineHeight+(j===2?3:0)));
     span.style.fontSize=font+'px';
    });
    icon.setAttribute('transform','translate('+(x-iconSize/2)+' '+(y-font-gap-iconSize)+') scale('+(iconSize/24)+')');
    const values=group.querySelector('.compare-radar-values');
    if(values){
     const valueFont=Math.max(12,Math.min(20,11/scale));
     values.style.fontSize=valueFont+'px';
     const firstBaseline=y+lineHeight+Math.max(17,valueFont*1.35),rowStep=Math.max(16,valueFont*1.3);
     Array.from(values.children).forEach((row,j)=>{
      const text=row.querySelector('.compare-radar-value'),symbol=row.querySelector('.compare-radar-value-symbol');
      // Center each symbol/value pair as a unit using the actual rendered text width.
      const size=valueFont*.8,space=valueFont*.25;
      row.setAttribute('transform','translate('+x+' '+(firstBaseline+j*rowStep)+')');
      text.setAttribute('x',String((size+space)/2));
      const width=text.getComputedTextLength();
      symbol.setAttribute('transform','translate('+(-(width+space)/2)+' '+(-valueFont*.34)+') scale('+(size/12)+')');
     });
    }
   });
  }
  // The player lollipop chart has more event labels: retain first/middle/last on narrow charts.
  const events=Array.from(svg.querySelectorAll('.metric-axis-event'));
  events.forEach((label,i)=>{
   const sparse=bounds.width<480&&events.length>3;
   label.style.visibility=sparse&&i!==0&&i!==Math.floor((events.length-1)/2)&&i!==events.length-1?'hidden':'';
   label.style.fontSize=String(Math.min(25,11/scale))+'px';
  });
  // Keep the outcome icon a constant 14 CSS pixels; prefer above the point, below near the top edge.
  svg.querySelectorAll('.chart-progression-icon').forEach(icon=>{
   const x=Number(icon.dataset.x),y=Number(icon.dataset.y),size=14/scale,gap=12/scale;
   const top=y-gap-size>=0?y-gap-size:y+gap;
   icon.setAttribute('transform','translate('+(x-size/2)+' '+top+') scale('+(size/24)+')');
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
  root.querySelectorAll('[data-mobile-listing]').forEach(scroll=>{
   syncReviewScrollHint(scroll);reviewScrollObserver?.observe(scroll);
   const table=scroll.querySelector('table');if(table)reviewScrollObserver?.observe(table);
  });
 }
 function bindSvgChartMarkers(){
  bindReviewScrollHints();
  svgChartObserver?.disconnect();
  root.querySelectorAll('svg[data-chart-pixel-markers]').forEach(svg=>{
   normalizeSvgChartMarkers(svg);
   svgChartObserver?.observe(svg);
  });
 }
 window.addEventListener('resize',()=>requestAnimationFrame(bindSvgChartMarkers));
 function resetChartTooltip(){hideChartTooltip();chartTouchTarget=null;}
 return {hideChartTooltip,resetChartTooltip,shortEventLabel,chartPercentageChange,percentagePointHelp,chartTooltipAttributes,chartMarkerSvg,syncReviewScrollHint,bindReviewScrollHints,bindSvgChartMarkers};
}
