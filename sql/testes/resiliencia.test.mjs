import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const source=fs.readFileSync(new URL('../public/resiliencia.js',import.meta.url),'utf8');
function load(fetcher){const window={};vm.runInNewContext(source,{window,fetch:fetcher,URLSearchParams,AbortSignal,Date,console});return window.RadarSources;}
const reply=(data,status=200)=>({ok:status===200,status,text:async()=>JSON.stringify(data)});
test('busca por cidade usa fonte alternativa quando servidor falha',async()=>{
 const api=load(async url=>String(url).startsWith('/api/')?reply({erro:'Falha'},503):reply({features:[{geometry:{type:'Point',coordinates:[-42.53,-22.28]},properties:{name:'Nova Friburgo',state:'Rio de Janeiro'}}]}));
 const out=await api.api('/api/destino/buscar',{q:'Nova Friburgo, RJ'});
 assert.equal(out.results.length,1);assert.equal(out.results[0].lat,-22.28);
});
test('previsão direta usa dados com data e preserva alerta oficial como não verificado',async()=>{
 const t=Math.floor(Date.now()/1000),h=Math.ceil(t/3600)*3600;
 const forecast={timezone:'America/Sao_Paulo',current:{time:t,temperature_2m:24,relative_humidity_2m:80,precipitation:0,weather_code:3,wind_speed_10m:10},hourly:{time:[h,h+3600,h+7200],temperature_2m:[23,24,25],precipitation:[0,0.4,0],precipitation_probability:[20,70,30],weather_code:[3,61,1],wind_gusts_10m:[12,15,10]}};
 const api=load(async url=>String(url).startsWith('/api/')?reply({},503):reply(forecast));
 const out=await api.api('/api/destino/consultar',{lat:-23.55,lon:-46.63});
 assert.equal(out.weather.current.temperature,24);assert.equal(out.weather.available,true);
 assert.equal(out.official.available,false);assert.equal(out.sectors.length,0);
 assert.equal(out.alternative,true);assert.ok(out.weather.hours.length>0);
});
test('quando clima falha não inventa temperaturas',async()=>{
 const api=load(async()=>{throw Error('offline');});
 await assert.rejects(api.api('/api/destino/consultar',{lat:-23.55,lon:-46.63}));
});
