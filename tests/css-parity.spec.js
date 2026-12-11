// Opt-in duplicate-rule consolidation contract. Both stylesheets load normally in independently rendered, matched documents.
'use strict';
const {test,expect}=require('@playwright/test');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const baseSha=process.env.CSS_PARITY_BASE_SHA;
if(baseSha){
 test('CSS parity: only redundant root rules removed; computed styles unchanged',async({page},testInfo)=>{
  test.setTimeout(240000);
  expect(baseSha).toMatch(/^[a-f0-9]{40}$/i);
  const baseline=execFileSync('git',['show',baseSha+':styles.css'],{encoding:'utf8',maxBuffer:4*1024*1024});
  const candidate=fs.readFileSync('styles.css','utf8');
  await page.goto('/');
  const proof=await page.evaluate(({baseline,candidate})=>{
   const parse=source=>{const style=new CSSStyleSheet();style.replaceSync(source);return [...style.cssRules].map(r=>({type:r.type,text:r.cssText}));};
   const before=parse(baseline),after=parse(candidate),later=new Set(),removed=[];
   let j=after.length-1;
   for(let i=before.length-1;i>=0;i--){
    const r=before[i],next=after[j];
    if(next&&r.type===next.type&&r.text===next.text){
     if(r.type===1)later.add(r.text);
     j--;continue;
    }
    if(r.type!==1||!later.has(r.text))throw new Error('Nonredundant rule changed or removed: '+r.text.slice(0,250));
    removed.push(r.text);
   }
   if(j!==-1)throw new Error('Candidate contains additional or reordered rules');
   return {before:before.length,after:after.length,removed};
  },{baseline,candidate});
  expect(proof.removed.length).toBeGreaterThan(0);
  expect(proof.before-proof.after).toBe(proof.removed.length);
  const data=await page.evaluate(()=>({players:D.players.filter(p=>Number.isFinite(profileSelectedPeriod(p,'all').dnaScore)).slice(0,3).map(p=>String(p.id)),events:D.events.slice(-3).map(e=>String(e.id))}));
  expect(data.players.length).toBe(3);expect(data.events.length).toBe(3);
  const [a,b,c]=data.players,[x,y,z]=data.events;
  const compare=(mode,ids)=>'#compare?'+new URLSearchParams({mode,a:ids[0],b:ids[1],c:ids[2]});
  const routes=['#dashboard','#players','#signals','#events','#player/'+encodeURIComponent(a),'#event/'+encodeURIComponent(z),compare('players',[a,b,c]),compare('events',[x,y,z])];
  const baselinePage=await page.context().newPage();
  const cssPattern='**/styles.css*';
  // Serve both variants through identical network paths. Never replace a live sheet:
  // closed native details can expose different cached layout state after sheet replacement.
  await page.route(cssPattern,route=>route.fulfill({contentType:'text/css; charset=utf-8',body:candidate}));
  await baselinePage.route(cssPattern,route=>route.fulfill({contentType:'text/css; charset=utf-8',body:baseline}));
  const props=['display','position','color','background-color','border-top-color','border-top-width','border-radius','font-size','font-weight','line-height','padding-top','padding-right','padding-bottom','padding-left','margin-top','margin-right','margin-bottom','margin-left','gap','grid-template-columns','width','height','opacity','visibility','overflow-x','cursor','fill','stroke','transform'];
  const snapshot=async(target,theme,route,openAppearance=false)=>{
   // Firefox can preserve hover across navigations and background-tab changes.
   await target.bringToFront();
   await target.emulateMedia({colorScheme:theme,reducedMotion:'reduce'});
   // Unique query per state forces fresh document creation even for hash-only routes.
   await target.goto('/?css-parity='+encodeURIComponent(theme+'-'+route+'-'+openAppearance)+route);
   await expect(target.locator('#app h1')).toBeVisible();
   await expect(target.locator('html')).toHaveAttribute('data-theme',theme);
   if(route.startsWith('#compare?mode=events'))await target.locator('.compare-quality-details summary').click();
   if(openAppearance)await target.locator('#appearanceControl summary').click();
   await expect(target.locator('#appearanceControl')).toHaveJSProperty('open',openAppearance);
   // Clicking disclosures leaves the pointer on their summary. Blur alone does not clear :hover.
   // Park the pointer at the same noninteractive viewport corner for both variants.
   await target.mouse.move(1,1);
   await target.evaluate(async()=>{await document.fonts.ready;document.activeElement?.blur();window.scrollTo(0,0);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
   await expect.poll(()=>target.evaluate(()=>({
    appearanceHover:document.querySelector('#appearanceControl summary').matches(':hover'),
    evidenceHover:!!document.querySelector('.compare-quality-details summary:hover'),
    appHover:!!document.querySelector('#app:hover')
   })),{message:'Both variants must have a neutral pointer state before measuring'}).toEqual({appearanceHover:false,evidenceHover:false,appHover:false});
   return target.evaluate(props=>{
    const nodes=[...document.querySelectorAll('html,body,.topbar,.topbar *,#app,#app *')];
    return nodes.map(el=>{
     const s=getComputedStyle(el),r=el.getBoundingClientRect();
     return {tag:el.tagName,cls:el.getAttribute('class'),values:[...props.map(p=>s.getPropertyValue(p)),r.x,r.y,r.width,r.height]};
    });
   },props);
  };
  let observations=0,states=0;
  try{
   for(const theme of ['dark','light']){
    for(const [route,openAppearance] of [...routes.map(r=>[r,false]),['#dashboard',true]]){
     const actual=await snapshot(page,theme,route,openAppearance),expected=await snapshot(baselinePage,theme,route,openAppearance);
     expect(actual.length).toBeGreaterThan(20);
     expect(actual.map(({tag,cls})=>({tag,cls}))).toEqual(expected.map(({tag,cls})=>({tag,cls})));
     const differences=[];
     for(let i=0;i<actual.length;i++)for(let j=0;j<actual[i].values.length;j++){
      const a=actual[i].values[j],b=expected[i].values[j];
      if(typeof a==='number'?Math.abs(a-b)>.1:a!==b){
       if(differences.length<8)differences.push({node:actual[i].tag,cls:actual[i].cls,property:props[j]||['x','y','rect-width','rect-height'][j-props.length],candidate:a,baseline:b});
      }
     }
     expect(differences,theme+' '+route+' appearance open='+openAppearance).toEqual([]);
     observations+=actual.length;states++;
    }
   }
  }finally{await baselinePage.close();}
  console.log('CSS_PARITY '+JSON.stringify({project:testInfo.project.name,removed:proof.removed,routeThemeStates:states,elementObservations:observations}));
 });
}
