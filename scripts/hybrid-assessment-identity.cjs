// Pure assessment identity contract. Not loaded by the production website yet.
'use strict';
const hybridIdentity=(()=>{
 const roles=new Set(['main','farm','secondary','unqualified']);
 const operations=new Set(['individual','joint','unqualified']);
 const periods=new Set(['current','historical','unqualified']);
 const own=(o,k)=>Object.hasOwn(o,k);
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const exact=(o,keys)=>obj(o)&&Object.keys(o).length===keys.length&&keys.every(k=>own(o,k));
 const str=x=>typeof x==='string'&&x.trim().length>0;
 const stable=x=>typeof x==='string'&&/^assessment-[a-f0-9]{32}$/.test(x);
 const character=x=>typeof x==='string'&&/^character-[a-f0-9]{32}$/.test(x);
 const unique=xs=>new Set(xs).size===xs.length;
 const requireThat=(ok,message)=>{if(!ok)throw new Error(message)};
 // Deliberately separate names (display/search) from stable IDs and exact legacy routes.
 // No fuzzy name inference or automatic history retirement is permitted here.
 function buildIndex(registry){
  requireThat(exact(registry,['schemaVersion','assessments','legacyRoutes'])&&registry.schemaVersion===1&&Array.isArray(registry.assessments)&&obj(registry.legacyRoutes),'Invalid assessment registry');
  const byId=new Map(),byCharacter=new Map(),routes=new Map();
  for(const a of registry.assessments){
   requireThat(exact(a,['id','label','role','operation','period','characterKeys','profileId'])&&stable(a.id)&&!byId.has(a.id)&&str(a.label)&&roles.has(a.role)&&operations.has(a.operation)&&periods.has(a.period)&&Array.isArray(a.characterKeys)&&a.characterKeys.every(character)&&unique(a.characterKeys)&&(a.profileId===null||str(a.profileId)),'Invalid or duplicate assessment');
   // Unqualified legacy identities may lack physical keys; do not fabricate one.
   requireThat(a.characterKeys.length>0||(a.role==='unqualified'&&a.operation==='unqualified'),'Missing qualified character reference');
   // A continuous individual main assessment may span different physical characters.
   requireThat(a.characterKeys.length<=1||(a.role==='main'&&a.operation==='individual'),'Multiple characters in a non-main assessment');
   const entry=Object.freeze({...a,characterKeys:Object.freeze([...a.characterKeys])});
   byId.set(a.id,entry);
   for(const key of a.characterKeys){
    if(!byCharacter.has(key))byCharacter.set(key,[]);
    byCharacter.get(key).push(entry);
   }
  }
  const linked=[...byId.values()].filter(a=>a.profileId!==null).map(a=>a.profileId);
  requireThat(unique(linked),'Multiple assessments for one analytical profile');
  for(const [key,targets] of Object.entries(registry.legacyRoutes)){
   requireThat(str(key)&&!byId.has(key)&&Array.isArray(targets)&&targets.length>0&&unique(targets)&&targets.every(id=>byId.has(id)),'Invalid legacy route');
   routes.set(key,Object.freeze([...targets]));
  }
  const sort=(a,b)=>Number(b.period==='current')-Number(a.period==='current')||a.label.localeCompare(b.label)||a.id.localeCompare(b.id);
  const resolve=key=>{
   if(byId.has(key))return {status:'resolved',assessment:byId.get(key)};
   const candidates=(routes.get(key)||[]).map(id=>byId.get(id)).sort(sort);
   return candidates.length===1?{status:'resolved',assessment:candidates[0]}:candidates.length?{status:'ambiguous',candidates}:{status:'missing'};
  };
  return Object.freeze({
   resolve,
   forCharacter:key=>(byCharacter.get(key)||[]).slice().sort(sort),
   list:scope=>{
    requireThat(['current','historical','all'].includes(scope),'Invalid assessment scope');
    // Keep unqualified statuses discoverable in the default view, without claiming current ownership.
    return [...byId.values()].filter(a=>scope==='all'||(scope==='current'?a.period!=='historical':a.period==='historical')).sort(sort);
   }
  });
 }
 // Exact population parity. Empty-result assessments may be registered for navigation
 // without adding a scored profile or a ranking entry.
 function validatePopulation(registry,players){
  const index=buildIndex(registry);
  requireThat(Array.isArray(players)&&players.every(p=>obj(p)&&str(p.id))&&unique(players.map(p=>p.id)),'Invalid analytical population');
  const ids=new Set(players.map(p=>p.id)),linked=index.list('all').filter(a=>a.profileId!==null).map(a=>a.profileId);
  requireThat(linked.length===ids.size&&linked.every(id=>ids.has(id)),'Assessment/analytical population mismatch');
  return index;
 }
 return Object.freeze({buildIndex,validatePopulation});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=hybridIdentity;
