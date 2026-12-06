import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { escolherMoeda } from "./ajudantes";
import { ROTA } from "./rotas";

/**
 * Baixar o recorte do feed em CSV (#69).
 *
 * O formato está em lib/csv.test.ts. Aqui: o arquivo sai, com o nome do
 * recorte, e traz o filtro inteiro — não só o que está desenhado na tela.
 */

test("baixa o recorte do filtro, com o nome dele", async ({ page }) => {
  await page.goto(`${ROTA.apostas}?resultado=green`);
  const botao = page.getByRole("button", { name: "Download CSV" });
  await expect(botao).toBeEnabled({ timeout: 15_000 });

  const [download] = await Promise.all([page.waitForEvent("download"), botao.click()]);
  expect(download.suggestedFilename()).toMatch(/^geogetips-[a-z0-9]+-green\.csv$/);

  const texto = readFileSync(await download.path(), "utf8");
  // BOM: sem ele o Excel abre os acentos quebrados.
  expect(texto.charCodeAt(0)).toBe(0xfeff);
  const [cabecalho, ...linhas] = texto.slice(1).trimEnd().split("\r\n");
  // O cabeçalho do CSV continua em português, e de propósito: ele é o
  // `CABECALHO` de `src/lib/csv.ts`, que a #151 ainda não trouxe para a camada
  // de texto. A troca em lote da #218 o pegou por descuido, e isto é o que
  // sobra dela — a planilha que o Excel abre não é tela.
  expect(cabecalho.startsWith("Data;Esporte;Adm;Partida;Tip;Casa;Odd")).toBe(true);
  for (const linha of linhas) expect(linha).toContain(";GREEN;");

  // O mesmo número que o resumo do filtro mostra.
  const greens = await page
    .getByText("Green / Red", { exact: true })
    .locator("..")
    .locator("span")
    .first()
    .textContent();
  expect(linhas).toHaveLength(Number(greens?.replace(/\D/g, "")));
});

/**
 * O cabeçalho diz em que moeda o arquivo está, e acompanha o seletor (#242).
 *
 * A prova é de IGUALDADE com o que a pessoa escolheu, e não de forma: o
 * defeito era um cabeçalho que afirmava real num arquivo em outra moeda, e
 * uma asserção que só cobrasse "tem três letras entre parênteses" passaria
 * com ele.
 *
 * Em tela, porque é aqui que o estado existe: o cabeçalho sai de
 * `apostasParaCsv`, mas quem lhe passa a moeda é a página, e era exatamente
 * essa passagem que faltava. `csv.test.ts` cobre a função; este cobre o fio.
 */
test("o cabeçalho do CSV diz a moeda escolhida", async ({ page }) => {
  await page.goto(`${ROTA.apostas}?resultado=green`);
  const botao = page.getByRole("button", { name: "Download CSV" });
  await expect(botao).toBeEnabled({ timeout: 15_000 });

  async function cabecalhoBaixado() {
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      botao.click(),
    ]);
    const texto = readFileSync(await download.path(), "utf8");
    return texto.slice(1).split("\r\n")[0];
  }

  // O padrão do grupo. "R$" sumiu do arquivo na #242: código, não símbolo.
  const emReal = await cabecalhoBaixado();
  expect(emReal).toContain("Valor (BRL)");
  expect(emReal).toContain("Lucro (BRL)");
  expect(emReal).not.toContain("R$");

  await escolherMoeda(page, "EUR");
  await expect(botao).toBeEnabled({ timeout: 15_000 });

  const emEuro = await cabecalhoBaixado();
  expect(emEuro).toContain("Valor (EUR)");
  expect(emEuro).toContain("Lucro (EUR)");
  expect(emEuro).not.toContain("BRL");

  // As colunas em unidade não levam moeda, nos dois arquivos: unidade é
  // razão, e não dinheiro.
  for (const cab of [emReal, emEuro]) {
    expect(cab).toContain("Unidades apostadas");
    expect(cab).toContain("Lucro em unidades");
  }
});

test("sem aposta no filtro, não há o que baixar", async ({ page }) => {
  await page.goto(`${ROTA.apostas}?q=zzzz-nada-aqui`);
  await expect(page.getByText("No bets match the filters.")).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.getByRole("button", { name: "Download CSV" })).toBeDisabled();
});
