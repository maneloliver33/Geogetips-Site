/**
 * O texto do bloco do Telegram: o botão e a faixa de conversão.
 *
 * Dez entradas, tiradas das 161 linhas de `src/components/Telegram.tsx`. Duas
 * delas são listas — o título em duas linhas e as três promessas —, então as
 * dez somam treze frases.
 *
 * É o texto mais visto do site. A faixa fecha a home e as cinco telas de
 * dados, e o botão mora no cabeçalho, que aparece em todas elas — então é o
 * único bloco desta issue cujo retrato precisou medir o `body`, e não o
 * `main`.
 *
 * ## Por que os dois rótulos do botão moram juntos
 *
 * O mesmo botão tem dois rótulos: "Join the free group" quase sempre, e
 * "Join free" no cabeçalho, que a navegação passa por prop porque ali não
 * cabe a frase inteira. Os dois ficam aqui, e não um aqui e outro em
 * `moldura.ts`: são o mesmo botão dizendo a mesma coisa em dois tamanhos, e
 * separá-los faria o dia da tradução ter de descobrir que existe um segundo.
 *
 * ## Uma frase que sai em dois lugares
 *
 * `botao` é o rótulo padrão de `BotaoTelegram` **e** o texto do botão grande
 * da faixa, que é outro elemento com a mesma palavra. Uma entrada só, de
 * propósito: é a mesma ação, e vê-las divergirem seria defeito, não escolha.
 *
 * ## O que não entra
 *
 * O nome do grupo pago na chamada da lista de espera — "GeogeTips - Sigma" —
 * vem de `src/lib/grupos.ts`, com o `id` que vai ao endereço. É da #151.
 * Também ficam fora os endereços (`TELEGRAM_URL`, `PLANILHA_URL`,
 * `URL_LISTA_DE_ESPERA`) e o arroba do rodapé, que é identificador de conta e
 * não texto: ele está **dentro** da frase do rodapé porque a frase inteira é
 * uma linha só de crédito, e partir isso para proteger um arroba custaria mais
 * do que vale.
 */

import type { Idioma } from "@/lib/caminhos";
import type { Molde } from "./molde";

const TELEGRAM = {
  /** O rótulo do botão, e o do botão grande da faixa. Ver o topo do arquivo. */
  botao: "Join the free group",
  /** O mesmo botão, onde a frase inteira não cabe: o cabeçalho. */
  botaoCurto: "Join free",

  secao: {
    selo: "Free group",

    /**
     * O título em duas linhas, com `<br>` entre elas.
     *
     * Duas entradas pelo mesmo motivo do título da home: a quebra é decisão de
     * desenho, e cada idioma precisa poder decidi-la de novo.
     */
    titulo: ["The numbers are open.", "So is the group."],

    texto:
      "Everything you see on this site comes from the same tips that are sent on " +
      "the channel. Join, follow along for a few days and check the results in the " +
      "spreadsheet before deciding anything.",

    /** As três promessas, na ordem em que a faixa as lista. */
    beneficios: [
      "The tips arrive on Telegram, the moment they go out",
      "Every bet becomes a row in the spreadsheet — including the ones that go red",
      "Free to join, no sign-up",
    ],

    planilha: "Check the spreadsheet",

    /**
     * A chamada da lista de espera, que só aparece quando a página do grupo
     * pago existe. O nome do grupo vem do catálogo, em `lib/grupos.ts`.
     */
    listaDeEspera: (grupo: string) => `${grupo}, our paid group, is coming soon.`,
    entrarNaLista: "Join the waiting list",

    /** A linha de crédito do fim, com o arroba e o aviso de idade. */
    rodape: "@vemproGeogeTips · spreadsheet open in read-only mode · 18+",
  },
} as const;

/** A tabela por idioma, e o porquê desta forma: ver `GLOSSARIO.md`. */
const TELEGRAM_POR_IDIOMA = { en: TELEGRAM } satisfies Record<
  Idioma,
  Molde<typeof TELEGRAM>
>;

/** O acessador: entrega o dicionário do idioma pedido. */
export function textoDoTelegram(idioma: Idioma) {
  return TELEGRAM_POR_IDIOMA[idioma];
}
