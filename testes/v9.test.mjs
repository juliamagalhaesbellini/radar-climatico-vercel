import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const get=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const app=get('public/app.js'),monitor=get('public/monitor.js'),dest=get('public/destino.js'),html=get('public/index.html'),style=get('public/ajustes-v9.css'),vercel=JSON.parse(get('vercel.json'));
test('V9 preserva o roteamento da API efetivamente corrigido na Vercel',()=>{
 assert.equal(vercel.rewrites.find(x=>x.source==='/api/:path*')?.destination,'/api/index');
 assert.match(get('api/index.mjs'),/export default async function handler/);
});
test('cálculo de recorte geográfico exclui pontos fora da janela visível',()=>{
 const source=app.slice(app.indexOf('function inVisibleMap(){'),app.indexOf('\nfunction renderViewportInsights(){'));
 const context={filtered:[{lat:-23.5,lon:-46.5},{lat:-22.9,lon:-43.2},{lat:0,lon:0}],map:{getBounds:()=>({isValid:()=>true,getSouth:()=>-24,getNorth:()=>-23,getWest:()=>-47,getEast:()=>-46})}};
 vm.createContext(context);vm.runInContext(source+';this.getVisible=inVisibleMap;',context);
 const result=context.getVisible();assert.equal(result.length,1);assert.equal(result[0].lat,-23.5);
});
test('setor próximo calcula uma distância sem declarar que o GPS está dentro de uma área',()=>{
 const source=app.slice(app.indexOf('function nearestSector(lat,lon){'),app.indexOf('\nfunction riskBadge(',app.indexOf('function nearestSector(lat,lon){')));
 const context={all:[{id:4,lat:-23.5,lon:-46.5,city:0,risk:'Alto',types:['Deslizamento']},{id:5,lat:-22.9,lon:-43.2,city:1,risk:'Muito alto',types:['Inundação']}],cities:[{nome:'São Paulo',uf:'SP'},{nome:'Rio de Janeiro',uf:'RJ'}]};
 vm.createContext(context);vm.runInContext(source+';this.near=nearestSector;',context);
 const r=context.near(-23.5004,-46.5004);assert.equal(r.id,4);assert.ok(r.distanceMeters>0&&r.distanceMeters<100);assert.equal(r.risk,'Alto');
});
test('painel de mapas usa a área visível e recalcula ao mover e aproximar',()=>{
 assert.match(app,/map\.on\('moveend',scheduleViewportUpdate\)/);
 assert.match(app,/renderViewportInsights\(\)/);
 assert.match(app,/tally\(view,r=>r\.types\)/);
 assert.match(html,/id="v9-map-viewport-heading"/);
 assert.match(html,/id="v9-map-viewport-total"/);
 assert.match(html,/Setores no trecho visível/);
});
test('gráfico tem classes didáticas, eixos, horários, probabilidade, avisos de limitação',()=>{
 assert.match(dest,/const rainClass=v=>/);assert.match(dest,/axisMax/);
 for(const n of ['v9-rain-overview','v9-rain-legend','v9-rain-graph','v9-rain-axis'])assert.ok(dest.includes(n),n);
 assert.match(dest,/NÃO equivalem aos níveis de alerta oficiais do INMET/);
 for(const c of ['.v9-rain-fraca','.v9-rain-moderada','.v9-rain-forte','.v9-rain-intensa'])assert.ok(style.includes(c),c);
});
test('GPS tenta a previsão pontual caso monitoramento não a retorne e mostra referência mais próxima',()=>{
 assert.match(monitor,/if\(!m\.weather\|\|m\.error\)/);
 assert.match(monitor,/nearbySectorNote/);
 assert.match(monitor,/NÃO até o limite real da área de risco/);
 assert.match(monitor,/opts\.fromGps===true/);
 assert.match(monitor,/if\(!opts\.silent\)/);
});
test('atualização de marcadores é adiada e cacheada para não prender clique do filtro',()=>{
 assert.match(app,/queueMapRender\(fit\)/);
 assert.match(app,/markerCache\.get\(r\.id\)/);
 assert.match(app,/setTimeout\(\(\)=>renderMap\(fit\),60\)/);
});
test('dashboard do mapa calcula percentuais e quatro níveis exclusivamente do recorte atual',()=>{
 const source=app.slice(app.indexOf('function inVisibleMap(){'),app.indexOf('\nfunction renderStats(){'));
 const map={getBounds:()=>({isValid:()=>true,getSouth:()=>-24,getNorth:()=>-23,getWest:()=>-47,getEast:()=>-46})};
 const values=new Map(),element=id=>{if(!values.has(id))values.set(id,{textContent:'',style:{},replaceChildren(){}});return values.get(id);};
 const context={filtered:[{lat:-23.5,lon:-46.5,risk:'Muito alto',types:['Inundação']},{lat:-23.51,lon:-46.55,risk:'Alto',types:['Deslizamento']},{lat:-22.9,lon:-43.2,risk:'Muito alto',types:['Queda']}],map,$:element,fmt:n=>String(n),tally(rows,getter){const c=new Map();for(const row of rows){for(const k of getter(row))c.set(k,(c.get(k)||0)+1);}return [...c].sort((a,b)=>b[1]-a[1]);},renderBar:()=>{},node:()=>({})};
 vm.createContext(context);vm.runInContext(source+';this.render=renderViewportInsights;',context);context.render();
 assert.equal(values.get('legend-critical').textContent,'1');assert.equal(values.get('legend-high').textContent,'1');assert.equal(values.get('legend-moderate').textContent,'0');assert.equal(values.get('donut-pct').textContent,'50%');assert.match(values.get('v9-map-viewport-total').textContent,/2 setores/);
});
