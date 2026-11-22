# Radar Climático — versão consolidada (22/11/2026)

Este pacote contém o código do site hospedado na Vercel com as melhorias visuais e de consultas descritas no arquivo **LEIA-ANTES-DE-PUBLICAR.txt**. Use a documentação deste pacote, não o ZIP de prévia parcial.

## Publicação em ambiente de teste

1. Preserve o ZIP original do GitHub e o commit estável de produção. Faça também um backup dos dados no TiDB se você pretende executar qualquer procedimento de escrita futuramente.
2. No repositório já conectado à Vercel, crie a branch `teste-radar-2026`.
3. Extraia este ZIP e copie o conteúdo da pasta `radar-climatico-vercel` para a raiz do clone local do repositório, na branch de teste. **Não envie arquivos `.env`, senhas ou tokens.**
4. Faça commit e publique a branch (por exemplo, com GitHub Desktop). Abra a URL de **Preview Deployment** criada pela Vercel.
5. Teste as consultas em computador e celular; confira o checklist completo em `LEIA-ANTES-DE-PUBLICAR.txt`.
6. Somente depois de validar, faça merge para a branch de produção (`main`). Para desfazer, reverta o commit ou recupere um deployment anterior na Vercel.

## Configuração Vercel

- Framework Preset: **Other**.
- Root Directory: raiz do projeto (onde fica `vercel.json`).
- O deploy utiliza os arquivos `public/` e a função `api/index.mjs`.
- Para leitura no TiDB, use as variáveis já cadastradas na Vercel: `TIDB_HOST`, `TIDB_PORT`, `TIDB_USER`, `TIDB_PASSWORD`, `TIDB_DATABASE`. Nunca coloque valores reais no ZIP ou repositório.
- O monitoramento de localização só funciona com permissão do navegador e página aberta; não há envio de notificações garantido em segundo plano.
- Cron meteorológico diário do projeto foi preservado. Não configure `CRON_SECRET` no ambiente de Preview se ele compartilhar o banco de produção.

## Dados e limitações

- A extração estática de **21.059 setores** publicada no mapa permanece preservada. Ela não é atualizada automaticamente neste pacote.
- O **TiDB** é consultado sob demanda para tabelas e atividade; quando indisponível, é usada a cópia de referência com indicação de origem. Sua consulta anterior ao TiDB indicou **39.403 áreas**. São contagens distintas e não devem ser confundidas.
- As previsões por destino e localização são fornecidas pelo Open-Meteo; avisos meteorológicos pontuais são conferidos no INMET quando disponível.
- A seção de atividade procura dados recentes do TiDB e tenta consultar eventos ambientais da NASA EONET. Um evento do catálogo não é alerta da Defesa Civil.
- A página de El Niño indica a região oceânica de monitoramento e tendências climáticas; para a fase atual do fenômeno, o visitante é direcionado ao boletim científico datado da NOAA.
- Nenhuma alteração SQL é exigida para esta atualização. O arquivo em `sql/` contém somente consultas opcionais de verificação.

## Testes

Rode `npm test` na pasta do projeto (Node.js 20+). A suíte inclui 10 verificações automatizadas. Os testes de interface foram realizados com respostas externas simuladas; **ainda é necessária a validação em um Preview real da Vercel, com as fontes externas e o TiDB conectados**.
