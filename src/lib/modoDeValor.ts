/**
 * Em que linguagem a tela escreve os valores: unidade ou dinheiro.
 *
 * Fica aqui, e não dentro do `useUnidade`, pelo mesmo motivo que `Moeda` e
 * `Tema` ficam em `lib/`: é vocabulário de uma preferência **guardada**, e
 * valor guardado volta como `string | null`. A peneira que o transforma de
 * volta tem de ser uma só, e alcançável por teste — o `useUnidade.tsx` não é,
 * porque `tsconfig.json` tem `jsx: "preserve"` e o vitest não parseia `.tsx`.
 *
 * Até a #244 a peneira estava datilografada duas vezes dentro do hook: na
 * leitura inicial, como `modoSalvo === "unidade" || modoSalvo === "dinheiro"`,
 * e em lugar nenhum no ouvinte de outra aba — que é justamente o defeito que
 * aquela issue descreve.
 */
export type ModoDeValor = "unidade" | "dinheiro";

/**
 * A linguagem em que o site abre.
 *
 * Unidade, porque é como as entradas são publicadas no canal: "1u", e não um
 * valor em dinheiro que depende de quanto cada pessoa aposta.
 */
export const MODO_PADRAO: ModoDeValor = "unidade";

/**
 * O modo guardado, ou o padrão para qualquer outra coisa.
 *
 * Recebe `string | null` de propósito: é exatamente o que `getItem` devolve e o
 * que `StorageEvent.newValue` traz quando a chave é removida ou tudo é limpo.
 */
export function modoGuardado(bruto: string | null): ModoDeValor {
  return bruto === "unidade" || bruto === "dinheiro" ? bruto : MODO_PADRAO;
}
