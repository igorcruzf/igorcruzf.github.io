# Como fazer um jogo novo para a Igoteca

Guia para quem vai digitalizar mais um jogo, pessoa ou IA. Vale ler inteiro antes de começar: quase
tudo aqui veio de algo que deu errado antes.

**Este guia é o combinado, e todos os jogos seguem.** Se um jogo fizer diferente, conserte o jogo. Se a decisão mudou,
mude aqui e em todos os jogos.

Os repositórios ficam lado a lado na mesma pasta: um por jogo, este aqui (a Igoteca) e o
`academia_boardgame_backend` (biblioteca de salas, retransmissor e testes com celulares simulados). O jogo para copiar é
o [Sem eco](https://github.com/igorcruzf/sem-eco). O `academia_boardgame` é feito de outro jeito e não serve de modelo.

Dois arquivos daqui valem para todos os jogos, e cada jogo só os carrega:

- [`mesa.js`](mesa.js): a aba "Mesa", o convite com QR code e a troca de jogo com a turma inteira;
- [`base.js`](base.js): a sala, os toques, o redesenho, as telas que são iguais em todos e a arrumação da partida.

O que servir para mais de um jogo entra neles, e não em cada jogo.

O caminho:

1. Confirmar o jogo, o nome, o tema e o conteúdo (seção 1).
2. Copiar a base do Sem eco (3) e escrever as regras com testes (4).
3. Fazer as telas (5) e conferir a Mesa (6).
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
5. **Pergunte quantos celulares**: um por pessoa (o normal), um só para a mesa, os dois jeitos, ou uma tela no meio da
   mesa com a peça que todo mundo olha, e cada um com o seu (seção 5, "A tela do meio da mesa").
6. **Escolha a cara do jogo**: uma ideia visual que venha do tema, cores e letras próprias. Os jogos não se
   parecem entre si, de propósito.

Pergunte de uma vez só. O que vem abaixo já está decidido e não precisa ser perguntado de novo.

## 2. Decisões que valem para todos os jogos

**O jogo é presencial.** Todo mundo está em volta da mesma mesa, conversando.

- O celular não pede para digitar, tocar ou confirmar o que já foi dito em voz alta. No Kraken e no Ponteiro, a dica é
  falada, e o app não sabe qual foi. No Impostor, o último palpite também: a tela mostra a palavra, e a mesa julga.
- O que se escreve em segredo, ao mesmo tempo, se digita (`sem-eco`, `cifra`, `efeito-manada`).
- O celular guarda segredo, sorteia, marca o tempo e conta pontos. Não faz pela mesa o que ela faz
  conversando (de quem é a vez de falar, se a dica valeu, quais respostas são iguais).
- Se o original se joga mostrando algo (uma placa, uma carta), o celular vira esse objeto.
- Uma pessoa confirmando basta. Nada de "todos prontos?". No Sem eco, a mesa compara as dicas e chama quem adivinha sem
  tocar em nada. A exceção é o Noite Feliz: a noite espera cada um ver o próprio papel, e quem organiza pode começar sem
  esperar.
- Se também fizer sentido jogar à distância, isso é uma opção da sala de espera, e o padrão continua sendo
  "Na mesa" (`sem-eco`, `efeito-manada`).

**Na partida.**

- Quem começa, quem revela primeiro e quem fica com o papel que todo mundo vê (capitão, quem adivinha, o Oráculo) reveza
  sozinho, na ordem de chegada ou para quem teve menos vezes. Se for por quem teve menos vezes, quem chega no meio
  empata com quem teve menos, e quem volta fica no máximo uma vez atrás: sem isso, ficaria com o papel várias rodadas
  seguidas.
- Papel secreto é sorteado de novo a cada vez: com rodízio, a mesa descobriria quem é só de contar. No Impostor,
  quem começa a falar também é sorteado.
- O tempo avisa, nunca corta. Primeiro cada pessoa lê o papel dela, depois vem a contagem 5-4-3-2-1, e só então
  o relógio anda (`oraculo`).
- Ninguém trava o jogo: quem some por mais de um minuto fica ausente, e a partida segue sem a pessoa ou outra
  assume o papel dela.
- Quem chega no meio joga na hora ou a partir da rodada seguinte, e nesse caso a tela avisa. A exceção é o Noite Feliz,
  em que o papel vale a partida inteira: a pessoa acompanha, e joga na próxima.
- Fechar a aba não tira ninguém: quem volta continua de onde parou.
- Quem organiza pode encerrar a partida a qualquer momento. A rodada em andamento não conta (se o resultado dela já está
  na tela, ela acabou, e conta), e ninguém vence por causa disso.

**Nas telas.**

- Feito para o celular na mão, em pé e deitado. A partida inteira cabe na tela, sem rolar.
- Um botão principal por tela, com o texto centralizado, dizendo o que acontece ("Cavar em BARCO"). Dois
  botões parecidos lado a lado confundem.
- Perguntas de confirmação dentro da página (`ask()`), nunca `confirm()`: navegadores dentro de outros
  apps bloqueiam. Só para o que não tem volta.
- "Como se joga" na tela inicial de todos os jogos, em poucos passos.
- As regras também se consultam no meio da partida, sem sair dela: o "Como se joga" abre na aba Mesa (a opção `rules` do
  `base.js`). Jogo com muito o que lembrar tem um guia completo no lugar dele (veja "O guia do jogo").
- Palavras comuns nos textos: "quem organiza", e não "host"; "sala", e não "lobby".
- O que foi digitado some quando a rodada vira.
- Arrastar é bem-vindo quando é o gesto natural (`ponteiro`, `efeito-manada`).

**Quem cuida da sala.**

- As opções da partida ficam na sala de espera. Quem organiza escolhe, os outros veem, e dá para começar sem
  mexer em nada.
- Lista de pessoas, tirar alguém, passar a organização e encerrar a partida ficam **só na aba Mesa**. O jogo
  não tem um "Pessoas" nem um "Encerrar" próprios.

## 3. Os arquivos

Site estático, sem build e sem dependências. Copie os arquivos de um jogo pronto, **menos a pasta `.git`**, e apague
o que não servir: com o `.git` junto, o jogo novo seria enviado para o repositório do antigo. O `id` do jogo (letras
minúsculas, números e hífen) é o mesmo na pasta, no repositório, no endereço, na sala e na estante. O código usa
nomes em inglês e comentários em português.

| Arquivo | De onde copiar | O que faz |
|---|---|---|
| `index.html` | `sem-eco` | Fontes, `og:` completo, ícone, `/mesa.js` e depois `/base.js` no `<head>`, scripts com `?v=1` no fim |
| `game.js` | anexo A | Regras e o que cada pessoa pode ver. Roda no navegador e no Node |
| `app.js` | anexo B, `sem-eco` | As telas deste jogo. O resto vem do `base.js` (seção 5) |
| `palavras.js`, `cartas.js`… | `oraculo`, ou `kraken` (com temas) | Conteúdo, fácil de editar à mão |
| `guia.js` | `noite-feliz`, `oraculo` | Só se o jogo tiver muito para consultar: o guia, em partes (seção 5) |
| `desenho.js` | escreva, se precisar | Desenhos em SVG, quando são muitos |
| `pieces.js` | `impostor`, `termometro` | Só com `um-celular.html`: o que as duas páginas desenham igual |
| `style.css` | `sem-eco` | É o que dá a cara do jogo. Os nomes que as telas comuns usam estão na seção 5 |
| `vendor/salas.js` | `academia_boardgame_backend/lib/dist/salas.js` | Biblioteca de salas. Não edite a cópia |
| `dev-server.js`, `package.json`, `.gitignore` | `sem-eco` | `npm start` e `npm test`. O servidor acha `/mesa.js` e `/base.js` na pasta da Igoteca, ao lado |
| `test/game.test.js` | `kraken` | Partidas inteiras só com as regras |
| `og.png` | `og.mjs` (seção 8) | Prévia do link: 1200 × 630, até uns 200 KB |
| `README.md` | `sem-eco` | Regras, como funciona, arquivos, como rodar |

Quando precisar de algo que o Sem eco não tem:

| Preciso de… | Veja |
|---|---|
| comparar respostas na mesa | `efeito-manada` |
| papéis secretos e votação | `noite-feliz`, `impostor`, `reptiliano-secreto` |
| dois times, um de cada vez | `kraken`, `ponteiro` |
| dois times trabalhando ao mesmo tempo | `cifra` |
| arrastar | `ponteiro` (`mostrador.js`), `efeito-manada` |
| contagem e cronômetro | `oraculo` |
| um resultado que aparece aos poucos | `kraken`: as regras resolvem tudo num evento só (`dig`), e cada celular mostra em etapas (`onScreen`, no `app.js`, e `unveil`, no `game.js`), sem adiantar placar, vez nem vencedor |
| um celular só para a mesa, sem sala | `duvido`: basta carregar `/mesa.js`, que mostra o caminho de volta para a turma |
| a peça numa tela no meio da mesa | `enigma-da-mata`: a opção `table` do `base.js`. Com cenas em movimento, `reptiliano-secreto`: um canvas (`nave.js`) e uma fila de cenas (`tela.js`), que não recebe nenhum segredo |
| os dois jeitos no mesmo jogo | `impostor`, `ponteiro`, `termometro`: `um-celular.html` é uma página à parte, com um link na tela inicial. No `termometro`, as duas usam o `game.js`, e as regras da sala ficam no `online.js` |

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
- **Toda ação leva `step`**, um número que sobe a cada fase. O `act()` do `base.js` manda sozinho, e a regra recusa
  ação com `step` velho. É o que impede dois toques ao mesmo tempo de valerem por dois.
- **Mande o estado desejado**, não "inverta": `{ aceito: true }`.
- **O que a pessoa está vendo vai junto**, se pode mudar sem mudar de fase: a palavra que ela marcou (`w`, no `oraculo`),
  quem ela quer salvar (`victim`, no `noite-feliz`). A regra recusa se já é outra coisa.
- **Para recusar, lance um erro.** O estado volta ao que era, e quem tocou vê a mensagem. Nos eventos com `$` (a
  tabela abaixo), nunca: a biblioteca desfaz o evento, e a pessoa não consegue entrar, sair ou voltar. Trate os
  cinco antes do `default`.
- **Segredo se esconde na tela.** O estado vai para todos; `viewFor(estado, eu, roster, isOnline)` devolve só o
  que a pessoa pode ver. As telas usam só isso. Se alguém ainda vai adivinhar, a resposta não está na visão dessa pessoa.
- **Estado pequeno**, só com objetos, listas, textos e números: a partida inteira é refeita a cada evento. Gesto
  que se repete muito só vira evento quando o dedo solta (`ponteiro`).
- **`version` é `RULES * 100000 + bankPrint(lista)`.** Suba `RULES` quando os mesmos eventos passarem a dar outro
  resultado; a lista entra na conta sozinha, porque com outra lista o mesmo sorteio daria outra palavra. Se a regra não
  sorteia de lista nenhuma, `version` é só o número (`noite-feliz`, `notas`). Quem está com versão diferente da de quem
  criou a sala vê "Recarregar". Sala aberta antes de uma publicação não se conserta assim: a turma cria outra.
- **Toda partida tem `finish`**: só quem organiza, em qualquer fase da partida, leva ao fim com o que já foi pontuado, sem
  os pontos que a rodada em andamento deu ou tirou. Se o jogo é de rodadas soltas, sem placar, a ação é a que volta para a
  sala de espera (`impostor`, `notas`).
- **A classificação é de quem estava na sala no fim**: guarde-a no estado nessa hora (`ranked`, no `oraculo` e no
  `efeito-manada`). Refeita a cada tela, quem sai depois muda quem venceu.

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
a mesa pequena pode não sobrar quem assuma: aí a própria tela oferece "Encerrar a partida" (`stuck` e `endMatch`, no
`kraken`).

`ctx.roster` diz quem está: `present()` (participando), `active()` (com os ausentes), `list` (também quem já
saiu), `get(id)` e `host()` (quem organiza, que pode mudar no meio da partida).

## 5. As telas (`app.js` e `style.css`)

O `app.js` chama `Base.game({ … })` uma vez e termina com `start()`. O anexo B é um que funciona, e o comentário de
`game()`, no `base.js`, explica cada opção. O jogo escreve a tela inicial, a espera, a partida e o fim; o que não aparece
no primeiro teste já vem pronto: nome repetido, sala que sumiu, quem foi tirado, aba reaberta, versão antiga, conexão
que cai, tela que apaga. Não refaça nada disso no jogo.

**Como as telas funcionam.**

- `screen(st)` devolve o HTML inteiro, e a tela se redesenha a cada novidade da sala. O que a pessoa digita mora em
  `S.drafts` (é só dar `data-draft="nome"` ao campo), e o foco volta sozinho. O que é só deste celular (a carta que a
  pessoa marcou, a folha aberta) mora em `own()`, e `before(st, moved)` limpa quando a partida anda. No fim também: a
  partida seguinte começa com a mesma rodada 1, e o que sobrou da anterior apareceria nela.
- Todo texto que veio de alguém passa por `h()` antes de ir para o HTML.
- `<button data-action="nome">` manda a ação de mesmo nome para as regras. Se ela precisa de dados, ou é só deste celular,
  trate em `action(nome, elemento, st)`. Botão que liga e desliga tem `aria-pressed`: se outra pessoa acabou de mudar o
  mesmo botão, o toque desta não conta, porque desfaria o dela.
- Quando a fase muda, os botões da partida ignoram toques por 700 ms, e o segundo toque de um toque duplo não conta. O
  botão embaixo do dedo já é outro: um toque duplo em "Cavar" começava a partida seguinte. Botão novo entra nessa regra
  sozinho; em `anytime` vão os que só mostram e escondem. Botões repetidos numa lista levam `data-id`, que é como se sabe
  que o de cima e o de baixo não são o mesmo.
- `ask()` pergunta dentro da página, e a pergunta some se a partida andar. O botão que desiste diz "Voltar": se a pergunta
  já fala em voltar, troque por "Cancelar" (`noLabel`). `toast()` mostra um aviso curto no alto, que some sozinho.
- O "Sair" já vem pronto, com a pergunta. Se sair custa algo à pessoa ou ao time dela, escreva em `leave(st)`.
- `plural(n, 'ponto', 'pontos')` e `list(['Ana', 'Bruno', 'Zeca'])` ("Ana, Bruno e Zeca") também vêm do `base.js`.
- Todos os jogos dividem o mesmo `localStorage`: toda chave do jogo começa com o `id` (`kraken:nome`).

**A arrumação da partida.** Nas fases da lista `live`, a tela tem até três partes, soltas no `#app`, nesta ordem:

```html
<section class="painel">O que se lê: placar, de quem é a vez, o que fazer agora.</section>
<section class="palco">A peça: a carta, o mostrador, a lista de pessoas.</section>
<footer class="dock">Os botões.</footer>
```

Em pé, uma embaixo da outra. Deitado e no computador, o palco vai para a esquerda, e o resto para uma coluna à direita. A
página não rola; com gente demais, ou letra aumentada, quem rola é o palco. Para caber:

- **Painel curto.** O placar numa linha, as pessoas em bolinhas com o rosto do avatar, um título e uma ou duas frases. A frase
  que diz o que fazer agora fica; a que repete o que a tela já mostra sai.
- **A peça se mede pelo palco**, em `cqw` e `cqh` (1% da largura e da altura dele) ou com
  `@container palco (max-height: 240px)`, e não em px. Ela cresce em tela grande e encolhe na pequena. Um texto com
  `data-fit` cresce até ocupar a caixa em que está.
- **Folga em volta da peça.** O palco corta o que passa dele: um selo no canto da carta, uma carta que cresce ou gira. O
  número da ilha marcada saía cortado na última coluna do Kraken.
- **Até três linhas no dock.** Ação secundária é um `link`, ou divide a linha com outro botão.
- **O que cobre a tela inteira** (uma placa, uma folha) vem fora do palco, solto no fim. A aba "Mesa" fica por cima dela:
  deixe o canto livre, ou use `<dialog>` com `showModal()`.
- A espera, a tela inicial e o fim podem rolar, mas o botão principal continua à vista: ponha num
  `<footer class="dock">` depois do resto.

O CSS sabe onde está por `html[data-screen]` (`home`, `game` durante a partida, ou a própria fase: `lobby`, `end`) e por
`html[data-phase]`.

**O que o `style.css` precisa ter**, porque as telas comuns usam: `btn`, `btn-go` (o principal), `btn-line`, `link`,
`field`, `input`, `input-code`, `err`, `banner`, `loading`, `topbar`, `roomchip`, `conn`, `leave`, `ask-dialog`, `#toast`
(só a cara: o lugar dele vem do `base.js`) e a caixa da tela inicial, que é `panel` ou o nome que você puser em `box`. O
`btn-line` precisa ser legível na página e dentro dessa caixa.

**Nomes que os testes de todos os jogos procuram.** Não mude:

- `#app`, `[data-draft="name"]`, `form[data-form="home"] button[type="submit"]` e `[data-action="share"]`;
- `[data-action="start"]`, que só existe na tela de quem organiza e começa a partida com cinco pessoas sem mexer
  em nenhuma opção;
- o jeito de jogar, se houver mais de um: `<button role="radio" aria-checked data-action="setMode" data-mode="…">`;
- o nome de todo mundo na sala de espera.

Tamanhos em que tudo precisa caber:

| Tela | Tamanho |
|---|---|
| celular comum, com a barra do navegador | 390 × 664 |
| celular pequeno | 360 × 560 |
| celular deitado | 780 × 340 |
| computador | 1280 × 800 |

- Segredo só aparece quando a pessoa pede, e dá para esconder de novo. De longe, a tela de quem tem um papel secreto é
  igual à dos outros.
- Letra enfeitada só no título: o código da sala e as palavras precisam ser fáceis de ler. Nada abaixo de 11 px.
- Time e tipo de carta têm ícone ou nome, além da cor.
- Botão com uns 44 px de altura, foco visível, `aria-label` em botão de ícone e `prefers-reduced-motion`.

**A tela do meio da mesa.** Quando a peça é uma coisa só, que todo mundo olha junto (um tabuleiro, um mapa), ela perde a
graça repetida em cinco celulares: cada um fica de cabeça baixa. Um tablet, uma TV ou um celular a mais fica no meio e
mostra a peça, e o celular de cada pessoa guarda só o que é dela. É a opção `table` do `base.js`:

- `table: (st) => HTML` desenha essa tela inteira. Ela recebe a mesma `view`, com `cur.me` vazio: devolva só o que a mesa
  inteira pode ver, e teste isso.
- A tela **não é uma pessoa**: não entra na lista, não organiza, não tem segredo e pode ser trocada no meio da partida. Ela
  abre com `?tela=1` ou pelo `tableButton()` da tela inicial, e também pode criar a sala. Aí, quem entrar primeiro
  organiza.
- Os celulares sabem se ela está ligada: `st.hasScreen`. Se não estiver, diga como ligar (`qr(tableUrl(st.code))`) e deixe a
  pessoa seguir sem ela, com a peça no próprio celular. Ninguém trava porque a TV apagou.
- Ninguém é dono do que se toca ali, e muita mão encosta nela: um toque só escolhe, e um botão confirma. `actFor(id, ação,
  dados)` faz a ação em nome de alguém da mesa, e só serve para o que é à vista de todos, como apontar um lugar. Se fizer
  diferença quem foi, pergunte ali mesmo. Resposta e segredo ficam no celular.
- Ela é vista de longe e de todos os lados. Deitada, o texto vai virado para as duas pontas; numa TV, em pé. Talvez ninguém
  alcance a tela: tudo o que a partida precisa também se faz pelo celular.
- Precisa do `salas.js` 1.3 ou mais novo, na pasta `vendor/` do jogo. Na estante, `celulares: ['tela', 'cada']`.

**O guia do jogo.** O livrinho que vem na caixa de um jogo de mesa fica ao lado de cada pessoa a partida inteira. Se o jogo
tem uma lista para consultar (dicas possíveis, papéis, cartas, tipos de lugar), ele tem um guia no celular, num botão de
ajuda que está à vista em todas as telas da partida.

O jeito comum é a opção `guide` do `base.js`: o jogo devolve as partes, `[{ name, html }]`, e o resto já vem pronto. Elas viram
abas numa folha que abre por cima da partida, pelo "Ajuda" da barra de cima e pela aba Mesa. O modelo é o `guia.js` do
`oraculo` e o do `noite-feliz`, e a cara do jogo entra pelas variáveis `--regras-…` do `style.css`. Se o guia muda com a
partida (riscar as dicas que já não servem), ele é uma tela do próprio jogo, como o `helpView` do `enigma-da-mata`. Aí não há
`rules` nem `guide`, e a Mesa não repete.

- **Tudo por escrito, com o desenho ao lado.** Só o desenho obriga a adivinhar; só o texto não deixa reconhecer no mapa ou na
  carta.
- **Em abas curtas**, na ordem em que a dúvida aparece: a lista do que é possível, o que cada desenho quer dizer, e como se
  joga (o começo, a vez e o que vale sempre). Pode rolar: é a única tela da partida que pode.
- **Abre e fecha sem perder nada.** Quem estava no meio de escolher ou de responder volta para o mesmo ponto. O que está
  aberto é só deste aparelho (`own()`, e a ação em `anytime`), e nada vai para a partida.
- **É igual para todo mundo.** Ele fala do jogo, nunca da partida: nem a dica, nem o papel, nem a mão de ninguém. Teste
  comparando o guia de todos os celulares: tem que sair idêntico.
- Usa os mesmos textos e desenhos do resto do jogo, sem cópia. Trocou um nome ou uma cor, o guia troca junto.

Jogo simples não precisa de guia: ele só repetiria o "Como se joga", que já abre na aba Mesa.

**O avatar de cada pessoa.** Se o jogo mostra as pessoas (uma turma andando, uma votação, um pódio), use o avatar que cada uma
já montou na Igoteca, em vez de fazer uma escolha própria:

- no `index.html`, `<script src="/avatar.js"></script>` entre o `/mesa.js` e o `/base.js`; no `app.js`, `avatar: true` no
  `Base.game` e `${avatarBox()}` na tela inicial, que mostra o da pessoa e deixa mudar sem sair do jogo;
- as telas recebem `st.avatars[id]`, sempre completo, e desenham com `Avatar.desenha(a, { roupa, corte })`. As regras não veem
  o avatar, e ele pode mudar no meio da partida: não guarde uma cópia;
- quem anima o corpo em partes pega a roupa de `Avatar.pecas.veste(a, roupa)` e os encaixes de `Avatar.pecas.lugar(a)`: há corpos
  mais finos e mais largos, e medida fixa de braço e perna sai do lugar (`reptiliano-secreto`);
- o jogo com chapéu próprio (um quepe, uma coroa) pede `Avatar.desenha(a, { roupa, chapeu: true })` enquanto a pessoa está no
  cargo: o acessório dela sai só do desenho, e o que está guardado não muda;
- na bolinha de cada pessoa (o placar, a espera, uma lista), `${faceOf(p)}` põe só o rosto, e a cor dela no jogo fica em volta: é o
  fundo da `.dot`, com uns 2 px de `padding`. Um sinal (o ✓ de quem já escreveu) vai no canto, sem cobrir o rosto. Menos de 22 px não
  dá para reconhecer ninguém. Sem o `/avatar.js`, sai a inicial do nome (`sem-eco`, `efeito-manada`);
- sem `roupa`, a pessoa aparece com a que ela escolheu; o jogo com figurino (a nave, por exemplo) veste a dele, e o rosto é sempre o
  da pessoa. O avatar nunca muda por causa de um segredo;
- duas pessoas podem ter a mesma cor. Se o jogo precisa de uma cor para cada uma, quem chegou primeiro fica com a dela.

**O perfil de cada pessoa.** A Igoteca mostra a cada um quantas partidas jogou e venceu. O jogo só diz como a partida acabou, com
`results: Regras.results` no `Base.game`:

- `results(st)` devolve `null` enquanto a partida anda e também quando ela foi encerrada antes do fim. No fim, devolve
  `{ by: { idDaPessoa: 'won' | 'lost' | 'tied' | 'played' } }`, com quem jogou e mais ninguém. É das regras, então vê o estado
  inteiro, e tem teste (`test/resultados.test.js` de qualquer jogo);
- só vale o que o celular sabe. No jogo sem vencedor, use `played`, e `score` com o placar da mesa (`sem-eco`, com `placar` no
  bloco do `jogos.js`);
- se a partida começa por outro evento que não `start` ou `restart`, diga em `begins` (`notas`);
- na sala de espera, ponha `data-pessoa="${h(p.id)}"` no `<li>` de cada pessoa: tocar nela abre o avatar e o perfil. No meio da
  partida, isso fica só na aba Mesa, que já faz sozinha, e o jogo não mostra nada.

**Cores.** Liste tudo o que divide a mesma tela (jogadores, times, tipos de lugar, peças) e não deixe tons parecidos em
grupos diferentes: um jogador azul-claro some em cima do rio. Se a mesma cor tiver que voltar, mude bastante o tom e ponha um
contorno claro. Confira também como fica para quem tem daltonismo, e deixe forma ou letra junto da cor.

**Um celular só** (`um-celular.html`): sem sala, a página não usa `Base.game`, mas carrega os mesmos dois arquivos. Põe
`data-screen` no `<html>` ela mesma (`home`, `game`, `end`), usa o mesmo painel, palco e dock, e tira de `Base` o que já
existe lá: `h`, `ask`, `toast`, `rest`, `resting`. A cada redesenho, chama `Mesa.regras(html)` durante a partida e
`Mesa.regras(null)` na tela inicial: sem sala, a aba da borda vira "Regras" e abre o "Como se joga".

## 6. A Mesa (`/mesa.js`)

A aba "Mesa" aparece sozinha na borda da tela: quem está, convite com QR code, trocar de jogo levando a turma,
voltar para a Igoteca, passar a organização e votar para tirar alguém. O `base.js` já liga o jogo a ela, inclusive a
chegada da turma que veio de outro jogo. O rosto do avatar de cada pessoa também sai sozinho, na aba e na cena de troca, mesmo no
jogo que não usa a opção `avatar`: o `base.js` leva os avatares em toda sala. Quem nunca teve um aparece com a inicial. O jogo só diz:

- `rules: () => HTML`: o "Como se joga" que ela abre no meio da partida. É o mesmo texto da tela inicial, sem o passo de
  entrar na sala, e sai igual em todos os celulares;
- `end: { ask, action }`: a pergunta e a ação de "Encerrar a partida". O botão só aparece para quem organiza, com a
  partida rolando;
- `note(id)`: o que vai ao lado do nome de cada pessoa ("time vermelho"). Nunca um segredo;
- `${trocaBtn('btn btn-line')}`: o botão "Trocar de jogo", na sala de espera e no fim.

A aba ocupa 32 px na borda direita. Na partida, fica no alto, e o painel deixa o lugar dela livre. Para mudar a altura:
`--mesa-aba-topo`, em `html`.

## 7. Testes

**Regras**, em cada jogo: `npm test`, sem navegador. A função `table` de `kraken/test/game.test.js` monta uma mesa
de mentira. Além das regras do manual, teste:

- partidas inteiras ao acaso, em todos os tamanhos de mesa: sempre terminam, com as contas certas;
- `viewFor` não entrega o segredo a quem não pode ver, em nenhuma fase;
- duas pessoas confirmando juntas contam uma vez;
- gente sumindo, saindo e chegando em cada fase;
- `finish` em cada fase: só quem organiza, sem vencedor, e a rodada em andamento não conta;
- `results` no fim de verdade, com cada lado vencendo, e `null` no meio da partida e depois do `finish`.

**Celulares simulados**, no `academia_boardgame_backend`. `lib/e2e/mesa-util.mjs` sobe a Igoteca, os jogos e um
retransmissor local, e abre um navegador por pessoa. São três tipos de teste:

- **O do jogo**: escreva `lib/e2e/<id>.e2e.mjs` a partir do `oraculo.e2e.mjs`. Partidas inteiras em cada modo, mesa
  pequena, alguém que fecha a aba e volta, alguém que some (`&away=4` encurta a espera), alguém que chega no meio, e uma
  partida encerrada antes da hora. O `page.click()` do `mesa-util.mjs` já espera a tela assentar: logo depois de uma
  mudança de fase, os botões ignoram toques. Os mais antigos (`sem-eco`, `notas`, `cifra`, `impostor`, `ponteiro`,
  `noite-feliz`, `termometro`) não usam o `mesa-util.mjs`: recebem a pasta do jogo no lugar de `..`, como diz o topo de
  cada um.
- **As telas**: `telas` joga uma partida ao acaso e mede cada tela nos quatro tamanhos: o que rola, o que corta, o que
  se cobre, o que fica debaixo da aba, letra miúda e botão baixo. Fotografa tudo em `test-results/telas/<id>/`. Olhe as
  fotos, uma por uma: o teste passa com tela feia. Ele não monta situações raras (mesa cheia, nomes compridos,
  alguém que sumiu): essas o teste do jogo fotografa.
- **Os de todos os jogos**: `aba`, `lider` e `mesa` levam uma turma de cinco por todos os jogos com sala; `base`, `turma`
  e `volta` testam o que é da Igoteca. Rode os seis também quando mexer em `mesa.js` ou `base.js`.

```bash
npm install && npm run build
node lib/e2e/<id>.e2e.mjs ..
node lib/e2e/telas.e2e.mjs .. "<chrome>" <id>       # um jogo; <id>:<modo>, um jeito de jogar; <id>:solo, um celular só
ACADEMIA_DIST=<pasta> MESA_PORTA=4105 node lib/e2e/aba.e2e.mjs .. "<chrome>" <id>,sem-eco
```

`<chrome>` é o caminho de um Chromium, quando o Playwright não achar o dele (ou ponha em `CHROME_PATH`). O preparo do
Academia está no topo de `mesa.e2e.mjs`. Para rodar mais de um teste ao mesmo tempo, dê uma porta a cada um: quem usa o
`mesa-util.mjs` ocupa a porta `MESA_PORTA` e a quatro números abaixo dela. Os mais antigos têm portas fixas, diferentes
entre si.

## 8. Na estante

Outra pessoa, ou outra sessão, pode estar mexendo aqui. Veja `git status` antes, e não desfaça nem inclua no commit
o que não é seu.

1. `jogos.js`: um bloco novo no fim. Os campos estão explicados no topo do arquivo. A estante só oferece o jogo se a
   mesa couber em `jogadores`. Categoria nova só se nenhuma servir. Os testes de todos os jogos leem esta lista: não há
   outra para atualizar.
2. `mesa.js`: a capa em `capa(j)` e o estilo em `CAPAS_CSS`, com medidas em `cqi` (a mesma capa aparece de
   110 a 520 px de largura). Confira nos dois extremos.
3. `mesa.js`, em `LADOS`: a caixa do jogo vista de lado, na pilha. São a cor, a cor da quina (a mesma, mais escura), a da letra, a
   letra do título, o título e um desenho pequeno em SVG. A cor da letra precisa ler bem em cima da caixa, porque a ficha do jogo
   usa as mesmas. O título cabe ao lado do desenho em 360 px de largura. Sem isso, a caixa sai lisa, só com o nome. Se a capa não
   mostra o nome do jogo, ponha o id em `CAPA_SEM_NOME` (`app.js`).
4. A fonte da capa entra em `FONTES` (`mesa.js`) e no `<link>` do `index.html`.
5. A prévia do link é a capa, em 1200 × 630: no `academia_boardgame_backend`,
   `node lib/e2e/og.mjs .. "<chrome>" <id> ../<id>/og.png`.
6. O teste do jogo entra na lista de comandos do README do `academia_boardgame_backend`.

## 9. Revisão e ensaio

**Revisão**: quem escreveu não aprova o próprio trabalho. Uma pessoa ou um agente separado faz uma rodada curta,
atrás de segredo na tela errada, dois toques ao mesmo tempo, gente que some ou chega no meio, tela pequena e deitada,
texto confuso, regra diferente do manual e coisa que o `base.js` já faz. Conserte o que for real e rode os testes de
novo.

**Ensaio**: antes de publicar, a pessoa joga no computador dela, com celulares simulados completando a mesa. Eles só
agem quando mandam: `lib/e2e/ensaio.mjs`, com o uso no topo do arquivo.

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
2. Se o jogo usa algo que acabou de entrar em `mesa.js` ou `base.js` (a capa não conta), essa parte vai antes dele, num
   commit sem o bloco de `jogos.js`. Os jogos que já estão no ar usam os mesmos dois arquivos: acrescente, não mude o
   nome nem o sentido do que existe, e espere uns 10 minutos, que é quanto o navegador guarda o arquivo antigo.
3. Nas próximas versões, suba o número de `?v=` de cada arquivo mudado no `index.html` (e no `um-celular.html`), pelo
   mesmo motivo.
4. Abra o endereço publicado e entre com dois celulares.

## 11. O que já deu errado

No jogo:

- **Regra que recusava pelo relógio**: o celular adiantado não conseguia mais marcar nada.
- **Pedir para digitar o que já foi falado**: ninguém quer.
- **O mesmo time revelava sempre primeiro**, e o outro respondia já sabendo.
- **O cronômetro corria antes de a pessoa ler o papel dela.**
- **Tela bloqueada**: o celular dorme, a conexão cai sem avisar, e a pessoa volta no meio de outra fase. Teste.
- **O segredo ia na visão de quem ainda ia adivinhar**, só que escondido pelo CSS. Se não pode ver, não vai.

Na tela:

- **O mesmo código em dez jogos**: cada conserto da sala precisava ser feito dez vezes, e metade ficava para trás. Foi
  para isso que o `base.js` nasceu.
- **`<li>` com `display: flex` e negrito dentro**: cada pedaço do texto vira uma coluna. Aconteceu no "Como se
  joga".
- **Aviso flutuante em cima dos botões**: fica no alto, longe do botão da vez, e some sozinho ou tem um × que funciona.
  O que ele dizia continua na aba.
- **`dialog.close()` só avisa depois**: fechar uma folha e mudar a sala no mesmo toque abria a folha de novo.
- **Grade com linha `auto` em tela baixa**: as linhas encolhem e ficam uma em cima da outra. Use `max-content` e dê
  nome às áreas.
- **`[data-x]` também pega o atributo vazio.** Compare o valor: `[data-x="1"]`.

No teste:

- **Só ver em 390 px de largura**: quebrou em 360 × 560 e deitado.
- **Abrir local sem `?brokers=`**: a sala vai para a rede de verdade.
- **Dois testes na mesma porta**: o segundo nem começa.
- **Tocar duas vezes em menos de meio segundo**: a Mesa e o `base.js` ignoram o segundo toque, e o teste falha ao acaso.

## Lista final

- [ ] `npm test` passa, com partidas inteiras em todos os tamanhos de mesa
- [ ] teste do jogo com celulares simulados, mais `telas`, `aba`, `lider`, `mesa`, `base`, `turma` e `volta`
- [ ] fotos olhadas nos quatro tamanhos: espera, partida e fim
- [ ] nada digitado que a mesa já falou, e uma pessoa confirmando basta
- [ ] "Encerrar a partida" funciona em todas as fases, só na aba Mesa
- [ ] nada no `app.js` que o `base.js` já faça
- [ ] quem esquece uma regra consegue consultar no meio da partida, e o guia sai igual em todos os celulares
- [ ] jogadores, peças e fundo não se confundem pela cor, nem para quem tem daltonismo
- [ ] "Como se joga", `README.md`, `og.png`, ícone, título e descrição
- [ ] procurar o nome do jogo copiado na pasta nova não acha nada
- [ ] capa pequena e grande, lado da caixa, bloco em `jogos.js`
- [ ] sem nome de pessoa, caminho de computador ou senha nos arquivos (os repositórios são públicos)
- [ ] revisão de quem não escreveu
- [ ] a pessoa jogou local

Faltou alguma coisa neste guia? Acrescente antes de terminar: o próximo jogo começa por aqui.

## Anexo A: esqueleto de `game.js`

Uma pessoa vê a palavra, a mesa tenta adivinhar conversando, e alguém marca se acertou. Tem o que todo jogo precisa:
`step`, rodízio, sorteio sem repetir, versão tirada da lista, `finish` e segredo escondido em `viewFor`.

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
          // Quem chega empata com quem teve menos vezes, e quem volta fica no máximo uma vez atrás. Senão, ficaria com o
          // papel várias rodadas seguidas; e empatando sempre, quem tem o celular dormindo nunca chegaria na vez.
          const others = ctx.roster.present().filter((p) => p.id !== ev.by).map((p) => st.turns[p.id] || 0);
          const least = others.length ? Math.min(...others) : 0;
          st.turns[ev.by] = Math.max(st.turns[ev.by] || 0, ev.type === '$join' ? least : least - 1);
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

## Anexo B: esqueleto de `app.js`

As telas do mesmo jogo. Com o `style.css` do Sem eco, já cabem nos quatro tamanhos. `.peca` é a carta no meio do palco:

```css
.peca { flex: 0 1 auto; width: min(100cqw, 160cqh); height: min(100cqh, 60cqw); margin: auto; display: grid; place-items: center; overflow: hidden; background: #fff; color: #161a3a; border-radius: 14px; }
.peca b { white-space: nowrap; line-height: 1; }
```

```js
// <Nome> — telas. A sala, os toques, o redesenho e a arrumação da partida vêm da Igoteca (/base.js).
(() => {
  'use strict';

  const { h, plural, initial, act, isHost, trocaBtn, resumeBox, homeForm, start } = Base.game({
    game: MeuJogo.definition(PALAVRAS),
    title: 'Meu jogo',
    live: ['play'],
    view: (cur, online) => MeuJogo.viewFor(cur.state, cur.me, cur.roster, online),
    home: homeView,
    rules,
    screen: (st) => ({ lobby: lobbyView, play: playView, end: endView })[st.phase](st),
    end: { ask: 'Encerrar a partida agora? A palavra na tela não conta.' },
    needsMe: (st) => st.phase === 'play' && st.me === st.guide,
    action: (name, el) => (name === 'result' ? act('result', { hit: el.dataset.hit === 'yes' }) : act(name)),
  });

  const nameOf = (st, id) => h((st.players.find((p) => p.id === id) || { name: 'Alguém' }).name);

  /** As regras: na tela inicial e na aba "Mesa", no meio da partida. */
  function rules() {
    return '<ol class="steps"><li>Uma pessoa vê a palavra e faz mímica. O resto da mesa adivinha em voz alta.</li></ol>';
  }

  function homeView() {
    return `
      <header class="hero"><h1 class="logo">Meu jogo</h1><p class="tagline">O jogo em uma frase.</p></header>
      ${resumeBox()}
      ${homeForm()}
      <details class="howto"><summary>Como se joga</summary>${rules()}</details>
      <a class="igoteca-link" href="https://igorcruzf.github.io/">Mais jogos na <b>Igoteca</b></a>`;
  }

  function lobbyView(st) {
    const missing = Math.max(0, MeuJogo.MIN_PLAYERS - st.players.filter((p) => !p.away).length);
    const people = st.players.map((p) => `<li><span class="dot">${initial(p.name)}</span>${h(p.name)}<span class="meta">${p.id === st.me ? 'você' : p.away ? 'ausente' : ''}</span></li>`);
    return `
      <section class="stage">
        <h2>Chame a turma</h2>
        <div class="code-tiles" aria-label="Código da sala">${[...st.code].map((c) => `<span>${c}</span>`).join('')}</div>
        <div class="convite"><button class="btn btn-line" data-action="share">Convidar</button>${trocaBtn('btn btn-line')}</div>
        <p class="section-title">${plural(st.players.length, 'pessoa', 'pessoas')} na sala</p>
        <ul class="people">${people.join('')}</ul>
      </section>
      <footer class="dock">${isHost(st)
        ? `<button class="btn btn-go" data-action="start" ${missing ? 'disabled' : ''}>${missing ? `Falta${missing > 1 ? 'm' : ''} ${missing}` : 'Começar'}</button>`
        : `<p class="waiting-text">Esperando ${nameOf(st, st.hostId)} começar</p>`}</footer>`;
  }

  function playView(st) {
    const mine = st.me === st.guide;
    return `
      <section class="painel">
        <p class="lead">${plural(st.points, 'ponto', 'pontos')}</p>
        <h2>${mine ? 'Faça a mímica' : `${nameOf(st, st.guide)} faz a mímica`}</h2>
        <p class="lead">${mine ? 'Só você vê a palavra. Sem falar nada.' : 'Diga em voz alta o que parece ser.'}</p>
      </section>
      <section class="palco">
        <div class="peca"><b data-fit>${mine ? h(st.word) : '?'}</b></div>
      </section>
      <footer class="dock">
        <div class="dock-row">
          <button class="btn btn-line" data-action="result" data-hit="no">Passamos</button>
          <button class="btn btn-go" data-action="result" data-hit="yes">Acertamos</button>
        </div>
      </footer>`;
  }

  function endView(st) {
    return `
      <section class="final"><h2>${plural(st.points, 'ponto', 'pontos')}</h2><p class="lead">A última palavra era <b>${h(st.word)}</b>.</p></section>
      <footer class="dock">
        ${isHost(st) ? '<button class="btn btn-go" data-action="start">Jogar de novo</button>' : `<p class="waiting-text">Esperando ${nameOf(st, st.hostId)}</p>`}
        ${trocaBtn('btn btn-line')}
      </footer>`;
  }

  start();
})();
```
