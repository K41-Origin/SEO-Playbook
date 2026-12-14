import path from 'node:path';
import {unified} from 'unified';
import parse from 'remark-parse';
import gfm from 'remark-gfm';
import math from 'remark-math';
import rehype from 'remark-rehype';
import katex from 'rehype-katex';
import slugger from 'rehype-slug';
import stringify from 'rehype-stringify';
import {visit} from 'unist-util-visit';
import {load} from 'cheerio';
import {map,url} from './inventory.mjs';
const processor=unified().use(parse).use(gfm).use(math).use(rehype).use(katex).use(slugger).use(stringify);
export async function renderContent(r){
 let fence=null;const source=r.body.split('\n').map(line=>{const m=line.match(/^\s*(\x60{3,}|~{3,})/);if(m){if(!fence)fence=m[1][0];else if(fence===m[1][0])fence=null;return line}return !fence&&/^\s*\\[\[\]]\s*$/.test(line)?'$$':line}).join('\n');
 const tree=processor.parse(source);const h=tree.children.findIndex(n=>n.type==='heading'&&n.depth===1);if(h>=0)tree.children.splice(h,1);
 visit(tree,['link','definition'],n=>{const [d,a]=n.url.split('#');if(!d.endsWith('.md'))return;const t=map.get(path.posix.normalize(path.posix.join(path.posix.dirname(r.f),d)));if(t)n.url=url(t)+(a?'#'+(t.type==='root'&&a==='domain-structure'?'knowledge-architecture':a):'')});
 visit(tree,'listItem',n=>{if(typeof n.checked==='boolean'){const p=n.children.find(x=>x.type==='paragraph');if(p)p.children.unshift({type:'text',value:n.checked?'[Checked] ':'[Unchecked] '});n.checked=null}});
 const $=load(processor.stringify(await processor.run(tree)),null,false);
 $('table').each((i,e)=>{
  $(e).find('thead th').attr('scope','col');
  const rowHeaders=new Set(['Retrieval status','Opportunity potential','Discovery power']);
  if(rowHeaders.has($(e).find('thead th').first().text().trim())){
    $(e).find('tbody tr').each((_,tr)=>{
      const cell=$(tr).children('td').first();
      if(cell.length)cell.replaceWith($('<th scope="row"></th>').html(cell.html()));
    });
  }
  $(e).wrap('<div class="scroll" role="region" aria-label="Scrollable table '+(i+1)+'" tabindex="0"></div>')});
 $('.katex-display,pre').each((i,e)=>{$(e).wrap('<div class="scroll" role="region" aria-label="Scrollable expression or code '+(i+1)+'" tabindex="0"></div>')});
if(r.type==='root'&&$('#knowledge-architecture').length===1&&!$('#repository-navigation').length)$('#knowledge-architecture').before('<span id="repository-navigation"></span>');
// Keep published Arc 01 fragments resolvable after the editorial restructure.
// These are compatibility targets, not extra headings or authored content.
if(r.id==='domain:01'){
 const aliases={'understand-before-you-optimize':'seo-fundamentals-a-conceptual-foundation','domain-purpose':'seo-fundamentals-a-conceptual-foundation','approach':'seo-fundamentals-a-conceptual-foundation','documentation-standards':'seo-fundamentals-a-conceptual-foundation','knowledge-structure':'knowledge-architecture','content-navigation':'knowledge-architecture','relationships-between-topics':'how-the-fundamentals-connect','scope-boundaries':'beyond-the-fundamentals'};
 // rehype-slug removes the full stop from the opening heading.
 for(const [alias,target] of Object.entries(aliases)){
  const heading=$('h2[id="'+target+'"]');
  if(heading.length!==1||$('[id="'+alias+'"]').length)throw Error('Arc 01 compatibility anchor mismatch: '+alias);
  heading.before('<span id="'+alias+'" data-legacy-anchor="1"></span>');
 }
}
return $;
}
