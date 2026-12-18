// Candidate field-aware BM25; weights are hypotheses, not measured optima.
export const tokenize=s=>String(s??'').normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+(?:\.[0-9]+)*/gu)||[];
const fields={title:4,label:3,description:2,headings:2,text:1};
export function prepare(records){
 const docs=records.map(r=>({r,fields:Object.fromEntries(Object.keys(fields).map(f=>{const tokens=tokenize(r[f]),counts=new Map();for(const t of tokens)counts.set(t,(counts.get(t)||0)+1);return [f,{counts,length:tokens.length}]}))}));
 const avg={},df={};for(const f of Object.keys(fields)){avg[f]=docs.reduce((s,d)=>s+d.fields[f].length,0)/Math.max(1,docs.length)||1;df[f]=new Map();for(const d of docs)for(const t of d.fields[f].counts.keys())df[f].set(t,(df[f].get(t)||0)+1)}
 return {docs,avg,df};
}
export function rank(index,query,arc=''){
 const terms=[...new Set(tokenize(query))],phrase=terms.join(' '),n=index.docs.length;
 if(!terms.length)return [];
 const number=query.trim().match(/^(?:(?:chapter|arc)\s+)?(\d{2}(?:\.\d+)?)$/i)?.[1];
 return index.docs.filter(d=>!arc||d.r.arc===arc).map(d=>{
 let score=0;for(const [f,w] of Object.entries(fields)){const {counts,length}=d.fields[f];for(const t of terms){const tf=counts.get(t)||0;if(!tf)continue;const df=index.df[f].get(t)||0;score+=w*Math.log(1+(n-df+.5)/(df+.5))*tf*2.2/(tf+1.2*(.25+.75*length/index.avg[f]))}}
 if(terms.length>1&&tokenize(d.r.title).join(' ').includes(phrase))score+=5;
 const exact=!!number&&d.r.id.split(':')[1]===number;
 return {r:d.r,score,exact};
 }).filter(x=>x.exact||x.score>0).sort((a,b)=>Number(b.exact)-Number(a.exact)||b.score-a.score||a.r.title.localeCompare(b.r.title));
}
export function snippet(r,query){const body=String(r.text||'').replace(/\s+/g,' ').trim(),terms=tokenize(query);const lower=body.toLowerCase();const positions=terms.map(t=>lower.indexOf(t)).filter(i=>i>=0);if(!positions.length)return r.description||body.slice(0,220);const start=Math.max(0,Math.min(...positions)-65);return (start?'…':'')+body.slice(start,start+240)+(start+240<body.length?'…':'')}
export function baseline(records,query){const terms=query.toLowerCase().trim().split(/\s+/).filter(Boolean);return records.map(r=>({r,score:terms.reduce((n,t)=>n+(r.title.toLowerCase().includes(t)?5:0)+(r.text.toLowerCase().includes(t)?1:0),0)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.r.title.localeCompare(b.r.title))}
