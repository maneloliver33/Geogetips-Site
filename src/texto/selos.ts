import { type ChaveDeEsporte, chaveDoEsporte } from "@/lib/esportes";

/**
 * O texto dos dois selos: o do esporte e o da casa.
 *
 * Doze entradas: onze rótulos de esporte e uma frase do selo de casa. O que
 * **escolhe** cada uma não mora aqui — os padrões de esporte estão em
 * `src/lib/esportes.ts` e os de casa nas 1050 linhas de
 * `components/BookieBadge.tsx`.
 *
 * Os selos aparecem em cinco lugares — Apostas, Painel, Estatísticas,
 * Adms e o diálogo de `DetalheAposta` —, então são arquivo próprio, como
 * `controles.ts` e `telegram.ts`, e não seção de uma tela.
 *
 * ## Por que os catálogos são enormes e entregam doze entradas
 *
 * Porque quase tudo neles é **dado**, e dado não entra aqui. Cada selo tem
 * duas metades:
 *
 * - o valor que vem da planilha entra como **padrão de busca** — "nba",
 *   "corrida de cavalo", "bet365" —, e é comparado;
 * - o que sai na tela é o **rótulo do catálogo** — "Basketball", "Horse
 *   Racing" —, e é lido.
 *
 * Só a segunda metade é texto. A planilha escreve `NBA` e o cartão desenha
 * "Basketball": traduzir o padrão junto com o rótulo faria o selo parar de casar
 * e cair no caminho de reserva, que escreve o valor cru da planilha. Sem erro,
 * sem teste vermelho, e com a tela parecendo quase certa. `src/lib/padroes.ts`
 * registra essa mesma fronteira do outro lado.
 *
 * **A ordem das regras também é busca, não texto.** Em `src/lib/esportes.ts`,
 * "corrida de cavalo" precisa vir antes de "corrida", que identifica a Fórmula
 * 1. A ordem fica lá, com os padrões; aqui os rótulos são um mapa, sem ordem.
 *
 * ## O homógrafo de "Futebol" se desfez na virada
 *
 * `ESPORTE_PADRAO` vale "Futebol" e é o que `sheets.ts` escreve quando a
 * planilha não informa o esporte. O rótulo da regra do futebol **era** a mesma
 * palavra — "Futebol", dois papéis sem relação nenhuma — e agora é "Football":
 * o da sentinela não se traduz, este se traduziu.
 *
 * E o mecanismo sobreviveu porque quem casa é o padrão `"futebol"`, que fica em
 * `src/lib/esportes.ts`: a aposta sem esporte continua caindo na regra certa, e
 * o selo escreve "Football". `padroes.ts` já nomeia esse par no comentário
 * dele.
 *
 * ## Os 99 nomes de casa não vêm para cá
 *
 * "bet365", "Betano", "KTO" são **nomes próprios**: uma marca se escreve igual
 * em qualquer idioma. Trazê-los para um dicionário de tradução seria convidar
 * a traduzir o que não pode mudar. Ficam no registro de `BookieBadge`, junto
 * das cores e das logos, que são da mesma natureza.
 *
 * Pelo mesmo motivo fica lá a lista de palavras que o monograma ignora — "de",
 * "da", "do", "na", "e", que fazem "Rei do Pitaco" virar "RP". É gramática
 * portuguesa aplicada a nomes de marca brasileiros, e os nomes não mudam com o
 * idioma da interface.
 *
 * Do selo de casa vem uma frase só, e é a única que fala do **estado** em vez
 * de dizer um nome: a casa que ainda não está no registro.
 *
 * ## A trava
 *
 * `esportes` é indexado pela união `ChaveDeEsporte`, que é declarada junto das
 * regras, em `src/lib/esportes.ts`. Regra sem rótulo não compila, e rótulo com
 * a chave errada também não — é a mesma trava de `grafico.janelas`, no Painel.
 * As cores do selo são travadas pelo mesmo tipo, do outro lado, em
 * `components/SportBadge.tsx`: três arquivos, uma chave só.
 *
 * ## Oito rótulos que a suíte de tela não alcança
 *
 * O mock tem três esportes, e a planilha de demonstração os escreve "Futebol",
 * "NBA" e "Tênis" — os rótulos que saem em tela são Football, Basketball e
 * Tennis. Horse Racing, NFL, eSports, MMA / Fighting, Volleyball, NHL, MLB e
 * Formula 1 não aparecem em retrato nenhum, e ficaram travados na suíte de
 * unidade, conferidos letra por letra contra o catálogo de antes.
 */

const SELOS = {
  /**
   * O rótulo de cada regra do catálogo: mapa de **chave para texto**.
   *
   * Sem ordem de propósito — a ordem é da busca, e fica com os padrões.
   */
  esportes: {
    turfe: "Horse Racing",
    nfl: "NFL",
    futebol: "Football",
    basquete: "Basketball",
    tenis: "Tennis",
    esports: "eSports",
    luta: "MMA / Fighting",
    volei: "Volleyball",
    nhl: "NHL",
    mlb: "MLB",
    formula1: "Formula 1",
  } as const satisfies Record<ChaveDeEsporte, string>,

  /**
   * O `title` da casa que ainda não está no registro.
   *
   * O nome vem da planilha e entra cru: é o que torna evidente que falta
   * cadastrar, em vez de inventar uma cor.
   */
  casaNaoCadastrada: (casa: string) => `${casa} — bookmaker not yet registered`,
} as const;

/** O acessador. É a única linha desta seção que a #128 vai mexer. */
export function textoDosSelos() {
  return SELOS;
}

/**
 * O que a tela escreve para um valor da coluna `ESPORTE`.
 *
 * É a junção das duas metades: `chaveDoEsporte` compara o valor da planilha
 * contra os padrões, e aqui a chave vira texto. Mora deste lado porque o que
 * sai daqui é **lido** — e porque `src/lib/` não importa de `src/texto/`, só o
 * contrário.
 *
 * Duas telas dependem dela desde a #225: o selo da linha e o filtro de esporte
 * do feed. Antes cada uma resolvia por conta própria, e a mesma aposta saía
 * "Football" numa e "Futebol" na outra, a dois dedos de distância.
 *
 * Valor sem regra volta **cru**, de propósito: é dado, e não rótulo.
 */
export function rotuloDoEsporte(nome: string): string {
  const cru = (nome || "").trim();
  const chave = chaveDoEsporte(cru);
  return chave ? textoDosSelos().esportes[chave] : cru;
}
