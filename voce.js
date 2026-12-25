/*
 * voce.js — a folha da pessoa, na Igoteca: o avatar e o nome que ela usa em todos os jogos.
 *
 * Tudo mora neste celular (avatar.js e o último nome das salas). Entrar numa partida não passa por aqui.
 */
(function () {
  'use strict';

  const { Avatar, Salas } = window;
  const $voce = document.querySelector('#voce');
  const $eu = document.querySelector('#eu');
  if (!Avatar || !Salas || !$voce || !$eu) return; // sem eles, a Igoteca segue como sempre foi

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nome = () => { try { return Salas.lastName() || ''; } catch { return ''; } };
  const cor = () => {
    const p = Avatar.PARTES.find((x) => x.id === 'cor');
    return p.opcoes.find((o) => o.id === Avatar.meu().cor).cor;
  };

  function desenhaBotao() {
    const montou = Avatar.escolhido();
    $voce.innerHTML = `<i class="rosto" style="--c:${cor()}">${Avatar.desenha(Avatar.meu(), { corte: 'rosto' })}</i><span>${montou ? esc(nome() || 'Você') : 'Monte o seu avatar'}</span>`;
    $voce.setAttribute('aria-label', montou ? `${nome() || 'Você'}: seu avatar e seu nome` : 'Monte o seu avatar');
    $voce.hidden = false;
  }

  function desenhaFolha() {
    $eu.innerHTML = `
      <div class="eu-topo" style="--fundo:${cor()}">${Avatar.desenha(Avatar.meu(), { nome: 'Seu avatar' })}</div>
      <div class="ficha-corpo">
        <h2 id="eu-titulo">Você na mesa</h2>
        <label>Seu nome<input name="nome" value="${esc(nome())}" maxlength="18" autocomplete="nickname" placeholder="Como te chamam?"></label>
        <button type="button" class="botao" data-eu="monta">Mudar avatar</button>
        <p class="onde">Vale em todos os jogos. Fica guardado neste celular.</p>
      </div>
      <button type="button" class="fechar" data-eu="fecha" aria-label="Fechar">×</button>`;
  }

  /** O nome é o mesmo que os jogos já lembram: mudou aqui, vem preenchido lá. Numa mesa aberta, continua o de antes. */
  function guardaNome() {
    const campo = $eu.querySelector('[name="nome"]');
    const novo = campo ? campo.value.replace(/\s+/g, ' ').trim() : '';
    if (novo && novo !== nome()) Salas.rememberName(novo);
  }

  async function monta() {
    if (await Avatar.abre() && $eu.open) $eu.querySelector('[data-eu="monta"]').focus();
  }

  $voce.addEventListener('click', () => {
    if (!Avatar.escolhido()) return monta(); // a primeira vez vai direto ao que interessa
    desenhaFolha();
    $eu.showModal();
  });
  $eu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-eu]');
    if (e.target === $eu || (b && b.dataset.eu === 'fecha')) $eu.close();
    else if (b) monta();
  });
  $eu.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.name === 'nome') $eu.close(); });
  $eu.addEventListener('close', () => { guardaNome(); desenhaBotao(); });
  Avatar.ouve(() => {
    if ($eu.open) { guardaNome(); desenhaFolha(); }
    desenhaBotao();
  });

  desenhaBotao();
})();
