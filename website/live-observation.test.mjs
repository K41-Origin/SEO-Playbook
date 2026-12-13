import test from 'node:test';
import assert from 'node:assert/strict';
import {observe,reconcile,sha256} from './lib/live-observation.mjs';
const url='https://example.invalid/';
test('direct delivery and hash',async()=>{const r=await observe(url,{fetcher:async()=>new Response('hello',{headers:{'content-type':'text/html'}})});assert.equal(r.sha256,sha256('hello'));assert.equal(reconcile(r,r.sha256),'match');assert.equal(reconcile(r,null),'not_compared');});
test('redirect evidence and loop',async()=>{const r=await observe(url,{fetcher:async u=>u===url?new Response(null,{status:301,headers:{location:'/next'}}):new Response('ok')});assert.equal(r.hops.length,2);assert.equal(reconcile(r,r.sha256),'mismatch');const loop=await observe(url,{fetcher:async()=>new Response(null,{status:302,headers:{location:'/'}})});assert.equal(loop.error,'redirect-loop');});
test('external redirect not fetched',async()=>{let n=0;const r=await observe(url,{fetcher:async()=>{n++;return new Response(null,{status:302,headers:{location:'https://other.invalid/'}})}});assert.equal(n,1);assert.equal(r.error,'redirect-outside-policy');});
test('body limit and transport failure',async()=>{assert.equal((await observe(url,{maxBytes:1,fetcher:async()=>new Response('abc')})).error,'body-error');assert.equal((await observe(url,{fetcher:async()=>{throw new Error('failure',{cause:{code:'ENOTFOUND'}})}})).error,'dns');});

test('cross-origin transition requires explicit allowlist and preserves default denial',async()=>{const next='https://new.example.invalid/';const fetcher=async u=>u===url?new Response(null,{status:301,headers:{location:next}}):new Response('ok');assert.equal((await observe(url,{fetcher})).error,'redirect-outside-policy');const r=await observe(url,{fetcher,allowedRedirectOrigins:[new URL(next).origin]});assert.equal(r.finalUrl,next);assert.equal(r.hops.length,2);});
