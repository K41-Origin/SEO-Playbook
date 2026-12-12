import fs from 'node:fs';
import {loadMetadata} from './lib/metadata.mjs';
import {rows,base,origin,esc,url,link,put,sourceDigest} from './lib/inventory.mjs';
import {renderContent} from './lib/content.mjs';
import {page} from './lib/template.mjs';
import {search} from './lib/features.mjs';
const records=[];
const before=sourceDigest(), {metadata,exceptions}=loadMetadata(rows), pending=[];
fs.rmSync('dist',{recursive:true,force:true});
for(const r of rows){
 const $=await renderContent(r);
 const approved=metadata[r.id]?.description;
 if(!approved)pending.push(r.id);
 const description=approved||undefined;
 records.push({title:r.title,url:url(r),text:$.text()});
 put(r.route+'index.html',page(r,$,description,metadata[r.id]?.title));
}
search(records);
put('assets/search.js',fs.readFileSync('assets/search.js'));
put('assets/site.css',fs.readFileSync('assets/site.css'));
fs.cpSync('node_modules/katex/dist/fonts','dist/assets/katex/fonts',{recursive:true,filter:p=>!p.endsWith('.ttf')&&!p.endsWith('.woff')});
put('assets/katex/katex.min.css',fs.readFileSync('node_modules/katex/dist/katex.min.css'));
put('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+rows.map(r=>'<url><loc>'+esc(origin+url(r))+'</loc></url>').join('')+'</urlset>');
put('404.html','<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Page not found</title></head><body><main><h1>Page not found</h1>'+link(rows[0])+'</main></body></html>');
put('.nojekyll','');
if(!base)put('robots.txt','User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n');
fs.writeFileSync('inventory.json',JSON.stringify(rows.map(({f,route,parent,title,type,id})=>({f,route,parent,title,type,id,descriptionRequired:!exceptions.has(id),documentTitle:metadata[id]?.title||title+' | SEO-Playbook',canonical:origin+base+'/'+route,language:'en',indexable:true,sitemap:true,output:route+'index.html'})),null,2));
const after=sourceDigest();if(before!==after)throw Error('Source mutation');
fs.writeFileSync('source-evidence.json',JSON.stringify({before,after,resources:rows.length,metadataPending:pending},null,2));

console.log('Generated',rows.length,'knowledge pages; metadata pending',pending.length);
