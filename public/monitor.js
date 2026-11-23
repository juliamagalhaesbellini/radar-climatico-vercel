'use strict';
(()=>{const $=id=>document.getElementById(id);let watching=null,lastPosition=null,heartbeat=null,polling=null,lastGpsAccepted=0,lastGpsSent=0,gpsSending=false,modelOffset=0,entity=null,entityTotal=0,sourceVersion=null,manualPreviewUntil=0;
const labels={AreaRisco:'Área de Risco',DadoClimatico:'Dado Climático',EventoClimatico:'Evento Climático',Vulnerabilidade:'Vulnerabilidade',Alerta:'Alerta',OrgaoResponsavel:'Órgão Responsável',AvaliacaoRisco:'Avaliação de Risco',FonteDados:'Fonte de Dados'};
const formatTime=t=>t?new Date(t).toLocaleString('pt-BR'):'Sem consulta';const element=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};const tell=t=>window.RadarApp?.toast(t);
async function api(url,data){return window.RadarSources.api(url,data);}
// Os painéis GPS e manual têm resultados independentes.
let gpsQueryNumber=0,manualQueryNumber=0;
function updateGpsChance(hours,fetchedAt){
 const card=$('gps-chance-card'),value=$('gps-chance-value'),info=$('gps-chance-info');
 if(!card||!value||!info)return;
 const now=Date.now(),end=now+24*3600000;
 const probabilities=hours.filter(h=>Number.isFinite(h.time)&&h.time>=now&&h.time<end&&Number.isFinite(h.probability)&&h.probability>=0&&h.probability<=100).map(h=>h.probability);
 card.hidden=false;
 value.textContent=probabilities.length?Math.round(Math.max(...probabilities))+'%':'Não informada';
 info.textContent=(probabilities.length?'Maior probabilidade horária nas próximas 24 horas. ':'Probabilidade não fornecida nesta consulta. ')+(fetchedAt?'Fonte: Open-Meteo · consultada em '+formatTime(fetchedAt):'Confira a data da última consulta.');
}
function gpsHourRows(m){const h=m?.weather?.data?.hourly;if(!Array.isArray(h?.time))return [];
 return h.time.map((t,i)=>({time:Date.parse(/Z$/.test(t)?t:t+'Z'),probability:h.precipitation_probability?.[i]}));
}
$('notify-enable').onclick=async()=>{const service=window.RadarNotifications;if(!service){window.RadarAlertDelivery?.feedback('Recarregue a página para atualizar o componente de notificações.');return;}const result=await service.enable();$('notify-enable').textContent=service.permission()==='granted'?'Notificações permitidas':'Permitir notificações';window.RadarAlertDelivery?.feedback(result.message);tell(result.message);if(result.ok){window.RadarAlertDelivery?.resetRetry();poll();}};

async function sendPosition(){
 if(!lastPosition||watching===null||gpsSending)return;
 gpsSending=true;const position={...lastPosition};
 try{
  let m;
  try{m=await api('/api/monitor/start',position);}catch(e){m=await window.RadarSources.monitor(position);}
  lastGpsSent=Date.now();renderMonitor(m);
  // A rota de monitoramento e a consulta de destino podem utilizar caminhos
  // meteorológicos diferentes. Se a primeira não trouxer previsão, tente a
  // consulta pontual sem interromper o GPS nem apagar um resultado válido.
  if(!m.weather||m.error){try{await window.RadarMonitor.consultPoint({...position,name:'Minha localização (GPS)'},{silent:true,fromGps:true});}catch(e){console.warn('Previsão alternativa do GPS:',e.message);}}
 }catch(e){
  lastGpsSent=Date.now();
  try{await window.RadarMonitor.consultPoint({...position,name:'Minha localização (GPS)'},{silent:true,fromGps:true});}
  catch(err){$('monitor-status').textContent='GPS obtido, mas as fontes meteorológicas não responderam. Tente Verificar agora. Não é possível concluir que o local está seguro.';}
 }finally{gpsSending=false;}
}
function nearbySectorNote(point,inside,method='gps'){
 let note=$('v9-nearest-sector');if(!note){note=element('div',undefined,'v9-nearest-sector');note.id='v9-nearest-sector';note.setAttribute('role','status');
  const anchor=$('inside-status').closest('.monitor-cards')||$('inside-status');anchor.after(note);}
 if(!point||inside?.length){note.hidden=true;return;}
 const nearest=window.RadarApp?.nearestSector?.(point.lat,point.lon);
 if(!nearest){note.textContent='Não foi possível estimar a distância de outros setores. A ausência de um setor no ponto não significa ausência de risco.';note.hidden=false;return;}
 const dist=nearest.distanceMeters>=1000?(nearest.distanceMeters/1000).toLocaleString('pt-BR',{maximumFractionDigits:1})+' km':nearest.distanceMeters.toLocaleString('pt-BR')+' m';
 note.replaceChildren(element('strong',(method==='gps'?'GPS reconhecido':'Endereço localizado')+' · referência cadastrada mais próxima'),element('p',`O ponto de referência do setor de ${nearest.city} (${nearest.uf}) está a aproximadamente ${dist}. Classificação desse setor: ${nearest.risk}. A distância é até um ponto cadastrado, NÃO até o limite real da área de risco. A precisão do GPS e a cobertura dos levantamentos podem afetar a interpretação.`));note.hidden=false;
}

function gpsDistance(a,b){const toRad=n=>n*Math.PI/180,dLat=toRad(b.lat-a.lat),dLon=toRad(b.lon-a.lon),r=6371000;
 const v=Math.sin(dLat/2)**2+Math.cos(toRad(a.lat))*Math.cos(toRad(b.lat))*Math.sin(dLon/2)**2;return 2*r*Math.asin(Math.min(1,Math.sqrt(v)));}
function acceptGps(pos){const newPoint={lat:pos.coords.latitude,lon:pos.coords.longitude,accuracy:pos.coords.accuracy,measuredAt:pos.timestamp};
 const threshold=Math.max(100,newPoint.accuracy*1.5,lastPosition?.accuracy||0);
 const same=lastPosition&&gpsDistance(lastPosition,newPoint)<threshold;
 if(same){lastPosition.measuredAt=newPoint.measuredAt;lastPosition.accuracy=Math.min(lastPosition.accuracy,newPoint.accuracy);
  $('position-status').textContent='Posição aproximada estável (margem de erro: '+Math.round(lastPosition.accuracy)+' m)';
  if(Date.now()-lastGpsSent>120000)sendPosition();return false;}
 lastPosition=newPoint;lastGpsAccepted=Date.now();$('position-status').textContent='Precisão aproximada: '+Math.round(newPoint.accuracy)+' m';return true;
}
$('monitor-start').onclick=()=>{if(!navigator.geolocation){tell('Seu navegador não disponibiliza localização.');return;}if(watching!==null)return;manualPreviewUntil=0;$('monitor-status').textContent='Aguardando sua permissão e uma posição do dispositivo…';watching=navigator.geolocation.watchPosition(pos=>{const moved=acceptGps(pos);if(!moved)return;const map=window.RadarApp?.map();if(map&&window.L){if(window.radarPositionLayer)map.removeLayer(window.radarPositionLayer);window.radarPositionLayer=L.circle([lastPosition.lat,lastPosition.lon],{radius:Math.min(lastPosition.accuracy,10000),color:'#287c65',weight:1,fillOpacity:.12}).addTo(map);}sendPosition();},e=>{if(watching!==null){navigator.geolocation.clearWatch(watching);watching=null;clearInterval(heartbeat);$('monitor-start').disabled=false;$('monitor-stop').disabled=true;}$('monitor-status').textContent=e.code===1?'Localização não autorizada. Habilite a permissão do navegador para usar alertas por localização.':'Não foi possível obter sua posição. Verifique a localização do Windows e as permissões do navegador.';},{enableHighAccuracy:false,maximumAge:120000,timeout:20000});heartbeat=setInterval(()=>navigator.geolocation.getCurrentPosition(pos=>{const changed=acceptGps(pos);if(changed||Date.now()-lastGpsSent>120000)sendPosition();},()=>{$('monitor-status').textContent='Não foi possível renovar a posição. Últimos dados mantidos, mas podem estar desatualizados.';},{enableHighAccuracy:false,maximumAge:120000,timeout:20000}),120000);$('monitor-start').disabled=true;$('monitor-stop').disabled=false;};
$('monitor-stop').onclick=async()=>{if(watching!==null)navigator.geolocation.clearWatch(watching);watching=null;lastPosition=null;clearInterval(heartbeat);try{await api('/api/monitor/stop',{});}catch(e){}$('monitor-start').disabled=false;$('monitor-stop').disabled=true;$('monitor-status').textContent='Monitoramento desativado. Novas posições não serão enviadas.';$('position-status').textContent='Desativada';};
$('monitor-check').onclick=async()=>{if(!lastPosition){tell('Ative o monitoramento e autorize a localização primeiro.');return;}await sendPosition();};
function renderMonitor(m){
 if(m.weather){const alternative=$('monitor-gps-weather');if(alternative){alternative.hidden=true;alternative.replaceChildren();}}
 updateGpsChance(gpsHourRows(m),m.weather?.fetchedAt||m.checkedAt);
 $('monitor-status').textContent=m.status||'Sem consulta';$('weather-origin').textContent=m.weather?'Open-Meteo · estimativa meteorológica referente a '+formatTime(m.weather.data.current.time+'Z')+' · previsão consultada em '+formatTime(m.weather.fetchedAt):'A previsão será consultada após autorização do GPS ou escolha manual de um ponto.';$('inside-status').textContent=m.inside?.length?m.inside.map(a=>a.risk+' · '+a.city.nome).join(' / '):m.checkedAt?'GPS localizado; sem setor cadastrado contendo este ponto.':'Sem consulta';nearbySectorNote(lastPosition,m.inside);$('weather-time').textContent=formatTime(m.checkedAt);$('storm-status').textContent=m.error?'Consulta indisponível':m.weather?.storm?'Tempestade prevista':m.weather?'Sem código de tempestade previsto':'Sem consulta';$('weather-hours').replaceChildren();if(m.weather?.data?.hourly){const h=m.weather.data.hourly,now=Date.now();let shown=0;for(let i=0;i<h.time.length&&shown<6;i++){const timestamp=h.time[i]+'Z';if(Date.parse(timestamp)<now)continue;const n=element('div',undefined,'hour-card');n.append(element('b',new Date(timestamp).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})),element('span',[95,96,99].includes(h.weather_code[i])?'Tempestade':[0].includes(h.weather_code[i])?'Céu limpo':[1,2].includes(h.weather_code[i])?'Parcialmente nublado':[3].includes(h.weather_code[i])?'Encoberto':[45,48].includes(h.weather_code[i])?'Nevoeiro':[51,53,55,56,57].includes(h.weather_code[i])?'Garoa':[61,63,65,66,67,80,81,82].includes(h.weather_code[i])?'Chuva':'Código WMO '+h.weather_code[i]),element('span',(h.precipitation?.[i]??'—')+' mm previstos'),element('span',(h.precipitation_probability?.[i]??'—')+'% de chuva'));$('weather-hours').append(n);shown++;}}
 $('local-alerts').replaceChildren();const fresh=[];for(const a of (m.alerts||[]).slice().reverse()){const box=element('div',undefined,'local-alert');box.append(element('b','Alerta do aplicativo · '+formatTime(a.data_hora_emissao)),element('p',a.mensagem));$('local-alerts').append(box);const age=Date.now()-Date.parse(a.data_hora_emissao);if(a.tipo_alerta==='RISCO_LOCAL_E_TEMPESTADE_PREVISTA'&&Number.isFinite(age)&&age>=-5000&&age<10*60000&&!m.error&&m.active&&m.weather?.storm)fresh.push(a);}
 if(fresh.length)window.RadarAlertDelivery?.deliver(fresh);}

async function openEntity(type,offset=0){entity=type;modelOffset=offset;try{const x=await api('/api/modelo?entidade='+type+'&offset='+offset+'&limit=20');entityTotal=x.total;$('entity-title').textContent=labels[type];$('entity-info').textContent=x.total.toLocaleString('pt-BR')+' registros';const table=$('entity-table');table.replaceChildren();const head=element('thead'),tr=element('tr');for(const f of x.campos)tr.append(element('th',f));head.append(tr);table.append(head);const body=element('tbody');for(const row of x.registros){const line=element('tr');for(const f of x.campos)line.append(element('td',row[f]===null?'Não informado':String(row[f])));body.append(line);}table.append(body);$('entity-prev').disabled=offset===0;$('entity-next').disabled=offset+20>=x.total;$('entity-page').textContent=(x.total?offset+1:0)+'–'+Math.min(offset+20,x.total)+' / '+x.total;document.querySelectorAll('.entity-button').forEach(b=>b.classList.toggle('active',b.dataset.type===type));}catch(e){$('entity-info').textContent=e.message;}}
$('entity-prev').onclick=()=>openEntity(entity,Math.max(0,modelOffset-20));$('entity-next').onclick=()=>openEntity(entity,modelOffset+20);
async function renderActivity(refresh=false){try{const x=await api('/api/atividade'+(refresh?'?refresh=1':''));$('activity-status').textContent=x.status.clima+' · '+x.status.eventos+' · '+(x.status.nasa||'Fonte NASA sem consulta');for(const [key,id] of [['clima','activity-weather'],['eventos','activity-events'],['alertas','activity-alerts']]){const host=$(id);host.replaceChildren();for(const r of x[key].slice(0,12)){const card=element('div',undefined,'activity-card');if(key==='clima'){card.append(element('b',(r.area?.municipio||'Referência')+' · '+(r.area?.estado||'')),element('p',r.temperatura+' °C · umidade '+r.umidade+'% · precipitação '+r.precipitacao+' mm'),element('small',formatTime(r.data_hora)+' · '+(r.origem==='TiDB'?'TiDB · Open-Meteo':r.origem||'Cópia publicada · Open-Meteo')));const link=element('a','Sobre a fonte');link.href='/fonte.html?origem=openmeteo';link.target='_blank';link.rel='noopener noreferrer';card.append(link);}else if(key==='eventos'){card.append(element('b',r.tipo_evento+' · '+(r.area?.estado||'Brasil')),element('p',formatTime(r.data_inicio)+' · '+(r.data_fim?'Encerrado no catálogo':'Sem encerramento informado')),element('small',(r.origem||'NASA/EONET')+' · registro com data própria; não é alerta vigente'));const link=element('a','Consultar fonte');const url=new URLSearchParams({origem:'nasa',id:String(r.id_evento||''),evento:String(r.tipo_evento||''),data:String(r.data_inicio||''),municipio:String(r.area?.municipio||''),uf:String(r.area?.estado||''),descricao:String(r.descricao||'')});link.href='/fonte.html?'+url;link.target='_blank';link.rel='noopener noreferrer';card.append(link);if(r.area){const b=element('button','Ver referência no mapa','secondary-btn');b.onclick=()=>{const map=window.RadarApp?.map();if(!map)return;map.setView([r.area.latitude,r.area.longitude],9);const content=element('div');content.append(element('b',r.tipo_evento),element('p','Ponto do catálogo NASA/EONET; não delimita a área atingida.'),element('small',formatTime(r.data_inicio)));if(window.radarEventPoint)map.removeLayer(window.radarEventPoint);window.radarEventPoint=L.circleMarker([r.area.latitude,r.area.longitude],{radius:9,color:'#2563eb',fillOpacity:.8}).addTo(map).bindPopup(content).openPopup();$('explorar').scrollIntoView({behavior:'smooth'});};card.append(b);}}else{card.append(element('b',r.tipo_alerta==='BOLETIM_EVENTO_CATALOGADO'?(r.status==='HISTORICO'?'Boletim histórico':'Boletim informativo'):'Alerta por localização'),element('p',r.mensagem),element('small',formatTime(r.data_hora_emissao)));}host.append(card);}if(!x[key].length)host.append(element('p',key==='clima'?'Aguardando consulta meteorológica. Confira o status das fontes.':'Nenhum registro disponível nesta consulta.','privacy-note'));}}catch(e){$('activity-status').textContent='Não foi possível atualizar as fontes: '+e.message+'. Os dados antigos não devem ser tratados como atuais.';throw e;}}
async function poll(){try{const x=await api('/api/status');if(window.RadarLocationMode==='gps' && x.monitor?.active && x.monitor?.checkedAt && x.monitor?.weather && (!lastPosition || x.monitor?.position?.accuracy!=null))renderMonitor(x.monitor);$('storage-mode').textContent=x.persistencia.modo+' · '+x.persistencia.mensagem;$('refresh-status').textContent=x.fontes.state+'. Última consulta: '+formatTime(x.fontes.checkedAt)+'. Próxima: '+formatTime(x.fontes.nextCheckAt)+'.';for(const [key,label] of Object.entries(labels)){let b=document.querySelector('.entity-button[data-type="'+key+'"]');if(!b){b=element('button',undefined,'entity-button');b.dataset.type=key;b.append(element('span',label),element('b'));b.onclick=()=>openEntity(key);$('entity-grid').append(b);}b.querySelector('b').textContent=(Number.isFinite(x.totais?.[key])?x.totais[key].toLocaleString('pt-BR'):'—');}
 if(sourceVersion&&sourceVersion!==x.fontes.version&&window.RadarApp)await window.RadarApp.reload();sourceVersion=x.fontes.version;await renderActivity();if(entity)await openEntity(entity,modelOffset);}catch(e){$('storage-mode').textContent='Banco/API temporariamente indisponível. Dados já publicados permanecem acessíveis, mas não devem ser tratados como atuais.';$('refresh-status').textContent='Não foi possível verificar atualização agora.';}}
window.RadarMonitor={consultPoint:async (r,opts={})=>{
 const gpsLookup=opts.fromGps===true;
 // Uma consulta iniciada pelo mapa é manual, mesmo se o usuário estava no GPS.
 if(!gpsLookup&&window.RadarLocationMode==='gps')window.RadarLocationSetMode?.('manual');
 const id=gpsLookup?'monitor-gps-weather':'monitor-manual-weather';
 const target=gpsLookup?$('gps-results'):$('monitor-query-result');
 const host=$(id)||(()=>{const e=element('div',undefined,'monitor-manual-weather');e.id=id;target.append(e);return e;})();
 const request= gpsLookup?++gpsQueryNumber:++manualQueryNumber;
 host.hidden=false;
 host.replaceChildren(element('p','Consultando a previsão e os avisos oficiais…'));
 const isLatest=()=>request===(gpsLookup?gpsQueryNumber:manualQueryNumber);
 const field=(label,value)=>{const e=element('div',undefined,'manual-metric');e.append(element('small',label),element('strong',value));return e;};
 const nfmt=(v,suffix='')=>Number.isFinite(v)?v.toLocaleString('pt-BR',{maximumFractionDigits:1})+suffix:'Não disponível';
 try{
   const x=await api('/api/destino/consultar',{lat:Number(r.lat),lon:Number(r.lon)});
   await window.RadarWeatherFallback?.(x,{lat:Number(r.lat),lon:Number(r.lon)});
   if(!isLatest())return;
   host.replaceChildren();
   host.append(element('h3','Condições em '+(r.name||'o local escolhido')));
   host.append(element('p',(gpsLookup?'Consulta por coordenadas do GPS':'Consulta por endereço digitado')+' · consultada em '+formatTime(x.consultedAt)+'.','manual-result-note'));
   const weather=x.weather||{};
   if(weather.available){
     const future=(weather.hours||[]).filter(a=>Date.parse(a.end)>Date.now()&&Date.parse(a.start)<Date.now()+24*3600000);
     const temps=future.map(a=>a.temperature).filter(Number.isFinite);
     if(Number.isFinite(weather.current?.temperature))temps.push(weather.current.temperature);
     const probs=future.map(a=>a.probability).filter(Number.isFinite);
     const rain=future.map(a=>a.rain).filter(Number.isFinite);
     const tiles=element('div',undefined,'manual-dashboard');
     tiles.append(field('Temperatura agora (estimada)',nfmt(weather.current?.temperature,' °C')),
       field('Temperatura máxima (24 h)',temps.length?nfmt(Math.max(...temps),' °C'):'Não disponível'),
       field('Temperatura mínima (24 h)',temps.length?nfmt(Math.min(...temps),' °C'):'Não disponível'),
       field('Maior chance de chuva (24 h)',probs.length?nfmt(Math.max(...probs),'%'):'Não disponível'));
     host.append(tiles);
     if(rain.length)host.append(element('p','Chuva estimada nas próximas 24 h: '+nfmt(rain.reduce((a,b)=>a+b,0),' mm')+'.','manual-result-note'));
     host.append(element('p','Fonte: Open-Meteo · previsão consultada em '+formatTime(weather.fetchedAt||x.consultedAt)+'. Temperaturas estimadas por modelo, não medidas por termômetro no endereço.','manual-result-note'));
   }else host.append(element('p','Previsão indisponível agora. Não é possível concluir que não há risco.','manual-warning'));
   const o=x.official;
   if(o?.available){
     const alerts=(o.alerts||[]).filter(a=>!a.end||Date.parse(a.end)>Date.now());
     host.append(element('h4','Avisos oficiais INMET: '+alerts.length));
     host.append(element('p','Consulta dos avisos em '+formatTime(o.fetchedAt||x.consultedAt)+'.','manual-result-note'));
     for(const a of alerts.slice(0,6))host.append(element('p',(a.event||'Aviso')+' · '+(a.severity||'grau não informado')+' · válido de '+formatTime(a.start)+' até '+formatTime(a.end),'manual-alert-card'));
     if(!alerts.length)host.append(element('p','Nenhum aviso aplicável retornado nesta consulta. Isso não garante ausência de riscos.','manual-result-note'));
   }else host.append(element('p','Avisos oficiais indisponíveis nesta consulta. Confira o INMET.','manual-warning'));
   host.append(element('p',x.sectors?.length?'O ponto está dentro de '+x.sectors.length+' setor(es) de risco mapeado(s).':'Não há setor cadastrado exatamente nesse ponto. Isso não significa ausência de risco.','manual-coverage'));
   host.append(element('p',gpsLookup?'Coordenadas obtidas do dispositivo. Esta consulta isolada não garante monitoramento contínuo; verifique se o monitoramento GPS está ativo.':'Busca manual: não utiliza GPS nem ativa notificações automáticas.','manual-result-note'));
   if(gpsLookup){
     // Apenas o GPS modifica os cartões de monitoramento e a referência do setor mais próximo.
     $('monitor-status').textContent='Consulta GPS concluída em '+formatTime(x.consultedAt)+'.';
     $('inside-status').textContent=x.sectors?.length?x.sectors.length+' setor(es) contendo este ponto':'GPS localizado; sem setor cadastrado contendo este ponto';
     nearbySectorNote({lat:Number(r.lat),lon:Number(r.lon)},x.sectors,'gps');
     $('storm-status').textContent=weather.available?'Previsão consultada':'Previsão indisponível';
     $('weather-time').textContent=formatTime(x.consultedAt);
     $('weather-origin').textContent=weather.available?'Fonte: Open-Meteo. Consulte os valores e avisos no painel acima.':'Previsão indisponível; não indica ausência de risco.';
     const rows=(weather.hours||[]).map(h=>({time:Date.parse(h.start),probability:h.probability}));
     updateGpsChance(rows,weather.fetchedAt||x.consultedAt);
     // O painel GPS alternativo já inclui a mesma métrica: não duplicar o cartão.
     const card=$('gps-chance-card');if(card&&weather.available)card.hidden=true;
   }else{
     // A busca manual modifica somente o seu próprio painel.
     manualPreviewUntil=Date.now()+15*60000;
   }
   if(!opts.silent)$('monitoramento').scrollIntoView({behavior:'smooth'});
 }catch(e){if(isLatest())host.replaceChildren(element('p','Falha na consulta meteorológica. Confira sua conexão e tente novamente. A indisponibilidade não significa segurança.','manual-warning'));throw e;}
},refresh:async()=>{await renderActivity(true);}};
setTimeout(poll,1000);polling=setInterval(poll,120000);document.addEventListener('visibilitychange',()=>{if(!document.hidden){sendPosition();poll();}});
})();
