import { expect, type Page, test } from "@playwright/test";
import { comUnidadeDe, verEmDinheiro } from "./ajudantes";
import { ROTA } from "./rotas";

/**
 * O eixo do gráfico escreve na escala em que decide (#235).
 *
 * O topo do eixo escolhia o degrau do "k" comparando `chartData.yMax`, que
 * está na escala de **dinheiro** do leitor, e imprimia o número já convertido
 * para **unidade**. Com 1u = R$ 100.000, o `yMax` de 501.880 escolhia o ramo
 * do milhar e escrevia **"0.0k u"**, porque 5,02 unidades divididas por mil
 * são zero. Medido na tela antes do conserto:
 *
 * ```
 * [...document.querySelectorAll('svg text')].map(e => e.textContent)
 * // ["0.0k u", "0u", "23 Aug", "25 Aug", "27 Aug"]
 * ```
 *
 * E o modo unidade é o **padrão** da tela desde a #193, então o defeito morava
 * no caminho mais comum — só não na unidade padrão, que deixa a curva de
 * demonstração abaixo do limiar. Era por isso que a suíte não pegava.
 *
 * ## Por que a prova continua sendo de tela
 *
 * Quando a #235 escreveu isto, o construtor do eixo recebia a string **já
 * formatada** e a escolha de ramo acontecia no `.tsx`, fora do alcance de
 * qualquer teste de unidade. A #272 mudou isso: `eixo.rotulo` recebe um
 * número, escolhe o degrau e imprime, e `src/texto/painel.test.ts` prende essa
 * escolha caso a caso.
 *
 * O que continua só existindo aqui é a **escala do leitor** — o valor de 1u,
 * que nasce no contexto do `useUnidade` e não existe fora do navegador. É ela
 * que leva o número até o degrau, e é por isso que esta trava não virou teste
 * de unidade quando a escolha virou: o teste de unidade sabe o que acontece
 * com o número que chega, e só a tela sabe qual número chega.
 *
 * ## E por que a afirmação é uma igualdade, e não um número
 *
 * Em unidade, o rótulo tem de ser **o mesmo** qualquer que seja o valor de 1u
 * — é disso que o modo unidade serve, e é a propriedade que o defeito quebra.
 * Afirmar a igualdade prende a regra; datilografar "5.02u" prenderia o mock, e
 * um mock novo deixaria a prova vermelha por um motivo que não é o dela.
 */

/** O rótulo do topo do eixo: o primeiro `<text>` do SVG da curva. */
async function topoDoEixo(page: Page): Promise<string> {
  const grafico = page.getByRole("img", { name: /^Bankroll curve/ });
  await expect(grafico).toBeVisible({ timeout: 15_000 });
  const rotulos = await grafico.locator("text").allTextContents();
  const topo = rotulos[0];
  if (!topo) throw new Error("o eixo não desenhou rótulo nenhum");
  return topo;
}

test("em unidade, o topo do eixo não muda com o valor de 1u", async ({ page }) => {
  await page.goto(ROTA.painel);

  // Unidade do grupo, modo unidade (o padrão da tela).
  const comPadrao = await topoDoEixo(page);
  expect(comPadrao).toMatch(/u$/);

  // Mil vezes maior. O número em unidade é o mesmo: o que muda é a escala de
  // dinheiro por trás dele, e o eixo em unidade não fala dessa escala.
  await comUnidadeDe(page, "100,000");
  expect(await topoDoEixo(page)).toBe(comPadrao);

  // E uma bem menor, do outro lado do limiar.
  await comUnidadeDe(page, "5");
  expect(await topoDoEixo(page)).toBe(comPadrao);

  // O piso do campo, que é onde a conta se desfaz por outro motivo que não o
  // degrau: a curva somava `converter(lucro)` **por aposta**, e com 1u = R$
  // 0,01 cada lucro de R$ 33,20 vale 0,00332 e arredonda para zero. O eixo
  // escrevia "3.32u" onde o mesmo dado em 1u = R$ 100 escreve "5.02u" — a
  // igualdade acima era afirmada com três valores que não perdem nada (#259).
  await comUnidadeDe(page, "0.01");
  expect(await topoDoEixo(page)).toBe(comPadrao);
});

test("o eixo abrevia no degrau do milhão quando o número passa de um milhão", async ({
  page,
}) => {
  // A #272, na tela. Com 1u = R$ 1.000.000 o topo do eixo em dinheiro passa dos
  // cinco milhões, e antes desta mudança ele escrevia `R$5018.8k`: seis dígitos
  // antes da letra, que é o que a abreviação existe para evitar.
  //
  // Um milhão deixou de ser o teto do campo na #240, que o mediu em dígitos e o
  // pôs em 9 999 999. O valor aqui fica, porque o assunto desta prova é o
  // degrau do milhão e não o extremo do campo — e porque o `yMax` do mock anda
  // em cinco unidades, então mesmo no teto novo o topo chega a uns cinquenta
  // milhões.
  //
  // O degrau do bilhão continua inalcançável daqui, e agora por margem menor:
  // pediria `yMax` acima de cem unidades. Ele está preso em
  // `src/texto/painel.test.ts`.
  await page.goto(ROTA.painel);
  await comUnidadeDe(page, "1,000,000");
  await verEmDinheiro(page);

  const topo = await topoDoEixo(page);
  expect(topo, `o eixo escreveu "${topo}"`).toMatch(/M$/);
  expect(topo).not.toMatch(/k/);
});

test("o degrau do eixo nunca carrega número que não cabe nele", async ({ page }) => {
  await page.goto(ROTA.painel);

  // A regra, nos dois modos e nas duas pontas da unidade. O "0.0k u" do
  // defeito cai aqui: ele escreve "k" sobre um número que é zero vírgula zero.
  for (const quantia of ["100", "100,000"]) {
    await comUnidadeDe(page, quantia);

    for (const modo of ["unidade", "dinheiro"] as const) {
      if (modo === "dinheiro") await verEmDinheiro(page);

      const topo = await topoDoEixo(page);
      const numero = Number(topo.replace(/[^\d.]/g, ""));
      expect(Number.isNaN(numero), `rótulo sem número: ${topo}`).toBe(false);

      if (/[kMB]/.test(topo)) {
        // Com letra, o que está escrito é o número já dividido: abaixo de 1 o
        // degrau está errado, e é exatamente o estado que a #235 registrou.
        // Acima de mil também está, e é o que a #272 encontrou — `R$5018.8k`.
        expect(numero, `"${topo}" abrevia sobre menos de um`).toBeGreaterThanOrEqual(1);
        expect(numero, `"${topo}" cabe no degrau de cima`).toBeLessThan(1000);
      } else {
        // Sem letra, o número tem de caber sem ela.
        expect(numero, `"${topo}" devia estar abreviado`).toBeLessThan(1000);
      }

      if (modo === "dinheiro") {
        await page.getByRole("button", { name: "Unit", exact: true }).click();
      }
    }
  }
});
