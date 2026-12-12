import fs from 'node:fs';
import {plan,verify,digest} from './lib/sitemap.mjs';
import {loadMetadata} from './lib/metadata.mjs';
import {rows,base,origin,esc,url,link,put,sourceDigest} from './lib/inventory.mjs';
import {renderContent} from './lib/content.mjs';
import {page} from './lib/template.mjs';
import {search} from './lib/features.mjs';
const records=[], provenance=JSON.parse(fs.readFileSync('sitemap-lastmod.json','utf8')), fingerprints=new Map();
const before=sourceDigest(), {metadata}=loadMetadata(rows);
fs.rmSync('dist',{recursive:true,force:true});
for(const r of rows){
 const $=await renderContent(r);
 const description=metadata[r.id].description;
 records.push({title:r.title,url:url(r),text:$.text()});
 const html=page(r,$,description,metadata[r.id]?.title);
 const fingerprint=digest(JSON.stringify([$.html(),description,metadata[r.id]?.title,r.title,origin+url(r)]));
 fingerprints.set(r.id,fingerprint);
 put(r.route+'index.html',html);
}
search(records);
put('assets/search.js',fs.readFileSync('assets/search.js'));
put('assets/site.css',fs.readFileSync('assets/site.css'));
fs.cpSync('node_modules/katex/dist/fonts','dist/assets/katex/fonts',{recursive:true,filter:p=>!p.endsWith('.ttf')&&!p.endsWith('.woff')});
put('assets/katex/katex.min.css',fs.readFileSync('node_modules/katex/dist/katex.min.css'));

put('404.html','<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Page not found</title></head><body><main><h1>Page not found</h1>'+link(rows[0])+'</main></body></html>');
put('.nojekyll','');
if(!base)put('robots.txt','User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n');
const inventory=rows.map(({f,route,parent,title,type,id})=>({f,route,parent,title,type,id,descriptionRequired:true,documentTitle:metadata[id]?.title||title+' | SEO-Playbook',canonical:origin+base+'/'+route,language:'en',indexable:true,sitemap:true,output:route+'index.html',fingerprint:fingerprints.get(id),...(provenance[id]?.fingerprint===fingerprints.get(id)&&provenance[id]?.evidence&&provenance[id]?.date?{lastmod:provenance[id].date}:{})}));
const docs=plan(inventory,origin+base+'/');for(const [name,xml] of docs)put(name,xml);
fs.writeFileSync('sitemap-evidence.json',JSON.stringify(verify(docs,inventory,origin+base+'/'),null,2));
fs.writeFileSync('inventory.json',JSON.stringify(inventory,null,2));
const after=sourceDigest();if(before!==after)throw Error('Source mutation');
fs.writeFileSync('source-evidence.json',JSON.stringify({before,after,resources:rows.length,metadataPending:[]},null,2));

console.log('Generated',rows.length,'knowledge pages with required descriptions');
