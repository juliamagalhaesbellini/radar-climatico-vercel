# DDL ORIGINAL — PENDENTE DE EXTRAÇÃO DO TiDB

Os scripts em `../a3_checkpoint/` são uma reconstrução didática a partir de metadados; **não são uma cópia literal de todo o banco em produção**.

Para documentar o esquema efetivamente criado, abra o SQL Editor do TiDB e execute os comandos individuais de `../a3_checkpoint/07_exportar_ddl_real_sem_modificar.sql`. Copie cada resultado `Create Table` para um arquivo `.sql`, junto com `SHOW CREATE DATABASE`. Depois execute `SHOW FULL TABLES WHERE Table_type = 'VIEW';` e exporte cada view existente com `SHOW CREATE VIEW`.

Nunca inclua `.env`, tokens, senhas, credenciais TiDB ou cópias de dados privados no GitHub. Não execute scripts `CREATE`/`INSERT` do banco demonstrativo sobre o banco de produção.
