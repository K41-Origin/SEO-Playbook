import {attachMeasurement} from './measurement-browser.mjs';
import {productionOrigin,productionBase} from './measurement-contract.mjs';
// Candidate only. No external requests, cookies or persistent identifiers.
if(location.origin===productionOrigin&&location.pathname.startsWith(productionBase)){
 const panel=document.createElement('section'),button=document.createElement('button'),notice=document.createElement('p');
 panel.setAttribute('aria-label','Optional measurement preview');
 notice.textContent='Measurement preview: optional local event testing. No analytics data is sent to Google.';
 button.type='button';button.textContent='Enable local measurement preview';button.disabled=true;
 panel.append(notice,button);document.body.append(panel);
 let allowed=false;
 try{
  const response=await fetch(productionBase+'assets/measurement-config.json',{credentials:'omit',referrerPolicy:'no-referrer'});
  if(!response.ok)throw Error('configuration unavailable');
  const config=await response.json();
  attachMeasurement({document,location,...config,consent:()=>allowed,send:payload=>document.dispatchEvent(new CustomEvent('measurement-preview',{detail:payload}))});
  button.disabled=false;
  button.addEventListener('click',()=>{allowed=!allowed;button.textContent=allowed?'Disable local measurement preview':'Enable local measurement preview';document.dispatchEvent(new Event('measurement-consent-change'))});
 }catch{notice.textContent='Measurement preview unavailable.'}
}
