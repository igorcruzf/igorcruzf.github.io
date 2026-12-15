/*
 * mesa.js — o que a Igoteca põe dentro de cada jogo.
 *
 *   convite   QR code e link da sala;
 *   estante   as capas dos outros jogos, para levar a mesa inteira de um para o outro;
 *   cena      a mesa de madeira que aparece em todos os celulares durante a troca;
 *   sorteio   "escolhe um pra gente" (também usado na página da Igoteca).
 *
 *   aba       "Mesa", na borda da tela, igual em todos os jogos e em qualquer momento da partida.
 *
 * Cada jogo carrega este arquivo no <head> (todos moram no mesmo endereço) e chama:
 *
 *   Mesa.conecta('cifra', room, { convite: url })       ao abrir a sala
 *   Mesa.desconecta()                                   ao fechar
 *   Mesa.recebe('cifra', { cria, entra, erro })         ao carregar: põe a turma que veio junto na sala
 *   Mesa.convite() e Mesa.botao(classe)                 opcionais, para os botões do próprio jogo
 *
 * A Igoteca também é um destino: a turma se junta numa mesa lá (turma.js), vai de jogo em jogo e volta
 * para a mesma mesa.
 *
 * A troca em si é um evento na sala ($goto, ver salas.js): quem estava com a tela bloqueada recebe
 * quando voltar. Se este arquivo não carregar, os jogos funcionam sem essas partes.
 */
(function () {
  'use strict';

  const BASE = new URL('.', (document.currentScript && document.currentScript.src) || location.href).href;
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const FONTES = 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght,SOFT@9..144,400..900,50..100&family=Figtree:wght@400..800&family=Bricolage+Grotesque:opsz,wght@12..96,800&family=Archivo:wght@900&family=Jacques+Francois+Shadow&family=Mountains+of+Christmas:wght@700&family=Baloo+2:wght@800&family=Archivo+Black&family=Big+Shoulders+Stencil+Display:wght@800&family=Bowlby+One&family=Righteous&family=Lilita+One&family=Cinzel:wght@900&display=swap';

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const semAnimacao = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const inicial = (nome) => (Array.from(String(nome || '?').trim())[0] || '?').toUpperCase();
  const lista = (nomes) => (nomes.length < 2 ? nomes.join('') : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`);

  const guarda = {
    le(onde, chave) {
      try { return JSON.parse(window[onde].getItem(chave)); } catch { return null; }
    },
    poe(onde, chave, valor) {
      try {
        if (valor == null) window[onde].removeItem(chave);
        else window[onde].setItem(chave, JSON.stringify(valor));
      } catch { /* aba anônima */ }
    },
  };

  // ---------------------------------------------------------------- capas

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
      case 'igoteca':
        return `<div class="capa capa-igoteca" aria-hidden="true"><span>Igo<i>teca</i></span><u><b></b><b></b><b></b><b></b><b></b><b></b><b></b></u></div>`;
      case 'duvido':
        return `<div class="capa capa-duvido" aria-hidden="true"><span>Duvido!</span><b>10</b></div>`;
      default:
        return `<div class="capa capa-padrao" aria-hidden="true"><span>${esc(j.nome)}</span></div>`;
    }
  }

  const CAPAS_CSS = `
.capa {
  position: relative;
  aspect-ratio: 16 / 10;
  display: grid;
  place-items: center;
  overflow: hidden;
  isolation: isolate;
}

.capa-sem-eco {
  background-color: #2433B8;
  background-image: radial-gradient(rgba(255, 255, 255, 0.09) 0.41cqi, transparent 0.41cqi);
  background-size: 5.62cqi 5.62cqi;
  font-family: 'Bricolage Grotesque', 'Figtree', system-ui, sans-serif;
  font-weight: 800;
}
.se-carta {
  grid-area: 1 / 1;
  padding: 4.38cqi 6.88cqi;
  background: #FFD84D;
  color: #161A3A;
  border: 1.25cqi solid #161A3A;
  border-radius: 3.12cqi;
  font-size: 11.88cqi;
  letter-spacing: -0.03em;
  transform: rotate(-5deg);
  box-shadow: 1.88cqi 1.88cqi 0 #17208A;
}
.se-eco {
  position: absolute;
  color: #C9CEFF;
  font-size: 6.88cqi;
  opacity: 0.5;
  z-index: -1;
}
.se-eco:nth-of-type(2) { right: 9%; top: 14%; transform: rotate(8deg); }
.se-eco:nth-of-type(3) { left: 8%; bottom: 12%; opacity: 0.28; transform: rotate(-10deg); font-size: 5.62cqi; }

.capa-notas {
  grid-auto-flow: column;
  justify-content: center;
  gap: 3.12cqi;
  background: #14122B radial-gradient(156.25cqi 81.25cqi at 50% -18.75cqi, #2E2A63, transparent 70%);
  font-family: 'Archivo', 'Figtree', system-ui, sans-serif;
  font-weight: 900;
}
.capa-notas span {
  display: grid;
  place-items: center;
  width: 20cqi;
  height: 26.88cqi;
  border-radius: 3.12cqi;
  background: #FFF6E6;
  color: #14122B;
  font-size: 8.12cqi;
  box-shadow: 0 2.5cqi 0 rgba(0, 0, 0, 0.3);
}
.capa-notas span:nth-child(1) { transform: rotate(-8deg) translateY(1.88cqi); background: hsl(215 88% 62%); }
.capa-notas span:nth-child(2) { background: #FFB547; font-size: 10.62cqi; transform: translateY(-1.88cqi); }
.capa-notas span:nth-child(3) { transform: rotate(8deg) translateY(1.88cqi); background: hsl(0 88% 62%); font-size: 6.88cqi; }

.capa-academia {
  background: #fbe69b;
  background-image: repeating-linear-gradient(90deg, transparent 0 6.88cqi, rgba(7, 27, 207, 0.06) 6.88cqi 7.19cqi);
  color: #071BCF;
  font-family: 'Jacques Francois Shadow', 'Fraunces', Georgia, serif;
  font-size: 13.75cqi;
  align-content: center;
  gap: 0.62cqi;
}
.ac-coroa { width: 13.75cqi; height: 9.38cqi; fill: #071BCF; }

.capa-noite-feliz {
  background: #0E1A33 radial-gradient(131.25cqi 62.5cqi at 50% -12.5cqi, rgba(244, 193, 80, 0.25), transparent 70%);
  background-image:
    radial-gradient(0.62cqi 0.62cqi at 20% 30%, #fff, transparent),
    radial-gradient(0.47cqi 0.47cqi at 70% 20%, #fff, transparent),
    radial-gradient(0.62cqi 0.62cqi at 85% 70%, #fff, transparent),
    radial-gradient(0.47cqi 0.47cqi at 35% 80%, #fff, transparent),
    radial-gradient(131.25cqi 62.5cqi at 50% -12.5cqi, rgba(244, 193, 80, 0.25), transparent 70%);
}
.nf-titulo {
  font-family: 'Mountains of Christmas', 'Fraunces', Georgia, serif;
  font-weight: 700;
  font-size: 14.38cqi;
  color: #F6F2E9;
  text-shadow: 0 0.94cqi 0 #D7263D;
}
.nf-luzes {
  position: absolute;
  top: 14%;
  left: 10%;
  right: 10%;
  height: 3.12cqi;
  background:
    radial-gradient(circle at 2.5cqi 1.56cqi, #F0454F 1.25cqi, transparent 1.56cqi) 0 0 / 10.62cqi 3.12cqi,
    radial-gradient(circle at 7.81cqi 1.56cqi, #F4C150 1.25cqi, transparent 1.56cqi) 0 0 / 10.62cqi 3.12cqi;
  filter: drop-shadow(0 0 1.25cqi rgba(244, 193, 80, 0.8));
}
.nf-grinch { position: absolute; right: 9%; bottom: 10%; font-size: 9.38cqi; transform: rotate(10deg); filter: hue-rotate(60deg) saturate(1.4); }

.capa-termometro {
  grid-auto-flow: column;
  justify-content: center;
  align-items: center;
  gap: 4.38cqi;
  background: linear-gradient(90deg, #DCEBFF, #FFF6EA 50%, #FFE1D6);
}
.tm-titulo { font-family: 'Baloo 2', 'Fraunces', Georgia, serif; font-weight: 800; font-size: 13.12cqi; color: #3B82F6; letter-spacing: -0.02em; }
.tm-titulo b { color: #EF3B2D; font-weight: 800; }
.tm-tubo { position: relative; width: 5.62cqi; height: 28.75cqi; border: 0.94cqi solid #2A1B18; border-radius: 3.12cqi 3.12cqi 4.38cqi 4.38cqi; background: #fff; overflow: hidden; }
.tm-tubo i { position: absolute; left: 0.94cqi; right: 0.94cqi; bottom: 0.94cqi; height: 62%; border-radius: 1.88cqi; background: #E8322A; }

.capa-igoteca { background: #F3ECDD; align-content: center; gap: 4.4cqi; color: #1D1A16; font-family: 'Fraunces', Georgia, serif; }
.capa-igoteca span { font-weight: 900; font-size: 20cqi; line-height: .9; letter-spacing: -.035em; }
.capa-igoteca i { font-weight: 500; color: #C8442B; }
.capa-igoteca u { display: flex; align-items: flex-end; gap: 1cqi; padding: 0 3cqi; border-bottom: 2cqi solid #9A6A40; text-decoration: none; }
.capa-igoteca b { width: 6cqi; height: 19cqi; border-radius: .8cqi .8cqi 0 0; background: #2433B8; }
.capa-igoteca b:nth-child(2) { height: 23cqi; background: #C8442B; }
.capa-igoteca b:nth-child(3) { height: 17cqi; background: #FFD447; }
.capa-igoteca b:nth-child(4) { height: 21cqi; background: #1F7A4D; }
.capa-igoteca b:nth-child(5) { height: 24cqi; background: #1B1F27; }
.capa-igoteca b:nth-child(6) { height: 18cqi; background: #F28C38; }
.capa-igoteca b:nth-child(7) { height: 20cqi; background: #5B3FA8; transform: rotate(9deg); transform-origin: 0 100%; }

.capa-cifra {
  background: #141821;
  background-image: linear-gradient(rgba(255, 255, 255, 0.04) 0.31cqi, transparent 0.31cqi), linear-gradient(90deg, rgba(255, 255, 255, 0.04) 0.31cqi, transparent 0.31cqi);
  background-size: 5.62cqi 5.62cqi;
  grid-auto-flow: column;
  grid-auto-columns: max-content;
  place-content: center;
  gap: 3.12cqi;
  font-family: 'Big Shoulders Stencil Display', 'Fraunces', Georgia, serif;
}
.capa-cifra span { width: 18.12cqi; height: 23.12cqi; display: grid; place-items: center; border-radius: 3.12cqi; font-size: 16.25cqi; font-weight: 800; background: #F4EFE4; color: #1B1F27; }
.capa-cifra span:first-child { background: #F04848; color: #fff; transform: rotate(-5deg); }
.capa-cifra span:last-child { background: #FFC83D; transform: rotate(4deg); }

.capa-duvido {
  background: #FFD23F radial-gradient(rgba(0, 0, 0, 0.08) 0.44cqi, transparent 0.47cqi) 0 0 / 5cqi 5cqi;
  font-family: 'Archivo Black', 'Fraunces', Georgia, serif;
}
.capa-duvido span { font-size: 16.88cqi; color: #141414; transform: rotate(-4deg); text-shadow: 1.25cqi 1.25cqi 0 #E63946; }
.capa-duvido b { position: absolute; right: 9%; top: 12%; width: 16.25cqi; height: 16.25cqi; display: grid; place-items: center; border-radius: 50%; background: #E63946; color: #fff; font-size: 7.5cqi; border: 0.94cqi solid #141414; transform: rotate(10deg); }

.capa-impostor {
  background: radial-gradient(ellipse 80% 70% at 50% 0%, #4A2E8A, #1A1030 70%);
  font-family: 'Bowlby One', 'Fraunces', Georgia, serif;
}
.capa-impostor span { font-size: 13cqi; color: #F3EEFF; letter-spacing: -0.01em; }
.capa-impostor span b { font-weight: 400; color: #FF4D8D; display: inline-block; transform: rotate(-4deg); }
.capa-impostor i { position: absolute; right: 9%; top: 11%; width: 15cqi; height: 15cqi; display: grid; place-items: center; border-radius: 50%; background: #C6F432; color: #1A1030; font-style: normal; font-size: 10cqi; transform: rotate(12deg); }
.capa-impostor u { position: absolute; left: 9%; bottom: 12%; display: flex; gap: 1.6cqi; text-decoration: none; }
.capa-impostor u em { width: 5cqi; height: 7cqi; border-radius: 1.2cqi; background: #FFF8EC; }
.capa-impostor u em:nth-child(3) { background: #FF4D8D; }

.capa-efeito-manada {
  background-color: #4C9A3F;
  background-image: repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.07) 0 7cqi, transparent 7cqi 14cqi);
  display: grid;
  place-items: center;
  align-content: center;
  gap: 2.5cqi;
}
.em-vacas { display: flex; gap: 1.2cqi; font-size: 11cqi; line-height: 1; }
.em-vacas i { font-style: normal; display: inline-block; }
.em-vacas .em-odd { transform: scaleX(-1); margin-left: 5cqi; }
.em-nome { font-family: 'Lilita One', 'Fraunces', Georgia, serif; font-size: 12.5cqi; line-height: .92; color: #FFFFFF; text-align: center; text-shadow: 0 0.7cqi 0 #2F6E2A; }
.em-nome b { display: block; font-weight: 400; color: #FFD447; }
.capa-oraculo {
  background:
    radial-gradient(1.2cqi 1.2cqi at 14% 22%, rgba(255, 255, 255, .8), transparent 60%),
    radial-gradient(.9cqi .9cqi at 84% 16%, rgba(255, 255, 255, .7), transparent 60%),
    radial-gradient(1cqi 1cqi at 76% 78%, rgba(255, 255, 255, .5), transparent 60%),
    radial-gradient(.8cqi .8cqi at 22% 80%, rgba(255, 255, 255, .5), transparent 60%),
    radial-gradient(ellipse at 50% 0%, #2C2568, #1A1640 70%);
  display: grid;
  place-items: center;
  align-content: center;
  gap: 1.5cqi;
}
.capa-oraculo svg { width: 30cqi; height: auto; display: block; filter: drop-shadow(0 0 3cqi rgba(232, 196, 104, .45)); }
.capa-oraculo span { font-family: 'Cinzel', 'Fraunces', Georgia, serif; font-weight: 900; font-size: 11cqi; line-height: 1; letter-spacing: .04em; color: #E8C468; text-shadow: 0 .6cqi 0 rgba(0, 0, 0, .35); }
.capa-ponteiro { background: #F5EFE2; display: grid; place-items: center; align-content: center; gap: 1cqi; padding: 2cqi; }
.capa-ponteiro svg { width: 46cqi; height: auto; display: block; }
.capa-ponteiro span { font-family: 'Righteous', 'Fraunces', Georgia, serif; font-size: 11cqi; line-height: 1; color: #231E33; }
.capa-ponteiro span b { font-weight: 400; color: #F2545B; }
.capa-padrao { background: #1D1A16; color: #FBF7EE; font-family: 'Fraunces', Georgia, serif; font-size: 11.25cqi; font-weight: 800; }
`;

  // ---------------------------------------------------------------- QR code
  // Codificador pequeno (modo de bytes, correção M, versões 1 a 10: até 213 bytes), conforme a
  // ISO/IEC 18004. Gera aqui mesmo: o código da sala não passa por nenhum site de fora.

  const ECC_POR_BLOCO = [10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
  const BLOCOS = [1, 1, 1, 2, 2, 4, 4, 4, 5, 5];

  function gfMul(x, y) {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11d);
      z ^= ((y >>> i) & 1) * x;
    }
    return z;
  }
  function rsDivisor(grau) {
    const r = new Array(grau).fill(0);
    r[grau - 1] = 1;
    let raiz = 1;
    for (let i = 0; i < grau; i++) {
      for (let j = 0; j < grau; j++) {
        r[j] = gfMul(r[j], raiz);
        if (j + 1 < grau) r[j] ^= r[j + 1];
      }
      raiz = gfMul(raiz, 2);
    }
    return r;
  }
  function rsResto(dados, divisor) {
    const r = divisor.map(() => 0);
    for (const b of dados) {
      const f = b ^ r.shift();
      r.push(0);
      divisor.forEach((c, i) => (r[i] ^= gfMul(c, f)));
    }
    return r;
  }
  function modulosLivres(v) {
    let n = (16 * v + 128) * v + 64;
    if (v >= 2) {
      const al = Math.floor(v / 7) + 2;
      n -= (25 * al - 10) * al - 55;
      if (v >= 7) n -= 36;
    }
    return n;
  }

  /** Matriz do QR (true = escuro). `mascaraFixa` só para testes. */
  function qrMatriz(texto, mascaraFixa) {
    const bytes = Array.from(new TextEncoder().encode(texto));
    let v = 0;
    let dadosCw = 0;
    let totalCw = 0;
    for (v = 1; v <= 10; v++) {
      totalCw = Math.floor(modulosLivres(v) / 8);
      dadosCw = totalCw - ECC_POR_BLOCO[v - 1] * BLOCOS[v - 1];
      if (4 + (v < 10 ? 8 : 16) + bytes.length * 8 <= dadosCw * 8) break;
    }
    if (v > 10) throw new Error('Texto grande demais para o QR.');

    // dados: modo, tamanho, bytes, terminador e enchimento
    const bits = [];
    const poe = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    poe(4, 4);
    poe(bytes.length, v < 10 ? 8 : 16);
    bytes.forEach((b) => poe(b, 8));
    poe(0, Math.min(4, dadosCw * 8 - bits.length));
    poe(0, (8 - (bits.length % 8)) % 8);
    for (let p = 0xec; bits.length < dadosCw * 8; p ^= 0xec ^ 0x11) poe(p, 8);
    const dados = [];
    for (let i = 0; i < bits.length; i += 8) dados.push(parseInt(bits.slice(i, i + 8).join(''), 2));

    // correção de erros, com os blocos intercalados
    const nb = BLOCOS[v - 1];
    const ecc = ECC_POR_BLOCO[v - 1];
    const curtos = nb - (totalCw % nb);
    const tamCurto = Math.floor(totalCw / nb);
    const div = rsDivisor(ecc);
    const blocos = [];
    for (let i = 0, k = 0; i < nb; i++) {
      const d = dados.slice(k, k + tamCurto - ecc + (i < curtos ? 0 : 1));
      k += d.length;
      const e = rsResto(d, div);
      if (i < curtos) d.push(null);
      blocos.push(d.concat(e));
    }
    const final = [];
    for (let i = 0; i < blocos[0].length; i++) for (const b of blocos) if (b[i] !== null) final.push(b[i]);

    // desenho fixo
    const n = v * 4 + 17;
    const m = Array.from({ length: n }, () => new Array(n).fill(false));
    const fixo = Array.from({ length: n }, () => new Array(n).fill(false));
    const marca = (x, y, escuro) => { m[y][x] = escuro; fixo[y][x] = true; };
    for (let i = 0; i < n; i++) { marca(6, i, i % 2 === 0); marca(i, 6, i % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) {
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const x = cx + dx;
          const y = cy + dy;
          const d = Math.max(Math.abs(dx), Math.abs(dy));
          if (x >= 0 && x < n && y >= 0 && y < n) marca(x, y, d !== 2 && d !== 4);
        }
      }
    }
    const al = [];
    if (v > 1) {
      const q = Math.floor(v / 7) + 2;
      const passo = Math.ceil((v * 4 + 4) / (q * 2 - 2)) * 2;
      for (let i = 0, pos = n - 7; i < q - 1; i++, pos -= passo) al.unshift(pos);
      al.unshift(6);
    }
    al.forEach((ax, i) => al.forEach((ay, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) return;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) marca(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }));
    const formato = (mascara) => {
      const d = mascara; // correção M = 00
      let r = d;
      for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      const b = ((d << 10) | r) ^ 0x5412;
      const bit = (i) => ((b >>> i) & 1) !== 0;
      for (let i = 0; i <= 5; i++) marca(8, i, bit(i));
      marca(8, 7, bit(6));
      marca(8, 8, bit(7));
      marca(7, 8, bit(8));
      for (let i = 9; i < 15; i++) marca(14 - i, 8, bit(i));
      for (let i = 0; i < 8; i++) marca(n - 1 - i, 8, bit(i));
      for (let i = 8; i < 15; i++) marca(8, n - 15 + i, bit(i));
      marca(8, n - 8, true);
    };
    formato(0);
    if (v >= 7) {
      let r = v;
      for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
      const b = (v << 12) | r;
      for (let i = 0; i < 18; i++) {
        const c = ((b >>> i) & 1) !== 0;
        const x = n - 11 + (i % 3);
        const y = Math.floor(i / 3);
        marca(x, y, c);
        marca(y, x, c);
      }
    }

    // dados em zigue-zague
    let i = 0;
    for (let dir = n - 1; dir >= 1; dir -= 2) {
      if (dir === 6) dir = 5;
      for (let vert = 0; vert < n; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = dir - j;
          const y = ((dir + 1) & 2) === 0 ? n - 1 - vert : vert;
          if (!fixo[y][x] && i < final.length * 8) {
            m[y][x] = ((final[i >>> 3] >>> (7 - (i & 7))) & 1) !== 0;
            i++;
          }
        }
      }
    }

    // máscara com a menor penalidade
    const MASCARAS = [
      (x, y) => (x + y) % 2 === 0,
      (x, y) => y % 2 === 0,
      (x) => x % 3 === 0,
      (x, y) => (x + y) % 3 === 0,
      (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
      (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
      (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
      (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
    ];
    const aplica = (k) => {
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fixo[y][x] && MASCARAS[k](x, y)) m[y][x] = !m[y][x];
    };
    const penalidade = () => {
      let p = 0;
      let escuros = 0;
      const linhas = [];
      for (let y = 0; y < n; y++) {
        linhas.push(m[y].map((c) => (c ? 1 : 0)).join(''));
        linhas.push(m.map((l) => (l[y] ? 1 : 0)).join(''));
        for (let x = 0; x < n; x++) {
          if (m[y][x]) escuros++;
          if (x + 1 < n && y + 1 < n && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3;
        }
      }
      for (const l of linhas) {
        for (const r of l.match(/0{5,}|1{5,}/g) || []) p += r.length - 2;
        for (let x = 0; x + 11 <= n; x++) {
          const t = l.slice(x, x + 11);
          if (t === '10111010000' || t === '00001011101') p += 40;
        }
      }
      return p + Math.floor(Math.abs((escuros * 20) / (n * n) - 10)) * 10;
    };
    let melhor = mascaraFixa;
    if (melhor === undefined) {
      let menor = Infinity;
      for (let k = 0; k < 8; k++) {
        aplica(k);
        formato(k);
        const p = penalidade();
        if (p < menor) { menor = p; melhor = k; }
        aplica(k);
      }
    }
    aplica(melhor);
    formato(melhor);
    return m;
  }

  function qrSvg(texto) {
    const m = qrMatriz(texto);
    const n = m.length + 8; // margem branca de 4 módulos, exigida para a câmera achar o código
    let d = '';
    m.forEach((l, y) => l.forEach((c, x) => { if (c) d += `M${x + 4} ${y + 4}h1v1h-1z`; }));
    return `<svg class="qr" viewBox="0 0 ${n} ${n}" role="img" aria-label="QR code da sala" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path fill="#1D1A16" d="${d}"/></svg>`;
  }

  // ---------------------------------------------------------------- estilo
  // Tudo vive num shadow root: o tema do jogo não vaza para cá, nem o contrário.

  const CSS = `
:host { all: initial; }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
h2, h3, p, ul, ol { margin: 0; padding: 0; }
ul, ol { list-style: none; }
button { font: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
:focus-visible { outline: 3px solid #2433B8; outline-offset: 3px; }
dialog { font-family: 'Figtree', system-ui, -apple-system, 'Segoe UI', sans-serif; font-size: 16px; line-height: 1.4; color: #1D1A16; }

/* ---------- folha (convite, estante, sorteio) ---------- */
.folha {
  width: 100%;
  max-width: 560px;
  max-height: min(92dvh, 860px);
  margin: auto auto 0;
  padding: 0;
  border: 0;
  border-radius: 24px 24px 0 0;
  overflow: auto;
  overscroll-behavior: contain;
  background: #F3ECDD linear-gradient(transparent 31px, rgba(29, 26, 22, .045) 32px) 0 0 / 100% 32px;
  box-shadow: 0 -20px 60px -10px rgba(20, 12, 4, .55);
}
.folha::backdrop { background: rgba(20, 12, 4, .6); }
.folha[open] { animation: sobe .34s cubic-bezier(.2, .9, .25, 1); }
.folha[open]::backdrop { animation: surge .25s; }
@keyframes sobe { from { transform: translateY(60%); opacity: 0; } }
@keyframes surge { from { opacity: 0; } }
@media (min-width: 620px) { .folha { margin: auto; border-radius: 24px; } }
.miolo { padding: 20px 20px max(24px, env(safe-area-inset-bottom)); }
.cabeca { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; }
.cabeca h2 { flex: 1; font-family: 'Fraunces', Georgia, serif; font-weight: 800; font-size: 28px; line-height: 1.05; letter-spacing: -.02em; }
.redondo { flex: none; width: 42px; height: 42px; padding: 0; border: 0; border-radius: 50%; background: rgba(29, 26, 22, .08); font-size: 24px; line-height: 1; }
.leve { color: #5E564A; }
.meio { text-align: center; }
.botao {
  display: flex; align-items: center; justify-content: center; gap: 8px;
  width: 100%; min-height: 52px; padding: 0 20px;
  border: 2px solid #1D1A16; border-radius: 999px; background: #1D1A16; color: #FBF7EE;
  font-weight: 700; font-size: 17px; text-decoration: none; transition: transform .12s, background .15s;
}
.botao:active { transform: scale(.98); }
.botao.vermelho { background: #C8442B; border-color: #C8442B; }
.botao.claro { background: transparent; color: #1D1A16; }
.botao svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.pilha { display: grid; gap: 10px; margin-top: 16px; }

/* convite */
.convite { text-align: center; }
.convite .qr { display: block; width: min(74vw, 300px); margin: 0 auto; border-radius: 18px; box-shadow: 0 1px 0 rgba(29, 26, 22, .1), 0 18px 30px -20px rgba(29, 26, 22, .6); }
.codigo { margin: 14px -.14em 4px 0; font-family: 'Fraunces', Georgia, serif; font-weight: 900; font-size: 46px; line-height: 1; letter-spacing: .14em; }

/* estante */
.capa-moldura { display: block; container-type: inline-size; overflow: hidden; }
.grade { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
@media (min-width: 480px) { .grade { grid-template-columns: repeat(3, 1fr); } }
.jogo { display: block; width: 100%; height: 100%; padding: 0; border: 1.5px solid #DCD1BA; border-radius: 14px; overflow: hidden; background: #FBF7EE; text-align: left; transition: transform .15s; animation: entra .35s cubic-bezier(.2, .8, .2, 1) both; animation-delay: calc(var(--i) * 30ms); }
.jogo:active { transform: scale(.97); }
.jogo b { display: block; padding: 8px 10px 0; font-family: 'Fraunces', Georgia, serif; font-weight: 800; font-size: 18px; line-height: 1.1; }
.jogo small { display: block; padding: 2px 10px 10px; font-size: 13.5px; font-weight: 600; color: #5E564A; }
.jogo.fora .capa-moldura { filter: grayscale(.7); opacity: .6; }
.jogo.fora small { color: #9C3420; }
.parado .jogo { animation: none; }
@keyframes entra { from { opacity: 0; transform: translateY(12px); } }
.casa { margin-top: 10px; }
.titulinho { margin: 22px 0 10px; font-size: 13px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: #5E564A; }

/* sorteio e detalhe */
.janela { position: relative; container-type: inline-size; aspect-ratio: 16 / 10; border-radius: 12px; overflow: hidden; box-shadow: 0 0 0 7px #9A6A40, 0 0 0 9px #6B4425, 0 24px 34px -18px rgba(29, 26, 22, .7); margin: 9px; }
.janela.girando::after { content: ''; position: absolute; inset: 0; background: linear-gradient(rgba(20, 12, 4, .5), transparent 30% 70%, rgba(20, 12, 4, .5)); }
.rolo { display: block; }
.achado { margin-top: 20px; text-align: center; }
.entra { animation: entra .35s cubic-bezier(.2, .8, .2, 1); }
.achado h3 { font-family: 'Fraunces', Georgia, serif; font-weight: 900; font-size: 34px; line-height: 1; letter-spacing: -.02em; }
.achado p { margin-top: 8px; }
.dados { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-top: 12px; }
.dados li { padding: 4px 10px; border-radius: 6px; background: rgba(29, 26, 22, .07); font-size: 14px; font-weight: 600; }
.suspense { margin-top: 20px; min-height: 200px; text-align: center; font-weight: 700; color: #5E564A; }

/* ---------- cena: a mesa trocando de jogo ---------- */
.cena {
  width: 100vw; max-width: none; height: 100dvh; max-height: none; margin: 0; padding: 0; border: 0;
  overflow: hidden; color: #FBF1DD; text-align: center;
  background: #2B1A0E radial-gradient(120% 70% at 50% 40%, #6B4425, #3A2416 55%, #1E1209);
}
.cena::backdrop { background: transparent; }
.cena :focus-visible { outline-color: #FFC93C; }
.cena[open] { animation: surge .3s; }
.cena.chegando[open] { animation: none; }
.cena.saindo { opacity: 0; transform: scale(1.06); transition: opacity .45s, transform .45s; pointer-events: none; }
.cena-miolo { min-height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 18px; padding: max(16px, env(safe-area-inset-top)) 20px max(20px, env(safe-area-inset-bottom)); }
.palco { flex: none; position: relative; width: min(92vw, 430px, 56dvh); aspect-ratio: 1; container-type: inline-size; }
.tampo {
  position: absolute; inset: 16%; border-radius: 50%;
  background: repeating-linear-gradient(92deg, rgba(60, 30, 8, .14) 0 2cqi, transparent 2cqi 5cqi, rgba(255, 220, 170, .07) 5cqi 6cqi, transparent 6cqi 9cqi), radial-gradient(circle at 42% 34%, #C08D57, #9A6A40 60%, #7F5430);
  box-shadow: inset 0 0 0 1.6cqi #6B4425, inset 0 0 8cqi rgba(40, 18, 4, .45), 0 5cqi 9cqi rgba(0, 0, 0, .5);
}
.anel { position: absolute; inset: 14.2%; width: 71.6%; height: 71.6%; transform: rotate(-90deg); opacity: 0; }
.anel circle { fill: none; stroke: #FFC93C; stroke-width: 1; stroke-linecap: round; stroke-dasharray: 100; stroke-dashoffset: 100; }
.anel.correndo { opacity: 1; }
.anel.correndo circle { animation: anel var(--tempo) linear forwards; }
@keyframes anel { from { stroke-dashoffset: 100; } to { stroke-dashoffset: 0; } }
.carta { position: absolute; left: 25%; top: 50%; width: 50%; transform: translateY(-50%) rotate(-3deg); }
.carta .capa-moldura { border-radius: 3cqi; box-shadow: 0 0 0 1cqi #FBF7EE, 0 3cqi 5cqi 1cqi rgba(30, 12, 0, .55); }
.indo .carta { animation: cai .55s cubic-bezier(.3, 0, .3, 1) both .15s; }
@keyframes cai { 0% { opacity: 0; transform: translateY(-190%) rotate(-24deg) scale(1.35); } 70% { opacity: 1; transform: translateY(-50%) rotate(1deg) scale(1.04); } 85% { transform: translateY(-52%) rotate(-4deg) scale(1.01); } 100% { transform: translateY(-50%) rotate(-3deg); } }
.indo .tampo { animation: treme .3s .55s; }
@keyframes treme { 30% { transform: translateY(.8cqi); } 60% { transform: translateY(-.5cqi); } }
.gente li { position: absolute; left: 50%; top: 50%; width: 0; height: 0; transform: rotate(var(--a)) translateY(-41.5cqi) rotate(calc(-1 * var(--a))); }
.gente i {
  position: absolute; width: var(--d); height: var(--d); left: calc(var(--d) / -2); top: calc(var(--d) / -2);
  display: grid; place-items: center; border-radius: 50%; font-style: normal; font-weight: 800; font-size: calc(var(--d) * .46);
  background: var(--c); color: #1D1207; box-shadow: 0 0 0 .7cqi rgba(255, 246, 228, .9), 0 1.6cqi 2.4cqi rgba(0, 0, 0, .45);
}
.gente .eu i { box-shadow: 0 0 0 .7cqi #FFF6E4, 0 0 0 1.7cqi #FFC93C, 0 1.6cqi 2.4cqi rgba(0, 0, 0, .45); }
.gente span { position: absolute; top: calc(var(--d) / 2 + 1.2cqi); left: -13cqi; width: 26cqi; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; font-weight: 700; text-shadow: 0 1px 3px rgba(0, 0, 0, .8), 0 0 6px rgba(0, 0, 0, .6); }
.gente .cima span { top: auto; bottom: calc(var(--d) / 2 + 1.2cqi); }
.indo .gente i { animation: senta .4s cubic-bezier(.2, 1.4, .4, 1) both; animation-delay: calc(.1s + var(--i) * 45ms); }
@keyframes senta { from { transform: scale(0); } }
.indo.partindo .gente i { animation: pula .5s ease-in-out both; animation-delay: calc(var(--i) * 25ms); }
@keyframes pula { 40% { transform: translateY(-5cqi) scale(1.06); } }
.chegando .gente li:not(.aqui) i { background: rgba(0, 0, 0, .22); color: rgba(255, 241, 221, .6); box-shadow: 0 0 0 .5cqi rgba(255, 241, 221, .28); }
.chegando .gente li:not(.aqui) span { opacity: .6; }
.chegando .gente li.aqui i { animation: senta .45s cubic-bezier(.2, 1.6, .4, 1); }
h2:focus { outline: none; }
.cena h2 { font-size: 17px; font-weight: 600; color: #E9D3AE; }
.cena h2 b { display: block; margin-top: 2px; font-family: 'Fraunces', Georgia, serif; font-weight: 900; font-size: clamp(34px, 10vw, 46px); line-height: 1.05; letter-spacing: -.02em; color: #FFF6E4; }
.recado { min-height: 48px; max-width: 24em; font-size: 17px; font-weight: 600; }
.recado b { font-variant-numeric: tabular-nums; }
.cena .botao { width: auto; min-width: 190px; min-height: 48px; background: rgba(255, 246, 228, .12); border-color: rgba(255, 246, 228, .35); color: #FFF6E4; }
.cena .botao.guardado { visibility: hidden; }

/* ---------- lembrete ---------- */
.lembrete {
  position: fixed; left: 50%; bottom: calc(96px + env(safe-area-inset-bottom)); transform: translateX(-50%); z-index: 2147483000;
  display: flex; align-items: center; gap: 6px; width: max-content; max-width: calc(100vw - 24px); min-height: 50px; padding: 5px 16px; border-radius: 25px;
  font-family: 'Figtree', system-ui, sans-serif; font-size: 15px; font-weight: 600; line-height: 1.2; color: #FFF6E4; background: #3A2416; box-shadow: 0 0 0 2px #9A6A40, 0 12px 26px -8px rgba(0, 0, 0, .6);
}
.lembrete.com-botao { padding-right: 5px; }
.lembrete button, .lembrete a { flex: none; min-height: 40px; padding: 0 14px; display: inline-flex; align-items: center; border: 0; border-radius: 999px; background: #FFC93C; color: #1D1207; font-weight: 800; text-decoration: none; }
.lembrete .x { width: 36px; padding: 0; justify-content: center; background: none; color: inherit; font-size: 22px; font-weight: 400; }

/* ---------- aba ---------- */
.aba {
  position: fixed; right: 0; bottom: calc(168px + env(safe-area-inset-bottom)); z-index: 2147482999;
  writing-mode: vertical-rl; min-height: 84px; width: 32px; padding: 0 5px 0 0; display: grid; place-items: center;
  border: 2px solid #9A6A40; border-right: 0; border-radius: 12px 0 0 12px; background: #3A2416; color: #FFF6E4;
  font: 700 14px/1 'Figtree', system-ui, sans-serif; letter-spacing: .04em; box-shadow: -4px 6px 16px -6px rgba(0, 0, 0, .6);
}
.aba::before { content: ''; position: absolute; inset: -8px 0 -8px -12px; } /* área de toque maior que o desenho */
.aba:active { background: #5A3A22; }
.foi { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; margin-bottom: 14px; padding: 12px 14px; border-radius: 14px; background: rgba(154, 106, 64, .16); }
.foi p { flex: 1 1 150px; }
.foi .botao { width: auto; min-height: 46px; }
.rodape { margin-top: 12px; }

@media (max-height: 560px) { .cena-miolo { gap: 6px; } .palco { width: 50dvh; } .recado { min-height: 0; } }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after, *::backdrop { animation: none !important; transition: none !important; } }
`;

  // ---------------------------------------------------------------- palco

  const CORES = ['#FF8A5B', '#6EC6FF', '#FFD447', '#8EDB8A', '#F59BC6', '#B9A5FF', '#5ED6C4', '#FFB13D', '#E6E36A', '#9BC1FF', '#FF9C9C', '#C6E88B'];
  const DADO = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01" stroke-width="2.6"/></svg>';

  let raiz = null;
  let folha = null;
  let cena = null;
  let lembrete = null;
  let aba = null;

  function monta() {
    if (raiz) return;
    const host = document.createElement('div');
    host.id = 'igoteca-mesa';
    raiz = host.attachShadow({ mode: 'open' });
    raiz.innerHTML = `<style>${CAPAS_CSS}${CSS}</style><dialog class="folha" aria-labelledby="titulo"></dialog><dialog class="cena" aria-labelledby="cena-titulo"></dialog><div class="lembrete" role="status" hidden></div><button class="aba" data-faz="painel" aria-label="Mesa: convidar, trocar de jogo ou voltar" hidden>Mesa</button>`;
    [folha, cena] = raiz.querySelectorAll('dialog');
    lembrete = raiz.querySelector('.lembrete');
    aba = raiz.querySelector('.aba');
    folha.addEventListener('click', (e) => { if (e.target === folha) folha.close(); });
    folha.addEventListener('close', () => { if (!folha.open) tela = null; });
    cena.addEventListener('cancel', (e) => e.preventDefault()); // Esc não decide pela pessoa
    raiz.addEventListener('click', (e) => {
      const b = e.target.closest('[data-faz]');
      if (b && !b.disabled && acoes[b.dataset.faz]) acoes[b.dataset.faz](b);
    });
    // No <html>, e não no <body>: a cena da chegada aparece antes de a página ter corpo.
    document.documentElement.appendChild(host);
    if (!document.querySelector('link[href*="family=Fraunces"][href*="Lilita"]')) {
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = FONTES;
      document.head.appendChild(l);
    }
  }

  // ---------------------------------------------------------------- catálogo

  let catalogo = null;
  /** Os jogos da estante (jogos.js da Igoteca), carregados só quando precisa. */
  function carregaJogos() {
    if (window.IGOTECA_JOGOS) return Promise.resolve(window.IGOTECA_JOGOS);
    if (!catalogo) {
      catalogo = new Promise((ok, erro) => {
        const s = document.createElement('script');
        s.src = `${BASE}jogos.js`;
        s.onload = () => (window.IGOTECA_JOGOS ? ok(window.IGOTECA_JOGOS) : erro(new Error('catálogo vazio')));
        s.onerror = () => { s.remove(); erro(new Error('sem rede')); };
        document.head.appendChild(s);
      });
      catalogo.catch(() => { catalogo = null; }); // tenta de novo na próxima
    }
    return catalogo;
  }
  // A própria Igoteca é um destino: a mesa volta para lá e escolhe o próximo.
  const IGOTECA = { id: 'igoteca', nome: 'Igoteca', url: BASE, capa: 'igoteca', celulares: 'cada', jogadores: [1, null] };
  const acha = (id) => (id === IGOTECA.id ? IGOTECA : (window.IGOTECA_JOGOS || []).find((j) => j.id === id));

  const modos = (j) => [].concat(j.celulares);
  /** O jogo tem sala (cada um no seu celular)? Senão é jogado num aparelho só. */
  const temSala = (j) => modos(j).includes('cada');
  const textoGente = ([min, max]) => (max == null ? `${min} ou mais` : min === max ? `${min} pessoas` : `${min} a ${max} pessoas`);

  function endereco(j, code) {
    const caminho = new URL(j.url).pathname;
    const busca = new URLSearchParams();
    if (code && !j.rota) busca.set('sala', code);
    // Testes locais: leva junto o retransmissor de mentira (?brokers=…).
    const atual = new URLSearchParams(location.search);
    if (LOCAL) for (const k of ['brokers', 'away']) if (atual.get(k)) busca.set(k, atual.get(k));
    return `${caminho}${String(busca) ? `?${busca}` : ''}${code && j.rota ? j.rota.replace('{codigo}', code) : ''}`;
  }

  const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // sem I e O, como nas salas
  const codigoNovo = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => LETRAS[b % LETRAS.length]).join('');

  // ---------------------------------------------------------------- sala conectada

  let sala = null; // { id, url, ver(), ir(jogo, code), cancela(), solta() }

  /**
   * Liga a Mesa na sala aberta. `fonte` é uma Salas.Room, ou um objeto { subscribe, ver, ir, cancela }
   * para quem tem a própria sincronização (o Academia). `lembrete: false`: a página mostra do jeito
   * dela para onde a mesa foi (a Igoteca).
   */
  function conecta(id, fonte, { convite: url, lembrete: lembra = true } = {}) {
    desconecta(true);
    const ver = fonte.ver || (() => {
      const c = fonte.current;
      return {
        code: c.code,
        achou: c.found === 'found',
        ligado: c.status === 'online',
        eu: c.player,
        host: c.host,
        gente: c.players.filter((p) => !p.away || (c.player && p.id === c.player.id)),
        goto: c.goto || null,
        passe: c.hostPass || null,
        perto: (id) => c.online.has(id),
      };
    });
    const ir = fonte.ir || ((jogo, code) => fonte.goTo(jogo, code));
    const cancela = fonte.cancela || (() => fonte.cancelGoTo());
    const passa = fonte.passa || ((quem) => fonte.passHost(quem));
    sala = { id, url, ver, ir, cancela, passa, lembra };
    sala.solta = fonte.subscribe(mudou);
    if (viagem && viagem.para === id) viagem.conectou = true;
    // Quem trocou de jogo ainda pode estar abrindo a sala: o jogo não desiste antes da Mesa.
    if (espera && espera.id === id && espera.code === ver().code && fonte.waitAtLeast) fonte.waitAtLeast(60000);
    guarda.poe('sessionStorage', 'igoteca:volta', null);
    escondeLembrete();
    mudou();
  }

  // De que mesa da Igoteca cada sala veio, para a turma voltar para a mesma. `ida` é o código da
  // primeira sala depois da mesa: diz a ela qual saída terminou (hora não serve: cada celular tem a sua).
  const casas = () => { const l = guarda.le('localStorage', 'igoteca:casas'); return Array.isArray(l) ? l : []; };
  const anotaCasa = (code, { mesa, ida }) => guarda.poe('localStorage', 'igoteca:casas', [{ sala: code, mesa, ida }, ...casas().filter((c) => c.sala !== code)].slice(0, 20));
  const casa = () => (sala && casas().find((c) => c.sala === sala.ver().code)) || null;

  // O convite de um jogo leva a mesa junto (?mesa=MESA+IDA): quem chega por ele também sabe voltar.
  function convitePara() {
    const c = !naIgoteca() && casa();
    if (!c) return sala.url;
    const u = new URL(sala.url, location.href);
    u.searchParams.set('mesa', c.mesa + c.ida);
    return u.href;
  }
  (() => {
    const m = /^([A-Z]{4})([A-Z]{4})$/.exec(new URLSearchParams(location.search).get('mesa') || '');
    const code = (new URLSearchParams(location.search).get('sala') || (/#\/sala\/([A-Za-z]{4})/.exec(location.hash) || [])[1] || '').toUpperCase();
    // Se este aparelho já sabe de onde a sala veio, um link não muda isso.
    if (m && /^[A-Z]{4}$/.test(code) && !casas().some((c) => c.sala === code)) anotaCasa(code, { mesa: m[1], ida: m[2] });
  })();

  function desconecta(trocando) {
    if (!sala) return;
    sala.solta();
    sala = null;
    if (folha && folha.open) folha.close();
    escondeLembrete();
    mostraAba();
    // Saiu da sala, ou não deu para entrar (o jogo explica na tela dele): a cena não fica por cima.
    // Um instante depois, porque o jogo pode estar só reabrindo a sala.
    if (trocando !== true) setTimeout(() => { if (!sala) espera = null; if (!sala && (partida || (viagem && viagem.conectou))) fechaCena(); });
  }

  const vistos = new Set(guarda.le('localStorage', 'igoteca:visto') || []);
  function marcaVisto(id) {
    vistos.add(id);
    guarda.poe('localStorage', 'igoteca:visto', [...vistos].slice(-40));
  }

  // A pessoa pode estar com a sala aberta em dois aparelhos: só o que trocou de jogo abre a sala nova.
  let puxei = guarda.le('localStorage', 'igoteca:puxei') || '';
  const fuiEu = (g) => !!g.code && g.code === puxei;

  const NA_HORA = 10 * 60 * 1000; // troca mais velha que isso não puxa ninguém: só lembra
  const VELHA = 6 * 60 * 60 * 1000;

  /** Algo mudou na sala (chamado a cada novidade). */
  function mudou() {
    if (!sala) return;
    mostraAba();
    confereOrganiza(sala.ver());
    const v = sala.ver();
    confereEspera(v);
    if (viagem) { confereChegada(v); return; }
    if (tela && tela.redesenha) tela.redesenha();
    const g = v.goto;
    if (partida && !partida.foi && (!g || g.id !== partida.id)) {
      const { quem, souEu } = partida;
      fechaCena();
      if (!g && !souEu) avisa(`${esc(quem)} desistiu da troca.`, '', 4000);
    }
    if (!g) {
      if (lembrete && lembrete.dataset.id) escondeLembrete();
      return;
    }
    if (!v.eu || partida || preparando) return;
    const idade = Date.now() - g.ts;
    if (idade > VELHA) return;
    if (!vistos.has(g.id) && idade <= NA_HORA && g.puxa !== false) abreTroca(g);
    else if (g.code && !dispensados.has(g.id) && !(lembrete && lembrete.dataset.id === g.id)) lembraTroca(g);
  }

  // ---------------------------------------------------------------- quem organiza

  // Quem trouxe a turma continua organizando na sala nova, mesmo que outra pessoa tenha chegado antes.
  let lider = null; // { nome, ate, ts }

  /** Dá para passar a organização para essa pessoa agora? Sem rede não: a partida dos outros andou. */
  const alcanca = (v, id) => v.ligado !== false && (!v.perto || v.perto(id));

  function confereOrganiza(v) {
    if (!v.eu) return;
    const { passe } = v;
    const id = passe ? passe.id : '';
    const primeira = sala.passe === undefined;
    const novo = !primeira && id && id !== sala.passe;
    sala.passe = id;
    // Voltei para uma sala em que já passaram a organização depois da viagem: vale isso. A sala de um
    // jogo nasce com a viagem; a da mesa é antiga, e pode ter passagens de antes.
    if (primeira && lider && passe && (!naIgoteca() || passe.ts > lider.ts)) lider = null;
    const nomeDe = (quem) => (v.gente.find((p) => p.id === quem) || { name: '' }).name;
    if (novo) {
      // Alguém passou de propósito: vale isso.
      if (lider && (!viagem || chave(nomeDe(passe.by)) === chave(lider.nome))) lider = null;
      if (!viagem && !partida && nomeDe(passe.to)) avisa(passe.to === v.eu.id ? 'Agora quem organiza é <b>você</b>.' : `<b>${esc(nomeDe(passe.to))}</b> agora organiza.`, '', 4500);
    }
    if (!lider) return;
    if (Date.now() > lider.ate) { lider = null; return; }
    if (!v.host || v.host.id !== v.eu.id || chave(v.eu.name) === chave(lider.nome)) return;
    const p = v.gente.find((x) => chave(x.name) === chave(lider.nome));
    if (!p || !alcanca(v, p.id)) return; // ainda não chegou: tenta na próxima novidade
    lider = null;
    try { sala.passa(p.id); } catch { /* saiu bem agora */ }
  }

  /** Botão para quem organiza passar o papel (vazio para os outros). O jogo põe na lista de pessoas. */
  function botaoPassa(id, classe) {
    if (!sala || !organizo()) return '';
    const v = sala.ver();
    if (id === v.eu.id || !v.gente.some((p) => p.id === id) || !alcanca(v, id)) return '';
    return `<button type="button" class="${esc(classe)}" style="flex:1 0 100%" data-mesa-passa="${esc(id)}">Passar a organização</button>`;
  }

  function passa(id) {
    if (!sala || !organizo()) return;
    const p = sala.ver().gente.find((x) => x.id === id);
    if (!p) return;
    abreFolha(`
      ${cabeca('Passar a organização')}
      <p><b>${esc(p.name)}</b> passa a começar as partidas e a levar a mesa para outro jogo. Para ter de volta, é só pedir.</p>
      <div class="pilha">
        <button class="botao vermelho" data-faz="passaMesmo" data-id="${esc(id)}">Passar para ${esc(p.name)}</button>
        <button class="botao claro" data-faz="fecha">Cancelar</button>
      </div>`, 'passa');
  }

  // ---------------------------------------------------------------- aba "Mesa"
  // Igual em todos os jogos, em qualquer momento da partida: convidar, trocar de jogo e voltar.

  /** De que mesa este jogo de celular só saiu (null se não veio de uma). */
  function volta() {
    const v = guarda.le('sessionStorage', 'igoteca:volta');
    return v && !sala && v.url !== location.href && new URL(v.url).origin === location.origin ? v : null;
  }
  function fechaAvisoVolta() {
    const v = volta();
    if (v) guarda.poe('sessionStorage', 'igoteca:volta', { ...v, avisado: true });
  }

  function mostraAba() {
    const sim = sala ? !naIgoteca() && !!sala.ver().eu : !!volta();
    if (!sim && !raiz) return;
    monta();
    aba.hidden = !sim;
  }

  function painel() {
    const v = volta();
    if (v) {
      abreFolha(`${cabeca('Mesa')}<p>A turma está te esperando na mesa. Quando acabar aqui, é só voltar.</p><div class="pilha"><a class="botao vermelho" href="${esc(v.url)}">Voltar para a mesa</a></div>`, 'painel');
      return;
    }
    if (!sala) return;
    const c = sala.ver();
    if (!c.eu) return;
    const g = c.goto && c.goto.code ? c.goto : null;
    const foi = g && acha(g.game);
    if (g && !foi) carregaJogos().then(() => { if (tela && tela.nome === 'painel') painel(); }, () => {});
    const eraEu = organizo();
    const retrato = () => { const x = sala.ver(); return JSON.stringify([x.gente.map((p) => p.name), organizo(), x.goto && x.goto.id]); };
    const antes = retrato();
    abreFolha(`
      ${cabeca('Mesa')}
      ${foi ? `<div class="foi"><p>A mesa foi para <b>${esc(foi.nome)}</b>.</p><button class="botao vermelho" data-faz="irTambem">Ir também</button></div>` : ''}
      <p class="leve">Sala <b>${esc(c.code)}</b>, ${c.gente.length === 1 ? 'só você por enquanto' : `${c.gente.length} pessoas: ${esc(lista(c.gente.map((p) => p.name)))}`}.</p>
      <div class="pilha">
        <button class="botao" data-faz="estante">Trocar de jogo</button>
        ${eraEu
          ? '<button class="botao claro" data-faz="casa">Voltar todo mundo para a Igoteca</button>'
          : `<a class="botao claro" href="${esc(endereco(IGOTECA, (casa() || {}).mesa))}">Ver a Igoteca</a>`}
        <button class="botao claro" data-faz="convite">Convidar mais gente</button>
      </div>
      ${eraEu ? '' : `<p class="leve meio rodape">Quem leva a mesa é <b>${esc(c.host ? c.host.name : 'quem organiza')}</b>. Na Igoteca você vai sozinho, e pode voltar.</p>`}`,
    'painel', () => { if (retrato() !== antes) painel(); });
  }

  // ---------------------------------------------------------------- lembrete

  let relogioAviso = 0;

  // O aviso se fecha, mas o caminho continua na aba "Mesa".
  const FECHA = '<button class="x" data-faz="dispensa" aria-label="Fechar o aviso">×</button>';

  const dispensados = new Set();

  function avisa(html, botoes, some) {
    monta();
    clearTimeout(relogioAviso);
    lembrete.innerHTML = `<span>${html}</span>${botoes}`;
    lembrete.classList.toggle('com-botao', !!botoes);
    delete lembrete.dataset.id;
    lembrete.hidden = false;
    if (some) relogioAviso = setTimeout(escondeLembrete, some);
  }
  function escondeLembrete() {
    clearTimeout(relogioAviso);
    if (!lembrete) return;
    lembrete.hidden = true;
    delete lembrete.dataset.id;
  }
  /** Quem ficou (ou voltou) ainda pode ir atrás da mesa. */
  function lembraTroca(g) {
    if (sala && !sala.lembra) return;
    monta();
    const esquece = () => { if (lembrete.dataset.id === g.id) delete lembrete.dataset.id; }; // tenta na próxima novidade
    lembrete.dataset.id = g.id; // já, para não repetir enquanto o catálogo carrega
    carregaJogos().then(() => {
      const j = acha(g.game);
      const v = sala && sala.ver();
      if (!j || !v || !v.goto || v.goto.id !== g.id || dispensados.has(g.id)) { esquece(); return; }
      avisa(`A mesa foi para ${esc(j.nome)}`, `<button data-faz="irTambem">Ir também</button>${FECHA}`);
      lembrete.dataset.id = g.id;
    }, esquece);
  }

  // ---------------------------------------------------------------- folhas

  let tela = null; // { nome, redesenha?, deNovo? }

  function abreFolha(html, nome, redesenha) {
    monta();
    const parado = folha.open && tela && tela.nome === nome; // redesenho: sem animar de novo
    const y = parado ? folha.scrollTop : 0;
    const { faz, id } = (folha.open && raiz.activeElement && raiz.activeElement.dataset) || {};
    folha.innerHTML = `<div class="miolo${parado ? ' parado' : ''}">${html}</div>`;
    folha.scrollTop = y;
    tela = { nome, redesenha };
    if (!folha.open) { folha.showModal(); return; }
    // O redesenho apaga o botão em que o teclado estava: devolve o foco, ou lê o título da tela nova.
    const mesmo = parado && faz && [...folha.querySelectorAll('[data-faz]')].find((b) => b.dataset.faz === faz && b.dataset.id === id);
    (mesmo || folha.querySelector('#titulo')).focus({ preventScroll: true });
  }
  const cabeca = (titulo, volta) => `<div class="cabeca">${volta ? `<button class="redondo" data-faz="${volta}" aria-label="Voltar">‹</button>` : ''}<h2 id="titulo" tabindex="-1" autofocus>${titulo}</h2><button class="redondo" data-faz="fecha" aria-label="Fechar">×</button></div>`;

  /** QR code e link da sala. Devolve false se não há sala (o jogo usa o convite antigo). */
  function convite() {
    if (!sala || !sala.url) return false;
    const { code } = sala.ver();
    abreFolha(`
      ${cabeca('Chame a mesa')}
      <div class="convite">
        ${qrSvg(convitePara())}
        <p class="codigo" aria-label="Código ${esc(Array.from(code).join(' '))}">${esc(code)}</p>
        <p class="leve">Aponte a câmera do celular, ou digite o código na ${naIgoteca() ? 'Igoteca' : 'tela inicial do jogo'}.</p>
      </div>
      <div class="pilha">
        <button class="botao" data-faz="enviaLink">${navigator.share ? 'Enviar o link' : 'Copiar o link'}</button>
        ${naIgoteca() ? '' : '<button class="botao claro" data-faz="estante">Trocar de jogo</button>'}
      </div>`, 'convite');
    return true;
  }

  const naIgoteca = () => !!sala && sala.id === IGOTECA.id;
  const organizo = () => { const v = sala.ver(); return !!v.eu && !!v.host && v.host.id === v.eu.id; };
  const quantos = () => (sala ? sala.ver().gente.length : 0);
  /** 0: serve para n pessoas · positivo: quantas faltam · -1: gente demais. */
  const cabe = (j, n) => (!n ? 0 : n < j.jogadores[0] ? j.jogadores[0] - n : j.jogadores[1] != null && n > j.jogadores[1] ? -1 : 0);
  const outros = () => window.IGOTECA_JOGOS.filter((j) => !sala || j.id !== sala.id);

  /** A estante dentro do jogo: para onde a mesa vai? */
  function estante() {
    if (!sala) return false;
    if (window.IGOTECA_JOGOS) {
      desenhaEstante();
      return true;
    }
    abreFolha(`${cabeca('Qual é o próximo?')}<p class="leve">Abrindo a estante…</p>`, 'abrindo');
    const aindaAqui = () => tela && tela.nome === 'abrindo' && sala;
    carregaJogos().then(() => { if (aindaAqui()) desenhaEstante(); }, () => {
      if (aindaAqui()) abreFolha(`${cabeca('Qual é o próximo?')}<p>Não deu para abrir a estante. Confira a internet.</p><div class="pilha"><button class="botao" data-faz="estante">Tentar de novo</button></div>`, 'erro');
    });
    return true;
  }

  function desenhaEstante() {
    const n = quantos();
    const eraEu = organizo();
    const jogos = outros();
    const servem = jogos.filter((j) => cabe(j, n) === 0);
    const fora = jogos.filter((j) => cabe(j, n) !== 0);
    const cartao = (j, i) => {
      const f = cabe(j, n);
      const nota = f > 0
        ? `falta${f > 1 ? 'm' : ''} ${f} ${f > 1 ? 'pessoas' : 'pessoa'}`
        : f < 0 ? `até ${j.jogadores[1]} pessoas` : [j.minutos ? `${j.minutos} min` : '', temSala(j) ? '' : '1 celular só'].filter(Boolean).join(' · ');
      return `<li><button class="jogo${f ? ' fora' : ''}" style="--i:${i}" data-faz="detalhe" data-id="${esc(j.id)}"><span class="capa-moldura">${capa(j)}</span><b>${esc(j.nome)}</b><small>${esc(nota)}</small></button></li>`;
    };
    abreFolha(`
      ${cabeca('Qual é o próximo?')}
      ${servem.length > 1 ? `<button class="botao vermelho" data-faz="sorteia">${DADO} Escolhe um pra gente</button>` : ''}
      ${organizo() ? '<button class="botao claro casa" data-faz="casa">Voltar todo mundo para a Igoteca</button>' : ''}
      ${servem.length ? `<h3 class="titulinho">Para ${n === 1 ? '1 pessoa' : `${n} pessoas`}</h3><ul class="grade">${servem.map(cartao).join('')}</ul>` : ''}
      ${fora.length ? `<h3 class="titulinho">${servem.length ? 'Com outra turma' : 'Na estante'}</h3><ul class="grade">${fora.map((j, i) => cartao(j, i + servem.length)).join('')}</ul>` : ''}`,
    'estante', () => { if (quantos() !== n || organizo() !== eraEu) desenhaEstante(); });
  }

  function fichinha(j) {
    const n = quantos();
    const f = cabe(j, n);
    const dados = [textoGente(j.jogadores), j.minutos ? `${j.minutos} min` : '', temSala(j) ? 'Cada um no seu celular' : '1 celular só'].filter(Boolean);
    const aviso = f > 0
      ? `<p class="leve">${n === 1 ? 'Por enquanto só tem você' : `Vocês são ${n}`}: falta${f > 1 ? 'm' : ''} ${f} para jogar.</p>`
      : f < 0 ? `<p class="leve">Vocês são ${n}, e esse jogo vai até ${j.jogadores[1]}.</p>` : '';
    return `<div class="achado"><h3>${esc(j.nome)}</h3><p>${esc(j.resumo)}</p><ul class="dados">${dados.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>${aviso}</div>`;
  }

  function botaoLevar(j) {
    const v = sala.ver();
    if (cabe(j, v.gente.length) < 0) return '';
    if (!organizo()) {
      return `<p class="leve meio">Quem troca de jogo é <b>${esc(v.host ? v.host.name : 'quem organiza')}</b>, que organiza a sala. Mostre a tela e combinem.</p>`;
    }
    const so = !temSala(j);
    return `<button class="botao vermelho" data-faz="leva" data-id="${esc(j.id)}">${so ? 'Jogar neste celular' : 'Levar a mesa'}</button>
      <p class="leve meio">${so ? 'Esse jogo usa só o seu celular. Os outros recebem um aviso.' : 'A partida daqui para, e todo mundo vai junto sem digitar nada.'}</p>`;
  }

  /** O que muda o botão de levar: quantas pessoas há e quem organiza. */
  const situacao = () => { const v = sala.ver(); return `${v.gente.length}|${v.host ? v.host.id : ''}`; };

  function detalhe(id) {
    const j = acha(id);
    if (!j || !sala) return;
    const antes = situacao();
    abreFolha(`${cabeca('Que tal esse?', naIgoteca() ? '' : 'estante')}<div class="janela">${capa(j)}</div>${fichinha(j)}<div class="pilha">${botaoLevar(j)}</div>`, 'detalhe', () => { if (situacao() !== antes) detalhe(id); });
  }

  // ---------------------------------------------------------------- sorteio

  let ultimoSorteado = '';
  const sorteiaDe = (arr) => arr[crypto.getRandomValues(new Uint32Array(1))[0] % arr.length];

  /**
   * Roleta de capas. `jogos`: entre quais sortear. `botoes(j)`: o que oferecer no fim
   * (sem isso, um "Jogar" que abre o jogo).
   */
  function sorteio(jogos, botoes, volta) {
    if (!jogos.length) return;
    const acaba = botoes || (sala ? botaoLevar : (j) => `<a class="botao vermelho" href="${esc(endereco(j))}">Jogar ${esc(j.nome)}</a>`);
    const certo = sorteiaDe(jogos.length > 1 ? jogos.filter((j) => j.id !== ultimoSorteado) : jogos);
    ultimoSorteado = certo.id;
    const passam = [];
    while (passam.length < 17) {
      const antes = passam[passam.length - 1];
      passam.push(sorteiaDe(jogos.length > 1 ? jogos.filter((j) => j !== antes && (passam.length < 16 || j !== certo || jogos.length < 3)) : jogos));
    }
    passam.push(certo);
    const deNovo = () => sorteio(jogos, botoes, volta);
    abreFolha(`
      ${cabeca('Sorteio', volta)}
      <div class="janela girando"><div class="rolo" aria-hidden="true">${passam.map((j) => capa(j)).join('')}</div></div>
      <div data-resultado role="status"><p class="suspense">Tirando um da estante…</p></div>`, 'sorteio');
    folha.scrollTop = 0;
    const rolo = folha.querySelector('.rolo');
    const ate = `translateY(-${(100 * (passam.length - 1)) / passam.length}%)`;
    const fim = () => {
      if (!rolo.isConnected || rolo.dataset.parou) return;
      rolo.dataset.parou = '1';
      rolo.style.transform = ate;
      folha.querySelector('.janela').classList.remove('girando');
      if (navigator.vibrate) navigator.vibrate(25);
      let antes = null;
      const desenha = () => {
        const agora = sala ? situacao() : '';
        if (agora === antes) return;
        folha.querySelector('[data-resultado]').innerHTML = `<div class="${antes === null ? 'entra' : ''}">${fichinha(certo)}<div class="pilha">${acaba(certo)}${jogos.length > 1 ? '<button class="botao claro" data-faz="deNovo">Sortear outro</button>' : ''}</div></div>`;
        antes = agora;
      };
      desenha();
      tela = { nome: 'sorteio', redesenha: sala ? desenha : null, deNovo };
    };
    if (semAnimacao() || !rolo.animate) { fim(); return; }
    rolo.animate([{ transform: 'translateY(0)' }, { transform: ate }], { duration: 2800, easing: 'cubic-bezier(.12, .72, .12, 1)', fill: 'forwards' }).onfinish = fim;
    setTimeout(fim, 3200); // aba escondida não anima
  }

  // ---------------------------------------------------------------- cena

  const TEMPO = 5000;
  let partida = null; // saindo: { id, g, j, quem, souEu, gente, foi }
  let viagem = null; // chegando: o que a outra página deixou
  let preparando = false;
  let relogio = 0;

  /** A mesa com a capa no meio e as pessoas em volta. `gente`: [{ name, eu }]. */
  function palco(jogo, gente) {
    const n = gente.length;
    const d = n <= 8 ? 13 : n <= 12 ? 11 : 8.6;
    return `
      <div class="palco" style="--d:${d}cqi">
        <div class="tampo"></div>
        <svg class="anel" viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="15.9155"/></svg>
        <div class="carta"><div class="capa-moldura">${capa(jogo)}</div></div>
        <ul class="gente">${gente.map((p, i) => {
          const a = (360 * i) / n + (n === 2 ? 90 : 0);
          return `<li class="${p.eu ? 'eu' : ''}${a < 50 || a > 310 ? ' cima' : ''}" style="--a:${a}deg;--i:${i};--c:${CORES[i % CORES.length]}"><i>${esc(inicial(p.name))}</i>${n <= 8 ? `<span>${esc(p.name)}</span>` : ''}</li>`;
        }).join('')}</ul>
      </div>`;
  }

  function abreCena(html, classe) {
    monta();
    if (folha.open) folha.close();
    escondeLembrete();
    clearInterval(relogio);
    cena.className = `cena ${classe}`;
    cena.innerHTML = `<div class="cena-miolo">${html}</div>`;
    if (!cena.open) cena.showModal();
    else cena.querySelector('#cena-titulo').focus();
  }

  function fechaCena() {
    clearInterval(relogio);
    partida = null;
    viagem = null;
    if (!cena || !cena.open || cena.classList.contains('saindo')) return;
    cena.classList.add('saindo');
    const esta = cena.firstElementChild;
    setTimeout(() => {
      if (cena.firstElementChild !== esta) return;
      cena.close();
      cena.innerHTML = '';
      mudou(); // a mesa pode ter trocado de jogo de novo enquanto a cena estava aberta
    }, semAnimacao() ? 0 : 460);
  }

  /** A sala combinou de trocar de jogo: mostra a mesa, conta 5 e vai. */
  function abreTroca(g) {
    preparando = true;
    carregaJogos().then(() => {
      preparando = false;
      const j = acha(g.game);
      const v = sala && sala.ver();
      if (v && v.goto && v.goto.id !== g.id) { mudou(); return; } // trocaram de ideia enquanto carregava
      if (!j || !v || !v.eu || !v.goto || partida || viagem) return;
      const souEu = g.by === v.eu.id;
      const puxou = v.gente.find((p) => p.id === g.by);
      const quem = puxou ? puxou.name : 'A mesa';
      const gente = v.gente.map((p) => ({ name: p.name, eu: p.id === v.eu.id }));
      partida = { id: g.id, g, j, quem, souEu, gente, foi: false };
      if (navigator.vibrate) navigator.vibrate([20, 60, 30]);
      const fez = j === IGOTECA ? (souEu ? 'Você chamou todo mundo para a' : `${esc(quem)} chamou todo mundo para a`) : souEu ? 'Você puxou da estante' : `${esc(quem)} puxou da estante`;
      const titulo = `<h2 id="cena-titulo" tabindex="-1" autofocus>${fez}<b>${esc(j.nome)}</b></h2>`;
      if (!g.code && !souEu) {
        // jogo de um celular só: aqui não tem para onde ir
        abreCena(`${palco(j, gente)}${titulo}<p class="recado">Esse é num celular só: o de ${esc(quem)}. Pode largar o seu.</p><button class="botao" data-faz="entendi">Entendi</button>`, 'indo');
        return;
      }
      abreCena(`
        ${palco(j, gente)}${titulo}
        <p class="recado">${g.code ? 'Todo mundo vai em' : 'Abrindo em'} <b data-conta>${TEMPO / 1000}</b></p>
        <button class="botao" data-faz="${souEu ? 'desiste' : 'fica'}">${souEu ? 'Cancelar' : 'Ficar aqui'}</button>`, 'indo');
      const anel = cena.querySelector('.anel');
      anel.style.setProperty('--tempo', `${TEMPO}ms`);
      anel.classList.add('correndo');
      const fim = Date.now() + TEMPO;
      relogio = setInterval(() => {
        const falta = Math.ceil((fim - Date.now()) / 1000);
        const el = cena.querySelector('[data-conta]');
        if (falta > 0) el.textContent = falta;
        else { clearInterval(relogio); parte(); }
      }, 100);
    }, () => {
      // sem rede para o catálogo: tenta de novo daqui a pouco
      setTimeout(() => { preparando = false; mudou(); }, 3000);
    });
  }

  function parte() {
    if (!partida || !sala) return;
    const v = sala.ver();
    if (!v.eu) return;
    marcaVisto(partida.id);
    partida.foi = true; // daqui não tem mais volta (um cancelamento atrasado não fecha a cena)
    cena.classList.add('partindo');
    cena.querySelector('.botao').classList.add('guardado');
    leva(partida.j, partida.g.code, { cria: fuiEu(partida.g), quem: partida.quem, gente: partida.gente, nome: v.eu.name, ts: partida.g.ts }, semAnimacao() ? 0 : 560);
  }

  /** Vai para o jogo. O que a outra página precisa saber fica no sessionStorage desta aba. */
  function leva(j, code, { cria, quem, gente, nome, ts }, espera) {
    if (code) {
      guarda.poe('sessionStorage', 'igoteca:viagem', {
        para: j.id, caminho: new URL(j.url).pathname, code, nome, cria, quem, gente, ts,
        casa: naIgoteca() ? { mesa: sala.ver().code, ida: code } : casa(),
        jogo: { id: j.id, nome: j.nome, capa: j.capa }, at: Date.now() + espera,
      });
    } else guarda.poe('sessionStorage', 'igoteca:volta', { url: location.href });
    setTimeout(() => location.assign(endereco(j, code)), espera);
  }

  // ---------- do outro lado: a mesma mesa, agora com o jogo novo ----------

  const chave = (nome) => String(nome || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  let desembarque = null;

  function abreChegada() {
    const t = guarda.le('sessionStorage', 'igoteca:viagem');
    if (!t) return;
    guarda.poe('sessionStorage', 'igoteca:viagem', null);
    if (t.caminho !== location.pathname.replace(/index\.html$/, '') || Date.now() - t.at > 2 * 60 * 1000) return;
    desembarque = t;
    lider = { nome: t.quem, ate: Date.now() + 3 * 60 * 1000, ts: t.ts || 0 };
    if (t.casa && t.para !== IGOTECA.id) anotaCasa(t.code, t.casa);
    abreCena(`
      ${palco(t.jogo, t.gente)}
      <h2 id="cena-titulo" tabindex="-1" autofocus>${t.para === IGOTECA.id ? 'De volta à' : 'Próximo jogo'}<b>${esc(t.jogo.nome)}</b></h2>
      <p class="recado" role="status" data-recado>Arrumando a mesa…</p>
      <button class="botao guardado" data-faz="entendi">Ver a ${t.para === IGOTECA.id ? 'mesa' : 'sala'}</button>`, 'chegando');
    viagem = { ...t, desde: Date.now(), conectou: false, entrei: 0, completa: 0 };
    relogio = setInterval(() => {
      if (!viagem) return;
      if (sala) confereChegada(sala.ver());
      else if (Date.now() - viagem.desde > 12000) fechaCena(); // o jogo não abriu sala: não prende ninguém
    }, 400);
  }

  function confereChegada(v) {
    const aqui = new Set(v.eu ? v.gente.map((p) => chave(p.name)) : []);
    const lugares = cena.querySelectorAll('.gente li');
    const faltam = [];
    viagem.gente.forEach((p, i) => {
      const chegou = p.eu ? !!v.eu : aqui.has(chave(p.name));
      if (!chegou && !p.eu) faltam.push(p.name);
      if (lugares[i]) lugares[i].classList.toggle('aqui', chegou);
    });
    const agora = Date.now();
    if (v.eu && !viagem.entrei) {
      viagem.entrei = agora;
      cena.querySelector('.botao').classList.remove('guardado');
    }
    if (!viagem.entrei && agora - viagem.desde > 7000) cena.querySelector('.botao').classList.remove('guardado');
    let texto = 'Todo mundo na mesa!';
    if (!v.eu) texto = !viagem.cria && agora - viagem.desde > 9000 ? `Esperando ${viagem.quem} abrir a sala…` : 'Arrumando a mesa…';
    else if (faltam.length) texto = `Esperando ${faltam.length > 3 ? `${faltam.length} pessoas` : lista(faltam)}…`;
    const recado = cena.querySelector('[data-recado]');
    if (recado.textContent !== texto) recado.textContent = texto;
    if (!viagem.entrei) {
      // Achou a sala e não entrou: o jogo está perguntando algo (ex.: nome repetido). Sai da frente.
      if (v.achou) viagem.achou = viagem.achou || agora;
      if ((viagem.achou && agora - viagem.achou > 2500) || agora - viagem.desde > 50000) fechaCena();
      return;
    }
    // Todos chegaram: um instante para ver a mesa cheia. Alguém demorou: a sala abre assim mesmo.
    if (!faltam.length) viagem.completa = viagem.completa || agora;
    if ((viagem.completa && agora - viagem.completa > 1200) || agora - viagem.entrei > 8000) fechaCena();
  }

  /** Só para quem monta a própria entrada (o Academia): { code, nome, cria } se a mesa veio junto. */
  function chegada(id) {
    const t = desembarque;
    desembarque = null;
    return t && t.para === id ? { code: t.code, nome: t.nome, cria: !!t.cria, gente: t.gente, ida: (t.casa && t.casa.ida) || '' } : null;
  }

  let espera = null; // { id, code, nome, ms, desde, cria, erro, relogio }

  /**
   * O jogo chama ao carregar: se a mesa veio junto, entra na sala nova sem perguntar nada.
   * `cria(nome, code)` abre a sala com esse código, `entra(nome, code)` entra nela e `erro(code, texto)`
   * volta para o início. Devolve { code, ida }, ou null se ninguém veio.
   *
   * Se quem trocou de jogo não chegar, alguém abre a sala no lugar: um de cada vez, pela ordem da mesa.
   */
  function recebe(id, { cria, entra, erro }) {
    const t = chegada(id);
    if (!t) return null;
    try {
      if (t.cria) cria(t.nome, t.code);
      else {
        const lugar = Math.max(0, t.gente.findIndex((p) => p.eu));
        espera = { id, code: t.code, nome: t.nome, ms: Math.min(12000 + 3000 * lugar, 40000), desde: 0, cria, erro };
        const relogioEspera = setInterval(() => {
          if (!espera) clearInterval(relogioEspera);
          else if (sala) confereEspera(sala.ver());
        }, 500);
        entra(t.nome, t.code);
      }
    } catch (e) {
      espera = null;
      erro(t.code, e.message);
    }
    return { code: t.code, ida: t.ida };
  }

  function confereEspera(v) {
    if (!espera || sala.id !== espera.id) return;
    if (v.eu || v.achou || v.code !== espera.code) { espera = null; return; }
    if (!v.ligado) { espera.desde = 0; return; } // sem rede não dá para saber se a sala existe
    espera.desde = espera.desde || Date.now();
    if (Date.now() - espera.desde < espera.ms) return;
    const { cria, erro, nome, code } = espera;
    espera = null;
    try { cria(nome, code); } catch (e) { erro(code, e.message); }
  }

  // ---------------------------------------------------------------- botões

  /** Combina a troca com a sala: daqui todos os celulares recebem. */
  function puxa(j, code, b) {
    b.disabled = true; // dois toques não são duas salas
    puxei = code;
    guarda.poe('localStorage', 'igoteca:puxei', code);
    try {
      sala.ir(j.id, code);
    } catch (e) {
      if (folha.open) folha.close();
      avisa(esc(e.message), '', 4000);
    }
  }

  /** Botão "Trocar de jogo" para o jogo pôr onde quiser (sala de espera, fim da partida). */
  const botao = (classe) => `<button type="button" class="${esc(classe)}" data-mesa-estante>Trocar de jogo</button>`;
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('[data-mesa-estante]')) estante();
    const b = e.target.closest && e.target.closest('[data-mesa-passa]');
    if (b) passa(b.dataset.mesaPassa);
  });

  const acoes = {
    fecha: () => folha.close(),
    estante,
    detalhe: (b) => detalhe(b.dataset.id),
    sorteia() {
      const n = quantos();
      sorteio(outros().filter((j) => cabe(j, n) === 0), botaoLevar, 'estante');
    },
    deNovo: () => tela && tela.deNovo && tela.deNovo(),
    leva(b) {
      const j = acha(b.dataset.id);
      if (!j || !sala) return;
      puxa(j, temSala(j) ? codigoNovo() : '', b);
    },
    casa: (b) => sala && puxa(IGOTECA, (casa() || {}).mesa || codigoNovo(), b),
    passaMesmo(b) {
      folha.close();
      try { sala.passa(b.dataset.id); } catch (e) { avisa(esc(e.message), '', 4000); }
    },
    async enviaLink(b) {
      const url = convitePara();
      const { code } = sala.ver();
      if (navigator.share) {
        try {
          await navigator.share({ title: document.title, text: `Bora jogar? Sala ${code}`, url });
          return;
        } catch (e) {
          if (e && e.name === 'AbortError') return;
        }
      }
      try {
        await navigator.clipboard.writeText(url);
        b.textContent = 'Link copiado';
      } catch {
        b.textContent = url;
      }
    },
    desiste() {
      // Não deu para cancelar: a mesa vai mesmo, e a cena continua dizendo a verdade.
      try { sala.cancela(); } catch { cena.querySelector('.botao').textContent = 'Não deu para cancelar'; }
    },
    fica() {
      const g = partida && partida.g;
      if (g) marcaVisto(g.id);
      fechaCena();
      if (g) lembraTroca(g);
    },
    entendi() {
      if (partida) marcaVisto(partida.id);
      fechaCena();
    },
    irTambem() {
      const v = sala && sala.ver();
      const j = v && v.goto && acha(v.goto.game);
      if (!j || !v.eu) return;
      const puxou = v.gente.find((p) => p.id === v.goto.by);
      // Quem trocou e recarregou no meio do caminho ainda precisa abrir a sala nova.
      leva(j, v.goto.code, { cria: fuiEu(v.goto), quem: puxou ? puxou.name : 'a mesa', nome: v.eu.name, gente: [{ name: v.eu.name, eu: true }], ts: v.goto.ts }, 0);
    },
    dispensa() {
      if (lembrete.dataset.id) dispensados.add(lembrete.dataset.id);
      fechaAvisoVolta();
      escondeLembrete();
    },
    painel,
    convite,
  };

  // Voltar pelo botão do navegador traz a página congelada no meio da partida: solta a cena.
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    clearInterval(relogio);
    partida = null;
    viagem = null;
    if (cena && cena.open) { cena.close(); cena.innerHTML = ''; }
    if (sala) guarda.poe('sessionStorage', 'igoteca:volta', null);
    mudou();
  });

  // Saiu para um jogo de celular só (que não tem sala): a volta fica na aba, com um aviso no começo.
  window.addEventListener('load', () => {
    const v = volta();
    mostraAba();
    if (!v || v.avisado) return;
    avisa('Acabou o jogo?', `<a href="${esc(v.url)}">Voltar para a mesa</a>${FECHA}`);
    // no meio da partida, não fica em cima dos botões do jogo
    relogioAviso = setTimeout(() => { fechaAvisoVolta(); escondeLembrete(); }, 7000);
  });

  window.Mesa = { capa, CAPAS_CSS, conecta, desconecta, convite, estante, sorteio, botao, botaoPassa, passa, recebe, chegada, detalhe, vai: acoes.irTambem, jaVi: marcaVisto, CORES, inicial, qrMatriz };

  try { abreChegada(); } catch (e) { console.error(e); fechaCena(); }
})();
