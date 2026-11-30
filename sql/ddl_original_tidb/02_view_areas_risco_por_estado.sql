-- Radar Climatico | Definicao da VIEW exportada do TiDB em 30/11/2026


USE radar_climatico_diagrama;

CREATE VIEW vw_areas_risco_por_estado AS
SELECT
    estado AS estado,
    COUNT(1) AS total_areas
FROM AreaRisco
WHERE estado IS NOT NULL
GROUP BY estado;


-- SELECT * FROM vw_areas_risco_por_estado ORDER BY total_areas DESC;