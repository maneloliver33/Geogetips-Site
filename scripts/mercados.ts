/**
 * As contas do censo da coluna `TIP`. Quem as corre contra a planilha no ar é
 * `scripts/mercados-ao-vivo.ts`, por `npm run checar:mercados`.
 *
 * A divisão é a mesma do `bateria.mjs` e do `norma.mjs`: a lógica mora num
 * módulo que recebe texto e devolve números, e por isso tem teste; o comando
 * que lê a rede só a chama e imprime. Sem esta divisão, a única maneira de
 * conferir o censo seria com a planilha no ar, e aí ninguém o confere.
 *
 * ## Por que três níveis de contagem
 *
 * Porque cada um responde a uma pergunta diferente, e a #229 precisou da
 * segunda quando só tinha a primeira.
 *
 * - **Linha crua** diz quantas apostas diferentes foram escritas. Conta nome de
 *   jogador e número, então cresce com o volume mesmo que o vocabulário não
 *   mude.
 * - **Forma** é a linha com todo número trocado por `#`. Junta "Over 2.5 Gols"
 *   com "Over 3.5 Gols": é o mesmo mercado em duas apostas.
 * - **Termo** é palavra. É a única das três que diz se um mapa de tradução
 *   caberia, porque mapa casa palavra — "LeBron James +25.5 Pontos" e "Stephen
 *   Curry +4.5 Cestas de 3" são duas linhas, duas formas e, de vocabulário
 *   traduzível, duas palavras.
 */
import { normalizarTexto } from "@/lib/texto";

/** Número inteiro ou decimal, com vírgula ou com ponto. */
const NUMERO = /[0-9]+([.,][0-9]+)?/g;

/**
 * A linha com todo número trocado por `#`.
 *
 * Sem acento e em minúsculas, porque a pergunta é "é o mesmo mercado?", e
 * `Over 2.5 Gols` e `over 2,5 gols` são.
 */
export function forma(tip: string): string {
  return normalizarTexto(tip).replace(NUMERO, "#");
}

/**
 * Os termos de uma linha: palavra, sem número e sem pontuação.
 *
 * O acento **fica**, de propósito: é ele que revela `assistências` ao lado de
 * `assistencias`, que é uma das formas de a mesma aposta chegar escrita de duas
 * maneiras. Tirá-lo aqui apagaria justamente o que o censo procura.
 *
 * A classe de letras é datilografada, e não `\p{L}`: o `tsconfig.json` mira
 * ES2017, e escape de propriedade Unicode é ES2018. O alfabeto português cabe.
 *
 * Termo de uma letra sai: é resto de pontuação ("a", "o", "x" de placar), e não
 * vocabulário.
 */
export function termos(tip: string): string[] {
  return tip
    .toLowerCase()
    .replace(NUMERO, " ")
    .split(/[^a-záàâãéêíóôõúüç]+/)
    .filter((t) => t.length > 1);
}

/** Um termo que chegou escrito de mais de uma maneira, e a contagem de cada. */
type ParDeGrafias = [string, number][];

export interface Censo {
  /** Apostas com a célula `TIP` escrita. */
  comMercado: number;
  /** Linhas cruas distintas. */
  linhas: number;
  /** Linhas distintas depois de trocar número por `#`. */
  formas: number;
  /** Termo → quantas vezes apareceu, da ponta para a cauda. */
  termos: [string, number][];
  /** Termos que apareceram uma vez só: o tamanho da cauda. */
  umaVezSo: number;
  /** Linhas com vírgula decimal, e linhas com ponto decimal. */
  comVirgula: number;
  comPonto: number;
  /** Termos que só diferem por acento, o mais frequente de cada par à frente. */
  acentoEmDuas: ParDeGrafias[];
}

/**
 * O censo de um conjunto de mercados.
 *
 * Recebe as linhas já filtradas — célula vazia não é mercado, e contá-la como
 * um daria um termo fantasma de contagem alta.
 */
export function censo(tips: readonly string[]): Censo {
  const porTermo = new Map<string, number>();
  for (const tip of tips) {
    for (const termo of termos(tip)) {
      porTermo.set(termo, (porTermo.get(termo) ?? 0) + 1);
    }
  }

  const ordenados = [...porTermo.entries()].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0])
  );

  // Agrupa pelo termo sem acento e guarda as grafias que chegaram; mais de uma
  // grafia no mesmo balde é o caso que se procura.
  const porSemAcento = new Map<string, Map<string, number>>();
  for (const [termo, n] of porTermo) {
    const chave = normalizarTexto(termo);
    const balde = porSemAcento.get(chave) ?? new Map<string, number>();
    balde.set(termo, n);
    porSemAcento.set(chave, balde);
  }

  return {
    comMercado: tips.length,
    linhas: new Set(tips).size,
    formas: new Set(tips.map(forma)).size,
    termos: ordenados,
    umaVezSo: ordenados.filter(([, n]) => n === 1).length,
    comVirgula: tips.filter((t) => /[0-9],[0-9]/.test(t)).length,
    comPonto: tips.filter((t) => /[0-9]\.[0-9]/.test(t)).length,
    acentoEmDuas: [...porSemAcento.values()]
      .filter((b) => b.size > 1)
      .map((b) => [...b.entries()].sort((a, c) => c[1] - a[1]))
      .sort((a, c) => c[0][1] - a[0][1]),
  };
}
