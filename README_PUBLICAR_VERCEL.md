# Radar Climático — pacote de implantação Vercel (versão adaptada)

## Como publicar
1. Extraia este ZIP. Envie **o conteúdo da pasta RadarClimatico_Vercel** para a raiz de um repositório GitHub (não envie o ZIP como um único arquivo).
2. Vercel > Add New > Project > Import Git Repository.
3. Framework Preset: **Other**. Root Directory: raiz do repositório. Build Command: **vazio**. Output Directory: **vazio**.
4. Deploy. Depois confira `/`, `/api/status`, `/api/destino/consultar` (POST) e a busca de endereço.
5. Opcional: em Settings > Environment Variables, configure `TIDB_HOST`, `TIDB_PORT` (4000), `TIDB_USER`, `TIDB_PASSWORD`, `TIDB_DATABASE`. Redeploy. Não coloque senhas no GitHub.

## O que funciona e o que mudou
- Site, mapas Leaflet e arquivos de geodados são publicados estaticamente.
- Consultas por endereço (Photon), previsão (Open-Meteo) e avisos INMET são executadas por função serverless, sujeitas a limites e disponibilidade das fontes.
- Consulta de setores por coordenadas é feita a partir dos polígonos geográficos empacotados.
- Dados de tabelas são exibidos a partir do snapshot `modelo.json` do ZIP original. Com TiDB configurado, a página de entidades tenta consultar o banco **somente para leitura**; se a conexão falhar, usa o snapshot.
- A tabela de indicadores de `/api/status` mostra totais do snapshot, não necessariamente totais atuais do TiDB.
- Monitoramento GPS: consultas sob demanda enquanto a página estiver aberta; avisos gerados na resposta, sem armazenamento persistente nem envio garantido em segundo plano.
- Atualização automática do SGB, GeoSampa, NASA e clima em segundo plano **não está implementada** nesta versão. Para isso será preciso um serviço separado e agendamento apropriado.
- Inserções/alterações SQL automáticas e exportação SQL pela internet estão desabilitadas. O backup local permanece intacto.
- Sem garantia de disponibilidade, cobertura completa ou precisão para decisões de segurança. Nunca interpretar falha como ausência de risco.

## Segurança
O ZIP exclui `config-mysql.json`, scripts de credenciais locais, executáveis de túnel e `node_modules`. Confirme que nenhuma senha foi colocada em arquivos de dados.

## Limites da plataforma
Plano Hobby sujeito a limites de uso, memória, tamanho do bundle e duração das funções; para uso comercial consulte as condições da Vercel. Este pacote é uma adaptação inicial para demonstração e precisa de teste de deploy real antes de ser considerado pronto.
