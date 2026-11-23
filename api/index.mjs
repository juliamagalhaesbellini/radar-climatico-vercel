import fs from 'node:fs';
import path from 'node:path';
import {timingSafeEqual} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {schema,labels,contains,stormWindow,exportSQL} from '../modelo.mjs';
import {DestinationService,validPoint} from '../destino.mjs';
import {estaNoBrasil,tipoNasaEmPortugues} from '../territorio.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=name=>JSON.parse(fs.readFileSync(path.join(ROOT,name),'utf8'));
let snapshot,geometryIndex,geoByFile,sectorById,dbPool,brasilGeo;
const brasil=()=>brasilGeo??=read('public/data/brasil.geojson');
function model(){return snapshot??=read('modelo.json');}
function geo(){return geometryIndex??=read('geo-index.json');}
function index(){if(!sectorById){const x=read('public/data/index.json');sectorById=new Map(x.sectors.map(r=>[String(r[0]),{id:r[0],city:x.cities[r[1]],risk:r[2],types:r[3],date:r[4],source:x.extra?.[r[0]]?.fonte||1}]));}return sectorById;}
function insideAt(pos){const byFile=new Map();for(const [id,file,b] of geo())if(pos.lon>=b[0]&&pos.lon<=b[2]&&pos.lat>=b[1]&&pos.lat<=b[3]){if(!byFile.has(file))byFile.set(file,new Set());byFile.get(file).add(String(id));}
 const found=[];for(const [file,ids] of byFile){const collection=read('public/data/'+file);for(const f of collection.features||[]){const id=String(f.properties?.objectid);if(!ids.has(id)||!contains(f.geometry,pos.lon,pos.lat))continue;const x=index().get(id);if(x&&!found.some(z=>String(z.id)===id))found.push(x);}}return found;}
const destination=new DestinationService({insideAt});
const env=process.env;
async function pool(){if(dbPool)return dbPool;if(!env.TIDB_HOST||!env.TIDB_USER||!env.TIDB_PASSWORD)return null;
 const mysql=(await import('mysql2/promise')).default;
 return dbPool=mysql.createPool({host:env.TIDB_HOST,port:Number(env.TIDB_PORT||4000),user:env.TIDB_USER,password:env.TIDB_PASSWORD,database:env.TIDB_DATABASE||'radar_climatico_diagrama',ssl:{minVersion:'TLSv1.2',rejectUnauthorized:true},waitForConnections:true,connectionLimit:2,connectTimeout:8000});}

// The snapshot is always available; TiDB is used for read-only queries when configured.
async function tablePage(type,offset,limit){const p=await pool();if(!p)return {total:model()[type].length,registros:model()[type].slice(offset,offset+limit),origin:'snapshot'};
 try{const [count]=await p.query('SELECT COUNT(*) AS n FROM `'+type+'`');const [rows]=await p.query('SELECT * FROM `'+type+'` ORDER BY `'+schema[type][0]+'` LIMIT ? OFFSET ?',[limit,offset]);return {total:Number(count[0].n),registros:rows,origin:'TiDB'};}catch(e){console.error('TiDB read failed',e.code||e.message);return {total:model()[type].length,registros:model()[type].slice(offset,offset+limit),origin:'snapshot'};}}
async function forecast(pos){const q=new URLSearchParams({latitude:String(pos.lat),longitude:String(pos.lon),current:'temperature_2m,relative_humidity_2m,precipitation,weather_code',hourly:'weather_code,precipitation,precipitation_probability,wind_gusts_10m',forecast_days:'2',timezone:'UTC'});
 const r=await fetch('https://api.open-meteo.com/v1/forecast?'+q,{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('Open-Meteo HTTP '+r.status);const w=await r.json();if(!w.current||!Array.isArray(w.hourly?.time))throw Error('Previsão incompleta');if(Math.abs(Date.now()-Date.parse(w.current.time+'Z'))>2*3600000)throw Error('Previsão desatualizada');return {source:'Open-Meteo — previsão modelada',data:w,fetchedAt:new Date().toISOString(),storm:stormWindow(w)};}
let activityCache=null,activityPromise=null,dbStatusCache=null;
async function connectionStatus(){
 if(!env.TIDB_HOST||!env.TIDB_USER||!env.TIDB_PASSWORD)return {configured:false,connected:false,message:'TiDB não configurado. Exibindo dados da cópia de referência.'};
 if(dbStatusCache&&Date.now()-dbStatusCache.at<60000)return dbStatusCache.value;
 try{const p=await pool();await p.query('SELECT 1 AS ok');const value={configured:true,connected:true,message:'Conexão TiDB verificada por consulta de leitura.'};dbStatusCache={at:Date.now(),value};return value;}
 catch(e){console.error('TiDB ping failed:',e.code||e.message);const value={configured:true,connected:false,message:'TiDB configurado, mas a consulta de conexão falhou. Exibindo cópia de referência quando necessário.'};dbStatusCache={at:Date.now(),value};return value;}
}
let countCache=null;
async function totalsForStatus(connected,snapshotTotals){
 if(!connected)return snapshotTotals;
 if(countCache&&Date.now()-countCache.at<120000)return countCache.value;
 try{const p=await pool();const names=Object.keys(schema);const values=await Promise.all(names.map(name=>p.query('SELECT COUNT(*) AS n FROM `'+name+'`')));const totals=Object.fromEntries(names.map((name,i)=>[name,Number(values[i][0][0].n)]));countCache={at:Date.now(),value:totals};return totals;}
 catch(e){console.error('TiDB total query failed',e.code||e.message);return snapshotTotals;}
}
function snapshotActivity(){const db=model(),areas=new Map(db.AreaRisco.map(a=>[a.id_area,a]));return {clima:db.DadoClimatico.slice(-30).reverse().map(r=>({...r,area:areas.get(r.id_area),origem:'Cópia de referência'})),eventos:db.EventoClimatico.slice(-30).reverse().map(r=>({...r,area:areas.get(r.id_area),origem:'Cópia de referência'})),alertas:db.Alerta.slice(-30).reverse()};}
async function recentEonet(){
 try{
  const endpoint='https://eonet.gsfc.nasa.gov/api/v3/events?'+new URLSearchParams({status:'all',days:'365',bbox:'-74,6,-33,-34',limit:'500'});
  const response=await fetch(endpoint,{signal:AbortSignal.timeout(11000),headers:{Accept:'application/json'}});
  if(!response.ok)throw Error('NASA HTTP '+response.status);
  const data=await response.json();if(!Array.isArray(data.events))throw Error('Formato NASA inesperado');
  const items=[];
  for(const item of data.events){
   const points=(item.geometry||[]).filter(g=>g.type==='Point'&&Array.isArray(g.coordinates)&&g.coordinates.length>=2).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
   const g=points.find(x=>{const [lon,lat]=x.coordinates;return estaNoBrasil(lon,lat,brasil());});
   if(!g)continue;
   const [lon,lat]=g.coordinates,source=(item.sources||[]).find(a=>/^https:\/\//.test(a.url||''));
   const category=(item.categories||[]).map(c=>c.title).filter(Boolean).join(', ');
   items.push({id_evento:String(item.id||''),tipo_evento:tipoNasaEmPortugues(item),titulo_original:String(item.title||'').slice(0,180),categoria:category,data_inicio:g.date||null,data_fim:item.closed||null,descricao:'Registro NASA/EONET em ponto do território brasileiro. Título original: '+String(item.title||'Evento sem título').slice(0,180),area:{municipio:'Ponto geográfico catalogado',estado:'Brasil',latitude:lat,longitude:lon},origem:'NASA EONET · consulta realizada em '+new Date().toISOString(),url_fonte:source?.url||'https://eonet.gsfc.nasa.gov/'});
  }
  items.sort((a,b)=>String(b.data_inicio||'').localeCompare(String(a.data_inicio||'')));
  return {items:items.slice(0,60),at:new Date().toISOString(),ok:true};
 }catch(e){console.error('NASA EONET read failed',String(e.message||e).slice(0,100));return {items:[],at:null,ok:false,error:'Consulta NASA EONET indisponível; catálogo histórico preservado.'};}
}
async function activity(force=false){
 if(!force&&activityCache&&Date.now()-activityCache.at<60000)return activityCache.value;
 if(activityPromise)return activityPromise;
 activityPromise=(async()=>{
  const nasaTask=recentEonet();const data=snapshotActivity(),status={clima:'Registros da cópia publicada',eventos:'Registros históricos publicados',checkedAt:new Date().toISOString(),storage:'snapshot',nasa:'Catálogo histórico'};
  try{const p=await pool();if(p){
   const [[clima],[eventos],[alertas]]=await Promise.all([
    p.query('SELECT d.*, a.municipio AS ref_municipio, a.estado AS ref_estado, a.latitude AS ref_latitude, a.longitude AS ref_longitude FROM `DadoClimatico` d LEFT JOIN `AreaRisco` a ON a.id_area=d.id_area ORDER BY d.data_hora DESC LIMIT 30'),
    p.query('SELECT e.*, a.municipio AS ref_municipio, a.estado AS ref_estado, a.latitude AS ref_latitude, a.longitude AS ref_longitude FROM `EventoClimatico` e LEFT JOIN `AreaRisco` a ON a.id_area=e.id_area ORDER BY e.data_inicio DESC LIMIT 30'),
    p.query('SELECT * FROM `Alerta` ORDER BY data_hora_emissao DESC LIMIT 30')
   ]);
   const convert=r=>{const {ref_municipio,ref_estado,ref_latitude,ref_longitude,...fields}=r;return {...fields,area:{municipio:ref_municipio,estado:ref_estado,latitude:ref_latitude,longitude:ref_longitude},origem:'TiDB'};};
   data.clima=clima.map(convert);data.eventos=eventos.map(convert);data.alertas=alertas;
   const last=data.clima[0]?.data_hora;status.clima='TiDB · registro climático mais recente: '+(last?new Date(last).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):'sem registros');
   status.eventos='TiDB · registros históricos · última data: '+(data.eventos[0]?.data_inicio?new Date(data.eventos[0].data_inicio).toLocaleDateString('pt-BR'):'não informada');status.storage='TiDB';
  }}catch(e){console.error('TiDB activity read failed:',e.code||e.message);status.clima='TiDB indisponível · exibindo cópia de referência (não atual)';status.eventos='Cópia histórica · verifique a data de cada evento';}
  const nasa=await nasaTask;data.eventos=data.eventos.filter(r=>{const a=r.area||{};return a.longitude!==null&&a.longitude!==undefined&&a.latitude!==null&&a.latitude!==undefined&&estaNoBrasil(Number(a.longitude),Number(a.latitude),brasil());});if(nasa.items.length){data.eventos=[...nasa.items,...data.eventos].slice(0,30);status.nasa='NASA EONET (eventos abertos e encerrados, últimos 365 dias; recorte Brasil) consultado em '+new Date(nasa.at).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'});}else status.nasa=nasa.ok?'NASA EONET consultado: nenhum evento localizado no recorte; confira o catálogo original':'NASA EONET indisponível; eventos históricos mantidos';
  const value={status,...data};activityCache={at:Date.now(),value};return value;
 })();try{return await activityPromise;}finally{activityPromise=null;}
}

function reply(res,status,data,headers={}){res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');for(const [k,v] of Object.entries(headers))res.setHeader(k,v);res.end(JSON.stringify(data));}
function validMonitor(p){return validPoint(p)&&Number.isFinite(p.accuracy)&&p.accuracy>=0&&Number.isFinite(p.measuredAt)&&Math.abs(Date.now()-p.measuredAt)<120000;}

// Sincronização diária de previsões modeladas (não medições nem alertas oficiais).
// O CRON_SECRET é validado na rota antes de qualquer consulta externa ou escrita.
async function syncForecasts(){
 const p=await pool();if(!p)throw Error('TiDB não configurado');
 const [areas]=await p.query('SELECT id_area,latitude,longitude FROM `AreaRisco` WHERE latitude IS NOT NULL AND longitude IS NOT NULL ORDER BY id_area LIMIT 8');
 let inserted=0,existing=0,failed=0;
 for(const area of areas){
  try{
   const q=new URLSearchParams({latitude:String(area.latitude),longitude:String(area.longitude),current:'temperature_2m,relative_humidity_2m,precipitation',timezone:'UTC'});
   const r=await fetch('https://api.open-meteo.com/v1/forecast?'+q,{signal:AbortSignal.timeout(10000)});
   if(!r.ok)throw Error('Open-Meteo HTTP '+r.status);
   const w=await r.json();const c=w.current;
   if(!c||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(c.time))throw Error('Previsão inválida');
   const hour=c.time.replace('T',' ')+':00';
   if(Math.abs(Date.now()-Date.parse(c.time+'Z'))>2*3600000)throw Error('Previsão desatualizada');
   const [old]=await p.execute('SELECT id_dado_climatico FROM `DadoClimatico` WHERE id_area=? AND id_fonte=4 AND data_hora=? LIMIT 1',[area.id_area,hour]);
   if(old.length){existing++;continue;}
   await p.execute('INSERT INTO `DadoClimatico` (data_hora,precipitacao,temperatura,umidade,nivel_rio,id_area,id_fonte) VALUES (?,?,?,?,NULL,?,4)',[hour,c.precipitation??null,c.temperature_2m??null,c.relative_humidity_2m??null,area.id_area]);
   inserted++;
  }catch(e){failed++;console.error('Sync area failed',area.id_area,e.message);}
 }
 return {consulted:areas.length,inserted,existing,failed,source:'Open-Meteo (dados modelados, não medições)',at:new Date().toISOString()};
}

export default async function handler(req,res){const url=new URL(req.url,'https://radar.invalid'),p=url.pathname;try{
 if(p==='/api/cron/clima'){
  if(req.method!=='GET')return reply(res,405,{erro:'Método não permitido'});
  const secret=env.CRON_SECRET;
  const authorization=req.headers?.authorization;
  if(!secret||typeof authorization!=='string')return reply(res,401,{erro:'Não autorizado'});
  const received=Buffer.from(authorization);
  const expected=Buffer.from('Bearer '+secret);
  if(received.length!==expected.length||!timingSafeEqual(received,expected))return reply(res,401,{erro:'Não autorizado'});
  const result=await syncForecasts();
  return reply(res,result.failed?207:200,{ok:result.failed===0,...result});
 }
 if(req.method==='POST'&&!['/api/destino/buscar','/api/destino/consultar','/api/monitor/start','/api/monitor/stop','/api/ponto'].includes(p))return reply(res,405,{erro:'Operação de escrita indisponível nesta implantação. A base original foi preservada.'});
 if(p==='/api/diagnostico')return reply(res,200,{build:'V8',api:true,environment:env.VERCEL_ENV||'local',tidbVariablesConfigured:Boolean(env.TIDB_HOST&&env.TIDB_USER&&env.TIDB_PASSWORD),tidbVariableNames:{TIDB_HOST:Boolean(env.TIDB_HOST),TIDB_USER:Boolean(env.TIDB_USER),TIDB_PASSWORD:Boolean(env.TIDB_PASSWORD)},snapshotAvailable:fs.existsSync(path.join(ROOT,'modelo.json')),inmetPortal:'https://avisos.inmet.gov.br/',inmetApi:'https://apiprevmet3.inmet.gov.br/avisos/ativos',nasaEndpoint:'NASA EONET v3 · 365 dias · bbox Brasil',notice:'Sem dados sensíveis nesta resposta. Configure as variáveis em Preview na Vercel e confirme se a função responde; não compartilhe senhas.'});
 if(p==='/api/diagnostico/fontes'){
  const probe=async(name,url,check)=>{
   try{const r=await fetch(url,{signal:AbortSignal.timeout(11500),headers:{'User-Agent':'RadarClimatico/1.0 (projeto educacional)','Accept':'application/json'}});
    if(!r.ok)return {name,reachable:false,httpStatus:r.status,message:'Fonte respondeu com erro HTTP'};
    const body=await r.json();return {name,reachable:check(body),message:check(body)?'Fonte respondeu no formato esperado':'Fonte respondeu, mas o formato precisa ser revisto'};
   }catch(e){return {name,reachable:false,message:'Não foi possível consultar automaticamente a fonte nesta tentativa'};}
  };
  const results=await Promise.all([
   probe('INMET – API de avisos ativos','https://apiprevmet3.inmet.gov.br/avisos/ativos',x=>Array.isArray(x?.hoje)||Array.isArray(x?.futuro)),
   probe('NASA – catálogo EONET','https://eonet.gsfc.nasa.gov/api/v3/events?limit=1&days=14&status=all',x=>Array.isArray(x?.events))
  ]);
  return reply(res,200,{checkedAt:new Date().toISOString(),results,notice:'Indisponibilidade da API não indica ausência de avisos. Consulte o portal oficial do INMET.'});
 }
 if(p==='/api/versao')return reply(res,200,{app:'RadarClimatico',build:'2026-11-22-V12-modos-independentes',installationId:'vercel'});
 if(p==='/api/schema')return reply(res,200,{entidades:schema,rotulos:labels,armazenamento:'Snapshot de referência; TiDB opcional somente leitura'});
 if(p==='/api/status'){const db=model(),conn=await connectionStatus();const totals=await totalsForStatus(conn.connected,Object.fromEntries(Object.keys(schema).map(k=>[k,db[k].length])));const checkedAt=new Date().toISOString();const activities={status:{checkedAt,clima:'Consulta meteorológica independente',nasa:'NASA EONET consultada na seção Ocorrências',storage:conn.connected?'TiDB verificado':'Cópia de referência'}};return reply(res,200,{persistencia:{modo:conn.connected?'TiDB conectado + cópia de referência':conn.configured?'TiDB configurado + cópia de referência':'Cópia de referência',conectado:conn.connected,mensagem:conn.message},atividade:activities.status,fontes:{checkedAt:activities.status.checkedAt,nextCheckAt:null,state:activities.status.clima+' · '+activities.status.nasa+'. A extração dos setores é estática.',version:'atividade-2026-11-22'},monitor:{active:false,position:null,checkedAt:null,status:'Monitoramento por requisição; a consulta manual não ativa alertas automáticos',weather:null,inside:[],alerts:[],error:null},totais:totals,totaisOrigem:conn.connected?'TiDB (contagem verificada ou cópia no caso de indisponibilidade)':'Cópia de referência'});}
 if(p==='/api/modelo'){const type=url.searchParams.get('entidade');if(!schema[type])return reply(res,400,{erro:'Entidade inválida'});const offset=Math.max(0,Math.floor(Number(url.searchParams.get('offset'))||0)),limit=Math.min(100,Math.max(1,Math.floor(Number(url.searchParams.get('limit'))||20)));const page=await tablePage(type,offset,limit);return reply(res,200,{entidade:type,campos:schema[type],...page});}
 if(p==='/api/avisos'){
  const lat=Number(url.searchParams.get('lat')),lon=Number(url.searchParams.get('lon'));
  if(!url.searchParams.has('lat')||!url.searchParams.has('lon')||!validPoint({lat,lon}))return reply(res,400,{erro:'Coordenadas inválidas'});
  try{return reply(res,200,await destination.official({lat,lon}));}
  catch(e){return reply(res,503,{available:false,partial:true,alerts:[],error:'Não foi possível verificar os avisos atuais pela API do INMET. Isso não significa ausência de avisos.',url:'https://avisos.inmet.gov.br/',source:'INMET'});}
 }
 if(p==='/api/atividade')return reply(res,200,await activity(url.searchParams.get('refresh')==='1'));
 if(p==='/api/destino/buscar'){const q=req.body?.q;if(typeof q!=='string'||q.trim().length<3||q.length>180)return reply(res,400,{erro:'Endereço inválido'});return reply(res,200,await destination.search(q));}
 if(p==='/api/destino/consultar'){if(!validPoint(req.body))return reply(res,400,{erro:'Coordenadas inválidas'});return reply(res,200,await destination.consult(req.body));}
 if(p==='/api/monitor/stop')return reply(res,200,{ok:true});
 if(p==='/api/monitor/start'){const pos=req.body;if(!validMonitor(pos))return reply(res,400,{erro:'Localização inválida ou desatualizada'});const inside=insideAt(pos);let weather=null,error=null;try{weather=await forecast(pos);}catch(e){error=e.message;}
 const status=error?'Previsão indisponível. Não significa ausência de risco.':pos.accuracy>100?'Localização com baixa precisão. Alertas aguardam precisão de até 100 m.':!inside.length?'Ponto fora dos setores mapeados. Não comprova ausência de risco.':weather.storm?'Tempestade prevista e setor mapeado. Acompanhe a Defesa Civil.':'Ponto em setor mapeado; sem código de tempestade nas próximas 3 horas.';
 const alerts=!error&&pos.accuracy<=100&&weather?.storm?inside.map((a,i)=>({id_alerta:i+1,data_hora_emissao:new Date().toISOString(),tipo_alerta:'RISCO_LOCAL_E_TEMPESTADE_PREVISTA',status:'ATIVO',mensagem:`Ponto em setor de risco ${a.risk} de ${a.city?.nome||'local não informado'}. Previsão modelada de tempestade nas próximas 3 horas. Aviso do aplicativo, não oficial. Consulte a Defesa Civil.`})):[];
 return reply(res,200,{active:true,position:{accuracy:pos.accuracy},checkedAt:new Date().toISOString(),status,weather,inside,alerts,error,limitation:'Monitoramento somente enquanto a página envia novas posições; não há serviço de alertas em segundo plano.'});}
 if(p==='/api/ponto'){if(!validPoint(req.body))return reply(res,400,{erro:'Coordenadas inválidas'});const inside=insideAt(req.body);let weather=null,error=null;try{weather=await forecast(req.body);}catch(e){error='Previsão indisponível. '+e.message+' Não significa ausência de risco.';}return reply(res,200,{inside,weather,manual:true,error});}
 if(p==='/api/exportar-sql')return reply(res,403,{erro:'Exportação SQL pública desativada para proteger os dados. Use o backup local.'});
 return reply(res,404,{erro:'Endpoint não encontrado'});
 }catch(e){console.error('API error',e.message);return reply(res,503,{erro:'Consulta temporariamente indisponível: '+e.message});}}
