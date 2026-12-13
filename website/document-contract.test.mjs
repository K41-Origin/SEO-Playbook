import test from 'node:test';
import assert from 'node:assert/strict';
import {load} from 'cheerio';
import {documentContract,utilityContract,normalize,graphEvidence} from './lib/document-contract.mjs';
const origin='https://example.invalid',base='',r={id:'root',route:'',type:'root',title:'SEO-Playbook'},home=origin+'/';
const graph={'@context':'https://schema.org','@graph':[{'@type':'WebSite','@id':home+'#website',url:home,name:r.title,inLanguage:'en'},{'@type':'CollectionPage','@id':home+'#page',url:home,name:r.title,inLanguage:'en',isPartOf:{'@id':home+'#website'}}]};
const html=(extra='',g=graph)=>load('<html><head><link rel="canonical" href="'+home+'">'+extra+'<script type="application/ld+json">'+JSON.stringify(g)+'</script></head><body><main><h1>SEO-Playbook</h1></main></body></html>');
const check=$=>documentContract($,r,[r],origin,base).issues;
test('valid graph and canonical',()=>assert.deepEqual(check(html()),[]));
test('duplicate canonical and restrictive directives',()=>{assert.ok(check(html('<link rel="alternate CANONICAL" href="'+home+'">')).includes('canonical-contract'));for(const content of ['NOINDEX','none','index, nofollow'])assert.ok(check(html('<meta name="Googlebot" content="'+content+'">')).includes('knowledge-directive-contract'));});
test('reject graph reference drift and unsupported claims',()=>{let g=structuredClone(graph);g['@graph'][1].isPartOf['@id']='wrong';assert.ok(check(html('',g)).includes('schema-contract'));g=structuredClone(graph);g['@graph'][1].author='unknown';assert.ok(check(html('',g)).includes('schema-contract'));});
test('normalization and utility exclusions',()=>{assert.deepEqual(normalize({b:1,a:2}),{a:2,b:1});assert.ok(utilityContract(load('<head><meta name="robots" content="noindex"></head>')));assert.ok(!utilityContract(load('<head><meta name="robots" content="noindex"><link rel="canonical" href="/"></head>')));});
test('graph evidence excludes self edges and retains unreachable nodes',()=>{const t={id:'topic:01.1',route:'a/'},urls=new Map([['/',r],['/a/',t]]);const g=graphEvidence([r,t],urls,new Map([['/',new Set(['/'])]]),new Map([['/',0]]),1);assert.equal(g.uniqueNonSelfEdges,0);assert.equal(g.nodes[1].depth,null);});

import {observeLinks,summarizeLinkEvidence,isPrivateReference} from './lib/link-evidence.mjs';
test('link evidence separates repeated navigation, body, related and fragments',()=>{
 const topic={id:'topic:01.1',route:'a/',type:'topic',parent:'domain/'},target={id:'topic:01.2',route:'b/',type:'topic',parent:'domain/'};
 const urls=new Map([['/a/',topic],['/b/',target]]);
 const $=load('<header><a href="/b/">Header</a></header><main><h2>Method</h2><p>Learn <a href="/b/">the mechanism</a>.</p><h2 id="more">Related Topics</h2><ul><li><a href="/b/#detail">Further reading</a></li></ul><a href="#more">Jump</a><a href="/search/">Search</a></main><footer><a href="/b/"><img alt="Target"/></a></footer>');
 const observed=observeLinks($,topic,urls,origin,base);
 assert.deepEqual(observed.observations.map(x=>x.kind),['structural','body-link','related','fragment-navigation','utility-or-other-local','structural']);
 assert.equal(observed.observations[1].context,'Learn the mechanism.');
 assert.equal(observed.observations[1].section,'Method');
 assert.equal(observed.observations[5].anchor,'Target');
 const report=summarizeLinkEvidence(observed.observations,urls,new Map([['/a/',{ids:new Set(['more'])}],['/b/',{ids:new Set(['detail'])}]]),p=>p==='/search/');
 assert.equal(report.summary.occurrences,6);assert.equal(report.summary.knowledgeOccurrences,5);assert.equal(report.summary.uniqueNonSelfRelationshipsByKind.structural,1);assert.equal(report.summary.unresolved,0);
});
test('private link URL detection and unresolved destination evidence',()=>{
 for(const href of ['https://github.com/K41-Origin/k41-core/blob/main/README.md','//github.com/k41x0/k41%2Dcore','https://api.github.com/repos/k41x0/k41-core','https://raw.githubusercontent.com/k41x0/k41-core/main/README.md'])assert.ok(isPrivateReference(href,home));
 assert.ok(!isPrivateReference('https://example.invalid/k41x0/k41-core',home));
 const urls=new Map([['/',r]]),$=load('<main><a href="#missing">Jump</a><a href="/missing/">Missing</a><a href="//github.com/k41x0/k41%2Dcore">Private</a></main>');
 const observed=observeLinks($,r,urls,origin,base);
 assert.equal(observed.privateReferences.length,1);
 const report=summarizeLinkEvidence(observed.observations,urls,new Map([['/',{ids:new Set()}]]),()=>false);
 assert.deepEqual(report.records.map(x=>x.outcome),['missing-fragment','missing-local-target']);
 assert.equal(report.summary.unresolved,2);
});

test('link context retains table question and anchor vicinity in long paragraphs',()=>{
 const topic={id:'topic:01.1',route:'a/',type:'topic'},target={id:'topic:01.2',route:'b/',type:'topic'};
 const urls=new Map([['/a/',topic],['/b/',target]]);
 const $=load('<main><h2>Handoffs</h2><table><tbody><tr><td>How do I diagnose this?</td><td><a href="/b/">Diagnosis</a></td></tr></tbody></table><p>'+('Background '.repeat(70))+'Use <a href="/b/">the mechanism</a> here.</p></main>');
 const [table,paragraph]=observeLinks($,topic,urls,origin,base).observations;
 assert.equal(table.context,'How do I diagnose this? | Diagnosis');
 assert.ok(paragraph.context.includes('the mechanism'));
 assert.ok(paragraph.context.length<=320);
});
