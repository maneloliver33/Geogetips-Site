import { expect, test } from "@playwright/test";
import { verEmDinheiro } from "./ajudantes";
import { ROTA } from "./rotas";

/**
 * Os dois defeitos que mexiam com número na tela, achados na varredura.
 *
 * Nenhum dos dois quebrava nada: a unidade digitada com ponto de milhar
 * simplesmente mostrava o site cem vezes menor, e a busca simplesmente
 * escondia metade das apostas do time procurado. É o tipo de defeito que só
 * aparece quando alguém usa.
 */

test("unidade digitada com separador de milhar vale mil, não um", async ({ page }) => {
  await page.goto(ROTA.painel);
  await verEmDinheiro(page);
  const campo = page.getByLabel("Value of 1 unit in BRL");
  await expect(campo).toBeVisible({ timeout: 15_000 });

  // A vírgula é o milhar do `en-US`, e é o que a recusa do campo manda usar
  // ("thousands can be grouped, as in 1,000"). Era ponto até a #224, quando o
  // site escrevia número em português — e a frase de ajuda, já em inglês,
  // mandava usar vírgula, que o campo lia como **um**. Esta prova é a ponta de
  // tela daquele defeito: o que a ajuda diz, o campo tem de aceitar.
  await campo.fill("1,000");
  await campo.blur();

  // O que ficou guardado é o que vale para todas as telas.
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("geogetips:unidade")))
    .toBe("1000");
  // E o campo devolve o número escrito como o site escreve.
  await expect(campo).toHaveValue("1,000");
});

test("unidade fora dos limites é recusada, e a tela diz", async ({ page }) => {
  await page.goto(ROTA.painel);
  await verEmDinheiro(page);
  const campo = page.getByLabel("Value of 1 unit in BRL");
  await expect(campo).toBeVisible({ timeout: 15_000 });

  await campo.fill("99999999999");
  await campo.blur();

  await expect(page.getByText(/Value not accepted/)).toBeVisible();
  await expect(campo).toHaveValue("100");
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("geogetips:unidade")))
    .toBeNull();
});

test("a busca acha o time escrito com e sem acento", async ({ page }) => {
  await page.goto(ROTA.apostas);
  const busca = page.getByLabel("Search bets");
  await expect(busca).toBeVisible({ timeout: 15_000 });

  const cartoes = page.getByRole("button", { name: /^View details: / });
  const semAcento = (t: string) =>
    t
      .normalize("NFD")
      // U+0300–U+036F é a faixa das marcas de acentuação combinantes, que o
      // `normalize("NFD")` da linha de cima acabou de separar da letra. Tirá-las
      // é o que faz "São Paulo" casar com quem digitou "Sao Paulo".
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase();

  /**
   * Espera o recorte assentar antes de contar.
   *
   * A busca é adiada em 250 ms de propósito, então logo depois de digitar ainda
   * estão na tela os cartões da busca anterior — contar ali dava 11, o feed
   * inteiro, e o teste falhava sozinho de vez em quando. O sinal de que o
   * recorte chegou é todo cartão visível casar com o termo.
   */
  const procurar = async (termo: string) => {
    await busca.fill(termo);
    const alvo = semAcento(termo);
    await expect
      .poll(
        async () => {
          const rotulos = await cartoes.evaluateAll((els) =>
            els.map((e) => e.getAttribute("aria-label") ?? "")
          );
          return rotulos.length > 0 && rotulos.every((r) => semAcento(r).includes(alvo));
        },
        { timeout: 8000 }
      )
      .toBe(true);
    return cartoes.count();
  };

  // O mesmo time, escrito das duas formas, tem de dar a mesma lista.
  expect(await procurar("Milão")).toBe(await procurar("milao"));
  expect(await procurar("MILAO")).toBe(await procurar("milão"));
});
