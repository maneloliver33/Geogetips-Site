/**
 * As casas que a operação de facto usa, medidas na planilha ao vivo.
 *
 * ## Por que existe (#564)
 *
 * O registro de `BookieBadge.tsx` diz quais casas o site sabe desenhar. Nada
 * dizia quais a operação realmente usa — e é no vão entre as duas listas que
 * mora o defeito: casa nova entra na planilha, o site cai na pílula de reserva
 * e **ninguém é avisado**, porque a reserva faz o certo em silêncio. Em
 * novembro e dezembro de 2026 entraram vinte e cinco casas de uma vez e a
 * única coisa que acusou foi alguém olhar para a tela.
 *
 * Esta lista é o outro lado da comparação. `BookieBadge.test.ts` cruza as duas
 * e reprova quando uma casa daqui não tem pílula lá.
 *
 * ## Por que é datilografada, e não lida da planilha
 *
 * Pela mesma razão de `e2e/rotas.ts` não importar o mapa de caminhos do site:
 * teste que lê a mesma fonte que o código passa a conferir o site contra ele
 * mesmo. E há a razão prática, que `BookieBadge.test.ts` já tinha escrito
 * antes desta lista existir: "teste que lê dado vivo fica vermelho por motivo
 * que não é código". O CI não fala com a planilha, e é bom que não fale.
 *
 * Quem mantém esta lista honesta é `npm run checar:casas`, que lê a planilha
 * no ar e imprime o que falta aqui. Ele nunca reescreve este arquivo: a lista
 * é decisão de quem a lê, não despejo de máquina.
 *
 * ## O que os números são, e o que não são
 *
 * `apostas` é uma fotografia de 22/12/2026, e vai ficar desatualizada no dia
 * seguinte — de propósito. Serve para ordenar a lista e para a trava dizer o
 * tamanho do estrago ("Golazo, 654 apostas") em vez de só o nome. **Nenhum
 * teto de aprovação depende deles**, justamente porque apodrecem.
 *
 * Quem decide aprovação é `SEM_PILULA_ACEITAS`, logo abaixo.
 *
 * ## Grafias repetidas são de propósito
 *
 * "Br365" e "BR365" estão as duas aqui, e "Versus" e "versus" também, porque é
 * o que a planilha escreve. `chaveDeCasa` tira caixa e espaço, então as duas
 * caem na mesma chave e resolvem na mesma entrada do registro — foi para isso
 * que a #289 a escreveu. Juntá-las aqui esconderia o que a planilha de facto
 * tem.
 */
export const MEDIDO_EM = "22/12/2026";

/**
 * Quantas apostas tinham casa escrita na medição de `MEDIDO_EM`.
 *
 * Fica à parte da soma da lista porque é o total que o comando leu, e serve de
 * controle: se um dia a soma de `CASAS_EM_USO` se afastar muito disto, alguém
 * editou a lista à mão sem medir.
 */
export const APOSTAS_MEDIDAS = 10_869;

export interface CasaEmUso {
  /** A grafia como a planilha a escreve, sem normalizar. */
  nome: string;
  /** Fotografia de `MEDIDO_EM`. Não vale como teto de nada. */
  apostas: number;
}

/**
 * Casas que a operação usa e que o registro **pode** não desenhar, com motivo.
 *
 * Vazia hoje, e é essa a afirmação: em 22/12/2026, as 92 casas da planilha
 * tinham todas pílula. Mesmo papel do `SALTOS_ESPERADOS = 0` de
 * `scripts/relator-de-saltos.mjs` — teto escrito, não teto deduzido.
 *
 * Quem precisar de pôr uma casa aqui tem de escrever por que, no comentário ao
 * lado. "Ainda não achei a arte" é motivo; silêncio não é.
 */
export const SEM_PILULA_ACEITAS: readonly string[] = [];

/** Em ordem de volume na medição, que é a ordem em que o comando as imprime. */
export const CASAS_EM_USO: CasaEmUso[] = [
  { nome: "Bet365", apostas: 1420 },
  { nome: "Betano", apostas: 1253 },
  { nome: "Lottu", apostas: 858 },
  { nome: "Novibet", apostas: 828 },
  { nome: "Golazo", apostas: 654 },
  { nome: "BETesporte", apostas: 573 },
  { nome: "Esportes da Sorte", apostas: 504 },
  { nome: "Cloudbet", apostas: 462 },
  { nome: "Kalshi", apostas: 449 },
  { nome: "99play", apostas: 336 },
  { nome: "Esportiva", apostas: 324 },
  { nome: "Versus", apostas: 243 },
  { nome: "Stake", apostas: 227 },
  { nome: "Bolsa de Aposta", apostas: 206 },
  { nome: "SportingBet", apostas: 204 },
  { nome: "7K Bet", apostas: 146 },
  { nome: "Jogo de Ouro", apostas: 146 },
  { nome: "Forra", apostas: 137 },
  { nome: "Br365", apostas: 109 },
  { nome: "BetBra", apostas: 108 },
  { nome: "Campeon", apostas: 104 },
  { nome: "Estrela", apostas: 103 },
  { nome: "Rei do Pitaco", apostas: 101 },
  { nome: "Jogada7", apostas: 91 },
  { nome: "Betfair", apostas: 91 },
  { nome: "Bet MGM", apostas: 87 },
  { nome: "Betnacional", apostas: 78 },
  { nome: "Betfast", apostas: 72 },
  { nome: "Vai de Bet", apostas: 59 },
  { nome: "Pagol", apostas: 56 },
  { nome: "Faz1", apostas: 45 },
  { nome: "Bingo em Casa", apostas: 41 },
  { nome: "Bulls", apostas: 41 },
  { nome: "Ona", apostas: 40 },
  { nome: "Betpix", apostas: 38 },
  { nome: "Multi", apostas: 38 },
  { nome: "Polymarket", apostas: 37 },
  { nome: "Luck Leopard", apostas: 34 },
  { nome: "Br4", apostas: 33 },
  { nome: "Betaro", apostas: 32 },
  { nome: "Bateu", apostas: 32 },
  { nome: "Betou", apostas: 30 },
  { nome: "Vupi", apostas: 29 },
  { nome: "Fullt", apostas: 28 },
  { nome: "Bravo", apostas: 26 },
  { nome: "Betvip", apostas: 24 },
  { nome: "7Games", apostas: 19 },
  { nome: "Tivo", apostas: 19 },
  { nome: "BetRebels", apostas: 18 },
  { nome: "Betsul", apostas: 18 },
  { nome: "Aposta Ganha", apostas: 17 },
  { nome: "Ginga", apostas: 15 },
  { nome: "Betao", apostas: 14 },
  { nome: "Brasil da Sorte", apostas: 14 },
  { nome: "Ice", apostas: 12 },
  { nome: "Buffalos", apostas: 12 },
  { nome: "Capita10", apostas: 11 },
  { nome: "BR365", apostas: 10 },
  { nome: "Evo365", apostas: 10 },
  { nome: "Gorillas", apostas: 9 },
  { nome: "Viva", apostas: 8 },
  { nome: "Match", apostas: 8 },
  { nome: "Melbet", apostas: 6 },
  { nome: "4play", apostas: 5 },
  { nome: "Betsson", apostas: 5 },
  { nome: "Lottoland", apostas: 5 },
  { nome: "Betako", apostas: 4 },
  { nome: "Gol365", apostas: 4 },
  { nome: "Finta", apostas: 4 },
  { nome: "PiratePots", apostas: 4 },
  { nome: "Cassino", apostas: 4 },
  { nome: "R7", apostas: 3 },
  { nome: "Casa de Apostas", apostas: 3 },
  { nome: "Superbet", apostas: 3 },
  { nome: "Gol de Bet", apostas: 3 },
  { nome: "Velvet", apostas: 2 },
  { nome: "Superboom", apostas: 2 },
  { nome: "Futamina", apostas: 2 },
  { nome: "Luck Volt", apostas: 2 },
  { nome: "Lance de Sorte", apostas: 2 },
  { nome: "4win", apostas: 2 },
  { nome: "Aposta Tudo", apostas: 2 },
  { nome: "Falcons", apostas: 2 },
  { nome: "Jogou", apostas: 1 },
  { nome: "Copa Win", apostas: 1 },
  { nome: "Giro Certo", apostas: 1 },
  { nome: "Luna", apostas: 1 },
  { nome: "Rcasino", apostas: 1 },
  { nome: "versus", apostas: 1 },
  { nome: "Bingo Plus", apostas: 1 },
  { nome: "Suprema", apostas: 1 },
  { nome: "BetBoo", apostas: 1 },
];
