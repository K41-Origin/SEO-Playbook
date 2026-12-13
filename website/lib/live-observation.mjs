import {createHash} from 'node:crypto';
export const sha256=b=>createHash('sha256').update(b).digest('hex');
const redirects=new Set([301,302,303,307,308]);
export async function observe(address,{fetcher=fetch,timeout=20000,maxHops=5,maxBytes=52428800,allowedRedirectOrigins=[]}={}){
 const start=performance.now(),hops=[],seen=new Set(),initial=new URL(address),signal=AbortSignal.timeout(timeout);
 let current=initial,stage='request';
 try{
 for(;;){
 if(seen.has(current.href)){stage='redirect';throw Error('redirect-loop');}
 seen.add(current.href);
 const response=await fetcher(current.href,{redirect:'manual',signal});
 const headers=Object.fromEntries(['content-type','content-encoding','cache-control','etag','last-modified','link','x-robots-tag','retry-after'].map(k=>[k,response.headers.get(k)]));
 const hop={url:current.href,status:response.status,headers};hops.push(hop);
 if(redirects.has(response.status)){
 const location=response.headers.get('location');await response.body?.cancel();
 stage='redirect';if(!location)throw Error('missing-location');
 const next=new URL(location,current);if((next.origin!==initial.origin&&!allowedRedirectOrigins.includes(next.origin))||next.username||next.password||next.search||next.hash)throw Error('redirect-outside-policy');
 hop.location=next.href;if(hops.length>maxHops)throw Error('redirect-limit');current=next;stage='request';continue;
 }
 stage='body';const chunks=[];let size=0;
 if(response.body){const reader=response.body.getReader();try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>maxBytes){await reader.cancel();throw Error('body-limit')}chunks.push(Buffer.from(value));}}finally{reader.releaseLock()}}
 const body=Buffer.concat(chunks);
 return {status:response.status,finalUrl:current.href,headers,hops,bytes:size,sha256:sha256(body),elapsedMs:Math.round(performance.now()-start),body};
 }
 }catch(e){const code=e.cause?.code||e.code||null;return {hops,elapsedMs:Math.round(performance.now()-start),error:signal.aborted?'timeout':stage==='redirect'?e.message:stage==='body'?'body-error':code==='ENOTFOUND'||code==='EAI_AGAIN'?'dns':code?.includes('CERT')?'tls':'transport',code};}
}
export function reconcile(observed,expected){
 if(observed.error)return 'unavailable';
 if(!expected)return 'not_compared';
 return observed.status===200&&observed.hops.length===1&&observed.sha256===expected?'match':'mismatch';
}
