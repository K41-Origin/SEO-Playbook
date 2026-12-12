import fs from 'node:fs';
import {load} from 'cheerio';
import {rows,origin,url} from './lib/inventory.mjs';
const results=[];
for(let i=0;i<rows.length;i+=5)await Promise.all(rows.slice(i,i+5).map(async r=>{
 const canonical=origin+url(r);
 try{const response=await fetch(canonical,{signal:AbortSignal.timeout(20000)});const $=load(await response.text());results.push({id:r.id,source:r.f,url:canonical,status:response.status,finalUrl:response.url,canonical:$('link[rel=canonical]').attr('href'),title:$('title').text(),h1:$('h1').length,description:$('meta[name=description]').attr('content')??null,robots:$('meta[name=robots]').attr('content')??null,links:$('main a[href]').length,mathCss:$('link[href$="katex.min.css"]').length});}catch(e){results.push({id:r.id,url:canonical,error:String(e)});}
}));
let sitemap={};try{
 const site=origin+url(rows[0]),ns='http://www.sitemaps.org/schemas/sitemap/0.9';
 async function read(address){const response=await fetch(address,{signal:AbortSignal.timeout(20000),redirect:'error'});if(response.status!==200)throw Error('HTTP '+response.status);const xml=await response.text(),$=load(xml,{xmlMode:true});const root=$.root().children().first();if(root.attr('xmlns')!==ns)throw Error('Namespace mismatch');return {root:root[0].name,locs:root.children().map((i,e)=>$(e).children('loc').text()).get(),mediaType:response.headers.get('content-type')};}
 const index=await read(site+'sitemap.xml'),partitions={},locs=[];
 if(index.root==='urlset')locs.push(...index.locs);
 else if(index.root==='sitemapindex'){for(const address of index.locs){if(!address.startsWith(site+'sitemap-')||!address.endsWith('.xml')||Object.hasOwn(partitions,address))throw Error('Invalid child');const child=await read(address);if(child.root!=='urlset')throw Error('Invalid child root');partitions[address]={count:child.locs.length,mediaType:child.mediaType};locs.push(...child.locs);}}
 else throw Error('Invalid root');
 sitemap={status:200,root:index.root,mediaType:index.mediaType,count:locs.length,duplicates:locs.length-new Set(locs).size,partitions,missing:rows.map(r=>origin+url(r)).filter(u=>!locs.includes(u)),extra:locs.filter(u=>!rows.some(r=>origin+url(r)===u))};
}catch(e){sitemap={error:String(e)}}
const discrepancies=results.filter(r=>r.error||r.status!==200||r.finalUrl!==r.url||r.canonical!==r.url||r.h1!==1||!r.title||r.robots?.includes('noindex'));
let robots={};try{const response=await fetch(origin+'/robots.txt',{signal:AbortSignal.timeout(20000),redirect:'follow'});robots={status:response.status,finalUrl:response.url,mediaType:response.headers.get('content-type'),body:(await response.text()).slice(0,500000)};}catch(e){robots={error:String(e)};}
fs.mkdirSync('evidence',{recursive:true});fs.writeFileSync('evidence/live-baseline.json',JSON.stringify({observedAt:new Date().toISOString(),results:results.sort((a,b)=>a.id.localeCompare(b.id)),sitemap,robots,discrepancies},null,2));
console.log(JSON.stringify({pages:results.length,discrepancies:discrepancies.length,sitemap,robots}));
// Observational baseline: report delivery discrepancies for review, not as candidate build failures.
