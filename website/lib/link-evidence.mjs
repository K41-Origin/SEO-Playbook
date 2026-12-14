// Build-time observations only: placement is not proof of editorial relevance.
const clean=s=>String(s??'').replace(/\s+/g,' ').trim();
const sectionName=s=>clean(s).replace(/^\d+(?:\.\d+)*[.)]?\s+/,'');
export function isPrivateReference(href,source){
 try{
  const u=new URL(href,source);
  let p=u.pathname;for(let i=0;i<2;i++){const next=decodeURIComponent(p);if(next===p)break;p=next}
  return /^(?:github\.com|api\.github\.com|raw\.githubusercontent\.com|(?:k41x0|k41-origin)\.github\.io)$/i.test(u.hostname)&&
   (/(?:^|\/)(?:k41-origin|k41x0)\/k41-core(?:\/|$)/i.test(p)||/^\/(?:k41-core)(?:\/|$)/i.test(p));
 }catch{return false}
}
export function observeLinks($,source,urls,origin,base){
 const src=base+'/'+source.route,absolute=origin+src,observations=[],privateReferences=[];
 let section='',subsection='';
 // Traverse in document order, retaining the H2/H3+ context of main content.
 $('main h2,main h3,main h4,main h5,main h6,a[href]').each((_,element)=>{
  const a=$(element),tag=element.tagName.toLowerCase();
  if(tag!=='a'){
   if(tag==='h2'){section=sectionName(a.text());subsection=''}
   else if(tag==='h3'){subsection=sectionName(a.text())}
   return
  }
  const href=a.attr('href');
  if(isPrivateReference(href,absolute)){privateReferences.push(href);return}
  let u;try{u=new URL(href,absolute)}catch{return}
  if(u.origin!==origin)return;
  const target=urls.get(u.pathname),insideMain=a.closest('main').length>0;
  let placement='other',kind='unclassified';
  if(a.closest('header').length){placement='header';kind='structural'}
  else if(a.closest('footer').length){placement='footer';kind='structural'}
  else if(a.closest('nav[aria-label="Breadcrumb"]').length){placement='breadcrumb';kind='structural'}
  else if(a.closest('nav[aria-label="Domain navigation"],nav[aria-label="Arc navigation"]').length){placement='domain-navigation';kind='structural'}
  else if(a.closest('nav[aria-label="Knowledge navigation"]').length){placement='knowledge-navigation';kind='structural'}
  else if(a.closest('nav.toc').length){placement='table-of-contents';kind='fragment-navigation'}
  else if(a.hasClass('skip')){placement='skip-link';kind='fragment-navigation'}
  else if(insideMain){
   placement='main-content';
   if(/^(?:related (?:topics|chapters|arcs|domains|resources)|content navigation|see also)\b/i.test(section)){placement='related-section';kind='related'}
   else if(/^(?:references|sources|bibliography|key reference sources|primary reference starting points)\b/i.test(section)){placement='reference-section';kind='reference'}
   else if(target&&((source.type==='root'&&target.type==='domain')||(source.type==='domain'&&target.type==='topic'&&target.parent===source.route))){kind='structural'}
   else if(target){kind='body-link'} // editorial contextual fit needs review
  }
  if(!target)kind='utility-or-other-local';
  if(u.pathname===src&&u.hash)kind='fragment-navigation';
  const visible=clean(a.text()),alt=clean(a.find('img[alt]').map((i,e)=>$(e).attr('alt')).get().join(' '));
  let context='';
  if(insideMain&&['body-link','related','reference'].includes(kind)){
   const tr=a.closest('tr');
   const raw=tr.length?tr.children('td,th').map((_,e)=>clean($(e).text())).get().join(' | '):clean(a.closest('p,li,blockquote').first().text());
   const label=visible||alt||clean(a.attr('aria-label')),at=label?raw.indexOf(label):-1;
   const start=at<0?0:Math.max(0,Math.min(at-120,raw.length-320));
   context=raw.slice(start,start+320);
  }
  observations.push({sourceId:source.id,targetId:target?.id??null,pathname:u.pathname,fragment:u.hash||null,query:u.search||null,anchor:visible||alt||clean(a.attr('aria-label')),anchorSource:visible?'text':alt?'image-alt':a.attr('aria-label')?'aria-label':'empty',kind,placement,section:insideMain?section||null:null,subsection:insideMain?subsection||null:null,context});
 });
 return {observations,privateReferences};
}
export function summarizeLinkEvidence(records,urls,pages,localExists){
 const counts={},placements={},relationships=new Map(),unresolved=[];
 const rows=records.map(r=>{
  const page=pages.get(r.pathname);
  let fragment=null;if(r.fragment){try{fragment=decodeURIComponent(r.fragment.slice(1))}catch{fragment=r.fragment.slice(1)}}
  const outcome=page?(fragment&&!page.ids.has(fragment)?'missing-fragment':'generated-knowledge-target'):urls.has(r.pathname)?'missing-knowledge-output':localExists(r.pathname)?(fragment?'local-target-fragment-unchecked':'generated-local-target'):'missing-local-target';
  counts[r.kind]=(counts[r.kind]||0)+1;placements[r.placement]=(placements[r.placement]||0)+1;
  if(r.targetId&&r.sourceId!==r.targetId){if(!relationships.has(r.kind))relationships.set(r.kind,new Set());relationships.get(r.kind).add(JSON.stringify([r.sourceId,r.targetId]));}
  const row={...r,outcome};if(outcome.startsWith('missing-'))unresolved.push(row);return row;
 });
 return {version:1,scope:'generated knowledge-page local hyperlink occurrences; placement-based classification, not editorial relevance or live HTTP status',summary:{occurrences:rows.length,knowledgeOccurrences:rows.filter(r=>r.targetId).length,byKind:counts,byPlacement:placements,uniqueNonSelfRelationshipsByKind:Object.fromEntries([...relationships].map(([k,v])=>[k,v.size])),emptyAnchors:rows.filter(r=>!r.anchor).length,unresolved:unresolved.length},records:rows};
}
