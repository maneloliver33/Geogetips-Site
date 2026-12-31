import { expect, test } from "@playwright/test";
import { dataComoATelaEscreve, telaHidratada, verEmDinheiro } from "./ajudantes";
import { ROTA, dentro, fim } from "./rotas";

/**
 * Menu, links para a própria página, casas para o leitor de tela e o resto do
 * lote de interface da varredura de 22/09 (#88).
 */

test("o menu do celular fecha ao tocar na página em que se está", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(ROTA.painel);
  // O botão vem no HTML do servidor, mas `#menu-mobile` só nasce com o estado do
  // React: clicar antes de a tela hidratar perde o clique para sempre (#505).
  await telaHidratada(page);
  await page.getByRole("button", { name: "Open menu" }).click();
  const menu = page.locator("#menu-mobile");
  await expect(menu).toBeVisible();
  await menu.getByRole("link", { name: "Dashboard" }).click();
  await expect(menu).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible();
});

test("com o menu aberto, alargar a tela fecha o menu e devolve a rolagem", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(ROTA.apostas);
  // O botão vem no HTML do servidor, mas `#menu-mobile` só nasce com o estado do
  // React: clicar antes de a tela hidratar perde o clique para sempre (#505).
  await telaHidratada(page);
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.locator("#menu-mobile")).toBeVisible();
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("hidden");

  await page.setViewportSize({ width: 1024, height: 800 });
  await expect(page.locator("#menu-mobile")).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe("");
});

for (const onde of ["menu", "rodapé"] as const) {
  test(`o link da própria página no ${onde} recomeça a tela sem filtro`, async ({
    page,
  }) => {
    await page.goto(`${ROTA.apostas}?resultado=green`);
    const green = page.getByRole("button", { name: "Green", exact: true });
    await expect(green).toHaveAttribute("aria-pressed", "true", { timeout: 15_000 });

    const lugar =
      onde === "menu"
        ? page.getByRole("navigation", { name: "Main navigation" })
        : page.getByRole("navigation", { name: "Footer" });
    await lugar.getByRole("link", { name: "Bets" }).click();

    // Endereço e tela concordam: antes, o endereço ficava limpo e o filtro, ligado.
    await expect(page).toHaveURL(fim("apostas"));
    await expect(
      page
        .getByRole("group", { name: "Filter by result" })
        .getByRole("button", { name: "All", exact: true })
    ).toHaveAttribute("aria-pressed", "true", { timeout: 15_000 });
    await expect(green).toHaveAttribute("aria-pressed", "false");
  });
}

test("a casa com logo tem nome para o leitor de tela", async ({ page }) => {
  await page.goto(ROTA.apostas);
  // Barcelona x Real Madrid é na Bet365, que tem logo.
  await page
    .getByRole("button", { name: /View details: Barcelona x Real Madrid/ })
    .click();
  const dialogo = page.getByRole("dialog");
  await expect(dialogo).toBeVisible();
  // Antes o detalhe se lia "Casa:" e mais nada.
  expect(await dialogo.ariaSnapshot()).toMatch(/Bookmaker:\s*Bet365/);
});

/**
 * O piso de altura da logo comprida (#554).
 *
 * Mede no navegador em vez de repetir a conta de `dimensoesDaLogo`: prova que
 * refaz a fórmula do código não prova fórmula nenhuma. O que se cobra aqui é o
 * resultado — quanto a arte mede na tela, nas duas faixas.
 *
 * A Bravo serve de régua porque é uma das SETE artes acima de 8:1 (11,1:1) e
 * está no mock, em `src/lib/data.ts`. Sem ela na origem a varredura não acharia
 * logo nenhuma e passaria verde sem medir — daí a cerca do `toBeTruthy`.
 *
 * Até a #605 dizia-se aqui "cinco": cinco é a contagem acima de 9:1, e o
 * registro cresceu desde então. Acima de 8:1 são Cloudbet, Aposta Ganha,
 * Bravo, Viva, Esportiva, Campeon e Donos — quantas são sai medido em
 * `BookieBadge.test.ts`, contra a proporção de cada arquivo.
 */
test("logo comprida ganha altura na tela larga e não alarga no celular", async ({
  page,
}) => {
  await page.goto(ROTA.apostas);
  const logo = page.locator('img[src*="bravo"]').first();
  await expect(logo).toHaveCount(1);

  // Tela larga (o padrão do projeto é 1280): de `sm:` (640px) para cima a arte
  // comprida cede largura do teto até chegar ao piso de altura. Era `md:` até
  // a #605, que baixou o degrau. Antes da #554 saía com 6px e o nome da casa
  // era uma mancha.
  const larga = await logo.boundingBox();
  expect(larga, "a logo da Bravo não entrou na tela").toBeTruthy();
  expect(larga?.height ?? 0).toBeGreaterThanOrEqual(10);
  expect(larga?.width ?? 0).toBeGreaterThan(64);

  // Celular: o teto de 64px volta a valer. Ali a pílula divide a linha com o
  // nome do jogo, e alargá-la tira largura a ele — a 375px sobrariam 109px
  // para um nome cujo mais curto pede 126. O nome já não é CORTADO desde a
  // #605: abaixo de `sm:` ele quebra em até duas linhas. O que se evita aqui
  // é dar uma segunda linha a todo cartão por causa de 11 casas.
  await page.setViewportSize({ width: 375, height: 812 });
  await expect
    .poll(async () => (await logo.boundingBox())?.width ?? 0)
    .toBeLessThanOrEqual(64);
});

test("o dia de hoje é anunciado no calendário também quando tem aposta", async ({
  page,
}) => {
  // Duas formas da mesma data, e cada uma tem o seu lado: o mock de
  // `/api/bets` fala o formato da planilha, que é o que `parseDateTimestamp`
  // lê, e o calendário escreve o mês por nome desde a #224. O `pt-BR` daqui é
  // o formato do DADO, e não do idioma do site.
  const hoje = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date());
  const hojeNaTela = dataComoATelaEscreve(hoje);
  await page.route(
    (url) => url.pathname === "/api/bets",
    async (rota) => {
      const resposta = await rota.fetch();
      const json = await resposta.json();
      if (Array.isArray(json.data) && json.data.length > 0) {
        json.data.unshift({ ...json.data[0], id: "de-hoje", data: hoje, lucro: 50 });
      }
      await rota.fulfill({ response: resposta, json });
    }
  );
  await page.goto(ROTA.painel);
  const calendario = page.getByRole("region", { name: "Profit by day" });
  await expect(
    calendario.getByRole("link", { name: new RegExp(`^${hojeNaTela}: .*, today`) })
  ).toBeVisible({
    timeout: 15_000,
  });
});

test("Ver todas das Últimas Apostas leva o intervalo do Painel", async ({ page }) => {
  await page.goto(`${ROTA.painel}?de=2026-08-24&ate=2026-08-26`);
  const ultimas = page.getByRole("region", { name: "Latest Recorded Bets" });
  const link = ultimas.getByRole("link", { name: "See all" });
  await expect(link).toHaveAttribute("href", /de=2026-08-24&ate=2026-08-26/, {
    timeout: 15_000,
  });
  await link.click();
  await expect(page).toHaveURL(dentro("apostas", "\\?.*de=2026-08-24&ate=2026-08-26"));
  await expect(page.getByRole("heading", { name: "Bet Feed" })).toBeVisible();
  // O assunto aqui é o intervalo atravessar; o mês entra solto de propósito. O
  // `\S+` de antes casava "Agosto26" e deixou de casar quando a #292 pôs espaço
  // e quatro dígitos no rótulo. O alfabeto de 26 letras fica: "Chronological
  // feed in" ancora esta asserção ao inglês, e uma tela portuguesa não escreve
  // essa frase.
  await expect(page.getByRole("main")).toContainText(
    /Chronological feed in [A-Z][a-z]+ \d{4} \(24 Aug 2026 to 26 Aug 2026\)\./
  );
});

test("a unidade escolhida numa aba vale nas outras abertas", async ({ context }) => {
  const a = await context.newPage();
  const b = await context.newPage();
  await a.goto(ROTA.painel);
  await b.goto(ROTA.apostas);
  // O campo de unidade só existe no modo dinheiro: as duas abas entram nele.
  await verEmDinheiro(a);
  await verEmDinheiro(b);
  await expect(b.locator("#campo-unidade")).toHaveValue("100");

  await a
    .getByRole("group", { name: "Suggested values" })
    .getByRole("button", { name: "10", exact: true })
    .click();
  await expect(b.locator("#campo-unidade")).toHaveValue("10");
});

test("o link do Sigma antes de ele existir segue no esqueleto até o gratuito chegar", async ({
  page,
}) => {
  await page.route(
    (url) => url.pathname === "/api/resumo",
    async (rota) => {
      if (new URL(rota.request().url()).searchParams.get("grupo") === "sigma") {
        await rota.fulfill({
          status: 404,
          json: { success: false, isMock: false, grupoIndisponivel: true, error: "x" },
        });
        return;
      }
      // A leitura do gratuito demora: é nela que a tela vazia aparecia.
      await new Promise((r) => setTimeout(r, 1500));
      await rota.continue();
    }
  );
  await page.goto(`${ROTA.historico}?grupo=sigma`);
  const vazio = page.getByText("No month found in the spreadsheet.");
  for (let i = 0; i < 6; i++) {
    await expect(vazio).toHaveCount(0);
    await page.waitForTimeout(200);
  }
  await expect(page.getByRole("table")).toBeVisible({ timeout: 15_000 });
});

test("a página que não existe oferece os seis destinos do menu", async ({ page }) => {
  await page.goto("/nao-existe");
  const atalhos = page
    .getByRole("navigation", { name: "Site shortcuts" })
    .getByRole("link");
  await expect(atalhos).toHaveCount(6);
  await expect(atalhos.filter({ hasText: "Tipsters" })).toHaveAttribute(
    "href",
    ROTA.adms
  );
  await expect(atalhos.filter({ hasText: "FAQ" })).toHaveAttribute(
    "href",
    ROTA.perguntas
  );
});
