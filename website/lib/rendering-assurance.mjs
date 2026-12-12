import crypto from 'node:crypto';
import {load} from 'cheerio';

export const QA05_VIEWPORTS=Object.freeze([
  {name:'narrow-mobile',width:320,height:720},
  {name:'mobile',width:390,height:844},
  {name:'tablet',width:768,height:1024},
  {name:'desktop',width:1280,height:800}
]);
export const hash=value=>crypto.createHash('sha256').update(value).digest('hex');
const clean=value=>String(value??'').replace(/\s+/g,' ').trim();
export function semanticSnapshot(html){
  const $=load(html), main=$('main').first();
  const script=$('script[type="application/ld+json"]').map((_,el)=>$(el).html()).get();
  return {
    main:clean(main.text()),
    headings:main.find('h1,h2,h3,h4,h5,h6').toArray().map(el=>[el.tagName,clean($(el).text())]),
    links:main.find('a[href]').map((_,el)=>$(el).attr('href')).get(),
    title:clean($('head title').first().text()),
    description:$('head meta[name="description"]').attr('content')??null,
    canonical:$('head link[rel="canonical"]').attr('href')??null,
    robots:$('head meta[name="robots"]').attr('content')??null,
    language:$('html').attr('lang')??null,
    schema:script.map(v=>{try{return JSON.parse(v)}catch{return {invalid:true}}})
  };
}
export function compareSnapshots(source,rendered){
  const keys=Object.keys(source);
  return keys.filter(key=>JSON.stringify(source[key])!==JSON.stringify(rendered[key]));
}
export function emptyHeaders(html){
  const $=load(html);
  return $('th').toArray().filter(el=>!clean($(el).text())&&!$(el).attr('aria-label')&&!$(el).attr('aria-labelledby')&&$(el).attr('aria-hidden')!=='true').length;
}
export function auditKeyboard(sequence){
  return sequence.length>0&&sequence.some(item=>item.skip)&&sequence.every(item=>item.visible&&item.inViewport);
}
