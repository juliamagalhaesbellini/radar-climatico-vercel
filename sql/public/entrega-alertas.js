'use strict';
(() => {
 const key='radar-notificacoes-solicitadas-v2';let accepted=new Set();try{const x=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(x))accepted=new Set(x.map(String));}catch{}
 const attempts=new Map(),inflight=new Set();
 const feedback=text=>{const e=document.getElementById('notification-status');if(e&&e.textContent!==text)e.textContent=text;};
 async function deliver(alerts){if(!window.RadarNotifications)return;const now=Date.now(),candidates=alerts.filter(a=>!accepted.has(String(a.id_alerta))&&!inflight.has(String(a.id_alerta))&&(!attempts.has(String(a.id_alerta))||now-attempts.get(String(a.id_alerta))>=60000));if(!candidates.length)return;const rank={BAIXO:1,MEDIO:2,ALTO:3,MUITO_ALTO:4};candidates.sort((a,b)=>(rank[b.nivel_alerta]||0)-(rank[a.nivel_alerta]||0));const a=candidates[0];if(!attempts.has(String(a.id_alerta)))window.RadarApp?.toast('Atenção: previsão de tempestade para ponto em área de risco. Confira o painel.');for(const x of candidates){inflight.add(String(x.id_alerta));attempts.set(String(x.id_alerta),now);}
  let result;try{result=await window.RadarNotifications.send('Radar Climático · Alerta local',{body:a.mensagem,icon:'/assets/icon-192.png',tag:'radar-local-'+a.id_alerta,data:{url:'/#monitoramento'}});}catch{result={ok:false,message:'A notificação falhou. O alerta continua no painel; confira as permissões e teste Simular alerta.'};}
  if(result.ok){for(const x of candidates)accepted.add(String(x.id_alerta));try{localStorage.setItem(key,JSON.stringify([...accepted].slice(-1000)));}catch{}}
  for(const x of candidates)inflight.delete(String(x.id_alerta));feedback(result.message);return result;
 }
 window.RadarAlertDelivery={deliver,resetRetry(){attempts.clear();},feedback};
})();
