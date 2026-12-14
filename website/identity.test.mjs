import test from 'node:test';
import assert from 'node:assert/strict';
import {assignIdentity,checkIdentityRegression,checkRouteRegression} from './lib/identity.mjs';
const row=f=>({f,type:'topic'});
const old='01-SEO/01.1-Old.md',renamed='01-SEO/01.9-New.md';
test('renumber preserves identity with override',()=>assert.equal(assignIdentity([row(renamed)],{overrides:{[renamed]:'topic:01.1'},retired:[]})[0].id,'topic:01.1'));
test('reject stale override, collision and retired reuse',()=>{for(const config of [{overrides:{missing:'topic:01.1'},retired:[]},{overrides:{},retired:['topic:01.1']}])assert.throws(()=>assignIdentity([row(old)],config));assert.throws(()=>assignIdentity([row(old),row(renamed)],{overrides:{[renamed]:'topic:01.1'},retired:[]}));});
test('retirement and continuity',()=>{const p=[{f:old,id:'topic:01.1'}];assert.doesNotThrow(()=>checkIdentityRegression(p,[{f:renamed,id:'topic:01.1'}],[],[]));assert.throws(()=>checkIdentityRegression(p,[],[],[]));assert.doesNotThrow(()=>checkIdentityRegression(p,[],[],['topic:01.1']));assert.throws(()=>checkIdentityRegression([],[],['topic:01.1'],[]));assert.throws(()=>checkIdentityRegression(p,[{f:old,id:'topic:01.9'}],[],['topic:01.1']));});

test('route continuity is independent of source filename',()=>{const p=[{id:'root',route:''},{id:'topic:01.1',route:'seo/old/',f:old}];assert.doesNotThrow(()=>checkRouteRegression(p,[{...p[0]},{...p[1],f:renamed},{id:'topic:01.2',route:'seo/new/'}]));assert.throws(()=>checkRouteRegression(p,[p[0],{...p[1],route:'seo/new/'}]),/migration/);assert.throws(()=>checkRouteRegression(p,[p[0]]),/retirement/);assert.throws(()=>checkRouteRegression(p,[p[0],{id:'topic:01.1'}]),/Missing route/);});

test('editorial heading and stable navigation label are independent',()=>{
 const r={...row(old),title:'Editorial title | k41'};
 assignIdentity([r],{overrides:{},retired:[],navigationLabels:{'topic:01.1':'01.1 — SEO Core Concepts'}});
 assert.equal(r.h1,'Editorial title | k41');assert.equal(r.title,'01.1 — SEO Core Concepts');assert.equal(r.id,'topic:01.1');
 assert.throws(()=>assignIdentity([{...row(old),title:'Example'}],{overrides:{},retired:[],navigationLabels:{'topic:01.9':'Missing'}}),/Unknown navigation label/);
});
