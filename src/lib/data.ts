import { doISO, inicioDeHoje, isoDoTimestamp, MS_POR_DIA } from "./date";
import type { BetItem } from "./types";

/**
 * Dados de demonstração. Só são servidos com o modo demonstração ligado por
 * `NEXT_PUBLIC_USE_MOCK` — nunca como fallback silencioso de erro. As grafias
 * que ligam estão em `src/lib/bandeiras.ts`; eram só `1` até a #368. Stakes
 * calibradas para 1u = R$ 100,00.
 *
 * ## Por que o mercado está em português, num site inteiro em inglês (#229)
 *
 * Porque a planilha escreve português na coluna `TIP`, e **espelhar a planilha é
 * o trabalho deste arquivo**. O site é lido em inglês e o mercado sai "Over 2.5
 * Gols" porque é assim que a célula chega.
 *
 * A decisão do dono, de 19/12/2026, é consertar na origem: o OddLogger passa a
 * escrever o mercado em inglês, e nenhuma linha de `src/` muda por causa disso.
 * As outras duas saídas caíram por medição — traduzir na exibição precisaria de
 * um mapa de vocabulário aberto (1213 textos distintos em 1340 apostas, a mesma
 * aposta escrita de formas diferentes), e o que não casasse sairia cru.
 *
 * Então aqui **não se traduz mercado**. Um mock mais inglês do que a produção
 * seria uma demonstração que mente, e a suíte de tela passaria a fotografar uma
 * tela que ninguém vê. O que este arquivo tem de parar de fazer é outra coisa:
 * **inventar texto de tela**.
 *
 * ## A diferença, e como ela se cobra
 *
 * Espelhar é transcrever célula; inventar é escrever frase. As duas apostas que
 * o grupo pago precisa de esconder traziam quatro rótulos inventados — texto a
 * descrever o próprio teste, em português, que nunca espelhou planilha nenhuma.
 * Esses saíram.
 *
 * `demonstracao.test.ts` cobra a regra que os teria barrado, e ela não fala de
 * idioma nenhum: **todo campo de texto de toda aposta da demonstração é ou um
 * valor que o espelho também escreve, ou um rótulo montado a partir do próprio
 * `id`**. Medido antes do conserto, os únicos quatro valores de texto fora do
 * espelho em todo o conjunto do Sigma eram exatamente aqueles quatro.
 */

export const MOCK_BETS: BetItem[] = [
  {
    id: "bet-1",
    data: "27/08/2026",
    esporte: "Futebol",
    tipster: "MarceloTips",
    partida: "Barcelona x Real Madrid",
    tip: "Ambas Marcam — Sim",
    casa: "Bet365",
    odd: 1.72,
    valor: 200.0,
    unidades: 2.0,
    resultado: "GREEN",
    lucro: 144.0,
  },
  {
    id: "bet-2",
    data: "27/08/2026",
    esporte: "NBA",
    tipster: "DiegoNBA",
    partida: "Lakers x Celtics",
    tip: "LeBron James +25.5 Pontos",
    casa: "BetPix365",
    odd: 1.85,
    valor: 150.0,
    unidades: 1.5,
    resultado: "GREEN",
    lucro: 127.5,
  },
  {
    id: "bet-3",
    data: "26/08/2026",
    esporte: "Futebol",
    tipster: "RafaBets",
    partida: "Palmeiras x Flamengo",
    tip: "Over 2.5 Gols",
    casa: "Betano",
    odd: 2.1,
    valor: 100.0,
    unidades: 1.0,
    resultado: "RED",
    lucro: -100.0,
  },
  {
    id: "bet-4",
    data: "26/08/2026",
    esporte: "NBA",
    tipster: "DiegoNBA",
    partida: "Warriors x Nuggets",
    tip: "Stephen Curry +4.5 Cestas de 3",
    casa: "Novibet",
    odd: 2.2,
    valor: 50.0,
    unidades: 0.5,
    resultado: "PENDENTE",
    lucro: 0.0,
  },
  {
    id: "bet-5",
    data: "25/08/2026",
    esporte: "Futebol",
    tipster: "MarceloTips",
    // Nome acentuado de propósito: é o que o teste de busca sem acento usa, e
    // a planilha real grafa o mesmo time das duas formas.
    partida: "Inter de Milão x Napoli",
    tip: "ML Inter de Milão",
    casa: "Bet365",
    odd: 1.95,
    valor: 200.0,
    unidades: 2.0,
    resultado: "GREEN",
    lucro: 190.0,
  },
  {
    id: "bet-6",
    data: "25/08/2026",
    esporte: "Futebol",
    tipster: "RafaBets",
    partida: "Man City x Arsenal",
    tip: "BTTS + Over 2.5",
    /*
     * Cloudbet e não Sportingbet, porque é a única casa do registro com arte
     * compacta (#617) e sem ela nenhuma prova de tela alcança esse caminho: a
     * varredura não acharia pílula de duas artes e passaria verde sem medir.
     *
     * Não é dado torcido. A Cloudbet é a mais comprida das 131, a 12,1:1, e no
     * feed de dezembro responde por 33 das 191 apostas — era o mock que não a
     * representava. Procurando cada casa do mock nas provas, sem distinguir
     * maiúsculas: Bet365, BetPix365, Betano, 99play e Bravo são nomeadas por
     * alguma régua; Novibet, SportingBet e Esporte da Sorte não são nomeadas
     * por nenhuma. A escolha caiu numa dessas três, e trocar o nome não mexe em
     * odd, valor nem resultado: nenhuma soma do mock muda.
     */
    casa: "Cloudbet",
    odd: 2.45,
    valor: 100.0,
    unidades: 1.0,
    resultado: "GREEN",
    lucro: 145.0,
  },
  {
    id: "bet-7",
    data: "24/08/2026",
    esporte: "NBA",
    tipster: "LucasPicks",
    partida: "MEM Grizzlies x DEN Nuggets",
    tip: "Jamal Murray -3.5 Cestas de 3 Convertidas",
    casa: "Betano",
    odd: 1.64,
    valor: 75.0,
    unidades: 0.75,
    resultado: "RED",
    lucro: -75.0,
  },
  {
    id: "bet-8",
    data: "24/08/2026",
    esporte: "Futebol",
    tipster: "MarceloTips",
    partida: "Parma x Juventus",
    tip: "ML Juventus",
    casa: "BetPix365",
    odd: 2.06,
    valor: 75.0,
    unidades: 0.75,
    resultado: "GREEN",
    lucro: 79.5,
  },
  {
    id: "bet-9",
    data: "23/08/2026",
    esporte: "NBA",
    tipster: "LucasPicks",
    partida: "Houston Rockets x NY Knicks",
    tip: "Tari Eason -6.5 Rebotes",
    // Esta casa esteve aqui, de 13 a 21/12/2026, para levar o caminho do
    // monograma às telas da suíte: era a única do mock sem arquivo de logo, e
    // o círculo das iniciais — branco a 22% composto sobre o `bg` — é a
    // superfície mais apertada do componente (#553).
    //
    // Deixou de servir para isso, e fica escrito para ninguém procurar o que
    // não está lá: a 99play recebeu arte, e hoje NENHUMA casa do registro sai
    // por monograma. A varredura de contraste do `e2e/tema.spec.ts` já não vê
    // essa superfície, porque ela não existe em tela nenhuma. Quem guarda a
    // conta dela agora é `BookieBadge.test.ts`, que reprova no dia em que
    // entrar casa sem arquivo.
    casa: "99play",
    odd: 1.64,
    valor: 50.0,
    unidades: 0.5,
    resultado: "RED",
    lucro: -50.0,
  },
  {
    id: "bet-10",
    data: "23/08/2026",
    esporte: "Futebol",
    tipster: "RafaBets",
    partida: "Genoa x Udinese",
    tip: "Ambas Marcam — Sim",
    casa: "Esporte da Sorte",
    odd: 5.2,
    valor: 75.0,
    unidades: 0.75,
    resultado: "PENDENTE",
    lucro: 0.0,
  },
  {
    id: "bet-11",
    data: "24/08/2026",
    esporte: "Tênis",
    tipster: "LucasPicks",
    partida: "Alcaraz x Sinner",
    tip: "Over 3.5 Sets",
    /*
     * A única casa de marca branca da demonstração, e está aqui de propósito
     * (#568).
     *
     * O `bg` da Bravo é `#FFFFFF` exato: sobre o cartão branco dá 1,00:1, que é
     * identidade e não aproximação, e é por isso que a pílula dela ganha
     * contorno no tema claro. Sem nenhuma casa assim, o mock não exercitava a
     * metade "tem contorno" dessa decisão, e `e2e/tema.spec.ts` só conseguia
     * medir a outra — afirmação de uma metade só.
     *
     * Não é dado torcido para o teste passar: das 92 casas que a operação usava
     * em 22/12/2026, **cinco** são de marca branca, e a Betfast sozinha tinha 72
     * apostas. Era o mock que não representava isso.
     */
    casa: "Bravo",
    odd: 2.3,
    valor: 100.0,
    unidades: 1.0,
    // Anulada: stake devolvida, fora da conta de acerto e de ROI
    resultado: "VOID",
    lucro: 0.0,
  },
];

/**
 * Resumo mensal de demonstração. Serve para exercitar a tela de histórico,
 * que precisa de vários meses — o MOCK_BETS cobre só um.
 * Inclui um mês negativo de propósito: é o caso que a tela existe para mostrar.
 */
export const MOCK_RESUMO_MESES = [
  {
    aba: "Agosto26",
    apostas: 11,
    greens: 5,
    reds: 3,
    pendentes: 2,
    voids: 1,
    lucro: 461.0,
    apostado: 950.0,
    oddMedia: 2.28,
  },
  {
    aba: "Julho26",
    apostas: 128,
    greens: 61,
    reds: 64,
    pendentes: 0,
    voids: 3,
    lucro: 1240.5,
    apostado: 12800.0,
    oddMedia: 2.05,
  },
  {
    aba: "Junho26",
    apostas: 96,
    greens: 39,
    reds: 55,
    pendentes: 0,
    voids: 2,
    lucro: -880.0,
    apostado: 9600.0,
    oddMedia: 2.41,
  },
  {
    aba: "Maio26",
    apostas: 143,
    greens: 72,
    reds: 68,
    pendentes: 0,
    voids: 3,
    lucro: 2115.75,
    apostado: 14300.0,
    oddMedia: 1.98,
  },
  {
    aba: "Abril26",
    apostas: 87,
    greens: 41,
    reds: 44,
    pendentes: 0,
    voids: 2,
    lucro: 305.2,
    apostado: 8700.0,
    oddMedia: 2.12,
  },
];

/**
 * Apostas de demonstração do GeogeTips - Sigma (#72).
 *
 * Parte das mesmas do gratuito, com outros ids, e duas lançadas hoje e ontem.
 * Essas duas existem para o atraso público ter o que esconder: com o grupo
 * pago no modo demonstração, a API tem de devolvê-las fora da resposta, e os
 * testes de tela conferem isso.
 */
/**
 * O rótulo das apostas que o código **inventa**, montado a partir do `id` delas.
 *
 * Elas existem para o atraso de três dias do grupo pago ter o que esconder, e
 * por isso ninguém as lê: o atraso esconde-as, e foi essa invisibilidade que
 * deixou o português delas atravessar a virada de idioma inteira. A varredura de
 * língua da suíte lê o `main` de cada rota, e estas nunca chegam lá.
 *
 * O conserto não é traduzir o texto — é **o texto deixar de ser texto**. Sai do
 * `id`, então literal aqui volta a ser invenção, em qualquer idioma, e é isso
 * que a trava cobra: a origem do valor, não a língua dele. Traduzi-los para
 * inglês teria calado o sintoma e deixado a porta aberta.
 *
 * O `id` entra como argumento e repete o que o objeto já declara. É de
 * propósito: a trava monta o rótulo a partir de `aposta.id`, logo divergir os
 * dois é vermelho.
 */
export function rotuloDeFixture(id: string, papel: "partida" | "tip"): string {
  const oQueE = papel === "partida" ? "match" : "tip";
  return `Fixture ${id}: ${oQueE} held back by the delay`;
}

export function apostasDemonstracaoSigma(ref: Date = new Date()): BetItem[] {
  // "Hoje" aqui tem de ser o mesmo "hoje" que o atraso do grupo usa para
  // esconder — `ultimoDiaVisivel`, que sai de `inicioDeHoje`. Com o relógio do
  // processo, entre 21h e meia-noite de São Paulo um servidor em UTC já virou o
  // dia e `dia(0)` devolvia a data de amanhã: as duas apostas que existem para
  // o atraso ter o que esconder caíam do outro lado da fronteira.
  const dia = (atras: number) =>
    doISO(isoDoTimestamp(inicioDeHoje(ref) - atras * MS_POR_DIA));
  const recentes: BetItem[] = [
    {
      id: "sigma-hoje",
      data: dia(0),
      esporte: "Futebol",
      tipster: "MarceloTips",
      partida: rotuloDeFixture("sigma-hoje", "partida"),
      tip: rotuloDeFixture("sigma-hoje", "tip"),
      casa: "Bet365",
      odd: 2.1,
      valor: 100.0,
      unidades: 1.0,
      resultado: "PENDENTE",
      lucro: 0,
    },
    {
      id: "sigma-ontem",
      data: dia(1),
      esporte: "Futebol",
      tipster: "RafaBets",
      partida: rotuloDeFixture("sigma-ontem", "partida"),
      tip: rotuloDeFixture("sigma-ontem", "tip"),
      casa: "Betano",
      odd: 1.9,
      valor: 100.0,
      unidades: 1.0,
      resultado: "GREEN",
      lucro: 90.0,
    },
  ];
  return [
    ...recentes,
    ...MOCK_BETS.filter((_, i) => i % 2 === 0).map((b) => ({
      ...b,
      id: `sigma-${b.id}`,
    })),
  ];
}
