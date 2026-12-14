export function assignIdentity(rows,config){
 const {overrides,retired,navigationLabels={}}=config;
 if(!overrides||typeof overrides!=='object'||Array.isArray(overrides)||!Array.isArray(retired))throw Error('Invalid identity configuration');
 if(!navigationLabels||typeof navigationLabels!=='object'||Array.isArray(navigationLabels)||Object.values(navigationLabels).some(v=>typeof v!=='string'||!v.trim()))throw Error('Invalid navigation labels');
 const sources=new Set(rows.map(r=>r.f)), used=new Set(), dead=new Set(retired);
 const valid=id=>typeof id==='string'&&/^(root|domain:\d{2}|topic:\d{2}\.\d+)$/.test(id);
 if(dead.size!==retired.length||retired.some(id=>!valid(id)||id==='root'))throw Error('Invalid retired identity');
 for(const f of Object.keys(overrides))if(!sources.has(f))throw Error('Unknown identity override source: '+f);
 for(const r of rows){
  const [d,n]=r.f.split('/'),domain=d.match(/^(\d{2})-/)?.[1],topic=n?.match(/^(\d{2}\.\d+)-/)?.[1];
  const seed=r.type==='root'?'root':r.type==='domain'?'domain:'+domain:topic?.startsWith(domain+'.')?'topic:'+topic:null;
  const id=Object.hasOwn(overrides,r.f)?overrides[r.f]:seed;
  if(!valid(id)||(r.type==='root'?id!=='root':!id.startsWith(r.type+':'))||used.has(id)||dead.has(id))throw Error('Invalid, duplicate or retired identity: '+r.f);
  r.id=id;used.add(id);
  if(Object.hasOwn(navigationLabels,id)){if(id==='root'||!r.title?.trim())throw Error('Invalid navigation label target: '+id);r.h1=r.title;r.title=navigationLabels[id];}
 }
 for(const id of Object.keys(navigationLabels))if(!used.has(id))throw Error('Unknown navigation label target: '+id);
 return rows;
}
export function checkIdentityRegression(previous,current,previousRetired,currentRetired){
 const dead=new Set(currentRetired),now=new Map(current.map(r=>[r.f,r.id])),ids=new Set(current.map(r=>r.id));
 for(const id of previousRetired)if(!dead.has(id))throw Error('Retirement removed: '+id);
 for(const r of previous){if(now.has(r.f)&&now.get(r.f)!==r.id)throw Error('Existing source identity changed: '+r.f);if(!ids.has(r.id)&&!dead.has(r.id))throw Error('Missing identity without retirement: '+r.id);}
}

// Fail closed until an explicit migration contract is implemented and reviewed.
export function checkRouteRegression(previous,current){
 const now=new Map(current.map(r=>[r.id,r.route]));
 for(const r of [...previous,...current])if(typeof r.route!=='string')throw Error('Missing route evidence: '+r.id);
 for(const r of previous)if(!now.has(r.id)||now.get(r.id)!==r.route)throw Error('Route migration or retirement requires reviewed contract: '+r.id);
}
