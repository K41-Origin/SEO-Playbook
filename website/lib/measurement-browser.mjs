import {createMeasurementContract,productionOrigin,productionBase} from './measurement-contract.mjs';
// No provider loader. A reviewed transport and consent decision are required.
export function attachMeasurement({document,location,inventory,referenceDomains=[],send,consent}){
 if(location.origin!==productionOrigin||!location.pathname.startsWith(productionBase)||typeof send!=='function'||typeof consent!=='function')return ()=>{};
 const event=createMeasurementContract(inventory,referenceDomains);
 let viewed=false;
 function emit(name,input={}){
  try{const payload=event(name,location.href,input,consent()===true);if(payload){send(payload);return true}}catch{}return false;
 }
 function view(){if(!viewed)viewed=emit('page_view')}
 function click(e){
  if(e.defaultPrevented||e.button!==0)return;
  const a=e.target?.closest?.('a[href]');if(!a)return;
  let u;try{u=new URL(a.href,location.href)}catch{return}
  if(u.origin===productionOrigin){
   if(u.pathname===location.pathname)return;
   if(a.closest('#results'))emit('knowledge_search_select',{destination_path:u.pathname});
   else emit('knowledge_navigation',{destination_path:u.pathname,navigation_type:a.closest('header,footer,nav')?'structural':'contextual'});
  }else if(u.protocol==='https:'||u.protocol==='http:')emit('reference_click',{reference_domain:u.hostname});
 }
 function search(e){emit('knowledge_search',{result_count:e.detail?.result_count})}
 document.addEventListener('click',click);
 document.addEventListener('knowledge-search-complete',search);
 document.addEventListener('measurement-consent-change',view);
 view();
 return ()=>{document.removeEventListener('click',click);document.removeEventListener('knowledge-search-complete',search);document.removeEventListener('measurement-consent-change',view)};
}
