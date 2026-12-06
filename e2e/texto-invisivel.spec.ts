import { expect, type Page, test } from "@playwright/test";
import { escolherMoeda, textosInvisiveis, verEmDinheiro } from "./ajudantes";
import { ROTA } from "./rotas";

/**
 * O texto que o olho não lê segue a escala e a moeda de quem lê (#251).
 *
 * O nome acessível do gráfico da banca escrevia `formatarReais*` sobre um valor
 * já convertido, sem passar pelo contexto. Medido nestas duas telas, com o
 * conserto desfeito e no dado que a suíte renderiza:
 *
 * ```
 * modo unidade (o padrão)
 *   selos visíveis   "+4.61u"   ·   "max drawdown 1.00u"
 *   aria-label       "Period result: +R$461.00. Max drawdown: R$100.00."
 *
 * modo dinheiro, moeda em euro
 *   selos visíveis   "+€461.00"   ·   "max drawdown €100.00"
 *   aria-label       "Period result: +R$461.00. Max drawdown: R$100.00."
 * ```
 *
 * Cem vezes o número da tela no primeiro caso, e em real numa página em
 * unidade; no segundo a magnitude fica certa e a moeda errada — a escolha da
 * #250 não chegava até lá.
 *
 * ## Por que nada pegou
 *
 * Porque **atributo não é texto visível**, e é por texto visível que a suíte
 * varre: `e2e/moeda.spec.ts:72` procura "R$" com `main.innerText`, e
 * `innerText` não enxerga `aria-label`. O "R$" do defeito passou por essa
 * asserção na mesma página e na mesma rodada. Pior: dois testes **localizam** o
 * gráfico por esse mesmo atributo (`getByRole("img", { name: /^Bankroll curve/ })`),
 * e o prefixo que eles casam vem antes dos números.
 *
 * E a camada de texto não alcança: `src/texto/painel.test.ts` prende a frase do
 * `aria`, mas recebe as strings **já formatadas**. Quem errava era o chamador.
 *
 * ## A família, e por que a varredura é por sinal e não por sítio
 *
 * Texto invisível é uma superfície inteira, não um atributo: `aria-label`,
 * `title`, `alt`, `.sr-only`, `<option>` de `<select>` fechado, `<text>` de
 * SVG, região de `aria-live`, metadado, JSON-LD, PNG do OpenGraph, cabeçalho de
 * CSV. Quantos sítios escrevem dinheiro ali se acha com
 * `grep -rn -A6 -E '(aria-label|title|alt)=\{' src --include=*.tsx | grep formatar`,
 * e não se datilografa aqui: contagem escrita à mão envelhece, e a #166 existe
 * por isso.
 *
 * Então o que esta tela prende é a **propriedade**, nos quatro eixos de uma vez:
 * em unidade, nenhum sinal de dinheiro; em dinheiro, o sinal da moeda escolhida
 * e nenhum outro.
 */

/**
 * Os sinais que o `Intl` desenha antes do número nas moedas do seletor.
 *
 * Não é a lista inteira de propósito: em 22 das 30 moedas o "símbolo" é o
 * próprio código (`CHF`, `SEK`), e código é palavra — varrer por ele acusaria
 * texto comum. A varredura cobre os sinais que **não** são palavra, e o estado
 * que ela visita escolhe real e euro, que estão aqui.
 */
const SINAIS = /R\$|\$|€|£|₹|₪|₱|฿|₺/;

/** O nome acessível do gráfico, e o texto visível do bloco em que ele mora. */
async function grafico(page: Page): Promise<{ aria: string; visivel: string }> {
  const svg = page.getByRole("img", { name: /^Bankroll curve/ });
  await expect(svg).toBeVisible({ timeout: 15_000 });

  // Pelo `evaluate`, porque o que se quer é o bloco que CONTÉM o SVG, e um
  // `:has()` casaria também as seções de fora, que trazem a tela inteira.
  return page.evaluate(() => {
    const el = document.querySelector('svg[role="img"][aria-label^="Bankroll curve"]');
    const bloco = el?.closest("section");
    return {
      aria: el?.getAttribute("aria-label") ?? "",
      visivel: bloco instanceof HTMLElement ? bloco.innerText : "",
    };
  });
}

/**
 * Os dois números da frase do eixo falado.
 *
 * Os grupos são gulosos porque o número tem ponto dentro: `(.+?)\.` pararia em
 * "461,000" e a prova passaria a comparar meio número.
 */
const NUMEROS = /Period result: (.*)\. Max drawdown: (.*)\.$/;

/** Todo texto invisível da tela, com a prova de que a varredura mediu. */
async function juntos(page: Page): Promise<string> {
  const v = await textosInvisiveis(page);
  expect(
    v.porDentro,
    `o Playwright achou ${v.porFora} elementos com eixo e a varredura achou ${v.porDentro} — ela parou de alcançar a página`
  ).toBe(v.porFora);
  return v.textos.join(" · ");
}

test("o nome acessível do gráfico escreve os números que os selos escrevem", async ({
  page,
}) => {
  await page.goto(ROTA.painel);

  // A afirmação é de igualdade, e não de forma: os dois números da frase falada
  // têm de aparecer, letra por letra, no texto visível do mesmo bloco. É o que
  // o defeito quebra, e é o que continua valendo quando o mock mudar.
  //
  // Por `poll` porque o selo é animado: no meio da rolagem o número-flow
  // escreve um valor intermediário.
  for (const estado of ["unidade (o padrão)", "dinheiro em euro"] as const) {
    if (estado === "dinheiro em euro") await escolherMoeda(page, "EUR");

    await expect
      .poll(
        async () => {
          const g = await grafico(page);
          const achado = NUMEROS.exec(g.aria);
          if (!achado) return `a frase do gráfico mudou de forma: "${g.aria}"`;
          const faltando = [achado[1], achado[2]].filter((n) => !g.visivel.includes(n));
          return faltando.length === 0
            ? "ok"
            : `em ${estado}, o falado diz ${faltando.join(" e ")} e a tela não`;
        },
        { timeout: 15_000 }
      )
      .toBe("ok");
  }
});

test("em unidade o texto invisível não fala dinheiro, e em dinheiro fala a moeda escolhida", async ({
  page,
}) => {
  await page.goto(ROTA.painel);

  // 1. O padrão da tela. Nenhum dos quatro eixos pode trazer sinal de dinheiro:
  //    a página inteira está em unidade, e quem não a vê recebe o mesmo que
  //    quem a vê.
  //
  //    Sem `poll`, e com a frase do gráfico como prova de que a varredura
  //    chegou ao atributo que importa. Afirmação de AUSÊNCIA dentro de um
  //    `poll` passa no primeiro instante em que a ausência é verdadeira — e no
  //    começo do carregamento ela é verdadeira por vazio: os números ainda não
  //    chegaram. Medido: com o defeito presente, este passo ficava VERDE e só
  //    o passo 3 reprovava.
  await expect(page.locator(".animate-shimmer")).toHaveCount(0, { timeout: 15_000 });
  const emUnidade = await grafico(page);
  const invisiveis = await juntos(page);
  expect(
    invisiveis.includes(emUnidade.aria),
    "a frase do gráfico não entrou na varredura — ela não está medindo o atributo do defeito"
  ).toBe(true);
  expect(invisiveis).not.toMatch(SINAIS);

  // 2. O controle positivo, e ele é de estado em vez de plantado: no modo
  //    dinheiro a varredura TEM de achar "R$". Sem isto, o passo 1 passaria
  //    também no dia em que o coletor deixasse de alcançar atributo nenhum.
  await verEmDinheiro(page);
  await expect.poll(() => juntos(page), { timeout: 15_000 }).toContain("R$");

  // 3. E a moeda escolhida atravessa até lá: o símbolo do euro entra e o do
  //    real sai. Era aqui que o `aria-label` do gráfico ficava para trás com a
  //    magnitude certa e a moeda errada.
  await escolherMoeda(page, "EUR");
  await expect.poll(() => juntos(page), { timeout: 15_000 }).toContain("€");
  expect(await juntos(page)).not.toContain("R$");
});
