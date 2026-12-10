import { expect, type Page, test } from "@playwright/test";
import { ROTA } from "./rotas";

/**
 * O mês vai à tela em inglês, e a aba da planilha continua em português (#292).
 *
 * O nome da aba — "Dezembro26" — é identificador: é por ele que o site pede a
 * aba, e `ordemDaAba` o lê de volta. Até a #292 ele era também o rótulo, e num
 * site publicado só em inglês quem visitava lia "Dezembro26" no seletor, no
 * título do gráfico e na frase do período.
 *
 * ## Por que a prova é de tela, tendo teste de unidade
 *
 * `src/texto/forma.test.ts` prende a conversão caso a caso, nos doze meses, e é
 * ela que garante a palavra. O que só esta suíte vê são duas outras coisas.
 *
 * A primeira é a **divergência dentro do mesmo elemento**: o `<option>` tem de
 * levar o identificador no `value` e a palavra inglesa no texto, ao mesmo
 * tempo. Nenhum teste de unidade olha um `<option>`; e um conserto que
 * traduzisse os dois lados passaria em `forma.test.ts` inteirinho, deixando o
 * site pedir uma aba que a planilha não tem.
 *
 * A segunda é a **varredura**: aqui a afirmação não é sobre uma função, é sobre
 * a tela. Nenhum dos doze meses da planilha aparece como palavra em nenhuma das
 * quatro telas que têm seletor, venha ele de onde vier. É o que pega um
 * caminho que eu não soubesse que existia.
 *
 * ## Por que nada aqui cita um mês
 *
 * As abas de demonstração saem de `abasRecentes()`, que as monta a partir da
 * data de hoje: a suíte que fixasse "Agosto26" ficaria verde em agosto e
 * vermelha nos outros onze meses. As afirmações são de **forma**, por isso — o
 * identificador tem a forma de mês capitalizado mais dois dígitos, e o rótulo
 * tem a forma de mês inglês mais quatro.
 *
 * ## O que esta trava não cobre
 *
 * A abreviação do Histórico. `abaCurta`, em `lib/constants.ts`, devolve
 * "ago/26" e "dez/26", que são português e vão à tela em cinco posições
 * daquela página — inclusive num `aria-label`. Sete das doze abreviações
 * divergem do inglês; cinco coincidem por acaso. Fica na #293, que é outra
 * decisão: lá o rótulo precisa caber em célula estreita, e a função vive na
 * camada errada.
 */

/** Os doze capitalizados de `lib/constants.ts`, que nomeiam as abas. */
const MESES_DA_PLANILHA = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
] as const;

/**
 * O identificador de um mês: um dos doze da planilha, mais dois dígitos de ano.
 *
 * Os doze por extenso, e não "palavra capitalizada mais dois dígitos": uma aba
 * chamada "Smarch26" tem essa forma e **não** é mês, e o site a devolve
 * intacta de propósito.
 */
const IDENTIFICADOR = new RegExp(`^(${MESES_DA_PLANILHA.join("|")})\\d{2}$`);

/** O rótulo: mês inglês, mais o ano com quatro dígitos. */
const EM_INGLES =
  /^(January|February|March|April|May|June|July|August|September|October|November|December) \d{4}$/;

/** Valor especial da aba agregada. Datilografado, como o resto de `rotas.ts`. */
const TODOS = "TODOS";

/**
 * As telas que têm seletor de mês, e o id do seletor em cada uma.
 *
 * O id não é o mesmo nas quatro: cada página passa o seu, e o padrão
 * `"seletor-aba"` do componente não é usado por ninguém. A coincidência com a
 * chave de `ROTA` é real e é o que deixa o laço curto — `seletor-painel`,
 * `seletor-apostas`, `seletor-estatisticas`, `seletor-adms`.
 */
const COM_SELETOR = ["painel", "apostas", "estatisticas", "adms"] as const;

function seletorDa(chave: (typeof COM_SELETOR)[number]): string {
  return `#seletor-${chave}`;
}

async function mesesDaPlanilhaNaTela(page: Page): Promise<string[]> {
  const texto = await page.locator("body").innerText();
  return MESES_DA_PLANILHA.filter((mes) => texto.includes(mes));
}

for (const chave of COM_SELETOR) {
  test(`a tela de ${chave} não escreve mês da planilha`, async ({ page }) => {
    await page.goto(ROTA[chave]);
    await expect(page.locator(seletorDa(chave))).toBeVisible();
    expect(await mesesDaPlanilhaNaTela(page)).toEqual([]);
  });
}

test("cada opção do seletor vale a aba da planilha e diz o mês em inglês", async ({ page }) => {
  await page.goto(ROTA.painel);
  const seletor = page.locator(seletorDa("painel"));
  await expect(seletor).toBeVisible();

  const opcoes = await seletor.locator("option").evaluateAll((todas) =>
    todas.map((o) => ({
      valor: (o as HTMLOptionElement).value,
      texto: (o.textContent ?? "").trim(),
    }))
  );

  const abas = opcoes.filter((o) => o.valor !== TODOS);
  // Sem esta, uma lista vazia passaria o `for` abaixo sem afirmar nada.
  expect(abas.filter((o) => IDENTIFICADOR.test(o.valor)).length).toBeGreaterThan(0);

  for (const o of abas) {
    if (IDENTIFICADOR.test(o.valor)) {
      // Mês da planilha: o `value` continua sendo ele, e o texto vira inglês.
      expect(o.texto, `o texto de ${o.valor} tem de estar em inglês`).toMatch(EM_INGLES);
    } else {
      // Aba que não é mês. `descobrirAbas` (src/lib/sheets.ts) devolve o título
      // de **toda** aba da planilha, filtrado só por `Boolean`, então uma aba de
      // resumo ou de configuração pode chegar aqui. A política é a de
      // `dataPorExtenso`: o que a camada de texto não sabe ler volta como veio.
      expect(o.texto, `a aba ${o.valor} não é mês, e sai como veio`).toBe(o.valor);
    }
  }
});

test("escolher um mês leva o identificador à planilha e a palavra à tela", async ({ page }) => {
  await page.goto(ROTA.painel);
  const seletor = page.locator(seletorDa("painel"));
  await expect(seletor).toBeVisible();

  const opcoes = await seletor.locator("option").evaluateAll((todas) =>
    todas.map((o) => ({
      valor: (o as HTMLOptionElement).value,
      texto: (o.textContent ?? "").trim(),
    }))
  );
  // O primeiro que seja mês de verdade, e não só o primeiro: ver `IDENTIFICADOR`.
  const mes = opcoes.find((o) => IDENTIFICADOR.test(o.valor));
  expect(mes, "o seletor tem de oferecer pelo menos um mês").toBeDefined();
  const identificador = (mes as { valor: string }).valor;
  const rotulo = (mes as { texto: string }).texto;
  expect(rotulo).toMatch(EM_INGLES);

  await seletor.selectOption(identificador as string);

  // O que a tela guarda é o identificador, e é com ele que a aba é pedida.
  await expect(seletor).toHaveValue(identificador as string);
  // E o que a pessoa lê, no título do bloco de risco, é a palavra inglesa.
  await expect(page.getByText(rotulo as string).first()).toBeVisible();
  expect(await mesesDaPlanilhaNaTela(page)).toEqual([]);
});
