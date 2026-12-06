import { expect, type Page, test } from "@playwright/test";
import { escolherMoeda, verEmDinheiro } from "./ajudantes";
import { ROTA } from "./rotas";

/**
 * A moeda que o visitante escolhe chega a tudo que imprime (#228).
 *
 * A metade invisível desta mudança (#239) foi conferida por **nada** mudar: a
 * moeda desceu do contexto até os 19 chamadores e a suíte passou com
 * `git diff e2e/` vazio. Esta é a outra ponta, e o que ela prende é o que uma
 * moeda só escondia por dois anos.
 *
 * ## Por que o franco suíço tem teste próprio
 *
 * Porque o símbolo dele **é o próprio código**, e o `Intl` o separa do número
 * com espaço duro: `CHF 1,234.50`. Em real e em euro ele cola (`R$1`, `€1`).
 * Medido na #239: em 22 das 37 moedas de uma lista plausível o símbolo é o
 * código, e o eixo do gráfico, que desenha o sinal por conta própria, o colava
 * — escreveria `CHF1.3k` ao lado de cartões com `CHF 11,771.29`.
 *
 * Nenhum teste de unidade pega isso: lá o prefixo é derivado dos dois lados e
 * a asserção concorda consigo mesma. O que prova é o SVG do eixo, lido da
 * página, com a moeda escolhida pelo controle.
 *
 * ## E por que a /calculator entra
 *
 * Ela **não** monta o seletor — o provedor é o da raiz, e a escolha atravessa
 * pelo `localStorage`. É o caminho pelo qual a moeda chega a uma tela que não
 * tem como escolhê-la, e o único que se quebra sem ninguém notar.
 */

/** O espaço que o `Intl` põe entre um símbolo-código e o número: duro (U+00A0). */
const DURO = " ";

/**
 * O texto da tela **sem** a caixa "How do you want to see the values?".
 *
 * A caixa é o único lugar que escreve as duas moedas de propósito: a unidade do
 * grupo é em real porque a planilha é, e o aviso de simulação põe as duas
 * escalas lado a lado. Varrer a página inteira por "R$" acusaria justamente a
 * frase que tem de estar lá.
 */
function forasDaCaixa(page: Page): Promise<string> {
  return page.evaluate(() => {
    const principal = document.querySelector("main");
    const caixa = document.querySelector('section[aria-labelledby="titulo-unidade"]');
    const texto = principal instanceof HTMLElement ? principal.innerText : "";
    return caixa instanceof HTMLElement ? texto.replace(caixa.innerText, "") : texto;
  });
}

test("a moeda escolhida vale na tela, e sobrevive ao recarregamento", async ({ page }) => {
  await page.goto(ROTA.painel);
  await escolherMoeda(page, "EUR");

  // 1. O rótulo do campo de 1u nomeia a moeda escolhida, pelo código.
  await expect(page.getByLabel("Value of 1 unit in EUR")).toBeVisible({ timeout: 15_000 });

  // 2. Os cartões escrevem em euro — e nada fora da caixa de unidade ficou em
  //    real. O KPI grande é o que mais custa aqui: ele não passa por função de
  //    formatar, recebe um `Intl.NumberFormatOptions` do contexto, e foi o que
  //    ficou para trás na primeira versão da #186.
  //
  //    A caixa sai da varredura porque os dois "R$" que ela tem são de
  //    propósito: ela cita a unidade DO GRUPO, que é em real porque a planilha
  //    é, e o aviso de simulação existe justamente para pôr as duas escalas
  //    lado a lado. Tirar o texto dela e varrer o resto é o que separa "a moeda
  //    chegou" de "a moeda chegou em todo lugar menos num canto".
  //
  //    E é por `poll`: o KPI é animado, e no meio da rolagem o número-flow
  //    deixa os dois prefixos no DOM ao mesmo tempo.
  await expect.poll(() => forasDaCaixa(page), { timeout: 15_000 }).not.toContain("R$");
  await expect(page.locator("main")).toContainText("€");

  // 3. Trocar a moeda é personalizar a escala, mesmo sem digitar 1u: o fator
  //    fica em 1, então o histórico do grupo apareceria 1:1 em euro. O aviso de
  //    simulação é o que põe as duas escalas lado a lado, e ele tem de acender.
  await expect(
    page.getByRole("button", { name: "Back to the group's unit and currency" })
  ).toBeVisible();

  // 4. E atravessa o recarregamento, que é o caminho do `localStorage`.
  await page.reload();
  await verEmDinheiro(page);
  await expect(page.getByLabel("Value of 1 unit in EUR")).toBeVisible({ timeout: 15_000 });
  await expect(page.locator("main")).toContainText("€");
});

test("o símbolo que é o próprio código não cola no número do eixo", async ({ page }) => {
  await page.goto(ROTA.painel);
  await escolherMoeda(page, "CHF");

  const grafico = page.getByRole("img", { name: /^Bankroll curve/ });
  await expect(grafico).toBeVisible({ timeout: 15_000 });

  // `allTextContents`, e não `allInnerTexts`: `innerText` não existe em
  // elemento de SVG, e vem `undefined` para cada rótulo do eixo.
  const rotulos = await grafico.locator("text").allTextContents();
  const comMoeda = rotulos.filter((t) => t.includes("CHF"));

  // A varredura mediu: sem rótulo nenhum com a moeda, a asserção abaixo passaria
  // em vazio — e é justamente o estado em que o defeito voltaria sem ninguém ver.
  expect(comMoeda.length).toBeGreaterThan(0);

  for (const rotulo of comMoeda) {
    expect(rotulo).toContain(`CHF${DURO}`);
    // Colado é o defeito: "CHF1.3k" em vez de "CHF 1.3k".
    expect(rotulo).not.toMatch(/CHF[0-9]/);
  }
});

test("a calculadora herda a moeda de quem nunca abriu o seletor dela", async ({ page }) => {
  await page.goto(ROTA.painel);
  await escolherMoeda(page, "EUR");

  await page.goto(ROTA.calculadora);
  await page.getByRole("button", { name: "Surebet", exact: true }).click();

  // O rótulo do campo leva o código, porque "$" seria quatro moedas da lista.
  await expect(page.getByLabel("Total investment (EUR)", { exact: true })).toBeVisible({
    timeout: 15_000,
  });

  // E os rótulos de arredondamento levam o sinal, com o espaçamento do `Intl`:
  // em euro ele cola, como em real.
  await expect(page.getByRole("button", { name: "€5", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "R$5", exact: true })).toHaveCount(0);
});
