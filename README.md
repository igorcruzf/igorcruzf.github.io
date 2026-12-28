# Igoteca

Ludoteca virtual com os jogos de mesa que fui digitalizando. Site estático no GitHub Pages
(`https://igorcruzf.github.io/`), sem build.

Para incluir um jogo novo, acrescente uma entrada em `jogos.js` (nome, link, quantas pessoas,
quantos minutos dura, se é 1 celular só, cada um no seu ou com uma tela na mesa, cooperativo ou competitivo) e, em
`mesa.js`, uma capa (`.capa-<id>`) e o lado da caixa (`LADOS`). O passo a passo inteiro, do primeiro arquivo ao teste, e o que vale para todos os
jogos estão em [NOVO-JOGO.md](NOVO-JOGO.md).

## O visual: uma pilha de caixas

A Igoteca é uma parede vermelha com uma pilha de caixas de jogo, vistas de lado, e a turma em pé em cima. A altura da caixa é a
da partida (`minutos`), e as rápidas ficam em cima. Quem ainda não tem avatar aparece como um peão com a inicial.

- Tudo é caixa: quina reta e uma faixa mais escura embaixo, que é a espessura. Sem pílula, sombra borrada nem degradê.
- O vermelho da parede (`#D9262B`) é da Igoteca. A cor de cada jogo é a da caixa dele, e vale também para a ficha.
- Letras: Gasoek One nos títulos e Familjen Grotesk no resto. O título de cada caixa usa a letra do próprio jogo.
- As caixas (`Mesa.caixa`), as pessoas em pé (`Mesa.figura`) e a folha da aba "Mesa" moram em `mesa.js`, que os jogos carregam.
  O resto da página está em `style.css`.

## A Mesa (`mesa.js`)

Um arquivo que todos os jogos carregam de `/mesa.js`. Ele dá a cada jogo o QR code da sala, a
estante ("Trocar de jogo"), o sorteio e a troca de jogo com a mesa inteira: quem organiza escolhe,
todos os celulares mostram a mesma cena e abrem o próximo jogo já na mesma sala, sem digitar nada.

Na página da Igoteca, `turma.js` abre a mesa da turma: uma sala comum (`vendor/salas.js`, copiada da
biblioteca de salas) sem regras de jogo. A turma se junta ali, a ficha do jogo leva todo mundo, e "Voltar todo
mundo para a Igoteca", na aba "Mesa" de cada jogo, traz de volta para a mesma mesa. Cada jogo continua
com a sua própria sala; o aparelho lembra de que mesa ela veio (`igoteca:casas` no `localStorage`).

O jogo que usa o `base.js` já sai ligado à Mesa, e só diz o que é dele (`rules`, `end`, `note`, `trocaBtn`). Por baixo, é isto:

- `Mesa.conecta(id, room, { convite, nota, opcoes, regras })` ao abrir a sala, e `Mesa.desconecta()` ao fechar. Daí em
  diante a aba "Mesa" aparece sozinha na borda da tela, em qualquer momento da partida: como se joga, ver quem está,
  convidar, trocar de jogo, voltar para a Igoteca, passar a organização, encerrar a partida e votar para tirar quem foi embora.
- `Mesa.recebe(id, { cria, entra, erro })`, ao carregar, põe na sala nova a turma que veio de outro jogo. Se quem
  trocou de jogo sumir, outra pessoa abre a sala.
- `Mesa.convite()` e `Mesa.botao(classe)` são os mesmos botões dentro do jogo.
- Sem `regras`, como no Academia, o "Como se joga" da aba usa os `passos` do jogo em `jogos.js`.
- Toda folha fecha no pé, ao alcance do polegar, e também puxando para baixo (`Mesa.arrasta(dialog, { rola, onde, fecha })`), tocando fora
  ou com o voltar do celular.
- `--mesa-aba-topo` e `--mesa-aba-base`, no CSS do jogo, mudam a altura da aba.

Quem chega pelo convite de um jogo recebe também a mesa de onde ele veio (`?mesa=`), para saber voltar. Um jogo de um
celular só carrega o arquivo, que mostra o caminho de volta para a turma, e diz as regras com `Mesa.regras(html)`: a aba
da borda abre o "Como se joga" durante a partida.

## A parte igual dos jogos (`base.js`)

Outro arquivo que todos os jogos com sala carregam, de `/base.js`, depois do `/mesa.js`. É o que cada um tinha copiado
para si: abrir, entrar e voltar para a sala, a tela inicial, o redesenho, os toques duplos, as perguntas dentro da
página, a tela que não apaga e a arrumação da partida, que cabe na tela sem rolar em pé, deitada e no computador. O jogo
chama `Base.game({ … })` com as regras e as telas dele; as opções estão explicadas no próprio arquivo. O Academia do Dia a
Dia é anterior e tem a versão dele.

Ele também sabe abrir um aparelho como **tela do meio da mesa** (`?tela=1`): um tablet, uma TV ou um celular a mais, que
mostra a peça para todo mundo e não conta como jogador. O jogo liga isso com a opção `table`; o primeiro é o Enigma da
mata.

Os dois arquivos valem para jogos que já estão no ar, e o navegador guarda a cópia antiga por uns 10 minutos:
acrescente, sem mudar o nome nem o sentido do que existe.

## O avatar (`avatar.js`)

Cada pessoa monta um avatar uma vez e joga com ele em todos os jogos. Ele fica guardado no celular (`igoteca:avatar` no
`localStorage`), junto do último nome usado, e ninguém precisa montar nada para jogar: quem não montou tem um sorteado.

O `avatar.js` tem as peças, o desenho, o que fica guardado e a folha de montar, que abre por cima de qualquer página. Na
Igoteca, `voce.js` é a pessoa em pé em cima da pilha, que abre a folha dela. O jogo que usa os avatares liga a opção `avatar` do
`base.js`. O avatar passa por toda sala, com as contas do perfil e nada mais da pessoa: a aba "Mesa" mostra o rosto de cada um em todos os jogos
que usam o `base.js`, também nos que não têm a opção.

O id de cada peça fica guardado nos celulares: depois de publicado, não muda nem some. Peça nova pode entrar.

## O perfil (`partidas.js`)

A folha da pessoa mostra quantas ela jogou e venceu, em cada jogo e no total: ela fica em pé em cima dos jogos que jogou, e a caixa cresce com as partidas. Funciona sem conta.

Tocar numa pessoa abre o avatar dela e as contas por jogo: na mesa da Igoteca, na aba Mesa de qualquer jogo e na sala de espera
dos que têm a lista com `data-pessoa`. As datas e a lista das últimas partidas, só a própria pessoa vê.

- Quem anota é o `base.js`, no celular de cada um (`igoteca:partidas` no `localStorage`), quando a partida chega ao fim. No meio da
  partida não aparece nada. Encerrada antes do fim, a partida não conta para ninguém.
- O jogo diz como acabou na opção `results` do `base.js` (o `NOVO-JOGO.md` explica). Os doze jogos com sala usam. A Academia, que
  tem sala própria, o Duvido e os modos de um celular só não anotam: neles, o celular não sabe quem jogou ou quem venceu.
- O id de cada partida é o mesmo em todos os celulares da mesa. Por isso juntar duas listas nunca conta a mesma duas vezes, e
  quem estava com a tela apagada no fim recebe o resultado quando volta à sala.
- As contas vão para a sala junto do avatar (o evento `avatar`), uma vez ao entrar, e a sala soma cada partida que acaba nela. Quem
  está com a página antiga ignora. O banco não entra nisso: ninguém lê o documento de ninguém.
- O formato guardado está no começo do `partidas.js`. Depois de publicado, só acrescente.

## A conta (`conta.js`), para quem quer

Serve para ter o mesmo avatar, o mesmo nome e as mesmas partidas em mais de um aparelho. Ninguém precisa dela para jogar, e nenhum jogo sabe que
ela existe: eles leem só o celular. A página da Igoteca confere a conta em segundo plano e, sem internet, deixa para a próxima.

- Entra com o Google, então não há senha. O login é do Firebase Authentication, e o banco, do Firestore, no plano sem custo.
- Cada pessoa tem dois documentos: `pessoas/{uid}`, com `nome`, `avatar` e `em` (quando mudou), e `partidas/{uid}`, com a
  `lista` das partidas e `em`. As regras de acesso estão em `firestore.rules`: cada uma só lê, muda e apaga os dela, e ninguém
  lista ninguém. Mudou o arquivo, cole-o no console do Firebase antes de publicar a página que precisa dele.
- `conta-config.js` diz qual é o projeto. A configuração é pública; chave privada ou de conta de serviço nunca entra no
  repositório. Enquanto for `null`, a Igoteca nem fala de conta.
- "Apagar conta" some com os documentos e com o login. O avatar e as partidas continuam no celular.

## Testes

Ficam no repositório da biblioteca de salas, em `lib/e2e/`, e usam celulares simulados. Os de um jogo só têm o nome dele.
Estes passam por todos, na ordem de `jogos.js`:

| Teste | O que confere |
|---|---|
| `mesa` | cinco pessoas trocando de jogo, por todos os jogos |
| `aba` | a aba "Mesa" e "Encerrar a partida" em cada jogo |
| `lider` | passar a organização, em cada jogo |
| `turma` | a mesa na página da Igoteca |
| `volta` | os casos difíceis da volta para a mesa |
| `base` | o que todo jogo recebe do `base.js` |
| `telas` | toda tela de todo jogo cabe, em quatro tamanhos |

Os jogos online usam a [biblioteca de salas](https://github.com/igorcruzf/academia_boardgame_backend)
para que ninguém perca a sala ao fechar a aba.

Rodar localmente: `python -m http.server 4173` e abrir `http://localhost:4173`.
