import test from 'node:test';
import assert from 'node:assert/strict';
import {createValidator,httpURL} from './lib/schema-assurance.mjs';
const vocab={'@graph':[{'@id':'schema:ListItem','@type':'rdfs:Class'},{'@id':'schema:Thing','@type':'rdfs:Class'},{'@id':'schema:item','@type':'rdf:Property','schema:domainIncludes':{'@id':'schema:ListItem'},'schema:rangeIncludes':{'@id':'schema:Thing'}}]};
test('documented breadcrumb URL exception is narrow',()=>{const v=createValidator(vocab);v.check([{'@type':'ListItem',item:'https://example.org/a'}],'a');assert.equal(v.issues.length,0);assert.equal(v.exceptions.length,1);});
test('invalid breadcrumb URL is rejected',()=>{for(const item of ['https://','javascript:alert(1)','plain text',42]){const v=createValidator(vocab);v.check([{'@type':'ListItem',item}],'a');assert.equal(v.issues.length,1);assert.equal(v.exceptions.length,0);}});
test('wrong domain and unknown property remain errors',()=>{const v=createValidator(vocab);v.check([{'@type':'Thing',item:'https://example.org/',unknown:'x'}],'a');assert.ok(v.issues.some(x=>x.error==='domain mismatch'));assert.ok(v.issues.some(x=>x.error==='unknown property'));assert.equal(v.exceptions.length,0);});
test('URL syntax',()=>{assert.equal(httpURL('https://example.org/'),true);assert.equal(httpURL('https://'),false);});
