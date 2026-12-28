import { expect, test } from "@playwright/test";

import { ROTA } from "./rotas";

/**
 * A tela de produtos e serviços, com a bandeira **desligada** (#13).
 *
 * Desligada é o estado desta suíte, e é o estado da produção: nem o CI nem a
 * Vercel põem `NEXT_PUBLIC_SHOW_PRODUCTS`. Então o que se mede aqui é o que o
 * visitante do site no ar encontra — a home, por redirecionamento.
 *
 * ## Por que redirecionamento, e não 404
 *
 * Porque 404 com a casca do site não é alcançável para esta rota. Medido três
 * vezes, e a tabela com as três está no docblock de `src/middleware.ts`: tanto
 * `notFound()` na página quanto reescrita do `middleware` devolvem
 * `<html id="__next_error__">`, sem `lang` — o defeito que a #347 fechou para
 * as outras entradas de 404, e que para o robô de prévia do Telegram é página
 * branca.
 *
 * Redirecionamento não tem corpo, então não há casca para quebrar. A #390
 * guarda a limitação do Next.
 *
 * ## O endereço é datilografado, e não vem de `ROTA`
 *
 * `/en/products` está escrito à mão logo abaixo em vez de entrar no mapa de
 * `e2e/rotas.ts`, por dois motivos:
 *
 * - `celular-e-compartilhamento` percorre `Object.values(ROTA)` exigindo 200.
 *   Pôr esta rota lá reprovaria aquela suíte, com razão: ela não responde 200
 *   neste estado — responde 307.
 * - o mapa existe para os endereços que a suíte visita como página. Este é
 *   sentinela, da mesma família que `/nao-existe`, e o docblock de `rotas.ts`
 *   já declara que sentinela fica fora.
 *
 * `ROTA` continua importado para o destino e para o controle positivo.
 *
 * ## O outro estado não é medido aqui, e isso está declarado
 *
 * `NEXT_PUBLIC_` é substituída em tempo de compilação, então medir a bandeira
 * ligada pede um **build próprio**. Rodar dois builds no CI dobraria o passo
 * mais caro da esteira para cobrir uma tela que a produção não serve.
 *
 * O estado ligado é medido onde ele é verdade: em build local com a variável
 * posta, registrado com os bytes no PR da #13, e no dia em que a tela subir
 * para valer — que é quando este arquivo passa a testar o contrário e esta
 * explicação sai.
 */

/** O endereço da tela. Datilografado, pelo motivo do docblock. */
const PRODUTOS = "/en/products";

test("com a bandeira desligada o endereço leva à home, sem renderizar a tela", async ({
  request,
}) => {
  // `maxRedirects: 0` para ver o redirecionamento em si, e não o fim dele: sem
  // isso, um 200 da home esconderia a diferença entre "redirecionou" e "a tela
  // renderizou e por acaso parece a home".
  const resposta = await request.get(PRODUTOS, { maxRedirects: 0 });

  expect(resposta.status(), `${PRODUTOS} tinha de redirecionar`).toBe(307);
  expect(resposta.headers().location, "o destino do redirecionamento").toMatch(/\/en$/);

  // E não veio corpo de tela nenhum: nem o título, nem o aviso. Se um dia o
  // redirecionamento virar renderização, isto fica vermelho junto do status.
  const corpo = await resposta.text();
  expect(corpo, "o título da tela vazou").not.toContain("Products &amp; Services");
  expect(corpo, "o aviso da tela vazou").not.toContain(
    "Tools built by the GeogeTips team"
  );
});

test("o manual do OddLogger fica atrás da mesma bandeira", async ({ request }) => {
  // A página do primeiro produto é filha de `/products` e herda a bandeira:
  // desligada, o endereço leva à home sem renderizar o manual.
  const resposta = await request.get("/en/oddlogger", { maxRedirects: 0 });

  expect(resposta.status(), "/en/oddlogger tinha de redirecionar").toBe(307);
  expect(resposta.headers().location, "o destino do redirecionamento").toMatch(/\/en$/);
  expect(await resposta.text(), "o manual vazou").not.toContain("How to use OddLogger");
});

test("quem digita sem o prefixo de idioma também não chega à tela", async ({
  request,
}) => {
  // `/products` passa primeiro pelo prefixo de idioma, que o manda para
  // `/en/products`, e só então pela bandeira. Dois saltos, e o fim é a home.
  //
  // O que faz isso funcionar é `rotaDeBandeira` comparar contra o caminho
  // montado: `/products` sem prefixo não casa com a rota de bandeira, então o
  // pedido sai daqui com o prefixo e só depois encontra a bandeira.
  //
  // Não é a ordem das duas decisões no `middleware` — a #13 afirmou isso e a
  // medição desmentiu: inverter as duas dá resposta idêntica (#398).
  const resposta = await request.get("/products");

  expect(resposta.status(), "o fim da cadeia").toBe(200);
  expect(new URL(resposta.url()).pathname, "onde a cadeia terminou").toBe(ROTA.home);
});

test("nenhuma moldura linka a tela enquanto a bandeira está desligada", async ({
  page,
}) => {
  // As duas superfícies que ganharam entrada condicional. Com a bandeira
  // desligada o item não entra no pacote, então não há link para procurar —
  // nem escondido por CSS, que é o que esta busca por `href` provaria.
  await page.goto(ROTA.home);

  const links = page.locator(`a[href*="/products"]`);
  await expect(links, "a tela está linkada com a bandeira desligada").toHaveCount(0);

  // Controle positivo: a home carregou e tem moldura. Sem isto, uma página que
  // não renderizasse nada passaria na linha de cima.
  await expect(page.locator(`a[href="${ROTA.painel}"]`).first()).toBeVisible();
});

test("o resto do site continua de pé", async ({ request }) => {
  // O controle positivo do arquivo. Um servidor caído, um build quebrado ou um
  // `middleware` que mandasse tudo para a home fariam os testes de cima
  // passarem por motivo errado.
  for (const endereco of [ROTA.home, ROTA.painel, ROTA.perguntas]) {
    expect((await request.get(endereco)).status(), endereco).toBe(200);
  }

  // E o 404 de verdade continua sendo 404: sem isto, um `middleware` que
  // redirecionasse qualquer coisa desconhecida para a home passaria em tudo
  // acima e teria quebrado a tela de erro do site.
  expect((await request.get("/en/nao-existe")).status()).toBe(404);
});
