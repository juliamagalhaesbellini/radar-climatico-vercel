/* V10 — mantém a área do Leaflet sincronizada com o tamanho real do mapa. */
(()=>{'use strict';
  const mapEl=document.getElementById('map'),wrap=document.getElementById('map-wrap'),explore=document.getElementById('explorar');
  if(!mapEl||!wrap||!explore)return;
  let map=null,resizeHandle=0,attempt=0,lastWidth=0,lastHeight=0;
  function resize(force=false){
    const m=window.RadarApp?.map?.();
    if(!m||!mapEl.getClientRects().length)return;
    map=m;const w=Math.round(mapEl.getBoundingClientRect().width),h=Math.round(mapEl.getBoundingClientRect().height);
    if(!w||!h)return;
    if(force||w!==lastWidth||h!==lastHeight){lastWidth=w;lastHeight=h;m.invalidateSize({pan:false,animate:false});}
  }
  function queue(force=false){cancelAnimationFrame(resizeHandle);resizeHandle=requestAnimationFrame(()=>resize(force));}
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(()=>queue(true)):null;
  observer?.observe(mapEl);observer?.observe(wrap);
  if(typeof IntersectionObserver==='function'){
    const iv=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){
      queue(true);setTimeout(()=>queue(true),220);setTimeout(()=>queue(true),750);
    }},{threshold:[0,.01,.2]});iv.observe(explore);
  }
  window.addEventListener('resize',()=>queue(true),{passive:true});
  window.addEventListener('pageshow',()=>queue(true));
  window.addEventListener('hashchange',()=>{if(location.hash==='#explorar')setTimeout(()=>queue(true),150)});
  for(const btn of document.querySelectorAll('[data-base]'))btn.addEventListener('click',()=>setTimeout(()=>queue(true),170));
  document.getElementById('fullscreen')?.addEventListener('click',()=>setTimeout(()=>queue(true),200));
  document.fonts?.ready?.then(()=>queue(true)).catch(()=>{});
  // Wait until app.js has finished loading the municipality data and instantiating Leaflet.
  const poll=setInterval(()=>{if(window.RadarApp?.map?.()){clearInterval(poll);queue(true);setTimeout(()=>queue(true),1000);}else if(++attempt>35)clearInterval(poll)},200);
})();
