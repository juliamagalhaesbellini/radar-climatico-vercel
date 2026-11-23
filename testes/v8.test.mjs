import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DestinationService} from '../destino.mjs';
import handler from '../api/index.mjs';
const t=Date.parse('2026-11-22T15:00:00.000Z');
const polygon=JSON.stringify({type:'Polygon',coordinates:[[[-43,-23],[-42,-23],[-42,-22],[-43,-22],[-43,-23]]]});
const cap='<alert><status>Actual</status><msgType>Alert</msgType><sent>2026-11-22T14:00:00Z</sent><info><event>Tempestade</event><onset>2026-11-22T12:00:00Z</onset><expires>2026-11-22T21:00:00Z</expires></info></alert>';
test('INMET: deduplica hoje/futuro e verifica alerta geograficamente no ponto',async()=>{
 let requests=[];
 const service=new DestinationService({clock:()=>t,request:async(url,asText)=>{
  requests.push(url);
  if(url.endsWith('/avisos/ativos'))return {hoje:[{id:34,id_aviso:16,id_sequencia:2,poligono:polygon,severidade:'Perigo'}],futuro:[{id:34,id_aviso:16,id_sequencia:2,poligono:polygon,severidade:'Perigo'}]};
  if(url.endsWith('/avisos/rss/34'))return cap;
  throw Error('unexpected '+url);
 }});
 const out=await service.official({lat:-22.4,lon:-42.5});
 assert.equal(out.available,true);assert.equal(out.alerts.length,1);
 assert.equal(out.alerts[0].event,'Tempestade');assert.equal(out.alerts[0].status,'vigente');
 assert.equal(requests.filter(s=>s.includes('/rss/')).length,1);
});
test('INMET: sem alertas apenas depois de verificar a listagem oficial',async()=>{
 const service=new DestinationService({clock:()=>t,request:async()=>({hoje:[],futuro:[]})});
 const out=await service.official({lat:-22.4,lon:-42.5});assert.equal(out.available,true);assert.deepEqual(out.alerts,[]);assert.equal(out.partial,false);
});
test('INMET: falha real da API não é confundida com zero avisos',async()=>{
 let calls=0;const service=new DestinationService({clock:()=>t,request:async()=>{calls++;throw Error('timeout');}});
 await assert.rejects(service.official({lat:-22.4,lon:-42.5}),/falhou/i);
 assert.equal(calls,2);
});
test('HTML V8 contém mapa da NOAA, link INMET e painel de diagnóstico sem credenciais',()=>{
 const root=new URL('../public/',import.meta.url);
 const js=fs.readFileSync(new URL('ajustes-v8.js',root),'utf8');
 const html=fs.readFileSync(new URL('index.html',root),'utf8');
 const diag=fs.readFileSync(new URL('diagnostico.html',root),'utf8');
 assert.match(js,/Monthly_RelSSTA_map-hr.png/);
 assert.match(js,/https:\/\/avisos\.inmet\.gov\.br\//);
 assert.match(js,/fonte\.html\?/);
 assert.match(html,/ajustes-v8.js/);
 assert.match(diag,/api\/diagnostico\/fontes/);
});
test('API V8 diagnóstico não retorna credenciais',async()=>{
 const res={setHeader(){},end(text){this.data=JSON.parse(text);}};
 await handler({url:'/api/diagnostico',method:'GET',headers:{}},res);
 assert.equal(res.data.build,'V8');assert.equal(typeof res.data.tidbVariablesConfigured,'boolean');
 assert.ok(!JSON.stringify(res.data).includes('TIDB_PASSWORD='));
});
