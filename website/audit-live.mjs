import {indexableSupportingPages} from './lib/presentation.mjs';
import fs from 'node:fs';
import {observe,reconcile} from './lib/live-observation.mjs';
const release=process.env.RELEASE_EVIDENCE?JSON.parse(fs.readFileSync(process.env.RELEASE_EVIDENCE,'utf8')):null;
const releaseSha=process.env.DEPLOYED_RELEASE_SHA||null;
if(release&&!releaseSha)throw Error('Release evidence requires deployed revision provenance');
const observedAt=new Date().toISOString();
const read=async address=>{const {body,...evidence}=await observe(address);return {body,evidence}};
import {load} from 'cheerio';
import {rows,origin,url} from './lib/inventory.mjs';
const results=[];
for(let i=0;i<rows.length;i+=5)await Promise.all(rows.slice(i,i+5).map(async r=>{
 const canonical=origin+url(r);
 try{const {body,evidence}=await read(canonical);if(evidence.error){results.push({id:r.id,url:canonical,...evidence});return}const $=load(body.toString('utf8'));const canonicals=$('link').filter((i,e)=>($(e).attr('rel')||'').toLowerCase().split(/\s+/).includes('canonical'));const directives=$('meta[name]').toArray().map(e=>({name:($(e).attr('name')||'').toLowerCase().trim(),content:$(e).attr('content')||''})).filter(x=>/^(robots|googlebot(?:-news)?|bingbot|gptbot|oai-searchbot|claudebot|claude-searchbot|perplexitybot)$/.test(x.name));results.push({id:r.id,source:r.f,url:canonical,...evidence,canonicalCount:canonicals.length,canonicalInHead:canonicals.first().parents('head').length===1,directives,canonical:$('link[rel=canonical]').attr('href'),title:$('title').text(),h1:$('h1').length,description:$('meta[name=description]').attr('content')??null,robots:$('meta[name=robots]').attr('content')??null,links:$('main a[href]').length,mathCss:$('link[href$="katex.min.css"]').length});}catch(e){results.push({id:r.id,url:canonical,error:String(e)});}
}));
let sitemap={};try{
 const site=origin+url(rows[0]),ns='http://www.sitemaps.org/schemas/sitemap/0.9';
 async function readXml(address){const {body,evidence}=await read(address);if(evidence.error||evidence.status!==200||evidence.hops.length!==1)throw Error('XML delivery '+address+' '+(evidence.error||evidence.status));if(!/^(application|text)\/xml(?:;|$)/i.test(evidence.headers['content-type']||''))throw Error('XML media type');const xml=body.toString('utf8'),$=load(xml,{xmlMode:true});const root=$.root().children().first();if(root.attr('xmlns')!==ns)throw Error('Namespace mismatch');return {root:root[0].name,locs:root.children().map((i,e)=>$(e).children('loc').text()).get(),mediaType:evidence.headers['content-type'],...evidence};}
 const index=await readXml(site+'sitemap.xml'),partitions={},locs=[];
 if(index.root==='urlset')locs.push(...index.locs);
 else if(index.root==='sitemapindex'){for(const address of index.locs){if(index.locs.length>100||!address.startsWith(site)||!/^sitemap-[a-z0-9-]+\.xml$/.test(address.slice(site.length))||Object.hasOwn(partitions,address))throw Error('Invalid child');const child=await readXml(address);if(child.root!=='urlset')throw Error('Invalid child root');partitions[address]={count:child.locs.length,mediaType:child.mediaType,sha256:child.sha256,reconciliation:reconcile(child,release?.partitions?.[address.slice(site.length)]?.sha256)};locs.push(...child.locs);}}
 else throw Error('Invalid root');
 sitemap={status:200,sha256:index.sha256,reconciliation:reconcile(index,release?.indexSha256),root:index.root,mediaType:index.mediaType,count:locs.length,duplicates:locs.length-new Set(locs).size,partitions,missing:[...rows.map(r=>origin+url(r)),...indexableSupportingPages(origin).map(p=>p.canonical)].filter(u=>!locs.includes(u)),extra:locs.filter(u=>!rows.some(r=>origin+url(r)===u)&&!indexableSupportingPages(origin).some(p=>p.canonical===u))};
}catch(e){sitemap={error:String(e)}}
const discrepancies=results.filter(r=>r.error||r.status!==200||r.finalUrl!==r.url||r.canonical!==r.url||r.h1!==1||!r.title||r.canonicalCount!==1||!r.canonicalInHead||r.hops?.length!==1||!/^text\/html(?:;|$)/i.test(r.headers?.['content-type']||'')||r.directives?.length||r.headers?.['x-robots-tag']||r.headers?.link?.toLowerCase().includes('canonical'));
let robots={};try{const {evidence}=await read(origin+'/robots.txt');robots=evidence;}catch(e){robots={error:String(e)};}
fs.mkdirSync('evidence',{recursive:true});fs.writeFileSync('evidence/live-baseline.json',JSON.stringify({version:2,observedAt,completedAt:new Date().toISOString(),releaseSha,comparisonScope:release?'supplied-deployed-sitemap-evidence':'candidate-inventory-only',results:results.sort((a,b)=>a.id.localeCompare(b.id)),sitemap,robots,discrepancies},null,2));
console.log(JSON.stringify({pages:results.length,discrepancies:discrepancies.length,sitemap,robots}));
// Observational baseline: report delivery discrepancies for review, not as candidate build failures.
