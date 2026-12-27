/*
 * base.js — a parte igual de todo jogo com sala.
 *
 *   sala      criar, entrar, voltar, nome repetido, quem foi tirado, versão antiga
 *   telas     início, "é você?", procurando a sala, a barra de cima e o redesenho
 *   toques    toque duplo e toque que chega quando a fase acabou de mudar não valem
 *   partida   ocupa a tela em pé, deitada e no computador, sem rolar a página
 *   aba Mesa  "Como se joga", para todo mundo, e "Encerrar a partida", para quem organiza
 *   tela      a tela do meio da mesa, para o jogo que tem uma (a opção `table`)
 *   avatar    o avatar de cada pessoa da sala: vai em toda sala, para a aba "Mesa", e às telas do jogo que usa (a opção
 *             `avatar`, com o /avatar.js)
 *   perfil    cada partida que chega ao fim fica anotada no celular, com o resultado da pessoa (a opção `results`). Quem mostra
 *             é a Igoteca (partidas.js). As contas por jogo vão para a sala com o avatar, para quem toca na pessoa (mesa.js)
 *
 * O jogo carrega este arquivo no <head>, depois do /mesa.js, e diz só o que é dele:
 *
 *   const { S, h, ask, toast, act, render, resumeBox, homeForm, start } = Base.game({
 *     game: GAME, title: 'Kraken', live: ['dig', 'mark'],
 *     view: (cur, online) => viewFor(cur.state, cur.me, cur.roster, online),
 *     home: homeView, screen: gameView, action,
 *   });
 *   …
 *   start(); // na última linha do app.js
 *
 * Todas as opções estão no comentário de `game()`. A página de um celular só (um-celular.html), que não tem sala,
 * usa a arrumação e os toques daqui, e Base.ask, Base.toast e os outros do fim do arquivo: ela mesma põe
 * data-screen="home", "game" ou "end" no <html>.
 *
 * Os jogos publicados dividem este arquivo: nome e sentido do que já existe não mudam. O passo a passo de um jogo
 * novo está em NOVO-JOGO.md.
 */
(function () {
  'use strict';

  const SETTLE_MS = 700; // depois de mudar de fase, os botões da partida esperam este tempo
  const DOUBLE_MS = 450; // até quando o segundo toque ainda é resto do primeiro
  const DOUBLE_PX = 24;
  const RESUME_MS = 12 * 60 * 60 * 1000;
  const SYNC_MS = 3000; // conectado há este tempo, quem voltou para a sala já recebeu dos outros o que perdeu
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  // Estes não esperam a fase assentar: não mexem na partida, ou são sempre seguros.
  const ANYTIME = ['mode', 'share', 'leave', 'cancelSearch', 'reload', 'resume', 'claim', 'claimCancel', 'tableOn', 'tableNew', 'tableOff', 'tableFull', 'tableHere', 'rules', 'avatarEdit'];

  // ---------------------------------------------------------------- arrumação da partida

  /*
   * Durante a partida (data-screen="game"), a tela do jogo tem até três partes, nesta ordem:
   *
   *   .painel   o que se lê: placar, de quem é a vez, o que fazer
   *   .palco    a peça: a carta, o mostrador, a lista de pessoas. Fica com o espaço que sobrar
   *   .dock     os botões
   *
   * Em pé, uma embaixo da outra. Deitada e no computador, o palco vai para a esquerda e o resto para uma coluna à
   * direita. A página não rola; se não couber (vinte pessoas numa lista, letra aumentada), quem rola é o palco.
   * O jogo ajusta com variáveis, no :root ou na tela que precisar:
   *
   *   --borda       distância até os lados da tela
   *   --largura     largura máxima, em pé
   *   --larga       largura máxima, com duas colunas
   *   --coluna      largura da coluna da direita
   *   --vao         espaço entre as partes
   *   --palco-min   altura que o palco nunca perde
   *
   * O palco é um container chamado `palco`: a peça se mede pelo espaço que sobrou, com cqw e cqh (1% da largura e da
   * altura dele) ou com @container palco (max-height: 240px). Por isso o que cobre a tela inteira (position: fixed)
   * vem fora dele, solto no fim da tela.
   *
   * A aba "Mesa" fica no alto, à direita, ao lado do painel, que deixa o lugar dela livre. O aviso curto (#toast)
   * aparece no alto, no meio, longe dos botões, e o toque passa por ele. A cara dele é do jogo.
   */
  const LAYOUT = `
:where(html) { --mesa-aba-topo: calc(66px + env(safe-area-inset-top)); --mesa-aba-base: auto; }
:where(.dock) { position: sticky; bottom: 0; z-index: 3; display: grid; gap: 8px; align-content: start; }
:where(.top-actions) { display: flex; }
:where(.conn) { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
:where(.home-form, .resume, .claim) { display: grid; gap: 12px; }
:where(.home-form, .resume, .claim) > .btn { width: 100%; }
:where(.avatar-box) { display: flex; align-items: center; gap: 12px; width: 100%; text-align: left; font: inherit; color: inherit; cursor: pointer; }
:where(.avatar-face) { flex: none; display: block; width: 64px; height: 64px; }
:where(.avatar-face svg) { display: block; width: 100%; height: 100%; }
:where(.avatar-text) { display: grid; gap: 2px; }
:where(.avatar-go) { text-decoration: underline; text-underline-offset: 3px; }
:where(.avatar-dot) { display: block; box-sizing: border-box; width: 100%; aspect-ratio: 1; border-radius: 50%; overflow: hidden; }
:where(.avatar-dot svg) { display: block; width: 100%; height: 100%; }
:where([data-pessoa]) { cursor: pointer; }

html #toast {
  position: fixed; top: calc(12px + env(safe-area-inset-top)); right: auto; bottom: auto; left: 50%;
  z-index: 50; width: max-content; max-width: min(92vw, 460px); text-align: center; pointer-events: none;
  opacity: 0; transform: translate(-50%, -12px); transition: opacity .2s, transform .2s;
}
html #toast.show { opacity: 1; transform: translate(-50%, 0); }

html[data-screen="game"] { --mesa-aba-topo: calc(54px + env(safe-area-inset-top)); }
html[data-screen="game"] body { overflow-x: hidden; }
html[data-screen="game"] #app {
  box-sizing: border-box; display: flex; flex-direction: column; gap: var(--vao, 8px);
  width: 100%; max-width: var(--largura, 560px); height: 100vh; height: 100dvh; min-height: 0; margin: 0 auto;
  padding: max(4px, env(safe-area-inset-top)) max(var(--borda, 16px), env(safe-area-inset-right)) 0 max(var(--borda, 16px), env(safe-area-inset-left));
}
html[data-screen="game"] #app > .topbar { flex: none; min-height: 44px; margin: 0; }
html[data-screen="game"] #app > .avisos { flex: none; margin: 0 calc(42px - var(--borda, 16px)) 0 0; }
html[data-screen="game"] #app > .painel { flex: none; box-sizing: border-box; min-height: 86px; margin: 0 calc(42px - var(--borda, 16px)) 0 0; }
html[data-screen="game"] #app > .palco {
  flex: 1 1 0; box-sizing: border-box; container: palco / size; display: flex; flex-direction: column; min-height: var(--palco-min, 130px);
  margin: 0 calc(var(--borda, 16px) * -1); padding: 4px var(--borda, 16px); overflow: hidden auto; overscroll-behavior: contain;
}
html[data-screen="game"] #app > .palco > :first-child { margin-top: auto; }
html[data-screen="game"] #app > .palco > :last-child { margin-bottom: auto; }
html[data-screen="game"] #app > .dock { position: static; flex: none; margin: 0; padding: 0 0 calc(12px + env(safe-area-inset-bottom)); background: none; }

@media (min-width: 900px), (orientation: landscape) and (max-height: 560px) {
  html[data-screen="game"] #app {
    display: grid; gap: 0 24px; max-width: var(--larga, 1160px);
    grid-template: "palco topo" max-content "palco avisos" max-content "palco painel" max-content "palco dock" 1fr / minmax(0, 1fr) var(--coluna, clamp(290px, 40vw, 370px));
  }
  html[data-screen="game"] #app > .topbar { grid-area: topo; }
  html[data-screen="game"] #app > .avisos { grid-area: avisos; }
  html[data-screen="game"] #app > .painel { grid-area: painel; margin-top: 4px; }
  html[data-screen="game"] #app > .palco { grid-area: palco; min-height: 0; margin-right: 0; padding: 8px 6px 10px var(--borda, 16px); }
  html[data-screen="game"] #app > .dock { grid-area: dock; padding-top: 12px; }
}
/* a tela do meio da mesa: o jogo arruma o que está dentro, e a página nunca rola */
html[data-screen="table"] body { overflow: hidden; }
html[data-screen="table"] #app { box-sizing: border-box; width: 100%; max-width: none; height: 100vh; height: 100dvh; min-height: 0; margin: 0; padding: 0; overflow: hidden; }

@media (min-width: 900px) and (min-height: 561px) {
  html[data-screen="game"] { --mesa-aba-topo: 76px; }
  html[data-screen="game"] #app { padding-top: 24px; padding-bottom: 24px; }
}
`;
  const style = document.createElement('style');
  style.textContent = LAYOUT;
  document.head.prepend(style); // antes do style.css do jogo

  // ---------------------------------------------------------------- textos

  const h = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const list = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`);
  const initial = (name) => h((Array.from(String(name || '?').trim())[0] || '?').toUpperCase());

  /** O que distingue um botão ou campo dos outros: serve para achar de novo depois de redesenhar. */
  const WHO = ['draft', 'form', 'action', 'id', 'i', 'n', 'mode', 'team', 'player', 'code'];
  const selectorOf = (el) => WHO.filter((k) => el.dataset[k] != null).map((k) => `[data-${k}="${CSS.escape(el.dataset[k])}"]`).join('');

  // ---------------------------------------------------------------- texto que ocupa a caixa

  /** Um texto com `data-fit` cresce até ocupar a caixa em que está (o elemento de fora): o número, a palavra da placa. */
  function fit() {
    document.querySelectorAll('#app [data-fit]').forEach((el) => {
      const box = el.parentElement;
      el.style.fontSize = '100px';
      const size = 100 * Math.min((box.clientWidth * 0.9) / el.scrollWidth, (box.clientHeight * 0.8) / el.scrollHeight);
      el.style.fontSize = `${Math.max(22, Math.min(400, Math.floor(size)))}px`;
    });
  }
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', () => setTimeout(fit, 200));
  if (document.fonts) document.fonts.ready.then(fit);

  // ---------------------------------------------------------------- toque duplo

  /*
   * O primeiro toque muda a tela, e o segundo cairia no que apareceu embaixo do dedo. Logo em seguida e no mesmo
   * lugar, o segundo só conta se for no mesmo botão (somar de um em um, por exemplo). Botão que liga e desliga
   * (aria-pressed, aria-checked) também não conta duas vezes: desfaria o que a pessoa acabou de fazer.
   */
  function touched(target) {
    const label = target.closest('label');
    return (label && label.control) || target.closest('button, a, summary, input, select, textarea, [data-action]') || target.closest('dialog');
  }
  const nameOf = (el) => (el ? selectorOf(el) || `${el.tagName} ${el.type || ''} ${el.value || ''} ${el.textContent.trim().slice(0, 40)}` : '');
  const toggles = (el) => el.matches('[aria-pressed], [aria-checked], input[type="checkbox"], input[type="radio"]');
  const typing = (el) => el.matches('select, textarea, input:not([type="checkbox"]):not([type="radio"])');

  let tap = null;
  document.addEventListener('click', (e) => {
    if (!e.detail) return; // teclado, ou clique feito pela própria página: não tem lugar
    const el = touched(e.target);
    const before = tap;
    tap = { x: e.clientX, y: e.clientY, at: e.timeStamp, name: nameOf(el), el: e.target };
    if (!before || !before.name || !el || typing(el)) return;
    if (tap.at - before.at > DOUBLE_MS || Math.hypot(tap.x - before.x, tap.y - before.y) > DOUBLE_PX) return;
    // tocar no texto de um <label> também dispara um clique no campo dele, no mesmo instante
    const sameTap = before.el !== e.target && before.el.closest('label') && before.el.closest('label') === e.target.closest('label') && tap.at - before.at < 30;
    if (sameTap || (tap.name === before.name && !toggles(el))) return;
    tap.name = before.name; // a sequência inteira é do primeiro botão
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);

  // ---------------------------------------------------------------- avisos e perguntas

  const root = document.documentElement;
  let moment = () => null; // fase e momento da partida que está na tela. Quem diz é o jogo com sala

  let toastTimer;
  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
  }

  const buzz = (pattern) => navigator.vibrate && navigator.vibrate(pattern);

  /**
   * Pergunta dentro da página: o confirm() é bloqueado em alguns navegadores embutidos (link aberto dentro de
   * outro app), e a pergunta some sem a pessoa conseguir responder. A resposta só vale para o momento da pergunta:
   * se a partida andou com a caixa aberta, ela fecha. anyPhase: não depende da fase (sair, encerrar).
   */
  function ask(message, okLabel = 'Sim', { noLabel = 'Voltar', anyPhase = false } = {}) {
    const at = moment();
    return new Promise((resolve) => {
      const d = document.createElement('dialog');
      if (typeof d.showModal !== 'function') return resolve(confirm(message)); // navegador sem <dialog>
      d.className = 'ask-dialog';
      if (!anyPhase) d.dataset.at = String(at);
      d.innerHTML = '<p class="ask-msg"></p><div class="ask-actions"><button class="btn btn-line" type="button" value="no"></button><button class="btn btn-go" type="button" value="yes"></button></div>';
      d.querySelector('.ask-msg').textContent = message;
      d.querySelector('[value=no]').textContent = noLabel;
      d.querySelector('[value=yes]').textContent = okLabel;
      d.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (b) return d.close(b.value);
        const r = d.getBoundingClientRect();
        const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        if (!inside) d.close('no'); // tocou fora da caixa
      });
      d.addEventListener('close', () => {
        d.remove();
        const yes = d.returnValue === 'yes';
        const moved = !anyPhase && moment() !== at;
        if (yes && moved) toast('A partida andou enquanto você decidia. Confira e tente de novo.');
        resolve(yes && !moved);
      });
      document.body.append(d);
      d.showModal();
      d.querySelector('[value=no]').focus(); // Enter sem querer não confirma nada
    });
  }

  let busyUntil = 0; // a partida acabou de andar: o botão embaixo do dedo já é outro
  let settle;
  /** Os botões da partida ignoram toques por um instante. `data-busy` no <html> diz que ainda estão esperando. */
  function rest(ms = SETTLE_MS) {
    busyUntil = Date.now() + ms;
    root.dataset.busy = '1';
    clearTimeout(settle);
    settle = setTimeout(() => delete root.dataset.busy, ms);
  }
  const resting = () => Date.now() < busyUntil;

  // ---------------------------------------------------------------- o jogo

  /** Só o que tem cara de avatar. A mesma conta do Avatar.limpa: o jogo que não desenha avatares não carrega o /avatar.js. */
  function cleanAvatar(a) {
    const r = {};
    if (!a || typeof a !== 'object') return r;
    for (const k of Object.keys(a).sort().slice(0, 40)) if (/^[a-z][a-zA-Z]{0,19}$/.test(k) && typeof a[k] === 'string' && /^[a-z0-9-]{1,20}$/.test(a[k])) r[k] = a[k];
    return r;
  }

  /**
   * O perfil que a mesa vê: { jogo: [vezes, vitórias, empates, disputas, melhor placar] }. Só as contas, sem datas nem partidas. A
   * mesma conta do Partidas.cartao e do Partidas.limpaCartao: o jogo não carrega o /partidas.js.
   */
  function cleanCard(p) {
    const r = {};
    if (!p || typeof p !== 'object') return r;
    for (const k of Object.keys(p).sort().slice(0, 60)) {
      const n = p[k];
      if (/^[a-z0-9-]{1,40}$/.test(k) && Array.isArray(n) && (n.length === 4 || n.length === 5) && n.every((x) => Number.isSafeInteger(x) && x >= 0 && x < 1e6) && n[0] >= n[3] && n[3] >= n[1] + n[2]) r[k] = n.slice();
    }
    return r;
  }
  function addMatch(card, game, how, score) {
    const n = card[game] || (card[game] = [0, 0, 0, 0]);
    n[0] += 1;
    if (how === 'v') n[1] += 1;
    if (how === 'e') n[2] += 1;
    if (how !== 'j') n[3] += 1;
    if (Number.isInteger(score) && score >= 0) n[4] = Math.max(n[4] || 0, score);
  }

  /**
   * O avatar e o perfil vão em toda sala: cada celular manda os seus, uma vez, e a sala guarda junto do estado. A aba "Mesa"
   * mostra (mesa.js), e o jogo com a opção `avatar` usa o avatar também. As regras do jogo não veem nada disso, e quem está com a
   * página antiga só não vê.
   */
  const withAvatars = (rules) => ({
    ...rules,
    setup: (options, ctx) => ({ ...rules.setup(options, ctx), avatares: {}, perfis: {} }),
    apply(st, ev, ctx) {
      if (ev.type !== 'avatar') return rules.apply(st, ev, ctx);
      const { a, p } = ev.data || {};
      if (a || !p) st.avatares[ev.by] = cleanAvatar(a);
      if (p) st.perfis[ev.by] = cleanCard(p);
    },
  });

  const RESULTS = { won: 'v', lost: 'd', tied: 'e', played: 'j' }; // como fica anotado: vitória, derrota, empate, jogou
  const MATCHES_KEPT = 12;

  /**
   * As últimas partidas da sala e como acabaram, ao lado do estado do jogo. Ficam na sala, e não só no celular, para quem estava
   * com a tela apagada no fim: ao voltar, ele refaz a sala desde o começo e encontra o resultado, mesmo com outra partida andando.
   *
   * O id da partida é o do evento que a começou, igual em todos os celulares: a mesma nunca conta duas vezes. O primeiro
   * resultado vale: quem entra na sala com o placar na tela não jogou.
   */
  const withMatches = (rules, { results, begins = ['start', 'restart'] }) => (!results ? rules : {
    ...rules,
    setup: (options, ctx) => ({ ...rules.setup(options, ctx), partidas: [] }),
    apply(st, ev, ctx) {
      rules.apply(st, ev, ctx);
      if (begins.includes(ev.type)) st.partidas = [...st.partidas.filter((m) => m.end), { id: ev.id, ts: ev.ts, end: null }].slice(-MATCHES_KEPT);
      const m = st.partidas[st.partidas.length - 1];
      if (!m || m.end) return;
      try { m.end = results(st, ctx.roster) || null; } catch (e) { console.error(e); } // o perfil nunca atrapalha a partida
      if (!m.end) return;
      // cada um soma esta partida ao perfil dos outros: ninguém precisa mandar o seu de novo
      for (const [id, how] of Object.entries(m.end.by)) {
        if (!RESULTS[how]) continue;
        const card = st.perfis[id] || {};
        addMatch(card, rules.id, RESULTS[how], m.end.score);
        st.perfis[id] = cleanCard(card);
      }
    },
  });

  /** Anota no celular as partidas desta pessoa: [id, jogo, quando, resultado, pontos]. O formato está em partidas.js. */
  function saveMatches(list) {
    try {
      const book = JSON.parse(localStorage.getItem('igoteca:partidas')) || {};
      const l = Array.isArray(book.l) ? book.l : [];
      const at = new Map(l.map((m, i) => [m[0], i]));
      let news = false;
      for (const m of list) {
        const i = at.get(m[0]);
        if (i !== undefined && String(l[i]) === String(m)) continue;
        news = true;
        if (i === undefined) l.push(m);
        else l[i] = m;
      }
      if (news) localStorage.setItem('igoteca:partidas', JSON.stringify({ ...book, l }));
    } catch { /* aba anônima ou sem espaço: só não anota */ }
  }

  /**
   * Obrigatórias:
   *   game      as regras: { id, version, maxPlayers, setup, apply }
   *   title     o nome do jogo
   *   view      (cur, online) => o que este celular pode ver (o viewFor do jogo). Precisa ter `me`, `hostId`,
   *             `phase` e `step`, o número que sobe a cada fase e vai em toda ação
   *   live      as fases da partida. Nas outras (`lobby`, `end`), a página pode rolar
   *   home      () => HTML da tela inicial. Use resumeBox() e homeForm()
   *   screen    (st) => HTML do resto: a espera, a partida e o fim. A barra de cima já vem pronta
   *
   * Opcionais:
   *   key       (st) => texto que muda quando a tela é outra. Sem isto, é a fase e o momento juntos
   *   onScreen  (st) => o que desenhar agora, quando a tela conta um resultado aos poucos (as ilhas do Kraken). O que
   *             está na tela fica em S.onScreen, e o que já se sabe em S.state. A etapa seguinte é um render()
   *   own       () => o que este celular guarda da sala aberta, em S. Volta ao começo quando ela fecha
   *   options   () => as opções de uma sala nova (o setup recebe)
   *   rules     () => HTML do "Como se joga", que a aba "Mesa" abre no meio da partida. O mesmo da tela inicial, sem o
   *             passo de entrar na sala. As marcas que já têm estilo lá estão em "regras", no mesa.js
   *   guide     () => o guia completo, em partes: [{ name, html }]. Vai no lugar de `rules`, e a barra de cima ganha o
   *             botão "Ajuda". É igual em todos os celulares: fala do jogo, nunca da partida
   *   end       { ask, action } a pergunta e a ação de "Encerrar a partida" ('finish')
   *   leave     (st) => o que acontece com quem sai agora, se o jogo tem algo a avisar na pergunta do "Sair"
   *   note      (id) => o que a aba "Mesa" escreve ao lado do nome. Nunca um segredo
   *   notice    (st) => HTML de um aviso embaixo da barra de cima (a pessoa da vez sumiu, por exemplo)
   *   needsMe   (st) => a partida está esperando esta pessoa? Muda o título da página e vibra
   *   need      { title, buzz } o texto do título ('Sua vez') e a vibração (35), uma vez por momento
   *   before    (st, moved) antes de montar o HTML. moved: a partida andou (hora de limpar o que era do momento de antes)
   *   after     (st, { moved, changed }) com o HTML já no lugar. changed: a tela é outra
   *   holding   () => true enquanto a pessoa arrasta algo: o redesenho espera. Ao soltar, chame render()
   *   action    (nome, elemento, st) toque num [data-action]. Sem isto, vira act(nome)
   *   submit    (nome, st) um <form data-form> do jogo foi enviado
   *   clean     (campo, valor) => o valor corrigido do que a pessoa está digitando
   *   anytime   ações que não esperam a fase assentar (mostrar e esconder, por exemplo)
   *   closed    () a sala fechou: pare os relógios do jogo
   *   table     (st) => HTML da tela do meio da mesa: um tablet, uma TV ou um celular a mais, que mostra a partida para
   *             a mesa inteira e não é de ninguém (veja "tela do meio da mesa", embaixo). Precisa do salas.js 1.3
   *   avatar    true: as telas do jogo mostram o avatar de cada pessoa (carregue o /avatar.js antes deste arquivo). Elas recebem
   *             `st.avatars[id]`, de todo mundo, para o Avatar.desenha(); a tela inicial mostra o da pessoa com avatarBox(),
   *             e a bolinha de cada um, na partida, leva o rosto com faceOf(pessoa)
   *   results   (estado, roster) => como a partida acabou, ou null se ela ainda não chegou ao fim ou foi encerrada antes:
   *             { by: { idDaPessoa: 'won' | 'lost' | 'tied' | 'played' }, score }. `played` é o jogo sem vencedor, e `score`, o
   *             placar da mesa nele. Recebe o estado das regras, e não a `view`. É o que vai para o perfil de cada pessoa
   *   begins    os eventos que começam uma partida, se não são só 'start' e 'restart'
   *   box       classe da caixa de papel do jogo, para a tela inicial ('panel')
   */
  function game(c) {
    const Avatar = c.avatar && window.Avatar; // sem o /avatar.js (falha de rede), o jogo abre sem avatares escolhidos
    const GAME = withAvatars(withMatches(c.game, c));
    const own = c.own || (() => ({}));
    const $app = document.getElementById('app');
    const params = new URLSearchParams(location.search);
    const anytime = new Set([...ANYTIME, ...(c.anytime || [])]);
    const linkCode = (params.get('sala') || '').toUpperCase().slice(0, 4);

    const S = {
      table: !!c.table && params.get('tela') === '1', // este aparelho é a tela do meio da mesa
      room: null, // sala aberta (salas.js)
      state: null, // visão deste jogador
      onScreen: null, // a visão que está desenhada
      joining: null, // { name } enquanto procura a sala para entrar
      claim: null, // jogador com o mesmo nome: "é você?"
      creating: false, // no meio de criar a sala
      drafts: { name: Salas.lastName(), code: linkCode }, // o que está sendo digitado. O nome é o mesmo em todos os jogos
      homeMode: linkCode ? 'join' : 'create',
      homeError: '',
      screenKey: '',
      moment: null, // fase e momento da partida que estão na tela
      buzzed: null, // momento em que este celular já vibrou para chamar a pessoa
      watching: false, // já mostrou esta sala pelo menos uma vez
      openedAt: 0, // quando esta página abriu a sala
      avatarSent: '', // o avatar que esta página já mandou para a sala
      avatarTimer: 0,
      noted: '', // as partidas que esta página já anotou para o perfil
      cardOf: null, // a lista guardada que deu no perfil abaixo
      card: null,
      pending: false, // tem novidade esperando a pessoa soltar o que arrasta
      ...own(),
    };

    const isHost = (st) => !!st && st.me === st.hostId;
    const isLive = (st) => !!st && c.live.includes(st.phase);
    const momentOf = (st) => (st ? `${st.phase}:${st.step}` : null);
    moment = () => momentOf(S.onScreen);

    // ---------- sala ----------
    // A partida vive em todos os celulares (biblioteca salas.js, em vendor/): ninguém precisa ficar
    // com a página aberta, quem fecha a aba volta como o mesmo jogador, e quem some vira ausente
    // para o jogo não ficar esperando.

    const basePath = location.pathname.replace(/index\.html$/, '');
    const inviteUrl = (code) => `${location.origin}${basePath}?sala=${code}`;
    /** O link que abre a sala como a tela do meio da mesa. */
    const tableUrl = (code) => `${inviteUrl(code)}&tela=1`;
    const trocaBtn = (cls) => (window.Mesa ? Mesa.botao(cls) : ''); // "Trocar de jogo"

    /** Toda ação diz de que momento ela é: as regras recusam toque de uma fase que já passou. */
    function act(type, data, { quiet = false } = {}) {
      if (!S.room) return false;
      try {
        S.room.act(type, { step: S.state ? S.state.step : 0, ...data });
        return true;
      } catch (e) {
        if (!quiet) toast(e.message);
        return false;
      }
    }

    /**
     * O toque na tela do meio da mesa vai em nome de alguém da mesa (quem está na vez, ou quem disser que foi), e as
     * regras conferem como se fosse o celular dessa pessoa. Nunca use para o que é segredo de alguém, como responder ou mostrar uma carta.
     */
    function actFor(id, type, data) {
      if (!S.room || !S.table) return false;
      try {
        S.room.actFor(id, type, { step: S.state ? S.state.step : 0, ...data });
        return true;
      } catch (e) {
        toast(e.message);
        return false;
      }
    }

    function roomOptions() {
      // Para testar com um retransmissor local: ?brokers=ws://localhost:3901/mqtt (só em localhost).
      // ?away=5 encurta o tempo até alguém virar ausente (segundos), também só para testes locais.
      if (!LOCAL) return {};
      const opts = {};
      if (params.get('brokers')) opts.brokers = params.get('brokers').split(',');
      if (params.get('away')) opts.awayAfterMs = Number(params.get('away')) * 1000;
      return opts;
    }

    /** "Encerrar a partida": pergunta e manda a ação. Fica na aba "Mesa"; na tela do jogo, só se a partida travou. */
    async function endMatch() {
      if (!(await ask(c.end.ask, 'Encerrar', { anyPhase: true }))) return;
      if (isLive(S.state)) act(c.end.action || 'finish'); // senão, já acabou nas regras e o fim está chegando na tela
    }
    /** O que a aba "Mesa" ensina. Null: o jogo tem uma ajuda própria (o Enigma da mata), e ela não repete. */
    const teach = c.guide ? () => c.guide().map(({ name, html }) => ({ nome: name, html })) : c.rules ? () => c.rules() : null;

    const tableOptions = () => (c.end && isLive(S.onScreen) ? [{ texto: 'Encerrar a partida', faz: endMatch }] : []);

    function openRoom(code, joining) {
      closeRoom();
      const room = new Salas.Room(GAME, code, roomOptions());
      S.room = room;
      S.openedAt = Date.now();
      S.joining = joining || null;
      if (S.table) room.asScreen();
      room.subscribe(onRoomChange);
      if (window.Mesa && !S.table) Mesa.conecta(GAME.id, room, { convite: inviteUrl(room.code), nota: (id) => (S.onScreen && c.note ? c.note(id) || '' : ''), opcoes: tableOptions, regras: teach });
      room.start().catch((e) => {
        if (S.room === room) goHome('', e.message);
      });
      const keep = LOCAL ? ['brokers', 'away'].filter((k) => params.get(k)).map((k) => `&${k}=${encodeURIComponent(params.get(k))}`).join('') : '';
      history.replaceState(null, '', `${basePath}?sala=${room.code}${S.table ? '&tela=1' : ''}${keep}`);
      onRoomChange();
      return room;
    }

    function closeRoom() {
      if (window.Mesa) Mesa.desconecta();
      if (S.room) S.room.close();
      const { name, code } = S.drafts;
      Object.assign(S, { room: null, state: null, onScreen: null, joining: null, claim: null, avatarSent: '', noted: '', drafts: { name, code } }, own());
      if (c.closed) c.closed();
    }

    function goHome(code, error) {
      closeRoom();
      S.homeMode = code ? 'join' : 'create';
      S.drafts.code = code || '';
      S.homeError = error || '';
      history.replaceState(null, '', basePath);
      render();
    }

    function onRoomChange() {
      const room = S.room;
      if (!room || S.creating) return;
      const cur = room.current;
      if (S.table) {
        if (cur.found === 'missing') return goHome(room.code, 'Sala não encontrada. Confira o código.');
        S.state = cur.found === 'found' && cur.state ? { ...c.view(cur, (id) => room.isOnline(id)), code: room.code, wentTo: cur.goto, ...avatarsOf(cur) } : null;
        render();
        return;
      }
      if (!cur.player && S.joining) {
        // Entrando pelo código: espera achar a sala.
        if (cur.found === 'found') {
          const { name } = S.joining;
          S.joining = null;
          try {
            room.join(name);
            return;
          } catch (e) {
            if (e.code === 'name_taken' && e.player) S.claim = e.player;
            else return goHome(room.code, e.message);
          }
        } else if (cur.found === 'missing') {
          return goHome(room.code, 'Sala não encontrada. Confira o código.');
        }
      } else if (!cur.player && cur.removed) {
        return goHome('', cur.removed === 'kicked' ? 'A mesa votou para tirar você desta sala.' : 'Você saiu desta sala em outro aparelho.');
      } else if (!cur.player && !S.claim && cur.found === 'found') {
        // Voltei para uma sala da qual saí (ou me tiraram): entra de novo pelo início.
        return goHome(room.code, room.playerId ? 'Você não está mais nessa sala. Entre de novo.' : '');
      } else if (!cur.player && !S.claim && cur.found === 'missing') {
        return goHome('', 'Essa sala não existe mais. Crie uma nova.');
      }
      S.state = cur.player && cur.state ? { ...c.view(cur, (id) => room.isOnline(id)), code: room.code, ...(c.table && { hasScreen: !!room.hasScreen }), ...avatarsOf(cur) } : null;
      render();
      if (cur.player && cur.state) {
        noteMatches(cur);
        sendAvatar(cur);
      }
    }

    // ---------- perfil ----------

    /** As partidas que acabaram e em que esta pessoa jogou ficam no celular. Nada disso aparece no jogo. */
    function noteMatches(cur) {
      const list = (cur.state.partidas || []).flatMap(({ id, ts, end }) => {
        const how = end && RESULTS[end.by[cur.player.id]];
        return how ? [[id, GAME.id, ts, how, ...(Number.isInteger(end.score) ? [end.score] : [])]] : [];
      });
      const text = JSON.stringify(list);
      if (text === S.noted) return;
      S.noted = text;
      saveMatches(list);
    }

    // ---------- avatares ----------

    /** O avatar de cada pessoa da sala. Quem ainda não mandou aparece com um sorteado pelo id: sai igual em todos. */
    const avatarsOf = (cur) => (!Avatar ? null : {
      avatars: Object.fromEntries(cur.roster.list.map((p) => [p.id, Avatar.completa(cur.state.avatares[p.id] || Avatar.sorteia(p.id))])),
    });

    /**
     * O avatar deste celular, ou null. O jogo que não usa avatares só manda o que a pessoa já tem (montou, ou ganhou na
     * Igoteca ou em outro jogo): aqui ela não vê o dela, e não vale sortear um sem ela saber.
     */
    function myAvatar() {
      if (Avatar) return Avatar.guardado().a;
      try {
        const a = cleanAvatar(JSON.parse(localStorage.getItem('igoteca:avatar')).a);
        return Object.keys(a).length ? a : null;
      } catch { return null; }
    }

    /** O perfil deste celular, ou null se ainda não há partida anotada. Só refaz a conta quando a lista muda. */
    function myCard() {
      let raw = null;
      try { raw = localStorage.getItem('igoteca:partidas'); } catch { /* aba anônima */ }
      if (raw !== S.cardOf) {
        S.cardOf = raw;
        const card = {};
        const seen = new Set();
        try {
          for (const [id, game, , how, score] of JSON.parse(raw).l) {
            if (seen.has(id) || typeof game !== 'string' || !Object.values(RESULTS).includes(how)) continue;
            seen.add(id);
            addMatch(card, game, how, score);
          }
        } catch { /* nada anotado, ou veio estragado: vai o que deu para ler */ }
        S.card = cleanCard(card);
      }
      return S.card && Object.keys(S.card).length ? S.card : null;
    }

    /**
     * Manda o meu, com o perfil, ao entrar e quando um deles muda. Só uma vez cada: com a mesma pessoa em dois aparelhos, cada um com um
     * avatar, um ficaria trocando o do outro sem parar.
     *
     * Quem volta para a sala espera saber o que perdeu, e deixar de estar ausente, antes de mandar. Uma ação de quem está
     * ausente já traz a pessoa de volta, mas o celular que não conhece os avatares recusa esta, e só ele ficaria sem saber.
     */
    function sendAvatar(cur) {
      const a = myAvatar();
      const p = myCard();
      if (!a && !p) return;
      const text = JSON.stringify([a, p]);
      if (text === S.avatarSent) return;
      const there = (mine, theirs) => !mine || JSON.stringify(theirs) === JSON.stringify(mine);
      const known = there(a, cur.state.avatares[cur.player.id]) && there(p, cur.state.perfis[cur.player.id]);
      if (!known && cur.player.away) return;
      if (!known && cur.player.joinedAt < S.openedAt && S.room.connectedFor() < SYNC_MS) {
        clearTimeout(S.avatarTimer);
        S.avatarTimer = setTimeout(avatarAgain, SYNC_MS);
        return;
      }
      S.avatarSent = text;
      if (known) return;
      try { S.room.act('avatar', { ...(a && { a }), ...(p && { p }) }); } catch { /* saiu bem agora */ }
    }
    function avatarAgain() {
      const cur = S.room && S.room.current;
      if (cur && cur.player && cur.state) sendAvatar(cur);
    }

    const HEAD = { corte: '-28.5 -103 58 58', roupa: () => ({ tronco: '', braco: '', perna: '' }) }; // só a cabeça: numa bolinha, a roupa cobriria a cor

    /** O que vai dentro da bolinha de uma pessoa: o rosto do avatar dela. Sem o /avatar.js, a inicial do nome. */
    function faceOf(p) {
      const a = p && S.state && S.state.avatars && S.state.avatars[p.id];
      return a ? `<span class="avatar-dot">${Avatar.desenha(a, HEAD)}</span>` : initial(p && p.name);
    }

    /** Na tela inicial: como a pessoa vai aparecer, e o botão de mudar. `roupa`: a do jogo. */
    function avatarBox(roupa) {
      if (!Avatar || S.table) return '';
      return `
        <button class="${box} avatar-box" type="button" data-action="avatarEdit">
          <span class="avatar-face">${Avatar.desenha(Avatar.meu(), { roupa, corte: 'rosto' })}</span>
          <span class="avatar-text"><b>${Avatar.escolhido() ? 'Você entra assim' : 'Sorteamos este para você'}</b> <span class="avatar-go">${Avatar.escolhido() ? 'Mudar avatar' : 'Montar o meu'}</span></span>
        </button>`;
    }
    if (Avatar) Avatar.ouve(() => {
      avatarAgain();
      render();
    });

    function createRoom(name, code = Salas.newCode()) {
      const options = c.options ? c.options() : {}; // antes de abrir: opção errada é erro da tela inicial
      const room = openRoom(code);
      S.creating = true; // criar = dois eventos (sala + entrar); não reage ao primeiro sozinho
      try {
        room.create(name, options);
      } finally {
        S.creating = false;
      }
      onRoomChange();
    }

    /** A tela do meio da mesa abre a sala, e todo mundo entra por ela: quem entrar primeiro organiza. */
    function createFromTable() {
      const options = c.options ? c.options() : {};
      const room = openRoom(Salas.newCode());
      room.createEmpty(options);
      onRoomChange();
    }

    /** Sala em que este celular jogou por último (para o botão "Voltar para a sala"). */
    function lastRoom() {
      const r = Salas.recentRooms(GAME.id)[0];
      return r && r.playerId && Date.now() - r.at < RESUME_MS ? r : null;
    }

    // ---------- telas iguais ----------

    const box = c.box || 'panel';

    function resumeBox() {
      if (S.table) return '';
      const r = lastRoom();
      if (!r) return '';
      return `
        <section class="${box} resume">
          <p>Você estava na sala <b>${h(r.code)}</b>${r.name ? ` como <b>${h(r.name)}</b>` : ''}.</p>
          <button class="btn btn-go" type="button" data-action="resume" data-code="${h(r.code)}">Voltar para a sala</button>
        </section>`;
    }

    /** Nome, código e os dois botões. `extra`: campos do jogo, só ao criar a sala. */
    function homeForm(extra = '') {
      if (S.table) return tableForm();
      const d = S.drafts;
      const join = S.homeMode === 'join';
      return `
        <form class="${box} home-form" data-form="home" novalidate>
          <label class="field"><span>Seu nome</span>
            <input class="input" data-draft="name" maxlength="18" autocomplete="nickname" placeholder="Como te chamam?" enterkeyhint="go" value="${h(d.name)}">
          </label>
          ${join ? `
            <label class="field"><span>Código da sala</span>
              <input class="input input-code" data-draft="code" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD" enterkeyhint="go" value="${h(d.code)}">
            </label>` : extra}
          ${S.homeError ? `<p class="err" role="alert">${h(S.homeError)}</p>` : ''}
          <button class="btn btn-go" type="submit">${join ? 'Entrar na sala' : 'Criar sala'}</button>
          <button class="btn btn-line" type="button" data-action="mode" data-mode="${join ? 'create' : 'join'}">${join ? 'Criar uma sala nova' : 'Entrar com código'}</button>
        </form>`;
    }

    // ---------- tela do meio da mesa ----------

    /*
     * Um aparelho que ninguém segura: mostra o que a mesa inteira pode ver, e cada pessoa fica com o que é só dela no
     * próprio celular. Ele abre a sala com ?tela=1, não entra na lista de jogadores e pode ser trocado por outro a
     * qualquer momento. Os celulares sabem se ele está ligado (`st.hasScreen`).
     *
     *   tableButton()  o botão da tela inicial. Depois dele, homeForm() mostra as opções da tela da mesa
     *   tableUrl(code) e qr(texto)  para o jogo mostrar no celular como abrir a tela
     *   actFor(id, …)  o toque na tela da mesa, em nome de alguém
     *   st.wentTo      a mesa foi para outro jogo ({ game, code }), ou null
     *
     * Botões prontos: data-action="tableFull" (tela cheia) e data-action="tableOff" (desligar).
     */
    const tableButton = (cls = 'btn btn-line') => (S.table ? '' : `<button class="${cls}" type="button" data-action="tableOn">Usar este aparelho como tela da mesa</button>`);

    function tableForm() {
      return `
        <section class="${box} home-form tela-form">
          <h2>Tela da mesa</h2>
          <p>Este aparelho fica no meio da mesa e mostra a partida para todo mundo. Cada pessoa entra com o próprio celular.</p>
          <button class="btn btn-go" type="button" data-action="tableNew">Abrir uma sala nova</button>
          <form class="home-form" data-form="home" novalidate>
            <label class="field"><span>Já tem sala? Digite o código</span>
              <input class="input input-code" data-draft="code" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD" enterkeyhint="go" value="${h(S.drafts.code)}">
            </label>
            ${S.homeError ? `<p class="err" role="alert">${h(S.homeError)}</p>` : ''}
            <button class="btn btn-line" type="submit">Ligar nesta sala</button>
          </form>
          <button class="link" type="button" data-action="tableHere">Voltar: este é o meu celular</button>
        </section>`;
    }

    /** O QR code de um endereço, em SVG, com a margem branca que a câmera precisa (vazio se o /mesa.js não carregou). */
    function qr(text, label = 'QR code da sala') {
      if (!window.Mesa || !Mesa.qrMatriz) return '';
      const m = Mesa.qrMatriz(text);
      const n = m.length + 8;
      const d = m.map((row, y) => row.map((on, x) => (on ? `M${x + 4} ${y + 4}h1v1h-1z` : '')).join('')).join('');
      return `<svg class="qr" viewBox="0 0 ${n} ${n}" role="img" aria-label="${h(label)}" shape-rendering="crispEdges"><path d="M0 0h${n}v${n}H0z" fill="#fff"/><path d="${d}" fill="#1D1410"/></svg>`;
    }

    function claimBox() {
      const name = h(S.claim.name);
      return `
        <section class="${box} claim">
          <h2>Já tem ${name} nessa sala</h2>
          <p>É você em outro celular, ou abriu o site de novo? Dá para continuar de onde parou.</p>
          <button class="btn btn-go" data-action="claim">Sou eu, continuar como ${name}</button>
          <button class="btn btn-line" data-action="claimCancel">Não sou eu, usar outro nome</button>
        </section>`;
    }

    const loadingBox = () => `
      <div class="loading">
        <p>${S.room.found === 'searching' ? 'Procurando a sala' : 'Entrando na sala'}…</p>
        <button class="btn btn-line" data-action="cancelSearch">Voltar</button>
      </div>`;

    function frame(st) {
      const notices = [
        S.room.current.outdated ? '<div class="banner"><span>Este celular está com outra versão do jogo.</span> <button class="link" data-action="reload">Recarregar</button></div>' : '',
        (c.notice && c.notice(st)) || '',
      ].join('');
      return `
        <header class="topbar">
          <button class="roomchip" data-action="share" aria-label="Sala ${h(st.code)}. Tocar para convidar">Sala <b>${h(st.code)}</b></button>
          ${S.room.status !== 'online' ? '<span class="conn">Reconectando…</span>' : ''}
          <span class="top-actions">${c.guide && window.Mesa && Mesa.comoSeJoga ? '<button class="leave" data-action="rules">Ajuda</button>' : ''}<button class="leave" data-action="leave">Sair</button></span>
        </header>
        ${notices ? `<div class="avisos">${notices}</div>` : ''}
        ${c.screen(st)}`;
    }

    const tableFrame = (st) => `${S.room.current.outdated ? '<div class="avisos"><div class="banner"><span>Esta tela está com outra versão do jogo.</span> <button class="link" data-action="reload">Recarregar</button></div></div>' : ''}${c.table(st)}`;

    // ---------- redesenho ----------

    /** O que não está nos dados e se perderia ao trocar o HTML: rolagem das listas e caixas abertas. */
    function remember() {
      const scroll = [...$app.querySelectorAll('.palco, [data-scroll]')].map((el) => el.scrollTop);
      const open = [...$app.querySelectorAll('details')].map((el) => el.open);
      return () => {
        $app.querySelectorAll('.palco, [data-scroll]').forEach((el, i) => { if (scroll[i]) el.scrollTop = scroll[i]; });
        $app.querySelectorAll('details').forEach((el, i) => { if (open[i] != null) el.open = open[i]; });
      };
    }

    /** Os botões que ligam e desligam, e como cada um está. */
    const pressed = () => new Map([...$app.querySelectorAll('[aria-pressed]')].map((el) => [nameOf(el), el.getAttribute('aria-pressed')]));
    const flipped = new Map(); // quando outra pessoa mudou cada um deles pela última vez
    let mine = false; // no meio de um toque desta pessoa: o que mudar agora foi ela que mudou

    function render() {
      if (c.holding && c.holding()) {
        S.pending = true;
        return;
      }
      S.pending = false;
      const known = S.room && !S.claim ? S.state : null;
      const st = known && c.onScreen ? c.onScreen(known) : known;
      S.onScreen = st;
      const now = momentOf(st);
      const moved = now !== S.moment;
      S.moment = now;
      if (st && moved) rest();
      if (st && c.before) c.before(st, moved);
      const key = !S.room ? 'home' : S.claim ? 'claim' : !st ? 'loading' : c.key ? c.key(st) : now;
      const changed = key !== S.screenKey;
      S.screenKey = key;

      // a partida andou com uma pergunta aberta: ela não vale mais
      document.querySelectorAll('dialog.ask-dialog[data-at]').forEach((d) => {
        if (d.open && d.dataset.at !== String(now)) d.close('no');
      });

      const html = st ? (S.table ? tableFrame(st) : frame(st)) : key === 'home' ? c.home() : key === 'claim' ? claimBox() : loadingBox();

      const active = $app.contains(document.activeElement) ? document.activeElement : null;
      const focusKey = active && selectorOf(active);
      const caret = active && typing(active) ? [active.selectionStart, active.selectionEnd] : null;
      const restore = changed ? null : remember();

      root.dataset.screen = !st ? 'home' : S.table ? 'table' : isLive(st) ? 'game' : st.phase;
      root.dataset.phase = st ? st.phase : '';
      const was = pressed();
      $app.innerHTML = html;
      if (!mine) for (const [name, on] of pressed()) if (was.has(name) && was.get(name) !== on) flipped.set(name, Date.now());
      $app.querySelectorAll('[data-draft]').forEach((el) => {
        const v = S.drafts[el.dataset.draft];
        if (v != null && el.value !== v) el.value = v;
      });

      if (changed) {
        const top = $app.querySelector('.hero, .stage, .espera, .final, .palco');
        if (top) top.classList.add('enter');
        window.scrollTo({ top: 0 });
      } else restore();

      fit();

      const el = focusKey && $app.querySelector(focusKey);
      if (el && !el.disabled) {
        el.focus({ preventScroll: true });
        if (caret) try { el.setSelectionRange(caret[0], caret[1]); } catch { /* campo sem seleção */ }
      }

      const need = !!st && !S.table && !!c.needsMe && !!c.needsMe(st);
      const { title = 'Sua vez', buzz: pattern = 35 } = c.need || {};
      document.title = !st ? c.title : S.table ? `Tela da mesa — ${c.title}` : need ? `• ${title} — ${c.title}` : `Sala ${st.code} — ${c.title}`;
      if (need && S.buzzed !== now) buzz(pattern);
      if (need || !st) S.buzzed = now;
      if (st && S.table) keepAwake();
      if (st && c.after) c.after(st, { moved, changed });
      S.watching = !!st;
    }

    // ---------- eventos ----------

    document.addEventListener('input', (e) => {
      const k = e.target.dataset && e.target.dataset.draft;
      if (!k) return;
      const typed = e.target.value;
      const v = k === 'code' ? typed.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4) : c.clean ? c.clean(k, typed) ?? typed : typed;
      if (v !== typed) e.target.value = v;
      S.drafts[k] = v;
    });

    function enter() {
      if (S.table) {
        const code = Salas.normalizeCode(S.drafts.code || '');
        if (code.length === 4) return openRoom(code);
        S.homeError = 'O código tem 4 letras.';
        return render();
      }
      const name = (S.drafts.name || '').trim();
      if (!name) {
        S.homeError = 'Escreva seu nome para entrar.';
        render();
        $app.querySelector('[data-draft="name"]').focus();
        return;
      }
      S.homeError = '';
      try {
        if (S.homeMode === 'join') {
          const code = Salas.normalizeCode(S.drafts.code || '');
          if (code.length !== 4) throw new Error('O código tem 4 letras.');
          openRoom(code, { name });
        } else {
          createRoom(name);
        }
      } catch (err) {
        if (S.room) closeRoom(); // sem sala aberta, o que a pessoa escreveu continua nos campos
        S.homeError = err.message;
        render();
      }
    }

    document.addEventListener('submit', (e) => {
      e.preventDefault();
      const { form } = e.target.dataset;
      if (form === 'home') enter();
      else if (c.submit && S.state && !resting()) c.submit(form, S.state);
    });

    const common = {
      mode(el) {
        S.homeMode = el.dataset.mode;
        S.homeError = '';
        render();
        if (S.homeMode === 'join') $app.querySelector('[data-draft="code"]').focus();
      },
      async share() {
        if (window.Mesa && Mesa.convite()) return;
        const { code } = S.room;
        const url = inviteUrl(code);
        if (navigator.share) {
          try { await navigator.share({ title: c.title, text: `Bora jogar? Sala ${code}`, url }); return; } catch { /* cancelado */ }
        }
        try {
          await navigator.clipboard.writeText(url);
          toast('Link do convite copiado.');
        } catch {
          toast(url);
        }
      },
      async leave() {
        const cost = S.state && c.leave ? c.leave(S.state) : '';
        if (!(await ask(`Sair desta sala? ${cost || 'Os outros continuam jogando.'}`, 'Sair', { anyPhase: true }))) return;
        const room = S.room;
        if (!room) return;
        S.room = null; // a saída é minha: não tratar como "saí em outro aparelho"
        try { room.leave(); } catch { /* já tinha saído */ }
        room.close();
        goHome();
      },
      cancelSearch() { goHome(S.room ? S.room.code : ''); },
      rules() { Mesa.comoSeJoga(); },
      avatarEdit() { Avatar.abre(); },
      reload() { location.reload(); },
      resume(el) { openRoom(el.dataset.code); },
      claim() {
        const { room } = S;
        try {
          room.claim(S.claim.id);
          S.claim = null;
          onRoomChange();
        } catch (err) {
          goHome(room.code, err.message);
        }
      },
      claimCancel() { goHome(S.room.code, 'Escolha outro nome para entrar.'); },
      tableOn() { S.table = true; S.homeError = ''; render(); window.scrollTo({ top: 0 }); },
      tableHere() { S.table = false; S.homeError = ''; render(); },
      tableNew() { createFromTable(); },
      async tableOff() {
        if (await ask('Desligar esta tela? A partida continua nos celulares.', 'Desligar', { anyPhase: true })) goHome();
      },
      tableFull() {
        if (document.fullscreenElement) document.exitFullscreen();
        else if (root.requestFullscreen) root.requestFullscreen().catch(() => toast('Este aparelho não deixa abrir em tela cheia.'));
      },
    };

    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-action]');
      if (!el || el.disabled) return;
      const a = el.dataset.action;
      // Outra pessoa mudou a fase um instante antes, ou é resto de um toque duplo: este toque era para o botão de antes.
      if (resting() && !anytime.has(a)) return;
      // Outra pessoa acabou de tocar neste mesmo botão de ligar e desligar: este toque desfaria o dela.
      if (el.matches('[aria-pressed]') && Date.now() - (flipped.get(nameOf(el)) || 0) < SETTLE_MS) return;
      mine = true;
      try {
        if (common[a]) common[a](el);
        else if (c.action) c.action(a, el, S.state);
        else act(a);
      } finally {
        mine = false;
      }
    });

    // Na espera e no fim, tocar numa pessoa da lista (`data-pessoa`) abre o avatar e o perfil dela. No meio da partida, só pela aba "Mesa".
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-pessoa]');
      if (el && window.Mesa && S.room && !S.table && !isLive(S.onScreen) && !e.target.closest('button, a, input, label')) Mesa.passa(el.dataset.pessoa);
    });

    // Mantém a tela acesa enquanto o celular está numa sala.
    let wakeLock = null;
    async function keepAwake() {
      if (!S.state || wakeLock || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
      wakeLock = 'pedindo'; // um pedido por vez
      try {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      } catch { wakeLock = null; /* sem permissão: tudo bem */ }
    }
    document.addEventListener('visibilitychange', keepAwake);
    document.addEventListener('pointerdown', keepAwake);

    // ---------- início ----------

    function start() {
      // Abriu pelo link da sala (ou recarregou): se este celular já está nela, volta direto.
      const code = Salas.normalizeCode(params.get('sala') || '');
      if (S.table) {
        if (code) openRoom(code);
        else render();
      } else if (code && Salas.recentRooms(GAME.id).some((r) => r.code === code && r.playerId)) openRoom(code);
      // Senão, a turma pode ter vindo de outro jogo da Igoteca: entra direto na sala nova (mesa.js).
      else if (!window.Mesa || !Mesa.recebe(GAME.id, {
        cria: (nome, sala) => createRoom(nome, sala),
        entra: (nome, sala) => openRoom(sala, { name: nome }),
        erro: goHome,
      })) render();
    }

    return { S, $app, h, plural, list, initial, toast, ask, buzz, act, rest, resting, render, isHost, isLive, trocaBtn, inviteUrl, resumeBox, homeForm, avatarBox, faceOf, endMatch, goHome, start, tableUrl, tableButton, qr, actFor };
  }

  // Fora do game(): para a página de um celular só, que não tem sala mas usa a mesma arrumação e as mesmas perguntas.
  window.Base = { game, h, plural, list, initial, toast, ask, buzz, rest, resting, fit };
})();
