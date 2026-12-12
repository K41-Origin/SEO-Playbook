export function httpURL(value){try{return typeof value==='string'&&['http:','https:'].includes(new URL(value).protocol)&&!!new URL(value).hostname}catch{return false}}
const id=x=>typeof x==='string'?x:x?.['@id'];
const list=x=>x==null?[]:Array.isArray(x)?x:[x];
const term=x=>id(x)?.replace(/^https?:\/\/schema.org\//,'schema:');
export function createValidator(vocab){
const map=new Map(vocab['@graph'].map(n=>[term(n['@id']),n]));
function isa(a,b,seen=new Set()){if(a===b)return true;if(seen.has(a))return false;seen.add(a);return list(map.get(a)?.['rdfs:subClassOf']).some(x=>isa(term(x),b,seen))}
const issues=[],types={},properties={},exceptions=[];
const check=(graph,route)=>{const nodes=new Map(graph.filter(n=>n['@id']).map(n=>[n['@id'],n]));
function visit(n){const t='schema:'+n['@type'];types[t]=(types[t]||0)+1;if(!list(map.get(t)?.['@type']).includes('rdfs:Class'))issues.push({route,type:t,error:'unknown type'});
for(const [k,v] of Object.entries(n)){if(k.startsWith('@'))continue;const p=map.get('schema:'+k);properties[k]=(properties[k]||0)+1;if(!list(p?.['@type']).includes('rdf:Property')){issues.push({route,k,error:'unknown property'});continue}
const domainOK=list(p['schema:domainIncludes']).some(d=>isa(t,term(d)));
if(!domainOK)issues.push({route,t,k,error:'domain mismatch'});
for(const value of list(v)){const actual=typeof value==='string'?( httpURL(value)?['schema:URL','schema:Text']:['schema:Text']):Number.isInteger(value)?['schema:Integer']:value?.['@type']?['schema:'+value['@type']]:value?.['@id']&&nodes.has(value['@id'])?['schema:'+nodes.get(value['@id'])['@type']]:[];
const ranges=list(p['schema:rangeIncludes']).map(term);
const compatible=ranges.some(d=>actual.some(a=>isa(a,d)));
if(!compatible){
 if(domainOK&&t==='schema:ListItem'&&k==='item'&&ranges.includes('schema:Thing')&&httpURL(value))exceptions.push({route,property:k,value,reason:'Google documented breadcrumb URL representation'});
 else issues.push({route,t,k,error:'range mismatch',actual});
}
if(value?.['@type'])visit(value);
}}}graph.forEach(visit);
};

return {check,issues,types,properties,exceptions};
}
