import {rows,base,origin,esc,url,link} from './inventory.mjs';
import {toc,schema} from './features.mjs';
import {socialModel,renderSocialHead} from './social-head.mjs';
export function page(r,$,description,titleOverride){
 const children=rows.filter(t=>r.type==='root'?t.type==='domain':r.type==='domain'&&t.type==='topic'&&t.parent===r.route);
 const parent=rows.find(t=>t.type==='domain'&&t.route===r.parent);
 const crumb=r.type==='root'?'':'<nav aria-label="Breadcrumb"><ol><li>'+link(rows[0])+'</li>'+(r.type==='topic'?'<li>'+link(parent)+'</li>':'')+'<li aria-current="page">'+esc(r.title)+'</li></ol></nav>';
 const verification=r.type==='root'&&origin==='https://k41x0.github.io'&&base==='/SEO-Playbook'?'<meta name="google-site-verification" content="Er9ANId3K6sXEe1Z2nbrJC1qiZBqE7Qknp1RS0HwSyk">':'';
 return '<!doctype html><html lang="en" prefix="og: https://ogp.me/ns#"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(titleOverride||r.title+' | SEO-Playbook')+'</title>'+(description?'<meta name="description" content="'+esc(description)+'">':'')+'<link rel="canonical" href="'+esc(origin+url(r))+'"><link rel="stylesheet" href="'+base+'/assets/site.css">'+($('.katex').length?'<link rel="stylesheet" href="'+base+'/assets/katex/katex.min.css">':'')+'' +verification+renderSocialHead(socialModel(r,{title:titleOverride,description},origin,base))+schema(r,description)+'</head><body><a class="skip" href="#main">Skip to content</a><header>'+link(rows[0])+' <a href="'+base+'/search/">Search</a></header>'+crumb+'<main id="main" tabindex="-1"><h1>'+esc(r.title)+'</h1>'+toc($)+$.html()+(children.length?'<nav aria-label="Knowledge navigation"><h2>Explore</h2><ul>'+children.map(t=>'<li>'+link(t)+'</li>').join('')+'</ul></nav>':'')+'</main><footer>'+link(rows[0])+'</footer></body></html>';
}
