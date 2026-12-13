/**
 * Uma opção por coisa no filtro de `/bets`, e não uma por grafia.
 *
 * A planilha escreve a mesma coisa de maneiras diferentes, e o filtro listava
 * uma opção para cada maneira. Marcar uma escondia as apostas da outra, e a
 * tela dizia que o filtro era o nome que a pessoa leu.
 *
 * Isto aconteceu duas vezes, com duas colunas:
 *
 * | coluna | as duas grafias | o que sumia |
 * | --- | --- | --- |
 * | `CASA` (#290/#420) | `Br365` e `BR365` | 10 de 64 apostas |
 * | `ESPORTE` (#426) | `MMA` e `Boxe` | 1 de 5 apostas |
 *
 * As duas colunas já tinham a chave que une as grafias — `chaveDeCasa` e
 * `chaveDoEsporte` —, e os dois consertos são o mesmo algoritmo com a chave
 * trocada. É esse algoritmo que mora aqui. Quem amarra qual chave são
 * `filtroDeCasas.ts` e `filtroDeEsportes.ts`, um arquivo por coluna, porque o
 * que cada uma precisa dizer no docblock é diferente.
 *
 * ## Por que estas funções não moram na página
 *
 * Porque `tsconfig.json` tem `jsx: "preserve"` e o vitest não parseia `.tsx` —
 * o mesmo motivo que `src/components/BookieBadge.test.ts` registra. Dentro da
 * página, a regra de qual grafia representa a coisa só seria alcançável pela
 * suíte de tela, com dado de verdade e uma grafia dupla que pode sumir da
 * planilha amanhã.
 */

/** O que transforma o texto cru da planilha na chave que une as grafias. */
export type ChaveDe = (valor: string) => string;

/**
 * A grafia que representa a coisa na lista: a mais frequente, e entre empates a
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
 * As opções do filtro e a contagem de cada uma, a partir dos valores crus.
 *
 * A contagem é a soma de **todas** as grafias daquela coisa, e é por isso que
 * ela sai daqui junto das opções: montada à parte, pelo texto cru, ela diria
 * 54 ao lado de uma opção que recorta 64.
 *
 * As opções saem em ordem alfabética **do texto cru**, que é o que esta função
 * tem como ordenar. Quem lê a lista na tela pode precisar de outra ordem — o
 * filtro de esporte reordena pelo rótulo, porque "Basquete" se lê "Basketball"
 * e a ordem alfabética do rótulo é outra (#225). A ordem daqui existe para o
 * resultado ser determinístico, não para ser a da tela.
 */
export function opcoesPorChave(
  valores: Iterable<string | undefined>,
  chaveDe: ChaveDe
): { opcoes: string[]; contagem: Map<string, number> } {
  const porChave = new Map<string, Map<string, number>>();
  for (const bruto of valores) {
    const nome = (bruto ?? "").trim();
    if (!nome) continue;
    const chave = chaveDe(nome);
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
 * As chaves do que está marcado, para a aposta ser comparada por chave e não
 * por texto.
 *
 * Lista vazia continua querendo dizer "sem filtro", e quem chama decide isso:
 * esta função devolve conjunto vazio, não "tudo".
 */
export function chavesPorChave(selecionadas: string[], chaveDe: ChaveDe): Set<string> {
  return new Set(selecionadas.map(chaveDe));
}

/**
 * A seleção reescrita na grafia das opções, para a caixa aparecer marcada.
 *
 * Um link compartilhado antes desta mudança pode trazer `casa=BR365` enquanto a
 * lista agora oferece `Br365`, ou `esporte=Boxe` enquanto a lista oferece
 * `MMA`. O recorte já sairia certo, porque a comparação é por chave — mas
 * `SeletorMultiplo` marca a caixa com `selecionadas.includes(op)`, e a tela
 * mostraria o filtro aplicado com nenhuma caixa marcada.
 *
 * Devolve **a mesma lista** quando nada muda: quem chama isto de dentro de um
 * `useEffect` com `setState` entraria em laço infinito com um array novo a cada
 * passagem.
 */
export function canonizarPorChave(
  selecionadas: string[],
  opcoes: string[],
  chaveDe: ChaveDe
): string[] {
  if (selecionadas.length === 0 || opcoes.length === 0) return selecionadas;

  const porChave = new Map(opcoes.map((op) => [chaveDe(op), op]));
  const vistas = new Set<string>();
  const canonica: string[] = [];
  for (const escolhida of selecionadas) {
    const nome = porChave.get(chaveDe(escolhida)) ?? escolhida;
    // Duas grafias da mesma coisa no endereço viram uma opção só.
    if (vistas.has(nome)) continue;
    vistas.add(nome);
    canonica.push(nome);
  }

  const igual =
    canonica.length === selecionadas.length &&
    canonica.every((nome, i) => nome === selecionadas[i]);
  return igual ? selecionadas : canonica;
}
