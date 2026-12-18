// Carteirinha do Conselho: desenho da pata personalizada e do cartão, em SVG puro (sem DOM).
// O mesmo SVG aparece na tela e vira PNG para baixar. Testado em tests/logica.test.js.
(function (raiz, fabrica) {
  const modulo = fabrica();
  if (typeof module === 'object' && module.exports) module.exports = modulo;
  else raiz.Carteirinha = modulo;
})(this, function () {
  'use strict';

  const OPCOES = {
    foto: [
      { id: 'desenho', nome: 'Desenho (monte abaixo)' },
      { id: 'cacheada', nome: 'Cacheada de óculos' },
      { id: 'franjinha', nome: 'Franjinha' },
      { id: 'rosa', nome: 'Cabelo rosa' },
      { id: 'mechas', nome: 'Mechas rosa' },
      { id: 'selfie', nome: 'Selfie de festa' },
    ],
    cabelo: [
      { id: 'cacheado', nome: 'Longo cacheado' },
      { id: 'liso', nome: 'Longo liso' },
      { id: 'franja', nome: 'Franjinha' },
      { id: 'meiopreso', nome: 'Meio preso' },
      { id: 'curto', nome: 'Curto' },
      { id: 'raiz', nome: 'Pata raiz' },
    ],
    corCabelo: [
      { id: '#2e1a10', nome: 'Castanho escuro' },
      { id: '#5a3520', nome: 'Castanho' },
      { id: '#141414', nome: 'Preto' },
      { id: '#e85a9f', nome: 'Rosa' },
      { id: '#b4532a', nome: 'Ruivo' },
      { id: '#e2b65a', nome: 'Loiro' },
      { id: '#7c4dcc', nome: 'Roxo' },
      { id: '#a3a7ad', nome: 'Grisalho' },
    ],
    mechas: [
      { id: 'nenhuma', nome: 'Sem mechas' },
      { id: 'rosa', nome: 'Mechas rosa' },
      { id: 'loiras', nome: 'Mechas loiras' },
      { id: 'roxas', nome: 'Mechas roxas' },
    ],
    olhos: [
      { id: 'piscadinha', nome: 'Piscadinha' },
      { id: 'abertos', nome: 'Olhos abertos' },
    ],
    oculos: [
      { id: 'pretos', nome: 'Pretos' },
      { id: 'transparentes', nome: 'Transparentes' },
      { id: 'redondos', nome: 'Redondos dourados' },
      { id: 'nenhum', nome: 'Sem óculos' },
    ],
    pose: [
      { id: 'paz', nome: 'Paz e amor' },
      { id: 'bochechas', nome: 'Mãos no rosto' },
      { id: 'nenhuma', nome: 'Sem pose' },
    ],
    joias: [
      { id: 'nenhuma', nome: 'Nenhuma' },
      { id: 'brinco', nome: 'Brinco de cruz' },
      { id: 'colar', nome: 'Colar de coração' },
      { id: 'ambos', nome: 'Brinco e colar' },
    ],
    acessorio: [
      { id: 'nenhum', nome: 'Nada' },
      { id: 'fone', nome: 'Fone de reunião' },
      { id: 'coroa', nome: 'Coroa' },
      { id: 'laco', nome: 'Laço' },
      { id: 'bigode', nome: 'Bigode' },
    ],
    roupa: [
      { id: 'preta', nome: 'Moletom preto' },
      { id: 'listrada', nome: 'Listrada' },
      { id: 'branca', nome: 'Camisa branca' },
      { id: 'oncinha', nome: 'Oncinha' },
      { id: 'rosa', nome: 'Rosa' },
    ],
    fundo: [
      { id: '#ffd6e8', nome: 'Rosa' },
      { id: '#fff1b8', nome: 'Amarelo' },
      { id: '#d9ecff', nome: 'Azul' },
      { id: '#e9ddff', nome: 'Lilás' },
      { id: '#d7f5e3', nome: 'Verde' },
    ],
    tipo: [
      { id: 'equipe', nome: 'Integrante da equipe' },
      { id: 'honoraria', nome: 'Membro honorário' },
    ],
    tratamento: [
      { id: 'pata', nome: 'Pata honorária' },
      { id: 'pato', nome: 'Pato honorário' },
    ],
  };

  const PADRAO = {
    foto: 'desenho', tipo: 'equipe', tratamento: 'pata', nome: '', cargo: 'Integrante do Conselho', cargoSub: 'Conselho de Patos',
    descricao: '', cabelo: 'cacheado', corCabelo: '#2e1a10', mechas: 'nenhuma', olhos: 'piscadinha',
    oculos: 'pretos', pose: 'paz', joias: 'nenhuma', acessorio: 'nenhum', roupa: 'preta', fundo: '#ffd6e8',
  };

  const TRATAMENTO = {
    pata: { titulo: 'Pata honorária', descricao: 'Convidada especial do Conselho', desde: 'HONORÁRIA DESDE' },
    pato: { titulo: 'Pato honorário', descricao: 'Convidado especial do Conselho', desde: 'HONORÁRIO DESDE' },
  };

  function escapar(texto) {
    return String(texto).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function cortar(texto, max) {
    const t = String(texto || '').trim().replace(/\s+/g, ' ');
    return t.length > max ? t.slice(0, max - 1).trimEnd() + '…' : t;
  }

  // Aceita só valores conhecidos; o resto volta ao padrão. Serve para o que vem do navegador.
  function normalizar(dados) {
    const d = dados && typeof dados === 'object' ? dados : {};
    const certo = {};
    Object.keys(OPCOES).forEach((campo) => {
      certo[campo] = OPCOES[campo].some((o) => o.id === d[campo]) ? d[campo] : PADRAO[campo];
    });
    const texto = (campo, max) => cortar(typeof d[campo] === 'string' ? d[campo] : '', max);
    certo.nome = texto('nome', 40);
    certo.cargo = texto('cargo', 40) || PADRAO.cargo;
    certo.cargoSub = texto('cargoSub', 60) || PADRAO.cargoSub;
    certo.descricao = texto('descricao', 50);
    return certo;
  }

  // Número fixo para cada nome (o mesmo nome sempre dá o mesmo número).
  function numeroMembro(nome, honoraria) {
    let h = 7;
    for (const c of String(nome || 'pata').toLowerCase()) h = (h * 31 + c.codePointAt(0)) % 9973;
    return String(h).padStart(4, '0') + (honoraria ? '-H26' : '-26');
  }

  // Cargo e linha de baixo do cartão, conforme o tipo.
  function cargoDoCartao(d) {
    if (d.tipo === 'honoraria') {
      const t = TRATAMENTO[d.tratamento];
      return { titulo: t.titulo, sub: d.descricao || t.descricao, desde: t.desde };
    }
    return { titulo: d.cargo, sub: d.cargoSub, desde: 'INTEGRANTE DESDE' };
  }

  // ---------- Desenho da pata (quadro de 200 x 200) ----------
  const CORES_ROUPA = { preta: '#1f1f1f', branca: '#f6f6f6', rosa: '#f3a3c6' };
  const CORES_MECHAS = { rosa: '#f06bb0', loiras: '#ecc66e', roxas: '#9b6bff' };
  const AMARELO = 'url(#cp-pelucia)';

  const linha = (d, cor, largura, extra) => `<path d="${d}" stroke="${cor}" stroke-width="${largura}" fill="none" stroke-linecap="round" stroke-linejoin="round"${extra || ''}/>`;

  // Contorno ondulado (para cabelo cacheado): círculos ao redor de uma elipse.
  function nuvem(cx, cy, rx, ry, raio, passos, cor, deAte) {
    const [de, ate] = deAte || [0, 360];
    let s = `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${cor}"/>`;
    for (let i = 0; i <= passos; i += 1) {
      const a = ((de + (ate - de) * (i / passos)) * Math.PI) / 180;
      const x = (cx + rx * Math.cos(a)).toFixed(1);
      const y = (cy + ry * Math.sin(a)).toFixed(1);
      s += `<circle cx="${x}" cy="${y}" r="${raio}" fill="${cor}"/>`;
    }
    return s;
  }

  // Fios de cabelo: uma camada mais escura e outra mais clara por cima da cor.
  function fios(caminhos, claro) {
    const cor = claro ? 'rgba(255,255,255,.22)' : 'rgba(0,0,0,.25)';
    return caminhos.map((c) => linha(c, cor, 2)).join('');
  }

  const CACHOS = [
    'M40 120 q-6 8 0 16 q6 8 0 16', 'M30 150 q-6 8 0 16 q6 8 0 16', 'M52 160 q-6 8 0 16 q6 8 0 16',
    'M160 120 q6 8 0 16 q-6 8 0 16', 'M170 150 q6 8 0 16 q-6 8 0 16', 'M148 160 q6 8 0 16 q-6 8 0 16',
    'M60 50 q8 -4 14 2', 'M120 46 q8 -2 14 4', 'M88 40 q8 -4 14 0',
  ];

  function cabeloTras(d) {
    const c = d.corCabelo;
    switch (d.cabelo) {
      case 'cacheado':
        return nuvem(100, 116, 70, 82, 15, 22, c) + fios(CACHOS);
      case 'liso':
        return `<path d="M42 100 Q40 38 100 36 Q160 38 158 100 L168 200 L32 200 Z" fill="${c}"/>`
          + fios(['M48 120 L42 196', 'M58 130 L54 198', 'M152 120 L158 196', 'M142 130 L146 198']);
      case 'franja':
        return `<path d="M42 100 Q38 38 100 36 Q162 38 158 100 Q170 128 160 156 Q172 182 160 200 L40 200 Q28 182 40 156 Q30 128 42 100 Z" fill="${c}"/>`
          + fios(['M44 130 q-6 14 0 28 q6 14 0 28', 'M156 130 q6 14 0 28 q-6 14 0 28']);
      case 'meiopreso':
        return nuvem(100, 120, 62, 80, 13, 20, c, [-20, 200])
          + `<circle cx="100" cy="36" r="17" fill="${c}"/>` + fios(CACHOS.slice(0, 6));
      case 'curto':
        return `<path d="M44 100 Q42 38 100 36 Q158 38 156 100 L158 140 Q150 150 140 140 L60 140 Q50 150 42 140 Z" fill="${c}"/>`;
      default:
        return '';
    }
  }

  function roupa(d) {
    const ombros = 'M28 200 Q30 158 72 150 Q100 160 128 150 Q170 158 172 200 Z';
    const preench = d.roupa === 'listrada' ? 'url(#cp-listras)' : d.roupa === 'oncinha' ? 'url(#cp-onca)' : CORES_ROUPA[d.roupa];
    let s = '<ellipse cx="100" cy="146" rx="20" ry="12" fill="#F2C12E"/>'
      + `<path d="${ombros}" fill="${preench}" stroke="rgba(0,0,0,.35)" stroke-width="1.5"/>`;
    if (d.roupa === 'branca') s += '<path d="M78 151 L100 172 L92 150 Z M122 151 L100 172 L108 150 Z" fill="#fff" stroke="#cfcfcf" stroke-width="1.5"/>';
    if (d.roupa === 'preta') s += linha('M76 151 Q100 166 124 151', '#3a3a3a', 3);
    if (d.roupa === 'oncinha') s += linha('M74 151 Q100 164 126 151', '#f39ac0', 5);
    if (d.roupa === 'listrada') s += linha('M76 151 Q100 164 124 151', '#1c1c1c', 4);
    if (d.joias === 'colar' || d.joias === 'ambos') {
      s += linha('M82 152 Q100 160 118 152', '#f7b6d2', 3)
        + '<path d="M100 166 l-5 -5 a3 3 0 0 1 5 -3 a3 3 0 0 1 5 3 Z" fill="#e8358f"/>';
    }
    return s;
  }

  function rosto(d) {
    let s = `<ellipse cx="100" cy="100" rx="55" ry="51" fill="${AMARELO}"/>`;
    // bochechas
    s += '<ellipse cx="66" cy="116" rx="11" ry="7.5" fill="url(#cp-blush)"/><ellipse cx="134" cy="116" rx="11" ry="7.5" fill="url(#cp-blush)"/>';
    // olho esquerdo (sempre aberto)
    s += olhoAberto(78);
    s += d.olhos === 'piscadinha'
      ? linha('M111 99 Q122 106 133 99', '#1d1d1d', 3) + linha('M114 102 L111 107 M119 104 L118 109 M125 104 L126 109 M130 102 L133 106', '#1d1d1d', 1.8)
      : olhoAberto(122, true);
    // sobrancelhas
    const sob = d.cabelo === 'raiz' ? '#7a5a10' : d.corCabelo;
    s += linha('M67 85 Q77 79 89 83', sob, 3.2) + linha('M111 83 Q123 79 133 85', sob, 3.2);
    // bico
    s += '<path d="M78 117 Q100 105 122 117 Q127 126 113 130 Q100 133 87 130 Q73 126 78 117 Z" fill="url(#cp-bico)"/>'
      + '<path d="M86 129 Q100 139 114 129 Q100 134 86 129 Z" fill="#D9620A"/>'
      + '<circle cx="95" cy="114" r="1.3" fill="#B85000"/><circle cx="105" cy="114" r="1.3" fill="#B85000"/>'
      + '<ellipse cx="95" cy="112" rx="7" ry="2.2" fill="#fff" opacity=".45"/>';
    if (d.acessorio === 'bigode') {
      s += '<path d="M80 127 Q90 119 100 126 Q110 119 120 127 Q112 134 100 130 Q88 134 80 127 Z" fill="#4a2c18"/>';
    }
    return s;
  }

  function olhoAberto(cx, direito) {
    const lado = direito ? 1 : -1;
    const canto = cx + lado * 10;
    return `<ellipse cx="${cx}" cy="99" rx="9" ry="10.5" fill="url(#cp-olho)"/>`
      + `<circle cx="${cx + 3}" cy="95" r="3.3" fill="#fff"/><circle cx="${cx - 3}" cy="103" r="1.5" fill="#fff" opacity=".8"/>`
      + linha(`M${cx - 10} 93 Q${cx} 85 ${cx + 10} 93`, '#1d1d1d', 2.6)
      + linha(`M${canto} 93 l${lado * 5} -4 M${canto - lado * 3} 90 l${lado * 4} -5 M${canto - lado * 7} 88 l${lado * 2} -5`, '#1d1d1d', 1.8);
  }

  function cabeloFrente(d) {
    const c = d.corCabelo;
    let s = '';
    switch (d.cabelo) {
      case 'cacheado':
        s = `<path d="M46 102 Q44 50 100 44 Q156 50 154 102 Q146 70 120 62 Q104 72 84 64 Q60 72 46 102 Z" fill="${c}"/>`
          + [[44, 104], [40, 124], [42, 146], [40, 168], [46, 190], [156, 104], [160, 124], [158, 146], [160, 168], [154, 190]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="12" fill="${c}"/>`).join('')
          + fios(['M60 80 q10 -16 30 -18', 'M110 60 q22 4 34 24', 'M38 120 q-4 8 2 14', 'M162 120 q4 8 -2 14']);
        break;
      case 'liso':
        s = `<path d="M46 104 Q46 44 100 40 Q158 44 156 106 Q150 74 128 60 Q96 58 70 74 Q54 84 46 104 Z" fill="${c}"/>`
          + `<path d="M47 96 Q38 140 46 200 L60 200 Q52 150 57 110 Z" fill="${c}"/><path d="M153 96 Q162 140 154 200 L140 200 Q148 150 143 110 Z" fill="${c}"/>`
          + fios(['M60 82 Q90 56 136 62', 'M52 120 L50 196', 'M148 120 L150 196'], true);
        break;
      case 'franja':
        s = `<path d="M46 100 Q44 42 100 40 Q156 42 154 100 Q152 88 150 80 L50 80 Q48 88 46 100 Z" fill="${c}"/>`
          + `<path d="M47 96 Q38 140 46 200 L60 200 Q50 150 57 108 Z" fill="${c}"/><path d="M153 96 Q162 140 154 200 L140 200 Q150 150 143 108 Z" fill="${c}"/>`
          + fios(['M64 80 L62 56', 'M80 80 L80 50', 'M96 80 L97 48', 'M112 80 L114 49', 'M128 80 L131 54', 'M142 80 L146 62']);
        break;
      case 'meiopreso':
        s = `<path d="M48 98 Q50 52 100 48 Q150 52 152 98 Q140 66 100 62 Q60 66 48 98 Z" fill="${c}"/>`
          + '<ellipse cx="100" cy="50" rx="11" ry="4.5" fill="#e8358f"/>'
          + [[46, 112], [42, 134], [40, 156], [44, 178], [48, 198], [154, 112], [158, 134], [160, 156], [156, 178], [152, 198]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="12" fill="${c}"/>`).join('')
          + fios(['M60 86 Q76 58 98 52', 'M140 86 Q124 58 102 52', 'M84 64 Q92 54 99 50']);
        break;
      case 'curto':
        s = `<path d="M46 100 Q48 44 100 42 Q152 44 154 100 Q138 62 96 64 Q68 66 46 100 Z" fill="${c}"/>`
          + fios(['M62 82 Q80 60 110 58'], true);
        break;
      default:
        s = linha('M96 50 Q90 34 100 30 Q97 42 106 48', '#E8B800', 4);
    }
    if (d.mechas !== 'nenhuma' && d.cabelo !== 'raiz') {
      const m = CORES_MECHAS[d.mechas];
      const longas = ['cacheado', 'liso', 'franja', 'meiopreso'].includes(d.cabelo);
      s += linha('M70 70 Q86 56 104 54', m, 4.5, ' opacity=".9"') + linha('M118 56 Q136 62 146 80', m, 4.5, ' opacity=".9"');
      if (longas) {
        s += linha('M38 118 Q30 150 40 192', m, 4.5, ' opacity=".85"') + linha('M162 118 Q170 150 160 192', m, 4.5, ' opacity=".85"')
          + linha('M30 136 q-4 16 4 32', m, 3.5, ' opacity=".75"') + linha('M170 136 q4 16 -4 32', m, 3.5, ' opacity=".75"');
      }
    }
    return s;
  }

  function oculos(d) {
    if (d.oculos === 'pretos' || d.oculos === 'transparentes') {
      const traco = d.oculos === 'pretos' ? 'stroke="#141414" stroke-width="5.5"' : 'stroke="#efc9d6" stroke-width="5"';
      return `<g fill="rgba(255,255,255,.16)" ${traco}><rect x="61" y="85" width="36" height="30" rx="10"/><rect x="103" y="85" width="36" height="30" rx="10"/><path d="M97 98 Q100 95 103 98" fill="none"/></g>`
        + '<path d="M66 89 L74 89" stroke="#fff" stroke-width="2" opacity=".6"/>';
    }
    if (d.oculos === 'redondos') {
      return '<g fill="rgba(255,255,255,.16)" stroke="#c9a227" stroke-width="3.5"><circle cx="78" cy="100" r="17"/><circle cx="122" cy="100" r="17"/><path d="M95 98 Q100 94 105 98" fill="none"/></g>';
    }
    return '';
  }

  function brinco(d) {
    if (d.joias !== 'brinco' && d.joias !== 'ambos') return '';
    return '<circle cx="47" cy="122" r="2.5" fill="#d9dde2"/>' + linha('M47 125 L47 141 M42 130 L52 130', '#d9dde2', 2.6);
  }

  function mao(cx, cy, giro) {
    return `<g transform="rotate(${giro} ${cx} ${cy})"><ellipse cx="${cx}" cy="${cy + 10}" rx="13" ry="16" fill="${AMARELO}" stroke="#E0A800" stroke-width="1.5"/>`
      + `<ellipse cx="${cx}" cy="${cy}" rx="21" ry="14" fill="${AMARELO}" stroke="#E0A800" stroke-width="1.5"/>`
      + linha(`M${cx - 11} ${cy - 6} q4 -5 8 0 M${cx - 2} ${cy - 7} q4 -5 8 0 M${cx + 7} ${cy - 6} q4 -4 7 1`, '#D9A000', 1.8) + '</g>';
  }

  function pose(d) {
    if (d.pose === 'paz') {
      return linha('M150 160 L142 128', '#E0A800', 12) + linha('M160 160 L166 127', '#E0A800', 12)
        + linha('M150 160 L142 128', '#FFD84A', 9) + linha('M160 160 L166 127', '#FFD84A', 9)
        + `<ellipse cx="155" cy="166" rx="15" ry="13" fill="${AMARELO}" stroke="#E0A800" stroke-width="1.5"/>`
        + '<ellipse cx="146" cy="168" rx="7" ry="5" fill="#F7C531"/>';
    }
    if (d.pose === 'bochechas') return mao(70, 146, 28) + mao(130, 146, -28);
    return '';
  }

  function acessorio(d) {
    if (d.acessorio === 'fone') {
      return linha('M40 106 Q40 30 100 30 Q160 30 160 106', '#2b2b2b', 7)
        + '<rect x="31" y="94" width="18" height="30" rx="7" fill="#2b2b2b"/><rect x="151" y="94" width="18" height="30" rx="7" fill="#2b2b2b"/>'
        + linha('M41 120 Q46 146 74 144', '#2b2b2b', 4) + '<circle cx="76" cy="144" r="5" fill="#e8358f"/>';
    }
    if (d.acessorio === 'coroa') {
      return '<path d="M72 38 L78 12 L90 30 L100 8 L110 30 L122 12 L128 38 Z" fill="#FFC21A" stroke="#D99A00" stroke-width="2.5" stroke-linejoin="round"/>'
        + '<circle cx="100" cy="30" r="3.5" fill="#e8358f"/>';
    }
    if (d.acessorio === 'laco') {
      return '<path d="M144 54 L126 40 L128 68 Z M144 54 L162 40 L160 68 Z" fill="#e8358f"/><circle cx="144" cy="54" r="6" fill="#c41f72"/>';
    }
    return '';
  }

  function avatar(dadosBrutos) {
    const d = normalizar(dadosBrutos);
    return cabeloTras(d) + roupa(d) + rosto(d) + cabeloFrente(d) + oculos(d) + brinco(d) + pose(d) + acessorio(d);
  }

  const DEFS = '<defs>'
    + '<radialGradient id="cp-pelucia" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#FFE57A"/><stop offset=".55" stop-color="#FFD23F"/><stop offset="1" stop-color="#EDB21A"/></radialGradient>'
    + '<radialGradient id="cp-olho" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#4a2e1c"/><stop offset="1" stop-color="#120a05"/></radialGradient>'
    + '<radialGradient id="cp-blush"><stop offset="0" stop-color="#FF7C99" stop-opacity=".7"/><stop offset="1" stop-color="#FF7C99" stop-opacity="0"/></radialGradient>'
    + '<linearGradient id="cp-bico" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFA54A"/><stop offset="1" stop-color="#F07812"/></linearGradient>'
    + '<pattern id="cp-listras" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#1c1c1c"/><rect y="7" width="14" height="7" fill="#e9e9e9"/></pattern>'
    + '<pattern id="cp-onca" width="26" height="22" patternUnits="userSpaceOnUse"><rect width="26" height="22" fill="#e3d6c6"/>'
    + '<ellipse cx="6" cy="6" rx="4" ry="3" fill="#8a6a4a" stroke="#1a1a1a" stroke-width="2"/><ellipse cx="19" cy="15" rx="4" ry="3.2" fill="#8a6a4a" stroke="#1a1a1a" stroke-width="2"/>'
    + '<circle cx="19" cy="4" r="1.6" fill="#1a1a1a"/><circle cx="6" cy="17" r="1.6" fill="#1a1a1a"/></pattern>'
    + '<clipPath id="cp-cartao"><rect width="856" height="540" rx="30"/></clipPath>'
    + '<clipPath id="cp-foto"><rect x="40" y="140" width="250" height="300" rx="22"/></clipPath>'
    + '</defs>';

  // Caminho da foto no site (as fotos ficam em src/img/patas/).
  function caminhoFoto(id) {
    return OPCOES.foto.some((o) => o.id === id && id !== 'desenho') ? `img/patas/${id}.jpg` : '';
  }

  function avatarSvg(dados) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">${DEFS}${avatar(dados)}</svg>`;
  }

  // Código de barras de mentira, sempre igual para o mesmo número.
  function barras(numero) {
    let x = 330;
    let semente = Number(numero.replace(/\D/g, '')) || 1;
    const partes = [];
    while (x < 600) {
      semente = (semente * 16807) % 2147483647;
      const largura = 2 + (semente % 4);
      partes.push(`<rect x="${x}" y="412" width="${largura}" height="40" fill="#1a1a1a"/>`);
      x += largura + 2 + (semente % 3);
    }
    return partes.join('');
  }

  // fotoEmbutida: a foto já em data:image/jpeg (necessário para gerar o PNG, que não lê arquivos de fora).
  function cartaoSvg(dadosBrutos, fotoEmbutida) {
    const d = normalizar(dadosBrutos);
    const embutida = typeof fotoEmbutida === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(fotoEmbutida) ? fotoEmbutida : '';
    const foto = d.foto === 'desenho' ? '' : (embutida || caminhoFoto(d.foto));
    const retrato = foto
      ? `<image href="${foto}" x="40" y="140" width="250" height="300" preserveAspectRatio="xMidYMid slice" clip-path="url(#cp-foto)"/>`
      : `<g clip-path="url(#cp-foto)"><g transform="translate(25 160) scale(1.4)">${avatar(d)}</g></g>`;
    const honoraria = d.tipo === 'honoraria';
    const numero = numeroMembro(d.nome, honoraria);
    const cargo = cargoDoCartao(d);
    const serif = "Georgia, 'Times New Roman', serif";
    const sans = "'Segoe UI', Arial, sans-serif";
    const nome = escapar(d.nome || 'Seu nome aqui');
    const corTopo = honoraria ? '#5b21b6' : '#e8358f';
    const corRotulo = honoraria ? '#6d28d9' : '#e8358f';
    const subtitulo = honoraria ? 'Carteirinha honorária · 2026' : 'Carteirinha oficial de integrante · 2026';
    const rotulo = (x, y, t) => `<text x="${x}" y="${y}" font-family="${sans}" font-weight="700" font-size="15" fill="${corRotulo}" letter-spacing="2">${t}</text>`;
    const selo = honoraria
      ? '<g transform="translate(282 150) rotate(-12) scale(.85)"><circle r="52" fill="#FFC21A" stroke="#B8860B" stroke-width="3"/><circle r="43" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="4 4"/>'
        + `<text y="-6" text-anchor="middle" font-family="${sans}" font-weight="800" font-size="15" fill="#5b21b6">${d.tratamento === 'pato' ? 'HONORÁRIO' : 'HONORÁRIA'}</text>`
        + `<text y="16" text-anchor="middle" font-family="${serif}" font-size="22" fill="#5b21b6">★ 2026 ★</text></g>`
      : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 856 540" width="856" height="540">${DEFS}`
      + '<g clip-path="url(#cp-cartao)">'
      + '<rect width="856" height="540" fill="#fffdf8"/>'
      + `<rect width="856" height="112" fill="${corTopo}"/>`
      + '<path d="M0 112 L856 112" stroke="#1a1a1a" stroke-width="3"/>'
      + `<text x="40" y="64" font-family="${serif}" font-weight="900" font-size="42" fill="#fff" letter-spacing="1">CONSELHO DE PATOS</text>`
      + `<text x="42" y="94" font-family="${sans}" font-size="19" fill="#fbe7ff">${subtitulo}</text>`
      + `<rect x="752" y="30" width="62" height="54" rx="9" fill="#49021f" stroke="#ff3366" stroke-width="3"/><text x="783" y="68" text-anchor="middle" font-family="${sans}" font-weight="700" font-size="28" fill="#ff5c8a">Cp</text>`
      + `<rect x="40" y="140" width="250" height="300" rx="22" fill="${d.fundo}"/>`
      + retrato
      + '<rect x="40" y="140" width="250" height="300" rx="22" fill="none" stroke="#1a1a1a" stroke-width="3"/>'
      + selo
      + rotulo(330, 168, 'NOME')
      + `<text x="330" y="210" font-family="${serif}" font-weight="700" font-size="${d.nome.length > 20 ? 28 : 38}" fill="#1a1a1a">${nome}</text>`
      + rotulo(330, 256, 'CARGO')
      + `<text x="330" y="290" font-family="${serif}" font-weight="700" font-size="28" fill="#1a1a1a">${escapar(cargo.titulo)}</text>`
      + `<text x="330" y="316" font-family="${sans}" font-size="16" fill="#555">${escapar(cortar(cargo.sub, 52))}</text>`
      + rotulo(330, 362, 'Nº DE REGISTRO')
      + `<text x="330" y="392" font-family="${sans}" font-weight="700" font-size="22" fill="#1a1a1a">${numero}</text>`
      + rotulo(540, 362, cargo.desde)
      + `<text x="540" y="392" font-family="${sans}" font-weight="700" font-size="22" fill="#1a1a1a">2026</text>`
      + barras(numero)
      + `<text x="716" y="438" text-anchor="middle" font-family="'Segoe Script', 'Brush Script MT', cursive" font-size="26" fill="#1a1a1a" transform="rotate(-4 716 438)">Pato Oráculo</text>`
      + '<path d="M640 448 L796 448" stroke="#1a1a1a" stroke-width="1.5"/>'
      + `<text x="718" y="468" text-anchor="middle" font-family="${sans}" font-size="13" fill="#555">Presidência do Conselho</text>`
      + `<text x="40" y="500" font-family="${sans}" font-size="14" fill="#777">Válida enquanto houver relatório feio para analisar. Uso pessoal e intransferível de quack.</text>`
      + `<rect x="0" y="516" width="856" height="24" fill="${honoraria ? '#FFC21A' : '#f4b400'}"/>`
      + '</g>'
      + '<rect x="1.5" y="1.5" width="853" height="537" rx="29" fill="none" stroke="#1a1a1a" stroke-width="3"/>'
      + '</svg>';
  }

  return { OPCOES, PADRAO, TRATAMENTO, caminhoFoto, normalizar, numeroMembro, cargoDoCartao, escapar, avatarSvg, cartaoSvg };
});
