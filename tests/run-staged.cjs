const { spawnSync } = require('node:child_process');
const assert = require('node:assert/strict');

const cli = require.resolve('@playwright/test/cli');
const smoke = 'appearance: system default|all current routes render without runtime errors|responsive visual foundations';
const targeted = {
  appearance: 'accessible search, keyboard navigation|premium polish:|accessibility baseline: WCAG|light appearance: route reflow',
  layout: 'shared analytical components|Dashboard section navigation|final QA: extended viewport|mobile priority listings',
  charts: 'analytical clarity:|Compare workspace:|Compare events:|Optional third',
  navigation: 'clean primary navigation|shared in-page navigation|accessible search, keyboard navigation|Comparison picker:',
  data: 'event results search|shared performance summary|consolidated Events|analytical clarity:',
  branding: 'audit follow-up: descriptive headings|Share metadata:|Comparison share links:',
};
const changed = (process.env.VALIDATION_CHANGED_FILES || '').split('\n').filter(Boolean);
const categories = new Set();
for (const file of changed) {
  if (/styles\.css|appearance|semantic-colors|compatibility\.spec/.test(file)) categories.add('appearance');
  if (/styles\.css|dashboard\.js|website\.spec/.test(file)) categories.add('layout');
  if (/compare\.js|styles\.css/.test(file)) categories.add('charts');
  if (/app\.js|index\.html/.test(file)) categories.add('navigation');
  if (/build\.py|data\.js|\.xlsx$/.test(file)) categories.add('data');
  if (/^icons\/|manifest|generate_share/.test(file)) categories.add('branding');
}
const pattern = [smoke, ...Array.from(categories, key => targeted[key])].join('|');
const excluded = '@performance';
const projects=['desktop','tablet','mobile','firefox-desktop','webkit-mobile'];
const project=process.env.VALIDATION_PROJECT;
if(project&&!projects.includes(project))throw new Error('Unknown validation project: '+project);
const args=['test',...(project?['--project='+project]:[])];
function run(label, extra, env = {}) {
  console.log('\n=== ' + label + ' ===');
  const start = Date.now();
  const result = spawnSync(process.execPath,[cli,...args,...extra],{stdio:'inherit',env:{...process.env,...env}});
  console.log(label + ' elapsed seconds: ' + ((Date.now()-start)/1000).toFixed(1));
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
}
// Verify the two sets are a disjoint and complete partition before running tests.
// --list --reporter=json gives stable test/project identity and avoids title counts alone.
function list(extra) {
  const result = spawnSync(process.execPath,[cli,...args,...extra,'--list','--reporter=json'],{encoding:'utf8',maxBuffer:20*1024*1024});
  if (result.status !== 0) throw new Error(result.stderr || result.stdout);
  const report = JSON.parse(result.stdout);
  const ids = [];
  function walk(suites) {
    for(const suite of suites || []) {
      for(const spec of suite.specs || []) for(const test of spec.tests || []) ids.push(JSON.stringify([spec.file,spec.line,spec.title,test.projectName]));
      walk(suite.suites);
    }
  }
  walk(report.suites);
  return ids.sort();
}
const all=list(['--grep-invert',excluded]), first=list(['--grep-invert',excluded,'--grep',pattern]), remaining=list(['--grep-invert',excluded+'|'+pattern]);
assert.ok(all.length && first.length, 'Validation selection and smoke stage must contain tests');
assert.deepEqual([...first,...remaining].sort(),all,'Stages must cover every non-performance test exactly once');
assert.equal(new Set([...first,...remaining]).size,all.length,'No duplicate test/project identity');
if(process.env.VALIDATION_VERIFY_MATRIX==='1'){
  if(project)throw new Error('Matrix verification must run without a project filter');
  const shards=projects.flatMap(p=>list(['--project='+p,'--grep-invert',excluded]));
  assert.deepEqual(shards.sort(),all,'Matrix must cover every non-performance test exactly once');
  assert.equal(new Set(shards).size,all.length,'Duplicate matrix test/project identity');
  console.log('Verified '+all.length+' non-performance test identities across '+projects.length+' projects');
  process.exit(0);
}
console.log('Categories: '+([...categories].join(', ') || 'baseline')+'; preflight '+first.length+'; remaining '+remaining.length+'; total '+all.length);
run('Targeted browser preflight',['--grep-invert',excluded,'--grep',pattern,'--max-failures=1','--output=preflight-test-results'],{PLAYWRIGHT_HTML_OUTPUT_DIR:'preflight-playwright-report'});
if(remaining.length)run('Remaining full browser regression',['--grep-invert',excluded+'|'+pattern]);
