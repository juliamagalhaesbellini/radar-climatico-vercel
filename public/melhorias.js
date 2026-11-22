/* Radar Climático · interface complementar, não altera dados originais. */
(() => {'use strict';
const $=id=>document.getElementById(id);
const dialog=$('intro-dialog');
const showIntro=()=>{if(dialog&&!dialog.open&&typeof dialog.showModal==='function')dialog.showModal();};
$('intro-close')?.addEventListener('click',()=>{dialog.close();try{sessionStorage.setItem('radar-intro-2026-11','1');}catch{}});
$('show-intro')?.addEventListener('click',showIntro);
try{if(!sessionStorage.getItem('radar-intro-2026-11'))showIntro();}catch{}

const UF={AC:['Acre',-9.0,-70.0],AL:['Alagoas',-9.6,-36.8],AP:['Amapá',1.3,-51.7],AM:['Amazonas',-3.4,-64.6],BA:['Bahia',-12.5,-41.7],CE:['Ceará',-5.2,-39.5],DF:['Distrito Federal',-15.8,-47.9],ES:['Espírito Santo',-19.6,-40.5],GO:['Goiás',-16.1,-49.5],MA:['Maranhão',-5.0,-45.0],MT:['Mato Grosso',-12.6,-55.8],MS:['Mato Grosso do Sul',-20.8,-54.5],MG:['Minas Gerais',-18.5,-44.5],PA:['Pará',-3.5,-52.3],PB:['Paraíba',-7.1,-36.8],PR:['Paraná',-24.5,-51.6],PE:['Pernambuco',-8.5,-37.9],PI:['Piauí',-7.1,-42.8],RJ:['Rio de Janeiro',-22.0,-42.8],RN:['Rio Grande do Norte',-5.7,-36.5],RS:['Rio Grande do Sul',-30.0,-53.2],RO:['Rondônia',-10.8,-63.5],RR:['Roraima',2.3,-61.4],SC:['Santa Catarina',-27.2,-50.7],SP:['São Paulo',-22.9,-48.5],SE:['Sergipe',-10.6,-37.5],TO:['Tocantins',-10.2,-48.3]};
const south=new Set(['RS','SC','PR']),north=new Set(['AC','AM','AP','PA','RO','RR','TO']),northeast=new Set(['AL','BA','CE','MA','PB','PE','PI','RN','SE']);
const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
async function geocode(q){const r=await fetch('/api/destino/buscar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({q}),signal:AbortSignal.timeout(22000)});let data;try{data=await r.json();}catch{throw Error('Serviço de endereços temporariamente indisponível.');}if(!r.ok)throw Error(data.erro||'Não foi possível buscar o local.');return data.results||[];}

// Interactive geographic context for ENSO. The rectangle is the monitoring area, not a temperature map.
let pacific,brasil,placeMarker;
function tile(map){L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap contributors',maxZoom:18}).addTo(map);}
function createEnsoMaps(){if(!window.L)return;
 const pac=$('enso-pacific-map'),br=$('enso-brasil-map');
 if(pac&&!pacific){pacific=L.map(pac,{scrollWheelZoom:false,worldCopyJump:false,zoomControl:true,minZoom:2}).setView([0,-147],3);tile(pacific);
 L.rectangle([[-5,-170],[5,-120]],{color:'#dd7046',weight:3,fillColor:'#eeb47a',fillOpacity:.30}).addTo(pacific).bindPopup('Região Niño 3.4 · 5°N–5°S, 170°W–120°W');
 L.marker([6,-144]).addTo(pacific).bindTooltip('Área de monitoramento Niño 3.4');}
 if(br&&!brasil){brasil=L.map(br,{scrollWheelZoom:false,zoomControl:true,minZoom:3,maxZoom:17}).setView([-15,-52],4);tile(brasil);}
 setTimeout(()=>{pacific?.invalidateSize();brasil?.invalidateSize();},300);
}
function explainUF(uf,name){if(south.has(uf))return `Em episódios de El Niño, partes da Região Sul podem apresentar chuvas acima da média, sobretudo em certas épocas do ano. Em ${name}, acompanhe cheias, enxurradas, deslizamentos e avisos específicos.`;
 if(north.has(uf)||northeast.has(uf))return `Em alguns episódios de El Niño, partes do Norte e Nordeste podem ter redução das chuvas. Em ${name}, acompanhe estiagem, calor, disponibilidade de água e também alertas de chuva localizada.`;
 return `Em ${name}, os efeitos do El Niño variam segundo a estação, a área e outras condições atmosféricas. Não é possível inferir um risco municipal sem previsão e avisos datados.`;}
const sel=$('enso-uf');if(sel){for(const [uf,details] of Object.entries(UF).sort((a,b)=>a[1][0].localeCompare(b[1][0],'pt-BR'))){const o=make('option',details[0]);o.value=uf;sel.append(o);}
 sel.addEventListener('change',()=>{const uf=sel.value;if(!uf){$('enso-result').textContent='Selecione um estado para conhecer as tendências gerais do fenômeno.';return;}const [name,lat,lon]=UF[uf];$('enso-result').textContent=`${name}: ${explainUF(uf,name)} Tendência histórica, não diagnóstico do fenômeno atual e não previsão para uma rua.`;createEnsoMaps();if(brasil){brasil.setView([lat,lon],6);if(placeMarker)brasil.removeLayer(placeMarker);placeMarker=L.marker([lat,lon]).addTo(brasil).bindPopup(name+' · posição aproximada do estado').openPopup();$('enso-loc-status').textContent='Estado selecionado: '+name+'. O marcador representa um ponto de referência do estado, não um setor de risco.';}});
 $('enso-ver-cidade')?.addEventListener('click',async()=>{const name=$('enso-cidade').value.trim(),uf=sel.value;if(!uf){$('enso-loc-status').textContent='Selecione o estado primeiro.';return;}if(name.length<3){$('enso-loc-status').textContent='Digite pelo menos 3 letras da cidade.';return;}$('enso-loc-status').textContent='Localizando o município…';try{const rows=await geocode(name+', '+UF[uf][0]+', Brasil');const r=rows[0];if(!r)throw Error('Município não encontrado; confira a grafia.');createEnsoMaps();brasil.setView([r.lat,r.lon],10);if(placeMarker)brasil.removeLayer(placeMarker);placeMarker=L.marker([r.lat,r.lon]).addTo(brasil).bindPopup(r.name).openPopup();$('enso-loc-status').textContent='Localização aproximada: '+r.name+'. '+explainUF(uf,UF[uf][0])+' Confira alertas e previsão locais antes de tomar decisões.';const link=$('enso-to-destination');if(link){link.onclick=()=>{$('destination-query').value=name+', '+UF[uf][0];};}}catch(e){$('enso-loc-status').textContent=e.message+' Você ainda pode consultar as tendências por estado.';}});
}
const ensoEl=$('el-nino');if(ensoEl){if('IntersectionObserver' in window){const obs=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){createEnsoMaps();obs.disconnect();}},{rootMargin:'200px'});obs.observe(ensoEl);}else createEnsoMaps();}

// Search on the main map always shows the requested location, independent of SGB mapping coverage.
let searchMarker=null,geoSeq=0;
$('map-address-form')?.addEventListener('submit',async e=>{e.preventDefault();const q=$('map-address').value.trim(),id=++geoSeq;if(q.length<3)return;const target=$('map-address-results');target.replaceChildren();$('map-address-status').textContent='Buscando o endereço…';try{const found=await geocode(q);if(id!==geoSeq)return;if(!found.length){$('map-address-status').textContent='Nenhum resultado de endereço. Tente município e UF, ou escolha outra referência. A ausência de registro não significa ausência de risco.';return;}
 $('map-address-status').textContent='Selecione um resultado para mostrar o marcador no mapa.';
 for(const r of found){const btn=make('button',r.name,'geo-result-button');btn.type='button';btn.addEventListener('click',()=>{const map=window.RadarApp?.map();if(!map){$('map-address-status').textContent='O mapa está indisponível. Recarregue e tente novamente.';return;}if(searchMarker)map.removeLayer(searchMarker);searchMarker=L.circleMarker([r.lat,r.lon],{radius:11,weight:3,color:'#176a85',fillColor:'#c7f4fa',fillOpacity:.9}).addTo(map).bindPopup('Local pesquisado: '+r.name+' — não indica a presença de setor cadastrado.').openPopup();map.invalidateSize();map.setView([r.lat,r.lon],13,{animate:false});$('map-address-status').textContent='Mapa atualizado para: '+r.name+'. Verifique os pontos de risco próximos; ausência de setor não garante segurança.';target.replaceChildren();$('explorar').scrollIntoView({behavior:'smooth',block:'start'});});target.append(btn);}
 }catch(err){if(id===geoSeq)$('map-address-status').textContent='Não foi possível buscar: '+err.message;}});

// Sector-specific filters sync with the map filters, instead of showing disconnected widgets.
const pair=[['sector-search','search'],['sector-uf','uf'],['sector-risk','risk'],['sector-process','process']];
function syncLists(){for(const [local,global] of pair){const a=$(local),b=$(global);if(!a||!b)continue;if(a.tagName==='SELECT'){
 if(a.options.length!==b.options.length||Array.from(a.options).some((o,i)=>o.value!==b.options[i]?.value)){a.replaceChildren(...Array.from(b.options).map(o=>o.cloneNode(true)));}
 }if(a.value!==b.value)a.value=b.value;
 }}
for(const [local,global] of pair){const a=$(local),b=$(global);if(!a||!b)continue;const evt=a.tagName==='INPUT'?'input':'change';a.addEventListener(evt,()=>{b.value=a.value;b.dispatchEvent(new Event(evt,{bubbles:true}));});b.addEventListener(evt,syncLists);}
$('sector-clear')?.addEventListener('click',()=>{$('reset')?.click();syncLists();});
const summary=$('results-summary');if(summary){new MutationObserver(syncLists).observe(summary,{childList:true,characterData:true,subtree:true});syncLists();}

// Manual address for people without GPS: direct forecast + sector coverage, no automatic notifications.
$('monitor-manual-form')?.addEventListener('submit',async e=>{e.preventDefault();const host=$('monitor-manual-results');host.replaceChildren();const q=$('monitor-manual-address').value.trim();host.textContent='Buscando localização…';try{const found=await geocode(q);host.replaceChildren();if(!found.length){host.textContent='Local não encontrado. Tente cidade e estado. A consulta não depende de ter setores cadastrados.';return;}for(const r of found){const btn=make('button',r.name,'geo-result-button');btn.type='button';btn.addEventListener('click',async()=>{host.textContent='Consultando previsão para '+r.name+'…';try{await window.RadarMonitor.consultPoint({lat:r.lat,lon:r.lon,id:'manual',name:r.name});host.textContent='Consulta manual: '+r.name+'. Não ativa GPS nem notificações automáticas.';}catch(err){host.textContent=err.message;}});host.append(btn);}}catch(err){host.textContent='Não foi possível buscar o local: '+err.message;}});
$('activity-refresh')?.addEventListener('click',async()=>{const b=$('activity-refresh');b.disabled=true;b.textContent='Atualizando…';try{await window.RadarMonitor?.refresh?.();}finally{b.disabled=false;b.textContent='Atualizar clima e ocorrências agora';}});
})();
