import test from 'node:test';
import assert from 'node:assert/strict';
import {validPoint,normalizeCandidates,forecastHours,groupWindows,capDetails,DestinationService} from '../destino.mjs';
import {contains,canonicalLevel} from '../modelo.mjs';

const clock=Date.parse('2026-11-22T15:00:00.000Z');
const hourly={time:[clock/1000,clock/1000+3600,clock/1000+7200,clock/1000+10800],temperature_2m:[26,25,23,24],precipitation:[0,2,12,0],precipitation_probability:[0,55,90,20],weather_code:[2,61,95,2],wind_gusts_10m:[10,26,52,15]};
const forecast={timezone:'America/Sao_Paulo',current:{time:clock/1000,temperature_2m:26,relative_humidity_2m:78,precipitation:0,weather_code:2,wind_speed_10m:5},hourly};

test('coordenadas válidas e inválidas',()=>{assert.equal(validPoint({lat:-23.55,lon:-46.63}),true);assert.equal(validPoint({lat:91,lon:0}),false);assert.equal(validPoint({lat:'-23.5',lon:0}),false);});
test('busca de endereço não exige setor cadastrado',()=>{const x=normalizeCandidates({features:[{geometry:{type:'Point',coordinates:[-46.63,-23.55]},properties:{city:'São Paulo',state:'São Paulo',country:'Brasil'}}]});assert.equal(x.length,1);assert.equal(x[0].lat,-23.55);assert.match(x[0].name,/São Paulo/);});
test('previsão horária retorna intervalos sem extrapolar além do período',()=>{const rows=forecastHours(forecast,clock);assert.equal(rows.length,3);assert.equal(rows[1].rain,12);assert.equal(rows[1].code,95);});
test('agrupamento de intervalos contínuos de chuva',()=>{const rows=forecastHours(forecast,clock);const windows=groupWindows(rows,r=>r.rain>=1,clock+3*3600000);assert.equal(windows.length,1);assert.equal(windows[0].hours,2);});
test('CAP rejeita boletins cancelados e valida dados',()=>{const xml='<alert><status>Actual</status><msgType>Alert</msgType><sent>2026-11-22T14:00:00Z</sent><info><event>Chuva intensa</event><onset>2026-11-22T15:00:00Z</onset><expires>2026-11-22T20:00:00Z</expires></info></alert>';assert.match(capDetails(xml).event,/Chuva intensa/);assert.throws(()=>capDetails(xml.replace('<status>Actual</status>','<status>Test</status>')));});
test('geometria e interpretação de setores preservam classificação oficial',()=>{const geo={type:'Polygon',coordinates:[[[-47,-24],[-46,-24],[-46,-23],[-47,-23],[-47,-24]]]};assert.equal(contains(geo,-46.5,-23.5),true);assert.equal(contains(geo,-49,-23.5),false);assert.equal(canonicalLevel('Muito alto'),'MUITO_ALTO');});
test('consulta de destino sem setor ainda exibe previsão e não declara ausência de risco',async()=>{const service=new DestinationService({clock:()=>clock,insideAt:()=>[],request:async url=>{if(url.includes('open-meteo'))return forecast;if(url.includes('apiprevmet3'))return {hoje:[],futuro:[]};throw Error('Fonte inesperada');}});const x=await service.consult({lat:-23.55,lon:-46.63});assert.equal(x.weather.available,true);assert.equal(x.sectors.length,0);assert.match(x.riskCoverage,/não significa ausência de risco/i);assert.equal(x.official.available,true);});
