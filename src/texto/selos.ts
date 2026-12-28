import type { Idioma } from "@/lib/caminhos";
import type { Molde } from "./molde";
import { type ChaveDeEsporte, chaveDoEsporte } from "@/lib/esportes";

/**
 * O texto do selo de esporte.
 *
 * Doze rótulos, e nada além. O que **escolhe** cada um não mora aqui: os
 * padrões de esporte estão em `src/lib/esportes.ts`.
 *
 * Até a #416 havia uma segunda metade, com o aviso de casa fora do registro.
 * Ela saiu quando a pílula de cadastro saiu, e casa não registrada passou a
 * aparecer só com o nome. Este docblock levou da #416 até a #436 anunciando o
 * que não entregava, porque **docblock não fica vermelho** — e é por isso que a
 * última `it` de `selos.test.ts` agora lê esta prosa e a compara com o objeto.
 *
 * Os selos aparecem em cinco lugares — Apostas, Painel, Estatísticas,
 * Adms e o diálogo de `DetalheAposta` —, então são arquivo próprio, como
 * `controles.ts` e `telegram.ts`, e não seção de uma tela.
 *
 * ## Por que o catálogo é enorme e entrega doze rótulos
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
 * "Basketball": traduzir o padrão junto com o rótulo faz o selo parar de casar e
 * cair no caminho de reserva, que escreve o valor cru da planilha, sem erro
 * nenhum e com a tela a parecer quase certa. `src/lib/padroes.ts` registra essa
 * mesma fronteira do outro lado.
 *
 * **Mas não passa calado, e esta linha dizia que passava.** Ela prometia "sem
 * teste vermelho", e a #491 foi medir: os **61 padrões** de `src/lib/esportes.ts`
 * estão todos presos por `esportes.test.ts`. Tirar `"futebol"` da regra do
 * futebol dá oito reprovas, `"corrida de cavalo"` dá cinco, e mesmo os mais
 * obscuros — `"cfb"`, `"counter"` — dão uma cada. Aqui o código era melhor do
 * que a prosa que o descrevia, o que é o lado raro do mesmo defeito: docblock que
 * assusta a mais ensina a desconfiar da suíte que de fato cobre.
 *
 * A fronteira continua de pé, e é por isso que ela fica escrita: padrão é entrada
 * e rótulo é saída. O que mudou é só a conta do que custa errá-la.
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
 * ## Os nomes de casa não vêm para cá
 *
 * "bet365", "Betano", "KTO" são **nomes próprios**: uma marca se escreve igual
 * em qualquer idioma. Trazê-los para um dicionário de tradução seria convidar
 * a traduzir o que não pode mudar. Ficam no registro de `BookieBadge`, junto
 * das cores e das logos, que são da mesma natureza.
 *
 * Pelo mesmo motivo fica fora daqui a lista de palavras que o monograma ignora
 * — "de", "da", "do", "em", "na", "e", que fazem "Rei do Pitaco" virar "RP" e
 * "Bingo em Casa" virar "BC". É gramática portuguesa aplicada a nomes de marca
 * brasileiros, e os nomes não mudam com o idioma da interface. Ela mora em
 * `src/lib/texto.ts`, ao lado de `chaveDeCasa`, que é a outra metade do mesmo
 * trabalho de ler o nome que a planilha trouxe.
 *
 * ## A trava
 *
 * `esportes` é indexado pela união `ChaveDeEsporte`, que é declarada junto das
 * regras, em `src/lib/esportes.ts`. Regra sem rótulo não compila, e rótulo com
 * a chave errada também não — é a mesma trava de `grafico.janelas`, no Painel.
 * As cores do selo são travadas pelo mesmo tipo, do outro lado, em
 * `components/SportBadge.tsx`: três arquivos, uma chave só.
 *
 * ## Nove rótulos que a suíte de tela não alcança
 *
 * O mock tem três esportes, e a planilha de demonstração os escreve "Futebol",
 * "NBA" e "Tênis" — os rótulos que saem em tela são Football, Basketball e
 * Tennis. Horse Racing, College Football, NFL, eSports, MMA / Fighting,
 * Volleyball, NHL, MLB e Formula 1 não aparecem em retrato nenhum, e ficaram
 * travados na suíte de unidade, conferidos letra por letra contra o catálogo de
 * antes.
 *
 * "College Football" é escolha da #247, e é o ponto dela. O conserto barato era
 * pôr "ncaaf" nos padrões da NFL, que já roda antes do basquete — uma palavra,
 * e o selo de um jogo universitário passaria a dizer **NFL**. Rótulo que mente
 * é defeito desta casa, então a regra é própria e o rótulo diz o que é.
 */

const SELOS = {
  /**
   * O rótulo de cada regra do catálogo: mapa de **chave para texto**.
   *
   * Sem ordem de propósito — a ordem é da busca, e fica com os padrões.
   */
  esportes: {
    turfe: "Horse Racing",
    ncaaf: "College Football",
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
} as const;

/**
 * Os selos em português, **em preparo**: traduzidos e conferidos, não ligados.
 *
 * Onze dos doze rótulos não foram escritos: foram **recuperados** do commit
 * anterior ao `345ffec`, que é o que os traduziu para inglês. Palpite sobre o
 * que o site dizia sai mais caro do que ler o que ele dizia.
 *
 * `ncaaf` é o único sem antepassado — a regra entrou na #247, depois da virada —,
 * e o rótulo dele foi escrito agora. Fica dito, para quem o questionar não ir
 * procurar no histórico uma decisão que nunca esteve lá.
 *
 * ## Só o rótulo é texto
 *
 * O padrão que casa o valor da planilha — "nba", "corrida de cavalo", "futebol" —
 * mora em `src/lib/esportes.ts` e **não se traduz**. Traduzi-lo junto faz o selo
 * parar de casar e cair no caminho de reserva, que escreve o valor cru da
 * planilha, sem erro nenhum. Mas dá teste vermelho: ver o topo do arquivo, onde a
 * conta dos 61 padrões presos ficou medida em vez de suposta.
 *
 * As chaves deste mapa também são código, e já são portuguesas por acaso de
 * origem (`turfe`, `basquete`, `volei`): indexam `ChaveDeEsporte` e as cores de
 * `SportBadge.tsx`, e renomeá-las não compila.
 *
 * ## "Futebol" tem dois papéis, e este é só um deles
 *
 * `ESPORTE_PADRAO`, em `src/lib/padroes.ts`, também vale "Futebol" — e é
 * sentinela de planilha, não rótulo. Antes da #218 os dois eram a mesma palavra
 * ao mesmo tempo e o site funcionava; volta a ser assim, com a diferença de que
 * agora está escrito que é coincidência de grafia e não ligação.
 */
export const SELOS_PT: Molde<typeof SELOS> = {
  esportes: {
    turfe: "Turfe",
    // O único escrito agora, e não recuperado: a regra é da #247.
    ncaaf: "Futebol americano universitário",
    nfl: "NFL",
    futebol: "Futebol",
    basquete: "Basquete",
    tenis: "Tênis",
    esports: "eSports",
    luta: "MMA / Luta",
    volei: "Vôlei",
    nhl: "NHL",
    mlb: "MLB",
    formula1: "Fórmula 1",
  },
};

/** A tabela por idioma, e o porquê desta forma: ver `GLOSSARIO.md`. */
const SELOS_POR_IDIOMA = { en: SELOS, pt: SELOS_PT } satisfies Record<
  Idioma,
  Molde<typeof SELOS>
>;

/** O acessador: entrega o dicionário do idioma pedido. */
export function textoDosSelos(idioma: Idioma) {
  return SELOS_POR_IDIOMA[idioma];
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
export function rotuloDoEsporte(nome: string, idioma: Idioma): string {
  const cru = (nome || "").trim();
  const chave = chaveDoEsporte(cru);
  return chave ? textoDosSelos(idioma).esportes[chave] : cru;
}
