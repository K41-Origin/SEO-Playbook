import fs from 'node:fs';
import {plan,verify} from './lib/sitemap.mjs';
import {assess,history,metadataHistory,fingerprint as semanticFingerprint} from './lib/provenance.mjs';
import {loadMetadata} from './lib/metadata.mjs';
import {rows,root,base,origin,esc,url,link,put,sourceDigest} from './lib/inventory.mjs';
import {renderContent} from './lib/content.mjs';
import {page} from './lib/template.mjs';
import {groupTopics,topics,utilityBody} from './lib/presentation.mjs';
import {search} from './lib/features.mjs';
import {renderSocialCards} from './lib/social-card-renderer.mjs';
const referenceDomains=new Set();
const production=process.env.O4_PRODUCTION==='1';
if(production&&(process.env.O4_PROVIDER_TEST==='1'||origin!=='https://k41x0.github.io'||base!=='/SEO-Playbook'))throw Error('Invalid production measurement build');
const testId=process.env.O4_TEST_CONTAINER_ID||'';
if(process.env.O4_PROVIDER_TEST==='1'&&(!/^GTM-[A-Z0-9]+$/.test(testId)||testId==='GTM-WGLH96J6'||process.env.O4_CANDIDATE!=='1'))throw Error('Provider test requires an isolated authorized GTM test container and reviewed test destination');
const records=[], provenance=JSON.parse(fs.readFileSync('sitemap-lastmod.json','utf8')), fingerprints=new Map();
const before=sourceDigest(), {metadata}=loadMetadata(rows);
fs.rmSync('dist',{recursive:true,force:true});
const groups=new Map();
for(const r of rows.filter(r=>r.type==='domain'))groups.set(r.id,groupTopics(await renderContent(r),topics(r)));
for(const r of rows){
 const $=await renderContent(r);
 for(const a of $('a[href]').toArray()){try{const u=new URL($(a).attr('href'),origin+url(r));if(['http:','https:'].includes(u.protocol)&&u.origin!==origin)referenceDomains.add(u.hostname)}catch{}}
 const description=metadata[r.id].description;
 records.push({title:r.title,url:url(r),text:$.text()});
 const html=page(r,$,description,metadata[r.id]?.title,groups);
 const fingerprint=semanticFingerprint(r.body,metadata[r.id]?.title||r.title,description);
 fingerprints.set(r.id,fingerprint);
 put(r.route+'index.html',html);
}
const policySource=fs.readFileSync(root+'/EDITORIAL-POLICY.md','utf8');
const policyTitle='Editorial Policy';
if(!policySource.startsWith('# '+policyTitle+'\n'))throw Error('Editorial policy source identity mismatch');
const policyContent=await renderContent({f:'EDITORIAL-POLICY.md',body:policySource,type:'utility',route:'editorial-policy/'});
put('editorial-policy/index.html','<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Editorial Policy | SEO-Playbook</title><meta name="description" content="Read the evidence, research, and documentation principles behind k41 SEO Playbook."><link rel="stylesheet" href="'+base+'/assets/site.css"></head><body class="page-utility">'+utilityBody('<h1>'+esc(policyTitle)+'</h1><div class="knowledge-content">'+policyContent.html()+'</div>')+'</body></html>');
await renderSocialCards(rows,metadata,origin,base,put);
search(records);
if((production||process.env.O4_CANDIDATE==='1')&&origin==='https://k41x0.github.io'&&base==='/SEO-Playbook'){
 put('assets/measurement-config.json',JSON.stringify({inventory:rows.map(({route,type})=>({route,type})),referenceDomains:[...referenceDomains].sort()}));
 for(const name of ['measurement-contract','measurement-browser'])put('assets/'+name+'.mjs',fs.readFileSync('lib/'+name+'.mjs'));
 put('assets/measurement-entry.mjs',fs.readFileSync('assets/measurement-entry.mjs'));
 for(const route of [...rows.map(r=>r.route),'search/']){const file='dist/'+route+'index.html';fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace('</body>','<script type="module" '+(production?'data-measurement-production="1" data-measurement-provider="GTM-WGLH96J6" ':process.env.O4_PROVIDER_TEST==='1'?'data-measurement-provider="'+testId+'" ':'')+'src="'+base+'/assets/measurement-entry.mjs"></script></body>'))}
}
put('assets/search.js',fs.readFileSync('assets/search.js'));
put('assets/presentation.js',fs.readFileSync('assets/presentation.js'));
put('assets/site.css',fs.readFileSync('assets/site.css'));
fs.cpSync('node_modules/katex/dist/fonts','dist/assets/katex/fonts',{recursive:true,filter:p=>!p.endsWith('.ttf')&&!p.endsWith('.woff')});
put('assets/katex/katex.min.css',fs.readFileSync('node_modules/katex/dist/katex.min.css'));

put('404.html','<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Page not found</title><link rel="stylesheet" href="'+base+'/assets/site.css"></head><body class="page-utility">'+utilityBody('<h1>Page not found</h1>'+link(rows[0]))+'</body></html>');
put('.nojekyll','');
if(!base)put('robots.txt','User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n');
const metadataChanges=metadataHistory(rows);
const assessments=assess(rows.map(r=>({...r,fingerprint:fingerprints.get(r.id)})),provenance,history,metadataChanges).map(a=>({...a,metadataHistory:metadataChanges.get(a.id)}));
const byId=new Map(assessments.map(a=>[a.id,a]));
fs.writeFileSync('sitemap-provenance-evidence.json',JSON.stringify(assessments,null,2));
const inventory=rows.map(({f,route,parent,title,type,id})=>({f,route,parent,title,type,id,descriptionRequired:true,documentTitle:metadata[id]?.title||title+' | SEO-Playbook',canonical:origin+base+'/'+route,language:'en',indexable:true,sitemap:true,output:route+'index.html',fingerprint:fingerprints.get(id),...(byId.get(id).status==='certified'?{lastmod:byId.get(id).lastmod}:{})}));
const docs=plan(inventory,origin+base+'/');for(const [name,xml] of docs)put(name,xml);
fs.writeFileSync('sitemap-evidence.json',JSON.stringify(verify(docs,inventory,origin+base+'/'),null,2));
fs.writeFileSync('inventory.json',JSON.stringify(inventory,null,2));
const after=sourceDigest();if(before!==after||fs.readFileSync(root+'/EDITORIAL-POLICY.md','utf8')!==policySource)throw Error('Source mutation');
fs.writeFileSync('source-evidence.json',JSON.stringify({before,after,resources:rows.length,metadataPending:[]},null,2));

console.log('Generated',rows.length,'knowledge pages with required descriptions');
