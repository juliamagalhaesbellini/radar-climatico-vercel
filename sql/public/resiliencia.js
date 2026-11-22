/* Consulta resiliente, sem criar dados ou avisos fictícios. */
(()=>{'use strict';
const TIMEOUT=11000;
function abort(ms=TIMEOUT){return AbortSignal.timeout(ms);}
async function json(url, options={}){const limit=String(url).startsWith('/api/destino/consultar')?38000:String(url).startsWith('/api/avisos')?34000:TIMEOUT;const res=await fetch(url,{...options,signal:abort(limit)});const raw=await res.text();let data;try{data=JSON.parse(raw);}catch{throw Error('Serviço retornou resposta incompleta.');}if(!res.ok)throw Error(data?.erro||'Serviço indisponível (HTTP '+res.status+').');return data;}
const point=p=>p&&Number.isFinite(Number(p.lat))&&Number.isFinite(Number(p.lon))&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180;
async function search(q){
 const base=q.trim();if(base.length<3)throw Error('Digite uma cidade, bairro ou endereço.');
 const strategies=[async()=>{
  const d=await json('https://photon.komoot.io/api/?'+new URLSearchParams({q:base,limit:'6',lang:'pt'}));
  return (d.features||[]).filter(f=>f.geometry?.type==='Point').map(f=>{const a=f.properties||{},[lon,lat]=f.geometry.coordinates;return {lat,lon,name:[a.name,a.street,a.district,a.city,a.state,a.country].filter(Boolean).filter((x,i,v)=>v.indexOf(x)===i).join(', '),kind:a.osm_value||'local',precision:'Localização aproximada: confirme o marcador no mapa.'};});
 },async()=>{
  const u='https://nominatim.openstreetmap.org/search?'+new URLSearchParams({q:base,format:'jsonv2',limit:'5',addressdetails:'1',accept_language:'pt-BR'});
  const d=await json(u);return d.map(a=>({lat:Number(a.lat),lon:Number(a.lon),name:a.display_name,kind:a.type||'local',precision:'Localização aproximada: confirme o marcador no mapa.'}));
 },async()=>{
  const city=base.split(',')[0].trim();const d=await json('https://geocoding-api.open-meteo.com/v1/search?'+new URLSearchParams({name:city,count:'5',language:'pt',format:'json'}));return (d.results||[]).map(a=>({lat:a.latitude,lon:a.longitude,name:[a.name,a.admin1,a.country].filter(Boolean).join(', '),kind:'city',precision:'Centro aproximado da cidade, não endereço específico.'}));
 }];
 for(const strategy of strategies){try{const rows=(await strategy()).filter(point);if(rows.length)return {results:rows,source:'Serviço público de localização',fetchedAt:new Date().toISOString()};}catch(e){console.info('Geocodificação alternativa:',e.message);}}
 throw Error('Não foi possível localizar este endereço agora. Confira a grafia ou toque diretamente no mapa.');
}
async function weather(p){
 if(!point(p))throw Error('Coordenadas não informadas.');
 const params=new URLSearchParams({latitude:String(p.lat),longitude:String(p.lon),current:'temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m',hourly:'temperature_2m,precipitation,precipitation_probability,weather_code,wind_gusts_10m',forecast_days:'4',timezone:'auto',timeformat:'unixtime'});
 const w=await json('https://api.open-meteo.com/v1/forecast?'+params);if(!Number.isFinite(w.current?.time)||!Array.isArray(w.hourly?.time))throw Error('Previsão incompleta');
 const now=Date.now();if(Math.abs(w.current.time*1000-now)>2*3600000)throw Error('Previsão fora do horário atual');
 const h=w.hourly,number=v=>Number.isFinite(v)?v:null;
 const hours=h.time.map((t,i)=>({start:new Date((t-3600)*1000).toISOString(),end:new Date(t*1000).toISOString(),temperature:number(h.temperature_2m?.[i]),rain:number(h.precipitation?.[i]),probability:number(h.precipitation_probability?.[i]),code:number(h.weather_code?.[i]),gust:number(h.wind_gusts_10m?.[i])})).filter(r=>Date.parse(r.end)>now&&Date.parse(r.start)<now+72*3600000);
 if(!hours.length)throw Error('Previsão horária vazia');
 return {available:true,fetchedAt:new Date().toISOString(),timezone:w.timezone||'UTC',current:{time:new Date(w.current.time*1000).toISOString(),temperature:number(w.current.temperature_2m),humidity:number(w.current.relative_humidity_2m),rain:number(w.current.precipitation),code:number(w.current.weather_code),wind:number(w.current.wind_speed_10m)},hours,source:'Open-Meteo — consulta direta',url:'https://open-meteo.com/en/docs'};
}
async function checkOfficial(p){try{const res=await fetch('/api/avisos?'+new URLSearchParams({lat:String(p.lat),lon:String(p.lon)}),{signal:AbortSignal.timeout(34000),cache:'no-store'});if(!res.ok)throw Error('Fonte indisponível');const data=await res.json();if(data.available===true)return data;}catch{}return {available:false,partial:true,alerts:[],error:'Não foi possível confirmar os avisos INMET. Confira a página oficial.'};}
async function consult(p){const [w,o]=await Promise.all([weather(p),checkOfficial(p)]);return {consultedAt:new Date().toISOString(),point:{lat:Number(p.lat),lon:Number(p.lon)},weather:w,official:o,sectors:[],riskCoverage:'Setores locais não verificados na consulta alternativa. Ausência de setores não significa segurança.',durationNotice:'A duração real de um alagamento ou deslizamento não pode ser determinada apenas pela previsão.',alternative:true};}
async function activity(){
 const now=new Date().toISOString();const value={status:{clima:'Consulta alternativa aos serviços meteorológicos públicos',eventos:'Eventos catalogados da NASA, quando acessíveis',nasa:'NASA EONET: verificando',checkedAt:now,storage:'Consulta direta — TiDB não verificado'},clima:[],eventos:[],alertas:[]};
 try{const [w]=await Promise.all([weather({lat:-23.55,lon:-46.63})]);value.clima.push({id_dado_climatico:'consulta-direta',temperatura:w.current.temperature,umidade:w.current.humidity,precipitacao:w.current.rain,data_hora:w.current.time,area:{municipio:'São Paulo (ponto de referência)',estado:'SP'},origem:'Open-Meteo, consulta direta'});value.status.clima='Open-Meteo · referência de São Paulo consultada em '+new Date().toLocaleString('pt-BR')+' (não representa todo o estado)';}catch{value.status.clima='Open-Meteo indisponível nesta tentativa. Não há dado atual confirmado.';}
 try{const d=await json('https://eonet.gsfc.nasa.gov/api/v3/events?status=all&days=365&bbox=-74,6,-33,-34&limit=250');for(const a of d.events||[]){const g=(a.geometry||[]).findLast(e=>e.type==='Point');if(!g)continue;const [lon,lat]=g.coordinates||[];if(!Number.isFinite(lon)||!Number.isFinite(lat)||lon < -74||lon > -33||lat < -34||lat > 6)continue;value.eventos.push({id_evento:a.id,tipo_evento:a.title||'Evento natural',data_inicio:g.date,data_fim:a.closed||null,descricao:'https://eonet.gsfc.nasa.gov/',area:{municipio:'Ponto do catálogo NASA',estado:'Brasil',latitude:lat,longitude:lon},origem:'NASA EONET · consulta direta'});}value.status.nasa='NASA EONET · histórico e eventos em andamento, últimos 365 dias · consulta de '+new Date().toLocaleString('pt-BR');}catch{value.status.nasa='NASA EONET não respondeu. Mostrando o arquivo histórico do projeto, com datas preservadas.';
 try{const archive=await json('/data/nasa-historico-v7.json');value.eventos=(archive.records||[]).slice(0,30);value.status.eventos='NASA EONET · arquivo histórico com '+archive.count+' eventos (cópia de '+archive.archiveDate+'); não representa eventos atuais.';}catch{value.status.eventos='NASA indisponível; não foi possível abrir o arquivo histórico.';}}
 return value;
}
function status(){return {persistencia:{modo:'TiDB não verificado nesta tentativa',mensagem:'API temporariamente indisponível. Esta informação não comprova desconexão do banco.',conectado:false},fontes:{state:'Atualização não confirmada',checkedAt:null,nextCheckAt:null,version:'indisponivel'},monitor:{active:false},totais:{}};}
async function api(url,data){const options=data===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)};
 try{const result=await json(url,options);if(url.endsWith('/api/destino/consultar')){if(!result.weather?.available){try{result.weather=await weather(data);result.weatherFallback=true;}catch{}}if(!result.official?.available){try{result.official=await checkOfficial(data);}catch{}}}return result;
 }catch(e){if(url.endsWith('/api/destino/buscar'))return search(data.q);if(url.endsWith('/api/destino/consultar'))return consult(data);if(url.startsWith('/api/atividade'))return activity();if(url==='/api/status')return status();throw e;}}
 async function monitor(p){const result=await consult(p);const storm=result.weather.hours.slice(0,4).some(h=>[95,96,99].includes(h.code));return {active:true,position:{accuracy:p.accuracy},checkedAt:result.consultedAt,status:'GPS obtido. Previsão consultada diretamente. Setores de risco e avisos oficiais não foram verificados nesta consulta alternativa.',weather:{data:{current:{time:result.weather.current.time.replace(/Z$/,''),temperature_2m:result.weather.current.temperature},hourly:{time:result.weather.hours.map(h=>h.end.replace(/Z$/,'')),weather_code:result.weather.hours.map(h=>h.code),precipitation:result.weather.hours.map(h=>h.rain),precipitation_probability:result.weather.hours.map(h=>h.probability)}},fetchedAt:result.consultedAt,storm},inside:[],alerts:[],error:null,partial:true};}
 window.RadarSources={api,search,weather,consult,monitor};
})();
