import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import config from "../vitest.config.mjs";

/**
 * O que a suíte de unidade coleta, e o que ela ignora em silêncio (#336).
 *
 * O vitest coleta, nas pastas que o `include` do `vitest.config.mts` nomeia, um
 * padrão que termina em `.test.ts`, e só. Um arquivo chamado `Dialogo.test.tsx`
 * não é coletado, não é contado, não aparece em lugar nenhum da saída — e a
 * pessoa que o escreveu lê "53 passando", vê verde e vai dormir. O arquivo nunca
 * rodou.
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
 *
 * ## Por que as pastas saem do `vitest.config.mts`, e não daqui (#653)
 *
 * Esta varredura leu só `src` desde a #336, e estava certa enquanto o `include`
 * tinha uma pasta. Deixou de estar na #346, que acrescentou `scripts/**` — e os
 * doze `.test.ts` de lá ficaram fora do alcance da trava. Um
 * `scripts/x.test.tsx` caía exatamente no buraco que ela existe para fechar.
 *
 * O conserto não é acrescentar `"scripts"` ao lado de `"src"`: seria o mesmo
 * defeito à espera da terceira pasta. A lista vem do `include` de verdade,
 * importado, e não de uma leitura do arquivo como texto — importado, é o VALOR
 * que o vitest usa, e não uma aproximação que depende de como o formatador
 * escreveu o array.
 *
 * O preço é que `PASTAS_COLETADAS` pode sair vazia se o `include` sumir, e aí
 * as três provas passariam sobre nada. É o que a primeira cobra, pasta a pasta.
 *
 * O `import` diz `.mjs` e o arquivo no disco é `.mts`, e isso não é engano. Com
 * `moduleResolution: "bundler"` e `allowImportingTsExtensions` desligado, o tsc
 * recusa o especificador `.mts` (TS5097) e não resolve o caminho sem extensão
 * (TS2307); o `.mjs` é a forma que ele mapeia de volta para o `.mts`, e o vite
 * resolve a mesma coisa em tempo de execução. Medido nos três caminhos.
 *
 * O outro preço, que não vale código: um padrão sem `/*` daria um caminho de
 * arquivo onde se espera pasta, e o `readdirSync` estoura ao carregar o módulo.
 * Fica barulhento, que é o lado certo para falhar — e o `include` de hoje não
 * tem nenhum assim.
 */
const PASTAS_COLETADAS: readonly string[] = [
  ...new Set((config.test?.include ?? []).map((padrao) => padrao.split("/*")[0])),
];

/** Cada arquivo das pastas coletadas, com a pasta no caminho para a mensagem dizer onde. */
const NOMES: readonly string[] = PASTAS_COLETADAS.flatMap((pasta) =>
  readdirSync(pasta, { recursive: true, encoding: "utf8" }).map(
    (nome) => `${pasta}/${nome.replace(/\\/g, "/")}`
  )
);

describe("a suíte de unidade coleta o que diz coletar", () => {
  it("a varredura achou as pastas coletadas, e teste em cada uma", () => {
    // Controle positivo, e são três degraus porque há três maneiras de esta
    // varredura ficar cega sem nada reclamar: o `include` sumir, uma pasta dele
    // não chegar até aqui, ou o disco não devolver nada. Sem os três, as duas
    // asserções abaixo passariam sobre lista vazia — e o verde seria exatamente
    // a mentira que a #336 registra.
    expect(
      PASTAS_COLETADAS,
      "o include de vitest.config.mts não deu pasta nenhuma"
    ).not.toEqual([]);

    const semTeste = PASTAS_COLETADAS.filter(
      (pasta) => !NOMES.some((n) => n.startsWith(`${pasta}/`) && n.endsWith(".test.ts"))
    );
    expect(semTeste, "pasta que o vitest coleta e onde não se achou .test.ts").toEqual(
      []
    );

    const coletados = NOMES.filter((n) => n.endsWith(".test.ts"));

    expect(
      coletados.length,
      "a varredura não achou arquivo de teste nenhum"
    ).toBeGreaterThan(40);
  });

  it("nenhum arquivo de teste tem extensão que o vitest ignora", () => {
    const ignorados = NOMES.filter((n) => /\.test\./.test(n) && !n.endsWith(".test.ts"));

    expect(
      ignorados,
      `estes arquivos não rodam, e não reclamam:\n- ${ignorados.join("\n- ")}\n\n` +
        `O vitest coleta só os \`.test.ts\` de ${PASTAS_COLETADAS.join(" e ")} ` +
        '(vitest.config.mts), e o `jsx: "preserve"` do tsconfig impede importar ' +
        "um `.tsx` — o arquivo " +
        "morreria no primeiro `<div>`. Teste de componente aqui tem dois " +
        "caminhos: ler o `.tsx` como texto num `.test.ts` (ver " +
        "src/components/BookieBadge.test.ts) ou virar teste de tela em e2e/."
    ).toEqual([]);
  });

  it("nenhum .spec nas pastas coletadas, que não roda em suíte nenhuma", () => {
    // O Playwright aponta para `./e2e`, e o vitest só pega `.test.ts`. Um
    // `.spec.ts` numa pasta coletada cai no vão entre os dois: nenhuma das duas
    // suítes o coleta, e nenhuma das duas reclama.
    const noVao = NOMES.filter((n) => /\.spec\./.test(n));

    expect(
      noVao,
      `estes arquivos estão no vão entre as duas suítes:\n- ${noVao.join("\n- ")}\n\n` +
        `O Playwright coleta e2e/ e o vitest coleta os \`.test.ts\` de ` +
        `${PASTAS_COLETADAS.join(" e ")}. Teste de unidade vira \`.test.ts\` numa ` +
        "dessas pastas; teste de tela vai para e2e/."
    ).toEqual([]);
  });
});
