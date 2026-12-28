/*
 * voce.js — a pessoa em pé na pilha da Igoteca, e a folha dela: o avatar, o nome que ela usa em todos os jogos, as partidas dela e, se ela quiser, a conta.
 *
 * O avatar, o nome e as partidas moram neste celular (avatar.js, o último nome das salas e partidas.js). A conta é opcional
 * (conta.js), e entrar numa partida não passa por aqui.
 */
(function () {
  'use strict';

  const { Avatar, Salas, Partidas } = window;
  const $voce = document.querySelector('#voce');
  const $eu = document.querySelector('#eu');
  if (!Avatar || !Salas || !$voce || !$eu) return; // sem eles, a Igoteca segue como sempre foi

  const Conta = window.Conta && window.Conta.existe ? window.Conta : null;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nome = () => { try { return Salas.lastName() || ''; } catch { return ''; } };
  const jogou = () => !!Partidas && Partidas.lista().length > 0;
  let todas = false; // a ficha das partidas está aberta inteira
  let apagando = false; // a pergunta antes de apagar a conta está aberta

  function desenhaBotao() {
    const montou = Avatar.escolhido();
    $voce.innerHTML = `<span>${montou ? esc(nome() || 'Você') : 'Monte o seu avatar'}</span>${Avatar.desenha(Avatar.meu())}`;
    $voce.setAttribute('aria-label', montou ? `${nome() || 'Você'}: seu avatar, seu nome e suas partidas` : 'Monte o seu avatar');
    $voce.classList.toggle('novo', !montou);
    $voce.hidden = false;
  }

  // ---------------------------------------------------------------- a conta

  const G = '<svg class="g" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z"/><path fill="#4285F4" d="M46.980 24.550c0-1.570-.150-3.090-.380-4.550H24v9.020h12.940c-.580 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z"/><path fill="#FBBC05" d="M10.530 28.590c-.480-1.450-.760-2.990-.760-4.590s.270-3.140.760-4.590l-7.980-6.190C.920 16.460 0 20.120 0 24c0 3.880.920 7.540 2.560 10.780l7.970-6.190z"/><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z"/></svg>';
  const google = () => `<button type="button" class="google" data-conta="entra">${G}Continuar com o Google</button>`;

  const BORDA = '<div class="borda" data-eu="fecha" aria-hidden="true"></div>';
  const FECHA = '<button type="button" class="guarda" data-eu="fecha">Fechar</button>';

  function caixaDaConta() {
    if (!Conta) return '<div class="conta"><p>Seu avatar aparece na mesa da turma e nos jogos com avatar. Fica guardado neste celular.</p></div>';
    const { passo, email, aviso, partidas } = Conta.estado();
    const recado = `<p class="recado" role="status">${esc(aviso)}</p>`;
    if (apagando) {
      return `<div class="conta"><b>Apagar a conta?</b><p>Some o login e o que está guardado nela: seu nome, seu avatar${partidas ? ' e suas partidas' : ''}. Neste celular tudo continua.</p>
        <div class="mesa-botoes"><button type="button" class="mb cheio" data-conta="apaga">Apagar de vez</button><button type="button" class="mb" data-conta="fica">Ficar com a conta</button></div></div>`;
    }
    if (passo === 'dentro') {
      return `<div class="conta"><div class="ligada">${G}<p><b>Conta ligada</b><small>${esc(email)}</small></p></div><p>${partidas ? 'Seu avatar, seu nome e suas partidas' : 'Seu avatar e seu nome'} aparecem em todo aparelho em que você entrar.</p>${recado}
        <div class="links"><button type="button" data-conta="sai">Sair</button><button type="button" class="vermelho" data-conta="pergunta">Apagar conta</button></div></div>`;
    }
    if (passo === 'voltar') {
      return `<div class="conta"><b>Entre de novo</b><p>O login de ${esc(email)} venceu neste celular. Seu avatar continua aqui, e volta a acompanhar os outros aparelhos quando você entrar.</p>${recado}${google()}
        <div class="links"><button type="button" data-conta="sai">Usar sem conta</button></div></div>`;
    }
    if (passo === 'entrando') return '<div class="conta" role="status"><b>Um instante…</b><p>Se a janela do Google abrir, termine por lá.</p></div>';
    return `<div class="conta"><b>${Avatar.escolhido() ? 'Quer levar para outro celular?' : 'Já tem conta?'}</b><p>${Avatar.escolhido() ? `Sem conta, seu avatar${jogou() ? ' e suas partidas ficam' : ' fica'} só neste aparelho. Ninguém precisa de conta para jogar.` : 'Entre, e o seu avatar vem junto. Ninguém precisa de conta para jogar.'}</p>${recado}${google()}
      <small>A conta guarda seu nome na mesa, seu avatar, suas partidas (jogo, dia e resultado) e o básico do seu Google: e-mail, nome e foto. Do Google, nenhum jogador vê nada, e dá para apagar tudo quando quiser.</small></div>`;
  }

  /** O avatar da conta e o deste celular são diferentes: a pessoa diz qual fica. */
  function desenhaEscolha({ conflito, aviso, passo }) {
    const um = (qual, titulo) => `<div>${Avatar.desenha(conflito[qual].a, { nome: titulo })}<b>${titulo}</b><button type="button" class="mb cheio" data-escolhe="${qual}" ${passo === 'entrando' ? 'disabled' : ''}>Este</button></div>`;
    $eu.innerHTML = `${BORDA}
      <div class="ficha-rola escolha" tabindex="-1" autofocus>
        <h2 id="eu-titulo">Qual destes é você?</h2>
        <p>Achamos um avatar na sua conta e outro neste celular. O que você escolher passa a valer nos dois.</p>
        <div class="dois">${um('conta', 'O da sua conta')}${um('celular', 'O deste celular')}</div>
        <p class="recado" role="status">${esc(aviso)}</p>
      </div>
      <div class="ficha-pe">${FECHA}</div>`;
  }

  // ---------------------------------------------------------------- a folha

  function desenhaFolha() {
    const estado = Conta && Conta.estado();
    if (estado && estado.conflito) return desenhaEscolha(estado);
    const foco = $eu.contains(document.activeElement) && document.activeElement.name === 'nome';
    const rola = $eu.querySelector('.ficha-rola');
    const y = rola ? rola.scrollTop : 0;
    const { total, vitorias } = Partidas ? Partidas.resumo() : { total: 0, vitorias: 0 };
    $eu.innerHTML = `${BORDA}
      <div class="ficha-rola" tabindex="-1" autofocus>
        <div class="eu-topo">
          <h2 id="eu-titulo" class="so-leitor">Você na mesa</h2>
          <label><span class="so-leitor">Seu nome</span><input name="nome" value="${esc(nome())}" maxlength="18" autocomplete="nickname" placeholder="Seu nome" enterkeyhint="done"></label>
          ${total ? `<p><b>${total}</b> ${total === 1 ? 'partida' : 'partidas'}</p><p><b>${vitorias}</b> ${vitorias === 1 ? 'vitória' : 'vitórias'}</p>` : ''}
          ${Avatar.desenha(Avatar.meu(), { nome: 'Seu avatar' })}
        </div>
        ${Partidas ? Partidas.desenha(todas) : ''}
        ${caixaDaConta()}
      </div>
      <div class="ficha-pe"><button type="button" class="joga" data-eu="monta">${Avatar.escolhido() ? 'Mudar avatar' : 'Montar meu avatar'}</button>${FECHA}</div>`;
    ajustaNome();
    $eu.querySelector('.ficha-rola').scrollTop = y;
    if (foco) $eu.querySelector('[name="nome"]').focus();
  }

  /** O nome é o título da folha: quanto mais comprido, menor a letra. */
  function ajustaNome() {
    const campo = $eu.querySelector('[name="nome"]');
    if (campo) campo.style.fontSize = `${Math.max(22, Math.min(54, Math.round(300 / Math.max(5, (campo.value || campo.placeholder).length))))}px`;
  }

  /** O nome é o mesmo que os jogos já lembram: mudou aqui, vem preenchido lá. Numa mesa aberta, continua o de antes. */
  function guardaNome() {
    const campo = $eu.querySelector('[name="nome"]');
    if (!campo || campo.value === campo.defaultValue) return; // ninguém mexeu: não passa por cima do que a conta trouxe
    const novo = campo.value.replace(/\s+/g, ' ').trim();
    if (!novo || novo === nome()) return;
    Salas.rememberName(novo);
    if (Conta) Conta.sincroniza();
  }

  function abreFolha() {
    apagando = false;
    todas = false;
    desenhaFolha();
    if (!$eu.open) $eu.showModal();
    if (Conta) Conta.prepara().catch(() => {}); // a janela do Google só abre se já estiver tudo aqui na hora do toque
  }

  async function monta() {
    const primeira = !Avatar.escolhido() && Conta && Conta.estado().passo === 'fora' && !$eu.open;
    const fim = await Avatar.abre(primeira ? { atalho: 'Já tenho conta' } : {});
    if (fim === 'atalho') abreFolha();
    else if (fim && $eu.open) $eu.querySelector('[data-eu="monta"]').focus();
  }

  $voce.addEventListener('click', () => {
    if (!Avatar.escolhido() && !jogou() && !(Conta && Conta.estado().passo !== 'fora')) return monta(); // a primeira vez vai direto ao que interessa
    abreFolha();
  });

  const daConta = {
    entra: () => { guardaNome(); Conta.entra(); },
    sai: () => Conta.sai(),
    pergunta: () => { apagando = true; desenhaFolha(); },
    fica: () => { apagando = false; desenhaFolha(); },
    apaga: () => { apagando = false; Conta.apaga(); },
  };

  const fecha = () => { if ($eu.open) $eu.close(); };
  const { Mesa } = window;
  const desce = () => (Mesa && Mesa.desce ? Mesa.desce($eu, fecha) : fecha());
  if (Mesa && Mesa.arrasta) Mesa.arrasta($eu, { rola: '.ficha-rola', fecha });

  $eu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-eu], [data-conta], [data-escolhe]');
    if (e.target === $eu || (b && b.dataset.eu === 'fecha')) desce();
    else if (!b) return;
    else if (b.dataset.conta) daConta[b.dataset.conta]();
    else if (b.dataset.escolhe) Conta.escolhe(b.dataset.escolhe);
    else if (b.dataset.eu === 'todas' || b.dataset.eu === 'menos') { todas = b.dataset.eu === 'todas'; mudou(); $eu.querySelector('.saida button').focus({ preventScroll: true }); }
    else monta();
  });
  $eu.addEventListener('input', ajustaNome);
  $eu.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.name === 'nome') { e.preventDefault(); desce(); } }); // sem o preventDefault, o mesmo Enter apertava o botão que recebe o foco, e a folha abria de novo
  $eu.addEventListener('close', () => { guardaNome(); if (Conta) Conta.desiste(); desenhaBotao(); });

  function mudou() {
    if ($eu.open) { guardaNome(); desenhaFolha(); }
    desenhaBotao();
  }
  Avatar.ouve(mudou);
  if (Conta) Conta.ouve(mudou);
  if (Partidas) Partidas.ouve(mudou);

  /** Na mesa da turma, tocar em mim mesmo abre a minha folha (turma.js). */
  window.Voce = { abre: abreFolha };

  desenhaBotao();
})();
