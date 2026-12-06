import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * A regra de cor do painel-ponte (#255).
 *
 * O painel decidia a cor do valor com `v >= 0 ? "verde" : "vermelho"`, escrito
 * à mão em dois lugares — e por isso **o zero saía verde**, que é o defeito que
 * o site corrigiu na #93 e tranca desde então. O docblock de `corDoValor`
 * condena a expressão pelo nome.
 *
 * Dois estados alcançáveis, não hipotéticos: recorte só com apostas pendentes
 * (`totalLucro` zerado, e os filtros da #205 chegam lá) e aposta anulada no
 * feed, que é rotina. Nos dois o painel escrevia `0.00u` em verde onde o site
 * escreve o mesmo número em neutro.
 *
 * ## Por que o teste está aqui, e não perto do painel
 *
 * Porque **nenhum** teste chegava ao painel, e foi por isso que o defeito
 * viveu: o `vitest.config.mts` inclui só `src/**` e o Playwright aponta para o
 * app Next. A única guarda sobre `apps-script/` era a de sintaxe de scriptlet.
 * Este arquivo mora onde o runner olha e lê o painel do disco — o mesmo que
 * `src/lib/csv.test.ts` e `src/texto/forma.test.ts` já fazem com o código que
 * vigiam.
 *
 * ## As duas pontas
 *
 * A regra tem de **chegar** ao navegador do painel (o bundle gerado a exporta)
 * e tem de **ser usada** (o cliente escrito à mão não pode ter uma segunda
 * definição de cor). As duas são cobradas abaixo, e a primeira executando o
 * bundle de verdade em vez de procurar o nome dentro dele: nome encontrado não
 * prova função chamável.
 */

const CLIENTE = readFileSync("apps-script/cliente.html", "utf8");
const ESTILO = readFileSync("apps-script/estilo.html", "utf8");

/**
 * O cliente sem os comentários, que é sobre o que a varredura afirma.
 *
 * Medido, sem isto: a varredura por `>= 0 ?` reprovava no próprio docblock de
 * `sinal`, que cita a expressão velha para dizer por que ela saiu, e a
 * contagem de `"verde"` dava dois pelo mesmo motivo. Uma cerca que não
 * distingue a regra da explicação sobre a regra obriga quem documenta a
 * escolher entre a cerca e o comentário — e nesse par é o comentário que
 * costuma ceder.
 */
const CLIENTE_SEM_COMENTARIO = CLIENTE.replace(/\/\*[\s\S]*?\*\//g, " ").replace(
  /^\s*\/\/.*$/gm,
  " "
);

/**
 * O bundle gerado, executado.
 *
 * `contas-cliente.html` é o mesmo `Contas.gs` embrulhado em `<script>` para o
 * `HtmlService` poder incluí-lo. Aqui as etiquetas saem e o IIFE roda: o que
 * se afirma depois é o que o navegador do painel teria em mãos.
 *
 * O `new Function` é deliberado e o conteúdo não é de fora: é o arquivo que
 * `npm run gerar:contas` escreveu a partir de `src/lib`, versionado neste
 * repositório, lido por um teste. Executá-lo é o ponto: procurar o nome
 * `ehZero` dentro do texto acharia também o `ehZero` que `arredondarPara` cita
 * num comentário, e não provaria que o painel consegue chamá-lo.
 */
function contasDoPainel(): Record<string, (...args: never[]) => unknown> {
  const js = readFileSync("apps-script/contas-cliente.html", "utf8")
    .replace(/^[\s\S]*?<script>/, "")
    .replace(/<\/script>[\s\S]*$/, "");

  return new Function(`${js}\nreturn Contas;`)();
}

describe("a regra de zero chega ao painel-ponte", () => {
  const Contas = contasDoPainel();

  it("exporta `ehZero`, e ela é chamável", () => {
    expect(typeof Contas.ehZero).toBe("function");
  });

  it("decide o zero com meio centavo, como o site", () => {
    const ehZero = Contas.ehZero as (v: number, casas?: number) => boolean;

    expect(ehZero(0)).toBe(true);
    expect(ehZero(0.004)).toBe(true);
    expect(ehZero(-0.004)).toBe(true);
    expect(ehZero(0.005)).toBe(false);
    expect(ehZero(-0.005)).toBe(false);
  });

  it("casa com a escala em que o painel ESCREVE o número", () => {
    const ehZero = Contas.ehZero as (v: number) => boolean;
    const emUnidades = Contas.reaisParaUnidades as (v: number) => number;
    const unidades = Contas.formatarUnidades as (v: number) => string;

    // O painel escreve unidade, sempre: `unidades(emUnidades(reais))`. Então é
    // em unidade que a cor se decide — a lição da #259 e da #263, que o site
    // pagou para aprender. Um lucro de R$ 0,40 vira 0,00u na tela: pintá-lo de
    // verde porque 0,40 é maior que zero é mentir sobre o número impresso.
    //
    // A vírgula não é engano: o painel é português e o bundle dele fixa pt-BR
    // (#224), enquanto o site escreve `0.00u`. É a única divergência de
    // propósito entre os dois, e o gerador tem guarda de contagem para ela.
    expect(unidades(emUnidades(0.4))).toBe("0,00u");
    expect(ehZero(emUnidades(0.4))).toBe(true);
    expect(ehZero(0.4)).toBe(false);

    // E o que a tela escreve com sinal continua colorido.
    expect(unidades(emUnidades(461))).toBe("+4,61u");
    expect(ehZero(emUnidades(461))).toBe(false);
  });
});

describe("o painel não tem uma segunda definição de cor", () => {
  it("não compara com zero à mão para escolher a cor", () => {
    // A varredura que impede a comparação de voltar por uma porta nova — a
    // mesma ideia de `src/texto/forma.test.ts` com o "R$" datilografado.
    expect(CLIENTE_SEM_COMENTARIO).not.toMatch(/>=\s*0\s*\?/);
    expect(CLIENTE_SEM_COMENTARIO).not.toMatch(/<\s*0\s*\?\s*["']vermelho/);
  });

  it("escreve o nome de cada cor em um lugar só", () => {
    for (const cor of ["verde", "vermelho", "neutro"]) {
      const quantas = CLIENTE_SEM_COMENTARIO.match(new RegExp(`"${cor}"`, "g")) ?? [];
      expect(
        quantas,
        `"${cor}" aparece ${quantas.length} vezes no cliente.html`
      ).toHaveLength(1);
    }
  });

  it("decide a cor consultando `ehZero` do bundle", () => {
    const sinal =
      /function sinal\([\s\S]*?\n {4}\}/.exec(CLIENTE_SEM_COMENTARIO)?.[0] ?? "";

    expect(sinal, "não achei a função `sinal` no cliente.html").not.toBe("");
    expect(sinal).toContain("Contas.ehZero");
    expect(sinal).toContain('"neutro"');
  });
});

describe("as três cores existem no estilo do painel", () => {
  it("tem classe para cada cor que o cliente escreve", () => {
    for (const cor of ["verde", "vermelho", "neutro"]) {
      expect(ESTILO, `falta a classe .${cor} no estilo.html`).toMatch(
        new RegExp(`\\.${cor}\\s*\\{`)
      );
    }
  });

  it("pinta o neutro com a cor do texto, como `corDoValor` faz no site", () => {
    // `corDoValor` devolve `text-[var(--text)]` para o zero. O painel não tem
    // Tailwind, mas tem o mesmo token.
    expect(ESTILO).toMatch(/\.neutro\s*\{\s*color:\s*var\(--text\);?\s*\}/);
  });
});
