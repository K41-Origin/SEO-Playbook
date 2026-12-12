import fs from 'node:fs';
export function validateMetadata(rows,metadata){
 const ids=new Set(rows.map(r=>r.id));
 if(!metadata||typeof metadata!=='object'||Array.isArray(metadata))throw Error('Invalid metadata configuration');
 for(const [id,value] of Object.entries(metadata)){
  if(!ids.has(id)||!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid metadata identity: '+id);
  for(const [key,v] of Object.entries(value))if(!['title','description'].includes(key)||typeof v!=='string'||!v.trim())throw Error('Invalid metadata field: '+id+' '+key);
 }
 for(const id of ids)if(!metadata[id]?.description)throw Error('Required description missing: '+id);
 return {metadata};
}
export function loadMetadata(rows){return validateMetadata(rows,JSON.parse(fs.readFileSync('metadata.json','utf8')));}
