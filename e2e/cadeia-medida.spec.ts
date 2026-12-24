import { expect, type Page, test } from "@playwright/test";
import { comUnidadeDe, escolherMoeda, telaHidratada } from "./ajudantes";
import { ROTA } from "./rotas";
import { tamanhoDoValor } from "../src/lib/format";

/**
 * A cadeia medida é a cadeia desenhada, em todo cartão de KPI (#517).
 *
 * ## Por que é de tela, e não de unidade
 *
 * `tamanhoDoValor` escolhe o degrau de fonte pelo texto que recebe. Até a #517,
 * quatro dos nove cartões montavam esse texto à mão e desenhavam outro logo
 * abaixo — `String(n)` sem o separador de milhar, `n.toFixed(2)` sem o "+" do
 * ROI positivo. Prova de unidade não vê isso: ela chama a função e confere a
 * resposta, nunca **quem chama**.
 *
 * Esta prova chega ao chamador porque lê a tela pronta. É a única forma de
 * cobrar o acordo onde ele se quebra.
 *
 * ## O que torna isto possível
 *
 * O `NumeroAnimado` escreve a cadeia por extenso num `sr-only`, para quem ouve
 * (o NumberFlow desenha algarismo por algarismo e não expõe o valor formatado).
 * Esse texto é exatamente o que está na tela, e é a mesma `cadeiaDoNumero` de
 * onde o `ValorGrande` tira o degrau. Então a prova pode ler o texto do
 * `sr-only`, calcular o degrau que ele merece e comparar com a classe que o
 * cartão realmente leva.
 *
 * Importar `tamanhoDoValor` da fonte é de propósito: fixar os pares de classe
 * aqui à mão só diria que eles não mudaram, e não que são os certos para o
 * texto. Dá para importar porque `src/lib/format.ts` não importa nada —
 * nenhum apelido de caminho para o Playwright resolver.
 */

/** Os degraus possíveis, para separar tamanho de `text-[var(--text)]`. */
const TAMANHOS = "xs|sm|base|lg|xl|2xl|3xl|4xl|5xl|6xl";
const DEGRAU_BASE = new RegExp(`^text-(${TAMANHOS})$`);
const DEGRAU_SM = new RegExp(`^sm:text-(${TAMANHOS})$`);

/**
 * O primeiro degrau de cada família, que é onde tudo cai com número curto.
 * Sai da própria função, e não datilografado: fixar o par aqui faria esta
 * prova falhar quando a #232 trocasse a escada, em vez de acompanhá-la.
 */
const TOPO = {
  compacto: tamanhoDoValor("1", true),
  largo: tamanhoDoValor("1", false),
} as const;

const PAGINAS = [
  {
    nome: "Painel",
    rota: ROTA.painel,
    /** Os cinco do Painel dividem a linha: miolo estreito. */
    compacto: true,
    quantos: 5,
  },
  {
    nome: "Histórico",
    rota: ROTA.historico,
    compacto: false,
    quantos: 4,
  },
] as const;

interface Cartao {
  texto: string;
  base: string | undefined;
  sm: string | undefined;
}

/**
 * Cada número grande da tela: o que ele escreve, e que degrau leva.
 *
 * Filtra por `sr-only` com algarismo porque é o que distingue um `ValorGrande`
 * de qualquer outro `font-serif` — um título de seção também é serif, e não tem
 * número por extenso dentro.
 */
async function numerosGrandes(page: Page): Promise<Cartao[]> {
  const crus = await page.evaluate(() => {
    const saida: Array<{ texto: string; classes: string[] }> = [];
    for (const no of document.querySelectorAll<HTMLElement>("div.font-serif")) {
      const lido = no.querySelector(".sr-only")?.textContent ?? "";
      if (!/\d/.test(lido)) continue;
      saida.push({ texto: lido, classes: [...no.classList] });
    }
    return saida;
  });
  return crus.map(({ texto, classes }) => ({
    texto,
    base: classes.find((c) => DEGRAU_BASE.test(c)),
    sm: classes.find((c) => DEGRAU_SM.test(c)),
  }));
}

/**
 * Espera os números assentarem: duas leituras iguais seguidas.
 *
 * Os cartões vêm desenhados do servidor com os valores da primeira carga e o
 * cliente os refaz depois do `fetch`. Ler cedo mede a tela de antes — e, pior,
 * mediria tudo em zero, onde qualquer degrau serve e a prova passaria sem ter
 * exercido valor nenhum.
 */
async function cartoesAssentes(page: Page): Promise<Cartao[]> {
  let anterior = "";
  for (let i = 0; i < 40; i++) {
    const agora = await numerosGrandes(page);
    const assinatura = JSON.stringify(agora);
    if (assinatura === anterior && agora.length > 0) return agora;
    anterior = assinatura;
    await page.waitForTimeout(250);
  }
  throw new Error("os números da tela não assentaram");
}

for (const { nome, rota, compacto, quantos } of PAGINAS) {
  test.describe(`o degrau do cartão (${nome})`, () => {
    test("é o que a cadeia escrita na tela merece", async ({ page }) => {
      await page.goto(rota);
      await telaHidratada(page);
      const cartoes = await cartoesAssentes(page);

      // Anti-vacuidade, em duas pontas. A primeira: achar os cartões todos —
      // um seletor que pare de casar deixaria a prova verde sem conferir nada.
      expect(cartoes.length, `números grandes achados em ${nome}`).toBe(quantos);

      for (const { texto, base, sm } of cartoes) {
        expect(base, `cartão "${texto}" sem degrau de base`).toBeTruthy();
        expect(sm, `cartão "${texto}" sem degrau de sm`).toBeTruthy();
        expect(`${base} ${sm}`, `o degrau de "${texto}"`).toBe(
          tamanhoDoValor(texto, compacto)
        );
      }
    });
  });
}

/**
 * A prova acima, com um valor que obriga a escada a descer.
 *
 * Sem isto ela seria verdadeira sem discriminar nada: com os dados da suíte o
 * maior número é "465", todos os nove cartões caem no degrau do topo, e a
 * comparação passaria igual se `tamanhoDoValor` devolvesse sempre o primeiro
 * degrau. Aqui a tela recebe um milhão por unidade na MYR — a cadeia mais larga
 * das 37, medida: 7,6090 em contra 7,5770 da NOK — e pelo menos um cartão
 * **tem** de sair do topo.
 *
 * Era KRW, escolhida por o `₩` ser o glifo mais largo da fonte. Só que o won
 * perde na cadeia o que ganha no glifo: não tem casas decimais nem código de
 * três letras com espaço duro. No valor concreto desta prova,
 * `+₩465,000,000` dá 6,464 em contra 8,809 de `+MYR 465,000,000.00` — a KRW
 * era a 35.ª de 37, quase o caso mais frouxo a fazer-se passar pelo mais
 * apertado (#552). O `₩` não fica sem cobertura: ele está na tabela
 * `LARGURAS_EM_PX` da `largura-do-valor.spec.ts`, que é onde o glifo isolado
 * tem o que medir.
 *
 * Pelo seletor, e não escrevendo no `localStorage`: é o caminho de quem usa, e
 * é o estado dele que a prova quer. O campo de unidade só existe no Painel, e
 * a chave vale para as duas páginas — daí a ordem.
 */
test.describe("o degrau desce quando o valor cresce", () => {
  test("e continua sendo o da cadeia escrita", async ({ page }) => {
    await page.goto(ROTA.painel);
    await comUnidadeDe(page, "1,000,000");
    await escolherMoeda(page, "MYR");

    for (const { nome, rota, compacto } of PAGINAS) {
      if (rota !== ROTA.painel) await page.goto(rota);
      const cartoes = await cartoesAssentes(page);
      const degraus = cartoes.map((c) => `${c.base} ${c.sm}`);

      // O acordo primeiro, a vacuidade depois. O Playwright aborta na primeira
      // falha, e um cartão com classe datilografada costuma ser justamente o
      // que desceria — nesta ordem a falha nomeia o cartão e os dois degraus,
      // em vez de dizer só que a escada não foi exercida.
      for (const { texto, base, sm } of cartoes) {
        expect(`${base} ${sm}`, `o degrau de "${texto}" em ${nome}`).toBe(
          tamanhoDoValor(texto, compacto)
        );
      }

      expect(
        degraus.some((d) => d !== TOPO[compacto ? "compacto" : "largo"]),
        `nenhum cartão de ${nome} saiu do degrau do topo: a escada não foi exercida`
      ).toBe(true);
    }
  });
});
