-- ============================================================
-- RADAR CLIMÁTICO | A3 | ETAPA 00 - CRIAÇÃO DO BANCO
-- ============================================================
-- Banco REAL do site em produção: radar_climatico_diagrama
-- Banco de DEMONSTRAÇÃO isolado: radar_climatico_a3_demo
-- Não executar scripts acadêmicos no banco de produção.
-- O banco abaixo é separado para evitar alterações em dados reais.
CREATE DATABASE IF NOT EXISTS radar_climatico_a3_demo
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_bin;
USE radar_climatico_a3_demo;
SELECT DATABASE() AS banco_de_teste_selecionado;
