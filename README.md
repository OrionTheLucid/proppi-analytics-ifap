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
