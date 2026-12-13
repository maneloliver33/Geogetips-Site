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
 * ## Por que estas funções não moram na página
 *
 * Porque `tsconfig.json` tem `jsx: "preserve"` e o vitest não parseia `.tsx` —
 * o mesmo motivo que `src/components/BookieBadge.test.ts` registra. Dentro da
 * página, a regra de qual grafia representa a casa só seria alcançável pela
 * suíte de tela, com dado de verdade e uma grafia dupla que pode sumir da
 * planilha amanhã.
 */

/**
 * A grafia que representa a casa na lista: a mais frequente, e entre empates a
 * primeira em ordem alfabética.
 *
 * O empate é desempatado de propósito, e não resolvido por "a primeira que
 * apareceu": a ordem das apostas muda a cada leitura da planilha, e um rótulo
 * de filtro que trocasse sozinho entre duas recargas seria pior que escolher a
 * grafia menos bonita.
 */
export function grafiaDominante(grafias: Map<string, number>): string {
  return [...grafias.entries()].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR")
  )[0][0];
}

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
  const porChave = new Map<string, Map<string, number>>();
  for (const bruta of casasDasApostas) {
    const nome = (bruta ?? "").trim();
    if (!nome) continue;
    const chave = chaveDeCasa(nome);
    const grafias = porChave.get(chave) ?? new Map<string, number>();
    grafias.set(nome, (grafias.get(nome) ?? 0) + 1);
    porChave.set(chave, grafias);
  }

  const contagem = new Map<string, number>();
  for (const grafias of porChave.values()) {
    let total = 0;
    for (const n of grafias.values()) total += n;
    contagem.set(grafiaDominante(grafias), total);
  }

  return {
    opcoes: [...contagem.keys()].sort((a, b) => a.localeCompare(b, "pt-BR")),
    contagem,
  };
}

/**
 * As chaves das casas marcadas, para a aposta ser comparada por chave e não
 * por texto.
 *
 * Lista vazia continua querendo dizer "sem filtro", e quem chama decide isso:
 * esta função devolve conjunto vazio, não "tudo".
 */
export function chavesSelecionadas(selecionadas: string[]): Set<string> {
  return new Set(selecionadas.map(chaveDeCasa));
}

/**
 * A seleção reescrita na grafia das opções, para a caixa aparecer marcada.
 *
 * Um link compartilhado antes desta mudança pode trazer `casa=BR365` enquanto a
 * lista agora oferece `Br365`. O recorte já sairia certo, porque a comparação é
 * por chave — mas `SeletorMultiplo` marca a caixa com `selecionadas.includes(op)`,
 * e a tela mostraria o filtro aplicado com nenhuma caixa marcada.
 *
 * Devolve **a mesma lista** quando nada muda: quem chama isto de dentro de um
 * `useEffect` com `setState` entraria em laço infinito com um array novo a cada
 * passagem.
 */
export function canonizarSelecao(selecionadas: string[], opcoes: string[]): string[] {
  if (selecionadas.length === 0 || opcoes.length === 0) return selecionadas;

  const porChave = new Map(opcoes.map((op) => [chaveDeCasa(op), op]));
  const vistas = new Set<string>();
  const canonica: string[] = [];
  for (const escolhida of selecionadas) {
    const nome = porChave.get(chaveDeCasa(escolhida)) ?? escolhida;
    // Duas grafias da mesma casa no endereço viram uma opção só.
    if (vistas.has(nome)) continue;
    vistas.add(nome);
    canonica.push(nome);
  }

  const igual =
    canonica.length === selecionadas.length &&
    canonica.every((nome, i) => nome === selecionadas[i]);
  return igual ? selecionadas : canonica;
}
