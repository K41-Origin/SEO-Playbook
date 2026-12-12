import fs from 'node:fs';
import {load} from 'cheerio';
import {rows,origin,url} from './lib/inventory.mjs';
const results=[];
for(let i=0;i<rows.length;i+=5)await Promise.all(rows.slice(i,i+5).map(async r=>{
 const canonical=origin+url(r);
 try{const response=await fetch(canonical,{signal:AbortSignal.timeout(20000)});const $=load(await response.text());results.push({id:r.id,source:r.f,url:canonical,status:response.status,finalUrl:response.url,canonical:$('link[rel=canonical]').attr('href'),title:$('title').text(),h1:$('h1').length,description:$('meta[name=description]').attr('content')??null,robots:$('meta[name=robots]').attr('content')??null,links:$('main a[href]').length,mathCss:$('link[href$="katex.min.css"]').length});}catch(e){results.push({id:r.id,url:canonical,error:String(e)});}
}));
let sitemap={};try{const response=await fetch(origin+url(rows[0])+'sitemap.xml',{signal:AbortSignal.timeout(20000)});const xml=await response.text();const locs=[...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);sitemap={status:response.status,count:locs.length,missing:rows.map(r=>origin+url(r)).filter(u=>!locs.includes(u)),extra:locs.filter(u=>!rows.some(r=>origin+url(r)===u))};}catch(e){sitemap={error:String(e)}}
const discrepancies=results.filter(r=>r.error||r.status!==200||r.finalUrl!==r.url||r.canonical!==r.url||r.h1!==1||!r.title||r.robots?.includes('noindex'));
fs.mkdirSync('evidence',{recursive:true});fs.writeFileSync('evidence/live-baseline.json',JSON.stringify({observedAt:new Date().toISOString(),results:results.sort((a,b)=>a.id.localeCompare(b.id)),sitemap,discrepancies},null,2));
console.log(JSON.stringify({pages:results.length,discrepancies:discrepancies.length,sitemap}));
// Observational baseline: report delivery discrepancies for review, not as candidate build failures.
