import { expect, type Page, test } from "@playwright/test";
import { dataDoRotulo } from "./ajudantes";
import { dentro, ROTA } from "./rotas";

/**
 * O calendário de lucro por dia do Painel (#67).
 *
 * A grade e as somas estão em lib/calendario.test.ts. Aqui: os dias fecham com
 * o total do mês, o clique num dia abre o feed com as apostas dele, e o
 * intervalo do Painel apaga os dias de fora. O contraste das células entra na
 * auditoria do Painel em tema.spec.ts, nos dois temas.
 */

const calendario = (page: Page) => page.getByRole("region", { name: "Profit by day" });

/**
 * "+12.34u" → 12.34, com sinal.
 *
 * A tela fala em unidade desde a #186. A prova continua sendo a mesma — os
 * dias fecham com o total do mês —, só na linguagem em que a tela escreve.
 *
 * O separador virou o do `en-US` na #224: milhar com vírgula, decimal com
 * ponto. Daí o `[\d,]+\.\d{2}` e o `replace` de uma linha só — antes era o
 * contrário, e tirar o ponto antes de trocar a vírgula era a ordem que fazia
 * "12.345,67" chegar inteiro.
 */
function valor(texto: string): number {
  const m = texto.match(/([+-])?([\d,]+\.\d{2})u/);
  if (!m) throw new Error(`sem valor em "${texto}"`);
  const n = Number(m[2].replace(/,/g, ""));
  return m[1] === "-" ? -n : n;
}

test("os dias somam o total do mês", async ({ page }) => {
  await page.goto(ROTA.painel);
  const dias = calendario(page).getByRole("link");
  await expect(dias.first()).toBeVisible({ timeout: 15_000 });

  const rotulos = await dias.evaluateAll((els) =>
    els.map((e) => e.getAttribute("aria-label") ?? "")
  );
  const soma = rotulos.reduce((acc, r) => acc + valor(r), 0);
  const total = await calendario(page)
    .getByText(/^Total for /)
    .textContent();
  /*
   * A soma fecha com o total dentro do arredondamento da própria tela.
   *
   * Não é folga arbitrária: cada dia é escrito com duas casas em UNIDADE, e
   * com 1u = R$ 100 isso significa arredondar de meio em meio real. Cada dia
   * carrega até 0,005u de erro, e somá-los acumula. Em reais o mesmo teste
   * fechava na casa do centavo porque duas casas ali são cem vezes mais finas.
   *
   * O que continua sendo provado é o que importa: nenhum dia sumiu, nenhum
   * entrou duas vezes, e o total não foi calculado por outro caminho.
   */
  const folga = 0.005 * rotulos.length;
  expect(Math.abs(soma - valor(total ?? ""))).toBeLessThanOrEqual(folga);
});

test("tocar num dia abre o feed com as apostas dele", async ({ page }) => {
  await page.goto(ROTA.painel);
  const dia = calendario(page).getByRole("link").first();
  await expect(dia).toBeVisible({ timeout: 15_000 });
  const rotulo = (await dia.getAttribute("aria-label")) ?? "";
  const { texto: data, iso } = dataDoRotulo(rotulo);
  const apostas = Number(rotulo.match(/from (\d+) bets?/)?.[1]);

  await dia.click();
  await expect(page).toHaveURL(dentro("apostas", `\\?.*de=${iso}&ate=${iso}`));
  await expect(page.getByText(`(on ${data})`)).toBeVisible();
  await expect(
    page.getByRole("button", { name: new RegExp(`${data}.*\\(${apostas} bets?\\)`) })
  ).toBeVisible();
});

test("com intervalo no Painel, os dias de fora ficam sem cor", async ({ page }) => {
  await page.goto(ROTA.painel);
  const primeiro = calendario(page).getByRole("link").first();
  await expect(primeiro).toBeVisible({ timeout: 15_000 });
  const { iso } = dataDoRotulo((await primeiro.getAttribute("aria-label")) ?? "");

  await page.goto(`${ROTA.painel}?de=${iso}&ate=${iso}`);
  await expect(calendario(page).locator(`td[data-dia="${iso}"]`)).not.toHaveAttribute(
    "data-fora",
    /.*/
  );
  await expect(calendario(page).locator("td[data-fora]").first()).toBeVisible();
  await expect(calendario(page)).toContainText(
    "outside the chosen period appear without colour"
  );
});
