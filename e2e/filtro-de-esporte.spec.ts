import { expect, test } from "@playwright/test";
import { ROTA } from "./rotas";

/**
 * O filtro de esporte diz o mesmo nome que o selo da linha (#225).
 *
 * As duas coisas ficam a dois dedos uma da outra na mesma tela: a pílula "All
 * Sports" abre a lista, e a linha logo abaixo traz o selo. Até a #225 a lista
 * escrevia o valor cru da planilha — "Futebol", "NBA", "Tênis" — e o selo
 * escrevia o rótulo do catálogo — "Football", "Basketball", "Tennis". Num site
 * em inglês, o mesmo esporte com dois nomes à vista.
 *
 * Nada em tsc, em lint ou na suíte de unidade podia pegar isso: os dois lados
 * estavam certos sozinhos. O que prova é a tela, com os dois textos juntos.
 *
 * O que **não** mudou, e o teste cobra: o que filtra continua sendo o valor. A
 * lista encolhe de verdade, e não só fica marcada.
 */

/**
 * O que o mock escreve na coluna `ESPORTE`, e o rótulo de cada um.
 *
 * Medido **na tela**, que é o que este arquivo testa: onze apostas, Futebol
 * (6), NBA (4) e Tênis (1). Em `src/lib/data.ts` são treze, com Futebol (8) —
 * o atraso do grupo gratuito esconde duas de Futebol, e contar no arquivo dá
 * dois números que a tela nunca mostra.
 *
 * Os outros oito rótulos do catálogo não aparecem com esse dado, e ficam
 * travados em `src/texto/selos.test.ts`, junto do dicionário que os escreve.
 * Este apontador nasceu errado: na #225 ele mandava procurar em
 * `src/components/SportBadge.test.ts`, arquivo que nunca existiu — não dá para
 * importar um `.tsx` no `vitest`, e foi essa impossibilidade que virou a #274.
 */
const DO_MOCK = [
  { cru: "Futebol", rotulo: "Football" },
  { cru: "NBA", rotulo: "Basketball" },
  { cru: "Tênis", rotulo: "Tennis" },
];

test("o filtro de esporte oferece o nome do selo, e não o dado cru", async ({ page }) => {
  await page.goto(ROTA.apostas);

  // O rodapé "Showing N of M bets" só aparece acima de cem apostas, e o modo
  // demonstração tem onze — então quem conta aqui são as linhas do feed, como
  // em `filtro-de-adm.spec.ts`.
  const linhas = page.locator("main button").filter({ hasText: /@\d/ });
  await expect(linhas.first()).toBeVisible({ timeout: 15_000 });
  const antes = await linhas.count();

  await page.getByRole("button", { name: "All Sports" }).click();
  const lista = page.getByRole("group", { name: "All Sports" });
  await expect(lista).toBeVisible();

  // O defeito, nas duas direções: o rótulo tem de estar lá, e o valor cru não.
  for (const { cru, rotulo } of DO_MOCK) {
    await expect(lista).toContainText(rotulo);
    await expect(lista).not.toContainText(cru);
  }

  // E a ordem é a alfabética do que se LÊ. Ordenada pelo valor cru, a lista
  // sairia Futebol, NBA, Tênis — ou seja, Football antes de Basketball.
  const opcoes = (await lista.locator("label").allTextContents()).map((t) =>
    t.replace(/\d+$/, "").trim()
  );
  expect(opcoes).toEqual(["Basketball", "Football", "Tennis"]);

  // Escolher encolhe o feed: é a prova de que o recorte pegou de verdade, e de
  // que quem filtra continua sendo o valor por baixo do rótulo.
  await lista.getByText("Football", { exact: true }).click();
  await expect(linhas).not.toHaveCount(antes, { timeout: 10_000 });
  expect(await linhas.count()).toBeGreaterThan(0);

  // A pílula passa a dizer o rótulo, e não o valor: é o mesmo texto que a lista
  // ofereceu um clique antes.
  await expect(page.getByRole("button", { name: "All Sports" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Football", exact: true })).toBeVisible();

  // E o laço fecha na mesma tela: toda linha que sobrou traz o selo com aquele
  // mesmo texto. É o par que a issue descreve, filtro e selo lado a lado.
  for (const linha of await linhas.all()) {
    await expect(linha).toContainText("Football");
  }
});
