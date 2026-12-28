(function () {
  'use strict';

  const JOGOS = window.IGOTECA_JOGOS || [];
  const CATEGORIAS = window.IGOTECA_CATEGORIAS || {};
  for (const j of JOGOS) {
    for (const c of j.categorias || []) if (!CATEGORIAS[c]) console.warn(`Igoteca: categoria desconhecida "${c}" em ${j.id}`);
  }
  const categorias = (j) => (j.categorias || []).filter((c) => CATEGORIAS[c]);
  const textoCategorias = (j) => {
    const [um = '', ...resto] = categorias(j).map((c, i) => (i ? CATEGORIAS[c].toLowerCase() : CATEGORIAS[c]));
    return resto.length ? `${[um, ...resto.slice(0, -1)].join(', ')} e ${resto[resto.length - 1]}` : um;
  };
  const MIN_GENTE = 1;
  const MAX_GENTE = 20;
  const CHAVE = 'igoteca:filtros';

  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const filtros = Object.assign({ gente: 0, celulares: '', tipo: '', categoria: '' }, ler());
  if (filtros.categoria && !CATEGORIAS[filtros.categoria]) filtros.categoria = '';

  function ler() {
    try { return JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch { return {}; }
  }
  let minhaGente = filtros.gente; // a quantidade que a pessoa escolheu (a da mesa não fica salva)
  let mexeu = false; // escolheu à mão: a estante para de acompanhar a mesa
  function salvar() {
    try { localStorage.setItem(CHAVE, JSON.stringify({ ...filtros, gente: minhaGente })); } catch { /* modo privado */ }
  }

  // ---------- textos ----------

  const modos = (j) => [].concat(j.celulares);
  const MODOS = { um: '1 celular só', cada: 'Cada um no seu celular', tela: 'Tela na mesa, e cada um com o seu celular' };
  function textoCelulares(j) {
    const m = modos(j);
    if (m.length === 1) return MODOS[m[0]];
    return m.includes('tela') ? 'Tela na mesa ou cada um no seu' : '1 celular ou cada um no seu';
  }
  const tipos = (j) => [].concat(j.tipo);
  const textoTipo = (j) => tipos(j).map((t) => (t === 'coop' ? 'cooperativo' : 'competitivo')).join(' ou ');
  function textoCurto(j) {
    const [min, max] = j.jogadores;
    return max == null ? `${min}+` : min === max ? `${min}` : `${min} a ${max}`;
  }
  function textoJogadores(j) {
    const [min, max] = j.jogadores;
    if (max == null) return `${min} pessoas ou mais`;
    if (min === max) return `${min} pessoas`;
    return `${min} a ${max} pessoas`;
  }

  // As capas e as caixas moram em mesa.js: a pilha que abre dentro dos jogos usa as mesmas.
  // Sem ele (falha de rede), a pilha abre com caixas lisas e sem sorteio.
  const Mesa = window.Mesa && window.Mesa.caixa ? window.Mesa : null;
  const capa = Mesa ? Mesa.capa : () => '';
  const cores = Mesa ? Mesa.cores : () => '--cor:#2B0A0C;--base:#120304;--tinta:#FFFFFF';
  const caixa = Mesa ? Mesa.caixa : (j, { atributos }) => `<a class="caixa" ${atributos} style="${cores(j)}"><span class="tampa"><span class="cx-nome">${esc(j.nome)}</span></span></a>`;
  document.head.insertAdjacentHTML('afterbegin', `<style>${Mesa ? Mesa.CAPAS_CSS + Mesa.CAIXAS_CSS
    : '.caixa { display: block; margin: 0 10px; padding: 16px; border-bottom: 7px solid #120304; background: #2B0A0C; font-weight: 700; font-size: 20px; text-decoration: none; }'}</style>`); // antes do style.css
  const CAPA_SEM_NOME = ['notas', 'cifra']; // na ficha, o nome aparece escrito embaixo

  // ---------- filtros ----------

  const algumFiltro = () => Boolean(filtros.gente || filtros.celulares || filtros.tipo || filtros.categoria);

  const FONE = '<path d="M7 3h10v18H7z"/>';
  const icone = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  /** As opções da gaveta: [valor, nome, como fica no resumo, desenho]. De assunto, só os que têm algum jogo. */
  const OPCOES = {
    categoria: Object.entries(CATEGORIAS).filter(([c]) => JOGOS.some((j) => categorias(j).includes(c))).map(([c, nome]) => [c, nome, nome.toLowerCase(), '']),
    celulares: [
      ['cada', 'Um cada', 'um celular cada', icone('<path d="M2.500 5h8v14h-8zM13.500 5h8v14h-8z"/>')],
      ['um', 'Um só', 'um celular só', icone(FONE)],
      ['tela', 'Tela na mesa', 'tela na mesa', icone('<path d="M2.500 5h19v12h-19zM8 20.500h8"/>')],
    ],
    tipo: [['coop', 'Cooperativo', 'cooperativo', ''], ['versus', 'Competitivo', 'competitivo', '']],
  };
  for (const [f, l] of Object.entries(OPCOES)) {
    $(`[data-filtro="${f}"]`).innerHTML = l.map(([v, nome, , desenho]) => `<button type="button" class="taco" data-valor="${esc(v)}">${desenho}<span>${esc(nome)}</span><b></b></button>`).join('');
  }

  function passa(j, com = filtros) {
    if (com.celulares && !modos(j).includes(com.celulares)) return false;
    if (com.tipo && !tipos(j).includes(com.tipo)) return false;
    if (com.categoria && !categorias(j).includes(com.categoria)) return false;
    if (com.gente) {
      const [min, max] = j.jogadores;
      if (com.gente < min) return false;
      if (max != null && com.gente > max) return false;
    }
    return true;
  }
  const quantas = (n) => (n === 1 ? '1 caixa' : `${n} caixas`);

  const $chao = $('#chao');
  const aberta = () => $chao.classList.contains('aberta'); // a gaveta (no computador ela fica sempre à vista)

  function desenhaFiltros() {
    const n = JOGOS.filter((j) => passa(j)).length;
    const { gente } = filtros;
    $('#gente').innerHTML = `<b>${gente || '?'}</b>${gente === 1 ? 'pessoa' : 'pessoas'}`;
    $('#gente').setAttribute('aria-label', gente ? (gente === 1 ? '1 pessoa' : `${gente} pessoas`) : 'Qualquer número de pessoas');
    $('[data-acao="menos"]').disabled = !gente;
    $('[data-acao="mais"]').disabled = gente >= MAX_GENTE;
    // Cada opção diz quantas caixas sobram com ela, somada ao que já está ligado. A que não deixa nenhuma apaga.
    document.querySelectorAll('.taco').forEach((b) => {
      const f = b.parentElement.dataset.filtro;
      const v = b.dataset.valor;
      const ligado = filtros[f] === v;
      const sobram = JOGOS.filter((j) => passa(j, { ...filtros, [f]: v })).length;
      b.setAttribute('aria-pressed', String(ligado));
      b.disabled = !sobram && !ligado;
      b.querySelector('b').textContent = sobram;
      b.setAttribute('aria-label', `${b.querySelector('span').textContent}, ${quantas(sobram)}`);
    });
    const ligados = Object.keys(OPCOES).map((f) => (OPCOES[f].find(([v]) => v === filtros[f]) || [])[2]).filter(Boolean);
    const algum = algumFiltro();
    const resumo = ligados.join(', ');
    $('#filtrar').innerHTML = aberta() ? `<b>${n ? `Ver ${quantas(n)}` : 'Nenhuma serve'}</b>`
      : `<b>${algum ? (n ? quantas(n) : 'Nenhuma serve') : 'Filtrar'}</b><small>${esc(resumo ? resumo[0].toUpperCase() + resumo.slice(1) : algum ? 'Filtrar mais' : quantas(n))}</small>`;
    $('#filtrar').setAttribute('aria-expanded', String(aberta()));
    $('#limpar').disabled = !algum;
    $('#contagem').textContent = algum ? (n ? `${n === 1 ? 'Serve' : 'Servem'} ${quantas(n)}` : 'Nenhuma caixa serve') : '';
  }

  // ---------- estante ----------

  const PILHA = [...JOGOS].sort((a, b) => (a.minutos || 0) - (b.minutos || 0)); // as rápidas em cima, as demoradas embaixo
  $('#estante').innerHTML = PILHA.map((j, i) => `<li data-jogo="${esc(j.id)}"><div>${caixa(j, {
    i, tag: 'a', atributos: `href="#${esc(j.id)}" data-abrir="${esc(j.id)}" aria-label="${esc(j.nome)}, ${esc(textoJogadores(j))}${j.minutos ? `, uns ${j.minutos} minutos` : ''}"`,
  })}</div></li>`).join('');

  /** A caixa que não serve sai da pilha, e as de cima descem. */
  function desenhaEstante() {
    let n = 0;
    PILHA.forEach((j, i) => {
      const serve = passa(j);
      n += serve;
      $('#estante').children[i].classList.toggle('sai', !serve);
    });
    $('#vazio').hidden = n > 0;
    $('#sorteia').disabled = !Mesa || n < 2;
  }

  /** Com a gaveta aberta, a pilha fica à vista em cima dela enquanto as caixas entram e saem. */
  let ate = 0;
  function mostraPilha() {
    if (!window.requestAnimationFrame || !window.matchMedia('(max-width: 899px)').matches) return;
    const jaIa = ate > performance.now();
    ate = performance.now() + 420;
    if (jaIa) return;
    const passo = () => {
      const alvo = Math.min($('#estante').getBoundingClientRect().top + window.scrollY - 6, document.documentElement.scrollHeight - window.innerHeight);
      const falta = alvo - window.scrollY;
      window.scrollTo(0, Math.abs(falta) < 2 ? alvo : window.scrollY + falta * 0.28);
      if (performance.now() < ate) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  }

  let vigia = null; // o voltar do celular fecha a gaveta
  function gaveta(abre) {
    if (abre === aberta()) return;
    $chao.classList.toggle('aberta', abre);
    if (abre && window.CloseWatcher) {
      vigia = new window.CloseWatcher();
      vigia.onclose = () => { vigia = null; gaveta(false); };
    } else if (vigia) { const v = vigia; vigia = null; v.onclose = null; v.destroy(); }
    desenhaFiltros();
    mostraPilha();
  }

  // ---------- ficha (detalhes) ----------

  const ficha = $('#ficha');

  let aberto = null; // o jogo da ficha

  /** O pé da ficha: o link do jogo ou, com a mesa aberta, levar a turma (turma.js). Só redesenha quando muda. */
  function desenhaPe() {
    const pe = ficha.querySelector('.ficha-faz');
    if (!aberto || !pe) return;
    const mesa = window.Turma && Turma.podeLevar ? Turma.podeLevar(aberto.id) : null;
    const html = !mesa
      ? `<a class="joga" href="${esc(aberto.url)}" data-jogar="${esc(aberto.id)}" aria-label="Jogar ${esc(aberto.nome)}">Jogar</a>`
      : `${mesa.nota ? `<p>${esc(mesa.nota)}</p>` : ''}${mesa.pode ? `<button type="button" class="joga" data-levar data-id="${esc(aberto.id)}">${esc(mesa.texto)}</button>` : ''}`;
    if (pe.dataset.html === html) return;
    pe.dataset.html = html;
    pe.innerHTML = html;
    pe.classList.toggle('so-nota', !!mesa && !mesa.pode);
  }

  function abreFicha(id) {
    const j = JOGOS.find((x) => x.id === id);
    if (!j) return;
    aberto = j;
    const credito = !j.baseadoEm ? '' : j.baseadoEm !== j.nome ? `Versão digital de ${esc(j.baseadoEm)}.` : 'Versão digital do jogo de tabuleiro.';
    ficha.style.cssText = cores(j);
    ficha.innerHTML = `
      <div class="borda" data-acao="fechar" aria-hidden="true"></div>
      <div class="ficha-rola" tabindex="-1" autofocus>
        <div class="ficha-capa">${capa(j)}</div>
        <div class="ficha-corpo">
          <h2 id="ficha-nome"${Mesa && !CAPA_SEM_NOME.includes(j.capa) ? ' class="so-leitor"' : ''}>${esc(j.nome)}</h2>
          <p class="resumo">${esc(j.resumo)}</p>
          <dl><div><dt>${esc(textoCurto(j).replace(' a ', '–'))}</dt><dd>pessoas</dd></div>${j.minutos ? `<div><dt>${j.minutos}</dt><dd>minutos</dd></div>` : ''}</dl>
          <p class="jeito">${esc(textoCelulares(j))}, ${esc(textoTipo(j))}. ${esc(textoCategorias(j))}.</p>
          <h3>Como se joga</h3>
          <ol class="passos">${j.passos.map((p) => `<li>${esc(p)}</li>`).join('')}</ol>
          ${j.observacao ? `<p class="obs">${esc(j.observacao)}</p>` : ''}
          <p class="credito">${credito}${j.repo ? ` <a href="${esc(j.repo)}" target="_blank" rel="noopener">Ver o código</a>` : ''}</p>
        </div>
      </div>
      <div class="ficha-pe"><div class="ficha-faz"></div><button type="button" class="guarda" data-acao="fechar">Fechar</button></div>`;
    desenhaPe();
    if (!ficha.open) ficha.showModal();
    document.title = `${j.nome} · Igoteca`;
  }

  function fechaFicha() {
    if (ficha.open) ficha.close();
  }
  const desce = Mesa && Mesa.desce ? () => Mesa.desce(ficha, fechaFicha) : fechaFicha;
  if (Mesa && Mesa.arrasta) Mesa.arrasta(ficha, { rola: '.ficha-rola', fecha: fechaFicha });

  let empurrou = false; // abrir a ficha pôs uma página no histórico: o voltar do celular fecha, e fechar tira ela de lá
  ficha.addEventListener('close', () => {
    aberto = null;
    document.title = 'Igoteca · ludoteca virtual';
    if (!location.hash) empurrou = false;
    else if (empurrou) { empurrou = false; history.back(); } else history.replaceState(null, '', location.pathname + location.search);
  });
  ficha.addEventListener('click', (e) => {
    if (e.target === ficha || e.target.closest('[data-acao="fechar"]')) desce();
  });

  function segueHash() {
    const id = decodeURIComponent(location.hash.slice(1));
    if (id) abreFicha(id); else fechaFicha();
  }
  window.addEventListener('hashchange', segueHash);

  // ---------- eventos ----------

  document.addEventListener('click', (e) => {
    const levar = e.target.closest('[data-levar]');
    if (levar) {
      fechaFicha();
      Mesa.leva(levar);
      return;
    }
    const abrir = e.target.closest('[data-abrir]');
    if (abrir) {
      e.preventDefault();
      if (location.hash.slice(1) === abrir.dataset.abrir) abreFicha(abrir.dataset.abrir);
      else { empurrou = !location.hash; location.hash = abrir.dataset.abrir; }
      return;
    }
    // Com a mesa aberta, "Jogar" leva a turma inteira (turma.js). Ctrl+clique segue abrindo em outra aba.
    const jogar = e.target.closest('[data-jogar]');
    if (jogar && window.Turma && !e.ctrlKey && !e.metaKey && !e.shiftKey && Turma.escolhe(jogar.dataset.jogar)) {
      e.preventDefault();
      fechaFicha();
      return;
    }
    const acao = e.target.closest('[data-acao]');
    if (acao) {
      const a = acao.dataset.acao;
      if (a === 'menos') filtros.gente = filtros.gente <= MIN_GENTE ? 0 : filtros.gente - 1;
      else if (a === 'mais') filtros.gente = filtros.gente ? Math.min(MAX_GENTE, filtros.gente + 1) : 2;
      else if (a === 'sorteia') { Mesa.sorteio(JOGOS.filter((j) => passa(j))); return; }
      else if (a === 'gaveta') { gaveta(!aberta()); return; }
      else if (a === 'limpar') { filtros.gente = 0; filtros.celulares = ''; filtros.tipo = ''; filtros.categoria = ''; }
      else return;
      minhaGente = filtros.gente;
      mexeu = true;
      atualiza();
      return;
    }
    const taco = e.target.closest('.taco');
    if (taco) {
      const f = taco.parentElement.dataset.filtro;
      filtros[f] = filtros[f] === taco.dataset.valor ? '' : taco.dataset.valor; // tocar de novo desfaz
      atualiza();
    }
  });

  function atualiza() {
    salvar();
    desenhaFiltros();
    desenhaEstante();
    if (aberta()) mostraPilha();
  }

  if (Mesa && Mesa.arrasta) Mesa.arrasta($('#gaveta'), { fecha: () => gaveta(false) });
  atualiza();
  if (window.Turma) {
    // A pilha acompanha a mesa: com duas pessoas ou mais, mostra o que serve para quem está nela.
    let antes = 0;
    Turma.inicia((n) => {
      desenhaPe();
      if (n === antes) return;
      antes = n;
      if (!n) mexeu = false; // saiu da mesa
      if (mexeu) return;
      filtros.gente = n > 1 ? Math.min(MAX_GENTE, n) : n ? 0 : minhaGente;
      atualiza();
    });
  }
  segueHash();
})();
