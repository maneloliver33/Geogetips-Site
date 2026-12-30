import { type Page, expect, test } from "@playwright/test";
import { telaHidratada } from "./ajudantes";
import { ROTA } from "./rotas";

/**
 * O piso de altura da logo, em cada superfície que desenha pílula (#618).
 *
 * A pílula escreve a caixa da logo em variável CSS, e `caixaDaLogo` garante
 * que essa variável nunca fica abaixo de `ALTURA_MIN_LOGO`. Até a #618 isso
 * era uma promessa que o layout podia desfazer sem avisar: como item flex de
 * uma coluna estreita a pílula cedia largura, a `<img>` encolhia com ela — o
 * `max-width: 100%` do preflight do Tailwind deixa — e o `object-contain`
 * baixava a arte sem baixar a caixa.
 *
 * Medido a 30/12/2026 no mock, antes do conserto:
 *
 * | onde | pedia | tinha | arte |
 * | --- | ---: | ---: | ---: |
 * | Painel, Top Bookmakers, 640px | 121px | 67px | 5,56px |
 * | Painel, Top Bookmakers, 704px | 121px | 99px | 8,21px |
 * | Estatísticas, cartão das casas, 768px | 121px | 110px | 9,13px |
 *
 * Duas superfícies, duas faixas diferentes, o mesmo mecanismo — e a trava que
 * existia, `pilula-e-nome-no-estreito.spec.ts`, não via nenhuma das duas: ela
 * visita só o feed, que é a única superfície onde a pílula nunca foi
 * espremida. Daí este arquivo visitar todas.
 *
 * ## Mede LAYOUT, e por quê
 *
 * `getBoundingClientRect()` já vem multiplicado por qualquer `transform:
 * scale` de antepassado, e `offsetWidth` não. A diferença não é teórica: a
 * lista de Últimas Apostas do Painel leva `scale-90`, e ali a mesma arte sai a
 * 9px na tela com a caixa de layout nos 121 declarados. Isso é outro assunto,
 * medido e aberto na #661 — misturá-lo aqui faria esta trava reprovar por uma
 * escala de propósito em vez de pelo esmagamento, que é o defeito.
 *
 * O preço está dito: um `scale` novo noutra superfície passa por aqui sem ser
 * visto. É o que a #661 tem de decidir.
 *
 * ## Mede a arte DESENHADA, e não a altura da caixa
 *
 * A altura da caixa vem da variável CSS. `caixaDaLogo` garante que ela nunca é
 * menor que o piso para proporção nenhuma, então uma asserção sobre ela não é
 * falsificável por dado nenhum: lê de volta o que o componente escreveu. O que
 * se vê é `min(altura da caixa, largura da caixa ÷ razão natural da arte)`.
 *
 * A folga de meio pixel é da RÉGUA, não do piso: o Chromium devolve
 * `naturalWidth` e `naturalHeight` inteiros para SVG, e a Bravo sai a 9,95 em
 * vez de 10,00 por causa desse arredondamento. Meio pixel cobre-o com sobra e
 * continua longe do que interessa apanhar — sem o conserto a mesma superfície
 * dava 5,56.
 *
 * ## As larguras, e por que estas
 *
 * 640 e 768 são os dois degraus em que uma lista desta casa parte em duas
 * colunas, e o esmagamento aparece sempre LOGO DEPOIS de um degrau — é ali que
 * a coluna é mais estreita. 704 fica no meio da faixa do Painel, onde a arte
 * saía a 8,21px, e 1024 é o controle largo, onde nada aperta.
 *
 * Abaixo de 640 não se mede: ali o piso não vale de propósito, para a pílula
 * não roubar a linha ao nome do jogo. Quem cobre essa banda é
 * `pilula-e-nome-no-estreito.spec.ts`.
 *
 * ## Uma visita por superfície, e as larguras por cima
 *
 * O degrau é CSS puro, e as artes ficam carregadas depois da primeira rolagem:
 * trocar o tamanho da janela sem recarregar mede o mesmo e poupa três quartos
 * das visitas. A suíte corre com um worker nesta máquina, e isso conta.
 */

/** O mesmo `ALTURA_MIN_LOGO` de `BookieBadge.tsx`. */
const PISO_DA_LOGO = 10;

/** O mesmo `LARGURA_MAX_LOGO` de lá: o teto de quem não precisa de piso. */
const LARGURA_MAX_LOGO = 64;

/** Acima desta razão a arte não cabe no teto sem furar o piso, e o piso age. */
const RAZAO_COM_PISO = LARGURA_MAX_LOGO / PISO_DA_LOGO;

/** Arredondamento de `naturalWidth`/`naturalHeight` de SVG, em pixels. */
const FOLGA_DA_REGUA = 0.5;

const LARGURAS = [640, 704, 768, 1024];

const SUPERFICIES: [string, string][] = [
  ["Painel", ROTA.painel],
  ["Estatísticas", ROTA.estatisticas],
  ["Apostas", ROTA.apostas],
];

/**
 * Força as artes todas a chegar, e reprova se alguma não chegar.
 *
 * As logos abaixo da dobra são preguiçosas. Medir sem isto leria só as de
 * cima — e a casa de arte comprida, que é a única que o piso alcança, está
 * quase sempre no fim da lista, que é ordenada por volume.
 *
 * Reprovar quando uma não carrega é de propósito: `naturalWidth` é 0 com o
 * arquivo em falta, a razão sai 0 com ele, e a arte cairia sozinha da cerca de
 * matéria-prima — a trava passaria verde com a pílula vazia.
 */
async function logosProntas(page: Page) {
  await expect(page.locator('img[src*="/casas/"]').first()).toBeVisible({
    timeout: 20_000,
  });
  await page.evaluate(() => {
    for (const img of document.querySelectorAll('img[src*="/casas/"]')) {
      (img as HTMLImageElement).loading = "eager";
    }
    window.scrollTo(0, document.body.scrollHeight);
  });
  await expect
    .poll(
      () =>
        page.evaluate(() =>
          [...document.querySelectorAll('img[src*="/casas/"]')].every(
            (el) =>
              (el as HTMLImageElement).complete &&
              (el as HTMLImageElement).naturalWidth > 0
          )
        ),
      { timeout: 20_000 }
    )
    .toBe(true);
  await page.evaluate(() => window.scrollTo(0, 0));
}

/** Cada pílula com logo da tela: o que pediu, o que teve, e o que desenhou. */
async function pilulasDaTela(page: Page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('img[src*="/casas/"]')].map((el) => {
      const img = el as HTMLImageElement;
      const pilula = img.closest("span[title]");
      const razao = img.naturalHeight ? img.naturalWidth / img.naturalHeight : 0;
      // `offsetWidth` e não o rect: ver o docblock do arquivo.
      const largura = img.offsetWidth;
      const altura = img.offsetHeight;
      // Quem paga a caixa que não cede é a linha em volta. Sobe-se até
      // quatro antepassados à procura do primeiro que transborde SEM ter
      // pedido para transbordar: `overflow-x` diferente de `visible` é corte
      // ou rolagem de propósito — tabela larga, carrossel — e não conta.
      let transbordo = "";
      let no: HTMLElement | null = pilula as HTMLElement | null;
      for (let i = 0; i < 4 && no; i++) {
        const visivel = getComputedStyle(no).overflowX === "visible";
        if (visivel && no.scrollWidth > no.clientWidth + 1) {
          transbordo = `${no.scrollWidth - no.clientWidth}px além de ${no.clientWidth}`;
          break;
        }
        no = no.parentElement;
      }
      return {
        casa: pilula?.getAttribute("title") ?? "?",
        razao: Number(razao.toFixed(2)),
        declarada: Number.parseFloat(
          getComputedStyle(img).getPropertyValue("--logo-w-larga")
        ),
        largura,
        desenhada: razao ? Number(Math.min(altura, largura / razao).toFixed(2)) : 0,
        transbordo,
      };
    })
  );
}

for (const [nome, rota] of SUPERFICIES) {
  test(`em ${nome} a logo comprida chega ao piso em toda a faixa`, async ({ page }) => {
    await page.setViewportSize({ width: LARGURAS[0], height: 1400 });
    await page.goto(rota);
    await telaHidratada(page);

    for (const width of LARGURAS) {
      await page.setViewportSize({ width, height: 1400 });
      await logosProntas(page);
      const pilulas = await pilulasDaTela(page);
      const onde = `${nome} a ${width}px`;

      expect(pilulas.length, `${onde}: não desenhou pílula nenhuma`).toBeGreaterThan(0);

      // A matéria-prima: arte comprida o bastante para o piso AGIR. Sem ela,
      // "nenhuma baixa" só diz que não há arte comprida nesta tela.
      const compridas = pilulas.filter((p) => p.razao > RAZAO_COM_PISO);
      expect(
        compridas.map((p) => `${p.casa} ${p.razao}:1`),
        `${onde}: nenhuma casa tem arte acima de ${RAZAO_COM_PISO}:1, que é onde o ` +
          "piso age. Ponha uma em src/lib/data.ts"
      ).not.toEqual([]);

      // O esmagamento, que é o mecanismo. Vale para TODA pílula e não só para
      // a comprida: a caixa estreita também cedia — a Betano saía a 61 de 64 —
      // e é a mesma linha de código que o permite.
      const espremidas = pilulas
        .filter((p) => p.largura < p.declarada - FOLGA_DA_REGUA)
        .map((p) => `${p.casa}: declarou ${p.declarada}px e teve ${p.largura}`);
      expect(espremidas, `${onde}: caixa da logo espremida abaixo do declarado`).toEqual(
        []
      );

      // E a consequência, medida à parte: a arte que se vê.
      const baixas = compridas
        .filter((p) => p.desenhada < PISO_DA_LOGO - FOLGA_DA_REGUA)
        .map((p) => `${p.casa} (${p.razao}:1): arte ${p.desenhada}px em ${p.largura}px`);
      expect(baixas, `${onde}: arte desenhada abaixo do piso de altura`).toEqual([]);

      // A outra metade do conserto. Com a caixa a não ceder, quem não lhe der
      // largura passa a transbordar — e transbordar é o que a lista do Painel
      // fazia a 640px antes de o degrau das duas colunas subir para `md:`: o
      // texto da linha saía 54px por cima do lucro. Sem esta medida, desfazer
      // aquele degrau deixava a trava verde.
      const transbordam = pilulas
        .filter((p) => p.transbordo)
        .map((p) => `${p.casa}: a linha transborda ${p.transbordo}`);
      expect(transbordam, `${onde}: linha da pílula a transbordar`).toEqual([]);
    }
  });
}
