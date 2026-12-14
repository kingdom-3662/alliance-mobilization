// Execute a qualified crosswalk locally, never in the deployment workflow.
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {reconcile}=require('./reconcile-hybrid-assessments.cjs');
const root=fs.realpathSync(path.join(__dirname,'..'));
const requireThat=(ok,message)=>{if(!ok)throw Error(message);};
function outside(file,repository=root){
 const absolute=path.resolve(file),parent=fs.realpathSync(path.dirname(absolute)),resolved=path.join(parent,path.basename(absolute));
 const rel=path.relative(fs.realpathSync(repository),resolved);
 requireThat(rel&&(rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel)),'Private files must be outside repository');
 if(fs.existsSync(absolute))requireThat(!fs.lstatSync(absolute).isSymbolicLink()&&fs.statSync(absolute).isFile(),'Private paths must be regular files, not symlinks');
 return resolved;
}
function execute({source,manifest,crosswalk,ledger,output},repository=root){
 const files=[source,manifest,crosswalk,ledger,output].map(f=>outside(f,repository));
 requireThat(new Set(files).size===files.length,'Private input and output paths must be distinct');
 requireThat(!fs.existsSync(files[4]),'Output already exists; choose a fresh path');
 const raw=fs.readFileSync(files[0],'utf8'),match=/^window\.ALLIANCE_DATA\s*=\s*([\s\S]*);\s*$/.exec(raw);
 requireThat(match,'Expected generated deployed data.js');
 const read=i=>JSON.parse(fs.readFileSync(files[i],'utf8'));
 const analytics=fs.readFileSync(path.join(repository,'analytics.js'),'utf8');
 const sourceFingerprint=crypto.createHash('sha256').update(raw).digest('hex');
 const report=reconcile({data:JSON.parse(match[1]),hybridManifest:read(1),analytics,sourceFingerprint,crosswalk:read(2),ledger:read(3)});
 requireThat(report.publicationApproved===false&&report.scoringApproved===false,'Unexpected approval flags');
 // The ledger and its registry are in one private artifact: persist this ledger
 // before subsequent runs. Do not copy the report into the site or repository.
 fs.writeFileSync(files[4],JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});
 return {profiles:report.allocation.registry.assessments.length,eventLinks:report.eventLinks.length,publicationApproved:false,scoringApproved:false};
}
if(require.main===module){
 try{
  requireThat(process.argv.length===7,'Usage: node scripts/run-hybrid-reconciliation.cjs /private/deployed-data.js /private/hybrid-manifest.json /private/crosswalk.json /private/ledger.json /private/new-report.json');
  const [source,manifest,crosswalk,ledger,output]=process.argv.slice(2);
  const summary=execute({source,manifest,crosswalk,ledger,output});
  console.log(JSON.stringify(summary));
 }catch{
  // Errors may contain private names or paths; do not emit them to shared logs.
  console.error('Private reconciliation failed. No approved release was generated. Inspect inputs locally.');
  process.exitCode=1;
 }
}
module.exports={execute,outside};
