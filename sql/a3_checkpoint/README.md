# Radar Climático — Scripts SQL da A3 (Banco de Dados)

**Projeto:** Radar Climático — informação, prevenção e segurança da população.  
**Aplicação oficial:** https://radar-climatico-vercel.vercel.app/  
**SGBD:** TiDB Cloud, compatível com grande parte do protocolo e da sintaxe SQL do MySQL.  
**Banco utilizado pela aplicação:** `radar_climatico_diagrama`.  
**Banco de testes documentado neste pacote:** `radar_climatico_a3_demo`.

## Objetivo do repositório

Este material reúne os artefatos SQL solicitados no terceiro checkpoint e no relatório final da A3: criação do banco e das tabelas; PK, FK, `NOT NULL`, `UNIQUE` e `CHECK`; índices; views; consultas com `JOIN`, agregação, subconsultas e `EXPLAIN`; dados de teste; e explicação técnica para triggers e stored procedures quando aplicável.

A estrutura abrange **11 tabelas**: `AreaRisco`, `FonteDados`, `OrgaoResponsavel`, `PontoMeteorologico`, `AreaPontoMeteorologico`, `HistoricoMeteorologico`, `DadoClimatico`, `Vulnerabilidade`, `AvaliacaoRisco`, `EventoClimatico` e `Alerta`.

### Proveniência e fidelidade

Os nomes, colunas, tipos e nulidades foram conferidos contra os metadados de `INFORMATION_SCHEMA` exportados do TiDB em 22/11/2026 (83 atributos distintos). As definições de `AreaRisco` e `PontoMeteorologico` foram adicionalmente conferidas com `SHOW CREATE TABLE` fornecido para essas duas tabelas. **As demais nove definições foram reconstituídas para fins didáticos**. A agrupação de chaves estrangeiras compostas e alguns `CHECK`/índices desta pasta são propostas acadêmicas coerentes com as relações observadas; **não é correto afirmar que todas já existem no banco oficial** sem verificar `SHOW CREATE TABLE` das 11 tabelas.

O site publicado tem um banco em uso e um backup do projeto, mas **este pacote não é um backup de dados**. Não inclui registros de produção, tokens ou senhas. As áreas fictícias, condições climáticas, avaliações e alertas do arquivo de teste **não representam fatos nem avisos oficiais**.

## Ordem de execução SOMENTE em banco isolado

| Etapa | Arquivo | Finalidade |
|---|---|---|
| 00 | `00_criar_banco_demo.sql` | Cria e seleciona `radar_climatico_a3_demo` |
| 01 | `01_tabelas_e_constraints.sql` | Cria as 11 tabelas e regras de integridade |
| 02 | `02_indices.sql` | Cria índices para otimizar relatórios |
| 03 | `03_views.sql` | Cria quatro consultas reutilizáveis |
| 04 | `04_dados_teste.sql` | Insere registros **100% fictícios**; executar uma vez |
| 05 | `05_consultas_relatorios.sql` | Executa relatórios e `EXPLAIN` |
| 06 | `06_validacao_evidencias.sql` | Mostra tabelas, PK/FK, índices e resultados |

O arquivo `00b_nome_banco_original_referencia.sql` registra o nome do banco de produção, **mas não faz parte da sequência demonstrativa**. O arquivo `07_exportar_ddl_real_sem_modificar.sql` é de **leitura** e serve para obter o DDL exato do banco oficial. O `08_mysql_triggers_procedures_EXEMPLOS_NAO_EXECUTAR_TIDB.sql` é **apenas documentação comparativa**, não pode ser executado no TiDB.

**Atenção:** se você só precisa entregar a documentação ao professor, **não precisa executar nenhum SQL**: basta publicar os arquivos no GitHub. Não execute a etapa 01 ou a etapa 04 no banco do site oficial.

## Explicação dos relacionamentos

O modelo usa PKs individuais em áreas, fontes, órgãos, eventos, avaliações e alertas. As tabelas associativas/históricas têm chaves compostas (`AreaPontoMeteorologico`: `id_area + id_ponto`; `HistoricoMeteorologico`: `id_ponto + data_referencia`). As associações entre áreas, eventos, avaliações e vulnerabilidades incluem FKs compostas no script demonstrativo para evitar vincular uma avaliação de uma área a um alerta de outra. Confirme as constraints físicas do TiDB oficial com a extração da etapa 07.

## Triggers e stored procedures: por que há exemplos separados?

O **TiDB tradicional** utilizado pela aplicação **não implementa `CREATE TRIGGER` ou stored procedures do MySQL**. Por isso esses recursos são **não aplicáveis à implementação no TiDB**. O arquivo 08 mostra, **somente para comparação acadêmica**, como esses mecanismos poderiam funcionar no MySQL tradicional. No Radar Climático, as regras aplicáveis foram distribuídas entre constraints, views e a lógica da API Node.js. Não apresente o arquivo 08 como executado ou implantado no TiDB.

Referências de compatibilidade:
- https://docs.pingcap.com/tidb/stable/mysql-compatibility/
- https://docs.pingcap.com/tidb/stable/foreign-key/
- https://docs.pingcap.com/tidb/stable/sql-statement-create-index/
- https://docs.pingcap.com/developer/dev-guide-use-views/

## Evidências sugeridas para a professora

Tire prints do SQL Editor exibindo `SHOW TABLES`, `INFORMATION_SCHEMA.TABLE_CONSTRAINTS`, as FKs em `INFORMATION_SCHEMA.KEY_COLUMN_USAGE`, as views e um relatório `SELECT`. Exporte `SHOW CREATE TABLE` das 11 tabelas reais para confirmar totalmente o DDL do ambiente de produção. No relatório, identifique claramente qualquer modelo reconstituído e compare-o com o modelo lógico entregue.

## Segurança

Nenhuma senha, variável de ambiente, chave de API, URL de conexão autenticada ou cópia integral do banco deve ser colocada no GitHub. O GitHub guarda os arquivos de implementação; o TiDB guarda os dados. Faça backup de ambos separadamente e mantenha qualquer credencial fora do controle de versão.
