import {attachMeasurement} from './measurement-browser.mjs';
import {productionOrigin,productionBase} from './measurement-contract.mjs';
// Google transport requires explicit opt-in in production and test builds.
if(location.origin===productionOrigin&&location.pathname.startsWith(productionBase)){
 const automatic=document.querySelector('script[data-measurement-production="1"]')?.dataset.measurementProvider==='GTM-WGLH96J6';
 if(automatic){
  window.dataLayer=window.dataLayer||[];
  function tag(){window.dataLayer.push(arguments)}
  tag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
  tag('set','ads_data_redaction',true);
  tag('set','allow_google_signals',false);
  tag('set','allow_ad_personalization_signals',false);
  window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});
  const script=document.createElement('script');script.async=true;script.referrerPolicy='no-referrer';script.src='https://www.googletagmanager.com/gtm.js?id=GTM-WGLH96J6';document.head.append(script);
  const disclosure=document.createElement('p');disclosure.textContent='This site loads Google Tag Manager for website measurement. Analytics and advertising storage are denied by default. Google may receive limited network and cookieless measurement signals. ';const link=document.createElement('a');link.href='https://policies.google.com/privacy';link.textContent='Google Privacy Policy';disclosure.append(link);document.body.append(disclosure);
  try{
   const response=await fetch(productionBase+'assets/measurement-config.json',{credentials:'omit',referrerPolicy:'no-referrer'});
   if(!response.ok)throw Error('configuration unavailable');
   const config=await response.json();
   attachMeasurement({document,location,...config,consent:()=>true,send:payload=>window.dataLayer.push({page_type:null,domain_id:null,navigation_type:null,destination_path:null,result_count:null,reference_domain:null,...payload,page_location:location.origin+location.pathname,page_referrer:''})});
  }catch{/* Measurement failure must not impair content. */}
 }else{
 const panel=document.createElement('section'),button=document.createElement('button'),notice=document.createElement('p');
 panel.setAttribute('aria-label','Optional measurement preview');
 notice.textContent='Measurement preview: optional local event testing. No analytics data is sent to Google.';
 button.type='button';button.textContent='Enable local measurement preview';button.disabled=true;
 panel.append(notice,button);document.body.append(panel);
 let allowed=false,loaded=false;
 const testId=document.querySelector('script[data-measurement-provider]')?.dataset.measurementProvider;
 const production=document.querySelector('script[data-measurement-production="1"]')?.dataset.measurementProvider==='GTM-WGLH96J6';
 const provider=production||/^GTM-[A-Z0-9]+$/.test(testId||'')&&testId!=='GTM-WGLH96J6';
 function google(payload){
  if(!allowed)return;
  window.dataLayer=window.dataLayer||[];
  function tag(){window.dataLayer.push(arguments)}
  if(!loaded){loaded=true;tag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});tag('consent','update',{analytics_storage:'granted'});window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});const script=document.createElement('script');script.async=true;script.referrerPolicy='no-referrer';script.src='https://www.googletagmanager.com/gtm.js?id='+testId;document.head.append(script);}
  window.dataLayer.push({...payload,page_location:location.origin+location.pathname,page_referrer:''});
 }
 try{
  const response=await fetch(productionBase+'assets/measurement-config.json',{credentials:'omit',referrerPolicy:'no-referrer'});
  if(!response.ok)throw Error('configuration unavailable');
  const config=await response.json();
  attachMeasurement({document,location,...config,consent:()=>allowed,send:payload=>{document.dispatchEvent(new CustomEvent('measurement-preview',{detail:payload}));if(provider)google(payload)}});
  if(provider)button.textContent=production?'Enable optional analytics':'Enable Google Analytics test';
  if(production)notice.textContent='Optional analytics sends measurement data to Google. Enable only if you agree; you can disable it again on this page.';
  else if(provider)notice.textContent='Google Analytics test: enabling sends measurement data to Google. Use only in an authorized test environment.';
  button.disabled=false;
  button.addEventListener('click',()=>{allowed=!allowed;if(provider&&loaded)(function(){window.dataLayer.push(arguments)})('consent','update',{analytics_storage:allowed?'granted':'denied'});button.textContent=allowed?(production?'Disable optional analytics':provider?'Disable Google Analytics test':'Disable local measurement preview'):(production?'Enable optional analytics':provider?'Enable Google Analytics test':'Enable local measurement preview');document.dispatchEvent(new Event('measurement-consent-change'))});
 }catch{notice.textContent='Measurement preview unavailable.'}
 }
}
