import test from 'node:test';
import assert from 'node:assert/strict';
import {rows,origin,base} from './lib/inventory.mjs';
import {plan,verify} from './lib/sitemap.mjs';
test('production hostname and stable route mapping',()=>{
 assert.equal(origin,'https://k41x0.github.io');
 assert.equal(base,'/SEO-Playbook');
 const old='https://k41-origin.github.io'+base+'/',site=origin+base+'/';
 assert.ok(rows.length>0);
 const inventory=rows.map(r=>({...r,canonical:site+r.route,indexable:true,sitemap:true}));
 assert.equal(new Set(inventory.map(r=>r.id)).size,rows.length);
 for(const r of inventory)assert.equal(new URL(r.canonical).pathname,new URL(old+r.route).pathname);
 const docs=plan(inventory,site);
 assert.equal(verify(docs,inventory,site).count,rows.length);
 for(const xml of docs.values())assert.ok(!xml.includes(old));
});
