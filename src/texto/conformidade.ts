/**
 * As frases de conformidade que mais de uma tela diz (#297).
 *
 * ## Por que existe
 *
 * Porque as três estavam redigitadas à mão em três arquivos, e tinham
 * divergido. Medido em 10/12/2026, antes desta mudança:
 *
 * - `moldura.ts` dizia "never to recover losses";
 * - `perguntas.ts` dizia "never to recover **a loss**";
 * - `calculadora.ts` cortava a oração inteira.
 *
 * E nada acusava. `scripts/checar-conformidade.mjs` já trata a redação do
 * rodapé como canônica — `site: "never to recover losses"` está escrito lá —,
 * mas ele pergunta se a frase existe em **algum** lugar da superfície do site,
 * e o rodapé já respondia sim pelos outros dois.
 *
 * ## Por que aqui, e não em `lib/`
 *
 * Porque é o que uma pessoa lê, e `texto/` é a camada do que se lê. Os três
 * consumidores já são de `texto/`, então não há travessia de camada nenhuma:
 * é uma frase que sai de três arquivos irmãos e passa a sair de um.
 *
 * ## O que está aqui é o que se repete
 *
 * Só as três que mais de uma tela diz. Não é "o arquivo da conformidade": é o
 * fim da cópia. Duas frases de conformidade continuam no rodapé, porque o
 * rodapé é a única tela que as diz:
 *
 * - `"Past performance does not indicate future results."`
 * - `"Prohibited for anyone under 18."`
 *
 * ## A idade aparece em duas formas, e as duas estão certas
 *
 * O rodapé diz `"Prohibited for anyone under 18."`, encostada no selo `18+`
 * que lhe dá o sujeito. O FAQ diz `"Betting is prohibited for anyone under
 * 18."`, sozinha no fim de um parágrafo, onde sem sujeito ela não fecha.
 *
 * Não é descuido, e por isso não entrou aqui: unificar as duas estragaria a
 * leitura de uma delas. Quem vier depois não precisa "consertar" isto.
 *
 * ## O que a #130 muda, e o que ela não muda
 *
 * A #130 troca **as palavras**, por decisão de jurisdição — idade mínima e
 * canal de apoio. O que ela não precisa mais fazer é caçar as cópias: a partir
 * daqui, cada uma destas frases se troca num lugar, e as três telas seguem.
 */

import type { Molde } from "./molde";

export const AVISO = {
  /** O risco, na forma que o `checar-conformidade.mjs` cobra. */
  risco: "Betting involves a risk of financial loss.",

  /**
   * O conselho de não perseguir prejuízo.
   *
   * As duas orações andam juntas: "só o que pode perder" sem "nunca para
   * recuperar" é metade do conselho, e era assim que a calculadora saía.
   */
  naoPersiga: "Only bet what you can afford to lose, and never to recover losses.",

  /** O que o GeogeTips **não** é — a frase que define o enquadramento. */
  naoSomos:
    "We are not a bookmaker, we do not broker bets and we do not guarantee returns.",
} as const;

/**
 * O mesmo em português, **em preparo**: traduzido e conferido, ainda não ligado.
 *
 * ## Por que este arquivo é o primeiro a ser traduzido (#467)
 *
 * Porque quatro dicionários **embutem** o texto dele dentro das próprias
 * frases — `moldura`, `calculadora`, `juridico` e `perguntas`, em 10 usos. Um
 * `MOLDURA_PT` escrito antes deste sairia com a frase do meio em inglês, e não
 * haveria conserto possível dentro de `moldura.ts`.
 *
 * ## O que não mudou, e é de propósito
 *
 * A **semântica regulada**. Cada uma das três diz exatamente o que a inglesa
 * diz: o risco de perda, o conselho de não perseguir prejuízo com as duas
 * orações juntas, e o que o GeogeTips não é. Tradução de texto regulado não é
 * lugar para melhorar a redação — é lugar para dizer o mesmo.
 *
 * `scripts/checar-conformidade.mjs` passou a cobrar estas três em português,
 * pelo mesmo mecanismo com que cobra as inglesas.
 */
export const AVISO_PT: Molde<typeof AVISO> = {
  risco: "Apostar envolve risco de perda financeira.",

  naoPersiga: "Aposte só o que você pode perder, e nunca para recuperar prejuízo.",

  naoSomos:
    "Não somos casa de apostas, não intermediamos apostas e não garantimos retorno.",
};
