import {createValidator,httpURL} from './lib/schema-assurance.mjs';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {load} from 'cheerio';
import {rows} from './lib/inventory.mjs';
const source='https://schema.org/version/latest/schemaorg-current-https.jsonld';
const response=await fetch(source,{signal:AbortSignal.timeout(60000)});
if(!response.ok)throw Error('Vocabulary HTTP '+response.status);
const raw=await response.text(), vocab=JSON.parse(raw);
const {check,issues,types,properties,exceptions}=createValidator(vocab);
const pages=[];
for(const r of rows){const $=load(fs.readFileSync('dist/'+r.route+'index.html','utf8'));const g=JSON.parse($('script[type="application/ld+json"]').text())['@graph'];check(g,r.route);const crumb=g.find(n=>n['@type']==='BreadcrumbList');const items=crumb?.itemListElement;const eligible=!!items&&items.length>=2&&items.every((x,i)=>x['@type']==='ListItem'&&x.position===i+1&&typeof x.name==='string'&&x.name.trim()&&httpURL(x.item));if(r.type!=='root'&&!eligible)issues.push({route:r.route,error:'breadcrumb required properties'});pages.push({route:r.route,role:r.type,breadcrumbRequiredProperties:eligible?'met':r.type==='root'?'not-applicable':'failed',siteName:'not-supported-for-project-subdirectory',externalValidator:'not-run'});}
fs.writeFileSync('schema-vocabulary.jsonld',raw);
fs.writeFileSync('schema-assurance.json',JSON.stringify({source,sha256:crypto.createHash('sha256').update(raw).digest('hex'),retrievedAt:new Date().toISOString(),commit:process.env.GITHUB_SHA,scope:'external vocabulary domain/range and documented breadcrumb requirements; not hosted validator or Google eligibility verdict',types,properties,exceptions,pages,issues},null,2));
if(issues.length)process.exitCode=1;
