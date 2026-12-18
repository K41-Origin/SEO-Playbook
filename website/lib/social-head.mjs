import crypto from 'node:crypto';
export const CARD_WIDTH=1200,CARD_HEIGHT=630;
const site='SEO-Playbook';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function cardPath(r){
 if(!/^(root|domain:\d{2}|topic:\d{2}\.\d+|support:[a-z0-9-]+)$/.test(r.id))throw Error('Invalid public card identity');
 return 'assets/social/'+r.id.replace(':','-')+'.png';
}
export function socialModel(r,metadata,origin,base){
 const title=metadata.title||r.title+' | '+site,description=metadata.description;
 const label=r.type==='root'?title:r.title;
 const image=origin+base+'/'+cardPath(r);
 const alt=r.type==='root'?label:site+' — '+label;
 return {label,cardPath:cardPath(r),og:{'og:title':title,'og:description':description,'og:type':'website','og:url':origin+base+'/'+r.route,'og:site_name':site,'og:image':image,'og:image:type':'image/png','og:image:width':String(CARD_WIDTH),'og:image:height':String(CARD_HEIGHT),'og:image:alt':alt},twitter:{'twitter:card':'summary_large_image','twitter:title':title,'twitter:description':description,'twitter:image':image,'twitter:image:alt':alt}};
}
export function renderSocialHead(model){
 return Object.entries(model.og).map(([k,v])=>'<meta property="'+esc(k)+'" content="'+esc(v)+'">').join('')+
 Object.entries(model.twitter).map(([k,v])=>'<meta name="'+esc(k)+'" content="'+esc(v)+'">').join('');
}
export function inspectCard(bytes){
 const sig=Buffer.from([137,80,78,71,13,10,26,10]);
 if(!Buffer.isBuffer(bytes)||bytes.length<33||!bytes.subarray(0,8).equals(sig)||bytes.readUInt32BE(8)!==13||bytes.toString('ascii',12,16)!=='IHDR')throw Error('Invalid PNG header');
 const width=bytes.readUInt32BE(16),height=bytes.readUInt32BE(20);
 if(width!==CARD_WIDTH||height!==CARD_HEIGHT||bytes.length>5_000_000)throw Error('Invalid card dimensions or byte budget');
 return {width,height,bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')};
}
export function inspectHead($,model=null){
 const failures=[],observed={og:{},twitter:{}};
 const charsets=$('meta[charset]'),viewports=$('meta').filter((_,e)=>String($(e).attr('name')||'').trim().toLowerCase()==='viewport');
 if(charsets.length!==1||!charsets.parent().is('head')||String(charsets.attr('charset')).toLowerCase()!=='utf-8')failures.push('head-charset-contract');
 if(viewports.length!==1||!viewports.parent().is('head')||viewports.attr('content')!=='width=device-width,initial-scale=1')failures.push('head-viewport-contract');
 for(const el of $('meta').toArray()){
  const node=$(el),property=node.attr('property')||'',name=node.attr('name')||'';
  for(const [attribute,key] of [['property',property],['name',name]]){
   const normalized=key.trim().toLowerCase(),group=normalized.startsWith('og:')?'og':normalized.startsWith('twitter:')?'twitter':null;
   if(!group)continue;
   if(attribute!==(group==='og'?'property':'name')||!node.parent().is('head')||Object.hasOwn(observed[group],normalized)||normalized!==key)failures.push('social-tag-placement-or-cardinality');
   observed[group][normalized]=node.attr('content')??null;
  }
 }
 for(const group of ['og','twitter']){
  const expected=model?.[group]??{};
  for(const key of new Set([...Object.keys(expected),...Object.keys(observed[group])])){
   if(!Object.hasOwn(expected,key)||!Object.hasOwn(observed[group],key)||observed[group][key]!==expected[key])failures.push('social-metadata-contract:'+key);
  }
 }
 if(model&&$('html').attr('prefix')!=='og: https://ogp.me/ns#')failures.push('social-namespace-contract');
 return {failures,observed};
}
