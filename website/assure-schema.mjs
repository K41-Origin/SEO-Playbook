import fs from 'node:fs';
import crypto from 'node:crypto';
import {load} from 'cheerio';
import {rows} from './lib/inventory.mjs';
const source='https://schema.org/version/latest/schemaorg-current-https.jsonld';
const response=await fetch(source,{signal:AbortSignal.timeout(60000)});
if(!response.ok)throw Error('Vocabulary HTTP '+response.status);
const raw=await response.text(), vocab=JSON.parse(raw);
const id=x=>typeof x==='string'?x:x?.['@id'];
const list=x=>x==null?[]:Array.isArray(x)?x:[x];
const term=x=>id(x)?.replace(/^https?:\/\/schema.org\//,'schema:');
const map=new Map(vocab['@graph'].map(n=>[term(n['@id']),n]));
function isa(a,b,seen=new Set()){if(a===b)return true;if(seen.has(a))return false;seen.add(a);return list(map.get(a)?.['rdfs:subClassOf']).some(x=>isa(term(x),b,seen))}
const issues=[],pages=[],types={},properties={};
const check=(graph,route)=>{const nodes=new Map(graph.filter(n=>n['@id']).map(n=>[n['@id'],n]));
function visit(n){const t='schema:'+n['@type'];types[t]=(types[t]||0)+1;if(!map.has(t))issues.push({route,type:t,error:'unknown type'});
for(const [k,v] of Object.entries(n)){if(k.startsWith('@'))continue;const p=map.get('schema:'+k);properties[k]=(properties[k]||0)+1;if(!p){issues.push({route,k,error:'unknown property'});continue}
if(!list(p['schema:domainIncludes']).some(d=>isa(t,term(d))))issues.push({route,t,k,error:'domain mismatch'});
for(const value of list(v)){const actual=typeof value==='string'?( /^https?:\/\//.test(value)?['schema:URL','schema:Text']:['schema:Text']):Number.isInteger(value)?['schema:Integer']:value?.['@type']?['schema:'+value['@type']]:value?.['@id']&&nodes.has(value['@id'])?['schema:'+nodes.get(value['@id'])['@type']]:[];
if(!list(p['schema:rangeIncludes']).some(d=>actual.some(a=>isa(a,term(d)))))issues.push({route,t,k,error:'range mismatch',actual});
if(value?.['@type'])visit(value);
}}}graph.forEach(visit);
};
for(const r of rows){const $=load(fs.readFileSync('dist/'+r.route+'index.html','utf8'));const g=JSON.parse($('script[type="application/ld+json"]').text())['@graph'];check(g,r.route);const crumb=g.find(n=>n['@type']==='BreadcrumbList');const items=crumb?.itemListElement;const eligible=!!items&&items.length>=2&&items.every((x,i)=>x['@type']==='ListItem'&&x.position===i+1&&typeof x.name==='string'&&x.name.trim()&&/^https?:\/\//.test(x.item));if(r.type!=='root'&&!eligible)issues.push({route:r.route,error:'breadcrumb required properties'});pages.push({route:r.route,role:r.type,breadcrumbRequiredProperties:eligible?'met':r.type==='root'?'not-applicable':'failed',siteName:'not-supported-for-project-subdirectory',externalValidator:'not-run'});}
fs.writeFileSync('schema-vocabulary.jsonld',raw);
fs.writeFileSync('schema-assurance.json',JSON.stringify({source,sha256:crypto.createHash('sha256').update(raw).digest('hex'),retrievedAt:new Date().toISOString(),commit:process.env.GITHUB_SHA,scope:'external vocabulary domain/range and documented breadcrumb requirements; not hosted validator or Google eligibility verdict',types,properties,pages,issues},null,2));
if(issues.length)process.exitCode=1;
