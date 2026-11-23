'use strict';
(() => {
 const q=window.matchMedia('(max-width: 900px)'),sidebar=document.getElementById('sidebar'),menu=document.getElementById('menu'),close=document.getElementById('mobile-menu-close'),backdrop=document.getElementById('mobile-menu-backdrop'),nav=document.getElementById('mobile-nav'),more=document.getElementById('mobile-more'),app=document.querySelector('.app');
 if(!sidebar||!menu||!nav)return;
 let opener=menu;
 function applyState(){const open=q.matches&&sidebar.classList.contains('open');menu.setAttribute('aria-expanded',String(open));more.setAttribute('aria-expanded',String(open));backdrop.hidden=!open;document.body.classList.toggle('mobile-menu-open',open);app.inert=open;nav.inert=open;sidebar.inert=q.matches&&!open;
  if(q.matches){sidebar.setAttribute('aria-hidden',String(!open));sidebar.setAttribute('role','dialog');sidebar.setAttribute('aria-label','Menu de navegação');if(open)sidebar.setAttribute('aria-modal','true');else sidebar.removeAttribute('aria-modal');}
  else{sidebar.removeAttribute('aria-hidden');sidebar.removeAttribute('role');sidebar.removeAttribute('aria-modal');}
 }
 function setMenu(open,restore=true){if(!q.matches)return;if(open){opener=document.activeElement;sidebar.classList.add('open');applyState();close.focus();}else{sidebar.classList.remove('open');applyState();if(restore)opener?.focus();}}
 menu.onclick=()=>setMenu(!sidebar.classList.contains('open'));more.onclick=()=>setMenu(true);close.onclick=()=>setMenu(false);backdrop.onclick=()=>setMenu(false);
 document.addEventListener('keydown',e=>{if(!q.matches||!sidebar.classList.contains('open'))return;if(e.key==='Escape'){e.preventDefault();setMenu(false);}if(e.key==='Tab'){const items=[...sidebar.querySelectorAll('button:not([disabled]),a[href]')].filter(el=>el.getClientRects().length);const first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
 function active(hash){let found=false;for(const a of nav.querySelectorAll('a[href]')){const on=a.hash===hash;a.classList.toggle('active',on);if(on)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');found ||= on;}more.classList.toggle('active',!found);}
 function go(e){const anchor=e.currentTarget,target=document.getElementById(anchor.hash.slice(1));if(!target)return;setMenu(false,false);active(anchor.hash);if(q.matches){target.setAttribute('tabindex','-1');target.focus({preventScroll:true});}}
 sidebar.querySelectorAll('.nav-link[href^="#"]').forEach(a=>a.addEventListener('click',go));nav.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',go));
 new MutationObserver(applyState).observe(sidebar,{attributes:true,attributeFilter:['class']});
 const details=document.getElementById('map-insight-details');
 function layout(){if(!q.matches)sidebar.classList.remove('open');applyState();if(details)details.open=!q.matches;window.dispatchEvent(new Event('resize'));}
 q.addEventListener('change',layout);layout();
 window.addEventListener('hashchange',()=>active(location.hash||'#inicio'));active(location.hash||'#inicio');
 if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{const shown=entries.filter(e=>e.isIntersecting).sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top);if(shown.length)active('#'+shown[0].target.id);},{rootMargin:'-90px 0px -55% 0px'});document.querySelectorAll('main>section[id]').forEach(s=>observer.observe(s));}
 function keyboard(){const typing=/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||'');document.body.classList.toggle('keyboard-open',!!(q.matches&&typing&&window.visualViewport&&window.innerHeight-window.visualViewport.height>150));}
 window.visualViewport?.addEventListener('resize',keyboard);document.addEventListener('focusin',keyboard);document.addEventListener('focusout',()=>setTimeout(keyboard,100));
 const rows=document.getElementById('sector-rows');function labelRows(){if(!rows)return;for(const row of rows.rows||[]){row.setAttribute('role','row');[...row.cells].forEach((cell,i)=>{cell.dataset.label=['Município e localização','Processo','Grau de risco','Levantamento','Ações'][i]||'';cell.setAttribute('role','cell');});}}
 if(rows){rows.setAttribute('role','rowgroup');rows.closest('table').setAttribute('role','table');new MutationObserver(labelRows).observe(rows,{childList:true});labelRows();}
 for(const e of document.querySelectorAll('.entity-scroll')){e.tabIndex=0;e.setAttribute('role','region');e.setAttribute('aria-label','Registros do banco de dados. Deslize para ver as colunas.');}
})();
