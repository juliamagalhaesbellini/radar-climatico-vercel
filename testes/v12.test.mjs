import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const root=new URL('../',import.meta.url);
const read=f=>fs.readFileSync(new URL(f,root),'utf8');

test('modo GPS e busca manual possuem contêineres exclusivos',()=>{
 const s=read('public/modo-localizacao.js');
 assert.match(s,/manualPanel\.append\(manualOutput\)/);
 assert.match(s,/gpsOutput\.id='gps-results'/);
 assert.match(s,/gpsOutput\.append\(node\)/);
 assert.match(s,/gpsPanel\.hidden=next!=='gps'/);
 assert.match(s,/manualPanel\.hidden=next!=='manual'/);
});
test('consulta pontual usa hospedeiro independente e não contamina estado do GPS na busca manual',()=>{
 const s=read('public/monitor.js');
 assert.match(s,/const gpsLookup=opts\.fromGps===true/);
 assert.match(s,/const id=gpsLookup\?'monitor-gps-weather':'monitor-manual-weather'/);
 assert.match(s,/const target=gpsLookup\?\$\('gps-results'\):\$\('monitor-query-result'\)/);
 assert.match(s,/A busca manual modifica somente o seu próprio painel/);
 assert.match(s,/if\(!isLatest\(\)\)return/);
});
test('GPS exibe chance de chuva em 24 horas e indica a fonte',()=>{
 const mode=read('public/modo-localizacao.js');
 const monitor=read('public/monitor.js');
 assert.match(mode,/Maior chance de chuva \(24 h\)/);
 assert.match(mode,/gps-chance-value/);
 assert.match(monitor,/function updateGpsChance\(hours,fetchedAt\)/);
 assert.match(monitor,/now\+24\*3600000/);
 assert.match(monitor,/Fonte: Open-Meteo/);
 assert.match(monitor,/updateGpsChance\(gpsHourRows\(m\)/);
 assert.match(monitor,/updateGpsChance\(rows,weather\.fetchedAt/);
});
test('versão V12 preserva o encaminhamento de API e incorpora o estilo',()=>{
 assert.match(read('api/index.mjs'),/2026-11-22-V12-modos-independentes/);
 assert.match(read('vercel.json'),/"destination": "\/api\/index"/);
 assert.match(read('public/index.html'),/ajustes-v12\.css/);
});
