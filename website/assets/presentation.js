// Progressive enhancement only; all links and knowledge are delivered in HTML.
(()=>{for(const d of document.querySelectorAll('details[data-desktop-open]')){
 const media=matchMedia(d.dataset.desktopOpen==='toc'?'(min-width: 1200px)':'(min-width: 960px)');
 const update=()=>{d.open=media.matches};update();media.addEventListener('change',update);
 }
 const links=[...document.querySelectorAll('nav.toc a[href^="#"]')];
 const pairs=links.map(a=>[a,document.getElementById(decodeURIComponent(a.hash.slice(1)))]).filter(([,h])=>h);
 if(!pairs.length)return;
 let pending=false,active=null;
 const update=()=>{pending=false;let next=pairs[0][0];for(const [a,h] of pairs){if(h.getBoundingClientRect().top<=100)next=a;else break}if(next===active)return;active?.removeAttribute('aria-current');next.setAttribute('aria-current','location');active=next};
 const schedule=()=>{if(!pending){pending=true;requestAnimationFrame(update)}};
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);schedule();
})();
