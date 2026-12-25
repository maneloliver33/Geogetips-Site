import { type Page, expect, test } from "@playwright/test";
import { telaHidratada } from "./ajudantes";
import { ROTA } from "./rotas";

/**
 * A pílula e o nome do jogo nas telas estreitas (#605 e #617).
 *
 * O cartão do feed põe esporte, nome da partida e pílula da casa na mesma
 * linha. Até a #605 o telefone perdia das duas pontas: o nome era cortado com
 * reticência — 21 dos 162 cartões, medidos em produção a 375px a 24/12/2026 —
 * e a logo da casa mais comprida saía a 5px de altura, ilegível.
 *
 * Agora o nome quebra em vez de cortar abaixo de `sm:`, e o piso de altura da
 * logo entra a partir de `sm:` em vez de `md:`. Nenhuma das duas tem trava de
 * unidade possível: as duas são o que o navegador faz com a classe, e não o
 * que a função devolve. Daí estarem aqui.
 *
 * ## Cada prova confere primeiro que TINHA o que medir
 *
 * Uma prova destas passa sozinha quando o mock não traz o caso: nome curto
 * nunca é cortado, e casa de arte quadrada nunca precisa de piso. Isso seria
 * verde sem medida nenhuma — e o mock muda, que é de onde vem o risco.
 *
 * Por isso cada uma mede antes a MATÉRIA-PRIMA e reprova se ela faltar:
 *
 * - a do nome calcula a largura que cada nome pediria numa linha só, e exige
 *   que pelo menos um não caiba na caixa que tem. Sem isso, "nenhum cortado"
 *   não quer dizer nada;
 * - a da logo exige que o piso tenha alargado pelo menos uma pílula além do
 *   teto normal. Sem isso, "nenhuma baixa" só diz que não há arte comprida.
 *
 * ## E as duas da #617, no fim do arquivo
 *
 * A mesma linha, o mesmo degrau, outro assunto: a casa de arte muito comprida
 * passa a ter DUAS artes, e abaixo de `sm:` desenha o símbolo sozinho. Uma
 * prova por banda do degrau, e a cerca delas é o DADO — a casa estar no feed
 * do mock —, não o `<picture>` que elas medem.
 *
 * Todas as quatro medem a altura DESENHADA, `min(altura da caixa, largura
 * dividida pela razão)`. A da caixa vem de variável CSS e não depende de o
 * arquivo ter chegado: lê de volta o que o componente escreveu.
 */

const CELULAR = { width: 375, height: 812 };

/**
 * O degrau exato em que o piso entra, e não uma largura redonda acima dele.
 *
 * `sm:` é 640px no Tailwind, e é aqui que a pílula alargada tem menos espaço
 * para caber sem empurrar o nome. Medir a 768 ou a 1024 mediria o caso fácil.
 */
const DEGRAU_DO_PISO = { width: 640, height: 900 };

/** O mesmo `ALTURA_MIN_LOGO` de `BookieBadge.tsx`. */
const PISO_DA_LOGO = 10;

/** O mesmo `LARGURA_MAX_LOGO` de lá: o teto de quem não precisa de piso. */
const TETO_SEM_PISO = 64;
/** Arredondamento de `naturalWidth`/`naturalHeight` de SVG, em pixels. */
const FOLGA_DA_REGUA = 0.5;

/** `ALTURA_LOGO` de `BookieBadge.tsx`: a altura cheia de uma logo. */
const ALTURA_CHEIA = 15;

/**
 * A casa que o mock usa para provar a arte compacta (#617).
 *
 * É a única do registro com duas artes, e está em `src/lib/data.ts` por isso.
 * A cerca das provas de baixo olha ESTE nome no feed, e não o `<picture>` —
 * que é o que elas medem.
 */
const CASA_DE_DUAS_ARTES = "Cloudbet";

/**
 * Espera o feed TER DESENHADO, e não só a página ter hidratado.
 *
 * `telaHidratada` olha o botão de tema, que existe antes de o dado chegar.
 * Medir aí lê zero cartões — e, sem a guarda de contagem que estas duas provas
 * têm, isso passaria por "nenhum nome cortado".
 */
async function feedDesenhado(page: Page) {
  await expect(page.locator('img[src*="/casas/"]').first()).toBeVisible({
    timeout: 20_000,
  });
  // E pelo menos uma DECODIFICADA, não só visível: `naturalWidth` é 0 enquanto
  // o arquivo não chega, e a razão da arte sai 0 com ele. Medir aí faz a cerca
  // de matéria-prima estourar a culpar o mock, por um defeito que é da espera.
  //
  // `some` e não `every`: as logos abaixo da dobra são preguiçosas e nunca
  // ficam completas sem rolagem. As de razão 0 caem sozinhas da cerca, que
  // filtra por razão — então medir só as decodificadas é o certo, não um
  // atalho.
  await expect
    .poll(
      () =>
        page.evaluate(() =>
          [...document.querySelectorAll('img[src*="/casas/"]')].some(
            (i) =>
              (i as HTMLImageElement).complete && (i as HTMLImageElement).naturalWidth > 0
          )
        ),
      { timeout: 20_000 }
    )
    .toBe(true);
}

/** Lê cada cabeçalho de cartão do feed: esporte, nome e pílula. */
async function cabecalhosDoFeed(page: Page) {
  return page.evaluate(() => {
    const linhas = new Set<HTMLElement>();
    for (const img of document.querySelectorAll('img[src*="/casas/"]')) {
      let no: HTMLElement | null = img.parentElement;
      // Sobe até à linha que tem as três peças do cabeçalho.
      for (let i = 0; i < 6 && no; i++) {
        if (
          no.children.length === 3 &&
          no.contains(img) &&
          no.children[1].tagName === "SPAN"
        ) {
          linhas.add(no);
          break;
        }
        no = no.parentElement;
      }
    }
    return [...linhas].map((linha) => {
      const nome = linha.children[1] as HTMLElement;
      const logo = linha.querySelector("img") as HTMLImageElement;
      // A largura que o nome pediria numa linha só, que é o que o `truncate`
      // escondia. Mede-se forçando `nowrap` e repondo o valor a seguir.
      const antes = nome.style.whiteSpace;
      nome.style.whiteSpace = "nowrap";
      const numaLinhaSo = nome.scrollWidth;
      nome.style.whiteSpace = antes;
      const caixa = nome.getBoundingClientRect();
      const cx = logo.getBoundingClientRect();
      // A razão da ARTE, lida do arquivo que o navegador carregou. Não vem do
      // registro nem da caixa, por isso não se mexe com o degrau.
      const razao = logo.naturalHeight ? logo.naturalWidth / logo.naturalHeight : 0;
      // E a altura DESENHADA, que é o que se lê na tela. `object-contain`
      // encaixa a arte na caixa: quando a caixa é espremida na largura, a
      // altura dela continua a dizer o valor declarado e a arte encolhe.
      const desenhada = razao ? Math.min(cx.height, cx.width / razao) : cx.height;
      return {
        texto: (nome.textContent ?? "").trim(),
        tem: Math.round(caixa.width),
        numaLinhaSo,
        cortado: nome.scrollWidth > nome.clientWidth + 1,
        logoLargura: Math.round(cx.width),
        logoCaixaAltura: Math.round(cx.height),
        logoRazao: Number(razao.toFixed(2)),
        logoDesenhada: Number(desenhada.toFixed(1)),
      };
    });
  });
}

test("no telefone o nome da partida quebra, e nenhum é cortado", async ({ page }) => {
  await page.setViewportSize(CELULAR);
  await page.goto(ROTA.apostas);
  await telaHidratada(page);
  await feedDesenhado(page);

  const linhas = await cabecalhosDoFeed(page);
  expect(linhas.length, "o feed não desenhou cartão nenhum para medir").toBeGreaterThan(
    0
  );

  // A matéria-prima: algum nome que NÃO caiba numa linha só. Sem isso a
  // afirmação de baixo passa sem medir nada.
  const apertados = linhas.filter((l) => l.numaLinhaSo > l.tem + 1);
  expect(
    apertados.map((l) => `${l.texto} pede ${l.numaLinhaSo}px e tem ${l.tem}`),
    "nenhum nome do mock é longo o bastante para esta prova medir alguma coisa: " +
      "ponha um nome de partida mais comprido em src/lib/data.ts"
  ).not.toEqual([]);

  const cortados = linhas.filter((l) => l.cortado).map((l) => `${l.texto} em ${l.tem}px`);
  expect(cortados, "nome de partida cortado no telefone").toEqual([]);
});

test("no degrau de 640px a logo comprida chega ao piso de altura", async ({ page }) => {
  await page.setViewportSize(DEGRAU_DO_PISO);
  await page.goto(ROTA.apostas);
  await telaHidratada(page);
  await feedDesenhado(page);

  const linhas = await cabecalhosDoFeed(page);
  expect(linhas.length, "o feed não desenhou cartão nenhum para medir").toBeGreaterThan(
    0
  );

  // A matéria-prima é a RAZÃO da arte, lida do arquivo — e não a largura que
  // saiu, que é o próprio comportamento em teste. Medida pela largura, repor
  // `md:` fazia a cerca estourar primeiro, a culpar o mock, e a asserção de
  // baixo nunca corria.
  const compridas = linhas.filter((l) => l.logoRazao > TETO_SEM_PISO / PISO_DA_LOGO);
  expect(
    compridas.map((l) => `${l.texto} ${l.logoRazao}:1`),
    `nenhuma casa do mock tem arte acima de ${TETO_SEM_PISO / PISO_DA_LOGO}:1, ` +
      "que é onde o piso age: ponha uma em src/lib/data.ts"
  ).not.toEqual([]);

  // A altura DESENHADA, não a da caixa. A caixa é `h-[var(--logo-h-larga)]`, e
  // `caixaDaLogo` garante que essa variável nunca é menor que o piso para
  // proporção nenhuma — medi-la seria ler de volta o que o componente escreveu.
  //
  // A folga de meio pixel é da RÉGUA, não do piso. O Chromium devolve
  // `naturalWidth` e `naturalHeight` inteiros para SVG: a Bravo tem viewBox
  // 357,4 × 32,2 e sai como 357 × 32, o que move a razão de 11,0994 para
  // 11,1563 e a arte de 10,00 para 9,95. Conferido contra o arquivo. Meio pixel
  // cobre esse arredondamento com sobra e continua longe do que interessa
  // apanhar: sem o piso a mesma arte sai a 6px, e no Painel a 7,9.
  const baixas = compridas
    .filter((l) => l.logoDesenhada < PISO_DA_LOGO - FOLGA_DA_REGUA)
    .map(
      (l) =>
        `${l.texto}: arte ${l.logoDesenhada}px em caixa ${l.logoLargura}x${l.logoCaixaAltura}`
    );
  expect(baixas, "logo desenhada abaixo do piso de altura em 640px").toEqual([]);

  // E o preço: a pílula alargada não pode empurrar nome nenhum para o corte.
  const cortados = linhas.filter((l) => l.cortado).map((l) => l.texto);
  expect(cortados, "a pílula alargada cortou o nome da partida").toEqual([]);
});

/**
 * A arte compacta, nas duas bandas do degrau (#617).
 *
 * Abaixo de `sm:` a pílula está presa ao teto de 64px e a arte comprida da
 * Cloudbet desenhava 5px de altura — o piso não a alcança ali, porque abaixo
 * de 640 não há largura a ceder. O símbolo sozinho cabe no teto à altura
 * cheia.
 *
 * Mede o que foi DESENHADO e o que foi BAIXADO: `currentSrc` diz qual das duas
 * fontes o `<picture>` escolheu, e a altura desenhada diz se a escolha serviu
 * para alguma coisa. Uma sem a outra deixa passar meio defeito — fonte certa
 * com caixa errada, ou caixa certa com a arte que não é.
 */
async function pilulaDeDuasArtes(page: Page) {
  // A cerca: o DADO. Se a casa sair de `src/lib/data.ts`, isto reprova com o
  // que fazer, em vez de a varredura achar zero e passar verde sem medir.
  const selo = page.locator(`span[title="${CASA_DE_DUAS_ARTES}"]`).first();
  await expect(
    selo,
    `${CASA_DE_DUAS_ARTES} não está no feed do mock: é a única casa com arte ` +
      "compacta, e sem ela esta prova não mede nada. Ponha-a em src/lib/data.ts"
  ).toBeVisible({ timeout: 20_000 });

  return selo.locator("img").evaluate(async (img: HTMLImageElement) => {
    img.loading = "eager";
    if (!img.complete || !img.naturalWidth) {
      await new Promise((r) => {
        img.addEventListener("load", r, { once: true });
        img.addEventListener("error", r, { once: true });
        setTimeout(r, 10_000);
      });
    }
    const r = img.getBoundingClientRect();
    const razao = img.naturalHeight ? img.naturalWidth / img.naturalHeight : 0;
    return {
      arquivo: (img.currentSrc || img.src).split("/").pop() ?? "",
      razao: Number(razao.toFixed(2)),
      // SEM recurso à altura da caixa quando a arte não chegou. `razao` é 0
      // com arquivo em 404, e cair para `r.height` devolvia os 15px que a
      // variável CSS escreveu — as duas provas passavam com a pílula VAZIA.
      // `null` obriga quem chama a reprovar, que é o certo: arte que não
      // carregou não é arte que mede bem.
      desenhada: razao ? Number(Math.min(r.height, r.width / razao).toFixed(1)) : null,
      caixa: `${Math.round(r.width)}x${Math.round(r.height)}`,
    };
  });
}

/**
 * Reprova se a arte não chegou, antes de medir o que quer que seja.
 *
 * É a mesma regra da #605 noutro disfarce: a caixa é escrita por variável CSS
 * e não depende de o arquivo existir, então toda leitura que caia na caixa
 * mede de volta o que o componente escreveu.
 */
function arteCarregada(arte: {
  arquivo: string;
  razao: number;
  desenhada: number | null;
}) {
  expect(
    arte.razao,
    `a arte ${arte.arquivo} não carregou (natural 0x0): a pílula está vazia`
  ).toBeGreaterThan(0);
  return arte.desenhada as number;
}

test("no telefone a casa de arte comprida desenha o símbolo, à altura cheia", async ({
  page,
}) => {
  await page.setViewportSize(CELULAR);
  await page.goto(ROTA.apostas);
  await telaHidratada(page);
  await feedDesenhado(page);

  const arte = await pilulaDeDuasArtes(page);

  expect(arte.arquivo, "o telefone não recebeu a arte compacta").toContain("compacta");
  const desenhada = arteCarregada(arte);
  expect(
    desenhada,
    `a arte compacta desenhou ${desenhada}px em caixa ${arte.caixa}`
  ).toBeGreaterThanOrEqual(ALTURA_CHEIA - FOLGA_DA_REGUA);
});

test("no degrau de 640px a mesma casa volta ao letreiro, com o piso", async ({
  page,
}) => {
  await page.setViewportSize(DEGRAU_DO_PISO);
  await page.goto(ROTA.apostas);
  await telaHidratada(page);
  await feedDesenhado(page);

  const arte = await pilulaDeDuasArtes(page);

  expect(arte.arquivo, "o degrau não voltou ao letreiro").not.toContain("compacta");
  const desenhada = arteCarregada(arte);
  // E ali quem a segura é o piso, não o teto: a arte comprida tem de chegar
  // aos 10px, que é o que a prova de cima deste arquivo cobra para todas.
  expect(
    desenhada,
    `o letreiro desenhou ${desenhada}px em caixa ${arte.caixa}`
  ).toBeGreaterThanOrEqual(PISO_DA_LOGO - FOLGA_DA_REGUA);
});
