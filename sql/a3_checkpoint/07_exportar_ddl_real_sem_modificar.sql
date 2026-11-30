-- ============================================================
-- ETAPA 07 - EXTRAIR O DDL *EXATO* DO BANCO REAL (LEITURA)
-- ============================================================

USE radar_climatico_diagrama;
SHOW CREATE DATABASE radar_climatico_diagrama;
SHOW CREATE TABLE AreaRisco;
SHOW CREATE TABLE FonteDados;
SHOW CREATE TABLE OrgaoResponsavel;
SHOW CREATE TABLE PontoMeteorologico;
SHOW CREATE TABLE AreaPontoMeteorologico;
SHOW CREATE TABLE HistoricoMeteorologico;
SHOW CREATE TABLE DadoClimatico;
SHOW CREATE TABLE Vulnerabilidade;
SHOW CREATE TABLE AvaliacaoRisco;
SHOW CREATE TABLE EventoClimatico;
SHOW CREATE TABLE Alerta;
-- DDL de todas as views, se houver no banco real:
SELECT TABLE_NAME, VIEW_DEFINITION FROM INFORMATION_SCHEMA.VIEWS
WHERE TABLE_SCHEMA='radar_climatico_diagrama';
