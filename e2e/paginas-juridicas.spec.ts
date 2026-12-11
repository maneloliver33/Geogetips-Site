import { expect, test } from "@playwright/test";
import { ROTA } from "./rotas";

/**
 * As duas páginas jurídicas na tela (#312).
 *
 * ## Por que de tela, tendo os testes de unidade
 *
 * `src/texto/juridico.test.ts` confere o dicionário e `src/lib/juridico.test.ts`
 * confere as chaves contra o código. Nenhum dos dois sabe se a página **existe**
 * — os dois passariam inteiros com as rotas fora do `SLUG`, que é exatamente o
 * estado em que o site estava hoje de manhã: o texto não existia, e nada
 * acusava, porque não havia texto para acusar.
 *
 * Aqui é o outro lado: o documento responde num endereço, aparece pintado, e o
 * rodapé leva até ele de qualquer tela.
 *
 * ## As frases são datilografadas, como em toda suíte daqui
 *
 * Nada importa de `src/`. Num documento jurídico isso pesa mais que no resto do
 * site: se o teste lesse o dicionário, mudar a política e o teste de uma vez
 * ficaria verde — e "a política mudou e ninguém viu" é o defeito que uma página
 * de compromisso não pode ter.
 *
 * ## O que já está coberto por outro teste, e não se repete aqui
 *
 * O bloco de conformidade. `conformidade-na-tela.spec.ts` percorre
 * `Object.keys(ROTA)`, então as duas rotas novas entraram naquela trava no
 * instante em que entraram no mapa — com as oito frases cobradas uma a uma. É
 * o motivo pelo qual acrescentar rota ao mapa importa mais que acrescentá-la a
 * qualquer uma das outras listas.
 */

/** As cinco chaves, datilografadas. Divergir daqui é a política mentindo. */
const CHAVES = [
  "geogetips-tema",
  "geogetips:unidade",
  "geogetips:modo-valor",
  "geogetips:moeda",
  "geogetips:kelly",
] as const;

const PAGINAS = [
  { chave: "termos" as const, caminho: ROTA.termos, titulo: "Terms of Use" },
  { chave: "privacidade" as const, caminho: ROTA.privacidade, titulo: "Privacy Policy" },
];

for (const { chave, caminho, titulo } of PAGINAS) {
  test(`${chave} responde e diz o próprio nome no <h1>`, async ({ page }) => {
    const resposta = await page.goto(caminho);
    expect(resposta?.status(), `${caminho} não respondeu 200`).toBe(200);
    await expect(page.locator("h1")).toHaveText(titulo);
  });

  test(`${chave} diz quando foi atualizada`, async ({ page }) => {
    await page.goto(caminho);
    // Documento jurídico sem data é documento que ninguém sabe se mudou.
    await expect(page.getByText(/Last updated: \d{1,2} \w+ \d{4}/)).toBeVisible();
  });

  test(`${chave} dá um endereço para quem precisar responder`, async ({ page }) => {
    await page.goto(caminho);
    await expect(page.getByRole("link", { name: "contact@geogetips.com" }).first()).toBeVisible();
  });

  test(`${chave} está em inglês, sem acento sobrando`, async ({ page }) => {
    await page.goto(caminho);
    const texto = (await page.locator("main, body").first().innerText()).replace(
      /GeogeTips/g,
      ""
    );
    // O controle positivo: sem ele, uma página vazia passaria.
    expect(texto.length, `${caminho} veio quase vazia`).toBeGreaterThan(1500);
    expect(texto, `acento em ${caminho}`).not.toMatch(/[À-ÿ]/);
  });
}

test("o rodapé leva às duas, a partir de outra tela", async ({ page }) => {
  await page.goto(ROTA.painel);
  const rodape = page.locator("footer");

  await rodape.getByRole("link", { name: "Terms" }).click();
  await expect(page).toHaveURL(new RegExp(`${ROTA.termos}$`));

  await page.locator("footer").getByRole("link", { name: "Privacy" }).click();
  await expect(page).toHaveURL(new RegExp(`${ROTA.privacidade}$`));
});

test("a privacidade lista as cinco chaves, uma a uma, visíveis", async ({ page }) => {
  await page.goto(ROTA.privacidade);

  for (const chave of CHAVES) {
    // Visível, e não só presente: a pessoa vai procurar este nome nas
    // configurações do navegador, caractere a caractere.
    await expect(page.getByText(chave, { exact: true }), `falta ${chave}`).toBeVisible();
  }

  // E diz quantas são, por extenso — a frase que envelhece se alguém
  // acrescentar uma sexta sem reler o texto.
  await expect(page.getByText("five small settings")).toBeVisible();
});

test("a privacidade afirma as três ausências, na tela", async ({ page }) => {
  await page.goto(ROTA.privacidade);
  const corpo = page.locator("body");

  await expect(corpo.getByText("no cookies", { exact: false }).first()).toBeVisible();
  await expect(
    corpo.getByText("no analytics and no third-party trackers", { exact: false }).first()
  ).toBeVisible();
  await expect(
    corpo.getByText("no fonts, no scripts, no pixels", { exact: false }).first()
  ).toBeVisible();
});

test("os termos mandam quem precisa de ajuda ao canal do Reino Unido", async ({ page }) => {
  await page.goto(ROTA.termos);
  // Duas vezes na página: na seção dos links de fora e na de pedir ajuda. As
  // duas têm de ir ao mesmo lugar — foi um par rótulo/destino divergente que
  // criou a #307.
  const links = page.locator("main a, body a").filter({ hasText: "BeGambleAware" });
  const quantos = await links.count();
  expect(quantos, "nenhum link do BeGambleAware nos termos").toBeGreaterThan(0);
  for (let i = 0; i < quantos; i += 1) {
    await expect(links.nth(i)).toHaveAttribute("href", /begambleaware\.org/);
  }
});

test("a âncora de uma seção leva ao lugar certo", async ({ page }) => {
  // Quem cita uma política cita uma seção. Âncora quebrada transforma a
  // citação num link para o alto da página.
  await page.goto(`${ROTA.privacidade}#cookies`);
  await expect(page.locator("#cookies")).toBeVisible();
  await expect(page.locator("#cookies").getByRole("heading")).toHaveText("Cookies");
});

test("num telefone de 375 px as duas cabem, sem barra lateral", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });

  for (const { caminho } of PAGINAS) {
    await page.goto(caminho);
    const estoura = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
    );
    expect(estoura, `${caminho} estoura a largura em 375 px`).toBe(false);
  }
});
