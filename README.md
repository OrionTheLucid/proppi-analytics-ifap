# proppi-analytics-ifap
Criação de sistema WEB para monitoramento de dados em dashboards.

## Banco de dados local

O código não inclui nem envia o banco SQLite ao GitHub. O Compose espera encontrar `proppi.db` na raiz do repositório e o monta em `/data/proppi.db` no container da API. O `.gitignore` exclui o banco e seus arquivos auxiliares do SQLite; não use `git add -f` para adicioná-los.

Para executar em outro computador:

1. Obtenha o código pelo GitHub.
2. Copie o arquivo `proppi.db` separadamente para a raiz do repositório, ao lado deste README. Transfira-o por um meio apropriado para os dados contidos nele. Se desejar verificar a cópia, compare `Get-FileHash .\proppi.db -Algorithm SHA256` nos dois computadores.
3. Na raiz do projeto, execute `docker compose up --build -d`.
4. Verifique `docker compose ps` e abra `http://127.0.0.1:8080`. Confirme que o total de projetos esperado aparece no painel.

O Compose falha se `proppi.db` não existir; assim, a API não cria silenciosamente um banco vazio por engano. A configuração atual usa diretamente o arquivo local, que também é o padrão de `database.py` e do importador quando executados no host. Antes de substituir o arquivo de um ambiente já em execução, pare os serviços para evitar trocar um banco que está aberto. O arquivo não deve ser enviado ao GitHub.

## Listagem de projetos

O endpoint `GET /api/projetos` aceita os filtros existentes e os parâmetros:

| Parâmetro | Padrão | Descrição |
|---|---:|---|
| `pagina` | `1` | Página solicitada; deve ser maior ou igual a 1. |
| `por_pagina` | `100` | Registros por página; aceita valores de 1 a 100. |
| `ordenar_por` | `id` | Campo: `id`, `titulo`, `campus`, `edital` ou `situacao_atual`. |
| `direcao` | `asc` | Direção: `asc` ou `desc`. |

O parâmetro legado `limite` continua aceito e, quando informado, define o tamanho da página. A resposta inclui `total_registros` após aplicar os filtros, `pagina`, `por_pagina`, `total_paginas` e `resultados`. Para uma busca sem correspondências, `total_paginas` é `0`.

Na interface, a tabela oferece tamanhos de página de 25, 50 ou 100 registros. A ordenação pode ser alterada pelos cabeçalhos de título, campus, edital e situação.

## Exportação CSV

O endpoint `GET /api/projetos/exportar` aceita os filtros da listagem e os parâmetros `ordenar_por` e `direcao`. Exporta todos os registros correspondentes, sem aplicar a paginação da tabela, em CSV UTF-8 com BOM e separador `;`. O arquivo inclui título, campus, edital, ano, situação, área, grupo de pesquisa e período de execução; coordenador e resumo são omitidos.

## Atualização e qualidade dos dados

O endpoint `GET /api/projetos/qualidade` informa a última importação bem-sucedida, a quantidade importada, o total atual e uma contagem informativa de campos sem preenchimento. São contabilizados valores nulos, vazios ou `-` nos campos textuais e valores nulos ou `0` no ano do edital. Essas contagens não classificam automaticamente os registros como inválidos.

O importador atualiza a data e a quantidade somente junto com a substituição bem-sucedida dos projetos. Planilhas vazias ou com menos de 11 colunas são rejeitadas antes da alteração da base. Para bases carregadas antes do registro desses metadados, a data e a quantidade da importação anterior não podem ser inferidas; a interface informa essa indisponibilidade e apresenta separadamente o total atual de projetos. Ambos os metadados serão registrados na próxima importação bem-sucedida.

## Testes automatizados

Instale as dependências de desenvolvimento e execute a suíte:

```powershell
# Com o ambiente virtual do projeto ativado
python -m pip install -r requirements-dev.txt
python -m pytest -q
```

Os testes da API usam uma base SQLite temporária com dados sintéticos; não leem nem modificam `proppi.db`. As dependências de teste ficam em `requirements-dev.txt` e não são instaladas na imagem de produção.

## Comparação de anos e campi

O painel preenche as opções com os anos e campi disponíveis nos indicadores e permite comparar dois deles. Exibe os totais, a variação geral de A para B e, por situação, as quantidades, a participação percentual no total de cada opção e a variação B − A. Valores positivos indicam aumento de A para B; valores negativos indicam redução. O endpoint `GET /api/projetos/comparar` aceita `dimensao` (`ano` ou `campus`), `valor_a` e `valor_b`; não retorna dados individuais dos projetos.
