/* Radar Climático · interface complementar, não altera dados originais. */
(() => {'use strict';
const $=id=>document.getElementById(id);
const dialog=$('intro-dialog');
const showIntro=()=>{if(dialog&&!dialog.open&&typeof dialog.showModal==='function')dialog.showModal();};
$('intro-close')?.addEventListener('click',()=>{dialog.close();try{sessionStorage.setItem('radar-intro-2026-11','1');}catch{}});
$('show-intro')?.addEventListener('click',showIntro);
try{if(!sessionStorage.getItem('radar-intro-2026-11'))showIntro();}catch{}


// Open-Meteo supports direct HTTPS browser requests. Used only when the server
// could not fetch a forecast; no data is invented or carried over from another point.
window.RadarWeatherFallback=async function(result,point){
 if(result?.weather?.available||!Number.isFinite(point?.lat)||!Number.isFinite(point?.lon))return result;
 const query=new URLSearchParams({latitude:String(point.lat),longitude:String(point.lon),current:'temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m',hourly:'temperature_2m,precipitation,precipitation_probability,weather_code,wind_gusts_10m',forecast_days:'4',timezone:'auto'});
 try{
  const response=await fetch('https://api.open-meteo.com/v1/forecast?'+query,{signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('HTTP '+response.status);
  const d=await response.json(),c=d.current,h=d.hourly;
  if(!c||!h||!Array.isArray(h.time))throw Error('Dados incompletos');
  const utc=(t)=>{const x=new Date(t+(t.endsWith('Z')?'':'Z'));return Number.isFinite(x.valueOf())?x.toISOString():null;};
  // Open-Meteo local civil timestamps with timezone:auto. Convert with utc_offset_seconds.
  const convert=(t)=>{const stamp=Date.parse(t+'Z');return Number.isFinite(stamp)?new Date(stamp-(d.utc_offset_seconds||0)*1000).toISOString():null;};
  const currentTime=convert(c.time);
  if(!currentTime||Math.abs(Date.now()-Date.parse(currentTime))>2*3600000)throw Error('Dados desatualizados');
  const hours=h.time.map((t,i)=>{const start=convert(t);if(!start)return null;const a=Date.parse(start);return {start,end:new Date(a+3600000).toISOString(),temperature:h.temperature_2m?.[i]??null,rain:h.precipitation?.[i]??null,probability:h.precipitation_probability?.[i]??null,code:h.weather_code?.[i]??null,gust:h.wind_gusts_10m?.[i]??null};}).filter(x=>x&&Date.parse(x.end)>Date.now()&&Date.parse(x.start)<Date.now()+72*3600000);
  if(!hours.length)throw Error('Sem intervalos futuros');
  result.weather={available:true,fetchedAt:new Date().toISOString(),timezone:d.timezone||'America/Sao_Paulo',current:{time:currentTime,temperature:c.temperature_2m??null,humidity:c.relative_humidity_2m??null,rain:c.precipitation??null,code:c.weather_code??null,wind:c.wind_speed_10m??null},hours,source:'Open-Meteo · consulta direta no navegador',url:'https://open-meteo.com/en/docs'};
  return result;
 }catch{return result;}
};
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
 L.circleMarker([0,-145],{radius:8,color:'#a84627',fillColor:'#ffd6ba',fillOpacity:1}).addTo(pacific).bindTooltip('Região de monitoramento Niño 3.4');}
 if(br&&!brasil){brasil=L.map(br,{scrollWheelZoom:false,zoomControl:true,minZoom:3,maxZoom:17}).setView([-15,-52],4);tile(brasil);}
 setTimeout(()=>{pacific?.invalidateSize();brasil?.invalidateSize();},300);
}
function explainUF(uf,name){if(south.has(uf))return `Em episódios de El Niño, partes da Região Sul podem apresentar chuvas acima da média, sobretudo em certas épocas do ano. Em ${name}, acompanhe cheias, enxurradas, deslizamentos e avisos específicos.`;
 if(north.has(uf)||northeast.has(uf))return `Em alguns episódios de El Niño, partes do Norte e Nordeste podem ter redução das chuvas. Em ${name}, acompanhe estiagem, calor, disponibilidade de água e também alertas de chuva localizada.`;
 return `Em ${name}, os efeitos do El Niño variam segundo a estação, a área e outras condições atmosféricas. Não é possível inferir um risco municipal sem previsão e avisos datados.`;}
const timePT=v=>{const d=new Date(v);return Number.isNaN(d.valueOf())?'data não informada':d.toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});};
const celsius=v=>Number.isFinite(v)?Number(v).toLocaleString('pt-BR',{maximumFractionDigits:1})+' °C':'não disponível';
async function showEnsoCityConditions(r){const el=$('enso-live-weather');if(!el)return;el.replaceChildren(make('p','Consultando previsão e avisos oficiais para o ponto pesquisado…'));
 try{const resp=await fetch('/api/destino/consultar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({lat:Number(r.lat),lon:Number(r.lon)}),signal:AbortSignal.timeout(65000)});const obj=await resp.json();if(!resp.ok)throw Error(obj.erro||'Serviço indisponível');await window.RadarWeatherFallback?.(obj,r);el.replaceChildren();
 const title=make('h4','Monitoramento de '+r.name);el.append(title,make('p','Consulta feita em '+timePT(obj.consultedAt)+'. Os dados são referentes ao ponto identificado no mapa, não a toda a cidade.'));
 const w=obj.weather||{};if(w.available){const rows=(w.hours||[]).filter(x=>Date.parse(x.end)>Date.now()&&Date.parse(x.start)<Date.now()+24*3600000);const temps=rows.map(x=>x.temperature).filter(Number.isFinite);if(Number.isFinite(w.current?.temperature))temps.push(w.current.temperature);const totalRain=rows.reduce((a,x)=>a+(Number.isFinite(x.rain)?x.rain:0),0);const mt=make('div',undefined,'enso-weather-metrics');for(const [name,val] of [['Temperatura agora (estimativa)',celsius(w.current?.temperature)],['Máxima nas próximas 24 h',temps.length?celsius(Math.max(...temps)):'não disponível'],['Mínima nas próximas 24 h',temps.length?celsius(Math.min(...temps)):'não disponível'],['Chuva prevista nas próximas 24 h',totalRain.toLocaleString('pt-BR',{maximumFractionDigits:1})+' mm']]){const a=make('div');a.append(make('small',name),make('strong',val));mt.append(a);}el.append(mt,make('p','Previsão: Open-Meteo · consultada em '+timePT(w.fetchedAt)+'. Valores calculados por modelo, sujeitos a alterações.'));}
 else el.append(make('p','Previsão indisponível neste momento. Isso não significa ausência de risco.'));
 const official=obj.official||{};if(official.available){const active=(official.alerts||[]).filter(a=>!a.end||Date.parse(a.end)>Date.now());el.append(make('p','Avisos INMET para o ponto: '+active.length+' encontrados. Verificação: '+timePT(official.fetchedAt)+(official.partial?' · consulta parcial.':'')));for(const a of active.slice(0,4))el.append(make('p',(a.event||'Aviso')+' · '+(a.severity||'severidade não informada')+' · de '+timePT(a.start)+' até '+timePT(a.end)));if(!active.length)el.append(make('p','Nenhum aviso aplicável retornado nesta consulta. Isso não comprova ausência de risco.'));}
 else el.append(make('p','Não foi possível confirmar os avisos do INMET agora; consulte os avisos oficiais.'));
 const link=make('a','Ver detalhes e horários no Clima no destino');link.href='#destino';link.addEventListener('click',()=>{const q=$('destination-query');if(q)q.value=r.name;});el.append(link);
 }catch(err){el.replaceChildren(make('p','Dados datados temporariamente indisponíveis: '+err.message+'. Tente novamente ou consulte os serviços oficiais.'));}}
const sel=$('enso-uf');if(sel){for(const [uf,details] of Object.entries(UF).sort((a,b)=>a[1][0].localeCompare(b[1][0],'pt-BR'))){const o=make('option',details[0]);o.value=uf;sel.append(o);}
 sel.addEventListener('change',()=>{const uf=sel.value;if(!uf){$('enso-result').textContent='Selecione um estado para conhecer as tendências gerais do fenômeno.';return;}const [name,lat,lon]=UF[uf];$('enso-live-weather').textContent='Escolha uma cidade para consultar previsão e avisos com data.';$('enso-result').textContent=`${name}: ${explainUF(uf,name)} Tendência histórica, não diagnóstico do fenômeno atual e não previsão para uma rua.`;createEnsoMaps();if(brasil){brasil.setView([lat,lon],6);if(placeMarker)brasil.removeLayer(placeMarker);placeMarker=L.circleMarker([lat,lon],{radius:9,color:'#136d76',fillColor:'#b4edf3',fillOpacity:1}).addTo(brasil).bindPopup(name+' · posição aproximada do estado').openPopup();$('enso-loc-status').textContent='Estado selecionado: '+name+'. A consulta usa um ponto de referência dentro do estado, não representa todas as cidades.';showEnsoCityConditions({name:name+' (ponto de referência)',lat,lon});}});
 $('enso-ver-cidade')?.addEventListener('click',async()=>{const name=$('enso-cidade').value.trim(),uf=sel.value;if(!uf){$('enso-loc-status').textContent='Selecione o estado primeiro.';return;}if(name.length<3){$('enso-loc-status').textContent='Digite pelo menos 3 letras da cidade.';return;}$('enso-loc-status').textContent='Localizando o município…';try{const rows=await geocode(name+', '+UF[uf][0]+', Brasil');const r=rows[0];if(!r)throw Error('Município não encontrado; confira a grafia.');createEnsoMaps();brasil.setView([r.lat,r.lon],10);if(placeMarker)brasil.removeLayer(placeMarker);placeMarker=L.circleMarker([r.lat,r.lon],{radius:9,color:'#136d76',fillColor:'#b4edf3',fillOpacity:1}).addTo(brasil).bindPopup(r.name).openPopup();$('enso-loc-status').textContent='Localização aproximada: '+r.name+'. '+explainUF(uf,UF[uf][0])+' Abaixo estão informações meteorológicas com data.';showEnsoCityConditions(r);const link=$('enso-to-destination');if(link){link.onclick=()=>{$('destination-query').value=name+', '+UF[uf][0];};}}catch(e){$('enso-loc-status').textContent=e.message+' Você ainda pode consultar as tendências por estado.';}});
}
const ensoEl=$('el-nino');if(ensoEl){if('IntersectionObserver' in window){const obs=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){createEnsoMaps();obs.disconnect();}},{rootMargin:'200px'});obs.observe(ensoEl);}else createEnsoMaps();}

// Search on the main map always shows the requested location, independent of SGB mapping coverage.
let searchMarker=null,geoSeq=0;
let locationSearchTimer=null;
async function moveToAddress(q){const id=++geoSeq;if(q.length<3)return;const target=$('map-address-results');target.replaceChildren();$('map-address-status').textContent='Procurando a localização…';try{const found=await geocode(q);if(id!==geoSeq)return;if(!found.length){$('map-address-status').textContent='Não encontrei o endereço. Tente bairro, cidade e estado (ex.: Cidade Ademar, São Paulo, SP).';return;}
 const select=(r)=>{const m=window.RadarApp?.map();if(!m){$('map-address-status').textContent='Mapa ainda não carregado.';return;}if(searchMarker)m.removeLayer(searchMarker);searchMarker=L.circleMarker([r.lat,r.lon],{radius:11,weight:3,color:'#176a85',fillColor:'#c7f4fa',fillOpacity:.9}).addTo(m).bindPopup('Local pesquisado: '+r.name+' · não indica presença de setor de risco').openPopup();m.invalidateSize();m.setView([r.lat,r.lon],r.kind==='city'?11:13,{animate:false});$('map-address-status').textContent='Mapa centralizado em '+r.name+'. Os setores cadastrados aparecem quando disponíveis; ausência de setor não indica segurança.';};
 select(found[0]);for(const r of found.slice(0,5)){const b=make('button',r.name,'geo-result-button');b.type='button';b.addEventListener('click',()=>select(r));target.append(b);} 
 }catch(e){if(id===geoSeq)$('map-address-status').textContent='Não foi possível localizar: '+e.message+'. Confira sua conexão e tente novamente.';}}
$('map-address-form')?.addEventListener('submit',e=>{e.preventDefault();moveToAddress($('map-address').value.trim());});
// The main field is a sector filter. Also locate the place automatically when
// there is no matching sector, rather than leaving the map on an unrelated area.
$('search')?.addEventListener('input',()=>{clearTimeout(locationSearchTimer);const q=$('search').value.trim();if(q.length<4)return;locationSearchTimer=setTimeout(()=>{if(q!==$('search').value.trim())return;const summary=$('results-summary')?.textContent||'';if(/^0 setores/.test(summary)){ $('map-address').value=q;moveToAddress(q);}},1100);});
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
