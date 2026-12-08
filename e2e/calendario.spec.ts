import { expect, type Page, test } from "@playwright/test";
import { comUnidadeDe, dataDoRotulo, verEmDinheiro } from "./ajudantes";
import { dentro, ROTA } from "./rotas";

/**
 * O calendário de lucro por dia do Painel (#67).
 *
 * A grade e as somas estão em lib/calendario.test.ts. Aqui: os dias fecham com
 * o total do mês, o clique num dia abre o feed com as apostas dele, e o
 * intervalo do Painel apaga os dias de fora. O contraste das células entra na
 * auditoria do Painel em tema.spec.ts, nos dois temas.
 */

const calendario = (page: Page) => page.getByRole("region", { name: "Profit by day" });

/**
 * "+12.34u" → 12.34, com sinal.
 *
 * A tela fala em unidade desde a #186. A prova continua sendo a mesma — os
 * dias fecham com o total do mês —, só na linguagem em que a tela escreve.
 *
 * O separador virou o do `en-US` na #224: milhar com vírgula, decimal com
 * ponto. Daí o `[\d,]+\.\d{2}` e o `replace` de uma linha só — antes era o
 * contrário, e tirar o ponto antes de trocar a vírgula era a ordem que fazia
 * "12.345,67" chegar inteiro.
 */
function valor(texto: string): number {
  const m = texto.match(/([+-])?([\d,]+\.\d{2})u/);
  if (!m) throw new Error(`sem valor em "${texto}"`);
  const n = Number(m[2].replace(/,/g, ""));
  return m[1] === "-" ? -n : n;
}

test("os dias somam o total do mês", async ({ page }) => {
  await page.goto(ROTA.painel);
  const dias = calendario(page).getByRole("link");
  await expect(dias.first()).toBeVisible({ timeout: 15_000 });

  const rotulos = await dias.evaluateAll((els) =>
    els.map((e) => e.getAttribute("aria-label") ?? "")
  );
  const soma = rotulos.reduce((acc, r) => acc + valor(r), 0);
  const total = await calendario(page)
    .getByText(/^Total for /)
    .textContent();
  /*
   * A soma fecha com o total dentro do arredondamento da própria tela.
   *
   * Não é folga arbitrária: cada dia é escrito com duas casas em UNIDADE, e
   * com 1u = R$ 100 isso significa arredondar de meio em meio real. Cada dia
   * carrega até 0,005u de erro, e somá-los acumula. Em reais o mesmo teste
   * fechava na casa do centavo porque duas casas ali são cem vezes mais finas.
   *
   * O que continua sendo provado é o que importa: nenhum dia sumiu, nenhum
   * entrou duas vezes, e o total não foi calculado por outro caminho.
   */
  const folga = 0.005 * rotulos.length;
  expect(Math.abs(soma - valor(total ?? ""))).toBeLessThanOrEqual(folga);
});

/**
 * O resumido do celular é o mesmo número que o nome acessível diz (#252).
 *
 * A célula abaixo de `lg` recebia `converter(dia.lucro)`, a escala de dinheiro,
 * e escrevia o resumido dela; o valor cheio e o nome acessível saem de
 * `formatarValorComSinal`, que em modo unidade — o padrão da tela desde a #193
 * — escreve unidade. Medido antes do conserto, em 375 px: a célula dizia `+5`
 * onde o rótulo dizia `+0.04u`, e `+502` onde ele dizia `+5.02u`. O "k" piorava
 * o retrato: o limiar `inteiro < 1000` de `compacto` é mil na MOEDA, que em
 * unidade são dez unidades, então um dia de R$ 1.200 virava `+1.2k` ao lado de
 * `+12.00u`.
 *
 * ## Por que o viewport muda aqui
 *
 * Porque a suíte roda em Desktop Chrome, acima de `lg`, e lá este `span` **não
 * entra na página** — é por isso que nada pegou. O docblock de
 * `unidade-e-cor.spec.ts` registra a mesma lacuna pelo outro lado.
 *
 * ## Por que a prova é uma relação, e não um número
 *
 * Porque o que se afirma é que as duas escritas são o MESMO número: o resumido
 * cabe na folga da própria abreviação que ele faz (meia unidade no ramo
 * inteiro, meio milhar no ramo do "k"). Datilografar `+5` prenderia o mock, e
 * a tolerância assinada pega também a troca de sinal.
 */
test("no celular, o resumido do dia é o número que o nome acessível diz", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(ROTA.painel);

  const dias = calendario(page).getByRole("link");
  await expect(dias.first()).toBeVisible({ timeout: 15_000 });

  const pares = await dias.evaluateAll((els) =>
    els.map((e) => ({
      aria: e.getAttribute("aria-label") ?? "",
      // O `span` que só existe abaixo de `lg`: é ele que carrega o resumido.
      resumido:
        [...e.querySelectorAll("span")]
          .find((s) => s.className.includes("lg:hidden"))
          ?.textContent?.trim() ?? "",
    }))
  );

  // Vacuidade: sem dia nenhum, as asserções abaixo não medem nada.
  expect(pares.length).toBeGreaterThan(0);

  for (const { aria, resumido } of pares) {
    const naFrase = valor(aria);

    const m = resumido.match(/^([+-]?)([\d,]+(?:\.\d)?)(k?)$/);
    expect(m, `resumido fora de forma: "${resumido}" (rótulo: "${aria}")`).not.toBeNull();
    const bruto = Number((m?.[2] ?? "").replace(/,/g, ""));
    const emK = m?.[3] === "k";
    const naCelula = (m?.[1] === "-" ? -1 : 1) * bruto * (emK ? 1000 : 1);

    // A folga é a da abreviação: inteiro arredonda de meia em meia unidade, e
    // o ramo do "k" escreve décimos de milhar.
    const folga = emK ? 50 : 0.5;
    expect(
      Math.abs(naCelula - naFrase),
      `"${resumido}" na célula e "${aria}" no rótulo não são o mesmo número`
    ).toBeLessThanOrEqual(folga);
  }
});

test("tocar num dia abre o feed com as apostas dele", async ({ page }) => {
  await page.goto(ROTA.painel);
  const dia = calendario(page).getByRole("link").first();
  await expect(dia).toBeVisible({ timeout: 15_000 });
  const rotulo = (await dia.getAttribute("aria-label")) ?? "";
  const { texto: data, iso } = dataDoRotulo(rotulo);
  const apostas = Number(rotulo.match(/from (\d+) bets?/)?.[1]);

  await dia.click();
  await expect(page).toHaveURL(dentro("apostas", `\\?.*de=${iso}&ate=${iso}`));
  await expect(page.getByText(`(on ${data})`)).toBeVisible();
  await expect(
    page.getByRole("button", { name: new RegExp(`${data}.*\\(${apostas} bets?\\)`) })
  ).toBeVisible();
});

test("com intervalo no Painel, os dias de fora ficam sem cor", async ({ page }) => {
  await page.goto(ROTA.painel);
  const primeiro = calendario(page).getByRole("link").first();
  await expect(primeiro).toBeVisible({ timeout: 15_000 });
  const { iso } = dataDoRotulo((await primeiro.getAttribute("aria-label")) ?? "");

  await page.goto(`${ROTA.painel}?de=${iso}&ate=${iso}`);
  await expect(calendario(page).locator(`td[data-dia="${iso}"]`)).not.toHaveAttribute(
    "data-fora",
    /.*/
  );
  await expect(calendario(page).locator("td[data-fora]").first()).toBeVisible();
  await expect(calendario(page)).toContainText(
    "outside the chosen period appear without colour"
  );
});

/**
 * O resumido do dia cabe na célula, com a unidade grande (#234).
 *
 * ## Por que a prova é de tela
 *
 * Porque o que estoura é **largura**, e largura não existe fora do navegador.
 * `calendario.test.ts` prende o orçamento em caracteres — cinco —, que é o que
 * `compacto` controla; quanto cada caractere mede na fonte, no tamanho e na
 * célula daquele viewport, só a tela sabe. As duas provas são necessárias: o
 * teste de unidade pega degrau novo que escreva demais, e este pega mudança de
 * fonte, de padding ou de grade que encolha a célula.
 *
 * ## Por que 375 px e 1u = R$ 100.000
 *
 * É a medição que abriu a issue. Nessa combinação o calendário escrevia
 * `+271.5k` numa célula de 28 px de área útil — 23 px para fora, mais da
 * metade do texto, e sem reticências que avisassem do corte.
 *
 * ## Por que a asserção varre, e não datilografa
 *
 * Porque o defeito não é um texto: é a relação entre o que a célula escreve e
 * o espaço que ela tem. Afirmar `+272k` prenderia o mock, e um mock novo
 * deixaria a prova vermelha por um motivo que não é o dela.
 *
 * O `.sr-only` fica de fora de propósito: ele é largura 1 por definição, e só
 * existe para quem não vê a tela.
 */
test("no celular, com a unidade grande, nenhuma célula corta o resumido", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(ROTA.painel);
  await comUnidadeDe(page, "100,000");
  await verEmDinheiro(page);

  const grade = calendario(page);
  await expect(grade.getByRole("link").first()).toBeVisible({ timeout: 15_000 });

  const cortados = await grade.evaluate((regiao) =>
    [...regiao.querySelectorAll("*")]
      .filter(
        (e) =>
          !e.classList.contains("sr-only") &&
          e.scrollWidth - e.clientWidth > 1 &&
          getComputedStyle(e).overflowX === "hidden"
      )
      .map((e) => ({
        texto: (e.textContent ?? "").trim().slice(0, 20),
        util: e.clientWidth,
        sobra: e.scrollWidth - e.clientWidth,
      }))
  );

  expect(cortados, JSON.stringify(cortados)).toEqual([]);
});
