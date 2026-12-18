// Progressive enhancement only; all links and knowledge are delivered in HTML.
(()=>{for(const d of document.querySelectorAll('details[data-desktop-open]')){
 const media=matchMedia(d.dataset.desktopOpen==='toc'?'(min-width: 1200px)':'(min-width: 960px)');
 const update=()=>{d.open=media.matches};update();media.addEventListener('change',update);
 }
 const search=document.querySelector('.top-search');
 if(search)search.addEventListener('submit',event=>{event.preventDefault();const query=search.querySelector('input').value.trim();if(query)location.assign(search.action+'#q='+encodeURIComponent(query))});
 const clock=document.querySelector('.local-clock');
 if(clock){const formatter=new Intl.DateTimeFormat(undefined,{hour:'2-digit',minute:'2-digit',second:'2-digit'});const tick=()=>{const now=new Date();clock.textContent=formatter.format(now);clock.dateTime=now.toISOString();clock.hidden=false};tick();setInterval(tick,1000)}
 const links=[...document.querySelectorAll('nav.toc a[href^="#"]')];
 const pairs=links.map(a=>[a,document.getElementById(decodeURIComponent(a.hash.slice(1)))]).filter(([,h])=>h);
 if(!pairs.length)return;
 let pending=false,active=null;
 const update=()=>{pending=false;let next=pairs[0][0];for(const [a,h] of pairs){if(h.getBoundingClientRect().top<=100)next=a;else break}if(next===active)return;active?.removeAttribute('aria-current');next.setAttribute('aria-current','location');active=next};
 const schedule=()=>{if(!pending){pending=true;requestAnimationFrame(update)}};
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);schedule();
})();
