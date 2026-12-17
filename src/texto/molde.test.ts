import { describe, expect, it } from "vitest";
import type { Trecho } from "./forma";
import type { Molde } from "./molde";

/**
 * O que o molde alarga, e o que ele tem de recusar (#486).
 *
 * **Estas travas são do `tsc`, não do vitest.** Cada `@ts-expect-error` abaixo
 * espera um erro de compilação; se o molde voltar a aceitar aquilo, o erro
 * esperado desaparece, o próprio `@ts-expect-error` passa a ser inútil e a
 * compilação fica vermelha por isso. O `expect` no fim de cada caso existe para
 * o vitest ter o que executar — quem conferiu já foi o compilador.
 *
 * Por isso elas só valem com o `tsc` a cobrir este arquivo. Ele cobre.
 */

/** A forma que o projeto de facto tem: texto com um destaque e o papel dele. */
interface ComDestaque {
  readonly ajuda: () => readonly Trecho[];
}

describe("o molde alarga palavra", () => {
  it("troca o texto do destaque, que é o que um idioma precisa de trocar", () => {
    const traduzido: Molde<ComDestaque> = {
      ajuda: () => ["Se apostar deixou de ser diversão: ", { forte: "CVV 188" }],
    };
    expect(traduzido.ajuda()).toHaveLength(2);
  });

  it("troca a palavra que um montador devolve, inclusive com ramo (#476)", () => {
    // O caso da #477: sob `as const` o retorno é a união dos dois literais
    // ingleses, e o português tem de poder pôr outros dois. Se o conserto da
    // #486 tivesse sido "não alargar união de literais", esta linha voltaria a
    // dar o `TS2322` que aquela issue matou.
    const ingles = {
      dias: (d: number) => (d === 1 ? "betting day" : "betting days"),
    } as const;
    const portugues: Molde<typeof ingles> = {
      dias: (d: number) => (d === 1 ? "dia de aposta" : "dias de aposta"),
    };
    expect(portugues.dias(1)).toBe("dia de aposta");
    expect(portugues.dias(2)).toBe("dias de aposta");
  });

  it("continua a cobrar a assinatura do montador", () => {
    const ingles = { bets: (n: number) => `${n} bets` } as const;
    // @ts-expect-error — outro argumento não é outra palavra: é outra função.
    const portugues: Molde<typeof ingles> = { bets: (n: string) => `${n} apostas` };
    expect(typeof portugues.bets).toBe("function");
  });
});

describe("o molde não alarga código", () => {
  it("recusa um papel fora da união, que é o furo que a #486 fechou", () => {
    const certo: Molde<ComDestaque> = {
      ajuda: () => [{ forte: "Jogadores Anônimos", papel: "aviso" }],
    };
    expect(certo.ajuda()).toHaveLength(1);

    const errado: Molde<ComDestaque> = {
      // @ts-expect-error — `papel` é união fechada, e o componente escolhe
      // por ela. Alargado para `string`, "banana" compilava e o destaque saía
      // sem desenho nenhum, sem erro em lado algum.
      ajuda: () => [{ forte: "Jogadores Anônimos", papel: "banana" }],
    };
    expect(errado.ajuda()).toHaveLength(1);
  });

  it("deixa `Molde<Trecho>` ser `Trecho`, nos dois sentidos", () => {
    // É esta igualdade que faz `corrido(MOLDURA_PT.rodape.ajuda())` compilar em
    // `moldura.test.ts` com o parâmetro em `readonly Trecho[]`. Se o molde
    // tornar a mexer no `papel`, uma das duas linhas para de compilar.
    const doMolde: Molde<{ t: Trecho }>["t"] = { forte: "x", papel: "valor" };
    const comoTrecho: Trecho = doMolde;
    const deVolta: Molde<{ t: Trecho }>["t"] = comoTrecho;
    expect(deVolta).toEqual({ forte: "x", papel: "valor" });
  });

  it("não inventa chave: destaque sem `forte` não é destaque", () => {
    // O ramo novo casa por `{ forte: string }`. Um objeto de texto comum segue
    // pelo ramo de objeto, como antes — e este caso é o que mostra que o ramo
    // novo não engoliu o antigo.
    const comum = { titulo: "History", rodape: "per month" } as const;
    const traduzido: Molde<typeof comum> = {
      titulo: "Histórico",
      rodape: "por mês",
    };
    expect(traduzido.titulo).toBe("Histórico");
  });

  it("continua a cobrar chave faltando e chave a mais", () => {
    const ingles = { a: "A", b: "B" } as const;
    // @ts-expect-error — chave faltando continua TS2741.
    const semB: Molde<typeof ingles> = { a: "a" };
    const comExtra: Molde<typeof ingles> = {
      a: "a",
      b: "b",
      // @ts-expect-error — chave a mais continua erro de propriedade.
      c: "c",
    };
    expect(semB.a).toBe("a");
    expect(comExtra.b).toBe("b");
  });
});
