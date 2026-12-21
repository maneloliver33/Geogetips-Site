import { expect, type Page, test } from "@playwright/test";
import { ROTA } from "./rotas";

/**
 * Números que precisam bater com a planilha também na escrita (#87).
 *
 * As contas estão nos testes de unidade (format, sheets, csv, planilhaPublica).
 * Aqui fica o que só a tela mostra: o zero sem sinal e sem cor de ganho, o
 * cartão sem red dizendo "Nenhuma", as casas decimais dos cartões animados e as
 * janelas do gráfico medidas só até hoje.
 */

/** O texto que o leitor de tela lê de um cartão de KPI: o valor por extenso. */
function valorDoCartao(page: Page, regiao: string, rotulo: string) {
  return page
    .getByRole("region", { name: regiao })
    .locator("div")
    .filter({ has: page.getByText(rotulo, { exact: true }) })
    .locator(".sr-only")
    .first();
}

test("o dia só com pendentes sai sem sinal e sem cor de lucro", async ({ page }) => {
  await page.goto(`${ROTA.apostas}?resultado=pendente`);
  const cabecalhos = page.locator("main h2 button[aria-expanded]");
  await expect(cabecalhos.first()).toBeVisible({ timeout: 15_000 });

  const selos = cabecalhos.locator("span.rounded-full");
  const quantos = await selos.count();
  expect(quantos).toBeGreaterThan(0);
  for (let i = 0; i < quantos; i++) {
    const selo = selos.nth(i);
    await expect(selo).toHaveText(/^0\.00u$/);
    await expect(selo).not.toHaveClass(/green|red/);
  }
  // O resumo do filtro também: pendente não deu lucro nem prejuízo.
  await expect(page.getByText("Filter Profit").locator("..")).toContainText(/0\.00u/);
  await expect(page.getByText("Filter Profit").locator("..")).not.toContainText("+R$");
  // Sem aposta decidida, o ROI é um traço, e o traço saía verde.
  const roi = page.getByText("Filter ROI").locator("..").locator(":scope > div").nth(1);
  await expect(roi).toHaveText("—");
  await expect(roi).not.toHaveClass(/green|red/);
});

test("sem red no recorte, a maior red diz Nenhuma", async ({ page }) => {
  // 27/08 só tem greens no modo demonstração.
  await page.goto(`${ROTA.painel}?de=2026-08-27&ate=2026-08-27`);
  const bloco = page.getByRole("region", { name: "Risk" });
  const red = bloco
    .locator("div")
    .filter({ has: page.locator("dt", { hasText: "Biggest red" }) });
  await expect(red.locator("dd span").first()).toHaveText("None", { timeout: 15_000 });
  await expect(red).toContainText("No reds in this view");
  await expect(bloco).not.toContainText(/\+0\.00u/);
});

test("ROI com duas casas e taxa com uma, também nos cartões animados", async ({
  page,
}) => {
  // 24/08: uma green de 75 (+79,50), uma red de 75 e uma anulada de 100. Taxa
  // de 50% e ROI de 4,50 ÷ 150 = 3,00% — a stake da anulada não entra no
  // investido (#283), e com ela entrando dava 1,80%. O que o teste guarda é o
  // formato: saíam "50%" e "+3%" ao lado das tabelas com "50.0%" e "+3.00%".
  await page.goto(`${ROTA.painel}?de=2026-08-24&ate=2026-08-24`);
  await expect(valorDoCartao(page, "Period indicators", "ROI")).toHaveText("+3.00%", {
    timeout: 15_000,
  });
  await expect(valorDoCartao(page, "Period indicators", "Win Rate")).toHaveText("50.0%");
});

/** Meio ano: longe o bastante para o fuso não decidir se a data é futura. */
const DIAS_DE_FOLGA = 180;

test("aposta de longo prazo não estica as janelas do gráfico", async ({ page }) => {
  // Uma aposta de campeão pendente, com data ainda por vir.
  //
  // A data sai do relógio porque fixa já apodreceu: era `20/12/2026`, escolhida
  // como futuro, e em 21/12/2026 virou passado — a aposta entrou na conta dos
  // dias vividos, o intervalo da aba saltou de cinco dias para uns 120, e 7D,
  // 30D e 90D voltaram a aparecer (#560). O teste reprovou sem que nada no site
  // tivesse mudado.
  //
  // O formato é o da planilha, que é o que `parseDateTimestamp` lê, e o fuso é o
  // da convenção de `lib/date.ts` — o mesmo par que `menu-e-casas.spec.ts` usa
  // para "hoje". `pt-BR` aqui é o formato do DADO, não do idioma do site.
  const futuro = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(Date.now() + DIAS_DE_FOLGA * 24 * 60 * 60 * 1000));
  let injetada = false;
  await page.route(
    (url) => url.pathname === "/api/bets",
    async (rota) => {
      const resposta = await rota.fetch();
      const json = await resposta.json();
      if (Array.isArray(json.data) && json.data.length > 0) {
        json.data.push({
          ...json.data[0],
          id: "longo-prazo",
          data: futuro,
          partida: "Campeão do Brasileirão",
          resultado: "PENDENTE",
          lucro: 0,
        });
        injetada = true;
      }
      await rota.fulfill({ response: resposta, json });
    }
  );
  await page.goto(ROTA.painel);
  const evolucao = page.getByRole("region", { name: /Bankroll Curve/ });
  await expect(evolucao.getByRole("img")).toBeVisible({ timeout: 15_000 });
  // Sem esta cerca o verde não quer dizer nada: rota que deixa de casar ou mock
  // de outra forma não injetam aposta nenhuma, e o gráfico mostra só "All" por
  // não ter aposta longa para esticar.
  expect(injetada, "a aposta de longo prazo não chegou a ser injetada").toBe(true);
  // As apostas vividas cobrem 23/08 a 27/08: nenhuma janela menor que isso.
  // Contando a aposta futura, 7D, 30D e 90D apareciam, e desenhavam o mesmo
  // traço que "All".
  await expect(evolucao.getByRole("button")).toHaveText(["All"]);
});
