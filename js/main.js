// ===== Inicialização (carregado por último) =====
montarMapaCampus();
iniciarFiltros();
iniciarComparacao();
carregarIndicadores();
carregarProjetos();
carregarResumoQualidade();

async function carregarResumoQualidade() {
    const atualizacao = document.getElementById('ultima-atualizacao-dados');
    const total = document.getElementById('total-registros-dados');
    const lista = document.getElementById('qualidade-campos');

    try {
        const dados = await buscarQualidadeDados();
        if (atualizacao) {
            let textoData;
            if (dados.ultima_atualizacao) {
                const data = new Date(dados.ultima_atualizacao);
                textoData = Number.isNaN(data.getTime())
                    ? 'Última atualização registrada em formato inválido.'
                    : `Última importação bem-sucedida: ${data.toLocaleString('pt-BR')}`;
            } else {
                textoData = 'Data da última importação não registrada.';
            }

            const textoRegistros = dados.registros_importados != null
                ? `${Number(dados.registros_importados).toLocaleString('pt-BR')} registros na última importação.`
                : 'A quantidade de registros da última importação não está registrada.';
            atualizacao.innerText = `${textoData} ${textoRegistros}`;
        }
        if (total) {
            total.innerText = `${Number(dados.total_registros || 0).toLocaleString('pt-BR')} projetos na base atual`;
        }
        if (lista) {
            lista.innerHTML = '';
            dados.campos_sem_preenchimento.forEach(item => {
                const linha = document.createElement('li');
                linha.className = 'flex items-center justify-between gap-4 rounded-lg bg-white/70 px-3 py-2 dark:bg-slate-800/60';

                const nome = document.createElement('span');
                nome.innerText = item.campo;
                const quantidade = document.createElement('strong');
                quantidade.className = 'tabular-nums text-slate-700 dark:text-slate-200';
                quantidade.innerText = Number(item.registros).toLocaleString('pt-BR');

                linha.append(nome, quantidade);
                lista.appendChild(linha);
            });
        }
    } catch (error) {
        console.error('Erro ao carregar o resumo de qualidade dos dados:', error);
        if (atualizacao) atualizacao.innerText = 'Não foi possível carregar as informações de atualização.';
        if (total) total.innerText = '';
    }
}

// Escuta os cliques no mapa para aplicar o BI (Interação Mapa -> Gráficos)
let sequenciaBI = 0;

document.addEventListener('biCampusAlterado', async (e) => {
    const minha = ++sequenciaBI;
    atualizarTitulosBI(e.detail.nome || null, e.detail.cor || null); // atualiza os títulos na hora
    try {
        const data = await buscarIndicadores({ campus: e.detail.campus }); // null é ignorado pelo api.js
        if (minha !== sequenciaBI) return; // chegou um clique mais novo: descarta
        atualizarGraficosBI(data);
    } catch (error) {
        console.error("Erro ao atualizar o BI de cruzamento de dados:", error);
    }
});