/*
 * turma.js — a mesa da Igoteca: a turma se junta aqui, vê quem chegou, vai de jogo em jogo e volta.
 *
 * É uma sala comum (vendor/salas.js), sem regras de jogo. Levar todo mundo para um jogo e trazer de
 * volta é com a Mesa (mesa.js), a mesma que funciona dentro dos jogos.
 */
(function () {
  'use strict';

  const { Salas, Mesa } = window;
  const $mesa = document.querySelector('#mesa');
  if (!Salas || !Mesa || !$mesa) return; // sem eles, a Igoteca é só a estante

  const ID = 'igoteca';
  const VALE = 12 * 60 * 60 * 1000; // reabrir a Igoteca volta sozinho para a mesa de hoje
  const JOGO = {
    id: ID,
    maxPlayers: 20,
    version: 1,
    setup: () => ({ voltou: [] }), // as idas que já terminaram
    apply(st, ev) {
      // A turma voltou daquela ida. Fica a lista toda: um celular que acorda tarde marca uma ida
      // antiga, e isso não pode apagar a marca das novas.
      if (ev.type === 'voltou') {
        if (!ev.data || typeof ev.data.id !== 'string') throw new Error('id');
        if (!st.voltou.includes(ev.data.id)) st.voltou.push(ev.data.id);
      }
      // O avatar e o perfil de cada um. Quem está com a página de antes ignora este evento, e nada muda para ele.
      if (ev.type === 'avatar') {
        const { a, p } = ev.data || {};
        if (window.Avatar && (a || !p)) (st.avatares = st.avatares || {})[ev.by] = Avatar.limpa(a);
        if (window.Partidas && p) (st.perfis = st.perfis || {})[ev.by] = Partidas.limpaCartao(p); // as contas dela, por jogo
      }
    },
  };

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const params = new URLSearchParams(location.search);
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const JOGOS = window.IGOTECA_JOGOS || [];

  let viagem = null; // a mesa voltou de um jogo: { code, ida }
  let sala = null;
  let entrando = ''; // nome de quem está entrando por código
  let criando = false;
  let dono = null; // já tem alguém com esse nome: "sou eu?"
  let form = null; // { modo: 'abrir' | 'entrar', nome, code, erro }
  let pergunta = null; // { de, texto, sim, faz }
  let aoMudar = () => {};
  let avisaMesa = () => {};
  let euDesde = 0; // quando esta página me viu na mesa
  let semPuxar = ''; // ida que já não leva ninguém sozinha
  let voltaramDesde = 0;
  let chegou = { id: '', em: 0, vivo: false }; // quando esta página soube da ida (0: já era assim quando entrei)
  let batida = Date.now(); // para saber se o celular dormiu: dormindo, os relógios da página param
  let ligado = null; // conexão de agora (null: ainda não subiu nesta mesa)
  let religou = 0; // última vez que a conexão caiu e voltou
  setInterval(() => { batida = Date.now(); }, 3000);
  let todosDesde = 0; // desde quando está todo mundo aqui, com uma ida aberta
  let relogio = 0;
  let ultimo = '';
  let avatarMandado = ''; // o avatar e o perfil que esta página já mandou para a mesa

  const nomeSalvo = () => { try { return Salas.lastName() || ''; } catch { return ''; } };

  // ---------- sala ----------

  /** Para onde a mesa foi, se ainda não voltou. */
  function ida() {
    const c = sala && sala.current;
    return c && c.goto && c.state && !c.state.voltou.includes(qual(c.goto)) ? c.goto : null;
  }
  /** Cada ida tem um código de sala só dela. Jogo de um celular só não tem sala: vale o id. */
  const qual = (g) => g.code || g.id;

  const AGORA = 20000; // ida mais nova que isso acabou de acontecer: leva todo mundo
  const TODOS = 40000; // mais que o tempo de perceber um celular que sumiu sem avisar
  const ESPIA = 2500; // tempo de saber quem está aqui antes de levar quem acabou de chegar

  /**
   * Quem chega depois vai junto para o jogo, mas não se a turma já está de volta aqui (quem levou, ou
   * duas pessoas que estavam na mesa): aí o aviso da mesa mostra o jogo, e cada um decide.
   */
  function idaParaMesa() {
    const g = ida();
    if (!g || !g.code) return g;
    const c = sala.current;
    const agora = Date.now();
    if (chegou.id !== g.id) {
      // Está acontecendo agora? Sim, se este aparelho viu a ida chegar, acordado. A hora da ida também
      // serve, mas só para dizer que sim: ela é do relógio de outro celular, que pode estar adiantado.
      const jaEstava = !!euDesde && agora - euDesde > ESPIA;
      const dormia = agora - batida > 8000 || agora - religou < 5000;
      const idade = Math.abs(agora - g.ts);
      chegou = { id: g.id, em: jaEstava ? agora : 0, vivo: (jaEstava && !dormia) || idade < AGORA };
      voltaramDesde = 0; // era da ida anterior
      setTimeout(() => avisaMesa(), ESPIA + 50);
    }
    if (chegou.vivo) return g;
    // Ouvido aqui depois de eu saber da ida: só "online" não basta, quem saiu agora ainda parece estar.
    const voltou = (id) => c.online.has(id) && sala.heardFrom(id) > chegou.em;
    const voltaram = voltou(g.by) || c.players.filter((p) => p.id !== c.me && p.joinedAt < g.ts && voltou(p.id)).length > 1;
    if (voltaram) voltaramDesde = voltaramDesde || agora;
    if (voltaramDesde && agora - voltaramDesde > 10000) semPuxar = g.id;
    if (!voltaram) voltaramDesde = 0;
    const cedo = !euDesde || agora - Math.max(euDesde, chegou.em) < ESPIA;
    return { ...g, puxa: !cedo && !voltaram && semPuxar !== g.id };
  }

  function abreSala(code) {
    fechaSala();
    const opts = {};
    if (LOCAL && params.get('brokers')) opts.brokers = params.get('brokers').split(',');
    if (LOCAL && params.get('away')) opts.awayAfterMs = Number(params.get('away')) * 1000;
    const r = new Salas.Room(JOGO, code, opts);
    sala = r;
    r.subscribe(mudou);
    Mesa.conecta(ID, {
      subscribe(fn) { avisaMesa = fn; return r.subscribe(fn); },
      ver() {
        const c = r.current;
        return {
          code: c.code,
          achou: c.found === 'found',
          ligado: c.status === 'online',
          eu: c.player,
          host: c.host,
          gente: c.players.filter((p) => !p.away || (c.player && p.id === c.player.id)),
          goto: idaParaMesa(),
          passe: c.hostPass,
          perto: (id) => c.online.has(id),
          avatares: c.state && c.state.avatares,
          perfis: (c.state && c.state.perfis) || {},
        };
      },
      waitAtLeast: (ms) => r.waitAtLeast(ms),
      ir: (jogo, novo) => r.goTo(jogo, novo),
      cancela: () => r.cancelGoTo(),
      passa: (id) => r.passHost(id),
      kickStatus: (id) => r.kickStatus(id),
      voteKick: (id, sim) => r.voteKick(id, sim),
    }, { convite: `${location.origin}${location.pathname}?sala=${r.code}`, lembrete: false });
    r.start().catch((e) => { if (sala === r) inicio('', e.message); });
    endereco(r.code);
    return r;
  }

  function fechaSala() {
    Mesa.desconecta();
    if (sala) sala.close();
    sala = null;
    entrando = '';
    dono = null;
    pergunta = null;
    euDesde = 0;
    todosDesde = 0;
    voltaramDesde = 0;
    chegou = { id: '', em: 0, vivo: false };
    ligado = null;
    religou = 0;
    avatarMandado = '';
    avisaMesa = () => {};
    clearTimeout(relogio);
  }

  function endereco(code) {
    const q = new URLSearchParams();
    if (code) q.set('sala', code);
    for (const k of ['brokers', 'away']) if (LOCAL && params.get(k)) q.set(k, params.get(k));
    history.replaceState(null, '', `${location.pathname}${String(q) ? `?${q}` : ''}${location.hash}`);
  }

  /** Sem mesa. Com `code`, pronto para tentar de novo. */
  function inicio(code, erro) {
    fechaSala();
    endereco('');
    form = code || erro ? { modo: code ? 'entrar' : 'abrir', code: code || '', nome: nomeSalvo(), erro } : null;
    desenha();
  }

  function cria(nome, code = Salas.newCode()) {
    const r = abreSala(code);
    criando = true; // são dois eventos (mesa + eu): não reage ao primeiro sozinho
    try { r.create(nome, {}); } finally { criando = false; }
    form = null;
    mudou();
  }

  function entra(nome, code) {
    abreSala(code);
    entrando = nome;
    form = null;
    mudou();
  }

  function mudou() {
    const r = sala;
    if (!r || criando) return;
    const c = r.current;
    if (c.status === 'online') {
      if (ligado === false) religou = Date.now();
      ligado = true;
    } else if (ligado) ligado = false;
    if (!c.player && entrando) {
      if (c.found === 'found') {
        const nome = entrando;
        entrando = '';
        try { r.join(nome); return; } catch (e) {
          if (e.code !== 'name_taken' || !e.player) return inicio(r.code, e.message);
          dono = e.player;
        }
      } else if (c.found === 'missing') {
        return inicio(r.code, 'Mesa não encontrada. Se o código é de um jogo, abra o jogo e digite lá.');
      }
    } else if (!c.player && c.removed) {
      return inicio('', c.removed === 'kicked' ? 'A turma votou para tirar você da mesa.' : 'Você saiu da mesa em outro aparelho.');
    } else if (!c.player && !dono && c.found === 'found') {
      return inicio(r.code, '');
    } else if (!c.player && !dono && c.found === 'missing') {
      return inicio('', 'Essa mesa não existe mais. Abra uma nova.');
    }
    if (c.player) {
      if (!euDesde) {
        euDesde = Date.now();
        setTimeout(() => { if (sala === r) avisaMesa(); }, ESPIA + 50);
      }
      confereVolta(c);
      mandaAvatar(c);
    }
    desenha();
  }

  /** Uma vez ao entrar e outra a cada mudança: a mesma pessoa em dois aparelhos não fica trocando o próprio avatar. */
  function mandaAvatar(c) {
    if (!window.Avatar || !c.state) return;
    const { a } = Avatar.guardado();
    const cartao = window.Partidas ? Partidas.cartao() : {};
    const p = Object.keys(cartao).length ? cartao : null;
    const texto = JSON.stringify([a, p]);
    if (texto === avatarMandado) return;
    avatarMandado = texto;
    const la = (meu, onde) => !meu || JSON.stringify((onde || {})[c.player.id]) === JSON.stringify(meu);
    if (la(a, c.state.avatares) && la(p, c.state.perfis)) return;
    try { sala.act('avatar', { a, ...(p && { p }) }); } catch { /* saiu bem agora */ }
  }
  for (const x of [window.Avatar, window.Partidas]) if (x) x.ouve(() => { if (sala && sala.current.player) mudou(); });

  /** Marca que a turma voltou, para ninguém mais ser levado àquele jogo. */
  function confereVolta(c) {
    const marca = (id) => { try { sala.act('voltou', { id }); } catch { /* outro celular já marcou */ } };
    const voltei = viagem && viagem.code === c.code;
    if (voltei && viagem.ida && !c.state.voltou.includes(viagem.ida)) return marca(viagem.ida);
    const g = ida();
    if (!g) { todosDesde = 0; return; }
    // Entrou no jogo digitando o código e voltou com a turma: não sabe que ida era, mas não vai de novo.
    if (voltei && !viagem.ida && g.code && Date.now() - euDesde < 4000) Mesa.jaVi(g.id);
    // Jogo de um celular só, no meu: se estou olhando a Igoteca, voltei.
    if (!g.code && g.by === c.player.id && Date.now() - g.ts > 8000) return marca(g.id);
    // Cada um voltou por conta própria: com todo mundo aqui por um tempo, aquela ida acabou.
    const todos = g.code && c.players.length > 1 && c.players.every((p) => c.online.has(p.id));
    if (!todos) { todosDesde = 0; return; }
    todosDesde = todosDesde || Date.now();
    clearTimeout(relogio);
    if (Date.now() - todosDesde >= TODOS) marca(g.code);
    else relogio = setTimeout(mudou, TODOS - (Date.now() - todosDesde) + 50);
  }

  // ---------- desenho ----------

  const cor = (i) => Mesa.CORES[i % Mesa.CORES.length];
  const nomeJogo = (id) => (JOGOS.find((j) => j.id === id) || { nome: 'outro jogo' }).nome;

  function htmlForm() {
    const abrir = form.modo === 'abrir';
    return `
      <form class="bloco mesa-form" data-form novalidate>
        <h2>${abrir ? 'Abrir uma mesa' : 'Entrar na mesa'}</h2>
        ${form.erro ? `<p class="mesa-erro" role="alert">${esc(form.erro)}</p>` : ''}
        <div class="mesa-campos">
          ${abrir ? '' : `<label>Código<input name="code" value="${esc(form.code)}" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD" class="mesa-cod"></label>`}
          <label>Seu nome<input name="nome" value="${esc(form.nome)}" maxlength="20" autocomplete="nickname" placeholder="Como te chamam"></label>
        </div>
        <div class="mesa-botoes">
          <button type="submit" class="mb cheio">${abrir ? 'Abrir mesa' : 'Entrar'}</button>
          <button type="button" class="mb" data-mesa="volta">Voltar</button>
        </div>
      </form>`;
  }

  const htmlInicio = () => `
    <div class="dupla">
      <button type="button" class="bloco" data-mesa="abrir">Abrir uma mesa</button>
      <button type="button" class="bloco escuro" data-mesa="entrar">Tenho um código</button>
    </div>`;

  /** Uma pergunta ou um aviso, numa caixa debaixo da mesa. */
  const htmlRecado = (texto, botoes = '', papel = '') => `<div class="bloco escuro mesa-aviso" ${papel}><p>${texto}</p>${botoes ? `<div class="mesa-botoes">${botoes}</div>` : ''}</div>`;
  const htmlBotao = (faz, texto, cheio, id) => `<button type="button" class="mb${cheio ? ' cheio' : ''}" data-mesa="${faz}"${id ? ` data-id="${esc(id)}"` : ''}>${esc(texto)}</button>`;

  function htmlAviso(c, g) {
    if (pergunta) return htmlRecado(esc(pergunta.texto), htmlBotao('sim', pergunta.sim, true) + htmlBotao('nao', 'Cancelar'), 'role="alert"');
    const votos = c.players.filter((p) => p.id !== c.player.id).map((p) => ({ p, k: sala.kickStatus(p.id) })).filter(({ k }) => k.votes && !k.mine);
    if (votos.length) {
      const { p, k } = votos[0];
      return htmlRecado(`Querem tirar <b>${esc(p.name)}</b> da mesa: ${k.votes} de ${k.needed} votos.`, htmlBotao('pessoa', 'Votar também', true, p.id));
    }
    if (g) {
      const quem = c.players.find((p) => p.id === g.by);
      return g.code
        ? htmlRecado(`A mesa está no <b>${esc(nomeJogo(g.game))}</b>.`, htmlBotao('vai', 'Ir para lá', true))
        : htmlRecado(`Estão no <b>${esc(nomeJogo(g.game))}</b>, no celular de <b>${esc(quem ? quem.name : 'alguém')}</b>.`);
    }
    const eu = c.host && c.host.id === c.player.id;
    const n = c.players.filter((p) => !p.away).length;
    return htmlRecado(eu
      ? n < 2 ? 'Toque em <b>Convidar</b> e mostre o QR code para a turma.' : 'Escolha uma caixa e leve todo mundo.'
      : `Quem leva a mesa é <b>${esc(c.host ? c.host.name : 'quem organiza')}</b>. Escolham juntos.`);
  }

  function htmlMesa(c) {
    // Só conta como "no jogo" se tem alguém fora: se está todo mundo aqui, a partida acabou.
    const g = ida() && (!ida().code || c.players.some((p) => !c.online.has(p.id) && p.id !== c.player.id)) ? ida() : null;
    const avatares = (c.state && c.state.avatares) || {};
    const gente = c.players.map((p, i) => {
      const eu = p.id === c.player.id;
      const aqui = eu || c.online.has(p.id);
      const onde = aqui ? '' : g && g.code ? `no ${nomeJogo(g.game)}` : p.away ? 'ausente' : 'sem conexão';
      const nota = onde || [eu ? 'você' : '', c.host && c.host.id === p.id ? 'organiza' : ''].filter(Boolean).join(', ');
      const curta = !aqui ? (g && g.code ? 'no jogo' : p.away ? 'ausente' : 'sem rede') : eu ? 'você' : c.host && c.host.id === p.id ? 'organiza' : '';
      return `<li class="${aqui ? '' : 'longe'}"><button type="button" class="pessoa" data-mesa="pessoa" data-id="${esc(p.id)}" aria-label="${esc(p.name)}${nota ? `, ${esc(nota)}` : ''}. Ver o perfil"><span><b>${esc(p.name)}</b><small>${curta}</small></span>${Mesa.figura(p.name, avatares[p.id], cor(i))}</button></li>`;
    }).join('');
    const n = c.players.length;
    return `
      <ul class="mesa-gente${n > 7 ? ' filas' : ''}" style="--n:${Math.min(n, 7)}" aria-label="Quem está na mesa">${gente}</ul>
      <div class="bloco mesa-topo">
        <h2>Mesa <b aria-label="${esc(Array.from(c.code).join(' '))}">${esc(c.code)}</b></h2>
        <button type="button" class="mb cheio" data-mesa="convida">Convidar</button><button type="button" class="mb fio" data-mesa="sai">Sair</button>
      </div>
      ${c.status === 'online' ? '' : `<div class="bloco escuro mesa-aviso" role="status"><p>${c.status === 'offline' ? 'Sem conexão. Tentando de novo…' : 'Conectando…'}</p></div>`}
      ${htmlAviso(c, g)}`;
  }

  function desenha() {
    const c = sala && sala.current;
    let html;
    if (c && c.player) html = htmlMesa(c);
    else if (sala && dono) html = `<div class="bloco mesa-form"><h2>Você é ${esc(dono.name)}?</h2><p>Já tem alguém com esse nome na mesa ${esc(sala.code)}.</p><div class="mesa-botoes">${htmlBotao('souEu', 'Sou eu', true)}${htmlBotao('outroNome', 'Usar outro nome')}</div></div>`;
    else if (sala) html = `<div class="bloco mesa-form"><h2>Procurando a mesa ${esc(sala.code)}…</h2><div class="mesa-botoes">${htmlBotao('desiste', 'Cancelar')}</div></div>`;
    else html = form ? htmlForm() : htmlInicio();
    const igual = html.replace(/(\sid="|url\(#)[^")]+/g, '$1'); // cada avatar desenhado leva ids só dele: não é mudança
    if (igual !== ultimo) {
      // O redesenho apaga o botão em que o teclado estava: devolve o foco.
      const d = $mesa.contains(document.activeElement) ? document.activeElement.dataset : {};
      ultimo = igual;
      $mesa.innerHTML = html;
      if (d.mesa) {
        const b = [...$mesa.querySelectorAll('[data-mesa]')].find((x) => x.dataset.mesa === d.mesa && x.dataset.id === d.id);
        if (b) b.focus({ preventScroll: true });
      }
    }
    $mesa.hidden = false;
    document.body.classList.toggle('com-mesa', !!(c && c.player)); // com a turma em cima da pilha, o meu avatar sozinho sai
    aoMudar(c && c.player ? c.players.filter((p) => !p.away).length : 0);
  }

  function foca(sel) {
    const el = $mesa.querySelector(sel);
    if (el) el.focus();
  }

  /** A pergunta fechou: o teclado volta para o botão que a abriu (ou para o primeiro que houver). */
  function devolveFoco({ mesa, id }) {
    const bs = [...$mesa.querySelectorAll('[data-mesa]')];
    const b = bs.find((x) => x.dataset.mesa === mesa && x.dataset.id === id) || bs[0];
    if (b) b.focus({ preventScroll: true });
  }

  // ---------- botões ----------

  const faz = {
    abrir() { form = { modo: 'abrir', code: '', nome: nomeSalvo(), erro: '' }; desenha(); foca('[name="nome"]'); },
    entrar() { form = { modo: 'entrar', code: '', nome: nomeSalvo(), erro: '' }; desenha(); foca('[name="code"]'); },
    volta() { form = null; endereco(''); desenha(); foca('[data-mesa]'); },
    desiste: () => inicio(''),
    souEu() {
      const { id } = dono;
      dono = null;
      try { sala.claim(id); } catch (e) { return inicio(sala.code, e.message); }
      mudou();
    },
    outroNome() { const { code } = sala; inicio(code); form.nome = ''; desenha(); foca('[name="nome"]'); },
    convida: () => Mesa.convite(),
    vai: () => Mesa.vai(),
    sai() {
      pergunta = { de: { mesa: 'sai' }, texto: 'Sair da mesa? A turma continua.', sim: 'Sair', faz() { sala.leave(); inicio(''); } };
      desenha();
      foca('[data-mesa="nao"]');
    },
    /** O meu abre a minha folha (voce.js). O dos outros: o avatar, o perfil, passar a organização e votar para tirar. */
    pessoa(b) {
      const { player } = sala.current;
      if (window.Voce && player && player.id === b.dataset.id) window.Voce.abre();
      else Mesa.passa(b.dataset.id);
    },
    sim() {
      const p = pergunta;
      pergunta = null;
      try {
        p.faz();
      } catch (e) {
        if (e.code === 'offline') pergunta = { ...p, texto: e.message }; // dá para tentar de novo
        // senão, a pessoa já saiu
      }
      desenha();
      if (pergunta) foca('[data-mesa="sim"]');
      else devolveFoco(p.de);
    },
    nao() {
      const { de } = pergunta;
      pergunta = null;
      desenha();
      devolveFoco(de);
    },
  };

  $mesa.addEventListener('click', (e) => {
    const b = e.target.closest('[data-mesa]');
    if (b && faz[b.dataset.mesa]) faz[b.dataset.mesa](b);
  });
  $mesa.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const nome = f.nome.value.trim();
    const code = f.code ? Salas.normalizeCode(f.code.value) : '';
    form = { modo: form.modo, nome, code, erro: '' };
    if (f.code && code.length !== 4) form.erro = 'O código tem 4 letras.';
    else if (!nome) form.erro = 'Escreva seu nome.';
    if (form.erro) {
      desenha();
      foca(nome ? '[name="code"]' : '[name="nome"]');
      return;
    }
    try {
      if (form.modo === 'abrir') cria(nome);
      else entra(nome, code);
    } catch (err) {
      inicio(code, err.message);
    }
  });
  window.addEventListener('pageshow', (e) => { if (e.persisted) mudou(); });

  window.Turma = {
    /** `ouve(n)`: quantas pessoas há na mesa agora (0 = sem mesa). */
    inicia(ouve) {
      aoMudar = ouve;
      const minhas = Salas.recentRooms(ID).filter((r) => r.playerId);
      const tenho = (code) => minhas.some((r) => r.code === code);
      viagem = Mesa.recebe(ID, {
        cria: (nome, code) => (tenho(code) ? abreSala(code) : cria(nome, code)),
        entra: (nome, code) => (tenho(code) ? abreSala(code) : entra(nome, code)),
        erro: inicio,
      });
      const code = Salas.normalizeCode(params.get('sala') || '');
      if (viagem) { /* a Mesa já abriu */ }
      else if (code && tenho(code)) abreSala(code);
      else if (code) form = { modo: 'entrar', code, nome: nomeSalvo(), erro: '' };
      else if (minhas[0] && Date.now() - minhas[0].at < VALE) abreSala(minhas[0].code);
      if (sala) mudou(); else desenha();
    },
    /** Com mesa, o que a ficha do jogo oferece no lugar de "Jogar" (ver Mesa.podeLevar). Sem mesa, null. */
    podeLevar: (id) => (sala && sala.current.player && Mesa.podeLevar ? Mesa.podeLevar(id) : null),
    /** Com mesa, escolher um jogo é levar a turma. Devolve false se não há mesa (o link segue normal). */
    escolhe(id) {
      if (!sala || !sala.current.player) return false;
      Mesa.detalhe(id);
      return true;
    },
  };
})();
