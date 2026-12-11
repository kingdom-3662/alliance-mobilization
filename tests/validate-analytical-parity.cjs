// Exercise the parity gate itself without depending on the alliance workbook.
'use strict';
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {parseDigests,compareDigests,runParity}=require('./check-analytical-parity.cjs');
const name='ANALYTICAL_FIXTURE_DIGEST',required=[name],a='a'.repeat(64),b='b'.repeat(64);
const parse=s=>parseDigests(s,required);
assert.doesNotThrow(()=>compareDigests(parse(name+' '+a),parse(name+' '+a)));
assert.throws(()=>compareDigests(parse(name+' '+a),parse(name+' '+b)),/Same-input analytical regression/);
assert.throws(()=>parse(''),/Missing analytical digest/);
assert.throws(()=>parse(name+' malformed'),/Malformed analytical digest/);
assert.throws(()=>parse(name+' '+a+'\n'+name+' '+a),/Duplicate analytical digest/);
assert.throws(()=>compareDigests(parse(name+' '+a),parse(name+' '+a+'\nANALYTICAL_EXTRA_DIGEST '+a)),/digest sets differ/);
const root=fs.mkdtempSync(path.join(os.tmpdir(),'alliance-parity-fixture-'));
try{
 const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
 const write=(file,value)=>fs.writeFileSync(path.join(root,file),value);
 git('init','--quiet');
 git('config','user.name','Parity fixture');
 git('config','user.email','parity-fixture@example.invalid');
 fs.mkdirSync(path.join(root,'tests'));
 write('data.js','module.exports=[1,2,3];');
 write('analytics.js','module.exports=values=>values.reduce((sum,v)=>sum+v,0);');
 write('tests/validate-analytics.cjs',`const data=require('../data.js'),calculate=require('../analytics.js');
 const result=calculate(data);
 const digest=require('node:crypto').createHash('sha256').update(JSON.stringify(result)).digest('hex');
 console.log('${name} '+digest);`);
 git('add','.');
 git('commit','--quiet','-m','Base fixture');
 const base=git('rev-parse','HEAD');
 assert.deepEqual(runParity(root,base,required),required);
 // A data-only update is evaluated with identical new data on both implementations.
 write('data.js','module.exports=[4,5,6];');
 assert.deepEqual(runParity(root,base,required),required);
 // Changing the proposed validator cannot mask an analytical change.
 write('tests/validate-analytics.cjs','console.log("ignored candidate validator");');
 write('analytics.js','module.exports=values=>values.reduce((sum,v)=>sum+v,0)+1;');
 assert.throws(()=>runParity(root,base,required),/Same-input analytical regression/);
 assert.throws(()=>runParity(root,'HEAD',required),/full base commit SHA/);
}finally{fs.rmSync(root,{recursive:true,force:true});}
console.log('Analytical parity gate self-test passed');
