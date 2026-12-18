import test from 'node:test';import assert from 'node:assert/strict';import {prepare,rank,baseline} from './assets/search-engine.mjs';
const records=[{id:'topic:04.7',arc:'04',title:'BM25 retrieval',text:'probabilistic retrieval BM25'},{id:'topic:03.1',arc:'03',title:'Ranking',text:'retrieval and ranking'}];
test('exact resource and arc filter',()=>{const i=prepare(records);assert.equal(rank(i,'04.7')[0].r.id,'topic:04.7');assert.equal(rank(i,'retrieval','03').length,1);assert.equal(rank(i,'unmatched').length,0);assert.equal(baseline(records,'BM25')[0].r.id,'topic:04.7')});
