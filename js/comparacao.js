// ===== Comparação entre anos ou campi =====

let opcoesComparacao = null;
let sequenciaComparacao = 0;

function iniciarComparacao() {
    const dimensao = document.getElementById('comparacao-dimensao');
    const botao = document.getElementById('btn-comparar-projetos');
    if (!dimensao || !botao) return;

    dimensao.addEventListener('change', preencherValoresComparacao);
    botao.addEventListener('click', executarComparacao);
}

function prepararOpcoesComparacao(indicadores) {
    opcoesComparacao = indicadores;
    preencherValoresComparacao();
}

function obterValoresComparacao(dimensao) {
    if (!opcoesComparacao) return [];

    if (dimensao === 'ano') {
        return Object.entries(opcoesComparacao.distribuicao_por_ano || {})
            .filter(([valor]) => valor !== 'None' && valor !== '')
            .sort(([anoA], [anoB]) => Number(anoB) - Number(anoA))
            .map(([valor, quantidade]) => ({
                valor,
                rotulo: valor === '0' ? 'Ano não informado' : valor,
                quantidade
            }));
    }

    return Object.entries(opcoesComparacao.distribuicao_por_campus || {})
        .filter(([valor]) => valor !== 'None' && valor !== '' && valor !== '-')
        .sort(([campusA, quantidadeA], [campusB, quantidadeB]) =>
            quantidadeB - quantidadeA || campusA.localeCompare(campusB, 'pt-BR')
        )
        .map(([valor, quantidade]) => ({ valor, rotulo: valor, quantidade }));
}

function preencherValoresComparacao() {
    const dimensao = document.getElementById('comparacao-dimensao')?.value || 'ano';
    const seletorA = document.getElementById('comparacao-valor-a');
    const seletorB = document.getElementById('comparacao-valor-b');
    const botao = document.getElementById('btn-comparar-projetos');
    const resultado = document.getElementById('resultado-comparacao');
    const status = document.getElementById('status-comparacao');
    if (!seletorA || !seletorB || !botao) return;

    const valores = obterValoresComparacao(dimensao);
    [seletorA, seletorB].forEach(seletor => {
        seletor.innerHTML = '';
        valores.forEach(item => {
            const opcao = document.createElement('option');
            opcao.value = item.valor;
            opcao.textContent = item.rotulo;
            seletor.appendChild(opcao);
        });
    });

    const disponivel = valores.length >= 2;
    botao.disabled = !disponivel;
    if (!disponivel) {
        resultado?.classList.add('hidden');
        if (status) status.textContent = 'Não há valores suficientes para comparar nesta dimensão.';
        return;
    }

    const valoresIniciais = dimensao === 'ano'
        ? [valores[1], valores[0]]
        : [valores[0], valores[1]];
    seletorA.value = valoresIniciais[0].valor;
    seletorB.value = valoresIniciais[1].valor;
    executarComparacao();
}

function rotuloComparacao(dimensao, valor) {
    if (dimensao === 'ano') return valor === '0' ? 'Ano não informado' : `Ano ${valor}`;
    return `Campus ${valor}`;
}

function criarCelula(texto, classe = '') {
    const celula = document.createElement('td');
    celula.className = `px-4 py-3 ${classe}`.trim();
    celula.textContent = texto;
    return celula;
}

function configurarCabecalhoComparacao(elemento, rotulo) {
    const titulo = document.createElement('span');
    titulo.textContent = rotulo;

    const descricao = document.createElement('span');
    descricao.className = 'mt-0.5 block text-[10px] font-normal normal-case tracking-normal text-slate-400 dark:text-slate-500';
    descricao.textContent = 'projetos · % do total';
    elemento.replaceChildren(titulo, descricao);
}

function criarCelulaDistribuicao(quantidade, total, cor) {
    const percentual = total > 0 ? (quantidade / total) * 100 : 0;
    const valorPercentual = Number(percentual.toFixed(1));
    const celula = document.createElement('td');
    celula.className = 'px-4 py-3 align-middle';

    const valores = document.createElement('div');
    valores.className = 'mb-1 flex items-baseline justify-between gap-3 tabular-nums';

    const quantidadeEl = document.createElement('span');
    quantidadeEl.className = 'font-semibold text-slate-700 dark:text-slate-200';
    quantidadeEl.textContent = quantidade.toLocaleString('pt-BR');

    const percentualEl = document.createElement('span');
    percentualEl.className = 'text-xs text-slate-500 dark:text-slate-400';
    percentualEl.textContent = `${valorPercentual.toLocaleString('pt-BR', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1
    })}%`;
    valores.append(quantidadeEl, percentualEl);

    const trilho = document.createElement('div');
    trilho.className = 'h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700';
    trilho.setAttribute('role', 'progressbar');
    trilho.setAttribute('aria-valuemin', '0');
    trilho.setAttribute('aria-valuemax', '100');
    trilho.setAttribute('aria-valuenow', String(valorPercentual));
    trilho.setAttribute('aria-label', `${valorPercentual.toLocaleString('pt-BR')}% do total`);

    const barra = document.createElement('div');
    barra.className = `h-full rounded-full transition-[width] duration-300 ${cor}`;
    barra.style.width = `${Math.min(percentual, 100)}%`;
    trilho.appendChild(barra);

    celula.append(valores, trilho);
    return celula;
}

function renderizarComparacao(data) {
    const dimensao = data.dimensao;
    const [comparacaoA, comparacaoB] = data.comparacoes;
    const rotuloA = rotuloComparacao(dimensao, comparacaoA.valor);
    const rotuloB = rotuloComparacao(dimensao, comparacaoB.valor);
    const totalA = Number(comparacaoA.total_projetos) || 0;
    const totalB = Number(comparacaoB.total_projetos) || 0;
    const diferencaTotal = totalB - totalA;

    document.getElementById('rotulo-comparacao-a').textContent = rotuloA;
    document.getElementById('rotulo-comparacao-b').textContent = rotuloB;
    document.getElementById('total-comparacao-a').textContent = totalA.toLocaleString('pt-BR');
    document.getElementById('total-comparacao-b').textContent = totalB.toLocaleString('pt-BR');

    const diferencaFormatada = diferencaTotal.toLocaleString('pt-BR');
    document.getElementById('diferenca-total-comparacao').textContent =
        `${diferencaTotal > 0 ? '+' : ''}${diferencaFormatada}`;
    const diferencaEl = document.getElementById('diferenca-total-comparacao');
    diferencaEl.className = `mt-1 text-2xl font-bold tabular-nums ${
        diferencaTotal > 0
            ? 'text-emerald-700 dark:text-emerald-300'
            : diferencaTotal < 0
                ? 'text-rose-700 dark:text-rose-300'
                : 'text-slate-700 dark:text-slate-200'
    }`;

    let resumoDiferenca;
    if (diferencaTotal === 0) {
        resumoDiferenca = 'As opções têm o mesmo total.';
    } else {
        const quantidade = Math.abs(diferencaTotal).toLocaleString('pt-BR');
        const direcao = diferencaTotal > 0 ? 'a mais' : 'a menos';
        const percentual = totalA > 0
            ? ` (${Math.abs((diferencaTotal / totalA) * 100).toLocaleString('pt-BR', {
                maximumFractionDigits: 1
            })}% ${direcao})`
            : '';
        resumoDiferenca = `${rotuloB} tem ${quantidade} projetos ${direcao} que ${rotuloA}${percentual}.`;
    }
    document.getElementById('resumo-diferenca-comparacao').textContent = resumoDiferenca;
    configurarCabecalhoComparacao(document.getElementById('cabecalho-comparacao-a'), rotuloA);
    configurarCabecalhoComparacao(document.getElementById('cabecalho-comparacao-b'), rotuloB);

    const situacoes = [...new Set([
        ...Object.keys(comparacaoA.distribuicao_por_situacao),
        ...Object.keys(comparacaoB.distribuicao_por_situacao)
    ])].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    const corpo = document.getElementById('comparacao-situacoes');
    const linhas = document.createDocumentFragment();

    situacoes.forEach(situacao => {
        const quantidadeA = Number(comparacaoA.distribuicao_por_situacao[situacao] || 0);
        const quantidadeB = Number(comparacaoB.distribuicao_por_situacao[situacao] || 0);
        const diferenca = quantidadeB - quantidadeA;
        const linha = document.createElement('tr');
        linha.className = 'border-b border-slate-100 last:border-b-0 hover:bg-slate-50/80 dark:border-slate-800 dark:hover:bg-slate-800/40';
        const situacaoEl = document.createElement('th');
        situacaoEl.scope = 'row';
        situacaoEl.className = 'px-4 py-3 text-left font-medium text-slate-700 dark:text-slate-200';
        situacaoEl.textContent = situacao;
        linha.appendChild(situacaoEl);
        linha.appendChild(criarCelulaDistribuicao(quantidadeA, totalA, 'bg-emerald-500'));
        linha.appendChild(criarCelulaDistribuicao(quantidadeB, totalB, 'bg-sky-500'));
        linha.appendChild(criarCelula(
            `${diferenca > 0 ? '+' : ''}${diferenca.toLocaleString('pt-BR')}`,
            `px-4 py-3 text-right tabular-nums font-semibold ${
                diferenca > 0
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : diferenca < 0
                        ? 'text-rose-700 dark:text-rose-300'
                        : 'text-slate-500 dark:text-slate-400'
            }`
        ));
        linhas.appendChild(linha);
    });

    if (situacoes.length === 0) {
        const linha = document.createElement('tr');
        const celula = criarCelula('Não há projetos para as opções selecionadas.', 'px-4 py-6 text-center text-slate-500 dark:text-slate-400');
        celula.colSpan = 4;
        linha.appendChild(celula);
        linhas.appendChild(linha);
    }

    corpo.replaceChildren(linhas);
    document.getElementById('resultado-comparacao').classList.remove('hidden');
}

async function executarComparacao() {
    const dimensao = document.getElementById('comparacao-dimensao')?.value;
    const valorA = document.getElementById('comparacao-valor-a')?.value;
    const valorB = document.getElementById('comparacao-valor-b')?.value;
    const botao = document.getElementById('btn-comparar-projetos');
    const status = document.getElementById('status-comparacao');
    const resultado = document.getElementById('resultado-comparacao');
    const seletorDimensao = document.getElementById('comparacao-dimensao');
    const seletorA = document.getElementById('comparacao-valor-a');
    const seletorB = document.getElementById('comparacao-valor-b');
    if (!dimensao || !valorA || !valorB || !botao || !seletorDimensao || !seletorA || !seletorB) return;

    if (valorA === valorB) {
        resultado?.classList.add('hidden');
        if (status) status.textContent = 'Selecione dois valores diferentes para comparar.';
        return;
    }

    const minhaSequencia = ++sequenciaComparacao;
    botao.disabled = true;
    [seletorDimensao, seletorA, seletorB].forEach(seletor => {
        seletor.disabled = true;
    });
    if (status) status.textContent = 'Calculando comparação...';

    try {
        const data = await buscarComparacaoProjetos(dimensao, valorA, valorB);
        if (minhaSequencia !== sequenciaComparacao) return;
        renderizarComparacao(data);
        if (status) status.textContent = 'Comparação atualizada.';
    } catch (error) {
        if (minhaSequencia !== sequenciaComparacao) return;
        console.error('Erro ao comparar projetos:', error);
        document.getElementById('resultado-comparacao').classList.add('hidden');
        if (status) status.textContent = 'Não foi possível carregar esta comparação.';
    } finally {
        if (minhaSequencia === sequenciaComparacao) {
            [seletorDimensao, seletorA, seletorB].forEach(seletor => {
                seletor.disabled = false;
            });
            botao.disabled = obterValoresComparacao(dimensao).length < 2;
        }
    }
}
