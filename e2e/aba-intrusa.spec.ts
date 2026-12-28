import { expect, type Page, test } from "@playwright/test";
import { ROTA } from "./rotas";

/**
 * A aba que não é mês não chega ao seletor (#520).
 *
 * ## O que esta prova faz que a de unidade não faz
 *
 * A de unidade (`soAsDeMes`, em `sheets.test.ts`) prova que o **servidor**
 * filtra. Não prova que o filtro chega à tela: entre ele e o `<select>` há a
 * resposta da API, o `useBets` e o `SeletorAba`, e o componente desenha uma
 * `<option>` para cada nome que receber.
 *
 * Por isso aqui a aba intrusa é **injetada na resposta da API**, depois do
 * servidor. É a única forma de exercer o caminho sem depender de alguém pôr
 * uma aba de resumo na planilha de produção — e sem ela a prova seria vácua:
 * hoje a planilha só tem mês, então "o seletor não mostra aba estranha" é
 * verdade por não haver nenhuma.
 *
 * ## Por que os nomes estão datilografados
 *
 * Mesma razão de `rotas.ts`: importar `ehAbaDeMes` de `src/` faria a suíte
 * conferir o site contra a própria regra dele. `"ResumoGeral"` é a aba que vai
 * nascer na planilha do grupo, e `"Dezembro2026"` é o erro de digitação que o
 * filtro também recusa — e que, esse sim, custa um mês inteiro.
 */

/** O nome que o planilhador vai dar à aba de resumo. */
const INTRUSA = "ResumoGeral";

/** Mês escrito com quatro dígitos: recusado igual, e isso é deliberado. */
const MES_TORTO = "Dezembro2026";

/**
 * Põe as duas intrusas na lista de abas que a API devolve.
 *
 * Devolve quantas respostas foram adulteradas: zero significa que o padrão de
 * URL não pegou nada, e aí a prova não mediu o que diz medir.
 */
async function injetarAbaIntrusa(page: Page): Promise<() => number> {
  let adulteradas = 0;
  await page.route("**/api/bets**", async (rota) => {
    const resposta = await rota.fetch();
    let corpo: unknown;
    try {
      corpo = await resposta.json();
    } catch {
      await rota.fulfill({ response: resposta });
      return;
    }
    const json = corpo as { tabs?: unknown };
    if (Array.isArray(json.tabs)) {
      json.tabs = [...json.tabs, INTRUSA, MES_TORTO];
      adulteradas++;
    }
    await rota.fulfill({ response: resposta, json: corpo });
  });
  return () => adulteradas;
}

/**
 * Os nomes de aba que o `<select>` de mês oferece, pelo `value`.
 *
 * Acha pelo rótulo acessível e não pelo `id`: cada tela passa um `id` próprio
 * (`seletor-painel`, no Painel), e o `id` padrão do componente não chega a
 * existir em nenhuma delas.
 */
async function abasDoSeletor(page: Page): Promise<string[]> {
  const select = page.getByLabel("Select month", { exact: true });
  await expect(select).toBeVisible({ timeout: 30_000 });
  return select
    .locator("option")
    .evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value));
}

/**
 * As opções depois de assentarem, com duas leituras iguais seguidas.
 *
 * O seletor vem desenhado do servidor e o `useBets` refaz a lista quando a
 * resposta do cliente chega. Ler uma vez só, logo depois do `goto`, mede o
 * estado de antes do `fetch` — foi o que fez a primeira versão desta prova
 * reprovar no controlo de vacuidade, dizendo que nenhuma resposta tinha sido
 * adulterada quando o que faltava era esperar por ela.
 */
async function abasAssentes(page: Page): Promise<string[]> {
  let anterior: string[] = [];
  await expect
    .poll(
      async () => {
        const atual = await abasDoSeletor(page);
        const assente = atual.length > 0 && atual.join("|") === anterior.join("|");
        anterior = atual;
        return assente;
      },
      { timeout: 30_000, message: "a lista de abas do seletor não assentou" }
    )
    .toBe(true);
  return anterior;
}

test.describe("a aba que não é mês", () => {
  test("não vira opção no seletor, mesmo vindo na resposta da API", async ({ page }) => {
    const quantas = await injetarAbaIntrusa(page);
    await page.goto(ROTA.painel);

    // Controlo de vacuidade 1: a injeção aconteceu. Vem primeiro, e esperado:
    // sem ele a prova leria o seletor de antes do `fetch` e ficaria verde sem
    // nunca ter posto a intrusa na mesa.
    await expect
      .poll(quantas, {
        timeout: 30_000,
        message: "nenhuma resposta de /api/bets foi adulterada",
      })
      .toBeGreaterThan(0);

    const abas = await abasAssentes(page);

    // Controlo de vacuidade 2: o seletor tem os meses de verdade. Sem isto, um
    // seletor vazio passaria.
    const meses = abas.filter((a) => /^[A-Za-zÀ-ÿ]+\d{2}$/.test(a));
    expect(
      meses.length,
      `o seletor só tem ${JSON.stringify(abas)}`
    ).toBeGreaterThanOrEqual(4);

    // E o que a issue pede: as duas intrusas ficam de fora.
    expect(abas).not.toContain(INTRUSA);
    expect(abas).not.toContain(MES_TORTO);
  });

  test("o seletor não oferece nada além de mês e do valor de todos", async ({ page }) => {
    // Sem injeção: a planilha de verdade, como ela está. Mais fraca do que a
    // de cima por não poder reprovar enquanto não houver aba estranha lá — e
    // está aqui por isso mesmo, para o dia em que houver.
    await page.goto(ROTA.painel);
    const abas = await abasAssentes(page);

    expect(abas.length, "o seletor veio vazio").toBeGreaterThanOrEqual(5);
    const foraDoPadrao = abas.filter(
      (a) => a !== "TODOS" && !/^[A-Za-zÀ-ÿ]+\d{2}$/.test(a)
    );
    expect(
      foraDoPadrao,
      `O seletor de mês está a oferecer aba que não é mês. Ou nasceu uma aba ` +
        `nova na planilha e o filtro de ehAbaDeMes parou de pegar, ou o ` +
        `SeletorAba voltou a desenhar a lista crua.`
    ).toEqual([]);
  });
});
