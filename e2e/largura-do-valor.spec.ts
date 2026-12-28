import { expect, type Page, test } from "@playwright/test";
import { escolherMoeda } from "./ajudantes";
import { PISO_DE_LARGURA_PX } from "../src/lib/format";
import { ROTA } from "./rotas";

/**
 * As medidas de que a #232 depende continuam a ser as medidas (#232).
 *
 * `tamanhoDoValor` escolhe o degrau de fonte do número grande por **largura
 * estimada**: uma tabela diz quanto cada glifo ocupa na `DM Serif Display`, e o
 * degrau é o primeiro que cabe no miolo medido do cartão. Antes a escolha era
 * por contagem de caractere, e contar caractere não vê a diferença entre `R$` e
 * `MX$` — o peso mexicano punha 181,3 px num miolo de 176,5.
 *
 * ## O que esta prova faz, e o que ela NÃO faz
 *
 * Não é ela que pega o defeito da #232. Quem pega é a prova exaustiva de
 * `src/lib/format.test.ts`, que varre as 37 moedas até onze dígitos inteiros.
 * Está medido: com a régua de caractere de volta no lugar, esta prova aqui
 * passa — o valor que a demonstração desenha com a unidade no teto cai num
 * balde que a régua antiga acertava.
 *
 * O trabalho desta é outro, e nenhuma outra prova o faz: **conferir as entradas
 * daquela**. A prova de unidade calcula a largura e o encaixe com a MESMA
 * tabela que a função usa, então ela fica verde se a tabela parar de descrever
 * a fonte — troca de `--font-serif`, outro peso, outro `tracking` — ou se o
 * cartão mudar de largura. Aqui quem mede é o navegador.
 *
 * ## Por que os números estão datilografados
 *
 * Pela mesma razão de `rotas.ts`: medida escrita à mão vale como afirmação
 * independente. Importar `LARGURA_DO_GLIFO` de `src/lib/format.ts` faria a
 * suíte conferir a tabela contra ela mesma — mudar a fonte e a tabela na mesma
 * mudança ficaria verde, que é exatamente o que esta prova existe para impedir.
 *
 * Quem trocar a fonte do cartão vê isto vermelho, e aí re-mede os dois lados.
 */

/**
 * O teto que o campo aceita (`UNIDADE_MAXIMA`), para o número crescer o máximo.
 *
 * Era "1000000" até a #240 medir o teto em dígitos em vez de o escolher redondo.
 * O nome desta constante promete o teto, então ela sobe junto — senão a prova
 * do caso apertado deixa de medir o caso apertado, e fica verde por folga que o
 * campo já não dá.
 */
const UNIDADE_NO_TETO = "9999999";

/**
 * A moeda mais larga das 37, medida: 7,6090 em contra 7,5770 da NOK, logo a
 * seguir. Três letras, espaço duro e duas casas, e entre as letras o `M` é a
 * mais larga (0,791 em).
 *
 * Mais larga entre as LETRAS, e não da fonte: na `LARGURA_DO_GLIFO` o `M` é o
 * 4.º de 49, atrás do `₩` (1,0361), do `%` (0,871) e do `₪` (0,8523). O
 * `LARGURA_DESCONHECIDA` existe justamente por ser o maior da tabela — o do
 * `₩`. A conclusão estava certa; a razão escrita era de outro campeonato
 * (#552).
 */
const MOEDA_LARGA = "MYR";

/** O tamanho em que as larguras abaixo foram medidas: o `text-2xl` do degrau do meio. */
const TAMANHO_MEDIDO = 22.5;

/**
 * Quanto cada cadeia ocupa, em px, a `TAMANHO_MEDIDO` e com o `tracking-tight`
 * que todos os números grandes levam (−0,025 em, que a 22,5 px dá −0,5625 px).
 *
 * As oito cobrem as classes de glifo que o site consegue escrever: símbolo
 * colado (`R$`), símbolo
 * composto (`MX$`), código de três letras com espaço duro (`MYR`, `CHF`),
 * símbolo largo (`₩`), porcentagem, sufixo de unidade e inteiro puro.
 *
 * ## Por que são duas colunas e não uma
 *
 * Porque a mesma cadeia não mede igual em toda a parte, e a primeira versão
 * desta prova descobriu-o da pior maneira: fixei só os valores do Windows e o
 * CI, que roda em Linux, reprovou seis dos oito. Dígito, vírgula e porcentagem
 * batem ao centésimo; letra e símbolo de moeda não, e nem sempre para o mesmo
 * lado — `+CHF 461,000.00` é 3,8% mais largo no Linux, e `+12,212.95u` é
 * 1,9% mais **estreito**.
 *
 * Então a prova aceita o intervalo entre as duas medições, com a folga de
 * `FOLGA_RELATIVA` em volta. Continua a distinguir o que precisa distinguir: a
 * fonte de reserva acrescenta de 8% a 13% nas cadeias de dinheiro, bem fora do
 * intervalo. Nas de só dígito acrescenta menos — 2,2% em `44.6%` —, e para
 * essas a prova é de fato fraca; quem acusa a troca de fonte são as outras.
 *
 * Medidas em 15/12/2026. A menor de cada par vem primeiro.
 */
const LARGURAS_EM_PX: ReadonlyArray<readonly [string, number, number]> = [
  ["+R$461.00", 94.47, 97.94],
  ["+MYR 4,610,000.00", 172.66, 177.44],
  ["+MX$44,463.91", 142, 144.69],
  ["44.6%", 59.67, 59.67],
  ["1,663", 47.64, 47.64],
  ["+12,212.95u", 105.81, 107.84],
  ["₩461,000,000", 129.75, 131.5],
  ["+CHF 461,000.00", 151.75, 157.56],
];

/**
 * A folga em volta do intervalo medido.
 *
 * Dois por cento absorve versão de navegador sem deixar a prova vazia, e é
 * muito menos do que os 8% a 13% da fonte de reserva — que é a troca que esta
 * prova existe para acusar.
 */
const FOLGA_RELATIVA = 0.02;

/**
 * O miolo que `MIOLO_DO_CARTAO` assume, nos quatro pontos que ele cita, e o
 * viewport em que cada um aperta.
 *
 * O cartão real tem de ser **pelo menos** isto. Estreitar é defeito — o degrau
 * foi escolhido para uma caixa que não existe mais e o texto passa da borda.
 * Alargar não é: o único efeito é fonte menor do que podia ser.
 *
 * ## O viewport importa tanto quanto o número
 *
 * O Histórico apertava a 1024 px, e não a 1280: ali `lg:grid-cols-4` já entrou
 * e `max-w-7xl` ainda não saturou. A primeira versão desta prova só mediu a
 * 1280, achou 234,5 px e deixou passar um cartão de 188,5 — com o número a
 * sair 25 px pela borda. Por isso cada ponto leva o seu viewport aqui, em vez
 * de ficar escrito no corpo do teste.
 */
const MIOLO_ASSUMIDO = [
  { chave: "painelEmLargura", rota: "painel", largura: 1280, assumido: 176.5 },
  {
    chave: "painelEmCelular",
    rota: "painel",
    largura: PISO_DE_LARGURA_PX,
    assumido: 130,
  },
  { chave: "historicoApertado", rota: "historico", largura: 1024, assumido: 187 },
  {
    chave: "historicoEmCelular",
    rota: "historico",
    largura: PISO_DE_LARGURA_PX,
    assumido: 296,
  },
] as const;

/**
 * Quanto o cartão pode ser mais largo do que o assumido antes de isto reprovar.
 *
 * Alargar não quebra a tela, mas um cartão muito maior do que a trava supõe
 * significa que os limiares envelheceram e o número sai menor do que cabe.
 * Vinte px é mais do que qualquer diferença de barra de rolagem entre sistemas
 * — no Chrome da suíte em Windows o cartão do celular dá 131 — e menos do que
 * qualquer mudança de grade.
 */
const FOLGA_DE_MIOLO_PX = 20;

type NumeroDeCartao = {
  readonly texto: string;
  readonly largura: number;
  readonly miolo: number;
  readonly tamanho: string;
};

/**
 * Cada número grande de cartão, com a largura que ele ocupa e a que ele tem.
 *
 * Mede com um `<span>` copiando a fonte computada do próprio número, e não pelo
 * `scrollWidth` do bloco: o número mora num `<div>` que ocupa a linha inteira,
 * então o `scrollWidth` dele é a largura do cartão e não diria nada.
 */
async function numerosDosCartoes(page: Page): Promise<NumeroDeCartao[]> {
  return page.evaluate(async () => {
    // A fonte do cartão carrega com `display: swap`: medir antes de ela chegar
    // dá a largura da fonte de reserva, que nas cadeias de dinheiro é de 8% a
    // 13% maior.
    await document.fonts.ready;
    const saida: Array<{
      texto: string;
      largura: number;
      miolo: number;
      tamanho: string;
    }> = [];
    for (const no of document.querySelectorAll<HTMLElement>(".font-serif")) {
      const texto = (no.textContent ?? "").trim();
      const cartao = no.closest<HTMLElement>(".rounded-2xl");
      if (!cartao || !/\d/.test(texto)) continue;
      const estilo = getComputedStyle(no);
      const doCartao = getComputedStyle(cartao);
      const regua = document.createElement("span");
      regua.style.font = `${estilo.fontStyle} ${estilo.fontWeight} ${estilo.fontSize} ${estilo.fontFamily}`;
      regua.style.letterSpacing = estilo.letterSpacing;
      regua.style.position = "absolute";
      regua.style.whiteSpace = "pre";
      regua.style.visibility = "hidden";
      regua.textContent = texto;
      document.body.appendChild(regua);
      const largura = regua.getBoundingClientRect().width;
      regua.remove();
      saida.push({
        texto,
        largura,
        miolo:
          cartao.clientWidth -
          Number.parseFloat(doCartao.paddingLeft) -
          Number.parseFloat(doCartao.paddingRight),
        tamanho: estilo.fontSize,
      });
    }
    return saida;
  });
}

/** Mede as cadeias fixadas, na fonte do número grande, no próprio navegador. */
async function medirAsCadeias(page: Page, tamanho: number, cadeias: readonly string[]) {
  return page.evaluate(
    async ({ tamanho, cadeias }) => {
      await document.fonts.ready;
      const no = [...document.querySelectorAll<HTMLElement>(".font-serif")].find((e) =>
        /\d/.test(e.textContent ?? "")
      );
      if (!no) throw new Error("nenhum número grande na tela para ler a fonte");
      const estilo = getComputedStyle(no);
      const regua = document.createElement("span");
      regua.style.font = `${estilo.fontStyle} ${estilo.fontWeight} ${tamanho}px ${estilo.fontFamily}`;
      // O `tracking-tight` do Tailwind é −0,025 em, qualquer que seja o tamanho.
      regua.style.letterSpacing = `${tamanho * -0.025}px`;
      regua.style.position = "absolute";
      regua.style.whiteSpace = "pre";
      regua.style.visibility = "hidden";
      document.body.appendChild(regua);
      const fora: Array<[string, number]> = [];
      for (const cadeia of cadeias) {
        regua.textContent = cadeia;
        fora.push([cadeia, Math.round(regua.getBoundingClientRect().width * 100) / 100]);
      }
      regua.remove();
      return fora;
    },
    { tamanho, cadeias: [...cadeias] }
  );
}

/**
 * Espera o número longo chegar à tela, e reprova se ele não chegar.
 *
 * Dois trabalhos num só de propósito. É a **espera** — o consolidado do
 * Histórico só existe depois da planilha, e sem ela a varredura não acha cartão
 * nenhum. E é o **controlo**: sem ele a prova passaria com "73" num cartão de
 * 176 px, verde por não ter medido nada.
 *
 * Espera por aqui, e não por um `getByText(/MYR/)`: o seletor de moeda tem uma
 * `<option>` com "MYR" no texto, que casa e nunca fica visível.
 */
async function esperarOCasoApertado(page: Page) {
  await expect
    .poll(
      async () =>
        (await numerosDosCartoes(page)).filter(
          (n) => n.texto.includes(MOEDA_LARGA) && n.texto.length >= 15
        ).length,
      {
        timeout: 20_000,
        message:
          `Nenhum número longo em ${MOEDA_LARGA} chegou à tela: a prova mediria ` +
          `o caso fácil, ou a planilha não respondeu.`,
      }
    )
    .toBeGreaterThan(0);
}

/**
 * Todo número cabe no miolo do seu cartão.
 *
 * Mede em laço porque o cartão leva `transition-all`: ao mudar de viewport, o
 * recheio **anima** de `p-5` para `p-4`, e uma medição tirada no meio do
 * caminho dá um miolo que nunca existe parado. Custou uma reprova de 123,5 px
 * num cartão que, assente, tem 131.
 */
async function conferirQueCabem(page: Page, onde: string) {
  let vistos: NumeroDeCartao[] = [];
  await expect
    .poll(
      async () => {
        vistos = await numerosDosCartoes(page);
        return vistos.filter((n) => n.largura > n.miolo).length;
      },
      {
        timeout: 10_000,
        message:
          `Número passando da borda do cartão em ${onde}. Ou a tabela de ` +
          `LARGURA_DO_GLIFO parou de descrever a fonte, ou o miolo de ` +
          `MIOLO_DO_CARTAO mudou de largura.`,
      }
    )
    .toBe(0);
  // A mensagem do `poll` não mostra o que falhou; esta linha é só para o relato
  // trazer os números quando o laço estourar o tempo.
  expect(
    vistos
      .filter((n) => n.largura > n.miolo)
      .map(
        (n) =>
          `"${n.texto}" em ${n.tamanho}: ${n.largura.toFixed(1)} px de ${n.miolo.toFixed(1)}`
      )
  ).toEqual([]);
}

/**
 * O miolo do primeiro cartão de KPI da tela, já assente.
 *
 * Espera duas leituras iguais seguidas, e não só uma maior que zero: o cartão
 * leva `transition-all`, então ao mudar de viewport o recheio **anima** de
 * `p-5` para `p-4` e as leituras do meio do caminho dão um miolo que nunca
 * existe parado — 123,5 px num cartão que, assente, tem 131.
 */
async function mioloDoCartao(page: Page): Promise<number> {
  let anterior = -1;
  await expect
    .poll(
      async () => {
        const atual = (await numerosDosCartoes(page))[0]?.miolo ?? 0;
        const assente = atual > 0 && atual === anterior;
        anterior = atual;
        return assente;
      },
      {
        timeout: 15_000,
        message: "o miolo do cartão não assentou (ou não há cartão na tela)",
      }
    )
    .toBe(true);
  return anterior;
}

/** Põe o Painel na moeda larga e na unidade do teto. */
async function painelNoCasoApertado(page: Page) {
  await page.goto(ROTA.painel);
  await escolherMoeda(page, MOEDA_LARGA);
  const campo = page.getByLabel(/^Value of 1 unit in /);
  await expect(campo).toBeVisible({ timeout: 15_000 });
  await campo.fill(UNIDADE_NO_TETO);
  await campo.blur();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("geogetips:unidade")))
    .toBe(UNIDADE_NO_TETO);
}

test.describe("a largura do número do cartão", () => {
  test("a fonte ainda tem as larguras que a trava mediu", async ({ page }) => {
    await page.goto(ROTA.painel);
    // A fonte sai do próprio número grande, que só existe depois da planilha.
    await expect
      .poll(async () => (await numerosDosCartoes(page)).length)
      .toBeGreaterThan(0);
    const medidas = await medirAsCadeias(
      page,
      TAMANHO_MEDIDO,
      LARGURAS_EM_PX.map(([cadeia]) => cadeia)
    );
    const esperado = new Map(
      LARGURAS_EM_PX.map(([c, menor, maior]) => [c, [menor, maior]])
    );
    const fora = medidas
      .filter(([cadeia, px]) => {
        const faixa = esperado.get(cadeia);
        if (!faixa) return true;
        const [menor, maior] = faixa;
        return px < menor * (1 - FOLGA_RELATIVA) || px > maior * (1 + FOLGA_RELATIVA);
      })
      .map(([cadeia, px]) => {
        const [menor, maior] = esperado.get(cadeia) ?? [0, 0];
        return `"${cadeia}": medido ${px} px, fixado entre ${menor} e ${maior}`;
      });
    expect(
      fora,
      `A fonte do número grande mudou de largura. A tabela LARGURA_DO_GLIFO de ` +
        `src/lib/format.ts foi medida nesta fonte e já não a descreve: re-meça ` +
        `os glifos e estes valores juntos, senão o degrau passa a ser escolhido ` +
        `por uma régua que não é mais a da tela.\n- ${fora.join("\n- ")}`
    ).toEqual([]);
  });

  test("o cartão ainda é pelo menos tão largo quanto a trava assume", async ({
    page,
  }) => {
    for (const { chave, rota, largura, assumido } of MIOLO_ASSUMIDO) {
      await page.setViewportSize({ width: largura, height: 812 });
      await page.goto(rota === "painel" ? ROTA.painel : ROTA.historico);
      const medido = await mioloDoCartao(page);
      const onde = `${chave} (${rota} a ${largura} px)`;
      expect(
        medido,
        `O cartão ${onde} tem ${medido} px de miolo e MIOLO_DO_CARTAO assume ` +
          `${assumido}. Estreitou: o degrau de fonte está a ser escolhido para ` +
          `uma caixa que já não existe, e o número passa da borda.`
      ).toBeGreaterThanOrEqual(assumido);
      expect(
        medido,
        `O cartão ${onde} tem ${medido} px de miolo e MIOLO_DO_CARTAO assume ` +
          `${assumido}. Alargou muito: não quebra a tela, mas o número sai ` +
          `menor do que cabe. Re-meça e acerte a trava.`
      ).toBeLessThan(assumido + FOLGA_DE_MIOLO_PX);
    }
  });

  test("o número longo cabe no cartão, no Painel e no Histórico", async ({ page }) => {
    await painelNoCasoApertado(page);

    // Os cinco cartões de KPI estão na grade de cinco colunas a partir de
    // 1280 px, que é a largura da suíte — o ponto mais estreito que o cartão
    // compacto alcança em toda a faixa.
    await esperarOCasoApertado(page);
    await conferirQueCabem(page, "1280 px");

    // E no piso, onde o miolo cai para 131 px e as classes da base entram. A
    // largura vem da constante porque é a promessa que se mede aqui: medir numa
    // largura que não seja o piso deixaria o piso por conferir.
    await page.setViewportSize({ width: PISO_DE_LARGURA_PX, height: 812 });
    await esperarOCasoApertado(page);
    await conferirQueCabem(page, `${PISO_DE_LARGURA_PX} px, o piso`);

    // A escolha fica guardada, então o Histórico abre já na moeda e na unidade.
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(ROTA.historico);
    await esperarOCasoApertado(page);
    await conferirQueCabem(page, "o Histórico em 1280 px");
  });
});
