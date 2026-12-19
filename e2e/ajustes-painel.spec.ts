import { expect, test } from "@playwright/test";
import { telaHidratada } from "./ajudantes";
import { ROTA } from "./rotas";

/**
 * Os ajustes de #80 no Painel e no menu.
 *
 * O seletor mostra só o mês, o bloco de risco virou "Atenção", com a maior
 * alta no lugar dos reds seguidos, cada dia do calendário diz o valor em reais
 * e em unidades, e o calendário veio para antes de Top Casas. A FAQ no menu do
 * computador está em perguntas.spec.ts; aqui fica a do celular.
 */

test("o seletor mostra só o mês, sem o prefixo de aba", async ({ page }) => {
  await page.goto(ROTA.painel);
  const seletor = page.locator("#seletor-painel");
  // Mês e ano, e nada mais. Era `/^\S+\d{2}$/` — um só token terminado em dois
  // dígitos —, que descrevia a forma do nome da aba da planilha ("Dezembro26").
  // Desde a #292 a opção diz "December 2026", e quem confere os doze nomes é
  // `mes-na-tela.spec.ts`; aqui o assunto é não sobrar prefixo em volta.
  //
  // A forma é a **inglesa**, de propósito, e não por esquecimento de acento: o
  // dicionário português escreve "dezembro de 2026" — minúscula, e com
  // preposição —, que nenhuma classe de letras mais larga faria casar. Este
  // teste visita `ROTA.painel`, que é uma rota inglesa, então hoje a diferença
  // não aparece. Quando o português entrar (#449), a opção tem de ser cobrada
  // contra o que o dicionário daquele idioma monta, e não contra uma forma
  // datilografada aqui.
  await expect(seletor.locator("option").nth(1)).toHaveText(/^[A-Z][a-z]+ \d{4}$/, {
    timeout: 15_000,
  });
  const rotulos = await seletor
    .locator("option")
    .evaluateAll((os) => os.map((o) => o.textContent ?? ""));
  expect(rotulos.filter((r) => /aba/i.test(r))).toEqual([]);
  // Nem os textos em volta falam de aba: quem visita escolhe um mês.
  await expect(page.getByRole("main")).not.toContainText(/\baba\b/i);
});

test("o bloco Atenção tem a maior alta ao lado da maior queda e não tem mais reds seguidos", async ({
  page,
}) => {
  await page.goto(ROTA.painel);
  const bloco = page.getByRole("region", { name: "Risk" });
  await expect(bloco.getByText("Max drawdown")).toBeVisible({ timeout: 15_000 });
  await expect(bloco).toContainText(
    /How the bankroll behaved over .+: the size of the good and bad runs; not just where the group ended up\./
  );
  // Rótulo que a #119 tirou do bloco. A guarda nasceu em português e ficou
  // trivial com a virada de idioma — nenhuma tela escreve isto em idioma
  // nenhum —, e por isso continua escrita como estava: trocá-la por uma
  // palavra inglesa que nunca existiu seria inventar a prova.
  await expect(bloco.getByText("Reds seguidos")).toHaveCount(0);
  await expect(bloco.locator("dt")).toHaveCount(8);

  // A fase boa ao lado da ruim, na mesma linha.
  const alta = bloco
    .locator("div")
    .filter({ has: page.locator("dt", { hasText: "Max run-up" }) });
  await expect(alta.locator("dd span").first()).toHaveText(/^(\+[\d,]+\.\d{2}u|None)$/);
  const [yQueda, yAlta] = await Promise.all(
    ["Max drawdown", "Max run-up"].map((r) =>
      bloco
        .locator("dt", { hasText: r })
        .evaluate((e) => Math.round(e.getBoundingClientRect().top))
    )
  );
  expect(yAlta).toBe(yQueda);

  // A grade de quatro colunas termina sem buraco.
  const caixas = await bloco
    .locator("dl > div")
    .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().right));
  const direita = Math.max(...caixas);
  expect(caixas[caixas.length - 1]).toBeCloseTo(direita, 0);
});

test("cada dia do calendário mostra unidade, e dinheiro quando pedido", async ({
  page,
}) => {
  await page.goto(ROTA.painel);
  const dia = page
    .getByRole("region", { name: "Profit by day" })
    .getByRole("link")
    .first();
  await expect(dia).toBeVisible({ timeout: 15_000 });

  // No padrão, só unidade: o parêntese que repetia o valor em unidade ao lado
  // dos reais deixou de existir, porque o próprio valor já é a unidade.
  const texto = (await dia.innerText()).replace(/\s+/g, " ");
  const emUnidade = texto.match(/([+-]?[\d,]+\.\d{2})u/);
  expect(emUnidade, `"${texto}"`).not.toBeNull();
  expect(texto).not.toContain("R$");
  await expect(dia).toHaveAttribute("aria-label", /[\d,]+\.\d{2}u from /);

  // Em dinheiro, o valor volta a reais e o parêntese de unidade reaparece —
  // é ali que ele deixa de ser repetição. A relação entre os dois é a mesma
  // que esta prova verificava antes: 1u = R$ 100 na unidade do grupo.
  await page.getByRole("button", { name: "Money" }).click();
  const comDinheiro = (await dia.innerText()).replace(/\s+/g, " ");
  // O `\s?` é porque o `Intl` do `en-US` não põe espaço nenhum entre "R$" e o
  // número, e o do `pt-BR` punha um espaço duro (#224). O que esta prova mede é
  // a relação entre os dois valores, não o espaçamento do símbolo.
  const m = comDinheiro.match(/([+-]?)R\$\s?([\d,]+\.\d{2}) \((\d+\.\d{2})u\)/);
  expect(m, `"${comDinheiro}"`).not.toBeNull();
  const reais = Number((m?.[2] ?? "").replace(/,/g, ""));
  const unidades = Number(m?.[3] ?? "");
  expect(unidades).toBeCloseTo(reais / 100, 2);
});

test("no celular o dia fica resumido, porque o valor inteiro não cabe", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(ROTA.painel);
  const dia = page
    .getByRole("region", { name: "Profit by day" })
    .getByRole("link")
    .first();
  await expect(dia).toBeVisible({ timeout: 15_000 });
  expect(await dia.innerText()).not.toContain("R$");
  const largura = await dia.evaluate((e) => e.scrollWidth - e.clientWidth);
  expect(largura).toBeLessThanOrEqual(0);
});

test("Lucro por dia vem antes de Top Casas", async ({ page }) => {
  await page.goto(ROTA.painel);
  const calendario = page.getByRole("region", { name: "Profit by day" });
  const casas = page.getByRole("region", { name: "Top Bookmakers" });
  await expect(calendario.getByRole("link").first()).toBeVisible({ timeout: 15_000 });
  const [yCalendario, yCasas] = await Promise.all([
    calendario.evaluate((e) => e.getBoundingClientRect().top),
    casas.evaluate((e) => e.getBoundingClientRect().top),
  ]);
  expect(yCalendario).toBeLessThan(yCasas);
});

test("no celular, o menu tem a FAQ depois de Estatísticas", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(ROTA.home);
  // O botão vem no HTML do servidor, mas `#menu-mobile` só nasce com o estado do
  // React: clicar antes de a tela hidratar perde o clique para sempre (#505).
  await telaHidratada(page);
  await page.getByRole("button", { name: "Open menu" }).click();
  const itens = await page
    .getByRole("navigation", { name: "Menu" })
    .getByRole("link")
    .allTextContents();
  expect(itens.map((t) => t.trim()).slice(-2)).toEqual(["Stats", "FAQ"]);
});
