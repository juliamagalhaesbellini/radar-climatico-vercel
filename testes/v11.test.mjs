import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {estaNoBrasil,tipoNasaEmPortugues} from '../territorio.mjs';
const root=new URL('../',import.meta.url);
const read=file=>fs.readFileSync(new URL(file,root),'utf8');
const geo=JSON.parse(read('public/data/brasil.geojson'));
test('filtro territorial aceita regiões brasileiras de diferentes estados',()=>{
  assert.equal(estaNoBrasil(-46.633,-23.55,geo),true); // São Paulo
  assert.equal(estaNoBrasil(-47.882,-15.79,geo),true); // Brasília
  assert.equal(estaNoBrasil(-60.025,-3.10,geo),true); // Manaus
});
test('filtro territorial exclui países que cabem na bounding box da América do Sul',()=>{
  assert.equal(estaNoBrasil(-68.119,-16.489,geo),false); // La Paz / Bolívia
  assert.equal(estaNoBrasil(-57.575,-25.263,geo),false); // Assunção / Paraguai
  assert.equal(estaNoBrasil(-58.38,-34.603,geo),false); // Buenos Aires / Argentina
  assert.equal(estaNoBrasil(-69.0,-12.0,geo),false); // interior do Peru
  assert.equal(estaNoBrasil(0,0,geo),false);
});
test('dados incompletos não são atribuídos a território brasileiro',()=>{
  assert.equal(estaNoBrasil(NaN,-3,geo),false);
  assert.equal(estaNoBrasil(-46,NaN,geo),false);
  assert.equal(estaNoBrasil(-46,-23,null),false);
});
test('tipo de ocorrência da NASA é apresentado em linguagem compreensível',()=>{
  assert.equal(tipoNasaEmPortugues({categories:[{title:'Wildfires'}]}),'Incêndio florestal');
  assert.equal(tipoNasaEmPortugues({categories:[{title:'Severe Storms'}]}),'Tempestade severa');
});
test('arquivo histórico publicado mantém os eventos originais e filtra por geometria',()=>{
  const data=JSON.parse(read('public/data/nasa-historico-br-v11.json'));
  assert.equal(data.count,data.records.length);
  assert.ok(data.records.length>=300);
  for(const r of data.records){
    assert.ok(estaNoBrasil(Number(r.area.longitude),Number(r.area.latitude),geo),`Evento fora: ${r.id_evento}`);
  }
});
test('frontend organiza eventos em cards largos e distingue modo de consulta',()=>{
  const html=read('public/index.html'),css=read('public/ajustes-v11.css'),js=read('public/ajustes-v11.js'),api=read('api/index.mjs');
  assert.match(html,/ajustes-v11.css/);
  assert.match(html,/ajustes-v11.js/);
  assert.match(css,/#atividade #activity-events/);
  assert.match(css,/grid-template-columns:repeat\(auto-fill/);
  assert.match(js,/GPS ATIVO/);
  assert.match(js,/Consulta por endereço/);
  assert.match(api,/estaNoBrasil\(lon,lat,brasil\(\)\)/);
  assert.match(read('vercel.json'),/"destination": "\/api\/index"/);
});
