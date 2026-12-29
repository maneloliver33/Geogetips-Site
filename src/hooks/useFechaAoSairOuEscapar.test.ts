import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * O gancho de fecho de camada, lido como fonte (#459).
 *
 * Vitest aqui corre em `node`, sem DOM, então não há como montar o componente e
 * disparar um `mousedown` de verdade. O que se confere é o contrato escrito: que
 * os dois ouvintes existem, que a limpeza remove os dois, e que o que fazer ao
 * fechar entra por referência. A quarta prova não é sobre este arquivo: varre o
 * `src` inteiro para que ninguém volte a escrever o par de ouvintes à mão.
 *
 * Quem confere o comportamento ao vivo é `npm run e2e`, na tela de apostas, onde
 * o filtro múltiplo abre e fecha de verdade.
 */

/** O gancho medido. Uma constante só, porque a varredura abaixo também o nomeia. */
const ESTE_GANCHO = "src/hooks/useFechaAoSairOuEscapar.ts";

/** O fonte sem comentário: estas travas medem código, e a prosa cita os nomes. */
const semComentario = (texto: string) =>
  texto.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const FONTE = readFileSync(ESTE_GANCHO, "utf8");
const CODIGO = semComentario(FONTE);
const APERTADO = CODIGO.replace(/\s*([(){}:,;])\s*/g, "$1");

/**
 * O código de cada arquivo do site, sem comentário, lido **uma vez** na carga do
 * módulo: todo `.ts`/`.tsx` versionado em `src`, fora os de teste.
 *
 * ## Por que é constante de módulo, e não varredura dentro do `it` (#651)
 *
 * Dentro do `it`, o `git ls-files` e as leituras eram pagos **dentro do relógio
 * da prova**, e o `testTimeout` aqui é o padrão de cinco segundos — o
 * `vitest.config.mts` não o define. O custo não é o disco: é levantar o processo
 * do git, e ele varia com o que mais estiver a correr na máquina. Com os oitenta
 * e cinco processos que `npm run teste` levanta ao mesmo tempo, a mesma
 * varredura que passa sozinha estoura o teto. O arquivo irmão,
 * `useEstadoNaUrl.test.ts`, paga a mesma varredura numa rodada mais longa e era
 * ele quem aparecia vermelho — mas a exposição é a mesma, e a fila também.
 *
 * Avaliada na carga, a varredura acontece fora do relógio de qualquer prova: o
 * tempo de importar não é cobrado por `testTimeout`. É o conserto da #646, e o
 * modelo está em `src/lib/caminhos.test.ts`.
 *
 * O próprio gancho **fica** nesta lista e sai dentro do `it`: construir o mapa
 * já sem ele mudaria de 130 para 131 o número que o piso de lá mede, e o que
 * esta mudança troca é onde o custo é pago, nunca o que a prova mede.
 */
const FONTES_DO_SITE: ReadonlyMap<string, string> = new Map(
  execSync("git ls-files src", { encoding: "utf8" })
    .split("\n")
    .filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f))
    .map((f) => [f, semComentario(readFileSync(f, "utf8"))])
);

/** Quantas vezes a agulha aparece. Fatia em vez de `new RegExp`: ver a prova abaixo. */
const vezesEm = (palheiro: string, agulha: string) => palheiro.split(agulha).length - 1;

describe("useFechaAoSairOuEscapar", () => {
  it("ouve as duas coisas, e remove as duas na limpeza", () => {
    // A outra ponta do contrato que `SeletorIdioma.test.ts` cobra do lado do
    // componente. Ouvinte que entra e não sai acumula a cada abrir e fechar.
    // Contado por fatia, e não com `new RegExp`: a primeira versão desta prova
    // construiu o padrão com crase e escapou o parêntese a mais, e o que foi
    // procurar foi uma barra invertida literal — nunca achada, e a prova
    // reprovou a acusar o gancho em vez de si própria.
    for (const evento of ["mousedown", "keydown"]) {
      expect(
        vezesEm(APERTADO, `addEventListener("${evento}"`),
        `o gancho deixou de ouvir ${evento}`
      ).toBe(1);
      expect(
        vezesEm(APERTADO, `removeEventListener("${evento}"`),
        `a limpeza deixou de remover ${evento}`
      ).toBe(1);
    }
    expect(CODIGO, "parou de reconhecer a tecla Esc").toContain('"Escape"');
  });

  it("é `mousedown` e não `click`, e o porquê está escrito", () => {
    // `click` dispara depois do `mouseup`: um arrasto que começa dentro da caixa
    // e termina fora contaria como clique fora, e a camada fecharia no meio de
    // uma seleção de texto. A escolha é de comportamento, não de gosto, e por
    // isso a prova cobra também que ela esteja explicada — foi a ausência dessa
    // frase em dois arquivos que a #459 veio resolver.
    expect(APERTADO, "trocou mousedown por click").not.toMatch(
      /addEventListener\("click"/
    );
    expect(FONTE, "o porquê de `mousedown` saiu do docblock").toMatch(
      /mousedown[\s\S]{0,400}?arrasto/
    );
  });

  it("o que fazer ao fechar entra por referência, e não na lista de dependências", () => {
    // Com `fechar` nas dependências, quem chamasse com uma função escrita no
    // lugar — `() => setAberto(false)`, que é o que os dois chamadores escrevem —
    // teria os ouvintes a desmontar e remontar a cada render. Era `[aberto]` nos
    // dois componentes antes da extração, e tem de continuar a ser.
    expect(APERTADO, "o efeito passou a depender de `fechar`").not.toMatch(
      /\},\[aberto,caixa,fechar\]\)/
    );
    // São **dois** pontos de chamada, um por ouvinte, e a primeira versão desta
    // prova só perguntava se a agulha aparecia: trocar um dos dois por `fechar()`
    // passava verde, porque o outro ainda a continha. A auditoria apanhou isto.
    expect(
      vezesEm(APERTADO, "ultimoFechar.current()"),
      "um dos dois ouvintes deixou de ler a última função recebida"
    ).toBe(2);
    expect(
      APERTADO,
      "o ouvinte passou a fechar pela função presa no render"
    ).not.toContain("fechar()");
  });

  it("nenhum componente reescreve o par de ouvintes", () => {
    // O defeito que a #459 tirou: dezesseis linhas iguais em dois arquivos, sem
    // nada a ligá-las. Terceiro componente que precise disto chama o gancho.
    const rastreados = [...FONTES_DO_SITE].filter(([f]) => f !== ESTE_GANCHO);
    expect(rastreados.length).toBeGreaterThan(30);

    const reescrevem = rastreados
      .filter(([, fonte]) => /addEventListener\(\s*"mousedown"/.test(fonte))
      .map(([f]) => f);
    expect(
      reescrevem,
      `componente a reescrever o fecho em vez de chamar o gancho:\n- ${reescrevem.join("\n- ")}`
    ).toEqual([]);
  });
});
