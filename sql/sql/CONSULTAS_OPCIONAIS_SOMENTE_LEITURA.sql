-- RADAR CLIMÁTICO | DIAGNÓSTICO OPCIONAL | SOMENTE LEITURA
-- Não executa CREATE, ALTER, INSERT, UPDATE nem DELETE.
-- Não é necessário executar para instalar esta versão do site.
USE radar_climatico_diagrama;

SELECT COUNT(*) AS total_areas FROM AreaRisco;
SELECT COUNT(*) AS municipios_identificados FROM (
  SELECT DISTINCT estado, municipio FROM AreaRisco
  WHERE estado IS NOT NULL AND municipio IS NOT NULL
) AS cidades;
SELECT COUNT(*) AS dados_climaticos, MAX(data_hora) AS data_climatica_mais_recente FROM DadoClimatico;
SELECT COUNT(*) AS eventos, MAX(data_inicio) AS evento_mais_recente FROM EventoClimatico;
SELECT id_fonte, nome_fonte, data_ultima_atualizacao FROM FonteDados ORDER BY id_fonte;
