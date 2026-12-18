import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {plan,verify} from './lib/sitemap.mjs';
import {verifySitemapInventory} from './lib/release-contract.mjs';
test('release sitemap includes eligible supporting pages',()=>{
 const site='https://example.com/';
 const knowledge=[{canonical:site,type:'root',indexable:true,sitemap:true}];
 const supporting=[{canonical:site+'about/',type:'support',indexable:true,sitemap:true},{canonical:site+'privacy/',type:'support',indexable:false,sitemap:false}];
 const rows=[knowledge[0],supporting[0]];
 const docs=plan(rows,site),evidence=verify(docs,rows,site);
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sitemap-contract-'));
 try {
  for(const [name,xml] of docs)fs.writeFileSync(path.join(dir,name),xml);
  assert.doesNotThrow(()=>verifySitemapInventory(dir,knowledge,rows,evidence,site,supporting));
  assert.throws(()=>verifySitemapInventory(dir,knowledge,knowledge,evidence,site,supporting));
  assert.throws(()=>verifySitemapInventory(dir,knowledge,[...rows,supporting[1]],evidence,site,supporting));
 } finally {fs.rmSync(dir,{recursive:true,force:true});}
});
