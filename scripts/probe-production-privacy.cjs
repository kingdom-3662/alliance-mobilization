// Read-only synthetic browser audit against deployed Pages. No personal data,
// secrets, screenshots, traces, request bodies or URLs are written to logs.
const {chromium}=require('@playwright/test');
const assert=require('node:assert/strict');
const base='https://kingdom-3662.github.io/alliance-mobilization/';
const origin=new URL(base).origin;
(async()=>{
 const browser=await chromium.launch();
 try{
  const context=await browser.newContext({locale:'en-US',colorScheme:'light'});
  const page=await context.newPage();
  const external=new Set(),setCookieResponses=[];
  page.on('request',r=>{const url=new URL(r.url());if(['http:','https:'].includes(url.protocol)&&url.origin!==origin)external.add(url.origin);});
  page.on('response',r=>{if(r.headers()['set-cookie'])setCookieResponses.push(true);});
  const storage=()=>page.evaluate(()=>({local:Object.keys(localStorage).sort(),session:Object.keys(sessionStorage).sort(),cookie:Boolean(document.cookie)}));
  await page.goto(base+'?lang=en#players',{waitUntil:'networkidle'});
  await page.locator('#app h1').waitFor();
  assert.deepEqual(await storage(),{local:[],session:[],cookie:false},'Fresh browsing stores unexpected values');
  const appearance=page.locator('#appearanceControl');
  await appearance.locator('summary').click();
  await appearance.locator('input[name="appearance"][value="dark"]').check();
  assert.deepEqual((await storage()).local,[],'Temporary appearance persisted');
  await appearance.locator('[name="remember-appearance"]').check();
  assert.deepEqual((await storage()).local,['am-appearance-remembered']);
  await page.reload({waitUntil:'networkidle'});
  assert.equal(await page.locator('html').getAttribute('data-appearance'),'dark');
  await appearance.locator('summary').click();
  await appearance.locator('[name="remember-appearance"]').uncheck();
  assert.deepEqual((await storage()).local,[]);
  await appearance.locator('summary').click();
  const lang=page.locator('#languageControl');
  await lang.locator('summary').click();
  await lang.locator('input[name="site-language"][value="de"]').check();
  assert.deepEqual((await storage()).local,[]);
  if(!await lang.evaluate(el=>el.open))await lang.locator('summary').click();
  await lang.locator('[name="remember-language"]').check();
  assert.deepEqual((await storage()).local,['am-language']);
  await page.reload({waitUntil:'networkidle'});
  assert.equal(await page.locator('html').getAttribute('lang'),'de');
  await lang.locator('summary').click();
  await lang.locator('[name="remember-language"]').uncheck();
  assert.deepEqual(await storage(),{local:[],session:[],cookie:false});
  assert.equal((await context.cookies()).length,0,'Browser received cookies');
  assert.equal(external.size,0,'Unexpected third-party network origins');
  assert.equal(setCookieResponses.length,0,'Unexpected Set-Cookie response');
  console.log('PASS: deployed Pages fresh session, temporary preferences, explicit remembrance and withdrawal; no observed cookies or third-party requests in this scenario.');
 }finally{await browser.close()}
})().catch(()=>{console.error('FAIL: deployed privacy scenario did not satisfy the expected contract. Inspect locally without collecting personal data.');process.exitCode=1;});
