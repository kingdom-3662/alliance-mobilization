const { test, expect } = require('@playwright/test');
const { semanticColor, expectSemanticColor } = require('./semantic-colors.cjs');
const fs = require('node:fs/promises');
const path = require('node:path');

// Independent fixture lookup from the published registry, not the application URL helper.
async function publicAssessmentId(page,id){
 return page.evaluate(id=>window.ALLIANCE_DATA.assessmentRegistry?.assessments.find(a=>a.profileId===String(id))?.id||String(id),id);
}


// Neutral full-page evidence is separate from deliberate interaction-state captures.
async function captureOverview(page, file){
 await page.evaluate(async()=>{
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
  window.scrollTo({top:0,left:0,behavior:'instant'});
  await document.fonts.ready;
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 });
 expect(await page.evaluate(()=>window.scrollY)).toBeLessThanOrEqual(1);
 await page.screenshot({path:file,fullPage:true,animations:'disabled'});
}


test('all current routes render without runtime errors', async ({ page }, testInfo) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('requestfailed', request => errors.push(request.url() + ': ' + request.failure()?.errorText));
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
  });

  await page.goto('/');
  await expect(page.locator('#app h1')).toHaveText('Alliance Mobilization');
  const data = await page.evaluate(() => {
    const d = window.ALLIANCE_DATA;
    const event = d.events.at(-1);
    const player = d.players.find(p => p.events?.length >= 3) || d.players[0];
    return { eventId: event.id, eventName: event.name, playerId: player.id, playerName: player.currentName, eventCount: d.events.length };
  });
  const routes = [
    ['dashboard', '#dashboard', 'Alliance Mobilization', '#dashboardTopTable'],
    ['events', '#events', 'Events', '#eventInsights'],
    ['event-detail', '#event/' + encodeURIComponent(data.eventId), data.eventName, '#eventPlayersTable'],
    ['players', '#players', 'Players', '#playersTable'],
    ['player-profile', '#player/' + encodeURIComponent(data.playerId), data.playerName, '#playerEventsTable'],
    ['signals', '#signals', 'Signals', data.eventCount >= 4 ? '#signalTable' : null],
    ['compare', '#compare', 'Compare players', '#compareSelection'],
  ];
  const output = path.join('screenshots', testInfo.project.name);
  await fs.mkdir(output, { recursive: true });

  for (const [name, hash, heading, selector] of routes) {
    await test.step(name, async () => {
      await page.goto('/' + hash);
      await expect(page.locator('#app h1')).toHaveText(heading);
      if (selector) await expect(page.locator(selector)).toBeVisible();
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      await captureOverview(page,path.join(output,name + '.png'));
      const overflow = await page.evaluate(() => ({
        document: document.documentElement.scrollWidth,
        viewport: document.documentElement.clientWidth
      }));
      // Collect all routes even if an existing layout issue is detected.
      expect.soft(overflow.document, name + ': horizontal page overflow').toBeLessThanOrEqual(overflow.viewport + 2);
    });
  }
  expect(errors, 'Browser errors across tested routes').toEqual([]);
});

test('navigation and shared event distribution controls', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('#app h1')).toHaveText('Alliance Mobilization');
  const menu = page.locator('#mobileMenuButton');
  if (await menu.isVisible()) await menu.click();
  await page.locator('[data-view="events"]').click();
  await expect(page.locator('#app h1')).toHaveText('Events');
  const distribution = page.locator('#eventInsights');
  await distribution.getByRole('button', { name: 'Point share', exact: true }).click();
  await expect(distribution.getByRole('button', { name: 'Point share', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(distribution).toContainText('Share of reconstructed valid points');
  const eventId = await page.evaluate(() => window.ALLIANCE_DATA.events.at(-1).id);
  await page.goto('/#event/' + encodeURIComponent(eventId));
  const analysis = page.locator('details').filter({ has: page.locator('#eventDetailDistribution') });
  await analysis.locator('summary').click();
  const detail = page.locator('#eventDetailDistribution');
  await expect(detail).toBeVisible();
  await expect(detail.getByRole('button', { name: 'Entry share', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await detail.getByRole('button', { name: 'Point share', exact: true }).click();
  await expect(detail).toContainText('Share of reconstructed valid points');
  await page.getByRole('button', { name: 'Below requirement', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Below requirement', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#eventPlayersTable tbody tr[data-below-requirement="false"]:visible')).toHaveCount(0);
  // Workspace state survives navigation, while each event keeps its own filters and distribution.
  const otherId=await page.evaluate(id=>D.events.find(e=>String(e.id)!==String(id))?.id??null,eventId);
  if(otherId!==null){
   await page.goto('/#event/'+encodeURIComponent(otherId));
   await expect(page.getByRole('button',{name:'All players',exact:true})).toHaveAttribute('aria-pressed','true');
   await analysis.locator('summary').click();
   await expect(detail.getByRole('button',{name:'Entry share',exact:true})).toHaveAttribute('aria-pressed','true');
  }
  await page.goto('/#events');
  await expect(distribution.getByRole('button',{name:'Point share',exact:true})).toHaveAttribute('aria-pressed','true');
  await page.goto('/#event/'+encodeURIComponent(eventId));
  await expect(page.getByRole('button',{name:'Below requirement',exact:true})).toHaveAttribute('aria-pressed','true');
  await analysis.locator('summary').click();
  await expect(detail.getByRole('button',{name:'Point share',exact:true})).toHaveAttribute('aria-pressed','true');
  expect(errors).toEqual([]);
});


test('responsive visual foundations', async ({ page }, testInfo) => {
  await page.goto('/');
  await expect(page.locator('#app h1')).toHaveText('Alliance Mobilization');
  await expectSemanticColor(page.locator('html'), 'background-color', '--bg');
  await expect(page.locator('body')).toHaveCSS('background-image', 'none');
  await expectSemanticColor(page.locator('body'), 'background-color', '--bg');

  const compact = testInfo.project.name !== 'desktop';
  const menu = page.locator('#mobileMenuButton');
  const search = page.locator('#globalSearch');
  await expect(search).toBeVisible();
  if (compact) {
    await expect(menu).toBeVisible();
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#mainNavigation')).toBeHidden();
    expect((await search.boundingBox()).width, 'Search remains usable').toBeGreaterThanOrEqual(140);
    await menu.click();
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#mainNavigation')).toBeVisible();
    await menu.click();
    await expect(page.locator('#mainNavigation')).toBeHidden();
  } else {
    await expect(menu).toBeHidden();
    await expect(page.locator('#mainNavigation')).toBeVisible();
  }

  const leaders = page.locator('.dashboard-metric-leader');
  await expect(leaders).toHaveCount(3);
  const boxes = await leaders.evaluateAll(nodes => nodes.map(node => {
    const rect = node.getBoundingClientRect();
    return { top: rect.top, width: rect.width, bottom: rect.bottom };
  }));
  if (testInfo.project.name === 'mobile') {
    expect(boxes[1].top).toBeGreaterThanOrEqual(boxes[0].bottom);
    expect(boxes[2].top).toBeGreaterThanOrEqual(boxes[1].bottom);
  } else {
    expect(Math.max(...boxes.map(b => b.top)) - Math.min(...boxes.map(b => b.top))).toBeLessThan(2);
    expect(Math.max(...boxes.map(b => b.width)) - Math.min(...boxes.map(b => b.width))).toBeLessThan(2);
  }

  await page.goto('/#events');
  await expect(page.locator('#app h1')).toHaveText('Events');
  const metrics = page.locator('.event-integrated-group').first().locator('.event-integrated-metric');
  await expect(metrics).toHaveCount(3);
  const metricBoxes = await metrics.evaluateAll(nodes => nodes.map(node => {
    const rect = node.getBoundingClientRect();
    return { top: rect.top, bottom: rect.bottom, height: rect.height };
  }));
  if (testInfo.project.name === 'mobile') {
    expect(metricBoxes[1].top).toBeGreaterThanOrEqual(metricBoxes[0].bottom);
    expect(metricBoxes[2].top).toBeGreaterThanOrEqual(metricBoxes[1].bottom);
    for (const rect of metricBoxes) expect(rect.height).toBeGreaterThanOrEqual(44);
  } else {
    expect(Math.max(...metricBoxes.map(b => b.top)) - Math.min(...metricBoxes.map(b => b.top))).toBeLessThan(2);
  }
  await expect(metrics.nth(1).locator('.kpi-note')).toBeVisible();
  await metrics.nth(1).click();
  await expect(metrics.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(metrics.nth(1).locator('.kpi-note')).toBeVisible();
  await expect(page.locator('.event-integrated-chart').first()).toBeVisible();
});


test('shared analytical components preserve layout and metric scope', async ({ page }, testInfo) => {
  await page.goto('/');
  await expect(page.locator('#app h1')).toHaveText('Alliance Mobilization');
  await expect(page.locator('#dashboardOverviewHeading,#dashboardAllianceHeading,.dashboard-history-card,.dashboard-alliance-overview-strip')).toHaveCount(0);
  const kpis=page.locator('.dashboard-latest-strip .analytical-kpi');
  await expect(kpis).toHaveCount(4);
  await expect(page.locator('.dashboard-latest-strip .analytical-kpi')).toHaveCount(4);

  const player=await page.evaluate(()=>{
    const d=window.ALLIANCE_DATA;
    return (d.players.find(p=>p.events?.length>=3)||d.players[0]).id;
  });
  await page.goto('/#player/'+encodeURIComponent(await publicAssessmentId(page,player)));
  await expect(page.locator('.profile-recorded-strip .analytical-kpi')).toHaveCount(4);
  const scores=page.locator('.profile-score-strip .performance-score-value');
  await expect(scores).toHaveCount(3);
  const scoreTops=await scores.evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().top));
  expect(Math.max(...scoreTops)-Math.min(...scoreTops)).toBeLessThan(2);

  await page.goto('/#events');
  await expect(page.locator('.profile-recorded-strip .analytical-kpi')).toHaveCount(4);
  const chart=page.locator('.event-integrated-chart .unified-line-chart').first();
  await expect(chart).toBeVisible();
  await expect.poll(async()=>chart.locator('.unified-chart-x').first().evaluate(n=>{
    const svg=n.ownerSVGElement;
    return parseFloat(getComputedStyle(n).fontSize)*svg.getBoundingClientRect().width/svg.viewBox.baseVal.width;
  })).toBeGreaterThanOrEqual(9);
  const original=await chart.getAttribute('aria-label');
  await page.locator('[data-event-period="all"]').click();
  await expect(page.locator('[data-event-period="all"]')).toHaveAttribute('aria-pressed','true');
  await expect(chart).toHaveAttribute('aria-label',original);
  await expect(page.locator('.event-integrated-chart-heading .muted').first()).toHaveText('All recorded events');
});


test('event results search, sorting, pagination and route state', async ({page},testInfo)=>{
 await page.goto('/');
 const data=await page.evaluate(()=>{
  const d=window.ALLIANCE_DATA,e=d.events.at(-1),p=d.players.find(p=>(p.names||[]).length>1&&e.rows.some(r=>r.playerId===p.id));
  return {id:e.id,total:e.rows.length,below:e.rows.filter(r=>Number(r.points)<Number(e.minimumPoints)).length,former:p?.names[0],name:p?.currentName,points:e.rows.map(r=>Number(r.points)).sort((a,b)=>a-b),source:e.rows.slice().sort((a,b)=>a.rank-b.rank).map(r=>[r.rank,r.name,r.points,r.started,r.completed,r.ppq].map(String))};
 });
 for(const route of ['event']){
  await page.goto('/#'+route+'/'+encodeURIComponent(data.id));
  const table=page.locator('#eventPlayersTable'),rows=table.locator('tbody tr:visible'),search=page.locator('#eventPlayerSearch');
  await expect(rows).toHaveCount(Math.min(25,data.total));
  await expect(page.locator('#eventResultsCount')).toHaveText(data.total+' of '+data.total+' matching results');
  if(data.total>25){
   await page.getByRole('button',{name:'Next page',exact:true}).click();
   await expect(page.locator('#eventResultsPageInfo')).toContainText('Showing 26–');
   await rows.first().locator('.player-link').click();
   await expect(page).toHaveURL(/#player\//);
   await page.getByRole('button',{name:/^Back to /}).click();
   await expect(page.locator('#eventResultsPageInfo')).toContainText('Showing 26–');
  }
  const points=table.locator('th[data-col="2"] button');
  await points.click();
  await expect(table.locator('th[data-col="2"]')).toHaveAttribute('aria-sort','ascending');
  const actual=await rows.evaluateAll(rr=>rr.map(r=>Number(r.cells[2].dataset.value)));
  const all=data.points;
  expect(actual).toEqual(all.slice(0,25));
  await points.click();
  expect(await rows.evaluateAll(rr=>rr.map(r=>Number(r.cells[2].dataset.value)))).toEqual(all.slice().reverse().slice(0,25));
  // The compact mobile presentation intentionally hides Rank and quest columns.
  // Exercise all six real header buttons in Full table mode, then restore the
  // original presentation for the remaining filter and empty-state checks.
  const compactToggle=page.locator('[data-mobile-toggle="results"][data-listing-mode="compact"]');
  const restoreCompact=await compactToggle.isVisible()&&await compactToggle.getAttribute('aria-pressed')==='true';
  await enableFullMobileTable(page,'results');
  if(restoreCompact)await expect(page.locator('[data-mobile-listing="results"]')).toHaveAttribute('data-mobile-mode','full');
  // Compare all six columns in both directions against an independent stable sort of source rows.
  const key=(value,col)=>col===1?String(value).trim().toLocaleLowerCase():(Number.isNaN(parseFloat(String(value).trim().replace(/[^0-9.\-]/g,'')))?-Infinity:parseFloat(String(value).trim().replace(/[^0-9.\-]/g,'')));
  const expected=data.source.slice();
  const order=(col,dir)=>expected.sort((a,b)=>{const x=key(a[col],col),y=key(b[col],col);return (x<y?-1:x>y?1:0)*(dir==='asc'?1:-1);});
  order(2,'asc');order(2,'desc');
  for(const col of [0,1,3,4,5,2])for(const dir of ['asc','desc']){
   // Reset the horizontal scroll before each click so the sticky player column
   // cannot cover the Rank header left behind by a previous wide-column sort.
   await page.locator('.event-results-scroll').evaluate(el=>{el.scrollLeft=0;});
   const headerButton=table.locator('th[data-col="'+col+'"] button');
   await expect(headerButton).toBeVisible();
   await headerButton.click({timeout:10000});
   await expect(table.locator('th[data-col="'+col+'"]')).toHaveAttribute('aria-sort',dir==='asc'?'ascending':'descending');
   order(col,dir);
   expect(await table.locator('tbody tr').evaluateAll(rr=>rr.map(r=>Array.from(r.cells,c=>c.dataset.value)))).toEqual(expected.slice(0,25));
   if(data.total>25){
    await page.locator('#eventResultsPagination').getByRole('button',{name:'Next page',exact:true}).click();
    expect(await table.locator('tbody tr').evaluateAll(rr=>rr.map(r=>Array.from(r.cells,c=>c.dataset.value)))).toEqual(expected.slice(25,50));
   }
  }
  if(restoreCompact){
   await compactToggle.click();
   await expect(page.locator('[data-mobile-listing="results"]')).toHaveAttribute('data-mobile-mode','compact');
  }
  await search.fill('no-such-player-000000');
  await expect(table.locator('tbody tr')).toHaveCount(0);
  await expect(rows).toHaveCount(0);
  await expect(page.locator('#eventResultsEmpty')).toBeVisible();
  await page.getByRole('button',{name:'Clear filters',exact:true}).click();
  await expect(rows).toHaveCount(Math.min(25,data.total));
  if(data.former){
   await search.fill(data.former);
   expect(await rows.count()).toBeGreaterThan(0);
   await expect(rows.first()).toBeVisible();
   await search.fill('');
  }
  await page.getByRole('button',{name:'Below requirement',exact:true}).click();
  await expect(rows).toHaveCount(Math.min(25,data.below));
  await expect(table.locator('tbody tr[data-below-requirement="false"]:visible')).toHaveCount(0);
  await page.getByRole('button',{name:'Clear filters',exact:true}).click();
  if(testInfo.project.name!=='desktop'){
   await enableFullMobileTable(page,'results');
   const scroll=page.locator('.event-results-scroll');
   const originalViewport=page.viewportSize();
   for(const width of [...new Set([originalViewport.width,768,320])]){
    await page.setViewportSize({width,height:originalViewport.height});
    await enableFullMobileTable(page,'results');
    await scroll.evaluate(el=>{el.scrollLeft=0});
    const headers=await table.locator('thead th').evaluateAll(cells=>cells.map(cell=>{
     const button=cell.querySelector('button'),icon=button.querySelector('.sort-icon'),range=document.createRange();
     range.selectNodeContents(button.firstChild);
     const labels=[...range.getClientRects()],arrow=icon.getBoundingClientRect(),box=cell.getBoundingClientRect();
     return {label:button.textContent,width:box.width,inside:labels.length>0&&labels.every(r=>r.left>=box.left-1&&r.right<=box.right+1&&r.top>=box.top-1&&r.bottom<=box.bottom+1)&&arrow.left>=box.left-1&&arrow.right<=box.right+1&&arrow.top>=box.top-1&&arrow.bottom<=box.bottom+1,separated:labels.every(r=>r.right<=arrow.left+1)};
    }));
    expect(headers).toHaveLength(6);
    for(const header of headers){expect(header.inside,header.label).toBe(true);expect(header.separated,header.label).toBe(true)}
    for(const header of headers.slice(3))expect(Math.abs(header.width-headers[3].width)).toBeLessThanOrEqual(1);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(2);
   }
   await page.setViewportSize(originalViewport);
   await scroll.evaluate(el=>{el.scrollLeft=0});
   await table.locator('thead').scrollIntoViewIfNeeded();
   const output=path.join('screenshots',testInfo.project.name);
   await fs.mkdir(output,{recursive:true});
   await page.screenshot({path:path.join(output,'event-results-full-headers.png'),animations:'disabled'});
   await scroll.evaluate(el=>{el.scrollLeft=el.scrollWidth});
   await page.screenshot({path:path.join(output,'event-results-full-headers-end.png'),animations:'disabled'});
   await expect(table.locator('th:nth-child(2)')).toHaveCSS('position','sticky');
   const geometry=await scroll.evaluate(el=>{
    el.scrollLeft=0;
    const edge=el.getBoundingClientRect().left+el.clientLeft;
    const header=el.querySelector('th:nth-child(2)');
    const cell=el.querySelector('tbody tr:not([hidden]) td:nth-child(2)');
    const initial=header.getBoundingClientRect().left-edge;
    el.scrollLeft=el.scrollWidth;
    return {initial,scroll:el.scrollLeft,header:header.getBoundingClientRect().left-edge,cell:cell.getBoundingClientRect().left-edge};
   });
   expect(geometry.scroll).toBeGreaterThan(0);
   // A sticky second column reaches the left edge only after scrolling
   // consumes the preceding rank column. Tablets may have less overflow.
   const expected=Math.max(0,geometry.initial-geometry.scroll);
   expect(Math.abs(geometry.header-expected)).toBeLessThan(3);
   expect(Math.abs(geometry.cell-expected)).toBeLessThan(3);
   if(testInfo.project.name==='mobile')expect(geometry.scroll).toBeGreaterThan(geometry.initial);
  }
 }
});


test('shared Players and Signals listing controls', async ({page},testInfo)=>{
 await page.goto('/#players');
 const data=await page.evaluate(()=>({total:window.ALLIANCE_DATA.players.filter(p=>window.ALLIANCE_DATA.assessmentRegistry?.assessments.find(a=>a.profileId===p.id)?.period!=='historical').length,former:window.ALLIANCE_DATA.players.find(p=>(p.names||[]).length>1&&window.ALLIANCE_DATA.assessmentRegistry?.assessments.find(a=>a.profileId===p.id)?.period!=='historical')?.names[0]}));
 const directory=page.locator('.players-period-table-card'),search=directory.locator('#playerFilter'),rows=directory.locator('tbody tr.clickable');
 await expect(directory.locator('#playersListingCount')).toHaveText(data.total+' of '+data.total+' matching profiles');
 await expect(page.locator('.watchlist-mix-header .profile-signals-info')).toHaveAttribute('data-tip-detail',/can exceed 100%.*Classification is not determined by Overall alone.*Not rated means insufficient comparable evidence/);
 await expect(rows).toHaveCount(Math.min(25,data.total));
 if(data.total>25){
  await directory.getByRole('button',{name:'Next page',exact:true}).click();
  await expect(directory.locator('#playersPageInfo')).toContainText('Showing 26–');
  await rows.first().locator('.player-link').click();
  await expect(page).toHaveURL(/#player\//);
  await page.getByRole('button',{name:/^Back to /}).click();
  await expect(directory.locator('#playersPageInfo')).toContainText('Showing 26–');
 }
 if(data.former){await search.fill(data.former);expect(await rows.count()).toBeGreaterThan(0);}
 await search.fill('no-such-player-000000');
 await expect(rows).toHaveCount(0);
 await expect(directory.locator('#playersPageInfo')).toHaveText('No results');
 await directory.getByRole('button',{name:'Clear filters',exact:true}).click();
 await expect(rows).toHaveCount(Math.min(25,data.total));
 const category=page.locator('.classification-filter-row').first();
 await category.click();
 await expect(category).toHaveAttribute('aria-pressed','true');
 await directory.getByRole('button',{name:'Clear filters',exact:true}).click();
 await expect(category).toHaveAttribute('aria-pressed','false');
 await expect(directory.locator('#playersListingReset')).toBeDisabled();
 await page.locator('.players-period-toggle [data-period="recent"]').click();
 await expect(directory.locator('#playersListingCount')).toContainText('matching profiles');
 await expect(page.locator('.watchlist-mix-header .profile-signals-info')).toHaveAttribute('data-tip-detail',/latest three recorded events, not a player’s last three participations/);
 await page.locator('.players-period-toggle [data-period="all"]').click();
 if(testInfo.project.name!=='desktop'){await enableFullMobileTable(page,'directory');await checkListingSticky(directory.locator('.directory-listing-scroll'),'th:nth-child(2)','tbody tr.clickable td:nth-child(2)');}

 await page.goto('/#signals');
 const matrix=page.locator('.signal-matrix');
 if(!await matrix.count())return;
 const query=matrix.locator('#signalQuery'),signalRows=matrix.locator('tbody tr.signal-row');
 const original=await matrix.locator('#signalCount').textContent();
 await matrix.locator('#signalScope').selectOption('assessed');
 await expect(matrix.locator('#signalListingReset')).toBeEnabled();
 const next=matrix.getByRole('button',{name:'Next page',exact:true});
 if(await next.count()){await next.click();await expect(matrix.locator('#signalPageInfo')).toContainText('Showing 26–');}
 await query.fill('no-such-player-000000');
 await expect(signalRows).toHaveCount(0);
 await expect(matrix.locator('#signalPageInfo')).toHaveText('No results');
 await matrix.getByRole('button',{name:'Clear filters',exact:true}).click();
 await expect(matrix.locator('#signalScope')).toHaveValue('signals');
 await expect(query).toHaveValue('');
 await expect(matrix.locator('#signalCount')).toHaveText(original);
 await expect(matrix.locator('#signalListingReset')).toBeDisabled();
 if(testInfo.project.name!=='desktop'&&await signalRows.count()){await enableFullMobileTable(page,'signals');await checkListingSticky(matrix.locator('.signal-listing-scroll'),'.signal-group-head th:first-child','tbody tr.signal-row td:first-child');}
 if(testInfo.project.name==='desktop'){
  const originalViewport=page.viewportSize();
  for(const width of [1280,1440,1920]){
   await page.setViewportSize({width,height:originalViewport.height});
   const scroll=matrix.locator('.signal-listing-scroll');
   await expect.poll(()=>scroll.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(2);
   const layout=await matrix.locator('#signalTable').evaluate(table=>{
    const words=[...table.querySelectorAll('.signal-metric-name>span')];
    const fits=words.every(word=>{const range=document.createRange();range.selectNodeContents(word);const r=range.getBoundingClientRect(),cell=word.closest('th').getBoundingClientRect();return r.left>=cell.left-.5&&r.right<=cell.right+.5&&range.getClientRects().length===1;});
    const rows=[...table.querySelectorAll('tbody tr.signal-row')];
    return {fits,columns:rows.every(row=>row.cells.length===9&&[...row.cells].every(cell=>cell.getBoundingClientRect().width>0)),overflow:document.documentElement.scrollWidth-innerWidth};
   });
   expect(layout.fits).toBe(true);expect(layout.columns).toBe(true);expect(layout.overflow).toBeLessThanOrEqual(2);
  }
  await page.setViewportSize(originalViewport);
 }
});

async function enableFullMobileTable(page,key){
 const button=page.locator('[data-mobile-toggle="'+key+'"][data-listing-mode="full"]');
 if(await button.isVisible()&&await button.getAttribute('aria-pressed')==='false')await button.click();
}
async function checkListingSticky(scroll,headSelector,cellSelector){
 await expect(scroll.locator(headSelector)).toHaveCSS('position','sticky');
 const g=await scroll.evaluate((el,{headSelector,cellSelector})=>{
  el.scrollLeft=0;
  const edge=el.getBoundingClientRect().left+el.clientLeft;
  const head=el.querySelector(headSelector),cell=el.querySelector(cellSelector);
  const initial=head.getBoundingClientRect().left-edge;
  el.scrollLeft=el.scrollWidth;
  return {initial,scroll:el.scrollLeft,head:head.getBoundingClientRect().left-edge,cell:cell.getBoundingClientRect().left-edge};
 },{headSelector,cellSelector});
 expect(g.scroll).toBeGreaterThan(0);
 const expected=Math.max(0,g.initial-g.scroll);
 expect(Math.abs(g.head-expected)).toBeLessThan(3);
 expect(Math.abs(g.cell-expected)).toBeLessThan(3);
}


test('Dashboard latest-event brief, Events development and performance pulse', async ({page})=>{
 await page.goto('/');
 const data=await page.evaluate(()=>{
  const records=eventDeepRecords(),report=buildPerformanceSignals(D),counts=signalOverviewCounts(report);
  const pts=records.map(r=>allianceDevelopmentValue(r,'points')),ranks=records.map(r=>allianceDevelopmentValue(r,'placement'));
  return {points:fmt(pts.at(-1)),bestPoints:fmt(Math.max(...pts.filter(Number.isFinite))),rank:fmt(ranks.at(-1)),bestRank:fmt(Math.min(...ranks.filter(Number.isFinite))),counts:[counts.assessed,counts.up,counts.stable,counts.down].map(fmt),hasSignals:report.events.length>=4};
 });
 const comparison=await page.evaluate(()=>{
  const records=eventDeepRecords(),latest=records.at(-1),previous=records.at(-2);
  const current=allianceDevelopmentValue(latest,'placement'),prior=allianceDevelopmentValue(previous,'placement');
  const delta=current!==null&&prior!==null?prior-current:null;
  return {placement:delta===null?'No comparison':delta===0?'Unchanged':(delta>0?'Up ':'Down ')+Math.abs(delta)+' '+(Math.abs(delta)===1?'place':'places'),tone:delta===null||delta===0?'neutral':delta>0?'positive':'negative',context:previous?'vs. '+previous.event.name:'No preceding event',examples:[[1,3],[3,1],[2,2],[1,2],[2,1]].map(([a,b])=>alliancePlacementChange(a,b))};
 });
 expect(comparison.examples).toEqual(['Up 2 places','Down 2 places','Unchanged','Up 1 place','Down 1 place']);
 const brief=page.locator('.dashboard-latest-card');
 await expect(brief.locator('.kpi-label')).toHaveText(['Alliance points','Alliance placement','Requirement met','Quest completion']);
 await expect(brief.locator('.dashboard-overview-value').nth(0)).toHaveText(data.points);
 await expect(brief.locator('.dashboard-overview-value').nth(1)).toHaveText(data.rank);
 await expect(brief.locator('.kpi-note').nth(1)).toHaveText(comparison.placement+' '+comparison.context);
 await expect(page.locator('#allianceDevelopment-dashboard')).toHaveCount(0);
 await expect(brief.locator('svg.unified-line-chart')).toHaveCount(0);
 const recent=await page.evaluate(()=>eventDeepRecords().slice(-5).map(r=>({name:r.event.name,value:r.metrics.requirementAttainment,formatted:Number.isFinite(r.metrics.requirementAttainment)?performancePercent(r.metrics.requirementAttainment):'Unavailable'})));
 const mini=brief.locator('.dashboard-mini-series');
 await expect(mini.locator('.dashboard-mini-observation')).toHaveCount(recent.length);
 await expect(mini.locator('.dashboard-mini-observation.latest')).toHaveCount(1);
 for(const item of recent)expect(await mini.getAttribute('aria-label')).toContain(item.name+': '+item.formatted);
 await expect(mini.locator('.dashboard-mini-value')).toHaveText(recent.map(item=>item.formatted==='Unavailable'?'—':item.formatted));
 await expect(mini).toHaveAttribute('aria-label',/100% = minimum requirement/);
 await expectSemanticColor(mini.locator('.dashboard-mini-reference'), 'border-top-color', '--chart-reference');
 await expect(brief.locator('.dashboard-mini-reference-caption')).toContainText('100% = minimum requirement');
 const attainmentInfo=brief.locator('.dashboard-attainment-info'),attainmentTooltip=page.locator('.chart-hover-tooltip');
 await expect(attainmentInfo).toHaveAttribute('data-tip-detail',/Average points per valid recorded account entry divided by the event minimum/);
 await expect(attainmentInfo).toHaveAttribute('data-tip-detail',/not the share of players meeting the requirement/);
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 await attainmentInfo.scrollIntoViewIfNeeded();
 await attainmentInfo.focus();
 await expect(attainmentTooltip).toBeVisible();
 await expect(attainmentTooltip).toContainText('125% means the average is 25% above it');
 await page.keyboard.press('Escape');
 await expect(attainmentTooltip).toBeHidden();
 if(await page.evaluate(()=>navigator.maxTouchPoints>0))await attainmentInfo.tap();
 else await attainmentInfo.click();
 await expect(attainmentTooltip).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(attainmentTooltip).toBeHidden();
 const scaled=await mini.locator('.dashboard-mini-track').evaluateAll(nodes=>nodes.map(n=>parseFloat(n.style.getPropertyValue('--mini-height'))));
 const max=Math.max(125,...recent.map(r=>r.value).filter(Number.isFinite));
 for(let i=0;i<recent.length;i++)expect(scaled[i]).toBeCloseTo(Number.isFinite(recent[i].value)?100*recent[i].value/max:0,6);
 for(const track of await page.locator('.leader-progress').all()){await expect(track.locator('.analytical-bar-segment')).toHaveCount(10);await expect(track).toHaveCSS('height','4px');}
 const typeSizes=await brief.locator('.dashboard-overview-value').evaluateAll(nodes=>nodes.map(el=>parseFloat(getComputedStyle(el).fontSize)));
 expect(typeSizes[0]).toBeGreaterThan(Math.max(...typeSizes.slice(1)));
 if(data.hasSignals){
  const pulse=page.locator('.dashboard-pulse-strip .dashboard-overview-value');
  await expect(pulse).toHaveText(data.counts);
  await page.locator('[data-dashboard-period="recent"]').click();
  await expect(pulse).toHaveText(data.counts);
  await expect(brief.locator('.dashboard-overview-value').nth(0)).toHaveText(data.points);
 }
 await page.goto('/#events');
 const events=page.locator('#allianceDevelopment-events');
 await expect(events.locator('[data-development-mode="points"]')).toHaveAttribute('aria-pressed','true');
 await expect(events.locator('.alliance-development-comparison .kpi-label')).toHaveText('Points change');
 await expect(events.locator('.alliance-development-comparison .kpi-note')).toHaveText(comparison.context);
 await expect(events.locator('svg.unified-line-chart')).toBeVisible();
 await expect(events.locator('.alliance-development-latest strong')).toHaveText(data.points);
 await expect(events.locator('.alliance-development-best strong')).toHaveText(data.bestPoints);
 await events.getByRole('button',{name:'Alliance placement',exact:true}).click();
 await expect(events.locator('.alliance-development-latest strong')).toHaveText(data.rank);
 await expect(events.locator('.alliance-development-best strong')).toHaveText(data.bestRank);
 await expect(events.locator('.alliance-development-comparison .kpi-label')).toHaveText('Placement change');
 await expect(events.locator('.alliance-development-comparison strong')).toHaveText(comparison.placement);
 await expect(events.locator('.alliance-development-comparison strong')).toHaveClass(comparison.tone);
 await expect(events.locator('.alliance-development-comparison .kpi-note')).toHaveText(comparison.context);
 const chart=events.locator('.alliance-placement-chart');
 await expect(chart).toBeVisible();
 const ticks=await chart.locator('.unified-chart-y').evaluateAll(nodes=>nodes.map(n=>({rank:Number(n.textContent),y:Number(n.getAttribute('y'))})));
 expect(ticks[0].rank).toBe(1);
 expect(ticks.at(-1).y).toBeGreaterThan(ticks[0].y);
 await page.goto('/#dashboard');
 await expect(brief.locator('.dashboard-overview-value').nth(1)).toHaveText(data.rank);
 await page.locator('.dashboard-latest-context .player-link').click();
 await expect(page).toHaveURL(/#event\//);
 await expect(page.locator('#eventPlayersTable')).toBeVisible();
});

test('shared performance report is built once per document and remains equivalent to fresh analysis',async({page})=>{
 // Test-only interception before app.js initializes, including on a full reload.
 await page.route(/\/analytics\.js(?:\?|$)/,async route=>{
  const response=await route.fetch();
  const body=await response.text();
  await route.fulfill({response,body:body+'\n;window.__signalBuildCalls=0;window.__uncachedSignalBuilder=buildPerformanceSignals;window.buildPerformanceSignals=function(...args){window.__signalBuildCalls++;return window.__uncachedSignalBuilder(...args);};'});
 });
 await page.goto('/#dashboard');
 await expect(page.locator('#app h1')).toHaveText('Alliance Mobilization');
 const snapshot=await page.evaluate(()=>{
  const report=performanceSignalReport();
  window.__initialSignalReport=report;
  return {calls:window.__signalBuildCalls,equal:JSON.stringify(report)===JSON.stringify(window.__uncachedSignalBuilder(D)),serialized:JSON.stringify(report),eventCount:D.events.length};
 });
 expect(snapshot.calls).toBe(1);
 expect(snapshot.equal).toBe(true);
 await page.goto('/#signals');
 await expect(page.locator('#app h1')).toHaveText('Signals');
 if(snapshot.eventCount>=4){
  await page.locator('#signalScope').selectOption('assessed');
  await page.locator('#signalQuery').fill('xyz');
  await page.locator('#signalListingReset').click();
  await page.locator('[data-attention-group="warning"]').click();
 }
 const id=await page.evaluate(()=>D.players[0]?.id??null);
 if(id!==null){
  await page.goto('/#player/'+encodeURIComponent(await publicAssessmentId(page,id)));
  await expect(page.locator('#profilePeriodOverview')).toBeVisible();
 }
 await page.goto('/#dashboard');
 await expect(page.locator('#app h1')).toHaveText('Alliance Mobilization');
 await page.locator('[data-dashboard-period="recent"]').click();
 await expect(page.locator('[data-dashboard-period="recent"]')).toHaveAttribute('aria-pressed','true');
 const after=await page.evaluate(()=>({calls:window.__signalBuildCalls,same:performanceSignalReport()===window.__initialSignalReport,serialized:JSON.stringify(performanceSignalReport())}));
 expect(after.calls).toBe(1);
 expect(after.same).toBe(true);
 expect(after.serialized).toBe(snapshot.serialized);
 await page.reload();
 await expect(page.locator('#app h1')).toHaveText('Alliance Mobilization');
 expect(await page.evaluate(()=>({calls:window.__signalBuildCalls,fresh:window.__initialSignalReport===undefined,equal:JSON.stringify(performanceSignalReport())===JSON.stringify(window.__uncachedSignalBuilder(D))}))).toEqual({calls:1,fresh:true,equal:true});
});

test('Signals prioritizes leadership attention without changing assessments', async ({page},testInfo)=>{
 await page.goto('/#signals');
 const data=await page.evaluate(()=>{
  const report=buildPerformanceSignals(D),a=attentionAssessment(report),c=signalOverviewCounts(report);
  return {hasSignals:report.events.length>=4,counts:attentionGroups.map(g=>fmt(a.groups[g[0]].length)),overview:[c.assessed,c.up,c.stable,c.down].map(fmt),attentionCoverage:'Recent population: '+fmt(a.active)+' players · '+fmt(a.stable)+' with stable signal · '+fmt(a.unavailable)+' without comparable classification or signal',reconciles:Object.values(a.groups).reduce((n,g)=>n+g.length,0)+a.stable+a.unavailable===a.active};
 });
 test.skip(!data.hasSignals,'At least four events required');
 const scope=page.locator('.signal-review-scope'),attention=page.locator('.attention-centre'),overview=page.locator('.signal-overview-strip'),matrix=page.locator('.signal-matrix');
 await expect(scope).toContainText('Latest event:');
 await expect(scope).toContainText('Baseline:');
 await expect(scope).not.toHaveClass(/\bcard\b/);
 await expect(scope).toHaveAttribute('aria-label','Signal comparison period');
 await expect(scope).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
 const period=await page.evaluate(()=>{const e=buildPerformanceSignals(D).events;return {latest:e[3].name,baseline:e.slice(0,3).map(x=>x.name).join(' · ')}});
 await expect(scope.locator('.signal-period-item').first()).toHaveText('Latest event: '+period.latest);
 await expect(scope.locator('.signal-period-item').last()).toHaveText('Baseline: '+period.baseline);
 await expect(attention.locator('.attention-coverage')).toHaveText(data.attentionCoverage);
 expect(data.reconciles).toBe(true);
 await expect(attention.locator('.table-head .muted')).toContainText('check player context before acting');
 const attentionHelp=attention.locator('.profile-signals-info').first();
 await expect(attentionHelp).toHaveAttribute('data-tip-detail',/Below expectations means Inconsistent Performer or Underperformer; meeting expectations means Reliable, Strong or Elite Performer/);
 await expect(attentionHelp).toHaveAttribute('data-tip-detail',/Stable means both assessments are comparable and the signal is strictly between −5 and \+5 pp; it does not mean expectations are met/);
 await expect(attentionHelp).toHaveAttribute('data-tip-detail',/neither establishes that a player needs no support/);
 await expect(attentionHelp).toHaveAttribute('data-tip-detail',/not verified kingdom membership.*No new score or automatic penalty/);
 await expect(attentionHelp).toHaveAccessibleName(/Attention centre methodology.*No new score or automatic penalty/);
 const originalViewport=page.viewportSize();
 for(const width of [...new Set([originalViewport.width,320])]){
  await page.setViewportSize({width,height:originalViewport.height});
  const geometry=await attention.locator('.attention-centre-heading').evaluate(el=>{
   const title=el.querySelector('h2').getBoundingClientRect(),subtitle=el.querySelector('.muted').getBoundingClientRect(),help=el.querySelector('button').getBoundingClientRect(),header=el.getBoundingClientRect();
   return {titleBottom:title.bottom,subtitleTop:subtitle.top,subtitleBottom:subtitle.bottom,subtitleRight:subtitle.right,helpTop:help.top,helpBottom:help.bottom,helpLeft:help.left,helpRight:help.right,helpWidth:help.width,helpHeight:help.height,headerRight:header.right};
  });
  expect(geometry.titleBottom).toBeLessThanOrEqual(geometry.subtitleTop+1);
  expect(geometry.helpLeft).toBeGreaterThanOrEqual(geometry.subtitleRight-1);
  expect(geometry.helpTop).toBeLessThan(geometry.subtitleBottom);
  expect(geometry.helpBottom).toBeGreaterThan(geometry.subtitleTop);
  expect(geometry.helpRight).toBeLessThanOrEqual(geometry.headerRight+1);
  expect(geometry.helpWidth).toBeGreaterThanOrEqual(24);
  expect(geometry.helpHeight).toBeGreaterThanOrEqual(24);
 }
 await page.setViewportSize(originalViewport);
 await attentionHelp.scrollIntoViewIfNeeded();
 await attentionHelp.focus();
 await expect(page.locator('.chart-hover-tooltip')).toBeVisible();
 await expect(page.locator('.chart-hover-tooltip .chart-tip-detail')).toContainText('neither establishes that a player needs no support');
 await page.keyboard.press('Escape');
 await expect(page.locator('.chart-hover-tooltip')).toBeHidden();
 // Use real methodology content at a short, narrow layout viewport.
 await page.setViewportSize({width:320,height:400});
 await attentionHelp.evaluate(el=>el.blur());
 await attentionHelp.scrollIntoViewIfNeeded();
 await attentionHelp.focus();
 const longTip=page.locator('.chart-hover-tooltip');
 await expect(longTip).toBeVisible();
 const tipBounds=await longTip.evaluate(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,overflow:el.scrollHeight-el.clientHeight,scroll:el.scrollTop}});
 expect(tipBounds.left).toBeGreaterThanOrEqual(7);
 expect(tipBounds.top).toBeGreaterThanOrEqual(7);
 expect(tipBounds.right).toBeLessThanOrEqual(313);
 expect(tipBounds.bottom).toBeLessThanOrEqual(393);
 expect(tipBounds.overflow).toBeGreaterThan(0);
 expect(tipBounds.scroll).toBe(0);
 await expect(longTip.locator('.chart-tip-scroll-hint')).toBeVisible();
 const helpOutput=path.join('screenshots',testInfo.project.name);
 await fs.mkdir(helpOutput,{recursive:true});
 await page.screenshot({path:path.join(helpOutput,'methodology-help-320-start.png'),animations:'disabled'});
 const pageScroll=await page.evaluate(()=>scrollY);
 await page.keyboard.press('PageDown');
 await expect.poll(()=>longTip.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
 await page.keyboard.press('End');
 await expect.poll(()=>longTip.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThanOrEqual(1);
 await expect(attentionHelp).toBeFocused();
 expect(await page.evaluate(()=>scrollY)).toBe(pageScroll);
 await page.screenshot({path:path.join(helpOutput,'methodology-help-320-end.png'),animations:'disabled'});
 await page.keyboard.press('PageUp');
 await expect.poll(()=>longTip.evaluate(el=>el.scrollTop)).toBeLessThan(tipBounds.overflow);
 await page.keyboard.press('Home');
 await expect.poll(()=>longTip.evaluate(el=>el.scrollTop)).toBe(0);
 await page.keyboard.press('End');
 await page.keyboard.press('Escape');
 await expect(longTip).toBeHidden();
 await attentionHelp.evaluate(el=>el.blur());
 await attentionHelp.focus();
 await expect(longTip).toBeVisible();
 await expect.poll(()=>longTip.evaluate(el=>el.scrollTop)).toBe(0);
 // A click originating within the help content must not dismiss it.
 await longTip.locator('.chart-tip-title').dispatchEvent('click');
 await expect(longTip).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(longTip).toBeHidden();
 await page.setViewportSize(originalViewport);
 await attentionHelp.evaluate(el=>el.blur());
 await expect(page.locator('.signal-summary-card .assessment-coverage')).toContainText('Baseline-qualified population: three eligible baseline results');
 const order=await page.evaluate(()=>['.signal-review-scope','.attention-centre','.signal-overview-strip','.signal-matrix'].map(s=>document.querySelector(s).getBoundingClientRect().top));
 expect(order[0]).toBeLessThan(order[1]);
 expect(order[1]).toBeLessThan(order[2]);
 expect(order[2]).toBeLessThan(order[3]);
 await expect(attention.locator('.attention-count')).toHaveText(data.counts);
 await expect(overview.locator('.dashboard-overview-value')).toHaveText(data.overview);
 const groups=attention.locator('[data-attention-group]');
 const selectedGroup=attention.locator('.attention-groups [data-attention-group][aria-pressed="true"]');
 const modeControls=attention.locator('[data-mobile-toolbar="attention"]');
 const selectedMode=modeControls.locator('[data-listing-mode][aria-pressed="true"]');
 const modeTable=attention.locator('[data-mobile-listing="attention"]');
 const initialMode=await modeTable.getAttribute('data-mobile-mode');
 await expect(groups).toHaveCount(4);
 await expect(selectedMode).toHaveCount(1);
 await expect(selectedMode).toHaveAttribute('data-listing-mode',initialMode);
 for(let i=0;i<4;i++){
  await groups.nth(i).click();
  await expect(groups.nth(i)).toHaveAttribute('aria-pressed','true');
  // Attention group and table view are independent single-choice controls.
  await expect(selectedGroup).toHaveCount(1);
  await expect(selectedMode).toHaveCount(1);
  await expect(selectedMode).toHaveAttribute('data-listing-mode',initialMode);
  await expect(modeTable).toHaveAttribute('data-mobile-mode',initialMode);
  await expect(attention.locator('.attention-list-head')).toContainText('Suggested action:');
  const expected=await page.evaluate(key=>attentionAssessment(buildPerformanceSignals(D)).groups[key].length,await groups.nth(i).getAttribute('data-attention-group'));
  await expect(attention.locator('.attention-table tbody a.player-link')).toHaveCount(expected);
 }
 await page.locator('.in-page-navigation').getByRole('button',{name:'Signal matrix',exact:true}).click();
 await expect(page).toHaveURL(/#signals$/);
 await expect(matrix.locator('#signalMatrixHeading')).toBeFocused();
 const details=matrix.locator('.signal-method');
 await expect(details).not.toHaveAttribute('open','');
 await details.locator('summary').click();
 await expect(details).toHaveAttribute('open','');
 await expect(details).toContainText('10 percentage points');
 await expect(details).toContainText('the baseline does not skip missed events');
 await expect(matrix.locator('.signal-metric-heading').filter({hasText:/Event\s*participation/})).toHaveAttribute('data-tip-detail',/previous three alliance events and the latest event/);
 await expect(details).toContainText('±5 percentage points (pp)');
 await expect(details).toContainText('not a difference between two displayed Overall scores');
 await expect(details).toContainText('points and attainment share one weight');
 const cappedExample=await page.evaluate(()=>{
  const metric=signalMetrics.find(m=>m.key==='points');
  const result=signalCompare(metric,150,180);
  const presentation=signalPresentation({metrics:{points:result}},metric);
  return {baseline:result.baseline,latest:result.latest,delta:result.delta,displayDelta:result.displayDelta,change:presentation.change,detail:presentation.detail};
 });
 expect(cappedExample).toMatchObject({baseline:100,latest:100,delta:20,displayDelta:0});
 expect(cappedExample.change).toMatch(/^\+20(?:\.0)? pp$/);
 expect(cappedExample.detail).toContain('Previous 3 displayed score: 100%');
 expect(cappedExample.detail).toContain('Latest displayed score: 100%');
 expect(cappedExample.detail).toMatch(/Displayed score change: [+-]?0(?:\.0)? pp/);
 await expect(matrix.locator('tbody .signal-row td:nth-child(5) .signal-marker').first()).toHaveAttribute('data-tip-detail',/Previous 3 displayed score:.*Latest displayed score:/);
 await details.locator('summary').click();
 await expect(details).not.toHaveAttribute('open','');
 const compact=await page.evaluate(()=>innerWidth<=900);
 if(compact){
  const previousGroup=await selectedGroup.getAttribute('data-attention-group');
  await modeControls.locator('[data-listing-mode="compact"]').click();
  await expect(selectedGroup).toHaveCount(1);
  await expect(selectedGroup).toHaveAttribute('data-attention-group',previousGroup);
  await expect(selectedMode).toHaveAttribute('data-listing-mode','compact');
  await enableFullMobileTable(page,'attention');
  await expect(selectedGroup).toHaveAttribute('data-attention-group',previousGroup);
  await expect(selectedMode).toHaveAttribute('data-listing-mode','full');
  for(let i=0;i<4;i++){
   await groups.nth(i).click();
   await expect(selectedGroup).toHaveCount(1);
   await expect(selectedMode).toHaveCount(1);
   await expect(selectedMode).toHaveAttribute('data-listing-mode','full');
   await expect(modeTable).toHaveAttribute('data-mobile-mode','full');
   const table=attention.locator('.attention-table');
   if(await table.locator('tbody a.player-link').count()){
    const width=await table.locator('tbody tr:first-child td:first-child').evaluate(el=>el.getBoundingClientRect().width);
    expect(width).toBeGreaterThanOrEqual(130);
    const scroll=attention.locator('.attention-listing-scroll');
    if(await scroll.evaluate(el=>el.scrollWidth>el.clientWidth+2))await checkListingSticky(scroll,'thead th:first-child','tbody tr:first-child td:first-child');
   }
  }
 }
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
 expect(overflow).toBeLessThanOrEqual(2);
 // Attention selection and matrix filters are independent and survive route revisits.
 const selectedKey=await selectedGroup.getAttribute('data-attention-group');
 await matrix.locator('#signalScope').selectOption('assessed');
 await matrix.locator('#signalQuery').fill('no-such-player-000000');
 await expect(matrix.locator('#signalPageInfo')).toHaveText('No results');
 await expect(selectedGroup).toHaveAttribute('data-attention-group',selectedKey);
 await page.goto('/#dashboard');
 await expect(page.locator('#app h1')).toHaveText('Alliance Mobilization');
 await page.goto('/#signals');
 await expect(selectedGroup).toHaveAttribute('data-attention-group',selectedKey);
 await expect(matrix.locator('#signalScope')).toHaveValue('assessed');
 await expect(matrix.locator('#signalQuery')).toHaveValue('no-such-player-000000');
 await expect(matrix.locator('#signalPageInfo')).toHaveText('No results');
 await matrix.locator('#signalListingReset').click();
 await expect(matrix.locator('#signalScope')).toHaveValue('signals');
 await expect(matrix.locator('#signalQuery')).toHaveValue('');
 await expect(selectedGroup).toHaveAttribute('data-attention-group',selectedKey);
 await expect(overview.locator('.dashboard-overview-value')).toHaveText(data.overview);
});

test('player profile prioritizes assessment and preserves independent development and history', async ({page},testInfo)=>{
 await page.goto('/');
 const data=await page.evaluate(()=>{
  const report=buildPerformanceSignals(D);
  const player=D.players.find(p=>p.events.length>=3&&performanceMomentum(report.entries.find(e=>String(e.player.id)===String(p.id))))||D.players.find(p=>p.events.length>=3)||D.players[0];
  const momentum=performanceMomentum(report.entries.find(e=>String(e.player.id)===String(player.id)));
  const format=v=>Number.isFinite(v)?signalSigned(v,' pp'):'—';
  return {id:player.id,historyCount:player.events.length,requirementHistory:playerRequirementHistory(player).map(e=>({event:e.event,value:performancePercent(e.percentage)})),overall:format(momentum?.value),components:[format(momentum?.reliability),format(momentum?.contribution)],events:report.events.map(e=>e.name),scores:['all','recent'].map(period=>{const p=profileSelectedPeriod(player,period);return [p.dnaScore,p.reliabilityScore,p.contributionScore].map(v=>Number.isFinite(v)?v.toFixed(1)+' / 100':'—')})};
 });
 await page.goto('/#player/'+encodeURIComponent(await publicAssessmentId(page,data.id)));
 const assessment=page.locator('#profilePeriodOverview'),development=page.locator('.profile-development'),recorded=page.locator('.profile-recorded-overview'),history=page.locator('.profile-event-history');
 const order=await page.evaluate(()=>['#profilePeriodOverview','.profile-development','.profile-recorded-overview','.profile-event-history'].map(s=>document.querySelector(s).getBoundingClientRect().top));
 for(let i=1;i<order.length;i++)expect(order[i]).toBeGreaterThan(order[i-1]);
 const findings=assessment.locator('.profile-findings'),radar=assessment.locator('.profile-metric-detail');
 expect(await radar.evaluate((el)=>Boolean(el.compareDocumentPosition(el.parentElement.querySelector('.profile-findings'))&Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
 const layout=await assessment.locator('.profile-period-analysis').evaluate(el=>{
  const r=el.querySelector('.profile-metric-detail').getBoundingClientRect(),f=el.querySelector('.profile-findings').getBoundingClientRect();
  return {compact:innerWidth<=760,radar:{left:r.left,top:r.top,bottom:r.bottom,right:r.right},findings:{left:f.left,top:f.top}};
 });
 if(layout.compact)expect(layout.findings.top).toBeGreaterThanOrEqual(layout.radar.bottom-1);
 else expect(layout.findings.left).toBeGreaterThanOrEqual(layout.radar.right-1);
 await expect(radar).toBeVisible();
 const signal=development.locator('.profile-development-signal');
 await expect(signal.locator('.performance-score-value')).toHaveText(data.overall);
 await expect(signal.locator('[data-signal-component]')).toHaveText(data.components);
 if(data.overall!=='—')await expect(signal.locator('.profile-signal-explanation')).toContainText('not a difference between two displayed Overall scores');
 for(const name of data.events.length>=4?data.events:[])await expect(signal.locator('.profile-signal-scope')).toContainText(name);
 const requirementChart=development.locator('.player-requirement-line');
 if(data.requirementHistory.length){
  await expect(requirementChart).toBeVisible();
  await expect(requirementChart.locator('.chart-tooltip-target')).toHaveCount(data.requirementHistory.length);
  await expect(requirementChart.locator('.chart-series-line')).toHaveCount(data.requirementHistory.length>1?1:0);
  await expect(requirementChart.locator('.player-lollipop-stem')).toHaveCount(0);
  await expect(requirementChart.locator('.unified-chart-y').first()).toHaveText('0%');
  const chartLabel=await requirementChart.getAttribute('aria-label');
  for(const record of data.requirementHistory)expect(chartLabel).toContain(record.event+': '+record.value);
 }
 const developmentText=await development.innerText(),recordedText=await recorded.innerText(),historyText=await history.innerText();
 for(const [i,period] of ['all','recent'].entries()){
  await assessment.locator('[data-profile-period="'+period+'"]').click();
  await expect(assessment.locator('[data-profile-period="'+period+'"]')).toHaveAttribute('aria-pressed','true');
  await expect(assessment.locator('.profile-score-strip .performance-score-value')).toHaveText(data.scores[i]);
  await expect(assessment.locator('.player-performance-profile .profile-signals-info')).toHaveAttribute('data-tip-detail',period==='recent'?/latest three recorded events, not a player’s last three participations/:/first eligible result through the latest alliance event/);
  await expect(assessment.locator('.profile-classification-title')).toHaveAttribute('data-tip-detail',/can exceed 100%.*Classification is not determined by Overall alone.*Not rated means insufficient comparable evidence/);
  const participation=assessment.locator('.profile-dna-target').filter({hasText:/Event\s*participation/});
  if(await participation.count())await expect(participation).toHaveAttribute('data-tip-detail',period==='recent'?/including missed events in that fixed window/:/events since the first eligible recorded result/);
  expect(await development.innerText()).toBe(developmentText);
  expect(await recorded.innerText()).toBe(recordedText);
  expect(await history.innerText()).toBe(historyText);
 }
 const rows=history.locator('tbody tr');
 await expect(rows).toHaveCount(data.historyCount);
 const values=await rows.locator('td:first-child').evaluateAll(nodes=>nodes.map(el=>Number(el.dataset.value)));
 expect(values).toEqual(values.slice().sort((a,b)=>b-a));
 if(testInfo.project.name!=='desktop'&&data.historyCount){
  await enableFullMobileTable(page,'profile');
  const scroll=history.locator('.profile-history-scroll');
  const width=await rows.first().locator('td:first-child').evaluate(el=>el.getBoundingClientRect().width);
  expect(width).toBeGreaterThanOrEqual(142);
  if(await scroll.evaluate(el=>el.scrollWidth>el.clientWidth+2))await checkListingSticky(scroll,'thead th:first-child','tbody tr:first-child td:first-child');
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
 // Each player retains a separate assessment period across same-document navigation.
 const other=await page.evaluate(id=>D.players.find(p=>String(p.id)!==String(id))?.id??null,data.id);
 if(other!==null){
  await page.goto('/#player/'+encodeURIComponent(await publicAssessmentId(page,other)));
  await expect(assessment.locator('[data-profile-period="all"]')).toHaveAttribute('aria-pressed','true');
  await page.goto('/#player/'+encodeURIComponent(await publicAssessmentId(page,data.id)));
  await expect(assessment.locator('[data-profile-period="recent"]')).toHaveAttribute('aria-pressed','true');
  await expect(assessment.locator('.profile-score-strip .performance-score-value')).toHaveText(data.scores[1]);
  await expect(page.locator('.compare-entry')).toHaveAttribute('href',/period=recent/);
 }
});

test('clean primary navigation and contextual detail Back', async ({page},testInfo)=>{
 await page.goto('/');
 const data=await page.evaluate(()=>{
  const d=window.ALLIANCE_DATA,p=d.players.find(p=>p.events?.length>=3)||d.players[0],e=d.events.at(-1);
  return {player:p.id,name:p.currentName,event:e.id};
 });
 const primary=['dashboard','events','players','signals','compare'];
 await expect(page.locator('#mainNavigation .nav-btn')).toHaveCount(5);
 await expect(page.locator('#mainNavigation a.nav-btn')).toHaveCount(5);
 expect(await page.locator('#mainNavigation .nav-btn').evaluateAll(nodes=>nodes.map(n=>n.dataset.view))).toEqual(primary);
 for(const route of primary){
  await page.goto('/#'+route);
  await expect(page.locator('#app .back')).toHaveCount(0);
  await expect(page.locator('[data-view="'+route+'"]')).toHaveAttribute('aria-current','page');
  await expect(page.locator('[data-view="'+route+'"]')).toHaveAttribute('href','#'+route);
  await expect(page.locator('#mainNavigation a[aria-current="page"]')).toHaveCount(1);
 }
 if(testInfo.project.name!=='desktop'){
  await page.locator('#mobileMenuButton').click();
  await expect(page.locator('#mainNavigation')).toBeVisible();
  for(const icon of await page.locator('#mainNavigation .nav-btn .signal-metric-icon').all())await expect(icon).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#mainNavigation')).toBeHidden();
  await expect(page.locator('#mobileMenuButton')).toBeFocused();
 }else{
  for(const icon of await page.locator('#mainNavigation .nav-btn .signal-metric-icon').all())await expect(icon).toBeVisible();
 }
 await page.goto('/#players');
 await page.reload();
 const search=page.locator('#playerFilter');
 await search.fill(data.name);
 const row=page.locator('#playersTable tbody tr.clickable').first();
 await expect(row).toBeVisible();
 await row.click();
 await expect(page.getByRole('button',{name:'Back to Players'})).toBeVisible();
 await page.getByRole('button',{name:'Back to Players'}).click();
 await expect(page).toHaveURL(/#players$/);
 await expect(search).toHaveValue(data.name);
 await page.evaluate(id=>{location.hash='player/'+encodeURIComponent(id)},data.player);
 await expect(page.getByRole('button',{name:'Back to Players'})).toBeVisible();
 await page.evaluate(()=>{location.hash='signals'});
 await expect(page.locator('#app h1')).toHaveText('Signals');
 await page.evaluate(id=>{location.hash='player/'+encodeURIComponent(id)},data.player);
 await expect(page.getByRole('button',{name:'Back to Signals'})).toBeVisible();
 await page.getByRole('button',{name:'Back to Signals'}).click();
 await expect(page).toHaveURL(/#signals$/);
 await page.goForward();
 await expect(page.getByRole('button',{name:'Back to Signals'})).toBeVisible();
 for(const [route,label] of [['event','Events']]){
  await page.goto('/#'+route+'/'+encodeURIComponent(data.event));
  await page.reload();
  await expect(page.getByRole('button',{name:'Back to '+label,exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Back to '+label,exact:true}).click();
  await expect(page).toHaveURL(/#events$/);
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
});

test('percentage point help and semantic signal dimension icons', async ({page})=>{
 await page.goto('/');
 const data=await page.evaluate(()=>{
  const report=buildPerformanceSignals(D),p=D.players.find(p=>performanceMomentum(report.entries.find(e=>String(e.player.id)===String(p.id))))||D.players[0];
  return {id:p.id,hasSignals:report.events.length>=4};
 });
 if(data.hasSignals){
  await expect(page.locator('.dashboard-pulse .pp-info')).toHaveAttribute('data-tip-detail',/absolute difference/);
  await page.goto('/#signals');
  await expect(page.locator('.signal-matrix .pp-info')).toHaveAttribute('data-tip-detail',/60% to 75% is \+15 pp/);
  await expect(page.locator('.attention-table .pp-info')).toBeVisible();
 }
 await page.goto('/#player/'+encodeURIComponent(await publicAssessmentId(page,data.id)));
 const card=page.locator('.profile-development-signal');
 const info=card.locator('.pp-info'),tooltip=page.locator('.chart-hover-tooltip');
 const geometry=await card.evaluate(el=>{
  const bounds=el.getBoundingClientRect(),style=getComputedStyle(el);
  const left=bounds.left+parseFloat(style.borderLeftWidth)+parseFloat(style.paddingLeft);
  const right=bounds.right-parseFloat(style.borderRightWidth)-parseFloat(style.paddingRight);
  const sections=['.profile-signal-heading','.profile-signal-dimensions','.profile-signal-scope'].map(selector=>{const r=el.querySelector(selector).getBoundingClientRect();return {left:r.left,right:r.right}});
  const columns=[...el.querySelectorAll('.profile-signal-dimension')].map(e=>e.getBoundingClientRect().width);
  return {left,right,sections,columns};
 });
 for(const section of geometry.sections){
  expect(Math.abs(section.left-geometry.left)).toBeLessThan(2);
  expect(Math.abs(section.right-geometry.right)).toBeLessThan(2);
 }
 expect(Math.abs(geometry.columns[0]-geometry.columns[1])).toBeLessThan(2);
 await expect(info).toHaveAttribute('data-tip-detail',/relative change is \+25%/);
 // Let route scroll restoration complete before interacting with the
 // offscreen help control; exercise actual keyboard and pointer behavior.
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 await info.scrollIntoViewIfNeeded();
 await info.focus();
 await expect(info).toBeFocused();
 await expect(tooltip).toBeVisible();
 await expect(tooltip).toContainText('60% to 75% is +15 pp');
 await expect(info).toHaveClass(/is-chart-hovered/);
 await page.keyboard.press('Escape');
 await expect(tooltip).toBeHidden();
 await expect(info).not.toHaveClass(/is-chart-hovered/);
 // Reopen using the actual input method on each device.
 if(await page.evaluate(()=>navigator.maxTouchPoints>0))await info.tap();
 else await info.click();
 await expect(tooltip).toBeVisible();
 await expect(tooltip).toContainText('relative change is +25%');
 await page.keyboard.press('Escape');
 await expect(tooltip).toBeHidden();
 for(const key of ['reliability','contribution']){
  const dimension=card.locator('.profile-signal-dimension.'+key);
  const colors=await dimension.evaluate(el=>({label:getComputedStyle(el).color,icon:getComputedStyle(el.querySelector('svg')).color,value:getComputedStyle(el.querySelector('strong')).color}));
  expect(colors.icon).toBe(colors.label);
  expect(colors.value).toBe(colors.label);
 }
 const badge=page.locator('.profile-requirement-history .trend-metric-badge[data-chart-tip]');
 if(await badge.count())await expect(badge).toHaveAttribute('data-tip-detail',/percentage points/);
 const markers=page.locator('.player-requirement-line [data-chart-tip]');
 if(await markers.count()>1)await expect(markers.nth(1)).toHaveAttribute('data-tip-detail',/percentage points/);
});

test('final review: readable radar, accessible sort state and compact table continuity', async ({page},testInfo)=>{
 await page.goto('/');
 const data=await page.evaluate(()=>{
  const p=D.players.find(p=>{const a=profileSelectedPeriod(p,'all');return a&&a.eligible!==false&&a.count>=(a.minimumEvents??profileMinimumEvents)});
  return {id:p?.id,axes:p?profileSelectedPeriod(p,'all').axes.map(a=>({label:a.label,value:Number.isFinite(a.score)?a.score.toFixed(1)+'%':'not rated'})):[]};
 });
 const top=page.locator('#dashboardTopTable');
 await expect(top.locator('th[data-col="2"]')).toHaveAttribute('aria-sort','descending');
 await enableFullMobileTable(page,'dashboard');
 const reliability=top.locator('th[data-col="3"] button');
 await reliability.click();
 await expect(top.locator('th[data-col="3"]')).toHaveAttribute('aria-sort','descending');
 await reliability.click();
 await expect(top.locator('th[data-col="3"]')).toHaveAttribute('aria-sort','ascending');
 const before=await top.locator('tbody tr').allTextContents();
 if(await top.locator('tbody .player-link').count()){
  if(testInfo.project.name!=='desktop')await checkListingSticky(page.locator('.dashboard-history-scroll'),'thead th:nth-child(2)','tbody tr:first-child td:nth-child(2)');
  await top.locator('tbody .player-link').first().click();
  await page.getByRole('button',{name:'Back to Dashboard',exact:true}).click();
  await expect(top.locator('th[data-col="3"]')).toHaveAttribute('aria-sort','ascending');
  expect(await top.locator('tbody tr').allTextContents()).toEqual(before);
 }
 if(data.id){
  await page.goto('/#player/'+encodeURIComponent(await publicAssessmentId(page,data.id)));
  const radar=page.locator('.profile-dna-chart');
  await expect(radar.locator('.profile-dna-label')).toHaveCount(6);
  await expect.poll(()=>radar.evaluate(svg=>{
   const scale=svg.getBoundingClientRect().width/svg.viewBox.baseVal.width;
   return Math.min(...[...svg.querySelectorAll('.profile-dna-label,.profile-dna-value')].map(e=>parseFloat(getComputedStyle(e).fontSize)*scale));
  })).toBeGreaterThanOrEqual(10.5);
  const label=await radar.getAttribute('aria-label');
  for(const a of data.axes)expect(label).toContain(a.label+' '+a.value);
  const bounds=await radar.evaluate(svg=>{const v=svg.viewBox.baseVal;return {width:v.width,height:v.height,boxes:Array.from(svg.querySelectorAll('.profile-dna-label')).map(e=>{const b=e.getBBox();return {x:b.x,y:b.y,right:b.x+b.width,bottom:b.y+b.height}})}});
  expect(bounds.width).toBe(420);expect(bounds.height).toBe(380);
  for(const b of bounds.boxes){expect(b.x).toBeGreaterThanOrEqual(-1);expect(b.right).toBeLessThanOrEqual(bounds.width+1);expect(b.y).toBeGreaterThanOrEqual(-1);expect(b.bottom).toBeLessThanOrEqual(bounds.height+1)}
  const history=page.locator('#playerEventsTable');
  await expect(history.locator('th[data-col="0"]')).toHaveAttribute('aria-sort','descending');
  await history.locator('th[data-col="2"] button').click();
  await expect(history.locator('th[data-col="2"]')).toHaveAttribute('aria-sort','ascending');
  await expect(history.locator('th[data-col="0"]')).toHaveAttribute('aria-sort','none');
 }
 await page.goto('/#events');
 await enableFullMobileTable(page,'events');
 const scroll=page.locator('.event-history-scroll');
 await expect(scroll).toHaveAttribute('tabindex','0');
 await expect(scroll).toHaveAttribute('aria-label','Scrollable alliance event history');
 const eventSort=scroll.locator('[data-event-history-sort="0"]');
 await expect(scroll.locator('th').first()).toHaveAttribute('aria-sort','descending');
 const overflow=await scroll.evaluate(el=>el.scrollWidth>el.clientWidth+2);
 const hint=page.locator('.event-history>.listing-scroll-hint');
 if(testInfo.project.name==='mobile')expect(overflow).toBe(true);
 if(overflow){
  await expect(hint).toBeVisible();
  if(testInfo.project.name!=='desktop')await checkListingSticky(scroll,'thead th:first-child','tbody tr:first-child td:first-child');
 }else{
  await expect(hint).toBeHidden();
  const geometry=await scroll.evaluate(el=>({width:el.clientWidth,table:el.querySelector('table').getBoundingClientRect().width}));
  expect(geometry.table).toBeLessThanOrEqual(geometry.width+2);
  if(testInfo.project.name!=='desktop')await expect(scroll.locator('thead th:first-child')).toHaveCSS('position','sticky');
 }
 const previous=await scroll.evaluate(el=>el.scrollLeft);
 await eventSort.click();
 await expect(scroll.locator('th').first()).toHaveAttribute('aria-sort','ascending');
 expect(Math.abs(await scroll.evaluate(el=>el.scrollLeft)-previous)).toBeLessThan(3);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
});

test('analytical clarity: scope, attainment reference and coverage match existing data', async ({page})=>{
 await page.goto('/');
 const data=await page.evaluate(()=>{
  const report=buildPerformanceSignals(D),counts=signalOverviewCounts(report),event=D.events.at(-1),m=eventAnalytics(event);
  const p=D.players.find(p=>playerRequirementHistory(p).length>=2)||D.players[0];
  const history=playerRequirementHistory(p);
  return {id:p.id,eventId:event.id,previous:history.at(-2)?.event,latest:history.at(-1)?.event,attainment:history.length?performancePercent(history.at(-1).percentage):'—',coverage:counts.assessed+' of '+report.entries.length+' baseline-qualified players assessed',unavailable:counts.unavailable,questExcluded:m.invalidQuestRows,questValue:Number.isFinite(m.questCompletion)?m.questCompletion.toFixed(1)+'%':'—'};
 });
 await expect(page.locator('.dashboard-pulse .assessment-coverage')).toContainText(data.coverage);
 await expect(page.locator('.dashboard-pulse .assessment-coverage')).toContainText(data.unavailable+' unavailable');
 await page.goto('/#signals');
 await expect(page.locator('.signal-summary-card .assessment-coverage')).toContainText(data.coverage);
 await page.goto('/#players');
 await expect(page.locator('.watchlist-mix-card .assessment-coverage')).toContainText('not rated');
 await expect(page.locator('#playersTable th[data-col="5"]')).toContainText('Attainment (%)');
 await page.goto('/#player/'+encodeURIComponent(await publicAssessmentId(page,data.id)));
 const history=page.locator('.profile-requirement-history');
 await expect(history.locator('h3')).toHaveText('Requirement attainment');
 if(data.latest){
  await expect(history).toContainText(data.attainment);
  await expect(history.locator('.attainment-reference-line')).toHaveAttribute('data-reference-value','100');
  await expectSemanticColor(history.locator('.attainment-reference-line'), 'stroke', '--chart-reference');
  await expectSemanticColor(history.locator('.attainment-reference-key'), 'border-top-color', '--chart-reference');
  await expect(history.locator('.chart-metric-foot')).toContainText('100% = minimum requirement');
 }
 if(data.previous){
  await expect(history.locator('.chart-metric-foot')).toContainText('Change vs. '+data.previous);
  await expect(history.locator('.trend-metric-badge')).toHaveAttribute('data-tip-detail',new RegExp('Compared with '+data.previous));
 }
 await page.goto('/#events');
 // The permanent Events experience exposes the record and comparison scope
 // in Alliance development rather than the retired original event cards.
 const records=await page.evaluate(()=>{
  const observations=eventDeepRecords(),valid=observations.map(r=>allianceDevelopmentValue(r,'points')).filter(Number.isFinite);
  const best=valid.length?Math.max(...valid):null;
  const bestEvents=best===null?[]:observations.filter(r=>allianceDevelopmentValue(r,'points')===best);
  const previous=observations.at(-2);
  return {best:best===null?'—':fmt(best),bestNote:bestEvents.length?bestEvents.at(-1).event.name+(bestEvents.length>1?' · '+bestEvents.length+' tied events':''):'No valid record',comparison:previous?'vs. '+previous.event.name:'No preceding event'};
 });
 const alliance=page.locator('#allianceDevelopment-events');
 await expect(alliance.locator('[data-development-mode="points"]')).toHaveAttribute('aria-pressed','true');
 await expect(alliance.locator('.alliance-development-best .kpi-label')).toHaveText('All-time best');
 await expect(alliance.locator('.alliance-development-best strong')).toHaveText(records.best);
 await expect(alliance.locator('.alliance-development-best .kpi-note')).toHaveText(records.bestNote);
 await expect(alliance.locator('.alliance-development-comparison .kpi-label')).toHaveText('Points change');
 await expect(alliance.locator('.alliance-development-comparison .kpi-note')).toHaveText(records.comparison);
 await expect(page.locator('#eventProfileOverview .profile-period-header .muted').first()).toContainText('KPI values');
 await expect(page.locator('#eventProfileOverview .event-profile-note')).toContainText('Select a metric');
 await expect(page.locator('#eventProfileOverview .event-profile-note')).toContainText('not normalized player scores');
 await page.locator('#eventProfileOverview [data-event-period="recent"]').click();
 await expect(page.locator('#eventProfileOverview .event-profile-note')).toContainText('Equal-weighted event averages (not pooled totals)');
 await page.locator('#eventProfileOverview [data-event-period="latest"]').click();
 await page.goto('/#event/'+encodeURIComponent(data.eventId));
 await expect(page.locator('[aria-labelledby="eventDetailPerformanceHeading"] .profile-period-header .muted')).toContainText('no normalized player scores');
 await expect(page.locator('.event-intelligence-quality p.muted')).toContainText('Active scoring share is not membership participation');
 await expect(page.locator('.event-intelligence-quality p.muted')).toContainText('can exceed 100%');
 const quest=page.locator('.event-profile-metrics>div').filter({has:page.locator('.kpi-label',{hasText:/^Quest completion$/})});
 await expect(quest.locator('strong')).toHaveText(data.questValue);
 if(data.questExcluded>0)await expect(quest.locator('.kpi-note')).toContainText(data.questExcluded+' excluded');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
});

test('mobile priority listings expose the essential values and retain full data and state',async ({page},testInfo)=>{
 await page.goto('/');
 const data=await page.evaluate(()=>({eventId:D.events.at(-1).id,hasSignals:D.events.length>=4}));
 const cases=[
  ['/#dashboard','dashboard','tbody tr.clickable td:nth-child(2)','tbody tr.clickable td:nth-child(3)','tbody tr.clickable td:nth-child(4)'],
  ['/#players','directory','tbody tr.clickable td:nth-child(2)','tbody tr.clickable td:nth-child(3)','tbody tr.clickable td:nth-child(4)'],
  ['/#event/'+encodeURIComponent(data.eventId),'results','tbody tr:not([hidden]) td:nth-child(2)','tbody tr:not([hidden]) td:nth-child(3)','tbody tr:not([hidden]) td:nth-child(4)'],
  ['/#events','events','tbody tr:first-child td:first-child','tbody tr:first-child td:nth-child(3)','tbody tr:first-child td:nth-child(4)']
 ];
 if(data.hasSignals){cases.push(['/#signals','attention','tbody tr:first-child td:first-child','tbody tr:first-child td.attention-signal','tbody tr:first-child td:nth-child(2)']);cases.push(['/#signals','signals','tbody tr.signal-row td:first-child','tbody tr.signal-row .aggregate-signal-cell','tbody tr.signal-row .signal-cell']);}
 const mobile=testInfo.project.name==='mobile';
 for(const [route,key,identity,priority,secondary] of cases){
  await page.goto(route);
  const scroll=page.locator('[data-mobile-listing="'+key+'"]'),full=page.locator('[data-mobile-toggle="'+key+'"][data-listing-mode="full"]'),compact=page.locator('[data-mobile-toggle="'+key+'"][data-listing-mode="compact"]');
  await expect(scroll).toBeVisible();
  if(testInfo.project.name==='desktop'){await expect(full).toBeHidden();await expect(compact).toBeHidden();continue}
  await expect(full).toBeVisible();await expect(compact).toBeVisible();
  if(!mobile){await expect(full).toHaveAttribute('aria-pressed','true');await compact.click()}
  await expect(compact).toHaveAttribute('aria-pressed','true');
  await expect(full).toHaveAttribute('aria-pressed','false');
  await expect(page.locator('[data-mobile-toolbar="'+key+'"] .mobile-listing-description')).toHaveText('Essential columns only.');
  if(await scroll.locator(priority).count()){
   await expect(scroll.locator(identity).first()).toBeVisible();
   await expect(scroll.locator(priority).first()).toBeVisible();
   await expect(scroll.locator(secondary).first()).toBeHidden();
   const geometry=await scroll.evaluate((el,selectors)=>{
    const bounds=el.getBoundingClientRect();
    const cells=selectors.map(s=>{const r=el.querySelector(s).getBoundingClientRect();return {left:r.left-bounds.left,right:r.right-bounds.left}});
    return {width:bounds.width,overflow:el.scrollWidth-el.clientWidth,cells};
   },[identity,priority]);
   expect(geometry.overflow).toBeLessThanOrEqual(2);
   for(const cell of geometry.cells){expect(cell.left).toBeGreaterThanOrEqual(-1);expect(cell.right).toBeLessThanOrEqual(geometry.width+1)}
   const rowCount=await scroll.locator('tbody tr:visible').count();
   const priorityValue=await scroll.locator(priority).first().textContent();
   await full.click();
   await expect(full).toHaveAttribute('aria-pressed','true');
   await expect(compact).toHaveAttribute('aria-pressed','false');
   await expect(page.locator('[data-mobile-toolbar="'+key+'"] .mobile-listing-description')).toHaveText('All columns shown.');
   await expect(scroll.locator(secondary).first()).toBeVisible();
   expect(await scroll.locator('tbody tr:visible').count()).toBe(rowCount);
   expect(await scroll.locator(priority).first().textContent()).toBe(priorityValue);
   await compact.click();
   await expect(compact).toHaveAttribute('aria-pressed','true');
   await expect(scroll.locator(secondary).first()).toBeHidden();
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
 }
 await page.goto('/#events');
 await page.locator('.in-page-navigation').getByRole('button',{name:'Event history',exact:true}).click();
 await expect(page.locator('#eventHistoryHeading')).toBeFocused();
 await expect(page).toHaveURL(/#events$/);
 await page.goto('/#event/'+encodeURIComponent(data.eventId));
 await page.locator('.in-page-navigation').getByRole('button',{name:'Player results',exact:true}).click();
 await expect(page.locator('#eventResultsHeading')).toBeFocused();
 if(testInfo.project.name!=='desktop'){
  // Revisiting the canonical route retains the preference set above.
  await expect(page.locator('[data-mobile-toggle="results"][data-listing-mode="compact"]')).toHaveAttribute('aria-pressed','true');
  await enableFullMobileTable(page,'results');
  await page.locator('#eventPlayersTable tbody tr:visible .player-link').first().click();
  await page.getByRole('button',{name:/^Back to /}).click();
  await expect(page.locator('[data-mobile-toggle="results"][data-listing-mode="full"]')).toHaveAttribute('aria-pressed','true');
 }
});

test('accessible search, keyboard navigation and meaningful recovery',async ({page},testInfo)=>{
 await page.goto('/');
 const data=await page.evaluate(()=>{
  const p=D.players.find(p=>(p.names||[]).some(n=>n!==p.currentName&&governorSearchMatches(n).some(m=>m.player.id===p.id&&m.former)))||D.players[0];
  const former=(p.names||[]).find(n=>n!==p.currentName&&governorSearchMatches(n).some(m=>m.player.id===p.id&&m.former));
  const q=former||p.currentName;
  return {id:p.id,name:p.currentName,query:q,former:former||null,matchCount:governorSearchMatches(q).length,first:governorSearchMatches(q)[0]?.player.id,eventId:D.events.at(-1).id};
 });
 await page.keyboard.press('Tab');
 await expect(page.locator('#skipToContent')).toBeFocused();
 await page.keyboard.press('Enter');
 await expect(page.locator('#app h1')).toBeFocused();
 await expect(page.locator('#app h1')).toHaveAttribute('data-route-focus','keyboard');
 await expect(page.locator('#app h1')).toHaveCSS('outline-style','solid');
 const input=page.locator('#globalSearch'),popup=page.locator('#globalSearchPopup');
 await input.fill(data.query);
 await expect(popup).toBeVisible();
 await expect(input).toHaveAttribute('aria-expanded','true');
 await expect(page.locator('#globalSearchStatus')).toContainText(data.matchCount+' matching profile');
 if(data.former){
  const option=popup.locator('[role="option"]').filter({hasText:'Matched former name: '+data.former});
  if(await option.count())await expect(option.first()).toBeVisible();
 }
 await input.press('ArrowDown');
 await expect(input).toHaveAttribute('aria-activedescendant','globalSearchOption-0');
 await expect(page.locator('#globalSearchOption-0')).toHaveAttribute('aria-selected','true');
 await input.press('Escape');
 await expect(popup).toBeHidden();
 await expect(input).toBeFocused();
 await input.press('ArrowDown');
 await input.press('Enter');
 await expect(page).toHaveURL(new RegExp('#player/'+encodeURIComponent(await publicAssessmentId(page,data.first))+'$'));
 await expect(page.locator('#app h1')).toBeFocused();
 await expect(popup).toBeHidden();
 await input.fill('no-such-player-000000');
 await expect(page.locator('#globalSearchStatus')).toHaveText('No matching profiles');
 await input.press('Enter');
 await expect(page).toHaveURL(/#search\?q=no-such-player-000000$/);
 await expect(page.locator('#app h1')).toHaveText('Search results');
 await expect(page.locator('#searchResultsQuery')).toHaveValue('no-such-player-000000');
 await expect(page.locator('#searchResultsCount')).toHaveText('No matching profiles');
 await expect(page.locator('.players-assessment-section')).toHaveCount(0);
 await input.fill(data.query);
 await popup.getByRole('option',{name:/View all matching profiles/}).click();
 await expect(page.locator('#app h1')).toHaveText('Search results');
 await expect(page.locator('#searchResultsQuery')).toHaveValue(data.query);
 await expect(page.locator('#searchResultsCount')).toContainText(data.matchCount+' matching profile');
 await expect(page.locator('.search-result-list a')).toHaveCount(data.matchCount);
 await expect(page.locator('.search-result-list a').first()).toHaveAttribute('href','#player/'+encodeURIComponent(await publicAssessmentId(page,data.first)));
 const searchUrl=page.url();
 await page.locator('.search-result-list a').first().click();
 await expect(page).toHaveURL(new RegExp('#player/'+encodeURIComponent(await publicAssessmentId(page,data.first))+'$'));
 await page.getByRole('button',{name:'Back to Search results'}).click();
 await expect(page).toHaveURL(searchUrl);
 await expect(page.locator('#searchResultsQuery')).toHaveValue(data.query);
 await page.reload();
 await expect(page.locator('.search-result-list a')).toHaveCount(data.matchCount);
 await input.fill(data.name);
 await popup.getByRole('option').first().click();
 await expect(page).toHaveURL(new RegExp('#player/'+encodeURIComponent(await publicAssessmentId(page,data.id))+'$'));
 await page.goto('/#player/%E0%A4%A');
 await expect(page.locator('#app h1')).toHaveText('Player not found');
 await page.getByRole('link',{name:'Go to Players'}).click();
 await expect(page.locator('#app h1')).toHaveText('Players');
 await page.goto('/#unknown-route');
 await expect(page.locator('#app h1')).toHaveText('Page not found');
 await page.getByRole('link',{name:'Go to Dashboard'}).click();
 await expect(page.locator('#app h1')).toHaveText('Alliance Mobilization');
 for(const route of ['event']){
  await page.goto('/#'+route+'/'+encodeURIComponent(data.eventId));
  await enableFullMobileTable(page,'results');
  const met=page.locator('#eventPlayersTable tbody tr.met-requirement:visible .event-requirement-indicator'),below=page.locator('#eventPlayersTable tbody tr.below-requirement:visible .event-requirement-indicator');
  if(await met.count()){await expect(met.first()).toHaveAttribute('aria-label','Requirement met');await expect(met.first().locator('path')).toHaveAttribute('d','m3 8 3 3 7-7')}
  if(await below.count()){await expect(below.first()).toHaveAttribute('aria-label','Below requirement');await expect(below.first().locator('path')).toHaveAttribute('d','m4 4 8 8m0-8-8 8')}
 }
 await page.goto('/#events');
 const selected=page.locator('.event-integrated-metric.selected').first();
 await expectSemanticColor(selected, 'background-color', '--surface-recessed');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
});

test('premium polish: single pulse divider, concise dates, stable axis and keyboard focus',async ({page},testInfo)=>{
 await page.goto('/');
 const data=await page.evaluate(()=>{
  const e=D.events.at(-1),p=D.players.find(p=>p.events.length>=3)||D.players[0];
  return {eventId:e.id,playerId:p.id,query:p.currentName,range:formatEventDateRange(e.start,e.end),examples:[
   formatEventDateRange('9th of November 2026','15th of November 2026'),
   formatEventDateRange('29th of November 2026','5th of December 2026'),
   formatEventDateRange('29th of December 2026','5th of January 2027'),
   formatEventDateRange('unknown','recorded')],hasSignals:D.events.length>=4};
 });
 expect(data.examples).toEqual(['9–15 Nov 2026','29 Nov – 5 Dec 2026','29 Dec 2026 – 5 Jan 2027','unknown → recorded']);
 if(data.hasSignals){
  const pulse=page.locator('.dashboard-pulse-card');
  await expect(pulse.locator('.dashboard-pulse-strip')).toHaveCSS('border-bottom-width','0px');
  await expect(pulse.locator('.assessment-coverage')).toHaveCSS('border-top-width','1px');
  await expect(pulse.locator('.assessment-coverage')).toHaveCSS('margin-top','0px');
 }
 const spotlight=page.locator('.dashboard-latest-card');
 await expect(spotlight).toContainText(data.range);
 await spotlight.locator('.dashboard-latest-context .player-link').click();
 await expect(page.locator('#app h1')).toBeFocused();
 await expect(page.locator('#app h1')).toHaveAttribute('data-route-focus','pointer');
 await expect(page.locator('#app h1')).toHaveCSS('outline-style','none');
 await expect(page.locator('.detail-head .sub')).toContainText(data.range);
 await page.goto('/#player/'+encodeURIComponent(await publicAssessmentId(page,data.playerId)));
 const profile=page.locator('.player-performance-profile');
 await expect(profile).toHaveCount(1);
 await expect(profile).toHaveAttribute('aria-labelledby','playerPerformanceProfileHeading');
 const heading=profile.getByRole('heading',{name:'Performance profile',exact:true,level:3});
 await expect(heading).toHaveCount(1);
 await expect(heading).toBeVisible();
 await expect(heading).toHaveAttribute('id','playerPerformanceProfileHeading');
 await expect(profile.locator('.profile-dna-heading')).toHaveCount(0);
 await expect(profile.locator('.profile-signals-header .muted')).toHaveCount(0);
 await expect(profile.locator('.profile-metric-detail')).toBeVisible();
 await page.goto('/#signals');
 if(data.hasSignals){
  const groups=page.locator('.attention-group');
  for(const group of await groups.all()){
   await group.click();
   await expect(group).toHaveAttribute('aria-pressed','true');
   await expectSemanticColor(group, 'background-color', '--surface-recessed');
   await expectSemanticColor(group, 'border-top-color', '--ui-interaction');
   await expect(page.locator('.attention-group[aria-pressed="true"]')).toHaveCount(1);
  }
 }
 await page.goto('/#events');
 for(const group of await page.locator('.event-integrated-group').all()){
  const metrics=group.locator('.event-integrated-metric');
  for(let i=0;i<await metrics.count();i++){
   const metric=metrics.nth(i);
   await metric.click();
   await expect(metric).toHaveAttribute('aria-pressed','true');
   await expectSemanticColor(metric, 'background-color', '--surface-recessed');
   await expectSemanticColor(metric, 'border-top-color', '--ui-interaction');
   await expect(group.locator('.event-integrated-metric[aria-pressed="true"]')).toHaveCount(1);
  }
 }
 const input=page.locator('#globalSearch');
 await input.fill(data.query);
 await expect(page.locator('#globalSearchPopup')).toBeVisible();
 await input.press('ArrowDown');
 const output=path.join('screenshots',testInfo.project.name);
 await fs.mkdir(output,{recursive:true});
 await page.screenshot({path:path.join(output,'global-search-open.png'),animations:'disabled'});
 // The profile was already visited above: a new search is not history traversal.
 const previousScroll=await page.evaluate(()=>window.scrollY);
 await input.press('Enter');
 await expect(page).toHaveURL(new RegExp('#player/'+encodeURIComponent(await publicAssessmentId(page,data.playerId))+'$'));
 await expect(page.locator('#app h1')).toBeFocused();
 await expect(page.locator('#app h1')).toHaveText(data.query);
 await expect(page.locator('#app h1')).toHaveAttribute('tabindex','-1');
 await expect(page.locator('#app h1')).toHaveAttribute('data-route-focus','keyboard');
 await expect(page.locator('#app h1')).toHaveCSS('outline-style','solid');
 await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBe(0);
 // Back and Forward retain the saved position and focus the main landmark.
 await page.goBack();
 await expect(page).toHaveURL(/#events$/);
 await expect(page.locator('#app')).toBeFocused();
 await expect.poll(async()=>Math.abs(await page.evaluate(()=>window.scrollY)-previousScroll)).toBeLessThanOrEqual(2);
 await page.goForward();
 await expect(page).toHaveURL(new RegExp('#player/'+encodeURIComponent(await publicAssessmentId(page,data.playerId))+'$'));
 await expect(page.locator('#app')).toBeFocused();
 await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBe(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
});

test('analytical tables: separated signal cards, explicit view choices and clean sorting',async ({page},testInfo)=>{
 await page.goto('/#signals');
 const stack=page.locator('.signal-analysis-stack');
 if(await stack.count()){
  const gap=await stack.evaluate(el=>{
   const coverage=el.querySelector('.signal-summary-card').getBoundingClientRect();
   const matrix=el.querySelector('.signal-matrix').getBoundingClientRect();
   return {actual:matrix.top-coverage.bottom,declared:parseFloat(getComputedStyle(el).rowGap)};
  });
  expect(gap.actual).toBeGreaterThanOrEqual(15);
  expect(Math.abs(gap.actual-gap.declared)).toBeLessThanOrEqual(1);
 }
 await page.goto('/#players');
 const table=page.locator('#playersTable'),toolbar=page.locator('[data-mobile-toolbar="directory"]');
 const full=toolbar.locator('[data-listing-mode="full"]'),compact=toolbar.locator('[data-listing-mode="compact"]');
 const active=table.locator('th[aria-sort="ascending"],th[aria-sort="descending"]');
 await expect(active).toHaveCount(1);
 await expect(active.locator('button')).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
 await expect(active.locator('button')).toHaveCSS('box-shadow','none');
 if(testInfo.project.name!=='desktop'){
  await expect(full).toBeVisible();await expect(compact).toBeVisible();
  await compact.click();
  const values=await table.locator('tbody tr.clickable').allTextContents();
  await expect(compact).toHaveAttribute('aria-pressed','true');
  await expect(full).toHaveAttribute('aria-pressed','false');
  await compact.click();
  await expect(compact).toHaveAttribute('aria-pressed','true');
  await full.click();
  await expect(full).toHaveAttribute('aria-pressed','true');
  await expect(compact).toHaveAttribute('aria-pressed','false');
  expect(await table.locator('tbody tr.clickable').allTextContents()).toEqual(values);
  const originalViewport=page.viewportSize();
  for(const width of [...new Set([originalViewport.width,768,320])]){
   await page.setViewportSize({width,height:originalViewport.height});
   await enableFullMobileTable(page,'directory');
   const headers=await table.locator('thead th').evaluateAll(cells=>cells.map(cell=>{
    const button=cell.querySelector('button'),icon=button.querySelector('.sort-icon'),range=document.createRange();
    range.selectNodeContents(button.firstChild);
    const label=range.getBoundingClientRect(),arrow=icon.getBoundingClientRect(),box=cell.getBoundingClientRect();
    return {label:button.textContent,width:box.width,inside:label.left>=box.left-1&&label.right<=box.right+1&&arrow.left>=box.left-1&&arrow.right<=box.right+1,separated:label.right<=arrow.left+1};
   }));
   expect(headers).toHaveLength(8);
   for(const header of headers){expect(header.inside,header.label).toBe(true);expect(header.separated,header.label).toBe(true)}
   for(const header of headers.slice(2,6))expect(Math.abs(header.width-headers[2].width)).toBeLessThanOrEqual(1);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(2);
  }
  await page.setViewportSize(originalViewport);
  const output=path.join('screenshots',testInfo.project.name);
  await fs.mkdir(output,{recursive:true});
  await toolbar.scrollIntoViewIfNeeded();
  await page.screenshot({path:path.join(output,'full-table-control.png'),animations:'disabled'});
  await compact.click();
  await page.screenshot({path:path.join(output,'compact-table-control.png'),animations:'disabled'});
 }
 await table.locator('thead th:nth-child(2) button').click();
 await expect(table.locator('th:nth-child(2)')).toHaveAttribute('aria-sort','ascending');
 await expect(table.locator('th:nth-child(2) button')).toHaveCSS('box-shadow','none');
 await expect(table.locator('th:nth-child(2) button')).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
});

test('consolidated Events preserves all recorded results and redirects legacy bookmarks',async ({page})=>{
 test.setTimeout(120000);
 await page.goto('/#events');
 const source=await page.evaluate(()=>D.events.map(e=>({id:e.id,name:e.name,range:formatEventDateRange(e.start,e.end),total:e.rows.length,below:e.rows.filter(r=>Number(r.points)<Number(e.minimumPoints)).length,rows:e.rows.slice().sort((a,b)=>a.rank-b.rank).map(r=>[String(r.rank),String(r.name),String(r.points),String(r.started),String(r.completed),String(r.ppq)])})));
 test.skip(!source.length,'No recorded events');
 await expect(page.locator('#app h1')).toHaveText('Events');
 await expect(page.locator('#mainNavigation .nav-btn')).toHaveCount(5);
 await expect(page.locator('.event-history-link')).toHaveCount(source.length);
 expect(await page.locator('.event-history-link').evaluateAll(nodes=>nodes.map(el=>el.getAttribute('href')).sort())).toEqual(source.map(e=>'#event/'+encodeURIComponent(e.id)).sort());
 await page.locator('.in-page-navigation').getByRole('button',{name:'Event history',exact:true}).click();
 await expect(page.locator('#eventHistoryHeading')).toBeFocused();
 for(const event of source){
  await page.goto('/#event/'+encodeURIComponent(event.id));
  await expect(page.locator('#app h1')).toHaveText(event.name);
  await expect(page.locator('.detail-head .sub')).toContainText(event.range);
  await expect(page.locator('#eventResultsCount')).toHaveText(event.total+' of '+event.total+' matching results');
  const actual=[],rows=page.locator('#eventPlayersTable tbody tr');
  for(let offset=0;offset<event.total;offset+=25){
   await expect(rows).toHaveCount(Math.min(25,event.total-offset));
   await expect(page.locator('#eventPlayersTable tbody tr[hidden]')).toHaveCount(0);
   actual.push(...await rows.evaluateAll(rr=>rr.map(r=>Array.from(r.cells,c=>c.dataset.value??c.textContent))));
   if(offset+25<event.total)await page.locator('#eventResultsPagination').getByRole('button',{name:'Next page',exact:true}).click();
  }
  expect(actual).toEqual(event.rows);
 }
 const latest=source.at(-1),href='#event/'+encodeURIComponent(latest.id);
 // Both former Beta URLs resolve to the canonical route, not a second renderer.
 for(const legacy of ['#events-beta','#events-beta-analysis']){
  await page.goto('/?legacy=overview'+legacy);
  await expect(page).toHaveURL(/#events$/);
  await expect(page.locator('#app h1')).toHaveText('Events');
 }
 await page.goto('/?legacy=detail#event-beta/'+encodeURIComponent(latest.id));
 await expect(page).toHaveURL(new RegExp(href+'$'));
 await expect(page.locator('#app h1')).toHaveText(latest.name);
 await page.getByRole('button',{name:'Below requirement',exact:true}).click();
 await expect(page.locator('#eventResultsCount')).toHaveText(latest.below+' of '+latest.total+' matching results');
 await page.getByRole('button',{name:'Clear filters',exact:true}).click();
 await expect(page.locator('#eventResultsCount')).toHaveText(latest.total+' of '+latest.total+' matching results');
 await page.goto('/#events-beta');
 await expect(page).toHaveURL(/#events$/);
 await expect(page.locator('#app h1')).toHaveText('Events');
 await page.locator('.event-history-link[href="'+href+'"]').click();
 await expect(page).toHaveURL(new RegExp(href+'$'));
 await page.getByRole('button',{name:'Back to Events',exact:true}).click();
 await expect(page).toHaveURL(/#events$/);
});

test('shared performance summary has identical metrics and one coverage boundary',async ({page},testInfo)=>{
 await page.goto('/#dashboard');
 const hasSignals=await page.evaluate(()=>D.events.length>=4);
 test.skip(!hasSignals,'Comparable aggregate signals require four recorded events');
 const card=page.locator('.dashboard-pulse-card');
 await expect(card).toHaveClass(/performance-summary-card/);
 const metricSnapshot=async root=>root.locator('.performance-summary-strip .analytical-kpi').allTextContents();
 const dashboardMetrics=await metricSnapshot(card);
 expect(dashboardMetrics).toHaveLength(4);
 const dashboardCoverage=await card.locator('.assessment-coverage-heading strong').textContent();
 const coverageTrack=card.locator('.assessment-coverage-track');
 await expect(coverageTrack).toHaveCSS('height','4px');
 const barTokens=await page.evaluate(()=>{const s=getComputedStyle(document.documentElement);return ['--analytical-bar-height','--analytical-bar-gap','--analytical-bar-gap-wide','--analytical-bar-gap-narrow','--analytical-bar-radius'].map(k=>s.getPropertyValue(k).trim())});
 expect(barTokens).toEqual(['4px','2px','3px','1px','1px']);
 await expect(coverageTrack).toHaveCSS('display','grid');
 await expect(coverageTrack.locator('.analytical-bar-segment')).toHaveCount(10);
 const drawnShare=await coverageTrack.locator('.analytical-bar-segment').evaluateAll(nodes=>nodes.reduce((sum,node)=>sum+parseFloat(node.style.getPropertyValue('--bar-fill')),0)/nodes.length);
 if(dashboardCoverage.includes('%'))expect(Math.abs(drawnShare-parseFloat(dashboardCoverage))).toBeLessThanOrEqual(.051);
 else expect(drawnShare).toBe(0);
 const dashboardCount=await card.locator('.assessment-coverage-note').first().textContent();
 await page.goto('/#signals');
 const summary=page.locator('.signal-summary-card');
 await expect(summary).toHaveClass(/performance-summary-card/);
 await expect(summary.locator('.performance-summary-strip > .analytical-kpi')).toHaveCount(4);
 expect(await metricSnapshot(summary)).toEqual(dashboardMetrics);
 await expect(summary.locator('.assessment-coverage')).toHaveCount(1);
 await expect(summary.locator('.assessment-coverage-heading strong')).toHaveText(dashboardCoverage);
 await expect(summary.locator('.assessment-coverage-track .analytical-bar-segment')).toHaveCount(10);
 await expect(summary.locator('.assessment-coverage-note').first()).toHaveText(dashboardCount);
 await expect(summary.locator('.assessment-coverage')).toContainText('three eligible baseline results');
 await expect(summary.locator('.performance-summary-strip')).toHaveCSS('border-bottom-width','0px');
 await expect(summary.locator('.assessment-coverage')).toHaveCSS('border-top-width','1px');
 await expect(summary.locator('.assessment-coverage')).toHaveCSS('margin-top','0px');
 await expect(page.locator('.signal-coverage-card')).toHaveCount(0);
 const geometry=await summary.evaluate(el=>{
  const card=el.getBoundingClientRect(),metrics=el.querySelector('.performance-summary-strip').getBoundingClientRect(),coverage=el.querySelector('.assessment-coverage').getBoundingClientRect(),matrix=document.querySelector('.signal-matrix').getBoundingClientRect();
  return {left:Math.abs(metrics.left-coverage.left),right:Math.abs(metrics.right-coverage.right),boundary:coverage.top-metrics.bottom,gap:matrix.top-card.bottom,columns:getComputedStyle(el.querySelector('.performance-summary-strip')).gridTemplateColumns.split(' ').length};
 });
 expect(geometry.left).toBeLessThanOrEqual(1);
 expect(geometry.right).toBeLessThanOrEqual(1);
 expect(Math.abs(geometry.boundary)).toBeLessThanOrEqual(1);
 expect(geometry.gap).toBeGreaterThanOrEqual(15);
 expect(geometry.columns).toBe(testInfo.project.name==='mobile'?2:4);
 const output=path.join('screenshots',testInfo.project.name);
 await fs.mkdir(output,{recursive:true});
 await summary.screenshot({path:path.join(output,'signal-summary-card.png'),animations:'disabled'});
 await page.goto('/#dashboard');
 await page.locator('.dashboard-pulse-card').screenshot({path:path.join(output,'dashboard-pulse-card.png'),animations:'disabled'});
});

test('final QA: extended viewport reflow, semantics and reduced-motion contrast',async ({page},testInfo)=>{
 await page.goto('/');
 const data=await page.evaluate(()=>({event:D.events.at(-1),player:D.players.find(p=>p.events.length>=3)||D.players[0]}));
 const routes=['dashboard','events','players','signals','compare','event/'+encodeURIComponent(data.event.id),'player/'+encodeURIComponent(data.player.id)];
 const widths=testInfo.project.name==='mobile'?[320,680]:testInfo.project.name==='tablet'?[900,901]:[1024,1920];
 const output=path.join('screenshots',testInfo.project.name);
 await fs.mkdir(output,{recursive:true});
 await page.emulateMedia({reducedMotion:'reduce'});
 for(const width of widths){
  await page.setViewportSize({width,height:900});
  for(const route of routes){
   await test.step(width+'px / '+route,async()=>{
    await page.goto('/#'+route);
    await expect(page.locator('#app h1')).toBeVisible();
    await expect(page.locator('#app h1')).toHaveCount(1);
    const layout=await page.evaluate(async()=>{
     await document.fonts.ready;
     await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
     const app=document.getElementById('app'),main=app.getBoundingClientRect();
     const topbar=document.querySelector('.topbar');
     return {overflow:document.documentElement.scrollWidth-innerWidth,mainLeft:main.left,mainRight:main.right,topbar:topbar.scrollWidth-topbar.clientWidth,viewport:innerWidth,scrollBehavior:getComputedStyle(document.documentElement).scrollBehavior};
    });
    expect.soft(layout.overflow,'document reflow: '+route+' @ '+width).toBeLessThanOrEqual(2);
    expect.soft(layout.mainLeft).toBeGreaterThanOrEqual(-1);
    expect.soft(layout.mainRight).toBeLessThanOrEqual(width+1);
    expect.soft(layout.topbar,'header reflow: '+width).toBeLessThanOrEqual(2);
    expect(layout.scrollBehavior).toBe('auto');
    const typography=await page.evaluate(()=>{
     const root=getComputedStyle(document.documentElement);
     const value=name=>root.getPropertyValue(name).trim();
     const pageTitle=getComputedStyle(document.querySelector('#app h1')).fontSize;
     const headingIds=['dashboardLatestHeading','dashboardPulseHeading','dashboardPlayerHeading','eventRecordedHeading','eventProfileOverviewHeading','eventHistoryHeading','eventDetailPerformanceHeading','eventResultsHeading','playersPerformanceHeading','profilePeriodHeading','profileDevelopmentHeading','profileRecordedHeading','profileEventHistoryHeading','attentionHeading','signalSummaryHeading','signalMatrixHeading','compareSelection'];
     const sections=headingIds.map(id=>document.getElementById(id)).filter(Boolean).map(el=>({id:el.id,size:getComputedStyle(el).fontSize}));
     const cardIds=['#app .dashboard-latest-card','#app .compare-setup','#app .event-history>.table-head','#app .players-period-table-card>.table-head','#app .signal-matrix>.table-head','#app .event-results-listing>.table-head'];
     const gutters=cardIds.map(selector=>document.querySelector(selector)).filter(Boolean).map(el=>({name:el.className,left:getComputedStyle(el).paddingLeft,right:getComputedStyle(el).paddingRight}));
     return {pageTitle,pageToken:value('--type-page'),sectionToken:value('--type-section'),cardToken:value('--card-padding'),sections,gutters};
    });
    expect(typography.pageTitle).toBe(typography.pageToken);
    expect(typography.sectionToken).toBe(width<=680?'18px':'20px');
    expect(typography.cardToken).toBe(width<=680?'16px':'20px');
    for(const heading of typography.sections)expect.soft(heading.size,heading.id+' heading size').toBe(typography.sectionToken);
    for(const gutter of typography.gutters){expect.soft(gutter.left,gutter.name+' left gutter').toBe(typography.cardToken);expect.soft(gutter.right,gutter.name+' right gutter').toBe(typography.cardToken);}
    // Named table scroll regions and mutually exclusive sorting semantics.
    for(const table of await page.locator('#app [data-mobile-listing]').all()){
     await expect(table).toHaveAttribute('role','region');
     await expect(table).toHaveAttribute('aria-label',/\S+/);
     await expect(table).toHaveAttribute('tabindex','0');
     expect(await table.locator('th[aria-sort="ascending"],th[aria-sort="descending"]').count()).toBeLessThanOrEqual(1);
     if(width<=900){
      const mode=await table.getAttribute('data-mobile-mode');
      const key=await table.getAttribute('data-mobile-listing');
      const group=page.locator('[data-mobile-toolbar="'+key+'"]');
      await expect(group.locator('[aria-pressed="true"]')).toHaveCount(1);
      await expect(group.locator('[aria-pressed="true"]')).toHaveAttribute('data-listing-mode',mode);
     }
    }
    if(width===widths[0]&&['dashboard','signals','events','players'].includes(route)){
     await captureOverview(page,path.join(output,'qa-'+width+'-'+route+'.png'));
    }
   });
  }
 }
 // Check the principal text palette on its intended opaque surfaces;
 // not a substitute for complete rendered WCAG contrast testing.
 const palette=await page.evaluate(()=>{const style=getComputedStyle(document.documentElement);return Object.fromEntries(['--chart-reference','--compare-subject-a','--compare-subject-b','--compare-subject-c','--performance-reliability'].map(token=>[token,style.getPropertyValue(token).trim().toLowerCase()]));});
 expect(palette).toEqual({'--chart-reference':'#adb7c2','--compare-subject-a':'#e8c66d','--compare-subject-b':'#8baed3','--compare-subject-c':'#b79ad8','--performance-reliability':'#8baed3'});
 const ratios=await page.evaluate(()=>{
  const style=getComputedStyle(document.documentElement);
  const channel=s=>{const v=parseInt(s,16)/255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)};
  const luminance=token=>{const hex=style.getPropertyValue(token).trim().replace('#','');return .2126*channel(hex.slice(0,2))+.7152*channel(hex.slice(2,4))+.0722*channel(hex.slice(4,6))};
  const pairs=[['--ui-primary','--bg'],['--ui-secondary','--panel'],['--ui-secondary','--surface-recessed'],['--performance-reliability','--surface-recessed'],['--performance-contribution','--surface-recessed'],['--outcome-positive','--panel'],['--outcome-negative','--panel'],['--outcome-unavailable','--panel'],['--chart-reference','--panel'],['--compare-subject-a','--panel'],['--compare-subject-b','--panel'],['--compare-subject-c','--panel']];
  return pairs.map(([foreground,background])=>{const a=luminance(foreground),b=luminance(background);return {foreground,background,ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)}});
 });
 for(const pair of ratios)expect(pair.ratio,pair.foreground+' on '+pair.background).toBeGreaterThanOrEqual(4.5);
});

test('shared in-page navigation focuses every section without changing route or state',async ({page},testInfo)=>{
 await page.goto('/#dashboard');
 const data=await page.evaluate(()=>({eventId:D.events.at(-1).id,playerId:(D.players.find(p=>p.events.length>=3)||D.players[0]).id,hasSignals:D.events.length>=4}));
 const routes=[
  ['dashboard',3],['events',5],['players',2],
  ['signals',data.hasSignals?3:0],
  ['player/'+encodeURIComponent(data.playerId),5],
  ['event/'+encodeURIComponent(data.eventId),5]
 ];
 const output=path.join('screenshots',testInfo.project.name);
 await fs.mkdir(output,{recursive:true});
 for(const [route,count] of routes){
  await test.step(route,async()=>{
   await page.goto('/#'+route);
   const nav=page.locator('#app > .in-page-navigation');
   await expect(nav).toHaveCount(count?1:0);
   await expect(page.locator('.page-jump')).toHaveCount(0);
   if(!count)return;
   await expect(nav).toBeVisible();
   await expect(nav).toHaveAttribute('role','navigation');
   await expect(nav).toHaveAttribute('aria-label','On this page');
   await expect(nav.locator('.in-page-nav-label')).toHaveCount(0);
   await expect(nav.getByText('On this page',{exact:true})).toHaveCount(0);
   await expect(nav).toHaveCSS('position','sticky');
   await expect(nav).toHaveCSS('border-bottom-width','0px');
   await expect(nav.locator('[aria-current="location"]')).toHaveCSS('box-shadow', (await semanticColor(nav.locator('[aria-current="location"]'), '--ui-interaction')) + ' 0px -2px 0px 0px inset');
   await expect(nav.locator('[aria-current="location"]')).toHaveCount(1);
   const items=nav.locator('.in-page-nav-items'),startCue=nav.locator('.section-overflow-cue.start'),endCue=nav.locator('.section-overflow-cue.end');
   await expect(startCue).toHaveAttribute('aria-hidden','true');
   await expect(endCue).toHaveAttribute('aria-hidden','true');
   await items.evaluate(el=>el.scrollLeft=0);
   const alignment=await nav.evaluate(el=>{
    const scroller=el.querySelector('.in-page-nav-items'),first=scroller.querySelector('.in-page-nav-action');
    const headingNode=document.querySelector('#app h1'),identity=headingNode.closest('.profile-identity-heading'),heading=(identity||headingNode).getBoundingClientRect(),symbol=identity?.querySelector(':scope > .profile-role-symbol'),title=headingNode.getBoundingClientRect(),symbolBox=symbol?.getBoundingClientRect(),identityGap=identity?parseFloat(getComputedStyle(identity).columnGap):0,navBox=el.getBoundingClientRect(),itemsBox=scroller.getBoundingClientRect(),firstBox=first.getBoundingClientRect(),start=el.querySelector('.section-overflow-cue.start').getBoundingClientRect(),end=el.querySelector('.section-overflow-cue.end').getBoundingClientRect();
    return {heading:heading.left,identity:!!identity,titleLeft:title.left,symbolLeft:symbolBox?.left,symbolRight:symbolBox?.right,identityGap,navLeft:navBox.left,itemsLeft:itemsBox.left,itemsRight:itemsBox.right,navRight:navBox.right,first:firstBox.left,startLeft:start.left,startRight:start.right,endLeft:end.left,endRight:end.right,viewport:innerWidth};
   });
   expect(Math.abs(alignment.first-alignment.navLeft)).toBeLessThanOrEqual(1);
   expect(Math.abs(alignment.first-alignment.heading)).toBeLessThanOrEqual(1);
   // C3 deliberately places the title beside the role circle; the entire identity group, not its inner title, aligns to section navigation.
   if(route.startsWith('player/')){
    expect(alignment.identity).toBe(true);
    expect(Math.abs(alignment.symbolLeft-alignment.first)).toBeLessThanOrEqual(1);
    expect(Math.abs(alignment.titleLeft-alignment.symbolRight-alignment.identityGap)).toBeLessThanOrEqual(1);
   }else expect(alignment.identity).toBe(false);
   expect(Math.abs(alignment.itemsLeft-alignment.navLeft)).toBeLessThanOrEqual(1);
   expect(Math.abs(alignment.itemsRight-alignment.navRight)).toBeLessThanOrEqual(1);
   expect(alignment.startLeft).toBeGreaterThanOrEqual(0);
   expect(alignment.endRight).toBeLessThanOrEqual(alignment.viewport+1);
   expect(alignment.startRight).toBeLessThanOrEqual(alignment.itemsLeft+1);
   expect(alignment.endLeft).toBeGreaterThanOrEqual(alignment.itemsRight-1);
   const max=await items.evaluate(el=>el.scrollWidth-el.clientWidth);
   if(max>1){
    await expect(endCue).toBeVisible();
    await expect(startCue).toBeHidden();
    await items.evaluate(el=>el.scrollLeft=el.scrollWidth);
    await expect(startCue).toBeVisible();
    await expect(endCue).toBeHidden();
    // Cue gutters must never cover the scrolling labels or keyboard focus.
    const edges=await nav.evaluate(el=>{
     const items=el.querySelector('.in-page-nav-items').getBoundingClientRect();
     const start=el.querySelector('.section-overflow-cue.start').getBoundingClientRect();
     const end=el.querySelector('.section-overflow-cue.end').getBoundingClientRect();
     return {left:items.left-start.right,right:end.left-items.right};
    });
    expect(edges.left).toBeGreaterThanOrEqual(-1);
    expect(edges.right).toBeGreaterThanOrEqual(-1);
    await items.evaluate(el=>el.scrollLeft=0);
    await expect(endCue).toBeVisible();
   }else{
    await expect(startCue).toBeHidden();
    await expect(endCue).toBeHidden();
   }
   const buttons=nav.getByRole('button');
   await expect(buttons).toHaveCount(count);
   const before=await page.evaluate(()=>({hash:location.hash,length:history.length,state:JSON.stringify(history.state),filters:Array.from(document.querySelectorAll('#app [aria-pressed],#app select,#app input')).map(e=>[e.getAttribute('aria-pressed'),e.value])}));
   const ids=await buttons.evaluateAll(nodes=>nodes.map(b=>b.getAttribute('aria-controls')));
   expect(new Set(ids).size).toBe(count);
   const documentOrder=await page.evaluate(ids=>ids.map(id=>document.getElementById(id)?.getBoundingClientRect().top??-1),ids);
   expect(documentOrder.every((y,i)=>i===0||y>=documentOrder[i-1])).toBe(true);
   for(const [i,id] of ids.entries()){
    const button=buttons.nth(i),target=page.locator('[id="'+id+'"]');
    await expect(target).toHaveCount(1);
    await expect(target).toBeVisible();
    await expect(button).not.toHaveAttribute('aria-pressed',/./);
    await button.focus();
    await button.press('Enter');
    await expect(target).toBeFocused();
    await expect(target).toHaveAttribute('data-section-focus','keyboard');
    await expect(target).toHaveCSS('outline-style','solid');
    const geometry=await target.evaluate(el=>{
     const r=el.getBoundingClientRect(),header=document.querySelector('.topbar').getBoundingClientRect();
     const sectionNav=document.querySelector('#app>.in-page-navigation').getBoundingClientRect();
     return {top:r.top,bottom:r.bottom,header:header.bottom,navTop:sectionNav.top,navBottom:sectionNav.bottom,viewport:innerHeight};
    });
    expect(geometry.top).toBeGreaterThanOrEqual(geometry.navBottom-2);
    expect(geometry.navTop).toBeGreaterThanOrEqual(geometry.header-2);
    expect(geometry.navBottom).toBeLessThan(geometry.viewport);
    await expect(button).toHaveAttribute('aria-current','location');
    await expect(nav.locator('[aria-current="location"]')).toHaveCount(1);
    expect(geometry.top).toBeLessThan(geometry.viewport);
    expect(geometry.bottom).toBeGreaterThan(geometry.header);
    expect(await page.evaluate(()=>location.hash)).toBe(before.hash);
   }
   expect(await page.evaluate(()=>({hash:location.hash,length:history.length,state:JSON.stringify(history.state),filters:Array.from(document.querySelectorAll('#app [aria-pressed],#app select,#app input')).map(e=>[e.getAttribute('aria-pressed'),e.value])}))).toEqual(before);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(2);
   if(route==='events'||route==='signals'||route.startsWith('player/')){
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.screenshot({path:path.join(output,'in-page-navigation-'+route.split('/')[0]+'.png'),animations:'disabled'});
   }
  });
 }
 // Scroll without jumping: use a fresh document, not a same-document hash transition
 // whose route handler may still restore/reset the scroll position.
 await page.goto('/?qa=section-scroll#dashboard');
 await expect(page.locator('#dashboardPlayerHeading')).toBeVisible();
 await page.evaluate(async ()=>{
  await document.fonts.ready;
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  const heading=document.getElementById('dashboardPlayerHeading');
  const nav=document.querySelector('#app>.in-page-navigation');
  window.scrollTo({top:scrollY+heading.getBoundingClientRect().top-sectionNavOffset(nav)+24,behavior:'instant'});
 });
 await expect.poll(()=>page.locator('#dashboardPlayerHeading').evaluate(el=>el.getBoundingClientRect().top-sectionNavOffset(document.querySelector('#app>.in-page-navigation')))).toBeLessThanOrEqual(2);
 await expect(page.locator('[data-page-section="dashboardPlayerHeading"]')).toHaveAttribute('aria-current','location');
 const sticky=await page.evaluate(()=>{
  const nav=document.querySelector('#app>.in-page-navigation').getBoundingClientRect();
  const header=document.querySelector('.topbar').getBoundingClientRect();
  return {top:nav.top,header:header.bottom,bottom:nav.bottom};
 });
 expect(Math.abs(sticky.top-sticky.header)).toBeLessThanOrEqual(2);
 expect(sticky.bottom).toBeLessThan(200);
 // Native disclosure destinations remain collapsed until deliberately activated.
 await page.goto('/#event/'+encodeURIComponent(data.eventId));
 const additional=page.locator('#eventAdditionalAnalysis');
 await expect(additional.locator('..')).not.toHaveAttribute('open','');
 await page.locator('[data-page-section="eventAdditionalAnalysis"]').click();
 await expect(additional).toBeFocused();
 await expect(additional.locator('..')).not.toHaveAttribute('open','');
 await additional.press('Enter');
 await expect(additional.locator('..')).toHaveAttribute('open','');
 // Re-rendering a period keeps the section destinations available.
 await page.goto('/#players');
 await page.locator('[data-period="recent"]').click();
 await expect(page.locator('#app>.in-page-navigation')).toBeVisible();
 await page.locator('[data-page-section="playersListingHeading"]').click();
 await expect(page.locator('#playersListingHeading')).toBeFocused();
 await expect(page.locator('[data-period="recent"]')).toHaveAttribute('aria-pressed','true');
});

test('neutral ranks, aligned classification and consistent attainment bands',async ({page},testInfo)=>{
 await page.goto('/#players');
 const card=page.locator('.interactive-distribution');
 const geometry=await card.evaluate(el=>{
  const x=s=>el.querySelector(s).getBoundingClientRect().left;
  return {coverage:x('.assessment-coverage'),footer:x('.distribution-footer'),header:x('.watchlist-mix-header'),row:x('.classification-filter-row .classification-label'),column:x('.classification-distribution-head>span')};
 });
 expect(Math.abs(geometry.coverage-geometry.header)).toBeLessThan(2);
 expect(Math.abs(geometry.footer-geometry.header)).toBeLessThan(2);
 expect(Math.abs(geometry.row-geometry.column)).toBeLessThan(2);
 expect(Math.abs(geometry.row-geometry.header)).toBeLessThan(3);
 // Rank is deliberately hidden in the default mobile Compact listing.
 // Check both the compact visibility contract and the typography in Full table.
 const checkRank=async (key,table)=>{
  const rank=page.locator(table+' .rank-number').first();
  const compact=page.locator('[data-mobile-listing="'+key+'"][data-mobile-mode="compact"]');
  await expect(rank).toBeAttached();
  if(await compact.count() && (await page.evaluate(()=>matchMedia('(max-width:680px)').matches))){
   await expect(rank).toBeHidden();
  }
  await enableFullMobileTable(page,key);
  await expect(rank).toBeVisible();
  await expect(rank).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
  await expect(rank).toHaveCSS('border-top-width','0px');
 };
 for(const track of await card.locator('.classification-distribution-track,.assessment-coverage-track').all()){await expect(track.locator('.analytical-bar-segment')).toHaveCount(10);await expect(track).toHaveCSS('height','4px');}
 await checkRank('directory','#playersTable');
 const output=path.join('screenshots',testInfo.project.name);
 await fs.mkdir(output,{recursive:true});
 await card.screenshot({path:path.join(output,'aligned-performance-distribution.png'),animations:'disabled'});
 await page.goto('/#events');
 const dist=page.locator('#eventInsights');
 const ordinary=dist.locator('.event-deep-band:not(.attainment-unavailable) .event-band-track');
 await expect(ordinary).toHaveCount(6);
 await expect(ordinary.locator('.analytical-bar-segment')).toHaveCount(60);
 const checkDistributionColors=async root=>{
  for(const theme of ['light','dark']){
   await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
   for(const mode of ['Entry share','Point share','Entry share']){
    await root.getByRole('button',{name:mode,exact:true}).click();
    const evidence=await root.locator('.event-band-track').evaluateAll(nodes=>nodes.map(el=>{
     const probe=document.createElement('span');el.append(probe);
     const resolve=token=>{probe.style.color='var('+token+')';return getComputedStyle(probe).color};
     const expected=resolve(el.classList.contains('hatched')?'--neutral-chart':'--chart-support-mark');
     probe.remove();
     const segment=el.querySelector('.analytical-bar-segment'),paint=getComputedStyle(segment,':before');
     return {hatched:el.classList.contains('hatched'),expected,actual:paint.backgroundColor,image:paint.backgroundImage,track:getComputedStyle(segment).backgroundColor};
    }));
    expect(evidence.filter(e=>!e.hatched)).toHaveLength(6);
    for(const entry of evidence){
     if(entry.hatched){expect(entry.image).toContain('repeating-linear-gradient');expect(entry.image).toContain(entry.expected);}
     else{expect(entry.actual).toBe(entry.expected);expect(entry.image).toBe('none');}
    }
   }
  }
 };
 await checkDistributionColors(dist);
 await expect(dist.locator('.attainment-threshold')).toContainText('100–<150%');
 await expect(dist).toContainText('100% = minimum requirement');

 const id=await page.evaluate(()=>D.events.at(-1).id);
 await page.goto('/#event/'+encodeURIComponent(id));
 await page.locator('#eventAdditionalAnalysis').click();
 const detail=page.locator('#eventDetailDistribution');
 await checkDistributionColors(detail);
 for(const track of await detail.locator('.event-band-track').all()){await expect(track.locator('.analytical-bar-segment')).toHaveCount(10);await expect(track).toHaveCSS('height','4px');}
 await checkRank('results','#eventPlayersTable');
 await page.goto('/#dashboard');
 await checkRank('dashboard','#dashboardTopTable');
 await page.locator('.dashboard-latest-card').screenshot({path:path.join(output,'dashboard-latest-event.png'),animations:'disabled'});
});

test('audit follow-up: descriptive headings and home-screen brand assets',async ({page},testInfo)=>{
 await page.goto('/#dashboard');
 const ids=await page.evaluate(()=>({event:D.events.at(-1).id,player:(D.players.find(p=>p.events.length>=3)||D.players[0]).id}));
 const routes=[
  ['dashboard',[['dashboardLeadersHeading',3,'Performance leaders'],['dashboardLatestHeading',2,'Latest event'],['dashboardTopHeading',3,'Top 10 overall performers']]],
  ['players',[['playersPerformanceHeading',2,'Player performance'],['performanceMixHeading',3,'Performance distribution'],['playersListingHeading',3,'Player directory']]],
  ['events',[['eventHistoryHeading',2,'Event history']]],
  ['event/'+encodeURIComponent(ids.event),[['eventRecordedHeading',2,'Recorded results'],['eventDetailPerformanceHeading',2,'Performance overview']]],
  ['player/'+encodeURIComponent(ids.player),[['playerPerformanceProfileHeading',3,'Performance profile'],['profileEventHistoryHeading',2,'Event history']]],
  ['signals',await page.evaluate(()=>D.events.length>=4?[['signalSummaryHeading',2,'Performance change overview']]:[])]
 ];
 for(const [route,headings] of routes){
  await page.goto('/#'+route);
  await expect(page.locator('#app h1')).toHaveCount(1);
  await expect(page.locator('.topbar .brand-mark')).toBeVisible();
  expect(await page.locator('.topbar .brand-mark').evaluate(el=>getComputedStyle(el,'::before').maskImage.includes('/icons/logo.svg'))).toBe(true);
  for(const [id,level,name] of headings){
   const heading=page.locator('#'+id);
   await expect(heading).toBeVisible();
   expect(await heading.evaluate(el=>el.tagName)).toBe('H'+level);
   await expect(heading).toHaveText(name);
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(2);
 }
 await page.goto('/?qa=semantic-heading#dashboard');
 const latestName=await page.evaluate(()=>D.events.at(-1).name);
 await expect(page.locator('#dashboardLatestEventName')).toHaveText(latestName);
 await expect(page.locator('#dashboardLatestEventName')).toHaveJSProperty('tagName','H3');
 await expect(page.locator('#dashboardLatestEventName a')).toHaveAttribute('href','#event/'+encodeURIComponent(ids.event));
 await expect(page.locator('figure.dashboard-recent-attainment figcaption')).toContainText('Recent requirement attainment');
 await expect(page.locator('.dashboard-mini-caption')).toHaveCount(0);
 await expect(page.locator('.dashboard-mini-track').first()).toHaveCSS('height','88px');
 await expect(page.locator('figure.dashboard-recent-attainment')).toHaveCSS('row-gap','12px');
 const miniLayout=await page.locator('.dashboard-recent-attainment').evaluate(figure=>{
  const heading=figure.querySelector('figcaption').getBoundingClientRect();
  const tracks=[...figure.querySelectorAll('.dashboard-mini-track')];
  const baselines=tracks.map(t=>t.getBoundingClientRect().bottom);
  const labelTops=tracks.map(t=>t.querySelector('.dashboard-mini-value').getBoundingClientRect().top);
  const labelGaps=tracks.map(t=>t.querySelector('.dashboard-mini-stem').getBoundingClientRect().top-t.querySelector('.dashboard-mini-value').getBoundingClientRect().bottom);
  return {baselineSpread:Math.max(...baselines)-Math.min(...baselines),headingClearance:Math.min(...labelTops)-heading.bottom,labelGaps};
 });
 expect(miniLayout.baselineSpread).toBeLessThanOrEqual(1);
 expect(miniLayout.headingClearance).toBeGreaterThanOrEqual(12);
 for(const gap of miniLayout.labelGaps)expect(gap).toBeGreaterThanOrEqual(6);
 await expect(page.locator('.dashboard-mini-observation.latest')).toHaveCount(1);
 await expect(page.locator('.dashboard-mini-label').first()).toHaveCSS('white-space','nowrap');
 const chartBaseline=await page.locator('.dashboard-mini-series').evaluate(el=>getComputedStyle(el,':before').borderTopWidth);
 expect(chartBaseline).toBe('1px');
 const latestLayout=await page.locator('.dashboard-latest-strip').evaluate(el=>{
  const kpi=el.querySelector('.dashboard-overview-item:first-child').getBoundingClientRect();
  const chart=el.querySelector('.dashboard-recent-attainment').getBoundingClientRect();
  const leftLabel=el.querySelector('.dashboard-overview-item:first-child>.kpi-label'),rightLabel=el.querySelector('.dashboard-recent-title');
  const labelBox=node=>{const r=node.getBoundingClientRect(),s=getComputedStyle(node);return {top:r.top,height:r.height,font:s.fontSize,weight:s.fontWeight,color:s.color}};
  return {width:innerWidth,kpiWidth:kpi.width,chartWidth:chart.width,kpiLeft:kpi.left,chartLeft:chart.left,kpiRight:kpi.right,chartTop:chart.top,kpiBottom:kpi.bottom,leftLabel:labelBox(leftLabel),rightLabel:labelBox(rightLabel)};
 });
 expect(latestLayout.leftLabel.font).toBe(latestLayout.rightLabel.font);
 expect(latestLayout.leftLabel.weight).toBe(latestLayout.rightLabel.weight);
 expect(latestLayout.leftLabel.color).toBe(latestLayout.rightLabel.color);
 if(latestLayout.width>680){
  expect(Math.abs(latestLayout.chartWidth-2*latestLayout.kpiWidth)).toBeLessThanOrEqual(2);
  expect(Math.abs(latestLayout.chartLeft-latestLayout.kpiRight)).toBeLessThanOrEqual(1);
  expect(Math.abs(latestLayout.leftLabel.top-latestLayout.rightLabel.top)).toBeLessThanOrEqual(1);
  expect(latestLayout.leftLabel.height).toBe(latestLayout.rightLabel.height);
 }else{
  expect(Math.abs(latestLayout.chartWidth-latestLayout.kpiWidth)).toBeLessThanOrEqual(1);
  expect(latestLayout.chartTop).toBeGreaterThanOrEqual(latestLayout.kpiBottom-1);
 }
 const viewport=page.viewportSize();
 await page.setViewportSize({width:320,height:844});
 const labels=await page.locator('.dashboard-latest-strip>.dashboard-overview-item:nth-child(n+3)>.kpi-label').evaluateAll(nodes=>nodes.map(el=>({width:el.clientWidth,scroll:el.scrollWidth})));
 for(const label of labels)expect(label.scroll-label.width).toBeLessThanOrEqual(1);
 await page.setViewportSize(viewport);
 // A fresh load must not steal focus or display a decorative page-title ring.
 await expect(page.locator('#app h1')).not.toBeFocused();
 await page.evaluate(()=>{location.hash='events'});
 await expect(page.locator('#app h1')).toBeFocused();
 await expect(page.locator('#app h1')).toHaveAttribute('data-route-focus','programmatic');
 await expect(page.locator('#app h1')).toHaveCSS('outline-style','none');
 await page.goto('/#event/'+encodeURIComponent(ids.event));
 for(const [id,title] of [['eventAdditionalAnalysis','Additional event analysis'],['eventQualitySummary','Data quality and methodology']]){
  const summary=page.locator('#'+id);
  await expect(summary.locator('h2.disclosure-heading .disclosure-title')).toHaveText(title);
  await expect(summary.locator('..')).not.toHaveAttribute('open','');
  await summary.press('Enter');
  await expect(summary.locator('..')).toHaveAttribute('open','');
  await summary.press('Enter');
  await expect(summary.locator('..')).not.toHaveAttribute('open','');
 }
 await page.goto('/#player/'+encodeURIComponent(await publicAssessmentId(page,ids.player)));
 await expect(page.getByRole('heading',{name:'Performance signal',exact:true,level:3})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Strengths',exact:true,level:4})).toBeVisible();
 await page.goto('/#players');
 await expect(page.locator('.players-assessment-section')).toHaveAttribute('aria-labelledby','playersPerformanceHeading');
 await expect(page.locator('.players-assessment-section [data-period="recent"]')).toBeVisible();
 await page.locator('[data-page-section="playersPerformanceHeading"]').click();
 await expect(page.locator('#playersPerformanceHeading')).toBeFocused();
 await page.locator('[data-period="recent"]').click();
 await expect(page.locator('#playersListingHeading')).toHaveText('Player directory');
 const category=page.locator('.classification-filter-row').first();
 await category.click();
 await expect(page.locator('#playersListingHeading')).toHaveText('Player directory');
 await expect(page.locator('#playersListingScope')).toContainText('Last 3 events');
 const output=path.join('screenshots',testInfo.project.name);
 await fs.mkdir(output,{recursive:true});
 await page.screenshot({path:path.join(output,'audit-players-hierarchy.png'),animations:'disabled'});
 await page.goto('/#events');
 await page.screenshot({path:path.join(output,'audit-events-hierarchy.png'),animations:'disabled'});
 const asset=await page.evaluate(async ()=>{
  const link=rel=>document.querySelector('link[rel="'+rel+'"]').href;
  const manifestUrl=link('manifest'),response=await fetch(manifestUrl);
  const manifest=await response.json();
  const svgUrl=document.querySelector('link[rel="icon"][type="image/svg+xml"]').href;
  const logoEl=document.querySelector('.topbar .brand-mark');
  const logoUrl=getComputedStyle(logoEl,'::before').maskImage.match(/url\(["']?(.*?)["']?\)/)[1];
  const parse=async url=>new DOMParser().parseFromString(await (await fetch(url)).text(),'image/svg+xml');
  const [vector,logo,appIcon]=await Promise.all([parse(svgUrl),parse(logoUrl),parse(new URL('icons/app-icon.svg',manifestUrl).href)]);
  const geometry=svg=>[...svg.querySelectorAll('path')].map(p=>p.getAttribute('d')).join('|');
  const sources=[
   [logoUrl,null,'logo'],[link('apple-touch-icon'),180,'app'],
   [document.querySelector('link[rel="icon"][type="image/png"]').href,32,'favicon'],
   [svgUrl,null,'favicon'],...manifest.icons.map(icon=>[new URL(icon.src,manifestUrl).href,Number(icon.sizes.split('x')[0]),'app'])
  ];
  const images=await Promise.all(sources.map(async ([src,expected,kind])=>{
   const image=new Image();image.src=src;await image.decode();
   const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
   const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
   const n=canvas.width,mid=Math.floor(n/2),rgba=(x,y)=>Array.from(ctx.getImageData(x,y,1,1).data);
   const pixels=ctx.getImageData(0,0,n,n).data;let glyph=0;
   for(let y=Math.floor(n*.12);y<Math.ceil(n*.88);y++)for(let x=Math.floor(n*.12);x<Math.ceil(n*.88);x++){
    const i=4*(y*n+x);if(pixels[i+3]===255&&(kind==='logo'?(pixels[i]<105&&pixels[i+1]<120&&pixels[i+2]<135):(pixels[i]===232&&pixels[i+1]===198&&pixels[i+2]===109)))glyph++;
   }
   return {src,expected,kind,w:n,h:canvas.height,glyph,hole:rgba(Math.floor(n*.385),Math.floor(n*.53)),corners:[[0,0],[n-1,0],[0,n-1],[n-1,n-1]].map(([x,y])=>rgba(x,y)),sidePixels:[[mid,0],[mid,n-1],[0,mid],[n-1,mid]].map(([x,y])=>rgba(x,y))};
  }));
  return {ok:response.ok,display:manifest.display,start:manifest.start_url,scope:manifest.scope,name:manifest.short_name,images,distinct:logoUrl!==svgUrl,logoRectCount:logo.querySelectorAll('rect').length,frameFree:vector.querySelectorAll('rect').length===1&&appIcon.querySelectorAll('rect').length===1&&!vector.querySelector('rect[stroke]')&&!appIcon.querySelector('rect[stroke]'),radius:Number(vector.querySelector('rect')?.getAttribute('rx')),appRadius:Number(appIcon.querySelector('rect')?.getAttribute('rx')),matchingGlyph:geometry(logo)===geometry(vector)&&geometry(logo)===geometry(appIcon),fillRules:[logo,vector,appIcon].map(s=>s.querySelector('path').getAttribute('fill-rule')),fields:[vector,appIcon].map(s=>s.querySelector('rect').getAttribute('fill')),glyphColors:[vector,appIcon].map(s=>s.querySelector('path').getAttribute('fill')),hole:images[0].hole};
 });
 expect(asset.ok).toBe(true);expect(asset.display).toBe('standalone');expect(asset.start).toBe('./#dashboard');expect(asset.scope).toBe('./');expect(asset.name).toBe('3662 AM');
 expect(asset.distinct).toBe(true);expect(asset.logoRectCount).toBe(0);
 expect(asset.frameFree).toBe(true);expect(asset.radius).toBe(20);expect(asset.appRadius).toBe(0);
 expect(asset.matchingGlyph).toBe(true);expect(asset.fillRules).toEqual(['evenodd','evenodd','evenodd']);expect(asset.hole[3]).toBe(0);
 expect(asset.fields).toEqual(['#303945','#303945']);expect(asset.glyphColors).toEqual(['#e8c66d','#e8c66d']);
 for(const item of asset.images){
  expect(item.w).toBeGreaterThan(0);expect(item.h).toBe(item.w);
  expect(item.glyph,item.src+' retained readable shield').toBeGreaterThan(item.w*item.h*.06);
  for(const side of item.sidePixels)if(item.kind==='logo')expect(side[3]).toBe(0);else expect(side).toEqual([48,57,69,255]);
  for(const corner of item.corners)if(item.kind==='app')expect(corner).toEqual([48,57,69,255]);else expect(corner[3]).toBe(0);
  if(item.expected)expect(item.w).toBe(item.expected);
 }
});




async function checkComparisonTableViews(page,scope){
 const regions=scope.locator('[data-mobile-listing^="compare-"]');
 const count=await regions.count();expect(count).toBeGreaterThan(0);
 for(const region of await regions.all()){
  const key=await region.getAttribute('data-mobile-listing'),toolbar=scope.locator('[data-mobile-toolbar="'+key+'"]');
  const table=region.locator('table'),before=await table.locator('tbody').textContent();
  await expect(region).toHaveAttribute('role','region');
  if(page.viewportSize().width<=900){
   await toolbar.getByRole('button',{name:'Compact',exact:true}).click();
   await expect(region).toHaveAttribute('data-mobile-mode','compact');
   await expect(toolbar.locator('.mobile-listing-description')).toHaveText('All subjects shown in a stacked layout.');
   for(const row of await table.locator('tbody tr').all()){
    const cells=await row.locator('td').all();for(const cell of cells){await expect(cell).toBeVisible();await expect(cell).toHaveCSS('text-align','left');await expect(cell.locator('.compare-compact-cell-label')).toBeVisible();}
   }
   expect(await region.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(2);
   await toolbar.getByRole('button',{name:'Full table',exact:true}).click();
   await expect(region).toHaveAttribute('data-mobile-mode','full');
   await expect(toolbar.locator('.mobile-listing-description')).toHaveText('All columns shown.');
   await expect(table.locator('thead')).toBeVisible();
   for(const label of await table.locator('.compare-compact-cell-label').all())await expect(label).toBeHidden();
   // Both views retain the same cells and values; no selection or data changes.
   expect(await table.locator('tbody').textContent()).toBe(before);
  }
  for(const cell of await table.locator('tbody td').all())await expect(cell).toHaveCSS('text-align','right');
  for(const cell of await table.locator('tbody th').all())await expect(cell).toHaveCSS('text-align','left');
 }
}

async function chooseCompareSubject(page,side,subject,method='click'){
 const field=page.getByRole('combobox',{name:new RegExp('^(Player|Event) '+side.toUpperCase()+'$')});
 await field.fill(subject.name);
 const option=page.locator('#compare-'+side+'-options [data-compare-option]').filter({hasText:subject.name});
 await expect(option.first()).toBeVisible();
 if(method==='keyboard'){
  await field.press('Enter'); // exact name or unique match
 }else await page.locator('#compare-'+side+'-options [data-compare-option="'+subject.id+'"]').click();
 await expect(field).toHaveAttribute('data-compare-id',subject.id);
 await expect(field).toHaveValue(subject.name);
 await expect(field).toHaveAttribute('aria-expanded','false');
}

// Read the actual newly rendered SVG, without normalizing it in the test.
async function assertCompareRadarLayout(root,visibleCount){
 const geometry=await root.locator('.compare-radar').evaluate(svg=>{
  const scale=svg.getBoundingClientRect().width/svg.viewBox.baseVal.width;
  const font=Math.max(12,Math.min(20,11/scale)),lineHeight=Math.max(13,font*1.15);
  const step=Math.max(16,font*1.3);
  const rect=el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom};};
  return {scale,axes:Array.from(svg.querySelectorAll('.compare-radar-target'),group=>{
   const label=group.querySelector('.profile-dna-label'),spans=label.querySelectorAll('tspan');
   const x=Number(label.getAttribute('x')),y=Number(label.dataset.labelY);
   const baseline=y+lineHeight+Math.max(17,font*1.35);
   return {label:rect(spans[spans.length-1]),rows:Array.from(group.querySelectorAll('.compare-radar-value-row'),(row,i)=>{
    const text=row.querySelector('.compare-radar-value'),symbol=row.querySelector('.compare-radar-value-symbol');
    const matrix=row.transform.baseVal.consolidate()?.matrix;
    return {text:rect(text),symbol:rect(symbol),normalized:symbol.hasAttribute('transform')&&Math.abs(Number(text.getAttribute('x'))-(font*.8+font*.25)/2)<.01&&!!matrix&&Math.abs(matrix.e-x)<.01&&Math.abs(matrix.f-(baseline+i*step))<.01};
   })};
  })};
 });
 expect(geometry.scale).toBeGreaterThan(0);
 expect(geometry.axes).toHaveLength(6);
 for(const axis of geometry.axes){
  expect(axis.rows).toHaveLength(visibleCount);
  let bottom=axis.label.bottom;
  for(const row of axis.rows){
   expect(row.normalized,'Fresh SVG must have measured value-row positioning').toBe(true);
   expect(row.text.left,'Symbol must not overlap value text').toBeGreaterThanOrEqual(row.symbol.right-.75);
   expect(Math.min(row.text.top,row.symbol.top),'Value row must not overlap the preceding label or row').toBeGreaterThanOrEqual(bottom-.75);
   bottom=Math.max(row.text.bottom,row.symbol.bottom);
  }
 }
}

test('Compare workspace: contextual links, profile parity, swap, period and shareable routes',async ({page},testInfo)=>{
 await page.goto('/');
 const source=await page.evaluate(()=>{
  const players=D.players.filter(p=>Number.isFinite(historicalProfileFor(p).dnaScore)).slice(0,2);
  return players.map(p=>({id:String(p.id),name:p.currentName,all:profileSelectedPeriod(p,'all').dnaScore,recent:profileSelectedPeriod(p,'recent').dnaScore,classification:{all:performanceLabels[playerRequirementScore(p).category],recent:performanceLabels[recentPlayerPerformance(p)?.category||'unavailable']},coverage:{all:profileSelectedPeriod(p,'all').count,recent:profileSelectedPeriod(p,'recent').count},axes:Object.fromEntries(['all','recent'].map(period=>[period,profileSelectedPeriod(p,period).axes.map(axis=>({key:axis.key,label:axis.label,score:axis.score}))]))}));
 });
 test.skip(source.length<2,'Two rated players required');
 const [a,b]=source,format=v=>Number.isFinite(v)?v.toFixed(1):'—';
 // Fictional historical links: explicit same-owner alias only, no split redirect.
 const oldLinks=await page.evaluate(()=>{
  const id=String(D.players[0].id),other=String(D.players[1].id),old='fictional-old-link',retired='fictional-retired-link',hash=location.hash;
  const previous={eventMembership:D.eventMembership,profileRedirects:D.profileRedirects,assessmentRegistry:D.assessmentRegistry};
  try{
   delete D.assessmentRegistry; // Exercise the pre-registry compatibility contract.
    D.eventMembership={schemaVersion:2,publicationApproved:true,scoringApproved:true,profiles:Object.fromEntries(D.players.map(p=>[String(p.id),String(p.id)===id?Object.fromEntries(D.events.map(e=>[String(e.id),'uncertain'])):'legacy']))};
   D.profileRedirects={[old]:id};
   history.replaceState(history.state,'','#compare?'+new URLSearchParams({mode:'players',a:old,b:id,c:retired}));
   const duplicate=compareState(),resolved=playerById(encodeURIComponent(old))?.id,missing=playerById(retired);
   history.replaceState(history.state,'','#compare?'+new URLSearchParams({mode:'players',a:retired,b:other}));
   const split=compareState();
   D.eventMembership.scoringApproved=false;
   return {id,other,resolved,missing:!!missing,duplicate:[duplicate.a,duplicate.b,duplicate.c],split:[split.a,split.b],unapproved:!!playerById(old)};
  }finally{
   for(const [key,value] of Object.entries(previous))if(value===undefined)delete D[key];else D[key]=value;
   history.replaceState(history.state,'',location.pathname+location.search+hash);
  }
 });
 expect(oldLinks.resolved).toBe(oldLinks.id);expect(oldLinks.missing).toBe(false);expect(oldLinks.duplicate).toEqual([oldLinks.id,'','']);expect(oldLinks.split).toEqual(['',oldLinks.other]);expect(oldLinks.unapproved).toBe(false);

 await page.goto('/#player/'+encodeURIComponent(await publicAssessmentId(page,a.id)));
 await page.locator('.compare-entry').click();
 await expect(page.locator('#app h1')).toHaveText('Compare players');
 await expect(page).toHaveTitle('Compare players · Alliance Mobilization · Kingdom 3662');
 await expect(page.locator('#compare-a')).toHaveAttribute('data-compare-id',a.id);
 await expect(page.locator('#compare-b')).toHaveValue('');
 await expect(page.getByRole('combobox',{name:'Player A',exact:true})).toHaveValue(a.name);
 await expect(page.locator('.compare-setup select')).toHaveCount(0);
 await expect(page.locator('.compare-setup input[role="combobox"]')).toHaveCount(2);
 await page.locator('#compare-b').click();
 await expect(page.locator('#compare-b-options [data-compare-option="'+a.id+'"]')).toHaveCount(0);
 await expect(page.locator('#compare-b-options [data-compare-option="'+b.id+'"]')).toBeVisible();
 await page.locator('#compare-b').fill('zz-no-match-98765');
 await expect(page.locator('#compare-b-status')).toHaveText('No matching profiles');
 await expect(page.locator('#compare-b-options [role="option"]')).toHaveCount(0);
 await page.locator('#compare-b').press('Escape');
 await expect(page.locator('#compare-b')).toHaveValue('');
 await expect(page.locator('#compare-b')).toHaveAttribute('aria-expanded','false');
 await chooseCompareSubject(page,'b',b,'keyboard');
 await expect(page.locator('#compareResults')).toBeVisible();
 await expect(page.locator('[data-compare-score="a"]')).toContainText(format(a.all));
 await expect(page.locator('[data-compare-score="b"]')).toContainText(format(b.all));
 const metrics=page.locator('section[aria-labelledby="compareMetrics"]');
 const periodControls=metrics.locator('.compare-period-control');
 const info=metrics.locator('.compare-radar-info');
 await expect(info).toHaveCount(1);
 await expect(info).toBeVisible();
 await expect(info).toHaveAttribute('data-tip-title','Metric comparison methodology');
 await expect(info).toHaveAttribute('data-tip-value','All-time · Six equally weighted metrics');
 await expect(info).toHaveAttribute('data-tip-detail',/150% of the benchmark/);
 await expect(info).toHaveAttribute('data-tip-detail',/Missing scores remain unavailable/);
 await info.focus();
 await expect(info).toBeFocused();
 const chartTooltip=page.locator('.chart-hover-tooltip');
 await expect(chartTooltip).toHaveCount(1);
 await expect(chartTooltip).toBeVisible();
 await expect(chartTooltip.locator('.chart-tip-value')).toHaveText('All-time · Six equally weighted metrics');
 const originalTooltip=await chartTooltip.elementHandle();
 await expect(periodControls.getByRole('group',{name:'Shared player assessment period'})).toBeVisible();
 await expect(page.locator('#compareOverview,[data-page-section="compareOverview"],#compareResults .compare-score-card,#compareResults .compare-difference')).toHaveCount(0);
 await expect(metrics.locator('.compare-player-radar-card')).toHaveCount(1);
 await expect(metrics.locator('.compare-player-summary')).toHaveCount(2);
 await expect(page.locator('.in-page-navigation [data-page-section]')).toHaveCount(3);
 const checkSummaries=async (selected,reference,period)=>{
  for(const [side,p] of [['a',selected],['b',reference]]){
   const subject=metrics.locator('[data-compare-subject="'+side+'"]');
   await expect(subject.locator('h3 a')).toHaveText(p.name);
   await expect(subject.locator('[data-compare-classification]')).toHaveText(p.classification[period]);
   await expect(subject.locator('[data-compare-classification]')).toHaveAttribute('data-tip-value',p.classification[period]);
   await expect(subject.locator('[data-compare-classification]')).toHaveAttribute('data-tip-detail',/can exceed 100%.*Classification is not determined by Overall alone.*Not rated means insufficient comparable evidence/);
   await expect(subject.locator('[data-compare-score]')).toContainText(format(p[period]));
   await expect(subject.locator('.compare-coverage')).toHaveText(p.coverage[period]+' eligible events');
  }
 };
 await checkSummaries(a,b,'all');
 await expect(page.locator('.compare-setup [data-compare-key="period"]')).toHaveCount(0);
 await expect(metrics.locator('.compare-radar')).toBeVisible();
 await expect(metrics.locator('.compare-metric-row,table,[data-compare-key="visual"]')).toHaveCount(0);
 await expect(metrics.locator('[data-compare-axis]')).toHaveCount(6);
 const checkAxes=async (selected,reference,period)=>{
  for(const [i,axis] of selected.axes[period].entries()){
   const target=metrics.locator('[data-compare-axis="'+axis.key+'"]');
   await expect(target).toHaveAttribute('tabindex','0');
   await expect(target).toHaveAttribute('data-tip-title',axis.label);
   const pct=v=>Number.isFinite(v)?v.toFixed(1)+'%':'—';
   await expect(target.locator('[data-compare-value-side="a"]')).toHaveText(pct(axis.score));
   await expect(target.locator('[data-compare-value-side="b"]')).toHaveText(pct(reference.axes[period][i].score));
  }
 };
 await checkAxes(a,b,'all');
 await expectSemanticColor(metrics.locator('.compare-radar-value.b').first(), 'fill', '--compare-subject-b');
 await expect(metrics.locator('rect.compare-radar-dot.b').first()).toBeVisible();
 await expect(metrics.locator('circle.compare-radar-dot.b')).toHaveCount(0);
 await expect(metrics.locator('.compare-player-summary.b .compare-swatch')).toHaveCSS('border-radius','1px');
 await expect(metrics.locator('.compare-radar-dot.b').first()).toHaveCSS('fill','none');
 await expectSemanticColor(metrics.locator('.compare-radar-dot.b').first(), 'stroke', '--compare-b-mark');
 await expect(metrics.locator('[data-compare-axis]').first()).toHaveAttribute('data-chart-tip','');
 await periodControls.locator('[data-compare-value="recent"]').click();
 await expect(info).toHaveAttribute('data-tip-value','Last 3 events · Six equally weighted metrics');
 await expect(info).toHaveAttribute('data-tip-detail',/alliance event window is identical for all players/);
 await expect(metrics.locator('.compare-assessment-note')).toContainText('Same latest three alliance events; eligible results may differ.');
 await expect(metrics.locator('[data-compare-axis="participation"]')).toHaveAttribute('data-tip-detail',/including missed events in that fixed window/);
 await expect(chartTooltip).toHaveCount(1);
 await expect(chartTooltip).toBeHidden();
 expect(await originalTooltip.evaluate(node=>node.isConnected&&node===document.querySelector('.chart-hover-tooltip'))).toBe(true);
 await info.focus();
 await expect(chartTooltip).toBeVisible();
 await expect(chartTooltip.locator('.chart-tip-value')).toHaveText('Last 3 events · Six equally weighted metrics');
 await info.press('Escape');
 await expect(chartTooltip).toBeHidden();
 await originalTooltip.dispose();
 await expect(page.locator('[data-compare-score="a"]')).toContainText(format(a.recent));
 await expect(page.locator('[data-compare-score="b"]')).toContainText(format(b.recent));
 await checkAxes(a,b,'recent');
 await checkSummaries(a,b,'recent');
 await assertCompareRadarLayout(metrics,2);
 await periodControls.locator('[data-compare-value="all"]').click();
 await assertCompareRadarLayout(metrics,2);
 await periodControls.locator('[data-compare-value="recent"]').click();
 await assertCompareRadarLayout(metrics,2);
 await page.locator('#compareSwap').click();
 await expect(page.locator('#compare-a')).toHaveAttribute('data-compare-id',b.id);
 await expect(page.locator('#compare-b')).toHaveAttribute('data-compare-id',a.id);
 await checkAxes(b,a,'recent');
 await checkSummaries(b,a,'recent');
 await assertCompareRadarLayout(metrics,2);
 await expect(metrics.locator('.compare-radar')).toBeVisible();
 await expect(metrics.locator('table')).toHaveCount(0);
 await expect(page.locator('section[aria-labelledby="compareRecorded"] table')).toBeVisible();
 const saved=page.url();
 expect(new URLSearchParams(new URL(saved).hash.split('?')[1]).has('visual')).toBe(false);
 await page.reload();
 await expect(page).toHaveURL(saved);
 await expect(page.locator('#compare-a')).toHaveAttribute('data-compare-id',b.id);
 await expect(page.locator('[data-compare-key="period"][data-compare-value="recent"]')).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('.compare-radar')).toBeVisible();
 await checkAxes(b,a,'recent');
 await page.goto(saved+'&visual=bars');
 await expect(metrics.locator('.compare-radar')).toBeVisible();
 await expect(metrics.locator('.compare-metric-row,table')).toHaveCount(0);
 await checkAxes(b,a,'recent');
 const output=path.join('screenshots',testInfo.project.name);
 await fs.mkdir(output,{recursive:true});
 await captureOverview(page,path.join(output,'compare-players.png'));
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(2);
 await page.locator('.compare-player-summary.a h3 a').click();
 await expect(page.locator('#app h1')).toHaveText(b.name);
 await page.getByRole('button',{name:'Back to Compare'}).click();
 await expect(page.locator('#compare-a')).toHaveAttribute('data-compare-id',b.id);
 await expect(page.locator('#compare-b')).toHaveAttribute('data-compare-id',a.id);
 await page.goto('/#compare?mode=players&a='+encodeURIComponent(await publicAssessmentId(page,a.id))+'&b='+encodeURIComponent(await publicAssessmentId(page,a.id)));
 await expect(page.locator('#compare-b')).toHaveValue('');
 await expect(page.locator('#compareResults')).toHaveCount(0);
});

test('Compare events: reported totals, descriptive metrics, distribution and reference direction',async ({page},testInfo)=>{
 await page.goto('/');
 const source=await page.evaluate(()=>D.events.slice(-2).map(e=>({id:String(e.id),name:e.name,points:eventAnalytics(e).reportedPoints})).reverse());
 test.skip(source.length<2,'Two recorded events required');
 const [a,b]=source;
 await page.goto('/#event/'+encodeURIComponent(a.id));
 await page.locator('.compare-entry').click();
 await expect(page.locator('#compare-a')).toHaveAttribute('data-compare-id',a.id);
 await expect(page.locator('[data-compare-key="mode"][data-compare-value="events"]')).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('#app h1')).toHaveText('Compare events');
 await expect(page).toHaveTitle('Compare events · Alliance Mobilization · Kingdom 3662');
 await expect(page.locator('[data-compare-key="period"]')).toHaveCount(0);
 await chooseCompareSubject(page,'b',b);
 await expect(page.locator('[data-compare-points="a"]')).toHaveText(Number.isFinite(a.points)?a.points.toLocaleString('en-US'):'—');
 await expect(page.locator('[data-compare-points="b"]')).toHaveText(Number.isFinite(b.points)?b.points.toLocaleString('en-US'):'—');
 await expect(page.locator('.compact-event-comparison .compare-key-metric')).toHaveCount(6);
 await expect(page.locator('[data-compare-key-metric="activeShare"] .compare-key-value').first()).toHaveAttribute('data-tip-detail',/valid point entries with positive points, not membership participation/);
 await expect(page.locator('[data-compare-key-metric="requirementAttainment"] .compare-key-value').first()).toHaveAttribute('data-tip-detail',/100% equals the minimum and values can exceed 100%/);
 await expect(page.locator('[data-compare-key-metric="questEfficiency"] .compare-key-value').first()).toHaveAttribute('data-tip-detail',/separate from quest-completion eligibility/);
 await expect(page.locator('.compact-event-comparison .compare-key-metric-row')).toHaveCount(12);
 await expect(page.locator('.compare-key-bar').first()).toHaveCSS('height','4px');
 await expect(page.locator('.compare-event-metric-table')).toHaveCount(0);
 await expect(page.locator('.compare-metric-dimension.reliability .compare-key-metric')).toHaveCount(3);
 await expect(page.locator('.compare-metric-dimension.contribution .compare-key-metric')).toHaveCount(3);
 await expect(page.locator('[data-compare-point-delta="b"]')).toHaveAttribute('data-tip-detail',/Event B minus Event A/);
 await expect(page.locator('.compare-quality-details')).not.toHaveAttribute('open','');
 await expect(page.locator('section[aria-labelledby="compareDistribution"] .compare-distribution-band')).toHaveCount(7);
 await page.locator('.compare-quality-details summary').click();
 await page.locator('[data-compare-key="measure"][data-compare-value="points"]').click();
 await expect(page.locator('section[aria-labelledby="compareDistribution"]')).toContainText('Share of reconstructed valid points');
 await page.locator('#compareSwap').click();
 await expect(page.locator('#compare-a')).toHaveAttribute('data-compare-id',b.id);
 await expect(page.locator('#compare-b')).toHaveAttribute('data-compare-id',a.id);
 const quality=page.locator('.compare-quality-details');
 await expect(quality).toHaveAttribute('open','');
 await quality.locator('summary').click();
 await expect(quality).not.toHaveAttribute('open','');
 const diagnostics=quality.getByRole('region',{name:'Event data quality',includeHidden:true});
 await expect(diagnostics.locator('tbody tr')).toHaveCount(6);
 await expect(diagnostics).not.toBeVisible();
 await quality.locator('summary').click();
 await expect(diagnostics).toBeVisible();
 await expect(quality.getByRole('region',{name:'Recorded event metadata'}).locator('tbody tr')).toHaveCount(3);
 await expect(quality.getByRole('region',{name:'Contribution concentration comparison'}).locator('tbody tr')).toHaveCount(3);
 await expect(quality.locator('.compare-evidence-section>h3')).toHaveText(['Contribution distribution','Contribution profile','Recorded results','Data quality']);
 await expect(quality.locator('.compare-table-card')).toHaveCount(0);
 await expect(quality.locator('.compare-evidence-table')).toHaveCount(3);
 await checkComparisonTableViews(page,quality);
 for(const table of await quality.locator('.compare-evidence-table').all()){
  await expect(table.locator('thead th')).toHaveCount(3);
  await expect(table.locator('thead th')).toHaveText(['Metric','Event A','Event B']);
  await expect(table).toHaveCSS('table-layout','fixed');
 }
 const geometry=await quality.locator('.compare-evidence-scroll').evaluateAll(nodes=>nodes.map(el=>{const r=el.getBoundingClientRect();return {left:r.left,width:r.width};}));
 for(const box of geometry.slice(1)){expect(Math.abs(box.left-geometry[0].left)).toBeLessThanOrEqual(1);expect(Math.abs(box.width-geometry[0].width)).toBeLessThanOrEqual(1);}
 await expect(page.locator('.compare-event-identity').first()).toHaveCSS('gap','8px');
 await expect(page.locator('.compare-key-bar').first()).toHaveCSS('height','4px');
 await expect(page.locator('.compare-event-metric-summary .compare-chart-header')).toHaveCSS('margin-bottom','16px');
 const expandedOutput=path.join('screenshots',testInfo.project.name);
 await fs.mkdir(expandedOutput,{recursive:true});
 await captureOverview(page,path.join(expandedOutput,'compare-events-expanded.png'));
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(2);
 await quality.locator('summary').click();
 const output=path.join('screenshots',testInfo.project.name);
 await fs.mkdir(output,{recursive:true});
 await captureOverview(page,path.join(output,'compare-events.png'));
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(2);
 await page.locator('[data-compare-key="mode"][data-compare-value="players"]').click();
 await expect(page.locator('#compare-a')).toHaveValue('');
 await expect(page.locator('#compare-b')).toHaveValue('');
 await expect(page.locator('#compareResults')).toHaveCount(0);
});


test('Optional third player: two remain sufficient, three shareable, exact radar and removable',async ({page},testInfo)=>{
 await page.goto('/');
 const source=await page.evaluate(()=>D.players.filter(p=>Number.isFinite(profileSelectedPeriod(p,'all').dnaScore)).slice(0,3).map(p=>({id:String(p.id),name:p.currentName,profiles:Object.fromEntries(['all','recent'].map(period=>{
  const profile=profileSelectedPeriod(p,period);
  return [period,{score:profile.dnaScore,axes:profile.axes.map(axis=>({key:axis.key,score:axis.score})),category:performanceLabels[period==='recent'?(recentPlayerPerformance(p)?.category||'unavailable'):playerRequirementScore(p).category]}];
 }))})));
 expect(source.length).toBe(3);
 const [a,b,c]=source,params=new URLSearchParams({mode:'players',a:await publicAssessmentId(page,a.id),b:await publicAssessmentId(page,b.id)});
 await page.goto('/#compare?'+params);
 const card=page.locator('.compare-player-radar-card');
 await expect(card.locator('.compare-player-summary')).toHaveCount(2);
 await expect(page.locator('#compare-c')).toHaveCount(0);
 await page.locator('#compareAdd').click();
 await expect(page.locator('#compare-c')).toHaveValue('');
 await expect(card.locator('.compare-player-summary')).toHaveCount(2);
 await expect(page.locator('#compareCopy')).toBeEnabled();
 const copyLink=page.getByRole('button',{name:'Copy comparison link',exact:true});
 await expect(copyLink.locator('svg.signal-metric-icon')).toBeVisible();
 await expect(copyLink.locator('svg.signal-metric-icon')).toHaveAttribute('aria-hidden','true');
 await expect(copyLink.locator('svg.signal-metric-icon')).toHaveAttribute('focusable','false');
 await expect(page.locator('#compareSwapBC')).toBeDisabled();
 await page.locator('#compare-c').click();
 await expect(page.locator('#compare-c-options [data-compare-option="'+a.id+'"],#compare-c-options [data-compare-option="'+b.id+'"]')).toHaveCount(0);
 await chooseCompareSubject(page,'c',c);
 await expect(card.locator('.compare-player-summary')).toHaveCount(3);
 await assertCompareRadarLayout(card,3);
 await expect(page.locator('#compareAdd')).toHaveCount(0);
 await page.locator('#compare-a').click();
 await expect(page.locator('#compare-a-options [data-compare-option="'+c.id+'"]')).toHaveCount(0);
 await page.locator('#compare-a').press('Escape');
 await page.locator('#compare-b').click();
 await expect(page.locator('#compare-b-options [data-compare-option="'+c.id+'"]')).toHaveCount(0);
 await page.locator('#compare-b').press('Escape');
 const check=async (players,period)=>{
  for(const [i,p] of players.entries()){
   const side=['a','b','c'][i],profile=p.profiles[period];
   const summary=card.locator('[data-compare-subject="'+side+'"]');
   await expect(summary.locator('h3 a')).toHaveText(p.name);
   await expect(summary.locator('[data-compare-classification]')).toHaveText(profile.category);
   await expect(summary.locator('[data-compare-score]')).toContainText(Number.isFinite(profile.score)?profile.score.toFixed(1):'—');
   for(const axis of profile.axes)await expect(card.locator('[data-compare-axis="'+axis.key+'"] [data-compare-value-side="'+side+'"]')).toHaveText(Number.isFinite(axis.score)?axis.score.toFixed(1)+'%':'—');
  }
  const scores=players.map(p=>p.profiles[period].score);
  await expect(card.locator('[data-compare-spread]')).toHaveText(scores.every(Number.isFinite)?(Math.max(...scores)-Math.min(...scores)).toFixed(1)+' pts':'—');
 };
 await check([a,b,c],'all');
 await expectSemanticColor(card.locator('path.compare-radar-dot.c').first(), 'stroke', '--compare-c-mark');
 await expect(card.locator('.compare-radar-info')).toHaveCount(0);
 await expect(page.locator('.compare-radar-info')).toHaveAttribute('data-tip-detail',/outlined diamonds Player C/);
 const toggle=card.locator('[data-compare-series-toggle="c"]');
 await toggle.click();
 await expect(toggle).toHaveAttribute('aria-pressed','false');
 await expect(card.locator('[data-compare-series="c"]')).toHaveCount(0);
 await expect(card.locator('[data-compare-value-side="c"]')).toHaveCount(0);
 await expect(card.locator('.compare-radar-values > .compare-radar-value-row')).toHaveCount(12);
 await assertCompareRadarLayout(card,2);
 await expect(toggle.locator('svg')).toBeVisible();
 await expect(toggle).toContainText('Hidden');
 expect(await card.locator('[data-compare-axis]').first().getAttribute('data-tip-value')).not.toContain(c.name+':');
 expect(await card.locator('[data-compare-axis]').first().getAttribute('data-tip-detail')).not.toContain(c.name+':');
 await expect(card.locator('.compare-player-summary.c [data-compare-score]')).toBeVisible();
 const hiddenIcon=await toggle.locator('svg').innerHTML();
 const toggleB=card.locator('[data-compare-series-toggle="b"]');
 await toggleB.click();
 await expect(card.locator('[data-compare-value-side="b"]')).toHaveCount(0);
 await expect(card.locator('.compare-radar-values > .compare-radar-value-row')).toHaveCount(6);
 await assertCompareRadarLayout(card,1);
 await card.locator('[data-compare-series-toggle="a"]').click();
 await expect(card.locator('[data-compare-series-toggle="a"]')).toHaveAttribute('aria-pressed','true');
 await toggleB.click();
 await toggle.click();
 await expect(toggle.locator('svg')).toBeVisible();
 expect(await toggle.locator('svg').innerHTML()).not.toBe(hiddenIcon);
 await expect(card.locator('[data-compare-series="c"]').first()).toBeVisible();
 await expect(card.locator('[data-compare-value-side="c"]')).toHaveCount(6);
 await expect(card.locator('.compare-radar-values > .compare-radar-value-row')).toHaveCount(18);
 await assertCompareRadarLayout(card,3);
 await expect(card.locator('rect.compare-radar-dot.b').first()).toBeVisible();
 await page.locator('[data-compare-key="period"][data-compare-value="recent"]').click();
 await check([a,b,c],'recent');
 await assertCompareRadarLayout(card,3);
 await page.locator('[data-compare-key="period"][data-compare-value="all"]').click();
 await assertCompareRadarLayout(card,3);
 await page.locator('[data-compare-key="period"][data-compare-value="recent"]').click();
 await assertCompareRadarLayout(card,3);
 await page.locator('#compareSwap').click();
 await check([b,a,c],'recent');
 await assertCompareRadarLayout(card,3);
 await expect(page.getByRole('button',{name:'Swap Player B and Player C',exact:true})).toBeEnabled();
 await page.locator('#compareSwapBC').click();
 await check([b,c,a],'recent');
 await assertCompareRadarLayout(card,3);
 await expect(page.locator('#compare-c')).toHaveAttribute('data-compare-id',a.id);
 await page.locator('#compareSwapBC').click();
 await check([b,a,c],'recent');
 const saved=page.url();
 expect(new URLSearchParams(new URL(saved).hash.split('?')[1]).get('c')).toBe(await publicAssessmentId(page,c.id));
 await page.reload();
 await check([b,a,c],'recent');
 const output=path.join('screenshots',testInfo.project.name);
 await fs.mkdir(output,{recursive:true});
 await captureOverview(page,path.join(output,'compare-three-players.png'));
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(2);
 await page.locator('.compare-player-summary.c h3 a').click();
 await expect(page.locator('#app h1')).toHaveText(c.name);
 await page.getByRole('button',{name:'Back to Compare'}).click();
 await expect(page.locator('#compare-c')).toHaveAttribute('data-compare-id',c.id);
 await page.locator('#compareRemove').click();
 await expect(page.locator('#compare-c')).toHaveCount(0);
 await expect(card.locator('.compare-player-summary')).toHaveCount(2);
 await expect(card.locator('[data-compare-delta="overall"]')).toBeVisible();
 await assertCompareRadarLayout(card,2);
 await expect(page.locator('#compareAdd')).toBeFocused();
 await page.goto('/#compare?'+params+'&c='+encodeURIComponent(await publicAssessmentId(page,a.id)));
 await expect(card.locator('.compare-player-summary')).toHaveCount(2);
});

test('Optional third event: grouped distribution, native values, reference differences and return to two',async ({page},testInfo)=>{
 await page.goto('/');
 const source=await page.evaluate(()=>D.events.slice(-3).reverse().map(e=>({id:String(e.id),name:e.name,points:eventAnalytics(e).reportedPoints,metrics:eventAnalytics(e)})));
 expect(source.length).toBe(3);
 const [a,b,c]=source,params=new URLSearchParams({mode:'events',a:a.id,b:b.id});
 await page.goto('/#compare?'+params);
 const outcome=page.locator('section[aria-labelledby="compareOutcome"]') ,metrics=page.locator('section[aria-labelledby="compareKeyMetrics"]'),distribution=page.locator('section[aria-labelledby="compareDistribution"]');
 await expect(outcome.locator('.compare-event-subject')).toHaveCount(2);
 await page.locator('#compareAdd').click();
 await expect(outcome.locator('.compare-event-subject')).toHaveCount(2);
 await chooseCompareSubject(page,'c',c);
 await expect(outcome.locator('.compare-event-subject')).toHaveCount(3);
 await expect(outcome.locator('[data-compare-points="c"]')).toHaveText(Number.isFinite(c.points)?c.points.toLocaleString('en-US'):'—');
 await expect(outcome.locator('[data-compare-point-delta]')).toHaveCount(2);
 await expect(outcome.locator('.compare-key-metric')).toHaveCount(6);
 await expect(outcome.locator('.compare-key-metric-row')).toHaveCount(18);
 await expect(outcome.locator('[data-compare-metric-side="c"]')).toHaveCount(6);
 await expect(metrics).toBeVisible();
 await expect(metrics.locator('.compare-key-metric')).toHaveCount(6);
 await expect(outcome.locator('[data-compare-placement]')).toHaveCount(3);
 const expectedDelta=(v,ref)=>Number.isFinite(v)&&Number.isFinite(ref)&&ref>0?(Math.round((v-ref)/ref*1000)/10>0?'+':'')+(Math.round((v-ref)/ref*1000)/10).toFixed(1)+'%':null;
 for(const [side,event] of [['b',b],['c',c]]){const expected=expectedDelta(event.points,a.points);if(expected!==null)await expect(outcome.locator('[data-compare-point-delta="'+side+'"]')).toHaveText(expected);}
 for(const key of ['requirementRate','activeShare','questCompletion','averagePoints','questEfficiency','requirementAttainment']){
  const metric=metrics.locator('[data-compare-key-metric="'+key+'"]');const scale=Number(await metric.getAttribute('data-scale-max'));expect(scale).toBeGreaterThan(0);
  for(const [side,event] of [['a',a],['b',b],['c',c]]){const value=event.metrics[key];if(Number.isFinite(value))expect(scale).toBeGreaterThanOrEqual(value);await expect(metric.locator('[data-compare-metric-side="'+side+'"] button')).toHaveText(!Number.isFinite(value)?'—':key==='averagePoints'?Math.round(value).toLocaleString('en-US'):value.toFixed(1)+(key==='questEfficiency'?'':'%'));}
 }
 const markerContract=async(root)=>{
  for(const side of ['a','b','c']){
   // Inactive compact/full table labels have no rendered transform in Chromium.
   const markers=root.locator('.compare-swatch.'+side+':visible');
   expect(await markers.count()).toBeGreaterThan(0);
   for(const marker of await markers.all()){
    await expect(marker).toHaveCSS('width','10px');
    await expect(marker).toHaveCSS('height','10px');
    await expect(marker).toHaveCSS('flex-basis','10px');
    await expect(marker).toHaveCSS('border-radius',side==='a'?'50%':side==='b'?'1px':'0px');
    if(side==='a')await expectSemanticColor(marker,'background-color','--compare-a-mark');
    else{
     await expect(marker).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
     await expect(marker).toHaveCSS('border-top-width','2px');
     await expectSemanticColor(marker,'border-top-color',side==='b'?'--compare-b-mark':'--compare-c-mark');
     if(side==='c'){
      const matrix=await marker.evaluate(el=>{const m=new DOMMatrixReadOnly(getComputedStyle(el).transform);return [m.a,m.b,m.c,m.d];});
      const unit=Math.SQRT1_2;
      [unit,unit,-unit,unit].forEach((value,i)=>expect(matrix[i]).toBeCloseTo(value,4));
     }
    }
   }
  }
 };
 await markerContract(outcome);
 const eventSize=await outcome.locator('[data-compare-points="a"]').evaluate(el=>({font:getComputedStyle(el).fontSize,line:getComputedStyle(el).lineHeight,weight:getComputedStyle(el).fontWeight}));
 const playerIds=await page.evaluate(()=>D.players.filter(p=>Number.isFinite(profileSelectedPeriod(p,'all').dnaScore)).slice(0,3).map(p=>String(p.id)));
 await page.goto('/#compare?'+new URLSearchParams({mode:'players',a:playerIds[0],b:playerIds[1],c:playerIds[2]}));
 await expect(page.locator('[data-compare-score="a"]')).toBeVisible();
 await markerContract(page.locator('.compare-player-summaries'));
 const recorded=page.locator('section[aria-labelledby="compareRecorded"]');
 await markerContract(recorded);
 const recordedRegion=recorded.locator('[data-mobile-listing^="compare-"]');
 if(page.viewportSize().width<=900){
  const key=await recordedRegion.getAttribute('data-mobile-listing');
  const toolbar=recorded.locator('[data-mobile-toolbar="'+key+'"]');
  await toolbar.getByRole('button',{name:'Compact',exact:true}).click();
  await expect(recordedRegion).toHaveAttribute('data-mobile-mode','compact');
  await markerContract(recordedRegion);
  await toolbar.getByRole('button',{name:'Full table',exact:true}).click();
  await expect(recordedRegion).toHaveAttribute('data-mobile-mode','full');
 }
 await markerContract(recordedRegion);
 expect(await page.locator('[data-compare-score="a"]').evaluate(el=>({font:getComputedStyle(el).fontSize,line:getComputedStyle(el).lineHeight,weight:getComputedStyle(el).fontWeight}))).toEqual(eventSize);
 await page.goto('/#compare?'+new URLSearchParams({mode:'events',a:a.id,b:b.id,c:c.id}));
 await expect(metrics.locator('[data-compare-metric-side="c"] button').first()).toHaveAttribute('data-tip-detail',/Event C minus Event A/);
 await expect(distribution.locator('.compare-distribution-band')).toHaveCount(7);
 await expect(distribution.locator('[data-compare-band-side="c"]')).toHaveCount(7);
 const share=(numerator,denominator)=>denominator>0&&Number.isFinite(numerator)?(100*numerator/denominator).toFixed(1)+'%':'—';
 await expect(distribution.locator('[data-compare-band-side="c"]').first()).toHaveAttribute('data-tip-value',share(c.metrics.bands.zero.count,c.metrics.recordedEntries));
 await page.locator('.compare-quality-details summary').click();
 await markerContract(distribution.locator('.compare-compact-legend'));
 await checkComparisonTableViews(page,page.locator('.compare-quality-details'));
 for(const table of await page.locator('.compare-evidence-table').all()){
  await expect(table.locator('thead th')).toHaveText(['Metric','Event A','Event B','Event C']);
  await expect(table.locator('thead th')).toHaveCount(4);
 }
 await expect(page.locator('.compare-evidence-table').first().locator('tbody tr').first().locator('td button').first()).toHaveAttribute('data-tip-detail',/Event B minus Event A/);
 const expandedOutput=path.join('screenshots',testInfo.project.name);
 await fs.mkdir(expandedOutput,{recursive:true});
 await captureOverview(page,path.join(expandedOutput,'compare-three-events-expanded.png'));

 await page.locator('[data-compare-key="measure"][data-compare-value="points"]').click();
 await expect(page.locator('.compare-quality-details')).toHaveAttribute('open','');
 await expect(distribution.locator('[data-compare-band-side="c"]').first()).toHaveAttribute('data-tip-value',share(c.metrics.bands.zero.points,c.metrics.recordedPoints));
 await page.locator('#compareSwap').click();
 await expect(page.locator('#compare-a')).toHaveAttribute('data-compare-id',b.id);
 await expect(page.locator('#compare-b')).toHaveAttribute('data-compare-id',a.id);
 await expect(page.locator('#compare-c')).toHaveAttribute('data-compare-id',c.id);
 await page.getByRole('button',{name:'Swap Event B and Event C',exact:true}).click();
 await expect(page.locator('#compare-b')).toHaveAttribute('data-compare-id',c.id);
 await expect(page.locator('#compare-c')).toHaveAttribute('data-compare-id',a.id);
 await expect(outcome.locator('[data-compare-points="c"]')).toHaveText(Number.isFinite(a.points)?a.points.toLocaleString('en-US'):'—');
 await page.reload();
 await expect(page.locator('#compare-c')).toHaveAttribute('data-compare-id',a.id);
 await expect(outcome.locator('.compare-event-subject')).toHaveCount(3);
 await page.locator('#compareSwapBC').click();
 const output=path.join('screenshots',testInfo.project.name);
 await fs.mkdir(output,{recursive:true});
 await captureOverview(page,path.join(output,'compare-three-events.png'));
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(2);
 await page.locator('#compareRemove').click();
 await expect(outcome.locator('.compare-event-subject')).toHaveCount(2);
 await expect(distribution.locator('.compare-distribution-band')).toHaveCount(7);
 await expect(distribution.locator('.compare-grouped-distribution')).toHaveCount(1);
 await expect(distribution.locator('[data-compare-band-side="c"]')).toHaveCount(0);
 await page.locator('#compareAdd').click();
 await chooseCompareSubject(page,'c',c);
 await page.locator('[data-compare-key="mode"][data-compare-value="players"]').click();
 await expect(page.locator('#compare-c')).toHaveCount(0);
 await expect(page.locator('#compare-a')).toHaveValue('');
 await expect(page.locator('#compare-b')).toHaveValue('');
});

test('Comparison picker: former names, keyboard navigation, cancel and clear',async ({page})=>{
 await page.goto('/#compare');
 const former=await page.evaluate(()=>{
  for(const p of D.players){
   const alias=(p.names||[]).find(n=>n&&n!==p.currentName&&!p.currentName.toLowerCase().includes(n.toLowerCase()));
   if(alias)return {id:String(p.id),name:profileDisplayName(p),alias};
  }
  return null;
 });
 expect(former).toBeTruthy();
 const field=page.getByRole('combobox',{name:'Player A',exact:true});
 await field.fill(former.alias);
 const option=page.locator('#compare-a-options [data-compare-option="'+former.id+'"]');
 await expect(option).toContainText(former.name);
 await expect(option).toContainText('Matched former name:');
 await option.click();
 await expect(field).toHaveValue(former.name);
 await field.click();
 await field.fill('zz-no-match-98765');
 await field.press('Escape');
 await expect(field).toHaveValue(former.name);
 await field.click();
 await field.press('ArrowDown');
 await expect(field).toHaveAttribute('aria-activedescendant','compare-a-option-clear');
 await field.press('Enter');
 await expect(field).toHaveValue('');
 await expect(field).toHaveAttribute('data-compare-id','');
 await field.press('ArrowDown');
 await expect(field).toHaveAttribute('aria-activedescendant','compare-a-option-0');
 await field.press('Enter');
 await expect(field).not.toHaveValue('');
 await expect(field).toHaveAttribute('aria-expanded','false');
 await field.click();
 if(await page.evaluate(()=>matchMedia('(max-width:680px)').matches)){
  const backdrop=field.locator('..').locator('.compare-picker-backdrop');
  await expect(backdrop).toBeVisible();
  await backdrop.click({position:{x:4,y:4}});
 }else await page.locator('#compareSelection').click();
 await expect(field).toHaveAttribute('aria-expanded','false');
});


async function readShareMetadata(page,request,url){
 const response=await request.get(url);
 expect(response.ok(),url).toBe(true);
 const html=await response.text();
 return page.evaluate(markup=>{
  const doc=new DOMParser().parseFromString(markup,'text/html');
  const get=property=>doc.querySelector('meta[property="'+property+'"]')?.content||null;
  return {title:get('og:title'),description:get('og:description'),site:get('og:site_name'),image:get('og:image'),imageAlt:get('og:image:alt'),width:get('og:image:width'),height:get('og:image:height'),canonical:get('og:url'),fallback:doc.querySelector('#open-analysis')?.getAttribute('href')||null};
 },html);
}
async function checkShareCard(request,metadata){
 expect(metadata.site).toBe('Alliance Mobilization · Kingdom 3662');
 expect(metadata.description).toBeTruthy();
 expect(metadata.imageAlt).toBeTruthy();
 expect(metadata.width).toBe('1200');expect(metadata.height).toBe('630');
 const image=new URL(metadata.image);
 expect(image.origin).toBe('https://kingdom-3662.github.io');
 expect(image.pathname).toMatch(/^\/alliance-mobilization\/share\/cards\/[a-z-]+\.png$/);
 const response=await request.get(image.pathname.replace('/alliance-mobilization/','/'));
 expect(response.ok()).toBe(true);
 expect(response.headers()['content-type']).toContain('image/png');
 const png=await response.body();
 expect(png.subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a');
 expect(png.readUInt32BE(16)).toBe(1200);expect(png.readUInt32BE(20)).toBe(630);
}
async function installShareClipboard(page){
 await page.addInitScript(()=>{
  Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.__shareCopied=text;}}});
 });
}
async function copyShare(page,label){
 await page.getByRole('button',{name:label,exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>window.__shareCopied)).toBeTruthy();
 return page.evaluate(()=>window.__shareCopied);
}

test('Share metadata: root, page-specific routes, exact player and event names and branded images',async ({page,request})=>{
 await installShareClipboard(page);
 await page.goto('/');
 const data=await page.evaluate(()=>{
  const d=window.ALLIANCE_DATA;
  const p=d.players.find(p=>/[^\x00-\x7F]/.test(String(p.id)))||d.players[0],e=d.events.at(-1);
  const a=d.assessmentRegistry?.assessments.find(a=>a.profileId===p.id);return {player:{id:String(p.id),name:p.currentName,shareTitle:(a?.period==='historical'?'Historical profile':a?.operation==='joint'?'Joint profile':'Player profile')+' · '+p.currentName},event:{id:String(e.id),name:e.name}};
 });
 const root=await readShareMetadata(page,request,'/');
 expect(root.title).toBe('Alliance Mobilization · Kingdom 3662');
 await checkShareCard(request,root);
 const hex=id=>Buffer.from(id,'utf8').toString('hex');
 const publicPlayerId=await publicAssessmentId(page,data.player.id);
 const routes=[
  ['dashboard','Alliance Mobilization','Alliance Mobilization','dashboard'],
  ['events','Events','Alliance events','events'],
  ['players','Players','Player directory','players'],
  ['signals','Signals','Performance signals','signals'],
  ['player/'+encodeURIComponent(publicPlayerId),data.player.name,data.player.shareTitle,'player/'+hex(publicPlayerId)],
  ['event/'+encodeURIComponent(data.event.id),data.event.name,data.event.name+' · Event results','event/'+hex(data.event.id)]
 ];
 for(const [route,heading,title,relative] of routes){
  await page.goto('/#'+route);
  await expect(page.locator('#app h1')).toHaveText(heading);
  const copied=await copyShare(page,'Copy page link');
  const url=new URL(copied);
  expect(url.pathname).toBe('/share/'+relative+'/');
  expect(url.hash).toBe('');
  await expect(page.locator('.page-share-status')).toHaveText('Link copied');
  const meta=await readShareMetadata(page,request,copied);
  expect(meta.title).toBe(title);
  expect(meta.canonical).toBe('https://kingdom-3662.github.io/alliance-mobilization/share/'+relative+'/');
  expect(decodeURIComponent(meta.fallback.split('#')[1])).toBe(decodeURIComponent(route));
  await checkShareCard(request,meta);
  await page.goto(copied);
  await expect(page.locator('#app h1')).toHaveText(heading);
  expect(decodeURIComponent(new URL(page.url()).hash)).toBe('#'+decodeURIComponent(route));
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(2);
 }
});

test('Comparison share links: mode-specific metadata, Unicode selections, period and clipboard fallback',async ({page,request})=>{
 await installShareClipboard(page);
 await page.goto('/');
 const data=await page.evaluate(()=>{
  const d=window.ALLIANCE_DATA;
  const unicode=d.players.find(p=>/[^\x00-\x7F]/.test(String(p.id)))||d.players[0];
  const players=[unicode,...d.players.filter(p=>p.id!==unicode.id).slice(0,2)];
  return {players:players.map(p=>({id:String(p.id),name:p.currentName})),events:d.events.slice(-3).map(e=>({id:String(e.id),name:e.name}))};
 });
 for(const mode of ['players','events']){
  const subjects=data[mode],routeIds=mode==='players'?await Promise.all(subjects.map(p=>publicAssessmentId(page,p.id))):subjects.map(p=>p.id),query=new URLSearchParams({mode,a:routeIds[0],b:routeIds[1],c:routeIds[2]});
  query.set(mode==='players'?'period':'measure',mode==='players'?'recent':'points');
  await page.goto('/#compare?'+query);
  await expect(page.locator('#compareResults')).toBeVisible();
  const copied=await copyShare(page,'Copy comparison link'),url=new URL(copied);
  expect(url.pathname).toBe('/share/compare/'+mode+'/');
  expect(url.hash).toBe('');
  expect(url.searchParams.get('mode')).toBeNull();
  for(const key of ['a','b','c',mode==='players'?'period':'measure'])expect(url.searchParams.get(key)).toBe(query.get(key));
  const meta=await readShareMetadata(page,request,copied);
  const title=mode==='players'?'Compare players':'Compare events';
  expect(meta.title).toBe(title);
  expect(meta.imageAlt).toBe(title+' · Kingdom 3662');
  expect(meta.description).toContain(mode==='players'?'Compare two or three players':'Compare two or three recorded alliance events');
  expect(meta.canonical).toBeNull(); // do not collapse parameterized comparison links
  expect(meta.fallback).toContain('#compare?mode='+mode);
  await checkShareCard(request,meta);
  // A share URL can only redirect to the fixed app mode, never to an arbitrary URL.
  url.searchParams.set('mode',mode==='players'?'events':'players');
  url.searchParams.set('redirect','https://example.invalid/');
  await page.goto(url.href);
  await expect(page.locator('#compareResults')).toBeVisible();
  const opened=new URL(page.url()),actual=new URLSearchParams(opened.hash.split('?')[1]);
  expect(opened.origin).toBe(url.origin);
  expect(opened.pathname).toBe('/');
  expect(actual.get('mode')).toBe(mode);
  expect(actual.has('redirect')).toBe(false);
  for(const key of ['a','b','c',mode==='players'?'period':'measure'])expect(actual.get(key)).toBe(query.get(key));
  for(const [i,side] of ['a','b','c'].entries())await expect(page.locator('#compare-'+side)).toHaveAttribute('data-compare-id',subjects[i].id);
 }
 // Denied clipboard permissions must expose the same share URL, not a hash fallback.
 await page.evaluate(()=>{navigator.clipboard.writeText=async()=>{throw new Error('denied')}});
 await page.getByRole('button',{name:'Copy comparison link',exact:true}).click();
 const fallback=page.getByRole('textbox',{name:'Share link',exact:true});
 await expect(fallback).toBeVisible();
 const value=new URL(await fallback.inputValue());
 expect(value.pathname).toBe('/share/compare/events/');
 expect(value.searchParams.get('c')).toBe(data.events[2].id);
 expect(value.searchParams.get('measure')).toBe('points');
 expect(value.hash).toBe('');
});

test('Dashboard assessment period preserves independent sections and refreshes the ranking',async({page})=>{
 await page.goto('/#dashboard');
 await expect(page.locator('#app h1')).toHaveText('Alliance Mobilization');
 const stableSelectors=['#app .hero','#app .in-page-navigation','#app [aria-labelledby="dashboardLatestHeading"]','#app [aria-labelledby="dashboardPulseHeading"]','#app .dashboard-player-section'];
 await page.evaluate(selectors=>{
  window.__dashboardStableNodes=selectors.map(s=>document.querySelector(s));
  if(window.__dashboardStableNodes.some(n=>!n))throw new Error('Missing Dashboard section');
 },stableSelectors);
 const table=page.locator('#dashboardTopTable'),scroll=page.locator('[data-mobile-listing="dashboard"]');
 await enableFullMobileTable(page,'dashboard');
 const mode=await scroll.getAttribute('data-mobile-mode');
 const nameSort=table.locator('th[data-col="1"] button');
 await nameSort.click();
 await expect(table.locator('th[data-col="1"]')).toHaveAttribute('aria-sort','descending');
 for(const period of ['recent','all']){
  const button=page.locator('[data-dashboard-period="'+period+'"]');
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed','true');
  await expect(button).toBeFocused();
  await expect(table.locator('th[data-col="2"]')).toHaveAttribute('aria-sort','descending');
  await expect(table.locator('th[data-col="1"]')).toHaveAttribute('aria-sort','none');
  await expect(scroll).toHaveAttribute('data-mobile-mode',mode);
  expect(await page.evaluate(selectors=>selectors.every((s,i)=>document.querySelector(s)===window.__dashboardStableNodes[i]&&window.__dashboardStableNodes[i].isConnected),stableSelectors)).toBe(true);
  const expected=await page.evaluate(period=>{
   const pool=dashboardPerformancePool(period,buildPerformanceSignals(D));
   return {names:sortDashboardTopRows(pool,period,{col:2,dir:'desc'}).map(e=>e.p.currentName),leaders:['dnaScore','reliabilityScore','contributionScore'].map(key=>dashboardMetricLeader(pool,key)?.p.currentName||'—')};
  },period);
  await expect(page.locator('.leader-name')).toHaveText(expected.leaders);
  await expect(table.locator('tbody .player-link')).toHaveText(expected.names);
  const overflow=await scroll.evaluate(el=>el.scrollWidth>el.clientWidth+2);
  const hint=page.locator('.dashboard-ranking .listing-scroll-hint');
  await expect(hint).toHaveClass(overflow?/has-horizontal-overflow/:/^(?!.*has-horizontal-overflow)/);
 }
});

test('Dashboard section navigation and inset analytical divider geometry',async({page},testInfo)=>{
 await page.goto('/');
 const data=await page.evaluate(()=>({events:D.events.slice(-2).map(e=>String(e.id)),players:D.players.filter(p=>p.events?.length>=3).slice(0,2).map(p=>String(p.id)),hasSignals:D.events.length>=4}));
 const sections=page.locator('.dashboard-section>.section-heading>a.section-action');
 await expect(sections).toHaveText(['Events','Signals','Players']);
 expect(await sections.evaluateAll(nodes=>nodes.map(el=>el.getAttribute('href')))).toEqual(['#events','#signals','#players']);
 const playersLink=page.locator('.dashboard-player-section>.dashboard-section-heading a[href="#players"]');
 await expect(playersLink).toHaveText('Players');
 await expect(page.locator('.dashboard-assessment-scope')).toContainText('Assessment period');
 await expect(page.locator('.dashboard-assessment-scope')).not.toContainText('eligible players');
 await expect(page.locator('.dashboard-assessment-scope [role="group"]')).toHaveAttribute('aria-controls','dashboardLeadersHeading dashboardTopHeading');
 await expect(page.locator('.dashboard-top-footer a[href="#players"]')).toHaveCount(0);
 await expect(page.locator('.dashboard-player-section a[href="#players"]')).toHaveCount(1);
 await playersLink.click();
 await expect(page.locator('#app h1')).toHaveText('Players');
 const close=(a,b,label)=>expect(Math.abs(a-b),label).toBeLessThanOrEqual(1);
 const geometry=async(parent,children,after=null)=>page.locator(parent).evaluate((el,{children,after})=>{
  const box=node=>{const r=node.getBoundingClientRect(),s=getComputedStyle(node),p=getComputedStyle(node,'::before');return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,bt:parseFloat(s.borderTopWidth),bb:parseFloat(s.borderBottomWidth),bl:parseFloat(s.borderLeftWidth),borderColor:s.borderLeftColor,stroke:p.content!=='none'&&p.content!=='normal'&&p.position==='absolute'&&p.width==='1px',insetTop:parseFloat(p.top),insetBottom:parseFloat(p.bottom),strokeColor:p.backgroundColor}};
  return {parent:box(el),cells:[...el.querySelectorAll(children)].map(box),after:after?box(el.parentElement.querySelector(after)):null};
 },{children,after});
 const mobile=page.viewportSize().width<=680;
 const inset=await page.evaluate(()=>{const s=getComputedStyle(document.documentElement);return parseFloat(s.getPropertyValue('--analytical-divider-inset'))});
 expect(inset).toBe(8);
 const checkInset=(cell,label)=>{
  expect(cell.bl,label+' reserved border').toBe(1);
  expect(cell.borderColor,label+' transparent original border').toBe('rgba(0, 0, 0, 0)');
  expect(cell.stroke,label+' painted rule').toBe(true);
  expect(cell.insetTop,label+' upper breathing room').toBe(inset);
  expect(cell.insetBottom,label+' lower breathing room').toBe(inset);
 };
 await page.goto('/#dashboard');
 const latest=await geometry('.dashboard-latest-strip',':scope>.dashboard-overview-item,:scope>.dashboard-recent-attainment');
 checkInset(latest.cells[3],'Latest event lower divider');
 checkInset(latest.cells[4],'Latest event lower divider');
 if(!mobile)checkInset(latest.cells[1],'Latest event chart divider');
 else expect(latest.cells[1].stroke).toBe(false);
 const checkRowJunction=async(parent)=>{
  const g=await geometry(parent,':scope>.dashboard-overview-item');
  expect(g.cells).toHaveLength(4);
  checkInset(g.cells[1],parent+' first vertical divider');
  if(mobile){
   expect(g.cells[2].bt).toBe(1);
   checkInset(g.cells[3],parent+' second-row divider');
   close(g.cells[1].bottom,g.cells[3].top,parent+' aligned cell boundary');
   close(g.cells[2].right,g.cells[3].left,parent+' horizontal continuity');
   close(g.cells[1].left,g.cells[3].left,parent+' aligned vertical boundaries');
  }
 };
 if(data.hasSignals){
  for(const hash of ['#dashboard','#signals']){
   await page.goto('/'+hash);
   const p='.performance-summary-strip';
   await checkRowJunction(p);
   const g=await geometry(p,':scope>.dashboard-overview-item','.assessment-coverage');
   expect(g.after.bt).toBe(1);
   close(g.cells.at(-1).bottom,g.after.top,hash+' coverage junction');
  }
 }
 await page.goto('/#events');
 const development=await geometry('.alliance-development-summary',':scope>div');
 if(mobile){
  expect(development.cells[0].bb).toBe(1);
  checkInset(development.cells[2],'Alliance development divider');
  close(development.cells[0].bottom,development.cells[2].top,'Alliance development junction');
 }
 await page.goto('/#event/'+encodeURIComponent(data.events[1]));
 await checkRowJunction('.profile-recorded-strip');
 await page.goto('/#player/'+encodeURIComponent(await publicAssessmentId(page,data.players[0])));
 await checkRowJunction('.profile-recorded-strip');
 const score=await geometry('.profile-score-strip',':scope>.performance-score-card');
 expect(score.parent.bt).toBe(1);expect(score.parent.bb).toBe(1);
 checkInset(score.cells[1],'Performance score divider');
 close(score.cells[1].top,score.parent.top+score.parent.bt,'Performance score upper junction');
 close(score.cells[1].bottom,score.parent.bottom-score.parent.bb,'Performance score lower junction');
 const signal=await geometry('.profile-signal-dimensions',':scope>.profile-signal-dimension');
 expect(signal.parent.bt).toBe(1);checkInset(signal.cells[1],'Player signal divider');
 close(signal.cells[1].top,signal.parent.top+signal.parent.bt,'Player signal upper junction');
 const route=(mode,ids)=>'/#compare?'+new URLSearchParams({mode,a:ids[0],b:ids[1]});
 await page.goto(route('players',data.players));
 const playerCompare=await geometry('.compare-player-summaries',':scope>.compare-player-summary','.compare-inline-difference');
 checkInset(playerCompare.cells[1],'Player comparison divider');expect(playerCompare.after.bt).toBe(1);
 close(playerCompare.cells[1].bottom,playerCompare.after.top,'Player comparison lower junction');
 await page.goto(route('events',data.events));
 const eventCompare=await geometry('.compare-event-subjects',':scope>.compare-event-subject','.compare-event-reference-note');
 expect(eventCompare.after.bt).toBe(1);
 if(!mobile)checkInset(eventCompare.cells[1],'Event comparison divider');
 else expect(eventCompare.cells[1].stroke).toBe(false);
 close(eventCompare.cells.at(-1).bottom,eventCompare.after.top,'Event comparison lower junction');
 const output=path.join('screenshots',testInfo.project.name);
 await fs.mkdir(output,{recursive:true});
 await page.locator('.compact-event-comparison').screenshot({path:path.join(output,'inset-comparison-dividers.png'),animations:'disabled'});
});

 test('Compare page title follows selected mode and direct links',async ({page})=>{
 await page.goto('/#compare?mode=players');
 await expect(page.locator('#app h1')).toHaveText('Compare players');
 await expect(page).toHaveTitle('Compare players · Alliance Mobilization · Kingdom 3662');
 await page.locator('[data-compare-key="mode"][data-compare-value="events"]').click();
 await expect(page.locator('#app h1')).toHaveText('Compare events');
 await expect(page).toHaveTitle('Compare events · Alliance Mobilization · Kingdom 3662');
 await page.reload();
 await expect(page.locator('#app h1')).toHaveText('Compare events');
 await expect(page).toHaveTitle('Compare events · Alliance Mobilization · Kingdom 3662');
 await page.locator('[data-compare-key="mode"][data-compare-value="players"]').click();
 await expect(page.locator('#app h1')).toHaveText('Compare players');
 await expect(page).toHaveTitle('Compare players · Alliance Mobilization · Kingdom 3662');
 });


test('Events contextual color roles in both appearances', async ({page})=>{
 await page.goto('/#events');
 const id=await page.evaluate(()=>window.ALLIANCE_DATA.events.at(-1).id);
 for(const theme of ['dark','light']){
  await page.goto('/#events');
  await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  const groups=page.locator('.event-integrated-group');
  await expect(groups).toHaveCount(2);
  const colors=await page.evaluate(()=>{
   const probe=document.createElement('span');document.body.append(probe);
   const resolve=token=>{probe.style.color='var('+token+')';return getComputedStyle(probe).color};
   const expected={primary:resolve('--ui-primary'),context:resolve('--chart-support-mark'),up:resolve('--progression-positive-mark'),down:resolve('--progression-negative-mark'),stable:resolve('--neutral-chart'),'not-comparable':resolve('--chart-support-mark')};probe.remove();
   return {expected,headings:[...document.querySelectorAll('.event-integrated-group h3,.event-integrated-metric strong')].map(e=>getComputedStyle(e).color),charts:[...document.querySelectorAll('.event-trend-svg')].map(e=>({lines:[...e.querySelectorAll('.chart-series-line')].map(n=>getComputedStyle(n).stroke),dots:[...e.querySelectorAll('.chart-marker-dot')].map(n=>getComputedStyle(n).fill),outcome:e.querySelector('[data-progression-outcome]')?.dataset.progressionOutcome,icons:e.querySelectorAll('.chart-progression-icon').length}))};
  });
  expect(colors.headings.length).toBeGreaterThan(2);
  for(const color of colors.headings)expect(color).toBe(colors.expected.primary);
  expect(colors.charts.length).toBeGreaterThanOrEqual(3);
  for(const chart of colors.charts){for(const line of chart.lines)expect(line).toBe(colors.expected.context);expect(chart.dots.length).toBeGreaterThan(0);expect(chart.dots.at(-1)).toBe(colors.expected[chart.outcome]);expect(chart.icons).toBe(chart.outcome==='not-comparable'?0:1);for(const dot of chart.dots.slice(0,-1))expect(dot).toBe(colors.expected.context);}
  await page.goto('/#event/'+encodeURIComponent(id));
  await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  const detail=page.locator('.event-profile-metric-group h3,.event-profile-metrics strong');
  expect(await detail.count()).toBeGreaterThan(2);
  for(const color of await detail.evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).color)))expect(color).toBe(colors.expected.primary);
 }
});

test('event detail bars retain native scales and player table numeric values',async({page})=>{
 await page.goto('/#events');
 const id=await page.evaluate(()=>D.events.at(-1).id);
 await page.goto('/#event/'+encodeURIComponent(id));
 const bars=page.locator('.event-detail-metric-bar');
 await expect(bars).toHaveCount(6);
 const ref=bars.filter({has:page.locator('.event-detail-metric-reference')});
 if(await ref.count()){
  await expect(ref.locator('.event-detail-metric-tick')).toHaveText('100%');
  expect(await ref.evaluate(el=>Math.abs(el.querySelector('.event-detail-metric-reference').getBoundingClientRect().left-(el.querySelector('.event-detail-metric-tick').getBoundingClientRect().left+el.querySelector('.event-detail-metric-tick').getBoundingClientRect().width/2)))).toBeLessThanOrEqual(2);
 }
 for(const theme of ['light','dark']){
  await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  await expectSemanticColor(page.locator('.compare-detail-title h1'),'color','--ui-primary');
  for(const bar of await bars.all())await expect(bar.locator('.segmented-analytical-bar')).toHaveCSS('height','4px');
  const marks=await bars.evaluateAll(nodes=>nodes.map(el=>({actual:getComputedStyle(el.querySelector('.analytical-bar-segment'),':before').backgroundColor,expected:getComputedStyle(el).getPropertyValue('--chart-support-mark').trim()})));
  for(const mark of marks){const expected=mark.expected.slice(1).match(/../g).map(x=>parseInt(x,16));expect(mark.actual).toBe('rgb('+expected.join(', ')+')');}
 }
 for(const bar of await bars.all()){
  await expect(bar.locator('.analytical-bar-segment')).toHaveCount(10);
  const evidence=await bar.evaluate(el=>({value:el.dataset.value,max:el.dataset.scaleMax,fill:[...el.querySelectorAll('.analytical-bar-segment')].reduce((s,n)=>s+parseFloat(n.style.getPropertyValue('--bar-fill')),0)/10}));
  const expected=evidence.value!==''&&Number(evidence.max)>0?100*Number(evidence.value)/Number(evidence.max):0;
  expect(evidence.fill).toBeCloseTo(expected,5);
 }
 await page.goto('/#players');
 const rows=page.locator('#playersTable tbody tr .players-overall');
 for(const cell of await rows.all()){
  const value=await cell.getAttribute('data-value');
  await expect(cell.locator('.players-overall-track')).toHaveCount(value===''?0:1);
  if(value!=='')await expect(cell.locator('.players-overall-value')).toHaveText(Number(value).toFixed(1));
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
});

test('contextual coverage and distribution marks remain consistent across routes',async({page})=>{
 for(const theme of ['light','dark']){
  for(const route of ['dashboard','players','signals']){
   await page.goto('/#'+route);
   await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
   const tracks=page.locator('.assessment-coverage-track,.classification-distribution-track');
   expect(await tracks.count()).toBeGreaterThan(0);
   const marks=await tracks.evaluateAll(nodes=>nodes.map(el=>({actual:getComputedStyle(el.querySelector('.analytical-bar-segment'),':before').backgroundColor,expected:getComputedStyle(el).getPropertyValue(el.classList.contains('hatched')?'--neutral-chart':'--chart-support-mark').trim(),hatched:el.classList.contains('hatched')})));
   for(const mark of marks)if(!mark.hatched)expect(mark.actual).toBe('rgb('+mark.expected.slice(1).match(/../g).map(x=>parseInt(x,16)).join(', ')+')');
   await expectSemanticColor(page.locator('#app h1'),'color','--ui-primary');
   if(route==='dashboard'){
    const latest=page.locator('.dashboard-mini-observation.latest');
    await expect(latest).toHaveCount(1);
    const state=await latest.evaluate(el=>({outcome:el.dataset.progressionOutcome,unavailable:el.classList.contains('unavailable')}));
    const textToken=state.unavailable?'--ui-secondary':({up:'--outcome-positive',down:'--outcome-negative',stable:'--ui-secondary','not-comparable':'--chart-support-text'})[state.outcome];
    const markToken=({up:'--progression-positive-mark',down:'--progression-negative-mark',stable:'--neutral-chart','not-comparable':'--chart-support-mark'})[state.outcome];
    await expectSemanticColor(latest.locator('.dashboard-mini-value'),'color',textToken);
    await expectSemanticColor(latest.locator('.dashboard-mini-stem'),'color',markToken);
    const icon=latest.locator('.dashboard-mini-direction');
    await expect(icon).toHaveCount(state.unavailable||state.outcome==='not-comparable'?0:1);
    if(await icon.count()){
     const geometry=await icon.evaluate(el=>{const a=el.getBoundingClientRect(),b=el.parentElement.getBoundingClientRect();return {center:Math.abs(a.x+a.width/2-b.x-b.width/2),gap:b.top-a.bottom}});
     expect(geometry.center).toBeLessThanOrEqual(1);expect(geometry.gap).toBeGreaterThanOrEqual(1);
    }
    for(const stem of await page.locator('.dashboard-mini-observation:not(.latest) .dashboard-mini-stem').all())await expectSemanticColor(stem,'color','--chart-support-mark');
    for(const value of await page.locator('.dashboard-mini-observation:not(.latest) .dashboard-mini-value').all())await expectSemanticColor(value,'color',(await value.evaluate(el=>el.closest('.dashboard-mini-observation').classList.contains('unavailable')))?'--ui-secondary':'--chart-support-text');
    for(const period of ['all','recent','all']){
     await page.locator('[data-dashboard-period="'+period+'"]').click();
     for(const [role,token] of [['dna','--chart-focus-mark'],['reliability','--chart-support-mark'],['contribution','--chart-support-mark']]){
      const bar=page.locator('.dashboard-metric-leader.'+role+' .leader-progress');
      await expect(bar).toHaveCSS('height','4px');
      const colors=await bar.evaluate((el,token)=>{
       const probe=document.createElement('span');el.append(probe);
       probe.style.color='var('+token+')';const expected=getComputedStyle(probe).color;probe.remove();
       return {expected,actual:getComputedStyle(el.querySelector('.analytical-bar-segment'),':before').backgroundColor};
      },token);
      expect(colors.actual).toBe(colors.expected);
     }
    }
   }
  }
 }
});

test('player comparison recorded results follow shared period for two and three subjects',async({page})=>{
 await page.goto('/');
 const fixtures=await page.evaluate(()=>{
  const window=D.events.slice(-3);
  const mean=v=>v.length?v.reduce((a,b)=>a+b,0)/v.length:null;
  const valid=(r,k)=>r.map(x=>x[k]).filter(v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v))&&Number(v)>=0).map(Number);
  return D.players.filter(p=>p.events.length>3).slice(0,3).map(p=>{
   const rows=p.events.filter(r=>window.some(e=>String(r.eventId)===String(e.id)||(!r.eventId&&String(r.event)===String(e.name))));
   const ranks=valid(rows,'rank').filter(v=>v>0&&Number.isInteger(v));
   return {id:String(p.id),all:[p.averagePoints,p.eventsParticipated,p.bestRank,p.averagePPQ],recent:[mean(valid(rows,'points')),rows.length,ranks.length?Math.min(...ranks):null,mean(valid(rows,'ppq'))]};
  });
 });
 expect(fixtures).toHaveLength(3);
 for(const count of [2,3]){
  const params=new URLSearchParams({mode:'players',a:fixtures[0].id,b:fixtures[1].id,...(count===3?{c:fixtures[2].id}:{})});
  await page.goto('/#compare?'+params);
  const recorded=page.locator('section[aria-labelledby="compareRecorded"]');
  const controls=page.locator('.compare-period-control');
  for(const period of ['all','recent','all']){
   await controls.locator('[data-compare-value="'+period+'"]').click();
   await expect(recorded.locator('.section-heading .muted')).toHaveText(period==='recent'?'Last 3 events':'All-time');
   await expect(recorded.locator('tbody tr')).toHaveCount(4);
   for(let j=0;j<count;j++){
    const side=['a','b','c'][j],values=fixtures[j][period];
    const expected=await page.evaluate(v=>v.map((n,i)=>compareFormat(signalNumber(n),i===3?'decimal':'count')),values);
    const cells=recorded.locator('tbody td.compare-column-'+side+' .compare-cell-value,tbody td.compare-column-'+side+' .compare-table-value');
    await expect(cells).toHaveText(expected);
   }
  }
 }
});


test('restrained KPI icons preserve metric identity and outcome semantics',async({page})=>{
 for(const theme of ['light','dark']){
  for(const route of ['dashboard','signals']){
   await page.goto('/#'+route);await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
   const summary=page.locator('.performance-summary-strip');
   for(const [i,key] of ['assessedPlayers','outcomeUp','outcomeStable','outcomeDown'].entries()){
    const value=summary.locator('.dashboard-overview-value').nth(i);
    const icon=value.locator('.kpi-icon-'+key);
    await expect(icon).toHaveCount(1);await expect(icon).toHaveAttribute('aria-hidden','true');
    expect(await icon.evaluate(el=>getComputedStyle(el).color)).toBe(await value.evaluate(el=>getComputedStyle(el).color));
   }
   await expect(page.locator('.kpi-value-icon')).toHaveCount(4);
  }
  await page.goto('/#events');await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  for(const mode of ['points','placement']){
   await page.locator('[data-development-mode="'+mode+'"]').click();
   const summary=page.locator('.alliance-development-summary');
   for(const [selector,key] of [['.alliance-development-latest','latestResult'],['.alliance-development-best','bestRecord']]){
    const value=summary.locator(selector+' strong');
    await expect(value.locator('.kpi-icon-'+key)).toHaveCount((await value.textContent())==='—'?0:1);
   }
   const change=summary.locator('.alliance-development-comparison strong');
   const expected=await change.evaluate(el=>el.textContent==='No comparison'?null:el.classList.contains('positive')?'outcomeUp':el.classList.contains('negative')?'outcomeDown':'outcomeStable');
   await expect(change.locator('.kpi-value-icon')).toHaveCount(expected?1:0);
   if(expected)await expect(change.locator('.kpi-icon-'+expected)).toHaveCount(1);
  }
  const id=await page.evaluate(()=>D.players.find(p=>p.events.length>=4).id);
  await page.goto('/#player/'+encodeURIComponent(await publicAssessmentId(page,id)));await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  const signal=page.locator('.profile-development-signal'),value=signal.locator('.performance-score-value');
  const expected=await signal.evaluate(el=>el.classList.contains('unavailable')?null:el.classList.contains('positive')?'outcomeUp':el.classList.contains('negative')?'outcomeDown':'outcomeStable');
  await expect(value.locator('.kpi-value-icon')).toHaveCount(expected?1:0);
  if(expected)await expect(value.locator('.kpi-icon-'+expected)).toHaveCount(1);
  await expect(page.locator('.profile-score-strip .kpi-value-icon')).toHaveCount(0);
  const distinct=await page.evaluate(()=>{const reserved=['gauge','target','bars','quests','efficiency','completion','threshold','participation','check','rank'];const newKeys=['assessedPlayers','latestResult','bestRecord','outcomeUp','outcomeStable','outcomeDown','outcomeUnavailable'];return new Set([...reserved,...newKeys].map(k=>signalMetricIcons[k])).size===reserved.length+newKeys.length;});
  expect(distinct).toBe(true);
 }
});


test('progression outcome uses adjacent displayed observations and reverses placement',async({page})=>{
 await page.goto('/#events');
 const cases=await page.evaluate(()=>[
 progressionOutcome([10,12],1),progressionOutcome([12,10],1),
 progressionOutcome([10.01,10.02],1),progressionOutcome([1,null,2],2),
 progressionOutcome([1],0),progressionOutcome([3,2],1,0,true),
 progressionOutcome([2,3],1,0,true),progressionOutcome([2,2],1,0,true)]);
 expect(cases).toEqual(['up','down','stable','not-comparable','not-comparable','up','down','stable']);
 for(const theme of ['dark','light']){
  await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  for(const mode of ['points','placement']){
   await page.locator('[data-development-mode="'+mode+'"]').click();
   const chart=page.locator('.alliance-development-chart'),last=chart.locator('[data-progression-outcome]');
   await expect(last).toHaveCount(1);
   const outcome=await last.getAttribute('data-progression-outcome');
   const token=({up:'--progression-positive-mark',down:'--progression-negative-mark',stable:'--neutral-chart','not-comparable':'--chart-support-mark'})[outcome];
   await expectSemanticColor(last.locator('.chart-marker-dot'),'fill',token);
   const icon=last.locator('.chart-progression-icon');await expect(icon).toHaveCount(outcome==='not-comparable'?0:1);
   if(await icon.count())await expectSemanticColor(icon,'stroke',token);
  }
  for(const metric of ['requirementRate','activeShare','questCompletion','averagePoints','questEfficiency','requirementAttainment']){
   await page.locator('[data-integrated-metric="'+metric+'"]').click();
   const last=page.locator('.event-integrated-metric[data-integrated-metric="'+metric+'"]').locator('xpath=ancestor::section[1]').locator('[data-progression-outcome]');
   await expect(last).toHaveCount(1);
   const outcome=await last.getAttribute('data-progression-outcome');
   await expectSemanticColor(last.locator('.chart-marker-dot'),'fill',({up:'--progression-positive-mark',down:'--progression-negative-mark',stable:'--neutral-chart','not-comparable':'--chart-support-mark'})[outcome]);
  }
 }
});


test('global footer uses adaptive branding and aligned community identity',async({page})=>{
 for(const theme of ['dark','light']){
  for(const route of ['dashboard','events','players','signals','compare']){
   await page.goto('/#'+route);await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
   const footer=page.locator('.site-footer');
   await expect(footer).toHaveCount(1);
   await expect(footer.locator('.site-footer-brand')).toContainText('Kingdom 3662');
   await expect(footer.locator('.site-footer-brand')).toContainText('Built for our community.');
   await expect(footer.locator('.site-footer-data,#footerUpdated')).toHaveCount(0);
   await expect(footer.locator('.site-footer-links a')).toHaveCount(2);
   await expect(footer).not.toContainText('alliance-mobilization.xlsx');
   const geometry=await footer.evaluate(el=>{const inner=el.querySelector('.site-footer-inner'),main=document.querySelector('main'),brand=el.querySelector('.site-footer-brand'),data=el.querySelector('.site-footer-legal'),s=getComputedStyle(main),m=main.getBoundingClientRect(),b=brand.getBoundingClientRect(),d=data.getBoundingClientRect(),i=getComputedStyle(inner),r=inner.getBoundingClientRect();return {left:Math.abs(b.left-m.left-parseFloat(s.paddingLeft)),right:Math.abs(r.right-parseFloat(i.paddingRight)-m.right+parseFloat(s.paddingRight)),stacked:d.top>=b.bottom,small:innerWidth<=680,mark:getComputedStyle(el.querySelector('.site-footer-mark'),'::before').backgroundColor,headerMark:getComputedStyle(document.querySelector('.topbar .brand-mark'),'::before').backgroundColor}});
   expect(geometry.left).toBeLessThanOrEqual(2);expect(geometry.right).toBeLessThanOrEqual(2);
   expect(geometry.stacked).toBe(false);
   expect(geometry.mark).toBe(geometry.headerMark);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(2);
  }
 }
});


test('Dashboard introduction describes the recorded event scope',async({page})=>{
 await page.goto('/#dashboard');
 const expected=await page.evaluate(()=>{const n=D.events.length,first=D.events[0],last=D.events.at(-1);return n+' recorded '+(n===1?'event':'events')+(n?' · '+first.name+(first.name===last.name?'':' – '+last.name):'')});
 const scope=page.locator('.dashboard-data-scope');
 await expect(scope).toHaveText(expected);
 await expect(scope.locator('svg')).toHaveCount(1);
 await expect(scope.locator('svg')).toHaveAttribute('aria-hidden','true');
 await expect(scope).not.toContainText('latest:');
 await expect(page.locator('#footerUpdated')).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(2);
});


test('five locale choices preserve player routes and remember only on request',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/#dashboard');
 const control=page.locator('#languageControl'),summary=control.locator('summary');
 await expect(summary).toBeVisible();
 await expect(page.locator('html')).toHaveAttribute('lang','en');
 expect(await page.evaluate(()=>localStorage.getItem('am-language'))).toBeNull();
 const names={en:'Alliance Mobilization',de:'Allianzmobilisierung',es:'Movilización de la alianza',fr:'Mobilisation de l’alliance',pl:'Mobilizacja sojuszu'};
 const original=await page.evaluate(()=>JSON.stringify(window.ALLIANCE_DATA));
 for(const locale of ['de','es','fr','pl','en']){
  await summary.click();
  await control.locator('input[name="site-language"][value="'+locale+'"]').check();
  await expect(page.locator('html')).toHaveAttribute('lang',locale);
  await expect(page.locator('#app h1')).toHaveText(names[locale]);
  await expect(control.locator('.language-code')).toHaveText(locale.toUpperCase());
  expect(await page.evaluate(()=>localStorage.getItem('am-language'))).toBeNull();
  expect(await page.evaluate(()=>JSON.stringify(window.ALLIANCE_DATA))).toBe(original);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(2);
  expect(await page.evaluate(()=>{const header=document.querySelector('.topbar').getBoundingClientRect();return [...document.querySelectorAll('.topbar .brand,.topbar .search-wrap,.topbar .appearance-control,.topbar .language-control,.topbar .mobile-menu-button')].filter(el=>el.getClientRects().length).every(el=>{const r=el.getBoundingClientRect();return r.left>=header.left-1&&r.right<=header.right+1})})).toBe(true);
 }
 await summary.click();
 await control.locator('input[name="remember-language"]').check();
 await control.locator('input[name="site-language"][value="es"]').check();
 await expect(page.locator('html')).toHaveAttribute('lang','es');
 expect(await page.evaluate(()=>localStorage.getItem('am-language'))).toBe('es');
 const player=await page.evaluate(()=>({id:window.ALLIANCE_DATA.players[0].id,name:window.ALLIANCE_DATA.players[0].currentName}));
 await page.goto('/#player/'+encodeURIComponent(await publicAssessmentId(page,player.id)));
 await expect(page.locator('#app h1')).toHaveText(player.name);
 await expect(page.locator('html')).toHaveAttribute('lang','es');
 const hash=new URL(page.url()).hash;
 await summary.click();await control.locator('input[name="site-language"][value="pl"]').check();
 await expect(page.locator('#app h1')).toHaveText(player.name);
 expect(new URL(page.url()).hash).toBe(hash);
 await page.reload();await expect(page.locator('html')).toHaveAttribute('lang','pl');
 await summary.click();await control.locator('[data-system-language]').click();
 await expect(page.locator('html')).toHaveAttribute('lang','en');
 expect(await page.evaluate(()=>localStorage.getItem('am-language'))).toBeNull();
 expect(errors).toEqual([]);
});


test('legal pages automatically follow the interface locale',async({page})=>{
 await page.goto('/#dashboard');
 const control=page.locator('#languageControl');await control.locator('summary').click();await control.locator('input[value="es"]').check();
 expect(await page.evaluate(()=>localStorage.getItem('am-language'))).toBeNull();
 await page.locator('.site-footer-links a[data-locale-link="privacy.html"]').click();
 await expect(page.locator('html')).toHaveAttribute('lang','es');
 await expect(page.locator('h1')).toHaveText('Política de privacidad');
 await expect(page.locator('[data-legal-language="es"]')).toBeVisible();
 await expect(page.locator('[data-legal-language="en"]')).toBeHidden();
 await page.locator('#languageControl summary').click();await page.locator('#languageControl input[value="pl"]').check();
 await expect(page.locator('h1')).toHaveText('Polityka prywatności');
 await page.locator('.site-footer-links a[data-locale-link="legal.html"]').click();
 await expect(page.locator('html')).toHaveAttribute('lang','pl');
 await expect(page.locator('h1')).toHaveText('Informacje prawne');
 for(const locale of ['en','de','es','fr','pl']){
  await page.goto('/legal.html?lang='+locale);await expect(page.locator('[data-legal-language="'+locale+'"]')).toBeVisible();
  expect(await page.locator('[data-legal-language]:visible').count()).toBe(1);
  await page.goto('/privacy.html?lang='+locale);await expect(page.locator('[data-legal-language="'+locale+'"]')).toBeVisible();
  expect(await page.locator('[data-legal-language]:visible').count()).toBe(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(2);
 }
 await page.locator('.legal-back').click();await expect(page.locator('html')).toHaveAttribute('lang','pl');
});

test('localized dynamic captions and authored labels across analytical routes',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const lang of ['de','es','fr','pl']){
  await page.goto('/?lang='+lang+'#dashboard');
  const context=page.locator('.dashboard-pulse-card .performance-summary-context .muted');
  const expected=await page.evaluate(()=>uiText('Latest event vs. previous 3')+' · '+uiEventName(window.ALLIANCE_DATA.events.at(-1).name));
  await expect(context).toHaveText(expected);
  const ids=await page.evaluate(()=>({player:window.ALLIANCE_DATA.players[0].id,event:window.ALLIANCE_DATA.events.at(-1).id}));
  for(const route of ['signals','players','events','player/'+encodeURIComponent(ids.player),'event/'+encodeURIComponent(ids.event),'compare']){
   await page.goto('/?lang='+lang+'#'+route);
   await expect(page.locator('#app h1')).toBeVisible();
   await expect(page.locator('html')).toHaveAttribute('lang',lang);
   await expect.poll(()=>page.evaluate(()=>{
    const catalog=window.AM_LOCALES[uiLanguage()];
    const fields=[['data-ui-text',null],['data-ui-label','aria-label'],['data-ui-placeholder','placeholder'],['data-ui-title','title']];
    return fields.every(([marker,attribute])=>[...document.querySelectorAll('#app ['+marker+']')].every(el=>{
     const key=el.getAttribute(marker);
     return Object.hasOwn(catalog,key)&&(attribute?el.getAttribute(attribute):el.textContent)===catalog[key];
    }));
   })).toBe(true);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(2);
  }
  await page.goto('/legal.html?lang='+lang);
  await expect(page.locator('[data-legal-language="'+lang+'"]')).toBeVisible();
  expect(await page.locator('[data-legal-language="'+lang+'"] p').last().textContent()).not.toContain('To be completed');
  await page.goto('/privacy.html?lang='+lang);
  await expect(page.locator('[data-legal-language="'+lang+'"]')).toBeVisible();
 }
 expect(errors).toEqual([]);
});

test('player event history participation timeline preserves public row evidence and exclusions',async({page})=>{
 await page.goto('/?lang=en#players');
 const data=await page.evaluate(()=>{
  const d=window.ALLIANCE_DATA,players=d.players;
  const partial=players.find(p=>p.events.length<d.events.length&&p.events.length>0)||players[0];
  const excluded=players.find(p=>d.events.some(e=>e.rows.some(r=>String(r.playerId)===String(p.id)&&r.includeInPlayerStats===false)));
  return {ids:[...new Set([partial.id,...(excluded?[excluded.id]:[])])]};
 });
 for(const id of data.ids){
  await page.goto('/?lang=en#player/'+encodeURIComponent(await publicAssessmentId(page,id)));
  const history=page.locator('.profile-participation-history');
  await expect(history).toBeVisible();
  const expected=await page.evaluate(id=>{
   const d=window.ALLIANCE_DATA,p=d.players.find(p=>String(p.id)===String(id)),a=assessParticipation(p,d),h=historicalProfileMetrics(p,d);
   return {reviewed:a.reviewed,played:a.played,window:a.window,percent:h.raw.participation,events:p.events.length,ids:a.items.filter(x=>x.assessed).map(x=>String(x.event.id))};
  },id);
  await expect(history.locator('.participation-overall-percent')).toHaveText(await page.evaluate(p=>p===null?'—':uiPercent(p,1),expected.percent));
  expect(await history.locator('.participation-event[data-assessed="true"]').evaluateAll(nodes=>nodes.map(el=>el.dataset.eventId).sort())).toEqual(expected.ids.sort());
  await expect(history.locator('.participation-bar').first().locator('.analytical-bar-segment')).toHaveCount(10);
  const original=await page.evaluate(()=>JSON.stringify(window.ALLIANCE_DATA)),table=page.locator('#playerEventsTable');
  await expect(table.locator('tbody tr')).toHaveCount(expected.events);
  await table.locator('th[data-col="2"] button').click();
  expect(await history.locator('.participation-event[data-assessed="true"]').evaluateAll(nodes=>nodes.map(el=>el.dataset.eventId).sort())).toEqual(expected.ids.sort());
  expect(await page.evaluate(()=>JSON.stringify(window.ALLIANCE_DATA))).toBe(original);
  for(const lang of ['de','es','fr','pl']){
   await page.goto('/?lang='+lang+'#player/'+encodeURIComponent(await publicAssessmentId(page,id)));
   await expect(page.locator('#profileParticipationHeading')).toHaveText(await page.evaluate(()=>uiText('Event participation')));
   await expect(page.locator('.participation-note')).toContainText(await page.evaluate(reviewed=>uiText(reviewed?'Estimates are based on dated observations; exact arrival and departure dates are not inferred.':'Current scoring uses the recorded event window until the reviewed kingdom and ownership data are approved.'),expected.reviewed));
   expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(2);
  }
  const link=history.locator('.participation-event:visible').first(),href=await link.getAttribute('href');
  await link.click();
  expect(new URL(page.url()).hash).toBe(href);
 }
});

test('participation membership distinguishes reviewed presence absence and uncertainty',async({page})=>{
 await page.goto('/?lang=en#players');
 const checks=await page.evaluate(()=>{
  const profile='fictional',event={id:'event-one',rows:[]};
  const source=status=>({eventMembership:{schemaVersion:1,publicationApproved:true,profiles:{fictional:{'event-one':status}}}});
  const supported=['confirmed_member','confirmed_outside','likely_member','likely_outside','observed_member','uncertain'];
  return {
   supported:supported.map(status=>participationEventStatus(event,profile,source(status))),
   missing:participationEventStatus(event,profile,{}),
   unapproved:participationEventStatus(event,profile,{eventMembership:{schemaVersion:1,publicationApproved:false,profiles:{fictional:{'event-one':'confirmed_outside'}}}}),
   invalid:participationEventStatus(event,profile,source('invented')),
   result:participationEventStatus({...event,rows:[{playerId:profile,points:10}]},profile,source('confirmed_outside')),
   excluded:participationEventStatus({...event,rows:[{playerId:profile,points:0,includeInPlayerStats:false}]},profile,source('confirmed_member'))
  };
 });
 expect(checks).toEqual({supported:['confirmed_member','confirmed_outside','likely_member','likely_outside','observed_member','uncertain'],missing:'uncertain',unapproved:'uncertain',invalid:'uncertain',result:'recorded',excluded:'excluded'});
});

test('adaptive annual participation history and reviewed scoring share eligibility',async({page})=>{
 await page.goto('/?lang=en#players');
 const check=await page.evaluate(()=>{
  const events=Array.from({length:40},(_,i)=>({id:'fiction-'+i,name:['January','February','March','April','May','June','July','August'][i%8]+' '+(2020+Math.floor(i/8)),minimumPoints:100,rows:[]}));
  const p={id:'fiction',events:events.filter((_,i)=>i>=4&&i<36&&i%5!==0).map(e=>({eventId:e.id,points:100,started:1,completed:1}))};
  const profiles={fiction:Object.fromEntries(events.map((e,i)=>[e.id,i<4?'before_joining':i>=36?'outside_ownership':'likely_member']))};
  const data={events,players:[p],eventMembership:{schemaVersion:1,publicationApproved:true,scoringApproved:true,profiles}};
  const a=assessParticipation(p,data),h=historicalProfileMetrics(p,data),last=historicalProfileMetrics(p,{...data,events:events.slice(-3),participationEvents:events},undefined,{fixedWindow:true});
  const incomplete=structuredClone(data);delete incomplete.eventMembership.profiles.fiction[events[0].id];
  const host=document.createElement('div');host.id='fictional-participation-test';host.innerHTML=profileParticipationHistory(p,data);document.getElementById('app').append(host);
  return {reviewed:a.reviewed,played:a.played,window:a.window,percent:a.percent,score:h.raw.participation,last:last.raw.participation,incomplete:assessParticipation(p,incomplete).reviewed,years:host.querySelectorAll('.participation-year').length,open:host.querySelectorAll('.participation-year[open]').length,contexts:host.querySelectorAll('.participation-context').length};
 });
 expect(check.reviewed).toBe(true);expect(check.window).toBe(32);expect(check.score).toBe(check.percent);expect(check.last).toBeNull();expect(check.incomplete).toBe(false);expect(check.years).toBe(5);expect(check.open).toBe(1);expect(check.contexts).toBe(2);
 const host=page.locator('#fictional-participation-test');
 await host.locator('.participation-expand-all').click();
 await expect(host.locator('.participation-year[open]')).toHaveCount(5);
 expect(await host.locator('.participation-event').count()).toBe(32);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(2);
});

test('localization audit: translated metric tooltips and dynamic findings on all four non-English locales',async({page})=>{
 await page.goto('/?lang=en#players');
 const data=await page.evaluate(()=>({player:window.ALLIANCE_DATA.players.find(p=>p.events.length>=3)?.id||window.ALLIANCE_DATA.players[0].id,events:window.ALLIANCE_DATA.events.length}));
 for(const lang of ['de','es','fr','pl']){
  await page.goto('/?lang='+lang+'#player/'+encodeURIComponent(await publicAssessmentId(page,data.player)));
  await expect(page.locator('#app h1')).toBeVisible();
  expect(await page.evaluate(()=>uiMetricLines(profileAxes[0]).join(' ').trim())).toBe(await page.evaluate(()=>uiText(profileAxes[0].label)));
  const evidence=await page.evaluate(()=>uiMetricEvidence('2 of 3 eligible requirements met'));
  expect(evidence).not.toContain('eligible requirements met');
  const help=await page.evaluate(()=>assessmentInterpretationHelp());
  expect(help).not.toContain('Overall is a normalized score');
  expect(await page.evaluate(()=>uiText('Scroll for more · Page Up / Down'))).not.toBe('Scroll for more · Page Up / Down');
  const findings=await page.evaluate(()=>historicalProfileFindings(historicalProfileFor(playerById(encodeURIComponent(window.ALLIANCE_DATA.players.find(p=>p.events.length>=3)?.id||window.ALLIANCE_DATA.players[0].id)))));
  expect(findings.strengths).not.toMatch(/^The player /);
  expect(findings.weaknesses).not.toMatch(/^The player /);
  await page.goto('/?lang='+lang+'#compare');
  await expect(page.locator('#compare-a')).toHaveAttribute('placeholder',await page.evaluate(()=>uiText('Search or select player…')));
  if(data.events>=4){
   await page.goto('/?lang='+lang+'#signals');
   await expect(page.locator('.signal-metric-heading').first()).toHaveAttribute('data-tip-title',await page.evaluate(()=>uiText(profileAxes[0].label)));
   expect(await page.locator('#signalMetric option').first().textContent()).toBe(await page.evaluate(()=>uiText('All metrics')));
  }
 }
});

test('participation disclosure uses standard icons and compact legend; Option H stays publication gated',async({page})=>{
 await page.goto('/?lang=en#players');
 const data=await page.evaluate(()=>{
  const p=window.ALLIANCE_DATA.players.find(p=>p.events.length>=3)||window.ALLIANCE_DATA.players[0];
  return {id:p.id};
 });
 await page.goto('/?lang=en#player/'+encodeURIComponent(await publicAssessmentId(page,data.id)));
 const section=page.locator('.profile-participation-history');
 await expect(section.locator('.participation-year-summary .disclosure-chevron').first()).toBeVisible();
 await expect(section.locator('.participation-overall')).toBeVisible();
 await expect(section.locator('.participation-controls .participation-legend')).toBeVisible();
 expect(await section.locator('.participation-chevron').count()).toBe(0);
 await expect(section.locator('.participation-event .participation-state-icon').first()).toBeVisible();
 // Exercise the real profile renderer, not a manually appended test card.
 const results=await page.evaluate(id=>{
  const player=playerForPublicId(id),other=D.players.find(p=>String(p.id)!==String(id));
  // Supply coherent fictional registry evidence for the explicitly linked secondary.
   const secondaryKey='character-'+'b'.repeat(32);
   D.assessmentRegistry={...D.assessmentRegistry,assessments:D.assessmentRegistry.assessments.map(a=>a.profileId===other.id?{...a,label:'Fictional secondary',characterKeys:[secondaryKey]}:a)};
   const characters=[{governorId:'101',name:'Fictional main',role:'main',profileId:String(player.id)},{characterKey:secondaryKey,name:'Fictional secondary',role:'secondary',profileId:String(other.id)},...Array.from({length:12},(_,i)=>({governorId:String(200+i),name:'Fictional farm '+(i+1),role:'farm'}))];
  const k='character-'+'a'.repeat(32);
  characters.push({characterKey:k,name:'Fictional jointly operated farm',role:'farm'},{characterKey:'character-'+'c'.repeat(32),name:'Fictional historical farm',role:'farm',relationshipStatus:'historical',until:'2026-08-08'},{characterKey:'character-'+'d'.repeat(32),name:'Fictional non-AM farm',role:'farm',relationshipStatus:'confirmed'});
  const family={characters,currentGovernorId:'101',history:[{kind:'role_changed',name:'Fictional former role',governorId:'101',from:'2026-01-01'},{kind:'operation_changed',name:'Fictional jointly operated farm',characterKey:k,operation:'joint',from:'2026-12-12'},{kind:'transferred',name:'Fictional historical farm',characterKey:'character-'+'c'.repeat(32),direction:'to',counterparty:'Fictional recipient',from:'2026-08-08'}],teams:[{name:'Fictional active team',status:'current',operation:'joint',members:['Fictional member A','Fictional member B'],jointCharacters:[k],established:'2026-10-28'},{name:'Fictional team',status:'former',operation:'joint',dissolved:true}]};
  const source={players:D.players,characterFamilies:{schemaVersion:1,publicationApproved:true,profiles:{[String(player.id)]:family}}};
  D.characterFamilies={...source.characterFamilies,publicationApproved:false};
  route();
  const blocked=document.querySelectorAll('#app .identity-family-section').length;
  const malformed=structuredClone(source);malformed.characterFamilies.profiles[String(player.id)].characters.push(characters[0]);
  D.characterFamilies=malformed.characterFamilies;
  route();
  const invalid=document.querySelectorAll('#app .identity-family-section').length;
  D.characterFamilies=source.characterFamilies;
  route();
  const card=document.querySelector('#app .profile-character-family');
  return {blocked,invalid,last:card===document.getElementById('app').lastElementChild,afterHistory:card?.previousElementSibling?.classList.contains('profile-event-history'),other:String(other.id)};
 },data.id);
 expect(results.blocked).toBe(0);
 expect(results.invalid).toBe(0);
 expect(results.last).toBe(true);
 expect(results.afterHistory).toBe(true);
 const card=page.locator('#app > .profile-character-family');
 await expect(card).toBeVisible();
 await expect(card).not.toHaveAttribute('open','');
 await expect(card.locator('summary').first()).toContainText('Farms: 12');
 await expect(card.locator('summary').first()).toContainText('Unconfirmed operators: 1');
 await expect(card.locator('summary').first()).toContainText('Former relationships: 1');
 await card.locator('summary').first().click();
 await expect(card.locator('.character-family-featured').filter({hasText:'Fictional main'})).toBeVisible();
 await expect(card.locator('.character-family-featured').filter({hasText:'Fictional secondary'})).toBeVisible();
 const farmGroup=card.locator('.character-family-group').filter({has:page.getByRole('heading',{name:'Farm characters',exact:true})});
 await expect(farmGroup.locator('table.character-family-table').first().getByRole('columnheader')).toHaveCount(1);
 await expect(farmGroup.locator('table.character-family-table').first().getByRole('columnheader',{name:'Character',exact:true})).toBeVisible();
 await expect(farmGroup.locator('table.character-family-table').first().locator('tbody tr')).toHaveCount(6);
 const columns=await card.locator('.character-family-pair').first().evaluate(el=>({count:getComputedStyle(el).gridTemplateColumns.split(' ').length,width:innerWidth}));
 expect(columns.count).toBe(columns.width>=768?2:1);
 await expect(card.locator('a[href="#player/'+encodeURIComponent(await publicAssessmentId(page,results.other))+'"]')).toBeVisible();
 const more=farmGroup.locator('.character-family-more');
 await expect(more).toHaveCount(1);
 await expect(more).not.toHaveAttribute('open','');
 await more.locator('summary').click();
 const unresolved=card.locator('.character-family-group').filter({has:page.getByRole('heading',{name:'Current operator unknown',exact:true})});
 await expect(unresolved.getByText('Fictional non-AM farm',{exact:true})).toBeVisible();
 await expect(unresolved.locator('tr[data-relationship-status="confirmed"] .character-family-exception')).toHaveText('Current operator unknown');
 await expect(card.locator('.character-family-exception')).toHaveCount(1);
 await expect(card.getByText('Current ownership',{exact:true})).toHaveCount(0);
 await expect(card.getByText('Previously operated characters',{exact:true})).toBeVisible();
 const historicalGroup=card.locator('.character-family-group').filter({has:page.getByRole('heading',{name:'Previously operated characters',exact:true})});
 await expect(historicalGroup.getByText('Fictional historical farm',{exact:true})).toBeVisible();
 await expect(card.getByText('Current team',{exact:true})).toBeVisible();
 const activeTeam=card.locator('.character-family-disclosure').filter({has:page.getByText('Current team',{exact:true})});
 await activeTeam.locator('summary').first().click();
 await expect(activeTeam.getByText('Team members',{exact:true})).toBeVisible();
 await expect(activeTeam.getByText('Fictional member A',{exact:true})).toBeVisible();
 await expect(activeTeam.getByText('Fictional member B',{exact:true})).toBeVisible();
 await expect(activeTeam.getByText('Joint farm characters',{exact:true})).toBeVisible();
 const jointRow=activeTeam.locator('.character-family-row').filter({hasText:'Fictional jointly operated farm'});
 await expect(jointRow).toBeVisible();
 await expect(jointRow.getByText('Governor ID',{exact:false})).toHaveCount(0);
 await expect(farmGroup.getByText('Fictional jointly operated farm',{exact:true})).toHaveCount(0);
 const history=card.locator('.character-family-disclosure').filter({has:page.getByText('Character history',{exact:true})});
 await history.locator('summary').first().click();
 await expect(history.locator('.identity-history-timeline').first()).toBeVisible();
 await expect(history.getByText('Operation changed',{exact:true})).toBeVisible();
 await expect(history.getByText('Transferred to Fictional recipient',{exact:true})).toBeVisible();
 await expect(history.locator('.identity-history-item').first()).toContainText('Operation changed');
 await expect(history.getByText('Jointly operated',{exact:true})).toBeVisible();
 await expect(card.getByText('Former team',{exact:true})).toBeVisible();
 await card.locator('.character-family-disclosure').filter({hasText:'Former team'}).locator('summary').first().click();
 const formerTeam=card.locator('.character-family-former-team');
 await expect(formerTeam).toContainText('Team dissolved');
 await expect(formerTeam).toContainText('Date unknown');
 expect(await page.evaluate(()=>familyDate('2026-01-01'))).not.toBe('');
 expect(await page.evaluate(()=>familyDate('2026-02-31'))).toBe('');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(2);
 await card.locator('summary').first().click();
 await expect(card).not.toHaveAttribute('open','');
 await expect(card.locator('.character-family-row').filter({hasText:'Fictional main'})).not.toBeVisible();
});


test('localized controls remain translated after toggles filters and comparison updates',async({page})=>{
 test.setTimeout(120000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const lang of ['en','de','es','fr','pl']){
  await page.goto('/?lang='+lang+'#dashboard');
  const ids=await page.evaluate(()=>({players:ALLIANCE_DATA.players.slice(0,3).map(p=>p.id),events:ALLIANCE_DATA.events.slice(-3).map(e=>e.id)}));
  const expectText=async(selector,key)=>{
   const translated=await page.evaluate(k=>{const c=window.AM_LOCALES[uiLanguage()];if(!Object.hasOwn(c,k))throw Error('Missing authored translation '+k);return c[k]},key);
   await expect(page.locator(selector).first()).toHaveText(translated);
  };
  const checkTable=async()=>{
   await expectText('[data-mobile-toggle][data-listing-mode="compact"]','Compact');
   await expectText('[data-mobile-toggle][data-listing-mode="full"]','Full table');
  };
  await expectText('[data-dashboard-period="recent"]','Last 3 events');
  await page.locator('[data-dashboard-period="recent"]').click();
  await expectText('[data-dashboard-period="all"]','All-time');
  await checkTable();
  await page.goto('/?lang='+lang+'#events');
  await expectText('[data-development-mode="placement"]','Alliance placement');
  await expect(page.locator('.event-history [data-event-history-sort="1"]')).toHaveText(await page.evaluate(()=>uiText('Alliance rank')));
  await page.locator('[data-development-mode="placement"]').click();
  await expectText('[data-development-mode="points"]','Alliance points');
  await expectText('.alliance-development-comparison .kpi-label','Placement change');
  await expectText('[data-event-period="all"]','All-time');
  await page.locator('[data-event-period="all"]').click();
  await expectText('[data-event-period="latest"]','Latest event');
  await expectText('[data-integrated-metric="questCompletion"] .kpi-label','Quest completion');
  await page.locator('[data-integrated-metric="questCompletion"]').click();
  await expectText('[data-integrated-metric="questCompletion"] .kpi-label','Quest completion');
  await expectText('[data-event-insight="distributionMode-points"]','Point share');
  await page.locator('[data-event-insight="distributionMode-points"]').click();
  await expectText('[data-event-insight="distributionMode-entries"]','Entry share');
  await page.goto('/?lang='+lang+'#event/'+encodeURIComponent(ids.events.at(-1)));
  await expectText('.compare-entry','Compare');
  const reward=await page.evaluate(()=>window.ALLIANCE_DATA.events.at(-1).reward);
  if(reward){const expected=await page.evaluate(key=>uiText(key),reward);await expect(page.locator('.event-reward-copy strong')).toHaveText(expected);}
  await expectText('[data-requirement-period="below"]','Below requirement');
  await page.locator('[data-requirement-period="below"]').click();
  await expectText('[data-requirement-period="all"]','All players');
  await expectText('#eventResultsReset','Clear filters');
  await checkTable();
  await page.goto('/?lang='+lang+'#players');
  await expectText('[data-period="recent"]','Last 3 events');
  await page.locator('[data-period="recent"]').click();
  await expectText('[data-period="all"]','All-time');
  await checkTable();
  await page.goto('/?lang='+lang+'#player/'+encodeURIComponent(await publicAssessmentId(page,ids.players[0])));
  await expectText('.compare-entry','Compare');
  await expectText('[data-profile-period="recent"]','Last 3 events');
  await page.locator('[data-profile-period="recent"]').click();
  await expectText('[data-profile-period="all"]','All-time');
  await expectText('.profile-findings .assessment-heading.positive','Strengths');
  await checkTable();
  await page.goto('/?lang='+lang+'#signals');
  await expectText('label:has(#signalMetric) > span','Metric');
  await expectText('[data-page-section="signalMatrixHeading"]','Signal matrix');
  await expectText('[data-page-section="attentionHeading"]','Attention centre');
  await expectText('label:has(#signalDirection) > span','Direction');
  await expectText('label:has(#signalScope) > span','Show');
  await page.locator('#signalDirection').selectOption('down');
  await expectText('#signalListingReset','Clear filters');
  await expectText('[data-attention-group="priority"] .attention-group-text strong','Priority attention');
  await page.locator('[data-attention-group="warning"]').click();
  await expectText('#attentionList h3','Early warning');
  await page.goto('/?lang='+lang+'#compare');
  await expectText('#compareAdd','+ Add another player');
  await page.locator('[data-compare-key="mode"][data-compare-value="events"]').click();
  await expectText('#compareAdd','+ Add another event');
  const playerQuery=new URLSearchParams({mode:'players',a:ids.players[0],b:ids.players[1],c:ids.players[2]});
  await page.goto('/?lang='+lang+'#compare?'+playerQuery);
  await expectText('[data-compare-series-toggle="b"] span','Shown');
  await page.locator('[data-compare-series-toggle="b"]').click();
  await expectText('[data-compare-series-toggle="b"] span','Hidden');
  await page.locator('[data-compare-series-toggle="b"]').click();
  await expectText('[data-compare-series-toggle="b"] span','Shown');
  await expectText('[data-compare-key="period"][data-compare-value="recent"]','Last 3 events');
  const eventQuery=new URLSearchParams({mode:'events',a:ids.events[0],b:ids.events[1],c:ids.events[2]});
  await page.goto('/?lang='+lang+'#compare?'+eventQuery);
  await expectText('.compare-metric-dimension.reliability h3','Reliability');
  await expectText('.compare-metric-dimension.contribution h3','Contribution');
  const qualityLabels=await page.locator('section[aria-labelledby="compareDataQuality"] tbody th').allTextContents();
  const expectedQuality=await page.evaluate(()=>['Recorded account entries','Valid point entries','Invalid point entries','Invalid quest rows','Reconstructed points','Reported minus reconstructed'].map(k=>uiText(k)));
  expect(qualityLabels).toEqual(expectedQuality);
  await expect(page.locator('#app h1')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(2);
  // Raw governor names are never localized or globally replaced.
  const sourceNames=await page.evaluate(()=>ALLIANCE_DATA.players.slice(0,3).map(p=>p.currentName));
  await page.goto('/?lang='+lang+'#player/'+encodeURIComponent(await publicAssessmentId(page,ids.players[0])));
  await expect(page.locator('#app h1')).toHaveText(sourceNames[0]);
  const title=await page.evaluate(name=>uiMessage('Player: {name}',{name})+' · '+uiText('Alliance Mobilization')+' · Kingdom 3662',sourceNames[0]);
  await expect(page).toHaveTitle(title);
  await page.goto('/?lang='+lang+'#not-a-real-route');
  await expectText('#app h1','Page not found');
 }
 expect(errors).toEqual([]);
});


test('real released character families are translated in all five locales and show uncertainty only when needed',async({page})=>{
 test.setTimeout(120000);
 for(const lang of ['en','de','es','fr','pl']){
  await page.goto('/?lang='+lang+'#player/AndziaCAV');
  const card=page.locator('.profile-character-family'),t=await page.evaluate(()=>({family:uiText('Characters & history'),main:uiText('Main and secondary characters'),farms:uiText('Farm characters'),count:uiMessage('Farms: {count}',{count:uiNumber(43)}),unknown:uiText('Current operator unknown'),more:uiMessage('Show {count} more farms',{count:uiNumber(37)}),historical:uiText('Previously operated characters'),history:uiText('Character history')}));
  await expect(card.locator('.disclosure-title').first()).toHaveText(t.family);
  await expect(card.locator('.disclosure-meta').first()).toContainText(t.count);
  await card.locator('summary').first().press('Enter');
  await expect(card.getByRole('heading',{name:t.main,exact:true})).toBeVisible();
  await expect(card.getByRole('heading',{name:t.farms,exact:true})).toBeVisible();
  await expect(card.locator('.character-family-featured')).toHaveCount(2);
  await expect(card.locator('.character-family-exception')).toHaveCount(0);
  await expect(card.locator('.character-family-more summary .disclosure-title')).toHaveText(t.more);
  await expect(card.locator('.identity-name-history')).toHaveCount(await page.evaluate(()=>{const p=D.players.find(p=>p.id==='AndziaCAV');const names=identityNameHistory(profileIdentity(p));return Number(!!(names.records.length||names.observed.length));}));
  await card.locator('.character-family-more summary').press('Enter');
  await expect(card.locator('.character-family-name-table tbody tr')).toHaveCount(43);
  await expect(card.locator('.character-family-name-table tbody tr').last()).toBeVisible();
  await page.goto('/?lang='+lang+'#player/'+encodeURIComponent(await publicAssessmentId(page,'㋡MonkeyDbroutch')));
  await card.locator('summary').first().press('Enter');
  // R08 recorded these eight relationships with uncertain current ownership.
  // R09 explicitly qualifies them. Verify each rendered relationship against
  // its assessment; do not retain a stale count of unknown-operator warnings.
  const broutchFarms=['Broutch Tractor','MiniMugiBroutch','Broutchi paysan','MiniBroutch','Broutchi BN','Broutchi Mugi','Minibroutchi','MiniBroutchifrm'];
  const expectedFarms=await page.evaluate(names=>names.map(name=>{
   const a=D.assessmentRegistry.assessments.find(a=>a.profileId===name);
   if(!a)throw Error('Missing reviewed farm assessment');
   return {name,qualified:a.role==='farm'&&a.operation==='individual'&&a.period==='current'};
  }),broutchFarms);
  const unknownCount=expectedFarms.filter(f=>!f.qualified).length;
  await expect(card.locator('.character-family-exception')).toHaveCount(unknownCount);
  for(const farm of expectedFarms){
   const row=card.locator('.character-family-name-table tbody tr').filter({has:page.locator('.character-family-identity strong').getByText(farm.name,{exact:true})});
   await expect(row).toHaveCount(1);
   await expect(row).toHaveAttribute('data-relationship-status',farm.qualified?'current':'confirmed');
   const warning=row.locator('.character-family-exception');
   await expect(warning).toHaveCount(farm.qualified?0:1);
   if(!farm.qualified)await expect(warning).toHaveText(t.unknown);
  }
  await page.goto('/?lang='+lang+'#player/'+encodeURIComponent(await publicAssessmentId(page,'świoniu')));
  await card.locator('summary').first().press('Enter');
  await expect(card.getByRole('heading',{name:t.historical,exact:true})).toBeVisible();
  await expect(card.locator('.character-family-history summary .disclosure-title')).toHaveText(t.history);
  await card.locator('.character-family-history > summary').press('Enter');
  await expect(card.locator('.identity-history-timeline').first()).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(2);
 }
});


test('unified identity retains physical history and separate scoring profiles',async({page})=>{
 await page.goto('/?lang=en#player/3Andzia3');
 const card=page.locator('.profile-character-identity');
 await expect(card).toHaveCount(1);
 await expect(page.locator('.detail-head')).not.toContainText('No recorded name changes');
 await expect(page.locator('.profile-name-history')).toHaveCount(0);
 await expect(card.locator('summary').first()).toContainText('Characters & history');
 await card.locator('summary').first().click();
 const overview=card.locator('.profile-identity-overview');
 await expect(overview).toContainText('3Andzia3');
 await expect(overview.locator('.identity-name-history')).toBeVisible();
 await expect(overview.locator('.identity-former-name').getByText('świoniu farm',{exact:true})).toBeVisible();
 await expect(overview).toContainText('Taken over from swioniu');
 const names=await page.evaluate(()=>{
  const p=D.players.find(p=>p.id==='3Andzia3'),i=profileIdentity(p),other=D.players.find(p=>p.id==='乂Andzia3乂');
  return {former:i.previousNames,search:governorSearchMatches('świoniu farm').map(x=>x.player.id),directory:sortedPlayers('świoniu farm').map(x=>x.id),other:profileIdentity(other).previousNames,distinct:p.id!==other.id};
 });
 expect(names.former).toContain('świoniu farm');expect(names.search).toContain('3Andzia3');expect(names.directory).toContain('3Andzia3');expect(names.other).not.toContain('świoniu farm');expect(names.distinct).toBe(true);
 const fallback=await page.evaluate(()=>{const p=D.players.find(p=>!approvedCharacterFamily(p)&&p.names?.some(n=>n!==p.currentName));return p?{id:p.id,names:profileIdentity(p).observedNames}:null});
 if(fallback){await page.goto('/?lang=en#player/'+encodeURIComponent(await publicAssessmentId(page,fallback.id)));await card.locator('summary').first().click();for(const n of fallback.names)await expect(card.locator('.profile-identity-overview')).toContainText(n);}
 await page.goto('/?lang=en#player/3Andzia3');
 await page.locator('.in-page-navigation').getByText('Characters & history',{exact:true}).click();
 await expect(card.locator('summary').first()).toBeVisible();
});


test('Unicode-aware identity search preserves exact names and distinct profiles',async({page})=>{
 await page.goto('/?lang=en#players');
 if(await page.locator('.players-assessment-scope').count())await page.locator('.players-assessment-scope [data-scope="all"]').click();
 const checks=await page.evaluate(()=>{
  const pairs=[['swioniu','świoniu'],['Donnata','メDōɳɳata'],['FIGHTIER62','FIGHTIERメ62'],['Adrian','メAdrianメ'],['Veto','Vɛƭơ'],['Wiedzmin','WiedźmiN'],['Symphony','Symphоny'],['Fireball','Firebаll'],['VTG','V T G'],['Lodz','Łódź'],['SEMİHBZ14','SEMiHBZ14']];
  const folds=pairs.map(([a,b])=>({a,b,equal:foldPlayerSearchName(a)===foldPlayerSearchName(b)}));
  const names=['Donnata','メDōɳɳata','swioniu','świoniu','Veto','Vɛƭơ','Andzia3','3Andzia3','乂Andzia3乂','świoniu farm'];
  const searches=names.map(q=>({q,global:governorSearchMatches(q,false).map(m=>({id:m.player.id,name:m.player.currentName,former:m.former})),directory:sortedPlayers(q).map(p=>p.id)}));
  return {folds,searches};
 });
 for(const pair of checks.folds)expect(pair.equal,pair.a+' / '+pair.b).toBe(true);
 for(const entry of checks.searches)expect([...entry.directory].sort(),entry.q).toEqual(entry.global.map(m=>m.id).sort());
 const get=q=>checks.searches.find(s=>s.q===q).global;
 expect(get('swioniu').map(p=>p.name)).toContain('świoniu');
 expect(get('Donnata')[0].name).toBe('メDōɳɳata');
 expect(get('Donnata').map(p=>p.name)).toContain('DonnataFarm');
 expect(get('Veto').map(p=>p.name)).toContain('Vɛƭơ');
 expect(get('Veto').find(p=>p.name==='Vɛƭơ').former).toBeNull();
 expect(get('Vɛƭơ')[0].name).toBe('Vɛƭơ');
 expect(get('Andzia3').map(p=>p.id)).toEqual(expect.arrayContaining(['3Andzia3','乂Andzia3乂']));
 expect(get('3Andzia3')[0].id).toBe('3Andzia3');
 expect(get('乂Andzia3乂')[0].id).toBe('乂Andzia3乂');
 await page.locator('#globalSearch').fill('Veto');
 await expect(page.locator('#globalSearchResults')).toContainText('Vɛƭơ');
 await page.goto('/?lang=en#compare');
 await page.locator('#compare-a').fill('Veto');
 await expect(page.locator('#compare-a-options')).toContainText('Vɛƭơ');
});


test('results-first search, vector sorting and distribution help in all locales',async({page})=>{
 test.setTimeout(120000);
 for(const lang of ['en','de','es','fr','pl']){
  await page.goto('/?lang='+lang+'#search?q=Veto');
  await expect(page.locator('#app h1')).toHaveText(await page.evaluate(()=>uiText('Search results')));
  await expect(page.locator('.search-result-list a strong bdi').filter({hasText:/^Vɛƭơ$/})).toBeVisible();
  await expect(page.locator('.players-assessment-section')).toHaveCount(0);
  await page.locator('#searchResultsQuery').fill('swioniu');
  await page.locator('#searchResultsForm button').click();
  await expect(page).toHaveURL(/#search\?q=swioniu$/);
  await expect(page.locator('.search-result-list a strong bdi').filter({hasText:/^świoniu$/})).toBeVisible();
  await expect(page.locator('.search-results-group')).toHaveCount(2);
  await expect(page.locator('.search-results-group').filter({has:page.locator('a strong bdi').filter({hasText:/^świoniu$/})})).toHaveCount(1);
  await page.goto('/?lang='+lang+'#events');
  const help=page.locator('#eventInsights .attainment-distribution-info');
  await expect(help).toHaveCount(1);
  const detail=await page.evaluate(()=>uiText('Entry share counts all recorded account entries in each attainment group. Point share measures the proportion of reconstructed valid points contributed by each group. 100% is the event minimum.'));
  await expect(help).toHaveAttribute('data-tip-detail',detail);
  await help.focus();
  await expect(page.locator('.chart-hover-tooltip')).toBeVisible();
  await expect(page.locator('.chart-hover-tooltip')).toContainText(detail);
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-event-insight="distributionMode-entries"]')).toHaveText(await page.evaluate(()=>uiText('Entry share')));
  await expect(page.locator('[data-event-insight="distributionMode-points"]')).toHaveText(await page.evaluate(()=>uiText('Point share')));
 }
 await page.goto('/?lang=en#players');
 await enableFullMobileTable(page,'directory');
 const header=page.locator('#playersTable th.sortable').nth(1);
 const icon=header.locator('svg.sort-icon');
 await expect(icon).toHaveAttribute('viewBox','0 0 16 16');
 await expect(icon).toHaveCSS('width','12px');
 await expect(icon).toHaveCSS('height','12px');
 await header.locator('button').click();
 await expect(header).toHaveAttribute('aria-sort','ascending');
 await expect(icon.locator('.sort-single-up')).toHaveCSS('display','inline');
 await header.locator('button').click();
 await expect(header).toHaveAttribute('aria-sort','descending');
 await expect(icon.locator('.sort-single-down')).toHaveCSS('display','inline');
});

// Actual approved identities: earlier assessment context must not alter current
// team composition, grouped transfers or navigability on small screens.
test('character history UX: previous assessments, joint operation, transfer groups and large families',async({page})=>{
 test.setTimeout(120000);
 await page.goto('/?lang=en#players');
 const routes=await page.evaluate(()=>Object.fromEntries(['review-fireball-main','Symphоny','メDōɳɳata','・Ares・','świoniu','亗Andzia亗','profile-9704d9611f6743e2bfa79cabe6ad6b10','profile-10c918e1c9704838b0612c3828091a33','profile-ef205384fc0a4cf48201a2c528c9d199'].map(id=>[id,D.assessmentRegistry.assessments.find(a=>a.profileId===id)?.id])));
 async function open(id){
  expect(routes[id],'Missing approved assessment route: '+id).toBeTruthy();await page.goto('/?lang=en#player/'+encodeURIComponent(routes[id]));
  const card=page.locator('.profile-character-identity');await expect(card).toBeVisible();await card.locator('summary').first().click();return card;
 }
 const former=await open('review-fireball-main');
 await expect(page.locator('.detail-head h1')).toHaveText('Firebаll');
 await expect(page.locator('.profile-assessment-context')).toContainText('Former individual profile');
 await expect(page.locator('.profile-current-links a')).toHaveAttribute('href','#player/'+routes['Symphоny']);
 const joint=former.locator('.character-family-active-team');
 await expect(joint).toHaveAttribute('open','');await expect(joint).toContainText('Symphony F4');
 const history=former.locator('.profile-identity-overview');
 await expect(history).toContainText('Symphоny');
 await expect(joint.locator('.identity-related-former-names').filter({hasText:'Donna2'})).toHaveCount(1);
 const current=await open('Symphоny');await expect(current.locator('.character-family-active-team')).toHaveAttribute('open','');
 await expect(current.locator('.identity-former-name').getByText('Firebаll',{exact:true})).toBeVisible();
 const members=current.locator('.character-family-members');
 await expect(members.getByRole('link',{name:/Donnata/})).toHaveAttribute('href','#player/'+routes['メDōɳɳata']);
 await expect(members.getByRole('link',{name:/Fireball/})).toHaveAttribute('href','#player/'+routes['review-fireball-main']);
 await expect(current.locator('.identity-related-former-names').filter({hasText:'Fireball F1'})).toHaveCount(1);
 await expect(current.locator('.identity-related-former-names').filter({hasText:'Fireball F2'})).toHaveCount(1);
 await expect(current.locator('.identity-former-name').filter({hasText:'Firebаll'}).locator('.muted')).toHaveCount(0);
 const don=await open('メDōɳɳata');await expect(don.locator('.identity-individual-section')).toContainText('DonnataFarm');await expect(don.locator('.character-family-active-team summary')).toContainText('Fireball');
 for(const [id,heading] of [['・Ares・','Transferred to świoniu'],['świoniu','Taken over from Ares']]){
  const card=await open(id);await card.locator('.character-family-history summary').first().click();
  const batch=card.locator('.identity-history-batch').filter({hasText:heading});await expect(batch).toHaveCount(1);await expect(batch.locator('summary')).toContainText('Characters: 4');await batch.locator('summary').click();await expect(batch.locator('li')).toHaveCount(4);
  await expect(batch.locator('li').filter({hasText:'Aresツ'})).toContainText('świoniu');
 }
 const andzia=await open('亗Andzia亗'),search=andzia.getByRole('searchbox');await expect(search).toHaveCount(1);
 await search.fill('AndziaARCHmini9');await expect(andzia.locator('tr[data-identity-search-name]:not([hidden])')).toHaveCount(1);await expect(andzia.locator('tr[data-identity-search-name]:not([hidden])')).toContainText('AndziaARCHmini9');
 await search.fill('świoniu farm');await expect(andzia.locator('tr[data-identity-search-name]:not([hidden])')).toHaveCount(1);await expect(andzia.locator('tr[data-identity-search-name]:not([hidden])')).toContainText('3Andzia3');
 await andzia.locator('.identity-search-clear').click();await expect(search).toHaveValue('');
 await search.fill('no-such-character');await expect(andzia.getByText('No matching characters',{exact:true})).toBeVisible();
 await search.fill('');await expect(andzia.locator('.character-family-more')).not.toHaveAttribute('open','');
 const ans=await open('profile-9704d9611f6743e2bfa79cabe6ad6b10');await expect(ans.locator('.identity-former-name').getByText('Urbisa',{exact:true})).toBeVisible();
 await expect(ans.locator('.profile-identity-overview')).toContainText('Taken over from Urbisa');
 await expect(ans.locator('.profile-identity-overview .identity-person-link')).toHaveAttribute('href','#player/'+routes['profile-10c918e1c9704838b0612c3828091a33']);
 const urbisa=await open('profile-10c918e1c9704838b0612c3828091a33');await expect(page.locator('.profile-assessment-context')).toContainText('Former individual profile');
 const adrian=await open('profile-ef205384fc0a4cf48201a2c528c9d199');await expect(adrian.getByRole('searchbox')).toHaveCount(0);await expect(adrian.locator('.character-family-name-table tbody tr')).toHaveCount(6);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(2);
});


// Validate the rules as rules, not as exceptions for the named examples.
test('identity rules and adaptive profile header cover all released assessment contexts',async({page})=>{
 test.setTimeout(120000);
 await page.goto('/?lang=en#players');
 const audit=await page.evaluate(()=>{
  const registry=D.assessmentRegistry.assessments,seen=new Map(),failures=[];
  for(const a of registry){
   const p=D.players.find(x=>x.id===a.profileId)||null,m=profileHeaderModel(a,p,D);
   const kind=[a.role,a.operation,a.period,a.profileId===null?'empty':'recorded',m.mainLink?'main-link':'',m.previous?(m.currentCharacter?(m.currentCharacter.profileId===null?'empty-link':m.currentCharacter.operation):m.physical?'static-name':'no-name'):'',m.operatorUnknown&&!m.uncertain?'unknown-operator':''].join('/');
   if(!seen.has(kind))seen.set(kind,{id:a.id,kind,role:m.role,status:m.status,uncertain:m.uncertain,uncertainties:m.uncertainties,empty:m.empty,team:m.team,mainLink:m.mainLink?.id||null});
   if(m.previous!==(a.period==='historical')||m.empty!==(a.profileId===null)||m.uncertain!==(a.role==='unqualified'||a.operation==='unqualified'||a.period==='unqualified'))failures.push(a.id);
   if(m.related.some(x=>x.period!=='current'||!x.characterKeys.some(k=>a.characterKeys.includes(k))))failures.push(a.id+' related');
   if(m.mainLink&&(m.mainLink.role!=='main'||m.mainLink.period!=='current'||m.mainLink.operation!==a.operation||a.period!=='current'||!['farm','secondary'].includes(a.role)))failures.push(a.id+' main link');
   if(m.team&&(a.operation!=='joint'||a.period!=='current'))failures.push(a.id+' team');
   if(p){const identity=profileIdentity(p,D),key=identity.selected?.characterKey||identity.selected?.governorId;if(key&&identity.physicalName!==identityCurrentCharacter(identity.selected,D))failures.push(a.id+' name');}
  }
  // Every uncertainty combination must name exactly the missing dimensions.
  for(let mask=0;mask<8;mask++){
   const a={role:mask&1?'unqualified':'farm',operation:mask&2?'unqualified':'individual',period:mask&4?'unqualified':'current'};
   const expected=[mask&1?'Character role not established':null,mask&2?'Operating arrangement not established':null,mask&4?'Assessment period not established':null].filter(Boolean);
   if(JSON.stringify(assessmentUncertaintyLabels(a))!==JSON.stringify(expected))failures.push('uncertainty combination '+mask);
  }
  // These names and IDs do not occur in the production data. This fixture
  // proves that new relationships use the same exact-key evidence rules.
  const key='character-'+'a'.repeat(32),other='character-'+'b'.repeat(32);
  const old={id:'fixture-old',currentName:'Fictional former',events:[{displayName:'Fictional former'}]},now={id:'fixture-new',currentName:'Fictional current',events:[]},multi={id:'fixture-multi',currentName:'Not a character alias',events:[{displayName:'Not a character alias'}]};
  const a={id:'fixture-a',label:'Fictional former',profileId:old.id,role:'main',operation:'individual',period:'historical',characterKeys:[key]};
  const b={id:'fixture-b',label:'Fictional current',profileId:now.id,role:'main',operation:'joint',period:'current',characterKeys:[key]};
  const c={id:'fixture-c',label:'Not a character alias',profileId:multi.id,role:'main',operation:'individual',period:'historical',characterKeys:[key,other]};
  const current={characterKey:key,name:'Fictional current',role:'main',relationshipStatus:'current'},former={characterKey:key,name:'Fictional former',role:'main',relationshipStatus:'historical'};
  const data={players:[old,now,multi],assessmentRegistry:{assessments:[a,b,c],legacyRoutes:{'Fictional exact alias':['fixture-b']}},characterFamilies:{schemaVersion:1,publicationApproved:true,profiles:{[old.id]:{characters:[former],currentCharacterKey:key},[now.id]:{characters:[current],currentCharacterKey:key}}}};
  const names=reviewedCharacterNameRecords(current,data.characterFamilies.profiles[now.id],data);
  const formerModel=profileHeaderModel(a,old,data);
  const ambiguous={...data,assessmentRegistry:{...data.assessmentRegistry,legacyRoutes:{'Fictional exact alias':['fixture-a','fixture-b']}}};
  const conflicting={...data,characterFamilies:{...data.characterFamilies,profiles:{...data.characterFamilies.profiles,[multi.id]:{characters:[{...current,name:'Conflicting current name'}],currentCharacterKey:key}}}};
  return {count:registry.length,kinds:[...seen.values()],failures,synthetic:{names:names.map(h=>h.name),dates:names.some(h=>h.from||h.until),current:formerModel.physical,link:identityPersonAssessment('Fictional exact alias',data)?.id,ambiguous:identityPersonAssessment('Fictional exact alias',ambiguous),conflicting:identityCurrentCharacter(current,conflicting),unqualified:profileHeaderModel({...c,role:'unqualified',operation:'unqualified',period:'unqualified'},multi,data).uncertain}};
 });
 expect(audit.count).toBeGreaterThan(300);expect(audit.kinds.length).toBeGreaterThanOrEqual(10);expect(audit.failures).toEqual([]);
 expect(audit.synthetic).toEqual({names:['Fictional former'],dates:false,current:'Fictional current',link:'fixture-b',ambiguous:null,conflicting:null,unqualified:true});
 for(const example of audit.kinds){
  await page.goto('/?lang=en#player/'+encodeURIComponent(example.id));
  const header=page.locator('.player-profile-header');
  await expect(header.locator('h1')).toBeVisible();
  if(example.role)await expect(header.locator('.profile-assessment-context')).toContainText(example.role);
  if(example.status)await expect(header.locator('.profile-assessment-context')).toContainText(await page.evaluate(key=>uiText(key),example.status));
  for(const key of example.uncertainties)await expect(header.locator('.profile-assessment-context')).toContainText(await page.evaluate(k=>uiText(k),key));
  await expect(header.locator('.profile-assessment-context')).not.toContainText('Character context not fully established');
  if(example.uncertain&&!example.empty)await expect(header.locator('.profile-assessment-explanation').filter({hasText:'Recorded results remain available.'})).toBeVisible();
  await expect(header.locator('.profile-header-team')).toHaveCount(0);
  await expect(header.locator('.profile-role-symbol')).toHaveCount(1);
  if(example.mainLink){await expect(header.locator('.profile-main-link a')).toHaveAttribute('href','#player/'+example.mainLink);await expect(header.locator('.profile-main-link small')).toHaveText(example.team?'Team’s main character':'Related main character');}
  if(example.empty)await expect(page.getByText('No recorded results for this assessment.',{exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(2);
 }
});

test('adaptive identity header uses a neutral role symbol and shared layout',async({page})=>{
 await page.goto('/?lang=en#players');
 const ids=await page.evaluate(()=>{const a=D.assessmentRegistry.assessments;return [a.find(x=>x.period==='current'&&x.role==='main'&&x.profileId!==null),a.find(x=>x.period==='current'&&x.role==='farm'&&x.profileId!==null&&profileHeaderModel(x,D.players.find(p=>p.id===x.profileId),D).mainLink),a.find(x=>x.profileId===null),a.find(x=>x.period==='historical')].filter(Boolean).map(x=>x.id)});
 expect(ids.length).toBe(4);
 for(const id of ids){
  await page.goto('/?lang=en#player/'+encodeURIComponent(id));
  const header=page.locator('.player-profile-header');
  await expect(header.locator('.profile-identity-heading > .profile-role-symbol')).toHaveCount(1);
  await expect(header.locator('.profile-identity-heading > .profile-role-symbol')).toHaveAttribute('aria-hidden','true');
  await expect(header.locator('.profile-identity-copy h1')).toBeVisible();
  await expect(header.locator('.eyebrow')).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(2);
 }
});

test('shared page actions and C3 relationship layout are consistent',async({page})=>{
 await page.goto('/?lang=en#players');
 const examples=await page.evaluate(()=>{const a=D.assessmentRegistry.assessments,p=a.find(x=>x.period==='current'&&x.role==='main'&&x.operation==='individual'&&x.profileId!==null),f=a.find(x=>x.period==='current'&&x.role==='farm'&&x.operation==='individual'&&x.profileId!==null&&profileHeaderModel(x,D.players.find(y=>y.id===x.profileId),D).mainLink);return {p:p.id,f:f.id,e:D.events.at(-1).id}});
 for(const [route,symbol] of [['player/'+encodeURIComponent(examples.p),'main'],['player/'+encodeURIComponent(examples.f),'farm'],['event/'+encodeURIComponent(examples.e),null]]){
  await page.goto('/?lang=en#'+route);
  const row=page.locator('.page-action-row');await expect(row).toHaveCount(1);
  const cmp=row.getByRole('link',{name:'Compare',exact:true}),copy=row.getByRole('button',{name:'Copy page link',exact:true});
  await expect(cmp).toBeVisible();await expect(copy).toBeVisible();
  const dimensions=await row.evaluate(el=>[...el.querySelectorAll('.page-action-button')].map(x=>[x.getBoundingClientRect().width,x.getBoundingClientRect().height]));
  expect(dimensions[0][1]).toBe(44);expect(dimensions[1]).toEqual([44,44]);
  if(symbol)await expect(page.locator('.profile-identity-heading > .profile-role-symbol')).toHaveAttribute('data-profile-symbol',symbol);
  if(symbol==='farm')await expect(page.locator('.profile-identity-relations .profile-main-link a')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(2);
 }
 await page.goto('/?lang=en#compare');await expect(page.locator('.page-action-row #compareCopy')).toBeDisabled();
});


test('Share metadata: all qualified role cards use current identity context',async({page,request})=>{
 await page.goto('/?lang=en#players');
 const cases=await page.evaluate(()=>{const seen=new Map();for(const a of D.assessmentRegistry.assessments){
  const kind=a.period==='historical'?'history':a.operation==='joint'&&a.role==='main'?'team':['main','secondary','farm'].includes(a.role)?a.role:'unknown';
  const key=[kind,a.period,a.operation,a.profileId===null].join(':');
  if(!seen.has(key))seen.set(key,{...a,kind});
 }return [...seen.values()]});
 expect(new Set(cases.map(a=>a.kind)).size).toBeGreaterThanOrEqual(5);
 for(const a of cases){
  const id=Buffer.from(a.id,'utf8').toString('hex'),meta=await readShareMetadata(page,request,'/share/player/'+id+'/');
  const label=a.period==='historical'?a.label.replace(/ \(historical\)$/,''):a.label;
  expect(meta.title).toBe((a.period==='historical'?'Historical profile':a.operation==='joint'?'Joint profile':'Player profile')+' · '+label);
  expect(new URL(meta.image).pathname).toContain('/player-'+a.kind+'.png');
  expect(meta.description).toContain(a.profileId===null?'No recorded results':'Alliance Mobilization performance and event history');
  await checkShareCard(request,meta);
 }
});


test('Comparison picker: Fireball names omit technical historical suffix everywhere',async({page})=>{
 await page.goto('/?lang=en#compare');
 const field=page.locator('#compare-a');
 await field.fill('Fireball');
 const expected=await page.evaluate(()=>D.assessmentRegistry.assessments.filter(a=>a.period==='historical'&&/^Fireball F[12] \(historical\)$/.test(a.label)&&a.profileId!==null).map(a=>({id:a.id,profileId:a.profileId,name:a.label.replace(/ \(historical\)$/,'')})));
 expect(expected.length).toBe(2);
 for(const a of expected){
  const option=page.locator('#compare-a-options [data-compare-option]').filter({has:page.locator('strong',{hasText:new RegExp('^'+a.name+'$')})});
  await expect(option).toHaveCount(1);await expect(option).not.toContainText('(historical)');
  await expect(option).toContainText('Former individual profile');
  await option.click();await expect(field).toHaveValue(a.name);
  await expect(field).toHaveAttribute('data-compare-id',a.profileId);
  await field.fill('Fireball');
 }
 const second=await page.evaluate(()=>D.players.find(p=>p.id!==compareState().a)?.id);
 await page.goto('/?lang=en#compare?'+new URLSearchParams({mode:'players',a:expected[0].id,b:second}));
 await expect(page.locator('#compareResults')).toBeVisible();
 await expect(page.locator('#compare-a')).toHaveValue(expected[0].name);
 await expect(page.locator('.compare-player-summary.a h3')).toHaveText(expected[0].name);
 await expect(page.locator('#compareResults')).not.toContainText('Fireball F1 (historical)');
});


// Open-state geometry, focus and option presentation for the same picker in both modes.
test('Compare selectors retain the neutral open popup in both appearances and modes',async({page},testInfo)=>{
 for(const theme of ['dark','light']){
  for(const mode of ['players','events']){
   await page.goto('/#compare');
   await page.evaluate(theme=>{document.documentElement.dataset.theme=theme},theme);
   await page.locator('[data-compare-key="mode"][data-compare-value="'+mode+'"]').click();
   await page.locator('#compareAdd').click();
   for(const side of ['a','b','c']){
    const input=page.locator('#compare-'+side),popup=input.locator('..').locator('.compare-search-popup');
    await input.click();
    await expect(input).toHaveAttribute('aria-expanded','true');
    await expect(popup).toBeVisible();
    await expect(page.locator('.compare-search-popup:visible')).toHaveCount(1);
    const geometry=await input.evaluate(el=>{
     const p=el.parentElement.querySelector('.compare-search-popup'),r=el.getBoundingClientRect(),b=p.getBoundingClientRect(),g=el.closest('.compare-selector-grid').getBoundingClientRect(),s=getComputedStyle(p),option=p.querySelector('[role="option"]'),mobile=matchMedia('(max-width:680px)').matches;
     const title=p.querySelector('.compare-picker-title').getBoundingClientRect(),list=p.querySelector('.compare-search-options'),backdrop=el.parentElement.querySelector('.compare-picker-backdrop');return {aligned:mobile?Math.abs(b.left)<=2&&Math.abs(b.right-innerWidth)<=2:Math.abs(g.left-b.left)<=2&&Math.abs(g.right-b.right)<=2,below:mobile?b.top<=title.top&&title.bottom<=r.top+1&&r.bottom<=list.getBoundingClientRect().top+1&&r.bottom<=b.bottom:b.top>=r.bottom,within:b.left>=-1&&b.right<=innerWidth+1,scroll:mobile?getComputedStyle(list).overflowY:s.overflowY,background:s.backgroundColor,optionMin:option?parseFloat(getComputedStyle(option).minHeight):0,placeholder:!mobile||el.parentElement.getBoundingClientRect().height>=44,backdrop:!mobile||getComputedStyle(backdrop).display!=='none'};
    });
    expect(geometry.aligned).toBe(true);expect(geometry.below).toBe(true);expect(geometry.within).toBe(true);expect(geometry.placeholder).toBe(true);expect(geometry.backdrop).toBe(true);
    expect(geometry.scroll).toBe('auto');expect(geometry.background).not.toBe('rgba(0, 0, 0, 0)');expect(geometry.optionMin).toBeGreaterThanOrEqual(44);
    if(side==='a')await page.screenshot({path:testInfo.outputPath('compare-picker-'+theme+'-'+mode+'.png'),animations:'disabled'});
    await input.press('Escape');await expect(popup).toBeHidden();
   }
  }
 }
});

test('Search workspace groups distinct assessment routes and preserves scope in the URL',async({page})=>{
 await page.goto('/?lang=en#search?q=Ares');
 const results=page.locator('.search-result-list a');
 await expect(results.first()).toBeVisible();
 const ids=await results.evaluateAll(links=>links.map(a=>a.getAttribute('href')));
 expect(new Set(ids).size).toBe(ids.length);
 await expect(page.locator('.search-results-group').first()).toBeVisible();
 // Exercise both optional scope counts even when the real dataset has no unqualified matches.
 if(await page.evaluate(()=>matchMedia('(max-width:680px)').matches)){
  const layout=await page.locator('.search-results-scopes').evaluate(el=>{
   const hadFour=el.children.length===4;
   if(!hadFour)el.append(el.lastElementChild.cloneNode(true));
   const boxes=[...el.children].map(a=>a.getBoundingClientRect());
   const columns=getComputedStyle(el).gridTemplateColumns.split(' ').length;
   if(!hadFour)el.lastElementChild.remove();
   return {columns,equal:boxes.every(b=>Math.abs(b.width-boxes[0].width)<1&&b.height>=44),rows:Math.abs(boxes[0].top-boxes[1].top)<1&&boxes[2].top>boxes[0].top&&Math.abs(boxes[2].top-boxes[3].top)<1};
  });
  expect(layout).toEqual({columns:2,equal:true,rows:true});
 }
 await page.locator('.search-results-scopes').getByRole('link',{name:'Previous profiles',exact:true}).click();
 await expect(page.locator('#app h1')).toHaveCSS('outline-style','none');
 await expect(page).toHaveURL(/scope=historical/);
 await expect(page.locator('.search-results-scopes [aria-current="true"]')).toHaveText('Previous profiles');
 const previous=await results.evaluateAll(links=>links.map(a=>a.getAttribute('href')));
 expect(previous.every(id=>ids.includes(id))).toBe(true);
 await page.reload();await expect(page.locator('.search-results-scopes [aria-current="true"]')).toHaveText('Previous profiles');
 await page.locator('.search-results-scopes').getByRole('link',{name:'All profiles',exact:true}).click();
 await expect(results).toHaveCount(ids.length);
 if(await page.evaluate(()=>matchMedia('(max-width:680px)').matches)){
  for(const lang of ['en','de','es','fr','pl']){
   await page.goto('/?lang='+lang+'#search?q=Ares&scope=unqualified');
   const control=page.locator('.search-results-scopes');
   await expect(control.locator('a')).toHaveCount(4);
   const layout=await control.evaluate(el=>{
    const rect=el.getBoundingClientRect(),card=el.parentElement.getBoundingClientRect(),items=[...el.querySelectorAll('a')],boxes=items.map(a=>a.getBoundingClientRect());
    const labels=items.map(a=>{
     const first=a.querySelector('.scope-label-first'),rest=a.querySelector('.scope-label-rest'),r=a.getBoundingClientRect(),style=getComputedStyle(a);
     const ranges=[first,rest].map(node=>{const range=document.createRange();range.selectNodeContents(node);return range.getBoundingClientRect()});
     return ranges[1].top>=ranges[0].bottom-1&&ranges.every(b=>b.left>=r.left+parseFloat(style.paddingLeft)-1&&b.right<=r.right-parseFloat(style.paddingRight)+1)&&getComputedStyle(first).display==='block'&&getComputedStyle(rest).display==='block';
    });
    const form=el.previousElementSibling.getBoundingClientRect();
    return {stretched:Math.abs(rect.left-form.left)<=1&&Math.abs(rect.right-form.right)<=1,labels:labels.every(Boolean),equal:boxes.every(b=>Math.abs(b.width-boxes[0].width)<=1&&b.height>=44),rows:Math.abs(boxes[0].top-boxes[1].top)<=1&&boxes[2].top>boxes[0].top&&Math.abs(boxes[2].top-boxes[3].top)<=1,overflow:document.documentElement.scrollWidth-innerWidth};
   });
   expect(layout.stretched).toBe(true);expect(layout.labels).toBe(true);expect(layout.equal).toBe(true);expect(layout.rows).toBe(true);expect(layout.overflow).toBeLessThanOrEqual(2);
  }
 }
});
test('Legal notice and privacy visual coverage in five languages and both appearances',async({page},testInfo)=>{
 test.setTimeout(120000);
 for(const theme of ['dark','light']){
  await page.emulateMedia({colorScheme:theme});
  for(const locale of ['en','de','es','fr','pl']){
   for(const name of ['legal','privacy']){
    await page.goto('/'+name+'.html?lang='+locale);
    await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
    await expect(page.locator('[data-legal-language="'+locale+'"]')).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(2);
    await page.screenshot({path:testInfo.outputPath(name+'-'+theme+'-'+locale+'.png'),fullPage:true,animations:'disabled'});
   }
  }
 }
});

// Regression: compare actions use the same surface; approved K must be an actual layout, not merely present markup.
test('approved heading geometry, neutral copy action and compact footer',async({page},testInfo)=>{
 test.setTimeout(120000);
 await page.goto('/?lang=en#players');
 const data=await page.evaluate(()=>{const a=D.assessmentRegistry.assessments,p=x=>D.players.find(y=>y.id===x.profileId),m=x=>profileHeaderModel(x,p(x),D);return {simple:a.find(x=>x.period==='current'&&x.role==='main'&&x.operation==='individual'&&x.profileId!==null).id,farm:a.find(x=>x.period==='current'&&x.operation==='individual'&&x.role==='farm'&&x.profileId!==null&&m(x).mainLink).id,secondary:a.find(x=>x.period==='current'&&x.operation==='individual'&&x.role==='secondary'&&x.profileId!==null&&m(x).mainLink).id,previous:a.find(x=>x.period==='historical'&&x.profileId!==null&&m(x).related.length).id,joint:a.find(x=>x.period==='current'&&x.operation==='joint'&&x.profileId!==null&&m(x).team)?.id,compare:D.players.slice(0,2).map(p=>assessmentPublicId(p))}});
 for(const theme of ['dark','light']){
  await page.emulateMedia({colorScheme:theme});
  let normal;
  for(const route of ['dashboard','players','events','signals','search?q=Ares','compare','compare?'+new URLSearchParams({mode:'players',a:data.compare[0],b:data.compare[1]})]){
   await page.goto('/?lang=en#'+route);
   const button=page.locator('.page-share-action>.page-action-copy');await expect(button).toBeVisible();await page.mouse.move(0,0);
   const style=await button.evaluate(el=>{const s=getComputedStyle(el),b=el.getBoundingClientRect(),h=document.querySelector('#app h1').getBoundingClientRect();return {background:s.backgroundColor,border:s.borderColor,width:b.width,height:b.height,center:Math.abs((b.top+b.bottom-h.top-h.bottom)/2)}});
   if(!normal)normal={background:style.background,border:style.border};
   expect(style.background).toBe(normal.background);expect(style.border).toBe(normal.border);expect(style.width).toBeCloseTo(44,0);expect(style.height).toBeCloseTo(44,0);expect(style.center).toBeLessThanOrEqual(2);
   if(route==='compare')await expect(button).toBeDisabled();
   if(route.startsWith('compare?'))await expect(button).toBeEnabled();
  }
  for(const [kind,id] of Object.entries({main:data.simple,farm:data.farm,secondary:data.secondary,previous:data.previous,joint:data.joint})){
   if(!id)continue;
   await page.goto('/?lang=en#player/'+encodeURIComponent(id));
   const header=page.locator('.player-profile-header');await expect(header.locator('h1')).toBeVisible();
   const geometry=await header.evaluate(el=>{const b=x=>x?.getBoundingClientRect(),h=b(el.querySelector('h1')),role=b(el.querySelector('.profile-assessment-context')),main=b(el.querySelector('.profile-main-link')),strip=b(el.querySelector('.profile-identity-relations')),identity=b(el.querySelector('.profile-identity-heading')),icon=b(el.querySelector('.profile-identity-heading>.profile-role-symbol'));return {hLeft:h.left,roleBottom:role?.bottom,mainLeft:main?.left,mainTop:main?.top,stripLeft:strip?.left,stripRight:strip?.right,stripTop:strip?.top,identityLeft:identity.left,identityRight:identity.right,iconBottom:icon.bottom,mainCount:el.querySelectorAll('.profile-main-link').length,stripCount:el.querySelectorAll('.profile-identity-relations').length,legacyStripCount:el.querySelectorAll('.profile-identity-strip').length,helpCount:el.querySelectorAll('.profile-context-help').length}});
   if(kind==='main'){expect(geometry.mainCount).toBe(0);expect(geometry.stripCount).toBe(0)}
   if(kind==='farm'||kind==='secondary'||kind==='previous'){expect(geometry.stripCount).toBe(1);expect(geometry.stripRight).toBeLessThanOrEqual(geometry.identityRight+1);if(await page.evaluate(()=>innerWidth<=680)){expect(Math.abs(geometry.stripLeft-geometry.hLeft)).toBeLessThanOrEqual(2);expect(geometry.stripTop).toBeGreaterThanOrEqual(geometry.roleBottom+11)}else{expect(geometry.stripLeft).toBeGreaterThan(geometry.hLeft+16);expect(geometry.stripTop).toBeLessThan(geometry.roleBottom)}}
   if(kind==='joint')expect(geometry.stripCount).toBe(0);
   expect(geometry.legacyStripCount).toBe(0);expect(geometry.helpCount).toBe(kind==='previous'?1:0);
   await header.screenshot({path:testInfo.outputPath('corrected-header-'+theme+'-'+kind+'.png'),animations:'disabled'});
  }
  await page.goto('/?lang=en#dashboard');
  const footer=page.locator('.site-footer');const bounds=await footer.boundingBox();
  expect(bounds.height).toBeLessThanOrEqual((await page.evaluate(()=>innerWidth))<=680?169:112);
  for(const link of await footer.locator('.site-footer-links a').all()){await expect(link).toBeVisible();const size=await link.boundingBox();expect(size.height).toBeGreaterThanOrEqual((await page.evaluate(()=>innerWidth))<=680?24:44);expect(size.width).toBeGreaterThanOrEqual(44);}
  await footer.screenshot({path:testInfo.outputPath('compact-footer-'+theme+'.png'),animations:'disabled'});
 }
});

test('F8 footer aligns shield and community typography with legal links in every locale',async({page},testInfo)=>{
 test.setTimeout(120000);
 for(const theme of ['dark','light']){
  await page.emulateMedia({colorScheme:theme});
  for(const lang of ['en','de','es','fr','pl']){
   await page.goto('/?lang='+lang+'#dashboard');
   const footer=page.locator('.site-footer');
   await expect(footer.locator('.site-footer-community')).toHaveText(await page.evaluate(()=>uiText('Built for our community.')));
   await expect(footer.locator('.site-footer-data,#footerUpdated')).toHaveCount(0);
   const layout=await footer.evaluate(el=>{
    const rect=s=>el.querySelector(s).getBoundingClientRect();
    const textRect=s=>{const r=document.createRange();r.selectNodeContents(el.querySelector(s));return r.getBoundingClientRect()};
    const title=rect('.site-footer-name'),community=rect('.site-footer-community'),logo=rect('.site-footer-mark'),brand=rect('.site-footer-brand'),legal=rect('.site-footer-legal'),inner=rect('.site-footer-inner');
    const line=textRect('.site-footer-community'),links=[...el.querySelectorAll('.site-footer-links a')];
    const firstLine=node=>{const r=document.createRange();r.selectNodeContents(node);return r.getClientRects()[0]};
    const mobileAxes=links.map((a,i)=>Math.abs(firstLine(a).bottom-firstLine(el.querySelector(i===0?'.site-footer-name':'.site-footer-community')).bottom));
    const c=getComputedStyle(el.querySelector('.site-footer-community'));
    return {small:innerWidth<=680,stacked:legal.top>=brand.bottom-1,logoCenter:Math.abs((logo.top+logo.bottom-title.top-community.bottom)/2),titleAxis:Math.abs(title.left-community.left),brandLineGap:Math.abs(community.top-title.bottom),brandHeight:brand.height,titleHeight:title.height,communityHeight:community.height,logoWidth:logo.width,logoHeight:logo.height,brandPadding:[...el.querySelectorAll('.site-footer-name,.site-footer-community')].map(n=>parseFloat(getComputedStyle(n).paddingTop)+parseFloat(getComputedStyle(n).paddingBottom)),groupsGap:legal.left-brand.right,groupCenter:Math.abs((legal.top+legal.bottom-brand.top-brand.bottom)/2),paddingTop:parseFloat(getComputedStyle(el.querySelector('.site-footer-inner')).paddingTop),paddingBottom:parseFloat(getComputedStyle(el.querySelector('.site-footer-inner')).paddingBottom),rightAlign:Math.abs(legal.right-(inner.right-parseFloat(getComputedStyle(el.querySelector('.site-footer-inner')).paddingRight))),linksStacked:links[1].getBoundingClientRect().top>=links[0].getBoundingClientRect().bottom-1,linksRight:Math.abs(links[0].getBoundingClientRect().right-links[1].getBoundingClientRect().right),mobileAxes,legalAxes:links.map(a=>{const r=document.createRange();r.selectNodeContents(a);return Math.abs(r.getBoundingClientRect().bottom-line.bottom)}),sameBottom:links.every(a=>{const s=getComputedStyle(a);return s.fontSize===c.fontSize&&s.lineHeight===c.lineHeight&&s.fontWeight===c.fontWeight}),overflow:document.documentElement.scrollWidth-innerWidth,targets:links.map(a=>a.getBoundingClientRect().height)};
   });
   expect(layout.stacked).toBe(false);expect(layout.groupsGap).toBeGreaterThanOrEqual(0);expect(layout.rightAlign).toBeLessThanOrEqual(2);expect(layout.paddingTop).toBeGreaterThanOrEqual(16);expect(layout.paddingBottom).toBeGreaterThanOrEqual(16);expect(layout.logoCenter).toBeLessThanOrEqual(1);expect(layout.titleAxis).toBeLessThanOrEqual(1);expect(layout.sameBottom).toBe(true);expect(layout.overflow).toBeLessThanOrEqual(2);
   expect(layout.brandLineGap).toBeLessThanOrEqual(1);expect(Math.abs(layout.brandHeight-layout.titleHeight-layout.communityHeight)).toBeLessThanOrEqual(1);expect(layout.logoWidth).toBe(36);expect(layout.logoHeight).toBe(36);expect(layout.brandPadding).toEqual([0,0]);
   if(!layout.small){expect(layout.groupCenter).toBeLessThanOrEqual(2);expect(layout.legalAxes.every(v=>v<=2)).toBe(true);}
   else {expect(layout.linksStacked).toBe(true);expect(layout.linksRight).toBeLessThanOrEqual(2);expect(layout.mobileAxes.every(v=>v<=2)).toBe(true);}
   expect(layout.targets).toHaveLength(2);expect(layout.targets.every(h=>h>=(layout.small?24:44))).toBe(true);
   await footer.screenshot({path:testInfo.outputPath('F8-footer-'+theme+'-'+lang+'.png'),animations:'disabled'});
  }
 }
});

test('Adaptive T keeps Fireball current relationship inline and preserves contextual help',async({page},testInfo)=>{
 test.setTimeout(120000);
 await page.goto('/?lang=en#players');
 const data=await page.evaluate(()=>{const a=D.assessmentRegistry.assessments.find(x=>x.period==='historical'&&x.role==='main'&&assessmentDisplayName(x)==='Firebаll');const p=D.players.find(x=>x.id===a?.profileId),m=a&&profileHeaderModel(a,p,D);return {id:a?.id,current:m?.currentCharacter?.id,name:m?.physical,operation:m?.currentCharacter?.operation}});
 expect(data.id).toBeTruthy();expect(data.current).toBeTruthy();expect(data.name).toBe('Symphоny');expect(data.operation).toBe('joint');
 for(const theme of ['dark','light']){
  await page.emulateMedia({colorScheme:theme});await page.goto('/?lang=en#player/'+encodeURIComponent(data.id));
  const header=page.locator('.player-profile-header'),relation=header.locator('.profile-header-current-name a'),help=header.locator('.profile-context-help');
  await expect(header.locator('.profile-identity-strip')).toHaveCount(0);await expect(header.locator('.profile-related-link')).toHaveCount(1);await expect(relation.locator('bdi')).toHaveText(data.name);await expect(relation).toHaveAttribute('href','#player/'+encodeURIComponent(data.current));await expect(header.locator('.profile-relation-note')).toHaveText('Jointly operated');await expect(help).toBeVisible();
  const geometry=await header.evaluate(el=>{const b=s=>el.querySelector(s).getBoundingClientRect();return {axis:Math.abs(b('h1').left-b('.profile-identity-relations').left),linkHeight:b('.profile-related-link').height,linkWidth:b('.profile-related-link').width,available:b('.profile-identity-copy').width,overflow:document.documentElement.scrollWidth-innerWidth}});
  if(await page.evaluate(()=>innerWidth<=680))expect(geometry.axis).toBeLessThanOrEqual(2);else expect(geometry.axis).toBeGreaterThan(16);expect(geometry.linkHeight).toBeGreaterThanOrEqual(44);expect(geometry.linkWidth).toBeLessThanOrEqual(geometry.available+1);expect(geometry.overflow).toBeLessThanOrEqual(2);
  await header.screenshot({path:testInfo.outputPath('adaptive-T-fireball-'+theme+'.png'),animations:'disabled'});
  await expect(relation.locator('.profile-relation-note')).toHaveText('Jointly operated');
  await help.focus();await expect(help).toBeFocused();await expect(page.locator('.chart-hover-tooltip')).toBeVisible();await expect(page.locator('.chart-tip-detail')).toContainText('earlier assessment context');await help.press('Escape');await expect(page.locator('.chart-hover-tooltip')).toBeHidden();
  await relation.focus();await relation.press('Enter');await expect.poll(()=>page.evaluate(()=>location.hash)).toBe('#player/'+encodeURIComponent(data.current));
 }
});

test('profile period segments split equally and historical farm relationship keeps its label and chevron',async({page},testInfo)=>{
 test.setTimeout(120000);
 await page.goto('/?lang=en#players');
 const data=await page.evaluate(()=>{const a=D.assessmentRegistry.assessments.find(x=>x.profileId==='review-fireball-f1');const p=D.players.find(x=>x.id===a?.profileId),m=a&&profileHeaderModel(a,p,D);return {id:a?.id,current:m?.currentCharacter?.id,name:m?.physical}});
 expect(data.id).toBeTruthy();expect(data.current).toBeTruthy();
 const header=page.locator('.player-profile-header'),relation=header.locator('.profile-header-current-name a'),period=page.locator('#profilePeriodOverview .watchlist-filters');
 for(const theme of ['dark','light']){
  await page.emulateMedia({colorScheme:theme});
  for(const lang of ['en','de','es','fr','pl']){
   await page.goto('/?lang='+lang+'#player/'+encodeURIComponent(data.id));
   await expect(relation.locator('bdi')).toHaveText(data.name);
   await expect(relation).toHaveAttribute('href','#player/'+encodeURIComponent(data.current));
   await expect(relation.locator('.profile-relation-note')).toBeVisible();
   const layout=await relation.evaluate(el=>{const b=x=>x.getBoundingClientRect(),name=b(el.querySelector('strong')),label=b(el.querySelector('small')),note=b(el.querySelector('.profile-relation-note')),arrow=b(el.querySelector('.identity-person-chevron')),link=b(el),header=el.closest('.player-profile-header'),help=header.querySelector('.profile-context-help'),slot=header.querySelector('.profile-context-help-slot');return {height:link.height,labelBottom:label.bottom,nameTop:name.top,axis:Math.abs(label.left-name.left),noteAxis:Math.abs(note.left-name.left),arrowGap:arrow.left-name.right,arrowCenter:(arrow.top+arrow.bottom)/2,nameCenter:(name.top+name.bottom)/2,meta:[header.querySelector('.profile-assessment-context'),el.querySelector('small'),el.querySelector('.profile-relation-note')].map(x=>getComputedStyle(x).lineHeight),helpSize:[b(help).width,b(help).height],helpGap:parseFloat(getComputedStyle(slot).marginInlineStart),symbols:header.querySelectorAll('.profile-role-symbol').length,overflow:document.documentElement.scrollWidth-innerWidth}});
   expect(layout.height).toBeGreaterThanOrEqual(44);expect(layout.labelBottom).toBeLessThanOrEqual(layout.nameTop+1);expect(layout.axis).toBeLessThanOrEqual(1);expect(layout.noteAxis).toBeLessThanOrEqual(1);expect(layout.arrowGap).toBeCloseTo(4,0);expect(Math.abs(layout.arrowCenter-layout.nameCenter)).toBeLessThanOrEqual(2);expect(layout.meta).toEqual(['18px','18px','18px']);expect(layout.helpSize).toEqual([44,44]);expect(layout.helpGap).toBe(4);expect(layout.symbols).toBe(1);expect(layout.overflow).toBeLessThanOrEqual(2);
   for(const choice of ['all','recent']){
    await period.locator('[data-profile-period="'+choice+'"]').click();
    await expect(period.locator('[data-profile-period="'+choice+'"]')).toHaveAttribute('aria-pressed','true');
    const boxes=await period.locator('button').evaluateAll(nodes=>nodes.map(el=>{const b=el.getBoundingClientRect();return {width:b.width,top:b.top,height:b.height}}));
    expect(boxes).toHaveLength(2);expect(Math.abs(boxes[0].width-boxes[1].width)).toBeLessThanOrEqual(1);expect(Math.abs(boxes[0].top-boxes[1].top)).toBeLessThanOrEqual(1);expect(boxes.every(b=>b.height>=44)).toBe(true);
   }
   await period.locator('[data-profile-period="all"]').click();
   await header.screenshot({path:testInfo.outputPath('profile-farm-header-'+theme+'-'+lang+'.png'),animations:'disabled'});
   if(lang==='en')await period.screenshot({path:testInfo.outputPath('profile-period-equal-'+theme+'.png'),animations:'disabled'});
  }
 }
});

test('context suffixes are display metadata only when recorded names confirm it',async({page})=>{
 await page.goto('/?lang=en#players');
 const audit=await page.evaluate(()=>{
  const names=D.assessmentRegistry.assessments.filter(a=>/ \((historical|main|secondary|farm)\)$/.test(a.label)).map(a=>({id:a.id,label:a.label,display:assessmentDisplayName(a),raw:D.players.find(p=>p.id===a.profileId)?.events.map(r=>r.displayName)}));
  const fixture={id:'fixture',label:'Literal (secondary)',role:'secondary',period:'historical',profileId:'fixture'};
  const literal=assessmentDisplayName(fixture,'',{players:[{id:'fixture',events:[{displayName:'Literal (secondary)'}]}]});
  return {names,literal};
 });
 expect(audit.names.length).toBeGreaterThanOrEqual(6);expect(audit.literal).toBe('Literal (secondary)');
 for(const a of audit.names){if(a.raw.includes(a.label)){expect(a.display).toBe(a.label);continue}if(a.display!==a.label)expect(a.raw).toContain(a.display);await page.goto('/?lang=en#player/'+encodeURIComponent(a.id));await expect(page.locator('.player-profile-header h1')).toHaveText(a.display)}
 await page.goto('/?lang=en#players');
 const ares=await page.evaluate(()=>D.assessmentRegistry.assessments.find(a=>a.profileId==='review-ares-secondary').id);
 await page.goto('/?lang=en#player/'+encodeURIComponent(ares));
 await expect(page.locator('.player-profile-header h1')).toHaveText('Aresツ');
 await expect(page.locator('.profile-assessment-context')).toContainText('Secondary character');
 await expect(page.locator('.profile-header-current-name a bdi')).toHaveText('świoniu');
});
 
test('mobile comparison sheet preserves focus, selection and explicit dismissal',async({page},testInfo)=>{
 test.skip(testInfo.project.use.viewport.width>680,'Mobile sheet only');
 await page.goto('/?lang=en#compare');
 const field=page.locator('#compare-a'),popup=field.locator('..').locator('.compare-search-popup'),backdrop=field.locator('..').locator('.compare-picker-backdrop');
 await field.click();await expect(field).toBeFocused();await expect(popup).toBeVisible();
 await field.fill('Ares');await expect(popup.locator('[role="option"]').first()).toBeVisible();
 await field.press('ArrowDown');await expect(field).toHaveAttribute('aria-activedescendant',/compare-a-option-/);
 await field.press('Escape');await expect(popup).toBeHidden();await expect(field).toBeFocused();
 await field.click();await popup.getByRole('button',{name:'Close',exact:true}).click();await expect(popup).toBeHidden();await expect(field).toBeFocused();
 await field.click();await backdrop.click({position:{x:4,y:4}});await expect(popup).toBeHidden();
 await field.click();await field.fill('Ares');await field.press('ArrowDown');await field.press('Enter');await expect(popup).toBeHidden();await expect(field).toHaveAttribute('data-compare-id',/.+/);
});


test('legal documents share F8 footer, responsive navigation and appearance',async({page},testInfo)=>{
 test.setTimeout(120000);
 const geometry=()=>page.evaluate(()=>{
  const footer=document.querySelector('.site-footer-inner'),brand=footer.querySelector('.site-footer-brand'),mark=brand.querySelector('.site-footer-mark'),links=[...footer.querySelectorAll('.site-footer-links a')],rect=el=>el.getBoundingClientRect(),s=getComputedStyle(footer);
  return {padding:[s.paddingTop,s.paddingBottom,s.paddingLeft,s.paddingRight],shield:[rect(mark).width,rect(mark).height],brandLeft:rect(brand).left,linkRight:rect(links[1]).right,stacked:rect(links[1]).top>=rect(links[0]).bottom-1,overflow:document.documentElement.scrollWidth-innerWidth,visible:links.every(a=>rect(a).width>=44&&rect(a).height>=(innerWidth<=680?24:44)-1)};
 });
 for(const theme of ['dark','light']){
  await page.emulateMedia({colorScheme:theme});
  for(const lang of ['en','de','es','fr','pl']){
   await page.goto('/?lang='+lang+'#dashboard');
   const baseline=await geometry();
   for(const route of ['legal.html','privacy.html']){
    await page.goto('/'+route+'?lang='+lang);
    await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
    await expect(page.locator('.site-footer-name')).toHaveText('Kingdom 3662');
    await expect(page.locator('.site-footer-community')).toBeVisible();
    await expect(page.locator('.site-footer-links a[aria-current="page"]')).toHaveAttribute('data-locale-link',route);
    await expect(page.locator('#appearanceControl summary')).toBeVisible();
    await expect(page.locator('#languageControl summary')).toBeVisible();
    await expect(page.locator('#mainNavigation a')).toHaveCount(5);
    const actual=await geometry();
    expect(actual.padding).toEqual(baseline.padding);expect(actual.shield).toEqual([36,36]);
    expect(Math.abs(actual.brandLeft-baseline.brandLeft)).toBeLessThanOrEqual(2);
    expect(actual.stacked).toBe(baseline.stacked);expect(actual.overflow).toBeLessThanOrEqual(2);expect(actual.visible).toBe(true);
    if(lang==='en'){
     await page.locator('#appearanceControl summary').click();
     await page.locator('#appearanceControl input[value="'+(theme==='dark'?'light':'dark')+'"]').check();
     await expect(page.locator('html')).toHaveAttribute('data-theme',theme==='dark'?'light':'dark');
     await page.locator('#appearanceControl input[value="system"]').check();
     await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
     await page.locator('#appearanceControl summary').click();
     if(testInfo.project.use.viewport.width<=900){
      await page.locator('#mobileMenuButton').click();await expect(page.locator('#mainNavigation')).toBeVisible();
      await page.locator('#mobileMenuButton').press('Escape');await expect(page.locator('#mainNavigation')).toBeHidden();
     }else await expect(page.locator('#mainNavigation')).toBeVisible();
     await page.locator('.site-footer').scrollIntoViewIfNeeded();
     await page.screenshot({path:'screenshots/'+testInfo.project.name+'/'+route.replace('.html','')+'-footer-'+theme+'.png'});
    }
   }
  }
 }
});


test('player directory scope toggle stretches evenly and stays single-row across locales',async({page},testInfo)=>{
 for(const lang of ['en','de','es','fr','pl']){
  await page.goto('/?lang='+lang+'#players');
  const scope=page.locator('.players-assessment-scope');
  await expect(scope).toBeVisible();
  const geometry=await scope.evaluate(el=>{
   const r=el.getBoundingClientRect(),card=el.closest('.table-card').getBoundingClientRect(),buttons=[...el.querySelectorAll('button')].map(b=>b.getBoundingClientRect());
   return {count:buttons.length,singleRow:buttons.every(b=>Math.abs(b.top-buttons[0].top)<=1&&Math.abs(b.bottom-buttons[0].bottom)<=1),fits:buttons.every(b=>b.left>=r.left&&b.right<=r.right+1),inset:r.left>=card.left+8&&r.right<=card.right-8,stretched:Math.abs(r.left-card.left-(card.right-r.right))<=2&&Math.abs(card.width-r.width-2*parseFloat(getComputedStyle(el).marginLeft))<=3,equal:buttons.every(b=>Math.abs(b.width-buttons[0].width)<=1),overflow:document.documentElement.scrollWidth-innerWidth};
  });
  for(const button of await scope.locator('button').all()){
   const labels=await button.evaluate(el=>{
    const first=el.querySelector('.scope-label-first'),rest=el.querySelector('.scope-label-rest'),a=first.getBoundingClientRect(),b=rest.getBoundingClientRect(),r=el.getBoundingClientRect();
    const rects=[first,rest].map(node=>{const range=document.createRange();range.selectNodeContents(node);return range.getBoundingClientRect()});const style=getComputedStyle(el),padding=innerWidth<=360?8:12;const textFits=rects.every(text=>text.left>=r.left+padding-1&&text.right<=r.right-padding+1);
    return {mobile:innerWidth<=680,first:first.textContent,rest:rest.textContent,full:el.textContent.trim(),firstDisplay:getComputedStyle(first).display,restDisplay:getComputedStyle(rest).display,below:b.top>=a.bottom-1,fits:textFits,paddingLeft:parseFloat(style.paddingLeft),paddingRight:parseFloat(style.paddingRight),expectedPadding:padding};
   });
   expect(labels.first).not.toMatch(/\s/);expect(labels.first+' '+labels.rest).toBe(labels.full);
   expect(labels.firstDisplay).toBe(labels.mobile?'block':'inline');expect(labels.restDisplay).toBe(labels.mobile?'block':'inline');
   if(labels.mobile){expect(labels.below).toBe(true);expect(labels.fits).toBe(true);expect(labels.paddingLeft).toBe(labels.expectedPadding);expect(labels.paddingRight).toBe(labels.expectedPadding);}
  }
  expect(geometry.count).toBe(3);expect(geometry.singleRow).toBe(true);expect(geometry.fits).toBe(true);expect(geometry.inset).toBe(true);expect(geometry.stretched).toBe(true);expect(geometry.equal).toBe(true);expect(geometry.overflow).toBeLessThanOrEqual(2);
  await scope.locator('[data-scope="all"]').click();await expect(scope.locator('[data-scope="all"]')).toHaveAttribute('aria-pressed','true');
 }
});


test('all sortable tables use canonical directional SVG indicators',async({page})=>{
 test.setTimeout(120000);
 await page.goto('/?lang=en#dashboard');
 const ids=await page.evaluate(()=>({event:D.events.at(-1).id,player:assessmentPublicId(D.players[0])}));
 const routes=[['dashboard','#dashboardTopTable','dashboard'],['events','.event-history table','events'],['event/'+encodeURIComponent(ids.event),'#eventPlayersTable','results'],['players','#playersTable','directory'],['player/'+encodeURIComponent(ids.player),'#playerEventsTable','profile'],['signals','.signal-matrix table',null]];
 for(const theme of ['dark','light']){
  await page.emulateMedia({colorScheme:theme});
  for(const [route,selector,listing] of routes){
   await page.goto('/?lang=en#'+route);
   if(listing)await enableFullMobileTable(page,listing);
   const table=page.locator(selector);
   await expect(table).toBeVisible();
   const headers=table.locator('th[aria-sort]');
   expect(await headers.count()).toBeGreaterThan(0);
   const canonical=await page.evaluate(()=>{const t=document.createElement('template');t.innerHTML=tableSortIcon();return t.content.firstElementChild.outerHTML});
   for(const header of await headers.all()){
    const icon=header.locator('svg.sort-icon');
    await expect(icon).toHaveCount(1);
    expect(await icon.evaluate(el=>el.outerHTML)).toBe(canonical);
    if(await header.isVisible()){
     await expect(icon).toHaveCSS('width','12px');await expect(icon).toHaveCSS('height','12px');
    }
    const state=await header.getAttribute('aria-sort');
    for(const [path,shown] of [['sort-up',state==='none'],['sort-down',state==='none'],['sort-single-up',state==='ascending'],['sort-single-down',state==='descending']]){
     await expect(icon.locator('.'+path)).toHaveCSS('display',shown?'inline':'none');
    }
   }
   const target=headers.filter({has:page.locator('button:visible')}).first();
   await target.locator('button').click();
   const first=await target.getAttribute('aria-sort');
   expect(['ascending','descending']).toContain(first);
   await expect(target.locator(first==='ascending'?'.sort-single-up':'.sort-single-down')).toHaveCSS('display','inline');
   await target.locator('button').click();
   const second=first==='ascending'?'descending':'ascending';
   await expect(target).toHaveAttribute('aria-sort',second);
   await expect(target.locator(second==='ascending'?'.sort-single-up':'.sort-single-down')).toHaveCSS('display','inline');
  }
 }
});
