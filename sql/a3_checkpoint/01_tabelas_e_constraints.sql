-- ============================================================
-- RADAR CLIMÁTICO | A3 | ETAPA 01 - 11 TABELAS E CONSTRAINTS
-- ============================================================
-- Base: metadados exportados de INFORMATION_SCHEMA do TiDB,
-- 22/11/2026; a estrutura demonstrativa foi reconstituída.
-- Os CREATE TABLE originais de AreaRisco e PontoMeteorologico
-- foram conferidos por SHOW CREATE TABLE; os outros nove precisam
-- ser comparados com SHOW CREATE TABLE antes de alegar cópia literal.
-- PK, FK, CHECK, NOT NULL e UNIQUE são documentados abaixo.
-- Executar somente após 00_criar_banco_demo.sql em um banco vazio.
USE radar_climatico_a3_demo;

CREATE TABLE IF NOT EXISTS AreaRisco (
  id_area BIGINT NOT NULL AUTO_INCREMENT,
  nome_area VARCHAR(1000) NOT NULL,
  municipio VARCHAR(160) NULL,
  estado VARCHAR(60) NULL,
  latitude DECIMAL(10,7) NULL,
  longitude DECIMAL(10,7) NULL,
  data_cadastro DATETIME(6) NULL,
  PRIMARY KEY (id_area),
  CONSTRAINT chk_area_lat CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
  CONSTRAINT chk_area_lon CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS FonteDados (
  id_fonte BIGINT NOT NULL AUTO_INCREMENT,
  nome_fonte VARCHAR(160) NOT NULL,
  tipo_fonte VARCHAR(60) NULL,
  descricao TEXT NULL,
  periodicidade_atualizacao VARCHAR(160) NULL,
  data_ultima_atualizacao DATETIME(6) NULL,
  url_fonte VARCHAR(1000) NULL,
  PRIMARY KEY (id_fonte)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS OrgaoResponsavel (
  id_orgao BIGINT NOT NULL AUTO_INCREMENT,
  nome VARCHAR(160) NOT NULL,
  tipo_orgao VARCHAR(160) NULL,
  municipio VARCHAR(160) NULL,
  estado VARCHAR(60) NULL,
  contato VARCHAR(250) NULL,
  PRIMARY KEY (id_orgao)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS PontoMeteorologico (
  id_ponto BIGINT NOT NULL AUTO_INCREMENT,
  latitude_solicitada DECIMAL(10,7) NOT NULL,
  longitude_solicitada DECIMAL(10,7) NOT NULL,
  latitude_grade DECIMAL(10,7) NULL,
  longitude_grade DECIMAL(10,7) NULL,
  modelo VARCHAR(100) NOT NULL,
  fonte_url VARCHAR(1000) NOT NULL,
  PRIMARY KEY (id_ponto),
  UNIQUE KEY uq_ponto_modelo (latitude_solicitada, longitude_solicitada, modelo),
  CONSTRAINT chk_ponto_lat CHECK (latitude_solicitada BETWEEN -90 AND 90),
  CONSTRAINT chk_ponto_lon CHECK (longitude_solicitada BETWEEN -180 AND 180)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS AreaPontoMeteorologico (
  id_area BIGINT NOT NULL,
  id_ponto BIGINT NOT NULL,
  distancia_km DECIMAL(10,3) NULL,
  PRIMARY KEY (id_area, id_ponto),
  KEY idx_area_ponto_ponto (id_ponto),
  CONSTRAINT fk_area_ponto_area FOREIGN KEY (id_area) REFERENCES AreaRisco (id_area),
  CONSTRAINT fk_area_ponto_ponto FOREIGN KEY (id_ponto) REFERENCES PontoMeteorologico (id_ponto),
  CONSTRAINT chk_distancia_km CHECK (distancia_km IS NULL OR distancia_km >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS HistoricoMeteorologico (
  id_ponto BIGINT NOT NULL,
  data_referencia DATE NOT NULL,
  precipitacao_mm DECIMAL(10,3) NULL,
  temperatura_min_c DECIMAL(7,3) NULL,
  temperatura_media_c DECIMAL(7,3) NULL,
  temperatura_max_c DECIMAL(7,3) NULL,
  umidade_media_pct DECIMAL(6,3) NULL,
  origem VARCHAR(100) NOT NULL,
  PRIMARY KEY (id_ponto, data_referencia),
  CONSTRAINT fk_historico_ponto FOREIGN KEY (id_ponto) REFERENCES PontoMeteorologico (id_ponto),
  CONSTRAINT chk_historico_chuva CHECK (precipitacao_mm IS NULL OR precipitacao_mm >= 0),
  CONSTRAINT chk_historico_umidade CHECK (umidade_media_pct IS NULL OR umidade_media_pct BETWEEN 0 AND 100)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS DadoClimatico (
  id_dado_climatico BIGINT NOT NULL AUTO_INCREMENT,
  data_hora DATETIME(6) NULL,
  precipitacao DECIMAL(10,3) NULL,
  temperatura DECIMAL(7,3) NULL,
  umidade DECIMAL(6,3) NULL,
  nivel_rio DECIMAL(10,3) NULL,
  id_area BIGINT NOT NULL,
  id_fonte BIGINT NOT NULL,
  PRIMARY KEY (id_dado_climatico),
  CONSTRAINT fk_clima_area FOREIGN KEY (id_area) REFERENCES AreaRisco (id_area),
  CONSTRAINT fk_clima_fonte FOREIGN KEY (id_fonte) REFERENCES FonteDados (id_fonte),
  CONSTRAINT chk_clima_chuva CHECK (precipitacao IS NULL OR precipitacao >= 0),
  CONSTRAINT chk_clima_umidade CHECK (umidade IS NULL OR umidade BETWEEN 0 AND 100)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS Vulnerabilidade (
  id_vulnerabilidade BIGINT NOT NULL AUTO_INCREMENT,
  data_avaliacao DATETIME(6) NULL,
  nivel_vulnerabilidade VARCHAR(60) NULL,
  populacao_exposta DECIMAL(14,2) NULL,
  infraestrutura TEXT NULL,
  capacidade_adaptativa TEXT NULL,
  observacao TEXT NULL,
  id_area BIGINT NOT NULL,
  id_fonte BIGINT NOT NULL,
  PRIMARY KEY (id_vulnerabilidade),
  UNIQUE KEY uq_vuln_area_id (id_area, id_vulnerabilidade),
  CONSTRAINT fk_vuln_area FOREIGN KEY (id_area) REFERENCES AreaRisco (id_area),
  CONSTRAINT fk_vuln_fonte FOREIGN KEY (id_fonte) REFERENCES FonteDados (id_fonte),
  CONSTRAINT chk_vuln_pop CHECK (populacao_exposta IS NULL OR populacao_exposta >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS AvaliacaoRisco (
  id_avaliacao BIGINT NOT NULL AUTO_INCREMENT,
  data_avaliacao DATETIME(6) NULL,
  score_risco DECIMAL(7,3) NULL,
  nivel_risco VARCHAR(30) NULL,
  justificativa TEXT NULL,
  id_area BIGINT NOT NULL,
  id_vulnerabilidade BIGINT NOT NULL,
  PRIMARY KEY (id_avaliacao),
  UNIQUE KEY uq_avaliacao_area_id (id_area, id_avaliacao),
  CONSTRAINT fk_avaliacao_area FOREIGN KEY (id_area) REFERENCES AreaRisco (id_area),
  CONSTRAINT fk_avaliacao_vuln_area FOREIGN KEY (id_area, id_vulnerabilidade)
     REFERENCES Vulnerabilidade (id_area, id_vulnerabilidade),
  CONSTRAINT chk_score_risco CHECK (score_risco IS NULL OR score_risco >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS EventoClimatico (
  id_evento BIGINT NOT NULL AUTO_INCREMENT,
  tipo_evento VARCHAR(160) NULL,
  data_inicio DATETIME(6) NULL,
  data_fim DATETIME(6) NULL,
  gravidade VARCHAR(60) NULL,
  descricao TEXT NULL,
  danos_materiais DECIMAL(18,2) NULL,
  pessoas_afetadas INT NULL,
  danos_ambientais TEXT NULL,
  id_area BIGINT NOT NULL,
  id_fonte BIGINT NOT NULL,
  PRIMARY KEY (id_evento),
  UNIQUE KEY uq_evento_area_id (id_area, id_evento),
  CONSTRAINT fk_evento_area FOREIGN KEY (id_area) REFERENCES AreaRisco (id_area),
  CONSTRAINT fk_evento_fonte FOREIGN KEY (id_fonte) REFERENCES FonteDados (id_fonte),
  CONSTRAINT chk_evento_danos CHECK (danos_materiais IS NULL OR danos_materiais >= 0),
  CONSTRAINT chk_evento_pessoas CHECK (pessoas_afetadas IS NULL OR pessoas_afetadas >= 0),
  CONSTRAINT chk_evento_datas CHECK (data_inicio IS NULL OR data_fim IS NULL OR data_fim >= data_inicio)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS Alerta (
  id_alerta BIGINT NOT NULL AUTO_INCREMENT,
  data_hora_emissao DATETIME(6) NULL,
  nivel_alerta VARCHAR(30) NULL,
  tipo_alerta VARCHAR(160) NULL,
  mensagem TEXT NULL,
  status VARCHAR(30) NULL,
  id_area BIGINT NOT NULL,
  id_evento BIGINT NULL,
  id_orgao BIGINT NOT NULL,
  id_avaliacao BIGINT NULL,
  PRIMARY KEY (id_alerta),
  KEY idx_alerta_evento_area (id_area, id_evento),
  KEY idx_alerta_avaliacao_area (id_area, id_avaliacao),
  KEY idx_alerta_orgao (id_orgao),
  CONSTRAINT fk_alerta_area FOREIGN KEY (id_area) REFERENCES AreaRisco (id_area),
  CONSTRAINT fk_alerta_evento_area FOREIGN KEY (id_area, id_evento)
     REFERENCES EventoClimatico (id_area, id_evento),
  CONSTRAINT fk_alerta_avaliacao_area FOREIGN KEY (id_area, id_avaliacao)
     REFERENCES AvaliacaoRisco (id_area, id_avaliacao),
  CONSTRAINT fk_alerta_orgao FOREIGN KEY (id_orgao) REFERENCES OrgaoResponsavel (id_orgao)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

SHOW TABLES;
