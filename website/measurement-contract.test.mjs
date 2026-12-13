import test from 'node:test';
import assert from 'node:assert/strict';
import {createMeasurementContract} from './lib/measurement-contract.mjs';
const base='/SEO-Playbook/', event=createMeasurementContract([{route:'',type:'root'},{route:'analytics/',type:'domain'},{route:'analytics/topic/',type:'topic'}]);
test('default denial and unknown events',()=>{assert.equal(event('page_view',base),null);assert.equal(event('session_start',base,{},true),null);assert.equal(event('reference_click',base,{reference_domain:'example.com'},true),null)});
test('only known production paths, no query or fragment in payload',()=>{assert.deepEqual(event('knowledge_navigation',base,{destination_path:base+'analytics/?email=secret#x',navigation_type:'structural',raw:'secret'},true),{event:'knowledge_navigation',page_type:'root',navigation_type:'structural',destination_path:base+'analytics/'});assert.equal(event('page_view','https://example.com'+base,{},true),null);assert.equal(event('page_view','/other/',{},true),null)});
test('search count only',()=>{assert.deepEqual(event('knowledge_search',base+'search/',{result_count:0,query:'private'},true),{event:'knowledge_search',page_type:'utility',result_count:0});assert.equal(event('knowledge_search',base+'search/',{result_count:-1},true),null)});
