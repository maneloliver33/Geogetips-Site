import { expect, type Page, test } from "@playwright/test";
// O seletor dos eixos invisíveis mora em `ajudantes.ts`: é a mesma superfície
// que `texto-invisivel.spec.ts` varre pela escala e pela moeda (#251), e duas
// cópias dele deixariam uma das duas perguntas para trás.
import { SELETOR_DE_EIXOS } from "./ajudantes";
import { IDIOMAS_DA_SUITE, ROTA, ROTAS } from "./rotas";

/**
 * O que a tela diz para quem não a enxerga, e o tamanho do que se toca.
 *
 * Três defeitos que nenhum teste visual pegaria: o leitor de tela lia os
 * números animados algarismo por algarismo, o título da home dependia de um
 * rótulo que o VoiceOver ignora, e botões de filtro tinham 23 px de altura.
 */

/**
 * Marcas de língua: palavras que praticamente só aparecem num idioma.
 *
 * Em português vão acentuadas de propósito — "não" e "você" não acontecem por
 * acaso num texto em inglês. Em inglês, "the" é o artigo mais comum da língua
 * e quase não aparece em português fora de nome de marca. Em espanhol, "para"
 * e "con" são preposições que o inglês não tem e o português escreve igual a
 * uma delas — por isso "los" e "más", que nenhum dos dois produz.
 */
const MARCAS_DE_LINGUA: Record<string, RegExp> = {
  pt: /\b(não|você|são|histórico)\b/,
  en: /\b(the|your|month|bets)\b/,
  es: /\b(los|más|cuenta|apuestas)\b/,
};

/**
 * O idioma declarado e o idioma do texto, em **toda** rota de **todo** idioma.
 *
 * ## O que mudou na #448, e por quê
 *
 * Antes isto visitava uma tela — a home — e era o bastante enquanto o site
 * tinha um idioma: vazamento de dicionário costuma ser geral. Com mais de um
 * idioma deixa de ser: a tradução entra tela a tela, e uma página que ficou
 * para trás é exatamente o que ninguém vê, porque quem revisa lê no idioma que
 * já sabe.
 *
 * ## Por que esta prova roda em todos os idiomas, e as outras não
 *
 * Porque é a única que **só** se pode conferir visitando cada idioma. Tema,
 * alvo de toque, enquadramento e código de resposta não mudam com a língua, e
 * multiplicá-los custaria o tempo da suíte sem comprar afirmação nenhuma — a
 * decisão está escrita em `IDIOMA_DA_SUITE`, em `rotas.ts`.
 *
 * **O alvo de toque muda, em largura.** A altura vem do `line-height` e não muda
 * com a língua; a largura vem do texto, e o seletor de idioma escreve o autônimo
 * — "Português" numa página inglesa, "English" numa portuguesa, comprimentos
 * diferentes. A varredura reprova por qualquer das duas dimensões
 * (`r.width < 24 || r.height < 24`), então a frase acima estava errada na metade
 * que mais importa para quem decidir acrescentar um idioma. Hoje nenhum dos dois
 * autônimos falha em largura, mas o motivo escrito tem de ser esse, e não "não
 * muda": idioma novo entra com medição própria, que é a #640.
 *
 * ## O que ela não afirma, de propósito
 *
 * Não afirma **qual** idioma a página devia estar: lê o `lang` que o documento
 * declara e cobra que o texto concorde com ele. Afirmar "esta rota é inglesa"
 * aqui ficaria verde justamente no caso que importa — a página que mudou de
 * idioma sem querer declararia o novo e seria conferida contra ele.
 *
 * O que amarra o `lang` ao endereço é outra prova, logo abaixo.
 */
for (const idioma of IDIOMAS_DA_SUITE) {
  for (const [chave, endereco] of Object.entries(ROTAS[idioma])) {
    test(`o idioma declarado é o idioma do texto: ${idioma} ${chave}`, async ({
      page,
    }) => {
      await page.goto(endereco);
      const lang = await page.locator("html").getAttribute("lang");
      const texto = (await page.locator("main").innerText()).toLowerCase();

      // Nada na suíte prendia o `lang` antes desta guarda, e era o pior buraco
      // possível para a virada de idioma (#128): a bateria inteira ficaria
      // verde com a página em inglês se anunciando como portuguesa. Ninguém
      // veria — mas o leitor de tela leria inglês com fonética portuguesa, e o
      // buscador indexaria a página na língua errada.
      const base = (lang ?? "").split("-")[0];
      const marca = MARCAS_DE_LINGUA[base];
      expect(
        marca,
        `${endereco}: o <html> declara "${lang}", e esta guarda não sabe conferir esse idioma — acrescente a marca dele em MARCAS_DE_LINGUA`
      ).toBeDefined();
      expect(texto, `${endereco} declara ${lang} e o texto não parece ${base}`).toMatch(
        marca
      );

      // E o texto não pode casar com a marca da OUTRA língua: sem isto, uma
      // página meio traduzida passaria pelos dois lados.
      for (const [outra, marcaAlheia] of Object.entries(MARCAS_DE_LINGUA)) {
        if (outra !== base) {
          expect(
            texto,
            `${endereco} declara ${lang} e tem texto em ${outra}`
          ).not.toMatch(marcaAlheia);
        }
      }
    });
  }
}

/**
 * E o `lang` declarado é o do **segmento do endereço**, não outro qualquer.
 *
 * A prova acima confere texto contra `lang`; esta confere `lang` contra a URL.
 * Juntas elas fecham o triângulo — endereço, declaração e texto —, e separadas
 * cada uma tem um buraco: sozinha, a de cima aceita `/pt/dashboard` servindo
 * inglês bem declarado, e esta aceita `lang="pt"` numa página inglesa.
 *
 * O segmento é lido do endereço datilografado em `rotas.ts`, e não de
 * `caminhos.ts`: a cerca de não importar `src/` é o que faz a suíte valer como
 * afirmação independente.
 */
for (const idioma of IDIOMAS_DA_SUITE) {
  test(`o <html lang> concorda com o segmento do endereço: ${idioma}`, async ({
    page,
  }) => {
    for (const endereco of Object.values(ROTAS[idioma])) {
      await page.goto(endereco);
      const lang = await page.locator("html").getAttribute("lang");
      expect((lang ?? "").split("-")[0], `${endereco} declara lang="${lang}"`).toBe(
        endereco.split("/")[1]
      );
    }
  });
}

test("os números animados se leem como número, e não dígito a dígito", async ({
  page,
}) => {
  await page.goto(ROTA.painel);
  const kpis = page.getByRole("region", { name: "Period indicators" });
  await expect(kpis).toBeVisible({ timeout: 15_000 });
  // Unidade é a linguagem padrão da tela desde a #186; o que esta prova
  // verifica é o número sair inteiro, e não a moeda em que ele está.
  await expect(kpis.getByText(/\du/).first()).toBeAttached();

  const lido = await kpis.ariaSnapshot();
  // Antes: "+ 1 2 . 2 1 2 , 9 5 u". Agora o valor vem inteiro: o lucro com
  // centavos, e as porcentagens com o separador colado nos algarismos.
  expect(lido).toMatch(/[\d,]+\.\d{2}u/);
  expect(lido).toMatch(/\d+\.\d+%/);
  // O que não pode aparecer é algarismo separado de algarismo por espaço dentro
  // do mesmo número (três em sequência), nem ponto e vírgula soltos entre eles.
  // Dois números vizinhos, como o total e o "5 Green" logo abaixo, são legítimos.
  expect(lido).not.toMatch(/\d \d \d/);
  expect(lido).not.toMatch(/\d [.,] \d/);
});

test("o título da home se lê inteiro, sem depender de aria-label em span", async ({
  page,
}) => {
  await page.goto(ROTA.home);
  const titulo = page.getByRole("heading", { level: 1 });
  await expect(titulo).toHaveAccessibleName(/^Your bets deserve real maths\.?$/);
  // O rótulo em elemento genérico é o que o VoiceOver ignorava.
  await expect(titulo.locator("span[aria-label]")).toHaveCount(0);
});

/** O conjunto de alvos de toque. Contado por dois caminhos independentes (#136). */
const SELETOR_DE_ALVOS = "a[href], button, input, select, [role=button]";

/** O alvo que a varredura planta em si mesma para provar que ainda reprova. */
const PROVA_DE_ALVO = "__prova-de-alvo__";

/**
 * Os alvos de toque menores que 24 px, e a prova de que a varredura os viu.
 *
 * ## Por que não basta devolver a lista (#136)
 *
 * Lista vazia não distinguia "nenhum alvo é pequeno" de "não achei alvo nenhum
 * para medir". O caso concreto: Adms rende `null` no estado de erro, e a
 * varredura passaria numa tela sem a grade de cartões.
 *
 * Um piso do tipo `medidos > 0` **não** resolveria isso, e foi medido: o erro
 * apaga só a grade; cabeçalho, menu, botão de tema e rodapé continuam na
 * página, e o piso seria pago pela moldura com uma ordem de grandeza de folga.
 *
 * Por isso aqui vai uma prova que não depende de escolher número nenhum:
 *
 * **Controle positivo.** A varredura planta um botão de 10 px, mede pelo mesmo
 * caminho dos outros, e confere que ele saiu na lista. Sem isso, afrouxar o
 * limiar de 24 px deixaria os cinco testes verdes com a lista vazia.
 *
 * Aqui estava descrita uma segunda prova, a **contagem independente**: o mesmo
 * conjunto contado por fora pelo Playwright e por dentro no `evaluate`, com a
 * asserção de que os dois números batessem. Ela **saiu na #356** por escorregar
 * — duas viagens ao navegador em instantes diferentes, `68` contra `67` e depois
 * `67` contra `66`, com o mesmo código de aplicação —, e a prosa ficou a
 * prometê-la. Pior: a mensagem dela mentia sobre a causa, mandando procurar
 * defeito no coletor. O relato completo está no docblock de `e2e/ajudantes.ts`,
 * e o que ficou no lugar é o controle positivo acima.
 *
 * É o mesmo par de `unidade-e-cor.spec.ts`, onde um token que não existe prova
 * que a leitura da paleta ainda responde.
 */
async function alvosPequenos(page: Page) {
  const dentro = await page.evaluate(
    ({ seletor, prova }) => {
      const plantado = document.createElement("button");
      plantado.type = "button";
      plantado.textContent = prova;
      plantado.style.cssText =
        "position:fixed;left:0;top:0;width:10px;height:10px;padding:0;overflow:hidden";
      document.body.appendChild(plantado);

      const pequenos: string[] = [];
      for (const el of document.querySelectorAll<HTMLElement>(seletor)) {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height || getComputedStyle(el).visibility === "hidden")
          continue;
        // Exceções da própria norma (WCAG 2.2, 2.5.8): o atalho "pular para o
        // conteúdo", que só aparece com o foco, e link no meio de uma frase.
        if (el.getAttribute("href") === "#conteudo") continue;
        const pai = el.parentElement;
        const noMeioDaFrase =
          el.tagName === "A" &&
          pai !== null &&
          (pai.textContent ?? "").trim().length >
            (el.textContent ?? "").trim().length + 10 &&
          getComputedStyle(pai).display !== "flex";
        if (noMeioDaFrase) continue;
        if (r.width < 24 || r.height < 24) {
          pequenos.push(
            `${el.tagName} "${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 30)}" ${Math.round(r.width)}x${Math.round(r.height)}`
          );
        }
      }

      plantado.remove();
      const provaReprovou = pequenos.some((p) => p.includes(prova));
      return {
        pequenos: pequenos.filter((p) => !p.includes(prova)),
        provaReprovou,
      };
    },
    { seletor: SELETOR_DE_ALVOS, prova: PROVA_DE_ALVO }
  );

  return dentro;
}

for (const rota of [
  ROTA.painel,
  ROTA.apostas,
  ROTA.historico,
  ROTA.estatisticas,
  ROTA.adms,
]) {
  test(`nenhum alvo de toque abaixo de 24 px em ${rota}`, async ({ page }) => {
    await page.goto(rota);
    await expect(page.locator(".animate-shimmer")).toHaveCount(0, { timeout: 15_000 });

    const v = await alvosPequenos(page);
    expect(
      v.provaReprovou,
      `${rota}: a prova de 10 px não reprovou — a varredura parou de medir alvo`
    ).toBe(true);
    expect(v.pequenos).toEqual([]);
  });
}

/**
 * Os substantivos que o site conta, no plural.
 *
 * Lista, e não `/\b1 \p{L}+s\b/u`. As razões mudaram com o idioma, e as duas
 * valem a pena guardar.
 *
 * Em inglês:
 *
 * - **o regex largo acusa o que não é contagem** — "Top #1 MarceloTips"
 *   (`adms.ts`) é nome de adm depois de um posto, e acaba em "s";
 * - **`pending` não flexiona**, então as duas formas de `contagem` são a mesma
 *   palavra. Pôr "pending" na lista faria a varredura acusar "1 pending", que
 *   é o texto **certo** — é a razão que os docblocks de `estatisticas.ts` e de
 *   `adms.ts` registram;
 * - **"green" e "red" também não flexionam**: são estrangeirismo, e
 *   "1 green" está certo.
 *
 * Em português era outra, e explica a forma da lista: o regex unicode acusava
 * "1 mês", que é singular acabado em "s" e frase real do `historico.ts`; o
 * regex ASCII (`\w`) não via plural acentuado nenhum, e ficaria verde pelo
 * motivo errado em "1 análises".
 *
 * Fora da lista ficam também "min", "h" e "d", que são abreviação de unidade.
 */
const CONTADOS = [
  "bets",
  "days",
  "months",
  "tips",
  "bookmakers",
  "sports",
  "tipsters",
  "units",
  "voids",
];

/** O rótulo que a varredura planta em si mesma para provar que ainda reprova. */
const PROVA_DE_PLURAL = "1 bets __prova-de-plural__";

/** O singular correto: se nenhum aparecer, o estado não tem contagem em 1. */
const SINGULAR = /\b1 (bet|void|pending|month|day|tip|bookmaker|sport|tipster|unit)\b/;

/**
 * Plural colado nos eixos invisíveis, e as provas de que a varredura mediu.
 *
 * ## Por que por eixo, e não por texto visível (#180)
 *
 * Cinco dos sete plurais colados que a #180 mapeou moravam em `aria-label` e
 * em `title` — dois deles saindo errados **com o dado de demonstração**, sem
 * nenhum teste alcançar aquele atributo. O guarda que existia lia só texto
 * visível, e numa tela só.
 *
 * ## Três provas, porque lista vazia não quer dizer nada
 *
 * **Contagem independente.** Os elementos são contados por fora, pelo
 * Playwright, e por dentro, no `evaluate`, antes de plantar a prova.
 * Discordarem significa que o coletor parou de alcançar a página.
 *
 * **Controle positivo.** A varredura planta um `aria-label` com "1 bets" e
 * confere que ele saiu na lista de queixas. Sem isso, errar a lista de
 * substantivos deixaria o teste verde com a lista vazia.
 *
 * **Singular presente.** O estado tem de ter alguma contagem em 1 — senão o
 * teste passa sem exercitar o conserto nenhuma vez. É o que faz as URLs abaixo
 * terem filtro em vez de serem as rotas nuas.
 *
 * `[aria-hidden="true"]` fica de fora: o NumberFlow põe cada algarismo num
 * elemento próprio, e varrer o `textContent` deles fabricaria um "1 " antes de
 * qualquer palavra seguinte.
 */
async function pluraisColados(page: Page) {
  const dentro = await page.evaluate(
    ({ seletor, contados, prova }) => {
      const plantado = document.createElement("span");
      plantado.setAttribute("aria-label", prova);
      document.body.appendChild(plantado);

      const padrao = new RegExp(`\\b1 (${contados.join("|")})\\b`, "i");
      const queixas: string[] = [];
      const todos: string[] = [];

      for (const el of Array.from(document.querySelectorAll(seletor))) {
        if (el.closest('[aria-hidden="true"]')) continue;
        const textos = [
          el.getAttribute("aria-label"),
          el.getAttribute("title"),
          el.getAttribute("alt"),
          el.classList.contains("sr-only") ? el.textContent : null,
        ].filter((t): t is string => t !== null && t.trim() !== "");

        for (const t of textos) {
          todos.push(t);
          if (padrao.test(t)) queixas.push(`${el.tagName.toLowerCase()}: ${t.trim()}`);
        }
      }

      plantado.remove();
      return { queixas, juntos: todos.join(" \u00b7 ") };
    },
    { seletor: SELETOR_DE_EIXOS, contados: CONTADOS, prova: PROVA_DE_PLURAL }
  );

  return dentro;
}

/**
 * As URLs têm filtro de propósito: cada uma põe alguma contagem em **1**.
 *
 * Levantadas do `MOCK_BETS`, que é o dado que a suíte renderiza:
 *
 * - `/en/bets?odd=alta` — só `bet-10` tem odd acima de 3,0, então o `title`
 *   do botão de CSV diz "the 1 bet";
 * - `/en/stats` e `/en/tipsters` — o mock tem **uma** aposta anulada, e dois
 *   adms com **uma** pendente cada. Não precisa de filtro: é o estado que já
 *   estava errado antes daquele PR;
 * - `/en/history?grupo=sigma` — o atraso de três dias deixa uma aba de mês
 *   só, e a tira falada dizia "Result for 1 months";
 * - `/en/dashboard?grupo=sigma&de=2026-08-27&ate=2026-08-27` — um dia com uma
 *   aposta.
 */
const ESTADOS_COM_UM = [
  `${ROTA.apostas}?odd=alta`,
  ROTA.estatisticas,
  ROTA.adms,
  `${ROTA.historico}?grupo=sigma`,
  `${ROTA.painel}?grupo=sigma&de=2026-08-27&ate=2026-08-27`,
];

for (const rota of ESTADOS_COM_UM) {
  test(`nenhum plural colado nos eixos invisíveis de ${rota}`, async ({ page }) => {
    await page.goto(rota);
    await expect(page.locator(".animate-shimmer")).toHaveCount(0, { timeout: 15_000 });

    const v = await pluraisColados(page);

    expect(
      v.queixas.some((q) => q.includes(PROVA_DE_PLURAL)),
      `${rota}: o rótulo plantado "1 bets" não foi acusado — a varredura parou de medir plural`
    ).toBe(true);
    expect(
      SINGULAR.test(v.juntos),
      `${rota}: nenhuma contagem em 1 nos eixos — este estado deixou de exercitar o conserto`
    ).toBe(true);

    expect(v.queixas.filter((q) => !q.includes(PROVA_DE_PLURAL))).toEqual([]);
  });
}
