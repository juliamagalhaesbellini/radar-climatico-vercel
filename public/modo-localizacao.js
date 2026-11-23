/* Modos explícitos de localização — não mistura GPS com busca manual. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const gps=$('mode-gps'),manual=$('mode-manual');if(!gps||!manual)return;
let mode='manual';
const banner=$('location-mode-status');
const gpsPanel=$('gps-mode-panel'),manualPanel=$('manual-mode-panel');
const section=$('monitoramento');
const monitorStatus=$('monitor-status');
// Cada modo conserva seus próprios resultados e nunca mostra os dados do outro.
const manualOutput=$('monitor-query-result');
if(manualOutput && manualOutput.parentElement!==manualPanel)manualPanel.append(manualOutput);
const gpsOutput=document.createElement('div');gpsOutput.id='gps-results';gpsOutput.className='gps-exclusive-results';
gpsPanel.append(gpsOutput);
for(const id of ['monitor-status','monitor-cards','weather-origin','weather-hours','simulation-alert','local-alerts','mobile-notice']){
 const node=$(id);if(node)gpsOutput.append(node);
}
// Cartão com o mesmo estilo visual das métricas da pesquisa manual.
const chance=document.createElement('div');chance.id='gps-chance-card';chance.className='manual-metric gps-chance-card';
const title=document.createElement('small');title.textContent='Maior chance de chuva (24 h)';
const value=document.createElement('strong');value.id='gps-chance-value';value.textContent='Aguardando consulta GPS';
const info=document.createElement('span');info.id='gps-chance-info';info.textContent='Previsão horária da localização do dispositivo';
chance.append(title,value,info);
section.querySelector('.monitor-cards')?.after(chance);
function setMode(next){
  mode=next;window.RadarLocationMode=next;
  gps.classList.toggle('is-selected',next==='gps');manual.classList.toggle('is-selected',next==='manual');
  gps.setAttribute('aria-pressed',String(next==='gps'));manual.setAttribute('aria-pressed',String(next==='manual'));
  gpsPanel.hidden=next!=='gps';manualPanel.hidden=next!=='manual';
  if(next==='gps'){
    banner.replaceChildren();const b=document.createElement('strong');b.textContent='Modo atual: localização automática (GPS). ';
    banner.append(b,document.createTextNode('O navegador solicitará sua posição. Para alertas contínuos, mantenha esta página aberta, autorize a localização e as notificações.'));
    // O estado da consulta por GPS é independente do histórico da busca manual.
    if(!$('monitor-stop')?.disabled)monitorStatus.textContent='GPS selecionado. Clique em “Ativar monitoramento” e permita que o navegador acesse sua localização.';
  }else{
    // GPS monitoring must not remain active when the user intentionally selects manual mode.
    if(!$('monitor-stop').disabled)$('monitor-stop').click();
    banner.replaceChildren();const b=document.createElement('strong');b.textContent='Modo atual: busca manual. ';
    banner.append(b,document.createTextNode('Digite a cidade ou endereço. O resultado é uma consulta pontual, sem rastreamento e sem notificações automáticas.'));
    // Não modifique os cartões nem a última consulta do GPS ao alternar para manual.
  }
}
window.RadarLocationSetMode=setMode;
gps.addEventListener('click',()=>setMode('gps'));
manual.addEventListener('click',()=>setMode('manual'));
setMode('manual');
// On some computers high-accuracy GPS never resolves. Offer a low-accuracy retry,
// but do not claim success until the browser actually supplies coordinates.
const retry=document.createElement('button');retry.type='button';retry.className='secondary-btn gps-retry';
retry.textContent='Tentar localizar com precisão aproximada';retry.hidden=true;
$('monitor-start').after(retry);
let retryBusy=false;
retry.addEventListener('click',()=>{
 if(retryBusy)return;retryBusy=true;retry.disabled=true;
 monitorStatus.textContent='Tentando obter uma posição aproximada do dispositivo…';
 navigator.geolocation?.getCurrentPosition(async pos=>{
   retryBusy=false;retry.disabled=false;retry.hidden=true;
   const p={lat:pos.coords.latitude,lon:pos.coords.longitude,accuracy:pos.coords.accuracy,measuredAt:pos.timestamp};
   $('position-status').textContent='Precisão aproximada: '+Math.round(p.accuracy)+' m';
   monitorStatus.textContent='Posição aproximada encontrada. Consultando condições climáticas…';
   if(window.RadarMonitor?.consultPoint){
     try{await window.RadarMonitor.consultPoint({...p,name:'Minha localização (GPS)'},{fromGps:true});}
     catch(e){monitorStatus.textContent='A posição foi encontrada, mas não foi possível consultar todas as fontes. Tente novamente.';}
   }
 },err=>{
   retryBusy=false;retry.disabled=false;
   monitorStatus.textContent=err.code===1?'Permissão do GPS bloqueada. No navegador, clique no cadeado ao lado do endereço, permita Localização e atualize a página.':
   'O dispositivo não forneceu coordenadas. Verifique se a Localização do Windows está ativada e se o navegador tem permissão. Você pode usar a busca manual.';
 },{enableHighAccuracy:false,maximumAge:120000,timeout:18000});
});
const observer=new MutationObserver(()=>{
 if(mode!=='gps')return;
 const t=monitorStatus.textContent||'';
 retry.hidden=!(/não foi possível obter sua posição|Localização não autorizada|aguardam localização recente|API temporariamente indisponível/i.test(t));
});
observer.observe(monitorStatus,{childList:true,characterData:true,subtree:true});
})();
