# proppi-analytics-ifap
Criação de sistema WEB para monitoramento de dados em dashboards.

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

O importador atualiza a data e a quantidade somente junto com a substituição bem-sucedida dos projetos. Planilhas vazias ou com menos de 11 colunas são rejeitadas antes da alteração da base. A data das bases importadas antes desse recurso não pode ser inferida e aparecerá como não registrada até a próxima importação bem-sucedida.

## Comparação de anos e campi

O painel preenche as opções com os anos e campi disponíveis nos indicadores e permite comparar dois deles. Exibe os totais, a variação geral de A para B e, por situação, as quantidades, a participação percentual no total de cada opção e a variação B − A. Valores positivos indicam aumento de A para B; valores negativos indicam redução. O endpoint `GET /api/projetos/comparar` aceita `dimensao` (`ano` ou `campus`), `valor_a` e `valor_b`; não retorna dados individuais dos projetos.
