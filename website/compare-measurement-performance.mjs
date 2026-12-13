import fs from 'node:fs';
import assert from 'node:assert/strict';
const [a,b]=['before','after'].map(x=>JSON.parse(fs.readFileSync('evidence/o4-'+x+'.json')));
assert.deepEqual(a.profile,b.profile);assert.equal(a.browser,b.browser);
const key=x=>JSON.stringify([x.route,x.cache]);
const before=new Map(a.summary.map(x=>[key(x),x]));
assert.deepEqual([...before.keys()].sort(),b.summary.map(key).sort());
const deltas=b.summary.map(x=>({route:x.route,cache:x.cache,metrics:Object.fromEntries(['ttfb','fcp','lcp','cls','blockingEstimate'].map(m=>[m,{before:before.get(key(x))[m],after:x[m],delta:Number.isFinite(x[m].median)&&Number.isFinite(before.get(key(x))[m].median)?x[m].median-before.get(key(x))[m].median:null}]))}));
fs.writeFileSync('evidence/o4-comparison.json',JSON.stringify({scope:'local inactive transport only; actual provider overhead not measured',deltas},null,2));
