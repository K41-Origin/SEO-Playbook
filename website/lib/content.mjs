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
if(r.id==='topic:01.1'){
 const aliases={"2-what-is-the-goal-of-seo":"2-what-is-the-purpose-of-seo","3-how-does-seo-work-in-the-search-ecosystem":"3-how-does-seo-work","4-seo-and-organic-search":"5-seo-vs-paid-search","5-what-does-seo-include":"6-what-does-seo-include","seo-and-generative-ai-search":"7-is-seo-still-relevant-in-ai-powered-search","6-what-seo-is-not":"8-common-seo-misconceptions","seo-is-not-a-ranking-guarantee":"seo-guarantees-rankings","seo-is-not-just-keyword-placement":"seo-is-just-keywords-and-backlinks","seo-is-not-buying-organic-rankings":"5-seo-vs-paid-search","seo-is-not-unlimited-manipulation":"seo-is-manipulating-search-engines","seo-is-not-a-one-time-task":"seo-is-a-one-time-task","7-mental-model-seo-as-a-connection":"9-a-practical-mental-model-for-seo","related-topics":"related-chapters"};
 for(const [alias,target] of Object.entries(aliases)){
  const heading=$('h2[id="'+target+'"],h3[id="'+target+'"]');
  if(heading.length!==1||$('[id="'+alias+'"]').length)throw Error('Chapter 01.1 compatibility anchor mismatch: '+alias);
  heading.before('<span id="'+alias+'" data-legacy-anchor="1"></span>');
 }
}
if(r.id==='topic:01.2'){
 const aliases={"2-search-visibility-is-not-ranking":"2-search-visibility-vs-rankings","4-dimensions-that-provide-visibility-context":"4-search-visibility-depends-on-context","5-query-visibility-and-page-visibility":"4-search-visibility-depends-on-context","social-and-video-platform-visibility-in-google-search":"page-visibility","6-search-visibility-in-a-changing-serp":"5-search-visibility-beyond-traditional-rankings","7-how-to-read-search-visibility-changes":"6-how-to-interpret-search-visibility-changes","do-not-compare-periods-carelessly":"6-how-to-interpret-search-visibility-changes","8-search-visibility-data-limitations":"7-search-visibility-data-has-limitations","9-search-visibility-and-seo-value":"8-why-search-visibility-matters","related-topics":"related-chapters"};
 for(const [alias,target] of Object.entries(aliases)){
  const heading=$('h2[id="'+target+'"],h3[id="'+target+'"]');
  if(heading.length!==1||$('[id="'+alias+'"]').length)throw Error('Chapter 01.2 compatibility anchor mismatch: '+alias);
  heading.before('<span id="'+alias+'" data-legacy-anchor="1"></span>');
 }
}
if(r.id==='topic:01.3'){
 const aliases={"2-the-main-participants":"2-who-participates-in-the-seo-ecosystem","3-how-the-participants-connect":"3-how-the-seo-ecosystem-works","33-incentives-are-not-identical":"4-why-the-participants-have-different-interests","4-the-search-ecosystem-is-not-just-google":"5-the-search-ecosystem-is-not-just-google","5-organic-search-paid-search-and-other-discovery-channels":"6-seo-and-other-digital-discovery-channels","6-where-seo-fits-in-the-ecosystem":"7-where-seo-fits-in-the-ecosystem","7-common-misunderstandings":"7-where-seo-fits-in-the-ecosystem","seo-is-just-about-google":"5-the-search-ecosystem-is-not-just-google","the-seo-team-controls-everything-that-affects-rankings":"33-responsibilities-and-dependencies","more-tools-mean-better-seo":"27-tools-data-and-measurement-providers","paid-ads-improve-organic-rankings":"29-advertisers-and-paid-media-platforms","every-search-platform-works-like-google":"5-the-search-ecosystem-is-not-just-google","every-user-interaction-is-a-ranking-signal":"32-feedback-and-measurement-flow","related-topics":"related-chapters"};
 for(const [alias,target] of Object.entries(aliases)){
  const heading=$('h2[id="'+target+'"],h3[id="'+target+'"]');
  if(heading.length!==1||$('[id="'+alias+'"]').length)throw Error('Chapter 01.3 compatibility anchor mismatch: '+alias);
  heading.before('<span id="'+alias+'" data-legacy-anchor="1"></span>');
 }
}
return $;
}
