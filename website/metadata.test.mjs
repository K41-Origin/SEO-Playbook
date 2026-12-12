import test from 'node:test';
import assert from 'node:assert/strict';
import {validateMetadata} from './lib/metadata.mjs';
const rows=[{id:'root'},{id:'topic:01.1'}];
const valid={root:{description:'Root description'},'topic:01.1':{description:'Topic description'}};
test('complete metadata',()=>assert.deepEqual(validateMetadata(rows,valid).metadata,valid));
test('invalid configurations',()=>{for(const m of [null,[],{}, {root:{description:'x'}},{...valid,root:{description:' '}},{...valid,unknown:{description:'x'}},{...valid,root:{description:'x',extra:'x'}},{...valid,root:{description:'x',title:' '}}])assert.throws(()=>validateMetadata(rows,m));});
test('new resources require descriptions',()=>assert.throws(()=>validateMetadata([...rows,{id:'topic:01.2'}],valid)));
