import { expect, type Locator, type Page, test } from "@playwright/test";
import { conferirQueMediu, textosSemContraste } from "./ajudantes";
import { ROTA } from "./rotas";

/**
 * A calculadora de valor esperado (#71).
 *
 * As contas estão testadas em lib/calculadora.test.ts; aqui se confere o que só
 * quebra na tela: campo que não chega à conta, resultado que não aparece, modo
 * que não vai para o endereço. E que a página continua escondida enquanto não
 * se decide se ela será aberta a todos.
 */

const resultado = (page: Page) => page.getByRole("region", { name: "Result" });

async function preencher(page: Page, campos: Record<string, string>) {
  for (const [rotulo, valor] of Object.entries(campos)) {
    await page.getByLabel(rotulo, { exact: true }).fill(valor);
  }
}

/**
 * Escolhe quantos resultados o mercado tem, e só volta quando a tela reagiu.
 *
 * ## A corrida que isto fecha (#495)
 *
 * Os campos numerados não existem quando a página abre: `CalculadoraEV` desenha
 * um por odd contrária, e o rótulo só vira "Opposing odd 1" quando o estado
 * `resultados` muda. Quem muda esse estado é o `onChange` do seletor, que é
 * React — então, entre o `goto` e o `selectOption`, a hidratação tem de ter
 * acontecido. Se não aconteceu, o `selectOption` muda o valor no DOM, o
 * manipulador ainda não está ligado, o estado fica onde estava, e o `fill`
 * seguinte espera trinta segundos por um rótulo que nunca vai existir.
 *
 * Medido na #495: com a suíte cheia, com dois specs, e com o spec sozinho. A
 * mesma prova, repetida cinco vezes na mesma invocação, deu quatro passes e uma
 * falha — é corrida, não carga, e o CI ganhá-la quase sempre não é o mesmo que
 * não haver corrida.
 *
 * ## Por que esperar não bastava, e por que as esperas que havia enganavam
 *
 * Duas destas provas já tinham `await expect(seletor.locator("option"))
 * .toHaveCount(n)` antes do `selectOption`, e isso parecia proteção. Não era: as
 * `option` vêm no HTML que o servidor manda, e a asserção passa **antes** de a
 * hidratação começar. O mesmo vale para `toContainText("Fill in the odds")`, que
 * quatro outras provas usam e que as fazia passar por acidente — `CalculadoraEV`
 * é componente de cliente, e o Next renderiza componente de cliente no servidor
 * antes de hidratar, então o texto do estado vazio também já está no HTML. Nada
 * neste arquivo esperava a hidratação; o que as outras ganhavam era uma ida e
 * volta a mais, que costuma chegar.
 *
 * E não há sinal de hidratação para esperar nesta tela: `useEstadoNaUrl` tem um
 * estado `pronto`, mas ele não chega ao DOM, e no modo padrão a consulta é vazia,
 * então nem o endereço muda.
 *
 * ## Então a espera é pelo efeito, e a escolha repete até ele chegar
 *
 * `toPass` aqui **não** é `--retries`. Repetir o teste inteiro esconderia defeito
 * de produto: a prova passaria na segunda tentativa e ninguém saberia. Repetir
 * uma ação idempotente, tendo como condição de saída a asserção verdadeira, não
 * esconde nada — se a tela nunca reagir, isto reprova, e reprova a dizer que o
 * campo não apareceu. O timeout de trinta segundos do teste também fica onde
 * está: o que faltava não era tempo, era a espera estar escrita.
 *
 * @param prova  O campo que só existe depois de a tela aceitar o número. Vem de
 *               quem chama porque muda com o modo — "Opposing odd N" na odd
 *               justa, "Odd for result N" na surebet — e porque o último campo é
 *               prova mais forte do que o primeiro.
 */
async function escolherResultados(page: Page, quantos: number, prova: Locator) {
  const seletor = page.getByLabel("Market results", { exact: true });
  await expect(async () => {
    await seletor.selectOption(String(quantos));
    await expect(prova).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 15_000 });
}

test("fica fora do menu, do rodapé, do sitemap e da busca", async ({ page, request }) => {
  await page.goto(ROTA.calculadora);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.locator(`a[href="${ROTA.calculadora}"]`)).toHaveCount(0);

  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).not.toContain(ROTA.calculadora);
});

test("odd justa: 1.90 contra 1.90 e 2.10 encontrada dá +5%", async ({ page }) => {
  await page.goto(ROTA.calculadora);
  await expect(resultado(page)).toContainText("Fill in the odds");

  await preencher(page, {
    "Analysed odd": "1.90",
    "Opposing odd": "1.90",
    "Odd you found": "2.10",
  });
  await expect(resultado(page)).toContainText("Value bet");
  await expect(resultado(page)).toContainText("+5.00%");
  await expect(resultado(page)).toContainText("2.00");
  await expect(resultado(page)).toContainText("5.26%");
});

// Casa escreve odd com três casas, e o campo tem de ler as três como decimal.
// Lido com as regras de valor em reais, "1.850" em `pt-BR` seria mil oitocentos
// e cinquenta; em `en-US` o ponto é o decimal e o risco muda de forma, mas é o
// mesmo: `lerOdd` não pode consultar separador de milhar nenhum.
test("odd com três casas e ponto é lida como decimal", async ({ page }) => {
  await page.goto(ROTA.calculadora);
  await preencher(page, {
    "Analysed odd": "1.850",
    "Opposing odd": "1.850",
    "Odd you found": "1.950",
  });
  await expect(resultado(page)).toContainText("No value");
  await expect(resultado(page)).toContainText("-2.50%");
});

test("odd inválida avisa no campo e não calcula", async ({ page }) => {
  await page.goto(ROTA.calculadora);
  await preencher(page, {
    "Analysed odd": "0.95",
    "Opposing odd": "1.90",
    "Odd you found": "2.10",
  });
  await expect(page.getByLabel("Analysed odd", { exact: true })).toHaveAttribute(
    "aria-invalid",
    "true"
  );
  await expect(page.getByText("Use a number greater than 1")).toBeVisible();
  await expect(resultado(page)).toContainText("Fill in the odds");
});

test("mercado de 3 resultados pede duas odds contrárias", async ({ page }) => {
  await page.goto(ROTA.calculadora);
  await escolherResultados(page, 3, page.getByLabel("Opposing odd 2", { exact: true }));
  await preencher(page, {
    "Analysed odd": "2.00",
    "Opposing odd 1": "3.40",
    "Opposing odd 2": "3.60",
    "Odd you found": "2.50",
  });
  await expect(resultado(page)).toContainText("+16.62%");
  await expect(resultado(page)).toContainText("2.14");
});

test("hold: o modo vai para o endereço e volta depois de recarregar", async ({
  page,
}) => {
  await page.goto(ROTA.calculadora);
  await page.getByRole("button", { name: "Hold", exact: true }).click();
  await expect(page).toHaveURL(/\?modo=hold$/);

  await preencher(page, {
    "Reference odd": "1.90",
    "Hold (bookmaker margin)": "4",
    "Odd you found": "2.10",
  });
  await expect(resultado(page)).toContainText("1.976");
  await expect(resultado(page)).toContainText("+6.28%");

  await page.reload();
  await expect(page.getByRole("button", { name: "Hold", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
});

test("surebet divide o valor, ou avisa quando não existe", async ({ page }) => {
  await page.goto(`${ROTA.calculadora}?modo=surebet`);
  await preencher(page, {
    "Odd for result 1": "2.10",
    "Odd for result 2": "2.10",
  });
  await expect(resultado(page)).toContainText("+5.00%");
  await expect(resultado(page).getByRole("table")).toContainText("R$50.00");

  await preencher(page, { "Odd for result 1": "1.90", "Odd for result 2": "1.90" });
  await expect(resultado(page)).toContainText("No surebet");
  await expect(resultado(page)).toContainText("105.26%");
});

test("múltiplas: exemplo, seleção nova e remoção", async ({ page }) => {
  await page.goto(`${ROTA.calculadora}?modo=multipla`);
  await page.getByText("How to use").click();
  await page.getByRole("button", { name: "Fill in the example" }).click();
  await expect(resultado(page)).toContainText("+7.29%");
  await expect(resultado(page)).toContainText("4.288");

  await page.getByRole("button", { name: "Add selection" }).click();
  await expect(
    page.getByRole("group", { name: "Selection 3", exact: true })
  ).toBeVisible();
  // Seleção vazia: a conta espera por ela.
  await expect(resultado(page)).toContainText("Fill in the odds");

  await page.getByRole("button", { name: "Remove selection 3" }).click();
  await expect(resultado(page)).toContainText("+7.29%");
});

test("a stake de Kelly sai em unidades, e a fração e a banca ficam guardadas", async ({
  page,
}) => {
  await page.goto(ROTA.calculadora);
  await preencher(page, {
    "Analysed odd": "1.90",
    "Opposing odd": "1.90",
    "Odd you found": "2.10",
  });
  // Probabilidade de 50% numa odd 2,10: Kelly inteiro de 4,55% da banca, e um
  // quarto dele, o padrão, 1,14%. Com a banca de 100u, 1,14u.
  const stake = resultado(page)
    .getByRole("heading", { name: "Recommended stake" })
    .locator("..")
    .locator("..");
  await expect(stake).toContainText("1/4 Kelly");
  await expect(stake).toContainText("1.14u");
  await expect(stake).toContainText("1.14% of bankroll");
  await expect(stake).toContainText(/R\$\s?113\.64 at 1u = R\$\s?100\.00/);

  await stake.getByRole("button", { name: "1/2" }).click();
  await expect(stake).toContainText("2.27u");
  await page.getByLabel("Bankroll", { exact: true }).fill("50");
  await expect(stake).toContainText("1.14u");
  await expect(stake).toContainText("2.27% of bankroll");

  await page.reload();
  await preencher(page, {
    "Analysed odd": "1.90",
    "Opposing odd": "1.90",
    "Odd you found": "2.10",
  });
  await expect(stake.getByRole("button", { name: "1/2" })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await expect(page.getByLabel("Bankroll", { exact: true })).toHaveValue("50");
});

test("sem valor, o Kelly manda não apostar; com valor alto demais, pede conferência", async ({
  page,
}) => {
  await page.goto(ROTA.calculadora);
  await preencher(page, {
    "Analysed odd": "1.90",
    "Opposing odd": "1.90",
    "Odd you found": "1.80",
  });
  await expect(resultado(page)).toContainText("Kelly says not to bet");
  await expect(resultado(page)).toContainText("0u");

  // EV de 50%: um quarto do Kelly dá 6,25% da banca.
  await preencher(page, { "Odd you found": "3.00" });
  await expect(resultado(page)).toContainText("6.25u");
  await expect(resultado(page)).toContainText("More than 5% of bankroll on a single bet");
});

test("hold e múltiplas também dão a stake; surebet não, porque o valor é dividido", async ({
  page,
}) => {
  await page.goto(`${ROTA.calculadora}?modo=hold`);
  await preencher(page, {
    "Reference odd": "2.00",
    "Hold (bookmaker margin)": "10",
    "Odd you found": "2.50",
  });
  // Odd justa 2,20, EV de 13,64%: Kelly inteiro de 9,09%, um quarto 2,27%.
  await expect(resultado(page)).toContainText("+13.64%");
  await expect(resultado(page)).toContainText("2.27u");

  await page.getByRole("button", { name: "Multiples", exact: true }).click();
  await page.getByText("How to use").click();
  await page.getByRole("button", { name: "Fill in the example" }).click();
  await expect(resultado(page)).toContainText("Recommended stake");

  await page.getByRole("button", { name: "Surebet", exact: true }).click();
  await preencher(page, { "Odd for result 1": "2.10", "Odd for result 2": "2.10" });
  await expect(resultado(page)).toContainText("Surebet");
  await expect(resultado(page)).not.toContainText("Recommended stake");
});

/**
 * A corrida da #495, de propósito — e é a prova que torna as outras honestas.
 *
 * Vinte execuções verdes não provam que a corrida fechou: ela perdia uma em
 * cinco, e vinte passes por sorte têm 1% de chance. Esta prova não depende de
 * sorte nenhuma, porque **cria** a janela em vez de esperar por ela.
 *
 * Duas coisas abrem a janela. O `waitUntil: "commit"` devolve o `goto` assim que
 * a navegação assenta, sem esperar os recursos — então o `<select>` já existe,
 * vindo do HTML do servidor, muito antes de o React chegar. E o atraso nos chunks
 * segura o React por um segundo e meio depois disso. É a mesma técnica de
 * `hidratacao.spec.ts`, incluindo o controle que conta os pedidos atrasados: sem
 * ele, um nome de chunk diferente numa atualização do Next deixaria esta prova
 * verde sem ter atrasado nada.
 *
 * Auditado: trocando o `escolherResultados` pelo `selectOption` nu que havia
 * antes, esta prova reprova — e reprova sempre, não uma em cinco.
 */
test("escolhe os resultados com a hidratação atrasada de propósito (#495)", async ({
  page,
}) => {
  let atrasados = 0;
  await page.route("**/_next/static/chunks/**/*.js", async (rota) => {
    atrasados++;
    await new Promise((r) => setTimeout(r, 1500));
    await rota.continue();
  });

  await page.goto(ROTA.calculadora, { waitUntil: "commit" });

  await escolherResultados(page, 3, page.getByLabel("Opposing odd 2", { exact: true }));

  expect(atrasados, "o padrão de chunk não pegou nenhum pedido").toBeGreaterThan(0);

  // E a conta chega ao fim: não basta o campo aparecer, ele tem de alimentar o
  // resultado — senão a prova passaria com a tela meio viva.
  await preencher(page, {
    "Analysed odd": "2.00",
    "Opposing odd 1": "3.40",
    "Opposing odd 2": "3.60",
    "Odd you found": "2.50",
  });
  await expect(resultado(page)).toContainText("+16.62%");
});

test("odd justa vai até 8 resultados", async ({ page }) => {
  await page.goto(ROTA.calculadora);
  // Conta as opções, que é o teto do seletor — e não é espera: elas vêm no HTML
  // do servidor. Quem espera a tela reagir é o `escolherResultados` abaixo.
  const seletor = page.getByLabel("Market results", { exact: true });
  await expect(seletor.locator("option")).toHaveCount(7);
  await escolherResultados(page, 8, page.getByLabel("Opposing odd 7", { exact: true }));

  // Oito resultados a 8,00 somam exatamente 100%: sem margem, a odd justa é
  // a própria 8,00, e 9,00 encontrada dá 12,5% de valor.
  await preencher(page, { "Analysed odd": "8" });
  for (let i = 1; i <= 7; i++) await preencher(page, { [`Opposing odd ${i}`]: "8" });
  await preencher(page, { "Odd you found": "9" });
  await expect(resultado(page)).toContainText("+12.50%");
  await expect(resultado(page)).toContainText("0.00%");
});

test("surebet vai até 4 resultados", async ({ page }) => {
  await page.goto(`${ROTA.calculadora}?modo=surebet`);
  const seletor = page.getByLabel("Market results", { exact: true });
  await expect(seletor.locator("option")).toHaveCount(3);
  await escolherResultados(page, 4, page.getByLabel("Odd for result 4", { exact: true }));

  // Quatro resultados a 4,20 somam 95,24%: R$ 25,00 em cada, 5% de lucro.
  for (let i = 1; i <= 4; i++) await preencher(page, { [`Odd for result ${i}`]: "4.20" });
  await expect(resultado(page)).toContainText("+5.00%");
  await expect(resultado(page).getByRole("table").locator("tbody tr")).toHaveCount(4);
  await expect(resultado(page).getByRole("table")).toContainText("R$25.00");
});

test("a odd se arruma enquanto se digita e fica com duas ou três casas ao sair", async ({
  page,
}) => {
  await page.goto(ROTA.calculadora);
  const analisada = page.getByLabel("Analysed odd", { exact: true });
  const contraria = page.getByLabel("Opposing odd", { exact: true });

  // Ponto e vírgula chegam os dois ao decimal do locale, letra não entra, e a
  // quarta casa não cabe. O sinal que o campo escreve é o mesmo que fica ao
  // sair dele — era isso que a #224 quase quebrou, com a vírgula datilografada
  // em `digitandoDecimal` e `formatarOddExata` já em `en-US`.
  await analisada.pressSequentially("1.8a756");
  await expect(analisada).toHaveValue("1.875");
  // Enter passa para o próximo campo, e sair do campo fecha o formato.
  await analisada.press("Enter");
  await expect(contraria).toBeFocused();
  await expect(analisada).toHaveValue("1.875");

  await contraria.pressSequentially("2");
  await contraria.press("Tab");
  await expect(contraria).toHaveValue("2.00");

  // Três casas com zero no fim viram duas: 1.850 é 1.85.
  await analisada.fill("1.850");
  await analisada.blur();
  await expect(analisada).toHaveValue("1.85");

  // Em reais, o milhar aparece ao sair.
  await page.getByRole("button", { name: "Surebet", exact: true }).click();
  const investimento = page.getByLabel("Total investment (BRL)", { exact: true });
  await investimento.fill("1000");
  await investimento.blur();
  await expect(investimento).toHaveValue("1,000.00");
});

test("com a referência completa, a odd justa aparece antes da odd encontrada", async ({
  page,
}) => {
  await page.goto(ROTA.calculadora);
  await preencher(page, { "Analysed odd": "1.90", "Opposing odd": "1.90" });
  await expect(resultado(page)).toContainText("Missing the odd you found");
  await expect(resultado(page)).toContainText("2.00");
  // E ao lado do campo da odd encontrada, para comparar de olho.
  await expect(
    page.getByRole("region", { name: "Bet details" }).getByText("2.000", { exact: true })
  ).toBeVisible();

  await preencher(page, { "Odd you found": "2.10" });
  await expect(resultado(page)).toContainText("+5.00%");

  await page.getByRole("button", { name: "Clear" }).click();
  await expect(page.getByLabel("Analysed odd", { exact: true })).toHaveValue("");
  await expect(resultado(page)).toContainText("Fill in the odds");
});

test("a lista diz só quantos resultados o mercado tem", async ({ page }) => {
  await page.goto(ROTA.calculadora);
  const opcoes = await page
    .getByLabel("Market results", { exact: true })
    .locator("option")
    .allTextContents();
  expect(opcoes.slice(0, 2)).toEqual(["2 results", "3 results"]);
});

// Os campos aceitam três casas. Com a odd justa em duas, 2,781 aparecia como
// "2,78", e a tela dizia "Sem valor" para 2,78 e "tem valor acima de 2,78".
test("a odd justa sai com três casas, e 2.78 contra 2.781 não tem valor", async ({
  page,
}) => {
  await page.goto(ROTA.calculadora);
  await escolherResultados(page, 3, page.getByLabel("Opposing odd 2", { exact: true }));
  await preencher(page, {
    "Analysed odd": "2.62",
    "Opposing odd 1": "3.80",
    "Opposing odd 2": "2.40",
    "Odd you found": "2.78",
  });
  await expect(resultado(page)).toContainText("No value");
  await expect(resultado(page)).toContainText("above 2.781");
  await expect(resultado(page)).not.toContainText("above 2.78.");
});

test("hold mostra a margem e o payout", async ({ page }) => {
  await page.goto(`${ROTA.calculadora}?modo=hold`);
  await preencher(page, {
    "Reference odd": "2.00",
    "Hold (bookmaker margin)": "10",
    "Odd you found": "2.50",
  });
  await expect(resultado(page)).toContainText("2.200");
  await expect(resultado(page)).toContainText("10.00%");
  await expect(resultado(page)).toContainText("90.9%");
});

test("surebet arredonda as apostas e mostra o lucro garantido e o máximo", async ({
  page,
}) => {
  await page.goto(`${ROTA.calculadora}?modo=surebet`);
  await preencher(page, { "Odd for result 1": "2.08", "Odd for result 2": "2.02" });
  await expect(resultado(page)).toContainText("R$2.47");

  await page.getByRole("button", { name: "R$5", exact: true }).click();
  const linhas = resultado(page).getByRole("table").locator("tbody tr");
  await expect(linhas.nth(0)).toContainText("R$50.00");
  await expect(linhas.nth(1)).toContainText("R$50.00");
  // Sai o primeiro, volta 104; sai o segundo, 101. Garantido é o menor.
  await expect(resultado(page)).toContainText(/Guaranteed profit of R\$\s?1\.00/);
  await expect(resultado(page)).toContainText(/up to R\$\s?4\.00/);
});

test("surebet que o arredondamento come tem a própria mensagem", async ({ page }) => {
  await page.goto(`${ROTA.calculadora}?modo=surebet`);
  // 2,001 e 2,000 somam 99,98%: existe. Com R$ 10, as apostas de R$ 5,00
  // voltam 10,01 e 10,00, e não sobra lucro.
  await preencher(page, {
    "Odd for result 1": "2.001",
    "Odd for result 2": "2.000",
    "Total investment (BRL)": "10",
  });
  await expect(resultado(page)).toContainText("Surebet with no profit");
  await expect(resultado(page)).toContainText("the surebet exists");
  await expect(resultado(page)).not.toContainText("has to come in below 100%");
});

test("no celular, o resumo aparece logo depois dos campos e leva ao resultado", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(ROTA.calculadora);
  await preencher(page, {
    "Analysed odd": "1.90",
    "Opposing odd": "1.90",
    "Odd you found": "2.10",
  });
  const resumo = page.getByRole("button", { name: /\+5\.00% value · 1\.14u/ });
  await expect(resumo).toBeVisible();
  await resumo.click();
  await expect(resultado(page).getByText("Recommended stake")).toBeInViewport();

  // No computador o resultado já está ao lado, e o resumo não aparece.
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(resumo).toBeHidden();
});

for (const tema of ["claro", "escuro"] as const) {
  test(`nenhum texto abaixo do contraste mínimo no tema ${tema}`, async ({ browser }) => {
    // Três auditorias de contraste na mesma página passam dos 30 s padrão.
    test.setTimeout(90_000);
    const contexto = await browser.newContext({ reducedMotion: "reduce" });
    const page = await contexto.newPage();
    await page.addInitScript((v) => localStorage.setItem("geogetips-tema", v), tema);

    // Com aposta de valor, sem valor e com erro no campo, para medir as três cores.
    await page.goto(ROTA.calculadora, { waitUntil: "networkidle" });
    await preencher(page, {
      "Analysed odd": "1.90",
      "Opposing odd": "1.90",
      "Odd you found": "2.10",
    });
    await page.getByText("How to use").click();
    const comoUsar = await textosSemContraste(page);
    conferirQueMediu(comoUsar, "calculadora [como usar]");
    expect(comoUsar.falhas).toEqual([]);

    await preencher(page, { "Odd you found": "1.80" });
    await expect(resultado(page)).toContainText("No value");
    await preencher(page, { "Analysed odd": "0.5" });
    const semValor = await textosSemContraste(page);
    conferirQueMediu(semValor, "calculadora [sem valor]");
    expect(semValor.falhas).toEqual([]);

    await page.getByRole("button", { name: "Surebet", exact: true }).click();
    await preencher(page, { "Odd for result 1": "2.10", "Odd for result 2": "2.10" });
    const surebet = await textosSemContraste(page);
    conferirQueMediu(surebet, "calculadora [surebet]");
    expect(surebet.falhas).toEqual([]);
    await contexto.close();
  });
}
