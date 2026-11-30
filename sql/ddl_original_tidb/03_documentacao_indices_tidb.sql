-- RADAR CLIMATICO | DOCUMENTACAO DOS INDICES EXISTENTES NO TiDB


USE radar_climatico_diagrama;

-- Inventario de indices efetivamente existentes (tabela, indice, colunas e tipo):
-- Alerta: PRIMARY | PRIMARY KEY | (id_alerta)
-- Alerta: fk_1 | INDEX | (id_area)
-- Alerta: fk_2 | INDEX | (id_evento, id_area)
-- Alerta: fk_3 | INDEX | (id_orgao)
-- Alerta: fk_4 | INDEX | (id_avaliacao, id_area)
-- AreaPontoMeteorologico: PRIMARY | PRIMARY KEY | (id_area, id_ponto)
-- AreaPontoMeteorologico: fk_2 | INDEX | (id_ponto)
-- AreaRisco: PRIMARY | PRIMARY KEY | (id_area)
-- AvaliacaoRisco: PRIMARY | PRIMARY KEY | (id_avaliacao)
-- AvaliacaoRisco: fk_1 | INDEX | (id_area)
-- AvaliacaoRisco: fk_2 | INDEX | (id_vulnerabilidade, id_area)
-- AvaliacaoRisco: id_avaliacao | UNIQUE | (id_avaliacao, id_area)
-- DadoClimatico: PRIMARY | PRIMARY KEY | (id_dado_climatico)
-- DadoClimatico: fk_1 | INDEX | (id_area)
-- DadoClimatico: fk_2 | INDEX | (id_fonte)
-- EventoClimatico: PRIMARY | PRIMARY KEY | (id_evento)
-- EventoClimatico: fk_1 | INDEX | (id_area)
-- EventoClimatico: fk_2 | INDEX | (id_fonte)
-- EventoClimatico: id_evento | UNIQUE | (id_evento, id_area)
-- FonteDados: PRIMARY | PRIMARY KEY | (id_fonte)
-- HistoricoMeteorologico: PRIMARY | PRIMARY KEY | (id_ponto, data_referencia)
-- OrgaoResponsavel: PRIMARY | PRIMARY KEY | (id_orgao)
-- PontoMeteorologico: PRIMARY | PRIMARY KEY | (id_ponto)
-- PontoMeteorologico: uq_ponto_modelo | UNIQUE | (latitude_solicitada, longitude_solicitada, modelo)
-- Vulnerabilidade: PRIMARY | PRIMARY KEY | (id_vulnerabilidade)
-- Vulnerabilidade: fk_1 | INDEX | (id_area)
-- Vulnerabilidade: fk_2 | INDEX | (id_fonte)
-- Vulnerabilidade: id_vulnerabilidade | UNIQUE | (id_vulnerabilidade, id_area)

-- Consulta para reproduzir e atualizar o inventario:
SELECT TABLE_NAME, INDEX_NAME, COLUMN_NAME, NON_UNIQUE, SEQ_IN_INDEX
FROM INFORMATION_SCHEMA.STATISTICS
WHERE TABLE_SCHEMA = 'radar_climatico_diagrama'
ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX;
