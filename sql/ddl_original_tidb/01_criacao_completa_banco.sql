CREATE SCHEMA radar_climatico_diagrama;

---------------------------------------------------
---                  AreaRisco                  ---
---------------------------------------------------
CREATE  TABLE radar_climatico_diagrama.`AreaRisco` ( 
	id_area              BIGINT   NOT NULL  AUTO_INCREMENT  PRIMARY KEY,
	nome_area            VARCHAR(1000)   NOT NULL    ,
	municipio            VARCHAR(160)       ,
	estado               VARCHAR(60)       ,
	latitude             DECIMAL(10,7)       ,
	longitude            DECIMAL(10,7)       ,
	data_cadastro        DATETIME(6)       
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=30175393;

---------------------------------------------------
---                 FonteDados                  ---
---------------------------------------------------
CREATE  TABLE radar_climatico_diagrama.`FonteDados` ( 
	id_fonte             BIGINT   NOT NULL  AUTO_INCREMENT  PRIMARY KEY,
	nome_fonte           VARCHAR(160)   NOT NULL    ,
	tipo_fonte           VARCHAR(60)       ,
	descricao            TEXT       ,
	periodicidade_atualizacao VARCHAR(160)       ,
	data_ultima_atualizacao DATETIME(6)       ,
	url_fonte            VARCHAR(1000)       
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=150002;

---------------------------------------------------
---                DadoClimatico                ---
---------------------------------------------------
CREATE  TABLE radar_climatico_diagrama.`DadoClimatico` ( 
	id_dado_climatico    BIGINT   NOT NULL  AUTO_INCREMENT  PRIMARY KEY,
	data_hora            DATETIME(6)       ,
	precipitacao         DECIMAL(10,3)       ,
	temperatura          DECIMAL(7,3)       ,
	umidade              DECIMAL(6,3)       ,
	nivel_rio            DECIMAL(10,3)       ,
	id_area              BIGINT   NOT NULL    ,
	id_fonte             BIGINT   NOT NULL    
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=150002;

---------------------------------------------------
---               EventoClimatico               ---
---------------------------------------------------
CREATE  TABLE radar_climatico_diagrama.`EventoClimatico` ( 
	id_evento            BIGINT   NOT NULL  AUTO_INCREMENT  PRIMARY KEY,
	tipo_evento          VARCHAR(160)       ,
	data_inicio          DATETIME(6)       ,
	data_fim             DATETIME(6)       ,
	gravidade            VARCHAR(60)       ,
	descricao            TEXT       ,
	danos_materiais      DECIMAL(18,2)       ,
	pessoas_afetadas     INT       ,
	danos_ambientais     TEXT       ,
	id_area              BIGINT   NOT NULL    ,
	id_fonte             BIGINT   NOT NULL    ,
	CONSTRAINT id_evento UNIQUE ( id_evento, id_area ) 
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=30056273;

---------------------------------------------------
---              OrgaoResponsavel               ---
---------------------------------------------------
CREATE  TABLE radar_climatico_diagrama.`OrgaoResponsavel` ( 
	id_orgao             BIGINT   NOT NULL  AUTO_INCREMENT  PRIMARY KEY,
	nome                 VARCHAR(160)   NOT NULL    ,
	tipo_orgao           VARCHAR(160)       ,
	municipio            VARCHAR(160)       ,
	estado               VARCHAR(60)       ,
	contato              VARCHAR(250)       
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=150002;

---------------------------------------------------
---             PontoMeteorologico              ---
---------------------------------------------------
CREATE  TABLE radar_climatico_diagrama.`PontoMeteorologico` ( 
	id_ponto             BIGINT   NOT NULL  AUTO_INCREMENT  PRIMARY KEY,
	latitude_solicitada  DECIMAL(10,7)   NOT NULL    ,
	longitude_solicitada DECIMAL(10,7)   NOT NULL    ,
	latitude_grade       DECIMAL(10,7)       ,
	longitude_grade      DECIMAL(10,7)       ,
	modelo               VARCHAR(100)   NOT NULL    ,
	fonte_url            VARCHAR(1000)   NOT NULL    ,
	CONSTRAINT uq_ponto_modelo UNIQUE ( latitude_solicitada, longitude_solicitada, modelo ) 
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=30001;

---------------------------------------------------
---           AreaPontoMeteorologico            ---
---------------------------------------------------
CREATE  TABLE radar_climatico_diagrama.`AreaPontoMeteorologico` ( 
	id_area              BIGINT   NOT NULL    ,
	id_ponto             BIGINT   NOT NULL    ,
	distancia_km         DECIMAL(10,3)       ,
	CONSTRAINT pk_areapontometeorologico PRIMARY KEY ( id_area, id_ponto )
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

---------------------------------------------------
---           HistoricoMeteorologico            ---
---------------------------------------------------
CREATE  TABLE radar_climatico_diagrama.`HistoricoMeteorologico` ( 
	id_ponto             BIGINT   NOT NULL    ,
	data_referencia      DATE   NOT NULL    ,
	precipitacao_mm      DECIMAL(10,3)       ,
	temperatura_min_c    DECIMAL(7,3)       ,
	temperatura_media_c  DECIMAL(7,3)       ,
	temperatura_max_c    DECIMAL(7,3)       ,
	umidade_media_pct    DECIMAL(6,3)       ,
	origem               VARCHAR(100)   NOT NULL    ,
	CONSTRAINT pk_historicometeorologico PRIMARY KEY ( id_ponto, data_referencia )
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

---------------------------------------------------
---               Vulnerabilidade               ---
---------------------------------------------------
CREATE  TABLE radar_climatico_diagrama.`Vulnerabilidade` ( 
	id_vulnerabilidade   BIGINT   NOT NULL  AUTO_INCREMENT  PRIMARY KEY,
	data_avaliacao       DATETIME(6)       ,
	nivel_vulnerabilidade VARCHAR(60)       ,
	populacao_exposta    DECIMAL(14,2)       ,
	infraestrutura       TEXT       ,
	capacidade_adaptativa TEXT       ,
	observacao           TEXT       ,
	id_area              BIGINT   NOT NULL    ,
	id_fonte             BIGINT   NOT NULL    ,
	CONSTRAINT id_vulnerabilidade UNIQUE ( id_vulnerabilidade, id_area ) 
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=90003;

---------------------------------------------------
---               AvaliacaoRisco                ---
---------------------------------------------------
CREATE  TABLE radar_climatico_diagrama.`AvaliacaoRisco` ( 
	id_avaliacao         BIGINT   NOT NULL  AUTO_INCREMENT  PRIMARY KEY,
	data_avaliacao       DATETIME(6)       ,
	score_risco          DECIMAL(7,3)       ,
	nivel_risco          VARCHAR(30)       ,
	justificativa        TEXT       ,
	id_area              BIGINT   NOT NULL    ,
	id_vulnerabilidade   BIGINT   NOT NULL    ,
	CONSTRAINT id_avaliacao UNIQUE ( id_avaliacao, id_area ) 
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=90003;

---------------------------------------------------
---                   Alerta                    ---
---------------------------------------------------
CREATE  TABLE radar_climatico_diagrama.`Alerta` ( 
	id_alerta            BIGINT   NOT NULL  AUTO_INCREMENT  PRIMARY KEY,
	data_hora_emissao    DATETIME(6)       ,
	nivel_alerta         VARCHAR(30)       ,
	tipo_alerta          VARCHAR(160)       ,
	mensagem             TEXT       ,
	status               VARCHAR(30)       ,
	id_area              BIGINT   NOT NULL    ,
	id_evento            BIGINT       ,
	id_orgao             BIGINT   NOT NULL    ,
	id_avaliacao         BIGINT       
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

ALTER TABLE radar_climatico_diagrama.`Alerta` ADD CONSTRAINT fk_1 FOREIGN KEY ( id_area ) REFERENCES radar_climatico_diagrama.`AreaRisco`( id_area ) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE radar_climatico_diagrama.`Alerta` ADD CONSTRAINT fk_2 FOREIGN KEY ( id_evento, id_area ) REFERENCES radar_climatico_diagrama.`EventoClimatico`( id_evento, id_area ) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE radar_climatico_diagrama.`Alerta` ADD CONSTRAINT fk_3 FOREIGN KEY ( id_orgao ) REFERENCES radar_climatico_diagrama.`OrgaoResponsavel`( id_orgao ) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE radar_climatico_diagrama.`Alerta` ADD CONSTRAINT fk_4 FOREIGN KEY ( id_avaliacao, id_area ) REFERENCES radar_climatico_diagrama.`AvaliacaoRisco`( id_avaliacao, id_area ) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE radar_climatico_diagrama.`AreaPontoMeteorologico` ADD CONSTRAINT fk_1 FOREIGN KEY ( id_area ) REFERENCES radar_climatico_diagrama.`AreaRisco`( id_area ) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE radar_climatico_diagrama.`AreaPontoMeteorologico` ADD CONSTRAINT fk_2 FOREIGN KEY ( id_ponto ) REFERENCES radar_climatico_diagrama.`PontoMeteorologico`( id_ponto ) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE radar_climatico_diagrama.`AvaliacaoRisco` ADD CONSTRAINT fk_1 FOREIGN KEY ( id_area ) REFERENCES radar_climatico_diagrama.`AreaRisco`( id_area ) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE radar_climatico_diagrama.`AvaliacaoRisco` ADD CONSTRAINT fk_2 FOREIGN KEY ( id_vulnerabilidade, id_area ) REFERENCES radar_climatico_diagrama.`Vulnerabilidade`( id_vulnerabilidade, id_area ) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE radar_climatico_diagrama.`DadoClimatico` ADD CONSTRAINT fk_1 FOREIGN KEY ( id_area ) REFERENCES radar_climatico_diagrama.`AreaRisco`( id_area ) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE radar_climatico_diagrama.`DadoClimatico` ADD CONSTRAINT fk_2 FOREIGN KEY ( id_fonte ) REFERENCES radar_climatico_diagrama.`FonteDados`( id_fonte ) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE radar_climatico_diagrama.`EventoClimatico` ADD CONSTRAINT fk_1 FOREIGN KEY ( id_area ) REFERENCES radar_climatico_diagrama.`AreaRisco`( id_area ) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE radar_climatico_diagrama.`EventoClimatico` ADD CONSTRAINT fk_2 FOREIGN KEY ( id_fonte ) REFERENCES radar_climatico_diagrama.`FonteDados`( id_fonte ) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE radar_climatico_diagrama.`HistoricoMeteorologico` ADD CONSTRAINT fk_1 FOREIGN KEY ( id_ponto ) REFERENCES radar_climatico_diagrama.`PontoMeteorologico`( id_ponto ) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE radar_climatico_diagrama.`Vulnerabilidade` ADD CONSTRAINT fk_1 FOREIGN KEY ( id_area ) REFERENCES radar_climatico_diagrama.`AreaRisco`( id_area ) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE radar_climatico_diagrama.`Vulnerabilidade` ADD CONSTRAINT fk_2 FOREIGN KEY ( id_fonte ) REFERENCES radar_climatico_diagrama.`FonteDados`( id_fonte ) ON DELETE NO ACTION ON UPDATE NO ACTION;

