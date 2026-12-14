import {isDeepStrictEqual} from 'node:util';
export function normalize(value){
 if(Array.isArray(value))return value.map(normalize);
 if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,normalize(value[k])]));
 return value;
}
export function documentContract($,r,rows,origin,base){
 const issues=[],canonical=origin+base+'/'+r.route,home=origin+base+'/',add=x=>issues.push(x);
 const links=$('link').filter((i,e)=>($(e).attr('rel')||'').toLowerCase().split(/\s+/).includes('canonical'));
 if(links.length!==1||!links.first().parents('head').length||links.attr('href')!==canonical)add('canonical-contract');
 const directives=$('meta[name]').toArray().map(e=>({name:($(e).attr('name')||'').trim().toLowerCase(),content:($(e).attr('content')||'').trim().toLowerCase()})).filter(x=>/^(robots|googlebot(?:-news|-image|-video)?|bingbot|msnbot|oai-searchbot|gptbot|claudebot|claude-searchbot|perplexitybot)$/.test(x.name));
 // Current knowledge policy is unrestricted: explicit directives require reviewed policy changes.
 if(directives.length)add('knowledge-directive-contract');
 const description=$('head meta[name=description]').attr('content');
 if($('meta[name=description]').length>1||$('meta[name=description]').length!==$('head meta[name=description]').length)add('description-contract');
 if($('main').length!==1||$('h1').text()!==(r.h1??r.title)||$('main h1').length!==1)add('document-identity');
 const blocks=$('script').filter((i,e)=>($(e).attr('type')||'').trim().toLowerCase()==='application/ld+json');
 let graph=null;
 try{
 if(blocks.length!==1||!blocks.first().parents('head').length)throw Error('block');
 graph=JSON.parse(blocks.text());
 const page={'@type':r.type==='topic'?'WebPage':'CollectionPage','@id':canonical+'#page',url:canonical,name:r.h1??r.title,inLanguage:'en',isPartOf:{'@id':home+'#website'}};
 if(description!==undefined)page.description=description;
 const expected=[{'@type':'WebSite','@id':home+'#website',url:home,name:'SEO-Playbook',inLanguage:'en'},page];
 const nav=$('nav[aria-label=Breadcrumb]');
 if(r.type!=='root'){
 const chain=[rows.find(t=>t.type==='root'),...(r.type==='topic'?[rows.find(t=>t.type==='domain'&&t.route===r.parent)]:[]),r];
 const items=chain.map((t,i)=>({'@type':'ListItem',position:i+1,name:t.type==='root'?'SEO-Playbook':t.title,item:origin+base+'/'+t.route}));
 expected.push({'@type':'BreadcrumbList',itemListElement:items});
 const visible=nav.find('li').toArray().map(e=>({name:$(e).text().trim(),item:$(e).find('a').length?new URL($(e).find('a').attr('href'),canonical).href:canonical}));
 if(nav.length!==1||nav.find('[aria-current=page]').length!==1||!isDeepStrictEqual(visible,items.map(({name,item})=>({name,item}))))add('breadcrumb-contract');
 }else if(nav.length)add('breadcrumb-contract');
 if(!isDeepStrictEqual(normalize(graph),normalize({'@context':'https://schema.org','@graph':expected})))add('schema-contract');
 }catch{add('schema-json-contract')}
 return {issues,graph:normalize(graph),directives,description:description??null};
}
export function utilityContract($){
 const meta=$('meta[name]').filter((i,e)=>($(e).attr('name')||'').trim().toLowerCase()==='robots');
 return meta.length===1&&meta.first().parents('head').length===1&&meta.attr('content')?.trim().toLowerCase()==='noindex'&&!$('link').filter((i,e)=>($(e).attr('rel')||'').toLowerCase().split(/\s+/).includes('canonical')).length&&!$('script').filter((i,e)=>($(e).attr('type')||'').trim().toLowerCase()==='application/ld+json').length;
}
export function graphEvidence(rows,urls,edges,depth,occurrences){
 const inbound=new Map(rows.map(r=>[r.id,0])),pairs=[];
 for(const [src,targets] of edges)for(const dest of targets)if(src!==dest){const a=urls.get(src).id,b=urls.get(dest).id;pairs.push([a,b]);inbound.set(b,inbound.get(b)+1);}
 pairs.sort((a,b)=>a[0].localeCompare(b[0])||a[1].localeCompare(b[1]));
 return {version:1,scope:'generated-knowledge-links',occurrences,uniqueNonSelfEdges:pairs.length,edges:pairs,nodes:[...urls].map(([url,r])=>({id:r.id,route:r.route,depth:depth.get(url)??null,inbound:inbound.get(r.id)})).sort((a,b)=>a.id.localeCompare(b.id))};
}
