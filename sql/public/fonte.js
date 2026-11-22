(() => {'use strict';
const params=new URLSearchParams(location.search),$=id=>document.getElementById(id);
const source={
 ibge:{name:'IBGE · Instituto Brasileiro de Geografia e Estatística',kicker:'Referências oficiais de municípios',url:'https://www.ibge.gov.br/',description:'O IBGE fornece identificações oficiais de municípios e unidades da Federação que ajudam a organizar e localizar os dados exibidos pelo Radar Climático.',note:'A presença de um município na referência oficial não significa que haja um setor de risco ou uma ocorrência registrada nele.'},
 nasa:{name:'NASA · EONET',kicker:'Catálogo de eventos naturais',url:'https://eonet.gsfc.nasa.gov/',description:'O Earth Observatory Natural Event Tracker (EONET) reúne registros de eventos ambientais com referências geográficas e temporais. Um ponto do catálogo não representa necessariamente todo o perímetro afetado.',note:'Os eventos podem ser registrados após sua ocorrência; não são alertas da Defesa Civil. Consulte a data original e os canais locais de emergência.'},
 sgb:{name:'SGB · Serviço Geológico do Brasil',kicker:'Setorização oficial de áreas de risco',url:'https://geoportal.sgb.gov.br/',description:'Os setores cadastrados pelo Serviço Geológico do Brasil resultam de levantamentos técnicos. A classificação pertence à data do estudo e não substitui uma avaliação atual do imóvel.',note:'O mapa do Radar Climático é uma representação simplificada de referência; consulte os relatórios técnicos para delimitações precisas.'},
 geosampa:{name:'GeoSampa · Prefeitura de São Paulo',kicker:'Riscos geológicos e hidrológicos',url:'https://geosampa.prefeitura.sp.gov.br/',description:'O GeoSampa disponibiliza camadas geográficas municipais de risco geológico e hidrológico, com classificações e levantamentos próprios.',note:'A cobertura do GeoSampa é municipal, não nacional. As datas originais dos levantamentos devem ser preservadas.'},
 openmeteo:{name:'Open-Meteo',kicker:'Previsão meteorológica modelada',url:'https://open-meteo.com/en/docs',description:'A Open-Meteo disponibiliza estimativas e previsões meteorológicas por coordenadas. Temperaturas e precipitação do modelo não equivalem a medições de estação em cada endereço.',note:'As previsões mudam com novas rodadas dos modelos. Verifique a data e o horário informados na consulta.'},
 inmet:{name:'INMET · Instituto Nacional de Meteorologia',kicker:'Avisos meteorológicos oficiais',url:'https://avisos.inmet.gov.br/',description:'A validade, a severidade e a abrangência dos avisos meteorológicos devem ser conferidas no canal oficial do INMET.',note:'A validade de um aviso não determina o fim de alagamentos ou deslizamentos em um local.'}
};
const selected=source[params.get('origem')]||source.sgb;
$('source-kicker').textContent=selected.kicker;$('source-name').textContent=selected.name;$('source-description').textContent=selected.description;$('source-note').textContent=selected.note;$('source-link').href=selected.url;
const fields=[['Identificador do registro',params.get('id')],['Ocorrência / evento',params.get('evento')],['Cidade',params.get('municipio')],['Estado',params.get('uf')],['Grau de risco do levantamento',params.get('risco')],['Data cadastrada',params.get('data')],['Informação original',params.get('descricao')]];
for(const [label,value] of fields){if(!value)continue;const article=document.createElement('article'),small=document.createElement('small'),strong=document.createElement('strong');small.textContent=label;strong.textContent=value.slice(0,800);article.append(small,strong);$('source-info').append(article);}
if(!$('source-info').children.length)$('source-info').textContent='Esta página apresenta a metodologia da fonte. Para consultar os registros atuais, abra o site oficial.';
})();
// Ficha tratada de um evento NASA/EONET: não abre o JSON bruto como página principal.
if(params.get('origem')==='nasa'){
 const target=$('source-info');
 const add=(label,value)=>{if(value==null||value==='')return;const a=document.createElement('article'),s=document.createElement('small'),b=document.createElement('strong');s.textContent=label;b.textContent=String(value).slice(0,700);a.append(s,b);target.append(a);};
 const when=t=>{if(!t)return 'Não informado';const a=new Date(t);return isNaN(a.getTime())?'Não informado':a.toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});};
 const safeLink=(text,href)=>{if(!/^https:\/\//i.test(href||''))return;try{const u=new URL(href);if(!['https:'].includes(u.protocol))return;const a=document.createElement('a');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';a.textContent=text;a.style.marginRight='10px';a.style.marginTop='6px';a.style.display='inline-block';$('source-link').parentElement.append(a);}catch{}};
 fetch('/data/nasa-historico-v7.json').then(r=>{if(!r.ok)throw Error('Arquivo indisponível');return r.json();}).then(data=>{
  const id=params.get('id')||'';
  const record=(data.records||[]).find(r=>{const desc=String(r.descricao||'');return desc.includes(id)||String(r.id_evento)===id;});
  if(!record)return;
  add('Tipo de evento',record.tipo_evento);
  add('Data de início no catálogo',when(record.data_inicio));
  add('Data de encerramento no catálogo',when(record.data_fim));
  add('Estado ou referência geográfica',record.area?.estado||'Brasil');
  if(Number.isFinite(Number(record.area?.latitude))&&Number.isFinite(Number(record.area?.longitude)))add('Ponto geográfico de referência',Number(record.area.latitude).toFixed(4)+', '+Number(record.area.longitude).toFixed(4));
  add('Situação',record.data_fim?'Evento encerrado no catálogo':'O catálogo não informa data de encerramento. Não é confirmação de atividade atual.');
  add('Data do arquivo consultado',data.archiveDate+' (histórico, não observação em tempo real)');
  const nasa=String(record.descricao||'').match(/https:\/\/eonet\.gsfc\.nasa\.gov\/api\/v3\/events\/EONET_\d+/)?.[0];
  if(nasa)safeLink('Conferir registro original NASA/EONET (dados técnicos)',nasa);
  const original=String(record.descricao||'').match(/https:\/\/(?!eonet\.gsfc\.nasa\.gov)[^\s·]+/)?.[0];
  if(original)safeLink('Abrir referência original do evento',original);
  $('source-note').textContent='Este é um evento ambiental catalogado pela NASA/EONET, com informação espacial aproximada. Não é um aviso meteorológico vigente nem representa toda a área afetada. Verifique a data de cada registro.';
 }).catch(()=>{add('Consulta NASA', 'O histórico detalhado não está acessível neste momento. Utilize o portal oficial no botão acima.');});
}
