import { canonizarPorChave, chavesPorChave, opcoesPorChave } from "./filtroPorChave";
import { chaveDeCasa } from "./texto";

/**
 * Uma opção por casa no filtro de `/bets`, e não uma por grafia (#290).
 *
 * A planilha traz a mesma casa escrita de maneiras diferentes. Medido na API ao
 * vivo em 13/12/2026, nas 1340 apostas: **16 grafias para 15 casas** —
 * `Br365` (54) e `BR365` (10) são a mesma, e o filtro as listava duas vezes.
 * Marcar uma escondia as apostas da outra.
 *
 * A chave é a mesma que o `BookieBadge` usa para achar a casa no registro,
 * `chaveDeCasa`: sem acento, sem caixa e sem espaço. A #289 já tinha unido a
 * **agregação** (o ranking de casas) por ela; aqui é a **seleção**.
 *
 * ## O que este arquivo é hoje
 *
 * Só a amarração da chave. O algoritmo — grafia dominante, contagem somada,
 * canonização da seleção — está em `filtroPorChave.ts` desde a #426, quando a
 * coluna `ESPORTE` apareceu com o mesmo defeito (`MMA` e `Boxe` na mesma
 * chave) e a escolha foi entre duplicar oitenta linhas ou trocar a chave.
 *
 * Os nomes daqui continuam os mesmos para quem chama, e
 * `filtroDeCasas.test.ts` continua provando o comportamento das casas por eles
 * — é essa suíte que segura a extração.
 */

export { grafiaDominante } from "./filtroPorChave";

/**
 * As opções do filtro e a contagem de cada uma, a partir das casas das apostas.
 *
 * A contagem é a soma de **todas** as grafias daquela casa, e é por isso que
 * ela sai daqui junto das opções: montada à parte, pelo texto cru, ela diria
 * 54 ao lado de uma opção que traz 64.
 */
export function casasParaFiltro(casasDasApostas: Iterable<string | undefined>): {
  opcoes: string[];
  contagem: Map<string, number>;
} {
  return opcoesPorChave(casasDasApostas, chaveDeCasa);
}

/**
 * As chaves das casas marcadas, para a aposta ser comparada por chave e não
 * por texto.
 *
 * Lista vazia continua querendo dizer "sem filtro", e quem chama decide isso:
 * esta função devolve conjunto vazio, não "tudo".
 */
export function chavesSelecionadas(selecionadas: string[]): Set<string> {
  return chavesPorChave(selecionadas, chaveDeCasa);
}

/**
 * A seleção reescrita na grafia das opções, para a caixa aparecer marcada.
 *
 * Um link compartilhado antes da #420 pode trazer `casa=BR365` enquanto a lista
 * agora oferece `Br365`. O recorte já sairia certo, porque a comparação é por
 * chave — mas `SeletorMultiplo` marca a caixa com `selecionadas.includes(op)`,
 * e a tela mostraria o filtro aplicado com nenhuma caixa marcada.
 */
export function canonizarSelecao(selecionadas: string[], opcoes: string[]): string[] {
  return canonizarPorChave(selecionadas, opcoes, chaveDeCasa);
}
