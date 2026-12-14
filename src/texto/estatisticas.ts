import type { Idioma } from "@/lib/caminhos";
import type { Molde } from "./molde";
import { contagem, type Periodo, type Trecho } from "./forma";

/**
 * O texto da tela de Estatísticas.
 *
 * Quarenta e cinco entradas, tiradas das 708 linhas de
 * `src/app/[locale]/stats/page.tsx`: a rosca de distribuição, as médias de odd,
 * os dois cartões de Top, e os dois diálogos de detalhe com uma tabela cada.
 *
 * ## Uma inconsistência preservada, e duas que acabaram
 *
 * **"anuladas" contra "Void (anulada)" acabou.** O `aria-label` da rosca dizia
 * "anuladas" e a legenda logo ao lado dela dizia "Void (anulada)" — a terceira
 * grafia da mesma palavra. No glossário da #218 `anulada` **é** `void`, e o
 * parêntese da legenda era a glosa em português de uma palavra que o inglês
 * não precisa explicar: os dois passam a dizer "void", e sobra só a regra de
 * caixa do glossário — minúscula dentro de frase, maiúscula como rótulo. É a
 * mesma divergência que Adms tinha entre a barra e o selo, e ela sumiu nas
 * duas telas pelo mesmo motivo.
 *
 * **Uma ordem só para os quatro resultados: green, red, void, pending (#147).**
 * Esta tela ordenava pendente em terceiro e void em quarto; Tipsters fazia o
 * contrário. Dentro de cada tela estava coerente, entre as duas não — e
 * ninguém olha duas telas ao mesmo tempo, que é o que deixava passar.
 *
 * A ordem escolhida não é gosto: é a que o visitante já lê duas vezes. Os
 * botões de filtro de `/bets` desenham Green, Red, Void, Pending, e os rótulos
 * de `apostas.ts` seguem a mesma sequência. Tipsters já concordava com os
 * dois; esta tela era a única fora. A união `BetResult` lista `PENDENTE` antes
 * de `VOID`, mas ordem de tipo ninguém lê — vale a da tela.
 *
 * **A rosca falada não tinha singular — consertado na #180.** Dizia "of 1
 * bets", e não era só o total: `pendentes` e `anuladas` estavam colados na
 * mesma frase, e a varredura da #180 achou mais quatro lugares iguais em outros
 * cinco arquivos. Dos três números que flexionavam, dois seguem pela
 * `contagem`: o total e `anuladas`. `pending` é adjetivo e não flexiona em
 * inglês — "1 pending" e "4 pending" são a mesma palavra. `green` e `red`
 * ficam como estão, porque o estrangeirismo não flexiona — "1 green" está
 * certo.
 *
 * A da ordem fica como está: consertar muda a saída de uma das telas, e a
 * decisão é de produto. Fica escrita aqui, onde aparece, com um teste que torna
 * o conserto uma decisão com vermelho junto.
 */

const ESTATISTICAS = {
  selo: "Analysis",

  /** A frase com o período em negrito no meio. Ver `Trecho`, em forma.ts. */
  escopo: (p: Periodo): Trecho[] => [
    p.agregado
      ? "Result distribution, average odds and profit by sport and by bookmaker over "
      : "Result distribution, average odds and profit by sport and by bookmaker in ",
    { forte: p.nome },
    ".",
  ],

  distribuicao: {
    titulo: (aba: string) => `Result Distribution (${aba})`,

    /**
     * A frase muda com o dado: sem nenhuma anulada, a rosca não desenha a
     * quarta fatia, e prometer quatro proporções seria descrever uma rosca que
     * não está ali.
     */
    descricao: (temAnuladas: boolean) =>
      temAnuladas
        ? "Proportion of Green, Red, Void and Pending"
        : "Proportion of Green, Red and Pending",

    /**
     * A rosca falada: os quatro números e o total numa frase só.
     *
     * Dizia "anuladas" onde a legenda dizia "Void (anulada)"; em inglês as duas
     * são a mesma palavra e só a caixa as separa — está no topo do arquivo.
     *
     * Três dos cinco números entram crus pela `contagem`: `pendentes`,
     * `anuladas` e o total — mas só dois flexionam, porque `pending` é
     * adjetivo em inglês e tem uma forma só. `greens` e `reds` entram
     * formatados e ficam no singular invariável, porque o site escreve
     * "5 green, 3 red" — o estrangeirismo não pluraliza, e por isso "1 green"
     * já estava certo.
     *
     * A mesma composição é desenhada por `cartao.ariaDaBarra`, em `adms.ts`,
     * com a mesma assinatura — e desde a #147 na mesma ordem: void em
     * terceiro, pending em quarto. A ordem está no topo do arquivo.
     */
    aria: (d: {
      greens: string;
      reds: string;
      anuladas: number;
      pendentes: number;
      total: number;
    }) =>
      `${d.greens} green, ${d.reds} red, ` +
      `${contagem(d.anuladas, "void", "voids")}, ` +
      `${contagem(d.pendentes, "pending", "pending")}, ` +
      `of ${contagem(d.total, "bet", "bets")}`,

    /** O rótulo sob o número no meio da rosca. Cabeçalho, não contagem. */
    total: "Bets",

    /** Os quatro rótulos da legenda, na ordem em que ela os desenha (#147). */
    legenda: {
      green: "Green (Wins)",
      red: "Red (Losses)",
      void: "Void",
      pendente: "Pending",
    },

    /** O valor de uma linha da legenda: "423 (38%)". */
    linha: (n: string, porcento: number) => `${n} (${porcento}%)`,
  },

  odds: {
    titulo: (aba: string) => `Average Odds (${aba})`,
    descricao: "Comparison of won and lost bets",

    /**
     * Os três blocos, cada um com o rótulo e a contagem embaixo.
     *
     * "tip" e não "bet" de propósito: é a palavra que o grupo usa, e ela já
     * aparece assim no cabeçalho curto das tabelas desta tela.
     */
    green: "Bets with GREEN",
    greenSub: (n: number) => contagem(n, "winning tip", "winning tips"),
    red: "Bets with RED",
    redSub: (n: number) => contagem(n, "losing tip", "losing tips"),
    geral: "Overall Average",
    geralSub: (n: number) => contagem(n, "tip in total", "tips in total"),

    /** Quando não há odd para mostrar. Travessão, como o resto do site. */
    semValor: "—",
  },

  esportes: {
    aria: "View every sport in detail",
    titulo: "Top Sports",
    descricao: (p: Periodo) =>
      p.agregado
        ? "Profitability by sport over all months"
        : `Profitability by sport in ${p.nome}`,
    vazio: "No category data in this period.",
    roi: (roi: string) => `ROI ${roi}`,
  },

  casas: {
    aria: "View every bookmaker in detail",
    titulo: "Top Bookmakers",
    descricao: "Profit and ROI by bookmaker — the bar shows the volume",
    vazio: "No bookmaker data in this period.",
    linha: (d: { apostas: number; roi: string }) =>
      `${contagem(d.apostas, "bet", "bets")} · ROI ${d.roi}`,
  },

  /**
   * O que as duas tabelas de detalhe dizem igual.
   *
   * Compartilhado porque é a mesma coluna nas duas, e não por economia: o dia
   * em que "Result" mudar de palavra, tem de mudar nas duas juntas, ou a
   * tabela de esportes e a de casas passam a chamar a mesma coisa de dois
   * nomes. As colunas que **diferem** ficam com cada uma.
   */
  tabela: {
    /**
     * "Tips" no celular, "Bets" acima dele.
     *
     * O cabeçalho por extenso mandava na largura da coluna, e a tabela precisa
     * caber na caixa do diálogo sem rolagem lateral. "Tips" é a palavra que o
     * resto do site já usa para a mesma coisa.
     */
    apostasCurto: "Tips",
    apostas: "Bets",
    roi: "ROI",
    resultado: "Result",
    fechar: "Close",
  },

  detalheDosEsportes: {
    rotulo: (p: Periodo) =>
      p.agregado ? "All sports over all months" : `All sports in ${p.nome}`,
    titulo: "All sports",
    resumo: (n: number, p: Periodo) =>
      p.agregado
        ? `${contagem(n, "sport", "sports")} over all months`
        : `${contagem(n, "sport", "sports")} in ${p.nome}`,
    esporte: "Sport",
    acerto: "Win rate",
  },

  detalheDasCasas: {
    rotulo: (p: Periodo) =>
      p.agregado ? "All bookmakers over all months" : `All bookmakers in ${p.nome}`,
    titulo: "All bookmakers",
    resumo: (n: number, p: Periodo) =>
      p.agregado
        ? `${contagem(n, "bookmaker", "bookmakers")} over all months`
        : `${contagem(n, "bookmaker", "bookmakers")} in ${p.nome}`,
    casa: "Bookmaker",
    apostado: "Staked",
  },
} as const;

/** A tabela por idioma, e o porquê desta forma: ver `GLOSSARIO.md`. */
const ESTATISTICAS_POR_IDIOMA = { en: ESTATISTICAS } satisfies Record<
  Idioma,
  Molde<typeof ESTATISTICAS>
>;

/** O acessador: entrega o dicionário do idioma pedido. */
export function textoDasEstatisticas(idioma: Idioma) {
  return ESTATISTICAS_POR_IDIOMA[idioma];
}
