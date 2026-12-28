/*
 * partidas.js — o perfil da pessoa: o que ela jogou e quanto ganhou, na folha dela (voce.js).
 *
 * Cada celular anota as próprias partidas (o base.js, quando uma chega ao fim). Quem está na mesma mesa vê as contas por jogo
 * (`cartao`), que vão pela sala com o avatar; as datas e a lista, só a pessoa. Quem não tem conta também tem perfil. Com a conta ligada, a lista vai junto com ela (conta.js).
 *
 * Guardado em `igoteca:partidas`, no localStorage:
 *   { l: [[id, jogo, quando, resultado, pontos]], dono, ate }
 *     id         o mesmo em todos os celulares da mesa: juntar duas listas nunca conta a mesma partida duas vezes
 *     resultado  'v' vitória, 'd' derrota, 'e' empate ou 'j' jogou (o jogo não tem vencedor, ou ninguém venceu)
 *     pontos     o placar da mesa, só no jogo que não tem vencedor
 *     dono, ate  de que conta é a lista, e quantas partidas dela já estavam lá na última vez
 *
 *   Partidas.lista()       [{ id, jogo, em, fim, pontos }], da mais nova para a mais antiga
 *   Partidas.resumo()      { total, vitorias, jogos: [{ jogo, vezes, vitorias, empates, disputas, melhor }] }
 *   Partidas.cartao()      o que a mesa vê: { jogo: [vezes, vitórias, empates, disputas, melhor placar] }
 *   Partidas.limpaCartao(c)  o de outra pessoa, que veio pela sala. O base.js faz as mesmas duas contas
 *   Partidas.para(uid)     o que este celular tem para levar a esta conta
 *   Partidas.guarda(l, uid)  a lista já junta com a da conta
 *   Partidas.solta()       a conta foi apagada: a lista volta a ser só do celular
 *   Partidas.limpa(l), Partidas.junta(a, b)   para o que vem de fora
 *   Partidas.desenha(tudo)   o HTML. tudo: a ficha inteira, e não só as últimas
 *   Partidas.ouve(fn)      chama fn quando a lista muda, aqui ou num jogo aberto em outra aba
 */
(function () {
  'use strict';

  const ONDE = 'igoteca:partidas';
  const ULTIMAS = 5;
  const LIMITE = 4000; // mais que isso não cabe no documento da conta: saem as mais antigas
  const FINS = ['v', 'd', 'e', 'j'];

  const boa = (m) => Array.isArray(m) && typeof m[0] === 'string' && /^[\w-]{1,40}$/.test(m[0]) && typeof m[1] === 'string' && /^[a-z0-9-]{1,40}$/.test(m[1])
    && Number.isSafeInteger(m[2]) && m[2] > 0 && FINS.includes(m[3]) && (m[4] === undefined || Number.isSafeInteger(m[4]));

  /** Só o que tem cara de partida, uma vez cada. */
  function limpa(l) {
    const vistas = new Set();
    return (Array.isArray(l) ? l : []).filter((m) => boa(m) && !vistas.has(m[0]) && vistas.add(m[0])).map((m) => m.slice(0, 5));
  }

  /** As duas listas numa só. O que já estava em `a` fica como está. */
  function junta(a, b) {
    const l = limpa([...a, ...b]);
    return l.length > LIMITE ? l.sort((x, y) => x[2] - y[2]).slice(-LIMITE) : l;
  }

  function le() {
    let g = null;
    try { g = JSON.parse(localStorage.getItem(ONDE)); } catch { /* nada guardado */ }
    g = g && typeof g === 'object' ? g : {};
    return { l: limpa(g.l), dono: typeof g.dono === 'string' ? g.dono : null, ate: Number.isSafeInteger(g.ate) ? g.ate : 0 };
  }

  const ouvintes = new Set();
  function poe(g) {
    try { localStorage.setItem(ONDE, JSON.stringify(g)); } catch { /* sem espaço: a conta continua com a dela */ }
    ouvintes.forEach((fn) => fn());
  }

  /**
   * A lista é da pessoa, e o celular pode mudar de mãos: se ela já é de outra conta, só o que foi jogado depois da última vez
   * naquela conta segue para esta.
   */
  function para(uid) {
    const { l, dono, ate } = le();
    return dono && dono !== uid ? l.slice(ate) : l;
  }
  function guarda(l, uid) {
    const g = le();
    if (g.dono === uid && g.ate === l.length && JSON.stringify(g.l) === JSON.stringify(l)) return;
    poe({ l, dono: uid, ate: l.length });
  }
  const solta = () => { const { l } = le(); poe({ l }); };

  const lista = () => le().l.map(([id, jogo, em, fim, pontos]) => ({ id, jogo, em, fim, pontos })).sort((a, b) => b.em - a.em);

  function resumo(todas = lista()) {
    const jogos = new Map();
    for (const p of todas) {
      if (!jogos.has(p.jogo)) jogos.set(p.jogo, { jogo: p.jogo, vezes: 0, vitorias: 0, empates: 0, disputas: 0, melhor: null });
      const j = jogos.get(p.jogo);
      j.vezes += 1;
      if (p.fim === 'v') j.vitorias += 1;
      if (p.fim === 'e') j.empates += 1;
      if (p.fim !== 'j') j.disputas += 1;
      if (p.pontos != null) j.melhor = Math.max(j.melhor ?? p.pontos, p.pontos);
    }
    // os mais jogados primeiro; empatou, o jogado há menos tempo
    return { total: todas.length, vitorias: todas.filter((p) => p.fim === 'v').length, jogos: [...jogos.values()].sort((a, b) => b.vezes - a.vezes) };
  }

  function limpaCartao(p) {
    const r = {};
    if (!p || typeof p !== 'object') return r;
    for (const k of Object.keys(p).sort().slice(0, 60)) {
      const n = p[k];
      if (/^[a-z0-9-]{1,40}$/.test(k) && Array.isArray(n) && (n.length === 4 || n.length === 5) && n.every((x) => Number.isSafeInteger(x) && x >= 0 && x < 1e6) && n[0] >= n[3] && n[3] >= n[1] + n[2]) r[k] = n.slice();
    }
    return r;
  }
  const cartao = () => limpaCartao(Object.fromEntries(resumo().jogos.map((j) => [j.jogo, [j.vezes, j.vitorias, j.empates, j.disputas, ...(j.melhor != null ? [j.melhor] : [])]])));

  // ---------------------------------------------------------------- na folha da pessoa

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

  function dia(em) {
    const d = new Date(em);
    const ano = d.getFullYear() === new Date().getFullYear() ? '' : ` ${d.getFullYear()}`;
    return `<time datetime="${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}">${d.getDate()} ${MESES[d.getMonth()]}${ano}</time>`;
  }

  /** A pilha do que a pessoa jogou, com ela em cima (voce.js), e a lista das partidas embaixo. */
  function desenha(tudo = false) {
    const catalogo = new Map((window.IGOTECA_JOGOS || []).map((j) => [j.id, j]));
    const nome = (id) => esc((catalogo.get(id) || { nome: id }).nome);
    const de = (id, n) => { const { placar } = catalogo.get(id) || {}; return placar ? `${n} de ${placar}` : `${n}`; };
    const todas = lista();
    const { total, jogos } = resumo(todas);
    if (!total) return '<p class="bloco escuro">Nenhuma partida ainda. A próxima que for até o fim vira uma caixa aqui embaixo de você.</p>';

    const fim = (p) => (p.fim === 'v' ? '<b>Venceu</b>' : p.fim === 'd' ? 'Perdeu' : p.fim === 'e' ? 'Empatou' : p.pontos != null ? de(p.jogo, p.pontos) : 'Ninguém venceu');
    const visiveis = tudo ? todas : todas.slice(0, ULTIMAS);
    const pilha = window.Mesa && window.Mesa.pilhaDePartidas ? window.Mesa.pilhaDePartidas(jogos) : '';

    return `${pilha}
      <section class="saida" aria-labelledby="partidas-titulo">
        <h3 id="partidas-titulo">${tudo ? 'Todas as partidas' : 'Últimas partidas'}</h3>
        <ol>${visiveis.map((p) => `<li>${dia(p.em)}<span>${nome(p.jogo)}</span><em>${fim(p)}</em></li>`).join('')}</ol>
        ${total > ULTIMAS ? `<button type="button" data-eu="${tudo ? 'menos' : 'todas'}">${tudo ? 'Ver só as últimas' : `Ver todas as ${total}`}</button>` : ''}
        <p>Conta a partida que vai até o fim, com cada um no seu celular. Quem está na mesa com você vê os números de cada jogo. As datas, só você.</p>
      </section>`;
  }

  const Partidas = { lista, resumo, para, guarda, solta, limpa, junta, cartao, limpaCartao, desenha, ouve(fn) { ouvintes.add(fn); return () => ouvintes.delete(fn); } };
  if (typeof window === 'undefined') { module.exports = Partidas; return; }
  window.addEventListener('storage', (e) => { if (e.key === ONDE) ouvintes.forEach((fn) => fn()); });
  window.Partidas = Partidas;
})();
