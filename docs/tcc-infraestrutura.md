# Registro de implementação da infraestrutura do TCC

Este documento registra decisões, alterações e evidências da containerização e do proxy reverso do Sistema PROPPI. O objetivo é preservar o histórico técnico que poderá subsidiar a metodologia e a redação do TCC. Atualizar este registro a cada etapa concluída; distinguir decisões provisórias de configurações aprovadas para produção pelo IFAP.

## Objetivo

Preparar uma implantação reproduzível da aplicação com containers e Nginx como proxy reverso, validá-la em ambiente local/de laboratório e registrar os resultados. A infraestrutura de produção deverá ser alinhada posteriormente com a TI do IFAP.

## Levantamento inicial

- Backend: FastAPI, executado com Uvicorn; dependências Python estão fixadas em `requirements.txt`.
- Frontend: HTML, CSS e JavaScript estáticos; `js/config.js` define a API como `http://127.0.0.1:8000`.
- Banco atual: SQLite. `database.py` usa `sqlite:///./proppi.db`, relativo ao diretório de execução.
- O arquivo `proppi.db` é ignorado pelo Git (`*.db`) e não está versionado.
- `requirements.txt` foi normalizado de UTF-16 LE para UTF-8 sem BOM antes de usá-lo no build da imagem.
- A configuração CORS do FastAPI permite qualquer origem; rever sua necessidade após colocar frontend e API sob a mesma origem pelo proxy.
- Ainda é necessário verificar e documentar um endpoint de saúde apropriado para os health checks dos containers.

## Decisões registradas

| Data | Decisão | Situação |
|---|---|---|
| 2026-12-16 | Usar Nginx como proxy reverso no protótipo local do TCC. | Escolhido; validar a configuração no ambiente de desenvolvimento. |
| 2026-12-16 | Tratar as configurações locais como protótipo, não como aprovação para produção no IFAP. | Aguardando requisitos da TI para a implantação institucional. |
| 2026-12-16 | Manter `requirements.txt` em UTF-8 sem BOM para compatibilidade com ferramentas de build. | Aplicado; conteúdo e versões das dependências preservados. |

## Arquitetura inicial a validar

- Docker Compose orquestra o frontend/proxy Nginx e o serviço FastAPI.
- Nginx serve os arquivos estáticos e encaminha as rotas `/api/` para o serviço FastAPI.
- O serviço FastAPI fica acessível ao Nginx pela rede interna do Compose; somente o Nginx publica uma porta no host.
- O arquivo SQLite fica fora da imagem e é mantido em armazenamento persistente montado no serviço da aplicação.
- O caminho do banco e o endereço-base da API devem ser configuráveis para evitar dependência de caminhos ou endereços de localhost.
- Não incluir dados institucionais ou sensíveis na imagem. Usar dados sintéticos ou autorizados para os testes do TCC.

Esta arquitetura é uma proposta para o protótipo; rever persistência, banco de dados, TLS, domínio, exposição de serviços e plataforma de execução com a TI do IFAP antes de qualquer implantação real.

## Etapas e evidências

| Etapa | Alterações / decisões | Validação e resultado |
|---|---|---|
| Levantamento inicial | Identificados FastAPI/Uvicorn, frontend estático, SQLite relativo, API URL local hard-coded e codificação UTF-16 das dependências. Escolhido Nginx para o protótipo. | Worktree limpo no início; commit-base `c6c65a9`. |
| Normalização das dependências | Convertido `requirements.txt` de UTF-16 LE para UTF-8 sem BOM; nenhuma dependência ou versão foi alterada. | Conteúdo comparado antes/depois; `python -m pip install --dry-run --no-deps --no-index -r requirements.txt` leu as 21 dependências com sucesso. |
| Container da aplicação | Pendente | Pendente |
| Proxy reverso e Compose | Pendente | Pendente |
| Persistência e reinício dos serviços | Pendente | Pendente |
| Testes funcionais via proxy e isolamento da API | Pendente | Pendente |
| Medições experimentais para o TCC | Pendente; definir condições, métricas e repetibilidade antes de coletar resultados. | Pendente |

## Critérios mínimos de validação

- A aplicação e o frontend iniciam com o comando documentado, sem depender do ambiente virtual do host.
- A interface carrega e suas chamadas à API passam pelo Nginx.
- As rotas da API e a documentação necessária respondem através do proxy.
- A API não tem porta publicada diretamente no host no perfil de implantação local.
- Dados de teste continuam presentes após recriação/reinício dos containers, conforme a estratégia de persistência escolhida.
- Erros de inicialização e operação podem ser diagnosticados nos logs dos serviços.
- O procedimento de build, inicialização, verificação e encerramento é reproduzível em uma máquina limpa com Docker.
- Para o experimento do TCC, registrar hardware/software, configuração da rede, carga de teste, métricas, repetições e resultados, separando medições de acesso direto e via proxy quando isso fizer parte da pergunta de pesquisa.

## Histórico de alterações

Adicionar entradas datadas após cada etapa, incluindo arquivos modificados, motivo das escolhas, comandos executados, resultados observados e limitações. Não registrar credenciais, tokens ou dados pessoais.
