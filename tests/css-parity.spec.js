// Opt-in duplicate-rule consolidation contract. Both stylesheets use the same live DOM.
'use strict';
const {test,expect}=require('@playwright/test');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const baseSha=process.env.CSS_PARITY_BASE_SHA;
if(baseSha){
 test('CSS parity: only redundant root rules removed; computed styles unchanged',async({page},testInfo)=>{
  test.setTimeout(120000);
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
  let observations=0;
  for(const theme of ['dark','light']){
   await page.emulateMedia({colorScheme:theme,reducedMotion:'reduce'});
   for(const route of routes){
    await page.goto('/'+route);
    await expect(page.locator('#app h1')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
    if(route.startsWith('#compare?mode=events'))await page.locator('.compare-quality-details summary').click();
    await page.evaluate(async()=>{await document.fonts.ready;document.activeElement?.blur();window.scrollTo(0,0);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
    const result=await page.evaluate(baseline=>{
     const link=document.querySelector('link[rel="stylesheet"][href*="styles.css"]');
     if(!link||!link.sheet||link.sheet.disabled)throw new Error('Active stylesheet unavailable');
     const nodes=[...document.querySelectorAll('html,body,.topbar,.topbar *,#app,#app *')];
     const props=['display','position','color','background-color','border-top-color','border-top-width','border-radius','font-size','font-weight','line-height','padding-top','padding-right','padding-bottom','padding-left','margin-top','margin-right','margin-bottom','margin-left','gap','grid-template-columns','width','height','opacity','visibility','overflow-x','cursor','fill','stroke','transform'];
     const snapshot=()=>nodes.map(el=>{
      const s=getComputedStyle(el),r=el.getBoundingClientRect();
      return [...props.map(p=>s.getPropertyValue(p)),r.x,r.y,r.width,r.height];
     });
     const actual=snapshot(),style=document.createElement('style');style.textContent=baseline;
     let expected;
     try{
      link.after(style);link.sheet.disabled=true;
      expected=snapshot();
     }finally{link.sheet.disabled=false;style.remove();}
     const differences=[];
     for(let i=0;i<nodes.length;i++)for(let j=0;j<actual[i].length;j++){
      const a=actual[i][j],b=expected[i][j];
      if(typeof a==='number'?Math.abs(a-b)>.1:a!==b){
       if(differences.length<8)differences.push({node:nodes[i].tagName,cls:nodes[i].getAttribute('class'),property:props[j]||['x','y','rect-width','rect-height'][j-props.length],candidate:a,baseline:b});
      }
     }
     return {count:nodes.length,differences};
    },baseline);
    expect(result.count).toBeGreaterThan(20);
    expect(result.differences,theme+' '+route).toEqual([]);
    observations+=result.count;
   }
  }
  console.log('CSS_PARITY '+JSON.stringify({project:testInfo.project.name,removed:proof.removed,routeThemeStates:routes.length*2,elementObservations:observations}));
 });
}
