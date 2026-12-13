import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {manifest,verifyManifest,validateShards} from './lib/release-contract.mjs';
test('release manifest binds exact artifact, inventory, lock and revision including hidden files',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'release-'));try{fs.writeFileSync(path.join(dir,'.nojekyll'),'');fs.writeFileSync(path.join(dir,'index.html'),'page');const rev='a'.repeat(40),lock=Buffer.from('lock'),inv=Buffer.from('inventory'),m=manifest(dir,rev,lock,inv);assert.equal(m.files.length,2);verifyManifest(dir,m,rev,lock,inv);assert.throws(()=>verifyManifest(dir,m,'b'.repeat(40),lock,inv));fs.writeFileSync(path.join(dir,'index.html'),'different');assert.throws(()=>verifyManifest(dir,m,rev,lock,inv));}finally{fs.rmSync(dir,{recursive:true,force:true})}
});
test('shard aggregation fails closed on missing, duplicate, failing or mismatched coverage',()=>{
 const inv=[{route:''},{route:'a/'}],digest='hash',r=(index,url)=>({counts:{},artifactDigest:digest,checks:{browserShard:{index,count:2},inventory:2,search:true,semanticDigest:'same',browser:[{url,nojsMain:true,metrics:{overflow:false},violations:[]}]}});
 assert.equal(validateShards([r(0,'/'),r(1,'/a/')],inv,'',2,digest).resources,2);
 for(const reports of [[r(0,'/')],[r(0,'/'),r(1,'/')],[r(0,'/'),{...r(1,'/a/'),artifactDigest:'wrong'}],[r(0,'/'),{...r(1,'/a/'),counts:{error:1}}]])assert.throws(()=>validateShards(reports,inv,'',2,digest));
});
