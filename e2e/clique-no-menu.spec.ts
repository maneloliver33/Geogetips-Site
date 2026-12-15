import { expect, type Page, test } from "@playwright/test";
import { telaHidratada } from "./ajudantes";
import { ROTA, dentro, fim } from "./rotas";

/**
 * Resposta ao clique no menu com a rede lenta.
 *
 * Em Slow 3G, clicando antes de o Next terminar de buscar a tela, a página
 * antiga ficava ~2 s parada sem sinal nenhum (#17). Aqui a busca do Painel é
 * segurada de propósito — o prefetch e a navegação — para o clique cair
 * exatamente nesse vão.
 */

async function segurarOPainel(page: Page): Promise<() => void> {
  let soltar = () => {};
  const solto = new Promise<void>((resolver) => {
    soltar = resolver;
  });
  await page.route(dentro("painel", "\\?_rsc="), async (rota) => {
    await solto;
    await rota.continue();
  });
  return soltar;
}

/**
 * O clique no menu sob a corrida criada de propósito (#505).
 *
 * O botão "Open menu" vem no HTML do servidor — medido por `curl` contra o build
 * da suíte, que traz `aria-label="Open menu"` e **não** traz `id="menu-mobile"`.
 * Então vê-lo não prova nada: antes da hidratação o clique não encontra
 * manipulador e perde-se. E perde-se mesmo, não é atraso — sonda da #495 mostrou
 * que o elemento continuava a não existir dois segundos depois de a tela
 * hidratar. O React não repete o evento guardado.
 *
 * A janela é criada, e não esperada: `waitUntil: "commit"` devolve o `goto`
 * antes dos recursos, e o atraso nos chunks segura o React por um segundo e
 * meio. A contagem dos pedidos atrasados é obrigatória — sem ela, um nome de
 * chunk diferente numa atualização do Next deixaria esta prova verde sem ter
 * atrasado nada.
 *
 * Auditada tirando a guarda: reprova, conferida pelo código de saída (o
 * Playwright imprime as falhas antes da contagem de passes).
 */
test("abre o menu com a hidratação atrasada de propósito (#505)", async ({ page }) => {
  let atrasados = 0;
  await page.route("**/_next/static/chunks/**/*.js", async (rota) => {
    atrasados++;
    await new Promise((r) => setTimeout(r, 1500));
    await rota.continue();
  });

  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(ROTA.home, { waitUntil: "commit" });
  await telaHidratada(page);
  await page.getByRole("button", { name: "Open menu" }).click();

  expect(atrasados, "o padrão de chunk não pegou nenhum pedido").toBeGreaterThan(0);

  await expect(page.locator("#menu-mobile")).toBeVisible();
});

test("o link do menu acende no clique e apaga quando a tela chega", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const soltar = await segurarOPainel(page);
  await page.goto(ROTA.home);

  const link = page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Dashboard", exact: true });
  const ponto = link.locator('[data-indicador="navegacao"]');
  await expect(ponto).toHaveCSS("opacity", "0");

  await link.click();
  await expect(ponto).toHaveCSS("opacity", "1");
  // Ainda na tela antiga: o ponto é o único sinal de que o clique pegou.
  await expect(page).toHaveURL(fim("home"));

  soltar();
  await expect(page).toHaveURL(fim("painel"));
  await expect(ponto).toHaveCSS("opacity", "0");
});

test("no celular, a linha do menu mostra o mesmo ponto", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const soltar = await segurarOPainel(page);
  await page.goto(ROTA.home);

  // O botão vem no HTML do servidor, mas `#menu-mobile` só nasce com o estado do
  // React: clicar antes de a tela hidratar perde o clique para sempre (#505).
  await telaHidratada(page);
  await page.getByRole("button", { name: "Open menu" }).click();
  const link = page
    .getByRole("navigation", { name: "Menu" })
    .getByRole("link", { name: "Dashboard", exact: true });
  await link.click();
  await expect(link.locator('[data-indicador="navegacao"]')).toHaveCSS("opacity", "1");

  soltar();
  await expect(page).toHaveURL(fim("painel"));
});
