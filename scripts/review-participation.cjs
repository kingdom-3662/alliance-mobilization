// Run locally with a complete PRIVATE event-by-profile review JSON.
// Usage: node scripts/review-participation.cjs /private/review.json /private/new-report.json
// No writes to the checkout; no publishing, and no production data changes.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const {isDeepStrictEqual}=require('node:util');
function review(data,reviewSource,analytics){
 const context=vm.createContext({data,reviewSource});
 vm.runInContext(analytics,context);
 return vm.runInContext(`(()=>{
  if(!reviewSource||reviewSource.schemaVersion!==1||!reviewSource.profiles)throw Error('Missing private review matrix');
  const candidate={...data,eventMembership:{schemaVersion:1,publicationApproved:true,scoringApproved:true,profiles:reviewSource.profiles}};
  if(!approvedParticipationPolicy(candidate))throw Error('Review must cover every profile and event');
  const baseline={...data};delete baseline.eventMembership;
  const old=buildHistoricalProfiles(baseline).profiles,next=buildHistoricalProfiles(candidate).profiles;
  const recentEvents=data.events.slice(-3);
  const recentOld=buildRecentProfiles(baseline,recentEvents,old),recentNext=buildRecentProfiles(candidate,recentEvents,next);
  const metric=p=>p?{participation:p.raw.participation,played:p.played,assessed:p.window,reliability:p.reliabilityScore,contribution:p.contributionScore,overall:p.dnaScore,classification:classifyPerformance(p,p.count>=profileMinimumEvents)}:null;
  const recentMetric=r=>r?{...metric(r.profile),classification:r.category}:null;
  const conflicts=[],profiles=data.players.map(p=>{
   const id=String(p.id),a=old.get(id),b=next.get(id),assessment=assessParticipation(p,candidate);
   for(const item of assessment.items)if(item.played&&['confirmed_outside','likely_outside','before_joining','after_leaving','outside_ownership'].includes(item.detail))conflicts.push({profileId:id,eventId:item.event.id,status:item.detail});
   for(const axis of ['reliability','completion','points','efficiency','attainment']){
    if(a.raw[axis]!==b.raw[axis])throw Error('Unexpected non-participation metric change');
   }
   return {profileId:id,currentName:p.currentName,allTime:{before:metric(a),after:metric(b)},recent:{before:recentMetric(recentOld.get(id)),after:recentMetric(recentNext.get(id))},events:assessment.items.map(x=>({eventId:x.event.id,status:x.status,evidenceStatus:x.detail,assessed:x.assessed,played:x.played}))};
  });
  const signals=d=>buildPerformanceSignals(d).entries.map(x=>({profileId:x.player.id,missing:x.missing,assessed:x.assessed,participation:x.metrics.participation}));
  return {purpose:'private_scoring_impact_review_only',publicationApproved:false,scoringApproved:false,profileCount:profiles.length,eventCount:data.events.length,conflicts,profiles,signals:{before:signals(baseline),after:signals(candidate)}};
 })()`,context);
}
function outside(file,rootPath){
 const absolute=path.resolve(file),parent=fs.realpathSync(path.dirname(absolute)),resolved=path.join(parent,path.basename(absolute));
 const rel=path.relative(rootPath,resolved);
 if(!rel||(!rel.startsWith('..'+path.sep)&&rel!=='..'&&!path.isAbsolute(rel)))throw Error('Private review paths must be outside repository');
 if(fs.existsSync(absolute)&&fs.lstatSync(absolute).isSymbolicLink())throw Error('Symlink review paths not allowed');
 return resolved;
}
if(require.main===module){
 if(process.argv.length!==4)throw Error('Provide private input and new output paths');
 const input=outside(process.argv[2],fs.realpathSync(root)),output=outside(process.argv[3],fs.realpathSync(root));
 const raw=fs.readFileSync(path.join(root,'data.js'),'utf8'),ctx={window:{}};
 vm.runInNewContext(raw,ctx,{timeout:10000});
 const data=ctx.window.ALLIANCE_DATA,source=JSON.parse(fs.readFileSync(input,'utf8'));
 const report=review(data,source,fs.readFileSync(path.join(root,'analytics.js'),'utf8'));
 fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('Private report generated for '+report.profileCount+' profiles and '+report.eventCount+' events; '+report.conflicts.length+' conflicts. No production changes.');
}
module.exports={review};
