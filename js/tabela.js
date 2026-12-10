// ===== Tabela de projetos e modal de detalhes =====

// Mesma paleta da rosca (graficos.js): [cor escura, cor clara]
const CORES_SITUACAO = {
    'em execucao': ['#2563eb', '#60a5fa'], 'concluido': ['#059669', '#34d399'],
    'em edicao': ['#d97706', '#fbbf24'],   'enviado': ['#4f46e5', '#818cf8'],
    'nao enviado': ['#7c3aed', '#a78bfa'], 'nao aceito': ['#ea580c', '#fb923c'],
    'nao selecionado': ['#e11d48', '#fb7185'], 'cancelado': ['#475569', '#94a3b8'],
    'inativado': ['#334155', '#64748b']
};

function badgeSituacao(situacao) {
    const [escura, clara] = CORES_SITUACAO[normalizarTexto(situacao)] || ['#0891b2', '#06b6d4'];
    return `<span class="badge-situacao" style="--bc:${escura};--bc-claro:${clara}">${escaparHtml(situacao || '-')}</span>`;
}

// parâmetro da API -> id do campo na tela
const CAMPOS_FILTRO = {
    titulo: 'input-busca-titulo',
    campus: 'filtro-campus',
    situacao: 'filtro-situacao',
    edital: 'filtro-edital',
    ano: 'filtro-ano',
    area: 'filtro-area',
    grupo_pesquisa: 'filtro-grupo',
    coordenador: 'filtro-coordenador'
};

let sequenciaTabela = 0;
let paginaAtual = 1;
let tamanhoPagina = 25;
let colunaOrdenacao = 'id';
let direcaoOrdenacao = 'asc';
let filtrosTabela = null;
let totalPaginas = 0;
let totalRegistrosTabela = 0;

const TAMANHOS_PAGINA = [25, 50, 100];
const COLUNAS_ORDENACAO = ['id', 'titulo', 'campus', 'edital', 'situacao_atual'];

function lerFiltros() {
    const filtros = {};
    Object.entries(CAMPOS_FILTRO).forEach(([parametro, id]) => {
        filtros[parametro] = document.getElementById(id)?.value || '';
    });
    return filtros;
}

function atualizarControlesPaginacao(totalRegistros) {
    const paginaTexto = document.getElementById('pagina-atual');
    const paginaAnterior = document.getElementById('pagina-anterior');
    const paginaProxima = document.getElementById('pagina-proxima');
    const seletorTamanho = document.getElementById('tamanho-pagina');
    const botaoExportar = document.getElementById('btn-exportar-projetos');
    const semResultados = totalRegistros === 0;

    if (paginaTexto) {
        paginaTexto.innerText = semResultados
            ? 'Página 0 de 0'
            : `Página ${paginaAtual} de ${totalPaginas}`;
    }
    if (paginaAnterior) paginaAnterior.disabled = semResultados || paginaAtual <= 1;
    if (paginaProxima) paginaProxima.disabled = semResultados || paginaAtual >= totalPaginas;
    if (seletorTamanho) seletorTamanho.value = String(tamanhoPagina);
    if (botaoExportar) botaoExportar.disabled = semResultados;
}

function atualizarIndicadoresOrdenacao() {
    document.querySelectorAll('[data-ordenar]').forEach(cabecalho => {
        const coluna = cabecalho.dataset.ordenar;
        const ativo = coluna === colunaOrdenacao;
        const indicador = cabecalho.querySelector('[data-indicador-ordenacao]');
        cabecalho.setAttribute(
            'aria-sort',
            ativo ? (direcaoOrdenacao === 'asc' ? 'ascending' : 'descending') : 'none'
        );
        if (indicador) {
            indicador.innerText = ativo
                ? (direcaoOrdenacao === 'asc' ? '▲' : '▼')
                : '↕';
        }
    });
}

async function carregarProjetos() {
    const tabela = document.getElementById('tabela-projetos');
    if (!tabela) return;

    const minha = ++sequenciaTabela;
    const contador = document.getElementById('contador-exibicao');
    const filtros = lerFiltros();
    const filtrosAtuais = JSON.stringify(filtros);
    if (filtrosAtuais !== filtrosTabela) {
        paginaAtual = 1;
        filtrosTabela = filtrosAtuais;
    }

    try {
        tabela.classList.add('opacity-40', 'pointer-events-none', 'transition-opacity');
        const data = await buscarProjetos(filtros, null, {
            pagina: paginaAtual,
            por_pagina: tamanhoPagina,
            ordenar_por: colunaOrdenacao,
            direcao: direcaoOrdenacao
        });
        if (minha !== sequenciaTabela) return; // chegou uma busca mais nova: descarta esta

        totalRegistrosTabela = data.total_registros || 0;
        totalPaginas = data.total_paginas || 0;
        if (totalPaginas > 0 && paginaAtual > totalPaginas) {
            paginaAtual = totalPaginas;
            return carregarProjetos();
        }

        tabela.innerHTML = "";
        if (!data.resultados || data.resultados.length === 0) {
            tabela.innerHTML = `<tr><td colspan="4" class="py-6 text-center text-slate-500">Nenhum projeto encontrado.</td></tr>`;
            if (contador) contador.innerText = `0 de ${totalRegistrosTabela} registros`;
            atualizarControlesPaginacao(totalRegistrosTabela);
            atualizarIndicadoresOrdenacao();
            return;
        }

        const primeiroRegistro = ((paginaAtual - 1) * tamanhoPagina) + 1;
        const ultimoRegistro = Math.min(paginaAtual * tamanhoPagina, totalRegistrosTabela);
        if (contador) {
            contador.innerText = `Mostrando ${primeiroRegistro}-${ultimoRegistro} de ${totalRegistrosTabela} registros`;
        }
        atualizarControlesPaginacao(totalRegistrosTabela);
        atualizarIndicadoresOrdenacao();

        data.resultados.forEach(p => {
            const linha = document.createElement('tr');
            linha.className = "hover:bg-emerald-50/50 dark:hover:bg-slate-800/50 transition cursor-pointer";
            linha.onclick = () => abrirDetalhes(p.id);

            const editalTexto = p.edital ? `${p.edital} (${p.ano_edital || '-'})` : '-';
            linha.innerHTML = `
                <td class="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">${escaparHtml(p.titulo || '-')}</td>
                <td class="py-3 px-4 text-slate-600 dark:text-slate-300">${escaparHtml(p.campus || '-')}</td>
                <td class="py-3 px-4 text-slate-600 dark:text-slate-300">${escaparHtml(editalTexto)}</td>
                <td class="py-3 px-4">${badgeSituacao(p.situacao_atual)}</td>
            `;
            tabela.appendChild(linha);
        });
    } catch (error) {
        if (minha !== sequenciaTabela) return;
        console.error("Erro ao carregar projetos:", error);
        totalRegistrosTabela = 0;
        atualizarControlesPaginacao(totalRegistrosTabela);
        tabela.innerHTML = `<tr><td colspan="4" class="py-6 text-center text-red-500">Erro ao carregar os dados.</td></tr>`;
    } finally {
        // Só remove o efeito de carregamento se esta ainda for a busca mais recente
        if (minha === sequenciaTabela) tabela.classList.remove('opacity-40', 'pointer-events-none');
    }
}

function irParaPagina(delta) {
    const destino = paginaAtual + delta;
    if (destino < 1 || destino > totalPaginas) return;
    paginaAtual = destino;
    carregarProjetos();
}

function alterarTamanhoPagina(valor) {
    const novoTamanho = Number(valor);
    if (!TAMANHOS_PAGINA.includes(novoTamanho) || novoTamanho === tamanhoPagina) return;
    tamanhoPagina = novoTamanho;
    paginaAtual = 1;
    carregarProjetos();
}

function alterarOrdenacao(coluna) {
    if (!COLUNAS_ORDENACAO.includes(coluna)) return;
    if (coluna === colunaOrdenacao) {
        direcaoOrdenacao = direcaoOrdenacao === 'asc' ? 'desc' : 'asc';
    } else {
        colunaOrdenacao = coluna;
        direcaoOrdenacao = 'asc';
    }
    paginaAtual = 1;
    carregarProjetos();
}

async function exportarProjetosFiltrados() {
    const botao = document.getElementById('btn-exportar-projetos');
    const status = document.getElementById('exportacao-status');
    if (!botao || botao.disabled || totalRegistrosTabela === 0) return;

    botao.disabled = true;
    if (status) status.innerText = 'Preparando o arquivo CSV...';

    try {
        const arquivo = await exportarProjetosCSV(lerFiltros(), {
            ordenar_por: colunaOrdenacao,
            direcao: direcaoOrdenacao
        });
        const url = URL.createObjectURL(arquivo);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'projetos_proppi.csv';
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        if (status) status.innerText = 'Download do CSV iniciado.';
    } catch (error) {
        console.error('Erro ao exportar projetos:', error);
        if (status) status.innerText = 'Não foi possível gerar o arquivo CSV.';
    } finally {
        botao.disabled = totalRegistrosTabela === 0;
    }
}

async function abrirDetalhes(id) {
    try {
        const data = await buscarProjeto(id);
        const p = data.dados;
        const definir = (el, valor) => { document.getElementById(el).innerText = valor || "-"; };
        definir('modal-titulo', p.titulo);
        definir('modal-campus', p.campus);
        definir('modal-situacao', p.situacao_atual);
        definir('modal-coordenador', p.coordenador);
        definir('modal-periodo', p.periodo_execucao);
        definir('modal-edital', p.edital ? `${p.edital} (${p.ano_edital || '-'})` : '');
        definir('modal-area', p.area_conhecimento);
        definir('modal-grupo', p.grupo_pesquisa);
        definir('modal-resumo', p.resumo || "Sem resumo.");
        document.getElementById('modal-detalhes').classList.remove('hidden');
    } catch (error) {
        console.error("Erro ao abrir detalhes do projeto:", error);
    }
}

function fecharModal() {
    document.getElementById('modal-detalhes').classList.add('hidden');
}