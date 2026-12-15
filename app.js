(function () {
  'use strict';

  const JOGOS = window.IGOTECA_JOGOS || [];
  const CATEGORIAS = window.IGOTECA_CATEGORIAS || {};
  for (const j of JOGOS) {
    for (const c of j.categorias || []) if (!CATEGORIAS[c]) console.warn(`Igoteca: categoria desconhecida "${c}" em ${j.id}`);
  }
  const categorias = (j) => (j.categorias || []).filter((c) => CATEGORIAS[c]);
  const textoCategorias = (j) => categorias(j).map((c) => CATEGORIAS[c]).join(' · ');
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
  function salvar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(filtros)); } catch { /* modo privado */ }
  }

  // ---------- textos ----------

  const ICONE = {
    cada: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5" width="8" height="14" rx="1.6"/><rect x="13.5" y="5" width="8" height="14" rx="1.6"/></svg>',
    um: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7.5" y="3" width="9" height="18" rx="1.8"/></svg>',
    gente: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8.5" cy="8" r="3.2"/><circle cx="16.5" cy="9" r="2.6"/><path d="M2.5 19.5c.6-3.6 3-5.5 6-5.5s5.4 1.9 6 5.5M14.5 14.3c.6-.2 1.3-.3 2-.3 2.5 0 4.4 1.6 5 4.8"/></svg>',
    coop: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-8-4.8-8-10.4A4.4 4.4 0 0 1 12 7.6a4.4 4.4 0 0 1 8 2.5c0 5.6-8 10.4-8 10.4z"/></svg>',
    versus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4.5a2.5 2.5 0 0 0 2.8 4M17 6h2.5a2.5 2.5 0 0 1-2.8 4M12 14v3.5M9.5 17.5h5v3h-5z"/></svg>',
  };

  const modos = (j) => [].concat(j.celulares);
  const textoCelulares = (j) => (modos(j).length > 1 ? '1 celular ou cada um no seu' : modos(j)[0] === 'um' ? '1 celular só' : 'Cada um no seu celular');
  function textoCurto(j) {
    const [min, max] = j.jogadores;
    return max == null ? `${min}+` : min === max ? `${min}` : `${min}–${max}`;
  }
  const tipos = (j) => [].concat(j.tipo);
  const textoTipo = (j) => tipos(j).map((t) => (t === 'coop' ? 'Cooperativo' : 'Competitivo')).join(' ou ');
  function textoJogadores(j) {
    const [min, max] = j.jogadores;
    if (max == null) return `${min} ou mais`;
    if (min === max) return `${min} pessoas`;
    return `${min} a ${max} pessoas`;
  }

  function etiquetas(j) {
    return `
      <ul class="etiquetas">
        <li>${ICONE.gente}${esc(textoJogadores(j))}</li>
        <li>${ICONE[modos(j).length > 1 ? 'cada' : modos(j)[0]]}${esc(textoCelulares(j))}</li>
        <li>${ICONE[tipos(j)[0]]}${esc(textoTipo(j))}</li>
      </ul>`;
  }

  function capa(j) {
    switch (j.capa) {
      case 'sem-eco':
        return `<div class="capa capa-sem-eco" aria-hidden="true">
          <span class="se-carta">Sem eco</span>
          <span class="se-eco">eco</span><span class="se-eco">eco</span>
        </div>`;
      case 'notas':
        return `<div class="capa capa-notas" aria-hidden="true">
          <span>1</span><span>?</span><span>100</span>
        </div>`;
      case 'academia':
        return `<div class="capa capa-academia" aria-hidden="true">
          <svg class="ac-coroa" viewBox="0 0 48 32"><path d="M4 28h40L40 8l-9 9-7-14-7 14-9-9z"/></svg>
          <span>Academia</span>
        </div>`;
      case 'noite-feliz':
        return `<div class="capa capa-noite-feliz" aria-hidden="true">
          <span class="nf-luzes"></span>
          <span class="nf-titulo">Noite Feliz</span>
          <span class="nf-grinch">😈</span>
        </div>`;
      case 'termometro':
        return `<div class="capa capa-termometro" aria-hidden="true">
          <span class="tm-tubo"><i></i></span>
          <span class="tm-titulo">Termô<b>metro</b></span>
        </div>`;
      case 'cifra':
        return `<div class="capa capa-cifra" aria-hidden="true"><span>3</span><span>1</span><span>4</span></div>`;
      case 'impostor':
        return `<div class="capa capa-impostor" aria-hidden="true"><span>Impos<b>tor</b></span><i>?</i><u><em></em><em></em><em></em><em></em></u></div>`;
      case 'efeito-manada':
        return `<div class="capa capa-efeito-manada" aria-hidden="true"><span class="em-vacas"><i>🐄</i><i>🐄</i><i>🐄</i><i class="em-odd">🐄</i></span><span class="em-nome">Efeito <b>manada</b></span></div>`;
      case 'ponteiro':
        return `<div class="capa capa-ponteiro" aria-hidden="true"><svg viewBox="0 0 200 110"><path d="M8 102a92 92 0 0 1 184 0z" fill="#231E33"/><path d="M16 102a84 84 0 0 1 168 0z" fill="#FFFDF7"/><path d="M100 102L129.4 23.3A84 84 0 0 1 169.2 54.4z" fill="#FFC93C"/><path d="M100 102L138.8 27.5A84 84 0 0 1 162.9 46.3z" fill="#FF8A3D"/><path d="M100 102L147.6 32.8A84 84 0 0 1 155.7 39.1z" fill="#F2545B"/><path d="M100 102 140.3 37.5" stroke="#1FA8A0" stroke-width="6" stroke-linecap="round"/><circle cx="100" cy="102" r="11" fill="#231E33" stroke="#FFFDF7" stroke-width="3"/></svg><span>Pon<b>teiro</b></span></div>`;
      case 'oraculo':
        return `<div class="capa capa-oraculo" aria-hidden="true"><svg viewBox="0 0 120 120"><path d="M60 14V4M32 24l-6-9M88 24l6-9M16 38 7 32M104 38l9-6" stroke="#E8C468" stroke-width="5" stroke-linecap="round"/><path d="M10 62Q60 16 110 62Q60 108 10 62Z" fill="#F6F1E6" stroke="#E8C468" stroke-width="5" stroke-linejoin="round"/><circle cx="60" cy="62" r="21" fill="#2C2568" stroke="#E8C468" stroke-width="4"/><circle cx="60" cy="62" r="9" fill="#0E0C27"/><circle cx="66" cy="55" r="4.5" fill="#fff"/></svg><span>Oráculo</span></div>`;
      case 'duvido':
        return `<div class="capa capa-duvido" aria-hidden="true"><span>Duvido!</span><b>10</b></div>`;
      default:
        return `<div class="capa capa-padrao" aria-hidden="true"><span>${esc(j.nome)}</span></div>`;
    }
  }

  // ---------- filtros ----------

  const algumFiltro = () => Boolean(filtros.gente || filtros.celulares || filtros.tipo || filtros.categoria);

  // Botões de categoria: só as que têm algum jogo, na ordem da lista.
  $('#categorias').innerHTML = Object.entries(CATEGORIAS)
    .filter(([c]) => JOGOS.some((j) => categorias(j).includes(c)))
    .map(([c, nome]) => `<button type="button" data-valor="${esc(c)}">${esc(nome)}</button>`)
    .join('');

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
    $('#gente').textContent = filtros.gente ? (filtros.gente === 1 ? '1 pessoa' : `${filtros.gente} pessoas`) : 'Quantos?';
    document.querySelector('.limpar').hidden = !algumFiltro();
    document.querySelector('[data-acao="menos"]').disabled = !filtros.gente;
    document.querySelector('[data-acao="mais"]').disabled = filtros.gente >= MAX_GENTE;
    document.querySelectorAll('[data-filtro]').forEach((grupo) => {
      const atual = filtros[grupo.dataset.filtro];
      grupo.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.valor === atual)));
    });
  }

  // ---------- estante ----------

  const base = (j) => (!j.baseadoEm ? '' : j.baseadoEm !== j.nome ? `<p class="base">versão digital de <i>${esc(j.baseadoEm)}</i></p>` : '<p class="base">versão digital do jogo de tabuleiro</p>');

  function desenhaEstante() {
    const lista = JOGOS.filter(passa);
    $('#estante').innerHTML = lista.map((j, i) => `
      <li class="tile" style="--i:${i}">
        <a class="tile-capa" href="${esc(j.url)}" aria-label="Jogar ${esc(j.nome)}">${capa(j)}</a>
        <div class="tile-corpo">
          <p class="num">${esc(textoCategorias(j))}</p>
          <h2><a href="${esc(j.url)}">${esc(j.nome)}</a></h2>
          <p class="meta">
            <span title="${esc(textoJogadores(j))}">${ICONE.gente}${esc(textoCurto(j))}</span>
            ${modos(j).map((m) => `<span title="${m === 'um' ? '1 celular só' : 'Cada um no seu celular'}">${ICONE[m]}</span>`).join('')}
            ${tipos(j).map((t) => `<span title="${t === 'coop' ? 'Cooperativo' : 'Competitivo'}">${ICONE[t]}</span>`).join('')}
          </p>
          <div class="tile-acoes">
            <a class="botao" href="${esc(j.url)}">Jogar</a>
            <a class="botao secundario info" href="#${esc(j.id)}" data-abrir="${esc(j.id)}" aria-label="Como se joga ${esc(j.nome)}">?</a>
          </div>
        </div>
      </li>`).join('');

    $('#vazio').hidden = lista.length > 0;
    const algum = algumFiltro();
    $('#contagem').textContent = algum && lista.length
      ? (lista.length === 1 ? '1 jogo serve para vocês' : `${lista.length} jogos servem para vocês`)
      : `${JOGOS.length} jogos`;
  }

  // ---------- ficha (detalhes) ----------

  const ficha = $('#ficha');

  function abreFicha(id) {
    const j = JOGOS.find((x) => x.id === id);
    if (!j) return;
    ficha.innerHTML = `
      <div class="ficha-capa">${capa(j)}</div>
      <div class="ficha-corpo">
        <button type="button" class="fechar" data-acao="fechar" aria-label="Fechar">×</button>
        <p class="num">Nº ${String(JOGOS.indexOf(j) + 1).padStart(3, '0')} · ${esc(textoCategorias(j))}</p>
        <h2 id="ficha-nome">${esc(j.nome)}</h2>
        ${base(j)}
        <p class="resumo">${esc(j.resumo)}</p>
        ${etiquetas(j)}
        <h3>Como se joga</h3>
        <ol class="passos">${j.passos.map((p) => `<li>${esc(p)}</li>`).join('')}</ol>
        ${j.observacao ? `<p class="obs">${esc(j.observacao)}</p>` : ''}
        <div class="acoes">
          <a class="botao" href="${esc(j.url)}">Jogar ${esc(j.nome)}</a>
          ${j.repo ? `<a class="link" href="${esc(j.repo)}" target="_blank" rel="noopener">código</a>` : ''}
        </div>
      </div>`;
    if (!ficha.open) ficha.showModal();
    document.title = `${j.nome} · Igoteca`;
  }

  function fechaFicha() {
    if (ficha.open) ficha.close();
  }

  ficha.addEventListener('close', () => {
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
    const abrir = e.target.closest('[data-abrir]');
    if (abrir) {
      e.preventDefault();
      if (location.hash.slice(1) === abrir.dataset.abrir) abreFicha(abrir.dataset.abrir);
      else location.hash = abrir.dataset.abrir;
      return;
    }
    const acao = e.target.closest('[data-acao]');
    if (acao) {
      const a = acao.dataset.acao;
      if (a === 'menos') filtros.gente = filtros.gente <= MIN_GENTE ? 0 : filtros.gente - 1;
      else if (a === 'mais') filtros.gente = filtros.gente ? Math.min(MAX_GENTE, filtros.gente + 1) : 2;
      else if (a === 'limpar') { filtros.gente = 0; filtros.celulares = ''; filtros.tipo = ''; filtros.categoria = ''; }
      else return;
      atualiza();
      return;
    }
    const opcao = e.target.closest('[data-filtro] button');
    if (opcao) {
      const f = opcao.parentElement.dataset.filtro;
      filtros[f] = filtros[f] === opcao.dataset.valor ? '' : opcao.dataset.valor;
      atualiza();
    }
  });

  function atualiza() {
    salvar();
    desenhaFiltros();
    desenhaEstante();
  }

  $('#total').textContent = JOGOS.length === 1 ? '1 jogo na estante' : `${JOGOS.length} jogos na estante`;
  atualiza();
  segueHash();
})();
