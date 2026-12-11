import { expect, type Page, test } from "@playwright/test";
import {
  comUnidadeDe,
  conferirQueAVarreduraAlcancou,
  invisiveisJuntos,
  textosInvisiveis,
} from "./ajudantes";
import { ROTA } from "./rotas";

/**
 * Em unidade, o número impresso não depende do valor de 1u (#259).
 *
 * É a razão de o modo unidade existir: a tela fala na linguagem da tip, que é a
 * mesma para quem aposta R$ 20 e para quem aposta R$ 2.000. Quatro somas
 * quebravam isso porque convertiam **cedo** — guardavam `converter(lucro)` e
 * desfaziam a ida com `desconverter` na hora de imprimir:
 *
 * ```
 * painel  totalLucro            soma de converter(b.lucro) por aposta
 * painel  dayProfit / cumProfit idem, e delas saem o selo da janela e a queda
 * histórico  lucroConsolidado
 * apostas    resumo.lucro
 * ```
 *
 * A ida e a volta não se cancelam. `converter` arredonda à casa da MOEDA, e com
 * 1u = R$ 0,01 cada lucro de R$ 33,20 vale 0,00332 e vira zero — a aposta
 * inteira desaparece da soma. Medido no topo do eixo, sobre o mesmo dado:
 * **"3.32u" com 1u = R$ 0,01 e "5.02u" com 1u = R$ 100**.
 *
 * ## Por que a varredura é do texto invisível
 *
 * Porque o número grande dos cartões é desenhado algarismo por algarismo pelo
 * `NumeroAnimado`, que escreve o valor inteiro num `.sr-only` ao lado — ler o
 * visível pegaria um valor intermediário da animação. E porque o nome acessível
 * do gráfico, desde a #251, é a MESMA frase dos dois selos: uma leitura cobre o
 * selo da janela e a maior queda.
 *
 * ## E por que a afirmação é uma igualdade
 *
 * Porque o valor certo é o do mock, e datilografá-lo prenderia o mock. A
 * propriedade é que a escala de dinheiro de quem lê não atravessa para o número
 * em unidade — então o que se afirma é que os números são **os mesmos**, letra
 * por letra, em quatro valores de 1u que vão de um centavo a cem mil reais.
 */

/**
 * As quantias de 1u que a prova visita, incluindo as duas pontas do campo.
 *
 * `0.01` é o piso, e é onde o arredondamento por aposta come o valor inteiro;
 * `100,000` é o outro extremo. `5` fica na faixa de quem usa de verdade — três
 * bastam porque o que se afirma é uma propriedade, e cada quantia a mais custa
 * duas navegações.
 */
const UNIDADES = ["0.01", "5", "100,000"];

/** Um número em unidade: duas casas e o "u" colado. */
const EM_UNIDADE = /\d[\d,]*\.\d\du/;

const TELAS = [
  { nome: "Painel", rota: ROTA.painel, ancora: (p: Page) => p.getByText("Top Sports") },
  { nome: "Histórico", rota: ROTA.historico, ancora: (p: Page) => p.getByRole("table") },
  {
    nome: "Apostas",
    rota: ROTA.apostas,
    ancora: (p: Page) => p.getByText("Filter Profit"),
  },
] as const;

type Tela = (typeof TELAS)[number];

/**
 * Os números em unidade que a tela fala, da tela como ela está agora.
 *
 * Filtra a varredura inteira pelos textos que trazem número em unidade, e é de
 * propósito: a lista crua muda entre o estado padrão e o personalizado porque o
 * aviso de simulação acende um botão a mais, com rótulo fixo. Comparar a lista
 * crua acusaria essa diferença, que não é a desta prova.
 */
async function numerosFalados(page: Page, tela: Tela): Promise<string[]> {
  await expect(tela.ancora(page).first()).toBeVisible({ timeout: 15_000 });
  // O portão do carregamento. A prova plantada diz que a varredura alcançou a
  // página, e não que a página terminou de encher — são perguntas diferentes, e
  // esta compara dois estados da MESMA tela. Sem o portão, uma das duas
  // leituras pode acontecer com os números ainda por chegar, e a #251 registrou
  // a versão disso com asserção de ausência.
  await expect(page.locator(".animate-shimmer")).toHaveCount(0, { timeout: 15_000 });

  const varredura = await textosInvisiveis(page);
  conferirQueAVarreduraAlcancou(varredura.provaColhida);
  return varredura.textos.filter((t) => EM_UNIDADE.test(t));
}

for (const tela of TELAS) {
  test(`em ${tela.nome}, o número em unidade não muda com o valor de 1u`, async ({
    page,
  }) => {
    // Três quantias, duas navegações cada, e um build de produção atrás: não
    // cabe nos 30 s do padrão. Mesma razão do `setTimeout` de `tema.spec.ts`.
    test.setTimeout(120_000);
    await page.goto(tela.rota);
    const comPadrao = await numerosFalados(page, tela);

    // Vacuidade, nas duas pontas: sem número em unidade na tela a igualdade
    // abaixo não afirma nada, e com todos zerados ela passaria por empate de
    // zeros — que é exatamente o estado que o defeito produz no piso da
    // unidade.
    expect(comPadrao.length, "nenhum número em unidade na tela").toBeGreaterThan(0);
    expect(
      comPadrao.some((t) => /[1-9][\d,]*\.\d\du|\.\d*[1-9]\d*u/.test(t)),
      `só zeros em unidade: ${comPadrao.join(" | ")}`
    ).toBe(true);

    for (const quantia of UNIDADES) {
      // O campo de 1u mora no Painel, então a escolha passa por lá mesmo quando
      // a tela medida é outra. A unidade fica guardada e atravessa a navegação.
      await page.goto(ROTA.painel);
      await comUnidadeDe(page, quantia);
      await page.goto(tela.rota);

      expect(await numerosFalados(page, tela), `com 1u = R$ ${quantia}`).toEqual(
        comPadrao
      );
    }
  });
}

/**
 * O gráfico, de perto: a frase falada é a prova de que a varredura alcançou os
 * dois selos, e não só os cartões.
 *
 * Sem isto, o teste do Painel acima continuaria verde no dia em que o nome
 * acessível do gráfico saísse da varredura — e os dois números que o defeito
 * estragava são justamente os dele.
 */
test("a frase falada do gráfico entra na varredura e não muda com 1u", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.goto(ROTA.painel);
  await expect(page.locator(".animate-shimmer")).toHaveCount(0, { timeout: 15_000 });

  const frase = async () => {
    const aria = await page
      .getByRole("img", { name: /^Bankroll curve/ })
      .getAttribute("aria-label");
    expect(aria, "o gráfico ficou sem nome acessível").not.toBeNull();
    expect(
      await invisiveisJuntos(page),
      "a frase do gráfico não entrou na varredura"
    ).toContain(aria ?? "");
    return aria ?? "";
  };

  const comPadrao = await frase();
  expect(comPadrao, `a frase não traz número em unidade: "${comPadrao}"`).toMatch(
    EM_UNIDADE
  );

  for (const quantia of UNIDADES) {
    await comUnidadeDe(page, quantia);
    expect(await frase(), `com 1u = R$ ${quantia}`).toBe(comPadrao);
  }
});
