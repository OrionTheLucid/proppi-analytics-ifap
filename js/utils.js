// ===== Funções utilitárias =====

// Remove acentos e converte para minúsculas
function normalizarTexto(texto) {
    if (!texto) return "";
    return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

// Escapa HTML antes de usar dados do banco dentro de innerHTML
function escaparHtml(texto) {
    return String(texto ?? '').replace(/[&<>"']/g, c => (
        { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
}

// Modo escuro global
function atualizarBotaoTema(escuro) {
    const botao = document.getElementById('btn-alternar-tema');
    if (!botao) return;

    const acao = escuro ? 'Ativar modo claro' : 'Ativar modo escuro';
    botao.setAttribute('aria-pressed', String(escuro));
    botao.setAttribute('aria-label', acao);
    botao.title = acao;
}

function alternarDarkMode() {
    const html = document.documentElement;
    const escuro = html.classList.toggle('dark');
    localStorage.setItem('tema', escuro ? 'dark' : 'light');
    atualizarBotaoTema(escuro);

    // Re-renderiza os gráficos com as cores de contraste do tema atual
    if (dadosIndicadoresGlobais) {
        renderizarGraficos(dadosIndicadoresGlobais);
    }
}

if (localStorage.getItem('tema') === 'dark') {
    document.documentElement.classList.add('dark');
}
atualizarBotaoTema(document.documentElement.classList.contains('dark'));
