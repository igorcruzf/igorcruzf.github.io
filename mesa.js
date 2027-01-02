/*
 * mesa.js — o que a Igoteca põe dentro de cada jogo.
 *
 *   convite   QR code e link da sala;
 *   estante   a pilha com as caixas dos outros jogos, para levar a mesa inteira de um para o outro;
 *   cena      a mesa, com todo mundo em volta, que aparece em todos os celulares durante a troca;
 *   sorteio   "escolhe um pra gente" (também usado na página da Igoteca).
 *
 *   aba       "Mesa", na borda da tela, igual em todos os jogos e em qualquer momento da partida.
 *   rostos    o avatar de cada pessoa, na aba e na cena, quando a sala sabe (o base.js leva em todas).
 *   caixa     o jogo visto de lado, como na pilha da página da Igoteca: Mesa.caixa(jogo) (ver LADOS).
 *
 * Cada jogo carrega este arquivo no <head> (todos moram no mesmo endereço) e chama:
 *
 *   Mesa.conecta('cifra', room, { convite: url })       ao abrir a sala
 *   Mesa.desconecta()                                   ao fechar
 *   Mesa.recebe('cifra', { cria, entra, erro })         ao carregar: põe a turma que veio junto na sala
 *   Mesa.convite() e Mesa.botao(classe)                 opcionais, para os botões do próprio jogo
 *   Mesa.regras(html)                                   num celular só, sem sala: a aba vira "Regras"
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
  const FONTES = 'https://fonts.googleapis.com/css2?family=Gasoek+One&family=Familjen+Grotesk:wght@400..700&family=Bricolage+Grotesque:opsz,wght@12..96,800&family=Archivo:wght@900&family=Jacques+Francois+Shadow&family=Mountains+of+Christmas:wght@700&family=Baloo+2:wght@800&family=Archivo+Black&family=Big+Shoulders+Stencil+Display:wght@800&family=Bowlby+One&family=Righteous&family=Lilita+One&family=Cinzel:wght@900&family=Grenze+Gotisch:wght@900&family=Caprasimo&family=Unbounded:wght@800&display=swap';

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const semAnimacao = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // O contorno de foco é de quem anda pelo teclado. No toque, o navegador também o mostra quando uma folha fecha depois de
  // alguém digitar (o nome, por exemplo): vira um retângulo branco em volta do avatar. A largura vem daqui, e entra nas
  // folhas, que são shadow DOM.
  const contorno = (px) => document.documentElement.style.setProperty('--contorno', px);
  contorno('0px');
  window.addEventListener('keydown', (e) => {
    const onde = e.composedPath()[0];
    if (e.key === 'Tab' || (/^Arrow/.test(e.key) && !(onde.matches && onde.matches('input, textarea, select')))) contorno('3px');
  }, true);
  window.addEventListener('pointerdown', () => contorno('0px'), true);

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
      case 'kraken':
        return `<div class="capa capa-kraken" aria-hidden="true"><svg viewBox="0 0 160 100"><g fill="#2E8580"><path d="M101.3 46.5Q101.2 53 97.7 59Q94.3 65.1 87.4 68.9Q80.5 72.8 73.2 75.5Q65.9 78.2 58 79.6Q50 80.9 42 79.7Q34 78.4 26.5 75.9Q19 73.3 12.6 69.1Q6.1 64.9 3.5 58.7Q0.8 52.5 0.7 46.2Q0.6 40 0.7 33.8Q0.8 27.5 1.8 20.4Q2.8 13.3 8.5 7.5Q14.3 1.6 24 1.4Q33.8 1.1 41.9 3.1Q50 5.1 57.3 5Q64.7 4.8 73 5.6Q81.4 6.3 87.6 10.7Q93.8 15.2 96.6 21.3Q99.5 27.5 100.4 33.7Q101.4 40 101.3 46.5Z" transform="translate(15 24) scale(1.24 .8)"/></g><path d="M101.3 46.5Q101.2 53 97.7 59Q94.3 65.1 87.4 68.9Q80.5 72.8 73.2 75.5Q65.9 78.2 58 79.6Q50 80.9 42 79.7Q34 78.4 26.5 75.9Q19 73.3 12.6 69.1Q6.1 64.9 3.5 58.7Q0.8 52.5 0.7 46.2Q0.6 40 0.7 33.8Q0.8 27.5 1.8 20.4Q2.8 13.3 8.5 7.5Q14.3 1.6 24 1.4Q33.8 1.1 41.9 3.1Q50 5.1 57.3 5Q64.7 4.8 73 5.6Q81.4 6.3 87.6 10.7Q93.8 15.2 96.6 21.3Q99.5 27.5 100.4 33.7Q101.4 40 101.3 46.5Z" transform="translate(21 28.5) scale(1.12 .69)" fill="#F3D79B"/><g fill="#4A1A5C"><path d="M0.2 117Q2 107.9 3.4 103.2Q4.7 98.5 6.9 93.7Q9.1 88.9 12.8 84.7Q16.4 80.4 21.6 77.8Q26.8 75.1 32.7 75.5Q38.7 75.9 43.1 80Q47.5 84.2 47.3 90Q47.1 95.9 42.2 98.7Q37.4 101.5 33.5 98.2Q29.7 95 30.5 94.7Q31.4 94.5 34.4 95.8Q37.4 97.1 39.4 95.1Q41.4 93.1 40.8 90.5Q40.1 87.9 37.8 86.7Q35.5 85.5 32.8 85.9Q30.1 86.4 27.8 88.3Q25.6 90.2 24 93.1Q22.5 95.9 21.7 99.4Q20.8 102.8 20.4 106.7Q20.1 110.6 20 114.8Z"/><path d="M129.5 114.6Q134.7 98.6 137.3 90.7Q139.8 82.8 141.8 75.2Q143.9 67.5 144.9 60.1Q145.9 52.7 145.1 45.8Q144.3 38.9 141.1 33.3Q137.9 27.6 132.5 25Q127.1 22.3 121.7 24.5Q116.3 26.6 115.9 32.5Q115.6 38.3 121.8 39.4Q128 40.5 128.6 41.1Q129.3 41.7 120.5 41.9Q111.7 42.1 110.3 32.3Q108.9 22.5 117.6 16.8Q126.3 11.2 136.4 14Q146.4 16.8 152.8 24.7Q159.3 32.7 161.9 42.1Q164.5 51.6 164.6 60.9Q164.7 70.3 163.6 79.1Q162.5 88 161 96.4Q159.5 104.9 158 113.1Z"/></g><g fill="#F08FB0"><circle cx="15.7" cy="108.4" r="3.2"/><circle cx="17.1" cy="100.2" r="2.9"/><circle cx="19.6" cy="93.3" r="2.7"/><circle cx="23" cy="88.1" r="2.4"/><circle cx="27.2" cy="84.6" r="2.2"/><circle cx="31.9" cy="82.9" r="2"/><circle cx="36.3" cy="83.1" r="1.8"/><circle cx="39.5" cy="84.5" r="1.6"/><circle cx="42.2" cy="87.4" r="1.5"/><circle cx="43.2" cy="90.3" r="1.3"/><circle cx="43.1" cy="93" r="1.2"/><circle cx="42" cy="95.4" r="1.1"/><circle cx="40.4" cy="97" r="0.9"/><circle cx="38.3" cy="98" r="0.8"/><circle cx="35.9" cy="98.2" r="0.7"/><circle cx="141.8" cy="97.1" r="4.5"/><circle cx="145.2" cy="85.1" r="4.2"/><circle cx="147.9" cy="74.2" r="3.9"/><circle cx="149.7" cy="64.2" r="3.7"/><circle cx="150.5" cy="55.4" r="3.4"/><circle cx="150.2" cy="46.6" r="3.2"/><circle cx="148.6" cy="39.1" r="3"/><circle cx="145.8" cy="32.2" r="2.8"/><circle cx="142" cy="26.9" r="2.6"/><circle cx="137.1" cy="22.7" r="2.4"/><circle cx="132.2" cy="20.4" r="2.2"/><circle cx="127.8" cy="19.5" r="2"/><circle cx="122.4" cy="20.1" r="1.9"/><circle cx="119.1" cy="21.4" r="1.7"/><circle cx="115.5" cy="24.2" r="1.6"/><circle cx="113.1" cy="28" r="1.4"/><circle cx="112.3" cy="32.4" r="1.3"/><circle cx="113.2" cy="36.9" r="1.1"/><circle cx="115.2" cy="40" r="0.9"/></g></svg><span>Kraken</span></div>`;
      case 'enigma-da-mata':
        return `<div class="capa capa-enigma-da-mata" aria-hidden="true"><svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice"><defs><g id="enigma-R"><polygon points="50 0 25 43.3 -25 43.3 -50 0 -25 -43.3 25 -43.3" fill="#4A9CCB" stroke="#0B1C24" stroke-width="7" stroke-linejoin="round"/><g fill="none" stroke="#D9F4FA" stroke-width="6" stroke-linecap="round"><path d="M-30 -16q8 -8 16 0t16 0t16 0"/><path d="M-22 6q8 -8 16 0t16 0t16 0" stroke-opacity=".7"/><path d="M-30 27q8 -8 16 0t16 0t16 0"/></g></g><g id="enigma-S"><polygon points="50 0 25 43.3 -25 43.3 -50 0 -25 -43.3 25 -43.3" fill="#A2ACB8" stroke="#0B1C24" stroke-width="7" stroke-linejoin="round"/><g transform="translate(-17 14) scale(1.15)"><polygon points="-7.3 -38 -5.1 -23.6 -8.4 -12.9 -2 0 22 0 15.8 -11.4 6 -20.9" fill="#56616E"/><polygon points="-7.3 -38 -14.5 -25.1 -15.3 -10.6 -22 0 -2 0 -8.4 -12.9 -5.1 -23.6" fill="#C8D1DA"/><polygon points="-7.3 -38 -14.5 -25.1 -8.2 -27.4 -5.1 -22.8" fill="#FFFFFF"/></g><g transform="translate(16 20) scale(1.3)"><polygon points="-9.8 -38 -6.1 -23.6 -10.4 -12.9 -4.5 0 22 0 13.1 -11.4 8.3 -20.9" fill="#56616E"/><polygon points="-9.8 -38 -16 -25.1 -15.8 -10.6 -22 0 -4.5 0 -10.4 -12.9 -6.1 -23.6" fill="#C8D1DA"/><polygon points="-9.8 -38 -16 -25.1 -10.7 -27.4 -7.6 -22.8" fill="#FFFFFF"/></g></g><g id="enigma-B"><polygon points="50 0 25 43.3 -25 43.3 -50 0 -25 -43.3 25 -43.3" fill="#5C3A2C" stroke="#0B1C24" stroke-width="7" stroke-linejoin="round"/><g transform="translate(-18 -12) scale(1.25)"><g transform="scale(1 .72)"><circle cx="2" cy="4" r="13" fill="#1C0F0A" fill-opacity=".5"/><path d="M0 0L13 -2.9A13 13 0 1 0 13 2.9Z" fill="#7FA03C"/><path d="M0 0L9.4 -2.3A9.6 9.6 0 1 0 9.4 2.3Z" fill="#B4D168"/></g></g><g transform="translate(18 16) scale(1.35)"><g transform="scale(1 .72)"><circle cx="2" cy="4" r="13" fill="#1C0F0A" fill-opacity=".5"/><path d="M0 0L13 -2.9A13 13 0 1 0 13 2.9Z" fill="#7FA03C"/><path d="M0 0L9.4 -2.3A9.6 9.6 0 1 0 9.4 2.3Z" fill="#B4D168"/></g></g><g transform="translate(18 10) scale(1.5)"><path d="M0 3Q-4 -4 0 -11Q4 -4 0 3Z" transform="rotate(-60)" fill="#FFF3D6"/><path d="M0 3Q-4 -4 0 -11Q4 -4 0 3Z" transform="rotate(-30)" fill="#F0DDB8"/><path d="M0 3Q-4 -4 0 -11Q4 -4 0 3Z" transform="rotate(0)" fill="#FFF3D6"/><path d="M0 3Q-4 -4 0 -11Q4 -4 0 3Z" transform="rotate(30)" fill="#F0DDB8"/><path d="M0 3Q-4 -4 0 -11Q4 -4 0 3Z" transform="rotate(60)" fill="#FFF3D6"/><circle cy="1" r="2.2" fill="#FFD36B"/></g><g transform="translate(-20 26) scale(1.1)"><path d="M-5 8Q-6 -6 -11 -14M0 8V-20M5 8Q6 -4 11 -11" stroke="#C9D27A" stroke-width="2.4" stroke-linecap="round" fill="none"/><rect x="-2.6" y="-22" width="5.2" height="11" rx="2.6" fill="#E8AE78"/></g></g><g id="enigma-T"><polygon points="50 0 25 43.3 -25 43.3 -50 0 -25 -43.3 25 -43.3" fill="#E3C38F" stroke="#0B1C24" stroke-width="7" stroke-linejoin="round"/><g transform="translate(-12 4) scale(1.35)"><ellipse cx="6" cy="17" rx="15" ry="4.5" fill="#4E2C10" fill-opacity=".45"/><path d="M0 17V-18M0 5H-10V-6M0 0H10V-12" stroke="#1F6448" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M-1.4 16V-18M-1 4H-11V-6M9 -1V-12" stroke="#74C984" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cy="-22" r="3.4" fill="#FF5A6E"/><circle cx="-11" cy="-11" r="2.6" fill="#FF5A6E"/></g><g transform="translate(26 18) scale(0.85)"><ellipse cx="6" cy="17" rx="15" ry="4.5" fill="#4E2C10" fill-opacity=".45"/><path d="M0 17V-18M0 5H-10V-6M0 0H10V-12" stroke="#1F6448" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M-1.4 16V-18M-1 4H-11V-6M9 -1V-12" stroke="#74C984" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cy="-22" r="3.4" fill="#FF5A6E"/><circle cx="-11" cy="-11" r="2.6" fill="#FF5A6E"/></g></g><g id="enigma-M"><path d="M47 0L23.5 40.7H-23.5L-47 0L-23.5 -40.7H23.5Z" fill="#2F8C5C" stroke="#06151C" stroke-width="5" stroke-linejoin="round"/><g fill="#155C40"><circle cx="-18" cy="-12" r="17"/><circle cx="17" cy="-16" r="15"/><circle cx="3" cy="17" r="18"/><circle cx="-27" cy="18" r="11"/><circle cx="28" cy="13" r="12"/></g><g fill="#47B06F"><circle cx="-21" cy="-16" r="12"/><circle cx="14" cy="-20" r="10"/><circle cx="0" cy="12" r="13"/><circle cx="-29" cy="15" r="7"/><circle cx="26" cy="9" r="8"/></g></g><linearGradient id="enigma-n"><stop stop-color="#071A24" stop-opacity=".93"/><stop offset=".55" stop-color="#071A24" stop-opacity=".72"/><stop offset="1" stop-color="#071A24" stop-opacity=".12"/></linearGradient></defs><use href="#enigma-R" transform="translate(3 6) scale(.345)"/><use href="#enigma-M" transform="translate(28.5 20.7) scale(.345)"/><use href="#enigma-T" transform="translate(54 6) scale(.345)"/><use href="#enigma-S" transform="translate(79.5 20.7) scale(.345)"/><use href="#enigma-B" transform="translate(105 6) scale(.345)"/><use href="#enigma-R" transform="translate(130.5 20.7) scale(.345)"/><use href="#enigma-M" transform="translate(156 6) scale(.345)"/><use href="#enigma-S" transform="translate(3 35.4) scale(.345)"/><use href="#enigma-B" transform="translate(28.5 50.2) scale(.345)"/><use href="#enigma-R" transform="translate(54 35.4) scale(.345)"/><use href="#enigma-M" transform="translate(79.5 50.2) scale(.345)"/><use href="#enigma-T" transform="translate(105 35.4) scale(.345)"/><use href="#enigma-S" transform="translate(130.5 50.2) scale(.345)"/><use href="#enigma-B" transform="translate(156 35.4) scale(.345)"/><use href="#enigma-T" transform="translate(3 64.9) scale(.345)"/><use href="#enigma-R" transform="translate(28.5 79.6) scale(.345)"/><use href="#enigma-M" transform="translate(54 64.9) scale(.345)"/><use href="#enigma-S" transform="translate(79.5 79.6) scale(.345)"/><use href="#enigma-B" transform="translate(105 64.9) scale(.345)"/><use href="#enigma-M" transform="translate(130.5 79.6) scale(.345)"/><use href="#enigma-R" transform="translate(156 64.9) scale(.345)"/><use href="#enigma-B" transform="translate(3 94.3) scale(.345)"/><use href="#enigma-M" transform="translate(28.5 109.1) scale(.345)"/><use href="#enigma-S" transform="translate(54 94.3) scale(.345)"/><use href="#enigma-R" transform="translate(79.5 109.1) scale(.345)"/><use href="#enigma-T" transform="translate(105 94.3) scale(.345)"/><use href="#enigma-B" transform="translate(130.5 109.1) scale(.345)"/><use href="#enigma-S" transform="translate(156 94.3) scale(.345)"/><path d="M-40 -40H200V140H-40Z" fill="url(#enigma-n)"/></svg><span><b>Enigma</b><i>da mata</i></span><svg viewBox="-58 -66 116 158"><g><path d="M-20 14C-22 26 -14 34 0 34C16 34 24 26 22 14Z" fill="#8C4A2C"/><g class="vento"><path d="M-44 24Q0 40 44 20Q50 29 30.8 33.9Q0 51.2 -34.3 35.2Q-49 29 -44 24Z" fill="#EAF6FF" fill-opacity="0.96"/><path d="M-33 43Q0 57 33 39Q39 48 23.1 51.7Q0 66.8 -25.7 52.8Q-38 48 -33 43Z" fill="#EAF6FF" fill-opacity="0.86"/><path d="M-22 61Q0 72 22 57Q28 66 15.4 67.8Q0 79.7 -17.2 68.7Q-27 66 -22 61Z" fill="#EAF6FF" fill-opacity="0.76"/><path d="M-12 76Q0 85 12 72Q18 81 8.4 81.6Q0 91.3 -9.4 82.3Q-17 81 -12 76Z" fill="#EAF6FF" fill-opacity="0.66"/><g transform="translate(-48 22) rotate(20)"><path d="M-7 0Q0 -5 7 0Q0 5 -7 0Z" fill="#79CF86"/></g><g transform="translate(49 40) rotate(-30)"><path d="M-7 0Q0 -5 7 0Q0 5 -7 0Z" fill="#FFD23C"/></g><g transform="translate(-30 66) rotate(50)"><path d="M-7 0Q0 -5 7 0Q0 5 -7 0Z" fill="#EE4B34"/></g><g transform="translate(34 72) rotate(10)"><path d="M-7 0Q0 -5 7 0Q0 5 -7 0Z" fill="#79CF86"/></g></g><path d="M-27 -4C-32 -6 -34 4 -27 8ZM27 -4C32 -6 34 4 27 8Z" fill="#7A3F25"/><path d="M-27 -8C-28 14 -16 24 0 24C16 24 28 14 27 -8C22 -26 -22 -26 -27 -8Z" fill="#8C4A2C"/><path d="M-27 -8C-28 14 -16 24 0 24C-10 18 -17 6 -16 -20Q-24 -16 -27 -8Z" fill="#A45C39"/><path d="M-15 -7Q-9 -11 -4 -7M6 -7Q12 -12 18 -8" stroke="#2A130B" stroke-width="2.8" stroke-linecap="round" fill="none"/><ellipse cx="-9" cy="1" rx="3.1" ry="3.9" fill="#1C0D08"/><ellipse cx="12" cy="1" rx="3.1" ry="3.9" fill="#1C0D08"/><circle cx="-8" cy="-.4" r="1.1" fill="#fff"/><circle cx="13" cy="-.4" r="1.1" fill="#fff"/><path d="M-7 12Q3 18 14 9" stroke="#2A130B" stroke-width="2.8" stroke-linecap="round" fill="none"/><g transform="translate(0 -28)"><path d="M-30 14C-30 -16 -12 -34 14 -34C36 -34 46 -20 42 -8C39 0 30 -3 28 -10C24 -2 30 4 30 14Q0 2 -30 14Z" fill="#E2382C"/><path d="M-26 10C-25 -14 -10 -29 10 -31C-2 -22 -10 -10 -11 7Q-20 8 -26 10Z" fill="#FF6A58"/><path d="M-32 19Q0 7 32 19Q34 10 29 8Q0 -3 -29 8Q-34 10 -32 19Z" fill="#FF8370"/></g></g></svg></div>`;
      case 'reptiliano-secreto':
        return `<div class="capa capa-reptiliano-secreto" aria-hidden="true"><svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="rep-f" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#150D3B"/><stop offset="1" stop-color="#451B63"/></linearGradient>FALTA zc</defs><path fill="url(#rep-f)" d="M0 0h160v100H0z"/><path d="M32 66h0M23 64h0M116 54h0M42 72h0M21 49h0M112 46h0M45 73h0M46 57h0M103 29h0M86 70h0M138 36h0M140 15h0M108 26h0M8 68h0M33 41h0M79 6h0M133 55h0M31 5h0M78 24h0M105 23h0M89 75h0M91 12h0M83 25h0M86 62h0M92 48h0M85 51h0M79 14h0M149 47h0M103 43h0M105 77h0M147 2h0M117 7h0M107 50h0M156 57h0" stroke="#E9E2FF" stroke-opacity=".75" stroke-linecap="round"/><g transform="translate(29 137) scale(0.86)"><path d="M-17 -20C-20 -40 -16 -52 0 -52C16 -52 20 -40 17 -20Q0 -14 -17 -20Z" fill="#3B82F6"/><path d="M4 -52C17 -51 20 -40 17 -20Q12 -18 6 -17C12 -30 12 -42 4 -52Z" fill="#3364c3"/><path d="M-13 -46C-15 -40 -15 -34 -14 -28" stroke="#80aef9" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".8"/><rect x="-10" y="-41" width="20" height="13" rx="3.5" fill="#F6EBD3"/><circle cx="-5" cy="-34.5" r="2.3" fill="#FF6A4D"/><path d="M0 -37h7M0 -32.5h5" stroke="#9A86A8" stroke-width="1.8" stroke-linecap="round"/><path d="M-17.5 -23Q0 -17 17.5 -23" stroke="#F6EBD3" stroke-width="3.6" fill="none"/><ellipse cy="-52" rx="14.5" ry="5" fill="#FFF8EA"/><ellipse cy="-53" rx="11" ry="3.2" fill="#2b4993"/><g transform="translate(0 -72) scale(.215)"><g><circle cx="0" cy="-150" r="36" fill="#211732"/><path d="M-30 -160A34 34 0 0 1 10 -180" stroke="#615a6c" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M-94 -10C-104 -100 -60 -138 0 -138C60 -138 104 -100 94 -10Z" fill="#211732"/><rect x="-26" y="-130" width="52" height="13" rx="6" fill="#FF6A4D"/><path d="M-84 -14C-104 -22 -108 14 -90 26C-82 30 -78 24 -78 16Z" fill="#ceac96"/><path d="M84 -14C104 -22 108 14 90 26C82 30 78 24 78 16Z" fill="#ceac96"/><path d="M0 -112C60 -112 90 -80 88 -26C87 10 84 38 68 66C54 92 28 104 0 104C-28 104 -54 92 -68 66C-84 38 -87 10 -88 -26C-90 -80 -60 -112 0 -112Z" fill="#FBD3B0"/><path d="M0 104C28 104 54 92 68 66C84 38 87 10 88 -26C88 -56 80 -78 68 -92C74 -36 72 54 0 104Z" fill="#ceac96" fill-opacity=".7"/><ellipse cx="-48" cy="28" rx="13" ry="8" fill="#FF6B6B" opacity=".4"/><ellipse cx="60" cy="28" rx="13" ry="8" fill="#FF6B6B" opacity=".4"/><path d="M3 12Q-4 26 9 28" stroke="#9d817a" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M-20 3C-9 -9 9 -11 21 -5C12 9 -7 11 -20 3Z" transform="translate(-27 0) scale(-1 1)" fill="#fff"/><circle cx="-27" cy="-.5" r="9" fill="#2B1F42"/><circle cx="-27" cy="-.5" r="4" fill="#150F33"/><circle cx="-31" cy="-5" r="3" fill="#fff"/><path d="M-20 3C-9 -9 9 -11 22 -6" transform="translate(-27 0) scale(-1 1)" fill="none" stroke="#150F33" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M-20 3C-9 -9 9 -11 21 -5C12 9 -7 11 -20 3Z" transform="translate(39 0) scale(1 1)" fill="#fff"/><circle cx="39" cy="-.5" r="9" fill="#2B1F42"/><circle cx="39" cy="-.5" r="4" fill="#150F33"/><circle cx="36" cy="-5" r="3" fill="#fff"/><path d="M-20 3C-9 -9 9 -11 22 -6" transform="translate(39 0) scale(1 1)" fill="none" stroke="#150F33" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M-41 -27Q-27 -37 -13 -27" stroke="#221832" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M25 -27Q39 -37 53 -27" stroke="#221832" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M-18 44Q6 68 30 44" stroke="#150F33" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M-90 -14C-96 -96 -54 -132 0 -132C54 -132 96 -96 90 -14C82 -46 74 -62 60 -76C30 -64 -26 -62 -58 -78C-74 -62 -84 -44 -90 -14Z" fill="#241A33"/><path d="M-66 -92C-44 -116 0 -124 40 -112" stroke="#615a6c" stroke-width="8" fill="none" stroke-linecap="round"/></g></g></g><g transform="translate(133 137) scale(0.86)"><path d="M-17 -20C-20 -40 -16 -52 0 -52C16 -52 20 -40 17 -20Q0 -14 -17 -20Z" fill="#FF8B3D"/><path d="M4 -52C17 -51 20 -40 17 -20Q12 -18 6 -17C12 -30 12 -42 4 -52Z" fill="#c46b3a"/><path d="M-13 -46C-15 -40 -15 -34 -14 -28" stroke="#ffb481" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".8"/><rect x="-10" y="-41" width="20" height="13" rx="3.5" fill="#F6EBD3"/><circle cx="-5" cy="-34.5" r="2.3" fill="#FF6A4D"/><path d="M0 -37h7M0 -32.5h5" stroke="#9A86A8" stroke-width="1.8" stroke-linecap="round"/><path d="M-17.5 -23Q0 -17 17.5 -23" stroke="#F6EBD3" stroke-width="3.6" fill="none"/><ellipse cy="-52" rx="14.5" ry="5" fill="#FFF8EA"/><ellipse cy="-53" rx="11" ry="3.2" fill="#8d4e37"/><g transform="translate(0 -72) scale(.215)"><g><path d="M-92 -8C-102 -98 -58 -134 0 -134C58 -134 102 -98 92 -8Z" fill="#b18b42"/><path d="M-84 -14C-104 -22 -108 14 -90 26C-82 30 -78 24 -78 16Z" fill="#c5937a"/><path d="M84 -14C104 -22 108 14 90 26C82 30 78 24 78 16Z" fill="#c5937a"/><path d="M0 -112C60 -112 90 -80 88 -26C87 10 84 38 68 66C54 92 28 104 0 104C-28 104 -54 92 -68 66C-84 38 -87 10 -88 -26C-90 -80 -60 -112 0 -112Z" fill="#F0B48C"/><path d="M0 104C28 104 54 92 68 66C84 38 87 10 88 -26C88 -56 80 -78 68 -92C74 -36 72 54 0 104Z" fill="#c5937a" fill-opacity=".7"/><ellipse cx="-48" cy="28" rx="13" ry="8" fill="#FF6B6B" opacity=".4"/><ellipse cx="60" cy="28" rx="13" ry="8" fill="#FF6B6B" opacity=".4"/><path d="M3 12Q-4 26 9 28" stroke="#976f65" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="-27" cy="0" rx="12" ry="15" fill="#150F33"/><ellipse cx="-27" cy="1.5" rx="9" ry="11" fill="#3E9B57"/><ellipse cx="-27" cy="1" rx="5" ry="7" fill="#150F33"/><circle cx="-31" cy="-6" r="4" fill="#fff"/><ellipse cx="39" cy="0" rx="12" ry="15" fill="#150F33"/><ellipse cx="39" cy="1.5" rx="9" ry="11" fill="#3E9B57"/><ellipse cx="39" cy="1" rx="5" ry="7" fill="#150F33"/><circle cx="35" cy="-6" r="4" fill="#fff"/><path d="M-41 -27Q-27 -37 -13 -27" stroke="#c39944" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M25 -27Q39 -37 53 -27" stroke="#c39944" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M-18 44Q6 68 30 44" stroke="#150F33" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M-90 -28C-96 -78 -84 -112 -62 -124C-52 -160 20 -178 82 -146C72 -144 70 -138 74 -132C98 -112 98 -68 90 -28C82 -56 72 -72 56 -84C10 -72 -36 -78 -58 -92C-76 -76 -84 -54 -90 -28Z" fill="#F2C04A"/><path d="M-44 -122C-20 -142 24 -148 56 -138" stroke="#f6d27d" stroke-width="9" fill="none" stroke-linecap="round"/></g></g></g><g transform="translate(81 154) scale(1.12)"><path d="M-17 -20C-20 -40 -16 -52 0 -52C16 -52 20 -40 17 -20Q0 -14 -17 -20Z" fill="#8BD448"/><path d="M4 -52C17 -51 20 -40 17 -20Q12 -18 6 -17C12 -30 12 -42 4 -52Z" fill="#6ea142"/><path d="M-13 -46C-15 -40 -15 -34 -14 -28" stroke="#b4e388" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".8"/><rect x="-10" y="-41" width="20" height="13" rx="3.5" fill="#F6EBD3"/><circle cx="-5" cy="-34.5" r="2.3" fill="#FF6A4D"/><path d="M0 -37h7M0 -32.5h5" stroke="#9A86A8" stroke-width="1.8" stroke-linecap="round"/><path d="M-17.5 -23Q0 -17 17.5 -23" stroke="#F6EBD3" stroke-width="3.6" fill="none"/><ellipse cy="-52" rx="14.5" ry="5" fill="#FFF8EA"/><ellipse cy="-53" rx="11" ry="3.2" fill="#53723c"/><g transform="translate(0 -72) scale(.215)"><g><circle cx="-70" cy="-84" r="40" fill="#211732"/><circle cx="0" cy="-118" r="52" fill="#211732"/><circle cx="70" cy="-84" r="40" fill="#211732"/><circle cx="-92" cy="-36" r="32" fill="#211732"/><circle cx="92" cy="-36" r="32" fill="#211732"/><circle cx="-38" cy="-112" r="44" fill="#211732"/><circle cx="38" cy="-112" r="44" fill="#211732"/><path d="M-84 -14C-104 -22 -108 14 -90 26C-82 30 -78 24 -78 16Z" fill="#926044"/><path d="M84 -14C104 -22 108 14 90 26C82 30 78 24 78 16Z" fill="#926044"/><path d="M0 -112C60 -112 90 -80 88 -26C87 10 84 38 68 66C54 92 28 104 0 104C-28 104 -54 92 -68 66C-84 38 -87 10 -88 -26C-90 -80 -60 -112 0 -112Z" fill="#B07449"/><path d="M0 104C28 104 54 92 68 66C84 38 87 10 88 -26C88 -56 80 -78 68 -92C74 -36 72 54 0 104Z" fill="#926044" fill-opacity=".7"/><ellipse cx="-48" cy="28" rx="13" ry="8" fill="#FF6B6B" opacity=".4"/><ellipse cx="60" cy="28" rx="13" ry="8" fill="#FF6B6B" opacity=".4"/><path d="M3 12Q-4 26 9 28" stroke="#714a3f" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="-27" cy="0" rx="12" ry="15" fill="#150F33"/><ellipse cx="-27" cy="1.5" rx="9" ry="11" fill="#2B1F42"/><ellipse cx="-27" cy="1" rx="5" ry="7" fill="#150F33"/><circle cx="-31" cy="-6" r="4" fill="#fff"/><ellipse cx="39" cy="0" rx="12" ry="15" fill="#150F33"/><ellipse cx="39" cy="1.5" rx="9" ry="11" fill="#2B1F42"/><ellipse cx="39" cy="1" rx="5" ry="7" fill="#150F33"/><circle cx="35" cy="-6" r="4" fill="#fff"/><path d="M-41 -27Q-27 -37 -13 -27" stroke="#221832" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M25 -27Q39 -37 53 -27" stroke="#221832" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M-18 44Q6 68 30 44" stroke="#150F33" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="-62" cy="-92" r="26" fill="#241A33"/><circle cx="-24" cy="-104" r="28" fill="#241A33"/><circle cx="18" cy="-104" r="28" fill="#241A33"/><circle cx="58" cy="-92" r="26" fill="#241A33"/></g></g><g transform="translate(0 -72) scale(.219)"><g><circle cx="-70" cy="-84" r="40" fill="#211732"/><circle cx="0" cy="-118" r="52" fill="#211732"/><circle cx="70" cy="-84" r="40" fill="#211732"/><circle cx="-92" cy="-36" r="32" fill="#211732"/><circle cx="92" cy="-36" r="32" fill="#211732"/><circle cx="-38" cy="-112" r="44" fill="#211732"/><circle cx="38" cy="-112" r="44" fill="#211732"/><path d="M-84 -14C-104 -22 -108 14 -90 26C-82 30 -78 24 -78 16Z" fill="#926044"/><path d="M84 -14C104 -22 108 14 90 26C82 30 78 24 78 16Z" fill="#926044"/><path d="M0 -112C60 -112 90 -80 88 -26C87 10 84 38 68 66C54 92 28 104 0 104C-28 104 -54 92 -68 66C-84 38 -87 10 -88 -26C-90 -80 -60 -112 0 -112Z" fill="#B07449"/><path d="M0 104C28 104 54 92 68 66C84 38 87 10 88 -26C88 -56 80 -78 68 -92C74 -36 72 54 0 104Z" fill="#926044" fill-opacity=".7"/><ellipse cx="-54" cy="28" rx="13" ry="8" fill="#FF6B6B" opacity=".4"/><ellipse cx="54" cy="28" rx="13" ry="8" fill="#FF6B6B" opacity=".4"/><ellipse cx="-33" cy="0" rx="12" ry="15" fill="#150F33"/><ellipse cx="-33" cy="1.5" rx="9" ry="11" fill="#2B1F42"/><ellipse cx="-33" cy="1" rx="5" ry="7" fill="#150F33"/><circle cx="-37" cy="-6" r="4" fill="#fff"/><ellipse cx="33" cy="0" rx="12" ry="15" fill="#150F33"/><ellipse cx="33" cy="1.5" rx="9" ry="11" fill="#2B1F42"/><ellipse cx="33" cy="1" rx="5" ry="7" fill="#150F33"/><circle cx="29" cy="-6" r="4" fill="#fff"/><path d="M-47 -27Q-33 -37 -19 -27" stroke="#221832" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M19 -27Q33 -37 47 -27" stroke="#221832" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="-62" cy="-92" r="26" fill="#241A33"/><circle cx="-24" cy="-104" r="28" fill="#241A33"/><circle cx="18" cy="-104" r="28" fill="#241A33"/><circle cx="58" cy="-92" r="26" fill="#241A33"/></g><path d="M0 -116C-5 -112 -22 -103 -30 -92C-38 -81 -46 -65 -50 -52C-54 -39 -55 -26 -53 -12C-51 2 -47 18 -38 34C-29 50 -6 76 0 84L0 84C6 76 29 50 38 34C47 18 51 2 53 -12C55 -26 54 -39 50 -52C46 -65 38 -81 30 -92C22 -103 5 -112 0 -116Z" fill="#1B1030"/><clipPath id="rep-z"><path d="M0 -116C-5 -112 -22 -103 -30 -92C-38 -81 -46 -65 -50 -52C-54 -39 -55 -26 -53 -12C-51 2 -47 18 -38 34C-29 50 -6 76 0 84L0 84C6 76 29 50 38 34C47 18 51 2 53 -12C55 -26 54 -39 50 -52C46 -65 38 -81 30 -92C22 -103 5 -112 0 -116Z"/></clipPath><g clip-path="url(#rep-z)"><path d="M0 -112C40 -112 52 -70 50 -34C48 0 44 30 30 52C18 72 -18 72 -30 52C-44 30 -48 0 -50 -34C-52 -70 -40 -112 0 -112Z" fill="#3FB56B"/><path d="M0 -112C40 -112 52 -70 50 -34C48 0 44 30 30 52C22 66 8 68 0 68C30 30 34 -60 0 -112Z" fill="#1F7D52" opacity=".6"/><path d="M-45 -104Q-39 -95 -33 -104M-32 -104Q-26 -95 -20 -104M-19 -104Q-13 -95 -7 -104M-6 -104Q0 -95 6 -104M7 -104Q13 -95 19 -104M20 -104Q26 -95 32 -104M33 -104Q39 -95 45 -104M-39 -95Q-33 -86 -27 -95M-26 -95Q-20 -86 -14 -95M-13 -95Q-7 -86 -.5 -95M.5 -95Q7 -86 13 -95M14 -95Q20 -86 26 -95M27 -95Q33 -86 39 -95M40 -95Q46 -86 52 -95M-45 -85Q-39 -76 -33 -85M-32 -85Q-26 -76 -20 -85M-19 -85Q-13 -76 -7 -85M-6 -85Q0 -76 6 -85M7 -85Q13 -76 19 -85M20 -85Q26 -76 32 -85M33 -85Q39 -76 45 -85M-39 -76Q-33 -67 -27 -76M-26 -76Q-20 -67 -14 -76M-13 -76Q-7 -67 -.5 -76M.5 -76Q7 -67 13 -76M14 -76Q20 -67 26 -76M27 -76Q33 -67 39 -76M40 -76Q46 -67 52 -76M-45 -66Q-39 -57 -33 -66M-32 -66Q-26 -57 -20 -66M-19 -66Q-13 -57 -7 -66M-6 -66Q0 -57 6 -66M7 -66Q13 -57 19 -66M20 -66Q26 -57 32 -66M33 -66Q39 -57 45 -66M-39 -57Q-33 -48 -27 -57M-26 -57Q-20 -48 -14 -57M-13 -57Q-7 -48 -.5 -57M.5 -57Q7 -48 13 -57M14 -57Q20 -48 26 -57M27 -57Q33 -48 39 -57M40 -57Q46 -48 52 -57" fill="none" stroke="#1F7D52" stroke-width="2"/><path d="M-8 -112L0 -52L8 -112Z" fill="#8EE07A" opacity=".8"/><path d="M-46 -52Q-26 -66 -6 -42M46 -52Q26 -66 6 -42" fill="none" stroke="#1F7D52" stroke-width="9" stroke-linecap="round"/><ellipse cx="-24" cy="-30" rx="19" ry="17" fill="#FFE14A"/><ellipse cx="24" cy="-30" rx="19" ry="17" fill="#FFE14A"/><path d="M-24 -46C-19 -38 -19 -22 -24 -14C-30 -22 -30 -38 -24 -46ZM24 -46C30 -38 30 -22 24 -14C19 -22 19 -38 24 -46Z" fill="#1B1030"/><circle cx="-30" cy="-37" r="4" fill="#fff"/><circle cx="18" cy="-37" r="4" fill="#fff"/><path d="M-44 -40Q-24 -56 -5 -34M44 -40Q24 -56 5 -34" fill="none" stroke="#3FB56B" stroke-width="7" stroke-linecap="round"/><path d="M-34 14C-30 2 30 2 34 14C34 36 16 46 0 46C-16 46 -34 36 -34 14Z" fill="#8EE07A" opacity=".6"/><ellipse cx="-9" cy="10" rx="3" ry="5" fill="#1B1030"/><ellipse cx="9" cy="10" rx="3" ry="5" fill="#1B1030"/><path d="M-30 26Q0 42 30 26" fill="none" stroke="#1B1030" stroke-width="4" stroke-linecap="round"/><path d="M-15 32l4 8 4-6M15 32l-4 8-4-6" fill="#fff"/></g><path d="M0 36C-3 52 4 58 0 70M0 69Q-4 78 -11 79M0 69Q4 78 11 79" fill="none" stroke="#FF5D6E" stroke-width="6" stroke-linecap="round"/><path d="M0 -116C-5 -112 -22 -103 -30 -92C-38 -81 -46 -65 -50 -52C-54 -39 -55 -26 -53 -12C-51 2 -47 18 -38 34C-29 50 -6 76 0 84M0 84" fill="none" stroke="#8d5d44" stroke-width="5"/><path d="M0 -116C5 -112 22 -103 30 -92C38 -81 46 -65 50 -52C54 -39 55 -26 53 -12C51 2 47 18 38 34C29 50 6 76 0 84" fill="none" stroke="#8d5d44" stroke-width="5"/><g fill="#F7D27A"><path d="M0 -116C-5 -112 -22 -103 -30 -92C-38 -81 -46 -65 -50 -52C-54 -39 -55 -26 -53 -12C-51 2 -47 18 -38 34C-29 50 -6 76 0 84C6 76 29 50 38 34C47 18 51 2 53 -12C55 -26 54 -39 50 -52C46 -65 38 -81 30 -92C22 -103 5 -112 0 -116Z" fill="none" stroke="#F7D27A" stroke-width="8" stroke-dasharray="5 4.6"/></g><path d="M0 86V116" stroke="#F7D27A" stroke-width="5" stroke-dasharray="4 3"/><path d="M-9 78H9L7 94H-7Z" fill="#F7D27A" stroke="#1B1030" stroke-width="2" stroke-linejoin="round"/><path d="M-5 94H5L8 122Q0 130 -8 122Z" fill="#F7D27A" stroke="#1B1030" stroke-width="2" stroke-linejoin="round"/><ellipse cx="0" cy="117" rx="3" ry="4" fill="#1B1030"/></g></g></svg><span>Reptiliano<i>Secreto</i></span></div>`;
      case 'igoteca':
        return `<div class="capa capa-igoteca" aria-hidden="true"><span>igoteca</span><u><b></b><b></b><b></b><b></b></u></div>`;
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
  font-family: 'Bricolage Grotesque', system-ui, sans-serif;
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
  font-family: 'Archivo', system-ui, sans-serif;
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
  font-family: 'Jacques Francois Shadow', Georgia, serif;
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
  font-family: 'Mountains of Christmas', Georgia, serif;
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
.tm-titulo { font-family: 'Baloo 2', Georgia, serif; font-weight: 800; font-size: 13.12cqi; color: #3B82F6; letter-spacing: -0.02em; }
.tm-titulo b { color: #EF3B2D; font-weight: 800; }
.tm-tubo { position: relative; width: 5.62cqi; height: 28.75cqi; border: 0.94cqi solid #2A1B18; border-radius: 3.12cqi 3.12cqi 4.38cqi 4.38cqi; background: #fff; overflow: hidden; }
.tm-tubo i { position: absolute; left: 0.94cqi; right: 0.94cqi; bottom: 0.94cqi; height: 62%; border-radius: 1.88cqi; background: #E8322A; }

.capa-igoteca { background: #D9262B; place-items: end center; color: #fff; font-family: 'Gasoek One', 'Familjen Grotesk', system-ui, sans-serif; }
.capa-igoteca span { grid-area: 1 / 1; align-self: start; margin-top: 7cqi; font-size: 19cqi; line-height: .9; letter-spacing: -.01em; }
.capa-igoteca u { grid-area: 1 / 1; width: 78cqi; text-decoration: none; }
.capa-igoteca b { display: block; height: 7.6cqi; margin: 0 3cqi 0 0; background: #37206F; box-shadow: inset 0 -1.3cqi 0 #1A1030; }
.capa-igoteca b:nth-child(2) { margin: 0 0 0 4cqi; background: #FFD23F; box-shadow: inset 0 -1.3cqi 0 #DDA915; }
.capa-igoteca b:nth-child(3) { margin: 0 2cqi 0 1cqi; background: #0E6268; box-shadow: inset 0 -1.3cqi 0 #083B42; }
.capa-igoteca b:nth-child(4) { margin: 0 0 0 2cqi; background: #EAF3FF; box-shadow: inset 0 -1.3cqi 0 #B9CDE8; }

.capa-cifra {
  background: #141821;
  background-image: linear-gradient(rgba(255, 255, 255, 0.04) 0.31cqi, transparent 0.31cqi), linear-gradient(90deg, rgba(255, 255, 255, 0.04) 0.31cqi, transparent 0.31cqi);
  background-size: 5.62cqi 5.62cqi;
  grid-auto-flow: column;
  grid-auto-columns: max-content;
  place-content: center;
  gap: 3.12cqi;
  font-family: 'Big Shoulders Stencil Display', Georgia, serif;
}
.capa-cifra span { width: 18.12cqi; height: 23.12cqi; display: grid; place-items: center; border-radius: 3.12cqi; font-size: 16.25cqi; font-weight: 800; background: #F4EFE4; color: #1B1F27; }
.capa-cifra span:first-child { background: #F04848; color: #fff; transform: rotate(-5deg); }
.capa-cifra span:last-child { background: #FFC83D; transform: rotate(4deg); }

.capa-duvido {
  background: #FFD23F radial-gradient(rgba(0, 0, 0, 0.08) 0.44cqi, transparent 0.47cqi) 0 0 / 5cqi 5cqi;
  font-family: 'Archivo Black', Georgia, serif;
}
.capa-duvido span { font-size: 16.88cqi; color: #141414; transform: rotate(-4deg); text-shadow: 1.25cqi 1.25cqi 0 #E63946; }
.capa-duvido b { position: absolute; right: 9%; top: 12%; width: 16.25cqi; height: 16.25cqi; display: grid; place-items: center; border-radius: 50%; background: #E63946; color: #fff; font-size: 7.5cqi; border: 0.94cqi solid #141414; transform: rotate(10deg); }

.capa-impostor {
  background: radial-gradient(ellipse 80% 70% at 50% 0%, #4A2E8A, #1A1030 70%);
  font-family: 'Bowlby One', Georgia, serif;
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
.em-nome { font-family: 'Lilita One', Georgia, serif; font-size: 12.5cqi; line-height: .92; color: #FFFFFF; text-align: center; text-shadow: 0 0.7cqi 0 #2F6E2A; }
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
.capa-oraculo span { font-family: 'Cinzel', Georgia, serif; font-weight: 900; font-size: 11cqi; line-height: 1; letter-spacing: .04em; color: #E8C468; text-shadow: 0 .6cqi 0 rgba(0, 0, 0, .35); }
.capa-kraken { background: #0B4F55 radial-gradient(ellipse 70% 60% at 50% 105%, #083B42, transparent); }
.capa-kraken svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.capa-kraken span { position: relative; font-family: 'Grenze Gotisch', Georgia, serif; font-weight: 900; font-size: 21cqi; line-height: 1; color: #1C1712; transform: translate(-1.5cqi, 0.5cqi); }
.capa-enigma-da-mata { background: #071A24; }
.capa-enigma-da-mata > svg:first-child { position: absolute; inset: 0; width: 100%; height: 100%; }
.capa-enigma-da-mata > svg:last-child { position: absolute; z-index: 2; right: 4cqi; top: 50%; width: 27cqi; height: auto; transform: translateY(-52%); }
.capa-enigma-da-mata span { position: relative; z-index: 1; justify-self: start; margin-left: 6.5cqi; font-family: 'Caprasimo', 'Cooper Black', Georgia, serif; font-weight: 400; line-height: .92; }
.capa-enigma-da-mata b { display: block; font-weight: 400; font-size: 16.5cqi; color: #F6EBCF; }
.capa-enigma-da-mata i { display: block; font-style: normal; font-size: 12.6cqi; color: #FFD36B; }
.capa-reptiliano-secreto { background: #26123F; }
.capa-reptiliano-secreto svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.capa-reptiliano-secreto span { position: relative; align-self: start; margin-top: 3cqi; font-family: 'Unbounded', system-ui, sans-serif; font-weight: 800; font-size: 11.6cqi; line-height: 1; text-align: center; color: #FFF6E2; }
.capa-reptiliano-secreto i { display: block; font-style: normal; color: #FFC24B; }
.capa-ponteiro { background: #F5EFE2; display: grid; place-items: center; align-content: center; gap: 1cqi; padding: 2cqi; }
.capa-ponteiro svg { width: 46cqi; height: auto; display: block; }
.capa-ponteiro span { font-family: 'Righteous', Georgia, serif; font-size: 11cqi; line-height: 1; color: #231E33; }
.capa-ponteiro span b { font-weight: 400; color: #F2545B; }
.capa-padrao { background: #2B0A0C; color: #fff; font-family: 'Familjen Grotesk', system-ui, sans-serif; font-size: 11.25cqi; font-weight: 800; }
`;

  // ---------------------------------------------------------------- caixas
  // O jogo visto de lado, numa pilha. A altura é a da partida: a caixa mais grossa é a do jogo mais demorado.

  const vaca = (x, vira) => `<g transform="translate(${x} 0) scale(${vira ? -1 : 1} 1)"><path d="M-15 10Q-17 -7 -4 -7H9Q15 -7 15 0V13H11V6H-8V13H-12V6Z" fill="#fff"/><path d="M-8 -7Q-9 0 -2 1Q5 0 4 -7ZM9 -6Q8 2 15 3V0Q15 -6 9 -6Z" fill="#26331F"/><path d="M-13 -9Q-24 -12 -24 -3Q-23 4 -16 4Q-10 2 -11 -5Z" fill="#fff"/><path d="M-24 -2Q-25 4 -19 4L-17 -1Z" fill="#F5A9A0"/><circle cx="-18" cy="-5" r="1.2" fill="#26331F"/><path d="M15 -3Q20 0 18 8" stroke="#fff" stroke-width="2" fill="none"/></g>`;
  const art = (quadro, desenho) => `<svg viewBox="${quadro}" aria-hidden="true">${desenho}</svg>`;

  /** O lado de cada caixa: a cor, a cor da quina de baixo, a da letra, a letra do título, o título e um desenho pequeno (ou ''). */
  const LADOS = {
    'sem-eco': ['#2636C4', '#17208A', '#FFD84D', "800 25px/1 'Bricolage Grotesque'", 'Sem eco <s>eco</s> <s>eco</s>', ''],
    notas: ['#241F52', '#14122B', '#FFF6E6', "900 23px/1 'Archivo'", 'Notas', art('0 0 92 34', '<g font-family="Archivo" font-weight="900" font-size="13" text-anchor="middle"><g transform="rotate(-7 16 18)"><rect x="4" y="4" width="24" height="29" rx="4" fill="#5B9BF5"/><text x="16" y="23" fill="#14122B">1</text></g><rect x="33" y="2" width="24" height="29" rx="4" fill="#FFB547"/><text x="45" y="22" font-size="16" fill="#14122B">?</text><g transform="rotate(7 74 18)"><rect x="61" y="4" width="26" height="29" rx="4" fill="#F4504A"/><text x="74" y="23" font-size="11" fill="#14122B">100</text></g></g>')],
    academia: ['#FBE69B', '#E3C869', '#071BCF', "400 27px/1 'Jacques Francois Shadow'", 'Academia', art('0 0 48 32', '<path d="M4 28h40L40 8l-9 9-7-14-7 14-9-9z" fill="#071BCF"/>')],
    'noite-feliz': ['#12234A', '#0A1430', '#F6F2E9', "700 30px/1 'Mountains of Christmas'", 'Noite Feliz', art('0 0 86 40', '<path d="M0 4Q22 20 43 8T86 6" fill="none" stroke="#4C6AA8" stroke-width="1.5"/><g><circle cx="10" cy="13" r="4" fill="#F0454F"/><circle cx="25" cy="17" r="4" fill="#F4C150"/><circle cx="41" cy="13" r="4" fill="#5CC67A"/><circle cx="57" cy="9" r="4" fill="#F0454F"/><circle cx="73" cy="11" r="4" fill="#F4C150"/></g>')],
    termometro: ['#EAF3FF', '#B9CDE8', '#1F57C3', "800 27px/1 'Baloo 2'", 'Termô<b style="color:#EF3B2D">metro</b>', art('0 0 104 26', '<rect x="1.500" y="6" width="96" height="14" rx="7" fill="#fff" stroke="#2A1B18" stroke-width="3"/><path d="M14 13H70" stroke="#E8322A" stroke-width="7" stroke-linecap="round"/><circle cx="14" cy="13" r="11" fill="#E8322A" stroke="#2A1B18" stroke-width="3"/><path d="M36 7v5M48 7v5M60 7v5M72 7v5M84 7v5" stroke="#2A1B18" stroke-width="2"/>')],
    duvido: ['#FFD23F', '#DDA915', '#141414', "400 26px/1 'Archivo Black'", 'Duvido!', art('0 0 40 40', '<circle cx="20" cy="20" r="17" fill="#E63946" stroke="#141414" stroke-width="3"/><text x="20" y="27" text-anchor="middle" font-family="Archivo Black" font-size="18" fill="#fff">10</text>')],
    cifra: ['#1B2130', '#0C0F17', '#F4EFE4', "800 34px/1 'Big Shoulders Stencil Display'", 'Cifra', art('0 0 98 38', '<g font-family="Big Shoulders Stencil Display" font-weight="800" font-size="27" text-anchor="middle"><rect x="2" y="2" width="28" height="34" rx="4" fill="#F04848"/><text x="16" y="29" fill="#fff">3</text><rect x="35" y="2" width="28" height="34" rx="4" fill="#F4EFE4"/><text x="49" y="29" fill="#1B1F27">1</text><rect x="68" y="2" width="28" height="34" rx="4" fill="#FFC83D"/><text x="82" y="29" fill="#1B1F27">4</text></g>')],
    impostor: ['#37206F', '#1A1030', '#F3EEFF', "400 22px/1 'Bowlby One'", 'Impos<b style="color:#FF4D8D">tor</b>', art('0 0 90 30', '<g fill="#FFF8EC"><rect x="2" y="3" width="17" height="24" rx="4"/><rect x="24" y="3" width="17" height="24" rx="4"/><rect x="68" y="3" width="17" height="24" rx="4"/></g><rect x="46" y="3" width="17" height="24" rx="4" fill="#FF4D8D"/><text x="54.500" y="21" text-anchor="middle" font-family="Bowlby One" font-size="15" fill="#1A1030">?</text>')],
    ponteiro: ['#F5EFE2', '#D3C7AE', '#231E33', "400 27px/1 'Righteous'", 'Pon<b style="color:#F2545B">teiro</b>', art('0 0 92 46', '<path d="M2 46a44 44 0 0 1 88 0z" fill="#231E33"/><path d="M6 46a40 40 0 0 1 80 0z" fill="#FFFDF7"/><path d="M46 46 60 8.500A40 40 0 0 1 79 23z" fill="#FFC93C"/><path d="M46 46 64.500 10.500A40 40 0 0 1 76 19.500z" fill="#FF8A3D"/><path d="M46 46 68.700 13A40 40 0 0 1 72.500 16z" fill="#F2545B"/><path d="M46 46 62 17" stroke="#1FA8A0" stroke-width="4" stroke-linecap="round"/>')],
    'efeito-manada': ['#3A8130', '#26591F', '#fff', "400 25px/1 'Lilita One'", 'Efeito <b style="color:#FFD447">manada</b>', art('-26 -14 124 30', vaca(0) + vaca(46) + vaca(76, 1))],
    oraculo: ['#2C2568', '#141036', '#E8C468', "900 22px/1 'Cinzel'", 'Oráculo', art('4 0 112 92', '<path d="M60 14V4M32 24l-6-9M88 24l6-9M16 38 7 32M104 38l9-6" stroke="#E8C468" stroke-width="5" stroke-linecap="round"/><path d="M10 62Q60 16 110 62Q60 108 10 62Z" fill="#F6F1E6" stroke="#E8C468" stroke-width="5" stroke-linejoin="round"/><circle cx="60" cy="62" r="21" fill="#2C2568" stroke="#E8C468" stroke-width="4"/><circle cx="60" cy="62" r="9" fill="#0E0C27"/><circle cx="66" cy="55" r="4.500" fill="#fff"/>')],
    kraken: ['#0E6268', '#083B42', '#F3D79B', "900 40px/.9 'Grenze Gotisch'", 'Kraken', art('0 0 110 52', '<path d="M8 60C6 30 22 8 44 10C62 12 66 32 52 38C40 42 34 30 44 27" fill="none" stroke="#4A1A5C" stroke-width="12" stroke-linecap="round"/><path d="M60 62C64 36 80 18 98 26" fill="none" stroke="#4A1A5C" stroke-width="11" stroke-linecap="round"/><g fill="#F08FB0"><circle cx="9" cy="46" r="2.600"/><circle cx="13" cy="34" r="2.500"/><circle cx="20" cy="23" r="2.400"/><circle cx="30" cy="15" r="2.200"/><circle cx="41" cy="12" r="2"/><circle cx="51" cy="15" r="1.800"/><circle cx="57" cy="23" r="1.600"/><circle cx="64" cy="48" r="2.400"/><circle cx="71" cy="37" r="2.200"/><circle cx="81" cy="29" r="2"/><circle cx="91" cy="26" r="1.800"/></g>')],
    'enigma-da-mata': ['#0F3A38', '#071A24', '#F6EBCF', "400 25px/1 'Caprasimo'", 'Enigma <b style="color:#FFD36B">da mata</b>', art('-34 -64 80 90', '<path d="M-27 -8C-28 14 -16 24 0 24C16 24 28 14 27 -8C22 -26 -22 -26 -27 -8Z" fill="#8C4A2C"/><path d="M-27 -8C-28 14 -16 24 0 24C-10 18 -17 6 -16 -20Q-24 -16 -27 -8Z" fill="#A45C39"/><path d="M-15 -7Q-9 -11 -4 -7M6 -7Q12 -12 18 -8M-7 12Q3 18 14 9" stroke="#2A130B" stroke-width="2.800" stroke-linecap="round" fill="none"/><ellipse cx="-9" cy="1" rx="3.100" ry="3.900" fill="#1C0D08"/><ellipse cx="12" cy="1" rx="3.100" ry="3.900" fill="#1C0D08"/><g transform="translate(0 -28)"><path d="M-30 14C-30 -16 -12 -34 14 -34C36 -34 46 -20 42 -8C39 0 30 -3 28 -10C24 -2 30 4 30 14Q0 2 -30 14Z" fill="#E2382C"/><path d="M-32 19Q0 7 32 19Q34 10 29 8Q0 -3 -29 8Q-34 10 -32 19Z" fill="#FF8370"/></g>')],
    'reptiliano-secreto': ['#4B1F78', '#26123F', '#FFF6E2', "800 17px/1.050 'Unbounded'", 'Reptiliano<br><b style="color:#FFC24B">Secreto</b>', art('-56 -114 112 172', '<path d="M0 -112C40 -112 52 -70 50 -34C48 0 44 30 30 52C18 72 -18 72 -30 52C-44 30 -48 0 -50 -34C-52 -70 -40 -112 0 -112Z" fill="#3FB56B"/><path d="M-46 -52Q-26 -66 -6 -42M46 -52Q26 -66 6 -42" fill="none" stroke="#1F7D52" stroke-width="9" stroke-linecap="round"/><ellipse cx="-24" cy="-30" rx="19" ry="17" fill="#FFE14A"/><ellipse cx="24" cy="-30" rx="19" ry="17" fill="#FFE14A"/><path d="M-24 -46C-19 -38 -19 -22 -24 -14C-30 -22 -30 -38 -24 -46ZM24 -46C30 -38 30 -22 24 -14C19 -22 19 -38 24 -46Z" fill="#1B1030"/><path d="M-44 -40Q-24 -56 -5 -34M44 -40Q24 -56 5 -34" fill="none" stroke="#3FB56B" stroke-width="7" stroke-linecap="round"/><ellipse cx="-9" cy="6" rx="3" ry="5" fill="#1B1030"/><ellipse cx="9" cy="6" rx="3" ry="5" fill="#1B1030"/>')],
  };
  /** Jogo que ainda não tem lado: uma caixa lisa, com o nome. */
  const liso = (j) => ['#2B0A0C', '#120304', '#FFFFFF', "700 23px/1.05 'Familjen Grotesk'", esc(j.nome), ''];
  const TORTO = [6, -5, 2, 9, -8, 4, -2, 8, -6, 1, 7, -4, 3, -7]; // ninguém empilha caixa certinha
  const pouca = ([min, max]) => (max == null ? `${min}+` : min === max ? `${min}` : `${min} a ${max}`);
  const cores = (j) => { const [cor, base, tinta] = LADOS[j.id] || liso(j); return `--cor:${cor};--base:${base};--tinta:${tinta}`; };

  /**
   * A caixa de um jogo. `i`: o lugar dela na pilha. `tag` e `atributos`: o que ela é (um botão, um link, um item). `alto`: a
   * altura, se não for a do tempo de partida. `info`: o canto direito, no lugar de pessoas e minutos.
   */
  function caixa(j, { i = 0, tag = 'li', classe = '', atributos = '', alto = Math.round(36 + (j.minutos || 20) * 0.86), info } = {}) {
    const [, , , letra, titulo, desenho] = LADOS[j.id] || liso(j);
    const d = TORTO[i % TORTO.length];
    return `<${tag} class="caixa${classe && ` ${classe}`}" ${atributos} style="${cores(j)};--d:${d}px;--i:${i};min-height:${alto}px"><span class="tampa"><span class="cx-nome" style="font:${letra}">${titulo}</span>${desenho}<span class="cx-info">${info == null ? `<b>${pouca(j.jogadores)}</b>${j.minutos ? `${j.minutos} min` : ''}` : info}</span></span></${tag}>`;
  }

  /** O que a pessoa já jogou, numa pilha: a caixa cresce com as partidas. `jogos`: [{ jogo, vezes, vitorias, empates, disputas, melhor }]. */
  function pilhaDePartidas(jogos) {
    return `<ul class="caixas">${jogos.map((p, i) => {
      const j = acha(p.jogo) || { id: '', nome: window.IGOTECA_JOGOS ? p.jogo : '…', jogadores: [1, null] };
      const conta = p.disputas ? muitos(p.vitorias, 'vitória', 'vitórias') : p.melhor != null ? `melhor: ${p.melhor}${j.placar ? ` de ${j.placar}` : ''}` : '';
      return caixa(j, { i: i + 2, alto: 50 + Math.min(p.vezes, 12) * 6, atributos: `aria-label="${esc(j.nome)}: ${muitos(p.vezes, 'partida', 'partidas')}${conta ? `, ${conta}` : ''}${p.empates ? `, ${muitos(p.empates, 'empate', 'empates')}` : ''}"`, info: `<b>${p.vezes}×</b>${[conta, p.empates ? muitos(p.empates, 'empate', 'empates') : ''].filter(Boolean).join('<br>')}` });
    }).join('')}</ul>`;
  }

  /** O meio círculo na borda de cima de toda folha, como o das caixas de jogo: é por ali que o polegar puxa. */
  const RECORTE = 'radial-gradient(circle 24px at 50% -7px, transparent 97%, #000)';

  const CAIXAS_CSS = `
.caixas { list-style: none; margin: 0; padding: 0; }
.caixa {
  position: relative; display: flex; width: auto; margin: 0 calc(10px - var(--d)) 0 calc(10px + var(--d)); padding: 0 0 7px; border: 0; border-radius: 0;
  background: var(--base); color: var(--tinta); text-align: left; text-decoration: none; transition: transform .18s cubic-bezier(.2, .8, .3, 1);
}
button.caixa { width: calc(100% - 20px); }
.tampa { flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; padding: 3px 12px 3px 14px; background: var(--cor); overflow: hidden; }
.cx-nome { flex: 0 1 auto; white-space: nowrap; }
.cx-nome b { font-weight: inherit; }
.cx-nome s { margin-left: 6px; font-size: .72em; text-decoration: none; opacity: .38; }
.cx-nome s + s { font-size: .55em; opacity: .2; }
.tampa svg { flex: 0 1 96px; min-width: 0; height: 40px; margin-left: auto; }
.cx-info { flex: none; min-width: 54px; margin-left: auto; font: 600 13px/1.12 'Familjen Grotesk', system-ui, sans-serif; text-align: right; white-space: nowrap; }
.tampa svg + .cx-info { margin-left: 0; }
.cx-info b { display: block; font-size: 17px; font-weight: 700; }
a.caixa:active, button.caixa:active { transform: translateX(16px); }
@media (hover: hover) { a.caixa:hover, button.caixa:hover { transform: translateX(8px); } }
@media (max-width: 374px) { .tampa { gap: 7px; padding: 3px 9px 3px 11px; } .tampa svg { flex-basis: 70px; } }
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
:focus-visible { outline: var(--contorno, 3px) solid #FFFFFF; outline-offset: 2px; }
.pessoa:focus-visible { outline: none; } /* em volta do nome, e não por cima do avatar */
.pessoa:focus-visible b { outline: var(--contorno, 3px) solid currentColor; outline-offset: 1px; }
.caixa:focus-visible, .botao:focus-visible, .livro:focus-visible { z-index: 2; }
dialog { font: 500 16px/1.4 'Familjen Grotesk', system-ui, -apple-system, 'Segoe UI', sans-serif; color: #FFFFFF; }

/* ---------- folha (a parede vermelha da Igoteca, por cima do jogo) ---------- */
.folha {
  width: 100%;
  max-width: 560px;
  max-height: min(92dvh, 860px);
  margin: auto auto 0;
  padding: 0;
  border: 0;
  overflow: auto;
  overscroll-behavior: contain;
  background: #D9262B;
  -webkit-mask: ${RECORTE};
  mask: ${RECORTE};
}
.folha::backdrop { background: rgba(26, 4, 6, .66); }
.folha[open] { animation: sobe .3s cubic-bezier(.2, .9, .25, 1); }
.folha[open]::backdrop { animation: surge .25s; }
@keyframes sobe { from { transform: translateY(60%); opacity: 0; } }
@keyframes surge { from { opacity: 0; } }
@media (min-width: 620px) { .folha { margin: auto; } }
.miolo { padding: 20px 20px max(24px, env(safe-area-inset-bottom)); }
.cabeca { margin: 10px 0 14px; }
.cabeca h2 { font: 400 30px/1.02 'Gasoek One', 'Familjen Grotesk', system-ui, sans-serif; letter-spacing: -.005em; overflow-wrap: break-word; }
/* fechar fica no pé, onde o polegar está. Em cima, o recorte de tirar a tampa: dá para puxar a folha para baixo */
.sai { position: sticky; bottom: 0; z-index: 3; display: flex; gap: 2px; padding-bottom: env(safe-area-inset-bottom); background: #5E070D; }
.sai button { flex: 1; min-height: 54px; padding: 0 16px; border: 0; background: #8C0F17; color: inherit; font-weight: 700; font-size: 17px; }
.sai button:active { background: #5E070D; }
.sai :focus-visible { outline-offset: -5px; }
.leve { font-size: 15px; }
.meio { text-align: center; }
/* os botões são caixas brancas, uma em cima da outra */
.botao {
  position: relative; display: flex; align-items: center; gap: 10px;
  width: 100%; min-height: 58px; padding: 4px 16px 10px;
  border: 0; background: #FFFFFF; box-shadow: inset 0 -7px 0 #E3CFCB; color: #2B0A0C;
  font-weight: 700; font-size: 18px; line-height: 1.15; text-align: left; text-decoration: none; transition: transform .16s;
}
.botao:active { transform: translateX(10px); }
.botao.claro { background: #8C0F17; box-shadow: inset 0 -7px 0 #5E070D; color: #FFFFFF; font-size: 17px; }
.botao svg { width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: square; stroke-linejoin: miter; }
.pilha { margin-top: 18px; }
.pilha > :nth-child(3n+1):is(.botao, .livro) { width: calc(100% - 6px); }
.pilha > :nth-child(3n+2):is(.botao, .livro) { width: calc(100% - 4px); margin-left: 4px; }
.pilha > :nth-child(3n):is(.botao, .livro) { width: calc(100% - 7px); margin-left: 1px; }
.pilha > .leve { padding: 10px 0 12px; }

/* regras, no meio da partida. O jogo pode dar a cara dele à folha, no html: --regras-fundo, -letra, -leve, -linha, -carta,
   -titulo (cor), -fonte e -selo (o fundo dos desenhos) */
.livro {
  position: relative; display: flex; align-items: center; gap: 12px; width: 100%; min-height: 64px; padding: 6px 16px 12px 14px;
  border: 0; background: #FFFFFF; box-shadow: inset 0 -7px 0 #E3CFCB; color: #2B0A0C; text-align: left; line-height: 1.2; transition: transform .16s;
}
.livro:active { transform: translateX(10px); }
.livro svg { flex: none; width: 30px; height: 30px; fill: none; stroke: #C4161C; stroke-width: 2; stroke-linecap: square; stroke-linejoin: miter; }
.livro span { flex: 1; }
.livro b { display: block; font-size: 18px; }
.livro small { font-size: 14px; color: #6B4A48; }
.livro i { font-style: normal; font-weight: 700; font-size: 24px; line-height: 1; color: #C4161C; }
.folha.lendo { background: var(--regras-fundo, #FFFFFF); color: var(--regras-letra, #2B0A0C); }
.lendo .cabeca h2 { font-family: var(--regras-fonte, 'Gasoek One', 'Familjen Grotesk', system-ui, sans-serif); }
.lendo :focus-visible { outline-color: var(--regras-titulo, #C4161C); }
.lendo .sai { background: var(--regras-linha, #E3D9D6); }
.lendo .sai button { background: var(--regras-carta, #F3EFEE); }
.folha.guia { height: min(92dvh, 860px); }
.fichas { position: sticky; top: 0; z-index: 2; margin: 0 -20px 6px; padding: 8px 20px; background: var(--regras-barra, #FFFFFF); }
.fichas div { display: flex; background: var(--regras-carta, #F3EFEE); }
.fichas button { flex: 1; min-width: 0; min-height: 48px; padding: 0 6px; border: 0; background: none; font-weight: 700; font-size: 16px; }
.fichas button[aria-selected="true"] { background: var(--regras-letra, #2B0A0C); color: var(--regras-barra, #FFFFFF); }
.regras { font-size: 17px; line-height: 1.45; overflow-wrap: break-word; }
.regras h3 { margin: 24px 0 8px; font-family: var(--regras-fonte, 'Familjen Grotesk', system-ui, sans-serif); font-weight: 700; font-size: 21px; line-height: 1.15; color: var(--regras-titulo, #C4161C); }
.regras > :first-child { margin-top: 4px; }
.regras p { margin: 0 0 10px; }
.regras > ol, .regras > ul { display: grid; gap: 10px; margin: 0 0 14px; }
.regras > ol > li, .regras > ul > li { position: relative; padding-left: 34px; }
.regras > ol { counter-reset: passo; }
.regras > ol > li { counter-increment: passo; }
.regras > ol > li::before { content: counter(passo); position: absolute; left: 0; top: 0; font-weight: 700; font-size: 22px; line-height: 1.1; color: var(--regras-titulo, #C4161C); }
.regras > ul > li { padding-left: 22px; }
.regras > ul > li::before { content: ''; position: absolute; left: 2px; top: .5em; width: 9px; height: 9px; background: var(--regras-titulo, #C4161C); }
.regras > ul.pecas { gap: 6px; }
.regras > ul.pecas > li { display: flex; align-items: center; gap: 14px; padding: 10px 14px 10px 10px; background: var(--regras-carta, #F3EFEE); }
.regras > ul.pecas > li::before { content: none; }
.pecas i { flex: none; width: 46px; height: 46px; display: grid; place-items: center; background: var(--peca-fundo, var(--regras-selo, #E3D9D6)); color: var(--peca-letra, inherit); font-style: normal; font-size: 26px; line-height: 1; }
.pecas i svg { display: block; width: 32px; height: 32px; }
.pecas span { flex: 1; min-width: 0; }
.pecas span > b:first-child { display: block; font-size: 18px; line-height: 1.2; }
.pecas small, .regras .leve { font-size: 15px; color: var(--regras-leve, #6B4A48); }
.pecas small { display: block; }
.regras table { width: 100%; margin: 0 0 12px; border-collapse: collapse; font-variant-numeric: tabular-nums; }
.regras th, .regras td { padding: 8px 6px; border-bottom: 2px solid var(--regras-linha, #E3D9D6); text-align: center; vertical-align: middle; }
.regras th { font-size: 14px; font-weight: 700; color: var(--regras-leve, #6B4A48); }
.regras :is(th, td):first-child { text-align: left; }
.regras dl { margin: 0 0 12px; }
.regras dt { margin-top: 16px; font-weight: 700; }
.regras dl > :first-child { margin-top: 4px; }
.regras dd { margin: 2px 0 0; }

/* convite */
.convite .qr { display: block; width: min(74vw, 300px); margin: 0 auto; box-shadow: 0 9px 0 #E3CFCB; }
.convite { text-align: center; }
.codigo { margin: 26px -.08em 8px 0; font: 400 54px/1 'Gasoek One', 'Familjen Grotesk', system-ui, sans-serif; letter-spacing: .08em; }

/* a pilha de jogos */
.capa-moldura { display: block; container-type: inline-size; overflow: hidden; }
.caixas { margin: 0 -10px; }
.caixas .caixa { animation: empilha .3s cubic-bezier(.2, .8, .3, 1) both; animation-delay: calc(min(var(--i), 12) * 22ms); }
.parado .caixa { animation: none; }
@keyframes empilha { from { transform: translateX(-40px); opacity: 0; } }
.fora .caixa { filter: brightness(.62) saturate(.85); } /* na sombra: falta ou sobra gente */
.titulinho { margin: 22px 0 8px; font-weight: 700; font-size: 18px; line-height: 1.2; }
@keyframes entra { from { opacity: 0; transform: translateY(12px); } }

/* sorteio e jogo aberto */
.janela { position: relative; container-type: inline-size; aspect-ratio: 16 / 10; margin: 0 -20px; overflow: hidden; border-bottom: 9px solid #5E070D; box-sizing: content-box; }
.janela.girando::after { content: ''; position: absolute; inset: 0; box-shadow: inset 0 0 0 7px #5E070D; }
.rolo { display: block; }
.achado { margin-top: 20px; }
.entra { animation: entra .3s cubic-bezier(.2, .8, .2, 1); }
.achado h3 { font: 400 32px/1.02 'Gasoek One', 'Familjen Grotesk', system-ui, sans-serif; }
.achado p { margin-top: 10px; font-size: 18px; line-height: 1.35; }
.achado p.leve { font-size: 16px; font-weight: 700; }
.dados { margin-top: 12px; font-weight: 700; }
.dados li { display: inline; }
.dados li + li::before { content: ', '; }
.suspense { margin-top: 20px; min-height: 200px; font-weight: 700; font-size: 18px; }
.folha.aberto { background: var(--cor); color: var(--tinta); }
.aberto .janela { border-color: var(--base); }
.aberto :focus-visible { outline-color: var(--tinta); }
.aberto .sai, .aberto .sai button { background: var(--base); }
.aberto .botao { background: var(--tinta); box-shadow: inset 0 -7px 0 rgba(0, 0, 0, .22); color: var(--cor); }

/* ---------- cena: a mesa trocando de jogo ---------- */
.cena {
  width: 100vw; max-width: none; height: 100dvh; max-height: none; margin: 0; padding: 0; border: 0;
  overflow: hidden; color: #FFFFFF; text-align: center; background: #D9262B;
}
.cena::backdrop { background: transparent; }
.cena[open] { animation: surge .3s; }
.cena.chegando[open] { animation: none; }
.cena.saindo { opacity: 0; transform: scale(1.06); transition: opacity .45s, transform .45s; pointer-events: none; }
.cena-miolo { min-height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 18px; padding: max(16px, env(safe-area-inset-top)) 20px max(20px, env(safe-area-inset-bottom)); }
.palco { flex: none; position: relative; width: min(92vw, 430px, 56dvh); aspect-ratio: 1; container-type: inline-size; }
.tampo { position: absolute; inset: 16%; border-radius: 50%; background: #FFFFFF; box-shadow: 0 3.4cqi 0 #E3CFCB, 0 5cqi 0 #8C0F17; }
/* dentro do tampo, com a mesma folga branca em toda a volta: em cima da beirada, ele cortava a espessura da mesa */
.anel { position: absolute; inset: 0; width: 100%; height: 100%; transform: rotate(-90deg); opacity: 0; }
.anel circle { fill: none; stroke: #2B0A0C; stroke-width: .85; stroke-dasharray: 100; stroke-dashoffset: 100; }
.anel.correndo { opacity: 1; }
.anel.correndo circle { animation: anel var(--tempo) linear forwards; }
@keyframes anel { from { stroke-dashoffset: 100; } to { stroke-dashoffset: 0; } }
.carta { position: absolute; left: 25%; top: 50%; width: 50%; transform: translateY(-50%) rotate(-3deg); }
.carta .capa-moldura { box-shadow: 0 2.4cqi 0 #2B0A0C; }
.indo .carta { animation: cai .55s cubic-bezier(.3, 0, .3, 1) both .15s; }
@keyframes cai { 0% { opacity: 0; transform: translateY(-190%) rotate(-24deg) scale(1.35); } 70% { opacity: 1; transform: translateY(-50%) rotate(1deg) scale(1.04); } 85% { transform: translateY(-52%) rotate(-4deg) scale(1.01); } 100% { transform: translateY(-50%) rotate(-3deg); } }
.indo .tampo { animation: treme .3s .55s; }
@keyframes treme { 30% { transform: translateY(.8cqi); } 60% { transform: translateY(-.5cqi); } }
.gente li { position: absolute; left: 50%; top: 50%; width: 0; height: 0; transform: rotate(var(--a)) translateY(-41.5cqi) rotate(calc(-1 * var(--a))); }
.gente i {
  position: absolute; width: var(--d); height: var(--d); left: calc(var(--d) / -2); top: calc(var(--d) / -2);
  display: grid; place-items: center; border-radius: 50%; font-style: normal; font-weight: 700; font-size: calc(var(--d) * .46);
  background: var(--c); color: #2B0A0C; box-shadow: 0 0 0 .8cqi #FFFFFF;
}
.gente .eu i { box-shadow: 0 0 0 .8cqi #FFFFFF, 0 0 0 1.9cqi #2B0A0C; }
/* o nome é branco e some no tampo: ele para em --g, antes da mesa, e cresce para fora até a beira da tela (ver palco()) */
.gente span {
  position: absolute; top: calc(var(--d) / 2 + 1.8cqi); left: calc(-1 * var(--g)); width: max-content; min-width: calc(2 * var(--g)); max-width: var(--w);
  display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; overflow-wrap: anywhere;
  font-size: clamp(10px, 3.9cqi, 14px); line-height: 1.15; font-weight: 700;
}
.gente .esq span { left: auto; right: calc(-1 * var(--g)); }
.gente .cima span { top: auto; bottom: calc(var(--d) / 2 + 1.8cqi); }
.gente .rosto { display: block; padding: .8cqi; }
.indo .gente i { animation: senta .4s cubic-bezier(.2, 1.4, .4, 1) both; animation-delay: calc(.1s + var(--i) * 45ms); }
@keyframes senta { from { transform: scale(0); } }
.indo.partindo .gente i { animation: pula .5s ease-in-out both; animation-delay: calc(var(--i) * 25ms); }
@keyframes pula { 40% { transform: translateY(-5cqi) scale(1.06); } }
.chegando .gente li:not(.aqui) i { background: #8C0F17; color: #FFC9BF; box-shadow: none; }
.chegando .gente li:not(.aqui) span { opacity: .75; }
.chegando .gente li:not(.aqui) em { filter: grayscale(.8); opacity: .45; }
.chegando .gente li.aqui i { animation: senta .45s cubic-bezier(.2, 1.6, .4, 1); }
h2:focus { outline: none; }
.cena h2 { font-size: 18px; font-weight: 700; }
.cena h2 b { display: block; margin-top: 6px; font: 400 clamp(32px, 9.4vw, 46px)/1 'Gasoek One', 'Familjen Grotesk', system-ui, sans-serif; }
.recado { min-height: 48px; max-width: 24em; font-size: 18px; font-weight: 700; }
.recado b { font-variant-numeric: tabular-nums; }
.cena .botao { justify-content: center; width: auto; min-width: 190px; min-height: 54px; }
.cena .botao.guardado { visibility: hidden; }

/* ---------- lembrete ---------- */
.lembrete {
  /* no alto: embaixo ficaria em cima do botão principal do jogo */
  position: fixed; left: 50%; top: calc(8px + env(safe-area-inset-top)); transform: translateX(-50%); z-index: 2147483000;
  display: flex; align-items: center; gap: 6px; width: max-content; max-width: calc(100vw - 24px); min-height: 54px; padding: 5px 14px 9px;
  font: 700 15px/1.2 'Familjen Grotesk', system-ui, sans-serif; color: #2B0A0C; background: #FFFFFF; box-shadow: inset 0 -5px 0 #E3CFCB, 0 0 0 2px #2B0A0C;
}
.lembrete.com-botao { padding-right: 5px; }
.lembrete button, .lembrete a { flex: none; min-height: 40px; padding: 0 14px; display: inline-flex; align-items: center; border: 0; background: #D9262B; color: #FFFFFF; font-weight: 700; text-decoration: none; }
.lembrete .x { width: 36px; padding: 0; justify-content: center; background: none; color: inherit; font-size: 22px; }
.lembrete :focus-visible { outline-color: #2B0A0C; }

/* ---------- aba ---------- */
.aba {
  /* o jogo pode mudar a aba de lugar, contando do alto (--mesa-aba-topo) ou de baixo (--mesa-aba-base), quando ela
     tapa algo importante */
  position: fixed; right: 0; top: var(--mesa-aba-topo, auto); bottom: var(--mesa-aba-base, calc(168px + env(safe-area-inset-bottom))); z-index: 2147482999;
  writing-mode: vertical-rl; min-height: 84px; height: max-content; width: 32px; padding: 0 1px 0 5px; display: grid; place-items: center;
  border: 0; background: #D9262B; color: #FFFFFF; box-shadow: inset 5px 0 0 #8C0F17, 0 0 0 1.5px rgba(255, 255, 255, .55);
  font: 700 15px/1 'Familjen Grotesk', system-ui, sans-serif; letter-spacing: .03em;
}
.aba::before { content: ''; position: absolute; inset: -8px 0 -8px -12px; } /* área de toque maior que o desenho */
.aba:active { background: #8C0F17; }
.foi { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; margin-bottom: 14px; padding: 12px 14px; background: #8C0F17; }
.foi p { flex: 1 1 150px; }
.foi .botao { width: auto; min-height: 50px; }
.rodape { margin-top: 14px; text-align: left; }
/* a turma, de pé em cima dos botões. Com mais de uma fila, cada uma tem a sua tábua */
.turma { display: flex; flex-wrap: wrap-reverse; justify-content: center; align-items: flex-end; margin-top: 16px; }
.turma + .pilha { margin-top: 0; }
.turma li { flex: 0 0 25%; min-width: 0; max-width: 104px; }
.filas li { border-bottom: 6px solid #5E070D; }
.cheia li { flex-basis: 20%; }
.pessoa { display: flex; flex-direction: column; justify-content: flex-end; align-items: center; width: 100%; padding: 8px 0 0; border: 0; background: none; text-align: center; line-height: 1.12; }
.pessoa svg { display: block; width: 84px; max-width: 100%; height: auto; margin-bottom: -4px; }
.filas svg { width: 66px; }
.cheia svg { width: 50px; }
.pessoa span { width: 100%; padding: 0 2px; }
.pessoa b { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 15px; }
.pessoa small { display: block; font-size: 13px; overflow-wrap: break-word; }
button.pessoa:active svg { transform: translateY(-4px); }
/* o rosto do avatar, com a cor da pessoa em volta */
.rosto em { display: block; width: 100%; height: 100%; border-radius: 50%; overflow: hidden; }
.rosto svg { display: block; width: 100%; height: 100%; }
/* a folha de uma pessoa: o avatar de pé em cima do que ela jogou */
.retrato { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; }
.retrato > div { flex: 1; min-width: 0; padding-bottom: 18px; }
.retrato svg { flex: none; display: block; width: 136px; height: 210px; margin-bottom: -5px; position: relative; }
.conta { font-size: 18px; font-weight: 600; }
.conta b { font: 400 42px/1.1 'Gasoek One', 'Familjen Grotesk', system-ui, sans-serif; }
.retrato .leve { margin-top: 10px; }
.tabua { height: 14px; margin: 0 -20px; background: #8C0F17; border-bottom: 6px solid #5E070D; }
.longe svg { filter: grayscale(.8); opacity: .5; }

@media (max-height: 560px) { .cena-miolo { gap: 6px; } .palco { width: 50dvh; } .recado { min-height: 0; } }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after, *::backdrop { animation: none !important; transition: none !important; } }
`;

  // ---------------------------------------------------------------- fechar puxando

  /** A folha desce, de onde estiver, e só então fecha. */
  function desce(quem, fecha, de = 0) {
    if (quem.dataset.desce) return;
    if (semAnimacao() || !quem.animate) { fecha(); return; }
    quem.dataset.desce = '1';
    let foi = false;
    const vai = quem.animate([{ transform: `translateY(${de}px)` }, { transform: `translateY(${quem.offsetHeight + 40}px)` }], { duration: 190, easing: 'cubic-bezier(.5, 0, .9, .6)', fill: 'forwards' });
    const fim = () => {
      if (foi) return;
      foi = true;
      delete quem.dataset.desce;
      fecha();
      quem.style.removeProperty('transform');
      vai.cancel();
    };
    vai.onfinish = fim;
    setTimeout(fim, 400); // aba escondida não anima
  }

  /**
   * Puxar para baixo com o dedo fecha. `rola`: o que rola dentro (só puxa com ele no alto; sem isso, é a própria folha).
   * `onde`: só dá para puxar por aí (sem isso, pela folha toda).
   */
  function arrasta(quem, { rola = '', onde = '', fecha }) {
    let p = null;
    const solta = (e) => {
      const { vai, y, em } = p || {};
      p = null;
      if (!vai) return;
      const longe = Math.max(0, vai - y);
      if (e.type === 'touchend' && (longe > 110 || (longe > 30 && longe / Math.max(1, e.timeStamp - em) > 0.45))) { desce(quem, fecha, longe); return; }
      quem.style.removeProperty('transform');
      if (quem.animate && !semAnimacao()) quem.animate([{ transform: `translateY(${longe}px)` }, { transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.2, .9, .3, 1)' });
    };
    quem.addEventListener('touchstart', (e) => {
      const [t] = e.touches;
      const r = rola ? quem.querySelector(rola) : quem;
      p = e.touches.length === 1 && !quem.dataset.desce && (!r || r.scrollTop <= 0) && (!onde || e.target.closest(onde)) ? { x: t.clientX, y: t.clientY, em: e.timeStamp, vai: 0 } : null;
    }, { passive: true });
    quem.addEventListener('touchmove', (e) => {
      if (!p) return;
      const [t] = e.touches;
      const dy = t.clientY - p.y;
      if (!p.vai && (dy <= 0 || dy < Math.abs(t.clientX - p.x))) { if (dy || t.clientX !== p.x) p = null; return; } // rolando, ou de lado
      if (e.cancelable) e.preventDefault();
      p.vai = Math.max(p.y, t.clientY);
      quem.style.transform = `translateY(${p.vai - p.y}px)`;
    }, { passive: false });
    quem.addEventListener('touchend', solta);
    quem.addEventListener('touchcancel', solta);
  }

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
    raiz.innerHTML = `<style>${CAPAS_CSS}${CAIXAS_CSS}${CSS}</style><dialog class="folha" aria-labelledby="titulo"></dialog><dialog class="cena" aria-labelledby="cena-titulo"></dialog><div class="lembrete" role="status" hidden></div><button class="aba" data-faz="painel" aria-label="Mesa: como se joga, quem está, convidar, trocar de jogo ou voltar" hidden>Mesa</button>`;
    [folha, cena] = raiz.querySelectorAll('dialog');
    lembrete = raiz.querySelector('.lembrete');
    aba = raiz.querySelector('.aba');
    raiz.addEventListener('keydown', setas);
    folha.addEventListener('click', (e) => { if (e.target === folha) folha.close(); });
    arrasta(folha, { fecha: () => folha.close() });
    folha.addEventListener('close', () => { if (!folha.open) tela = null; });
    cena.addEventListener('cancel', (e) => e.preventDefault()); // Esc não decide pela pessoa
    raiz.addEventListener('click', (e) => {
      const b = e.target.closest('[data-faz]');
      if (b && !b.disabled && acoes[b.dataset.faz]) acoes[b.dataset.faz](b);
    });
    // No <html>, e não no <body>: a cena da chegada aparece antes de a página ter corpo.
    document.documentElement.appendChild(host);
    if (!document.querySelector('link[href*="family=Gasoek"][href*="Lilita"]')) {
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

  let sala = null; // { id, url, ver(), ir(jogo, code), cancela(), passa(quem), votos, nota(quem), opcoes(), solta() }

  /**
   * Liga a Mesa na sala aberta. `fonte` é uma Salas.Room, ou um objeto { subscribe, ver, ir, cancela,
   * passa, kickStatus, voteKick } para quem tem a própria sincronização (o Academia). `lembrete: false`:
   * a página mostra do jeito dela para onde a mesa foi (a Igoteca). `ver()` pode trazer `avatares`, { id: avatar }, de quem
   * se sabe: os outros aparecem com a inicial. E `perfis`, { id: { jogo: [vezes, vitórias, empates, disputas, melhor placar] } }:
   * tocar na pessoa mostra. Sem isso (o Academia), a folha dela só tem o que é da mesa. No painel, `nota(quem)` é o que o
   * jogo escreve ao lado do nome (o time, por exemplo), e `opcoes()` são botões dele, que só aparecem para
   * quem organiza: [{ texto, faz }]. `regras()` é o "Como se joga" que abre no meio da partida (veja "regras",
   * embaixo). Sem isso, valem os passos da estante; com `null`, o jogo já tem uma ajuda própria, e a Mesa não repete.
   */
  function conecta(id, fonte, { convite: url, lembrete: lembra = true, nota = () => '', opcoes = () => [], regras: ensina } = {}) {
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
        todos: c.players, // com quem está ausente
        goto: c.goto || null,
        passe: c.hostPass || null,
        perto: (id) => c.online.has(id),
        avatares: c.state && c.state.avatares, // o base.js guarda, em toda sala
        perfis: c.state && c.state.perfis,
      };
    });
    const ir = fonte.ir || ((jogo, code) => fonte.goTo(jogo, code));
    const cancela = fonte.cancela || (() => fonte.cancelGoTo());
    const passa = fonte.passa || ((quem) => fonte.passHost(quem));
    const votos = fonte.kickStatus ? { de: (quem) => fonte.kickStatus(quem), da: (quem, sim) => fonte.voteKick(quem, sim) } : null;
    sala = { id, url, ver, ir, cancela, passa, votos, nota, opcoes, lembra, ensina };
    sala.solta = fonte.subscribe(novidade);
    if (viagem && viagem.para === id) viagem.conectou = true;
    // Quem trocou de jogo ainda pode estar abrindo a sala: o jogo não desiste antes da Mesa.
    if (espera && espera.id === id && espera.code === ver().code && fonte.waitAtLeast) fonte.waitAtLeast(60000);
    guarda.poe('sessionStorage', 'igoteca:volta', null);
    escondeLembrete();
    novidade();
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

  /** Um erro aqui não pode derrubar a tela do jogo: ele vai para o console, e a partida segue. */
  function novidade() {
    try { mudou(); } catch (e) { setTimeout(() => { throw e; }); }
  }

  /** Algo mudou na sala (chamado a cada novidade). */
  function mudou() {
    if (!sala) return;
    mostraAba();
    confereOrganiza(sala.ver());
    const v = sala.ver();
    if (v.avatares && Object.keys(v.avatares).length) buscaAvatar();
    confereEspera(v);
    if (viagem) { confereChegada(v); return; }
    const saiu = sala.dentro && !v.eu; // me tiraram, ou saí em outro aparelho
    sala.dentro = !!v.eu;
    if (saiu && folha && folha.open) folha.close();
    if (tela && tela.redesenha && folha.open) tela.redesenha(); // recém-fechada, a folha não volta
    const g = v.goto;
    if (partida && !partida.foi && (!g || g.id !== partida.id)) {
      const { quem, souEu } = partida;
      fechaCena();
      if (!g && !souEu) avisa(`${esc(quem)} desistiu da troca.`, '', 4000);
    }
    const idade = g && v.eu ? Date.now() - g.ts : Infinity;
    if (idade <= VELHA) {
      if (partida || preparando) return;
      if (!vistos.has(g.id) && idade <= NA_HORA && g.puxa !== false) { abreTroca(g); return; }
    }
    if (relogioAviso) return; // tem um aviso rápido na tela: os que ficam esperam ele sumir
    if (idade <= VELHA && g.code && !dispensados.has(g.id)) {
      if (!lembrete || lembrete.dataset.id !== g.id) lembraTroca(g);
    } else if (!avisaVoto(v) && lembrete && lembrete.dataset.id) escondeLembrete();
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

  /** Os jogos antigos ainda em cache põem este botão na lista de pessoas deles. */
  function botaoPassa(id, classe) {
    if (!sala || !podePassar(sala.ver(), id)) return '';
    return `<button type="button" class="${esc(classe)}" style="flex:1 0 100%" data-mesa-passa="${esc(id)}">Passar a organização</button>`;
  }

  // ---------------------------------------------------------------- rostos

  const CABECA = { corte: '-28.5 -103 58 58', roupa: () => ({ tronco: '', braco: '', perna: '' }) }; // o mesmo recorte do faceOf() do base.js
  const avatarDe = (v, id) => (v.avatares && v.avatares[id]) || null;
  const rosto = (a) => `<em>${window.Avatar.desenha(a, CABECA)}</em>`;

  /** A bolinha de uma pessoa: o rosto do avatar dela, ou a inicial de quem não se sabe. A cor é a do lugar na mesa. */
  const bolinha = (nome, a) => (a && window.Avatar ? `<i class="rosto">${rosto(a)}</i>` : `<i>${esc(inicial(nome))}</i>`);

  /** A pessoa em pé: o avatar inteiro, ou um peão com a inicial de quem não se sabe. */
  const peao = (nome, cor) => `<svg viewBox="-42 -124 84 130" aria-hidden="true"><ellipse cx="1" cy="1" rx="27" ry="4.500" fill="#000" opacity=".22"/><path d="M0 -78C-13 -78 -11 -56 -17 -36C-20 -25 -26 -20 -26 -9Q-26 0 -17 0H17Q26 0 26 -9C26 -20 20 -25 17 -36C11 -56 13 -78 0 -78Z" fill="${cor}"/><circle cy="-80" r="22" fill="${cor}"/><text y="-71.500" text-anchor="middle" font-family="'Familjen Grotesk', system-ui, sans-serif" font-weight="700" font-size="25" fill="#2B0A0C">${esc(inicial(nome))}</text></svg>`;
  const figura = (nome, a, cor, rotulo) => (a && window.Avatar ? window.Avatar.desenha(a, rotulo ? { nome: rotulo } : {}) : peao(nome, cor));

  let buscandoAvatar = false;
  /**
   * Quem desenha é o /avatar.js, e o jogo que não usa avatares não carrega esse arquivo: ele vem quando a sala tem o de
   * alguém. Até chegar (ou se não chegar), vale a inicial.
   */
  function buscaAvatar() {
    if (window.Avatar || buscandoAvatar) return;
    buscandoAvatar = true;
    const pronto = () => { pintaCena(); novidade(); };
    const traz = () => {
      if (window.Avatar) { pronto(); return; } // o próprio jogo carregou
      const s = document.createElement('script');
      s.src = `${BASE}avatar.js`;
      s.onload = pronto;
      s.onerror = () => { s.remove(); setTimeout(() => { buscandoAvatar = false; }, 20000); }; // sem rede: tenta mais tarde
      document.head.appendChild(s);
    };
    // Este arquivo roda no <head>, antes do /avatar.js do jogo que tem um: dois na página, cada um guardaria o seu.
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', traz, { once: true });
    else traz();
  }

  // ---------------------------------------------------------------- pessoas

  const todos = (v) => v.todos || v.gente;
  const podePassar = (v, id) => organizo() && id !== v.eu.id && v.gente.some((p) => p.id === id) && alcanca(v, id);
  const sumiu = (v, p) => p.id !== v.eu.id && (!!p.away || (!!v.perto && !v.perto(p.id)));

  /** O que se escreve ao lado do nome: quem é, o time, se sumiu e se já tem voto para tirar. */
  function notaDe(v, p) {
    const eu = p.id === v.eu.id;
    const k = sala.votos && !eu && sala.votos.de(p.id);
    return [
      eu ? 'você' : '',
      sala.nota(p.id),
      v.host && v.host.id === p.id ? 'organiza' : '',
      sumiu(v, p) ? (p.away ? 'ausente' : 'sem conexão') : '',
      k && k.votes ? `${k.votes} de ${k.needed} ${k.needed === 1 ? 'voto' : 'votos'} para sair` : '',
    ].filter(Boolean).join(', ');
  }

  /** Todo mundo de pé, em cima da pilha de botões. */
  const listaDeGente = (v) => {
    const g = todos(v);
    return `<ul class="turma${g.length > 4 ? ' filas' : ''}${g.length > 8 ? ' cheia' : ''}" aria-label="Quem está na mesa">${g.map((p, i) => {
      const nota = notaDe(v, p);
      const dentro = `<span><b>${esc(p.name)}</b>${nota ? `<small>${esc(nota)}</small>` : ''}</span>${figura(p.name, avatarDe(v, p.id), CORES[i % CORES.length])}`;
      const mexe = !!v.perfis || (p.id !== v.eu.id && (sala.votos || podePassar(v, p.id)));
      return `<li${sumiu(v, p) ? ' class="longe"' : ''}>${mexe ? `<button type="button" class="pessoa" data-faz="pessoa" data-id="${esc(p.id)}">${dentro}</button>` : `<div class="pessoa">${dentro}</div>`}</li>`;
    }).join('')}</ul>`;
  };

  // ---------------------------------------------------------------- o perfil de uma pessoa

  const muitos = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

  /** As contas que o celular dela mandou, por jogo (base.js, turma.js): os mais jogados primeiro. */
  const partidasDe = (v, id) => Object.entries((v.perfis || {})[id] || {}).filter(([jogo]) => !window.IGOTECA_JOGOS || acha(jogo)).sort((x, y) => y[1][0] - x[1][0])
    .map(([jogo, [vezes, vitorias, empates, disputas, melhor]]) => ({ jogo, vezes, vitorias, empates, disputas, melhor }));

  /** O avatar de pé em cima do que ela já jogou, com as contas do lado. */
  function retratoDe(v, p, como) {
    const jogos = partidasDe(v, p.id);
    const soma = (o) => jogos.reduce((t, j) => t + j[o], 0);
    const conta = (n, um, varios) => `<p class="conta"><b>${n}</b> ${n === 1 ? um : varios}</p>`;
    return `<div class="retrato"><div>${jogos.length ? conta(soma('vezes'), 'partida', 'partidas') + conta(soma('vitorias'), 'vitória', 'vitórias') : `<p>${p.id === v.eu.id ? 'Você ainda não tem partida anotada.' : 'Ainda não tem partida anotada.'}</p>`}${como ? `<p class="leve">${como}</p>` : ''}</div>${figura(p.name, avatarDe(v, p.id), CORES[todos(v).indexOf(p) % CORES.length], `Avatar de ${esc(p.name)}`)}</div>
      ${jogos.length ? pilhaDePartidas(jogos) : '<div class="tabua"></div>'}`;
  }

  /** Uma pessoa da mesa: o avatar e o perfil dela, passar a organização para ela, ou votar para tirar quem foi embora. */
  function pessoa(id) {
    const v = sala && sala.ver();
    if (!v || !v.eu) return;
    const p = todos(v).find((x) => x.id === id);
    const eu = id === v.eu.id;
    if (!p || (eu && !v.perfis)) { // saiu enquanto eu olhava
      if (!naIgoteca()) painel();
      else if (folha && folha.open) folha.close();
      return;
    }
    const abre = `pessoa ${id}`;
    if (v.perfis && !window.IGOTECA_JOGOS) carregaJogos().then(() => { if (tela && tela.nome === abre && folha.open) pessoa(id); }, () => {}); // os nomes e as capas
    const como = [
      v.host && v.host.id === id ? 'Organiza a mesa.' : '',
      eu && v.perfis ? 'É assim que a mesa vê você.' : '',
      p.away ? 'Está ausente: o celular não responde há um tempo.' : sumiu(v, p) ? 'Está sem conexão agora.' : '',
    ].filter(Boolean).join(' ');
    const passo = podePassar(v, id);
    const k = sala.votos && !eu && sala.votos.de(id);
    const retrato = (x, q) => JSON.stringify([q.name, notaDe(x, q), avatarDe(x, id), (x.perfis || {})[id], !!window.Avatar]);
    const antes = retrato(v, p);
    abreFolha(`
      ${cabeca(esc(p.name), naIgoteca() ? '' : 'painel')}
      ${v.perfis ? retratoDe(v, p, como) : como ? `<p>${como}</p>` : ''}
      ${passo ? `<div class="pilha"><button class="botao" data-faz="passaMesmo" data-id="${esc(id)}">Passar a organização</button>
        <p class="leve meio">Quem organiza começa as partidas e leva a mesa para outro jogo. Para ter de volta, é só pedir.</p></div>` : ''}
      ${k ? `<div class="pilha">${votacao(id, k)}</div>` : ''}`,
    abre, () => {
      const agora = sala.ver();
      const q = todos(agora).find((x) => x.id === id);
      if (!q || retrato(agora, q) !== antes || podePassar(agora, id) !== passo || (k && sala.votos.de(id).mine !== k.mine)) pessoa(id);
    });
  }

  /** Os botões para tirar alguém da mesa, e o que falta para a pessoa sair. */
  function votacao(id, { votes, needed, mine }) {
    const falta = needed - votes;
    const botao = (sim, texto) => `<button class="botao claro" data-faz="voto" data-id="${esc(id)}" data-sim="${sim ? '1' : ''}">${texto}</button>`;
    const nota = (texto) => `<p class="leve meio">${texto}</p>`;
    // Votaram, e depois alguém saiu: os votos que já tem bastam, mas a conta só é feita quando chega um voto.
    if (votes && falta <= 0) return botao(true, 'Tirar da mesa') + (mine ? botao(false, 'Desfazer meu voto') : '') + nota('Já tem votos para isso.');
    if (mine) return botao(false, 'Desfazer meu voto') + nota(`Você votou para tirar. ${falta === 1 ? 'Falta 1 voto' : `Faltam ${falta} votos`}.`);
    return botao(true, needed === 1 ? 'Tirar da mesa' : 'Votar para tirar da mesa')
      + nota(`Para quem foi embora ou ficou sem celular. ${needed === 1 ? 'Basta o seu voto.' : `Sai com ${needed} votos${votes ? `, e já tem ${votes}` : ''}.`}`);
  }

  /** Votaram para tirar alguém: chama quem ainda não votou. Devolve false se não há o que avisar. */
  function avisaVoto(v) {
    if (!sala.votos || !sala.lembra || !v.eu) return false;
    for (const p of todos(v)) {
      const k = sala.votos.de(p.id);
      const id = `voto ${p.id} ${k.votes}`;
      if (!k.votes) for (const d of dispensados) if (d.startsWith(`voto ${p.id} `)) dispensados.delete(d); // desistiram: outra votação avisa de novo
      if (p.id === v.eu.id || !k.votes || k.mine || dispensados.has(id)) continue;
      if (lembrete && lembrete.dataset.id === id) return true;
      avisa(`<b>${esc(p.name)}</b> foi embora? ${k.votes} de ${k.needed} ${k.needed === 1 ? 'voto' : 'votos'} para tirar da mesa.`, `<button data-faz="pessoa" data-id="${esc(p.id)}">Votar</button>${FECHA}`);
      lembrete.dataset.id = id;
      return true;
    }
    return false;
  }

  // ---------------------------------------------------------------- aba "Mesa"
  // Igual em todos os jogos, em qualquer momento da partida: quem está na mesa, convidar, trocar de jogo e voltar.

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
    const mesa = sala ? !naIgoteca() && !!sala.ver().eu : !!volta();
    const sim = mesa || (!sala && !!soltas);
    if (!sim && !raiz) return;
    monta();
    aba.hidden = !sim;
    const nome = mesa || !sim ? 'Mesa' : 'Regras';
    if (aba.textContent === nome) return;
    aba.textContent = nome;
    aba.setAttribute('aria-label', mesa ? 'Mesa: como se joga, quem está, convidar, trocar de jogo ou voltar' : 'Regras: como se joga');
  }

  const junta = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} ou ${l[l.length - 1]}` : l[0]);

  function painel() {
    const v = volta();
    if (v) {
      abreFolha(`${cabeca('Mesa')}<p>A turma está te esperando na mesa. Quando acabar aqui, é só voltar.</p><div class="pilha">${soltas ? LIVRO : ''}<a class="botao vermelho" href="${esc(v.url)}">Voltar para a mesa</a></div>`, 'painel');
      return;
    }
    if (!sala) {
      if (soltas) abreRegras(); // sem mesa, a aba só tem isso
      return;
    }
    const c = sala.ver();
    if (!c.eu) return;
    const g = c.goto && c.goto.code ? c.goto : null;
    const foi = g && acha(g.game);
    if (g && !foi) carregaJogos().then(() => { if (tela && tela.nome === 'painel') painel(); }, () => {});
    const eraEu = organizo();
    const opcoes = opcoesDoJogo();
    const mexe = todos(c).length > 1 && (sala.votos || eraEu || c.perfis);
    const retrato = () => { const x = sala.ver(); return JSON.stringify([todos(x).map((p) => [p.name, notaDe(x, p), sumiu(x, p), avatarDe(x, p.id)]), !!window.Avatar, organizo(), x.goto && x.goto.id, opcoesDoJogo().map((o) => o.texto)]); };
    const antes = retrato();
    abreFolha(`
      ${cabeca('Mesa')}
      ${foi ? `<div class="foi"><p>A mesa foi para <b>${esc(foi.nome)}</b>.</p><button class="botao vermelho" data-faz="irTambem">Ir também</button></div>` : ''}
      <p class="leve">Sala <b>${esc(c.code)}</b>${todos(c).length === 1 ? ', só você por enquanto' : ''}.${mexe ? ` Toque num nome para ${junta([c.perfis ? 'ver o perfil' : '', eraEu ? 'passar a organização' : '', sala.votos ? 'tirar quem foi embora' : ''].filter(Boolean))}.` : ''}</p>
      ${listaDeGente(c)}
      <div class="pilha">
        ${sala.ensina === null || naIgoteca() ? '' : LIVRO}
        <button class="botao" data-faz="estante">Trocar de jogo</button>
        ${eraEu
          ? '<button class="botao claro" data-faz="casa">Voltar todo mundo para a Igoteca</button>'
          : `<a class="botao claro" href="${esc(endereco(IGOTECA, (casa() || {}).mesa))}">Ver a Igoteca</a>`}
        <button class="botao claro" data-faz="convite">Convidar mais gente</button>
        ${opcoes.map((o) => `<button class="botao claro" data-faz="opcao" data-id="${esc(o.texto)}">${esc(o.texto)}</button>`).join('')}
      </div>
      ${eraEu ? '' : `<p class="leve meio rodape">Quem leva a mesa é <b>${esc(c.host ? c.host.name : 'quem organiza')}</b>. Na Igoteca você vai sozinho, e pode voltar.</p>`}`,
    'painel', () => { if (retrato() !== antes) painel(); });
  }

  // ---------------------------------------------------------------- regras
  // O "Como se joga", para ninguém precisar sair da partida para lembrar uma regra. A folha abre por cima do jogo, que
  // continua do jeito que estava, e o que está aberto é só deste celular.

  const LIVRO = `<button class="livro" data-faz="regras"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.5C10 5 7 4.5 3.5 4.5V18C7 18 10 18.5 12 20C14 18.5 17 18 20.5 18V4.5C17 4.5 14 5 12 6.5ZM12 6.5V20"/></svg><span><b>Como se joga</b><small>Abre aqui, sem sair do jogo</small></span><i aria-hidden="true">›</i></button>`;

  let soltas = null; // as regras de um jogo de celular só, que não tem sala
  let aberta = 0; // no guia em partes, a que está aberta

  /**
   * O que o jogo ensina: um HTML só ("Como se joga"), ou o guia em partes, [{ nome, html }], que viram abas. É igual para todo
   * mundo, e nunca fala da partida. Já têm estilo aqui: h3, p, b, ol (passos), ul, table, dl (pergunta e resposta) e
   * <ul class="pecas"> (um desenho em <i> e o texto em <span>).
   */
  function ensino() {
    const e = sala ? sala.ensina : soltas;
    if (e !== undefined) return typeof e === 'function' ? e() : e;
    const j = window.IGOTECA_JOGOS && acha(sala.id);
    return j ? `<ol>${j.passos.map((p) => `<li>${esc(p)}</li>`).join('')}</ol>` : '';
  }

  /** `daMesa`: veio do painel, e o "‹" volta para ele. */
  function abreRegras(daMesa, qual = 0) {
    if (sala && sala.ensina === undefined && !window.IGOTECA_JOGOS) {
      abreFolha(`${cabeca('Como se joga', 'painel')}<p class="leve">Abrindo as regras…</p>`, 'abrindo regras');
      const aindaAqui = () => tela && tela.nome === 'abrindo regras' && sala;
      carregaJogos().then(() => { if (aindaAqui()) abreRegras(daMesa, qual); }, () => {
        if (aindaAqui()) abreFolha(`${cabeca('Como se joga', 'painel')}<p>Não deu para abrir as regras. Confira a internet.</p><div class="pilha"><button class="botao" data-faz="regras">Tentar de novo</button></div>`, 'erro');
      });
      return;
    }
    const tudo = ensino();
    if (!tudo) return;
    const partes = Array.isArray(tudo) ? tudo : null;
    aberta = qual;
    abreFolha(`
      ${cabeca('Como se joga', daMesa ? 'painel' : '')}
      ${partes ? `<div class="fichas"><div role="tablist" aria-label="Partes do guia">${partes.map((p, i) => `<button role="tab" aria-selected="${i === qual}" ${i === qual ? '' : 'tabindex="-1"'} data-faz="trecho" data-id="${i}">${esc(p.nome)}</button>`).join('')}</div></div>` : ''}
      <div class="regras" ${partes ? 'role="tabpanel"' : ''}>${partes ? partes[qual].html : tudo}</div>`,
    `regras ${qual}`, null, `lendo${partes ? ' guia' : ''}`);
    tela.daMesa = daMesa;
    folha.scrollTop = 0; // cada parte começa do alto
  }

  /** Troca a parte do guia. O teclado continua nas abas. */
  function abreParte(i) {
    abreRegras(tela && tela.daMesa, i);
    folha.querySelector('[role="tab"][aria-selected="true"]').focus({ preventScroll: true });
  }
  function setas(e) {
    const passo = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    const abas = passo && e.target.closest('[role="tab"]') ? folha.querySelectorAll('[role="tab"]').length : 0;
    if (abas) abreParte((aberta + passo + abas) % abas);
  }

  /** Um jogo de celular só diz as regras dele durante a partida, e tira (null) na tela inicial, que já tem. */
  function regras(html) {
    soltas = html || null;
    mostraAba();
  }

  // ---------------------------------------------------------------- lembrete

  let relogioAviso = 0; // diferente de zero: o aviso que está na tela some sozinho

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
    relogioAviso = some ? setTimeout(() => { escondeLembrete(); mudou(); }, some) : 0;
  }
  function escondeLembrete() {
    clearTimeout(relogioAviso);
    relogioAviso = 0;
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
      if (!j || !v || !v.goto || v.goto.id !== g.id || dispensados.has(g.id) || relogioAviso) { esquece(); return; }
      avisa(`A mesa foi para ${esc(j.nome)}`, `<button data-faz="irTambem">Ir também</button>${FECHA}`);
      lembrete.dataset.id = g.id;
    }, esquece);
  }

  // ---------------------------------------------------------------- folhas

  let tela = null; // { nome, redesenha?, deNovo? }

  function abreFolha(html, nome, redesenha, classe = '') {
    monta();
    const parado = folha.open && tela && tela.nome === nome; // redesenho: sem animar de novo
    const y = parado ? folha.scrollTop : 0;
    const { faz, id } = (folha.open && raiz.activeElement && raiz.activeElement.dataset) || {};
    folha.className = `folha ${classe}`;
    folha.removeAttribute('style');
    const volta = (html.match(/data-volta="(\w+)"/) || [])[1];
    folha.innerHTML = `<div class="miolo${parado ? ' parado' : ''}">${html}</div><div class="sai">${volta ? `<button data-faz="${volta}">Voltar</button>` : ''}<button data-faz="fecha">Fechar</button></div>`;
    folha.scrollTop = y;
    tela = { nome, redesenha };
    if (!folha.open) { folha.showModal(); return; }
    // O redesenho apaga o botão em que o teclado estava: devolve o foco, ou lê o título da tela nova.
    const mesmo = parado && faz && [...folha.querySelectorAll('[data-faz]')].find((b) => b.dataset.faz === faz && b.dataset.id === id);
    (mesmo || folha.querySelector('#titulo')).focus({ preventScroll: true });
  }
/** `volta`: o que o "Voltar" do pé faz (sem isso, o pé só tem o "Fechar"). */
  const cabeca = (titulo, volta) => `<div class="cabeca"${volta ? ` data-volta="${volta}"` : ''}><h2 id="titulo" tabindex="-1" autofocus>${titulo}</h2></div>`;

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
  /** Os botões que o jogo põe na aba "Mesa" (encerrar a partida, por exemplo): só para quem organiza. */
  const opcoesDoJogo = () => (organizo() ? sala.opcoes() : []);
  const quantos = () => (sala ? sala.ver().gente.length : 0);
  /** 0: serve para n pessoas · positivo: quantas faltam · -1: gente demais. */
  const cabe = (j, n) => (!n ? 0 : n < j.jogadores[0] ? j.jogadores[0] - n : j.jogadores[1] != null && n > j.jogadores[1] ? -1 : 0);
  const outros = () => window.IGOTECA_JOGOS.filter((j) => !sala || j.id !== sala.id);

  /** A estante dentro do jogo, que é uma pilha de caixas: para onde a mesa vai? */
  function estante() {
    if (!sala) return false;
    if (window.IGOTECA_JOGOS) {
      desenhaEstante();
      return true;
    }
    abreFolha(`${cabeca('Qual é o próximo?')}<p class="leve">Abrindo as caixas…</p>`, 'abrindo');
    const aindaAqui = () => tela && tela.nome === 'abrindo' && sala;
    carregaJogos().then(() => { if (aindaAqui()) desenhaEstante(); }, () => {
      if (aindaAqui()) abreFolha(`${cabeca('Qual é o próximo?')}<p>Não deu para abrir as caixas. Confira a internet.</p><div class="pilha"><button class="botao" data-faz="estante">Tentar de novo</button></div>`, 'erro');
    });
    return true;
  }

  function desenhaEstante() {
    const n = quantos();
    const eraEu = organizo();
    const jogos = outros();
    const rapidas = (l) => l.sort((a, b) => a.minutos - b.minutos); // como na página: as curtas em cima
    const servem = rapidas(jogos.filter((j) => cabe(j, n) === 0));
    const fora = rapidas(jogos.filter((j) => cabe(j, n) !== 0));
    const cartao = (j, i) => {
      const f = cabe(j, n);
      const nota = f > 0
        ? `falta${f > 1 ? 'm' : ''} ${f} ${f > 1 ? 'pessoas' : 'pessoa'}`
        : f < 0 ? `até ${j.jogadores[1]} pessoas` : [j.minutos ? `${j.minutos} min` : '', temSala(j) ? '' : '1 celular só'].filter(Boolean).join(' · ');
      const info = f > 0 ? `<b>falta${f > 1 ? 'm' : ''} ${f}</b>${pouca(j.jogadores)} pessoas` : f < 0 ? `<b>até ${j.jogadores[1]}</b>pessoas` : null;
      return `<li${f ? ' class="fora"' : ''}>${caixa(j, { i, tag: 'button', classe: 'jogo', atributos: `type="button" data-faz="detalhe" data-id="${esc(j.id)}" aria-label="${esc([j.nome, nota].filter(Boolean).join(', '))}"`, info })}</li>`;
    };
    abreFolha(`
      ${cabeca('Qual é o próximo?')}
      <div class="pilha">${servem.length > 1 ? `<button class="botao vermelho" data-faz="sorteia">${DADO} Escolhe um pra gente</button>` : ''}
      ${organizo() ? '<button class="botao claro casa" data-faz="casa">Voltar todo mundo para a Igoteca</button>' : ''}</div>
      ${servem.length ? `<h3 class="titulinho">Para ${n === 1 ? '1 pessoa' : `${n} pessoas`}</h3><ul class="caixas">${servem.map(cartao).join('')}</ul>` : ''}
      ${fora.length ? `<h3 class="titulinho">${servem.length ? 'Com outra turma' : 'Na pilha'}</h3><ul class="caixas">${fora.map((j, i) => cartao(j, i + servem.length)).join('')}</ul>` : ''}`,
    'estante', () => { if (quantos() !== n || organizo() !== eraEu) desenhaEstante(); });
  }

  function fichinha(j) {
    const n = quantos();
    const f = cabe(j, n);
    const dados = [textoGente(j.jogadores), j.minutos ? `${j.minutos} min` : '', temSala(j) ? 'cada um no seu celular' : '1 celular só'].filter(Boolean);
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
    abreFolha(`${cabeca('Que tal esse?', naIgoteca() ? '' : 'estante')}<div class="janela">${capa(j)}</div>${fichinha(j)}<div class="pilha">${botaoLevar(j)}</div>`, 'detalhe', () => { if (situacao() !== antes) detalhe(id); }, 'aberto');
    folha.style.cssText = cores(j);
  }

  /** Para a ficha da página da Igoteca: esta mesa pode ir para o jogo? O que dizer, se não puder ou faltar gente. */
  function podeLevar(id) {
    const j = acha(id);
    const v = sala && sala.ver();
    if (!j || !v || !v.eu) return null;
    const n = v.gente.length;
    const f = cabe(j, n);
    if (f < 0) return { pode: false, nota: `Vocês são ${n}, e esse jogo vai até ${j.jogadores[1]}.` };
    if (!organizo()) return { pode: false, nota: `Quem leva a mesa é ${v.host ? v.host.name : 'quem organiza'}. Mostre a tela e combinem.` };
    const so = !temSala(j);
    const falta = f > 0 ? `${n === 1 ? 'Por enquanto só tem você' : `Vocês são ${n}`}: falta${f > 1 ? 'm' : ''} ${f} para jogar.` : '';
    return { pode: true, texto: so ? 'Jogar neste celular' : 'Levar a mesa toda', nota: falta || (so ? 'Esse jogo usa só o seu celular. Os outros recebem um aviso.' : '') };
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
      <div data-resultado role="status"><p class="suspense">Puxando uma caixa…</p></div>`, 'sorteio');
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

  /**
   * Onde cabe o nome de quem está no ângulo `a`, sem cair no tampo: em cima de quem está na metade de cima, embaixo dos
   * outros. --g: quanto ele pode ir na direção da mesa; --w: a largura toda, até a beira da tela. Em cqi, 1% do palco: o
   * raio do tampo é 34, e as pessoas ficam a 41,5 do centro, como no CSS.
   */
  function lugarDoNome(a, d) {
    const x = Math.abs(41.5 * Math.sin((a * Math.PI) / 180));
    const y = -41.5 * Math.cos((a * Math.PI) / 180);
    const cima = y < 0;
    const lado = `${cima ? ' cima' : ''}${x > 1 && a > 180 ? ' esq' : ''}`;
    if (x < 1) return { lado, estilo: '--g:26cqi;--w:52cqi' }; // no meio, a largura é toda dele
    const h = Math.abs(y) + d / 2 + 1.8 - (cima ? 0 : 3.4); // embaixo, conta a espessura clara da mesa
    const mesa = Math.sqrt(Math.max(0, 34 * 34 - h * h)) + 1; // até onde o tampo vai, na altura do nome
    const g = Math.min(16, x - mesa);
    return { lado, estilo: `--g:${g.toFixed(1)}cqi;--w:calc(50vw - 6px - ${(x - g).toFixed(1)}cqi)` };
  }

  /** A mesa com a capa no meio e as pessoas em volta. `gente`: [{ name, eu, a }], e `a` é o avatar, se a sala sabia. */
  function palco(jogo, gente) {
    const n = gente.length;
    const d = n <= 8 ? 13 : n <= 12 ? 11 : 8.6;
    // Com 4, 7 e 8 a roda gira meio lugar: ninguém fica bem ao lado da mesa, onde o nome teria menos espaço.
    const gira = n === 4 || n === 7 || n === 8 ? 180 / n : 0;
    return `
      <div class="palco" style="--d:${d}cqi">
        <div class="tampo"><svg class="anel" viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="15.9155"/></svg></div>
        <div class="carta"><div class="capa-moldura">${capa(jogo)}</div></div>
        <ul class="gente">${gente.map((p, i) => {
          const a = (360 * i) / n + gira;
          const { lado, estilo } = lugarDoNome(a, d);
          return `<li class="${p.eu ? 'eu' : ''}${lado}" style="--a:${a}deg;--i:${i};--c:${CORES[i % CORES.length]};${estilo}">${bolinha(p.name, p.a)}${n <= 8 ? `<span>${esc(p.name)}</span>` : ''}</li>`;
        }).join('')}</ul>
      </div>`;
  }

  /** O /avatar.js chegou com a cena já aberta: troca as iniciais, sem recomeçar as animações. */
  function pintaCena() {
    const { gente } = partida || viagem || {};
    if (!window.Avatar || !gente || !cena || !cena.open) return;
    cena.querySelectorAll('.gente li > i').forEach((el, i) => {
      if (!gente[i] || !gente[i].a || el.className) return;
      el.className = 'rosto';
      el.innerHTML = rosto(gente[i].a);
    });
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
      const gente = v.gente.map((p) => ({ name: p.name, eu: p.id === v.eu.id, a: avatarDe(v, p.id) }));
      partida = { id: g.id, g, j, quem, souEu, gente, foi: false };
      if (navigator.vibrate) navigator.vibrate([20, 60, 30]);
      const fez = j === IGOTECA ? (souEu ? 'Você chamou todo mundo para a' : `${esc(quem)} chamou todo mundo para a`) : souEu ? 'Você puxou da pilha' : `${esc(quem)} puxou da pilha`;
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
    if (t.gente.some((p) => p.a)) buscaAvatar();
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
    if (b) pessoa(b.dataset.mesaPassa);
  });

  const acoes = {
    fecha: () => desce(folha, () => folha.close()),
    regras: () => abreRegras(true),
    trecho: (b) => abreParte(Number(b.dataset.id)),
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
    pessoa: (b) => pessoa(b.dataset.id),
    passaMesmo(b) {
      folha.close();
      try { sala.passa(b.dataset.id); } catch (e) { avisa(esc(e.message), '', 4000); }
    },
    voto(b) {
      const p = todos(sala.ver()).find((x) => x.id === b.dataset.id);
      if (!p) return;
      try {
        if (!sala.votos.da(p.id, !!b.dataset.sim)) return; // a folha se redesenha com o voto
        folha.close();
        avisa(`<b>${esc(p.name)}</b> saiu da mesa.`, '', 4000);
      } catch (e) {
        folha.close();
        avisa(esc(e.message), '', 4000);
      }
    },
    opcao(b) {
      const o = opcoesDoJogo().find((x) => x.texto === b.dataset.id);
      folha.close();
      if (o) o.faz();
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
      leva(j, v.goto.code, { cria: fuiEu(v.goto), quem: puxou ? puxou.name : 'a mesa', nome: v.eu.name, gente: [{ name: v.eu.name, eu: true, a: avatarDe(v, v.eu.id) }], ts: v.goto.ts }, 0);
    },
    dispensa() {
      if (lembrete.dataset.id) dispensados.add(lembrete.dataset.id);
      fechaAvisoVolta();
      escondeLembrete();
      mudou(); // pode ter outro aviso esperando
    },
    painel,
    convite,
  };

  // Toque duplo: o primeiro abre, troca ou fecha a folha, e o segundo cairia no que apareceu embaixo do
  // dedo ("Votar" viraria "Desfazer meu voto"). Logo em seguida e no mesmo lugar, o segundo não conta.
  let toque = null;
  window.addEventListener('click', (e) => {
    const antes = toque;
    toque = { x: e.clientX, y: e.clientY, em: e.timeStamp, meu: !!raiz && e.target === raiz.host };
    if (!antes || !(antes.meu || toque.meu) || !e.detail) return; // detail 0 é teclado, que não tem lugar
    if (toque.em - antes.em > 450 || Math.hypot(toque.x - antes.x, toque.y - antes.y) > 24) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);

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

  window.Mesa = { capa, CAPAS_CSS, caixa, cores, CAIXAS_CSS, arrasta, desce, pilhaDePartidas, figura, podeLevar, leva: (b) => { monta(); acoes.leva(b); }, conecta, desconecta, convite, regras, comoSeJoga: () => abreRegras(), estante, sorteio, botao, botaoPassa, passa: pessoa, recebe, chegada, detalhe, vai: acoes.irTambem, jaVi: marcaVisto, CORES, inicial, qrMatriz };

  try { abreChegada(); } catch (e) { console.error(e); fechaCena(); }
})();
