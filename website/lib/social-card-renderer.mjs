import {chromium} from 'playwright';
import {CARD_WIDTH,CARD_HEIGHT,socialModel,inspectCard} from './social-head.mjs';
// Reuse the existing build/QA Chromium. No external assets, scripts, requests or private inputs.
export async function renderSocialCards(rows,metadata,origin,base,put){
 const browser=await chromium.launch({headless:true});
 try{
  const p=await browser.newPage({viewport:{width:CARD_WIDTH,height:CARD_HEIGHT},deviceScaleFactor:1});
  await p.route('**/*',route=>route.abort());
  await p.setContent('<!doctype html><html lang="en"><head><meta charset="utf-8"><style>*{box-sizing:border-box}html,body{margin:0;width:1200px;height:630px}body{font-family:Arial,sans-serif;color:#18212b;background:#fff;padding:72px 84px;display:flex;flex-direction:column;justify-content:space-between}header{font-size:30px;font-weight:700;letter-spacing:2px;color:#064e9b;border-bottom:3px solid #064e9b;padding-bottom:26px}main{height:345px;display:flex;align-items:center}h1{margin:0;font-size:64px;line-height:1.16;overflow-wrap:anywhere;font-weight:700;width:100%}footer{font-size:24px;color:#475569;border-top:1px solid #cbd5e1;padding-top:18px}</style></head><body><header>SEO-Playbook</header><main><h1></h1></main><footer>SEO Knowledge Base</footer></body></html>');
  for(const r of rows){
   const model=socialModel(r,metadata[r.id],origin,base);
   const fit=await p.evaluate(async label=>{
    const h=document.querySelector('h1'),m=document.querySelector('main');h.textContent=label;
    await document.fonts.ready;
    for(let size=64;size>=28;size-=2){
     h.style.fontSize=size+'px';
     if(h.getBoundingClientRect().height<=m.clientHeight&&h.scrollWidth<=m.clientWidth)return {ok:true,size};
    }
    return {ok:false};
   },model.label);
   if(!fit.ok)throw Error('Social card title does not fit: '+r.id);
   const png=await p.screenshot({type:'png',animations:'disabled',scale:'css'});
   inspectCard(png);put(model.cardPath,png);
  }
 }finally{await browser.close()}
}
