import type { Idioma } from "@/lib/caminhos";
import type { Molde } from "./molde";
import { formatarUnidades } from "@/lib/format";
import { contagem, type Periodo, type Trecho } from "./forma";

/**
 * O texto da tela de Adms.
 *
 * Vinte e cinco entradas, dez delas montadas, tiradas das 411 linhas de
 * `src/app/[locale]/tipsters/page.tsx`. É a primeira que precisa do `Trecho` — a frase de
 * escopo leva o nome do período em negrito **no meio**, e partir isso em
 * pedaços travaria a ordem das palavras.
 *
 * ## Uma inconsistência preservada, e uma que o inglês desfez
 *
 * **"anuladas" contra "void" acabou.** O `aria-label` da barra de composição
 * dizia "anuladas" e o selo logo abaixo dela dizia "void" — a mesma coisa, com
 * duas palavras, na mesma tela. No glossário da #218 `anulada` **é** `void`, e
 * não há segunda palavra inglesa para escolher: os dois passam a dizer "void",
 * e a divergência sumiu sozinha. Foi a única saída que a virada uniformizou
 * sem ninguém decidir, e está registrada no teste que antes a prendia.
 *
 * **O plural dos selos é um "s" colado.** "green" vira "greens", "pending bet"
 * vira "pending bets". Funciona em português e em inglês, e quebra na primeira
 * língua que pluralize de outro jeito — e já quase quebrou aqui: "pending",
 * sozinho, viraria "pendings", e por isso o selo diz "pending bet".
 *
 * A que sobrou fica como está, escrita aqui, onde aparece, em vez de escondida
 * no meio do JSX.
 */

const ADMS = {
  selo: "Ranking",

  /** A frase com o período em negrito no meio. Ver `Trecho`, em forma.ts. */
  escopo: (p: Periodo): Trecho[] => [
    p.agregado
      ? "Win rate and profit per unit over "
      : "Win rate and profit per unit in ",
    { forte: p.nome },
    ". The rate counts settled bets only.",
  ],

  vazio: (p: Periodo) =>
    p.agregado
      ? "No tipster with data over all months."
      : `No tipster with data in ${p.nome}.`,

  cartao: {
    aria: (adm: string) => `View the performance of ${adm} by bookmaker and by sport`,
    topo: "Top #1",
    lucro: "Net profit",
    acerto: "Win rate",
    volume: "Volume",
    roi: "ROI",
    apostas: (n: number) => contagem(n, "bet", "bets"),
    composicao: "Tip breakdown",
    oddMedia: (odd: string) => `average odd ${odd}`,

    /**
     * A barra falada: os quatro números e o total numa frase só.
     *
     * Dizia "anuladas" onde o selo abaixo diz "void"; em inglês as duas são a
     * mesma palavra — ver o topo do arquivo.
     *
     * O total já flexionava; `anuladas` e `pendentes` estavam colados, e saíam
     * errados **com o dado de demonstração** — `LucasPicks` tem uma anulada e
     * `DiegoNBA` tem uma pendente, então a frase dizia "1 anuladas" e
     * "1 pendentes" na suíte de tela, sem nenhum teste alcançar o `aria-label`.
     * É a #180.
     *
     * Em inglês `pending` não flexiona, e por isso as duas formas de
     * `contagem` são a mesma palavra: "1 pending" e "2 pending". Não é
     * descuido — é o adjetivo inglês, e o que mudaria a frase seria forçar um
     * "pendings" que não existe.
     *
     * `greens` e `reds` entram formatados e não flexionam: o site escreve
     * "5 green, 3 red", e o estrangeirismo fica no singular.
     */
    ariaDaBarra: (d: {
      adm: string;
      greens: string;
      reds: string;
      anuladas: number;
      pendentes: number;
      total: number;
    }) =>
      `${d.adm}: ${d.greens} green, ${d.reds} red, ` +
      `${contagem(d.anuladas, "void", "voids")}, ` +
      `${contagem(d.pendentes, "pending", "pending")}, ` +
      `of ${contagem(d.total, "bet", "bets")}`,

    /** Os rótulos dos quatro selos, na ordem em que a barra os desenha. */
    fatias: {
      green: "green",
      red: "red",
      void: "void",
      pendente: "pending bet",
    },

    /**
     * O selo de uma fatia: "3 greens", "1 pending bet".
     *
     * O componente filtra as fatias com zero antes de desenhar, então `n` é
     * sempre pelo menos 1 — e o `n > 1 ? "s" : ""` que estava no JSX é um
     * plural comum escrito de outro jeito.
     */
    fatia: (n: number, rotulo: string) => contagem(n, rotulo, `${rotulo}s`),
  },

  detalhe: {
    rotulo: (adm: string) => `Performance of ${adm} by bookmaker and by sport`,
    resumo: (d: { apostas: number; periodo: Periodo; unidades: number }) =>
      d.periodo.agregado
        ? `${contagem(d.apostas, "bet", "bets")} over all months · ` +
          `${formatarUnidades(d.unidades)}`
        : `${contagem(d.apostas, "bet", "bets")} in ${d.periodo.nome} · ` +
          `${formatarUnidades(d.unidades)}`,
    porCasa: "By bookmaker",
    porEsporte: "By sport",
    vazio: "Nothing in this period.",
    linha: (d: { apostas: number; acerto: string; roi: string }) =>
      `${contagem(d.apostas, "bet", "bets")} · ${d.acerto} win rate · ROI ${d.roi}`,
    fechar: "Close",
  },
} as const;

/** A tabela por idioma, e o porquê desta forma: ver `GLOSSARIO.md`. */
const ADMS_POR_IDIOMA = { en: ADMS } satisfies Record<Idioma, Molde<typeof ADMS>>;

/** O acessador: entrega o dicionário do idioma pedido. */
export function textoDosAdms(idioma: Idioma) {
  return ADMS_POR_IDIOMA[idioma];
}
