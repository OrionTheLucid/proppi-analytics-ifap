# Registro de implementação da infraestrutura do TCC

Este documento registra decisões, alterações e evidências da containerização e do proxy reverso do Sistema PROPPI. O objetivo é preservar o histórico técnico que poderá subsidiar a metodologia e a redação do TCC. Atualizar este registro a cada etapa concluída; distinguir decisões provisórias de configurações aprovadas para produção pelo IFAP.

## Objetivo

Preparar uma implantação reproduzível da aplicação com containers e Nginx como proxy reverso, validá-la em ambiente local/de laboratório e registrar os resultados. A infraestrutura de produção deverá ser alinhada posteriormente com a TI do IFAP.

## Levantamento inicial

- Backend: FastAPI, executado com Uvicorn; dependências Python estão fixadas em `requirements.txt`.
- Frontend: HTML, CSS e JavaScript estáticos; `js/config.js` agora usa a origem da página como base da API para que as chamadas passem pelo Nginx.
- Banco atual: SQLite. `database.py` usa `DATABASE_URL` quando definida; sem a variável, mantém `sqlite:///./proppi.db` para preservar a execução local.
- O arquivo `proppi.db` é ignorado pelo Git (`*.db`) e não está versionado.
- `requirements.txt` foi normalizado de UTF-16 LE para UTF-8 sem BOM antes de usá-lo no build da imagem.
- O middleware CORS foi removido: frontend e API usam a mesma origem via Nginx, portanto a política de CORS não é necessária nesse fluxo. Se futuramente houver clientes em origens separadas, configurar explicitamente as origens autorizadas.
- A rota `/health` verifica uma consulta simples ao banco; o health check da imagem foi validado e o Compose aguarda o backend ficar saudável antes de iniciar o Nginx.
- O navegador recebe Tailwind CSS compilado, Chart.js e o plugin de rótulos do próprio Nginx, sem depender de CDNs públicos. O estágio de build do frontend ainda precisa acessar o registry npm para baixar as dependências fixadas; a execução da aplicação não precisa dessa conexão externa.

## Decisões registradas

| Data | Decisão | Situação |
|---|---|---|
| 2026-12-16 | Usar Nginx como proxy reverso no protótipo local do TCC. | Escolhido; validar a configuração no ambiente de desenvolvimento. |
| 2026-12-16 | Tratar as configurações locais como protótipo, não como aprovação para produção no IFAP. | Aguardando requisitos da TI para a implantação institucional. |
| 2026-12-16 | Manter `requirements.txt` em UTF-8 sem BOM para compatibilidade com ferramentas de build. | Aplicado; conteúdo e versões das dependências preservados. |
| 2026-12-16 | Abrir frontend e API juntos pelo Nginx via Docker Compose para os testes integrados, em vez de depender do Live Server separado. | Escolhido; validar quando o Compose estiver implementado. |
| 2026-12-16 | Publicar Nginx somente em `127.0.0.1:8080`; manter FastAPI sem porta no host e em rede interna com o proxy. | Aplicado no Compose local; a exposição institucional depende dos requisitos da TI. |
| 2026-12-16 | Remover CDNs públicos do navegador e servir localmente o CSS compilado e as bibliotecas de gráficos. | Aplicado com versões npm fixadas e lockfile; o build depende do registry npm, mas o navegador não faz requisições externas para esses assets. |

## Arquitetura inicial

- Docker Compose orquestra o frontend/proxy Nginx e o serviço FastAPI.
- Nginx serve os arquivos estáticos e encaminha as rotas `/api/` para o serviço FastAPI.
- O serviço FastAPI fica acessível ao Nginx pela rede interna do Compose; somente o Nginx publica uma porta no host.
- O arquivo SQLite fica fora da imagem e é mantido em armazenamento persistente montado no serviço da aplicação; o Compose deverá definir `DATABASE_URL` para apontar ao caminho montado.
- A imagem do backend usa a série Python 3.14, executa Uvicorn como usuário não-root e verifica a API e o banco pela rota `/health`.
- O Nginx serve `index.html`, `style.css` e `js/`, e encaminha `/api/`, `/health`, `/docs`, `/redoc` e `/openapi.json` para o FastAPI.
- Arquivos visuais do site ficam em `assets/` (separados em `icons/`, `images/` e `logos/`) e são copiados para a raiz pública do Nginx, podendo ser referenciados pelo navegador em `/assets/...`.
- O Compose conecta o Nginx às redes frontend e backend; a rede backend é interna e também contém o FastAPI. O volume nomeado `proppi_data` persiste `/data/proppi.db`.
- O build multi-stage do Nginx usa Node.js e Tailwind CLI para gerar o CSS; Chart.js e `chartjs-plugin-datalabels` são copiados do `node_modules` para assets estáticos servidos pelo Nginx. As versões são fixadas em `package.json` e `package-lock.json`.
- O caminho do banco e o endereço-base da API devem ser configuráveis para evitar dependência de caminhos ou endereços de localhost.
- Não incluir dados institucionais ou sensíveis na imagem. Usar dados sintéticos ou autorizados para os testes do TCC.

Esta arquitetura é uma proposta para o protótipo; rever persistência, banco de dados, TLS, domínio, exposição de serviços e plataforma de execução com a TI do IFAP antes de qualquer implantação real.

## Etapas e evidências

| Etapa | Alterações / decisões | Validação e resultado |
|---|---|---|
| Levantamento inicial | Identificados FastAPI/Uvicorn, frontend estático, SQLite relativo, API URL local hard-coded e codificação UTF-16 das dependências. Escolhido Nginx para o protótipo. | Worktree limpo no início; commit-base `c6c65a9`. |
| Normalização das dependências | Convertido `requirements.txt` de UTF-16 LE para UTF-8 sem BOM; nenhuma dependência ou versão foi alterada. | Conteúdo comparado antes/depois; `python -m pip install --dry-run --no-deps --no-index -r requirements.txt` leu as 21 dependências com sucesso. |
| Configuração do SQLite | `database.py` lê a URL da variável `DATABASE_URL`; sem ela, mantém `sqlite:///./proppi.db`. Os argumentos específicos de conexão são aplicados somente a URLs SQLite. | Verificados o padrão local, uma URL temporária personalizada, persistência após reabrir o engine e inicialização do FastAPI criando tabelas no arquivo temporário. Nenhum dado real foi alterado. |
| URL da API no frontend | `js/config.js` usa `window.location.origin` como origem da API; o fluxo integrado escolhido é abrir frontend e API via Nginx no Compose. | Validado pelo navegador no endereço local publicado pelo Nginx; sem erros JavaScript. |
| Imagem da aplicação | Criados `Dockerfile` e `.dockerignore`; imagem baseada em `python:3.14-slim`, instala dependências fixadas, copia apenas os módulos do backend, usa usuário não-root e define o banco em `/data/proppi.db`. Adicionada rota `/health`, que verifica a conexão com o banco. | Build concluído; container temporário respondeu HTTP 200 em `/health` e em `/api/projetos/indicadores` (base de teste vazia), executou como usuário `app` e foi marcado `healthy` pelo Docker. |
| Proxy reverso e Compose | Criados `nginx/Dockerfile`, `nginx/default.conf` e `compose.yaml`. O frontend é servido pelo Nginx; `/api/`, `/health` e documentação OpenAPI são encaminhados ao serviço `api`. O backend não publica porta no host; Nginx está ligado às redes frontend e backend, sendo esta interna. A porta publicada é `127.0.0.1:8080`. | `docker compose config --quiet` e build passaram; página e API retornaram HTTP 200; `/docs` e `/openapi.json` responderam; navegador carregou a interface sem erros JavaScript; backend sem bindings de porta no host. |
| Assets frontend locais | Removidas as referências ao Tailwind CDN e ao jsDelivr. Tailwind CSS é compilado no estágio Node do build multi-stage; Chart.js e datalabels são servidos como arquivos locais. Adicionados `package.json`, `package-lock.json`, configuração e entrada do Tailwind; versões fixadas: Tailwind CSS 3.4.19, Chart.js 4.6.3 e datalabels 2.2.0. | Build da imagem web passou com `npm ci` e compilação CSS; `npm audit` reportou zero vulnerabilidades. HTML, CSS, bibliotecas e API responderam HTTP 200. No navegador, CSS carregado, `Chart` e `ChartDataLabels` disponíveis, nenhum erro de console nem requisição externa durante o carregamento. O build requer acesso ao registry npm; a execução no navegador não depende de CDN. |
| Persistência e reinício dos serviços | O Compose monta o volume nomeado `proppi_data` em `/data`. O volume local atual foi criado vazio; o banco de desenvolvimento do host não foi copiado. | Criado um marcador sintético no banco do volume, container `api` recriado, marcador ainda presente; marcador removido após o teste. |
| Testes funcionais via proxy e isolamento da API | Pendente de validação com dados de teste autorizados. | API exercitada com banco vazio; integração visual carregou sem erros JavaScript. |
| Medições experimentais para o TCC | Pendente; definir condições, métricas e repetibilidade antes de coletar resultados. | Pendente |

## Uso local do Compose

- Iniciar e construir: `docker compose up --build -d`
- Verificar os serviços: `docker compose ps`
- Consultar logs: `docker compose logs -f`
- Parar sem apagar os dados: `docker compose down`

A interface local fica em `http://127.0.0.1:8080`. Antes de iniciar o Compose, coloque `proppi.db` na raiz do repositório. O arquivo é montado diretamente pelo serviço da API, mas permanece ignorado pelo Git. `docker compose down` para os serviços sem apagar o arquivo local do banco.

## Critérios mínimos de validação

- A aplicação e o frontend iniciam com o comando documentado, sem depender do ambiente virtual do host.
- A interface carrega e suas chamadas à API passam pelo Nginx.
- CSS e bibliotecas JavaScript do frontend são servidos pela mesma origem, sem requisições do navegador a CDNs públicos.
- As rotas da API e a documentação necessária respondem através do proxy.
- A API não tem porta publicada diretamente no host no perfil de implantação local.
- Dados de teste continuam presentes após recriação/reinício dos containers, conforme a estratégia de persistência escolhida.
- Erros de inicialização e operação podem ser diagnosticados nos logs dos serviços.
- O procedimento de build, inicialização, verificação e encerramento é reproduzível em uma máquina limpa com Docker.
- Para o experimento do TCC, registrar hardware/software, configuração da rede, carga de teste, métricas, repetições e resultados, separando medições de acesso direto e via proxy quando isso fizer parte da pergunta de pesquisa.

## Histórico de alterações

Adicionar entradas datadas após cada etapa, incluindo arquivos modificados, motivo das escolhas, comandos executados, resultados observados e limitações. Não registrar credenciais, tokens ou dados pessoais.

### 2026-12-16 — Assets frontend locais

O HTML passou a carregar o CSS compilado e as bibliotecas de gráficos do Nginx. O `nginx/Dockerfile` agora instala as dependências via `npm ci`, compila Tailwind CSS no estágio Node e copia somente os assets necessários para a imagem final. As versões são controladas pelo `package-lock.json`; o build ainda usa a rede para acessar o registry npm, mas a interface em execução não faz chamadas a CDNs. O teste com o navegador confirmou o carregamento do CSS e das bibliotecas, sem erros JavaScript ou requisições externas. A base SQLite do Compose continua vazia, sem dados institucionais.

### 2026-12-16 — Diretórios para assets visuais

Criadas as pastas `assets/icons/`, `assets/images/` e `assets/logos/` para organizar SVGs, imagens e marcas do frontend. O `nginx/Dockerfile` copia `assets/` para a raiz pública do Nginx; os arquivos adicionados poderão ser usados por URLs como `/assets/icons/nome-do-icone.svg`. Nenhum asset visual foi adicionado nesta etapa.

### 2026-12-16 — Alternador visual de tema

O botão textual de tema foi substituído por um controle com os SVGs locais de lua e sol. O ícone muda com animação de rotação e escala ao alternar claro/escuro; o sol recebe um filtro CSS para ficar quase branco sem modificar o SVG original. O controle atualiza o nome acessível e o estado `aria-pressed`, e respeita a preferência de movimento reduzido do sistema. Após reconstruir a imagem web, confirmei no navegador o carregamento dos ícones e o estado correto do controle nos dois temas.

### 2026-12-16 — Normalização dos resumos importados

O importador agora decodifica escapes de caracteres do Excel, normaliza retornos de carro como quebras de linha e limita sequências excessivas de linhas vazias. O modal preserva essas quebras para leitura. Foram normalizados 306 resumos nas cópias local e containerizada do banco, sem alterar o total de 1.308 projetos; a verificação encontrou zero marcadores `_x000D_` restantes. Uma cópia de segurança local foi mantida fora do repositório para rollback.

### 2026-12-17 — Remoção da política CORS permissiva

Removidos o `CORSMiddleware` configurado para qualquer origem e o cabeçalho `Access-Control-Allow-Origin: *` do handler de erros. O frontend e a API são acessados pela mesma origem através do Nginx no Compose; por isso, o navegador não precisa de permissões CORS para o fluxo atual. Se novos clientes precisarem acessar a API de outras origens, configurar somente as origens, métodos e cabeçalhos requeridos. Essa alteração não substitui autenticação nem controle de acesso.

### 2026-12-17 — Metadados históricos e mensagens de erro

A base de teste foi consultada sem expor conteúdo dos projetos: há 1.308 registros e nenhuma linha na tabela `metadados_importacao`. Como a data e o tamanho da carga histórica não podem ser inferidos, não foram fabricados nem gravados valores retroativos. A interface agora informa que esses metadados não estão registrados e mantém separado o total atual de projetos; importações futuras continuam registrando data UTC e quantidade no mesmo commit da carga.

O handler global de exceções deixou de retornar a mensagem técnica da exceção ao cliente. Ele registra o traceback no log do backend e responde HTTP 500 com uma mensagem genérica. A validação direta confirmou que a resposta não contém o texto da exceção; o erro real não foi deliberadamente provocado em uma execução integrada.

Também foi acordado manter, na versão 1 de testes, os projetos sem grupo de pesquisa exatamente como aparecem no CSV não tratado do SUAP, sem inferir valores. A primeira versão será um visor sem autenticação/autorização; essa decisão é limitada ao ambiente de testes e deverá ser reavaliada antes de qualquer exposição institucional ou em rede.

### 2026-12-17 — Testes automatizados básicos da API

Adicionada uma suíte com pytest e TestClient para verificar health check, filtros/paginação, qualidade dos dados, exportação CSV, detalhes/404 e resposta genérica de erros. Os casos usam somente três projetos sintéticos em um SQLite temporário configurado antes da importação da aplicação; o `proppi.db` local não é usado pelos testes. Resultado: 6 testes passaram. Permaneceu um aviso de depreciação da API `declarative_base()` já usada em `database.py`; não foi alterada nesta etapa. Os testes de navegador e a execução contínua no GitHub Actions não fazem parte deste primeiro conjunto.

### 2026-12-17 — Banco local separado do código versionado

O Compose passou a montar o arquivo `proppi.db` da raiz do projeto em `/data/proppi.db`, em vez de usar um volume nomeado. Isso permite que outro computador obtenha o código pelo GitHub e receba o banco separadamente, sem incluir os dados no repositório. O bind mount usa `create_host_path: false`, então a inicialização falha claramente se o arquivo estiver ausente, em vez de criar um diretório ou aparentar sucesso com uma base vazia.

Antes da troca, verifiquei somente integridade e agregados: o arquivo local e o banco do volume Docker tinham integridade SQLite `ok`, 1.308 projetos e fingerprints idênticos dos registros. Portanto, a configuração pôde mudar sem substituir a base corrente. O antigo volume `proppi_data` foi deixado intacto e não é mais usado pelo Compose. `.gitignore` agora cobre também os arquivos auxiliares `-wal`, `-shm` e `-journal`. No outro computador, copie o `.db` para a raiz e então inicie com `docker compose up --build -d`; não o transfira pelo GitHub.
