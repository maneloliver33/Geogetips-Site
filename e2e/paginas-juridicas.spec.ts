import { expect, test } from "@playwright/test";
import { ROTA } from "./rotas";

/**
 * As duas páginas jurídicas na tela (#312).
 *
 * ## Por que de tela, tendo os testes de unidade
 *
 * `src/texto/juridico.test.ts` confere o dicionário e `src/lib/juridico.test.ts`
 * confere as chaves contra o código. Nenhum dos dois sabe se a página **existe**
 * — os dois passariam inteiros com as rotas fora do `SLUG`, que é exatamente o
 * estado em que o site estava hoje de manhã: o texto não existia, e nada
 * acusava, porque não havia texto para acusar.
 *
 * Aqui é o outro lado: o documento responde num endereço, aparece pintado, e o
 * rodapé leva até ele de qualquer tela.
 *
 * ## As frases são datilografadas, como em toda suíte daqui
 *
 * Nada importa de `src/`. Num documento jurídico isso pesa mais que no resto do
 * site: se o teste lesse o dicionário, mudar a política e o teste de uma vez
 * ficaria verde — e "a política mudou e ninguém viu" é o defeito que uma página
 * de compromisso não pode ter.
 *
 * ## O que já está coberto por outro teste, e não se repete aqui
 *
 * O bloco de conformidade. `conformidade-na-tela.spec.ts` percorre
 * `Object.keys(ROTA)`, então as duas rotas novas entraram naquela trava no
 * instante em que entraram no mapa — com as oito frases cobradas uma a uma. É
 * o motivo pelo qual acrescentar rota ao mapa importa mais que acrescentá-la a
 * qualquer uma das outras listas.
 */

/** As cinco chaves, datilografadas. Divergir daqui é a política mentindo. */
const CHAVES = [
  "geogetips-tema",
  "geogetips:unidade",
  "geogetips:modo-valor",
  "geogetips:moeda",
  "geogetips:kelly",
] as const;

const PAGINAS = [
  { chave: "termos" as const, caminho: ROTA.termos, titulo: "Terms of Use" },
  { chave: "privacidade" as const, caminho: ROTA.privacidade, titulo: "Privacy Policy" },
];

for (const { chave, caminho, titulo } of PAGINAS) {
  test(`${chave} responde e diz o próprio nome no <h1>`, async ({ page }) => {
    const resposta = await page.goto(caminho);
    expect(resposta?.status(), `${caminho} não respondeu 200`).toBe(200);
    await expect(page.locator("h1")).toHaveText(titulo);
  });

  test(`${chave} diz quando foi atualizada`, async ({ page }) => {
    await page.goto(caminho);
    // Documento jurídico sem data é documento que ninguém sabe se mudou.
    await expect(page.getByText(/Last updated: \d{1,2} \w+ \d{4}/)).toBeVisible();
  });

  test(`${chave} dá um endereço para quem precisar responder`, async ({ page }) => {
    await page.goto(caminho);
    await expect(
      page.getByRole("link", { name: "contact@geogetips.com" }).first()
    ).toBeVisible();
  });

  test(`${chave} está em inglês, sem acento sobrando`, async ({ page }) => {
    await page.goto(caminho);
    // A regra é "texto que não declara outra língua tem de ser inglês", e não
    // "não há acento na página". É mais forte: obriga quem acrescentar prosa
    // estrangeira ao cromo a **marcá-la**, em vez de a esconder da varredura.
    //
    // Hoje as duas dão no mesmo, porque o cromo é inglês inteiro: o seletor de
    // idioma não desenha com um idioma só. Ao medir a #449 — português ligado
    // numa árvore de trabalho — ele passou a desenhar, trouxe "Português" para o
    // rodapé de toda página, inglesas incluídas, e estas duas provas reprovaram.
    //
    // O conserto foi no seletor (#642), que escrevia `hrefLang` e não `lang`: o
    // autônimo não declarava a própria língua, e o leitor de tela lia-o com
    // fonética inglesa. Apertar o locator para o documento jurídico teria feito o
    // vermelho sumir deixando esse defeito de pé — e tirava da varredura o cromo
    // inteiro, que nenhuma outra prova, de tela ou de unidade, confere por
    // acento. A regra abaixo é o que torna o conserto conferível: enquanto o
    // `lang` estiver lá, o rótulo sai da varredura; se alguém o tirar, volta a
    // reprovar.
    //
    // Os nós saem do DOM **vivo**, e não de um `cloneNode`: `innerText` de nó
    // destacado degrada para `textContent` e cola as palavras, o que estragaria
    // o piso de 1500 e a leitura.
    const texto = (
      await page.evaluate(() => {
        const doDocumento = document.documentElement.lang;
        for (const no of document.querySelectorAll("[lang]")) {
          if (no.getAttribute("lang") !== doDocumento) no.remove();
        }
        // O corpo inteiro, cromo incluído: era esse o alcance antes (o
        // `locator("main, body").first()` que estava aqui resolve em BODY, por
        // ordem de documento) e é o que torna estas duas as únicas provas que
        // varrem a moldura do site por acento.
        return document.body.innerText;
      })
    ).replace(/GeogeTips/g, "");
    // O controle positivo: sem ele, uma página vazia passaria.
    expect(texto.length, `${caminho} veio quase vazia`).toBeGreaterThan(1500);
    expect(texto, `acento em ${caminho}`).not.toMatch(/[À-ÿ]/);
  });
}

test("o rodapé leva às duas, a partir de outra tela", async ({ page }) => {
  await page.goto(ROTA.painel);
  const rodape = page.locator("footer");

  await rodape.getByRole("link", { name: "Terms" }).click();
  await expect(page).toHaveURL(new RegExp(`${ROTA.termos}$`));

  await page.locator("footer").getByRole("link", { name: "Privacy" }).click();
  await expect(page).toHaveURL(new RegExp(`${ROTA.privacidade}$`));
});

test("a privacidade lista as cinco chaves, uma a uma, visíveis", async ({ page }) => {
  await page.goto(ROTA.privacidade);

  for (const chave of CHAVES) {
    // Visível, e não só presente: a pessoa vai procurar este nome nas
    // configurações do navegador, caractere a caractere.
    await expect(page.getByText(chave, { exact: true }), `falta ${chave}`).toBeVisible();
  }

  // E diz quantas são, por extenso — a frase que envelhece se alguém
  // acrescentar uma sexta sem reler o texto.
  await expect(page.getByText("five small settings")).toBeVisible();
});

test("a privacidade afirma as ausências, na tela", async ({ page }) => {
  await page.goto(ROTA.privacidade);
  const corpo = page.locator("body");

  await expect(corpo.getByText("no cookies", { exact: false }).first()).toBeVisible();
  await expect(
    corpo.getByText("no advertising trackers", { exact: false }).first()
  ).toBeVisible();
  await expect(
    corpo.getByText("no fonts, no advertising pixels", { exact: false }).first()
  ).toBeVisible();
});

/**
 * As duas afirmações de comportamento, medidas em vez de prometidas (#428).
 *
 * A política diz que o site não serve cookie e que a única coisa que ele
 * carrega de fora do conteúdo é o contador, do próprio domínio. Até a #428
 * isso era medição à mão, registrada num docblock com data — e docblock com
 * data envelhece em silêncio. Aqui ela roda a cada rodada.
 *
 * O cookie se mede no cabeçalho da resposta, que é onde ele viajaria. Os
 * scripts se medem no DOM **vivo**, e não no HTML servido, porque script
 * injetado depois da hidratação não aparece nos bytes — e é exatamente assim
 * que um rastreador entraria sem ninguém ver.
 */
test("nenhuma das dez rotas serve cookie", async ({ request }) => {
  for (const caminho of Object.values(ROTA)) {
    const resposta = await request.get(caminho);
    expect(resposta.status(), caminho).toBe(200);
    // `headersArray`, e não `headers()`: um `Set-Cookie` repetido colapsa num
    // valor só no objeto, e a contagem mentiria.
    const cookies = (await resposta.headersArray()).filter(
      (h) => h.name.toLowerCase() === "set-cookie"
    );
    expect(cookies, caminho).toEqual([]);
  }
});

test("o único script que não é a página vem do próprio domínio", async ({ page }) => {
  for (const caminho of [ROTA.home, ROTA.apostas, ROTA.privacidade]) {
    await page.goto(caminho);
    // Espera a hidratação terminar, senão o contador ainda não entrou e o
    // teste passaria por chegar cedo demais.
    await expect(page.locator("footer")).toBeVisible();

    const fontes = await page.evaluate(() =>
      [...document.querySelectorAll("script[src], iframe[src]")].map(
        (e) => new URL((e as HTMLScriptElement).src, location.href).href
      )
    );

    for (const fonte of fontes) {
      const url = new URL(fonte);
      // Mesma origem, sempre. É esta a promessa da política, e é a única que
      // se sustenta: o caminho do contador é escolha da Vercel — em produção
      // ele vem de um endereço com hash, e não de `/_vercel/insights/`, para
      // escapar de extensão que bloqueia (#430). Cobrar prefixo aqui era
      // cobrar uma crença errada que a suíte nunca exercitava, porque fora da
      // Vercel o contador não carrega.
      expect(url.origin, `${caminho} → ${fonte}`).toBe(new URL(page.url()).origin);
    }

    // E tudo o que sobrou vem do empacotador — o que, de quebra, é a prova da
    // bandeira: fora da Vercel `MEDIR_AUDIENCIA` é falso e o contador não
    // carrega, então qualquer script que não seja do Next já é alguma coisa
    // que ninguém pediu.
    //
    // Era uma segunda asserção, cobrando a ausência de `/_vercel/insights/`.
    // Saiu na #430, por cobrar pouco demais: o contador em produção vem de um
    // endereço com hash, então aquela linha passaria mesmo com um contador
    // carregado. Esta, exigindo `/_next/` de todos, pega os dois casos.
    //
    // O lado de produção não é alcançável daqui, e o teste não finge que é: o
    // que prende aquele lado é `bandeiras.test.ts`, que mede a regra, e a
    // seção "What we count" da política, que diz o que ela liga.
    for (const fonte of fontes) {
      expect(
        new URL(fonte).pathname.startsWith("/_next/"),
        `${caminho} → ${fonte}: só o empacotador pode servir script aqui`
      ).toBe(true);
    }
  }
});

/**
 * A contagem de visitas se declara na própria página (#428).
 *
 * A guarda de cima cobra as ausências. Esta cobra a presença: desde que o site
 * conta visitas, uma política que só liste o que ele não faz é verdadeira por
 * omissão. O teste lê a seção na tela, e não o dicionário, porque é na tela
 * que a pessoa procura — e porque a seção precisa estar alcançável pelo
 * sumário, como as outras.
 */
test("a privacidade declara a contagem de visitas, na tela", async ({ page }) => {
  await page.goto(`${ROTA.privacidade}#what-we-count`);

  const secao = page.locator("#what-we-count");
  await expect(secao).toBeVisible();
  await expect(secao.getByRole("heading")).toHaveText("What we count");

  // O que ela conta, de onde o script vem, e o limite que a torna defensável.
  await expect(secao).toContainText("where the visit came from");
  await expect(secao).toContainText("cannot be followed to another website");
  await expect(secao).toContainText("never see a visitor");
  await expect(page.locator("#cookies")).toContainText(
    "served from this site's own domain"
  );
});

test("os termos mandam quem precisa de ajuda ao canal do Reino Unido", async ({
  page,
}) => {
  await page.goto(ROTA.termos);
  // Duas vezes na página: na seção dos links de fora e na de pedir ajuda. As
  // duas têm de ir ao mesmo lugar — foi um par rótulo/destino divergente que
  // criou a #307.
  const links = page.locator("main a, body a").filter({ hasText: "BeGambleAware" });
  const quantos = await links.count();
  expect(quantos, "nenhum link do BeGambleAware nos termos").toBeGreaterThan(0);
  for (let i = 0; i < quantos; i += 1) {
    await expect(links.nth(i)).toHaveAttribute("href", /begambleaware\.org/);
  }
});

test("a âncora de uma seção leva ao lugar certo", async ({ page }) => {
  // Quem cita uma política cita uma seção. Âncora quebrada transforma a
  // citação num link para o alto da página.
  await page.goto(`${ROTA.privacidade}#cookies`);
  await expect(page.locator("#cookies")).toBeVisible();
  await expect(page.locator("#cookies").getByRole("heading")).toHaveText("Cookies");
});

test("num telefone de 375 px as duas cabem, sem barra lateral", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });

  for (const { caminho } of PAGINAS) {
    await page.goto(caminho);
    const estoura = await page.evaluate(
      () =>
        document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
    );
    expect(estoura, `${caminho} estoura a largura em 375 px`).toBe(false);
  }
});
