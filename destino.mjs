import {contains} from './modelo.mjs';
const H=3600000;
export const SOURCES={geocode:'https://photon.komoot.io/api/',forecast:'https://api.open-meteo.com/v1/forecast',alerts:'https://apiprevmet3.inmet.gov.br/avisos/ativos'};
export function validPoint(p){return typeof p?.lat==='number'&&Number.isFinite(p.lat)&&Math.abs(p.lat)<=90&&typeof p.lon==='number'&&Number.isFinite(p.lon)&&Math.abs(p.lon)<=180;}
export async function requestSource(url,asText=false){
 // Serverless deployments may not have curl or permission to execute binaries.
 // Never surface shell commands or internal host details to visitors.
 const r=await fetch(url,{signal:AbortSignal.timeout(url.includes('apiprevmet3.inmet.gov.br/avisos/ativos')?10000:8500),headers:{'Accept':'application/json, application/xml, text/xml;q=0.9, */*;q=0.8','User-Agent':'RadarClimatico/1.0 (plataforma educacional; consulta pública)'}});
 if(!r.ok)throw Error('Fonte externa temporariamente indisponível (HTTP '+r.status+')');
 const text=await r.text();if(!text||text.length>8*1024*1024)throw Error('Resposta da fonte incompleta ou muito grande');
 if(asText)return text;
 try{return JSON.parse(text);}catch{throw Error('Fonte externa retornou formato inválido');}
}
const number=v=>typeof v==='number'&&Number.isFinite(v)?v:null;
export function forecastHours(w,now=Date.now()){
 const h=w?.hourly;if(!Array.isArray(h?.time)||!w.current||!Number.isFinite(w.current.time))throw Error('Previsão incompleta');
 if(Math.abs(w.current.time*1000-now)>2*H)throw Error('Condições retornadas estão desatualizadas');
 return h.time.map((t,i)=>({start:new Date((t-3600)*1000).toISOString(),end:new Date(t*1000).toISOString(),temperature:number(h.temperature_2m?.[i]),rain:number(h.precipitation?.[i]),probability:number(h.precipitation_probability?.[i]),code:number(h.weather_code?.[i]),gust:number(h.wind_gusts_10m?.[i])})).filter(r=>Date.parse(r.end)>now&&Date.parse(r.start)<now+72*H);
}
export function groupWindows(rows,predicate,horizonEnd){const out=[];for(const r of rows){if(!predicate(r))continue;const last=out.at(-1);if(last&&last.end===r.start){last.end=r.end;last.hours++;}else out.push({start:r.start,end:r.end,hours:1});}return out.map(w=>({...w,continuesBeyondHorizon:Date.parse(w.end)>=horizonEnd}));}
function decode(s){return String(s??'').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/&#(x[\da-f]+|\d+);/gi,(_,n)=>{const x=n[0].toLowerCase()==='x'?parseInt(n.slice(1),16):Number(n);return x>0&&x<=0x10ffff?String.fromCodePoint(x):'';}).replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&');}
function tag(xml,t){return decode(new RegExp('<(?:[\\w-]+:)?'+t+'(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w-]+:)?'+t+'>','i').exec(xml)?.[1]||'').trim();}
export function capDetails(xml){if(!/<(?:\w+:)?alert\b/.test(xml)||tag(xml,'status')!=='Actual'||tag(xml,'msgType')==='Cancel')throw Error('Aviso CAP inválido ou cancelado');const start=tag(xml,'onset')||tag(xml,'effective'),end=tag(xml,'expires');if(!/[Zz]|[+-]\d{2}:\d{2}$/.test(start)||!/[Zz]|[+-]\d{2}:\d{2}$/.test(end)||!Number.isFinite(Date.parse(start))||!Number.isFinite(Date.parse(end))||Date.parse(end)<=Date.parse(start))throw Error('Validade do aviso não informada');return {start:new Date(start).toISOString(),end:new Date(end).toISOString(),issuedAt:tag(xml,'sent'),event:tag(xml,'event'),description:tag(xml,'description'),instruction:tag(xml,'instruction')};}
export function normalizeCandidates(data){if(!Array.isArray(data?.features))throw Error('Busca retornou formato desconhecido');return data.features.filter(f=>f.geometry?.type==='Point'&&validPoint({lon:f.geometry.coordinates?.[0],lat:f.geometry.coordinates?.[1]})).slice(0,8).map(f=>{const p=f.properties||{},parts=[p.name,p.housenumber,p.street,p.district,p.city,p.state,p.postcode,p.country].filter(Boolean);return {name:[...new Set(parts)].join(', '),lat:f.geometry.coordinates[1],lon:f.geometry.coordinates[0],kind:p.osm_value||'local',precision:p.housenumber?'Endereço aproximado. Confirme o ponto no mapa.':'Referência de rua ou região, não a posição exata de um imóvel.'};});}
export class DestinationService{
 constructor({insideAt=()=>[],request=requestSource,clock=()=>Date.now()}={}){this.insideAt=insideAt;this.request=request;this.clock=clock;this.cache=new Map();this.pending=new Map();this.searchTail=Promise.resolve();this.lastSearch=0;}
 async cached(key,ttl,loader){const now=this.clock(),old=this.cache.get(key);if(old&&now-old.at<ttl)return old.value;if(this.pending.has(key))return this.pending.get(key);const work=(async()=>{const value=await loader();if(this.cache.size>=100)this.cache.delete(this.cache.keys().next().value);this.cache.set(key,{at:this.clock(),value});return value;})();this.pending.set(key,work);try{return await work;}finally{this.pending.delete(key);}}
 async search(q){if(typeof q!=='string'||q.trim().length<3||q.length>180)throw Error('Digite de 3 a 180 caracteres, incluindo cidade e estado.');q=q.trim();return this.cached('geo:'+q.toLocaleLowerCase(),3600000,async()=>{const previous=this.searchTail;let release;this.searchTail=new Promise(r=>release=r);await previous;try{const wait=Math.max(0,1100-(this.clock()-this.lastSearch));if(wait)await new Promise(r=>setTimeout(r,wait));this.lastSearch=this.clock();const url=new URL(process.env.RADAR_GEOCODER_URL||SOURCES.geocode);url.search=new URLSearchParams({q,limit:'6'}).toString();return {results:normalizeCandidates(await this.request(url.href)),source:'Photon / OpenStreetMap',fetchedAt:new Date(this.clock()).toISOString()};}finally{release();}});}
 async weather(pos){return this.cached('weather:'+pos.lat.toFixed(5)+','+pos.lon.toFixed(5),4*60000,async()=>{const p=new URLSearchParams({latitude:String(pos.lat),longitude:String(pos.lon),current:'temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m',hourly:'temperature_2m,precipitation,precipitation_probability,weather_code,wind_gusts_10m',forecast_days:'4',timezone:'auto',timeformat:'unixtime'});let w=await this.request(SOURCES.forecast+'?'+p);forecastHours(w,this.clock());return {data:w,fetchedAt:new Date(this.clock()).toISOString()};});}
 async official(pos){
  // Consulte a API oficial do INMET. O portal web e a API são sistemas distintos:
  // um link que abre no navegador não garante resposta da API na Vercel.
  const bundle=await this.cached('inmet',3*60000,async()=>{
   let lastError;
   for(let attempt=0;attempt<2;attempt++){
    try{const x=await this.request(SOURCES.alerts);
     if(!Array.isArray(x?.hoje)&&!Array.isArray(x?.futuro))throw Error('Formato da listagem de avisos alterado');
     return {records:[...(Array.isArray(x.hoje)?x.hoje:[]),...(Array.isArray(x.futuro)?x.futuro:[])],fetchedAt:new Date(this.clock()).toISOString()};
    }catch(e){lastError=e;if(attempt===0)await new Promise(r=>setTimeout(r,450));}
   }
   throw Error('Consulta aos avisos ativos do INMET falhou: '+(lastError?.message||'fonte indisponível'));
  });
  let incomplete=false;
  const candidates=new Map();
  for(const a of bundle.records){try{
   const geo=typeof a.poligono==='string'?JSON.parse(a.poligono):a.poligono;
   const g=geo?.type==='Feature'?geo.geometry:geo;
   if(!['Polygon','MultiPolygon'].includes(g?.type)){incomplete=true;continue;}
   if(!contains(g,pos.lon,pos.lat))continue;
   const id=String(a.id||a.id_sequencia||a.id_aviso||'');
   if(!/^\d+$/.test(id)){incomplete=true;continue;}
   const key=String(a.id_aviso||id);
   const old=candidates.get(key),seq=Number(a.id_sequencia||a.id||0);
   if(!old||seq>Number(old.id_sequencia||old.id||0))candidates.set(key,{...a,id});
  }catch{incomplete=true;}}
  const list=[...candidates.values()];if(list.length>12)incomplete=true;
  const alerts=(await Promise.all(list.slice(0,12).map(async a=>{
   try{
    const d=await this.cached('cap:'+a.id,5*60000,async()=>capDetails(await this.request('https://apiprevmet3.inmet.gov.br/avisos/rss/'+a.id,true)));
    if(Date.parse(d.end)<=this.clock())return null;
    return {...d,id:a.id,severity:String(a.severidade||'Não informada'),risks:Array.isArray(a.riscos)?a.riscos.map(String):[],status:Date.parse(d.start)>this.clock()?'previsto':'vigente',source:'INMET',url:'https://avisos.inmet.gov.br/'};
   }catch{
    incomplete=true;
    return {id:a.id,event:String(a.descricao||'Aviso meteorológico'),severity:String(a.severidade||'Não informada'),status:'validade não confirmada',start:null,end:null,source:'INMET',url:'https://avisos.inmet.gov.br/',description:'O ponto aparece na área de um aviso, mas não foi possível confirmar datas e vigência no boletim CAP do INMET.'};
   }
  }))).filter(Boolean);
  return {available:true,partial:incomplete,fetchedAt:bundle.fetchedAt,alerts,source:'INMET · API oficial de avisos',url:'https://avisos.inmet.gov.br/',note:incomplete?'Consulta parcial: confirme os avisos no portal oficial.':'Abrangência conferida pelo polígono oficial para o ponto consultado.'};
 }
 async consult(pos){if(!validPoint(pos))throw Error('Coordenadas inválidas');const [wr,ar]=await Promise.allSettled([this.weather(pos),this.official(pos)]);const now=this.clock();let weather={available:false,error:'Previsão indisponível. Isso não indica ausência de risco.'};if(wr.status==='fulfilled'){try{const w=wr.value.data,hours=forecastHours(w,now);if(!hours.length)throw Error('Sem previsão para as próximas horas');weather={available:true,fetchedAt:wr.value.fetchedAt,timezone:w.timezone||'UTC',current:{time:new Date(w.current.time*1000).toISOString(),temperature:number(w.current.temperature_2m),humidity:number(w.current.relative_humidity_2m),rain:number(w.current.precipitation),code:number(w.current.weather_code),wind:number(w.current.wind_speed_10m)},hours,source:'Open-Meteo · previsão modelada',url:'https://open-meteo.com/en/docs'};}catch{weather={available:false,error:'Previsão incompleta ou desatualizada. Tente novamente.'};}}
 const sectors=this.insideAt(pos).map(a=>({...a,types:a.types||[]}));return {consultedAt:new Date(now).toISOString(),point:{lat:pos.lat,lon:pos.lon},weather,official:ar.status==='fulfilled'?ar.value:{available:false,partial:true,alerts:[],error:'Não foi possível consultar os avisos do INMET. Não é possível concluir ausência de aviso.'},sectors,riskCoverage:'SGB e GeoSampa: levantamentos existentes. Fora dos setores não significa ausência de risco. Para região/rua, a análise usa apenas o ponto confirmado, não toda a região.',durationNotice:'A validade do aviso não é previsão do fim de um alagamento. Duração real do risco não determinada. Janelas do modelo são estimativas horárias e podem mudar.'};}
}
