import fs from 'node:fs';
import path from 'node:path';
import {chromium} from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import {semanticSnapshot,compareSnapshots,emptyHeaders,QA05_VIEWPORTS} from './lib/rendering-assurance.mjs';

const base=process.env.BASE??'/SEO-Playbook';
const rows=JSON.parse(fs.readFileSync('inventory.json','utf8'));
const issues=[];
const add=(type,route,detail)=>issues.push({type,route,...(detail?{detail}: {})});
const report={scope:'generated-artifact-browser',browser:'chromium',viewports:QA05_VIEWPORTS,resources:rows.length,checks:0,issues};
const root=path.resolve('dist');
const server=(await import('node:http')).createServer((request,response)=>{
  const url=new URL(request.url,'http://localhost');
  if(!url.pathname.startsWith(base+'/')){response.writeHead(404).end();return;}
  let rel=url.pathname.slice(base.length+1);
  let f=path.resolve(root,rel);
  if(!f.startsWith(root+path.sep)&&f!==root){response.writeHead(404).end();return;}
  if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');
  if(!fs.existsSync(f)||!fs.statSync(f).isFile()){response.writeHead(404).end();return;}
  const ext=path.extname(f);response.setHeader('Content-Type',({'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.woff2':'font/woff2'})[ext]??'application/octet-stream');response.end(fs.readFileSync(f));
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try {
 browser=await chromium.launch({headless:true});
 const port=server.address().port;
 // All published knowledge pages: compare DOM content and signals in JS enabled and disabled modes.
 // Wide viewport coverage and keyboard interaction use a representative root/domain/topic/Math/search matrix.
 const samples=[rows[0],rows.find(r=>r.type==='domain'),rows.find(r=>r.type==='topic'),...rows.filter(r=>r.route.includes('evaluation-metrics')).slice(0,1)].filter(Boolean);
 const sampleRoutes=new Set(samples.map(r=>r.route));
 for (const r of rows){
   const html=fs.readFileSync(path.join(root,r.route,'index.html'),'utf8');
   const source=semanticSnapshot(html);
   const count=emptyHeaders(html);
   if(count)add('empty-table-header',r.route,String(count));
   for(const enabled of [false,true]){
    const context=await browser.newContext({javaScriptEnabled:enabled,viewport:{width:390,height:844}});
    const page=await context.newPage();
    const failures=[];
    page.on('pageerror',e=>failures.push('pageerror:'+e.message));
    page.on('requestfailed',req=>failures.push('request:'+req.url()));
    page.on('response',res=>{if(res.status()>=400)failures.push('http-'+res.status()+':'+res.url())});
    const response=await page.goto('http://127.0.0.1:'+port+base+'/'+r.route,{waitUntil:'networkidle'});
    if(response?.status()!==200)add('navigation-status',r.route,String(response?.status()));
    const current=semanticSnapshot(await page.content());
    const drift=compareSnapshots(source,current);
    if(drift.length)add(enabled?'js-on-parity':'no-js-parity',r.route,drift.join(','));
    if(failures.length)add(enabled?'js-on-resource':'no-js-resource',r.route,failures.join(';').slice(0,500));
    report.checks++;
    if(enabled&&sampleRoutes.has(r.route)){
      for(const viewport of QA05_VIEWPORTS){
        await page.setViewportSize({width:viewport.width,height:viewport.height});
        const geometry=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,mainVisible:!!document.querySelector('main')&&getComputedStyle(document.querySelector('main')).display!=='none'}));
        if(geometry.overflow)add('viewport-overflow',r.route,viewport.name);
        if(!geometry.mainVisible)add('main-hidden',r.route,viewport.name);
        const axe=await new AxeBuilder({page}).analyze();
        for(const violation of axe.violations)if(['critical','serious'].includes(violation.impact))add('axe-'+violation.id,r.route,viewport.name+':'+violation.nodes.length);
        report.checks++;
      }
      await page.setViewportSize({width:390,height:844});
      await page.keyboard.press('Tab');
      const skip=await page.evaluate(()=>({element:document.activeElement?.classList.contains('skip'),visible:!!document.activeElement&&getComputedStyle(document.activeElement).visibility!=='hidden'&&document.activeElement.getBoundingClientRect().left>=0}));
      if(!skip.element||!skip.visible)add('skip-link-focus',r.route);
      if(skip.element){await page.keyboard.press('Enter');const focus=await page.evaluate(()=>location.hash==='#main'||document.activeElement?.id==='main');if(!focus)add('skip-link-activation',r.route);}
      report.checks++;
    }
    await context.close();
   }
 }
 // Utility interaction and no-JS fallback are separate from knowledge-page parity.
 for(const enabled of [false,true]){
   const context=await browser.newContext({javaScriptEnabled:enabled});
   const page=await context.newPage();
   await page.goto('http://127.0.0.1:'+port+base+'/search/');
   if(enabled){
     await page.locator('#query').fill('semantic');
     await page.locator('#search button').click();
     try{await page.locator('#results a').first().waitFor({timeout:12000})}catch(e){add('search-interaction','search',e.message.slice(0,180))}
   } else if(!await page.locator('noscript').count())add('search-nojs','search');
   report.checks++;await context.close();
 }
} catch(e){add('browser-harness','all',e.stack?.slice(0,800)??String(e))}
finally {await browser?.close();await new Promise(resolve=>server.close(resolve));}
fs.writeFileSync('rendering-assurance.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({scope:report.scope,resources:report.resources,checks:report.checks,issueCount:issues.length,issues:issues.slice(0,15)},null,2));
if(issues.length)process.exitCode=1;
