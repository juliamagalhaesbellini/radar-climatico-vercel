-- ============================================================
-- ETAPA 04 - DADOS FICTÍCIOS PARA AVALIAÇÃO ACADÊMICA
-- ============================================================
-- NÃO são dados reais, não são alertas ativos e não devem alimentar
-- o Radar Climático oficial. Execute UMA VEZ no banco de demonstração.
USE radar_climatico_a3_demo;
START TRANSACTION;

INSERT INTO FonteDados
  (id_fonte, nome_fonte, tipo_fonte, descricao, periodicidade_atualizacao, url_fonte)
VALUES
 (1, 'Fonte acadêmica simulada', 'TESTE', 'Registros fictícios criados para validar relacionamentos.', 'Não aplicável', NULL),
 (2, 'Open-Meteo (identificação didática)', 'PREVISAO', 'Os valores deste arquivo são simulados, NÃO consultados na API.', 'Não aplicável', 'https://open-meteo.com/');

INSERT INTO OrgaoResponsavel (id_orgao, nome, tipo_orgao, municipio, estado)
VALUES (1, 'Equipe acadêmica — teste', 'SIMULACAO', 'Cidade Simulada A', 'SP');

INSERT INTO AreaRisco (id_area, nome_area, municipio, estado, latitude, longitude, data_cadastro)
VALUES
 (101, 'SETOR SIMULADO A — não oficial', 'Cidade Simulada A', 'SP', NULL, NULL, '2026-11-20 10:00:00'),
 (102, 'SETOR SIMULADO B — não oficial', 'Cidade Simulada B', 'RJ', NULL, NULL, '2026-11-20 10:10:00'),
 (103, 'SETOR SIMULADO C — não oficial', 'Cidade Simulada C', 'SC', NULL, NULL, '2026-11-20 10:20:00');

INSERT INTO PontoMeteorologico
 (id_ponto, latitude_solicitada, longitude_solicitada,
  latitude_grade, longitude_grade, modelo, fonte_url)
VALUES
 (201, -23.0000000, -46.0000000, -23.0000000, -46.0000000, 'MODELO-TESTE', 'https://open-meteo.com/'),
 (202, -22.0000000, -43.0000000, -22.0000000, -43.0000000, 'MODELO-TESTE', 'https://open-meteo.com/');

INSERT INTO AreaPontoMeteorologico (id_area, id_ponto, distancia_km)
VALUES (101,201,0.500), (102,202,0.700);

INSERT INTO HistoricoMeteorologico
 (id_ponto, data_referencia, precipitacao_mm, temperatura_min_c,
  temperatura_media_c, temperatura_max_c, umidade_media_pct, origem)
VALUES
 (201,'2026-11-20',12.500,18.000,22.000,27.000,75.000,'SIMULACAO'),
 (202,'2026-11-20',35.000,19.000,23.000,29.000,81.000,'SIMULACAO');

INSERT INTO DadoClimatico
 (id_dado_climatico, data_hora, precipitacao, temperatura, umidade, nivel_rio, id_area, id_fonte)
VALUES
 (301,'2026-11-21 10:00:00',3.000,24.000,77.000,NULL,101,2),
 (302,'2026-11-21 11:00:00',8.500,23.500,83.000,NULL,101,2),
 (303,'2026-11-21 10:00:00',12.000,25.000,88.000,NULL,102,2),
 (304,'2026-11-21 10:00:00',0.000,21.000,60.000,NULL,103,2);

INSERT INTO Vulnerabilidade
 (id_vulnerabilidade, data_avaliacao, nivel_vulnerabilidade, populacao_exposta,
  infraestrutura, capacidade_adaptativa, observacao, id_area, id_fonte)
VALUES
 (401,'2026-11-20 10:00:00','MODERADA',120.00,'Cenário de teste','Cenário de teste','SIMULACAO; não representa população real',101,1),
 (402,'2026-11-20 10:10:00','ALTA',180.00,'Cenário de teste','Cenário de teste','SIMULACAO; não representa população real',102,1),
 (403,'2026-11-20 10:20:00','BAIXA',45.00,'Cenário de teste','Cenário de teste','SIMULACAO; não representa população real',103,1);

INSERT INTO AvaliacaoRisco
 (id_avaliacao, data_avaliacao, score_risco, nivel_risco,
  justificativa, id_area, id_vulnerabilidade)
VALUES
 (501,'2026-11-20 11:00:00',35.000,'MEDIO','Classificação SIMULADA e não oficial.',101,401),
 (502,'2026-11-20 11:10:00',82.000,'ALTO','Classificação SIMULADA e não oficial.',102,402),
 (503,'2026-11-20 11:20:00',15.000,'BAIXO','Classificação SIMULADA e não oficial.',103,403);

INSERT INTO EventoClimatico
 (id_evento, tipo_evento, data_inicio, data_fim, gravidade, descricao,
  danos_materiais, pessoas_afetadas, danos_ambientais, id_area, id_fonte)
VALUES
 (601,'CHUVA_SIMULADA','2026-11-21 08:00:00','2026-11-21 10:00:00','MODERADA','Evento FICTÍCIO de demonstração.',0.00,0,'Nenhum dano real documentado',101,1),
 (602,'ALAGAMENTO_SIMULADO','2026-11-21 09:00:00','2026-11-21 12:00:00','ALTA','Evento FICTÍCIO de demonstração.',0.00,0,'Nenhum dano real documentado',102,1);

INSERT INTO Alerta
 (id_alerta, data_hora_emissao, nivel_alerta, tipo_alerta, mensagem,
  status, id_area, id_evento, id_orgao, id_avaliacao)
VALUES
 (701,'2026-11-21 09:00:00','AMARELO','SIMULACAO',
  'SIMULAÇÃO ACADÊMICA. NÃO É AVISO OFICIAL.','ENCERRADO',101,601,1,501),
 (702,'2026-11-21 09:30:00','LARANJA','SIMULACAO',
  'SIMULAÇÃO ACADÊMICA. NÃO É AVISO OFICIAL.','ENCERRADO',102,602,1,502);

COMMIT;
SELECT 'SIMULACAO_ACADEMICA' AS origem, COUNT(*) AS areas_de_teste FROM AreaRisco;
