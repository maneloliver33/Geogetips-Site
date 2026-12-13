import { describe, expect, it } from "vitest";

// O módulo é `.mjs`, e o TypeScript infere os tipos dele sozinho — medido: um
// `@ts-expect-error` aqui sai como diretiva inútil no `tsc --noEmit`.
import { ACEITOS, CARIMBO_DE_CAPTURA, lerGritos } from "./gritos-do-servidor.mjs";

/**
 * A lista de exceções do grito do servidor, e o leitor dela (#346).
 *
 * O que está sob teste é a **regra**, com texto passado à mão. O lado de
 * integração — o servidor escrevendo de verdade, o relator reprovando a rodada —
 * se mede rodando `npm run e2e`, e as três fabricações estão no PR da #346.
 *
 * Este arquivo mora em `scripts/` e não em `src/` porque o módulo que ele testa
 * mora aqui: é ferramenta de esteira, não código do site. O `include` do
 * `vitest.config.ts` passou a cobrir `scripts/` por causa disto, e aquilo é o
 * lugar de olhar se um teste daqui parecer não estar rodando.
 */
describe("a lista de gritos aceitos", () => {
  it("toda entrada diz por que foi aceita, e em qual issue", () => {
    // Sem isto, a lista vira o lugar onde a trava se desliga sozinha: basta
    // acrescentar um padrão e o grito some da conta, sem ninguém registrar o
    // que foi entendido.
    expect(ACEITOS.length, "a lista veio vazia: não há o que conferir").toBeGreaterThan(
      0
    );

    for (const aceito of ACEITOS) {
      expect(
        aceito.padrao,
        `entrada sem padrão: ${JSON.stringify(aceito)}`
      ).toBeInstanceOf(RegExp);
      expect(
        aceito.porque?.length ?? 0,
        `entrada sem motivo escrito: ${aceito.padrao}`
      ).toBeGreaterThan(40);
      expect(aceito.issue, `entrada sem issue: ${aceito.padrao}`).toBeGreaterThan(0);
    }
  });
});

describe("lerGritos", () => {
  const CARIMBO = `${CARIMBO_DE_CAPTURA} porta 3177`;

  it("linha de erro que ninguém declarou reprova", () => {
    const { reprovam } = lerGritos(`${CARIMBO}\nError: coisa nova e feia\n`);
    expect(reprovam).toEqual(["Error: coisa nova e feia"]);
  });

  it("linha declarada em ACEITOS não reprova, e sai contada", () => {
    const { reprovam, aceitos } = lerGritos(
      `${CARIMBO}\n ⨯ Error: Internal: NoFallbackError\n`
    );
    expect(reprovam).toEqual([]);
    expect(aceitos).toHaveLength(1);
    expect(aceitos[0].issue).toBe(346);
  });

  it("a pilha do erro não vira linha própria", () => {
    // Sem este recorte, uma exceção com dez quadros pediria dez entradas em
    // ACEITOS — e a primeira pessoa a ver isso apagaria a trava.
    const { reprovam } = lerGritos(
      `${CARIMBO}\nError: uma só\n    at algo (arquivo.js:1:1)\n    at outro (arquivo.js:2:2)\n`
    );
    expect(reprovam).toEqual(["Error: uma só"]);
  });

  it("linha comum do servidor não reprova", () => {
    // O servidor escreve no stderr coisa que não é erro — aviso de versão,
    // progresso. Reprovar por qualquer linha faria a trava gritar sempre, e
    // trava que grita sempre é trava apagada.
    const { reprovam } = lerGritos(
      `${CARIMBO}\n  ▲ Next.js 15.5.29\n  - Local: http://x\n`
    );
    expect(reprovam).toEqual([]);
  });

  it("o carimbo não é lido como grito", () => {
    const { reprovam, linhas } = lerGritos(`${CARIMBO}\n`);
    expect(reprovam).toEqual([]);
    expect(linhas, "o carimbo tem de aparecer na contagem de linhas lidas").toHaveLength(
      1
    );
  });

  it("servidor quieto não reprova, e é o caso normal", () => {
    const { reprovam, aceitos } = lerGritos(`${CARIMBO}\n`);
    expect(reprovam).toEqual([]);
    expect(aceitos).toEqual([]);
  });
});
