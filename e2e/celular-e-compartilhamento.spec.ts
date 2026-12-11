import { expect, test } from "@playwright/test";
import { ROTA } from "./rotas";

/**
 * O celular e o link compartilhado, os dois lugares onde o site é visto de
 * relance: cinco números que pediam uma tela de rolagem, um carrossel de quatro
 * telas para cinco cartões, e a imagem do link na fonte errada.
 */

const CELULAR = { width: 375, height: 812 };

test("no celular os indicadores do Painel ficam dois por linha", async ({ page }) => {
  await page.setViewportSize(CELULAR);
  await page.goto(ROTA.painel);

  const kpis = page.getByRole("region", { name: "Period indicators" });
  await expect(kpis).toBeVisible({ timeout: 15_000 });

  const caixas = await kpis
    .locator(":scope > div")
    .evaluateAll((els) =>
      els
        .map((e) => e.getBoundingClientRect())
        .map((r) => ({ y: Math.round(r.top), w: Math.round(r.width) }))
    );
  expect(caixas).toHaveLength(5);
  // Os dois primeiros lado a lado, na mesma altura.
  expect(caixas[0].y).toBe(caixas[1].y);
  // O quinto ocupa a linha inteira.
  expect(caixas[4].w).toBeGreaterThan(caixas[0].w * 1.8);

  // E nenhum número passa da borda do cartão.
  const vazam = await kpis.evaluate(
    (secao) =>
      [...secao.querySelectorAll(":scope > div")].filter(
        (c) => c.scrollWidth > c.clientWidth + 1
      ).length
  );
  expect(vazam).toBe(0);
});

test("no celular as funcionalidades da home são uma lista, sem carrossel preso", async ({
  page,
}) => {
  await page.setViewportSize(CELULAR);
  await page.goto(ROTA.home);

  const titulo = page.getByRole("heading", { name: /Everything you need,/ });
  await titulo.scrollIntoViewIfNeeded();
  await expect(titulo).toBeVisible();

  // O carrossel de profundidade prende a área na tela com `sticky`; a lista não.
  // Ele segue no HTML, escondido pelo CSS — o que conta é não aparecer.
  await expect(page.locator("main .sticky:visible")).toHaveCount(0);
  // Os cinco cartões estão lá, todos legíveis.
  for (const nome of [
    "Automatic recording",
    "Synced Spreadsheet",
    "Analysis by Tipster",
    "Bankroll Management",
    "Complete Statistics",
  ]) {
    await expect(page.getByRole("heading", { name: nome })).toBeVisible();
  }
});

test("a home já chega no celular com a lista, antes de qualquer script rodar", async ({
  browser,
}) => {
  // Decidido no navegador, o celular abria com o carrossel e trocava pela
  // lista logo depois: a página pulava. Sem JavaScript sobra só o HTML do
  // servidor — se a lista aparece aqui, não há troca nenhuma para acontecer.
  const contexto = await browser.newContext({
    javaScriptEnabled: false,
    viewport: CELULAR,
  });
  const page = await contexto.newPage();
  await page.goto(ROTA.home);

  await expect(page.getByRole("heading", { name: "Automatic recording" })).toBeVisible();
  await expect(page.locator("main .sticky:visible")).toHaveCount(0);
  await contexto.close();
});

test("na tela larga o carrossel de profundidade continua", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(ROTA.home);
  await expect(page.locator("main .sticky:visible")).toHaveCount(1);
});

test("a imagem de compartilhamento sai", async ({ request }) => {
  const resposta = await request.get("/opengraph-image");
  expect(resposta.ok()).toBe(true);
  expect(resposta.headers()["content-type"]).toContain("image/png");
  expect((await resposta.body()).length).toBeGreaterThan(10_000);
});

/**
 * E a imagem chega ao HTML de toda rota de `ROTA` (#221).
 *
 * O teste acima prova que a imagem **existe**; este prova que cada página
 * **manda** o endereço dela. Eram perguntas diferentes, e a segunda estava
 * sem resposta: seis das oito de então saíam sem `og:image` e sem
 * `twitter:image`, declarando `twitter:card = summary_large_image`.
 *
 * Nos bytes servidos, e não na tela: `og:image` é lido pelo robô de prévia do
 * Telegram e do WhatsApp, que não roda JavaScript nenhum. Contar as tags com
 * regex é de propósito — é o que o robô faz.
 */
test("todas as rotas mandam o endereço da imagem que prometem", async ({ request }) => {
  const conta = (html: string, re: RegExp) => (html.match(re) ?? []).length;
  const medido: Record<string, { og: number; twitter: number; card: string }> = {};
  const enderecos = new Set<string>();

  for (const caminho of Object.values(ROTA)) {
    const resposta = await request.get(caminho);
    expect(resposta.ok()).toBe(true);
    const html = await resposta.text();
    medido[caminho] = {
      og: conta(html, /property="og:image"/g),
      twitter: conta(html, /name="twitter:image"/g),
      card: html.match(/name="twitter:card" content="([^"]*)"/)?.[1] ?? "nenhum",
    };
    for (const [, url] of html.matchAll(/property="og:image" content="([^"]*)"/g)) {
      enderecos.add(url);
    }
  }

  // A lista dos errados, e não uma asserção por rota: quando fica vermelho, a
  // mensagem nomeia a rota e diz quantas tags saíram.
  const errados = Object.entries(medido).filter(
    ([, m]) => m.og !== 1 || m.twitter !== 1 || m.card !== "summary_large_image"
  );
  expect(errados).toEqual([]);

  // E todas apontam para a MESMA imagem, com a mesma chave de versão. Duas
  // URLs para a mesma imagem seriam duas entradas no cache do robô de prévia,
  // e uma delas nunca mais seria buscada.
  expect([...enderecos]).toHaveLength(1);
  expect([...enderecos][0]).toMatch(/^https?:\/\/.+\/opengraph-image\?.+$/);
});
