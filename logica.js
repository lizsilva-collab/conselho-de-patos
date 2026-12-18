// Lógica pura do site (sem DOM): conselhos do oráculo, quiz, bingo,
// pré-comprovação e validação do mural. Testada em tests/logica.test.js.
(function (raiz, fabrica) {
  const modulo = fabrica();
  if (typeof module === 'object' && module.exports) module.exports = modulo;
  else raiz.Logica = modulo;
})(this, function () {
  'use strict';

  // ---------- Oráculo ----------
  const CONSELHOS = [
    'Se a viúva apareceu, não chore: ajuste o tracking em -10 e siga em frente.',
    'Órfã no topo da página é um sinal. Volte um parágrafo e reflita.',
    'O cliente vai pedir para aumentar o logo. Deixe o espaço agora e ganhe paz depois.',
    'Estilo de parágrafo é amor. Formatação local é paixão passageira.',
    'Nunca confie num arquivo chamado "final_final_agora_vai.indd".',
    'Antes de exportar, rode a pré-comprovação. O pato já viu coisas.',
    'Fonte faltando é o universo pedindo para você conversar com o cliente.',
    'Ctrl+Z é terapia. Use sem moderação.',
    'O + vermelho do texto em excesso não some se você fingir que não viu.',
    'Sangria de 3 mm salva relacionamentos com a gráfica.',
    'Imagem em 72 dpi no impresso: o pato não aprova. A gráfica também não.',
    'Alinhe à grade de linha de base e sinta a paz interior.',
    'GREP resolve. Se não resolveu, ainda não tem GREP suficiente.',
    'Espaço duplo depois do ponto tem cura: Localizar/Alterar, sem julgamentos.',
    'Hífen manual no meio do parágrafo é bomba-relógio para a próxima revisão.',
    'Empacote o arquivo hoje. Amanhã o link estará quebrado.',
    'Justificado sem hifenização? Prepare o barco: vêm aí os rios brancos.',
    'Preto de registro no texto só se você quiser conhecer a gráfica pessoalmente.',
    'Todo "último ajuste" do cliente vem acompanhado de mais três.',
    'Respire. Agrupe. Bloqueie. Só então mexa.',
    'A camada oculta que você esqueceu vai aparecer no PDF da diretoria. Sempre.',
    'Se travou, salve. Se não travou, salve também.',
    'Quack. (Tradução livre: use estilos de objeto.)',
    'Kerning bom é invisível. Kerning ruim aparece até na miniatura do WhatsApp.',
    'Mais de três famílias de fonte na página? O pato pede calma.',
    'Página-mestre bem feita é feitiço de proteção para 200 páginas.',
    'Pediram "algo mais clean"? Apague uma coisa e aguarde em silêncio.',
    'Tabela colada do Excel: abra com fé e com estilos de célula.',
    'O "só muda uma vírgula" refluiu 40 páginas. Confira tudo.',
    'Converta o RGB antes que a gráfica converta por você.',
    'Aperte W e veja a página sem guias. Às vezes a verdade dói.',
    'Hoje é dia de entrelinha generosa. Deixe o texto respirar.',
    'Capitular bonita merece uma fonte que tenha acentos.',
    'Antes de culpar o InDesign, confira se a camada está bloqueada.',
    'Sumário automático: um minuto para configurar, uma vida de gratidão.',
    'Arquivo de 2 GB? Tem um PSD de 80 camadas escondido aí.',
    'Nunca é só um PDF. É PDF/X, PDF para web e "manda em Word também?".',
    'O pato não erra a margem. O pato usa guias.',
    'Duas casas decimais no tamanho da fonte não fazem de você uma pessoa precisa. Fazem de você uma pata teimosa.',
    'Quando o texto não cabe, a culpa é do texto. Quando a imagem não cabe, a culpa é do texto também.',
    'Nomeie as camadas. Seu eu do futuro vai te mandar figurinha de agradecimento.',
    'Ligue as molduras de texto antes de importar. Pata prevenida nada tranquila.',
    'Fechamento do ano: o único dia em que o prazo não é ontem.',
    'Script bom é aquele que você escreveu uma vez e esqueceu que existe.',
    'Se o cliente diz "tanto faz", ele vai ter uma opinião muito forte na terceira prova.',
  ];

  // Sorteia um conselho diferente do anterior (evita repetir duas vezes seguidas).
  function sortearConselho(anterior, aleatorio) {
    const r = aleatorio || Math.random;
    if (CONSELHOS.length < 2) return 0;
    let i = Math.floor(r() * CONSELHOS.length);
    if (i === anterior) i = (i + 1 + Math.floor(r() * (CONSELHOS.length - 1))) % CONSELHOS.length;
    if (i === anterior) i = (i + 1) % CONSELHOS.length;
    return i;
  }

  // ---------- Quiz ----------
  const ORDEM_PERFIS = ['automacao', 'meio', 'figurinha', 'voo'];

  const PERFIS = {
    automacao: {
      nome: 'Mestre da Automação',
      apelido: 'Pata-Script',
      emoji: '🤖',
      cor: '#3B82F6',
      descricao: 'Você olha uma tarefa repetida e já vê um GREP. Estilos aninhados, scripts, variáveis de texto: o seu InDesign trabalha sozinho enquanto você toma café.',
      superpoder: 'Diagramar 300 páginas com três cliques e um script.',
      kryptonita: 'Cliente que manda o texto em PDF escaneado de lado.',
      conselho: 'Documente os seus scripts. O conselho inteiro depende de você.',
    },
    meio: {
      nome: 'Se desdobra para fazer tudo em meio período',
      apelido: 'Pata-Polvo',
      emoji: '🐙',
      cor: '#F97316',
      descricao: 'Ninguém entende como, mas em quatro horas você diagrama, revisa, responde e-mail, exporta e ainda pergunta se alguém precisa de ajuda.',
      superpoder: 'Dobrar o tempo. Literalmente: oito asas.',
      kryptonita: 'Reunião marcada para depois do seu expediente.',
      conselho: 'Você não precisa provar nada. Deixe uma asa livre para descansar.',
    },
    figurinha: {
      nome: 'Alimenta o grupo com figurinhas',
      apelido: 'Embaixadora do Quack',
      emoji: '🦆',
      cor: '#EC4899',
      descricao: 'Você é a cola emocional do conselho. Prazo apertado? Figurinha. Cliente pediu o logo maior? Figurinha. Deu certo? Três figurinhas.',
      superpoder: 'Transformar crise em meme em menos de 4 segundos.',
      kryptonita: 'Limite de armazenamento do celular.',
      conselho: 'Nunca pare. Mas faça uma figurinha de cada colega até o fim da chamada.',
    },
    voo: {
      nome: 'Organiza a agenda, os clientes e os prazos',
      apelido: 'Pata Mestre de Voo',
      emoji: '🛫',
      cor: '#8B5CF6',
      descricao: 'Você está na torre de controle do Conselho: monta a agenda da equipe, alinha cada cliente, participa de todas as reuniões e sabe de cor quando vence cada prazo. Se a equipe decola no horário, foi você quem liberou a pista.',
      superpoder: 'Encaixar três reuniões, dois alinhamentos com cliente e um prazo na mesma terça, sem atrasar ninguém.',
      kryptonita: 'Reunião que poderia ter sido um e-mail (e prazo combinado sem passar por você).',
      conselho: 'Bloqueie uma hora só sua na agenda. A pata autoriza o pouso.',
    },
  };

  const PERGUNTAS = [
    {
      texto: 'Chegou um relatório de 300 páginas. Seu primeiro movimento é:',
      opcoes: [
        { texto: 'Abrir o painel de scripts e preparar um GREP para tudo.', perfil: 'automacao' },
        { texto: 'Começar já, enquanto responde e-mail, revisa uma prova e fecha outro job.', perfil: 'meio' },
        { texto: 'Mandar no grupo a figurinha da pata desmaiando.', perfil: 'figurinha' },
        { texto: 'Montar o cronograma, marcar o alinhamento com o cliente e distribuir os prazos.', perfil: 'voo' },
      ],
    },
    {
      texto: 'O cliente mandou "texto_final_v7_AGORA_SIM.docx". Você:',
      opcoes: [
        { texto: 'Roda o script de limpeza e o texto entra formatado em 3 segundos.', perfil: 'automacao' },
        { texto: 'Encaixa no layout em 15 minutos, porque o expediente acaba às 13h.', perfil: 'meio' },
        { texto: 'Responde com a figurinha "confia".', perfil: 'figurinha' },
        { texto: 'Alinha com o cliente que é a última versão e atualiza o prazo na agenda.', perfil: 'voo' },
      ],
    },
    {
      texto: 'Seu painel favorito do InDesign:',
      opcoes: [
        { texto: 'Janela > Utilitários > Scripts.', perfil: 'automacao' },
        { texto: 'Todos abertos ao mesmo tempo, em dois monitores.', perfil: 'meio' },
        { texto: 'A área de transferência, cheia de figurinha copiada.', perfil: 'figurinha' },
        { texto: 'A agenda compartilhada da equipe, aberta do lado do InDesign.', perfil: 'voo' },
      ],
    },
    {
      texto: 'Na reunião de pauta, você é a pessoa que:',
      opcoes: [
        { texto: 'Pergunta: "isso não dá para automatizar?"', perfil: 'automacao' },
        { texto: 'Entra no meio, vindo de outra tarefa, e sai sabendo tudo.', perfil: 'meio' },
        { texto: 'Reage a cada fala com um emoji diferente.', perfil: 'figurinha' },
        { texto: 'Marcou a reunião, trouxe a pauta e já saiu com o prazo de cada cliente.', perfil: 'voo' },
      ],
    },
    {
      texto: 'Seu maior medo:',
      opcoes: [
        { texto: 'Fazer a mesma tarefa manual duas vezes.', perfil: 'automacao' },
        { texto: 'Uma reunião marcada para as 17h.', perfil: 'meio' },
        { texto: 'O celular avisar que a memória está cheia.', perfil: 'figurinha' },
        { texto: 'Três prazos no mesmo dia e ninguém avisou a agenda.', perfil: 'voo' },
      ],
    },
    {
      texto: 'Um "ajuste rapidinho" chega às 11h55. Você:',
      opcoes: [
        { texto: 'Já tem um estilo pronto que resolve em um clique.', perfil: 'automacao' },
        { texto: 'Resolve, revisa outra prova e ainda fecha outro job até as 13h.', perfil: 'meio' },
        { texto: 'Manda a figurinha da pata correndo e vai resolver.', perfil: 'figurinha' },
        { texto: 'Alinha com o cliente, encaixa no cronograma e avisa a equipe do novo prazo.', perfil: 'voo' },
      ],
    },
    {
      texto: 'Na chamada de fechamento do ano, você:',
      opcoes: [
        { texto: 'Programou a playlist para tocar sozinha a noite toda.', perfil: 'automacao' },
        { texto: 'Entrou, organizou o amigo secreto e saiu para outra reunião.', perfil: 'meio' },
        { texto: 'Está fazendo figurinha de cada careta que aparece na câmera.', perfil: 'figurinha' },
        { texto: 'Mandou o convite da chamada, fez a pauta e controlou o tempo de cada fala.', perfil: 'voo' },
      ],
    },
  ];

  function contarPerfis(respostas) {
    const contagem = {};
    ORDEM_PERFIS.forEach((p) => { contagem[p] = 0; });
    (respostas || []).forEach((p) => { if (p in contagem) contagem[p] += 1; });
    return contagem;
  }

  // Perfil com mais respostas. Empate: vence o que apareceu por último entre os empatados
  // (a última resposta desempata, o que deixa o resultado menos "de fábrica").
  function resultadoQuiz(respostas) {
    const contagem = contarPerfis(respostas);
    const maximo = Math.max(...ORDEM_PERFIS.map((p) => contagem[p]));
    if (maximo === 0) return null;
    const empatados = ORDEM_PERFIS.filter((p) => contagem[p] === maximo);
    if (empatados.length === 1) return empatados[0];
    for (let i = respostas.length - 1; i >= 0; i -= 1) {
      if (empatados.includes(respostas[i])) return respostas[i];
    }
    return empatados[0];
  }

  function embaralhar(lista, aleatorio) {
    const r = aleatorio || Math.random;
    const copia = lista.slice();
    for (let i = copia.length - 1; i > 0; i -= 1) {
      const j = Math.floor(r() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
  }

  // ---------- Bingo ----------
  const CENTRO_BINGO = 'PATA LIVRE';
  const FRASES_BINGO = [
    'Pode aumentar o logo?',
    'Fonte faltando',
    'Link de imagem quebrado',
    'final_final2.indd',
    'Texto em excesso (+ vermelho)',
    'Viúva no fim da coluna',
    'Texto mudou depois de aprovado',
    'Manda em Word também?',
    'Imagem do Google em 72 dpi',
    'Alguém usou espaço duplo',
    'RGB no material impresso',
    'Esqueceu a sangria',
    'Ajuste rapidinho às 17h55',
    'Deixa mais clean',
    'Muda tudo para Arial',
    'InDesign fechou sem salvar',
    'Consegue mandar hoje ainda?',
    'Hífen errado no título',
    'Tabela colada do Excel',
    'Revisão veio em foto do papel',
    'O branco não era branco',
    'Figurinha de pata no grupo',
    'Comic Sans apareceu',
    'Cliente achou um erro na gráfica',
    'Pediram "só um ajustezinho"',
    'Ninguém sabe qual é a versão certa',
  ];

  function novaCartela(aleatorio) {
    const frases = embaralhar(FRASES_BINGO, aleatorio).slice(0, 24);
    frases.splice(12, 0, CENTRO_BINGO);
    return frases;
  }

  const LINHAS_BINGO = (function () {
    const linhas = [];
    for (let i = 0; i < 5; i += 1) {
      linhas.push([0, 1, 2, 3, 4].map((c) => i * 5 + c)); // linha
      linhas.push([0, 1, 2, 3, 4].map((l) => l * 5 + i)); // coluna
    }
    linhas.push([0, 6, 12, 18, 24]);
    linhas.push([4, 8, 12, 16, 20]);
    return linhas;
  })();

  // marcadas: lista de 25 booleanos. O centro (12) conta sempre como marcado.
  // Devolve as linhas completas (cada uma é a lista de índices).
  function linhasCompletas(marcadas) {
    const ok = (i) => i === 12 || Boolean(marcadas[i]);
    return LINHAS_BINGO.filter((linha) => linha.every(ok));
  }

  // ---------- Mural ----------
  const TIPOS = ['texto', 'imagem', 'pato'];
  const FONTES = ['editorial', 'sans', 'marcador', 'maquina', 'comic'];
  const COR_VALIDA = /^#[0-9a-fA-F]{6}$/;

  // Pré-comprovação de brincadeira, mas com critérios reais.
  function preflight(itens) {
    const erros = [];
    const lista = itens || [];
    if (!lista.some((i) => i.tipo === 'pato')) erros.push('Página sem nenhuma pata');
    const vazias = lista.filter((i) => i.tipo === 'texto' && !String(i.texto || '').trim()).length;
    if (vazias) erros.push(vazias === 1 ? '1 moldura de texto vazia' : vazias + ' molduras de texto vazias');
    const fora = lista.filter((i) => i.x < 0 || i.y < 0 || i.x + i.l > 100 || i.y + i.a > 100).length;
    if (fora) erros.push(fora === 1 ? '1 objeto passando da página' : fora + ' objetos passando da página');
    if (lista.some((i) => i.tipo === 'texto' && i.fonte === 'comic')) erros.push('Comic Sans detectada (a pata está vendo)');
    return erros;
  }

  function limitar(n, min, max, padrao) {
    const v = Number(n);
    if (!Number.isFinite(v)) return padrao;
    return Math.min(max, Math.max(min, v));
  }

  // Confere um mural vindo de arquivo (Abrir) ou do navegador e devolve uma cópia limpa.
  // Lança erro se o formato não for de mural. Só aceita imagens embutidas (data:image/...).
  function validarMural(dados) {
    if (!dados || typeof dados !== 'object' || !Array.isArray(dados.paginas)) {
      throw new Error('Este arquivo não é um mural do Conselho de Patos.');
    }
    const paginas = dados.paginas.slice(0, 50).map((pagina) => {
      const itens = Array.isArray(pagina && pagina.itens) ? pagina.itens : [];
      return {
        itens: itens.filter((i) => i && TIPOS.includes(i.tipo)).slice(0, 200).map((i, n) => {
          const item = {
            id: typeof i.id === 'string' && i.id ? i.id.slice(0, 40) : 'i' + n + '-' + Date.now(),
            tipo: i.tipo,
            x: limitar(i.x, -50, 150, 10),
            y: limitar(i.y, -50, 150, 10),
            l: limitar(i.l, 2, 200, 30),
            a: limitar(i.a, 2, 200, 20),
            rot: limitar(i.rot, -180, 180, 0),
          };
          if (i.tipo === 'texto') {
            item.texto = String(i.texto || '').slice(0, 5000);
            item.cor = COR_VALIDA.test(i.cor) ? i.cor : '#1a1a1a';
            item.fonte = FONTES.includes(i.fonte) ? i.fonte : 'editorial';
            item.tam = limitar(i.tam, 6, 200, 24);
            item.fundo = COR_VALIDA.test(i.fundo) ? i.fundo : '';
          }
          if (i.tipo === 'imagem') {
            item.src = typeof i.src === 'string' && /^data:image\/(png|jpeg|gif|webp);base64,/.test(i.src) ? i.src : '';
          }
          return item;
        }),
      };
    });
    if (!paginas.length) paginas.push({ itens: [] });
    return { versao: 1, paginas };
  }

  return {
    CONSELHOS, sortearConselho,
    ORDEM_PERFIS, PERFIS, PERGUNTAS, contarPerfis, resultadoQuiz, embaralhar,
    FRASES_BINGO, CENTRO_BINGO, novaCartela, linhasCompletas,
    FONTES, preflight, validarMural,
  };
});
