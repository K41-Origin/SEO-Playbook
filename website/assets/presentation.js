// Progressive enhancement only; all links and knowledge are delivered in HTML.
(()=>{for(const d of document.querySelectorAll('details[data-desktop-open]')){
 const media=matchMedia(d.dataset.desktopOpen==='toc'?'(min-width: 1200px)':'(min-width: 960px)');
 const update=()=>{d.open=media.matches};update();media.addEventListener('change',update);
 }
 const arcNav=document.querySelector('.domain-discovery[data-authored-navigation]');
 if(arcNav){
  const cards=[...arcNav.querySelectorAll('.arc-card')],touch=matchMedia('(hover: none), (pointer: coarse)');
  const syncHint=()=>arcNav.classList.toggle('arc-touch-preview',touch.matches);syncHint();touch.addEventListener('change',syncHint);
  const close=(card,dismiss=false)=>{card.removeAttribute('data-preview-open');if(dismiss)card.setAttribute('data-preview-dismissed','')};
  for(const card of cards){
   const link=card.querySelector('.arc-card-link');
   card.addEventListener('pointerleave',()=>{card.removeAttribute('data-preview-dismissed')});
   link.addEventListener('focus',()=>card.removeAttribute('data-preview-dismissed'));
   link.addEventListener('blur',()=>{if(!card.hasAttribute('data-preview-open'))card.removeAttribute('data-preview-dismissed')});
   link.addEventListener('click',event=>{
    const isTouch=event.pointerType==='touch'||(touch.matches&&event.detail>0);
    if(!isTouch||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||event.button!==0)return;
    if(card.hasAttribute('data-preview-open'))return;
    event.preventDefault();
    for(const other of cards)if(other!==card)close(other,true);
    card.removeAttribute('data-preview-dismissed');card.setAttribute('data-preview-open','');
   });
  }
  document.addEventListener('pointerdown',event=>{for(const card of cards)if(!card.contains(event.target))close(card)});
  document.addEventListener('keydown',event=>{
   if(event.key==='Escape')for(const card of cards)close(card,true);
  });
 }
 const links=[...document.querySelectorAll('nav.toc a[href^="#"]')];
 const pairs=links.map(a=>[a,document.getElementById(decodeURIComponent(a.hash.slice(1)))]).filter(([,h])=>h);
 if(!pairs.length)return;
 let pending=false,active=null;
 const update=()=>{pending=false;let next=pairs[0][0];for(const [a,h] of pairs){if(h.getBoundingClientRect().top<=100)next=a;else break}if(next===active)return;active?.removeAttribute('aria-current');next.setAttribute('aria-current','location');active=next};
 const schedule=()=>{if(!pending){pending=true;requestAnimationFrame(update)}};
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);schedule();
})();
