import { expect, type Page, test } from "@playwright/test";
import { conferirQueMediu, textosSemContraste } from "./ajudantes";
import { dataDoDado, limiteEmDias } from "../scripts/janela-de-dias.mjs";
import { ROTA, dentro } from "./rotas";
import { rotuloDeFixture } from "../src/lib/data";

/**
 * Os dois grupos: o gratuito e o GeogeTips - Sigma (#72).
 *
 * No modo demonstração os dois existem, e o Sigma tem duas apostas de hoje e
 * de ontem que o atraso de três dias tem de esconder. O que mais importa aqui
 * é a API: um atraso que só a tela respeitasse deixaria as entradas pagas
 * legíveis no JSON.
 */

/**
 * A conta dos dias mora em `scripts/janela-de-dias.mjs`, e o porquê está lá
 * (#542). Resumo: a suíte corre em Tóquio, o dado é escrito em São Paulo, e
 * contar no relógio do processo afrouxava a janela de três para dois dias
 * entre as 21h e a meia-noite de São Paulo — sem nunca ficar vermelho.
 *
 * Está em `scripts/` porque é lá que o Vitest chega. Aqui dentro de `e2e/`
 * nenhuma bateria de unidade a mediria, e esta é exatamente a classe de conta
 * que precisa de ser medida nos dois lados da fronteira do dia.
 */
const limite = (dias: number) => limiteEmDias(dias);
const timestamp = dataDoDado;

/**
 * O rótulo da aposta que o atraso esconde, lido do dado em vez de datilografado.
 *
 * As três afirmações de esconder deste arquivo nomeavam o rótulo por literal: o
 * `not.toContain` do corpo da API, o `toHaveCount(0)` da tela e a busca que
 * esperava não achar nada. As três são **negativas**, e literal datilografado
 * desarma uma negativa em silêncio — renomeado o fixture, a aposta procurada
 * deixa de existir e as três ficam verdes sem medir coisa nenhuma. A da busca é
 * a mais calada, porque procurava um prefixo.
 *
 * Lendo o rótulo de `rotuloDeFixture`, o rename deixa de ter o que desarmar: os
 * dois lados mudam juntos. É o mesmo motivo por que `cadeia-medida.spec.ts` e
 * `largura-do-valor.spec.ts` importam de `src/lib` — para a negativa nomear
 * alguma coisa. Onde a regra da casa manda datilografar é no texto de tela, que
 * tem de ser conferido contra o dicionário e não contra si mesmo
 * (`unidade-e-cor.spec.ts`); isto aqui não é texto de tela, é identificador de
 * fixture.
 *
 * Nota para quem documentar isto a seguir: não escreva o rótulo entre aspas em
 * lugar nenhum deste arquivo. Volta a ser o literal que o conserto tirou.
 */
const escondida = {
  partida: rotuloDeFixture("sigma-hoje", "partida"),
};

const seletor = (page: Page) => page.getByRole("group", { name: "Group" });

test("a API do Sigma nunca entrega aposta dentro do atraso de três dias", async ({
  request,
}) => {
  const resposta = await request.get("/api/bets?tab=TODOS&grupo=sigma");
  expect(resposta.ok()).toBe(true);
  const json = await resposta.json();
  expect(json.grupo).toBe("sigma");
  expect(json.grupos.map((g: { id: string }) => g.id)).toEqual(["gratis", "sigma"]);
  expect(json.data.length).toBeGreaterThan(0);
  for (const aposta of json.data) {
    expect(timestamp(aposta.data)).toBeLessThanOrEqual(limite(3));
  }
  expect(JSON.stringify(json)).not.toContain(escondida.partida);

  const resumo = await (await request.get("/api/resumo?grupo=sigma")).json();
  expect(resumo.success).toBe(true);
  expect(resumo.grupo).toBe("sigma");
});

test("grupo que não existe responde 404, e nunca os dados de outro", async ({
  request,
}) => {
  const resposta = await request.get("/api/bets?grupo=vip");
  expect(resposta.status()).toBe(404);
  const json = await resposta.json();
  expect(json.grupoIndisponivel).toBe(true);
  // A segunda metade do nome deste teste — "e nunca os dados de outro" — não
  // estava no corpo. Hoje a rota responde antes de ler a planilha; se um dia
  // ela passar a ler primeiro, ou a devolver o payload de reserva junto com o
  // 404, as apostas do gratuito sairiam dentro de uma resposta de grupo
  // inexistente e este teste não notaria.
  expect(json.data).toBeUndefined();
});

test("escolher o Sigma no Painel põe o grupo no endereço e avisa do atraso", async ({
  page,
}) => {
  await page.goto(ROTA.painel);
  await expect(seletor(page).getByRole("button", { name: "Free" })).toHaveAttribute(
    "aria-pressed",
    "true",
    { timeout: 15_000 }
  );
  await expect(page.getByText(/are delayed by/)).toHaveCount(0);

  await seletor(page).getByRole("button", { name: "Sigma" }).click();
  await expect(page).toHaveURL(/[?&]grupo=sigma/);
  await expect(
    page.getByText("Results from GeogeTips - Sigma are delayed by 3 days.")
  ).toBeVisible();
  await expect(page.getByText(escondida.partida)).toHaveCount(0);

  // O link para o feed leva o grupo junto.
  await page
    .getByRole("region", { name: "Latest Recorded Bets" })
    .getByRole("link", { name: /See all/ })
    .click();
  await expect(page).toHaveURL(dentro("apostas", "\\?.*grupo=sigma"));
  await expect(seletor(page).getByRole("button", { name: "Sigma" })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await page.getByLabel("Search bets").fill(escondida.partida);
  await expect(page.getByText("No bets match the filters.")).toBeVisible();
});

test("no Sigma, os dias do calendário e do risco e o CSV levam o grupo", async ({
  page,
}) => {
  await page.goto(`${ROTA.painel}?grupo=sigma`);
  const dia = page
    .getByRole("region", { name: "Profit by day" })
    .getByRole("link")
    .first();
  await expect(dia).toHaveAttribute("href", /[?&]grupo=sigma/, { timeout: 15_000 });
  const pior = page
    .getByRole("region", { name: "Risk" })
    .locator("div")
    .filter({ has: page.locator("dt", { hasText: "Worst day" }) })
    .getByRole("link");
  await expect(pior).toHaveAttribute("href", /[?&]grupo=sigma/);

  await pior.click();
  await expect(page).toHaveURL(dentro("apostas", "\\?.*grupo=sigma"));
  const botao = page.getByRole("button", { name: "Download CSV" });
  await expect(botao).toBeEnabled();
  const [download] = await Promise.all([page.waitForEvent("download"), botao.click()]);
  expect(download.suggestedFilename()).toMatch(/^geogetips-sigma-/);
});

test("o link do Histórico do Sigma abre o Histórico do Sigma", async ({ page }) => {
  await page.goto(`${ROTA.historico}?grupo=sigma`);
  await expect(seletor(page).getByRole("button", { name: "Sigma" })).toHaveAttribute(
    "aria-pressed",
    "true",
    { timeout: 15_000 }
  );
  await expect(page.getByText(/are delayed by 3 days/)).toBeVisible();
});

test("a lista de espera leva à página do Sigma na prop.ag", async ({ page }) => {
  await page.goto(ROTA.painel);
  const link = page.getByRole("link", { name: "Join the waiting list" });
  await expect(link).toHaveAttribute("href", "https://prop.ag/exemplo-sigma");
  await expect(link).toHaveAttribute("target", "_blank");
});

for (const tema of ["claro", "escuro"] as const) {
  test(`seletor e aviso do Sigma passam no contraste no tema ${tema}`, async ({
    browser,
  }) => {
    const contexto = await browser.newContext({ reducedMotion: "reduce" });
    const page = await contexto.newPage();
    await page.addInitScript((v) => localStorage.setItem("geogetips-tema", v), tema);
    await page.goto(`${ROTA.painel}?grupo=sigma`, { waitUntil: "networkidle" });
    await expect(page.getByText(/are delayed by 3 days/)).toBeVisible();
    const varredura = await textosSemContraste(page);
    conferirQueMediu(varredura, `painel do Sigma no tema ${tema}`);
    expect(varredura.falhas).toEqual([]);
    await contexto.close();
  });
}
