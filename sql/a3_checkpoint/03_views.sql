-- ============================================================
-- ETAPA 03 - VIEWS PARA CONSULTAS DE RELATÓRIO
-- ============================================================
USE radar_climatico_a3_demo;

CREATE OR REPLACE VIEW vw_areas_por_estado AS
SELECT estado, COUNT(*) AS total_areas,
       COUNT(DISTINCT municipio) AS municipios_com_areas
FROM AreaRisco
WHERE estado IS NOT NULL
GROUP BY estado;

CREATE OR REPLACE VIEW vw_eventos_por_estado_tipo AS
SELECT ar.estado, ec.tipo_evento,
       COUNT(*) AS total_eventos,
       SUM(COALESCE(ec.pessoas_afetadas, 0)) AS pessoas_afetadas_registradas,
       MAX(ec.data_inicio) AS ultimo_evento
FROM EventoClimatico ec
JOIN AreaRisco ar ON ar.id_area = ec.id_area
GROUP BY ar.estado, ec.tipo_evento;

CREATE OR REPLACE VIEW vw_ultimos_dados_climaticos AS
SELECT d.id_area, ar.municipio, ar.estado,
       d.id_dado_climatico, d.data_hora, d.temperatura,
       d.precipitacao, d.umidade, f.nome_fonte
FROM DadoClimatico d
JOIN AreaRisco ar ON ar.id_area = d.id_area
JOIN FonteDados f ON f.id_fonte = d.id_fonte
WHERE d.data_hora = (
  SELECT MAX(d2.data_hora)
  FROM DadoClimatico d2
  WHERE d2.id_area = d.id_area
);

CREATE OR REPLACE VIEW vw_alertas_por_municipio AS
SELECT ar.estado, ar.municipio, a.nivel_alerta,
       COUNT(*) AS total_alertas, MAX(a.data_hora_emissao) AS ultima_emissao
FROM Alerta a
JOIN AreaRisco ar ON ar.id_area = a.id_area
GROUP BY ar.estado, ar.municipio, a.nivel_alerta;

SELECT * FROM vw_areas_por_estado ORDER BY total_areas DESC;
