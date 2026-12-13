import {attachMeasurement} from './measurement-browser.mjs';
import {productionOrigin,productionBase,measurementId} from './measurement-contract.mjs';
// Google transport is available only in an explicit provider-test build.
if(location.origin===productionOrigin&&location.pathname.startsWith(productionBase)){
 const panel=document.createElement('section'),button=document.createElement('button'),notice=document.createElement('p');
 panel.setAttribute('aria-label','Optional measurement preview');
 notice.textContent='Measurement preview: optional local event testing. No analytics data is sent to Google.';
 button.type='button';button.textContent='Enable local measurement preview';button.disabled=true;
 panel.append(notice,button);document.body.append(panel);
 let allowed=false,loaded=false;
 const testId=document.querySelector('script[data-measurement-provider]')?.dataset.measurementProvider;
 const provider=/^G-[A-Z0-9]+$/.test(testId||'')&&testId!==measurementId;
 function google(payload){
  if(!allowed)return;
  window.dataLayer=window.dataLayer||[];
  const tag=(...args)=>window.dataLayer.push(args);
  if(!loaded){loaded=true;tag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});tag('consent','update',{analytics_storage:'granted'});tag('js',new Date());tag('config',testId,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:location.origin+location.pathname,page_referrer:''});const script=document.createElement('script');script.async=true;script.referrerPolicy='no-referrer';script.src='https://www.googletagmanager.com/gtag/js?id='+testId;document.head.append(script);}
  const {event,...params}=payload;tag('event',event,{...params,page_location:location.origin+location.pathname,page_referrer:''});
 }
 try{
  const response=await fetch(productionBase+'assets/measurement-config.json',{credentials:'omit',referrerPolicy:'no-referrer'});
  if(!response.ok)throw Error('configuration unavailable');
  const config=await response.json();
  attachMeasurement({document,location,...config,consent:()=>allowed,send:payload=>{document.dispatchEvent(new CustomEvent('measurement-preview',{detail:payload}));if(provider)google(payload)}});
  if(provider)button.textContent='Enable Google Analytics test';
  if(provider)notice.textContent='Google Analytics test: enabling sends measurement data to Google. Use only in an authorized test environment.';
  button.disabled=false;
  button.addEventListener('click',()=>{allowed=!allowed;if(provider&&loaded)window.dataLayer.push(['consent','update',{analytics_storage:allowed?'granted':'denied'}]);button.textContent=allowed?(provider?'Disable Google Analytics test':'Disable local measurement preview'):(provider?'Enable Google Analytics test':'Enable local measurement preview');document.dispatchEvent(new Event('measurement-consent-change'))});
 }catch{notice.textContent='Measurement preview unavailable.'}
}
