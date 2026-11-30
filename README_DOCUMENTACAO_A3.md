# Radar Climático — Documentação da A3 (Banco de Dados)

**Aplicação:** https://radar-climatico-vercel.vercel.app/

Este conjunto deve ser mesclado ao repositório já existente `juliamagalhaesbellini/radar-climatico-vercel`, sem substituir o código em produção.

## Organização

- `docs/a3/`: documentos do projeto, checkpoints, modelo lógico, banner e roteiro do vídeo.
- `sql/a3_checkpoint/`: esquema **didático reconstituído**, constraints, índices, views, relatórios e dados de teste fictícios; consultar `README.md` da pasta.
- `sql/ddl_original_tidb/`: pasta reservada ao DDL literal da base real; é necessário exportá-lo do TiDB antes de afirmar que o repositório contém **todo** o script original.

## Progresso documentado

O Radar Climático foi desenvolvido com MySQL no início e integrado ao TiDB Cloud. A aplicação web utiliza Node.js e Vercel. A estrutura relacional é composta por 11 tabelas.

## Atenção

Os scripts acadêmicos não devem ser executados no banco de produção. Os dados de teste são fictícios. `TRIGGER` e `PROCEDURE` estão exemplificados separadamente para MySQL convencional e não foram implementados no TiDB.

Antes da publicação, confira se os documentos estão na versão final desejada e acrescente as evidências originais que ainda não constam no pacote. Não publicar segredos.
