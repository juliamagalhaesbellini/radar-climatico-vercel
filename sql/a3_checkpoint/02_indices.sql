-- ============================================================
-- ETAPA 02 - ÍNDICES PARA FILTROS E RELATÓRIOS
-- ============================================================
-- Índices acadêmicos adicionais (propostos) para tabelas de teste.
-- PKs, UNIQUE e índices de FKs já estão na etapa 01.
-- Índices em produção exigem avaliação de custo e EXPLAIN.
USE radar_climatico_a3_demo;
CREATE INDEX IF NOT EXISTS idx_area_estado_municipio ON AreaRisco (estado, municipio);
CREATE INDEX IF NOT EXISTS idx_area_data_cadastro ON AreaRisco (data_cadastro);
CREATE INDEX IF NOT EXISTS idx_dado_area_data ON DadoClimatico (id_area, data_hora);
CREATE INDEX IF NOT EXISTS idx_dado_data ON DadoClimatico (data_hora);
CREATE INDEX IF NOT EXISTS idx_evento_tipo_data ON EventoClimatico (tipo_evento, data_inicio);
CREATE INDEX IF NOT EXISTS idx_evento_area_data ON EventoClimatico (id_area, data_inicio);
CREATE INDEX IF NOT EXISTS idx_alerta_area_emissao ON Alerta (id_area, data_hora_emissao);
CREATE INDEX IF NOT EXISTS idx_avaliacao_area_data ON AvaliacaoRisco (id_area, data_avaliacao);
CREATE INDEX IF NOT EXISTS idx_vulnerabilidade_area_data ON Vulnerabilidade (id_area, data_avaliacao);
CREATE INDEX IF NOT EXISTS idx_historico_data ON HistoricoMeteorologico (data_referencia);
SHOW INDEX FROM AreaRisco;
