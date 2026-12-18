import { expect, type Page, test } from "@playwright/test";
import { dadoDoPainel, intervaloDaTela } from "./ajudantes";
import { ROTA, dentro, fim } from "./rotas";

/**
 * O recorte no endereço, e a leitura que se refaz sozinha.
 *
 * Na varredura, filtrar por Green, ir ao Painel e voltar perdia o filtro; e o
 * Painel aberto por 75 s não fez nenhuma leitura nova. Os dois defeitos só
 * aparecem com tempo e com navegação — nenhum teste de tela estático pega.
 */

async function esperarFeed(page: Page) {
  await expect(page.getByRole("button", { name: /^View details: / }).first()).toBeVisible(
    {
      timeout: 15_000,
    }
  );
}

test("voltar do navegador devolve o filtro que estava na tela", async ({ page }) => {
  await page.goto(ROTA.apostas);
  await esperarFeed(page);

  const green = page.getByRole("button", { name: "Green", exact: true });
  await green.click();
  await expect(page).toHaveURL(/resultado=green/);

  await page.getByRole("link", { name: "Dashboard", exact: true }).first().click();
  await expect(page).toHaveURL(dentro("painel"));
  await page.goBack();

  // O ENDEREÇO primeiro, e não é ordem solta (#530).
  //
  // Esta prova reprovava uma vez em quinze, e o corpo da issue dizia que o
  // endereço mantinha o recorte enquanto o botão lia `false`. O rastro mostrou
  // o contrário: em dez de onze falhas o endereço voltava **sem** o recorte, e
  // o botão só repetia o que havia para ler.
  //
  // O defeito era plantado na IDA, e não na volta: o gancho da tela que chega
  // escrevia `${pathname}${consulta}` com o `pathname` da tela que sai, porque
  // o React corre os efeitos do filho antes de o Next empurrar o endereço
  // novo. Como `replaceState` troca a entrada ATUAL, isso gravava por cima da
  // entrada das apostas — às vezes com a janela do Painel colada,
  // `/en/bets?janela=30D`, que foi o dedo digital que o denunciou.
  //
  // Cobrar o endereço antes do botão faz a falha dizer o que se partiu. Cobrar
  // só o botão deixava a mensagem a apontar para o gancho, que estava certo.
  await expect(page).toHaveURL(/resultado=green/);

  await esperarFeed(page);
  await expect(page.getByRole("button", { name: "Green", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
});

test("o link com recorte abre o mesmo recorte", async ({ page }) => {
  await page.goto(`${ROTA.apostas}?resultado=red&vista=tabela&q=milao`);

  await expect(page.getByRole("button", { name: "Red", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
    { timeout: 15_000 }
  );
  await expect(page.getByRole("button", { name: "View as table" })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await expect(page.getByLabel("Search bets")).toHaveValue("milao");
});

test("endereço com valor inválido abre no padrão, sem quebrar", async ({ page }) => {
  await page.goto(`${ROTA.apostas}?resultado=xyz&de=2026-02-31&odd=muito&aba=Xyz`);
  await esperarFeed(page);

  await expect(
    page.getByRole("button", { name: "All", exact: true }).first()
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#periodo-de")).toHaveValue("");
  // E o endereço é reescrito sem o lixo.
  await expect(page).not.toHaveURL(/xyz|muito|2026-02-31/);
});

test("o Painel guarda o intervalo no endereço", async ({ page }) => {
  await page.goto(ROTA.painel);
  const de = page.locator("#periodo-de");
  await expect(page.getByRole("region", { name: "Period indicators" })).toBeVisible({
    timeout: 15_000,
  });
  test.skip(!(await dadoDoPainel(page)).temDatas, "o dado da aba não trouxe datas");
  const { ultimo } = await intervaloDaTela(page);

  await de.fill(ultimo as string);
  await expect(page).toHaveURL(new RegExp(`de=${ultimo}`));

  await page.reload();
  await expect(page.locator("#periodo-de")).toHaveValue(ultimo as string, {
    timeout: 15_000,
  });
});

test("a linha do Histórico abre o Painel daquele mês", async ({ page }) => {
  await page.goto(ROTA.historico);
  const mes = page.locator("tbody th a").first();
  await expect(mes).toBeVisible({ timeout: 15_000 });

  await mes.click();
  await expect(page).toHaveURL(dentro("painel"));
  await expect(page.getByRole("region", { name: "Period indicators" })).toBeVisible({
    timeout: 15_000,
  });
});

test("o Painel relê a planilha sozinho a cada minuto, só com a aba à vista", async ({
  page,
}) => {
  await page.clock.install();
  let leituras = 0;
  page.on("request", (r) => {
    if (r.url().includes("/api/bets")) leituras++;
  });

  await page.goto(ROTA.painel);
  await expect(page.getByRole("region", { name: "Period indicators" })).toBeVisible({
    timeout: 15_000,
  });
  const inicial = leituras;

  // Um minuto com a aba à vista: uma leitura nova.
  await page.clock.runFor(61_000);
  await expect.poll(() => leituras).toBe(inicial + 1);

  // Aba em segundo plano: o minuto passa e ninguém lê nada.
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", {
      value: "hidden",
      configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.clock.runFor(61_000);
  expect(leituras).toBe(inicial + 1);

  // De volta à vista, com o minuto vencido: lê na hora.
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", {
      value: "visible",
      configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect.poll(() => leituras).toBe(inicial + 2);
});

test("abrir o Painel não suja o endereço com a janela que a aba escolheu sozinha", async ({
  page,
}) => {
  // Num mês curto a janela de 30 dias não existe, e a tela cai em "Tudo" por
  // conta própria. Isso não é escolha da pessoa: o endereço tem de ficar limpo.
  await page.goto(ROTA.painel);
  await expect(page.getByRole("region", { name: "Period indicators" })).toBeVisible({
    timeout: 15_000,
  });
  await page.waitForTimeout(800);
  await expect(page).toHaveURL(fim("painel"));
});
