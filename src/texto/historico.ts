import type { Idioma } from "@/lib/caminhos";
import type { Molde } from "./molde";
import { formatarInteiro, formatarUnidades } from "@/lib/format";
import { contagem } from "./forma";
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
 * O texto da tela de Histórico.
 *
 * Primeira tela inteira extraída na #127, e serve de molde para as outras: o
 * JSX não escreve mais frase, não decide mais plural e não cola mais pedaço.
 *
 * ## As regras que esta seção estabelece
 *
 * **Entrada fixa é string. Entrada montada é função.** Com um buraco, o
 * parâmetro é posicional; com dois ou mais, é um objeto nomeado — assim o
 * compilador cobra todos os valores e ninguém troca a ordem por engano.
 *
 * **A entrada recebe número e chama o `format.ts` por dentro.** O JSX não
 * formata mais nada antes de passar, e por isso a decisão de separador decimal
 * continua inteira na #126, num lugar só.
 *
 * **A entrada nasce pronta.** Sem `.toLowerCase()` do lado de fora, sem
 * `first-letter:uppercase`, sem concatenação na tela.
 *
 * ## Uma inconsistência que foi gravada aqui, e depois consertada
 *
 * O cartão escrevia "1 month" e o `aria-label` das barras, "1 months": lá a
 * contagem nunca teve plural. A #127 gravou a divergência na estrutura em vez
 * de consertá-la, porque a extração prometia não mudar saída nenhuma — e assim
 * o conserto viria como decisão própria, com teste vermelho junto.
 *
 * Veio: a #180 pôs `contagem` no invólucro, e as duas frases concordam desde
 * então. O teste foi invertido em vez de apagado, e é ele que fica vermelho se
 * alguém colar o plural de volta. A #218 só transportou o texto velho deste
 * docblock, que ficou descrevendo um defeito que já não existia.
 */

/** O que separa os itens da lista no `aria-label` das barras. */
const SEPARADOR_DA_LISTA = ", ";

const HISTORICO = {
  selo: "Overall",
  escopo:
    "Every month in the spreadsheet side by side, negatives included. The ROI is recalculated on the period's total — it is not the average of the monthly ROIs.",
  /** O mesmo texto no `aria-label` e no `title` do botão, como já era. */
  recarregar: "Reload data",
  vazio: "No month found in the spreadsheet.",

  /**
   * Os quatro cartões de indicador saem em **caixa de título**, como o
   * português escrevia ("Resultado Consolidado", "ROI do Período") e como os
   * cinco cartões do Painel. A tradução capitalizou dois e deixou dois em
   * caixa de frase, e os dois lados ficaram presos por teste verde: foi a
   * conferência da #218 que os viu, porque teste de dicionário não compara
   * arquivo com arquivo.
   *
   * A coluna "Win rate" da tabela, mais abaixo, é outro grupo, e segue a caixa
   * das vizinhas ("Avg. odd").
   */
  consolidado: {
    rotulo: "Overall Result",
    legenda: (d: { unidades: number; meses: number }) =>
      `${formatarUnidades(d.unidades, NUMEROS_EN)} over ${contagem(d.meses, "month", "months", NUMEROS_EN)}`,
    /** O sufixo âmbar. O espaço da frente continua no JSX, como `{" "}`. */
    emAndamento: (mes: string) => `· ${mes} in progress`,
  },

  roi: {
    rotulo: "Period ROI",
    legenda: "On the stake of settled bets",
  },

  apostas: {
    rotulo: "Bets",
    /** O ramo do Void sai do JSX e vem para cá, inteiro. */
    legenda: (d: { greens: number; reds: number; voids: number }) => {
      const base = `${formatarInteiro(d.greens, NUMEROS_EN)} Green · ${formatarInteiro(d.reds, NUMEROS_EN)} Red`;
      return d.voids > 0
        ? `${base} · ${formatarInteiro(d.voids, NUMEROS_EN)} Void`
        : base;
    },
  },

  taxa: {
    rotulo: "Win Rate",
    legenda: (negativos: number) =>
      negativos === 0
        ? "No negative months"
        : contagem(negativos, "negative month", "negative months", NUMEROS_EN),
  },

  barras: {
    titulo: "Result by month",
    sub: "Bars above the line are profit, below are loss",
    parcial: "partial",
    /**
     * A lista falada, em três entradas: invólucro, item e separador.
     *
     * Eram uma só, montada com `.map().join(", ")` dentro do template do JSX —
     * e o `", "` não existia como texto em lugar nenhum, o que o tornava
     * intraduzível sem alguém notar que ele estava lá.
     */
    aria: {
      // O plural de "month" flexiona pela `contagem`: com uma aba de mês só —
      // alcançável em `/en/history?grupo=sigma`, onde o atraso deixa um mês — a
      // frase dizia "Result for 1 months". É a #180.
      involucro: (d: { meses: number; lista: string }) =>
        `Result for ${contagem(d.meses, "month", "months", NUMEROS_EN)}: ${d.lista}`,
      /**
       * O número chega FORMATADO de fora (#256).
       *
       * Antes esta frase escrevia `${formatarDecimal(d.unidades, 2)} units`,
       * e a barra ao lado escrevia `formatarUnidades(m.unidades)`. Os dois
       * concordam em magnitude — por isso nada na tela acusava —, mas não em
       * forma: `+2.40u` na barra contra `2.40 units` na frase. O mês
       * positivo perdia o sinal, que em `formatarUnidades` é de propósito,
       * "para onde o ganho precisa saltar"; o negativo levava o "-" por
       * acidente do `Intl`. Quem vê a barra recebe a diferença de três
       * jeitos — sinal, cor e altura —, e quem a ouve recebia de um.
       *
       * É o mesmo precedente do calendário, que passa
       * `formatarValorComSinal` ao `aria-label`, e a mesma forma do defeito
       * da #251, em que a frase do gráfico dizia `+R$239.50` com a tela em
       * `+2.40u`: duas derivações do mesmo número que nada obrigava a andar
       * juntas. Agora a página deriva uma vez e entrega aos dois.
       *
       * O espaço entre o mês e o valor continua texto, e é por isso que esta
       * entrada não virou interpolação solta no JSX: noutro idioma a ordem
       * pode mudar.
       */
      item: (d: { mes: string; valor: string }) => `${d.mes} ${d.valor}`,
      separador: SEPARADOR_DA_LISTA,
    },
  },

  tabela: {
    legenda: "Results by month: bets, greens, reds, result and ROI",
    colunas: {
      mes: "Month",
      apostas: "Bets",
      green: "Green",
      red: "Red",
      acerto: "Win rate",
      odd: "Avg. odd",
      resultado: "Result",
      roi: "ROI",
    },
    irParaPainel: (mes: string) => `Open the Dashboard for ${mes}`,
    emAndamento: "in progress",
    /** O travessão de "não há valor". Não é a sentinela de `lib/padroes.ts`. */
    semValor: "—",
    total: "Total",
  },
} as const;

/** A tabela por idioma, e o porquê desta forma: ver `GLOSSARIO.md`. */
const HISTORICO_POR_IDIOMA = { en: HISTORICO } satisfies Record<
  Idioma,
  Molde<typeof HISTORICO>
>;

/**
 * O Histórico em português.
 *
 * ## As quatro `contagem`, e a #180
 *
 * `contagem(n, uma, varias, idioma)` é neutra de propósito: quem chama é que fornece as
 * duas formas, porque o português e o inglês flexionam em sítios diferentes.
 * Aqui são "mês"/"meses" e "mês negativo"/"meses negativos".
 *
 * A #180 já mostrou o preço de errar isto do outro lado: numa aba de mês só —
 * alcançável em `/history?grupo=sigma`, onde o atraso deixa um mês — a frase
 * dizia "Result for 1 months". O plural tem de vir das duas formas, nunca de
 * um "s" colado no fim.
 *
 * ## "Green", "Red", "Void" e "ROI" ficam
 *
 * São o vocabulário de quem aposta no Brasil, e aparecem em caixa alta nos
 * rótulos porque são rótulos de coluna. Entram em `IGUAIS_DE_PROPOSITO` com o
 * motivo escrito, como os da porta de entrada na #476.
 *
 * ## "Geral" aqui e "Geral" na forma
 *
 * `selo` diz "Overall", a mesma palavra que `forma.ts` escreve para a aba
 * agregada. Em português as duas são "Geral", e está certo: são o mesmo
 * conceito dito no mesmo lugar da tela. O que não pode voltar é a sentinela
 * `ADM_GERAL`, que valia "Geral" do lado dos dados — e a prova de colisão de
 * `forma.test.ts` fica vermelha se alguém a trouxer.
 */
export const HISTORICO_PT: Molde<typeof HISTORICO> = {
  selo: "Geral",
  escopo:
    "Cada mês da planilha lado a lado, negativos incluídos. O ROI é recalculado sobre o total do período — não é a média dos ROIs mensais.",

  recarregar: "Recarregar dados",
  vazio: "Nenhum mês encontrado na planilha.",

  consolidado: {
    rotulo: "Resultado consolidado",
    legenda: (d: { unidades: number; meses: number }) =>
      `${formatarUnidades(d.unidades, NUMEROS_PT)} em ${contagem(d.meses, "mês", "meses", NUMEROS_PT)}`,

    emAndamento: (mes: string) => `· ${mes} em andamento`,
  },
  roi: {
    rotulo: "ROI do período",
    legenda: "Sobre o valor apostado nas apostas finalizadas",
  },
  apostas: {
    rotulo: "Apostas",

    legenda: (d: { greens: number; reds: number; voids: number }) => {
      const base = `${formatarInteiro(d.greens, NUMEROS_PT)} Green · ${formatarInteiro(d.reds, NUMEROS_PT)} Red`;
      return d.voids > 0
        ? `${base} · ${formatarInteiro(d.voids, NUMEROS_PT)} anuladas`
        : base;
    },
  },
  taxa: {
    rotulo: "Taxa de acerto",
    legenda: (negativos: number) =>
      negativos === 0
        ? "Nenhum mês negativo"
        : contagem(negativos, "mês negativo", "meses negativos", NUMEROS_PT),
  },
  barras: {
    titulo: "Resultado por mês",
    sub: "Barra acima da linha é lucro, abaixo é prejuízo",
    parcial: "parcial",

    aria: {
      involucro: (d: { meses: number; lista: string }) =>
        `Resultado de ${contagem(d.meses, "mês", "meses", NUMEROS_PT)}: ${d.lista}`,

      // Só a ordem das peças, sem palavra nenhuma: aponta para o inglês em vez
      // de copiar o corpo (#489).
      item: HISTORICO.barras.aria.item,
      separador: SEPARADOR_DA_LISTA,
    },
  },
  tabela: {
    legenda: "Resultado por mês: apostas, greens, reds, resultado e ROI",
    colunas: {
      mes: "Mês",
      apostas: "Apostas",
      green: "Green",
      red: "Red",
      acerto: "Taxa de acerto",
      odd: "Odd méd.",
      resultado: "Resultado",
      roi: "ROI",
    },
    irParaPainel: (mes: string) => `Abrir o Painel de ${mes}`,
    emAndamento: "em andamento",

    semValor: "—",
    total: "Total",
  },
};

/** O acessador: entrega o dicionário do idioma pedido. */
export function textoDoHistorico(idioma: Idioma) {
  return HISTORICO_POR_IDIOMA[idioma];
}
