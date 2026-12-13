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
 * É o guarda que falta do outro lado do volume: `quandoOsZerosChegarem` prova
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
 * Espera a tela ter zero para medir, e devolve a leitura que teve.
 *
 * ## Por que a âncora não bastava (#275)
 *
 * A âncora de cada tela prova que a PÁGINA montou, não que o DADO chegou. No
 * Painel as duas coisas estão atrás de portões diferentes: o cabeçalho "Top
 * Sports" (`src/app/[locale]/dashboard/page.tsx:1248`) rende sempre, e as
 * linhas de valor abaixo dele só saem do esqueleto quando o `loading` cai
 * (`:1269`). Esperar pelo cabeçalho liberava a varredura numa tela cujos
 * valores ainda eram `SkeletonLinhas`.
 *
 * O resultado era `zeros` vazio, e o teste reprovando no guarda de volume em
 * vez da cor. Reprovava dizendo "não há zero nesta tela para conferir" numa
 * tela que tinha cinco — contados no retrato da própria falha.
 *
 * ## A assimetria é a prova de que é o dado, e não a animação
 *
 * A #275 mediu que só `/en/dashboard` caía: `/en/stats` passou em todas as
 * rodadas, com o mesmo corpo de teste. A diferença não pode ser a animação,
 * que as duas telas têm igual — é o portão. Em Estatísticas o corpo inteiro,
 * cabeçalho incluído, está dentro do ramo do esqueleto
 * (`src/app/[locale]/stats/page.tsx:190-193`), então a âncora não CONSEGUE
 * aparecer antes do dado. No Painel consegue, e aparecia.
 *
 * E não é o `@number-flow/react`, embora a animação exista. Os algarismos
 * animados moram no shadow DOM do NumberFlow, que `document.querySelectorAll`
 * não atravessa — `e2e/ajudantes.ts` já registra isso. O que esta varredura
 * casa é o irmão `.sr-only` que `NumeroAnimado` rende com o texto já formatado
 * (`src/components/NumeroAnimado.tsx:33-37`), e esse nó nasce pronto, no mesmo
 * commit do React. A varredura não lê nó animado nenhum, nem antes nem depois
 * de a animação acabar.
 *
 * ## O que o `poll` troca, e o que não troca
 *
 * Os dois guardas continuam, e continuam valendo em par: o de volume, agora
 * dentro do poll e com a frase de cada ponto de chamada, e o da paleta em
 * `conferirQueLeuAPaleta`. Juntos é que eles separam "nenhuma cor mente" de
 * "não consegui medir nada". O que muda é só QUANDO a amostra sai.
 *
 * O custo é a tela que de verdade não tem zero nenhum: ela gasta a espera
 * inteira antes de reprovar, em vez de reprovar na hora. De fora não dá para
 * distinguir "ainda não chegou" de "não vai chegar". Medido, com a varredura
 * forçada a devolver lista vazia: reprova no guarda, com `Received: 0`, e não
 * como estouro de tempo do teste.
 *
 * ## Por que devolver a leitura, em vez de amostrar de novo
 *
 * `expect.poll` devolve o matcher, não o valor, então o caminho óbvio seria
 * pollar e ler outra vez depois. Mas aí são duas amostras: a que passou no
 * guarda e a que as asserções olham. Entre uma e outra a tela pode ter mudado,
 * e o teste voltaria a reprovar por corrida — a mesma de antes, numa fenda
 * mais estreita. Guardar a leitura de dentro do `poll` fecha a fenda: o que o
 * guarda aprovou é exatamente o que se mede.
 *
 * ## O que ele não promete
 *
 * Um zero basta para o poll sair; ele não espera a tela terminar de chegar, e
 * de fora não há como saber que terminou. É deliberado: o guarda existe contra
 * a varredura VAZIA, que é a falha que foi medida. Cobertura parcial não cria
 * falso-verde aqui — todo zero que a varredura alcançar é conferido —, mas um
 * zero colorido que chegue depois da amostra pode escapar de uma rodada. É o
 * limite desta trava, e não um descuido.
 */
async function quandoOsZerosChegarem<T extends { zeros: unknown[] }>(
  varredura: () => Promise<T>,
  oQueFaltou: string
): Promise<T> {
  let ultima: T | undefined;
  await expect
    .poll(
      async () => {
        ultima = await varredura();
        return ultima.zeros.length;
      },
      { message: oQueFaltou, timeout: 15_000 }
    )
    .toBeGreaterThan(0);
  // O `poll` só sai quando a asserção passa, e ela só passa depois de a
  // varredura ter rodado. Então aqui há leitura; o guarda é para o tipo.
  if (!ultima) throw new Error("o poll passou sem leitura, o que não acontece");
  return ultima;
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
 * O controle de volume não vem daqui: vem do `quandoOsZerosChegarem` do irmão,
 * que roda antes em cada ponto de chamada. Ele já prova que a tela rendeu
 * dinheiro zerado — e é por isso que a lista vazia aqui significa "nenhum
 * desses zeros leva sinal", e não "não achei nada". Contar valores sinalizados
 * aqui não serviria: no cenário destes testes a unidade está no piso e
 * praticamente tudo encolhe para zero, que é justamente o ponto.
 *
 * E é de lá que vem a espera, que esta varredura não tem como ter. Aqui a
 * lista vazia é o resultado ESPERADO, então não há o que pollar: pollar por
 * vazio aprovaria na primeira amostra, com a tela ainda no esqueleto, que é
 * exatamente a corrida da #275. O que fecha a corrida é a ordem — esta roda
 * depois de o irmão ter esperado o dado chegar, na mesma tela já preenchida.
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

    // O guarda de volume mora no `poll`: sem ele o teste passaria numa tela sem
    // nenhum zero para conferir, e ninguém notaria que ele parou de testar.
    const { zeros, paleta } = await quandoOsZerosChegarem(
      () => zerosNaTela(page),
      "nenhum R$0.00 na varredura"
    );
    conferirQueLeuAPaleta(paleta);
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

  const { zeros, paleta } = await quandoOsZerosChegarem(
    () => zerosNaTela(page),
    "nenhum R$0.00 na varredura do Histórico"
  );
  conferirQueLeuAPaleta(paleta);
  expect(zeros.filter((z) => z.mente)).toEqual([]);
  expect(await zerosComSinal(page)).toEqual([]);
});

test("o calendário não pinta a célula de um dia que escreve R$0.00", async ({ page }) => {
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

/**
 * A mesma regra na tela inteira, e no modo que é o padrão dela (#260).
 *
 * Os quatro primeiros testes deste arquivo medem em DINHEIRO, e o do calendário
 * mede em unidade num sítio só. Faltava a varredura: dezessete chamadas de cor
 * ainda decidiam sobre `converter(x)` — a escala de dinheiro de quem lê —
 * enquanto o texto ao lado saía de `formatarValorComSinal(x)`, que em unidade
 * divide pela unidade do GRUPO. As duas réguas de zero diferem por cem vezes, e
 * a de dinheiro é a fina: um esporte que rendeu R$ 0,30 no recorte escrevia
 * "0.00u" em verde.
 *
 * Medido antes do conserto, com o dado encolhido e a tela em unidade: doze
 * mentiras no Painel (o Top Sports, as cinco casas e os seis cartões do bloco
 * de risco), quatro em Apostas (a pílula de cada dia), seis em Estatísticas e
 * cinco no Histórico — mais as duas listas de dentro dos diálogos, que
 * varredura de página nenhuma alcança.
 *
 * A sexta tela de valor é a home, onde a cor lê reais crus porque ali não há
 * contexto — é a #253. Ela **não** entra nesta lista nem depois de consertada:
 * o dado dela é lido no servidor, direto da planilha, e nunca vira pedido do
 * navegador — `page.route` não tem o que interceptar, e sem encolher o dado não
 * há como alcançar a janela de zero. A trava da #253 terá de ser de outro tipo.
 */

/**
 * Todo campo que fala de lucro ou de unidade, em qualquer lugar da resposta.
 *
 * Por nome de campo, e não por lista datilografada, porque as duas APIs
 * respondem em três formas: as apostas cruas (`lucro`), o resumo por mês
 * (`lucro` e `unidades`) e as estatísticas já somadas que `only=stats`
 * devolve (`lucroUnidades`, `totalLucro`, `totalUnidades`). Encolher só duas
 * delas deixava a tela de Adms contando duas histórias — os cartões com o
 * número do mock e as listas do diálogo com zero.
 *
 * Razão e contagem ficam de fora por construção: `roi`, `taxaAcerto`,
 * `apostas` e `odd` não falam de lucro nem de unidade.
 */
const FALA_DE_VALOR = /lucro|unidade/i;

function miudo(valor: unknown): unknown {
  if (Array.isArray(valor)) return valor.map(miudo);
  if (valor && typeof valor === "object") {
    return Object.fromEntries(
      Object.entries(valor as Record<string, unknown>).map(([chave, v]) => [
        chave,
        FALA_DE_VALOR.test(chave) && typeof v === "number" ? v * MIUDO : miudo(v),
      ])
    );
  }
  return valor;
}

/**
 * Põe as duas APIs na janela de zero da unidade, de uma vez.
 *
 * As cinco telas saem de `/api/bets` e `/api/resumo` — nenhuma outra —, e o
 * encolhimento desce pelos dois campos juntos porque `unidades` é
 * `reaisParaUnidades(lucro)` do lado do servidor: mexer só no lucro deixaria o
 * dado contando duas histórias.
 */
async function comTudoMiudo(page: Page) {
  await page.route(
    (url) => url.pathname === "/api/bets" || url.pathname === "/api/resumo",
    async (rota) => {
      try {
        const resposta = await rota.fetch();
        await rota.fulfill({ response: resposta, json: miudo(await resposta.json()) });
      } catch {
        // Pedido cancelado pela própria página: o `useBets` aborta a leitura
        // anterior ao trocar de aba ou ao desmontar, e aí o `rota.fetch()`
        // rejeita. Sem este resgate a rota fica sem resposta, e a tela espera
        // para sempre num esqueleto — medido uma vez, em Apostas.
        await rota.abort().catch(() => {});
      }
    }
  );
}

/**
 * Todo elemento cujo texto próprio é um zero em UNIDADE, com a cor que ele exibe.
 *
 * Irmão de `zerosNaTela`, e deliberadamente uma cópia da varredura em vez de uma
 * generalização dela: o que muda não é só o padrão do texto, é a pergunta — lá
 * "a tela escreve R$0.00", aqui "a tela escreve 0.00u". Um parâmetro de regex
 * economizaria vinte linhas e esconderia que são dois estados diferentes da
 * tela, medidos em dois modos diferentes.
 *
 * A cor lida é a do TEXTO porque é texto que todos os decisores pintam, o
 * `tomDoValor` do bloco de risco incluído: o mapa dele é `COR`, três classes de
 * `text-[var(--...)]` (BlocoDeRisco.tsx:35-39). As células do calendário, que
 * pintam fundo, têm trava própria logo acima.
 *
 * ## Ela não pula mais nada
 *
 * Até a #262, o lucro com um selo de resultado como irmão ficava de fora: no
 * cartão de aposta e na lista de últimas a cor saía de `isGreen`/`isRed` — do
 * **resultado**, não do valor — e varrer os dois juntos faria este teste
 * afirmar duas regras e falhar sem dizer qual. Eram treze elementos, cinco no
 * Painel e oito em Apostas. A #262 fechou, e a exceção saiu com ela: esses
 * treze são hoje a parte desta varredura que prende o conserto no lugar.
 */
async function zerosEmUnidadeNaTela(page: Page) {
  return page.evaluate(() => {
    const textoProprio = (e: Element) =>
      [...e.childNodes]
        .filter((n) => n.nodeType === Node.TEXT_NODE)
        .map((n) => n.textContent)
        .join("")
        .trim();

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
      .filter((e) => /^0\.00u$/.test(textoProprio(e)))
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

/** Zero em unidade com sinal: "+0.00u" ou "-0.00u". Nenhum pode existir. */
async function zerosComSinalEmUnidade(page: Page) {
  return page.evaluate(() =>
    [...document.querySelectorAll("*")]
      .map((e) =>
        [...e.childNodes]
          .filter((n) => n.nodeType === Node.TEXT_NODE)
          .map((n) => n.textContent)
          .join("")
          .trim()
      )
      .filter((t) => /^[+-]0\.00u$/.test(t))
  );
}

/**
 * Espera a tela render o dado já encolhido.
 *
 * Duas esperas, e a segunda não é luxo: a âncora prova que a tela montou, e o
 * primeiro "0.00u" prova que os números chegaram. Em Adms não há esqueleto
 * nenhum para esperar, e a varredura rodava com a página ainda sem adm — media
 * zero zeros e reprovava por vacuidade, dizendo "o dado não encolheu" quando o
 * que faltava era o dado.
 */
async function prontaEMiuda(page: Page, ancora: string) {
  await expect(page.getByText(ancora).first()).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("0.00u").first()).toBeVisible({ timeout: 15_000 });
}

/** Confere a varredura de zeros em unidade da tela como ela está agora. */
async function conferirZerosEmUnidade(page: Page) {
  const { zeros, paleta } = await quandoOsZerosChegarem(
    () => zerosEmUnidadeNaTela(page),
    "nenhum 0.00u na varredura"
  );
  conferirQueLeuAPaleta(paleta);
  expect(zeros.filter((z) => z.mente)).toEqual([]);
  expect(await zerosComSinalEmUnidade(page)).toEqual([]);
}

const TELAS_EM_UNIDADE = [
  { rota: ROTA.painel, ancora: "Top Sports" },
  { rota: ROTA.estatisticas, ancora: "Top Sports" },
  { rota: ROTA.apostas, ancora: "24 Aug 2026" },
  { rota: ROTA.historico, ancora: "Overall Result" },
  { rota: ROTA.adms, ancora: "Tipster Performance" },
] as const;

for (const { rota, ancora } of TELAS_EM_UNIDADE) {
  test(`em ${rota}, em unidade, nenhum "0.00u" sai colorido`, async ({ page }) => {
    await comTudoMiudo(page);
    await page.goto(rota);
    await prontaEMiuda(page, ancora);
    await conferirZerosEmUnidade(page);
  });
}

/**
 * O modo tabela de Apostas, que varredura de rota nenhuma alcançava (#373).
 *
 * A lista de Apostas tem dois modos, e o padrão é `cards`. O laço acima visita a
 * rota e mede o que estiver desenhado — ou seja, só os cartões. Metade da tela
 * ficava fora de toda conferência de cor.
 *
 * Isso apareceu consertando a #262: os três sítios que pintavam `0.00u` pelo
 * resultado eram o painel, o cartão e a **célula da tabela**. A varredura acusou
 * os dois primeiros com treze elementos; o terceiro ela não viu, e entrou
 * consertado **sem prova** — porque era a mesma linha escrita três vezes.
 *
 * ## O que esta trava mede, e o que não
 *
 * A varredura de `conferirZerosEmUnidade` não salta por irmão: ela percorre
 * todos os elementos e compara a cor computada de quem escreve exatamente
 * `0.00u`. Então `<td>` entra igual a `<div>`, e bastava chegar até aqui — o
 * segundo motivo que a #373 listou, o selo de resultado estar em outro `<td>`,
 * vale para outras varreduras, não para esta. Medido: com o `isGreen` de volta
 * na célula, esta trava fica vermelha.
 *
 * O controle positivo é a contagem de `<td>`, lida da estrutura do DOM e não da
 * lista varrida: sem ela, um clique que não trocasse o modo faria este teste
 * medir os cartões outra vez e passar por motivo errado.
 */
test('em Apostas no modo tabela, em unidade, nenhum "0.00u" sai colorido', async ({
  page,
}) => {
  await comTudoMiudo(page);
  await page.goto(ROTA.apostas);
  await prontaEMiuda(page, "24 Aug 2026");

  // O rótulo é datilografado, como o resto do e2e: importar de `src/` faria a
  // suíte conferir o texto contra ele mesmo.
  await page.getByRole("button", { name: "View as table" }).click();

  const celulas = await page.locator("table td").count();
  expect(
    celulas,
    "o modo tabela não desenhou célula nenhuma: o clique não trocou a vista"
  ).toBeGreaterThan(20);

  await conferirZerosEmUnidade(page);
});

/**
 * Os dois diálogos, que varredura de página nenhuma alcança.
 *
 * O detalhe da aposta e o detalhe do adm só existem no DOM depois do clique, e
 * os dois tinham o defeito: `corDoValor(converter(bet.lucro))` ao lado de
 * `formatarValorComSinal(bet.lucro)` num, e a mesma dupla nas duas listas do
 * outro. São os sítios que mais tempo ficariam escondidos — não aparecem em
 * captura de tela, nem em varredura de rota.
 */
test("em unidade, o detalhe da aposta não pinta um lucro que escreve 0.00u", async ({
  page,
}) => {
  await comTudoMiudo(page);
  await page.goto(ROTA.apostas);
  await prontaEMiuda(page, "24 Aug 2026");

  // Decidida, e não pendente nem anulada: nessas duas o detalhe escreve "—".
  const aposta = page
    .getByRole("button", { name: /^View details: / })
    .filter({ hasText: /GREEN|RED/ })
    .first();
  await expect(aposta).toBeVisible({ timeout: 15_000 });
  await aposta.click();

  const dialogo = page.getByRole("dialog");
  await expect(dialogo).toBeVisible({ timeout: 15_000 });
  await expect(dialogo.getByText("0.00u").first()).toBeVisible({ timeout: 15_000 });
  await conferirZerosEmUnidade(page);
});

test("em unidade, o detalhe do adm não pinta uma casa que escreve 0.00u", async ({
  page,
}) => {
  await comTudoMiudo(page);
  await page.goto(ROTA.adms);
  await prontaEMiuda(page, "Tipster Performance");

  await page
    .getByRole("button", { name: /^View the performance of / })
    .first()
    .click();

  const dialogo = page.getByRole("dialog");
  await expect(dialogo).toBeVisible({ timeout: 15_000 });
  await expect(dialogo.getByText("0.00u").first()).toBeVisible({ timeout: 15_000 });
  await conferirZerosEmUnidade(page);
});
