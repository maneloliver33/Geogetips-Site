import { describe, expect, it } from "vitest";
import { ROTAS } from "../e2e/rotas";
import { IDIOMAS } from "../src/lib/caminhos";

/**
 * A suíte de tela visita os mesmos idiomas que o site publica (#632).
 *
 * ## O defeito que isto impede
 *
 * A varredura de língua de `e2e/acessibilidade.spec.ts` visita
 * `IDIOMAS_DA_SUITE`, que é `Object.keys(ROTAS)` — uma tabela datilografada à
 * mão. Pôr `pt` em `IDIOMAS` não acrescenta coluna nenhuma a essa tabela: o laço
 * continua a correr só inglês, **passa verde, e não mediu uma única tela
 * portuguesa**.
 *
 * É a classe de defeito mais cara deste projeto — a trava que sai verde sem
 * medir. O sinal de que faltou medir seria nenhum.
 *
 * ## Por que isto não quebra a cerca de `e2e/` não importar `src/`
 *
 * O docblock de `e2e/rotas.ts` explica a cerca: os endereços ficam
 * datilografados para a suíte **afirmar por si**, e não concordar com o site —
 * `caminho("painel", "pt")` escrito lá dentro tornaria a prova circular.
 *
 * Essa independência é sobre a **grafia das rotas**, e esta prova não lhe toca:
 * ela compara o conjunto de **idiomas**, e nada mais. `/pt/dashboard` continua a
 * ter de ser escrito à mão, e continua a valer como afirmação separada; o que
 * deixa de poder acontecer é a coluna inteira faltar sem ninguém dar por isso.
 *
 * E mora fora de `e2e/` de propósito: o arquivo que a cerca proíbe de importar
 * `src/` continua sem importar nada. Quem lê os dois é um terceiro.
 *
 * ## O que ela não cobre, dito de frente
 *
 * Que a coluna nova esteja **certa**. Uma coluna `pt` com os endereços ingleses
 * copiados passa aqui — o que a apanha é a varredura de língua, que lê o `main`
 * e cobra a marca do idioma. Esta prova garante que a varredura chega a correr;
 * a outra é que mede o que ela encontra.
 */
describe("os idiomas da suíte de tela", () => {
  it("são exatamente os idiomas que o site publica", () => {
    const naSuite = Object.keys(ROTAS).sort();
    const noSite = [...IDIOMAS].sort();
    expect(
      naSuite,
      `a tabela de e2e/rotas.ts cobre ${JSON.stringify(naSuite)} e o site publica ` +
        `${JSON.stringify(noSite)}. Idioma publicado sem coluna na tabela é tela que ` +
        "a varredura de língua nunca visita — ela passaria verde sem medir nada."
    ).toEqual(noSite);
  });

  it("toda coluna cobre as mesmas rotas, para a comparação ser entre iguais", () => {
    // Sem isto, uma coluna nova com duas rotas passaria na prova de cima e
    // deixaria oito telas por medir — o mesmo buraco, mais estreito.
    const colunas = Object.entries(ROTAS).map(
      ([idioma, tabela]) => [idioma, Object.keys(tabela).sort()] as const
    );
    expect(colunas.length, "a tabela de rotas ficou sem idioma nenhum").toBeGreaterThan(
      0
    );

    const [primeiro] = colunas;
    if (!primeiro) throw new Error("a tabela de rotas ficou sem idioma nenhum");
    const [nomeBase, rotasBase] = primeiro;
    expect(
      rotasBase.length,
      `a coluna "${nomeBase}" ficou sem rota nenhuma`
    ).toBeGreaterThan(0);

    for (const [idioma, rotas] of colunas) {
      expect(
        rotas,
        `a coluna "${idioma}" cobre ${rotas.length} rota(s) e a "${nomeBase}" cobre ` +
          `${rotasBase.length}. Rota só num idioma não é comparável entre idiomas.`
      ).toEqual(rotasBase);
    }
  });

  it("nenhum endereço de uma coluna aparece noutra", () => {
    // O jeito mais fácil de calar a varredura de língua é copiar a coluna
    // inglesa e trocar o nome dela: a tabela cresce, o laço roda duas vezes, e
    // as duas voltas leem a mesma tela inglesa. Isto apanha essa cópia.
    const vistos = new Map<string, string>();
    for (const [idioma, tabela] of Object.entries(ROTAS)) {
      for (const endereco of Object.values(tabela)) {
        const dono = vistos.get(endereco);
        expect(
          dono,
          `"${endereco}" está na coluna "${idioma}" e na "${dono}". Coluna copiada ` +
            "faz a varredura rodar duas vezes sobre a mesma tela."
        ).toBeUndefined();
        vistos.set(endereco, idioma);
      }
    }
  });
});
