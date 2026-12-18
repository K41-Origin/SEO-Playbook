import {prepare,rank,snippet} from './search-engine.mjs';
const form=document.querySelector('#search'),input=document.querySelector('#query'),status=document.querySelector('#status'),results=document.querySelector('#results');let index;
const profile=new URLSearchParams(location.search).has('qa-profile');
const mark=(name,start)=>{if(profile)performance.measure('search:'+name,{start,end:performance.now()})};
async function loadIndex(){
 // Lossless compressed transport, preserving the full existing search semantics.
 if(typeof DecompressionStream==='function')try{const response=await fetch(new URL('../assets/search-index.bin',location.href));if(!response.ok||!response.body)throw Error('Compressed index unavailable');return await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).text()}catch{/* Compatible fallback. */}
 const response=await fetch(new URL('../assets/search-index.json',location.href));if(!response.ok)throw Error('Search unavailable');return response.text();
}
const filter=document.querySelector('#arc-filter'),more=document.querySelector('#search-more');let matches=[],shown=0,activeQuery='',request=0,pending;
function renderMore(){for(const {r} of matches.slice(shown,shown+20)){const li=document.createElement('li'),a=document.createElement('a'),context=document.createElement('small'),p=document.createElement('p');context.textContent=r.label;a.href=r.url;a.textContent=r.title;p.textContent=snippet(r,activeQuery);li.append(context,a,p);results.append(li)}shown=Math.min(shown+20,matches.length);more.hidden=shown>=matches.length;status.textContent=matches.length?matches.length+' results; showing '+shown+'.':'No matching results. Try a broader term or another Arc.'}
async function run(){const seq=++request,query=input.value.trim();results.replaceChildren();more.hidden=true;shown=0;if(!query){status.textContent='Enter a concept or Chapter number.';return}if(profile)for(const m of performance.getEntriesByType('measure'))if(m.name.startsWith('search:'))performance.clearMeasures(m.name);const total=performance.now();status.textContent='Searching…';try{if(!index){let t=performance.now();pending??=loadIndex();const raw=await pending;if(seq!==request)return;mark('fetch-body',t);t=performance.now();index=prepare(JSON.parse(raw));mark('parse',t)}if(seq!==request)return;let t=performance.now();matches=rank(index,query,filter.value);mark('score-filter',t);mark('sort',performance.now());activeQuery=query;t=performance.now();renderMore();mark('dom-render',t);mark('submit-to-dom',total);document.dispatchEvent(new CustomEvent('knowledge-search-complete',{detail:{result_count:matches.length}}))}catch{if(seq===request){pending=null;status.textContent='Search unavailable. Browse the homepage instead.'}}}
form.addEventListener('submit',e=>{e.preventDefault();run()});filter.addEventListener('change',()=>{if(input.value.trim())run()});more.addEventListener('click',renderMore);
function readQueryHash(){if(location.hash.startsWith('#q=')){try{input.value=decodeURIComponent(location.hash.slice(3)).slice(0,300);history.replaceState(null,'',location.pathname+location.search);if(input.value.trim())form.requestSubmit()}catch{}}
}
window.addEventListener('hashchange',readQueryHash);
readQueryHash();
