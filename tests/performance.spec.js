const { test, expect } = require('@playwright/test');
const fs = require('node:fs/promises');
const path = require('node:path');
const zlib = require('node:zlib');
const {createHash}=require('node:crypto');
const os=require('node:os');

const round=n=>Number.isFinite(n)?Math.round(n*100)/100:null;
const median=values=>{
 const sorted=values.filter(Number.isFinite).sort((a,b)=>a-b);
 if(!sorted.length)return null;
 const i=Math.floor(sorted.length/2);
 return round(sorted.length%2?sorted[i]:(sorted[i-1]+sorted[i])/2);
};
const timingKeys=['responseStartMs','domContentLoadedMs','loadMs','firstContentfulPaintMs','observedLcpMs','observedCls','taskMs','scriptMs','transferBytes','encodedBytes','decodedBytes'];
async function cdpMetrics(cdp){
 const {metrics}=await cdp.send('Performance.getMetrics');
 return Object.fromEntries(metrics.map(m=>[m.name,m.value]));
}
function deltaMs(before,after,key){
 return Number.isFinite(before[key])&&Number.isFinite(after[key])?round((after[key]-before[key])*1000):null;
}
async function sourceSizes(){
 const entries=await Promise.all(['index.html','styles.css','data.js','shared-ui.js','chart-ui.js','analytics.js','compare.js','dashboard.js','events.js','players.js','signals.js','app.js'].map(async file=>{
  const data=await fs.readFile(file);
  return {file,rawBytes:data.length,gzipBytes:zlib.gzipSync(data).length,brotliBytes:zlib.brotliCompressSync(data).length};
 }));
 return entries;
}
async function settle(page){
 await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
}
test('runtime performance baseline @performance',async({browser,browserName},testInfo)=>{
 test.setTimeout(180000);
 expect(browserName).toBe('chromium');
 const use=testInfo.project.use;
 const samples=[],dir=path.join('performance-reports',testInfo.project.name);
 await fs.mkdir(dir,{recursive:true});
 const output=path.join(dir,'runtime-baseline.json');
 const assets=await sourceSizes();
 const dataSha256=createHash('sha256').update(await fs.readFile('data.js')).digest('hex');
 const runner={platform:process.platform,arch:process.arch,node:process.version,cpu:os.cpus()[0]?.model||null,logicalCpus:os.cpus().length,runnerImage:process.env.ImageOS||null,runnerImageVersion:process.env.ImageVersion||null};
 const persist=async()=>{
  const coldMedian=Object.fromEntries(timingKeys.map(key=>[key,median(samples.map(s=>s.cold[key]))]));
  const routeMedian=Object.fromEntries((samples[0]?.routes||[]).map(route=>[route.name,Object.fromEntries(['readyMs','taskMs','scriptMs'].map(key=>[key,median(samples.map(s=>s.routes.find(r=>r.name===route.name)?.[key]))]))]));
  await fs.writeFile(output,JSON.stringify({schemaVersion:1,project:testInfo.project.name,browser:browser.version(),viewport:use.viewport,revision:process.env.GITHUB_SHA||null,dataSha256,runner,environment:'unthrottled local HTTP, serial Chromium, fresh context per sample',observationWindowMsAfterLoad:250,samples,medians:{cold:coldMedian,routes:routeMedian},assets},null,2));
 };
 for(let i=0;i<3;i++){
  const context=await browser.newContext({baseURL:use.baseURL||'http://127.0.0.1:8000',viewport:use.viewport,isMobile:!!use.isMobile,hasTouch:!!use.hasTouch,deviceScaleFactor:use.deviceScaleFactor||1,reducedMotion:'reduce'});
  try{
   const page=await context.newPage();
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{
    window.__lab={lcp:null,cls:0,shifts:[]};
    try{new PerformanceObserver(list=>{for(const e of list.getEntries())window.__lab.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true})}catch{}
    try{new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput){window.__lab.cls+=e.value;if(window.__lab.shifts.length<30){const rect=r=>({x:r.x,y:r.y,width:r.width,height:r.height});window.__lab.shifts.push({value:e.value,startTime:e.startTime,sources:(e.sources||[]).slice(0,5).map(s=>({tag:s.node?.nodeName||null,classes:typeof s.node?.className==='string'?s.node.className.split(/\s+/).slice(0,5):[],previous:rect(s.previousRect),current:rect(s.currentRect)}))});}}}).observe({type:'layout-shift',buffered:true})}catch{}
   });
   const cdp=await context.newCDPSession(page);
   await cdp.send('Performance.enable');
   const start=await cdpMetrics(cdp);
   await page.goto('/',{waitUntil:'load'});
   await expect(page.locator('#app h1')).toHaveText('Alliance Mobilization');
   await settle(page);
   // Deliberate fixed observation window, not a final field LCP/CLS measure.
   await page.waitForTimeout(250);
   const cold=await page.evaluate(()=>{
    const nav=performance.getEntriesByType('navigation')[0];
    const resources=[nav,...performance.getEntriesByType('resource')].filter(Boolean).map(e=>({path:new URL(e.name).pathname,type:e.entryType,initiator:e.initiatorType||'navigation',transferBytes:e.transferSize,encodedBytes:e.encodedBodySize,decodedBytes:e.decodedBodySize,durationMs:e.duration}));
    const paint=performance.getEntriesByType('paint').find(e=>e.name==='first-contentful-paint');
    const sum=key=>resources.reduce((n,r)=>n+(r[key]||0),0);
    return {responseStartMs:nav.responseStart,domContentLoadedMs:nav.domContentLoadedEventEnd,loadMs:nav.loadEventEnd,firstContentfulPaintMs:paint?.startTime??null,observedLcpMs:window.__lab.lcp,observedCls:window.__lab.cls,layoutShiftSources:window.__lab.shifts,transferBytes:sum('transferBytes'),encodedBytes:sum('encodedBytes'),decodedBytes:sum('decodedBytes'),resources};
   });
   const end=await cdpMetrics(cdp);
   cold.taskMs=deltaMs(start,end,'TaskDuration');
   cold.scriptMs=deltaMs(start,end,'ScriptDuration');
   expect(cold.loadMs).toBeGreaterThan(0);
   expect(Number.isFinite(cold.observedCls)).toBe(true);
   expect(cold.layoutShiftSources.length).toBeLessThanOrEqual(30);
   if(cold.observedCls>0.1)console.warn('CLS above lab reference (not a field metric): '+JSON.stringify(cold.layoutShiftSources));
   expect(cold.decodedBytes).toBeGreaterThan(0);
   expect(cold.resources.some(r=>r.path.endsWith('/shared-ui.js'))).toBeTruthy();
   expect(cold.resources.some(r=>r.path.endsWith('/chart-ui.js'))).toBeTruthy();
   expect(cold.resources.some(r=>r.path.endsWith('/analytics.js'))).toBeTruthy();
   expect(cold.resources.some(r=>r.path.endsWith('/app.js'))).toBeTruthy();
   expect(cold.resources.some(r=>r.path.endsWith('/compare.js'))).toBeTruthy();
   expect(cold.resources.some(r=>r.path.endsWith('/dashboard.js'))).toBeTruthy();
   expect(cold.resources.some(r=>r.path.endsWith('/events.js'))).toBeTruthy();
   expect(cold.resources.some(r=>r.path.endsWith('/players.js'))).toBeTruthy();
   expect(cold.resources.some(r=>r.path.endsWith('/signals.js'))).toBeTruthy();
   const data=await page.evaluate(()=>{
    const d=window.ALLIANCE_DATA;
    return {events:d.events.slice(-3).reverse().map(e=>({id:String(e.id),name:e.name})),players:d.players.filter(p=>p.events?.length>=3).slice(0,3).map(p=>({id:String(p.id),name:p.currentName}))};
   });
   expect(data.events.length).toBeGreaterThanOrEqual(2);
   expect(data.players.length).toBeGreaterThanOrEqual(2);
   const compare=(mode,subjects)=>'#compare?'+new URLSearchParams({mode,a:subjects[0].id,b:subjects[1].id,...(subjects[2]?{c:subjects[2].id}:{})});
   const targets=[
    ['events','#events','Events','#eventInsights'],
    ['event-detail','#event/'+encodeURIComponent(data.events[0].id),data.events[0].name,'#eventPlayersTable'],
    ['players','#players','Players','#playersTable'],
    ['player-profile','#player/'+encodeURIComponent(data.players[0].id),data.players[0].name,'#playerEventsTable'],
    ['signals','#signals','Signals','#app h1'],
    ['compare-events',compare('events',data.events),'Compare events','.compact-event-comparison .compare-key-metrics'],
    ['compare-players',compare('players',data.players),'Compare players','.compare-radar'],
    ['dashboard','#dashboard','Alliance Mobilization','#dashboardTopTable']
   ];
   const routes=[];
   for(const [name,hash,heading,selector] of targets){
    const before=await cdpMetrics(cdp);
    await page.evaluate(next=>{window.__routeStart=performance.now();location.hash=next},hash);
    await expect(page.locator('#app h1')).toHaveText(heading);
    await expect(page.locator(selector)).toBeVisible();
    if(name==='compare-events'){
     await expect(page.locator('.compare-key-metric')).toHaveCount(6);
     await expect(page.locator('.compare-key-metric-row')).toHaveCount(6*data.events.length);
     await expect(page.locator('.compare-quality-details')).not.toHaveAttribute('open','');
    }
    await settle(page);
    const readyMs=await page.evaluate(()=>performance.now()-window.__routeStart);
    const after=await cdpMetrics(cdp);
    expect(readyMs).toBeGreaterThanOrEqual(0);
    routes.push({name,readyMs:round(readyMs),taskMs:deltaMs(before,after,'TaskDuration'),scriptMs:deltaMs(before,after,'ScriptDuration')});
   }
   expect(await page.evaluate(()=>performance.getEntriesByType('navigation').length)).toBe(1);
   expect(errors).toEqual([]);
   samples.push({sample:i+1,cold,routes});
   await persist();
  }finally{await context.close()}
 }
 expect(samples).toHaveLength(3);
 // Publish only after all samples are complete, outside all timed intervals.
 // Keep raw artifacts as the authoritative measurement record.
 const report=JSON.parse(await fs.readFile(output,'utf8'));
 const range=values=>{
  const finite=values.filter(Number.isFinite);
  return finite.length?{min:Math.min(...finite),max:Math.max(...finite),count:finite.length}:{min:null,max:null,count:0};
 };
 const coldRanges=Object.fromEntries(timingKeys.map(key=>[key,range(samples.map(s=>s.cold[key]))]));
 const routeRanges=Object.fromEntries(Object.keys(report.medians.routes).map(name=>[name,Object.fromEntries(['readyMs','taskMs','scriptMs'].map(key=>[key,range(samples.map(s=>s.routes.find(r=>r.name===name)?.[key]))]))]));
 const totals=Object.fromEntries(['rawBytes','gzipBytes','brotliBytes'].map(key=>[key,assets.reduce((sum,a)=>sum+a[key],0)]));
 const summary={schemaVersion:1,project:report.project,browser:report.browser,viewport:report.viewport,revision:report.revision,dataSha256,runner,environment:report.environment,observationWindowMsAfterLoad:report.observationWindowMsAfterLoad,sampleCount:samples.length,medians:report.medians,coldRanges,routeRanges,sourceAssetTotals:totals,assets};
 console.log('PERFORMANCE_BASELINE '+JSON.stringify(summary));
 if(process.env.GITHUB_STEP_SUMMARY){
  const show=v=>Number.isFinite(v)?String(v):'Unavailable';
  const lines=['','### Runtime baseline — '+report.project,'','Revision: `'+(report.revision||'local')+'` · Chromium '+report.browser+' · '+report.viewport.width+'×'+report.viewport.height+' · '+samples.length+' samples','','Data SHA-256: `'+dataSha256+'`','','Unthrottled local HTTP, serial fresh contexts; initial 250 ms observation window. Descriptive only, not production or field metrics.','','| Cold metric | Median | Min | Max | Samples |','|---|---:|---:|---:|---:|',...timingKeys.map(key=>'| '+key+' | '+show(report.medians.cold[key])+' | '+show(coldRanges[key].min)+' | '+show(coldRanges[key].max)+' | '+coldRanges[key].count+' |'),'','| Route | Ready (ms) | Task (ms) | Script (ms) |','|---|---:|---:|---:|',...Object.entries(report.medians.routes).map(([name,v])=>'| '+name+' | '+show(v.readyMs)+' | '+show(v.taskMs)+' | '+show(v.scriptMs)+' |'),'','Principal source assets (bytes; compression estimates only): raw '+totals.rawBytes+', gzip '+totals.gzipBytes+', Brotli '+totals.brotliBytes+'.','','Raw samples and per-resource evidence: performance-baseline artifact.',''];
  await fs.appendFile(process.env.GITHUB_STEP_SUMMARY,lines.join('\n')+'\n');
 }
 await testInfo.attach('runtime-baseline',{path:output,contentType:'application/json'});
});

// Isolated warm-session diagnostic. Never instrument the cold/route baseline above.
test('analytical call diagnostics @performance',async({browser,browserName},testInfo)=>{
 test.setTimeout(180000);
 expect(browserName).toBe('chromium');
 const use=testInfo.project.use;
 const functions=['buildPerformanceSignals','profileEventBenchmarks','eventAnalytics','eventDeepRecords','buildHistoricalProfiles','buildRecentProfiles'];
 const samples=[];
 for(let i=0;i<3;i++){
  const context=await browser.newContext({baseURL:use.baseURL||'http://127.0.0.1:8000',viewport:use.viewport,isMobile:!!use.isMobile,hasTouch:!!use.hasTouch,deviceScaleFactor:use.deviceScaleFactor||1,reducedMotion:'reduce'});
  try{
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto('/',{waitUntil:'load'});
   await expect(page.locator('#app h1')).toHaveText('Alliance Mobilization');
   await settle(page);
   const cdp=await context.newCDPSession(page);
   await cdp.send('Performance.enable');
   const data=await page.evaluate(names=>{
    const counters=Object.fromEntries(names.map(name=>[name,{calls:0,inclusiveMs:0}]));
    for(const name of names){
     const original=window[name];
     if(typeof original!=='function')throw new Error('Missing diagnostic target: '+name);
     window[name]=function(...args){
      const start=performance.now();
      counters[name].calls++;
      try{return Reflect.apply(original,this,args);}
      finally{counters[name].inclusiveMs+=performance.now()-start;}
     };
    }
    window.__analyticalProbe={
     reset(){for(const v of Object.values(counters)){v.calls=0;v.inclusiveMs=0;}},
     read(){return structuredClone(counters);}
    };
    // Count child-list mutation records and direct children, not inferred rendering work.
    // A moved node counts as both a removal and insertion. Nested records may overlap.
    const root=document.getElementById('app');
    const empty=()=>({childListRecords:0,addedNodes:0,removedNodes:0,rootRecords:0,rootAddedElements:0,rootRemovedElements:0});
    let mutations=empty();
    const record=records=>{for(const r of records){
     mutations.childListRecords++;
     mutations.addedNodes+=r.addedNodes.length;mutations.removedNodes+=r.removedNodes.length;
     if(r.target===root){
      mutations.rootRecords++;
      mutations.rootAddedElements+=Array.from(r.addedNodes).filter(n=>n.nodeType===1).length;
      mutations.rootRemovedElements+=Array.from(r.removedNodes).filter(n=>n.nodeType===1).length;
     }
    }};
    const observer=new MutationObserver(record);
    observer.observe(root,{childList:true,subtree:true});
    const snapshot=()=>{
     const table=root.querySelector('#eventPlayersTable');
     const rows=table?Array.from(table.tBodies[0].rows):[];
     return {appElements:root.querySelectorAll('*').length,eventResultRows:table?rows.length:null,eventResultUnhiddenRows:table?rows.filter(r=>!r.hidden).length:null};
    };
    window.__renderingProbe={
     reset(){observer.takeRecords();mutations=empty();return snapshot();},
     read(){record(observer.takeRecords());return {...mutations,...snapshot()};}
    };
    return {events:D.events.length,event:D.events.at(-1),player:D.players.find(p=>p.events?.length>=3)||D.players[0]};
   },functions);
   expect(data.events).toBeGreaterThanOrEqual(2);
   expect(data.player).toBeTruthy();
   const actions=[];
   const measure=async(name,action)=>{
    const beforeDom=await page.evaluate(()=>{window.__analyticalProbe.reset();return window.__renderingProbe.reset();});
    const before=await cdpMetrics(cdp);
    await action();
    await settle(page);
    const after=await cdpMetrics(cdp);
    const {calls,dom}=await page.evaluate(()=>({calls:window.__analyticalProbe.read(),dom:window.__renderingProbe.read()}));
    const countDelta=key=>Number.isFinite(before[key])&&Number.isFinite(after[key])?after[key]-before[key]:null;
    const rendering={layoutCount:countDelta('LayoutCount'),styleRecalcCount:countDelta('RecalcStyleCount'),layoutMs:deltaMs(before,after,'LayoutDuration'),styleRecalcMs:deltaMs(before,after,'RecalcStyleDuration'),taskMs:deltaMs(before,after,'TaskDuration'),scriptMs:deltaMs(before,after,'ScriptDuration'),...dom,appElementsBefore:beforeDom.appElements};
    for(const [key,value] of Object.entries(rendering)){
     if(key.startsWith('eventResult')&&value===null)continue;
     expect(Number.isFinite(value)&&value>=0,name+' '+key).toBe(true);
    }
    if(rendering.eventResultRows!==null){
     expect(rendering.eventResultRows,name+': at most one result page in the DOM').toBeLessThanOrEqual(25);
     expect(rendering.eventResultUnhiddenRows,name+': no hidden off-page result rows').toBe(rendering.eventResultRows);
     if(name==='event-detail-query')expect(rendering.eventResultRows).toBe(0);
    }
    for(const key of functions){
     expect(Number.isInteger(calls[key].calls)&&calls[key].calls>=0).toBe(true);
     expect(Number.isFinite(calls[key].inclusiveMs)&&calls[key].inclusiveMs>=0).toBe(true);
    }
    actions.push({name,calls:Object.fromEntries(functions.map(key=>[key,{calls:calls[key].calls,inclusiveMs:round(calls[key].inclusiveMs)}])),rendering});
   };
   const navigate=async(hash,heading)=>{
    await page.evaluate(h=>{location.hash=h},hash);
    await expect(page.locator('#app h1')).toHaveText(heading);
   };
   const clickChoice=async(selector)=>{
    const control=page.locator(selector);
    await control.click();
    await expect(control).toHaveAttribute('aria-pressed','true');
   };
   await measure('signals-route',()=>navigate('#signals','Signals'));
   if(data.events>=4){
    await expect(page.locator('#signalTable')).toBeVisible();
    await measure('signals-scope',async()=>{
     await page.locator('#signalScope').selectOption('assessed');
     await expect(page.locator('#signalScope')).toHaveValue('assessed');
    });
    await measure('signals-query-three-keys',async()=>{
     await page.locator('#signalQuery').pressSequentially('xyz');
     await expect(page.locator('#signalQuery')).toHaveValue('xyz');
    });
    await measure('signals-clear',async()=>{
     await page.locator('#signalListingReset').click();
     await expect(page.locator('#signalQuery')).toHaveValue('');
    });
    await measure('attention-group',()=>clickChoice('[data-attention-group="warning"]'));
   }
   await measure('events-route',()=>navigate('#events','Events'));
   await measure('events-period',()=>clickChoice('[data-event-period="all"]'));
   await measure('events-development',()=>clickChoice('[data-development-mode="placement"]'));
   await measure('events-distribution',()=>clickChoice('#eventInsights [data-event-insight="distributionMode-points"]'));
   await measure('event-detail-route',()=>navigate('#event/'+encodeURIComponent(data.event.id),data.event.name));
   await measure('event-detail-distribution',async()=>{
    await page.locator('details').filter({has:page.locator('#eventDetailDistribution')}).locator('summary').click();
    await clickChoice('#eventDetailDistribution [data-event-insight="distributionMode-points"]');
   });
   await measure('event-detail-query',async()=>{
    await page.locator('#eventPlayerSearch').fill('no-such-player-000000');
    await expect(page.locator('#eventResultsPageInfo')).toHaveText('No results');
   });
   await measure('event-detail-clear',async()=>{
    await page.locator('#eventResultsReset').click();
    await expect(page.locator('#eventPlayerSearch')).toHaveValue('');
   });
   await measure('player-profile-route',()=>navigate('#player/'+encodeURIComponent(data.player.id),data.player.currentName));
   await measure('dashboard-revisit',()=>navigate('#dashboard','Alliance Mobilization'));
   await measure('dashboard-period',()=>clickChoice('[data-dashboard-period="recent"]'));
   const periodAction=actions.at(-1);
   expect(periodAction.rendering.rootRecords,'Dashboard period must not replace application root children').toBe(0);
   expect(periodAction.calls.eventDeepRecords.calls,'Dashboard period must not rebuild independent event records').toBe(0);
   expect(periodAction.calls.eventAnalytics.calls,'Dashboard period must not recompute independent event statistics').toBe(0);
   expect(errors).toEqual([]);
   samples.push({sample:i+1,actions});
  }finally{await context.close();}
 }
 expect(samples).toHaveLength(3);
 const names=samples[0].actions.map(a=>a.name);
 for(const sample of samples)expect(sample.actions.map(a=>a.name)).toEqual(names);
 // After the initial dashboard load the immutable document snapshot already has its report.
 // Guard the eliminated calculation, not timing variability on shared CI hardware.
 for(const sample of samples)for(const action of sample.actions){
  expect(action.calls.buildPerformanceSignals.calls,action.name+': no repeated signal report construction').toBe(0);
 }
 const medians=Object.fromEntries(names.map(name=>[name,Object.fromEntries(functions.map(key=>{
  const values=samples.map(s=>s.actions.find(a=>a.name===name).calls[key]);
  return [key,{calls:median(values.map(v=>v.calls)),inclusiveMs:median(values.map(v=>v.inclusiveMs)),minCalls:Math.min(...values.map(v=>v.calls)),maxCalls:Math.max(...values.map(v=>v.calls))}];
 }))]));
 const runner={platform:process.platform,arch:process.arch,node:process.version,cpu:os.cpus()[0]?.model||null,logicalCpus:os.cpus().length,runnerImage:process.env.ImageOS||null,runnerImageVersion:process.env.ImageVersion||null};
 const report={schemaVersion:1,project:testInfo.project.name,browser:browser.version(),viewport:use.viewport,revision:process.env.GITHUB_SHA||null,dataSha256:createHash('sha256').update(await fs.readFile('data.js')).digest('hex'),runner,environment:'instrumented warm-session Chromium; inclusive nested durations overlap; not baseline timing',samples,medians};
 const renderingMedians=Object.fromEntries(names.map(name=>[name,Object.fromEntries(Object.keys(samples[0].actions.find(a=>a.name===name).rendering).map(key=>{
  const values=samples.map(s=>s.actions.find(a=>a.name===name).rendering[key]).filter(Number.isFinite);
  return [key,{median:median(values),min:values.length?Math.min(...values):null,max:values.length?Math.max(...values):null,count:values.length}];
 }))]));
 const renderingReport={schemaVersion:1,project:report.project,browser:report.browser,viewport:report.viewport,revision:report.revision,dataSha256:report.dataSha256,runner,environment:'instrumented warm session; CDP cumulative counter deltas around actions plus readiness and two animation frames; mutation records count moves twice, not unique elements or layout cost',sampleCount:samples.length,medians:renderingMedians};
 const dir=path.join('performance-reports',testInfo.project.name),output=path.join(dir,'analytical-calls.json');
 await fs.mkdir(dir,{recursive:true});
 await fs.writeFile(output,JSON.stringify(report,null,2));
 console.log('ANALYTICAL_CALL_DIAGNOSTICS '+JSON.stringify({...report,samples:undefined}));
 await testInfo.attach('analytical-calls',{path:output,contentType:'application/json'});
 const renderingOutput=path.join(dir,'rendering-diagnostics.json');
 await fs.writeFile(renderingOutput,JSON.stringify({...renderingReport,samples:samples.map(s=>({sample:s.sample,actions:s.actions.map(a=>({name:a.name,...a.rendering}))}))},null,2));
 console.log('RENDERING_DIAGNOSTICS '+JSON.stringify(renderingReport));
 await testInfo.attach('rendering-diagnostics',{path:renderingOutput,contentType:'application/json'});
});
