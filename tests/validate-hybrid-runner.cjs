'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {outside,execute}=require('../scripts/run-hybrid-reconciliation.cjs');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'hybrid-runner-'));
try{
 const repository=path.join(temp,'repo'),priv=path.join(temp,'private');
 fs.mkdirSync(repository);fs.mkdirSync(priv);
 const file=n=>path.join(priv,n);
 fs.writeFileSync(file('source'),'not a deployed dataset');
 fs.writeFileSync(file('manifest'),'{}');fs.writeFileSync(file('crosswalk'),'{}');fs.writeFileSync(file('ledger'),'{}');
 fs.writeFileSync(path.join(repository,'analytics.js'),'');
 const args={source:file('source'),manifest:file('manifest'),crosswalk:file('crosswalk'),ledger:file('ledger'),output:file('report')};
 assert.equal(outside(file('source'),repository),file('source'));
 assert.throws(()=>outside(path.join(repository,'report'),repository),/outside repository/);
 fs.symlinkSync(repository,file('repo-link'));
 assert.throws(()=>outside(path.join(file('repo-link'),'report'),repository),/outside repository/);
 fs.symlinkSync(file('source'),file('alias'));
 assert.throws(()=>outside(file('alias'),repository),/symlinks/);
 assert.throws(()=>execute(args,repository),/Expected generated deployed data/);
 assert.equal(fs.existsSync(args.output),false);
 assert.throws(()=>execute({...args,output:args.ledger},repository),/distinct/);
 fs.writeFileSync(args.output,'preserve');
 assert.throws(()=>execute(args,repository),/already exists/);
 assert.equal(fs.readFileSync(args.output,'utf8'),'preserve');
}finally{fs.rmSync(temp,{recursive:true,force:true});}
console.log('Private hybrid runner: path isolation and failure safety checks passed.');
