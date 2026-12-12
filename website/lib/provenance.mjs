import {execFileSync} from 'node:child_process';
import {digest} from './sitemap.mjs';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:32*1024*1024}).trimEnd();
export const fingerprint=(body,title,description)=>digest(JSON.stringify([body.replace(/\r\n/g,'\n').trim(),title,description]));
export function assess(rows,registry,readHistory,metadataChanges=new Map()){
 const ids=new Set(rows.map(r=>r.id));for(const id of Object.keys(registry))if(!ids.has(id))throw Error('Unknown provenance identity '+id);
 return rows.map(r=>{
  const history=readHistory(r),record=registry[r.id],base={id:r.id,source:r.f,fingerprint:r.fingerprint,history};
  if(!record)return {...base,status:'unreviewed'};
  if(!/^[a-f0-9]{40}$/.test(record.commit??'')||!record.reason?.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(record.date??'')||!Number.isFinite(Date.parse(record.date))||new Date(record.date).toISOString().slice(0,10)!==record.date||record.date>new Date().toISOString().slice(0,10))throw Error('Invalid provenance '+r.id);
  if(!history.some(h=>h.commit===record.commit&&h.date===record.date))throw Error('Unsupported history reference '+r.id);
  if(!['candidate','certified'].includes(record.reviewStatus))throw Error('Invalid review status '+r.id);
  const candidate={commit:record.commit,date:record.date,reason:record.reason};
  if(record.fingerprint!==r.fingerprint)return {...base,status:'stale',candidate};
  if(record.reviewStatus==='candidate')return {...base,status:'candidate',candidate};
  const review=record.review;
  if(!review||typeof review.evidence!=='string'||!review.evidence.trim()||review.sourceHead!==history[0]?.commit||review.metadataHead!==(metadataChanges.get(r.id)?.at(-1)?.commit??null)||review.materiality!=='substantive'||review.laterChangesReviewed!==true||review.effectiveMetadataReviewed!==true)throw Error('Incomplete certification '+r.id);
  return {...base,status:'certified',lastmod:record.date,commit:record.commit,reason:record.reason,review};
 });
}
export function history(r){return git('log','--follow','--format=%H %cs','--','../'+r.f).split('\n').filter(Boolean).map(line=>{const [commit,date]=line.split(' ');return {commit,date};});}

export function metadataHistory(rows){
 const result=new Map(rows.map(r=>[r.id,[]]));
 const commits=git('log','--format=%H %cs','--','metadata.json').split('\n').filter(Boolean).reverse();
 let previous={};
 for(const line of commits){const [commit,date]=line.split(' ');const current=JSON.parse(git('show',commit+':website/metadata.json'));for(const [id,list] of result){const before=previous[id]??{},after=current[id]??{};const fields=['title','description'].filter(k=>before[k]!==after[k]);if(fields.length)list.push({commit,date,fields,classification:'metadata-change',substantive:'unreviewed'});}previous=current;}
 return result;
}
