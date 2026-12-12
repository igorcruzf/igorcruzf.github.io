// Catálogo da Igoteca. Para acrescentar um jogo, copie um bloco e ajuste.
//
// celulares: 'um'   → precisa de 1 celular só (passa de mão em mão ou fica no meio da mesa)
//            'cada' → cada pessoa joga no próprio celular
// tipo:      'coop' (todo mundo junto) ou 'versus' (cada um por si)
// jogadores: [mínimo, máximo]; use null no máximo quando não houver limite
// capa:      nome de um estilo de capa definido em style.css (.capa-<nome>)

window.IGOTECA_JOGOS = [
  {
    id: 'sem-eco',
    nome: 'Sem eco',
    baseadoEm: 'Só Uma',
    url: 'https://igorcruzf.github.io/sem-eco/',
    repo: 'https://github.com/igorcruzf/sem-eco',
    capa: 'sem-eco',
    celulares: 'cada',
    tipo: 'coop',
    jogadores: [3, 12],
    genero: 'Palavras',
    resumo: 'Todo mundo escreve uma palavra de dica. Se duas forem iguais, as duas somem. Uma pessoa tenta adivinhar.',
    passos: [
      'Na sua vez, você escolhe um número de 1 a 5 sem ver a carta. Os outros veem as palavras e qual você escolheu.',
      'Cada um escreve uma dica de uma palavra só, em segredo. Com 3 pessoas, cada um escreve duas.',
      'As dicas iguais ou da mesma família são cortadas: na mesa, comparando os celulares; no modo online, o app corta sozinho.',
      'Quem adivinha vê só as dicas que sobraram e dá um palpite. Errar custa duas cartas; passar custa uma.',
      'São 13 cartas. O placar é quantas o grupo acertou junto.',
    ],
    observacao: 'Fechou a aba sem querer? É só abrir de novo: você volta para a mesma sala.',
  },
  {
    id: 'notas',
    nome: 'Notas',
    baseadoEm: 'Ito',
    url: 'https://igorcruzf.github.io/notas/',
    repo: 'https://github.com/igorcruzf/notas',
    capa: 'notas',
    celulares: 'cada',
    tipo: 'coop',
    jogadores: [2, 15],
    genero: 'Números e conversa',
    resumo: 'Cada um recebe um número secreto, fala algo do tema que “vale” esse número e o grupo tenta pôr os celulares em ordem.',
    passos: [
      'Quem cria a sala escolhe a faixa das cartas (por exemplo, de 1 a 100) e passa o código.',
      'Cada rodada sorteia um número diferente para cada pessoa.',
      'Sai um tema, como “Coisas pesadas”. Quem tem 95 diz “um caminhão”; quem tem 3, “uma pena”.',
      'Coloquem os celulares em fila na mesa, do menor para o maior, sem falar números.',
      'Virem as cartas de uma ponta à outra. O app marca todo número que saiu fora de ordem.',
    ],
    observacao: 'Dá para importar temas próprios. Fechou a aba? Abra de novo e volte para a sala.',
  },
  {
    id: 'academia',
    nome: 'Academia',
    baseadoEm: 'Academia',
    url: 'https://igorcruzf.github.io/academia_boardgame/',
    repo: 'https://github.com/igorcruzf/academia_boardgame',
    capa: 'academia',
    celulares: 'cada',
    tipo: 'versus',
    jogadores: [3, null],
    genero: 'Blefe e palavras',
    resumo: 'Uma palavra rara, várias definições inventadas e uma verdadeira. Engane os outros e descubra qual é a certa.',
    passos: [
      'A cada rodada alguém modera e sorteia uma palavra difícil, que já vem com a definição verdadeira.',
      'Cada jogador escreve no celular uma definição inventada que pareça de dicionário.',
      'O moderador lê todas em voz alta, em ordem sorteada, junto com a verdadeira.',
      'Cada um vota pelo celular na definição que acha certa.',
      'Acertar vale 2 pontos e cada voto no seu blefe vale 1. O app soma o placar.',
    ],
    observacao: 'Tem baralho próprio com 1500 palavras, ou usa as cartas do jogo físico.',
  },
];
