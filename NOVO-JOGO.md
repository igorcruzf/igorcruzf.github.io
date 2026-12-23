# Como fazer um jogo novo para a Igoteca

Guia para quem vai digitalizar mais um jogo, pessoa ou IA. Vale ler inteiro antes de começar: quase
tudo aqui veio de algo que deu errado antes. O exemplo mais recente e completo é o
[Kraken](https://github.com/igorcruzf/kraken). Se este guia e o código discordarem, vale o código, e o
guia precisa de conserto.

Os repositórios ficam lado a lado na mesma pasta: um por jogo, este aqui (a Igoteca) e o
`academia_boardgame_backend` (biblioteca de salas, retransmissor e testes com celulares simulados). O
`academia_boardgame` é feito de outro jeito e não serve de modelo.

O caminho:

1. Confirmar o jogo, o nome, o tema e o conteúdo (seção 1).
2. Copiar a base do Kraken (3) e escrever as regras com testes (4).
3. Fazer as telas (5) e ligar a Mesa (6).
4. Jogar partidas inteiras com celulares simulados (7).
5. Pôr na estante (8), passar pela revisão de quem não escreveu e deixar a pessoa jogar (9).
6. Publicar, só quando ela pedir (10).

## 1. Antes do código

1. **Confirme que jogo é.** Devolva em uma linha como se joga ("é aquele em que…?") e espere o sim. Um nome
   parecido já fez um jogo inteiro ser construído no lugar do outro.
2. **Leia as regras inteiras** e liste o que o celular precisa fazer. O resto é da mesa.
3. **Combine nome e tema.** Sugira três ou quatro. Nome, desenhos, textos e listas de palavras são próprios. O
   jogo original só aparece em `baseadoEm` (na estante) e no README. Não copie a lista oficial de palavras nem
   frases do manual.
4. **Se a pessoa mandou conteúdo** (palavras, cartas), use o dela inteiro, e avise do que corrigiu na grafia.
5. **Pergunte quantos celulares**: um por pessoa (o normal), um só para a mesa, ou os dois jeitos.
6. **Escolha a cara do jogo**: uma ideia visual que venha do tema, cores e letras próprias. Os jogos não se
   parecem entre si, de propósito.

Pergunte de uma vez só. O que vem abaixo já está decidido e não precisa ser perguntado de novo.

## 2. Decisões que valem para todos os jogos

**O jogo é presencial.** Todo mundo está em volta da mesma mesa, conversando.

- O celular não pede para digitar, tocar ou confirmar o que já foi dito em voz alta. No Kraken, o capitão
  fala a dica e o número, e o app não sabe quais foram.
- O celular guarda segredo, sorteia, marca o tempo e conta pontos. Não faz pela mesa o que ela faz
  conversando (de quem é a vez de falar, se a dica valeu, quais respostas são iguais).
- Se o original se joga mostrando algo (uma placa, uma carta), o celular vira esse objeto.
- Uma pessoa confirmando basta. Nada de "todos prontos?".
- Se também fizer sentido jogar à distância, isso é uma opção da sala de espera, e o padrão continua sendo
  "Na mesa" (`sem-eco`, `efeito-manada`).

**Na partida.**

- Quem começa, quem revela primeiro e quem fica com o papel especial reveza sozinho. O papel vai para quem
  teve menos vezes, e quem chega ou volta no meio empata com quem teve menos: sem isso, ficaria com o papel
  várias rodadas seguidas.
- O tempo avisa, nunca corta. Primeiro cada pessoa lê o papel dela, depois vem a contagem 5-4-3-2-1, e só então
  o relógio anda (`oraculo`).
- Ninguém trava o jogo: quem some por mais de um minuto fica ausente, e a partida segue sem a pessoa ou outra
  assume o papel dela. Quem chega no meio entra.
- Fechar a aba não tira ninguém: quem volta continua de onde parou.

**Nas telas.**

- Feito para o celular na mão, em pé e deitado. O que importa cabe sem rolar.
- Um botão principal por tela, com o texto centralizado, dizendo o que acontece ("Cavar em BARCO"). Dois
  botões parecidos lado a lado confundem.
- Perguntas de confirmação dentro da página (`ask()`), nunca `confirm()`: navegadores dentro de outros
  apps bloqueiam. Só para o que não tem volta.
- "Como se joga" na tela inicial de todos os jogos, em poucos passos.
- Palavras comuns nos textos: "quem organiza", e não "host"; "sala", e não "lobby".
- O que foi digitado some quando a rodada vira.
- Arrastar é bem-vindo quando é o gesto natural (`ponteiro`, `efeito-manada`).

**Quem cuida da sala.**

- As opções da partida ficam na sala de espera. Quem organiza escolhe, os outros veem, e dá para começar sem
  mexer em nada.
- Lista de pessoas, tirar alguém, passar a organização e encerrar a partida ficam **só na aba Mesa**. O jogo
  não tem um "Pessoas" próprio.

## 3. Os arquivos

Site estático, sem build e sem dependências. Copie os arquivos de um jogo pronto, **menos a pasta `.git`**, e apague
o que não servir: com o `.git` junto, o jogo novo seria enviado para o repositório do antigo. O `id` do jogo (letras
minúsculas, números e hífen) é o mesmo na pasta, no repositório, no endereço, na sala e na estante. O código usa
nomes em inglês e comentários em português.

| Arquivo | De onde copiar | O que faz |
|---|---|---|
| `index.html` | `kraken` | Fontes, `og:` completo, ícone, `/mesa.js` no `<head>`, scripts com `?v=1` no fim |
| `game.js` | anexo A, `kraken` | Regras e o que cada pessoa pode ver. Roda no navegador e no Node |
| `app.js` | `kraken` | Telas, sala, início. Metade é igual em todos (seção 5) |
| `palavras.js`, `cartas.js`… | `kraken` (com temas) ou `oraculo` | Conteúdo, fácil de editar à mão |
| `desenho.js` | escreva, se precisar | Desenhos em SVG, quando são muitos |
| `style.css` | escreva | É o que dá a cara do jogo. Do `kraken`, aproveite a arrumação da partida em cada tamanho de tela e o que o `app.js` copiado usa: `#toast` e `#toast.show` (sem eles o aviso nunca some) e `.ask-dialog` |
| `vendor/salas.js` | `academia_boardgame_backend/lib/dist/salas.js` | Biblioteca de salas. Não edite a cópia |
| `dev-server.js`, `package.json`, `.gitignore` | `kraken` | `npm start` e `npm test` |
| `test/game.test.js` | `kraken` | Partidas inteiras só com as regras |
| `og.png` | faça um (anexo C) | Prévia do link: 1200 × 630, até uns 200 KB |
| `README.md` | `kraken` | Regras, como funciona, arquivos, como rodar |

Quando precisar de algo que o Kraken não tem:

| Preciso de… | Veja |
|---|---|
| escrever em segredo e comparar na mesa | `sem-eco`, `efeito-manada` |
| papéis secretos e votação | `noite-feliz`, `impostor` |
| dois times trabalhando ao mesmo tempo | `cifra` |
| arrastar | `ponteiro` (`mostrador.js`), `efeito-manada` |
| contagem e cronômetro | `oraculo` |
| um celular só para a mesa, sem sala | `duvido`: basta carregar `/mesa.js`, que mostra o caminho de volta para a turma |
| os dois jeitos no mesmo jogo | `impostor`, `ponteiro`, `termometro`: `um-celular.html` é uma página à parte, com um link na tela inicial |

**Conteúdo** é metade do jogo:

- Coisas conhecidas no Brasil inteiro. Se metade da mesa nunca ouviu falar, sai.
- Bastante para muitas noites: o Oráculo tem 555 palavras, o Efeito manada 493 perguntas, o Kraken 759 palavras
  em 14 temas. A sala lembra o que já saiu e só repete quando acabar.
- Nome composto mantém o espaço ("One Piece").
- Um teste procura repetidas (sem acento, sem maiúscula) e compridas demais para a tela.

## 4. As regras (`game.js`)

Não há servidor com a partida. Ela é um **log de eventos** que todos os celulares guardam e aplicam na mesma
ordem, chegando ao mesmo estado. O README do
[`academia_boardgame_backend`](https://github.com/igorcruzf/academia_boardgame_backend) explica a biblioteca.
O jogo entrega `{ id, version, maxPlayers, setup, apply }`; o anexo A é um esqueleto que funciona.

- **Mesmo evento, mesmo resultado, em qualquer celular.** Sorteio só com `ctx.random()`, `ctx.randomInt(n)` e
  `ctx.shuffle(lista)`. Nada de `Date.now()`, `Math.random()` ou `localStorage` dentro de `apply`.
- **Nunca recuse uma ação pelo horário dela.** Cada celular tem um relógio, e eles discordam. Tempo é para
  mostrar na tela; quem encerra é uma ação.
- **Toda ação leva `step`**, um número que sobe a cada fase. Ação com `step` velho é recusada. É o que impede
  dois toques ao mesmo tempo de valerem por dois.
- **Mande o estado desejado**, não "inverta": `{ aceito: true }`.
- **Para recusar, lance um erro.** O estado volta ao que era, e quem tocou vê a mensagem. Nos eventos com `$` (a
  tabela abaixo), nunca: a biblioteca desfaz o evento, e a pessoa não consegue entrar, sair ou voltar. Trate os
  cinco antes do `default`.
- **Segredo se esconde na tela.** O estado vai para todos; `viewFor(estado, eu, roster, isOnline)` devolve só o
  que a pessoa pode ver. As telas usam só isso.
- **Estado pequeno**, só com objetos, listas, textos e números: a partida inteira é refeita a cada evento. Gesto
  que se repete muito espera a mão parar antes de virar evento (`AIM_MS`, no `kraken`).
- **`version`** sobe quando a regra ou o conteúdo muda. Se o sorteio depende da lista, tire a versão da própria
  lista (`bankPrint`, no `oraculo` e no anexo A): um número mudado à mão é fácil de esquecer. Quem está com versão
  diferente da de quem criou a sala vê "Recarregar". Sala aberta antes de uma publicação não se conserta assim: a
  turma cria outra.

Criar a sala chama `setup`. O que acontece com as pessoas depois disso também chega em `apply`:

| Evento | O que houve | O que o jogo costuma fazer |
|---|---|---|
| `$join` | `ev.by` entrou, talvez com a partida rolando | dar lugar, time, cor |
| `$leave` | `ev.data.player` saiu, ou a mesa tirou | tirar das listas e seguir, se era a vez dela |
| `$away` | `ev.data.player` está há um minuto sem sinal | não esperar por ela |
| `$back` | `ev.by` voltou | devolver o lugar |
| `$rename` | `ev.by` trocou de nome | nada |

**Ausente não é quem saiu.** Celular com a tela apagada fica ausente em um minuto e volta sozinho. Não espere por
essa pessoa, mas também não a tire. Se ela tinha um papel importante, deixe outra assumir (`helm`, no `kraken`). Com
a mesa pequena pode não sobrar quem assuma: mostre a saída na própria tela (`stuck`, no `kraken`).

`ctx.roster` diz quem está: `present()` (participando), `active()` (com os ausentes), `list` (também quem já
saiu), `get(id)` e `host()` (quem organiza, que pode mudar no meio da partida).

## 5. As telas (`app.js` e `style.css`)

Copie o `app.js` do `kraken` e troque as telas da partida. Estas funções existem em todos os jogos e já cuidam do
que não aparece no primeiro teste (nome repetido, sala que sumiu, quem foi tirado, aba reaberta, versão antiga):
`ask`, `toast`, `act`, `roomOptions`, `openRoom`, `closeRoom`, `goHome`, `onRoomChange`, `createRoom`, `lastRoom`,
`resumeView`, `claimView`, `homeView`, `render`, `keepAwake` e o bloco "início", no fim do arquivo.

- A tela inteira se redesenha a cada novidade da sala. O que a pessoa está digitando mora em `S.drafts`, o foco
  volta por `focusSelector`, e só anima o que acabou de mudar (`S.seen`).
- Todo texto que veio de alguém passa por `h()` antes de ir para o HTML.
- Quando a fase muda, os botões da partida ignoram toques por 700 ms (`S.busyUntil`, em `render`). O botão embaixo
  do dedo já é outro: um toque duplo em "Cavar" começava a partida seguinte, e bastava outra pessoa encerrar a fase
  um instante antes do seu toque. Botão novo entra nessa regra sozinho; a lista `ANYTIME` diz os que não esperam.
- `document.documentElement.dataset.screen` diz ao CSS em que tela está: `home`, `lobby`, `game` ou `end`.
- Todos os jogos dividem o mesmo `localStorage`: toda chave começa com o `id` (`kraken:nome`).
- `?brokers=` e `?away=` só valem em `localhost`, para testes.

Os testes que passam por todos os jogos procuram estes nomes. Não mude:

- `#app`, `[data-draft="name"]`, `form[data-form="home"] button[type="submit"]` e `[data-action="share"]`;
- `[data-action="start"]`, que só existe na tela de quem organiza e começa a partida com cinco pessoas sem mexer
  em nenhuma opção;
- o nome de todo mundo na sala de espera.

Tamanhos em que tudo precisa caber, sem rolar durante a partida:

| Tela | Tamanho |
|---|---|
| celular comum, com a barra do navegador | 390 × 664 |
| celular pequeno | 360 × 560 |
| celular deitado | 780 × 340 |
| computador | 1280 × 800 |

- Em pé, o botão da vez fica no rodapé (`.dock`). Deitado e no computador, duas colunas.
- Altura com `100dvh`, e `100vh` antes, para navegador antigo. Bordas com `env(safe-area-inset-…)`.
- Segredo só aparece quando a pessoa pede, e dá para esconder de novo.
- A letra diminui conforme a palavra (`widthOf` e `.pal`, no `kraken`).
- Letra enfeitada só no título: o código da sala e as palavras precisam ser fáceis de ler.
- Time e tipo de carta têm ícone ou nome, além da cor.
- Botão com uns 44 px de altura, foco visível, `aria-label` em botão de ícone e `prefers-reduced-motion`.

## 6. A Mesa (`/mesa.js`)

A aba "Mesa" aparece sozinha na borda da tela: quem está, convite com QR code, trocar de jogo levando a turma,
voltar para a Igoteca, passar a organização e votar para tirar alguém. O [README](README.md) explica as peças. O
jogo chama:

```js
if (window.Mesa) Mesa.conecta(GAME.id, room, {
  convite: inviteUrl(room.code),
  nota: (id) => 'time vermelho', // opcional: ao lado do nome. Nunca um segredo
  opcoes: tableOptions,          // opcional: () => [{ texto: 'Encerrar a partida', faz }]
});
if (window.Mesa) Mesa.desconecta(); // ao fechar a sala

// Ao carregar: a turma que veio de outro jogo. Se ninguém veio, devolve null, e o jogo desenha a tela inicial
if (!window.Mesa || !Mesa.recebe(GAME.id, { cria, entra, erro })) render();

Mesa.convite();             // na sala de espera: abre o convite com QR code
Mesa.botao('btn btn-line'); // no fim: o HTML do botão "Trocar de jogo"
```

- Chame `room.subscribe` do jogo **antes** de `Mesa.conecta`: a Mesa lê o estado que o jogo acabou de montar. O
  `room.start()` vem depois dos dois.
- Sempre com `if (window.Mesa)`. Rodando sozinho (`npm start`), o jogo não tem a Mesa.
- **Quem filtra as `opcoes` é o jogo.** A Mesa mostra a todo mundo, a qualquer hora, o que vier ali. Devolva `[]` para
  quem não organiza e fora da partida (`tableOptions`, no `kraken`).
- A aba ocupa 32 px na borda direita e não pode tapar nada. Se tapar, mude o lugar dela no `:root` do jogo, sempre
  com as duas variáveis (`--mesa-aba-topo: 50px; --mesa-aba-base: auto;` conta a partir do alto), e deixe uma folga
  na borda.
- O que serve para todos os jogos entra em `mesa.js`, não em cada jogo.

## 7. Testes

**Regras**, em cada jogo: `npm test`, sem navegador. A função `table` de `kraken/test/game.test.js` monta uma mesa
de mentira. Além das regras do manual, teste:

- partidas inteiras ao acaso, em todos os tamanhos de mesa: sempre terminam, com as contas certas;
- `viewFor` não entrega o segredo a quem não pode ver;
- duas pessoas confirmando juntas contam uma vez;
- gente sumindo, saindo e chegando em cada fase.

**Celulares simulados**, no `academia_boardgame_backend`. `lib/e2e/mesa-util.mjs` sobe a Igoteca, os jogos e um
retransmissor local, e abre um navegador por pessoa. Escreva `lib/e2e/<id>.e2e.mjs` a partir do `kraken.e2e.mjs`:
partidas inteiras em cada modo, mesa pequena, alguém que fecha a aba e volta, alguém que some (`&away=4` encurta a
espera). O `fits()` dele fotografa a partida nos três tamanhos de celular, e o `layout()` mede o que rola, o que corta e
o que fica debaixo da aba. O `layout()` procura as peças do Kraken (`.mar`, 25 `.ilha`, `.pal`): troque pelas do seu
jogo. Meça também no tamanho do computador, e fotografe a espera e o fim.

```bash
npm install && npm run build
node lib/e2e/<id>.e2e.mjs ..
```

Se o Playwright não achar o navegador, ponha o caminho de um Chromium depois do `..` ou em `CHROME_PATH`.

Olhe as fotos em `test-results/<id>/`, uma por uma. O teste passa com tela feia.

**Todos os jogos**: `mesa`, `aba` e `lider` levam uma turma de cinco por todos os jogos com sala; `turma` e `volta`
testam a mesa da Igoteca e passam só por alguns. O preparo do Academia está no topo de `mesa.e2e.mjs`. Para rodar mais
de um ao mesmo tempo, dê uma porta a cada um; cada teste usa a porta `MESA_PORTA` e a quatro números abaixo dela.

```bash
ACADEMIA_DIST=<pasta> MESA_PORTA=4105 node lib/e2e/aba.e2e.mjs ..
```

## 8. Na estante

Outra pessoa, ou outra sessão, pode estar mexendo aqui. Veja `git status` antes, e não desfaça nem inclua no commit
o que não é seu.

Neste repositório:

1. `jogos.js`: um bloco novo no fim. Os campos estão explicados no topo do arquivo. A estante só oferece o jogo se a
   mesa couber em `jogadores`. Categoria nova só se nenhuma servir.
2. `mesa.js`: a capa em `capa(j)` e o estilo em `CAPAS_CSS`, com medidas em `cqi` (a mesma capa aparece de
   110 a 520 px de largura). Confira nos dois extremos.
3. A fonte da capa entra em `FONTES` (`mesa.js`) e no `<link>` do `index.html`.

No `academia_boardgame_backend`:

4. O jogo entra nas listas de `aba`, `lider` e `mesa` (nesta, antes do `oraculo`, que precisa continuar por último), e
   o número de jogos sobe em `turma`. Em `aba` há uma segunda lista, a dos jogos com "Encerrar a partida" nas
   `opcoes`: o botão tem esse texto e pergunta com `ask()`. Jogo de um celular só fica fora das listas; só muda o
   número em `turma`.
5. O teste novo entra na lista de comandos do README.

## 9. Revisão e ensaio

**Revisão**: quem escreveu não aprova o próprio trabalho. Uma pessoa ou um agente separado faz uma rodada curta,
atrás de segredo na tela errada, dois toques ao mesmo tempo, gente que some ou chega no meio, tela pequena e deitada,
texto confuso e regra diferente do manual. Conserte o que for real e rode os testes de novo.

**Ensaio**: antes de publicar, a pessoa joga no computador dela, com celulares simulados completando a mesa. O anexo B
tem o script. Os simulados só agem quando mandam.

A sala só funciona em `https` ou em `localhost`: abrir no celular o endereço IP do computador não serve de teste.

## 10. Publicar

Nada vai para o ar sem a pessoa pedir. "Commita" é só o commit, e terminar o trabalho não é pedido.

```bash
git init -b main
git add .
git commit -m "<Nome>: primeira versão"
gh repo create igorcruzf/<id> --public --description "<uma linha>" --source . --remote origin --push
gh api -X POST repos/igorcruzf/<id>/pages -f "source[branch]=main" -f "source[path]=/"
gh api repos/igorcruzf/<id>/pages/builds/latest --jq .status    # espere "built"
```

1. Primeiro o jogo novo, no ar e conferido. Depois a Igoteca, com o bloco em `jogos.js` e a capa, que aponta para ele.
2. Se o jogo usa algo que acabou de entrar em `mesa.js` (a capa não conta), essa parte vai antes dele, num commit sem o
   bloco de `jogos.js`, e continua funcionando com os jogos antigos.
3. Nas próximas versões, suba o número de `?v=` de cada arquivo mudado no `index.html`: o navegador guarda o antigo
   por uns 10 minutos.
4. Abra o endereço publicado e entre com dois celulares.

## 11. O que já deu errado

No jogo:

- **Regra que recusava pelo relógio**: o celular adiantado não conseguia mais marcar nada.
- **Pedir para digitar o que já foi falado**: ninguém quer.
- **O mesmo time revelava sempre primeiro**, e o outro respondia já sabendo.
- **O cronômetro corria antes de a pessoa ler o papel dela.**
- **Tela bloqueada**: o celular dorme, a conexão cai sem avisar, e a pessoa volta no meio de outra fase. Teste.
- **Mesmo nome em outro aparelho**: a sala pergunta "é você?". O jogo precisa ter essa tela (`claimView`).

Na tela:

- **`confirm()` do navegador**: não aparece em link aberto dentro de outro app, e o botão parece quebrado.
- **`<li>` com `display: flex` e negrito dentro**: cada pedaço do texto vira uma coluna. Aconteceu no "Como se
  joga".
- **Aviso flutuante em cima dos botões**: fica no alto, longe do botão da vez, e some sozinho ou tem um × que funciona.
  O que ele dizia continua na aba.
- **`dialog.close()` só avisa depois**: fechar uma folha e mudar a sala no mesmo toque abria a folha de novo.
- **Folha que é só um `<div>` fica embaixo da aba Mesa**, e a aba tapava os botões da direita. Use `<dialog>` com
  `showModal()`, ou deixe uns 20 px de folga desse lado.
- **Grade com linha `auto` em tela baixa**: as linhas encolhem e ficam uma em cima da outra. Use `max-content` e dê
  nome às áreas.
- **`[data-x]` também pega o atributo vazio.** Compare o valor: `[data-x="1"]`.

No teste:

- **Só ver em 390 px de largura**: quebrou em 360 × 560 e deitado.
- **Abrir local sem `?brokers=`**: a sala vai para a rede de verdade.
- **Dois testes na mesma porta**: o segundo nem começa.

## Lista final

- [ ] `npm test` passa, com partidas inteiras em todos os tamanhos de mesa
- [ ] teste com celulares simulados do jogo, mais `aba`, `lider`, `mesa`, `turma` e `volta`
- [ ] telas conferidas por foto nos quatro tamanhos: espera, partida e fim
- [ ] nada digitado que a mesa já falou, e uma pessoa confirmando basta
- [ ] "Como se joga", `README.md`, `og.png`, ícone, título e descrição
- [ ] procurar "kraken" na pasta nova não acha nada
- [ ] capa pequena e grande, bloco em `jogos.js`
- [ ] sem nome de pessoa, caminho de computador ou senha nos arquivos (os repositórios são públicos)
- [ ] revisão de quem não escreveu
- [ ] a pessoa jogou local

Faltou alguma coisa neste guia? Acrescente antes de terminar: o próximo jogo começa por aqui.

## Anexo A: esqueleto de `game.js`

Uma pessoa vê a palavra, a mesa tenta adivinhar conversando, e alguém marca se acertou. Tem o que todo jogo precisa:
`step`, rodízio, sorteio sem repetir, versão tirada da lista e segredo escondido em `viewFor`.

```js
// <Nome> — regras. Conte aqui como se joga, em um ou dois parágrafos.
(function (root) {
  'use strict';

  const RULES = 1; // suba quando os mesmos eventos passarem a dar outro resultado
  const MIN_PLAYERS = 3;
  const MAX_PLAYERS = 12;

  class GameError extends Error {}
  const fail = (msg) => {
    throw new GameError(msg);
  };

  /** Número que muda com o conteúdo: com outra lista, o mesmo sorteio daria outra palavra. */
  function bankPrint(words) {
    let h = 0;
    for (const w of words) for (let i = 0; i < w.length; i++) h = (h * 31 + w.charCodeAt(i)) >>> 0;
    return h % 100000;
  }

  function definition(words) {
    function next(st, phase) {
      st.phase = phase;
      st.step += 1;
    }

    /** Uma palavra que ainda não saiu nesta sala; quando acabam, recomeça. */
    function draw(st, ctx) {
      if (st.used.length === words.length) st.used = [];
      const left = words.filter((w) => !st.used.includes(w));
      const word = left[ctx.randomInt(left.length)];
      st.used.push(word);
      return word;
    }

    /** Rodada nova: o papel vai para quem teve menos vezes. */
    function deal(st, ctx) {
      const times = (p) => st.turns[p.id] || 0;
      const who = ctx.roster.present().reduce((a, b) => (times(b) < times(a) ? b : a));
      st.turns[who.id] = times(who) + 1;
      st.guide = who.id;
      st.word = draw(st, ctx);
      next(st, 'play');
    }

    return {
      id: 'meu-jogo',
      version: RULES * 100000 + bankPrint(words),
      maxPlayers: MAX_PLAYERS,

      setup: () => ({ phase: 'lobby', step: 0, guide: null, word: null, points: 0, turns: {}, used: [] }),

      apply(st, ev, ctx) {
        if (ev.type === '$join' || ev.type === '$back') {
          // Empata com quem teve menos vezes: senão, quem chega no meio ficaria com o papel várias rodadas seguidas.
          const others = ctx.roster.present().filter((p) => p.id !== ev.by).map((p) => st.turns[p.id] || 0);
          if (others.length) st.turns[ev.by] = Math.max(st.turns[ev.by] || 0, Math.min(...others));
        }
        if (ev.type.startsWith('$')) return; // lugares e times também se arrumam aqui, sem nunca lançar erro

        const d = ev.data || {};
        if (d.step !== st.step) fail('Essa fase já passou.');
        const onlyHost = () => {
          if (ctx.roster.host()?.id !== ev.by) fail('Só quem organiza a sala faz isso.');
        };

        switch (ev.type) {
          case 'start':
            onlyHost();
            if (st.phase === 'play') fail('A partida já começou.');
            if (ctx.roster.present().length < MIN_PLAYERS) fail(`Precisa de pelo menos ${MIN_PLAYERS} pessoas.`);
            st.points = 0;
            return deal(st, ctx);
          case 'result': // qualquer pessoa marca, uma vez, pela mesa toda
            if (st.phase !== 'play') fail('Agora não.');
            if (d.hit) st.points += 1;
            return deal(st, ctx);
          case 'finish':
            onlyHost();
            if (st.phase !== 'play') fail('Agora não.');
            return next(st, 'end');
          default:
            fail('Ação desconhecida.');
        }
      },
    };
  }

  /** O que este celular pode mostrar. É o único lugar que decide quem vê o segredo. */
  function viewFor(st, me, roster, isOnline) {
    const host = roster.host();
    return {
      me,
      hostId: host ? host.id : null,
      phase: st.phase,
      step: st.step,
      points: st.points,
      guide: st.guide,
      word: me === st.guide || st.phase === 'end' ? st.word : null,
      players: roster.active().map((p) => ({ id: p.id, name: p.name, away: p.away, online: isOnline(p.id) })),
    };
  }

  const api = { definition, viewFor, GameError, MIN_PLAYERS, MAX_PLAYERS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MeuJogo = api;
})(typeof window !== 'undefined' ? window : globalThis);
```

## Anexo B: mesa de ensaio

Salve como `ensaio.mjs`, fora dos repositórios:

```js
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// node ensaio.mjs <pasta dos repositórios> <chromium> <id do jogo>
const util = path.resolve(process.argv[2], 'academia_boardgame_backend/lib/e2e/mesa-util.mjs');
const { ORIGIN, Q, phone, phones, codeOf } = await import(pathToFileURL(util));
const jogo = `${ORIGIN}/${process.argv[4]}/`;

const ordens = {
  /** Entram na sala; sem `sala`, a primeira pessoa cria uma. */
  async entra({ sala, nomes }) {
    for (const nome of nomes) {
      const p = await phone(nome);
      await p.goto(`${jogo}?${sala ? `sala=${sala}&` : ''}${Q}`);
      await p.fill('[data-draft="name"]', nome);
      await p.click('form[data-form="home"] button[type="submit"]');
      await p.waitForFunction(() => document.documentElement.dataset.screen !== 'home');
      sala = sala || codeOf(p.url());
    }
    return `sala ${sala}`;
  },
  toca: ({ nome, onde }) => phones.get(nome).locator(onde).first().click({ timeout: 4000 }),
  escreve: ({ nome, onde, texto }) => phones.get(nome).fill(onde, texto),
  foto: ({ nome, arquivo }) => phones.get(nome).screenshot({ path: arquivo }),
  /** O que está escrito na tela de cada um. */
  async telas() {
    const t = await Promise.all([...phones].map(async ([nome, p]) => `== ${nome}\n${await p.innerText('#app')}`));
    return t.join('\n\n');
  },
};

http.createServer(async (req, res) => {
  let corpo = '';
  for await (const parte of req) corpo += parte;
  try {
    const r = await ordens[req.url.slice(1)](JSON.parse(corpo || '{}'));
    res.end(typeof r === 'string' ? r : 'ok');
  } catch (e) {
    res.writeHead(500).end(e.message);
  }
}).listen(4103, '127.0.0.1', () => console.log(`Abra ${jogo}?${Q}`));
```

```bash
MESA_PORTA=4105 node ensaio.mjs <pasta dos repositórios> <chromium> <id>
```

A pessoa abre no navegador do computador o endereço que aparece, com o `?brokers=…` junto, cria a sala e diz o
código. Daí em diante, em outro terminal (no Windows, o Git Bash):

```bash
curl -d '{"sala":"ABCD","nomes":["Bia","Caio","Duda"]}' localhost:4103/entra
curl localhost:4103/telas
curl -d '{"nome":"Bia","onde":"[data-action=\"captain\"]"}' localhost:4103/toca
curl -d '{"nome":"Bia","arquivo":"bia.png"}' localhost:4103/foto
```

No fim, pare só os programas que você abriu.

## Anexo C: prévia do link

O `og.png` é o que aparece quando alguém manda o link numa conversa. Pode ser um desenho próprio, como o do Kraken, ou
a capa da estante em 1200 × 630. Para a capa, salve como `og.mjs`, fora dos repositórios:

```js
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// node og.mjs <pasta dos repositórios> <chromium> <id do jogo> <saída.png>
const util = path.resolve(process.argv[2], 'academia_boardgame_backend/lib/e2e/mesa-util.mjs');
const { ORIGIN, phone, run } = await import(pathToFileURL(util));
await run(async () => {
  const p = await phone('previa');
  await p.setViewportSize({ width: 1200, height: 630 });
  await p.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
  await p.evaluate(async (id) => {
    const capa = Mesa.capa(IGOTECA_JOGOS.find((j) => j.id === id));
    document.body.innerHTML = `<style>.capa { width: 1200px; height: 630px; aspect-ratio: auto; border-radius: 0; }</style>
      <div class="tile-capa" style="position: fixed; inset: 0">${capa}</div>`;
    await document.fonts.ready;
  }, process.argv[4]);
  await p.screenshot({ path: process.argv[5] });
});
```
