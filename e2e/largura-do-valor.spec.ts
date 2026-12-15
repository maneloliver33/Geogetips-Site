import { expect, type Page, test } from "@playwright/test";
import { escolherMoeda } from "./ajudantes";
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
 * `src/lib/format.test.ts`, que varre as 37 moedas até dez dígitos inteiros.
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

/** O teto que o campo aceita (`UNIDADE_MAXIMA`), para o número crescer o máximo. */
const UNIDADE_NO_TETO = "1000000";

/** A moeda mais larga das 37: três letras, e o `M` é o glifo mais largo da fonte. */
const MOEDA_LARGA = "MYR";

/** O tamanho em que as larguras abaixo foram medidas: o `text-2xl` do degrau do meio. */
const TAMANHO_MEDIDO = 22.5;

/**
 * Quanto cada cadeia ocupa, em px, a `TAMANHO_MEDIDO` e com o `tracking-tight`
 * que todos os números grandes levam (−0,025 em, que a 22,5 px dá −0,5625 px).
 *
 * Medidas em 15/12/2026 no Chrome da própria suíte. As oito cobrem as classes
 * de glifo que o site consegue escrever: símbolo colado (`R$`), símbolo
 * composto (`MX$`), código de três letras com espaço duro (`MYR`, `CHF`),
 * símbolo largo (`₩`), porcentagem, sufixo de unidade e inteiro puro.
 */
const LARGURAS_EM_PX: ReadonlyArray<readonly [string, number]> = [
  ["+R$461.00", 94.47],
  ["+MYR 4,610,000.00", 172.66],
  ["+MX$44,463.91", 142.0],
  ["44.6%", 59.67],
  ["1,663", 47.64],
  ["+12,212.95u", 107.84],
  ["₩461,000,000", 129.75],
  ["+CHF 461,000.00", 151.75],
];

/**
 * A folga aceite em cada medida, em px.
 *
 * Entre rodadas do mesmo navegador a medida não varia de centésimo. Um px e
 * meio é ~1% e absorve diferença de versão e de sistema — o CI roda em Linux e
 * a conferência de quem escreve roda em Windows, com o mesmo arquivo de fonte —
 * sem deixar a prova vazia: 1,5 px a 22,5 px é 0,067 em, e um erro desse
 * tamanho por glifo daria 15 px no pior caso da tabela.
 */
const FOLGA_PX = 1.5;

/**
 * O miolo que `MIOLO_DO_CARTAO` assume, nos três pontos que ele cita.
 *
 * O cartão real tem de ser **pelo menos** isto. Estreitar é defeito — o degrau
 * foi escolhido para uma caixa que não existe mais e o texto passa da borda.
 * Alargar não é: o único efeito é fonte menor do que podia ser.
 */
const MIOLO_ASSUMIDO = {
  painelEmLargura: 176.5,
  painelEmCelular: 130,
  historicoEmLargura: 234.5,
} as const;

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
  return page.evaluate(() => {
    const saida: Array<{ texto: string; largura: number; miolo: number; tamanho: string }> = [];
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
    ({ tamanho, cadeias }) => {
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
        (n) => `"${n.texto}" em ${n.tamanho}: ${n.largura.toFixed(1)} px de ${n.miolo.toFixed(1)}`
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
      { timeout: 15_000, message: "o miolo do cartão não assentou (ou não há cartão na tela)" }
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
    await expect.poll(async () => (await numerosDosCartoes(page)).length).toBeGreaterThan(0);
    const medidas = await medirAsCadeias(
      page,
      TAMANHO_MEDIDO,
      LARGURAS_EM_PX.map(([cadeia]) => cadeia)
    );
    const esperado = new Map(LARGURAS_EM_PX);
    const fora = medidas
      .filter(([cadeia, px]) => Math.abs(px - (esperado.get(cadeia) ?? 0)) > FOLGA_PX)
      .map(([cadeia, px]) => `"${cadeia}": medido ${px} px, fixado ${esperado.get(cadeia)} px`);
    expect(
      fora,
      `A fonte do número grande mudou de largura. A tabela LARGURA_DO_GLIFO de ` +
        `src/lib/format.ts foi medida nesta fonte e já não a descreve: re-meça ` +
        `os glifos e estes valores juntos, senão o degrau passa a ser escolhido ` +
        `por uma régua que não é mais a da tela.\n- ${fora.join("\n- ")}`
    ).toEqual([]);
  });

  test("o cartão ainda é pelo menos tão largo quanto a trava assume", async ({ page }) => {
    /** Nem mais estreito do que o assumido, nem muito mais largo. */
    function conferirMiolo(medido: number, assumido: number, onde: string) {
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

    await page.goto(ROTA.painel);
    conferirMiolo(await mioloDoCartao(page), MIOLO_ASSUMIDO.painelEmLargura, "compacto em 1280 px");

    await page.setViewportSize({ width: 375, height: 812 });
    conferirMiolo(await mioloDoCartao(page), MIOLO_ASSUMIDO.painelEmCelular, "compacto em 375 px");

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(ROTA.historico);
    conferirMiolo(await mioloDoCartao(page), MIOLO_ASSUMIDO.historicoEmLargura, "largo em 1280 px");
  });

  test("o número longo cabe no cartão, no Painel e no Histórico", async ({ page }) => {
    await painelNoCasoApertado(page);

    // Os cinco cartões de KPI estão na grade de cinco colunas a partir de
    // 1280 px, que é a largura da suíte — o ponto mais estreito que o cartão
    // compacto alcança em toda a faixa.
    await esperarOCasoApertado(page);
    await conferirQueCabem(page, "1280 px");

    // E no celular, onde o miolo cai para 131 px e as classes da base entram.
    await page.setViewportSize({ width: 375, height: 812 });
    await esperarOCasoApertado(page);
    await conferirQueCabem(page, "375 px");

    // A escolha fica guardada, então o Histórico abre já na moeda e na unidade.
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(ROTA.historico);
    await esperarOCasoApertado(page);
    await conferirQueCabem(page, "o Histórico em 1280 px");
  });
});
