// The application entry document is the authoring source for the static shell.
// Generate legal shell markup at authoring time; legal content stays readable without JS.
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
function section(text,pattern){const matches=[...text.matchAll(new RegExp(pattern.source,'g'))];if(matches.length!==1)throw new Error('Expected exactly one shell section: '+pattern);return matches[0][0]}
const headerPattern=/  <header class="topbar">[\s\S]*?<\/header>/;
const footerPattern=/  <footer class="site-footer">[\s\S]*?<\/footer>/;
const appearancePattern=/  <script>\s*\(\(\) => \{\s*const key = 'am-appearance-remembered'[\s\S]*?<\/script>/;
const backPattern=/<svg class="detail-back-icon"[^>]*>[\s\S]*?<\/svg>/;
const index=read('index.html'),shared=read('shared-ui.js');
const header=section(index,headerPattern),footer=section(index,footerPattern),appearance=section(index,appearancePattern);
const arrow=shared.match(/arrowLeft:'([^']+)'/);
if(!arrow)throw new Error('Shared Back arrow not found');
const back='<svg class="detail-back-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+arrow[1]+'</svg>';
function expected(file,html){
 const legalHeader=header.replace(/    <div class="search-wrap">[\s\S]*?    <\/div>\n    <details/,'    <details')
  .replace(/href="#([^"]+)"/g,'href="index.html#$1" data-locale-link="index.html#$1"')
  .replace('class="nav-btn active"','class="nav-btn"').replace(' aria-current="page"','')
  .replace('aria-label="Last of 300 Spartan – Dashboard"','aria-label="Last of 300 Spartan – Dashboard" data-ui-label="Last of 300 Spartan – Dashboard"');
 if(legalHeader.includes('id="globalSearch"'))throw new Error('Unexpected search markup in legal header');
 for(const pattern of [headerPattern,footerPattern,appearancePattern,backPattern])section(html,pattern);
 return html.replace(headerPattern,()=>legalHeader)
  .replace(footerPattern,()=>footer.replace('data-locale-link="'+file+'"','data-locale-link="'+file+'" aria-current="page"'))
  .replace(appearancePattern,()=>appearance).replace(backPattern,()=>back);
}
function syncShell(write=false){
 for(const file of ['legal.html','privacy.html']){
  const actual=read(file),next=expected(file,actual);
  if(actual!==next){if(write)fs.writeFileSync(path.join(root,file),next);else throw new Error(file+' shell drift: run node tests/shared-shell.cjs --write');}
 }
}
module.exports={syncShell};
if(require.main===module)syncShell(process.argv.includes('--write'));
