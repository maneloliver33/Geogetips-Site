/**
 * VOID = aposta anulada pela casa (jogo cancelado, mercado invalidado).
 * Stake devolvida, lucro zero. Não conta como acerto nem como erro, então
 * fica fora do denominador da taxa de acerto. No ROI ela ENTRA no investido,
 * junto com as pendentes: é como a planilha do grupo calcula, e o site
 * precisa bater com ela (ver calcularRoi).
 */
export type BetResult = "GREEN" | "RED" | "PENDENTE" | "VOID";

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
   * A URL do mercado na casa, já peneirada: só `https:` chega aqui
   * (`linkSeguro`). Ausente quando a planilha não traz, e é por isso que é
   * opcional — seis meses de aba antiga não têm a coluna.
   */
  link?: string;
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
