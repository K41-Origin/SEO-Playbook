import test from 'node:test';
import assert from 'node:assert/strict';
import {load} from 'cheerio';
import {rows,url} from './lib/inventory.mjs';
import {renderContent} from './lib/content.mjs';
import {page} from './lib/template.mjs';
import {loadMetadata} from './lib/metadata.mjs';
import {groupTopics,topics,presentContent,restoreAuthoredContent,footerPages} from './lib/presentation.mjs';
const domain=rows.find(r=>r.id==='domain:07'),children=topics(domain);
test('public groups cover actual domain inventory exactly, ambiguous mappings fall back',async()=>{
 const groups=groupTopics(await renderContent(domain),children);
 assert.equal(groups.length,3);assert.deepEqual(groups.flatMap(g=>g.items.map(t=>t.id)).sort(),children.map(t=>t.id).sort());
 const incomplete=load('<h3>Group A — Example</h3><p><a href="'+url(children[0])+'">Only one</a></p>',null,false);
 assert.equal(groupTopics(incomplete,children)[0].label,null);assert.equal(groupTopics(incomplete,children)[0].items.length,children.length);
});
test('all three page roles preserve actual rendered authored nodes, anchors and metadata',async()=>{
 const {metadata}=loadMetadata(rows),groups=new Map([[domain.id,groupTopics(await renderContent(domain),children)]]);
 for(const r of [rows[0],domain,children.find(t=>t.id==='topic:07.5')]){
  const content=await renderContent(r),original=content.html(),$=load(page(r,content,metadata[r.id].description,metadata[r.id].title,groups));
  assert.equal($('main h1').text(),r.title);assert.equal($('main').length,1);
  assert.equal($('head meta[name=description]').attr('content'),metadata[r.id].description);
  assert.equal($('header nav').length,0);
  assert.equal($('header .site-brand').text(),'k41');
  assert.equal($('header .site-brand').attr('href'),url(rows[0]));
  assert.equal($('header .site-brand').attr('aria-label'),'k41 — SEO Playbook home');
  assert.equal($('header a').length,1);
  assert.equal($('[data-generated-search-link] a').length,r.type==='root'?1:0);
  assert.equal($('nav.domain-sidebar').length,r.type==='root'?0:1);
  if(r.type==='topic')assert.equal($('nav.domain-sidebar a[aria-current=page]').attr('href'),url(r));
  assert.deepEqual($('footer a[href]').map((_,e)=>$(e).text()).get(),footerPages.map(p=>p.title));
  assert.deepEqual($('footer a[href]').map((_,e)=>$(e).attr('href')).get(),footerPages.map(p=>url(rows[0])+p.route));
  const authored=$('.knowledge-content [data-authored-navigation="1"]');
  if(r.type==='root'){
   assert.equal(authored.length,1);
   assert.equal($('[data-generated-search-link] a').attr('href'),url(rows[0])+'search/');
   assert.equal($('head title').text(),'SEO Playbook: Probably Not Another SEO Guru Guide by k41');
   assert.equal($('main h1').text(),'SEO Playbook: Probably Not Another SEO Guru Guide by k41');
   assert.equal($('head meta[name=description]').attr('content'),'SEO Playbook by k41 is an evidence-driven knowledge base for search engine optimization (SEO), search engines, information retrieval, and AI-powered search.');
   assert.deepEqual(authored.find('a[href]').map((_,e)=>$(e).attr('href')).get(),rows.filter(t=>t.type==='domain').map(url));
   assert.equal($('.knowledge-content a[href="'+url(rows.find(t=>t.id==='domain:01'))+'"]').length,1);
   for(const arc of rows.filter(t=>t.type==='domain')){
    const number=arc.id.split(':')[1],a=authored.find('a[href="'+url(arc)+'"]');
    assert.equal(a.find('.arc-number').text(),'Arc '+number);
    assert.equal(a.find('.arc-title').text(),arc.title.replace(/^(?:Domain\s+|Arc\s+)?\d{2}\s*[—–:-]\s*/i,''));
    assert.equal($('#'+a.attr('aria-describedby')).text(),metadata[arc.id].description);
   }
  }
  restoreAuthoredContent($,$('.knowledge-content'));
  assert.equal($('.knowledge-content').html(),original);
 }
});
test('generated discovery ID collision fails closed',()=>{
 assert.throws(()=>presentContent(rows[0],load('<h2 id="knowledge-discovery">Existing</h2>',null,false),new Map()),/conflicts/);
});
