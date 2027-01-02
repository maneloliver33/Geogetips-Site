import { expect, type Page, test } from "@playwright/test";
import { ROTA } from "./rotas";

/**
 * O mês vai à tela em inglês, e a aba da planilha continua em português
 * (#292, #293).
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
 * ## A abreviação do Histórico entrou depois, pela #293
 *
 * Os dois últimos testes deste arquivo são dela, e seguem outra regra: lá a
 * **caixa** é que separa os idiomas. `abaCurta` escrevia "mar/26" e "jun/26"
 * em minúscula, e cinco das doze abreviações portuguesas são iguais às
 * inglesas quando se ignora a capitalização — uma varredura sem caixa
 * acusaria o "Mar/26" **correto** como se fosse português.
 *
 * E lá a varredura precisa ler atributo: duas das cinco posições da
 * abreviação naquela página são `aria-label` de barra e `title` de link, que
 * `innerText` não vê.
 *
 * ## O que esta trava não cobre
 *
 * O mercado de cada aposta. A #229 decidiu em 02/01/2027 que ele **fica em
 * português**, de propósito, e por isso esta varredura não pode alargar-se até
 * lá: alargada, ficaria vermelha contra a tela que está certa. O porquê está em
 * `src/texto/GLOSSARIO.md`.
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

test("cada opção do seletor vale a aba da planilha e diz o mês em inglês", async ({
  page,
}) => {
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

test("escolher um mês leva o identificador à planilha e a palavra à tela", async ({
  page,
}) => {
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

/**
 * As doze abreviações da planilha, como `abaCurta` as escrevia (#293).
 *
 * Minúsculas, porque era assim que elas saíam: a função fazia
 * `.slice(0, 3).toLowerCase()` sobre o nome da aba.
 */
const ABREVIACOES_DA_PLANILHA = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
] as const;

/**
 * As sete que divergem do inglês em qualquer caixa.
 *
 * Não existe mês inglês chamado "Fev" nem "Dez", então estas não podem
 * aparecer nem capitalizadas. As outras cinco — `jan`, `mar`, `jun`, `jul`,
 * `nov` — coincidem por acaso com a inglesa, e só a caixa as separa: quem
 * cobra essas é o teste de forma logo acima, que exige a capitalizada.
 */
const SO_EM_PORTUGUES = ABREVIACOES_DA_PLANILHA.filter(
  (a) => !["jan", "mar", "jun", "jul", "nov"].includes(a)
);

/** A forma da abreviação, em qualquer idioma: três letras, barra, dois dígitos. */
const ABREVIACAO = /\b[A-Za-z]{3}\/\d{2}\b/g;

/** O que se espera ler: mês inglês capitalizado, barra, dois dígitos. */
const CURTO_EM_INGLES = /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\/\d{2}$/;

/**
 * O que a página diz, visível e invisível.
 *
 * Duas das cinco posições da abreviação no Histórico não são texto: o
 * `aria-label` de cada barra do gráfico e o `title` do link que abre o Painel
 * daquele mês. `innerText` não as vê, e um conserto que esquecesse as duas
 * passaria numa varredura só de texto.
 */
async function textoEAtributos(page: Page): Promise<string> {
  const visivel = await page.locator("body").innerText();
  const atributos = await page
    .locator("[aria-label], [title]")
    .evaluateAll((todos) =>
      todos.flatMap((e) => [
        e.getAttribute("aria-label") ?? "",
        e.getAttribute("title") ?? "",
      ])
    );
  return [visivel, ...atributos].join(" ");
}

test("toda abreviação do Histórico está em inglês, texto e atributo", async ({
  page,
}) => {
  await page.goto(ROTA.historico);
  await expect(page.getByRole("table")).toBeVisible();

  const tudo = await textoEAtributos(page);
  const achadas = [...tudo.matchAll(ABREVIACAO)].map((m) => m[0]);

  // Sem esta, uma página que não carregou passaria sem afirmar nada.
  expect(achadas.length, "o Histórico tem de mostrar abreviação de mês").toBeGreaterThan(
    0
  );

  for (const a of new Set(achadas)) {
    expect(a, `"${a}" tem de estar em inglês`).toMatch(CURTO_EM_INGLES);
  }
});

test("nenhuma abreviação só portuguesa aparece no Histórico", async ({ page }) => {
  await page.goto(ROTA.historico);
  await expect(page.getByRole("table")).toBeVisible();

  // Sem caixa, porque estas sete não existem em inglês de jeito nenhum — nem
  // "dez/26" nem "Dez/26" podem sair daqui.
  const tudo = (await textoEAtributos(page)).toLowerCase();
  expect(SO_EM_PORTUGUES.filter((a) => tudo.includes(`${a}/`))).toEqual([]);
});
