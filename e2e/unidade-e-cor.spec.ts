import { expect, type Page, test } from "@playwright/test";
import { verEmDinheiro } from "./ajudantes";
import { ROTA } from "./rotas";

/**
 * A cor não mente sobre o número escrito ao lado dela (#103).
 *
 * A regra do site é "zero não é lucro", e ela já tinha teste — mas só pelo eixo
 * do dado: um mês que fecha em zero, um dia só com pendentes. Faltava o eixo que
 * deixou a família inteira passar: a **unidade do visitante**. Quando 1u vale
 * pouco, um resultado real encolhe até imprimir "R$0.00", e a cor, que saía do
 * valor cru da planilha, continuava dizendo ganho ou perda.
 *
 * Este arquivo existe porque a ausência dele custou caro: a varredura de #93
 * trocou 21 lugares e deixou quatro, e o defeito sobreviveu mais uma leva porque
 * os testes cobriam a tabela do Histórico e não a barra.
 *
 * O que NÃO é testado aqui, de propósito: o número resumido das células do
 * calendário abaixo de `lg`, onde `compacto` imprime inteiro e escreve "0" para
 * valores até meio real. Ali é abreviação por falta de espaço — como "2.3k" — e
 * o valor cheio vai no nome acessível. O viewport da suíte é Desktop Chrome,
 * acima de `lg`, então esse trecho nem entra na página.
 */

/** O piso que o campo aceita. Põe os valores do mock na faixa em que a conversão zera o texto. */
const UNIDADE_MINIMA = "0.01";

/**
 * Um lucro pequeno o bastante para zerar no piso da unidade, e diferente de zero.
 *
 * R$ 2,50 vira R$ 0,00025 com 1u = R$ 0,01, que o conversor arredonda para zero.
 * (Os valores desta linha são prosa em português; o que a tela escreve é "R$0.00".)
 * O valor **não** é zero: é isso que separa "a tela escreve zero" de "o dado é
 * zero", e é exatamente onde a cor mentia.
 */
const LUCRO_QUE_ZERA = 2.5;

/**
 * Deixa guardada a unidade mínima, que vale para todas as telas.
 *
 * Passa pelo campo em vez de escrever no localStorage direto: é o caminho de
 * quem usa, e é ele que tem de resultar no estado testado.
 */
async function guardarUnidadeMinima(page: Page) {
  await page.goto(ROTA.painel);
  await verEmDinheiro(page);
  const campo = page.getByLabel("Value of 1 unit in BRL");
  await expect(campo).toBeVisible({ timeout: 15_000 });
  await campo.fill(UNIDADE_MINIMA);
  await campo.blur();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("geogetips:unidade")))
    .toBe("0.01");
}

/**
 * Força um mês e um consolidado pequenos no resumo, como o zero-e-grupo já faz.
 *
 * Sem isso o Histórico não tem nenhum valor na faixa: os meses do mock são
 * grandes demais para zerarem mesmo no piso da unidade, e o teste passaria sem
 * conferir nada. Teste que passa por vacuidade é pior que teste nenhum.
 */
async function comMesQueZera(page: Page) {
  await page.route(
    (url) => url.pathname === "/api/resumo",
    async (rota) => {
      const resposta = await rota.fetch();
      const json = await resposta.json();
      if (Array.isArray(json.meses) && json.meses.length > 0) {
        json.meses[0] = { ...json.meses[0], lucro: LUCRO_QUE_ZERA };
      }
      if (json.consolidado) {
        json.consolidado = { ...json.consolidado, lucro: LUCRO_QUE_ZERA };
      }
      await rota.fulfill({ response: resposta, json });
    }
  );
}

/**
 * Todo elemento cujo próprio texto é exatamente "R$0.00", com a cor que ele
 * exibe — e, junto, a prova de que a varredura soube ler a paleta (#135).
 *
 * A cor do token é resolvida pelo próprio navegador, num elemento de prova, e
 * comparada com a cor computada do elemento. Os dois lados saem do mesmo
 * caminho, então a comparação não depende da sintaxe da paleta: hexadecimal
 * hoje, `color-mix()` ou `oklch()` amanhã.
 *
 * A versão anterior lia o texto cru de `--green` no `:root` e convertia a cor
 * computada do elemento para hexadecimal na mão. Bastava a paleta deixar de ser
 * `#RRGGBB` para nenhuma cor computada igualar aquela string: `mente` nunca
 * mais seria verdade e os quatro testes que medem cor ficariam verdes para
 * sempre — inclusive com o guarda de volume passando, porque ele conta zeros
 * por **texto**, não por cor.
 *
 * `padrao` é o controle: um token que não existe cai na cor herdada. Se `ganho`
 * ou `perda` saírem iguais a ele, a varredura não leu a paleta, e lista vazia
 * ali não quer dizer nada.
 */
async function zerosNaTela(page: Page) {
  return page.evaluate(() => {
    // O texto que o elemento escreve ELE MESMO, sem o dos filhos. Não dá para
    // filtrar só folhas: nos cards de Estatísticas o span que leva a cor escreve
    // o valor e ainda carrega um `<span>` com o ROI dentro. Ele não é folha, e
    // foi assim que a primeira versão deste teste deixou aquela tela passar.
    const textoProprio = (e: Element) =>
      [...e.childNodes]
        .filter((n) => n.nodeType === Node.TEXT_NODE)
        .map((n) => n.textContent)
        .join("")
        .trim();

    /** A cor que o navegador dá a `color: var(token)`, já computada. */
    const resolver = (token: string) => {
      const prova = document.createElement("span");
      prova.style.color = `var(${token})`;
      document.body.appendChild(prova);
      const cor = getComputedStyle(prova).color;
      prova.remove();
      return cor;
    };

    const paleta = {
      ganho: resolver("--green"),
      perda: resolver("--red"),
      padrao: resolver("--token-que-nao-existe"),
    };

    const zeros = [...document.querySelectorAll("*")]
      .filter((e) => /^R\$\s?0\.00$/.test(textoProprio(e)))
      .map((e) => {
        const cor = getComputedStyle(e).color;
        return {
          cor,
          mente: cor === paleta.ganho || cor === paleta.perda,
          onde:
            e.parentElement?.textContent?.replace(/\s+/g, " ").trim().slice(0, 60) ?? "",
        };
      });

    return { zeros, paleta };
  });
}

/**
 * Antes de acreditar na varredura, conferir que ela tinha com o que comparar.
 *
 * É o guarda que falta do outro lado do `expect(zeros.length)`: aquele prova
 * que a tela rendeu dinheiro zerado, este prova que a cor do token foi lida.
 * Sem os dois, lista vazia de mentiras não distingue "nenhuma mente" de "não
 * consegui medir cor nenhuma".
 */
function conferirQueLeuAPaleta(paleta: { ganho: string; perda: string; padrao: string }) {
  expect(paleta.ganho, "--green não resolveu na página").not.toBe(paleta.padrao);
  expect(paleta.perda, "--red não resolveu na página").not.toBe(paleta.padrao);
  expect(paleta.ganho, "--green e --red resolveram para a mesma cor").not.toBe(
    paleta.perda
  );
}

/**
 * Qualquer texto que escreva zero com sinal: "+R$0.00" ou "-R$0.00".
 *
 * Duas correções que a irmã acima já tinha e esta não:
 *
 * Lê o **texto próprio** do elemento em vez de filtrar folhas. O motivo está
 * escrito no comentário de `zerosNaTela`, e vale igual aqui: o span colorido de
 * Estatísticas (`src/app/[locale]/stats/page.tsx:427-436`) carrega um `<span>` de
 * ROI dentro, não é folha, e escapava desta varredura nas duas pontas — nem
 * como folha, nem pelo `textContent`, que ali é "+R$0.00ROI 0.0%".
 *
 * O controle de volume não vem daqui: vem do `expect(zeros.length)` do irmão,
 * na linha de cima de cada ponto de chamada. Ele já prova que a tela rendeu
 * dinheiro zerado — e é por isso que a lista vazia aqui significa "nenhum
 * desses zeros leva sinal", e não "não achei nada". Contar valores sinalizados
 * aqui não serviria: no cenário destes testes a unidade está no piso e
 * praticamente tudo encolhe para zero, que é justamente o ponto.
 */
async function zerosComSinal(page: Page) {
  return page.evaluate(() => {
    const textoProprio = (e: Element) =>
      [...e.childNodes]
        .filter((n) => n.nodeType === Node.TEXT_NODE)
        .map((n) => n.textContent)
        .join("")
        .trim();

    return [...document.querySelectorAll("*")]
      .map(textoProprio)
      .filter((t) => /^[+-]R\$\s?0\.00$/.test(t));
  });
}

/**
 * Cada tela com uma âncora do trecho que interessa.
 *
 * Esperar por "algum R$ visível" não serve: em Apostas o cartão de resumo do
 * topo aparece antes do feed, e a página era amostrada antes de a pílula de cada
 * dia existir — o teste passava contra código quebrado, por corrida.
 */
const TELAS = [
  { rota: ROTA.painel, ancora: "Top Sports" },
  { rota: ROTA.estatisticas, ancora: "Top Sports" },
  { rota: ROTA.apostas, ancora: "24 Aug 2026" },
] as const;

for (const { rota, ancora } of TELAS) {
  test(`em ${rota}, com a unidade no piso, nenhum "R$0.00" sai colorido`, async ({
    page,
  }) => {
    await guardarUnidadeMinima(page);
    await page.goto(rota);
    await expect(page.getByText(ancora).first()).toBeVisible({ timeout: 15_000 });

    const { zeros, paleta } = await zerosNaTela(page);
    conferirQueLeuAPaleta(paleta);
    // Sem este guarda o teste passaria numa tela sem nenhum zero para conferir,
    // e ninguém notaria que ele parou de testar.
    expect(zeros.length).toBeGreaterThan(0);
    expect(zeros.filter((z) => z.mente)).toEqual([]);
    expect(await zerosComSinal(page)).toEqual([]);
  });
}

test('no Histórico, o mês que encolheu até "R$0.00" não sai colorido', async ({
  page,
}) => {
  await guardarUnidadeMinima(page);
  await comMesQueZera(page);
  await page.goto(ROTA.historico);
  // A tabela por mês é a última coisa a aparecer: esperar por ela garante que o
  // cartão consolidado e as barras já estão na página.
  await expect(page.getByRole("table")).toBeVisible({ timeout: 15_000 });

  const { zeros, paleta } = await zerosNaTela(page);
  conferirQueLeuAPaleta(paleta);
  expect(zeros.length).toBeGreaterThan(0);
  expect(zeros.filter((z) => z.mente)).toEqual([]);
  expect(await zerosComSinal(page)).toEqual([]);
});

test("o calendário não pinta a célula de um dia que escreve R$0.00", async ({
  page,
}) => {
  await guardarUnidadeMinima(page);
  await page.goto(ROTA.painel);

  // 24/08 fechou em +R$ 4,50 no mock: positivo de verdade, mas no piso da
  // unidade o valor convertido imprime zero. Era o caso que pintava a célula
  // inteira de verde.
  const celula = page.getByRole("link", { name: /24 Aug 2026/ });
  await expect(celula).toBeVisible({ timeout: 15_000 });

  await expect(celula).toHaveAttribute("aria-label", /R\$\s?0\.00/);
  const classe = (await celula.getAttribute("class")) ?? "";
  expect(classe).not.toMatch(/green|red/);
});

/**
 * O fator que põe todo dia do mock na janela de zero da UNIDADE.
 *
 * Em modo unidade o número impresso é `reaisParaUnidades(lucro)`, que divide
 * pela unidade do GRUPO — fixa em R$ 100 — e arredonda a duas casas. Então a
 * tela escreve "0.00u" para tudo abaixo de meio real, e a unidade escolhida
 * pelo visitante não desloca essa janela: é o que faz o modo unidade servir
 * para algo. O único jeito de alcançá-la é encolher o dado.
 *
 * 1/10.000 deixa o maior dia do mock (R$ 335) em R$ 0,0335: a tela escreve
 * "0.00u" e o valor **não** é zero — é essa distância que a cor media errado.
 */
const MIUDO = 0.0001;

/** Encolhe o lucro de cada aposta, pelo caminho da resposta da API. */
async function comApostasMiudas(page: Page) {
  await page.route(
    (url) => url.pathname === "/api/bets",
    async (rota) => {
      const resposta = await rota.fetch();
      const json = await resposta.json();
      if (Array.isArray(json.data)) {
        json.data = json.data.map((b: { lucro: number }) => ({
          ...b,
          lucro: b.lucro * MIUDO,
        }));
      }
      await rota.fulfill({ response: resposta, json });
    }
  );
}

/**
 * A mesma regra, no modo unidade — que é o padrão da tela e o que faltava (#252).
 *
 * O teste acima mede em DINHEIRO: `guardarUnidadeMinima` chama `verEmDinheiro`
 * antes de medir, e nenhum teste deste arquivo entrava no modo unidade. A cor
 * da célula saía de `converter(dia.lucro)`, que zera em meio centavo, enquanto
 * a unidade impressa zera em meio real — cem vezes mais larga. Um dia de trinta
 * centavos escrevia "0.00u" com a célula verde.
 */
test("em unidade, o calendário não pinta a célula de um dia que escreve 0.00u", async ({
  page,
}) => {
  await comApostasMiudas(page);
  await page.goto(ROTA.painel);

  const calendario = page.getByRole("region", { name: "Profit by day" });
  const dias = calendario.getByRole("link");
  await expect(dias.first()).toBeVisible({ timeout: 15_000 });

  const celulas = await dias.evaluateAll((els) =>
    els.map((e) => ({
      aria: e.getAttribute("aria-label") ?? "",
      classe: e.getAttribute("class") ?? "",
    }))
  );

  // Vacuidade por dois lados: tem de haver dia, e o dia tem de estar escrevendo
  // zero. Sem o segundo, o teste passaria no dia em que o encolhimento parasse
  // de funcionar — e passaria dizendo que a cor está certa.
  expect(celulas.length).toBeGreaterThan(0);
  const zerados = celulas.filter((c) => /[\s:]0\.00u/.test(c.aria));
  expect(
    zerados.length,
    `nenhum dia escreveu 0.00u: ${celulas.map((c) => c.aria).join(" · ")}`
  ).toBe(celulas.length);

  expect(zerados.filter((c) => /green|red/.test(c.classe)).map((c) => c.aria)).toEqual(
    []
  );
});
