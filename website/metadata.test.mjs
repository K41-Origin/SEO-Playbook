import test from 'node:test';
import assert from 'node:assert/strict';
import {validateMetadata,checkExceptionRegression} from './lib/metadata.mjs';
const rows=[{id:'root'},{id:'topic:01.1'}];
test('initial exemptions',()=>assert.equal(validateMetadata(rows,{},['root','topic:01.1']).exceptions.size,2));
test('resolved exemption',()=>assert.doesNotThrow(()=>validateMetadata(rows,{root:{description:'Reviewed description'}},['topic:01.1'])));
test('invalid configurations',()=>{for(const [m,e] of [[{},['root']],[{root:{description:' '}},['topic:01.1']],[{unknown:{description:'x'}},['root','topic:01.1']],[{},['root','unknown']],[{root:{description:'x'}},['root','topic:01.1']]])assert.throws(()=>validateMetadata(rows,m,e));});
test('new resources are required',()=>assert.throws(()=>validateMetadata([...rows,{id:'topic:01.2'}],{},['root','topic:01.1'])));
test('exceptions only shrink',()=>{assert.doesNotThrow(()=>checkExceptionRegression(['root'],['root','topic:01.1']));assert.throws(()=>checkExceptionRegression(['root','topic:01.1'],['root']));});
