/* V8 – painel público: fontes datadas, mapa oceânico NOAA e avisos com ações úteis. */
(()=>{'use strict';
 const $=id=>document.getElementById(id);
 const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
 const d=t=>{const v=new Date(t);return t&&!Number.isNaN(v.getTime())?v.toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):'data não informada';};
 // Ao contrário do mapa-base geográfico, esta imagem mostra anomalias observadas reais.
 const explan=document.querySelector('.enso-map-explainer');
 if(explan){
  const fig=el('figure','v8-ocean-map');fig.id='v8-ocean-map';
  const heading=el('h4',null,'El Niño 2026 no Pacífico: onde a água está mais quente ou fria');
  const image=el('img');image.src='https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso_update/Monthly_RelSSTA_map-hr.png';
  image.alt='Mapa oficial NOAA com as anomalias de temperatura da superfície do mar no Pacífico: azul indica água mais fria que a média e vermelho indica água mais quente que a média.';
  image.loading='lazy';image.decoding='async';image.referrerPolicy='no-referrer';
  const fallback=el('div','v8-map-fallback');fallback.hidden=true;
  fallback.append(el('strong',null,'O mapa oficial não carregou neste navegador.'),el('p',null,'A escala ilustrativa abaixo ajuda a entender as cores, mas não representa medições atuais. Abra o mapa da NOAA para consultar os valores científicos.'));
  const scale=el('div','v8-ocean-scale');scale.append(el('span',null,'Azul: mais frio'),el('span',null,'Branco: normal'),el('span',null,'Vermelho: mais quente'));
  fallback.append(scale);
  image.onerror=()=>{image.hidden=true;fallback.hidden=false;};
  const cap=el('figcaption',null,'Mapa científico da NOAA. Leia o mês e o ano escritos na imagem: a imagem da fonte pode ser atualizada. Cores indicam desvio da temperatura média em °C, não a trajetória de um furacão ou a posição de um “olho”.');
  const a=el('a',null,'Abrir mapa e boletim oficial da NOAA');a.href='https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso_advisory/ensodisc.shtml';a.target='_blank';a.rel='noopener noreferrer';
  fig.append(heading,image,fallback,cap,a);explan.after(fig);
 }
 // Acesso aos avisos oficiais no ponto: não confundir indisponibilidade com ausência.
 const official=$('destination-official');
 if(official){
  const panel=el('div','v8-inmet-help');panel.append(el('strong',null,'Avisos do INMET: confira a fonte original'));
  const p=el('p',null,'Se aparecer “Indisponível”, a consulta automática não conseguiu verificar os avisos. Isso NÃO indica que o município esteja sem alerta.');
  const a=el('a','v8-official-link','Consultar avisos oficiais do INMET');a.href='https://avisos.inmet.gov.br/';a.target='_blank';a.rel='noopener noreferrer';
  panel.append(p,a);official.after(panel);
 }
 // A página de banco usa a cópia datada como referência, mas possui diagnóstico para destravar o Preview.
 const target=$('diagrama')?.querySelector('#v7-db-summary');
 if(target){
  const note=el('div','v8-api-tip');note.append(el('strong',null,'Por que os números atuais às vezes não aparecem?'));
  note.append(el('p',null,'A base de referência funciona offline; já as contagens atuais do TiDB exigem que a API da Vercel esteja funcionando e tenha as variáveis do banco configuradas no ambiente Preview.'));
  const link=el('a',null,'Verificar a API sem mostrar senhas');link.href='/diagnostico.html';link.target='_blank';link.rel='noopener noreferrer';note.append(link);target.after(note);
 }
 // Avisos oficiais fora da consulta pontual: link confiável também na central de alertas.
 const activityAlerts=$('activity-alerts');
 if(activityAlerts){const tip=el('div','v8-inmet-activity');const label=el('strong',null,'Verificar avisos vigentes para sua cidade');const link=el('a',null,'Abrir painel oficial do INMET');link.href='https://avisos.inmet.gov.br/';link.target='_blank';link.rel='noopener noreferrer';tip.append(label,link);activityAlerts.before(tip);}
 // NASA: catálogo histórico independente, filtros por estado e tipo, cartões com ficha legível.
 const nasa=$('v7-nasa-results');if(!nasa)return;
 const filters=el('div','v8-nasa-controls');
 const pick=el('select');pick.id='v8-nasa-uf';pick.setAttribute('aria-label','Filtrar ocorrências NASA por estado');
 const kind=el('select');kind.id='v8-nasa-type';kind.setAttribute('aria-label','Filtrar ocorrências NASA por tipo');
 const addOpt=(select,value,title)=>{const opt=el('option',null,title);opt.value=value;select.append(opt);};
 addOpt(pick,'','Todos os estados');addOpt(kind,'','Todos os tipos');
 const count=el('p','v8-nasa-count','Carregando catálogo NASA/EONET…');
 filters.append(pick,kind);nasa.before(filters,count);
 fetch('/data/nasa-historico-br-v11.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(obj=>{
  const records=(obj.records||[]).slice().sort((a,b)=>String(b.data_inicio||'').localeCompare(String(a.data_inicio||'')));
  const states=[...new Set(records.map(r=>String(r.area?.estado||'').trim()).filter(Boolean))].sort();states.forEach(uf=>addOpt(pick,uf,uf));
  const types=[...new Set(records.map(r=>String(r.tipo_evento||'Evento natural').trim()))].sort();types.forEach(type=>addOpt(kind,type,type));
  let visible=12;
  const more=el('button','secondary-btn','Mostrar mais ocorrências');more.type='button';
  const render=()=>{
   const filtered=records.filter(r=>(!pick.value||r.area?.estado===pick.value)&&(!kind.value||r.tipo_evento===kind.value));nasa.replaceChildren();
   count.textContent=filtered.length.toLocaleString('pt-BR')+' registros NASA/EONET com ponto de referência no Brasil. Arquivo incorporado em '+obj.archiveDate+'; os eventos mantêm suas datas originais.';
   for(const r of filtered.slice(0,visible)){
    const item=el('article','v8-nasa-event');item.append(el('b',null,r.tipo_evento||'Evento natural'),el('span',null,(r.area?.estado||'Brasil')+' • '+d(r.data_inicio)),el('small',null,r.data_fim?'Encerramento informado pelo catálogo: '+d(r.data_fim):'Sem encerramento informado no catálogo'));
    const id=String(r.descricao||'').match(/EONET_\d+/)?.[0]||String(r.id_evento||'');
    const link=el('a',null,'Ver ficha do evento e fonte');link.href='/fonte.html?'+new URLSearchParams({origem:'nasa',id,evento:r.tipo_evento||'',data:r.data_inicio||'',uf:r.area?.estado||''});link.target='_blank';link.rel='noopener noreferrer';item.append(link);nasa.append(item);
   }
   if(filtered.length>visible){nasa.append(more);more.onclick=()=>{visible+=12;render();};}
   if(!filtered.length)nasa.append(el('p',null,'Nenhum registro nesta categoria. Tente outro filtro.'));
  };
  pick.onchange=()=>{visible=12;render();};kind.onchange=()=>{visible=12;render();};render();
 }).catch(()=>{count.textContent='O arquivo histórico da NASA não pôde ser carregado. Tente atualizar a página.';});
})();
