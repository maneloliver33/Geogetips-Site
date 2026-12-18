import { expect, test } from "@playwright/test";
import { dadoDoPainel, intervaloDaTela } from "./ajudantes";
import { ROTA } from "./rotas";

/**
 * O intervalo de datas do Painel.
 *
 * Ele substituiu o antigo seletor de dia, e o que precisa ser protegido é a
 * regra que veio junto: **a janela do gráfico some enquanto há intervalo**.
 * São dois controles do mesmo eixo, e deixar os dois na tela ao mesmo tempo
 * permite escolher combinação que se contradiz.
 *
 * A primeira tentativa escondeu a janela com o atributo `hidden` — e não
 * funcionou: `hidden` vale `display: none`, mas a classe `flex` do Tailwind
 * ganha dele na cascata, e os botões continuaram visíveis. É o tipo de defeito
 * que não aparece em tsc nem em lint, e que só um teste de tela pega.
 */

// Os rótulos dos botões, e não as chaves: `?janela=Tudo` continua "Tudo" no
// endereço, e só o lado direito de `grafico.janelas` virou inglês. O topo de
// `src/texto/painel.ts` explica por que os dois não podem andar juntos.
const JANELAS = ["7D", "30D", "90D", "120D", "All"];

function botoesDeJanela(page: import("@playwright/test").Page) {
  return page.getByRole("button", {
    name: new RegExp(`^(${JANELAS.join("|")})$`),
  });
}

test("o intervalo recorta a tela e esconde a janela do gráfico", async ({ page }) => {
  await page.goto(ROTA.painel);

  const kpis = page.getByRole("region", { name: "Period indicators" });
  await expect(kpis).toBeVisible({ timeout: 15_000 });

  // Sem intervalo: a janela está na tela e o KPI fala do acumulado.
  await expect(botoesDeJanela(page).first()).toBeVisible();
  await expect(page.getByText("Cumulative Profit")).toBeVisible();

  // O intervalo sai dos próprios limites da aba carregada, para o teste não
  // depender de que datas a planilha de demonstração tem hoje.
  const de = page.locator("#periodo-de");
  const ate = page.locator("#periodo-ate");
  // O salto decide-se pelo **dado**, e não pela tela (#541): dado sem datas é
  // motivo legítimo para saltar; tela sem datas havendo dado é vermelho.
  test.skip(!(await dadoDoPainel(page)).temDatas, "o dado da aba não trouxe datas");
  const { primeiro: primeiroDia, ultimo: ultimoDia } = await intervaloDaTela(page);

  await de.fill(primeiroDia as string);
  await ate.fill(ultimoDia as string);

  // Com intervalo: a janela sai do DOM e a tela inteira passa a falar do período.
  await expect(botoesDeJanela(page)).toHaveCount(0);
  await expect(page.getByText("Period Profit")).toBeVisible();
  await expect(kpis).toBeVisible();

  // Os dois blocos de recorte acompanham. Eles são o motivo de o intervalo ter
  // substituído o seletor de dia: com um dia só, ficavam de fora e precisavam
  // de uma nota explicando que não seguiam o resto da tela.
  const casas = page.getByRole("region", { name: "Top Bookmakers" });
  await expect(casas).toBeVisible();
  await expect(casas.getByText(/Most used \d{2} \w{3} \d{4}/)).toBeVisible();
  await expect(page.getByText(/^Breakdown \d{2} \w{3} \d{4}/)).toBeVisible();

  // Limpar devolve os dois.
  await page.getByRole("button", { name: "Clear date range" }).click();
  await expect(botoesDeJanela(page).first()).toBeVisible();
  await expect(page.getByText("Cumulative Profit")).toBeVisible();
});

test("um dia só é o intervalo com as duas pontas iguais", async ({ page }) => {
  await page.goto(ROTA.painel);
  await expect(page.getByRole("region", { name: "Period indicators" })).toBeVisible({
    timeout: 15_000,
  });

  const ate = page.locator("#periodo-ate");
  test.skip(!(await dadoDoPainel(page)).temDatas, "o dado da aba não trouxe datas");
  const { ultimo: ultimoDia } = await intervaloDaTela(page);

  // É o que o seletor de dia fazia, e continua possível.
  await page.locator("#periodo-de").fill(ultimoDia as string);
  await ate.fill(ultimoDia as string);

  await expect(page.getByText(/^on \d{2} \w{3} \d{4}$/).first()).toBeVisible();
});
