import { describe, expect, it } from "vitest";

import {
  canonizarSelecao,
  casasParaFiltro,
  chavesSelecionadas,
  grafiaDominante,
} from "./filtroDeCasas";

/**
 * O caso que a #290 abriu, medido na API ao vivo em 13/12/2026: das 1340
 * apostas saíam **16 grafias para 15 casas**, e a única colisão era
 * `Br365` (54) contra `BR365` (10). O filtro listava as duas, e marcar uma
 * escondia as apostas da outra.
 *
 * Vai como fixture em vez de ser lido da planilha de propósito: a grafia dupla
 * pode sumir amanhã, se o parser do bot for consertado na origem, e a trava
 * tem de continuar valendo depois disso.
 */
const DEZEMBRO = [
  ...Array(54).fill("Br365"),
  ...Array(10).fill("BR365"),
  ...Array(27).fill("Polymarket"),
  "",
  undefined,
];

describe("uma opção por casa, e não uma por grafia", () => {
  it("as duas grafias da mesma casa viram uma opção só", () => {
    const { opcoes, contagem } = casasParaFiltro(DEZEMBRO);

    expect(opcoes).toEqual(["Br365", "Polymarket"]);
    // A contagem é a soma das duas grafias: 54 + 10. Montada pelo texto cru,
    // ela diria 54 ao lado de uma opção que traz 64.
    expect(contagem.get("Br365")).toBe(64);
    expect(contagem.get("Polymarket")).toBe(27);
  });

  it("casa vazia e ausente não viram opção", () => {
    expect(casasParaFiltro(["", "   ", undefined]).opcoes).toEqual([]);
  });

  it("a opção é a grafia mais frequente", () => {
    expect(
      grafiaDominante(
        new Map([
          ["BR365", 10],
          ["Br365", 54],
        ])
      )
    ).toBe("Br365");
  });

  it("empate desempata pela ordem alfabética, e não pela ordem de chegada", () => {
    // A ordem das apostas muda a cada leitura da planilha. Sem desempate
    // escrito, o rótulo do filtro trocaria sozinho entre duas recargas.
    const umaOrdem = new Map([
      ["bBet", 3],
      ["aBet", 3],
    ]);
    const outraOrdem = new Map([
      ["aBet", 3],
      ["bBet", 3],
    ]);

    expect(grafiaDominante(umaOrdem)).toBe("aBet");
    expect(grafiaDominante(outraOrdem)).toBe(grafiaDominante(umaOrdem));
  });

  it("a comparação é por chave: marcar a opção traz as duas grafias", () => {
    const chaves = chavesSelecionadas(["Br365"]);

    expect(chaves.has("br365")).toBe(true);
    // É o que faz a aposta escrita na outra grafia entrar no recorte.
    expect(
      [...new Set(["Br365", "BR365"])].every((g) => chaves.has(g.toLowerCase()))
    ).toBe(true);
  });

  it("lista vazia devolve conjunto vazio, e não 'tudo'", () => {
    // Quem chama é que decide que vazio quer dizer "sem filtro". Se esta
    // função devolvesse algo, o ramo de "sem filtro" da página mudaria de
    // sentido sem ninguém notar.
    expect(chavesSelecionadas([]).size).toBe(0);
  });
});

describe("a seleção vinda do endereço", () => {
  it("um link antigo com a outra grafia aparece marcado", () => {
    // `SeletorMultiplo` marca a caixa com `selecionadas.includes(op)`: sem
    // isto, o recorte sairia certo e a tela mostraria nenhuma caixa marcada.
    expect(canonizarSelecao(["BR365"], ["Br365", "Polymarket"])).toEqual(["Br365"]);
  });

  it("as duas grafias no mesmo endereço viram uma", () => {
    expect(canonizarSelecao(["BR365", "Br365"], ["Br365"])).toEqual(["Br365"]);
  });

  it("casa que não está na lista fica como veio", () => {
    // Pode ser uma aba em que ela não aparece. Apagar a escolha da pessoa
    // porque a lista desta aba não a tem seria pior que deixá-la sem efeito.
    expect(canonizarSelecao(["Stake"], ["Br365"])).toEqual(["Stake"]);
  });

  it("devolve a MESMA lista quando nada muda", () => {
    // Não é frescura: isto é chamado de dentro de um `useEffect` que faz
    // `setState`. Um array novo a cada passagem seria laço infinito.
    const atual = ["Br365"];

    expect(canonizarSelecao(atual, ["Br365"])).toBe(atual);
    expect(canonizarSelecao(atual, [])).toBe(atual);
    expect(canonizarSelecao([], ["Br365"])).toEqual([]);
  });
});
