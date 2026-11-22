'use strict';
(()=>{
 const button=document.getElementById('simulate-alert'),panel=document.getElementById('simulation-alert'),message=document.getElementById('simulation-message'),status=document.getElementById('simulation-notification-status');
 if(!button||!panel)return;let sequence=0;
 document.getElementById('simulation-dismiss').onclick=()=>{panel.hidden=true;button.focus();};
 button.onclick=async()=>{
  panel.hidden=false;
  const text='SIMULAÇÃO: exemplo de um alerta de risco alto com previsão de tempestade nas próximas 3 horas. Este teste não representa condições reais na sua localização. Nenhum registro foi salvo no banco.';
  message.textContent=text+' Teste iniciado em '+new Date().toLocaleString('pt-BR')+'.';status.textContent='O exemplo está sendo exibido na tela.';panel.scrollIntoView?.({behavior:'smooth',block:'center'});button.disabled=true;
  try{const service=window.RadarNotifications;if(!service){status.textContent='Simulação exibida na tela. Recarregue a página para atualizar o componente de notificações.';return;}const enabled=await service.enable();if(!enabled.ok){status.textContent='Simulação exibida na tela. '+enabled.message;return;}const result=await service.send('SIMULAÇÃO — Radar Climático',{body:text,icon:'/assets/icon-192.png',tag:'radar-simulacao-'+Date.now()+'-'+(++sequence),data:{url:'/#monitoramento',simulacao:true}});status.textContent='Simulação exibida na tela. '+result.message;
  }catch{status.textContent='Simulação exibida na tela. Não foi possível solicitar a notificação; confira as permissões do navegador e do sistema.';}
  finally{button.disabled=false;}
 };
})();
