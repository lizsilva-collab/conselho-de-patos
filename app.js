// Interface do site. A lógica pura (sem DOM) fica em logica.js.
(function () {
  'use strict';
  const L = window.Logica;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const C = window.Carteirinha;
  const DOCS = ['capa', 'oraculo', 'quiz', 'carteirinha', 'mural', 'bingo'];
  const NOMES_DOCS = { capa: 'Capa', oraculo: 'Oráculo', quiz: 'Quiz', carteirinha: 'Carteirinha', mural: 'Mural', bingo: 'Bingo' };
  const PAGINA_MM = { l: 297, a: 210 };
  const PT_EM_CQW = 0.3528 / PAGINA_MM.l * 100; // 1 pt em unidades cqw da página
  const PROPORCAO = PAGINA_MM.l / PAGINA_MM.a;
  const semAnimacao = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let docAtual = 'capa';
  let ferramenta = 'selecao';

  // ---------- Utilidades ----------
  function ler(chave, padrao) {
    try { const v = localStorage.getItem(chave); return v ? JSON.parse(v) : padrao; } catch (e) { return padrao; }
  }
  function gravar(chave, valor) {
    try { localStorage.setItem(chave, JSON.stringify(valor)); return true; } catch (e) { return false; }
  }
  function h(tag, props, ...filhos) {
    const el = document.createElement(tag);
    Object.entries(props || {}).forEach(([k, v]) => {
      if (k === 'class') el.className = v;
      else if (k === 'style') el.style.cssText = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v);
    });
    filhos.flat().forEach((f) => { if (f !== null && f !== undefined) el.append(f); });
    return el;
  }
  const limitar = (n, min, max) => Math.min(max, Math.max(min, n));
  const arred = (n) => Math.round(n * 100) / 100;

  let timerAviso;
  function avisar(msg, ms) {
    const t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    t.style.animation = 'none';
    void t.offsetWidth;
    t.style.animation = '';
    clearTimeout(timerAviso);
    timerAviso = setTimeout(() => { t.hidden = true; }, ms || 3400);
  }

  // ---------- Quack ----------
  let somLigado = ler('conselho-som', true);
  let quacks = Number(ler('conselho-quacks', 0)) || 0;
  let audio;
  function quack() {
    quacks += 1;
    $('#quacks').textContent = quacks;
    gravar('conselho-quacks', quacks);
    if (!somLigado) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const t = audio.currentTime;
      const osc = audio.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(560, t);
      osc.frequency.exponentialRampToValueAtTime(250, t + 0.2);
      const filtro = audio.createBiquadFilter();
      filtro.type = 'bandpass';
      filtro.frequency.value = 1150;
      filtro.Q.value = 3.5;
      const ganho = audio.createGain();
      ganho.gain.setValueAtTime(0.0001, t);
      ganho.gain.exponentialRampToValueAtTime(0.35, t + 0.02);
      ganho.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      osc.connect(filtro).connect(ganho).connect(audio.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    } catch (e) { /* sem som, sem problema */ }
  }

  function chuvaDePatos(qtd) {
    if (semAnimacao) return;
    const festa = $('#festa');
    const emojis = ['🦆', '🦆', '🦆', '✨', '💖', '🎉'];
    for (let i = 0; i < (qtd || 30); i += 1) {
      const s = h('span', {
        style: `left:${Math.random() * 100}vw; animation-duration:${2.4 + Math.random() * 2}s; animation-delay:${Math.random() * 0.8}s; font-size:${22 + Math.random() * 26}px`,
      }, emojis[i % emojis.length]);
      festa.append(s);
      setTimeout(() => s.remove(), 5500);
    }
  }

  // ---------- Navegação ----------
  function irPara(doc) {
    if (!DOCS.includes(doc)) return;
    if (doc !== 'mural' && editandoId) terminarEdicao();
    docAtual = doc;
    $$('.doc').forEach((s) => { s.hidden = s.dataset.doc !== doc; });
    $$('.abas [data-ir], .lista-paginas [data-ir]').forEach((b) => b.classList.toggle('ativo', b.dataset.ir === doc));
    $('#pasteboard').scrollTop = 0;
    if (history.replaceState) history.replaceState(null, '', '#' + doc);
    if (doc !== 'mural') selecionar(null);
    else crescerTextos();
    fecharMenu();
    atualizarControles();
    atualizarStatus();
  }
  document.addEventListener('click', (e) => {
    const alvo = e.target.closest('[data-ir]');
    if (alvo) irPara(alvo.dataset.ir);
  });

  // ---------- Menus ----------
  const MENUS = {
    arquivo: [
      ['Novo mural', novoMural],
      ['Abrir mural…', () => $('#inputAbrir').click()],
      ['Empacotar mural…', empacotar],
      ['Exportar PDF do mural…', exportarPDF],
      '-',
      ['Inserir foto…', () => { irPara('mural'); pedirFoto(); }, 'Ctrl+D'],
      '-',
      ['Sair', () => avisar('Ninguém sai do Conselho de Patos. Ninguém.')],
    ],
    editar: [
      ['Desfazer', desfazer, 'Ctrl+Z'],
      ['Duplicar', duplicar],
      ['Excluir', excluirSelecionado, 'Delete'],
      '-',
      ['Preferências…', () => avisar('Preferências > Mais café. Aplicado com sucesso.')],
    ],
    layout: [
      ['Margens e colunas…', () => avisar('Margens aprovadas pela pata: generosas, como os prazos que a gente merece.')],
      ['Numeração automática', () => avisar('A pata numerou todas as páginas. De nada.')],
      ['Ajustar layout ao prazo', null],
    ],
    texto: [
      ['Fontes ausentes…', () => avisar('Nenhuma fonte ausente. Milagre de fim de ano.')],
      ['Mostrar caracteres ocultos', () => avisar('Os caracteres ocultos também entraram na chamada, mas de câmera desligada.')],
      ['Hifenização do cliente', null],
    ],
    objeto: [
      ['Trazer para a frente', () => reordenar(1), 'Ctrl+Shift+]'],
      ['Enviar para trás', () => reordenar(-1), 'Ctrl+Shift+['],
      ['Girar 15°', () => girar(15)],
      '-',
      ['Ajustar conteúdo à moldura', () => avisar('As fotos já se ajustam sozinhas. O conteúdo da vida, nem sempre.')],
    ],
    tabela: [
      ['Converter clientes em tabela', null],
      ['Inserir pausa para o café', () => avisar('Pausa inserida entre a linha 2 e a 3. Aproveite.')],
    ],
    exibir: [
      [() => (document.body.classList.contains('sem-guias') ? 'Mostrar guias' : 'Ocultar guias (visualização)'), alternarGuias, 'W'],
      [() => (somLigado ? 'Desligar o quack' : 'Ligar o quack'), alternarSom],
    ],
    janela: DOCS.map((d) => [NOMES_DOCS[d], () => irPara(d)]),
    ajuda: [
      ['Atalhos de teclado', () => avisar('V seleção · T texto · F foto · P pata · W guias · setas movem · Delete apaga · Ctrl+Z desfaz · Esc solta', 7000)],
      ['Sobre o Conselho de Patos', () => avisar('Conselho de Patos 2026. Diagramado com estilos de parágrafo, guias magenta e muito quack.', 5000)],
    ],
  };

  let menuAberto = null;
  function abrirMenu(nome, botao) {
    const dd = $('#dropdown');
    dd.replaceChildren();
    MENUS[nome].forEach((item) => {
      if (item === '-') { dd.append(h('hr')); return; }
      const [rotulo, acao, atalho] = item;
      const b = h('button', {}, h('span', {}, typeof rotulo === 'function' ? rotulo() : rotulo), atalho ? h('kbd', {}, atalho) : null);
      if (!acao) b.disabled = true;
      else b.addEventListener('click', () => { fecharMenu(); acao(); });
      dd.append(b);
    });
    dd.style.left = botao.offsetLeft + 'px';
    dd.hidden = false;
    $$('#menus button').forEach((m) => m.classList.toggle('aberto', m === botao));
    menuAberto = nome;
  }
  function fecharMenu() {
    $('#dropdown').hidden = true;
    $$('#menus button').forEach((m) => m.classList.remove('aberto'));
    menuAberto = null;
  }
  $$('#menus button').forEach((b) => {
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      if (menuAberto === b.dataset.menu) fecharMenu(); else abrirMenu(b.dataset.menu, b);
    });
    b.addEventListener('mouseenter', () => { if (menuAberto && menuAberto !== b.dataset.menu) abrirMenu(b.dataset.menu, b); });
  });
  document.addEventListener('click', (e) => { if (menuAberto && !e.target.closest('#dropdown')) fecharMenu(); });

  function alternarGuias() {
    const sem = document.body.classList.toggle('sem-guias');
    $('[data-camada="guias"]').classList.toggle('on', !sem);
  }
  function alternarSom() {
    somLigado = !somLigado;
    gravar('conselho-som', somLigado);
    avisar(somLigado ? 'Quack ligado.' : 'Quack desligado. A pata entendeu, mas ficou chateada.');
  }
  $$('[data-camada]').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.camada === 'guias') alternarGuias();
    else b.classList.toggle('on', !document.body.classList.toggle('ocultar-patos'));
  }));

  // ---------- Ferramentas ----------
  function escolherFerramenta(f) {
    if (f === 'mao') { avisar('Ferramenta Mão: não move nada, mas dá um abraço no seu prazo.'); return; }
    if (f === 'zoom') { avisar('Zoom ativado: a pata está vendo aquela viúva na página 47.'); return; }
    if (f === 'imagem') { irPara('mural'); pedirFoto(); f = 'selecao'; }
    if ((f === 'texto' || f === 'pato') && docAtual !== 'mural') irPara('mural');
    ferramenta = f;
    $$('#ferramentas [data-ferramenta]').forEach((b) => b.classList.toggle('ativo', b.dataset.ferramenta === f));
    document.body.className = document.body.className.replace(/\bferramenta-\S+/g, '').trim();
    document.body.classList.add('ferramenta-' + f);
    if (f === 'texto') avisar('Clique no mural onde quer escrever.');
    if (f === 'pato') avisar('Carimbo de pata: clique no mural para carimbar. Esc ou V para parar.');
  }
  $$('#ferramentas [data-ferramenta]').forEach((b) => b.addEventListener('click', () => escolherFerramenta(b.dataset.ferramenta)));

  // ---------- Oráculo ----------
  let ultimoConselho = -1;
  let consultas = 0;
  function consultar() {
    const pato = $('#patoOraculo');
    pato.classList.remove('balancar');
    void pato.offsetWidth;
    pato.classList.add('balancar');
    $('.dica-clique').hidden = true;
    quack();
    const p = $('#conselho');
    p.classList.remove('aparecer');
    p.textContent = 'O pato está consultando as guias…';
    setTimeout(() => {
      ultimoConselho = L.sortearConselho(ultimoConselho);
      consultas += 1;
      p.textContent = L.CONSELHOS[ultimoConselho];
      void p.offsetWidth;
      p.classList.add('aparecer');
      $('#conselhoNum').textContent = `Conselho nº ${ultimoConselho + 1} de ${L.CONSELHOS.length} · sua consulta nº ${consultas}`;
    }, 550);
  }
  $('#patoOraculo').addEventListener('click', consultar);
  $('#btnConsultar').addEventListener('click', consultar);
  $('#btnCopiarConselho').addEventListener('click', () => {
    if (ultimoConselho < 0) { avisar('Consulte o pato primeiro.'); return; }
    copiar(`🦆 O Oráculo do Pato disse: "${L.CONSELHOS[ultimoConselho]}"`);
  });
  function copiar(texto) {
    if (!navigator.clipboard) { avisar('Não consegui copiar. Selecione o texto e copie.'); return; }
    navigator.clipboard.writeText(texto)
      .then(() => avisar('Copiado. Pode colar no grupo.'))
      .catch(() => avisar('Não consegui copiar. Selecione o texto e copie.'));
  }

  // ---------- Quiz ----------
  let quiz = { passo: 0, respostas: [] };
  function renderQuiz() {
    const area = $('#quizArea');
    area.replaceChildren();
    const total = L.PERGUNTAS.length;
    if (quiz.passo < total) {
      const pergunta = L.PERGUNTAS[quiz.passo];
      area.append(
        h('div', { class: 'quiz-progresso', 'aria-hidden': 'true' },
          L.PERGUNTAS.map((_, i) => h('i', { class: i < quiz.passo ? 'feito' : i === quiz.passo ? 'atual' : '' }))),
        h('p', { class: 'quiz-pergunta' }, `${quiz.passo + 1}. ${pergunta.texto}`),
        h('div', { class: 'quiz-opcoes' }, L.embaralhar(pergunta.opcoes).map((op, i) => h('button', {
          onclick: () => { quiz.respostas.push(op.perfil); quiz.passo += 1; renderQuiz(); },
        }, h('b', {}, 'ABCD'[i]), h('span', {}, op.texto)))),
      );
      return;
    }
    const chave = L.resultadoQuiz(quiz.respostas);
    const perfil = L.PERFIS[chave];
    const contagem = L.contarPerfis(quiz.respostas);
    gravar('conselho-perfil', chave);
    const campoNome = h('input', { id: 'certNome', maxlength: '40', placeholder: 'Seu nome no certificado', value: ler('conselho-nome', '') });
    campoNome.addEventListener('change', () => gravar('conselho-nome', campoNome.value.trim()));
    area.append(h('div', { class: 'quiz-resultado' },
      h('div', { class: 'resultado-cartao', style: `background:${perfil.cor}` },
        h('div', { class: 'emoji' }, perfil.emoji),
        h('h3', {}, perfil.nome),
        h('p', { class: 'apelido' }, perfil.apelido),
        h('p', {}, perfil.descricao)),
      h('div', { class: 'resultado-detalhes' },
        h('dl', {},
          h('dt', {}, 'Superpoder'), h('dd', {}, perfil.superpoder),
          h('dt', {}, 'Ponto fraco'), h('dd', {}, perfil.kryptonita),
          h('dt', {}, 'Conselho da pata'), h('dd', {}, perfil.conselho)),
        h('div', { class: 'barras' }, L.ORDEM_PERFIS.map((p) => {
          const pct = Math.round((contagem[p] / total) * 100);
          return h('div', { class: 'barra' },
            h('span', {}, L.PERFIS[p].apelido),
            h('div', {}, h('i', { style: `width:${pct}%; background:${L.PERFIS[p].cor}` })),
            h('b', {}, pct + '%'));
        })),
        h('div', { class: 'certificado-pedido' },
          h('label', { for: 'certNome' }, 'Nome para o certificado'),
          h('div', { class: 'acoes' },
            campoNome,
            h('button', { class: 'botao', onclick: () => baixarCertificado(chave, campoNome.value) }, 'Baixar certificado (PDF)'))),
        h('div', { class: 'acoes' },
          h('button', { class: 'botao secundario', onclick: () => irPara('carteirinha') }, 'Tirar a carteirinha'),
          h('button', { class: 'botao secundario', onclick: () => copiar(`🦆 No quiz do Conselho de Patos eu sou: ${perfil.nome} (${perfil.apelido}) ${perfil.emoji}`) }, 'Copiar resultado'),
          h('button', { class: 'botao secundario', onclick: () => { quiz = { passo: 0, respostas: [] }; renderQuiz(); } }, 'Refazer o quiz'))),
    ));
    aplicarPerfilNaCarteirinha(chave);
    quack();
    chuvaDePatos(24);
  }

  // ---------- Bingo ----------
  function bingoValido(b) {
    return b && Array.isArray(b.cartela) && b.cartela.length === 25 && Array.isArray(b.marcadas)
      && b.cartela.every((f) => f === L.CENTRO_BINGO || L.FRASES_BINGO.includes(f));
  }
  let bingo = ler('conselho-bingo', null);
  if (!bingoValido(bingo)) bingo = { cartela: L.novaCartela(), marcadas: Array(25).fill(false), comemorou: 0 };
  function renderBingo() {
    const linhas = L.linhasCompletas(bingo.marcadas);
    const naLinha = new Set(linhas.flat());
    const grade = $('#bingoGrade');
    grade.replaceChildren(...bingo.cartela.map((frase, i) => {
      const centro = i === 12;
      const b = h('button', {
        class: [centro ? 'centro' : '', bingo.marcadas[i] && !centro ? 'marcada' : '', naLinha.has(i) && !centro ? 'na-linha' : ''].join(' ').trim(),
        'aria-pressed': String(centro || Boolean(bingo.marcadas[i])),
      }, centro ? '🦆 ' + frase : frase);
      if (!centro) b.addEventListener('click', () => { bingo.marcadas[i] = !bingo.marcadas[i]; renderBingo(); });
      return b;
    }));
    const status = $('#bingoStatus');
    status.classList.toggle('ganhou', linhas.length > 0);
    status.textContent = linhas.length === 0 ? 'Complete uma linha, coluna ou diagonal.'
      : linhas.length === 1 ? 'BINGO! Quack quack!'
        : `BINGO ${linhas.length}x! Você precisa de férias.`;
    if (linhas.length > (bingo.comemorou || 0)) { quack(); chuvaDePatos(40); }
    bingo.comemorou = linhas.length;
    gravar('conselho-bingo', bingo);
  }
  $('#btnNovaCartela').addEventListener('click', () => {
    if (bingo.marcadas.some(Boolean) && !confirm('Trocar de cartela? As marcações desta vão sumir.')) return;
    bingo = { cartela: L.novaCartela(), marcadas: Array(25).fill(false), comemorou: 0 };
    renderBingo();
  });

  // ---------- Mural ----------
  function carregarMural() {
    try { return L.validarMural(ler('conselho-mural', null) || { paginas: [{ itens: [] }] }); } catch (e) { return { versao: 1, paginas: [{ itens: [] }] }; }
  }
  let mural = carregarMural();
  let pagMural = 0;
  let selId = null;
  let editandoId = null;
  let arrasto = null;
  const historico = [];
  const paginaEl = $('#muralPagina');

  const itensAtuais = () => mural.paginas[pagMural].itens;
  const acharItem = (id) => itensAtuais().find((i) => i.id === id);
  const elDoItem = (id) => (id ? paginaEl.querySelector(`[data-id="${CSS.escape(id)}"]`) : null);
  const novoId = () => 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const deslocamento = () => (itensAtuais().length % 6) * 3;

  function guardarHistorico() {
    historico.push(JSON.stringify(mural));
    if (historico.length > 25) historico.shift();
  }
  function salvar() {
    if (!gravar('conselho-mural', mural)) {
      avisar('O navegador ficou sem espaço para o mural. Use Arquivo > Empacotar para guardar uma cópia e tire algumas fotos.', 8000);
    }
    atualizarStatus();
  }
  function mudar(fn) {
    guardarHistorico();
    fn();
    salvar();
    renderMural();
  }
  function desfazer() {
    if (!historico.length) { avisar('Nada para desfazer. A pata está orgulhosa.'); return; }
    mural = JSON.parse(historico.pop());
    pagMural = Math.min(pagMural, mural.paginas.length - 1);
    selId = null;
    salvar();
    renderMural();
  }

  function aplicarPosicao(el, item) {
    el.style.left = item.x + '%';
    el.style.top = item.y + '%';
    el.style.width = item.l + '%';
    el.style.height = item.a + '%';
    el.style.transform = item.rot ? `rotate(${item.rot}deg)` : '';
  }
  function adicionarAlcas(el) {
    ['no', 'ne', 'so', 'se'].forEach((c) => el.append(h('span', { class: 'alca ' + c })));
  }
  function criarElementoItem(item, interativo) {
    const el = h('div', { class: 'item ' + item.tipo, 'data-id': item.id });
    aplicarPosicao(el, item);
    if (item.tipo === 'texto') {
      el.classList.add('fonte-' + item.fonte);
      el.style.color = item.cor;
      el.style.fontSize = (item.tam * PT_EM_CQW) + 'cqw';
      if (item.fundo) el.style.background = item.fundo;
      el.append(h('div', { class: 'conteudo' }, item.texto)); // sempre texto puro, nunca HTML
    } else if (item.tipo === 'imagem') {
      if (item.src) el.append(h('img', { src: item.src, alt: '' }));
      else { el.classList.add('sem-foto'); el.textContent = 'Foto'; }
    } else {
      el.innerHTML = '<svg viewBox="0 0 300 300"><use href="#pato"/></svg>';
    }
    if (interativo && item.id === selId) { el.classList.add('selecionado'); adicionarAlcas(el); }
    return el;
  }
  function renderMural() {
    paginaEl.replaceChildren();
    const itens = itensAtuais();
    if (!itens.length) {
      paginaEl.append(h('div', { class: 'mural-vazio' }, 'Página em branco. Use + Texto, + Foto e + Pata,\nou arraste fotos para cá.'));
    }
    itens.forEach((i) => paginaEl.append(criarElementoItem(i, true)));
    crescerTextos();
    if (selId && !acharItem(selId)) selId = null;
    atualizarControles();
    atualizarStatus();
  }

  // Moldura de texto cresce na altura para o texto nunca ficar escondido (como o
  // "ajuste automático de altura" das opções de moldura de texto).
  function crescerTextos() {
    const alturaPagina = paginaEl.clientHeight;
    if (!alturaPagina || docAtual !== 'mural') return;
    let mudou = false;
    itensAtuais().forEach((item) => {
      const el = item.tipo === 'texto' && elDoItem(item.id);
      if (!el) return;
      const estilo = getComputedStyle(el);
      const precisa = el.firstElementChild.offsetHeight + parseFloat(estilo.paddingTop) + parseFloat(estilo.paddingBottom);
      if (precisa <= el.clientHeight + 1) return;
      item.a = arred((precisa + 2) / alturaPagina * 100);
      aplicarPosicao(el, item);
      mudou = true;
    });
    if (mudou) gravar('conselho-mural', mural);
  }

  function selecionar(id) {
    if (selId === id) return;
    selId = id;
    $$('.item', paginaEl).forEach((el) => {
      const on = el.dataset.id === id;
      el.classList.toggle('selecionado', on);
      $$('.alca', el).forEach((a) => a.remove());
      if (on) adicionarAlcas(el);
    });
    atualizarControles();
  }

  function adicionar(item) {
    mudar(() => itensAtuais().push(item));
    selecionar(item.id);
  }
  function criarTexto(x, y) {
    const item = {
      id: novoId(), tipo: 'texto', x: arred(limitar(x, 0, 70)), y: arred(limitar(y, 0, 86)), l: 30, a: 14, rot: 0,
      texto: 'Escreva aqui', cor: '#1a1a1a', fonte: 'editorial', tam: 24, fundo: '',
    };
    adicionar(item);
    editar(item.id, true);
  }
  function criarPato(cx, cy) {
    const l = 10;
    const a = arred(l * PROPORCAO);
    adicionar({ id: novoId(), tipo: 'pato', x: arred(cx - l / 2), y: arred(cy - a / 2), l, a, rot: Math.round(Math.random() * 30 - 15) });
    quack();
  }

  function comprimirFoto(arquivo) {
    return new Promise((ok, falhou) => {
      const url = URL.createObjectURL(arquivo);
      const img = new Image();
      img.onload = () => {
        const max = 1200;
        const escala = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.naturalWidth * escala));
        c.height = Math.max(1, Math.round(img.naturalHeight * escala));
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        ok({ src: c.toDataURL('image/jpeg', 0.8), w: c.width, h: c.height });
      };
      img.onerror = () => { URL.revokeObjectURL(url); falhou(new Error('formato')); };
      img.src = url;
    });
  }
  async function colocarFotos(arquivos, cx, cy) {
    const imagens = Array.from(arquivos).filter((a) => a.type.startsWith('image/'));
    if (!imagens.length) return;
    for (let n = 0; n < imagens.length; n += 1) {
      try {
        const foto = await comprimirFoto(imagens[n]);
        let l = 32;
        let a = l * (foto.h / foto.w) * PROPORCAO;
        if (a > 70) { a = 70; l = a / ((foto.h / foto.w) * PROPORCAO); }
        const x = cx === undefined ? 7 + deslocamento() + n * 3 : cx - l / 2 + n * 3;
        const y = cy === undefined ? 10 + deslocamento() + n * 3 : cy - a / 2 + n * 3;
        adicionar({ id: novoId(), tipo: 'imagem', x: arred(x), y: arred(y), l: arred(l), a: arred(a), rot: 0, src: foto.src });
      } catch (e) {
        avisar(`Não consegui abrir "${imagens[n].name}". Tente JPG ou PNG (foto de iPhone em HEIC não abre no navegador).`, 6000);
      }
    }
  }
  function pedirFoto() { $('#inputFoto').click(); }
  $('#inputFoto').addEventListener('change', (e) => { colocarFotos(e.target.files); e.target.value = ''; });
  paginaEl.addEventListener('dragover', (e) => { e.preventDefault(); });
  paginaEl.addEventListener('drop', (e) => {
    e.preventDefault();
    const r = paginaEl.getBoundingClientRect();
    colocarFotos(e.dataTransfer.files, (e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100);
  });

  function editar(id, selecionarTudo) {
    const el = elDoItem(id);
    const item = acharItem(id);
    if (!el || !item || item.tipo !== 'texto') return;
    editandoId = id;
    const conteudo = $('.conteudo', el);
    conteudo.contentEditable = 'plaintext-only';
    if (conteudo.contentEditable !== 'plaintext-only') conteudo.contentEditable = 'true';
    el.classList.add('editando');
    conteudo.focus();
    const sel = window.getSelection();
    const faixa = document.createRange();
    faixa.selectNodeContents(conteudo);
    if (!selecionarTudo) faixa.collapse(false);
    sel.removeAllRanges();
    sel.addRange(faixa);
    conteudo.addEventListener('blur', terminarEdicao, { once: true });
  }
  function terminarEdicao() {
    const id = editandoId;
    if (!id) return;
    editandoId = null;
    const el = elDoItem(id);
    const item = acharItem(id);
    if (el && item) {
      const novo = $('.conteudo', el).innerText.replace(/\n$/, '');
      if (novo !== item.texto) { guardarHistorico(); item.texto = novo; salvar(); }
    }
    renderMural();
  }

  paginaEl.addEventListener('pointerdown', (e) => {
    const alvoItem = e.target.closest('.item');
    if (editandoId) {
      if (alvoItem && alvoItem.dataset.id === editandoId) return; // clique dentro do texto em edição
      terminarEdicao();
    }
    const r = paginaEl.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width * 100;
    const py = (e.clientY - r.top) / r.height * 100;
    if (ferramenta === 'texto') { e.preventDefault(); criarTexto(px, py); escolherFerramenta('selecao'); return; }
    if (ferramenta === 'pato') { e.preventDefault(); criarPato(px, py); return; }
    if (!alvoItem) { selecionar(null); return; }
    const id = alvoItem.dataset.id;
    selecionar(id);
    const item = acharItem(id);
    arrasto = {
      id, modo: e.target.classList.contains('se') ? 'redimensionar' : 'mover',
      x0: e.clientX, y0: e.clientY, orig: { ...item }, r, mudou: false,
    };
    paginaEl.setPointerCapture(e.pointerId);
  });
  paginaEl.addEventListener('pointermove', (e) => {
    if (!arrasto) return;
    if (!arrasto.mudou && Math.abs(e.clientX - arrasto.x0) + Math.abs(e.clientY - arrasto.y0) < 3) return;
    const item = acharItem(arrasto.id);
    if (!item) return;
    if (!arrasto.mudou) { guardarHistorico(); arrasto.mudou = true; }
    const dx = (e.clientX - arrasto.x0) / arrasto.r.width * 100;
    const dy = (e.clientY - arrasto.y0) / arrasto.r.height * 100;
    const o = arrasto.orig;
    if (arrasto.modo === 'mover') {
      item.x = arred(o.x + dx);
      item.y = arred(o.y + dy);
    } else {
      item.l = arred(Math.max(3, o.l + dx));
      item.a = item.tipo === 'pato' ? arred(item.l * PROPORCAO)
        : item.tipo === 'imagem' && e.shiftKey ? arred(item.l * (o.a / o.l))
          : arred(Math.max(3, o.a + dy));
    }
    const el = elDoItem(item.id);
    if (el) aplicarPosicao(el, item);
    atualizarControles();
  });
  function soltar() {
    if (arrasto && arrasto.mudou) salvar();
    arrasto = null;
  }
  paginaEl.addEventListener('pointerup', soltar);
  paginaEl.addEventListener('pointercancel', soltar);
  paginaEl.addEventListener('dblclick', (e) => {
    const el = e.target.closest('.item.texto');
    if (el && !editandoId) editar(el.dataset.id);
  });

  function excluirSelecionado() {
    if (!selId) { avisar('Selecione algo no mural primeiro.'); return; }
    const id = selId;
    selId = null;
    mudar(() => { mural.paginas[pagMural].itens = itensAtuais().filter((i) => i.id !== id); });
  }
  function duplicar() {
    const item = selId && acharItem(selId);
    if (!item) { avisar('Selecione algo no mural primeiro.'); return; }
    adicionar({ ...item, id: novoId(), x: arred(item.x + 3), y: arred(item.y + 3) });
  }
  function reordenar(direcao) {
    const item = selId && acharItem(selId);
    if (!item) { avisar('Selecione algo no mural primeiro.'); return; }
    mudar(() => {
      const resto = itensAtuais().filter((i) => i !== item);
      mural.paginas[pagMural].itens = direcao > 0 ? resto.concat(item) : [item].concat(resto);
    });
  }
  function girar(graus) {
    const item = selId && acharItem(selId);
    if (!item) { avisar('Selecione algo no mural primeiro.'); return; }
    mudar(() => { item.rot = ((item.rot + graus + 540) % 360) - 180; });
  }

  function novoMural() {
    if (!confirm('Começar um mural novo? O atual será apagado deste navegador. Se quiser guardar, use Arquivo > Empacotar antes.')) return;
    selId = null;
    pagMural = 0;
    mudar(() => { mural = { versao: 1, paginas: [{ itens: [] }] }; });
    irPara('mural');
  }
  function novaPagina() {
    mudar(() => { mural.paginas.push({ itens: [] }); pagMural = mural.paginas.length - 1; });
    avisar(`Página ${pagMural + 1} criada.`);
  }
  function excluirPagina() {
    if (mural.paginas.length === 1) {
      if (!itensAtuais().length) { avisar('A página já está vazia.'); return; }
      if (!confirm('Limpar esta página do mural?')) return;
      mudar(() => { mural.paginas[0].itens = []; });
      return;
    }
    if (!confirm(`Excluir a página ${pagMural + 1} do mural?`)) return;
    selId = null;
    mudar(() => { mural.paginas.splice(pagMural, 1); pagMural = Math.max(0, pagMural - 1); });
  }
  function empacotar() {
    if (editandoId) terminarEdicao();
    const blob = new Blob([JSON.stringify(mural)], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: 'mural-conselho-de-patos.json' });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    avisar('Mural empacotado. Mande o arquivo para quem vai continuar e peça para usar "Abrir…".', 5000);
  }
  $('#inputAbrir').addEventListener('change', async (e) => {
    const arquivo = e.target.files[0];
    e.target.value = '';
    if (!arquivo) return;
    try {
      const novo = L.validarMural(JSON.parse(await arquivo.text()));
      if (!confirm('Abrir este mural no lugar do atual? (Ctrl+Z volta)')) return;
      selId = null;
      pagMural = 0;
      mudar(() => { mural = novo; });
      irPara('mural');
      avisar('Mural aberto.');
    } catch (erro) {
      avisar(erro instanceof SyntaxError ? 'Este arquivo não é um mural do Conselho de Patos.' : erro.message, 5000);
    }
  });
  function exportarPDF() {
    if (editandoId) terminarEdicao();
    imprimir(mural.paginas.map((p) => h('div', { class: 'pagina mural' }, p.itens.map((i) => criarElementoItem(i, false)))));
  }

  $$('.mural-barra [data-acao]').forEach((b) => b.addEventListener('click', () => {
    const acao = b.dataset.acao;
    if (editandoId) terminarEdicao();
    if (acao === 'texto') criarTexto(55 + deslocamento() / 2, 16 + deslocamento() * 2);
    else if (acao === 'imagem') pedirFoto();
    else if (acao === 'pato') criarPato(86 - deslocamento(), 76 - deslocamento());
    else if (acao === 'nova-pagina') novaPagina();
    else if (acao === 'excluir-pagina') excluirPagina();
    else if (acao === 'pdf') exportarPDF();
    else if (acao === 'empacotar') empacotar();
    else if (acao === 'abrir') $('#inputAbrir').click();
  }));

  // Painel de controle
  const fmtMm = (n) => `${Math.round(n * 10) / 10} mm`.replace('.', ',');
  function atualizarControles() {
    const item = docAtual === 'mural' && selId ? acharItem(selId) : null;
    $('#cX').value = item ? fmtMm(item.x * PAGINA_MM.l / 100) : '0 mm';
    $('#cY').value = item ? fmtMm(item.y * PAGINA_MM.a / 100) : '0 mm';
    $('#cL').value = item ? fmtMm(item.l * PAGINA_MM.l / 100) : '—';
    $('#cA').value = item ? fmtMm(item.a * PAGINA_MM.a / 100) : '—';
    $('#cRot').disabled = !item;
    $('#cRot').value = item ? item.rot : 0;
    const texto = item && item.tipo === 'texto';
    $('#cTam').disabled = !texto;
    $('#cFonte').disabled = !texto;
    if (texto) { $('#cTam').value = item.tam; $('#cFonte').value = item.fonte; }
  }
  function alterarSelecionado(fn) {
    const item = selId && acharItem(selId);
    if (item) mudar(() => fn(item));
  }
  $('#cRot').addEventListener('change', (e) => alterarSelecionado((i) => { i.rot = limitar(Number(e.target.value) || 0, -180, 180); }));
  $('#cTam').addEventListener('change', (e) => alterarSelecionado((i) => { if (i.tipo === 'texto') i.tam = limitar(Number(e.target.value) || 24, 6, 200); }));
  $('#cFonte').addEventListener('change', (e) => alterarSelecionado((i) => {
    if (i.tipo !== 'texto') return;
    i.fonte = e.target.value;
    if (i.fonte === 'comic') avisar('Comic Sans aplicada. A pata vai fingir que não viu.');
  }));

  $$('#amostras [data-cor]').forEach((b) => b.addEventListener('click', (e) => {
    const item = docAtual === 'mural' && selId ? acharItem(selId) : null;
    if (!item) { avisar('Selecione um texto no mural e clique numa cor.'); return; }
    if (item.tipo !== 'texto') { avisar('Cor é só para texto. Foto e pata já vêm coloridas.'); return; }
    const cor = b.dataset.cor;
    mudar(() => {
      if (e.shiftKey) item.fundo = item.fundo === cor ? '' : cor;
      else item.cor = cor;
    });
  }));

  // ---------- Impressão (PDF do mural e do certificado) ----------
  function imprimir(elementos) {
    $('#impressao').replaceChildren(...elementos);
    document.body.classList.add('imprimindo');
    avisar('Na janela que vai abrir, escolha "Salvar como PDF" como destino.', 6000);
    setTimeout(() => window.print(), 300);
  }
  window.addEventListener('afterprint', () => {
    document.body.classList.remove('imprimindo');
    $('#impressao').replaceChildren();
  });

  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  function baixarCertificado(chave, nomeDigitado) {
    const nome = String(nomeDigitado || '').trim().slice(0, 40);
    if (!nome) { avisar('Escreva o seu nome para o certificado.'); $('#certNome').focus(); return; }
    gravar('conselho-nome', nome);
    if (!cart.nome.trim()) { cart.nome = nome; gravar(CHAVES_CART.equipe, cart); renderCarteirinha(); }
    const perfil = L.PERFIS[chave];
    const hoje = new Date();
    const data = `${hoje.getDate()} de ${MESES[hoje.getMonth()]} de ${hoje.getFullYear()}`;
    const pato = '<svg viewBox="0 0 300 300"><use href="#pato"/><use href="#chapeu"/></svg>';
    const selo = h('div', { class: 'cert-selo' });
    selo.innerHTML = pato;
    imprimir([h('div', { class: 'certificado' },
      h('div', { class: 'cert-borda' },
        h('p', { class: 'cert-topo' }, 'Conselho de Patos · Fechamento 2026 · Equipe de Design'),
        h('p', { class: 'cert-titulo' }, 'Certificado'),
        h('p', { class: 'cert-intro' }, 'O Conselho de Patos certifica, para os devidos fins e quacks, que'),
        h('p', { class: 'cert-nome' }, nome),
        h('p', { class: 'cert-intro' }, 'recebe, oficialmente, o cargo de'),
        h('p', { class: 'cert-perfil', style: `color:${perfil.cor}` }, `${perfil.emoji} ${perfil.nome}`),
        h('p', { class: 'cert-apelido' }, `“${perfil.apelido}”`),
        h('p', { class: 'cert-texto' }, `Superpoder: ${perfil.superpoder}`),
        h('div', { class: 'cert-rodape' },
          h('div', { class: 'cert-ass' }, h('span', { class: 'assinatura' }, 'Pato Oráculo'), h('span', {}, 'Presidência do Conselho')),
          selo,
          h('div', { class: 'cert-ass' }, h('span', { class: 'assinatura data' }, data), h('span', {}, 'Data da reunião'))),
        h('p', { class: 'cert-preflight' }, '● Pré-comprovação: nenhum erro encontrado'))),
    ]);
  }

  // ---------- Carteirinha ----------
  // Duas carteirinhas guardadas separadas: a da integrante da equipe e a honorária (para convidadas e convidados).
  const ROTULOS_CART = {
    cabelo: 'Cabelo', corCabelo: 'Cor do cabelo', mechas: 'Mechas', olhos: 'Olhos', oculos: 'Óculos', pose: 'Pose',
    joias: 'Joias', acessorio: 'Acessório', roupa: 'Roupa', fundo: 'Fundo da foto',
  };
  const CORES_GRUPO = ['corCabelo', 'fundo'];
  const CHAVES_CART = { equipe: 'conselho-carteirinha', honoraria: 'conselho-carteirinha-honoraria' };
  const CARGOS = L.ORDEM_PERFIS.map((p) => ({ id: p, titulo: L.PERFIS[p].apelido, sub: L.PERFIS[p].nome }))
    .concat([{ id: 'integrante', titulo: C.PADRAO.cargo, sub: C.PADRAO.cargoSub }]);
  const carts = {
    equipe: C.normalizar({ ...(ler(CHAVES_CART.equipe, null) || { nome: ler('conselho-nome', '') }), tipo: 'equipe' }),
    honoraria: C.normalizar({ ...(ler(CHAVES_CART.honoraria, null) || { cabelo: 'curto', oculos: 'redondos', pose: 'nenhuma', fundo: '#e9ddff' }), tipo: 'honoraria' }),
  };
  // Cargo antigo que não existe mais (ex.: perfis renomeados) volta para "Integrante do Conselho".
  if (!CARGOS.some((c) => c.titulo === carts.equipe.cargo)) { carts.equipe.cargo = C.PADRAO.cargo; carts.equipe.cargoSub = C.PADRAO.cargoSub; }
  let tipoCart = ler('conselho-carteirinha-tipo', 'equipe') === 'honoraria' ? 'honoraria' : 'equipe';
  const cartAtual = () => carts[tipoCart];
  const cart = carts.equipe; // a do certificado e do quiz é sempre a da equipe

  function guardarCarteirinha() {
    gravar(CHAVES_CART[tipoCart], cartAtual());
  }
  function aplicarPerfilNaCarteirinha(chave) {
    const cargo = CARGOS.find((c) => c.id === chave);
    if (!cargo) return;
    carts.equipe.cargo = cargo.titulo;
    carts.equipe.cargoSub = cargo.sub;
    gravar(CHAVES_CART.equipe, carts.equipe);
    renderCarteirinha();
  }
  function renderCarteirinha() {
    const c = cartAtual();
    const honoraria = tipoCart === 'honoraria';
    $('#cartPrevia').innerHTML = C.cartaoSvg(c); // SVG montado com texto escapado (carteirinha.js)
    $('#cartNome').value = c.nome;
    $('#cartNome').placeholder = honoraria ? 'Nome da pessoa homenageada' : 'Como você quer aparecer';
    $('#campoCargo').hidden = honoraria;
    $('#camposHonoraria').hidden = !honoraria;
    $('#btnNovaHonoraria').hidden = !honoraria;
    $('#cartDescricao').value = c.descricao;
    $('#cartDescricao').placeholder = 'Ex.: ' + C.TRATAMENTO[c.tratamento].descricao;
    $('#cartExplica').textContent = honoraria
      ? 'Para quem merece um lugar no Conselho: chefia, clientes queridos, quem sempre ajuda. Monte quantas quiser: baixe uma e clique em "Fazer outra honorária".'
      : 'A sua carteirinha de integrante. O cargo vem do resultado do quiz, mas dá para trocar.';
    const atual = CARGOS.find((x) => x.titulo === c.cargo);
    $('#cartCargo').value = atual ? atual.id : 'integrante';
    $$('[data-tipo]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tipo === tipoCart)));
    $$('[data-tratamento]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tratamento === c.tratamento)));
    $$('#cartOpcoes [data-campo], #cartFoto [data-campo]').forEach((b) => b.setAttribute('aria-pressed', String(c[b.dataset.campo] === b.dataset.valor)));
    $('#cartOpcoes').hidden = c.foto !== 'desenho';
  }
  function montarFormularioCarteirinha() {
    $('#cartCargo').replaceChildren(...CARGOS.map((c) => h('option', { value: c.id }, c.titulo)));
    const grupoFoto = h('fieldset', { class: 'cart-grupo cart-fotos' }, h('legend', {}, 'Foto'),
      C.OPCOES.foto.map((o) => {
        const b = h('button', { type: 'button', class: 'foto-opcao', 'data-campo': 'foto', 'data-valor': o.id, title: o.nome, 'aria-label': o.nome });
        if (o.id === 'desenho') b.innerHTML = C.avatarSvg(C.PADRAO);
        else b.append(h('img', { src: C.caminhoFoto(o.id), alt: '' }));
        return b;
      }));
    $('#cartFoto').replaceChildren(grupoFoto);
    $('#cartFoto').addEventListener('click', (e) => {
      const b = e.target.closest('[data-campo]');
      if (!b) return;
      cartAtual().foto = b.dataset.valor;
      guardarCarteirinha();
      renderCarteirinha();
    });
    $('#cartOpcoes').replaceChildren(...Object.keys(ROTULOS_CART).map((campo) => h('fieldset', { class: 'cart-grupo' },
      h('legend', {}, ROTULOS_CART[campo]),
      C.OPCOES[campo].map((o) => {
        const cor = CORES_GRUPO.includes(campo);
        return h('button', {
          type: 'button', 'data-campo': campo, 'data-valor': o.id, title: o.nome,
          class: cor ? 'chip cor' : 'chip', style: cor ? `background:${o.id}` : '',
        }, cor ? '' : o.nome);
      }))));
    $('#cartOpcoes').addEventListener('click', (e) => {
      const b = e.target.closest('[data-campo]');
      if (!b) return;
      cartAtual()[b.dataset.campo] = b.dataset.valor;
      guardarCarteirinha();
      renderCarteirinha();
    });
    $$('[data-tipo]').forEach((b) => b.addEventListener('click', () => {
      tipoCart = b.dataset.tipo;
      gravar('conselho-carteirinha-tipo', tipoCart);
      renderCarteirinha();
    }));
    $$('[data-tratamento]').forEach((b) => b.addEventListener('click', () => {
      carts.honoraria.tratamento = b.dataset.tratamento;
      guardarCarteirinha();
      renderCarteirinha();
    }));
    $('#cartNome').addEventListener('input', (e) => {
      cartAtual().nome = e.target.value.slice(0, 40);
      if (tipoCart === 'equipe') gravar('conselho-nome', cartAtual().nome.trim());
      guardarCarteirinha();
      $('#cartPrevia').innerHTML = C.cartaoSvg(cartAtual());
    });
    $('#cartDescricao').addEventListener('input', (e) => {
      carts.honoraria.descricao = e.target.value.slice(0, 50);
      guardarCarteirinha();
      $('#cartPrevia').innerHTML = C.cartaoSvg(cartAtual());
    });
    $('#cartCargo').addEventListener('change', (e) => aplicarPerfilNaCarteirinha(e.target.value));
    $('#cartForm').addEventListener('submit', (e) => e.preventDefault());
    $('#btnSortearCart').addEventListener('click', () => {
      cartAtual().foto = 'desenho';
      ['cabelo', 'corCabelo', 'mechas', 'olhos', 'oculos', 'pose', 'joias', 'acessorio', 'roupa', 'fundo'].forEach((campo) => {
        const lista = C.OPCOES[campo];
        cartAtual()[campo] = lista[Math.floor(Math.random() * lista.length)].id;
      });
      quack();
      guardarCarteirinha();
      renderCarteirinha();
    });
    $('#btnNovaHonoraria').addEventListener('click', () => {
      carts.honoraria.nome = '';
      carts.honoraria.descricao = '';
      guardarCarteirinha();
      renderCarteirinha();
      $('#cartNome').focus();
      avisar('Carteirinha honorária em branco. Escreva o nome da próxima pessoa homenageada.');
    });
    $('#btnBaixarCart').addEventListener('click', baixarCarteirinha);
  }
  // Para o PNG, a foto precisa ir dentro do SVG (data:image/jpeg).
  function fotoEmbutida(c) {
    const caminho = c.foto === 'desenho' ? '' : C.caminhoFoto(c.foto);
    if (!caminho) return Promise.resolve('');
    return fetch(caminho)
      .then((r) => { if (!r.ok) throw new Error('foto'); return r.blob(); })
      .then((blob) => new Promise((ok, falhou) => {
        const leitor = new FileReader();
        leitor.onload = () => ok(leitor.result);
        leitor.onerror = falhou;
        leitor.readAsDataURL(blob);
      }));
  }
  async function baixarCarteirinha() {
    const c = cartAtual();
    if (!c.nome.trim()) { avisar('Escreva o nome na carteirinha.'); $('#cartNome').focus(); return; }
    let foto = '';
    try { foto = await fotoEmbutida(c); } catch (e) {
      avisar('Não consegui carregar a foto. Abra o site pelo endereço publicado (no arquivo local o navegador bloqueia).', 7000);
      return;
    }
    const img = new Image();
    img.onload = () => {
      const canvas = h('canvas', { width: '1712', height: '1080' });
      canvas.getContext('2d').drawImage(img, 0, 0, 1712, 1080);
      canvas.toBlob((blob) => {
        if (!blob) { avisar('Não consegui gerar a imagem neste navegador.'); return; }
        const base = c.nome.trim().toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'pata';
        const nomeArquivo = (tipoCart === 'honoraria' ? 'carteirinha-honoraria-' : 'carteirinha-') + base + '.png';
        const a = h('a', { href: URL.createObjectURL(blob), download: nomeArquivo });
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        quack();
        avisar(tipoCart === 'honoraria' ? 'Carteirinha honorária baixada. O Conselho agradece a visita!' : 'Carteirinha baixada. Boas-vindas ao Conselho!');
      }, 'image/png');
    };
    img.onerror = () => avisar('Não consegui gerar a imagem neste navegador.');
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(C.cartaoSvg(c, foto));
  }

  // ---------- Barra de status e pré-comprovação ----------
  const PREFLIGHT_FIXO = {
    capa: 'Nenhum erro. Nenhuma pata fora do lugar.',
    oraculo: 'Nenhum erro. O oráculo nunca erra.',
    quiz: 'Nenhum erro. Todas as respostas estão certas.',
    carteirinha: 'Nenhum erro. Foto 3x4 aprovada pela pata.',
    bingo: 'Nenhum erro. Só traumas de diagramação.',
  };
  function atualizarStatus() {
    const erros = docAtual === 'mural' ? L.preflight(itensAtuais()) : [];
    const status = $('#statusPreflight');
    status.classList.toggle('erro', erros.length > 0);
    status.lastElementChild.textContent = erros.length ? `${erros.length} ${erros.length === 1 ? 'erro' : 'erros'} no mural` : 'Nenhum erro';
    const lista = $('#preflightLista');
    lista.replaceChildren(...(erros.length ? erros.map((e) => h('li', {}, e))
      : [h('li', { class: 'ok' }, '● ' + (docAtual === 'mural' ? 'Nenhum erro. Página com pata, tudo certo.' : PREFLIGHT_FIXO[docAtual]))]));
    $('#pagAtual').textContent = docAtual === 'mural'
      ? `${pagMural + 1} de ${mural.paginas.length}`
      : String(DOCS.indexOf(docAtual) + 1);
  }
  function navegar(passo) {
    if (docAtual === 'mural') {
      const destino = pagMural + passo;
      if (destino >= 0 && destino < mural.paginas.length) {
        if (editandoId) terminarEdicao();
        pagMural = destino;
        selId = null;
        renderMural();
        return;
      }
    }
    const i = DOCS.indexOf(docAtual) + passo;
    if (i >= 0 && i < DOCS.length) irPara(DOCS[i]);
  }
  $('#pagAnt').addEventListener('click', () => navegar(-1));
  $('#pagProx').addEventListener('click', () => navegar(1));

  // ---------- Teclado ----------
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      fecharMenu();
      if (editandoId) { const el = elDoItem(editandoId); if (el) $('.conteudo', el).blur(); else editandoId = null; return; }
      selecionar(null);
      escolherFerramenta('selecao');
      return;
    }
    const digitando = editandoId || e.target.closest('input, select, textarea, [contenteditable]');
    if (digitando) return;
    const tecla = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && !e.altKey) {
      if (tecla === 'z' && docAtual === 'mural') { e.preventDefault(); desfazer(); }
      if (tecla === 'd') { e.preventDefault(); irPara('mural'); pedirFoto(); }
      if (e.shiftKey && (e.code === 'BracketRight' || e.code === 'BracketLeft')) { e.preventDefault(); reordenar(e.code === 'BracketRight' ? 1 : -1); }
      return;
    }
    if (e.altKey) return;
    if (docAtual === 'mural' && selId) {
      const item = acharItem(selId);
      if ((e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); excluirSelecionado(); return; }
      if (e.key === 'Enter' && item && item.tipo === 'texto') { e.preventDefault(); editar(selId); return; }
      const setas = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      if (setas[e.key] && item) {
        e.preventDefault();
        const passo = e.shiftKey ? 2 : 0.5;
        mudar(() => { item.x = arred(item.x + setas[e.key][0] * passo); item.y = arred(item.y + setas[e.key][1] * passo); });
        return;
      }
    }
    const atalhos = { v: 'selecao', t: 'texto', f: 'imagem', p: 'pato', h: 'mao', z: 'zoom' };
    if (atalhos[tecla]) escolherFerramenta(atalhos[tecla]);
    else if (tecla === 'w') alternarGuias();
  });

  window.addEventListener('hashchange', () => irPara(location.hash.slice(1)));
  if (document.fonts) document.fonts.ready.then(() => crescerTextos());

  // ---------- Início ----------
  $('#quacks').textContent = quacks;
  montarFormularioCarteirinha();
  const perfilSalvo = ler('conselho-perfil', null);
  if (carts.equipe.cargo === C.PADRAO.cargo && L.PERFIS[perfilSalvo]) aplicarPerfilNaCarteirinha(perfilSalvo);
  else renderCarteirinha();
  renderQuiz();
  renderBingo();
  renderMural();
  irPara(DOCS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'capa');
})();
