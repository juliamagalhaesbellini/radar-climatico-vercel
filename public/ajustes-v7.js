/* V7: leitura pública, dados históricos verificáveis, consulta nacional por capital. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text!==undefined)a.textContent=text;return a;};
const fmt=(n,unit='')=>Number.isFinite(Number(n))&&n!==null?Number(n).toLocaleString('pt-BR',{maximumFractionDigits:1})+unit:'Não disponível';
const date=t=>{if(!t)return 'Sem data';const d=new Date(t);return Number.isFinite(d.getTime())?d.toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):'Data não informada';};
const timeout=ms=>AbortSignal.timeout(ms);
const safeJson=async(url,ms=12000)=>{const r=await fetch(url,{signal:timeout(ms),cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);const t=await r.text();try{return JSON.parse(t);}catch{throw Error('Resposta JSON inválida');}};
// O filtro de setores permanece funcional no código, mas apenas UMA caixa de pesquisa fica visível.
const search=$('search');if(search){const box=search.closest('.search-field');if(box){box.hidden=true;box.style.setProperty('display','none','important');box.setAttribute('aria-hidden','true');search.tabIndex=-1;}}
document.querySelector('.v6-single-search-hint')?.remove();
const reset=$('reset');if(reset){reset.textContent='↻ Redefinir filtros do mapa';reset.addEventListener('click',()=>{if($('map-address'))$('map-address').value='';$('map-address-results')?.replaceChildren();if($('map-address-status'))$('map-address-status').textContent='Filtros redefinidos. O mapa permanece na posição atual; pesquise outro endereço para mudar o local.';});}
const mapLegend=$('map-legend-unified');if(mapLegend){const footer=el('p','v7-sector-explain','Legenda: número de setores de risco cadastrados no recorte, e não número de desastres ocorridos.');mapLegend.append(footer);}
const processBars=$('process-bars');if(processBars){const update=()=>{for(const bar of processBars.querySelectorAll('.bar-item')){const head=bar.querySelector('.bar-head');const name=head?.querySelector('span');if(name&&!name.textContent?.trim()){name.textContent='Processo não identificado';name.title='Tipo de processo não informado no registro';}}};new MutationObserver(update).observe(processBars,{childList:true,subtree:true});update();}
// Explicação geográfica acessível. A cor da faixa NÃO equivale a um mapa de anomalias real.
const loc=document.querySelector('.v7-enso-locator');loc?.addEventListener('toggle',()=>{if(loc.open)setTimeout(()=>window.dispatchEvent(new Event('resize')),180);});
// O painel de categorias antigo é técnico e não faz parte da leitura pública.
const technical=$('diagrama')?.querySelector('.entity-view');if(technical){technical.hidden=true;technical.style.display='none';}
const rawGrid=$('entity-grid');if(rawGrid){rawGrid.hidden=true;rawGrid.style.display='none';}
const labels={AreaRisco:'Áreas de risco',DadoClimatico:'Dados climáticos',EventoClimatico:'Eventos registrados',Vulnerabilidade:'Vulnerabilidades',Alerta:'Alertas do banco',OrgaoResponsavel:'Órgãos responsáveis',AvaliacaoRisco:'Avaliações de risco',FonteDados:'Fontes cadastradas'};
async function loadDatabaseSummary(){const target=$('v7-db-cards');if(!target)return;
 let s;try{s=await safeJson('/data/resumo-v7.json',9000);}catch{$('v7-db-caption').textContent='Resumo não carregado. Verifique a conexão e abra a seção de fontes.';return;}
 let totals={...s.snapshotTotals};let caption='Cópia publicada em '+s.snapshotDate+'. Valores históricos, não consulta em tempo real.';
 // O número de áreas foi validado diretamente no TiDB em 22/11, mesmo que Preview esteja sem credenciais.
 totals.AreaRisco=s.verifiedAreaRisco;
 try{const r=await safeJson('/api/status',8500);if(r.persistencia?.conectado&&r.totais&&Object.values(r.totais).some(Number.isFinite)){totals={...totals,...r.totais};caption='TiDB conectado e contagens consultadas nesta visita ('+date(new Date().toISOString())+').';}
 else caption+=' TiDB não verificado neste Preview. Confira as variáveis de ambiente da Vercel.';
 }catch{caption+=' API indisponível no Preview. Confira a função e as variáveis na Vercel.';}
 $('v7-db-caption').textContent=caption;target.replaceChildren();
 for(const [type,label] of Object.entries(labels)){const card=el('article','v7-db-card');card.append(el('span',null,label),el('strong',null,fmt(totals[type])),el('small',null,caption.startsWith('TiDB conectado')?'TiDB · consulta verificada':type==='AreaRisco'?'TiDB · contagem conferida em 22/11':'Cópia de referência · 17/11'));target.append(card);}
}
const capitals={AC:['Rio Branco',-9.974,-67.824],AL:['Maceió',-9.666,-35.735],AP:['Macapá',0.034,-51.069],AM:['Manaus',-3.102,-60.025],BA:['Salvador',-12.977,-38.502],CE:['Fortaleza',-3.717,-38.543],DF:['Brasília',-15.794,-47.882],ES:['Vitória',-20.315,-40.312],GO:['Goiânia',-16.679,-49.254],MA:['São Luís',-2.530,-44.302],MT:['Cuiabá',-15.598,-56.094],MS:['Campo Grande',-20.469,-54.620],MG:['Belo Horizonte',-19.917,-43.934],PA:['Belém',-1.456,-48.503],PB:['João Pessoa',-7.119,-34.845],PR:['Curitiba',-25.429,-49.271],PE:['Recife',-8.054,-34.882],PI:['Teresina',-5.091,-42.803],RJ:['Rio de Janeiro',-22.907,-43.173],RN:['Natal',-5.794,-35.211],RS:['Porto Alegre',-30.034,-51.230],RO:['Porto Velho',-8.762,-63.904],RR:['Boa Vista',2.823,-60.675],SC:['Florianópolis',-27.596,-48.549],SP:['São Paulo',-23.551,-46.633],SE:['Aracaju',-10.910,-37.074],TO:['Palmas',-10.184,-48.334]};
const caps=Object.entries(capitals);
let allWeather=null;
async function fetchAllCapitals(){const params=new URLSearchParams({latitude:caps.map(([,x])=>x[1]).join(','),longitude:caps.map(([,x])=>x[2]).join(','),current:'temperature_2m,relative_humidity_2m,precipitation',forecast_days:'1',timeformat:'unixtime',timezone:'America/Sao_Paulo'});
 const response=await safeJson('https://api.open-meteo.com/v1/forecast?'+params,18000);const rows=Array.isArray(response)?response:[response];if(rows.length!==caps.length)throw Error('A fonte retornou '+rows.length+' de '+caps.length+' pontos');return rows;}
function showCapitals(value='BR'){
 const host=$('v7-state-weather-results');if(!host)return;host.replaceChildren();
 if(!allWeather){host.textContent='Sem dados confirmados neste momento. Tente atualizar ou consulte a previsão para uma cidade específica.';return;}
 let shown=0;for(const [i,[uf,[city]]] of caps.entries()){
  if(value!=='BR'&&value!==uf)continue;const w=allWeather[i],c=w?.current;const a=el('article','v7-capital-card');a.append(el('b',null,city+' · '+uf),el('strong',null,fmt(c?.temperature_2m,' °C')),el('span',null,'Umidade '+fmt(c?.relative_humidity_2m,'%')+' · chuva '+fmt(c?.precipitation,' mm')),
   el('small',null,'Open-Meteo · referência na capital · '+(Number.isFinite(c?.time)?date(c.time*1000):'hora não informada')));host.append(a);shown++;}
 if(shown===0)host.textContent='Não há referência disponível para esse estado.';
}
async function loadCapitals(){const host=$('v7-state-weather-results');if(!host)return;host.textContent='Consultando a previsão modelada nas capitais das 27 unidades federativas…';try{allWeather=await fetchAllCapitals();showCapitals($('v7-uf')?.value||'BR');}catch(e){allWeather=null;host.textContent='Não foi possível atualizar a previsão nacional nesta tentativa. Não significa ausência de risco. Consulte uma cidade na aba Clima no destino.';}}
const actions=$('v7-weather-actions');if(actions){const select=el('select');select.id='v7-uf';select.setAttribute('aria-label','Escolha um estado para mostrar a previsão na capital');const all=el('option',null,'Brasil · 27 capitais');all.value='BR';select.append(all);for(const [uf,[city]] of caps){const opt=el('option',null,city+' · '+uf);opt.value=uf;select.append(opt);}select.addEventListener('change',()=>showCapitals(select.value));const btn=el('button','secondary-btn','Atualizar previsões por estado');btn.type='button';btn.addEventListener('click',loadCapitals);actions.append(select,btn);loadCapitals();}
async function renderNasaArchive(){const host=$('v7-nasa-results');if(!host)return;host.textContent='Carregando histórico NASA/EONET…';try{const archive=await safeJson('/data/nasa-historico-br-v11.json',8500);const records=archive.records||[];host.replaceChildren();$('v7-nasa-status').textContent=archive.count+' ocorrências do catálogo NASA/EONET incorporadas em '+archive.archiveDate+' (históricas; não indicam alertas vigentes).';
  const list=el('div','v7-nasa-grid');for(const r of records.slice(0,12)){const a=el('article','v7-nasa-event');a.append(el('b',null,r.tipo_evento||'Evento natural'),el('span',null,(r.area?.estado||'Local não identificado')+' · início: '+date(r.data_inicio)),el('small',null,'NASA/EONET · arquivo histórico'));
    const link=el('a',null,'Ver detalhes e fonte');const id=String(r.descricao||'').match(/EONET_\d+/)?.[0]||String(r.id_evento||'');link.href='/fonte.html?'+new URLSearchParams({origem:'nasa',id,evento:r.tipo_evento||'',data:r.data_inicio||'',uf:r.area?.estado||'',descricao:'Registro histórico NASA/EONET. Consulte a ficha para ver origem e dados oficiais.'});link.target='_blank';link.rel='noopener noreferrer';a.append(link);list.append(a);}host.append(list);
  const foot=el('p','privacy-note','Estes são exemplos do arquivo de '+archive.count+' eventos. A consulta ao vivo da NASA aparece separadamente no painel de ocorrências, quando disponível.');host.append(foot);
 }catch{host.textContent='Histórico NASA não pôde ser carregado. Confira a conexão.';}}
loadDatabaseSummary(); // A ficha NASA é renderizada pela V8.
// Diagnóstico discreto e sem credenciais para facilitar correção do Preview.
const section=$('diagrama');if(section){const row=el('p','privacy-note');row.id='v7-diagnostic-note';row.append('Diagnóstico da API de testes: ');const link=el('a',null,'verificar API e configuração Preview');link.href='/api/diagnostico';link.target='_blank';link.rel='noopener noreferrer';row.append(link);section.append(row);}
})();
