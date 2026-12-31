import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { problemasDoMedidor, textosSemContraste } from "./ajudantes";
import { ROTA, dentro } from "./rotas";

/**
 * Tema claro e escuro (#62).
 *
 * A troca em si é simples; o que quebra é o resto. Um tema escuro com um
 * `bg-white` esquecido, um texto que só passava de 4,5:1 sobre o branco, ou a
 * página abrindo branca e escurecendo um instante depois. A auditoria de
 * contraste no fim percorre as telas de `TELAS` nos dois temas, e é ela que segura o
 * "adaptar onde for necessário" daqui para a frente.
 */

const CHAVE = "geogetips-tema";

const tema = (page: Page) => page.evaluate(() => document.documentElement.dataset.tema);

async function guardarEscolha(page: Page, valor: "claro" | "escuro") {
  await page.addInitScript(([chave, v]) => localStorage.setItem(chave, v), [
    CHAVE,
    valor,
  ] as const);
}

test("o botão troca o tema, e a escolha vale depois de recarregar e de navegar", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto(ROTA.painel);
  const botao = page.getByRole("button", { name: "Dark theme" });
  await expect(botao).toHaveAttribute("aria-pressed", "false");
  expect(await tema(page)).toBe("claro");

  await botao.click();
  expect(await tema(page)).toBe("escuro");
  await expect(botao).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate((c) => localStorage.getItem(c), CHAVE)).toBe("escuro");

  await page.reload();
  expect(await tema(page)).toBe("escuro");

  await page.getByRole("link", { name: "Bets", exact: true }).first().click();
  await expect(page).toHaveURL(dentro("apostas"));
  expect(await tema(page)).toBe("escuro");

  await page.getByRole("button", { name: "Dark theme" }).click();
  expect(await tema(page)).toBe("claro");
});

test("sem escolha, segue o aparelho — inclusive quando ele troca com a página aberta", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(ROTA.home);
  expect(await tema(page)).toBe("escuro");

  await page.emulateMedia({ colorScheme: "light" });
  await expect.poll(() => tema(page)).toBe("claro");
});

test("a escolha guardada vale mais que o aparelho", async ({ page }) => {
  await guardarEscolha(page, "claro");
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(ROTA.home);
  expect(await tema(page)).toBe("claro");

  // E o aparelho trocar não passa por cima dela.
  await page.emulateMedia({ colorScheme: "light" });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.waitForTimeout(200);
  expect(await tema(page)).toBe("claro");
});

test("abrir já no escuro não pisca branco", async ({ page }) => {
  // O tema tem de estar no <html> antes da primeira pintura, e não depois que
  // o React hidratar. O instante em que o <body> começa a ser lido é antes
  // de qualquer pintura e de qualquer script da página — só o do <head> rodou.
  await guardarEscolha(page, "escuro");
  await page.addInitScript(() => {
    const w = window as unknown as { __temaNoBody?: string };
    new MutationObserver((_, observador) => {
      if (!document.body) return;
      w.__temaNoBody = document.documentElement.dataset.tema;
      observador.disconnect();
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto(ROTA.painel);

  expect(
    await page.evaluate(
      () => (window as unknown as { __temaNoBody?: string }).__temaNoBody
    )
  ).toBe("escuro");
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(
    "rgb(14, 12, 20)"
  );
});

test("com 'reduzir movimento', a home hidrata sem erro e não perde o tema", async ({
  browser,
}) => {
  // Com a preferência ligada, a home desenhava no navegador outra versão da
  // que veio do servidor; o React acusava (erro #418), remontava a página
  // inteira e o <html> perdia o data-tema — o site voltava para o claro.
  const contexto = await browser.newContext({ reducedMotion: "reduce" });
  const page = await contexto.newPage();
  const erros: string[] = [];
  page.on("pageerror", (e) => erros.push(e.message));
  page.on("console", (m) => m.type() === "error" && erros.push(m.text()));
  await guardarEscolha(page, "escuro");

  await page.goto(ROTA.home, { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  expect(erros).toEqual([]);
  expect(await tema(page)).toBe("escuro");
  await contexto.close();
});

/**
 * As telas que esta auditoria percorre.
 *
 * `"/"` não é rota de `ROTA`: é a raiz, que o middleware manda para `/en` por
 * `destinoDoIdioma`. Está aqui de propósito — audita o **destino** do
 * redirecionamento, que é onde quem digita o domínio chega. `COBRE_POR_DESVIO`,
 * abaixo, registra essa equivalência para a trava de completude não acusar
 * `ROTA.home` como descoberta.
 *
 * `"/nao-existe"` também não é rota: é a página de erro, que tem texto próprio e
 * nenhuma outra spec audita.
 *
 * Os termos e a privacidade entraram na #341, e eram a pior ausência da lista:
 * são as páginas com **mais texto corrido** do site — 12 e 13 seções, 25
 * parágrafos cada — e `PaginaJuridica.tsx` usa `--text-muted` em vários
 * lugares. Texto jurídico é justamente onde a tentação do cinza fraco é maior:
 * aviso de risco, nota de rodapé, "last updated".
 */
const TELAS = [
  "/",
  ROTA.painel,
  ROTA.apostas,
  ROTA.historico,
  ROTA.adms,
  ROTA.estatisticas,
  ROTA.termos,
  ROTA.privacidade,
  "/nao-existe",
];

/** Entrada da lista que audita outra rota, por redirecionamento. */
const COBRE_POR_DESVIO: Readonly<Record<string, string>> = { "/": ROTA.home };

/**
 * As rotas que **outra** spec audita, e o arquivo que o faz.
 *
 * Isto não é isenção: é endereço. As duas têm auditoria de contraste própria,
 * e repeti-la aqui só somaria minuto ao CI. A trava de completude **confere a
 * alegação no disco** — se a spec apontada perder a auditoria, ou deixar de
 * visitar a rota, a trava reprova e a rota volta para esta lista.
 *
 * Era esse o buraco da #341: a lista nunca acompanhou `ROTA`, que cresceu para
 * dez, e nada comparava as duas. O corpo da issue diz que **quatro** rotas
 * ficavam fora; medido, são duas — `/faq` e `/calculator` já têm a sua, em
 * `perguntas.spec.ts` e `calculadora.spec.ts`.
 */
const AUDITADAS_EM_OUTRO_LUGAR: Readonly<Partial<Record<keyof typeof ROTA, string>>> = {
  perguntas: "e2e/perguntas.spec.ts",
  calculadora: "e2e/calculadora.spec.ts",
};

test("toda rota de ROTA é auditada aqui, ou diz onde é auditada", () => {
  const todas = Object.values(ROTA);

  // Controle positivo com valor que não sai de `TELAS`: catálogo vazio deixaria
  // as duas asserções abaixo passando sobre nada.
  expect(todas.length, "o catálogo de rotas veio vazio").toBeGreaterThan(8);

  const aqui = TELAS.map((t) => COBRE_POR_DESVIO[t] ?? t);
  // Anotado como string[] de propósito: sem isso o tipo vira a união estreita
  // de ROTA, e `aqui.includes(r)` lá embaixo recusa um string — TELAS tem duas
  // entradas que não são rota.
  const foraDaqui: string[] = Object.keys(AUDITADAS_EM_OUTRO_LUGAR).map(
    (c) => ROTA[c as keyof typeof ROTA]
  );
  const descobertas = todas.filter((r) => !aqui.includes(r) && !foraDaqui.includes(r));
  expect(
    descobertas,
    `rota sem contraste conferido em tema nenhum:\n- ${descobertas.join("\n- ")}\n\nOu entra em TELAS, ou aponta a spec que a audita em AUDITADAS_EM_OUTRO_LUGAR.`
  ).toEqual([]);

  // E a alegação de cobertura alheia é conferida, não acreditada.
  //
  // A busca é pelo **símbolo**, `ROTA.perguntas`, e não pelo literal `/en/faq`:
  // nenhuma spec datilografa endereço, e procurar o literal reprovaria sempre.
  // Esta trava achou esse erro nela mesma na primeira rodada.
  for (const [chave, arquivo] of Object.entries(AUDITADAS_EM_OUTRO_LUGAR)) {
    const codigo = readFileSync(arquivo, "utf8");
    expect(
      codigo,
      `${arquivo} deixou de auditar contraste, e ROTA.${chave} conta com ele`
    ).toContain("contraste mínimo");
    expect(
      codigo,
      `${arquivo} deixou de visitar ROTA.${chave}, e a cobertura alegada não existe mais`
    ).toContain(`ROTA.${chave}`);
  }

  // Nenhuma rota pode estar nos dois lugares: aí a auditoria rodaria duas vezes
  // e ninguém notaria o minuto a mais.
  const dobradas = aqui.filter((r) => foraDaqui.includes(r));
  expect(
    dobradas,
    `rota auditada aqui E apontada para outra spec:\n- ${dobradas.join("\n- ")}`
  ).toEqual([]);
});

for (const nome of ["escuro", "claro"] as const) {
  test(`nenhum texto abaixo do contraste mínimo no tema ${nome}, nas ${TELAS.length} telas`, async ({
    browser,
  }) => {
    // Duas telas a mais que o teto de 120 s cobria, e as duas de mais texto
    // do site (#341). Medido depois de entrarem: ver o PR.
    test.setTimeout(180_000);
    // Sem movimento, nada está no meio de uma animação de opacidade na hora
    // de medir.
    const contexto = await browser.newContext({ reducedMotion: "reduce" });
    const page = await contexto.newPage();
    await guardarEscolha(page, nome);
    const falhas: string[] = [];

    for (const tela of TELAS) {
      await page.goto(tela, { waitUntil: "networkidle" });
      await expect.poll(() => tema(page)).toBe(nome);
      await page.waitForTimeout(400);
      const daTela = await textosSemContraste(page);
      // As queixas sobre o MEDIDOR entram na mesma lista das queixas sobre a
      // TELA, de propósito: assim uma vacuidade no Painel não aborta o laço e
      // suprime o relatório das outras telas. É o que o checar-cores.mjs
      // faz — junta tudo e sai uma vez.
      falhas.push(...problemasDoMedidor(daTela, tela));
      falhas.push(...daTela.falhas.map((f) => `${tela} ${f}`));

      // O que só aparece com clique: diálogo e lista suspensa.
      if (tela === ROTA.apostas) {
        await page
          .getByRole("button", { name: /^View details: / })
          .first()
          .click();
        await expect(page.getByRole("dialog")).toBeVisible();
        const doDetalhe = await textosSemContraste(page);
        falhas.push(...problemasDoMedidor(doDetalhe, `${tela} [detalhe]`));
        falhas.push(...doDetalhe.falhas.map((f) => `${tela} [detalhe] ${f}`));
        await page.keyboard.press("Escape");
      }
      if (tela === ROTA.estatisticas) {
        await page
          .getByRole("button", { name: "View every bookmaker in detail" })
          .click();
        await expect(page.getByRole("dialog")).toBeVisible({ timeout: 15_000 });
        const dasCasas = await textosSemContraste(page);
        falhas.push(...problemasDoMedidor(dasCasas, `${tela} [casas]`));
        falhas.push(...dasCasas.falhas.map((f) => `${tela} [casas] ${f}`));
        await page.keyboard.press("Escape");
      }
    }

    expect(falhas).toEqual([]);
    await contexto.close();
  });
}

/**
 * O contorno da pílula de casa: em todas no escuro, nas medidas no claro
 * (#566, #568).
 *
 * O `bg` de cada casa no registro escurece até a arte dela passar de 4,5:1, e
 * marca escura acaba com um fundo quase igual ao do cartão: medido na tela ao
 * vivo em 21/12/2026, Cloudbet ficava a 1,03 do cartão, Kalshi a 1,08, Jogou a
 * 1,09 — dez das treze pílulas visíveis abaixo de 1,6. A pílula perdia a forma
 * e sobrava a logo a flutuar. O `dark:ring-1` de `BookieBadge` repôs a forma.
 *
 * No claro o mesmo acontece do outro lado: marca de identidade branca não tem
 * para onde escurecer, e nove casas ficam abaixo de 1,3:1 contra o cartão —
 * quatro delas em branco exato, que sobre cartão branco dá 1,00. Quais são as
 * nove, e quantas, sai medido em `BookieBadge.test.ts`. Lá o contorno é
 * incondicional porque o traço é branco a 14% e o teto pega mais de um terço
 * do registro; aqui é preto a 12%, linha bem mais marcada, e põe-se só onde a
 * medida pede (#568).
 *
 * ## As duas metades, em cada tema
 *
 * Até a #568 esta trava afirmava "no claro, nenhuma" — e media isso. A decisão
 * mudou, e a trava muda com ela, continuando de duas metades em vez de virar
 * afirmação vazia:
 *
 * - no escuro, **toda** pílula tem o anel;
 * - no claro, tem anel **exatamente** quem a medida escolhe — e o teste exige
 *   que as duas respostas apareçam na tela, senão não estaria a medir um "se e
 *   somente se" e sim metade dele.
 *
 * ## O que é lido e o que é datilografado
 *
 * A cor do traço e a do cartão são **lidas do próprio documento**. Um
 * `rgba(255,255,255,0.14)` escrito aqui passaria a mentir no dia em que
 * `--border-strong` mudasse, e passaria calado. A do traço é canonizada pelo
 * navegador antes de comparar, para a trava não depender de o token estar
 * escrito em `rgba(...)` ou em hexadecimal.
 *
 * O teto, esse, é datilografado, como todo valor deste diretório: é o que faz a
 * medição de tela valer como afirmação independente do que `src/lib/contraste.ts`
 * calcula. Divergirem é para reprovar, não para se ajustarem em silêncio.
 *
 * O TAMANHO do registro é a exceção, e não se datilografa nesta pasta: nada
 * aqui o mede, e uma busca pelo registro não passa por aqui — foi assim que
 * três frases da suíte ficaram com a contagem de antes depois de o registro
 * crescer (#660). `npm run checar:numeros` reprova quem o escrever de novo.
 *
 * Mede a pílula de casa COM logo, que hoje são todas as do registro: não há
 * casa de monograma, e quem o cobra é `BookieBadge.test.ts`. A neutra de
 * reserva — a de casa não cadastrada — partilha a mesma constante
 * `BASE`, mas não aparece nos dados da suíte, então não dá para medi-la aqui
 * sem inventar uma casa falsa; quem a cobre é `BookieBadge.test.ts`.
 */
const TETO_DO_CONTORNO = 1.3;

/**
 * Contraste WCAG entre duas cores que o navegador devolveu em `rgb(...)`.
 *
 * Cópia da fórmula, e de propósito: `ajudantes.ts` tem a dele dentro de um
 * `page.evaluate`, onde nada deste arquivo alcança. Esta roda no Node, sobre as
 * cores que já saíram da página.
 *
 * Devolve `null` para o que não souber ler, em vez de um número. Fundo
 * transparente ou `color-mix` não medido daria contraste alto, o anel pareceria
 * dispensável e a trava passaria sem ter olhado — quem chama trata `null` como
 * reprovação, nunca como "não se aplica".
 */
function razaoEntre(a: string, b: string): number | null {
  const canais = (cor: string): number[] | null => {
    const m = /^rgba?\(([^)]+)\)$/.exec(cor.trim());
    if (!m) return null;
    const p = m[1].split(/[,/]/).map((x) => Number.parseFloat(x.trim()));
    if (p.length < 3 || p.slice(0, 3).some(Number.isNaN)) return null;
    // Fundo semitransparente não é fundo: não dá para saber o que está atrás.
    if (p.length > 3 && p[3] < 0.99) return null;
    return p.slice(0, 3);
  };

  const luz = (c: number[]) =>
    [0.2126, 0.7152, 0.0722].reduce((soma, peso, i) => {
      const v = c[i] / 255;
      return soma + peso * (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    }, 0);

  const [x, y] = [canais(a), canais(b)];
  if (!(x && y)) return null;
  const [alto, baixo] = [luz(x), luz(y)].sort((p, q) => q - p);
  return (alto + 0.05) / (baixo + 0.05);
}

for (const nome of ["escuro", "claro"] as const) {
  const sempre = nome === "escuro";

  test(`o contorno da pílula de casa ${sempre ? "está em todas" : "segue a medida"} no tema ${nome}`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await guardarEscolha(page, nome);
    await page.goto(ROTA.apostas, { waitUntil: "networkidle" });
    await expect.poll(() => tema(page)).toBe(nome);

    // Espera e controle positivo no mesmo passo: a tela desenha as pílulas
    // depois de a planilha chegar, e lista vazia passaria por "todas certas".
    await expect
      .poll(() => page.locator('img[src*="/casas/"]').count(), { timeout: 20_000 })
      .toBeGreaterThanOrEqual(5);

    const daTela = await page.evaluate(() => {
      const canonica = (valor: string) => {
        const prova = document.createElement("span");
        prova.style.color = valor;
        document.body.appendChild(prova);
        const cor = getComputedStyle(prova).color;
        prova.remove();
        return cor;
      };
      const token = (n: string) =>
        canonica(getComputedStyle(document.documentElement).getPropertyValue(n).trim());

      // `closest` e não `parentElement`: a casa com arte compacta embrulha a
      // logo num `<picture>` (#617), e o pai direto passou a ser ele. Como o
      // `<picture>` não tem fundo, a pílula saía como "fundo que não se sabe
      // ler" — que esta trava trata como reprovação, e bem. O que ela quer é a
      // PÍLULA, e a pílula é quem leva o `title` com o nome da casa.
      const pilulas = [...document.querySelectorAll('img[src*="/casas/"]')]
        .map((img) => img.closest("span[title]"))
        .filter((e): e is HTMLElement => e !== null);

      return {
        traco: token("--border-strong"),
        cartao: token("--bg-card"),
        pilulas: pilulas.map((e) => {
          const estilo = getComputedStyle(e);
          return {
            casa: e.getAttribute("title") ?? "(pílula sem título)",
            fundo: estilo.backgroundColor,
            sombra: estilo.boxShadow,
          };
        }),
      };
    });

    const medido = daTela.pilulas;

    // O segundo controle positivo guarda o seletor de DENTRO do evaluate: ele
    // pode divergir do locator acima sem que ninguém repare.
    expect(
      medido.length,
      "a varredura de dentro da página não achou pílula nenhuma"
    ).toBeGreaterThanOrEqual(5);

    const anel = `${daTela.traco} 0px 0px 0px 1px`;
    const temAnel = (sombra: string) => sombra.includes(anel);

    // Fundo que não se sabe ler é reprovação, não isenção.
    const cegas = medido.filter((p) => razaoEntre(p.fundo, daTela.cartao) === null);
    expect(
      cegas.map((p) => `${p.casa}: fundo ${p.fundo}`),
      "pílula cujo fundo esta trava não soube medir"
    ).toEqual([]);

    const comVeredito = medido.map((p) => ({
      ...p,
      // No escuro a resposta é "sempre"; no claro sai da medida contra o cartão.
      deveria:
        sempre || (razaoEntre(p.fundo, daTela.cartao) as number) < TETO_DO_CONTORNO,
    }));

    if (!sempre) {
      // Sem os dois lados na tela, o "se e somente se" seria metade de uma
      // afirmação: um teste que só visse casa de marca colorida passaria
      // igualzinho com o contorno do claro desligado.
      //
      // A suíte roda com `NEXT_PUBLIC_USE_MOCK`, então quem decide se os dois
      // lados aparecem é `src/lib/data.ts`: a Bravo está lá por isto, e o
      // comentário dela diz por quê. Reprovar aqui quer dizer que a última casa
      // de marca branca saiu do mock — não é para afrouxar o teste, é para pôr
      // uma de volta.
      expect(
        comVeredito.filter((p) => p.deveria).map((p) => p.casa),
        "nenhuma pílula na tela deveria ter contorno: a metade 'tem' ficou por medir"
      ).not.toEqual([]);
      expect(
        comVeredito.filter((p) => !p.deveria).map((p) => p.casa),
        "toda pílula na tela deveria ter contorno: a metade 'não tem' ficou por medir"
      ).not.toEqual([]);
    }

    const erradas = comVeredito.filter((p) => temAnel(p.sombra) !== p.deveria);

    expect(
      erradas.map(
        (p) =>
          `${p.casa} (fundo ${p.fundo}, ${razaoEntre(p.fundo, daTela.cartao)?.toFixed(2)}:1 contra o cartão): ` +
          `${p.deveria ? "devia ter contorno e não tem" : "tem contorno e não devia"} — ${p.sombra}`
      ),
      sempre
        ? `pílula sem o contorno de --border-strong, que deveria ser "${anel}"`
        : `no claro o contorno segue a medida: abaixo de ${TETO_DO_CONTORNO}:1 contra o cartão, tem; acima, não`
    ).toEqual([]);
  });
}
