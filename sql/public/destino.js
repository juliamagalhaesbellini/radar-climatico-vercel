/* Consulta por destino. O endereço fica somente em memória nesta sessão. */
(() => {
 const $=id=>document.getElementById(id),H=3600000;
 let selected=null,last=null,map=null,marker=null,sequence=0,busy=false;
 const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
 const fmt=(v,unit='')=>typeof v==='number'&&Number.isFinite(v)?new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1}).format(v)+unit:'Não informado';
 const zone=()=>last?.weather?.timezone||'America/Sao_Paulo';
 function stamp(v){if(!v||!Number.isFinite(Date.parse(v)))return 'Não informado';return new Intl.DateTimeFormat('pt-BR',{timeZone:zone(),day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}).format(new Date(v));}
 function code(c){if(c===0)return 'Céu limpo';if(c>=1&&c<=3)return 'Parcialmente nublado ou encoberto';if([45,48].includes(c))return 'Nevoeiro';if(c>=51&&c<=57)return 'Garoa';if(c>=61&&c<=67)return 'Chuva';if(c>=71&&c<=77)return 'Neve';if(c>=80&&c<=82)return 'Pancadas de chuva';if([85,86].includes(c))return 'Pancadas de neve';if([95,96,99].includes(c))return 'Trovoadas / tempestade';return 'Condição não informada';}
 async function post(path,data){return window.RadarSources.api(path,data);}
 function setStatus(t){$('destination-status').textContent=t;}
 function resetReport(){last=null;$('destination-report').hidden=true;$('destination-refresh').disabled=true;}
 function initMap(){if(map||!window.L)return;map=L.map('destination-map',{scrollWheelZoom:false}).setView([-14.7,-51.8],4);const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'}).addTo(map);let failed=false;tiles.on('tileerror',()=>{if(!failed){failed=true;$('destination-map-note').textContent='O fundo do mapa está indisponível. As coordenadas do ponto continuam disponíveis.';}});map.on('click',e=>{++sequence;selected={lat:e.latlng.lat,lon:e.latlng.lng,name:'Ponto escolhido no mapa',precision:'Ponto selecionado manualmente.'};resetReport();showPoint(false);setStatus('Novo ponto escolhido. Toque em “Consultar este ponto”.');});}
 function showPoint(recenter=true){initMap();if(map){if(marker)map.removeLayer(marker);marker=L.circleMarker([selected.lat,selected.lon],{radius:9,color:'#145d50',fillOpacity:1}).addTo(map);if(recenter)map.setView([selected.lat,selected.lon],selected.kind==='city'?11:15);map.invalidateSize();}$('destination-point').textContent=selected.name+' · '+selected.lat.toFixed(5)+', '+selected.lon.toFixed(5);$('destination-precision').textContent=selected.precision+' A previsão usa uma célula meteorológica, não uma medição no imóvel.';$('destination-consult').disabled=false;$('destination-location').hidden=false;}
 async function consult(){if(!selected||busy)return;const id=++sequence,pos={...selected};busy=true;$('destination-consult').disabled=true;$('destination-refresh').disabled=true;$('destination-report').hidden=true;setStatus('Consultando previsão, setores mapeados e avisos oficiais…');try{const x=await post('/api/destino/consultar',{lat:pos.lat,lon:pos.lon});if(id!==sequence)return;await window.RadarWeatherFallback?.(x,pos);last=x;render();$('destination-report').hidden=false;setStatus('Consulta concluída. Confira as fontes, os horários e as limitações abaixo.');}catch(e){if(id===sequence){last=null;setStatus('Não foi possível consultar: '+e.message+' Não é possível concluir ausência de risco.');}}finally{busy=false;$('destination-consult').disabled=!selected;$('destination-refresh').disabled=!last;}}
 function groups(rows,pred){const out=[];for(const r of rows){if(!pred(r))continue;const l=out.at(-1);if(l&&l.end===r.start){l.end=r.end;l.hours++;}else out.push({start:r.start,end:r.end,hours:1});}return out;}
 function card(title,value,note){const a=make('article',undefined,'destination-metric');a.append(make('span',title),make('strong',value),make('small',note));return a;}
 function render(){if(!last)return;const data=last,w=data.weather,root=$('destination-weather');root.replaceChildren();$('destination-summary').replaceChildren();const now=Date.now(),end=now+Number($('destination-period').value)*H;
 const rows=w.available?w.hours.filter(h=>Date.parse(h.end)>now&&Date.parse(h.start)<end):[];
 if(w.available&&rows.length){const rains=rows.map(r=>r.rain).filter(v=>v!==null),probs=rows.map(r=>r.probability).filter(v=>v!==null);$('destination-summary').append(card('Temperatura agora (estimativa)',fmt(w.current.temperature,' °C'),code(w.current.code)+' · valor calculado por modelo, não medido no local'),card('Maior chance de chuva',probs.length?fmt(Math.max(...probs),'%'):'Não informado','Máximo horário no período selecionado'),card('Chuva estimada',rains.length?fmt(rains.reduce((a,b)=>a+b,0),' mm'):'Não informado','Soma dos intervalos exibidos. Pode incluir parte da hora atual.'),card('Avisos oficiais no ponto',data.official.available?String(data.official.alerts.length):'Indisponível',data.official.partial?'Verificação parcial: confira o INMET.':'Veja vigência e abrangência abaixo.'));
 const temps=rows.map(r=>r.temperature).filter(v=>Number.isFinite(v));if(Number.isFinite(w.current?.temperature))temps.push(w.current.temperature);if(temps.length){$('destination-summary').append(card('Máxima no período',fmt(Math.max(...temps),' °C'),'Maior valor entre agora e a previsão selecionada'),card('Mínima no período',fmt(Math.min(...temps),' °C'),'Menor valor entre agora e a previsão selecionada'));}
 const storm=rows.some(r=>[95,96,99].includes(r.code));
 const heavy=rows.some(r=>Number.isFinite(r.rain)&&r.rain>=10),gust=rows.some(r=>Number.isFinite(r.gust)&&r.gust>=50),hot=rows.some(r=>Number.isFinite(r.temperature)&&r.temperature>=35);
 const mappedHigh=(data.sectors||[]).some(r=>/alto/i.test(r.risk||''));
 const officialKnown=data.official?.available&&!data.official?.partial;
 const matchingAlerts=(data.official?.alerts||[]).filter(a=>!a.end||Date.parse(a.end)>now).filter(a=>!a.start||Date.parse(a.start)<end);
 const elevated=storm||heavy||matchingAlerts.length>0;
 const uncertain=!data.official?.available||data.official?.partial;
 const guidance=make('article',undefined,'destination-guidance'+(elevated?' urgent':gust||mappedHigh||hot?' strong':''));
 guidance.append(make('h4','É recomendável visitar este local no período escolhido?'));
 const verdict=elevated?'Recomendação: considere ADIAR atividades externas ou procurar outra rota/horário.':gust||mappedHigh||hot?'Recomendação: redobre os cuidados antes de sair.':uncertain?'Avaliação incompleta: não é possível confirmar se a visita é recomendada.':'Sem sinais elevados nos indicadores consultados, mas isso não garante que o local seja seguro.';
 guidance.append(make('p',verdict));
 const why=make('ul');const reasons=[];
 if(matchingAlerts.length)reasons.push('Existe(m) '+matchingAlerts.length+' aviso(s) meteorológico(s) do INMET possivelmente aplicável(is) à janela. Confira severidade e validade abaixo.');
 if(storm)reasons.push('O modelo prevê trovoadas ou tempestade em parte do período.');
 if(heavy)reasons.push('Uma ou mais horas têm previsão de pelo menos 10 mm de chuva (critério informativo do app).');
 if(gust)reasons.push('Há rajadas previstas a partir de 50 km/h (critério informativo do app).');
 if(hot)reasons.push('Há temperatura prevista a partir de 35 °C; planeje hidratação e pausas.');
 if(mappedHigh)reasons.push('O ponto coincide com setor de risco alto ou muito alto em levantamento cadastrado, que pode não ser atual.');
 if(!data.sectors.length)reasons.push('Não há setor mapeado contendo exatamente o ponto: isso não indica ausência de risco.');
 if(uncertain)reasons.push('A consulta aos avisos oficiais foi indisponível ou parcial, portanto a avaliação não está completa.');
 if(!reasons.length)reasons.push('Os indicadores consultados não apontam as condições destacadas acima nesta janela. Novas informações podem mudar a avaliação.');
 for(const item of reasons)why.append(make('li',item));guidance.append(why);
 guidance.append(make('p','Orientação prática: confira os horários com maior chuva no gráfico, evite travessias alagadas e encostas durante chuva intensa, acompanhe a Defesa Civil e os avisos do INMET. Não há garantia de segurança para deslocamentos.','privacy-note'));
 root.append(guidance);
 const dash=make('div',undefined,'destination-dashboard');
 const bars=make('div',undefined,'destination-bars');bars.setAttribute('role','list');bars.setAttribute('aria-label','Gráfico de barras da chuva prevista por hora na janela escolhida. Passe o mouse ou toque em cada barra para ver detalhes.');
 // Faixas didáticas por volume horário; NÃO são limiares oficiais de aviso.
 const rainClass=v=>v<0.1?'sem-chuva':v<2.5?'fraca':v<10?'moderada':v<25?'forte':'intensa';
 const rainLabel={ 'sem-chuva':'Sem chuva significativa',fraca:'Chuva fraca',moderada:'Chuva moderada',forte:'Chuva forte',intensa:'Chuva muito intensa'};
 const values=rows.map(r=>Number.isFinite(r.rain)?Math.max(0,r.rain):0);
 const maxRain=Math.max(1,...values),axisMax=Math.ceil(maxRain*2)/2;
 const peakIndex=values.indexOf(Math.max(...values));const peak=rows[peakIndex];
 const summary=make('div',undefined,'v9-rain-overview');
 const sumCard=(label,value,note)=>{const a=make('div',undefined,'v9-rain-summary');a.append(make('span',label),make('strong',value),make('small',note));return a;};
 summary.append(sumCard('Maior chuva por hora',fmt(values[peakIndex],' mm'),stamp(peak.start)),
   sumCard('Chuva acumulada prevista',fmt(values.reduce((a,b)=>a+b,0),' mm'),'Soma dos intervalos apresentados'),
   sumCard('Maior chance de chuva',probs.length?fmt(Math.max(...probs),'%'):'Não informada','Probabilidade em uma hora do período'));
 const legend=make('div',undefined,'v9-rain-legend');legend.setAttribute('aria-label','Legenda didática das cores por volume de chuva por hora');
 for(const [level,label] of [['sem-chuva','Sem chuva'],['fraca','Fraca: 0,1 a 2,4 mm'],['moderada','Moderada: 2,5 a 9,9 mm'],['forte','Forte: 10 a 24,9 mm'],['intensa','Muito intensa: 25 mm ou mais']]){
   const item=make('span',undefined,'v9-rain-legend-item');const dot=make('i',undefined,'v9-rain-color '+level);dot.setAttribute('aria-hidden','true');item.append(dot,make('span',label));legend.append(item);
 }
 for(const [i,r] of rows.entries()){
  const v=values[i],level=rainClass(v);
  const hour=make('div',undefined,'destination-hour v9-rain-'+level);
  const value=make('span',v>=0.1?fmt(v):'');
  const block=make('i',undefined,'destination-hour-bar');block.style.height=Math.max(3,Math.round(v/axisMax*155))+'px';
  hour.title=stamp(r.start)+' — '+rainLabel[level]+': '+fmt(r.rain,' mm')+' na hora; chance de chuva: '+fmt(r.probability,'%')+'; temperatura: '+fmt(r.temperature,' °C');
  hour.tabIndex=0;hour.setAttribute('role','listitem');hour.setAttribute('aria-label',hour.title);
  hour.append(value,block,make('small',i%Math.max(1,Math.round(rows.length/12))===0?new Date(r.start).toLocaleTimeString('pt-BR',{timeZone:w.timezone,hour:'2-digit',minute:'2-digit'}):''));bars.append(hour);
 }
 const graph=make('div',undefined,'v9-rain-graph');
 const axis=make('div',undefined,'v9-rain-axis');axis.setAttribute('aria-hidden','true');axis.append(make('span',fmt(axisMax)+' mm'),make('span',fmt(axisMax/2)+' mm'),make('span','0 mm'));
 graph.append(axis,bars);
 const head=make('h4','Quando e quanto vai chover?');
 dash.append(head,make('p','Volume previsto em cada hora. Passe o mouse ou toque em uma barra para ver horário, chance de chuva e temperatura.','v9-rain-intro'),summary,legend,graph,make('p','Cores e faixas de intensidade são uma explicação criada pelo Radar Climático e NÃO equivalem aos níveis de alerta oficiais do INMET. Previsão modelada, sujeita a atualização.','destination-chart-legend'));
 const cards=make('div',undefined,'destination-forecast-cards');
 const sample=rows.filter((_,i)=>i%Math.max(1,Math.ceil(rows.length/8))===0).slice(0,8);
 for(const r of sample){const a=make('article');a.append(make('span',stamp(r.start)),make('b',fmt(r.temperature,' °C')),make('span',code(r.code)),make('span','Chuva: '+fmt(r.rain,' mm')+' · chance: '+fmt(r.probability,'%')));cards.append(a);}
 dash.append(make('h4','Resumo dos horários'),cards);
 root.append(dash);
 root.append(make('p','Open-Meteo · previsão modelada. Consulta: '+stamp(w.fetchedAt)+'. Referência atual: '+stamp(w.current.time)+'. Fuso: '+w.timezone+'.','privacy-note'));
 const windows=make('div',undefined,'destination-windows');
 for(const [label,pred,rule] of [
 ['Chuva prevista',r=>r.rain!==null&&r.rain>=.1,'Precipitação modelada de pelo menos 0,1 mm por intervalo.'],
 ['Trovoadas / tempestade',r=>[95,96,99].includes(r.code),'Códigos WMO 95, 96 ou 99 da previsão.'],
 ['Rajadas de vento',r=>r.gust!==null&&r.gust>=50,'Destaque informativo do app: rajadas previstas a partir de 50 km/h.'],
 ['Calor',r=>r.temperature!==null&&r.temperature>=35,'Destaque informativo do app: temperatura prevista a partir de 35 °C.'],
 ['Frio',r=>r.temperature!==null&&r.temperature<=10,'Destaque informativo do app: temperatura prevista de até 10 °C.']]){
  const a=make('article',undefined,'destination-window'),gs=groups(rows,pred);a.append(make('h4',label));
  if(gs.length){const ul=make('ul');for(const g of gs){ul.append(make('li',stamp(g.start)+' a '+stamp(g.end)+' · '+g.hours+' intervalo(s) de 1 h'+(Date.parse(g.end)>=end?' · chega ao limite consultado':'')));}a.append(ul);}else a.append(make('p','Nenhum intervalo atende a este critério no modelo consultado. Isso não descarta outros riscos.'));
  a.append(make('small',rule+' Não é classificação oficial de risco.'));windows.append(a);
 }root.append(windows,make('p','Janelas estimadas, sujeitas a mudança. O fim de uma janela não determina o fim do risco no local.','destination-caution'));
 const scroll=make('div',undefined,'destination-table-scroll'),table=make('table');scroll.tabIndex=0;scroll.setAttribute('role','region');scroll.setAttribute('aria-label','Previsão horária. Deslize para ver os horários e as colunas.');const caption=make('caption','Previsão horária no período escolhido');table.append(caption);const thead=make('thead'),tr=make('tr');for(const t of ['Intervalo local','Condição','Temperatura','Chuva','Chance','Rajadas']){const th=make('th',t);th.scope='col';tr.append(th);}thead.append(tr);table.append(thead);const tbody=make('tbody');for(const r of rows){const tr=make('tr');for(const t of [stamp(r.start)+' a '+stamp(r.end),code(r.code),fmt(r.temperature,' °C'),fmt(r.rain,' mm'),fmt(r.probability,'%'),fmt(r.gust,' km/h')])tr.append(make('td',t));tbody.append(tr);}table.append(tbody);scroll.append(table);const more=make('details',undefined,'destination-weather-table-details');more.append(make('summary','Ver todos os horários e dados detalhados em tabela'),scroll);root.append(more);
 }else{ $('destination-summary').append(card('Temperatura agora','Indisponível','A fonte não respondeu com informações atuais'),card('Máxima no período','Indisponível','Não há previsão válida para o período selecionado'),card('Mínima no período','Indisponível','Não há previsão válida para o período selecionado'));root.append(make('p',(w.error||'Previsão horária indisponível.')+' Tente Atualizar consulta. Consulte também o INMET. Não é possível inferir ausência de risco.','destination-caution'));}
 const official=$('destination-official');official.replaceChildren();if(!data.official.available)official.append(make('p',data.official.error,'destination-caution'));else{official.append(make('p','INMET · consulta '+stamp(data.official.fetchedAt)+(data.official.partial?' · verificação parcial, alguns avisos não puderam ser validados.':''),'privacy-note'));if(!data.official.alerts.length)official.append(make('p','Nenhum aviso aplicável ao ponto foi identificado nesta consulta'+(data.official.partial?' parcial':'')+'. Isso não comprova ausência de risco climático.'));
 for(const a of data.official.alerts){const art=make('article',undefined,'destination-official-card');art.append(make('h4',a.event+' · '+a.severity),make('p','Situação: '+a.status+'. Validade: '+stamp(a.start)+' a '+stamp(a.end)+'.'));if(a.end)art.append(make('p','Fim de validade informado pelo INMET. A duração real dos impactos não é determinada por esse horário.'));art.append(make('p',a.description||a.risks.join(' ')));if(a.instruction)art.append(make('p','Orientações da fonte: '+a.instruction));const link=make('a','Ver aviso na fonte');link.href=a.url;link.target='_blank';link.rel='noopener noreferrer';art.append(link);official.append(art);}}
 const risk=$('destination-risk');risk.replaceChildren();risk.append(make('h4','Alagamento, inundação e outros riscos locais'),make('p','Duração real do risco: não determinada. Chuva prevista e alerta regional não confirmam alagamento em uma rua.'));
 if(data.sectors.length){for(const a of data.sectors)risk.append(make('p','Setor '+a.id+' · grau '+a.risk+' · '+(a.types?.join(', ')||'Processo não informado')+' · '+(a.source===1?'SGB':'GeoSampa')+' · levantamento '+(a.date||'sem data informada')+'.'));}else risk.append(make('p','O ponto não está dentro de um setor desta base. Não é possível classificar o risco local de alagamento ou deslizamento apenas com essa informação.'));
 const flood=data.official.alerts.filter(a=>/alag|inunda|enxurr|desliz/i.test([a.event,a.description,...(a.risks||[])].join(' ')));if(flood.length)risk.append(make('p','Há aviso regional que menciona alagamento, inundação ou deslizamento. Consulte os detalhes e o período do aviso acima.','destination-caution'));
 risk.append(make('p',data.riskCoverage,'privacy-note'),make('p',data.durationNotice,'privacy-note'));
 $('destination-refresh').disabled=false;
 }
 $('destination-search').addEventListener('submit',async e=>{e.preventDefault();if(busy)return;const q=$('destination-query').value.trim(),id=++sequence;selected=null;resetReport();$('destination-consult').disabled=true;$('destination-results').replaceChildren();if(q.length<3){setStatus('Digite o endereço ou região, incluindo cidade e estado.');return;}busy=true;$('destination-search-button').disabled=true;setStatus('Buscando locais. Você poderá confirmar o resultado no mapa.');try{const x=await post('/api/destino/buscar',{q});if(id!==sequence)return;if(!x.results.length)setStatus('Nenhum local encontrado. Tente nome da rua e cidade, bairro, região ou CEP. Você também pode escolher um ponto no mapa.');else{setStatus('Escolha o local correto. Depois confira o ponto e a abrangência.');for(const r of x.results){const b=make('button',r.name,'destination-result');b.type='button';b.onclick=()=>{++sequence;selected=r;resetReport();showPoint();$('destination-results').replaceChildren();setStatus('Confira o ponto no mapa. Toque em “Consultar este ponto” para ver a previsão e os avisos.');};$('destination-results').append(b);}}initMap();$('destination-location').hidden=false;if(map)setTimeout(()=>map.invalidateSize(),100);}catch(e){if(id===sequence)setStatus('Busca indisponível: '+e.message+' Escolha um ponto no mapa ou tente novamente.');initMap();$('destination-location').hidden=false;}finally{busy=false;$('destination-search-button').disabled=false;}});
 $('destination-query').addEventListener('input',()=>{++sequence;selected=null;resetReport();$('destination-consult').disabled=true;$('destination-results').replaceChildren();setStatus('Digite um endereço ou região e pressione Buscar local.');});
 $('destination-consult').onclick=consult;$('destination-refresh').onclick=consult;$('destination-period').onchange=render;
 setInterval(()=>{if(selected&&last&&!busy&&!document.hidden&&navigator.onLine)consult();},10*60000);
 window.addEventListener('online',()=>{if(selected&&last&&!busy)consult();});window.addEventListener('offline',()=>{++sequence;resetReport();setStatus('Sem conexão. A previsão e os avisos não podem ser atualizados. Isso não indica ausência de risco.');});
})();
