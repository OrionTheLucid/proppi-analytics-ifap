// ===== Camada de acesso à API (único lugar com fetch) =====

async function requisitar(caminho, params = {}) {
    const url = new URL(API_URL + caminho);
    Object.entries(params).forEach(([chave, valor]) => {
        if (valor !== undefined && valor !== null && String(valor).trim() !== '') {
            url.searchParams.set(chave, valor);
        }
    });
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status} em ${caminho}`);
    return res.json();
}

// filtros: { titulo, campus, situacao, edital, ano, area, grupo_pesquisa, coordenador }
// Mantém o limite posicional usado pelo autocomplete; a tabela pode enviar paginação em opcoes.
function buscarProjetos(filtros = {}, limite = 50, opcoes = {}) {
    const parametros = { ...filtros, ...opcoes };
    if (limite !== null && limite !== undefined) parametros.limite = limite;
    return requisitar('/api/projetos', parametros);
}

async function exportarProjetosCSV(filtros = {}, ordenacao = {}) {
    const url = new URL(API_URL + '/api/projetos/exportar');
    Object.entries({ ...filtros, ...ordenacao }).forEach(([chave, valor]) => {
        if (valor !== undefined && valor !== null && String(valor).trim() !== '') {
            url.searchParams.set(chave, valor);
        }
    });

    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status} ao exportar projetos`);
    return res.blob();
}

function buscarIndicadores(params = {}) {
    return requisitar('/api/projetos/indicadores', params);
}

function buscarQualidadeDados() {
    return requisitar('/api/projetos/qualidade');
}

function buscarComparacaoProjetos(dimensao, valorA, valorB) {
    return requisitar('/api/projetos/comparar', {
        dimensao,
        valor_a: valorA,
        valor_b: valorB
    });
}

function buscarProjeto(id) {
    return requisitar(`/api/projetos/${encodeURIComponent(id)}`);
}
