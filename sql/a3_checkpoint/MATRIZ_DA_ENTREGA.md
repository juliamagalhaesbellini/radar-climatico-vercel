# Checklist da rubrica de Banco de Dados

| Item exigido | Onde encontrar | Condição |
|---|---|---|
| Criação do banco | `00_criar_banco_demo.sql` e `00b_nome_banco_original_referencia.sql` | Banco demonstrativo isolado; nome real documentado |
| Criação das 11 tabelas | `01_tabelas_e_constraints.sql` | Reconstrução didática a partir do TiDB |
| PK, FK e integridade referencial | `01_tabelas_e_constraints.sql` | Restrições e chaves compostas propostas |
| `NOT NULL`, `UNIQUE`, `CHECK` | `01_tabelas_e_constraints.sql` | Exemplos executáveis em ambiente de demonstração |
| Índices | `02_indices.sql` | Otimização acadêmica adicional |
| Views | `03_views.sql` | Quatro views de consulta |
| Triggers | `08_mysql_triggers_procedures_EXEMPLOS_NAO_EXECUTAR_TIDB.sql` | Não aplicável no TiDB; exemplo comparativo apenas |
| Stored procedures | `08_mysql_triggers_procedures_EXEMPLOS_NAO_EXECUTAR_TIDB.sql` | Não aplicável no TiDB; exemplo comparativo apenas |
| Dados de teste | `04_dados_teste.sql` | Fictícios, em schema demo, sem mistura com dados reais |
| Consultas para relatórios | `05_consultas_relatorios.sql` | `JOIN`, filtros, `COUNT`, `SUM`, subconsulta, `EXISTS` e `EXPLAIN` |
| Evidências de modelagem implementada | `06_validacao_evidencias.sql` | Somente consultas |
| DDL exato de produção | `07_exportar_ddl_real_sem_modificar.sql` | Somente consultas; exportação a ser realizada no TiDB real |

**Sugestão de texto para o relatório:** “O repositório reúne scripts de modelagem e consultas da solução Radar Climático. Como os recursos de trigger e stored procedure não são suportados pelo SGBD TiDB utilizado, foram apresentados exemplos comparativos para MySQL e a justificativa técnica da alternativa adotada. Os dados acadêmicos de teste estão isolados do banco utilizado pelo site publicado.”
