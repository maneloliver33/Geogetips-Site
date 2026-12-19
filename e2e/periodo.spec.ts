import { expect, test } from "@playwright/test";
import { ROTA } from "./rotas";

/**
 * Desde quando o histórico existe, na faixa de números da home (#70).
 *
 * A conta está em lib/periodo.test.ts. Aqui: a frase aparece, e já no HTML que
 * o servidor manda — é ele que o buscador e o preview de link leem.
 */

test("a home diz desde quando o histórico existe e quantos dias teve aposta", async ({
  page,
  request,
}) => {
  // O alfabeto de 26 letras fica, e por um motivo que vale escrever: "bets
  // recorded since" ancora esta asserção ao inglês. Uma tela portuguesa não
  // escreve essa frase, então esta forma nunca a encontra.
  const html = await (await request.get("/")).text();
  expect(html).toMatch(/bets recorded since [A-Z][a-z]+ \d{4}/);

  await page.goto(ROTA.home);
  // O número e o texto moram no mesmo elemento, em nós separados.
  await expect(page.getByText(/bets recorded since [A-Z][a-z]+ \d{4}/)).toBeVisible();
  const dias = page.getByText(/\d+\s*betting days?/);
  await expect(dias).toBeVisible();
  expect(Number((await dias.textContent())?.replace(/\D/g, ""))).toBeGreaterThan(0);
});
