-- ============================================================
-- ETAPA 05 - CONSULTAS DE RELATÓRIOS (SOMENTE SELECT)
-- ============================================================
USE radar_climatico_a3_demo;

-- R01 - Quantidade de setores por estado (GROUP BY + ORDER BY)
SELECT estado, COUNT(*) AS total_areas
FROM AreaRisco GROUP BY estado ORDER BY total_areas DESC;

-- R02 - Municípios representados por UF (COUNT DISTINCT)
SELECT estado, COUNT(DISTINCT municipio) AS total_municipios
FROM AreaRisco WHERE municipio IS NOT NULL
GROUP BY estado ORDER BY estado;

-- R03 - Descrição das avaliações e vulnerabilidades (3 JOINs)
SELECT ar.estado, ar.municipio, ar.nome_area, av.nivel_risco,
       av.score_risco, v.nivel_vulnerabilidade, v.populacao_exposta
FROM AvaliacaoRisco av
JOIN AreaRisco ar ON ar.id_area=av.id_area
JOIN Vulnerabilidade v ON v.id_area=av.id_area
                      AND v.id_vulnerabilidade=av.id_vulnerabilidade
ORDER BY ar.estado, ar.municipio;

-- R04 - Eventos agrupados por estado e tipo, com SUM e COUNT
SELECT ar.estado, e.tipo_evento, COUNT(*) AS total_eventos,
       SUM(COALESCE(e.pessoas_afetadas, 0)) AS afetados_registrados
FROM EventoClimatico e
JOIN AreaRisco ar ON ar.id_area=e.id_area
GROUP BY ar.estado, e.tipo_evento ORDER BY total_eventos DESC;

-- R05 - Dados climáticos por área e origem (JOIN e filtro por data)
SELECT ar.municipio, ar.estado, d.data_hora, d.temperatura,
       d.precipitacao, d.umidade, f.nome_fonte
FROM DadoClimatico d
JOIN AreaRisco ar ON ar.id_area=d.id_area
JOIN FonteDados f ON f.id_fonte=d.id_fonte
WHERE d.data_hora >= '2026-11-20 00:00:00'
ORDER BY d.data_hora DESC;

-- R06 - Áreas que possuem pelo menos um registro acima do limiar
SELECT ar.id_area, ar.nome_area, ar.estado
FROM AreaRisco ar
WHERE EXISTS (
  SELECT 1 FROM DadoClimatico dc
  WHERE dc.id_area=ar.id_area AND dc.precipitacao >= 10
)
ORDER BY ar.estado, ar.nome_area;

-- R07 - Última observação por área (subconsulta correlacionada)
SELECT ar.nome_area, dc.data_hora, dc.temperatura, dc.precipitacao
FROM DadoClimatico dc
JOIN AreaRisco ar ON ar.id_area=dc.id_area
WHERE dc.data_hora=(
  SELECT MAX(d2.data_hora) FROM DadoClimatico d2
  WHERE d2.id_area=dc.id_area
)
ORDER BY ar.nome_area;

-- R08 - Resumo de alertas e vínculo com órgão emissor
SELECT ar.estado, ar.municipio, al.nivel_alerta, al.status,
       al.data_hora_emissao, org.nome AS orgao_cadastrado,
       al.mensagem
FROM Alerta al
JOIN AreaRisco ar ON ar.id_area=al.id_area
JOIN OrgaoResponsavel org ON org.id_orgao=al.id_orgao
ORDER BY al.data_hora_emissao DESC;

-- R09 - Histórico de grade e pontos associados
SELECT ar.nome_area, p.modelo, h.data_referencia,
       h.precipitacao_mm, h.temperatura_min_c, h.temperatura_max_c
FROM AreaPontoMeteorologico ap
JOIN AreaRisco ar ON ar.id_area=ap.id_area
JOIN PontoMeteorologico p ON p.id_ponto=ap.id_ponto
JOIN HistoricoMeteorologico h ON h.id_ponto=p.id_ponto
ORDER BY h.data_referencia DESC;

-- R10 - Consulta simplificada às views produzidas na etapa 03
SELECT * FROM vw_eventos_por_estado_tipo ORDER BY total_eventos DESC;
SELECT * FROM vw_alertas_por_municipio ORDER BY ultima_emissao DESC;

-- R11 - EXPLAIN (inspeção do plano de execução do índice)
EXPLAIN SELECT * FROM DadoClimatico
WHERE id_area=101 AND data_hora >= '2026-11-20 00:00:00';
