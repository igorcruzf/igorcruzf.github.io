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
  if (filtros.categoria && filtros.tipo) filtros.tipo = ''; // os dois dividem o mesmo campo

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

  // O jeito de jogar e as categorias (só as que têm algum jogo) num campo só.
  const CAMPO = {
    tipo: [['coop', 'Cooperativo'], ['versus', 'Competitivo']],
    categoria: Object.entries(CATEGORIAS).filter(([c]) => JOGOS.some((j) => categorias(j).includes(c))),
  };
  $('#tipos').innerHTML = '<option value="">Qualquer</option>' + Object.entries(CAMPO)
    .map(([f, l]) => `<optgroup label="${f === 'tipo' ? 'Jeito' : 'Assunto'}">${l.map(([v, nome]) => `<option value="${f}:${esc(v)}">${esc(nome)}</option>`).join('')}</optgroup>`).join('');

  function passa(j) {
    if (filtros.celulares && !modos(j).includes(filtros.celulares)) return false;
    if (filtros.tipo && !tipos(j).includes(filtros.tipo)) return false;
    if (filtros.categoria && !categorias(j).includes(filtros.categoria)) return false;
    if (filtros.gente) {
      const [min, max] = j.jogadores;
      if (filtros.gente < min) return false;
      if (max != null && filtros.gente > max) return false;
    }
    return true;
  }

  function desenhaFiltros() {
    $('#gente').textContent = filtros.gente || '?';
    $('#gente').setAttribute('aria-label', filtros.gente ? (filtros.gente === 1 ? '1 pessoa' : `${filtros.gente} pessoas`) : 'Qualquer número de pessoas');
    document.querySelector('[data-acao="menos"]').disabled = !filtros.gente;
    document.querySelector('[data-acao="mais"]').disabled = filtros.gente >= MAX_GENTE;
    $('[data-filtro="celulares"]').value = filtros.celulares;
    $('#tipos').value = filtros.tipo ? `tipo:${filtros.tipo}` : filtros.categoria ? `categoria:${filtros.categoria}` : '';
  }

  // ---------- estante ----------

  const PILHA = [...JOGOS].sort((a, b) => (a.minutos || 0) - (b.minutos || 0)); // as rápidas em cima, as demoradas embaixo

  function desenhaEstante() {
    const lista = PILHA.filter(passa);
    $('#estante').innerHTML = lista.map((j, i) => `<li>${caixa(j, {
      i, tag: 'a', atributos: `href="#${esc(j.id)}" data-abrir="${esc(j.id)}" aria-label="${esc(j.nome)}, ${esc(textoJogadores(j))}${j.minutos ? `, uns ${j.minutos} minutos` : ''}"`,
    })}</li>`).join('');
    $('#vazio').hidden = lista.length > 0;
    $('#sorteia').disabled = !Mesa || lista.length < 2;
    $('#serve').hidden = !algumFiltro();
    $('#contagem').textContent = !algumFiltro() ? '' : lista.length === JOGOS.length ? 'Todas as caixas servem'
      : !lista.length ? 'Nenhuma caixa serve' : lista.length === 1 ? 'Uma caixa serve' : `${lista.length} caixas servem`;
  }

  // ---------- ficha (detalhes) ----------

  const ficha = $('#ficha');

  let aberto = null; // o jogo da ficha

  /** O pé da ficha: o link do jogo ou, com a mesa aberta, levar a turma (turma.js). Só redesenha quando muda. */
  function desenhaPe() {
    const pe = ficha.querySelector('.ficha-pe');
    if (!aberto || !pe) return;
    const mesa = window.Turma && Turma.podeLevar ? Turma.podeLevar(aberto.id) : null;
    const html = !mesa
      ? `<a class="joga" href="${esc(aberto.url)}" data-jogar="${esc(aberto.id)}">Jogar ${esc(aberto.nome)}</a>`
      : `${mesa.nota ? `<p>${esc(mesa.nota)}</p>` : ''}${mesa.pode ? `<button type="button" class="joga" data-levar data-id="${esc(aberto.id)}">${esc(mesa.texto)}</button>` : ''}`;
    if (pe.dataset.html === html) return;
    pe.dataset.html = html;
    pe.innerHTML = html;
  }

  function abreFicha(id) {
    const j = JOGOS.find((x) => x.id === id);
    if (!j) return;
    aberto = j;
    const credito = !j.baseadoEm ? '' : j.baseadoEm !== j.nome ? `Versão digital de ${esc(j.baseadoEm)}.` : 'Versão digital do jogo de tabuleiro.';
    ficha.style.cssText = cores(j);
    ficha.innerHTML = `
      <button type="button" class="fechar" data-acao="fechar" aria-label="Fechar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>
      <div class="ficha-rola">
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
      <div class="ficha-pe"></div>`;
    desenhaPe();
    if (!ficha.open) ficha.showModal();
    document.title = `${j.nome} · Igoteca`;
  }

  function fechaFicha() {
    if (ficha.open) ficha.close();
  }

  ficha.addEventListener('close', () => {
    aberto = null;
    document.title = 'Igoteca · ludoteca virtual';
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  });
  ficha.addEventListener('click', (e) => {
    if (e.target === ficha || e.target.closest('[data-acao="fechar"]')) fechaFicha();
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
      else location.hash = abrir.dataset.abrir;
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
      else if (a === 'sorteia') { Mesa.sorteio(JOGOS.filter(passa)); return; }
      else if (a === 'limpar') { filtros.gente = 0; filtros.celulares = ''; filtros.tipo = ''; filtros.categoria = ''; }
      else return;
      minhaGente = filtros.gente;
      mexeu = true;
      atualiza();
      return;
    }
  });

  document.querySelectorAll('select[data-filtro]').forEach((campo) => campo.addEventListener('change', () => {
    if (campo.dataset.filtro === 'celulares') filtros.celulares = campo.value;
    else {
      const [f, v] = campo.value.split(':');
      filtros.tipo = f === 'tipo' ? v : '';
      filtros.categoria = f === 'categoria' ? v : '';
    }
    atualiza();
  }));

  function atualiza() {
    salvar();
    desenhaFiltros();
    desenhaEstante();
  }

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
