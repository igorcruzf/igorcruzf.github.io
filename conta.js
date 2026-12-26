/*
 * conta.js — a conta da Igoteca, para quem quer o mesmo avatar e o mesmo perfil em mais de um aparelho. É opcional, e jogar nunca passa por ela.
 *
 * O celular manda: os jogos leem só o que está guardado nele (avatar.js e o último nome das salas). A conta é uma cópia, que a
 * página da Igoteca confere em segundo plano. Sem internet, sem conta ou sem configuração, tudo segue como estava.
 *
 * Entra com o Google, então ninguém cria senha. No banco fica um documento por pessoa, `pessoas/{uid}`: { nome, avatar, em }. Só ela lê
 * e muda (firestore.rules). As partidas ficam em outro, `partidas/{uid}`: { lista, em }, para quem só mudou de avatar não ler nem gravar
 * a lista inteira. O código do Firebase só é baixado por quem já ligou a conta ou abriu a folha da pessoa.
 *
 *   Conta.existe            há um projeto configurado (conta-config.js)?
 *   Conta.estado()          { passo, email, aviso, conflito, partidas }. partidas: a conta está guardando as partidas? passo: 'fora', 'entrando', 'escolher', 'dentro' ou 'voltar'
 *   Conta.prepara()         baixa o que o botão do Google precisa: a janela só abre se vier direto do toque
 *   Conta.entra()           abre a janela do Google e junta o que há na conta com o que há no celular
 *   Conta.escolhe('conta' | 'celular')   quando os dois têm avatares diferentes
 *   Conta.desiste()         fechou a pergunta sem escolher: continua sem conta
 *   Conta.sincroniza()      leva ou traz o que mudou desde a última vez
 *   Conta.sai()             o avatar, o nome e as partidas continuam no celular
 *   Conta.apaga()           apaga os documentos e o login. O avatar e as partidas continuam no celular
 *   Conta.ouve(fn)          chama fn a cada mudança de estado
 */
(function () {
  'use strict';

  const { Avatar, Salas, Partidas } = window;
  const cfg = window.IGOTECA_CONTA;
  const ONDE = 'igoteca:conta';
  const VERSAO = '13.5.0';

  const ouvintes = new Set();
  const est = { passo: 'fora', email: '', aviso: '', conflito: null, partidas: false };

  // ---------------------------------------------------------------- o que o celular sabe da conta
  // { uid, email, em, nome }: de quem é, e como estavam o avatar e o nome na última vez que os dois lados ficaram iguais.

  const le = () => { try { const c = JSON.parse(localStorage.getItem(ONDE)); return c && c.uid ? c : null; } catch { return null; } };
  const poe = (c) => { try { if (c) localStorage.setItem(ONDE, JSON.stringify(c)); else localStorage.removeItem(ONDE); } catch { /* sem acesso: entra de novo na próxima */ } };
  const nome = () => { try { return Salas.lastName() || ''; } catch { return ''; } };

  function muda(novo) {
    Object.assign(est, { aviso: '' }, novo);
    ouvintes.forEach((fn) => fn());
  }

  // ---------------------------------------------------------------- Firebase

  let pronto = null;
  const baixa = (cfg && cfg.baixa) || ((m) => import(`https://www.gstatic.com/firebasejs/${VERSAO}/firebase-${m}.js`));

  function prepara() {
    if (!pronto) {
      pronto = Promise.all(['app', 'auth', 'firestore-lite'].map((m) => baixa(m))).then(async ([A, U, F]) => {
        const app = A.initializeApp(cfg.config);
        const auth = U.getAuth(app);
        auth.languageCode = 'pt-BR';
        const google = new U.GoogleAuthProvider();
        google.setCustomParameters({ prompt: 'select_account' });
        await auth.authStateReady();
        return { U, F, auth, google, db: F.getFirestore(app) };
      });
      pronto.catch(() => { pronto = null; }); // sem internet: tenta de novo no próximo toque
    }
    return pronto;
  }

  const onde = (k, uid) => k.F.doc(k.db, 'pessoas', uid);

  async function busca(k, uid) {
    const d = await k.F.getDoc(onde(k, uid));
    if (!d.exists()) return null;
    const { nome: n, avatar, em } = d.data();
    let a = {};
    try { a = Avatar.limpa(JSON.parse(avatar)); } catch { /* ainda não montou */ }
    return { nome: String(n || ''), a: Object.keys(a).length ? a : null, em: Number(em) || 0 };
  }

  const daqui = () => { const g = Avatar.guardado(); return { nome: nome(), a: g.escolhido ? g.a : null, em: g.escolhido ? g.em : 0 }; };

  async function sobe(k, uid, d) {
    await k.F.setDoc(onde(k, uid), { nome: d.nome, avatar: d.a ? JSON.stringify(Avatar.limpa(d.a)) : '', em: Math.round(d.em) });
  }

  function desce(d) {
    const g = Avatar.guardado();
    if (d.a && !(g.escolhido && g.em === d.em && Avatar.igual(g.a, d.a))) Avatar.guarda(d.a, d.em); // igual: não acorda quem ouve
    if (d.nome && d.nome !== nome()) Salas.rememberName(d.nome);
  }

  /**
   * Junta as partidas da conta com as deste celular. Nenhuma some e nenhuma conta duas vezes, então não há o que perguntar. Se não
   * der agora, o avatar e o nome já estão certos, e a próxima visita tenta de novo.
   */
  async function levaPartidas(k, uid) {
    if (!Partidas) return false;
    try {
      const doc = k.F.doc(k.db, 'partidas', uid);
      const d = await k.F.getDoc(doc);
      let la = [];
      try { la = d.exists() ? Partidas.limpa(JSON.parse(d.data().lista)) : []; } catch { /* veio estragada: fica a do celular */ }
      const todas = Partidas.junta(la, Partidas.para(uid));
      const tem = new Set(la.map((m) => m[0]));
      if (todas.some((m) => !tem.has(m[0]))) await k.F.setDoc(doc, { lista: JSON.stringify(todas), em: Date.now() });
      Partidas.guarda(todas, uid);
      return true;
    } catch (e) {
      console.warn('Igoteca: as partidas não foram para a conta agora.', e && e.code);
      return false;
    }
  }

  const igual = (x, y) => x.nome === y.nome && !!x.a === !!y.a && (!x.a || (x.em === y.em && Avatar.igual(x.a, y.a)));

  /** Os dois lados ficam com `d`, e o celular anota que é ali que estão iguais. */
  async function acerta(k, u, d, dela) {
    desce(d);
    const agora = daqui();
    if (!dela || !igual(agora, dela)) await sobe(k, u.uid, agora);
    est.partidas = await levaPartidas(k, u.uid);
    poe({ uid: u.uid, email: u.email || '', em: agora.em, nome: agora.nome });
    muda({ passo: 'dentro', email: u.email || '', conflito: null });
  }

  // ---------------------------------------------------------------- entrar

  const FRASES = {
    'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Libere e toque de novo.',
    'auth/operation-not-supported-in-this-environment': 'Este navegador não abre a janela do Google. Abra a Igoteca no Chrome ou no Safari.',
    'auth/web-storage-unsupported': 'Este navegador não deixa guardar o login. Saia da aba anônima e tente de novo.',
    'auth/network-request-failed': 'Sem internet agora. Seu avatar está guardado neste celular.',
  };
  const DESISTIU = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled'];
  const frase = (e) => (DESISTIU.includes(e && e.code) ? '' : FRASES[e && e.code] || 'Não deu certo agora. Tente de novo daqui a pouco.');

  async function entra() {
    if (est.passo === 'entrando') return;
    const volta = est.passo;
    muda({ passo: 'entrando' });
    try {
      const k = await prepara();
      const { user } = await k.U.signInWithPopup(k.auth, k.google);
      const dela = await busca(k, user.uid);
      const meu = daqui();
      const antes = le();
      // já estava ligada neste celular, e só o login venceu: segue a conta de sempre
      if (antes && antes.uid === user.uid) { await concilia(k, user, antes, dela, meu); return; }
      if (dela && dela.a && meu.a && !Avatar.igual(dela.a, meu.a)) {
        muda({ passo: 'escolher', email: user.email || '', conflito: { conta: dela, celular: meu } });
        return;
      }
      const vale = dela && dela.a ? dela : meu.a ? { ...meu, nome: meu.nome || (dela ? dela.nome : '') } : { ...meu, nome: (dela && dela.nome) || meu.nome };
      await acerta(k, user, vale, dela);
    } catch (e) {
      const k = await prepara().catch(() => null);
      if (k && k.auth.currentUser && !le()) await k.U.signOut(k.auth).catch(() => {}); // entrou, mas não deu para ler a conta: volta ao começo
      muda({ passo: volta, aviso: frase(e) });
    }
  }

  async function escolhe(qual) {
    const c = est.conflito;
    if (!c) return;
    const d = c[qual];
    const outro = c[qual === 'conta' ? 'celular' : 'conta'];
    muda({ passo: 'entrando', conflito: c });
    try {
      const k = await prepara();
      // escolheu agora: passa a ser o mais novo, e os outros aparelhos ligados acompanham
      await acerta(k, k.auth.currentUser, { ...d, em: Date.now(), nome: d.nome || outro.nome }, c.conta);
    } catch (e) {
      muda({ passo: 'escolher', conflito: c, aviso: frase(e) });
    }
  }

  /** Fechou a pergunta sem responder: fica como estava, sem conta, e nada mudou em lado nenhum. */
  async function desiste() {
    if (est.passo !== 'escolher') return;
    muda({ passo: 'fora', email: '', conflito: null });
    try { const k = await prepara(); await k.U.signOut(k.auth); } catch { /* o login sem uso vence sozinho */ }
  }

  // ---------------------------------------------------------------- manter igual

  /** Compara cada lado com a última vez em que estavam iguais. Mudou nos dois: vale o avatar mais novo. */
  async function concilia(k, user, base, dela, meu) {
    if (!dela) return acerta(k, user, meu, null);
    const a = !meu.a || (dela.a && dela.em > meu.em) ? dela : meu;
    const n = meu.nome && meu.nome !== base.nome ? meu.nome : dela.nome || meu.nome;
    return acerta(k, user, { a: a.a, em: a.em, nome: n }, dela);
  }

  let fila = Promise.resolve();
  function sincroniza() {
    fila = fila.then(async () => {
      const base = le();
      if (!base || est.passo === 'entrando' || est.passo === 'escolher') return;
      try {
        const k = await prepara();
        const user = k.auth.currentUser;
        if (!user || user.uid !== base.uid) { muda({ passo: 'voltar', email: base.email }); return; }
        await concilia(k, user, base, await busca(k, user.uid), daqui());
      } catch (e) {
        // sem internet, ou o banco fora do ar: o celular tem tudo, e a próxima visita confere de novo
        muda({ passo: 'dentro', email: base.email, aviso: frase(e) });
      }
    });
    return fila;
  }

  // ---------------------------------------------------------------- sair e apagar

  async function sai() {
    poe(null);
    muda({ passo: 'fora', email: '', conflito: null });
    try { const k = await prepara(); await k.U.signOut(k.auth); } catch { /* sem internet: o celular já esqueceu a conta */ }
  }

  let confirma = false; // o Google pediu para a pessoa provar de novo que é ela
  async function apaga() {
    const { email } = est;
    muda({ passo: 'entrando' });
    try {
      const k = await prepara();
      const u = k.auth.currentUser;
      if (!u) throw Object.assign(new Error('sem login'), { code: 'sem-login' });
      // apagar o login pede uma entrada recente. A janela vem antes de tudo: se a pessoa desistir, nada foi apagado
      if (confirma || !(Math.abs(Date.now() - Date.parse(u.metadata.lastSignInTime)) < 4 * 60000)) await k.U.reauthenticateWithPopup(u, k.google);
      // as partidas primeiro: se falhar, a conta continua lá, e a pessoa tenta de novo. Banco que ainda não aceita partidas não tem nenhuma
      await k.F.deleteDoc(k.F.doc(k.db, 'partidas', u.uid)).catch((e) => { if (est.partidas || e.code !== 'permission-denied') throw e; });
      await k.F.deleteDoc(onde(k, u.uid));
      await k.U.deleteUser(u);
      confirma = false;
      poe(null);
      if (Partidas) Partidas.solta();
      muda({ passo: 'fora', email: '', conflito: null, partidas: false, aviso: 'Conta apagada. Seu avatar e suas partidas continuam neste celular.' });
      return true;
    } catch (e) {
      confirma = !!e && e.code === 'auth/requires-recent-login';
      if (e && e.code === 'sem-login') muda({ passo: 'voltar', email });
      else muda({ passo: 'dentro', email, aviso: confirma ? 'Falta o Google confirmar que é você. Toque em Apagar conta de novo.' : frase(e) });
      return false;
    }
  }

  // ----------------------------------------------------------------

  const base = le();
  if (cfg && base) Object.assign(est, { passo: 'dentro', email: base.email });

  window.Conta = {
    existe: !!cfg, estado: () => est, prepara, entra, escolhe, desiste, sincroniza, sai, apaga,
    ouve(fn) { ouvintes.add(fn); return () => ouvintes.delete(fn); },
  };
  if (!cfg || !Avatar || !Salas) return;

  Avatar.ouve(() => { if (le()) sincroniza(); });
  // uma partida acabou num jogo aberto em outra aba. Aqui, quem muda a lista é a própria conta
  window.addEventListener('storage', (e) => { if (e.key === 'igoteca:partidas' && le()) sincroniza(); });
  if (base) {
    // depois que a estante abriu: a conta não disputa a internet com ela
    const quando = window.requestIdleCallback ? (fn) => window.requestIdleCallback(fn, { timeout: 3000 }) : (fn) => setTimeout(fn, 800);
    quando(() => sincroniza());
  }
})();
