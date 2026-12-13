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

import {observePageElements,summarizePageElements} from './lib/page-element-evidence.mjs';
const fixtureMetadata={title:'Example | SEO-Playbook',description:'A precise description'};
const fixtureResource={id:'topic:01.1',f:'01/example.md',type:'topic',title:'Example'};
const fixtureElements=(head,main)=>load('<html lang="en"><head>'+head+'</head><body><main>'+main+'</main></body></html>');
const validHead='<title>Example | SEO-Playbook</title><meta name="description" content="A precise description">';
test('page element evidence checks expected metadata and preserves content outline',()=>{
 const e=observePageElements(fixtureElements(validHead,'<h1>Example</h1><h2 id="a">Section</h2><h3 id="b">Detail</h3><svg><title>Accessible icon</title></svg>'),fixtureResource,fixtureMetadata);
 assert.deepEqual(e.failures,[]);assert.deepEqual(e.observations,[]);assert.equal(e.observed.headings.length,3);
});
test('page element contract detects duplicate title, wrong description and duplicate description',()=>{
 for(const head of [validHead+'<title>Another</title>',validHead.replace('A precise description','Wrong'),validHead+'<meta name="DESCRIPTION" content="A precise description">']){
  assert.ok(observePageElements(fixtureElements(head,'<h1>Example</h1>'),fixtureResource,fixtureMetadata).failures.length);
 }
});
test('heading and image diagnostics do not impose editorial meaning or automatic hierarchy correction',()=>{
 const e=observePageElements(fixtureElements(validHead,'<h1>Example</h1><h3 id="skip">Jump</h3><h2></h2><img src="a.png" alt=""><a href="/"><img src="b.png" alt=""></a>'),fixtureResource,fixtureMetadata);
 assert.deepEqual(e.failures,[]);
 assert.deepEqual(e.observations.map(x=>x.type),['heading-level-skip','empty-heading','heading-id-missing','linked-image-empty-alt-review']);
});
test('TOC matches real sections and excludes navigation heading',()=>{
 const body='<h1>Example</h1><nav class="toc"><a href="#a">A</a><a href="#b">B</a><a href="#c">C</a><a href="#d">D</a></nav><h2 id="a">A</h2><h3 id="b">B</h3><h2 id="c">C</h2><h2 id="d">D</h2><nav><h2>Explore</h2></nav>';
 assert.deepEqual(observePageElements(fixtureElements(validHead,body),fixtureResource,fixtureMetadata).failures,[]);
 assert.ok(observePageElements(fixtureElements(validHead,body.replace('href="#b"','href="#wrong"')),fixtureResource,fixtureMetadata).failures.includes('toc-outline-contract'));
});
test('normalized duplicates retain distinct source IDs',()=>{
 const a=observePageElements(fixtureElements(validHead,'<h1>Example</h1>'),fixtureResource,fixtureMetadata);
 const b=structuredClone(a);b.id='topic:01.2';b.observed.title=' EXAMPLE  | SEO-Playbook ';b.observed.description='a precise DESCRIPTION';
 const s=summarizePageElements([a,b]).summary;assert.deepEqual(s.duplicateTitles[0].ids,[a.id,b.id]);assert.deepEqual(s.duplicateDescriptions[0].ids,[a.id,b.id]);
});

import {socialModel,renderSocialHead,inspectHead,inspectCard,cardPath} from './lib/social-head.mjs';
const socialFixture={id:'topic:01.1',type:'topic',route:'example/',title:'Example & Details'};
const socialMetadata={title:'Example & Details | SEO-Playbook',description:'An accurate page description'};
const socialHeader='<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">';
const socialHtml=(fragment)=>load('<html prefix="og: https://ogp.me/ns#"><head>'+socialHeader+fragment+'</head><body></body></html>');
test('social head reuses exact public metadata, canonical and shared card URL across protocols',()=>{
 const model=socialModel(socialFixture,socialMetadata,'https://example.invalid','/project');
 assert.equal(model.og['og:url'],'https://example.invalid/project/example/');
 assert.equal(model.og['og:image'],'https://example.invalid/project/assets/social/topic-01.1.png');
 assert.equal(model.twitter['twitter:image'],model.og['og:image']);
 assert.equal(model.og['og:title'],socialMetadata.title);
 assert.deepEqual(inspectHead(socialHtml(renderSocialHead(model)),model).failures,[]);
 assert.equal(socialModel(socialFixture,socialMetadata,'https://example.invalid','').cardPath,model.cardPath);
 assert.equal(model.og['og:type'],'website');
 assert.ok(!Object.hasOwn(model.twitter,'twitter:site'));
});
test('social head rejects wrong URL, duplicate tag, unknown account and utility leakage',()=>{
 const model=socialModel(socialFixture,socialMetadata,origin,base),markup=renderSocialHead(model);
 for(const bad of [markup.replace('https://example.invalid/example/','https://other.invalid/'),markup+'<meta property="og:title" content="Example">',markup+'<meta name="twitter:site" content="@unverified">',markup.replace('property="og:title"','name="og:title"')])assert.ok(inspectHead(socialHtml(bad),model).failures.length);
 assert.ok(inspectHead(socialHtml(markup)).failures.length);
 assert.deepEqual(inspectHead(socialHtml('')).failures,[]);
});
test('card paths reject private or unsafe IDs and PNG dimensions are checked',()=>{
 assert.throws(()=>cardPath({id:'../private'}));assert.throws(()=>inspectCard(Buffer.from('not png')));
 const header=Buffer.alloc(33);Buffer.from([137,80,78,71,13,10,26,10]).copy(header);header.writeUInt32BE(13,8);header.write('IHDR',12);header.writeUInt32BE(1200,16);header.writeUInt32BE(630,20);
 assert.equal(inspectCard(header).width,1200);header.writeUInt32BE(1,20);assert.throws(()=>inspectCard(header));
});

import './release-contract.test.mjs';
