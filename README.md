# Igoteca

Ludoteca virtual com os jogos de mesa que fui digitalizando. Site estático no GitHub Pages
(`https://igorcruzf.github.io/`), sem build.

Para incluir um jogo novo, acrescente uma entrada em `jogos.js` (nome, link, quantas pessoas,
se é 1 celular só ou cada um no seu, cooperativo ou competitivo) e uma capa em `style.css`
(`.capa-<id>`).

Os jogos online usam a [biblioteca de salas](https://github.com/igorcruzf/academia_boardgame_backend)
para que ninguém perca a sala ao fechar a aba.

Rodar localmente: `python -m http.server 4173` e abrir `http://localhost:4173`.
