/* Radar Climático V11 — entendimento do GPS sem confundir consulta manual com monitoramento. */
(()=>{'use strict';
 const $=id=>document.getElementById(id);
 const section=$('monitoramento');
 const cards=section?.querySelector('.monitor-cards');
 if(!cards)return;
 const panel=document.createElement('section');panel.className='v11-location-summary';panel.id='v11-location-summary';panel.setAttribute('aria-label','Entenda sua consulta de localização');panel.setAttribute('role','status');
 const heading=document.createElement('div');heading.className='v11-location-top';
 const title=document.createElement('strong');title.className='v11-location-heading';
 const badge=document.createElement('span');badge.className='v11-location-badge';
 heading.append(title,badge);
 const description=document.createElement('p');description.className='v11-location-description';
 const help=document.createElement('p');help.className='v11-location-help';
 panel.append(heading,description,help);cards.before(panel);
 const observed=['monitor-status','position-status','inside-status','storm-status','weather-time','location-mode-status'];
 let raf=0;
 function update(){
   raf=0;
   const mode=window.RadarLocationMode||'manual';
   const active=!!$('monitor-start')?.disabled && !$('monitor-stop')?.disabled;
   const position=($('position-status')?.textContent||'').trim();
   const nearby=($('v9-nearest-sector')?.textContent||'').trim();
   const inside=($('inside-status')?.textContent||'').trim();
   const status=($('monitor-status')?.textContent||'').trim();
   const last=($('weather-time')?.textContent||'').trim();
   panel.dataset.mode=mode;
   panel.dataset.active=active?'true':'false';
   if(mode==='manual'){
     title.textContent='🔎 Consulta por endereço';badge.textContent='MANUAL';
     description.textContent='Você escolhe uma cidade ou endereço. A consulta não usa rastreamento contínuo nem ativa notificações automáticas.';
     help.textContent='Para receber avisos neste dispositivo com a localização atualizada, mude para “Usar minha localização (GPS)” e ative o monitoramento.';
   } else if(active){
     title.textContent='📍 Monitoramento por GPS ativo';badge.textContent='GPS ATIVO';
     if(/Desativada|Sem consulta/i.test(position)||!position){description.textContent='Obtendo a localização fornecida pelo dispositivo. Aguarde a primeira consulta ou use “Verificar agora”.';}
     else {description.textContent='Localização recebida do dispositivo. '+position+'. '+(/sem setor|nenhum setor/i.test(inside)?'Não há setor mapeado contendo exatamente esse ponto.':'A situação dos setores mapeados aparece nos cartões abaixo.');}
     help.textContent=(nearby&&/aproximadamente|distância|próximo/i.test(nearby)?'Referência de setor próximo disponível abaixo. ':'')+'A previsão não substitui avisos da Defesa Civil e a ausência de setor não significa ausência de risco.';
   }else{
     title.textContent='📍 Localização por GPS selecionada';badge.textContent='GPS DESATIVADO';
     description.textContent='O monitoramento não está ativo. Clique em “Ativar monitoramento” para autorizar a localização e consultar o ponto atual.';
     help.textContent='A permissão para notificações e a permissão de GPS são diferentes. Você também pode alternar para busca manual.';
   }
   if(mode==='gps'&&active&&last&&!/sem consulta|—/i.test(last))badge.title='Última consulta registrada: '+last;
   if(mode==='gps'&&/temporariamente indisponível|falha na consulta/i.test(status))help.textContent='A posição pode ter sido encontrada, mas uma fonte não respondeu. Confira a hora da última consulta e tente novamente; isso não indica segurança.';
 }
 function schedule(){if(raf)return;raf=requestAnimationFrame(update);}
 for(const id of observed){const node=$(id);if(node)new MutationObserver(schedule).observe(node,{childList:true,characterData:true,subtree:true,attributes:false});}
 for(const id of ['mode-gps','mode-manual','monitor-start','monitor-stop','monitor-check'])$(id)?.addEventListener('click',()=>{schedule();setTimeout(schedule,350);});
 // Preserve the existing monitor and source request logic — this widget only interprets status.
 schedule();
})();
