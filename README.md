# Igoteca

Ludoteca virtual com os jogos de mesa que fui digitalizando. Site estático no GitHub Pages
(`https://igorcruzf.github.io/`), sem build.

Para incluir um jogo novo, acrescente uma entrada em `jogos.js` (nome, link, quantas pessoas,
quantos minutos dura, se é 1 celular só ou cada um no seu, cooperativo ou competitivo) e uma capa
em `mesa.js` (`.capa-<id>`). O passo a passo inteiro, do primeiro arquivo ao teste, está em
[NOVO-JOGO.md](NOVO-JOGO.md).

## A Mesa (`mesa.js`)

Um arquivo que todos os jogos carregam de `/mesa.js`. Ele dá a cada jogo o QR code da sala, a
estante ("Trocar de jogo"), o sorteio e a troca de jogo com a mesa inteira: quem organiza escolhe,
todos os celulares mostram a mesma cena e abrem o próximo jogo já na mesma sala, sem digitar nada.

Na página da Igoteca, `turma.js` abre a mesa da turma: uma sala comum (`vendor/salas.js`, copiada da
biblioteca de salas) sem regras de jogo. A turma se junta ali, "Jogar" leva todo mundo, e "Voltar todo
mundo para a Igoteca", na aba "Mesa" de cada jogo, traz de volta para a mesma mesa. Cada jogo continua
com a sua própria sala; o aparelho lembra de que mesa ela veio (`igoteca:casas` no `localStorage`).

Para um jogo novo participar:

1. `<script src="/mesa.js"></script>` no `<head>`, antes do jogo.
2. `Mesa.conecta(id, room, { convite: url })` ao abrir a sala e `Mesa.desconecta()` ao fechar
   (`room` é uma `Salas.Room`). Daí em diante a aba "Mesa" aparece sozinha na borda da tela, em
   qualquer momento da partida: ver quem está, convidar, trocar de jogo, voltar para a Igoteca, passar a
   organização e votar para tirar quem foi embora. O jogo não precisa de uma lista de pessoas só para isso.
3. Ao carregar, `Mesa.recebe(id, { cria, entra, erro })` põe na sala nova a turma que veio de outro
   jogo, e devolve `null` se ninguém veio. Se quem trocou de jogo sumir, outra pessoa abre a sala.
4. Opcional: `Mesa.convite()` e `Mesa.botao(classe)` para ter os mesmos botões dentro do jogo. Em
   `Mesa.conecta`, `nota: (id) => 'time vermelho'` escreve ao lado do nome da pessoa, e
   `opcoes: () => [{ texto: 'Encerrar a partida', faz }]` põe botões do jogo no fim da aba.
5. Se a aba tapar algo importante, o CSS do jogo muda a altura dela com `--mesa-aba-topo` e
   `--mesa-aba-base` no `:root`.

O que é de todos os jogos fica em `mesa.js`; o jogo só diz como abrir a própria sala. Quem chega pelo
convite de um jogo recebe também a mesa de onde ele veio (`?mesa=`), para saber voltar.

Os jogos funcionam sem esse arquivo, então use sempre `if (window.Mesa)`. O teste com cinco celulares
passando por todos os jogos é `lib/e2e/mesa.e2e.mjs`, o da mesa na Igoteca é `lib/e2e/turma.e2e.mjs`,
o da aba em todos os jogos é `lib/e2e/aba.e2e.mjs` e o dos casos difíceis da volta é `lib/e2e/volta.e2e.mjs`,
no repositório da biblioteca de salas.

Os jogos online usam a [biblioteca de salas](https://github.com/igorcruzf/academia_boardgame_backend)
para que ninguém perca a sala ao fechar a aba.

Rodar localmente: `python -m http.server 4173` e abrir `http://localhost:4173`.
