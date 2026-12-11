// Compare the target branch's analytical contract against both implementations
// using the exact same regenerated data. No historical workbook digest is pinned.
'use strict';
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const required=['CORE','RECENT','ATTENTION','DIRECTORY','EVENT_COMPARE','PLAYER_COMPARE','DASHBOARD'].map(k=>'ANALYTICAL_'+k+'_DIGEST');
function parseDigests(output,requiredNames=required){
 const result=new Map();
 for(const line of output.split(/\r?\n/)){
  if(!/^ANALYTICAL_.*_DIGEST(?:\s|$)/.test(line))continue;
  const match=line.match(/^(ANALYTICAL_[A-Z_]+_DIGEST) ([a-f0-9]{64})$/);
  assert.ok(match,'Malformed analytical digest: '+line);
  assert.ok(!result.has(match[1]),'Duplicate analytical digest: '+match[1]);
  result.set(match[1],match[2]);
 }
 for(const name of requiredNames)assert.ok(result.has(name),'Missing analytical digest: '+name);
 assert.ok(result.size>0,'No analytical digests produced');
 return result;
}
function compareDigests(base,candidate){
 assert.deepEqual([...candidate.keys()].sort(),[...base.keys()].sort(),'Analytical digest sets differ');
 for(const [name,expected] of base)assert.equal(candidate.get(name),expected,'Same-input analytical regression: '+name);
}
function runParity(root,baseSha,requiredNames=required){
 assert.match(baseSha,/^[a-f0-9]{40}$/i,'Expected a full base commit SHA');
 const gitFile=file=>execFileSync('git',['show',baseSha+':'+file],{cwd:root,maxBuffer:32*1024*1024});
 const data=fs.readFileSync(path.join(root,'data.js'));
 const validator=gitFile('tests/validate-analytics.cjs');
 const implementations=[gitFile('analytics.js'),fs.readFileSync(path.join(root,'analytics.js'))];
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'alliance-analytical-parity-'));
 try{
  const outputs=implementations.map((source,i)=>{
   const dir=path.join(temp,i===0?'base':'candidate');
   fs.mkdirSync(path.join(dir,'tests'),{recursive:true});
   fs.writeFileSync(path.join(dir,'data.js'),data);
   fs.writeFileSync(path.join(dir,'analytics.js'),source);
   fs.writeFileSync(path.join(dir,'tests','validate-analytics.cjs'),validator);
   return execFileSync(process.execPath,['tests/validate-analytics.cjs'],{cwd:dir,encoding:'utf8',timeout:120000,maxBuffer:16*1024*1024});
  });
  const base=parseDigests(outputs[0],requiredNames),candidate=parseDigests(outputs[1],requiredNames);
  compareDigests(base,candidate);
  return [...base.keys()];
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
}
if(require.main===module){
 const names=runParity(process.cwd(),process.argv[2]||'');
 console.log('Same-input analytical parity passed: '+names.join(', '));
}
module.exports={parseDigests,compareDigests,runParity};
