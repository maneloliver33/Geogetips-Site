import type { Idioma } from "@/lib/caminhos";
import type { Molde } from "./molde";
import { formatarUnidades } from "@/lib/format";
import { contagem, type Periodo, type Trecho } from "./forma";
/**
 * O idioma que os números deste arquivo seguem.
 *
 * Cada dicionário escreve um idioma só, então o idioma dos números dele é
 * constante — não vem de fora, como vem nas telas. O do português ainda não
 * existe: `IDIOMAS` tem só `"en"`, e o dicionário português não está ligado no
 * mapa por idioma. Enquanto for assim, ele aponta ao mesmo `"en"`, e é o
 * `Record<Idioma, …>` do mapa que obriga a voltar a este arquivo no dia em que
 * `"pt"` entrar na lista.
 *
 * Obriga a voltar, e só isso: medido na #650, plantar `"pt"` em `IDIOMAS` dá 103
 * erros de tipo e **nenhum** nomeia esta constante. Ligar o dicionário no mapa
 * compila com ela a apontar ao inglês, e aí o texto vira e os números ficam para
 * trás, calados. Quem nomeia esta linha é a cerca de `apostas.test.ts`, que varre
 * os dicionários e lista os seis.
 */
const NUMEROS_EN = "en" satisfies Idioma;
const NUMEROS_PT = NUMEROS_EN;

/**
 * O texto da tela de Adms.
 *
 * Vinte e cinco entradas, dez delas montadas, tiradas do texto de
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
    apostas: (n: number) => contagem(n, "bet", "bets", NUMEROS_EN),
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
      `${contagem(d.anuladas, "void", "voids", NUMEROS_EN)}, ` +
      `${contagem(d.pendentes, "pending", "pending", NUMEROS_EN)}, ` +
      `of ${contagem(d.total, "bet", "bets", NUMEROS_EN)}`,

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
    fatia: (n: number, rotulo: string) => contagem(n, rotulo, `${rotulo}s`, NUMEROS_EN),
  },

  detalhe: {
    rotulo: (adm: string) => `Performance of ${adm} by bookmaker and by sport`,
    resumo: (d: { apostas: number; periodo: Periodo; unidades: number }) =>
      d.periodo.agregado
        ? `${contagem(d.apostas, "bet", "bets", NUMEROS_EN)} over all months · ` +
          `${formatarUnidades(d.unidades, NUMEROS_EN)}`
        : `${contagem(d.apostas, "bet", "bets", NUMEROS_EN)} in ${d.periodo.nome} · ` +
          `${formatarUnidades(d.unidades, NUMEROS_EN)}`,
    porCasa: "By bookmaker",
    porEsporte: "By sport",
    vazio: "Nothing in this period.",
    linha: (d: { apostas: number; acerto: string; roi: string }) =>
      `${contagem(d.apostas, "bet", "bets", NUMEROS_EN)} · ${d.acerto} win rate · ROI ${d.roi}`,
    fechar: "Close",
  },
} as const;

/**
 * Os adms em português, **em preparo**: traduzidos e conferidos, não ligados.
 *
 * As 32 frases das 25 entradas.
 *
 * ## A previsão do "s" colado foi testada, e o "s" serve
 *
 * O docblock inglês avisa que o plural de um rótulo de selo é um "s" colado
 * (`contagem(n, rotulo, \`${rotulo}s\`, idioma)`) e que isso "quebra na primeira língua
 * que pluralize de outro jeito". O português é a primeira a testar a previsão, e
 * a resposta é: **não quebra, e ainda encurta um rótulo.**
 *
 * "green" vira "greens", "red" vira "reds", "anulada" vira "anuladas" e
 * "pendente" vira "pendentes" — os quatro com o mesmo "s". E o rótulo da quarta
 * fatia volta a ser uma palavra só: em inglês ele teve de virar "pending bet"
 * porque "pendings" não existe, e em português "pendentes" existe e é o que se
 * diz. O substantivo que o inglês precisou de pôr, aqui sai.
 *
 * O que **falta** continua a faltar, e a previsão continua de pé para a próxima
 * língua: nada liga o "s" colado ao idioma, e a primeira língua a pluralizar por
 * outro caminho vai encontrar a mesma armadilha com uma prova a menos, porque
 * passou por duas sem a disparar.
 *
 * ## As duas pontas de "void" continuam casadas
 *
 * A barra falada diz `contagem(d.anuladas, "anulada", "anuladas", idioma)` e o selo diz
 * `fatias.void: "anulada"`: a mesma palavra nos dois sítios, que é o que a
 * virada para inglês uniformizou sem ninguém decidir. `adms.test.ts` prende as
 * duas pontas ao mesmo tempo em inglês, e passa a prendê-las em português.
 *
 * ## O adjetivo volta a flexionar
 *
 * Em inglês as duas formas de `contagem(d.pendentes, ..., idioma)` são a mesma palavra,
 * porque "pending" não flexiona. Em português flexionam — é o mesmo que
 * a seção "Pending" de `estatisticas.ts` registra —, e a frase que dizia
 * "1 pendentes" na suíte de
 * tela antes da #180 não pode voltar por esta porta.
 *
 * ## O que não se traduz
 *
 * "green" e "red" são o vocabulário de quem aposta no Brasil, e entram em
 * `ariaDaBarra` já formatados, sem passar por `contagem`: o site escreve
 * "5 green, 3 red" e o estrangeirismo fica no singular, como em inglês.
 */
export const ADMS_PT: Molde<typeof ADMS> = {
  selo: "Ranking",

  escopo: (p: Periodo): Trecho[] => [
    p.agregado
      ? "Taxa de acerto e lucro por unidade ao longo de "
      : "Taxa de acerto e lucro por unidade em ",
    { forte: p.nome },
    ". A taxa conta só as apostas finalizadas.",
  ],

  vazio: (p: Periodo) =>
    p.agregado
      ? "Nenhum tipster com dados ao longo de todos os meses."
      : `Nenhum tipster com dados em ${p.nome}.`,

  cartao: {
    aria: (adm: string) => `Ver o desempenho de ${adm} por casa e por esporte`,
    topo: "Top #1",
    lucro: "Lucro líquido",
    acerto: "Taxa de acerto",
    volume: "Volume",
    roi: "ROI",
    apostas: (n: number) => contagem(n, "aposta", "apostas", NUMEROS_PT),
    composicao: "Composição das tips",
    oddMedia: (odd: string) => `odd média ${odd}`,

    ariaDaBarra: (d: {
      adm: string;
      greens: string;
      reds: string;
      anuladas: number;
      pendentes: number;
      total: number;
    }) =>
      `${d.adm}: ${d.greens} green, ${d.reds} red, ` +
      `${contagem(d.anuladas, "anulada", "anuladas", NUMEROS_PT)}, ` +
      `${contagem(d.pendentes, "pendente", "pendentes", NUMEROS_PT)}, ` +
      `de ${contagem(d.total, "aposta", "apostas", NUMEROS_PT)}`,

    fatias: {
      green: "green",
      red: "red",
      void: "anulada",
      pendente: "pendente",
    },

    // O mesmo "s" colado, e por isso a mesma função: ver o topo deste bloco e a
    // #489, que trata dos montadores que copiam o corpo em vez de apontar.
    fatia: ADMS.cartao.fatia,
  },

  detalhe: {
    rotulo: (adm: string) => `Desempenho de ${adm} por casa e por esporte`,
    resumo: (d: { apostas: number; periodo: Periodo; unidades: number }) =>
      d.periodo.agregado
        ? `${contagem(d.apostas, "aposta", "apostas", NUMEROS_PT)} ao longo de todos os meses · ` +
          `${formatarUnidades(d.unidades, NUMEROS_PT)}`
        : `${contagem(d.apostas, "aposta", "apostas", NUMEROS_PT)} em ${d.periodo.nome} · ` +
          `${formatarUnidades(d.unidades, NUMEROS_PT)}`,
    porCasa: "Por casa",
    porEsporte: "Por esporte",
    vazio: "Nada neste período.",
    linha: (d: { apostas: number; acerto: string; roi: string }) =>
      `${contagem(d.apostas, "aposta", "apostas", NUMEROS_PT)} · ${d.acerto} de acerto · ROI ${d.roi}`,
    fechar: "Fechar",
  },
};

/** A tabela por idioma, e o porquê desta forma: ver `GLOSSARIO.md`. */
const ADMS_POR_IDIOMA = { en: ADMS } satisfies Record<Idioma, Molde<typeof ADMS>>;

/** O acessador: entrega o dicionário do idioma pedido. */
export function textoDosAdms(idioma: Idioma) {
  return ADMS_POR_IDIOMA[idioma];
}
