import { expect, type Page, test } from "@playwright/test";
import { ROTA } from "./rotas";

/**
 * A caixa vermelha fala inglês, e fala a frase certa para cada causa (#176).
 *
 * ## Por que este arquivo não existia, e por isso o defeito viveu
 *
 * O docblock de `src/texto/avisos.ts` dizia, até hoje:
 *
 * > `AvisoErro` só aparece quando a leitura da planilha falha, e o build da
 * > suíte roda com `NEXT_PUBLIC_USE_MOCK=1`, que nunca falha.
 *
 * Era verdade, e era a razão de catorze frases em português terem atravessado
 * a virada para inglês sem ninguém ver. A tela da falha era o único pedaço do
 * site que nenhuma conferência alcançava: o modo demonstração não falha, e
 * falhar de verdade pede planilha quebrada.
 *
 * O que destrava é que a falha **não precisa vir da planilha**. Os dois hooks
 * buscam pela rede, sempre — não há atalho de mock no cliente, o mock mora na
 * rota. Então `page.route` fabrica a resposta, e as sete frases passam a ser
 * medidas na tela pintada, que é onde elas vivem.
 *
 * ## As frases são datilografadas aqui, de propósito
 *
 * Mesmo princípio de `e2e/rotas.ts`: se este arquivo importasse
 * `src/texto/avisos.ts`, a suíte conferiria o site contra ele mesmo, e trocar
 * a frase nos dois lados de uma vez ficaria verde. Datilografadas, elas valem
 * como afirmação independente — e foi justamente uma afirmação independente
 * que faltou por meses.
 */

/** O título, que fica logo acima da mensagem. Uma cópia só, usada em tudo. */
const TITULO = "Could not read the spreadsheet";

/**
 * Causa → a frase que tem de aparecer.
 *
 * `configuracao` divide a frase com `instavel`, por decisão: não há nada que
 * quem visita possa apurar sobre o JSON da credencial do servidor. A decisão
 * está presa em `src/texto/avisos.test.ts`; aqui ela aparece como as duas
 * entradas levando ao mesmo texto, e é bom que apareça.
 */
const FRASES = [
  {
    causa: { causa: "instavel" },
    frase: "It did not answer this time. Trying again usually works.",
  },
  {
    causa: { causa: "configuracao" },
    frase: "It did not answer this time. Trying again usually works.",
  },
  {
    causa: { causa: "indisponivel" },
    frase: "It is not shared for reading, so there is nothing to show yet.",
  },
  {
    causa: { causa: "cabecalho" },
    frase: "Its columns are not in a shape the site can read.",
  },
  {
    causa: { causa: "mes-ausente", aba: "Janeiro25" },
    frase: "There is no sheet for January 2025 in it yet.",
  },
  {
    causa: { causa: "mes-desconhecido" },
    frase: "That is not a month the spreadsheet keeps.",
  },
];

/** Faz a rota de apostas responder 503 com a causa, como a rota real responde. */
async function comFalhaDe(page: Page, causa: unknown) {
  await page.route("**/api/bets**", (rota) =>
    rota.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ success: false, isMock: false, causa }),
    })
  );
}

test.describe("a tela da falha de leitura", () => {
  for (const { causa, frase } of FRASES) {
    test(`escreve a frase de "${causa.causa}"`, async ({ page }) => {
      await comFalhaDe(page, causa);
      await page.goto(ROTA.painel);

      const caixa = page.getByRole("alert").filter({ hasText: TITULO });
      await expect(caixa).toBeVisible();
      await expect(caixa).toContainText(frase);
    });
  }

  test("escreve a frase genérica quando a resposta não diz nada que se entenda", async ({
    page,
  }) => {
    // Proxy, HTML de erro de borda, corpo vazio: a tela precisa de uma frase, e
    // a única honesta é a de instabilidade. Sem este teste, o caminho de
    // fallback de `causaDaResposta` passaria a vida sem ser pintado.
    await page.route("**/api/bets**", (rota) =>
      rota.fulfill({ status: 503, contentType: "text/html", body: "<html>502</html>" })
    );
    await page.goto(ROTA.painel);

    const caixa = page.getByRole("alert").filter({ hasText: TITULO });
    await expect(caixa).toBeVisible();
    await expect(caixa).toContainText("It did not answer this time.");
  });

  test("escreve a frase de rede quando a busca não chega a responder", async ({
    page,
  }) => {
    // `semServidor` é o único código que `src/lib` nunca emite: quem o produz
    // são os dois hooks, no `catch` da rede. `abort` é o que o reproduz.
    await page.route("**/api/bets**", (rota) => rota.abort());
    await page.goto(ROTA.painel);

    const caixa = page.getByRole("alert").filter({ hasText: TITULO });
    await expect(caixa).toBeVisible();
    await expect(caixa).toContainText("Could not reach the server.");
  });

  test("o histórico também fala inglês, pela outra rota", async ({ page }) => {
    // `useResumoMensal` é a outra metade: era uma cópia das mesmas linhas, e
    // vê-las divergirem seria defeito. A rota é `/api/resumo`.
    await page.route("**/api/resumo**", (rota) =>
      rota.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({
          success: false,
          isMock: false,
          causa: { causa: "indisponivel" },
        }),
      })
    );
    await page.goto(ROTA.historico);

    const caixa = page.getByRole("alert").filter({ hasText: TITULO });
    await expect(caixa).toBeVisible();
    await expect(caixa).toContainText("It is not shared for reading");
  });

  test("nenhuma das quatro telas da rota de apostas escorrega para o português", async ({
    page,
  }) => {
    // Esta é a afirmação da issue, dita na tela: o site é em inglês, e a caixa
    // da falha era o pedaço que falava português. A varredura é por acento e
    // por palavra, dentro da caixa — e não na página inteira, que tem o nome
    // de meses da planilha em outros lugares legítimos.
    await comFalhaDe(page, { causa: "indisponivel" });

    for (const rota of [ROTA.painel, ROTA.apostas, ROTA.estatisticas, ROTA.adms]) {
      await page.goto(rota);
      const caixa = page.getByRole("alert").filter({ hasText: TITULO });
      await expect(caixa).toBeVisible();

      const texto = (await caixa.innerText()).trim();
      // Controle positivo: sem ele, caixa vazia passaria as duas negações.
      expect(texto.length, `a caixa de ${rota} veio vazia`).toBeGreaterThan(40);
      expect(texto, `acento em ${rota}`).not.toMatch(/[À-ÿ]/);
      expect(texto, `palavra portuguesa em ${rota}`).not.toMatch(
        /planilha|compartilhada|Aba|desconhecido/i
      );
    }
  });
});
