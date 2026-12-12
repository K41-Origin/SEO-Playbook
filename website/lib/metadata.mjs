import fs from 'node:fs';
export function validateMetadata(rows,metadata,list){
 const ids=new Set(rows.map(r=>r.id));
 if(!metadata||typeof metadata!=='object'||Array.isArray(metadata)||!Array.isArray(list))throw Error('Invalid metadata configuration');
 const exceptions=new Set(list);
 if(exceptions.size!==list.length||list.some(id=>!ids.has(id)))throw Error('Invalid exception identity');
 for(const [id,value] of Object.entries(metadata)){
  if(!ids.has(id)||!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid metadata identity: '+id);
  for(const [key,v] of Object.entries(value))if(!['title','description'].includes(key)||typeof v!=='string'||!v.trim())throw Error('Invalid metadata field: '+id+' '+key);
 }
 for(const id of ids){
  const description=metadata[id]?.description;
  if(!description&&!exceptions.has(id))throw Error('Required description missing: '+id);
  if(description&&exceptions.has(id))throw Error('Remove resolved exception: '+id);
 }
 return {metadata,exceptions};
}
export function loadMetadata(rows){return validateMetadata(rows,JSON.parse(fs.readFileSync('metadata.json','utf8')),JSON.parse(fs.readFileSync('description-exceptions.json','utf8')));}
export function checkExceptionRegression(current,previous){const allowed=new Set(previous);if(current.some(id=>!allowed.has(id)))throw Error('Description exception reintroduced or added');}
