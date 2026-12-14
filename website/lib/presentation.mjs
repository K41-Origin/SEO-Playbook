import {load} from 'cheerio';
import {rows,base,esc,url,link} from './inventory.mjs';
const sort=(a,b)=>a.id.localeCompare(b.id,undefined,{numeric:true});
const domains=()=>rows.filter(r=>r.type==='domain').sort(sort);
export const topics=domain=>rows.filter(r=>r.type==='topic'&&r.parent===domain.route).sort(sort);
export function siteHeader(){
 return '<a class="skip" href="#main">Skip to content</a><header class="site-header"><div class="header-inner"><a class="site-brand" href="'+esc(url(rows[0]))+'">'+esc('SEO-Playbook')+'</a><nav aria-label="Global navigation" class="global-nav"><a href="'+esc(url(rows[0])+'#knowledge-discovery')+'">Arcs</a><a class="search-link" href="'+esc(base+'/search/')+'">Search knowledge</a></nav></div></header>';
}
export function siteFooter(){return '<footer class="site-footer"><div class="footer-inner"><a href="'+esc(url(rows[0]))+'">SEO-Playbook</a><nav aria-label="Footer navigation"><a href="'+esc(url(rows[0])+'#knowledge-discovery')+'">Knowledge arcs</a> <a href="'+esc(base+'/search/')+'">Search</a> <a href="'+esc(base+'/editorial-policy/')+'">Editorial Policy</a></nav></div></footer>'}
export function groupTopics($,children){
 const found=[],byUrl=new Map(children.map(t=>[url(t),t]));let group=null;
 for(const e of $.root().children().toArray()){
  const el=$(e);
  if(el.is('h2,h3')){group=null;if(/^Group\s+[A-Z]\s*[—–:-]/i.test(el.text().trim())){group={label:el.text().trim(),items:[]};found.push(group)}}
  if(group&&!el.is('h2,h3'))for(const a of el.find('a[href]').toArray()){
   const child=byUrl.get($(a).attr('href'));if(child&&!group.items.some(t=>t.id===child.id))group.items.push(child);
  }
 }
 const assigned=found.flatMap(g=>g.items.map(t=>t.id));
 return found.length&&found.every(g=>g.items.length)&&assigned.length===children.length&&new Set(assigned).size===children.length?found:[{label:null,items:[...children].sort(sort)}];
}
const navLink=(r,current)=>'<a href="'+esc(url(r))+'"'+(r.id===current.id?' aria-current="page"':'')+'>'+esc(r.title)+'</a>';
const groupList=(groups,current)=>groups.map(g=>(g.label?'<p class="nav-group">'+esc(g.label)+'</p>':'')+'<ul>'+g.items.map(t=>'<li>'+navLink(t,current)+'</li>').join('')+'</ul>').join('');
export function sideNavigation(r,groups){
 if(r.type==='root')return '';
 const parent=r.type==='topic'?rows.find(t=>t.type==='domain'&&t.route===r.parent):r;
 const label=r.type==='topic'?'Browse this arc':'Browse arcs';
 const body=r.type==='topic'?'<p class="nav-back"><a href="'+esc(url(rows[0])+'#knowledge-discovery')+'">All arcs</a></p><p class="nav-parent">'+link(parent)+'</p>'+groupList(groups.get(parent.id)||[{label:null,items:topics(parent)}],r):groupList([{label:null,items:domains()}],r);
 return '<nav class="domain-sidebar" aria-label="Arc navigation"><details data-desktop-open="domain"><summary>'+label+'</summary><div class="sidebar-content">'+body+'</div></details></nav>';
}
export function presentContent(r,$,groups){
 const source=$.html()||'';let body=load(source,null,false);
 if(r.type==='root'){
  if(body('[id="knowledge-discovery"]').length)throw Error('Generated discovery ID conflicts with authored content: '+r.id);
  const heading=body.root().children('h2#knowledge-architecture');
  const list=heading.nextAll('ul').first();
  const actual=list.find('a[href]').map((_,e)=>body(e).attr('href')).get();
  const expected=domains().map(url);
  if(heading.length!==1||list.length!==1||JSON.stringify(actual)!==JSON.stringify(expected))throw Error('Authored root Arc navigation mismatch: '+r.id);
  const headingHtml=heading.toString(),listHtml=list.toString(),start=source.indexOf(headingHtml),listStart=source.indexOf(listHtml,start+headingHtml.length);
  if(start<0||listStart<0)throw Error('Authored root Arc markup mismatch: '+r.id);
  const end=listStart+listHtml.length;
  // Wrap the exact serialized range, including inter-element whitespace, so unwrapping preserves authored fidelity.
  body=load(source.slice(0,start)+'<nav id="knowledge-discovery" class="knowledge-discovery domain-discovery" aria-label="Knowledge navigation" data-authored-navigation="1">'+source.slice(start,end)+'</nav>'+source.slice(end),null,false);
 }else if(r.type==='domain'){
  const children=r.type==='root'?domains():topics(r);
  const sets=r.type==='root'?[{label:null,items:children}]:(groups.get(r.id)||[{label:null,items:children}]);
  const discovery='<nav class="knowledge-discovery '+(r.type==='root'?'domain-discovery':'topic-discovery')+'" aria-label="Knowledge navigation" data-generated-navigation="1"><h2 id="knowledge-discovery">'+(r.type==='root'?'Explore knowledge arcs':'Explore chapters')+'</h2>'+groupList(sets,r)+'</nav>';
  if(body('[id="knowledge-discovery"]').length)throw Error('Generated discovery ID conflicts with authored content: '+r.id);
  const h2=body.root().children('h2').toArray();
  const purpose=r.type==='root'?0:h2.findIndex(e=>body(e).text().trim()==='Domain Purpose');
  const next=purpose>=0?h2[purpose+1]:null;
  if(next)body(next).before(discovery);else body.root().prepend(discovery);
 }
 const rendered=body.html()||'';
 body('[data-generated-navigation="1"]').remove();
 const authored=body('[data-authored-navigation="1"]');if(authored.length)authored.replaceWith(authored.contents());
 if(body.html()!==source)throw Error('Presentation altered authored document: '+r.id);
 return '<div class="knowledge-content">'+rendered+'</div>';
}
export function utilityBody(content){return siteHeader()+'<div class="utility-frame"><main id="main" tabindex="-1">'+content+'</main></div>'+siteFooter()}
