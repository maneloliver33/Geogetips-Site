import { expect, test } from "@playwright/test";
import { dataDoRotulo } from "./ajudantes";
import { dentro, ROTA } from "./rotas";

/**
 * O bloco de risco do Painel (#68).
 *
 * As contas estão em lib/risco.test.ts. Aqui: o bloco aparece, a maior queda
 * dele é a mesma do rótulo do gráfico quando os dois olham o mesmo trecho, e a
 * data do pior dia leva ao feed daquele dia. O contraste do bloco já é medido
 * pela auditoria do Painel em tema.spec.ts, nos dois temas.
 */

const centavos = (texto: string) => Number(texto.replace(/\D/g, ""));

test("a maior queda do bloco é a mesma do gráfico quando a janela cobre a aba", async ({
  page,
}) => {
  await page.goto(`${ROTA.painel}?janela=Tudo`);
  const bloco = page.getByRole("region", { name: "Risk" });
  await expect(bloco.getByText("Max drawdown")).toBeVisible({ timeout: 15_000 });

  const valorDoBloco = bloco
    .locator("div")
    .filter({ has: page.locator("dt", { hasText: "Max drawdown" }) })
    .locator("dd span")
    .first();

  const rotuloDoGrafico = page.getByTitle(/Max drawdown from a peak/);
  if ((await rotuloDoGrafico.count()) === 0) {
    // Curva que só subiu: nenhum dos dois tem queda para mostrar.
    await expect(valorDoBloco).toHaveText("None");
    return;
  }
  const doGrafico = centavos((await rotuloDoGrafico.textContent()) ?? "");
  expect(doGrafico).toBeGreaterThan(0);
  expect(centavos((await valorDoBloco.textContent()) ?? "")).toBe(doGrafico);
});

test("a data do pior dia abre o feed daquele dia", async ({ page }) => {
  await page.goto(ROTA.painel);
  const bloco = page.getByRole("region", { name: "Risk" });
  const pior = bloco
    .locator("div")
    .filter({ has: page.locator("dt", { hasText: "Worst day" }) })
    .getByRole("link");
  await expect(pior).toBeVisible({ timeout: 15_000 });
  // O link escreve "24 Aug 2026", e o endereço continua em ISO: são as duas
  // pontas da mesma data, e `dataDoRotulo` devolve as duas. Era
  // `data.split("/")`, que com o mês por nome devolvia uma peça só e montava
  // um endereço com `undefined` dentro (#224).
  const { texto: data, iso } = dataDoRotulo((await pior.textContent()) ?? "");

  await pior.click();
  await expect(page).toHaveURL(dentro("apostas", `\\?.*de=${iso}&ate=${iso}`));
  await expect(page.getByText(`(on ${data})`)).toBeVisible();
});
