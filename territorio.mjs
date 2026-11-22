/**
 * Teste territorial baseado nas geometrias das UFs brasileiras publicadas com o projeto.
 * Não infere país por título do evento ou por caixa geográfica aproximada.
 */
import {contains} from './modelo.mjs';
export function estaNoBrasil(lon,lat,collection){
  if(!Number.isFinite(lon)||!Number.isFinite(lat)||!Array.isArray(collection?.features))return false;
  return collection.features.some(f=>contains(f.geometry,lon,lat));
}
/** EONET descreve eventos transfronteiriços; uma coordenada dentro do Brasil
 * não significa que a ocorrência tenha atingido apenas território brasileiro. */
export function tipoNasaEmPortugues(item){
 const categories=Array.isArray(item?.categories)?item.categories.map(c=>String(c?.title||'').toLowerCase()):[];
 if(categories.some(t=>t.includes('wildfire')||t.includes('fire')))return 'Incêndio florestal';
 if(categories.some(t=>t.includes('severe storm')))return 'Tempestade severa';
 if(categories.some(t=>t.includes('flood')))return 'Inundação';
 if(categories.some(t=>t.includes('landslide')))return 'Deslizamento';
 if(categories.some(t=>t.includes('volcano')))return 'Atividade vulcânica';
 if(categories.some(t=>t.includes('drought')))return 'Seca';
 return 'Evento natural monitorado';
}
