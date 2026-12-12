import test from 'node:test';
import assert from 'node:assert/strict';
import {semanticSnapshot,compareSnapshots,emptyHeaders,auditKeyboard,QA05_VIEWPORTS} from './lib/rendering-assurance.mjs';

test('rendering parity detects changed content and metadata',()=>{
 const original='<!doctype html><html lang="en"><head><title>A</title><link rel="canonical" href="https://example.org/a/"><script type="application/ld+json">{"@context":"https://schema.org"}</script></head><body><main><h1>A</h1><a href="/x">X</a></main></body></html>';
 const source=semanticSnapshot(original);
 assert.deepEqual(compareSnapshots(source,semanticSnapshot(original)),[]);
 assert.deepEqual(compareSnapshots(source,semanticSnapshot(original.replace('<h1>A</h1>','<h1>B</h1>'))),['main','headings']);
 assert.ok(compareSnapshots(source,semanticSnapshot(original.replace('href="/x"','href="/wrong"'))).includes('links'));
 assert.ok(compareSnapshots(source,semanticSnapshot(original.replace('https://example.org/a/','https://example.org/b/'))).includes('canonical'));
});
test('empty table headings are detected, labelled empty headers are retained',()=>{
 assert.equal(emptyHeaders('<table><tr><th> </th><th>Title</th></tr></table>'),1);
 assert.equal(emptyHeaders('<table><tr><th aria-label="Row labels"></th></tr></table>'),0);
});
test('keyboard gate rejects invisible or off-screen focus',()=>{
 assert.equal(auditKeyboard([{skip:true,visible:true,inViewport:true}]),true);
 assert.equal(auditKeyboard([{skip:true,visible:false,inViewport:true}]),false);
 assert.equal(auditKeyboard([{skip:false,visible:true,inViewport:true}]),false);
});
test('viewport coverage includes narrow mobile through desktop',()=>{
 assert.deepEqual(QA05_VIEWPORTS.map(v=>v.width),[320,390,768,1280]);
});
