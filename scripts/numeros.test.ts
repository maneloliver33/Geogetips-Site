import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  arquivosDaSuite,
  CAMINHO,
  conferirNumeros,
  contagensNaSuite,
  razoesNoTexto,
  totalNoTexto,
} from "./numeros.mjs";

/** O que `conferirNumeros` devolve, para o TypeScript saber ler o `.mjs`. */
type Leitura = {
  faixa: { inicio: number; fim: number; entradas: number } | null;
  comentarios: number;
  achados: { linha: number; numero: string; trecho: string }[];
};
const ler = (texto: string): Leitura => conferirNumeros(texto) as Leitura;

/** O que `contagensNaSuite` devolve, pelo mesmo motivo. */
type LeituraDaSuite = {
  arquivos: number;
  comentarios: number;
  achados: { caminho: string; linha: number; trecho: string }[];
};
const lerSuite = (
  total: number,
  arquivos?: { caminho: string; fonte: string }[]
): LeituraDaSuite => contagensNaSuite(total, arquivos) as LeituraDaSuite;

/** A faixa, já cobrada: toda prova daqui precisa dela para medir. */
function faixaDe(texto: string) {
  const { faixa } = ler(texto);
  if (!faixa) throw new Error("não achei o literal de array do registro");
  return faixa;
}

/**
 * A cerca da trava de números do registro (#615).
 *
 * A trava em si é uma lista de exclusões, e exclusão é onde este tipo de
 * guarda apodrece: basta uma deixar de ser necessária, ou alargar-se de mais,
 * para a varredura sair verde sem medir. Por isso há três coisas aqui, e não
 * uma:
 *
 * 1. a trava APANHA contraste escrito à mão, em seis grafias diferentes — se
 *    não apanhar, não serve de nada;
 * 2. cada exclusão é EXERCIDA pelo arquivo de hoje — exclusão que já não casa
 *    com nada é exclusão a mais, e a mais é buraco;
 * 3. a varredura ALCANÇA o registro — faixa achada e comentários lidos.
 *
 * A terceira é a que a `auditoria-que-nao-plantou` cobra: rodada que não
 * chegou ao alvo reprova por outro motivo e parece que apanhou.
 */
const fonte = readFileSync(CAMINHO, "utf8");

describe("a trava de razão escrita à mão no registro", () => {
  /*
   * Oito grafias, e cada uma fechou um buraco de um desenho descartado.
   * A de "=" passava pela exclusão de conta quando ela pedia operador de um
   * lado só; a de três números passava pela régua que contava decimais na
   * frase.
   *
   * As duas de traço entraram DEPOIS, e por terem faltado: plantei a exclusão
   * de conta trocada de `&&` para `||` — que é o erro que se comete a corrigir
   * um falso positivo — e as outras seis provas ficaram VERDES. Nenhuma delas
   * tinha operador de um lado só, que é justamente a diferença entre as duas
   * versões. Cerca que não exerce a diferença não defende nada.
   */
  const PLANTIOS = [
    ["bare", "// Escurecido, 4,7."],
    ["com :1", "// O verde da marca mede 4,52:1 sobre este fundo."],
    ["em parêntese", "// cor da marca (9,8)"],
    ["em bloco", "/* Contraste 4,7. */"],
    ["com sinal de igual", "// Escurecido = 4,7."],
    [
      "três numa frase",
      "// O laranja dá 3,9 contra branco, 4,8 contra este e 5,1 contra o preto.",
    ],
    ["com traço de um lado", "// Fundo escurecido - 4,7 no nome da casa."],
    ["com traço do outro", "// Contraste 4,7 - medido na arte inteira."],
  ] as const;

  it.each(PLANTIOS)("apanha razão escrita à mão (%s)", (_grafia, texto) => {
    expect(razoesNoTexto(texto).length).toBeGreaterThan(0);
  });

  /*
   * As exclusões, exercidas contra o ARQUIVO REAL e não contra exemplo
   * inventado: a prova é que tirar a exclusão faria a trava reprovar hoje.
   */
  const EXCLUSOES = [
    ["unidade", /\b(?:[1-9]|1\d|2[01]),\d+\s*(?:%|KB|MB|GB|px|pt|×|°|mm|cm)/],
    ["operando de conta", /[−+×÷*/-]\s*(?:[1-9]|1\d|2[01]),\d+\s*[−+=×÷*/-]/],
  ] as const;

  it.each(EXCLUSOES)(
    "a exclusão de %s ainda é exercida pelo registro de hoje",
    (nome, forma) => {
      const faixa = faixaDe(fonte);
      const dentro = fonte.slice(faixa.inicio, faixa.fim);
      expect(
        forma.test(dentro),
        `nenhum comentário do registro exerce a exclusão de ${nome}. ` +
          "Exclusão que já não casa com nada é buraco por onde passa razão " +
          "escrita à mão: tire-a de scripts/numeros.mjs."
      ).toBe(true);
    }
  );

  it("a varredura alcança o registro, e não lista vazia", () => {
    const { faixa, comentarios, achados } = ler(fonte);
    expect(faixa, "não achei o literal de array do registro").not.toBeNull();
    expect(faixa?.entradas).toBeGreaterThan(100);
    expect(
      comentarios,
      "faixa achada mas nenhum comentário dentro: a leitura quebrou"
    ).toBeGreaterThan(300);
    expect(achados).toEqual([]);
  });

  it("a trava reprova se uma razão entrar numa entrada do registro", () => {
    const faixa = faixaDe(fonte);
    // Planta DENTRO da faixa, no comentário da primeira entrada que existir
    const alvo = fonte.indexOf("// cor da marca", faixa.inicio);
    expect(
      alvo,
      "o registro já não tem o comentário que esta prova planta"
    ).toBeGreaterThan(-1);
    const sujo =
      fonte.slice(0, alvo) +
      "// cor da marca, 4,7 de contraste" +
      fonte.slice(alvo + "// cor da marca".length);
    const depois = ler(sujo);
    expect(depois.achados.map((a) => a.numero)).toContain("4,7");
  });
});

/**
 * A cerca da trava do TAMANHO do registro na suíte de tela (#660).
 *
 * Mesma forma da de cima, e pelo mesmo motivo: a trava é uma régua mais três
 * exclusões, e exclusão é onde este tipo de guarda apodrece.
 *
 * O que se cobra aqui, além de apanhar e dispensar:
 *
 * 1. a varredura ALCANÇA a suíte — arquivos achados e comentários lidos;
 * 2. ela lê o comentário que está na MESMA LINHA do código, que é trivia de
 *    outra família e faltava quando a varredura olhava só a leading;
 * 3. ela não se cega com expressão regular na fonte. Esta é a prova que
 *    justifica o analisador: com o scanner cru, mais de metade dos comentários
 *    da suíte ficava de fora, e ficava de fora em silêncio.
 */
describe("a trava do tamanho do registro na suíte de tela", () => {
  const TOTAL = faixaDe(fonte).entradas;

  const APANHA = [
    ["em prosa", "/** Mede todas as 134 do registro. */"],
    ["no fim da frase", "// hoje o registro tem 134."],
    ["entre parênteses", "// medido no registro inteiro (134)"],
    ["em linha só dele", "// 134"],
    ["depois de traço", "// as casas do registro — 134 — todas com logo"],
  ] as const;

  it.each(APANHA)("apanha o total escrito à mão (%s)", (_grafia, texto) => {
    expect(
      totalNoTexto(texto.replace("134", String(TOTAL)), TOTAL).length
    ).toBeGreaterThan(0);
  });

  const DISPENSA = [
    ["número de issue", "// o conserto está na #134"],
    ["com unidade", "// o cartão dá 134px de largura"],
    ["parte de um decimal", "// o arquivo pesa 1.134 bytes"],
    ["dentro de inteiro maior", "// a tela mede 2134"],
  ] as const;

  it.each(DISPENSA)("dispensa o que não é contagem (%s)", (_grafia, texto) => {
    expect(totalNoTexto(texto.replace("134", String(TOTAL)), TOTAL)).toEqual([]);
  });

  it("a varredura alcança a suíte, e não lista vazia", () => {
    const { arquivos, comentarios, achados } = lerSuite(TOTAL);
    expect(
      arquivos,
      "o `git ls-files` da suíte não devolveu arquivo nenhum"
    ).toBeGreaterThan(20);
    expect(
      comentarios,
      "arquivos lidos mas nenhum comentário dentro: a leitura quebrou"
    ).toBeGreaterThan(500);
    expect(achados).toEqual([]);
  });

  it("apanha o total plantado num arquivo de verdade da suíte", () => {
    const alvo = arquivosDaSuite().find(
      (a: { caminho: string }) => a.caminho === "e2e/tema.spec.ts"
    ) as { caminho: string; fonte: string } | undefined;
    expect(alvo, "e2e/tema.spec.ts saiu do lugar").toBeTruthy();
    const marco = "todas as do registro";
    expect(alvo?.fonte.includes(marco), `a frase "${marco}" mudou`).toBe(true);
    const sujo = (alvo as { fonte: string }).fonte.replace(
      marco,
      `todas as ${TOTAL} do registro`
    );
    const { achados } = lerSuite(TOTAL, [{ caminho: "e2e/tema.spec.ts", fonte: sujo }]);
    expect(achados.map((a) => a.caminho)).toEqual(["e2e/tema.spec.ts"]);
  });

  it("lê o comentário que está na mesma linha do código", () => {
    const fonteFalsa = `const largura = 1; // o registro tem ${TOTAL}\n`;
    const { comentarios, achados } = lerSuite(TOTAL, [
      { caminho: "e2e/falso.spec.ts", fonte: fonteFalsa },
    ]);
    expect(comentarios).toBe(1);
    expect(achados.length).toBe(1);
  });

  it("não se cega com expressão regular na fonte", () => {
    const fonteFalsa =
      'test("mede", async ({ page }) => {\n' +
      '  await page.getByRole("button", { name: /Ver detalhes/ }).click();\n' +
      "});\n" +
      `// hoje o registro tem ${TOTAL}\n`;
    const { comentarios, achados } = lerSuite(TOTAL, [
      { caminho: "e2e/falso.spec.ts", fonte: fonteFalsa },
    ]);
    expect(comentarios, "a expressão regular engoliu o comentário").toBe(1);
    expect(achados.length).toBe(1);
  });
});
