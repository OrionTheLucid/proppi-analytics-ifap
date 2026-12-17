# Relatório de validação funcional — Sistema PROPPI

- **Data:** 17/12/2026
- **Ambiente:** Docker Compose local, acessado por `http://127.0.0.1:8080`
- **Revisão do código:** `432244f` (`fix(api): remove CORS permissivo`)
- **Base observada:** 1.308 projetos no SQLite persistente do Compose

## 1. Resumo executivo

Os principais fluxos disponíveis foram exercitados com os dados atualmente carregados. A API, a interface, os filtros, os gráficos, a comparação, os detalhes dos projetos, o CSV e o mapa funcionaram nos cenários verificados. A página carregou sem erros JavaScript, falhas de requisição ou chamadas a domínios externos. A contagem permaneceu em 1.308 após reiniciar o serviço da API.

**Resultado geral:** aprovação funcional para o protótipo local, com ressalvas importantes para operação e produção. A validação não certifica integração com o SUAP, segurança de produção, capacidade sob carga ou qualidade semântica dos dados.

## 2. Escopo e método

- Foram feitas requisições HTTP de leitura à API e ao Nginx, interações com a interface no navegador e inspeções agregadas da base.
- Foram executadas 35 verificações automatizadas de resposta da API, além de verificações adicionais de interface, CSV, assets, dados e persistência.
- A base foi examinada em páginas de até 100 registros. Não foram incluídos dados de projetos, títulos ou nomes de pessoas neste relatório.
- Nenhum registro foi criado, alterado ou removido. Para o teste de persistência, somente o container da API foi reiniciado; o volume SQLite não foi apagado nem recriado.
- A rotina de importação de planilha não foi executada: ela substitui os projetos existentes e exigiria um ambiente isolado para teste seguro.

## 3. Ambiente observado

| Componente | Resultado |
|---|---|
| Serviço `api` | Ativo e `healthy`; responde na porta 8000 da rede Docker, sem porta publicada diretamente no host. |
| Serviço `web` | Ativo; publica `127.0.0.1:8080` no host. |
| Nginx | Serviu a página, os arquivos estáticos e encaminhou API, health check e documentação. |
| SQLite | 1.308 projetos observados no volume `proppi_data`. |
| Persistência | Após reiniciar `api`, `/health` voltou a responder HTTP 200 e a contagem permaneceu em 1.308. |

## 4. Testes e resultados

### 4.1 Inicialização, proxy e assets

- Página principal, `/health`, `/docs` e rotas de indicadores responderam HTTP 200.
- CSS compilado, CSS personalizado, Chart.js, plugin de rótulos, ícones de lua e sol e SVG da logo responderam HTTP 200.
- O health check fez uma consulta ao banco e a API permaneceu saudável após o reinício.
- A porta da API não está publicada no host; no Compose local, a única porta publicada é a do Nginx, vinculada a `127.0.0.1`.
- Requisições de navegador observadas permaneceram na mesma origem. Não foram detectadas requisições a CDNs ou outros domínios.
- Requisições com cabeçalho `Origin` externo não receberam `Access-Control-Allow-Origin`, enquanto as chamadas same-origin continuaram funcionando.

### 4.2 Listagem, filtros e paginação

- A listagem apresentou 1.308 registros, 25 por página por padrão e 53 páginas.
- Foram testados os oito filtros da API: título, campus, situação, edital, ano, área, grupo de pesquisa e coordenador. Cada filtro encontrou registros quando aplicado a um valor presente na base.
- Um filtro sem correspondências retornou zero registros sem erro.
- A combinação de campus e situação foi usada na exportação e o total exportado coincidiu com o total filtrado.
- A paginação apresentou páginas adjacentes sem IDs repetidos. O tamanho de página de 25 e de 50 foi exercitado na interface.
- Ordenação por título, campus, edital e situação respondeu corretamente na API; na interface, foi verificada a alternância ascendente/descendente por título.
- Valores inválidos foram rejeitados: tamanho de página acima do limite, direção de ordenação e coluna inexistente retornaram HTTP 422.
- A interface exibiu corretamente o estado vazio (“Nenhum projeto encontrado”, página 0 de 0 e exportação desabilitada) e voltou à listagem completa após limpar os filtros.
- A busca por título e sugestões dinâmicas de edital, área, grupo e coordenador exibiram opções. As listas fixas apresentaram as sete opções de campus e nove situações.
- Os parâmetros legados `situacao_atual` e `limite` foram exercitados com valores existentes.

### 4.3 Indicadores, gráficos, mapa e comparação

- Indicadores agregados totalizaram 1.308 projetos. As distribuições por campus, situação e ano reconciliaram com o total geral.
- A interface exibiu os quatro KPIs com valores compatíveis com os agregados da API.
- Os dois gráficos foram instanciados; os totais do gráfico de situação e do gráfico anual somaram 1.308.
- Os sete campi foram associados aos marcadores do mapa. A soma exibida no mapa reconciliou com os 1.308 registros, sem avisos de campus não mapeado.
- Selecionar e desmarcar um campus no mapa aplicou e removeu o filtro; a contagem mostrada coincidiu com a resposta filtrada da API.
- Comparações por ano e por campus retornaram duas opções e foram exibidas na interface. Selecionar o mesmo valor nos dois lados foi impedido com mensagem de validação.

### 4.4 Detalhes, resumos e qualidade dos dados

- Abrir um projeto pela tabela exibiu o modal de detalhes; o modal também pôde ser fechado.
- O resumo testado não continha `_x000D_` nem retorno de carro e foi apresentado com quebras de linha (`white-space: pre-line`).
- Uma leitura paginada dos 1.308 projetos encontrou IDs únicos e nenhum resumo com `_x000D_` ou `\r`.
- O painel de qualidade apresentou os dez campos avaliados.
- A API de qualidade reportou 847 projetos sem grupo de pesquisa preenchido (aproximadamente 64,8% da base); os demais campos apareceram sem valores ausentes nesta medição.
- A base atual contém 1.308 projetos, mas não possui uma linha de metadados de importação; a data e a quantidade da carga histórica não estão disponíveis.

### 4.5 Exportação CSV

- A exportação completa respondeu HTTP 200, gerou 1.308 linhas de dados mais o cabeçalho, com oito colunas e BOM UTF-8.
- A exportação com campus e situação filtrados gerou 68 linhas, número igual ao total da consulta com os mesmos filtros.
- A interface iniciou o download e atualizou o estado para “Download do CSV iniciado”.
- O helper de proteção contra fórmulas CSV foi testado com valores iniciados por `=`, `+` e `@`; o marcador `-` e texto comum permaneceram inalterados.

### 4.6 Interface, tema e responsividade

- Tema claro/escuro alternou e retornou ao estado original.
- Em largura estreita de navegador, a página não apresentou overflow horizontal global; a tabela mantém seu próprio contêiner rolável.
- O carregamento completo não produziu erros JavaScript, falhas de requisição ou avisos do mapa.
- Não foram encontrados marcadores de `Traceback`, `ERROR` ou `CRITICAL` nos logs recentes da API durante a janela observada. Os HTTP 404/422 usados nos testes eram respostas esperadas de validação.

## 5. Falhas encontradas e riscos

### 5.1 Metadados históricos de importação indisponíveis

**Observado:** a consulta ao banco encontrou 1.308 projetos e nenhuma linha em `metadados_importacao`. Assim, `ultima_atualizacao` e `registros_importados` são retornados como nulos. Não há evidência no banco que permita recuperar a data ou o número da importação histórica sem adivinhá-los.

**Ajuste realizado:** a interface agora distingue os metadados históricos não registrados do total atual da base e não afirma que ainda não houve uma importação. A data e a quantidade permanecerão indisponíveis até que uma importação bem-sucedida as registre; o total atual continua sendo exibido separadamente. Nenhum dado foi alterado para preencher esses campos.

### 5.2 Projetos sem grupo de pesquisa (característica aceita nesta fase)

**Observado:** 847 de 1.308 registros não têm grupo de pesquisa preenchido. O código contabiliza nulos, valores vazios e `-` como ausentes.

**Contexto e decisão de escopo (2026-12-17):** a base vem de um CSV exportado do SUAP sem tratamento ou filtragem prévia; esses projetos não possuem grupo definido na fonte. Conforme decisão do responsável, isso será mantido como está e não será corrigido nem tratado como bloqueador nesta etapa.

**Atenção futura:** antes de usar esses dados como informação institucional consolidada, confirmar a regra de negócio com a PROPPI. Não preencher grupos por inferência.

### 5.3 Sem autenticação ou autorização na API (fora do escopo atual)

**Observado no código:** as rotas da API são de leitura e não há autenticação/autorização. A remoção do CORS impede que páginas de outras origens leiam respostas pelo navegador, mas não impede chamadas diretas à API.

**Risco:** o Compose atual limita o acesso ao host local, mas uma futura publicação do Nginx na rede do IFAP permitiria consultar projetos e dados de coordenadores a qualquer cliente capaz de alcançar o serviço.

**Contexto e decisão de escopo (2026-12-17):** a versão 1 será um visor em ambiente de testes, sem usuários ou restrições de entrada; autenticação e autorização ficam para uma etapa futura. Essa decisão não torna seguro expor o serviço fora do ambiente de testes: antes de uma implantação institucional ou exposição em rede, reavaliar acesso e classificação dos dados com a TI do IFAP.

### 5.4 Detalhes internos em respostas de erro (corrigido)

**Observado no código:** o handler genérico retornava `str(exc)` ao cliente em HTTP 500 ([main.py](./main.py#L38)). A validação funcional não provocou um erro 500; o risco foi identificado por inspeção do handler.

**Ajuste realizado:** o handler agora registra a exceção nos logs do servidor e responde ao cliente com uma mensagem genérica (`Erro interno do servidor.`), sem incluir a mensagem original. A alteração evita expor nomes de tabelas, caminhos e outros detalhes da exceção pela API.

**Limite:** não foi provocado um erro 500 real durante a validação integrada; a resposta genérica foi verificada diretamente no handler e a aplicação foi reconstruída. Os logs do servidor ainda devem ser tratados como internos, pois o traceback pode conter dados técnicos sensíveis.

### 5.5 Documentação OpenAPI servida pelo proxy

**Observado:** `/docs`, `/redoc` e o OpenAPI são encaminhados pelo Nginx ([nginx/default.conf](./nginx/default.conf)).

**Risco:** em um ambiente de produção, esses endpoints tornam a superfície e os parâmetros da API mais fáceis de enumerar. A publicação local, limitada ao loopback, não equivale a uma exposição pública.

**Recomendação:** avaliar desabilitar ou restringir a documentação no perfil de produção.

### 5.6 Transporte e configuração de produção ainda não definidos

**Observado:** o Compose local usa HTTP e publica somente em `127.0.0.1:8080`. Não há configuração de TLS, domínio ou terminação HTTPS.

**Risco:** reutilizar essa configuração sem adaptação em uma rede institucional não oferece, por si só, transporte criptografado nem políticas de acesso de produção.

**Recomendação:** definir TLS, domínio, exposição de portas, cabeçalhos de segurança e limites de proxy com a TI do IFAP antes da implantação.

### 5.7 Importação substitui o conjunto atual de projetos

**Observado no código:** `importar_dados.py` exclui os projetos existentes antes de adicionar os dados da planilha, dentro de uma transação ([importar_dados.py](./importar_dados.py#L20), [importar_dados.py](./importar_dados.py#L60)). A transação ajuda a preservar a base quando ocorre uma exceção, mas uma planilha válida porém incompleta pode substituir todos os dados por um conjunto menor.

**Recomendação:** testar importações em uma cópia temporária, validar quantidade e colunas antes da troca, gerar backup recuperável e pedir confirmação explícita antes da substituição.

### 5.8 Persistência não é backup

**Observado na configuração da validação original:** o banco persistia no volume Docker `proppi_data`; não foi identificado um processo automatizado de backup e restauração. A configuração foi alterada posteriormente para montar o arquivo local diretamente; essa mudança não cria, por si só, um backup.

**Risco:** falha do host, perda ou corrupção do arquivo podem eliminar a única cópia operacional.

**Recomendação:** criar política de backup com retenção, cópia fora do host e teste periódico de restauração.

### 5.9 Reprodutibilidade das imagens e testes automatizados

**Observado:** os Dockerfiles usam tags mutáveis (`python:3.14-slim`, `node:24-alpine`, `nginx:stable-alpine`) e não foi executada uma suíte automatizada de regressão do projeto nesta validação.

**Risco:** reconstruções futuras podem obter versões de imagem diferentes; regressões em filtros, cálculos ou integração podem passar despercebidas.

**Recomendação:** estabelecer atualização deliberada de imagens (idealmente com digest/versionamento controlado) e automatizar testes de API e interface no processo de build/CI.

### 5.10 Escalabilidade do CSV e ausência de teste de carga

**Observado:** o endpoint exporta todos os resultados filtrados em uma única resposta, sem limite de quantidade. Funcionou com os 1.308 registros atuais.

**Risco:** o consumo de memória e o tempo de resposta podem crescer com o volume futuro. Nenhum teste de carga ou medição de latência foi realizado.

**Recomendação:** medir com cargas representativas antes de definir limites, exportação em fluxo ou processamento assíncrono.

## 6. Melhorias sugeridas para funcionalidades existentes

1. **Qualidade dos dados:** mostrar a ausência de metadados como “desconhecida/não registrada” de forma distinta de “nunca importada”; definir a regra de preenchimento para grupo de pesquisa.
2. **Filtros:** indicar claramente quais filtros aplicam enquanto se digita e quais requerem “Aplicar filtros”; permitir remover filtros ativos individualmente e exibir uma contagem de resultados.
3. **Comparação:** preservar os valores selecionados ao alternar dimensão quando possível; oferecer estados de carregamento/erro mais explícitos e validar totais com indicadores.
4. **CSV:** mostrar quantidade exportada e filtros utilizados; avaliar seleção de colunas e exportação em fluxo para bases maiores.
5. **Modal e acessibilidade:** adicionar semântica de diálogo, foco inicial, retorno do foco ao fechar, fechamento por `Escape` e gestão de foco para teclado/leitores de tela.
6. **Mapa:** manter o total mapeado reconciliado com o total geral e tornar visíveis registros de campus não reconhecido, em vez de depender somente do console.
7. **Observabilidade:** usar logging estruturado, correlação por requisição e mensagens de erro operacionais sem expor exceções internas.

## 7. Funcionalidades futuras possíveis

- Integração somente leitura com SUAP, com sincronização incremental, validação de esquema e histórico da última sincronização bem-sucedida.
- Autenticação institucional e perfis de acesso, integrados à solução aprovada pelo IFAP.
- Histórico de alterações/importações e trilha de auditoria.
- Backups automatizados e procedimento documentado de recuperação.
- Exportações configuráveis e relatórios agendados, se houver demanda da PROPPI.
- Migração do SQLite para PostgreSQL se os requisitos de concorrência, operação e suporte institucional justificarem.
- Experimentos de rede para o TCC: latência, throughput, taxa de erros e consumo de CPU/memória, sob carga definida e repetível, comparando cenários com e sem proxy quando aplicável.

## 8. Limitações desta validação

- Não houve integração com SUAP nem ambiente institucional de produção.
- Não foram testados autenticação, autorização, TLS, exposição em rede externa, falhas de host, corrupção do banco ou recuperação a partir de backup.
- Não foi feito teste de carga, teste de penetração ou auditoria formal de segurança.
- A importação da planilha não foi executada porque substituiria a base atual; deve ser validada em cópia isolada.
- Os resultados funcionais descrevem o conjunto de dados e a configuração local observados nesta data, não uma garantia de operação em produção.

## 9. Conclusão

O protótipo está funcional no fluxo local containerizado: os serviços iniciam, o Nginx encaminha as rotas previstas, a interface consome a API same-origin e os principais fluxos de consulta e exportação passam nos testes. A persistência do volume foi confirmada por reinício da API.

Antes de qualquer uso institucional, os bloqueadores prioritários são definir autenticação/autorização e TLS com a TI do IFAP, reduzir a exposição de detalhes internos de erro, estabelecer backup/restauração e validar a qualidade/proveniência dos dados. Para o TCC, a próxima etapa recomendada é automatizar esta bateria funcional e depois planejar medições de desempenho reproduzíveis.

## Atualização posterior à validação — 2026-12-17

A validação acima foi executada quando o Compose usava o volume nomeado `proppi_data`. Depois dela, a configuração foi ajustada para montar `proppi.db` da raiz do repositório diretamente no container da API, permitindo transferir o banco separadamente do código. Antes da alteração, o banco da raiz e o do volume tinham integridade SQLite `ok`, 1.308 projetos e fingerprints idênticos dos registros; o volume antigo foi mantido intacto.

Após a mudança, confirmei que o Compose resolve o bind mount para o arquivo existente, a API inicia saudável, o endpoint de qualidade continua retornando 1.308 projetos e a interface exibe esse total. `proppi.db` e os arquivos auxiliares SQLite estão ignorados pelo Git. O procedimento para outro computador está no README; a execução em uma segunda máquina ainda não foi testada. Esta alteração não implementa backup nem importação/reversão de CSV.

### Testes automatizados básicos da API — 2026-12-17

Foi adicionada uma suíte pytest com seis casos: health check, filtros e paginação, metadados/contagem de qualidade, CSV com BOM e filtros, projeto inexistente (404) e proteção da mensagem de erro 500. A suíte cria uma base SQLite temporária com três projetos sintéticos antes de importar a aplicação. Resultado local: **6 passed**. O fingerprint e a contagem do `proppi.db` real permaneceram inalterados (1.308 projetos). A execução exibiu um aviso preexistente de depreciação de `declarative_base()` em `database.py`; testes de navegador e CI ainda não foram adicionados.
