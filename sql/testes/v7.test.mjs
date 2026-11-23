import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import handler from '../api/index.mjs';
const makeRes=()=>({statusCode:200,headers:{},setHeader(k,v){this.headers[k]=v;},end(s){this.payload=JSON.parse(s);}});
test('diagnóstico informa configuração sem divulgar credenciais',async()=>{
 const res=makeRes();await handler({url:'/api/diagnostico',method:'GET',headers:{}},res);
 assert.equal(res.statusCode,200);assert.equal(typeof res.payload.tidbVariablesConfigured,'boolean');
 assert.ok(!JSON.stringify(res.payload).includes('TIDB_PASSWORD='));assert.equal(res.payload.build,'V8');
});
test('consulta de avisos rejeita coordenadas inválidas',async()=>{
 const res=makeRes();await handler({url:'/api/avisos?lat=999&lon=-44',method:'GET',headers:{}},res);
 assert.equal(res.statusCode,400);
});
test('fonte INMET indisponível não é confundida com ausência de avisos',async()=>{
 const old=global.fetch;global.fetch=async()=>{throw Error('fonte inacessível')};
 try{const res=makeRes();await handler({url:'/api/avisos?lat=-22.2&lon=-42.5',method:'GET',headers:{}},res);
 assert.equal(res.statusCode,503);assert.equal(res.payload.available,false);assert.match(res.payload.error,/não foi possível verificar/i);
 }finally{global.fetch=old;}
});
test('histórico NASA/EONET foi preservado com metadados',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../public/data/nasa-historico-v7.json',import.meta.url)));
 assert.ok(data.count>=300);assert.equal(data.records.length,data.count);
 assert.ok(data.records.some(e=>/Incêndio/i.test(e.tipo_evento)));
 assert.ok(data.records.every(e=>e.data_inicio&&e.origem.includes('histórico')));
});
test('HTML contém uma única busca visível do mapa e dados nacionais',()=>{
 const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 assert.match(html,/class="search-field" hidden aria-hidden="true"/);
 assert.match(html,/id="map-address"/);
 assert.match(html,/id="v7-db-summary"/);
 assert.match(html,/id="v7-brasil-weather"/);
 assert.match(html,/id="v7-nasa-panel"/);
});
