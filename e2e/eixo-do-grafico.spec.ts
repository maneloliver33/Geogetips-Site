import { expect, type Page, test } from "@playwright/test";
import { verEmDinheiro } from "./ajudantes";
import { ROTA } from "./rotas";

/**
 * O eixo do gráfico escreve na escala em que decide (#235).
 *
 * O topo do eixo escolhia o degrau do "k" comparando `chartData.yMax`, que
 * está na escala de **dinheiro** do leitor, e imprimia o número já convertido
 * para **unidade**. Com 1u = R$ 100.000, o `yMax` de 501.880 escolhia o ramo
 * do milhar e escrevia **"0.0k u"**, porque 5,02 unidades divididas por mil
 * são zero. Medido na tela antes do conserto:
 *
 * ```
 * [...document.querySelectorAll('svg text')].map(e => e.textContent)
 * // ["0.0k u", "0u", "23 Aug", "25 Aug", "27 Aug"]
 * ```
 *
 * E o modo unidade é o **padrão** da tela desde a #193, então o defeito morava
 * no caminho mais comum — só não na unidade padrão, que deixa a curva de
 * demonstração abaixo do limiar. Era por isso que a suíte não pegava.
 *
 * ## Por que a prova é de tela, e não de unidade
 *
 * Porque o que decide o ramo é a escala do leitor, que nasce no contexto do
 * `useUnidade` e não existe fora do navegador. `src/texto/painel.test.ts`
 * prende o construtor de texto do eixo, mas ele recebe a string **já
 * formatada**: a escolha de ramo acontece antes, e nenhuma asserção de lá a
 * enxerga.
 *
 * ## E por que a afirmação é uma igualdade, e não um número
 *
 * Em unidade, o rótulo tem de ser **o mesmo** qualquer que seja o valor de 1u
 * — é disso que o modo unidade serve, e é a propriedade que o defeito quebra.
 * Afirmar a igualdade prende a regra; datilografar "5.02u" prenderia o mock, e
 * um mock novo deixaria a prova vermelha por um motivo que não é o dela.
 */

/** O rótulo do topo do eixo: o primeiro `<text>` do SVG da curva. */
async function topoDoEixo(page: Page): Promise<string> {
  const grafico = page.getByRole("img", { name: /^Bankroll curve/ });
  await expect(grafico).toBeVisible({ timeout: 15_000 });
  const rotulos = await grafico.locator("text").allTextContents();
  const topo = rotulos[0];
  if (!topo) throw new Error("o eixo não desenhou rótulo nenhum");
  return topo;
}

/**
 * Põe 1u na quantia pedida e volta ao modo unidade.
 *
 * Pelo campo, e não pelo `localStorage`: é o caminho de quem usa, e é ele que
 * tem de resultar no estado testado. O campo só existe em dinheiro, então a
 * volta ao modo unidade é parte do caminho.
 */
async function comUnidadeDe(page: Page, quantia: string) {
  await verEmDinheiro(page);
  const campo = page.getByLabel("Value of 1 unit in BRL");
  await expect(campo).toBeVisible({ timeout: 15_000 });
  await campo.fill(quantia);
  await campo.blur();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("geogetips:unidade")))
    .toBe(quantia.replace(/,/g, ""));
  await page.getByRole("button", { name: "Unit", exact: true }).click();
}

test("em unidade, o topo do eixo não muda com o valor de 1u", async ({ page }) => {
  await page.goto(ROTA.painel);

  // Unidade do grupo, modo unidade (o padrão da tela).
  const comPadrao = await topoDoEixo(page);
  expect(comPadrao).toMatch(/u$/);

  // Mil vezes maior. O número em unidade é o mesmo: o que muda é a escala de
  // dinheiro por trás dele, e o eixo em unidade não fala dessa escala.
  await comUnidadeDe(page, "100,000");
  expect(await topoDoEixo(page)).toBe(comPadrao);

  // E uma bem menor, do outro lado do limiar.
  await comUnidadeDe(page, "5");
  expect(await topoDoEixo(page)).toBe(comPadrao);
});

test("o 'k' do eixo só aparece quando o número que ele escreve chega a mil", async ({
  page,
}) => {
  await page.goto(ROTA.painel);

  // A regra, nos dois modos e nas duas pontas da unidade. O "0.0k u" do
  // defeito cai aqui: ele escreve "k" sobre um número que é zero vírgula zero.
  for (const quantia of ["100", "100,000"]) {
    await comUnidadeDe(page, quantia);

    for (const modo of ["unidade", "dinheiro"] as const) {
      if (modo === "dinheiro") await verEmDinheiro(page);

      const topo = await topoDoEixo(page);
      const numero = Number(topo.replace(/[^\d.]/g, ""));
      expect(Number.isNaN(numero), `rótulo sem número: ${topo}`).toBe(false);

      if (/k/.test(topo)) {
        // Com "k", o que está escrito são milhares: abaixo de 1 o degrau está
        // errado, e é exatamente o estado que a #235 registrou.
        expect(numero, `"${topo}" escreve k sobre menos de mil`).toBeGreaterThanOrEqual(1);
      } else {
        // Sem "k", o número tem de caber sem ele.
        expect(numero, `"${topo}" devia estar em k`).toBeLessThan(1000);
      }

      if (modo === "dinheiro") {
        await page.getByRole("button", { name: "Unit", exact: true }).click();
      }
    }
  }
});
