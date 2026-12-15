import { expect, type Page, test } from "@playwright/test";
import { escolherMoeda, telaHidratada, verEmDinheiro } from "./ajudantes";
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

/**
 * O `verEmDinheiro` sob a corrida criada de propósito (#495).
 *
 * Doze provas, em sete arquivos, entram por este ajudante logo depois do `goto`.
 * O botão "Money" vem no HTML do servidor, então vê-lo não prova nada: antes da
 * hidratação o clique perde-se, `SeletorUnidade` fica no modo unidade, e o bloco
 * do `<select>` da moeda continua com `hidden`. Nenhuma dessas doze provas
 * reprovava a dizer isso — reprovavam mais à frente, a falar de outra coisa.
 *
 * A guarda está dentro do ajudante. Esta prova é o que a obriga a ficar lá.
 */
test("entra no modo dinheiro com a hidratação atrasada de propósito (#495)", async ({
  page,
}) => {
  let atrasados = 0;
  await page.route("**/_next/static/chunks/**/*.js", async (rota) => {
    atrasados++;
    await new Promise((r) => setTimeout(r, 1500));
    await rota.continue();
  });

  await page.goto(ROTA.painel, { waitUntil: "commit" });
  await verEmDinheiro(page);

  expect(atrasados, "o padrão de chunk não pegou nenhum pedido").toBeGreaterThan(0);

  await expect(page.getByLabel("Currency", { exact: true })).toBeVisible();
});

test("a moeda escolhida vale na tela, e sobrevive ao recarregamento", async ({
  page,
}) => {
  await page.goto(ROTA.painel);
  await escolherMoeda(page, "EUR");

  // 1. O rótulo do campo de 1u nomeia a moeda escolhida, pelo código.
  await expect(page.getByLabel("Value of 1 unit in EUR")).toBeVisible({
    timeout: 15_000,
  });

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
  await expect(page.getByLabel("Value of 1 unit in EUR")).toBeVisible({
    timeout: 15_000,
  });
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

/**
 * Uma moeda **sem subunidade** na tela (#268).
 *
 * Até a #268 o seletor oferecia trinta moedas, todas de duas casas, e nenhum
 * teste de tela podia escolher uma de zero casa — não havia como. Era o ponto
 * cego mais largo da moeda: os dois defeitos que seguravam o iene fora da
 * lista (#241, #242) foram achados lendo código, não vendo tela.
 *
 * ## O que esta varredura chama de casa decimal, e o que não
 *
 * `¥1,234.56` é defeito: iene não tem subunidade, e a tela estaria escrevendo
 * um número que a moeda não tem. `¥1.3k` **não** é: ali o ponto é abreviação
 * de milhar, como em "1.3 mil", e o eixo do gráfico abrevia de propósito. Por
 * isso o `(?![kKmM])` — sem ele a varredura reprovaria o eixo por fazer o que
 * ele existe para fazer.
 */
const CASA_DECIMAL_DE_VERDADE = /¥[\d,]*\d\.\d+(?![kKmM])/g;

test("em moeda sem subunidade, nenhuma quantia da tela tem casa decimal", async ({
  page,
}) => {
  await page.goto(ROTA.painel);
  await escolherMoeda(page, "JPY");

  // O rótulo do campo nomeia a moeda escolhida, como em euro.
  await expect(page.getByLabel("Value of 1 unit in JPY")).toBeVisible({
    timeout: 15_000,
  });

  // O texto da tela, sem a caixa de unidade — que cita o real de propósito.
  await expect
    .poll(async () => (await forasDaCaixa(page)).match(CASA_DECIMAL_DE_VERDADE) ?? [], {
      timeout: 15_000,
    })
    .toEqual([]);

  // E o que a varredura de texto não alcança: o eixo do gráfico é SVG, e o
  // `innerText` não o inclui. Era por fora dessa varredura que o eixo passaria
  // escrevendo "¥1,234.56" sem ninguém ver.
  const grafico = page.getByRole("img", { name: /^Bankroll curve/ });
  await expect(grafico).toBeVisible({ timeout: 15_000 });

  const rotulos = await grafico.locator("text").allTextContents();
  const comMoeda = rotulos.filter((t) => t.includes("¥"));
  // Mesmo controle do teste do franco: sem rótulo nenhum com a moeda, a
  // asserção abaixo passaria em vazio.
  expect(comMoeda.length).toBeGreaterThan(0);
  expect(comMoeda.join(" ").match(CASA_DECIMAL_DE_VERDADE) ?? []).toEqual([]);

  // O nome acessível do gráfico escreve as quantias por conta própria (#251),
  // e por isso é o terceiro lugar que a varredura de texto não cobre.
  const nome = (await grafico.getAttribute("aria-label")) ?? "";
  expect(nome).toContain("¥");
  expect(nome.match(CASA_DECIMAL_DE_VERDADE) ?? []).toEqual([]);
});

/**
 * E a surebet fecha a conta em iene (#241 vista pela tela, enfim).
 *
 * A #241 consertou o arredondamento e provou por teste de unidade, porque o
 * seletor não oferecia moeda nenhuma de zero casa. Este é o mesmo caso, pelo
 * caminho de quem usa — e os números são os que o docblock de `moeda.ts` cita
 * desde antes de serem alcançáveis.
 */
test("em iene, as apostas impressas somam o investimento impresso", async ({ page }) => {
  await page.goto(ROTA.painel);
  await escolherMoeda(page, "JPY");

  await page.goto(`${ROTA.calculadora}?modo=surebet`);

  const investimento = page.getByLabel("Total investment (JPY)", { exact: true });
  await expect(investimento).toBeVisible({ timeout: 15_000 });

  for (const [rotulo, valor] of [
    ["Odd for result 1", "2.08"],
    ["Odd for result 2", "2.02"],
  ] as const) {
    await page.getByLabel(rotulo, { exact: true }).fill(valor);
  }
  await investimento.fill("2000");
  await investimento.blur();

  // O campo normaliza na casa da moeda: "2,000", e não "2,000.00" como em
  // real. É o mesmo campo que o teste em real prende com duas casas.
  await expect(investimento).toHaveValue("2,000");

  const tabela = page.getByRole("region", { name: "Result" }).getByRole("table");
  await expect(tabela).toContainText("¥985");
  await expect(tabela).toContainText("¥1,015");

  // A conta que o defeito da #241 não fechava: 985 + 1,015 = 2,000, o
  // investimento que a pessoa digitou. Com o centavo do real, a tela escrevia
  // duas apostas que somavam um iene a mais do que o total ao lado.
  expect(985 + 1015).toBe(2000);

  // Dois botões de arredondamento, não três: em moeda sem subunidade o piso é
  // 1, que já era o segundo passo, e "Cent" não existe.
  await expect(page.getByRole("button", { name: "¥1", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "¥5", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Cent", exact: true })).toHaveCount(0);
});

test("a calculadora herda a moeda de quem nunca abriu o seletor dela", async ({
  page,
}) => {
  await page.goto(ROTA.painel);
  await escolherMoeda(page, "EUR");

  await page.goto(ROTA.calculadora);
  // O rótulo do campo leva o código, porque "$" seria quatro moedas da lista — e
  // ele é também a prova de que o clique pegou, numa tela já hidratada. O
  // `timeout` de quinze segundos que estava aqui era remendo: a rodada de telas
  // da #495 apanhou esta prova a reprovar, e sob a corrida forçada ela reprova
  // três vezes em três.
  await telaHidratada(page);
  await page.getByRole("button", { name: "Surebet", exact: true }).click();
  await expect(page.getByLabel("Total investment (EUR)", { exact: true })).toBeVisible();

  // E os rótulos de arredondamento levam o sinal, com o espaçamento do `Intl`:
  // em euro ele cola, como em real.
  await expect(page.getByRole("button", { name: "€5", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "R$5", exact: true })).toHaveCount(0);
});
