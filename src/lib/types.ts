/**
 * VOID = aposta anulada pela casa (jogo cancelado, mercado invalidado).
 * Stake devolvida, lucro zero. Não conta como acerto nem como erro, então
 * fica fora do denominador da taxa de acerto. No ROI ela ENTRA no investido,
 * junto com as pendentes: é como a planilha do grupo calcula, e o site
 * precisa bater com ela (ver calcularRoi).
 */
export type BetResult = "GREEN" | "RED" | "PENDENTE" | "VOID";

/**
 * A sentinela de "sem recorte" dos filtros de `/bets` (#155).
 *
 * Os quatro valores de `BetResult` são vocabulário da planilha: renomear
 * qualquer um **não compila**, porque é a planilha que os escreve. O quinto
 * estado do filtro — "nenhum recorte" — não existe na planilha. É invenção
 * da tela, e por isso precisava de um lugar.
 *
 * Importa porque ela não para na tela: `nomeDoArquivo`, em `src/lib/csv.ts`,
 * omite o sufixo do resultado quando o filtro vale a sentinela, e o
 * parâmetro era `string`. Medido, fabricando: renomeada na página, no
 * dicionário de `apostas.ts` e no teste dele — tudo o que um `grep` pela
 * palavra encontraria na tela —, `tsc`, Biome e os 1052 testes passavam, e o
 * download sem filtro de resultado passava a sair
 * `geogetips-setembro26-sem_filtro.csv` em vez de `geogetips-setembro26.csv`.
 *
 * Não confundir com o `"TODAS"` de `sheets.ts`, que é nome de **aba** e esse
 * sim é vocabulário da planilha. Mesma palavra, outro assunto — e um `grep`
 * acha os dois, que é justamente por que esta amarra pedia tipo, e não grep.
 */
export const SEM_RECORTE = "TODAS";

/**
 * O que o filtro de resultado de `/bets` pode valer: os quatro da planilha,
 * mais a sentinela. As duas pontas — a tela e o nome do arquivo baixado — se
 * tipam por aqui, e é o que faz um renomear sozinho não compilar.
 */
export type FiltroDeResultado = typeof SEM_RECORTE | BetResult;

export interface BetItem {
  id: string;
  data: string; // DD/MM/YYYY
  esporte: "Futebol" | "NBA" | "Tênis" | string;
  tipster: string;
  partida: string;
  tip: string;
  casa: string;
  odd: number;
  valor: number;
  unidades: number;
  resultado: BetResult;
  lucro: number;
  /**
   * O ID estável de quem enviou a aposta, quando a planilha traz.
   *
   * Não é o que a tela mostra: o nome é. Este é a chave que mantém o histórico
   * de um adm junto quando ele troca de @ — ver `identidadeDosAdms`.
   */
  admId?: string;
}

/**
 * Recorte do desempenho de um adm dentro de uma casa ou de um esporte.
 *
 * Existe porque o número do adm sozinho esconde de onde ele veio: ROI alto
 * concentrado numa casa só muda a leitura, principalmente porque casa limita
 * conta boa.
 */
export interface RecorteDoAdm {
  /** Nome da casa ou do esporte. */
  nome: string;
  apostas: number;
  taxaAcerto: number;
  lucro: number;
  roi: number;
}

export interface TipsterStat {
  nome: string;
  esportes: string[];
  taxaAcerto: number;
  totalApostas: number;
  lucroUnidades: number;
  roi: number;
  /** Odd média das apostas já resolvidas do adm. */
  oddMedia: number;
  /**
   * Composição das tips do adm por resultado.
   *
   * É o que explica a taxa de acerto: 0% de acerto em 11 tips soa terrível,
   * mas muda de sentido se 8 delas ainda estão pendentes. Substituiu o antigo
   * "ponto de equilíbrio" (100 / odd média), que só vale quando toda entrada
   * usa a mesma stake e a mesma odd — não é o caso aqui, onde a stake varia
   * por aposta, e o número saía enganoso.
   */
  greens: number;
  reds: number;
  voids: number;
  pendentes: number;
  /** Desempenho do adm em cada casa, da mais usada para a menos. */
  porCasa: RecorteDoAdm[];
  /** Desempenho do adm em cada esporte, do mais usado para o menos. */
  porEsporte: RecorteDoAdm[];
}

export interface SportBreakdown {
  esporte: string;
  icone: "soccer" | "basketball" | "tennis";
  apostas: number;
  taxaAcerto: number;
  lucro: number;
  roi: number;
}

export interface BookieBreakdown {
  casa: string;
  apostas: number;
  /** Volume relativo à casa mais usada, 0-100 — só para a largura da barra. */
  percentual: number;
  lucro: number;
  /** Investido das resolvidas: anulada e pendente ficam fora (#283). */
  apostado: number;
  /** Na mesma definição do resto do site: lucro ÷ investido das resolvidas. */
  roi: number;
}
