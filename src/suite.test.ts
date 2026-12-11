import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * O que a suíte de unidade coleta, e o que ela ignora em silêncio (#336).
 *
 * O vitest coleta `src` com um padrão que termina em `.test.ts`, e só. Um
 * arquivo chamado `Dialogo.test.tsx` não é coletado, não é contado, não aparece
 * em lugar nenhum da saída — e a pessoa que o escreveu lê "53 passando", vê
 * verde e vai dormir. O arquivo nunca rodou.
 *
 * Isto é declaração sem prova na forma mais barata: o nome do arquivo afirma
 * "sou teste", e nada compara essa afirmação com o que o coletor enxerga.
 *
 * ## Por que recusar, e não ampliar o padrão
 *
 * Ampliar para `.tsx` pareceria mais generoso e seria pior, por três motivos
 * medidos:
 *
 * 1. O arquivo coletado morreria no primeiro `<div>`. O `tsconfig.json` tem
 *    `jsx: "preserve"`, então o JSX sobrevive à transformação e chega ao
 *    carregador como sintaxe inválida. Trocar esse campo não é opção: o Next o
 *    **reescreve** em todo build (ver README.md, `build-verifica.mjs` e
 *    `preparar-e2e.mjs`).
 * 2. Não existe jsdom nem @testing-library no projeto, e o ambiente do vitest é
 *    `node`. Um teste de componente de verdade não teria onde montar.
 * 3. A convenção oposta já está em uso e documentada: `BookieBadge.test.ts` lê
 *    o `.tsx` **como texto** e confere o que precisa conferir. Funciona, e não
 *    depende de nenhuma dessas três peças.
 *
 * Então a trava manda a pessoa para um dos dois caminhos que existem, em vez de
 * abrir um terceiro que quebra.
 *
 * ## Por que `readdirSync`, e não `git ls-files`
 *
 * O arquivo recém-escrito ainda não está no índice do git, e é exatamente nesse
 * minuto que a pessoa precisa do aviso. `git ls-files` só o veria depois de um
 * `git add` — ou seja, depois de ela já ter lido verde. O disco vê agora.
 */
const NOMES = readdirSync("src", { recursive: true, encoding: "utf8" });

describe("a suíte de unidade coleta o que diz coletar", () => {
  it("a varredura achou os testes, e não uma pasta vazia", () => {
    // Controle positivo. Sem ele, um `readdirSync` que devolvesse lista vazia
    // deixaria as duas asserções abaixo passando sobre nada — e o verde seria
    // exatamente a mentira que esta issue registra.
    const coletados = NOMES.filter((n) => n.endsWith(".test.ts"));

    expect(
      coletados.length,
      "a varredura de src não achou arquivo de teste nenhum"
    ).toBeGreaterThan(40);
  });

  it("nenhum arquivo de teste tem extensão que o vitest ignora", () => {
    const ignorados = NOMES.filter((n) => /\.test\./.test(n) && !n.endsWith(".test.ts"));

    expect(
      ignorados,
      `estes arquivos não rodam, e não reclamam:\n- ${ignorados.join("\n- ")}\n\n` +
        "O vitest coleta só os `.test.ts` de src (vitest.config.mts), e o " +
        '`jsx: "preserve"` do tsconfig impede importar um `.tsx` — o arquivo ' +
        "morreria no primeiro `<div>`. Teste de componente aqui tem dois " +
        "caminhos: ler o `.tsx` como texto num `.test.ts` (ver " +
        "src/components/BookieBadge.test.ts) ou virar teste de tela em e2e/."
    ).toEqual([]);
  });

  it("nenhum .spec dentro de src, que não roda em suíte nenhuma", () => {
    // O Playwright aponta para `./e2e`, e o vitest só pega `.test.ts`. Um
    // `.spec.ts` em `src` cai no vão entre os dois: nenhuma das duas suítes o
    // coleta, e nenhuma das duas reclama.
    const noVao = NOMES.filter((n) => /\.spec\./.test(n));

    expect(
      noVao,
      `estes arquivos estão no vão entre as duas suítes:\n- ${noVao.join("\n- ")}\n\n` +
        "O Playwright coleta e2e/ e o vitest coleta os `.test.ts` de src. " +
        "Teste de unidade vira `.test.ts` aqui; teste de tela vai para e2e/."
    ).toEqual([]);
  });
});
