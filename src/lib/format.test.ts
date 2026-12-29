import { IDIOMA_PADRAO } from "@/lib/caminhos";
import { execSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  DEGRAUS_COMPACTO,
  DEGRAUS_LARGO,
  FOLGA_DE_RENDERIZACAO,
  LARGURA_DO_GLIFO,
  LOCALE_DE_ENTRADA,
  FURO_DA_ROSCA,
  LARGURA_UTIL_DO_FURO_PX,
  MIOLO_DO_CARTAO,
  PISO_DE_LARGURA_PX,
  MOEDA_PADRAO,
  UNIDADE_MAXIMA,
  larguraDoValorEm,
  casasDaOdd,
  degrauDoEixo,
  formatarDecimal,
  formatarInteiro,
  formatarTaxa,
  corDoValor,
  arredondarPara,
  casasDaMoeda,
  pisoDaUnidade,
  ehZero,
  formatarOdd,
  formatarOddExata,
  formatarOddJusta,
  formatarPorcentagem,
  formatarReais,
  formatarReaisComSinal,
  formatarUnidades,
  formatarUnidadesSemSinal,
  formatarUnidadesSimples,
  escreverUnidade,
  lerNumeroDigitado,
  separadoresDe,
  cadeiaDoNumero,
  FORMATO_ROI,
  localeDosNumeros,
  tamanhoDoValor,
  tempoDecorrido,
  unidadeNaFaixa,
  varDoValor,
} from "./format";
// A escala de unidade vive em `constants.ts`, e não aqui. A razão original era
// o painel-ponte, que empacotava `format.ts` sozinho e saiu na #309; a separação
// fica porque formatação e régua de unidade são assuntos diferentes, e um
// módulo de formatação sem import é um módulo que não arrasta nada ao ser lido.
// O teste pode importar os dois, e a trava da régua da unidade precisa.
import { reaisParaUnidades } from "./constants";
// A lista das 37 moedas, para a trava da #232 varrer todas: moeda que o `Intl`
// escreve por código de três letras é muito mais larga do que uma de símbolo,
// e é por isso que contar caractere não servia.
import { MOEDAS } from "./moeda";

/** O locale do idioma padrão, para as cadeias desta bateria. */
const LOCALE = localeDosNumeros(IDIOMA_PADRAO);

/**
 * Como o número aparece na tela.
 *
 * Erro aqui não quebra conta nenhuma — só faz o site parecer de outro país, ou
 * estourar o cartão. Os dois são visíveis para qualquer visitante.
 *
 * ## O espaço do símbolo sumiu na #224, e isso é do `Intl`
 *
 * Em `pt-BR` o `Intl` punha um espaço **não separável** (U+00A0) entre "R$" e
 * o valor, e as comparações daqui precisavam escrevê-lo — espaço comum fazia o
 * teste falhar por um motivo invisível na tela. Em `en-US` não há espaço
 * nenhum: `R$11,771.29`. Não é defeito nem descuido de quem escreveu estas
 * linhas; é o CLDR de cada locale, e quem mexer em `LOCALE_POR_IDIOMA` tem de
 * reler estas asserções com o `Intl` na mão, não com a intuição.
 */

describe("formatarReais", () => {
  it("usa o padrão brasileiro", () => {
    expect(formatarReais(9.22, IDIOMA_PADRAO)).toBe("R$9.22");
    expect(formatarReais(11771.29, IDIOMA_PADRAO)).toBe("R$11,771.29");
  });

  it("mostra centavo mesmo em valor redondo", () => {
    expect(formatarReais(100, IDIOMA_PADRAO)).toBe("R$100.00");
  });
});

describe("formatarReaisComSinal", () => {
  it("põe o sinal sempre, inclusive no positivo", () => {
    // Num painel de resultado, "R$9.22" e "+R$9.22" contam histórias
    // diferentes: o sinal é a informação.
    expect(formatarReaisComSinal(9.22, IDIOMA_PADRAO)).toBe("+R$9.22");
    expect(formatarReaisComSinal(-9.22, IDIOMA_PADRAO)).toBe("-R$9.22");
  });
});

describe("formatarInteiro", () => {
  it("separa o milhar", () => {
    // A home mostrava "+R$39,867.60" ao lado de "1970 green".
    expect(formatarInteiro(1970, IDIOMA_PADRAO)).toBe("1,970");
    expect(formatarInteiro(758, IDIOMA_PADRAO)).toBe("758");
  });

  it("não deixa casa decimal aparecer numa contagem", () => {
    expect(formatarInteiro(1970.4, IDIOMA_PADRAO)).toBe("1,970");
  });
});

describe("formatarOddExata e formatarOddJusta", () => {
  it("a odd digitada sai com a terceira casa só quando ela existe", () => {
    expect(formatarOddExata(2, IDIOMA_PADRAO)).toBe("2.00");
    expect(formatarOddExata(1.85, IDIOMA_PADRAO)).toBe("1.85");
    expect(formatarOddExata(1.875, IDIOMA_PADRAO)).toBe("1.875");
  });

  it("a odd justa sai sempre com três casas", () => {
    expect(formatarOddJusta(2.7811, IDIOMA_PADRAO)).toBe("2.781");
    expect(formatarOddJusta(2, IDIOMA_PADRAO)).toBe("2.000");
  });
});

describe("formatarOdd", () => {
  it("usa o separador do locale e duas casas", () => {
    expect(formatarOdd(1.72, IDIOMA_PADRAO)).toBe("1.72");
    expect(formatarOdd(2, IDIOMA_PADRAO)).toBe("2.00");
  });
});

describe("formatarUnidadesSimples", () => {
  it("mostra o sinal negativo e não acrescenta o positivo", () => {
    expect(formatarUnidadesSimples(2.5, IDIOMA_PADRAO)).toBe("2.50u");
    expect(formatarUnidadesSimples(-1.25, IDIOMA_PADRAO)).toBe("-1.25u");
  });

  /**
   * O defeito que esta função existe para não cometer: `formatarUnidadesSemSinal`
   * usa `Math.abs`, e um prejuízo exibido por ela apareceria como ganho. Lá
   * isso é correto, porque o valor vai ao lado de outro que já carrega o sinal;
   * aqui o número aparece sozinho.
   */
  it("não transforma prejuízo em lucro", () => {
    expect(formatarUnidadesSimples(-17.491, IDIOMA_PADRAO)).not.toBe(
      formatarUnidadesSemSinal(-17.491, IDIOMA_PADRAO)
    );
    expect(formatarUnidadesSimples(-17.491, IDIOMA_PADRAO)).toBe("-17.49u");
  });

  it("zero não recebe sinal", () => {
    expect(formatarUnidadesSimples(0, IDIOMA_PADRAO)).toBe("0.00u");
    expect(formatarUnidadesSimples(-0.001, IDIOMA_PADRAO)).toBe("0.00u");
  });
});

describe("formatarUnidades", () => {
  it("marca o positivo e fecha com u", () => {
    expect(formatarUnidades(2.5, IDIOMA_PADRAO)).toBe("+2.50u");
    expect(formatarUnidades(-1.25, IDIOMA_PADRAO)).toBe("-1.25u");
  });

  it("zero sai sem sinal, como nos reais", () => {
    expect(formatarUnidades(0, IDIOMA_PADRAO)).toBe("0.00u");
    expect(formatarUnidades(-0.001, IDIOMA_PADRAO)).toBe("0.00u");
    expect(formatarUnidades(0.004, IDIOMA_PADRAO)).toBe("0.00u");
  });
});

describe("zero em reais", () => {
  // O dia só com pendentes aparecia "+R$ 0,00" no feed, e um zero negativo de
  // soma de ponto flutuante sairia "-R$ 0,00".
  it("sai sem sinal, inclusive o zero negativo e o que arredonda para zero", () => {
    // O `\s?` é de propósito: `pt-BR` punha U+00A0 entre símbolo e valor e
    // `en-US` não põe nada. O que esta asserção prende é o SINAL, não o
    // espaçamento — deixá-la exigir um espaço faria o locale derrubá-la por um
    // motivo que não é o dela.
    expect(formatarReaisComSinal(0, IDIOMA_PADRAO)).toMatch(/^R\$\s?0\.00$/);
    expect(formatarReaisComSinal(-0, IDIOMA_PADRAO)).toMatch(/^R\$\s?0\.00$/);
    expect(formatarReaisComSinal(-0.001, IDIOMA_PADRAO)).toMatch(/^R\$\s?0\.00$/);
    expect(formatarReaisComSinal(-0.01, IDIOMA_PADRAO)).toMatch(/^-R\$\s?0\.01$/);
  });

  it("corDoValor não pinta o zero", () => {
    // A casa que só tem aposta pendente, o adm que empatou e o mês em
    // andamento apareciam em verde em toda lista do site.
    expect(corDoValor(0)).toBe("text-[var(--text)]");
    expect(corDoValor(-0)).toBe("text-[var(--text)]");
    expect(corDoValor(-0.004)).toBe("text-[var(--text)]");
    expect(corDoValor(12)).toBe("text-[var(--green)]");
    expect(corDoValor(-12)).toBe("text-[var(--red)]");
  });

  it("varDoValor não pinta o zero, e usa o cinza das marcas", () => {
    // O gráfico do Painel pinta por atributo do SVG: a bolinha do dia em que o
    // acumulado volta ao empate saía verde sobre a linha do zero.
    expect(varDoValor(0)).toBe("var(--text-3)");
    expect(varDoValor(-0)).toBe("var(--text-3)");
    expect(varDoValor(-0.004)).toBe("var(--text-3)");
    expect(varDoValor(12)).toBe("var(--green)");
    expect(varDoValor(-12)).toBe("var(--red)");
  });

  it("formatarPorcentagem marca o sinal, menos no zero", () => {
    expect(formatarPorcentagem(9.69, IDIOMA_PADRAO)).toBe("+9.69%");
    expect(formatarPorcentagem(-9.17, IDIOMA_PADRAO)).toBe("-9.17%");
    expect(formatarPorcentagem(3.5, IDIOMA_PADRAO)).toBe("+3.50%");
    expect(formatarPorcentagem(0, IDIOMA_PADRAO)).toBe("0.00%");
    expect(formatarPorcentagem(-0, IDIOMA_PADRAO)).toBe("0.00%");
  });

  it("ehZero vale até meio centavo, que é o padrão de duas casas", () => {
    expect(ehZero(0)).toBe(true);
    expect(ehZero(-0.004)).toBe(true);
    expect(ehZero(0.005)).toBe(false);
    expect(ehZero(-12)).toBe(false);
  });
});

/**
 * A moeda e o número de casas (#237, a caminho da #228).
 *
 * Tudo aqui é sobre uma pergunta só: **o que a tela vai imprimir**. A cor sai
 * disso, o arredondamento sai disso, e enquanto a moeda era uma só os dois
 * podiam ter o centavo escrito no corpo sem ninguém notar.
 *
 * Nenhuma destas asserções muda o que o site mostra hoje — a moeda continua
 * `BRL` em todo chamador de produção. Elas existem para o dia em que houver
 * escolha, e para que esse dia não traga de volta o defeito que a #103
 * consertou: um zero pintado de verde.
 */
describe("a moeda e as casas que ela escreve", () => {
  // As quatro classes que existem: sem subunidade, centavo, e mil.
  const CASAS = [
    ["BRL", 2],
    ["USD", 2],
    ["EUR", 2],
    ["JPY", 0],
    ["KRW", 0],
    ["BHD", 3],
  ] as const;

  it.each(CASAS)("%s escreve %i casas", (moeda, casas) => {
    expect(casasDaMoeda(moeda)).toBe(casas);
  });

  it("as casas saem do Intl, e não de uma tabela daqui", () => {
    // A tabela acima é a expectativa escrita à mão; esta asserção prova que a
    // função não a copiou. Se o CLDR mudar as casas de uma moeda, é a tabela
    // que fica vermelha — e é isso que se quer, porque aí é decisão humana.
    for (const [moeda] of CASAS) {
      const doIntl = new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: moeda,
      }).resolvedOptions().maximumFractionDigits;
      expect(casasDaMoeda(moeda)).toBe(doIntl);
    }
  });

  it("o padrão é a moeda do grupo", () => {
    expect(MOEDA_PADRAO).toBe("BRL");
    expect(casasDaMoeda()).toBe(casasDaMoeda(MOEDA_PADRAO));
    expect(formatarReais(9.22, IDIOMA_PADRAO)).toBe(
      formatarReais(9.22, IDIOMA_PADRAO, MOEDA_PADRAO)
    );
  });

  /**
   * A trava das duas pontas, e é a que paga esta issue.
   *
   * Se `formatarReais` imprime um zero, a cor TEM de concordar que é zero.
   * Com o limiar cravado em meio centavo, o iene imprimia "¥0" e `ehZero`
   * dizia `false`: verde num valor que a tela mostra zerado — exatamente o
   * defeito que `e2e/unidade-e-cor.spec.ts` existe para impedir, e que a
   * suíte de tela não pegaria, porque os regexes dela são o literal
   * `R\$\s?0\.00` e não acham "¥0".
   */
  it.each([
    ["BRL", 0.004, 0.005],
    ["JPY", 0.4, 0.5],
    ["KRW", 0.49, 0.5],
    ["BHD", 0.0004, 0.0005],
  ])("em %s, o que imprime zero é zero para a cor", (moeda, zero, naoZero) => {
    const casas = casasDaMoeda(moeda);

    expect(ehZero(zero, casas)).toBe(true);
    expect(ehZero(naoZero, casas)).toBe(false);
    expect(ehZero(-zero, casas)).toBe(true);

    // E a ponta de verdade: o que o Intl escreve para cada um dos dois.
    const semSinalNemSimbolo = (v: number) =>
      formatarReais(v, IDIOMA_PADRAO, moeda).replace(/[^\d]/g, "");
    expect(Number(semSinalNemSimbolo(zero))).toBe(0);
    expect(Number(semSinalNemSimbolo(naoZero))).toBeGreaterThan(0);
  });

  /**
   * O piso do campo de 1u, que era o centavo do real e nada mais.
   *
   * A trava das duas pontas, como a do zero: se o piso IMPRIME zero, ele não
   * é piso de nada — o campo recusa zero. Com `0,005` cravado, em iene a
   * frase de recusa mandava "usar algo entre ¥0 e ¥1,000,000".
   */
  it.each([
    ["BRL", 0.01],
    ["USD", 0.01],
    ["JPY", 1],
    ["KRW", 1],
    ["BHD", 0.001],
  ] as const)("o piso em %s é %f", (moeda, piso) => {
    expect(pisoDaUnidade(moeda)).toBe(piso);
    const digitos = formatarReais(piso, IDIOMA_PADRAO, moeda).replace(/[^\d]/g, "");
    expect(Number(digitos)).toBeGreaterThan(0);
  });

  it("o piso padrão é o centavo, que é o piso de antes", () => {
    // Enquanto a moeda é a do grupo, isto tem de ser o mesmo número que a
    // constante `UNIDADE_MINIMA` dava — senão este passo mexeria no campo de
    // 1u sem ninguém pedir.
    expect(pisoDaUnidade()).toBe(0.01);
    expect(pisoDaUnidade(MOEDA_PADRAO)).toBe(0.01);
  });

  it("o campo recusa abaixo do piso da moeda, e aceita o piso", () => {
    // A ponta que importa: o piso tem de chegar a `lerNumeroDigitado`, que é
    // quem recusa. Em iene, meio iene não existe.
    expect(lerNumeroDigitado("1", IDIOMA_PADRAO, LOCALE_DE_ENTRADA, "JPY")).toBe(1);
    expect(lerNumeroDigitado("0.5", IDIOMA_PADRAO, LOCALE_DE_ENTRADA, "JPY")).toBeNull();
    // E em real nada mudou: o centavo entra, meio centavo não.
    expect(lerNumeroDigitado("0.01", IDIOMA_PADRAO, LOCALE_DE_ENTRADA, "BRL")).toBe(0.01);
    expect(
      lerNumeroDigitado("0.005", IDIOMA_PADRAO, LOCALE_DE_ENTRADA, "BRL")
    ).toBeNull();
  });

  /**
   * A régua do zero sobrevive à moeda — e é o que poupa 57 sítios de JSX.
   *
   * ## O que se temia
   *
   * `ehZero` tem 2 como padrão, e nenhum dos 57 pontos que decidem zero e cor
   * em `src/app` e `src/components` passa casa nenhuma. O medo era óbvio: em
   * iene, um lucro de 0,4 imprime "¥0" e `ehZero(0.4)` diz `false` — zero
   * pintado de verde, o defeito que a #103 consertou.
   *
   * ## Por que não acontece
   *
   * Porque **nenhum desses sítios lê o valor cru**. Todos leem o que saiu de
   * `converter`, e isso foi conquistado na #103, sítio por sítio, com o motivo
   * escrito em cada um (ver `stats/page.tsx`, `tomDoDia` em
   * `CalendarioDeLucro.tsx`, `BlocoDeRisco.tsx`). E `converter` arredonda à
   * casa da moeda: em iene o que sai dele é inteiro, em real é múltiplo de
   * centavo. Para esses valores, `|v| < 0,005` acerta — só o zero é zero.
   *
   * Então a conclusão é esta, e é ela que esta trava guarda: **enquanto a
   * moeda tiver zero ou duas casas, a cor pode continuar perguntando pelo
   * padrão.** Não é sorte, é consequência do arredondamento — mas é
   * consequência frágil, e o teste abaixo é onde ela está escrita.
   *
   * ## O eixo que esta conclusão não tinha: o modo
   *
   * "Todos leem o que saiu de `converter`" valia enquanto a tela só falava
   * dinheiro. Em **unidade** — o padrão desde a #193 — o número impresso é
   * `reaisParaUnidades(v)`, que divide pela unidade do grupo e arredonda a duas
   * casas: a régua de zero da tela passa a valer até **meio real**, cem vezes
   * mais larga que o meio centavo de `converter`. Ler o convertido e imprimir
   * unidade pinta de verde um dia que escreve "0.00u", e foi isso a #252 no
   * calendário e a #253 na home.
   *
   * Quem responde "qual é o número impresso" agora é `naEscalaDaTela`, no
   * contexto, e é dele que a cor tem de sair. A segunda trava abaixo guarda
   * esse lado, com a distância entre as duas réguas medida.
   *
   * ## E o limite, medido
   *
   * Em três casas a propriedade **cai**: 0,004 dinar imprime "BHD 0.004", um
   * ganho de verdade, e `ehZero` o chama de zero. O segundo teste registra
   * isso em voz alta, porque é o que decide quais moedas a lista da #228 pode
   * oferecer sem mexer nos 57 sítios.
   */
  it.each(["BRL", "USD", "EUR", "JPY", "KRW", "VND", "CLP"])(
    "em %s, o que `converter` devolve é zero para a cor exatamente quando imprime zero",
    (moeda) => {
      const casas = casasDaMoeda(moeda);
      for (const bruto of [
        0, 0.001, 0.004, 0.005, 0.4, 0.49, 0.5, 0.6, 1, -0.4, -0.5, 12.345,
      ]) {
        // O que `useUnidade.converter` faz, e é o que a tela recebe.
        const convertido = arredondarPara(bruto, casas);
        const impresso = Number(
          formatarReais(convertido, IDIOMA_PADRAO, moeda).replace(/[^\d]/g, "")
        );
        expect(ehZero(convertido)).toBe(impresso === 0);
      }
    }
  );

  it("em três casas a régua do padrão cai, e é por isso que a oferta para em duas", () => {
    // Não é teste de defeito a consertar: é o limite da propriedade acima,
    // escrito onde quem for acrescentar um dinar à lista da #228 vai tropeçar.
    // Para passar a oferecê-lo, ou a cor recebe as casas nos 57 sítios, ou a
    // moeda fica fora.
    const casas = casasDaMoeda("BHD");
    expect(casas).toBe(3);

    const convertido = arredondarPara(0.004, casas);
    // Os dígitos, e não o texto: o `Intl` separa código e número com espaço
    // DURO (U+00A0), e comparar com um espaço comum reprova por um motivo que
    // não tem nada a ver com o que se quer provar.
    expect(formatarReais(convertido, IDIOMA_PADRAO, "BHD").replace(/[^\d]/g, "")).toBe(
      "0004"
    );
    // Um ganho de verdade que o padrão da cor chamaria de zero:
    expect(ehZero(convertido)).toBe(true);
    // E com as casas certas, não chamaria.
    expect(ehZero(convertido, casas)).toBe(false);
  });

  it("em unidade, a régua da cor é a da unidade impressa, e não a do real", () => {
    // O que `naEscalaDaTela` devolve em modo unidade, e é o que a cor recebe.
    for (const bruto of [0, 0.004, 0.3, 0.49, 0.5, 1, 49, 50, 50.5, 120, -0.3, -50]) {
      const impresso = reaisParaUnidades(bruto);
      // Os dígitos do que a tela escreve, como na trava das moedas acima: o
      // texto leva sinal e "u", e o que se compara é se ele é zero.
      const escreveZero =
        Number(formatarUnidades(impresso, IDIOMA_PADRAO).replace(/[^\d]/g, "")) === 0;
      expect(
        ehZero(impresso),
        `${bruto} -> ${formatarUnidades(impresso, IDIOMA_PADRAO)}`
      ).toBe(escreveZero);
    }

    // E a distância entre as duas réguas, que é o defeito quando a decisão sai
    // de `converter` e a escrita sai da unidade: trinta centavos imprimem
    // "0.00u" e o convertido jura que não é zero.
    expect(formatarUnidades(reaisParaUnidades(0.3), IDIOMA_PADRAO)).toBe("0.00u");
    expect(ehZero(reaisParaUnidades(0.3))).toBe(true);
    expect(ehZero(arredondarPara(0.3, casasDaMoeda("BRL")))).toBe(false);

    // A ponta de cima da janela: meio real é o primeiro valor que a unidade
    // impressa deixa de chamar de zero.
    expect(formatarUnidades(reaisParaUnidades(0.49), IDIOMA_PADRAO)).toBe("0.00u");
    expect(formatarUnidades(reaisParaUnidades(0.5), IDIOMA_PADRAO)).toBe("+0.01u");
  });

  it("arredondarPara não inventa nem come casa", () => {
    // O defeito medido: 2,5u a 0,25 BHD saía "BHD 0.010" com `toFixed(2)`.
    expect(arredondarPara(0.00625, 3)).toBe(0.006);
    expect(arredondarPara(0.00625, 2)).toBe(0.01);
    // Em iene não há subunidade: a casa não existe, e não se finge que existe.
    expect(arredondarPara(1234.5, 0)).toBe(1235);
    // O padrão continua o centavo, que é o que a unidade usa.
    expect(arredondarPara(1.005)).toBe(arredondarPara(1.005, 2));
  });

  it("o campo aceita o símbolo que ele mesmo desenha, em qualquer moeda", () => {
    // O campo de 1u desenha o símbolo ao lado do número, então colar o valor
    // de volta com símbolo é o caso normal. Era um `R\$` literal no corpo:
    // quem lesse em euro e digitasse "€20" era recusado, com `null`.
    expect(lerNumeroDigitado("R$ 20", IDIOMA_PADRAO, LOCALE_DE_ENTRADA, "BRL")).toBe(20);
    expect(lerNumeroDigitado("€20", IDIOMA_PADRAO, LOCALE_DE_ENTRADA, "EUR")).toBe(20);
    expect(lerNumeroDigitado("¥2,000", IDIOMA_PADRAO, LOCALE_DE_ENTRADA, "JPY")).toBe(
      2000
    );
    expect(lerNumeroDigitado("£1,500.50", IDIOMA_PADRAO, LOCALE_DE_ENTRADA, "GBP")).toBe(
      1500.5
    );

    // O símbolo de OUTRA moeda continua recusado: não é número, e aceitar
    // seria adivinhar o que a pessoa quis dizer.
    expect(lerNumeroDigitado("€20", IDIOMA_PADRAO, LOCALE_DE_ENTRADA, "BRL")).toBeNull();
  });
});

describe("formatarUnidadesSemSinal", () => {
  it("dá só o tamanho, porque o sinal já está no valor em reais ao lado", () => {
    expect(formatarUnidadesSemSinal(9.35, IDIOMA_PADRAO)).toBe("9.35u");
    expect(formatarUnidadesSemSinal(-38.24, IDIOMA_PADRAO)).toBe("38.24u");
    expect(formatarUnidadesSemSinal(0, IDIOMA_PADRAO)).toBe("0.00u");
  });
});

describe("tamanhoDoValor", () => {
  it("encolhe a fonte quando o texto deixa de caber, e só aí", () => {
    // O cartão tem largura fixa e o conversor de unidade deixa o valor crescer
    // sem limite. Encolher evita estouro sem quebrar linha no meio do dinheiro.
    //
    // As cadeias são as que `formatarReaisComSinal` escreve HOJE, com o locale
    // em `en-US`. As de antes desta prova eram portuguesas — "+R$ 38.898,40",
    // com espaço e com ponto de milhar —, e o site não escreve uma dessas desde
    // a #224. Prova afinada em cadeia que ninguém desenha mede o nada.
    // A escada, no cartão largo. O "e só aí" do título é a segunda asserção:
    // para cada degrau, o de cima NÃO caberia. Sem ela, a prova aceitaria uma
    // função que encolhesse a cada caractere.
    const escada = [
      ["+R$461.00", 4.198, "text-3xl sm:text-4xl"],
      ["+R$38,898.40", 5.611, "text-2xl sm:text-3xl"],
      ["+R$1,234,567.89", 6.763, "text-xl sm:text-2xl"],
      ["+MYR\u00a0461,000,000.00", 8.627, "text-lg sm:text-xl"],
    ] as const;
    for (const [texto, em, classe] of escada) {
      expect(larguraDoValorEm(texto), texto).toBeCloseTo(em, 2);
      expect(tamanhoDoValor(texto), texto).toBe(classe);
      const i = DEGRAUS_LARGO.findIndex((d) => d.classe === classe);
      // Cabe no que escolheu...
      const seu = DEGRAUS_LARGO[i];
      expect(em * seu.sm, `${texto} no ${seu.classe}`).toBeLessThanOrEqual(
        MIOLO_DO_CARTAO.largo.sm
      );
      // ...e não cabe no de cima, quando há um de cima.
      if (i > 0) {
        const acima = DEGRAUS_LARGO[i - 1];
        expect(em * acima.sm, `${texto} no ${acima.classe}`).toBeGreaterThan(
          MIOLO_DO_CARTAO.largo.sm * 0.95
        );
      }
    }
  });

  it("devolve sempre um par de classes, base e sm", () => {
    for (const texto of ["R$1", "R$123,456.78", "R$12,345,678.90"]) {
      expect(tamanhoDoValor(texto)).toMatch(/^text-\S+ sm:text-\S+$/);
    }
  });
});

/**
 * A trava da #232: o degrau escolhido cabe no cartão, em todas as moedas.
 *
 * ## O que ela mede, e o que ela não mede
 *
 * Mede a **consequência**: para cada cadeia que os cartões conseguem desenhar,
 * calcula a largura pela tabela de glifos e confere contra o miolo medido do
 * cartão, nas duas pontas de cada degrau. Não mede a decisão — a decisão é de
 * `tamanhoDoValor`, e a prova chega a ela por fora, sem usar o `degrauQueCabe`.
 * É por isso que ela fica vermelha com a régua de caractere que a #232 tirou,
 * e o controlo positivo abaixo prova que fica.
 *
 * O que ela **não** alcança é se a tabela de glifos ainda descreve a fonte, e
 * se o miolo ainda é o medido. Isso é pergunta para o navegador, e está em
 * `e2e/largura-do-valor.spec.ts`.
 */
describe("o degrau cabe no cartão", () => {
  /**
   * As ordens de grandeza, com o dígito mais largo da fonte.
   *
   * Tudo "4" porque o `4` ocupa 0,538 em e o `1` ocupa 0,350: um valor só de
   * quatros é o pior caso daquele número de dígitos. Vai até **onze** porque é
   * mais do que a conta alcança: `UNIDADE_MAXIMA` deixa cada unidade valer
   * 9 999 999 e o consolidado anda na casa das centenas de unidades, o que dá
   * dez — e um a mais é a folga de quem cresce.
   *
   * Eram dez, quando o teto era um milhão e a conta dava nove. A #240 subiu o
   * teto, e a margem desta lista tinha de subir junto, ou a frase acima passava
   * a descrever uma folga que já não existia. Onze é também o orçamento que a
   * prova do teto mede: doze dígitos já não cabem no cartão mais estreito.
   */
  const ORDENS = [
    4.44, 44.4, 444, 4444, 44444, 444444, 4444444, 44444444, 444444444, 4444444444,
    44444444444,
  ];

  /** Toda cadeia que um cartão de KPI consegue desenhar. */
  function cadeiasDosCartoes(): string[] {
    const fora: string[] = [];
    for (const moeda of MOEDAS) {
      for (const v of ORDENS) {
        fora.push(
          formatarReaisComSinal(v, IDIOMA_PADRAO, moeda),
          formatarReaisComSinal(-v, IDIOMA_PADRAO, moeda)
        );
      }
    }
    for (const v of ORDENS) {
      fora.push(formatarUnidades(v, IDIOMA_PADRAO), formatarUnidades(-v, IDIOMA_PADRAO));
      fora.push(formatarInteiro(Math.round(v), IDIOMA_PADRAO));
    }
    // O ROI e a taxa de acerto, que são o outro par de cartões.
    for (const r of [-99.99, -44.44, 0, 44.44, 444.44]) {
      fora.push(
        formatarPorcentagem(r, IDIOMA_PADRAO),
        formatarTaxa(Math.abs(r), IDIOMA_PADRAO)
      );
    }
    return fora;
  }

  /** O degrau que `tamanhoDoValor` devolveu, de volta ao par de px. */
  function degrauDe(classe: string, compacto: boolean) {
    const degraus = compacto ? DEGRAUS_COMPACTO : DEGRAUS_LARGO;
    const achado = degraus.find((d) => d.classe === classe);
    // Classe que não está na lista é defeito por si: `tailwind.config.ts` só
    // gera as regras que encontra no código, e uma classe inventada chega à
    // tela sem estilo nenhum, calada (ver `tailwind.test.ts`).
    if (!achado) throw new Error(`degrau fora da lista: ${classe}`);
    return achado;
  }

  it("as 37 moedas não escrevem glifo fora da tabela de larguras", () => {
    const faltando = new Set<string>();
    for (const cadeia of cadeiasDosCartoes()) {
      for (const glifo of cadeia) {
        if (!(glifo in LARGURA_DO_GLIFO)) faltando.add(glifo);
      }
    }
    const comoCodigo = [...faltando].map(
      (g) => `${JSON.stringify(g)} (U+${g.codePointAt(0)?.toString(16).toUpperCase()})`
    );
    expect(
      comoCodigo,
      `Glifo sem largura medida cai em LARGURA_DESCONHECIDA, que é a mais larga ` +
        `da tabela: a fonte encolhe por precaução em vez de caber por medida. ` +
        `Meça-os no navegador e acrescente-os:\n- ${comoCodigo.join("\n- ")}`
    ).toEqual([]);
  });

  it("nenhum valor que os cartões desenham passa da borda", () => {
    const estouros: string[] = [];
    for (const cadeia of cadeiasDosCartoes()) {
      const largura = larguraDoValorEm(cadeia);
      for (const compacto of [true, false]) {
        const miolo = compacto ? MIOLO_DO_CARTAO.compacto : MIOLO_DO_CARTAO.largo;
        const degrau = degrauDe(tamanhoDoValor(cadeia, compacto), compacto);
        for (const ponta of ["base", "sm"] as const) {
          const px = largura * degrau[ponta];
          if (px > miolo[ponta]) {
            estouros.push(
              `"${cadeia}" no cartão ${compacto ? "compacto" : "largo"} em ` +
                `${ponta}: ${px.toFixed(1)} px de ${miolo[ponta]} (${degrau.classe})`
            );
          }
        }
      }
    }
    expect(
      estouros,
      `Estes passam da borda do cartão. Ou falta um degrau abaixo do último, ` +
        `ou os limiares pararam de bater com o miolo medido:\n- ${estouros.join("\n- ")}`
    ).toEqual([]);
  });

  it("o cartão largo nunca escreve menor do que o compacto, e às vezes maior", () => {
    // A caixa do largo é maior nas duas pontas (296 contra 130 na base, 187
    // contra 176,5 no sm), então para a mesma cadeia o degrau do largo nunca
    // pode ser menor. Varre as cadeias de verdade em vez de pinar uma.
    let houveMaior = false;
    for (const cadeia of cadeiasDosCartoes()) {
      const pxDe = (compacto: boolean) => {
        const degraus = compacto ? DEGRAUS_COMPACTO : DEGRAUS_LARGO;
        const classe = tamanhoDoValor(cadeia, compacto);
        const d = degraus.find((x) => x.classe === classe);
        if (!d) throw new Error(`degrau fora da lista: ${classe}`);
        return d;
      };
      const compacto = pxDe(true);
      const largo = pxDe(false);
      expect(largo.base, `${cadeia} na base`).toBeGreaterThanOrEqual(compacto.base);
      expect(largo.sm, `${cadeia} no sm`).toBeGreaterThanOrEqual(compacto.sm);
      if (largo.base > compacto.base || largo.sm > compacto.sm) houveMaior = true;
    }
    // Controlo anti-vacuidade: se o largo NUNCA desse maior, a asserção acima
    // seria verdadeira por acaso e a distinção entre as famílias não existiria.
    expect(houveMaior).toBe(true);
  });

  it("controlo positivo: a régua de caractere que a #232 tirou reprovaria", () => {
    // Sem isto, a prova acima é verde por construção e ninguém sabe. Aqui está
    // a régua antiga — degraus em 10, 13 e 16 caracteres —, e ela tem de
    // produzir estouro: é a medida de que o instrumento corta.
    const reguaAntiga = (compacto: boolean, texto: string) => {
      const n = texto.length;
      const degraus = compacto ? DEGRAUS_COMPACTO : DEGRAUS_LARGO;
      if (n <= 10) return degraus[0];
      if (n <= 13) return degraus[1];
      if (n <= 16) return degraus[2];
      return degraus[3];
      // Os degraus 5 e 6 do compacto não existiam na régua antiga.
    };
    const estouros: string[] = [];
    for (const cadeia of cadeiasDosCartoes()) {
      const largura = larguraDoValorEm(cadeia);
      const degrau = reguaAntiga(true, cadeia);
      if (largura * degrau.sm > MIOLO_DO_CARTAO.compacto.sm) estouros.push(cadeia);
    }
    expect(estouros.length).toBeGreaterThan(0);
    // E o pior deles é de moeda, não de real: o defeito nunca apareceu em BRL,
    // que foi a moeda com que a issue o descreveu.
    expect(estouros.some((c) => c.includes("MX$"))).toBe(true);
  });
});

describe("tempoDecorrido", () => {
  const agora = new Date("2026-09-14T12:00:00Z");

  // Era `tempoRelativo`, e devolvia "há 5 min". As quatro palavras foram para
  // `src/texto/painel.ts` na #151, no `selo.desde`, e estão travadas lá. Aqui
  // se confere o degrau e o número.
  it("não conta segundo, porque o cache não permite essa precisão", () => {
    // O carimbo diz quando o servidor montou a resposta, e ela vale até a
    // leitura expirar. Dizer "há 12 s" seria falsa precisão — e é por isso que
    // o degrau "agora" não leva número, o que agora está dito no tipo.
    expect(tempoDecorrido("2026-09-14T11:59:30Z", agora)).toEqual({ degrau: "agora" });
    expect(tempoDecorrido("2026-09-14T11:59:00Z", agora)).toEqual({ degrau: "agora" });
  });

  it("sobe os degraus de minuto, hora e dia", () => {
    expect(tempoDecorrido("2026-09-14T11:55:00Z", agora)).toEqual({
      degrau: "minutos",
      quanto: 5,
    });
    expect(tempoDecorrido("2026-09-14T09:00:00Z", agora)).toEqual({
      degrau: "horas",
      quanto: 3,
    });
    expect(tempoDecorrido("2026-09-12T12:00:00Z", agora)).toEqual({
      degrau: "dias",
      quanto: 2,
    });
  });

  it("as três fronteiras de degrau são as de antes", () => {
    // Medidas contra o que `tempoRelativo` fazia: 90 s para sair de "agora",
    // 60 min para virar hora, 24 h para virar dia. É o que prova que a troca
    // de tipo não mexeu em conta nenhuma.
    expect(tempoDecorrido("2026-09-14T11:58:31Z", agora)).toEqual({ degrau: "agora" });
    expect(tempoDecorrido("2026-09-14T11:58:30Z", agora)).toEqual({
      degrau: "minutos",
      quanto: 1,
    });
    expect(tempoDecorrido("2026-09-14T11:01:00Z", agora)).toEqual({
      degrau: "minutos",
      quanto: 59,
    });
    expect(tempoDecorrido("2026-09-14T11:00:00Z", agora)).toEqual({
      degrau: "horas",
      quanto: 1,
    });
    expect(tempoDecorrido("2026-09-13T13:00:00Z", agora)).toEqual({
      degrau: "horas",
      quanto: 23,
    });
    expect(tempoDecorrido("2026-09-13T12:00:00Z", agora)).toEqual({
      degrau: "dias",
      quanto: 1,
    });
  });

  it("não volta no tempo quando o relógio do cliente está atrasado", () => {
    // O carimbo vem do servidor e o relógio é o do visitante: os dois podem
    // divergir. "há -2 min" seria absurdo na tela.
    expect(tempoDecorrido("2026-09-14T12:05:00Z", agora)).toEqual({ degrau: "agora" });
  });

  it("não devolve palavra nenhuma", () => {
    // A cerca da #151 deste lado: sobram o nome do degrau e um número, e mais
    // nada. O "há" e as abreviações estão no dicionário.
    expect(Object.keys(tempoDecorrido("2026-09-14T11:55:00Z", agora)).sort()).toEqual([
      "degrau",
      "quanto",
    ]);
    expect(Object.keys(tempoDecorrido("2026-09-14T11:59:30Z", agora))).toEqual([
      "degrau",
    ]);
  });
});

describe("lerNumeroDigitado", () => {
  /**
   * O locale implícito é o de `LOCALE_DE_ENTRADA`, e esta é a trava dele.
   *
   * As duas tabelas abaixo nomeiam o locale que cada uma exercita, e nenhuma
   * usa o padrão — de propósito: se usassem, virariam de sentido junto com a
   * constante, e quem lesse o vermelho não saberia se o defeito era do leitor
   * ou da constante. Esta asserção é a única que fala do padrão, e é por isso
   * a que morde quando alguém o vira.
   *
   * Os cinco textos são escolhidos: `1,000` vale 1000 em `en-US` e **1** em
   * `pt-BR`, e `1.000` vale o contrário. Nenhum dos dois é `null`, e é nisso
   * que está o perigo — virar a constante sem reler o resto não deixa campo
   * vermelho nem erro no console, só faz a banca ser lida mil vezes menor.
   */
  it("sem locale, lê pelo LOCALE_DE_ENTRADA", () => {
    for (const texto of ["1,000", "1.000", "1500.50", "1.500,50", "250"]) {
      expect(lerNumeroDigitado(texto, IDIOMA_PADRAO)).toBe(
        lerNumeroDigitado(texto, IDIOMA_PADRAO, LOCALE_DE_ENTRADA)
      );
    }
  });

  /**
   * O campo de unidade lia "1.000" como 1 — mil reais viravam um real, e todo
   * valor do site aparecia cem vezes menor para quem digitou. Estes casos são
   * os que uma pessoa digita de verdade, em teclado de celular e de computador.
   *
   * A tabela continua em `pt-BR` depois da #224, e passa o locale na mão: o
   * site virou para `en-US`, mas o leitor não perdeu o português — a planilha e
   * quem digita em teclado brasileiro continuam existindo, e esta é a tabela
   * que prova que continuam atendidos. O painel-ponte era o terceiro da lista,
   * e saiu na #309; os outros dois bastam.
   */
  it.each([
    ["1.000", 1000],
    ["1.500,50", 1500.5],
    // 12.345.678 é milhar legítimo, mas passa do teto: recusado.
    ["12.345.678", null],
    ["1000,50", 1000.5],
    ["250", 250],
    ["1,5", 1.5],
    ["1.5", 1.5],
    ["12.34", 12.34],
    ["R$ 1.000", 1000],
    [" 80 ", 80],
    ["0,01", 0.01],
  ])("em pt-BR lê %s como %s", (texto, esperado) => {
    expect(lerNumeroDigitado(texto as string, IDIOMA_PADRAO, "pt-BR")).toBe(esperado);
  });

  it.each([["0"], ["-5"], ["abc"], [""], ["99999999999"], ["1e9"], ["0,001"]])(
    "em pt-BR recusa %s",
    (texto) => {
      expect(lerNumeroDigitado(texto, IDIOMA_PADRAO, "pt-BR")).toBeNull();
    }
  );

  it("em pt-BR recusa acima do teto e aceita o teto exato", () => {
    expect(lerNumeroDigitado("9.999.999", IDIOMA_PADRAO, "pt-BR")).toBe(UNIDADE_MAXIMA);
    expect(lerNumeroDigitado("10.000.000", IDIOMA_PADRAO, "pt-BR")).toBeNull();
    // Um milhão continua a passar: a #240 subiu o teto, não o mudou de lugar.
    expect(lerNumeroDigitado("1.000.000", IDIOMA_PADRAO, "pt-BR")).toBe(1_000_000);
  });

  /**
   * O mesmo leitor, em `en-US` (#222).
   *
   * Antes da #222 as regras estavam escritas à mão no corpo da função, e estes
   * cinco casos saíam **mil vezes menores**, em silêncio — a função devolvia
   * número válido, não `null`, então nenhum campo ficava vermelho. A banca da
   * calculadora alimenta o cálculo de Kelly, e uma banca de 10.000 lida como
   * 10 devolve aposta recomendada mil vezes menor.
   *
   * Passar o locale não é desenhar o código em função do teste: a função
   * passou a derivar as regras de um locale, e recebê-lo é a forma dela. É o
   * que torna a promessa da #218 demonstrável antes de ela ser feita.
   */
  it.each([
    ["1,500.50", 1500.5],
    ["1,000", 1000],
    ["2,500", 2500],
    ["10,000.00", 10000],
    ["1500.50", 1500.5],
    ["1.5", 1.5],
    ["250", 250],
    ["R$ 1,000", 1000],
    [" 80 ", 80],
    ["0.01", 0.01],
    // O milhar solto com uma ou duas casas vale decimal nos dois locales. Em
    // pt-BR é concessão ao teclado de celular; aqui é só simetria.
    ["1,5", 1.5],
  ])("em en-US lê %s como %s", (texto, esperado) => {
    expect(lerNumeroDigitado(texto as string, IDIOMA_PADRAO, "en-US")).toBe(esperado);
  });

  it.each([["0"], ["-5"], ["abc"], [""], ["99999999999"], ["1e9"], ["0.001"]])(
    "em en-US recusa %s",
    (texto) => {
      expect(lerNumeroDigitado(texto, IDIOMA_PADRAO, "en-US")).toBeNull();
    }
  );

  it("o teto vale igual nos dois locales, escrito como cada um escreve", () => {
    expect(lerNumeroDigitado("9,999,999", IDIOMA_PADRAO, "en-US")).toBe(UNIDADE_MAXIMA);
    expect(lerNumeroDigitado("10,000,000", IDIOMA_PADRAO, "en-US")).toBeNull();
    expect(lerNumeroDigitado("1,000,000", IDIOMA_PADRAO, "en-US")).toBe(1_000_000);
  });

  /**
   * A trava que impede a dupla de divergir de novo.
   *
   * `escreverUnidade` é o inverso exato do leitor, e o docblock das duas já
   * dizia que "separadas, uma esquece a outra" — mas nada provava. Agora prova,
   * e nos dois locales: é a asserção que ficaria vermelha se alguém mexesse só
   * num dos lados.
   */
  it.each(["pt-BR", "en-US", "es-ES", "pt-PT", "de-DE", "fr-FR"])(
    "ida e volta fecha em %s",
    (locale) => {
      for (const v of [0.01, 1, 1.5, 80, 250, 1000, 1500.5, 12345.67, 1_000_000]) {
        expect(lerNumeroDigitado(escreverUnidade(v, locale), IDIOMA_PADRAO, locale)).toBe(
          v
        );
      }
    }
  );

  /**
   * O locale precisa ser perguntado com amostra grande o bastante.
   *
   * `es`, `it`, `pl`, `pt-PT` e mais uma dúzia têm `minimumGroupingDigits = 2`:
   * só agrupam a partir de cinco dígitos. Perguntar o separador formatando
   * 1234,5 devolvia `group` vazio nesses locales, e aí `"250"` virava 0,25 —
   * cem vezes menor, em silêncio. Esta é a asserção que teria pegado isso, e
   * a lista de locales acima é a outra.
   */
  it.each(["pt-BR", "en-US", "es-ES", "pt-PT", "it-IT", "pl-PL", "de-DE", "fr-FR"])(
    "em %s os dois separadores existem e são diferentes",
    (locale) => {
      const { milhar, decimal } = separadoresDe(locale);
      expect(milhar).not.toBe("");
      expect(decimal).not.toBe("");
      expect(milhar).not.toBe(decimal);
    }
  );

  it("um inteiro comum não vira fração em locale que agrupa a partir de cinco dígitos", () => {
    // O modo de falha exato de antes: 250 lido como 0,25 em es-ES e pt-PT,
    // enquanto 1500 saía certo por acidente do ramo de grupos — os dois na
    // mesma tela, que é o que tornava a coisa traiçoeira.
    for (const locale of ["es-ES", "pt-PT", "it-IT", "pl-PL"]) {
      expect(lerNumeroDigitado("250", IDIOMA_PADRAO, locale)).toBe(250);
      expect(lerNumeroDigitado("80", IDIOMA_PADRAO, locale)).toBe(80);
      expect(lerNumeroDigitado("1500", IDIOMA_PADRAO, locale)).toBe(1500);
    }
  });
});

describe("unidadeNaFaixa", () => {
  /**
   * A guarda da unidade que volta do `localStorage` (#243).
   *
   * O campo tem piso e teto desde sempre; a chave guardada não tinha. A
   * medição que abriu a issue: com `geogetips:unidade` em `0.004`, o site
   * abria com 1u valendo meio centavo e o campo escrevendo "0.00" — um número
   * que o próprio campo nunca produziria.
   */
  it("recusa o que está abaixo do piso da moeda", () => {
    expect(unidadeNaFaixa(0.004), "meio centavo não é unidade").toBeNull();
    expect(unidadeNaFaixa(1e-7)).toBeNull();
    expect(unidadeNaFaixa(0)).toBeNull();
    expect(unidadeNaFaixa(-5)).toBeNull();

    // Em iene o piso é 1, e não o centavo: 0,5 arredonda para 1 e passa, mas
    // 0,4 arredonda para 0 e não existe.
    expect(unidadeNaFaixa(0.5, "JPY")).toBe(1);
    expect(unidadeNaFaixa(0.4, "JPY")).toBeNull();
  });

  it("o teto sai das três medições, e não de um número escolhido (#240)", () => {
    // Esta prova refaz a conta do docblock de `DIGITOS_DA_UNIDADE` a partir das
    // constantes de verdade. Existe porque o teto antigo, 1_000_000, era um
    // número redondo sem derivação — e um número assim envelhece calado quando
    // a geometria do cartão ou a lista de moedas muda debaixo dele.

    // 1. A borda de cada família: o último degrau, com a folga já descontada.
    //    Em `em`, para comparar com `larguraDoValorEm`.
    const bordaDe = (
      degraus: readonly { base: number; sm: number }[],
      miolo: { readonly base: number; readonly sm: number }
    ) => {
      const menor = degraus[degraus.length - 1];
      return Math.min(
        (miolo.base * FOLGA_DE_RENDERIZACAO) / menor.base,
        (miolo.sm * FOLGA_DE_RENDERIZACAO) / menor.sm
      );
    };
    const compacto = bordaDe(DEGRAUS_COMPACTO, MIOLO_DO_CARTAO.compacto);
    const largo = bordaDe(DEGRAUS_LARGO, MIOLO_DO_CARTAO.largo);

    // O docblock afirma estes dois números e afirma qual é o menor. A intuição
    // erra aqui: o cartão "compacto" é o que tem MAIS folga.
    expect(compacto).toBeCloseTo(10.9778, 3);
    expect(largo).toBeCloseTo(10.5274, 3);
    expect(largo, "a superfície mais estreita deixou de ser o cartão largo").toBeLessThan(
      compacto
    );
    const borda = Math.min(compacto, largo);

    // 2. A moeda mais larga das que o site oferece, medida e não suposta.
    const escrever = (valor: number, moeda: string) =>
      cadeiaDoNumero({
        value: valor,
        locales: LOCALE,
        format: { style: "currency", currency: moeda },
        prefix: "+",
      });
    const maisLarga = [...MOEDAS].sort(
      (a, b) =>
        larguraDoValorEm(escrever(444_444_444_444, b)) -
        larguraDoValorEm(escrever(444_444_444_444, a))
    )[0];
    expect(maisLarga, "a moeda mais larga mudou; o docblock nomeia a MYR").toBe("MYR");

    // 3. Quantos dígitos inteiros o PRODUTO (agregado × unidade) carrega nela.
    let cabem = 0;
    for (let d = 1; d <= 20; d++) {
      if (larguraDoValorEm(escrever(10 ** d - 1, maisLarga)) <= borda) cabem = d;
      else break;
    }
    expect(cabem, "o orçamento de dígitos do produto mudou").toBe(11);

    // 4. E quanto desse orçamento o agregado leva. Quem multiplica a unidade é
    //    o lucro consolidado — 617,02u em 19/12/2026 —, não o apostado.
    const RESERVA_DO_AGREGADO = 4;
    expect(
      10 ** (cabem - RESERVA_DO_AGREGADO) - 1,
      "o teto deixou de bater com a medição: refaça a conta do docblock"
    ).toBe(UNIDADE_MAXIMA);

    // O teto tem de ser inteiro, ou a troca de moeda apaga a unidade em
    // silêncio: `unidadeNaFaixa` arredonda antes de medir.
    expect(Number.isInteger(UNIDADE_MAXIMA), "teto com casas decimais").toBe(true);
    for (const moeda of MOEDAS) {
      expect(unidadeNaFaixa(UNIDADE_MAXIMA, moeda), `o teto some em ${moeda}`).toBe(
        UNIDADE_MAXIMA
      );
    }
  });

  it("recusa o que está acima do teto", () => {
    expect(unidadeNaFaixa(1e9), "um bilhão vira tira de dígitos no KPI").toBeNull();
    expect(unidadeNaFaixa(UNIDADE_MAXIMA + 0.01)).toBeNull();
    expect(unidadeNaFaixa(UNIDADE_MAXIMA), "o teto é alcançável").toBe(UNIDADE_MAXIMA);
  });

  it("recusa o que não é número", () => {
    // `parseFloat` de chave suja chega aqui como NaN, e `1/0` como Infinity.
    expect(unidadeNaFaixa(Number.NaN)).toBeNull();
    expect(unidadeNaFaixa(Number.POSITIVE_INFINITY)).toBeNull();
    expect(unidadeNaFaixa(Number.NEGATIVE_INFINITY)).toBeNull();
  });

  it("devolve o valor arredondado à casa da moeda, e não um sim ou não", () => {
    // É o ponto da função: o estado não pode guardar um número que a tela ao
    // lado imprime diferente. Em iene, `20.5` guardado vale `21` — o mesmo que
    // o campo guardaria se a pessoa digitasse "20,5".
    expect(unidadeNaFaixa(20.5, "JPY")).toBe(21);
    expect(unidadeNaFaixa(100.006)).toBe(100.01);
    expect(unidadeNaFaixa(0.0004, "BHD"), "dinar tem três casas").toBeNull();
    expect(unidadeNaFaixa(0.0006, "BHD")).toBe(0.001);
  });

  it("o valor comum atravessa sem mexida", () => {
    // Controle positivo: sem isto, uma função que devolvesse `null` sempre
    // passaria em todas as asserções acima.
    for (const bom of [1, 5, 10, 25, 50, 100, 1000, 1500.5]) {
      expect(unidadeNaFaixa(bom), `${bom} é unidade legítima`).toBe(bom);
    }
  });

  it("a faixa é a mesma que o campo digitado aplica", () => {
    // As duas pontas medem contra `pisoDaUnidade` e `UNIDADE_MAXIMA`, e esta
    // asserção prende que continuam concordando nos extremos.
    for (const moeda of [MOEDA_PADRAO, "JPY", "BHD", "USD"]) {
      const piso = pisoDaUnidade(moeda);
      expect(lerNumeroDigitado(String(piso), IDIOMA_PADRAO, "en-US", moeda), moeda).toBe(
        piso
      );
      expect(unidadeNaFaixa(piso, moeda), moeda).toBe(piso);
      expect(
        lerNumeroDigitado(String(UNIDADE_MAXIMA + 1), IDIOMA_PADRAO, "en-US", moeda)
      ).toBeNull();
      expect(unidadeNaFaixa(UNIDADE_MAXIMA + 1, moeda)).toBeNull();
    }
  });
});

describe("tamanhoDoValor compacto", () => {
  it("desce um degrau na base e mantém o tamanho de sempre a partir de sm", () => {
    // O cartão compacto aperta em dois lugares: 131 px de miolo no celular de
    // 375 px e 176,5 px na grade de cinco colunas do Painel, a partir de
    // 1280 px — e é o segundo que manda nos dois primeiros degraus.
    expect(tamanhoDoValor("+R$12,212.95", true)).toBe("text-xl sm:text-3xl");
    expect(tamanhoDoValor("1,099", true)).toBe("text-2xl sm:text-4xl");
    expect(tamanhoDoValor("+R$1,234,567.89", true)).toBe("text-lg sm:text-2xl");
    // Este passa do `text-lg` pela ponta da base: 7,72 em x 16,875 px dá
    // 130,2 px, e o limite do celular com a `FOLGA_DE_RENDERIZACAO` é 123,5.
    expect(tamanhoDoValor("+R$123,456,789.00", true)).toBe("text-base sm:text-xl");
    // E o último degrau, que só a moeda de prefixo longo alcança — código de
    // três letras com espaço duro, ou símbolo composto como `MX$`.
    expect(tamanhoDoValor("+MYR\u00a04,444,444,444.00", true)).toBe(
      "text-xs sm:text-base"
    );
  });

  it("a moeda muda o degrau com o mesmo número de caracteres", () => {
    // O defeito da #232 em uma linha: treze caracteres dos dois lados, 181,3 px
    // contra 166,0 na mesma classe, e o cartão com 176,5 px de miolo.
    const peso = "+MX$44,444.00";
    const real = "+R$461,000.00";
    expect(peso.length).toBe(real.length);
    expect(tamanhoDoValor(peso, true)).not.toBe(tamanhoDoValor(real, true));
  });
});

/**
 * A guarda da convenção (#126).
 *
 * O módulo promete uma coisa: a decisão de separador, milhar e moeda mora em
 * `localeDosNumeros`, e nenhum outro arquivo de `src` escreve separador à
 * mão. A promessa sozinha não basta — o comentário do topo do arquivo dizia
 * exatamente isso desde o começo, e mesmo assim 22 sítios nasceram fora dele.
 *
 * O que estes testes **não** fazem: simular outro locale. Não dá para trocar
 * uma constante do próprio módulo sob teste, e inventar um módulo só para
 * tornar isso possível seria desenhar o código em função do teste. O que eles
 * fazem é impedir a volta do padrão que criou o problema, e cada um diz o que
 * prova.
 */
/**
 * Os arquivos de código sob `src`, varridos do **disco**, com o fonte cru.
 *
 * É a recursão que estava dentro do `it`, com o mesmo filtro: todo `.ts`/`.tsx`
 * cujo nome não traga `.test.`. O caminho vem de `join`, logo com o separador do
 * sistema — primeira razão de esta lista não se cruzar com a de
 * `FONTES_RASTREADAS`, que o git escreve sempre com barra.
 *
 * ## Por que é constante de módulo, e não varredura dentro do `it` (#651)
 *
 * Porque dentro do `it` ela era paga **dentro do relógio da prova**, e o
 * `testTimeout` aqui é o padrão de cinco segundos — o `vitest.config.mts` não o
 * define. Avaliada na carga, acontece fora do relógio de qualquer prova: o tempo
 * de importar não é cobrado por `testTimeout`. É o conserto da #646, e o modelo
 * está em `src/lib/caminhos.test.ts`.
 */
const FONTES_NO_DISCO: ReadonlyMap<string, string> = new Map(
  (function varrer(dir: string, achados: string[] = []): string[] {
    for (const item of readdirSync(dir, { withFileTypes: true })) {
      const caminho = join(dir, item.name);
      if (item.isDirectory()) varrer(caminho, achados);
      else if (/\.tsx?$/.test(item.name) && !item.name.includes(".test.")) {
        achados.push(caminho);
      }
    }
    return achados;
  })("src").map((f) => [f, readFileSync(f, "utf8")])
);

/**
 * Os arquivos de produção **rastreados** em `src`, menos o próprio `format.ts`,
 * com o fonte cru.
 *
 * Duas listas, e não uma, de propósito. A de cima lê o disco e por isso vê o
 * arquivo que ainda não foi rastreado — que é o que a trava do separador precisa
 * de ver, porque ela cobra que ninguém **volte a escrever** o literal, e esperar
 * pelo `git add` deixaria a escrita nova passar calada. Esta sai do índice e
 * desconta `src/lib/format.ts`, que é onde `tamanhoDoValor` mora. Juntá-las
 * trocaria o que cada prova mede, que é o defeito que o docblock de
 * `arquivosDoSite`, em `caminhos.test.ts`, diz ter custado lá.
 *
 * Partilhar um mapa só também não serve: no Windows as chaves de uma não acham
 * as da outra, porque `join` escreve `src\lib\x.ts` e o git escreve
 * `src/lib/x.ts`.
 *
 * Fonte cru, e não passado por `codigoDe`: aquela constante é declarada mais
 * abaixo neste arquivo, e aplicá-la aqui mataria a carga do módulo com
 * `ReferenceError`. Quem a aplica é a prova, antes do regex — e é o que mantém
 * de pé a razão escrita no docblock dela (#522).
 */
const FONTES_RASTREADAS: ReadonlyMap<string, string> = new Map(
  execSync("git ls-files src", { encoding: "utf8" })
    .split("\n")
    .filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f))
    .filter((f) => f !== "src/lib/format.ts")
    .map((f) => [f, readFileSync(f, "utf8")])
);

describe("a convenção de formatação", () => {
  const CLASSIFICACAO = {
    // Escrevem número para o visitante ler.
    formatarReais: "escreve",
    formatarReaisComSinal: "escreve",
    formatarPorcentagem: "escreve",
    formatarTaxa: "escreve",
    formatarDecimal: "escreve",
    formatarInteiro: "escreve",
    formatarOdd: "escreve",
    formatarOddExata: "escreve",
    formatarOddJusta: "escreve",
    formatarUnidades: "escreve",
    formatarUnidadesSemSinal: "escreve",
    formatarUnidadesSimples: "escreve",
    escreverUnidade: "escreve",
    // Lê o que o visitante digitou.
    lerNumeroDigitado: "lê",
    // Carregam a decisão de formato.
    localeDosNumeros: "decide",
    LOCALE_DE_ENTRADA: "decide",
    MOEDA_PADRAO: "decide",
    casasDaMoeda: "decide",
    simboloDa: "decide",
    prefixoDeMoeda: "decide",
    separadoresDe: "decide",
    formatoReaisComSinal: "decide",
    FORMATO_UNIDADE_COM_SINAL: "decide",
    FORMATO_ROI: "decide",
    FORMATO_TAXA: "decide",
    casasDaOdd: "decide",
    // Decide em que degrau o eixo escreve, e devolve número — a letra que
    // acompanha ("k", "M", "B") é texto e mora em `src/texto/painel.ts`.
    degrauDoEixo: "decide",
    // Não encostam em separador.
    corDoValor: "não formata",
    varDoValor: "não formata",
    ehZero: "não formata",
    arredondarPara: "não formata",
    UNIDADE_MAXIMA: "não formata",
    // A fração do miolo que o degrau se permite usar. Sai do módulo para a
    // prova do teto (#240) poder refazer a medição em vez de a copiar.
    FOLGA_DE_RENDERIZACAO: "não formata",
    pisoDaUnidade: "não formata",
    // Mede a unidade guardada contra a faixa e devolve número arredondado à
    // casa da moeda. Arredondar é mexer no valor, não em separador — continua
    // fora de "escreve", que é sobre texto.
    unidadeNaFaixa: "não formata",
    // Número cru, de propósito: quem escreve a frase o passa por
    // `escreverUnidade`. Se um dia virar a string pronta, volta a ser
    // separador datilografado e muda de classe.
    EXEMPLO_DE_MILHAR: "não formata",
    tamanhoDoValor: "não formata",
    // Esta escreve, e é a única que o NumeroAnimado e o ValorGrande leem. Não
    // monta separador à mão: devolve o que o `Intl` produziu, que é o ponto.
    cadeiaDoNumero: "escreve",
    // Mede largura de texto já formatado; não escreve separador nenhum.
    larguraDoValorEm: "não formata",
    // Medidas da fonte e do cartão. Dado de régua, não de escrita.
    LARGURA_DO_GLIFO: "não formata",
    DEGRAUS_COMPACTO: "não formata",
    DEGRAUS_LARGO: "não formata",
    MIOLO_DO_CARTAO: "não formata",
    FURO_DA_ROSCA: "não formata",
    LARGURA_UTIL_DO_FURO_PX: "não formata",
    PISO_DE_LARGURA_PX: "não formata",
    tempoDecorrido: "não formata",
    percentuaisRedondos: "não formata",
  } as const;

  it("todo export do módulo está classificado acima", async () => {
    // Export novo sem classificação deixa isto vermelho ANTES de qualquer
    // asserção de formato. É o que impede a guarda de envelhecer calada
    // enquanto o módulo cresce — quem acrescenta função tem de dizer se ela
    // escreve número, e aí esbarra nas regras.
    const exportados = Object.keys(await import("./format")).sort();
    expect(exportados).toEqual(Object.keys(CLASSIFICACAO).sort());
  });

  it("o separador derivado é o mesmo que o Intl usa", () => {
    // `formatarDecimal` escreve com a constante derivada do locale;
    // `formatarReais` vai pelo Intl direto. Se os dois discordassem, a mesma
    // tela diria "1,50" num cartão e "R$ 1.50" no outro. Vale em qualquer
    // locale, não só no de hoje — é comparação entre os dois caminhos, não
    // contra um literal.
    const doIntl = formatarReais(1.5, IDIOMA_PADRAO).slice(-3, -2);
    const daConstante = formatarDecimal(1.5, IDIOMA_PADRAO, 2).slice(-3, -2);
    expect(daConstante).toBe(doIntl);
  });

  it("nenhum arquivo de src escreve o separador à mão", () => {
    // Varredura de texto, e vale dizer o que ela é: prova que ninguém voltou a
    // escrever `.replace(".", "…")` com literal, não que uma função honre a
    // constante. É modesto, e é exatamente a regressão que aconteceu 22 vezes.
    //
    // Os dois sítios legítimos passam porque não usam literal: o `decimalDe`
    // deste módulo e o `FORMATO_DO_EXCEL.decimal` do csv.ts, que é de
    // propósito um formato à parte.
    const culpados = [...FONTES_NO_DISCO]
      .filter(([, fonte]) => fonte.includes('replace(".", "'))
      .map(([f]) => f);

    expect(culpados).toEqual([]);
  });

  it("formatarTaxa devolve o mesmo que o toFixed(1) que estava espalhado", () => {
    // As dez telas que montavam a taxa à mão foram trocadas por esta função,
    // que passou a usar Intl. A troca só é segura porque `taxaDeAcerto` já
    // devolve uma casa — sem meio caminho, os dois arredondamentos coincidem.
    // Esta é a asserção que prende essa condição: se alguém passar a chamar
    // `formatarTaxa` com valor cru, a diferença aparece aqui.
    for (let g = 0; g <= 60; g++) {
      for (let r = 0; r <= 60; r++) {
        const finalizadas = g + r;
        const taxa =
          finalizadas === 0 ? 0 : Number.parseFloat(((g / finalizadas) * 100).toFixed(1));
        // Compara DÍGITO, não separador: o que esta varredura prende é que
        // `formatarTaxa` arredonda igual ao `toFixed(1)` que estava espalhado
        // pelas dez telas. O separador tem travas próprias acima, e escrevê-lo
        // aqui só faria esta asserção quebrar a cada virada de locale por um
        // motivo que não é o dela.
        expect(formatarTaxa(taxa, IDIOMA_PADRAO).replace(/[.,]/g, ".")).toBe(
          `${taxa.toFixed(1)}%`
        );
      }
    }
  });

  it("o zero das unidades é decidido por valor, não por texto", () => {
    // Antes, `formatarUnidades` comparava o texto contra "0,00": o separador
    // estava no fluxo de controle, e trocá-lo faria o zero voltar a receber
    // sinal. As bordas abaixo são as mesmas de `ehZero`.
    expect(formatarUnidades(0, IDIOMA_PADRAO)).toBe("0.00u");
    expect(formatarUnidades(-0, IDIOMA_PADRAO)).toBe("0.00u");
    expect(formatarUnidades(0.004, IDIOMA_PADRAO)).toBe("0.00u");
    expect(formatarUnidades(-0.004, IDIOMA_PADRAO)).toBe("0.00u");
    expect(formatarUnidades(0.005, IDIOMA_PADRAO)).toBe("+0.01u");
    expect(formatarUnidades(-0.005, IDIOMA_PADRAO)).toBe("-0.01u");
    for (const u of [0, -0, 0.0049, -0.0049, 0.005, -0.005, 1, -1, 1000, -1000]) {
      expect(
        formatarUnidades(u, IDIOMA_PADRAO).startsWith("+") ||
          formatarUnidades(u, IDIOMA_PADRAO).startsWith("-")
      ).toBe(!ehZero(u));
    }
  });

  it("casasDaOdd é regra de domínio, sem separador dentro", () => {
    // O CSV depende disto para decidir as casas da coluna Odd sem reusar a
    // formatação da tela — era por aí que ele viraria de carona no dia em que
    // a página mudasse de separador.
    expect(casasDaOdd(2)).toBe(2);
    expect(casasDaOdd(1.85)).toBe(2);
    expect(casasDaOdd(1.875)).toBe(3);
    expect(casasDaOdd(2.781)).toBe(3);
  });
});

/**
 * Os degraus do eixo do gráfico (#272).
 *
 * A trava de tela (`e2e/eixo-do-grafico.spec.ts`) continua sendo a prova de
 * que o eixo escreve na escala em que decide, porque a escala do leitor só
 * existe no navegador. O que se prende aqui é a régua: sobe de degrau
 * enquanto o número que **seria impresso** não couber.
 */
describe("degrauDoEixo", () => {
  /** Em dinheiro o exato não tem casa; em unidade tem duas. */
  const DINHEIRO = 0;
  const UNIDADE = 2;

  it.each([
    [0, "exato", 0],
    [1, "exato", 1],
    [999, "exato", 999],
    [1_000, "milhar", 1],
    [5_018_800, "milhao", 5.0188],
    [1_000_000_000, "bilhao", 1],
    [2_500_000_000, "bilhao", 2.5],
  ])("%d entra no degrau %s", (valor, degrau, dividido) => {
    const saiu = degrauDoEixo(valor, DINHEIRO);
    expect(saiu.degrau).toBe(degrau);
    expect(saiu.valor).toBeCloseTo(dividido as number, 9);
  });

  it("sobe de degrau quando o arredondamento não caberia no de baixo", () => {
    // O defeito que a revisão do #272 encontrou, e que é o próprio defeito da
    // issue com outro número: 999.950 dividido por mil são 999,95, que
    // impressos com uma casa viram "1000.0" — e o eixo escrevia "R$1000.0k".
    //
    // A régua olha o número arredondado, então ele sobe para o milhão e sai
    // "1.0M". É a lição da #235 levada até o fim: o número que vai impresso é
    // o arredondado, e era essa metade que faltava.
    expect(degrauDoEixo(999_950, DINHEIRO).degrau).toBe("milhao");
    expect(degrauDoEixo(999_999, DINHEIRO).degrau).toBe("milhao");
    expect(degrauDoEixo(999_950_000, DINHEIRO).degrau).toBe("bilhao");
    expect(degrauDoEixo(999_999_999, DINHEIRO).degrau).toBe("bilhao");

    // E um passo abaixo da borda não sobe: 999,949 imprime "999.9", que cabe.
    expect(degrauDoEixo(999_949, DINHEIRO).degrau).toBe("milhar");
    expect(degrauDoEixo(999_949_000, DINHEIRO).degrau).toBe("milhao");
  });

  it("o degrau exato também sobe, e com as casas da tela", () => {
    // A mesma trinca um degrau abaixo, e ela é anterior à #272: sem casa
    // nenhuma, 999,6 imprime "1000" e o eixo escrevia "R$1000" — sem letra,
    // mas com quatro dígitos. Em unidade são duas casas, então a borda é
    // outra: 999,996 imprime "1000.00".
    expect(degrauDoEixo(999.6, DINHEIRO).degrau).toBe("milhar");
    expect(degrauDoEixo(999.4, DINHEIRO).degrau).toBe("exato");
    expect(degrauDoEixo(999.996, UNIDADE).degrau).toBe("milhar");
    expect(degrauDoEixo(999.994, UNIDADE).degrau).toBe("exato");
  });

  it("as casas vêm junto, para quem imprime não usar outra régua", () => {
    // Escolher as casas de fora seria arredondar com uma régua diferente da
    // que decidiu o degrau — que é exatamente como o defeito acima nasce.
    expect(degrauDoEixo(316, DINHEIRO).casas).toBe(0);
    expect(degrauDoEixo(5.02, UNIDADE).casas).toBe(2);
    expect(degrauDoEixo(1_300, DINHEIRO).casas).toBe(1);
    expect(degrauDoEixo(5_018_800, UNIDADE).casas).toBe(1);
  });

  it("o número devolvido é o que vai impresso, e não o de entrada", () => {
    const { degrau, valor, casas } = degrauDoEixo(5_018_800, DINHEIRO);
    expect(degrau).toBe("milhao");
    expect(formatarDecimal(valor, IDIOMA_PADRAO, casas)).toBe("5.0");
    // O defeito que a #272 abriu, do outro lado: seis dígitos antes da letra.
    expect(formatarDecimal(5_018_800 / 1_000, IDIOMA_PADRAO, 1)).toBe("5018.8");
  });

  it("nenhum degrau escreve número que não cabe, até o teto da escada", () => {
    // De 1 a dez bilhões, o que vai impresso está sempre abaixo de mil. É a
    // asserção que o e2e faz na tela, aqui sobre a faixa inteira em vez de
    // sobre os dois valores que o mock alcança.
    //
    // A faixa para em dez bilhões porque a escada tem teto: no bilhão o laço
    // não sobe mais, e medido, `1e12` sai "1000.0" com a letra do bilhão. Não
    // há degrau acima, e não é alcançável — o topo é o `yMax` da planilha
    // vezes 1u, e 1u tem teto de 9 999 999: `1e12` pediria cem mil unidades.
    for (const casasDoExato of [DINHEIRO, UNIDADE]) {
      for (let v = 1; v < 1e10; v = Math.ceil(v * 1.07)) {
        for (const valor of [v, -v, v - 0.05, v + 0.04]) {
          const { valor: saiu, casas } = degrauDoEixo(valor, casasDoExato);
          const impresso = Math.abs(Number(formatarDecimal(saiu, IDIOMA_PADRAO, casas)));
          expect(impresso, `${valor} saiu como ${impresso}`).toBeLessThan(1000);
        }
      }
    }
  });

  it("o sinal atravessa, e a comparação olha o módulo", () => {
    // Não é tela: o topo do eixo nunca é negativo, porque sai de um
    // `Math.max(VALOR_UNIDADE, ...)`. Prende-se aqui porque a função é de
    // `lib/` e não sabe quem a chama.
    expect(degrauDoEixo(-1_200_000, DINHEIRO)).toEqual({
      degrau: "milhao",
      valor: -1.2,
      casas: 1,
    });
    expect(degrauDoEixo(-2_500, DINHEIRO).degrau).toBe("milhar");
    expect(degrauDoEixo(-999, DINHEIRO).degrau).toBe("exato");
    expect(degrauDoEixo(-999_950, DINHEIRO).degrau).toBe("milhao");
  });
});

describe("cadeiaDoNumero", () => {
  /**
   * As duas cadeias que a #517 encontrou divergindo, lado a lado.
   *
   * Este teste não prova que os cartões estão certos — nenhum teste de unidade
   * alcança o chamador. Prova a premissa do conserto: que a cadeia montada à
   * mão e a desenhada **são mesmo diferentes**, e por onde. Sem isto, a
   * explicação do `ValorGrande` seria afirmação sem medida.
   */
  it("difere das cadeias que os cartões montavam à mão", () => {
    // Contagem: `String(n)` não põe o separador de milhar que o Intl põe.
    expect(String(1663)).toBe("1663");
    expect(cadeiaDoNumero({ value: 1663, locales: LOCALE })).toBe("1,663");

    // ROI positivo: o "+" só aparece depois do Intl, com o FORMATO_ROI.
    expect(`${(1.67).toFixed(2)}%`).toBe("1.67%");
    expect(
      cadeiaDoNumero({ value: 1.67, format: FORMATO_ROI, suffix: "%", locales: LOCALE })
    ).toBe("+1.67%");

    // O negativo nunca teve o defeito: o toFixed já traz o sinal.
    expect(`${(-1.67).toFixed(2)}%`).toBe("-1.67%");
    expect(
      cadeiaDoNumero({ value: -1.67, format: FORMATO_ROI, suffix: "%", locales: LOCALE })
    ).toBe("-1.67%");
  });

  it("é o mesmo que o NumeroAnimado escreve no sr-only", () => {
    // O componente chama esta função com estas props e nada mais; se um padrão
    // aqui divergir do de lá, as duas cadeias voltam a existir.
    const fonte = readFileSync("src/components/NumeroAnimado.tsx", "utf8");
    expect(fonte).toContain("cadeiaDoNumero({ value, locales, format, prefix, suffix })");
    expect(fonte).toContain('prefix = ""');
    expect(fonte).toContain('suffix = ""');
  });

  /**
   * O `locales` deixou de ser propriedade com valor por omissão (#468).
   *
   * Antes o componente aceitava `locales` de fora e caía num padrão fixo; como
   * ninguém o passava, o padrão é que mandava — e virar o idioma da tela não
   * mexia no número. Agora ele sai do idioma, dentro do componente.
   *
   * A trava cobra o nome que **recebe** o idioma, e não só a palavra
   * `localeDosNumeros`: a linha de importação sozinha satisfaria a palavra, e
   * trocar a chamada por um locale datilografado passaria calado.
   */
  it("os dois tiram o locale do idioma da tela, não de uma prop", () => {
    // Os DOIS arquivos, e não só o que mudou primeiro: o `ValorGrande` repassa
    // `{...numero}` ao `NumeroAnimado`, então uma prop `locales` que sobrasse
    // ali seria aceite pelo tipo, engolida pelo `locales` calculado — que vem
    // depois do spread — e repassada a um componente que já não a declara.
    // Três silêncios em fila, e a primeira versão desta trava via só um deles.
    for (const arquivo of [
      "src/components/NumeroAnimado.tsx",
      "src/components/ValorGrande.tsx",
    ]) {
      const fonte = readFileSync(arquivo, "utf8");
      expect(fonte, `${arquivo} deixou de tirar o locale do idioma`).toContain(
        "localeDosNumeros(useIdioma())"
      );
      expect(fonte, `${arquivo} voltou a aceitar locale por propriedade`).not.toContain(
        "locales?:"
      );
    }
  });

  it("escreve no locale que lhe dão", () => {
    expect(cadeiaDoNumero({ value: 1234.5, locales: LOCALE })).toBe(
      new Intl.NumberFormat(LOCALE).format(1234.5)
    );
  });

  it("prefixo e sufixo entram colados, nas pontas", () => {
    expect(cadeiaDoNumero({ value: 7, prefix: "~", suffix: "%", locales: LOCALE })).toBe(
      "~7%"
    );
  });
});

describe("quem pode medir o degrau", () => {
  /**
   * Só o `ValorGrande` chama `tamanhoDoValor`.
   *
   * É a trava que a prova de tela não dá. Aquela confere que a classe no ar
   * corresponde ao texto no ar — e nas ordens de grandeza que o site alcança as
   * duas cadeias da #517 caem no mesmo degrau, então ela passaria com o defeito
   * de volta. O que torna o defeito impossível é estrutural: a página não monta
   * cadeia nenhuma porque não chama a função.
   *
   * Esta trava guarda exatamente isso, e é por isso que ela existe além da de
   * tela em vez de no lugar dela.
   *
   * ## Mede código, e não prosa (#522)
   *
   * A regra é "a página não **chama** a função". Enquanto a varredura lia o
   * arquivo inteiro, um comentário que explicasse *por que* um certo número fica
   * fora da escada bastava para a acender — foi o que aconteceu quando o centro
   * da rosca ganhou a justificação dele. Nomear uma função não é chamá-la, e
   * uma trava que não distingue as duas coisas cobra silêncio em vez de cobrar
   * comportamento.
   */
  it("é só o ValorGrande, e mais ninguém", () => {
    // Fora os de teste: `tailwind.test.ts` cita o nome num comentário, e teste
    // que chama a função direto é legítimo — a regra é sobre componente e
    // página, que é onde a cadeia errada vira pixel errado.
    expect(FONTES_RASTREADAS.size).toBeGreaterThan(30);

    const chamam = [...FONTES_RASTREADAS]
      .filter(([, fonte]) => /\btamanhoDoValor\b/.test(codigoDe(fonte)))
      .map(([f]) => f);
    expect(chamam).toEqual(["src/components/ValorGrande.tsx"]);
  });

  it("e o ValorGrande mede a cadeia que ele mesmo desenha", () => {
    // A linha inteira, e não só os dois nomes: `tamanhoDoValor(outraCoisa)` ao
    // lado de um `cadeiaDoNumero` qualquer passaria por uma busca mais frouxa.
    const fonte = readFileSync("src/components/ValorGrande.tsx", "utf8");
    expect(fonte).toContain(
      "tamanhoDoValor(cadeiaDoNumero({ ...numero, locales }), compacto)"
    );
    expect(fonte).toContain("<NumeroAnimado {...numero} />");
  });
});

/**
 * O código de um arquivo, sem os comentários.
 *
 * Mesmo recorte de `useEstadoNaUrl.test.ts` e `SeletorIdioma.test.ts`: trava que
 * cobra "este arquivo não faz X" tem de ler o que o arquivo **faz**, e docblock
 * que explica o X é justamente o que se quer que exista.
 */
const codigoDe = (texto: string) =>
  texto.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

describe("o furo da rosca", () => {
  const FONTE = FURO_DA_ROSCA.tamanhoDaFontePx;
  const emPx = (texto: string) => larguraDoValorEm(texto) * FONTE;
  // O canto da cadeia é o ponto que mais se afasta do centro: meia largura para
  // o lado, e a tinta para cima. É ele que tem de caber no raio, e não a largura
  // contra o diâmetro — medir contra o diâmetro daria teto a mais, porque o
  // número não está na linha mais larga do furo.
  const cantoDe = (texto: string) =>
    Math.hypot(emPx(texto) / 2, FURO_DA_ROSCA.tintaAcimaDoCentroPx);

  it("seis dígitos cabem e sete não — o teto é 999 999 apostas", () => {
    // As duas pontas do teto, e não só uma. Só "cabe" deixaria passar uma rosca
    // encolhida; só "não cabe" deixaria passar uma fonte diminuída. Com as duas,
    // mexer na geometria ou no tamanho da fonte acende um dos lados.
    expect(
      cantoDe("999,999"),
      "999 999 apostas deixaram de caber no furo: re-meça `FURO_DA_ROSCA` ou baixe a classe"
    ).toBeLessThanOrEqual(FURO_DA_ROSCA.raioInternoPx);

    expect(
      cantoDe("1,234,567"),
      "sete dígitos passaram a caber: o teto escrito em `stats/page.tsx` ficou desatualizado"
    ).toBeGreaterThan(FURO_DA_ROSCA.raioInternoPx);
  });

  it("a contagem de hoje cabe com folga, e a folga está escrita", () => {
    // 10 249 era a contagem no site no ar em 17/12/2026. Não é cerca contra o
    // mundo mudar — a contagem cresce, e deve —, é o registro de onde estávamos
    // quando a medição foi feita, com a folga que tínhamos.
    const folga = FURO_DA_ROSCA.raioInternoPx - cantoDe("10,249");
    expect(folga).toBeGreaterThan(10);
    expect(folga).toBeLessThan(11);
  });

  it("a largura útil é a corda, e não o diâmetro", () => {
    // Controlo contra o erro que eu quase cometi: usar o diâmetro do furo
    // (105 px) em vez da corda à altura da tinta daria 8 px a mais de espaço, e
    // o teto subiria para sete dígitos.
    expect(LARGURA_UTIL_DO_FURO_PX).toBeLessThan(2 * FURO_DA_ROSCA.raioInternoPx);
    expect(+LARGURA_UTIL_DO_FURO_PX.toFixed(2)).toBe(96.97);
  });

  it("a classe no centro da rosca continua fixa e sem par `sm:`", () => {
    const TELA = "src/app/[locale]/stats/page.tsx";
    const fonte = readFileSync(TELA, "utf8");
    // Se alguém puser este número na escada de `tamanhoDoValor`, a conta acima
    // deixa de descrever o que a tela faz — e a conta continuaria verde sozinha.
    expect(fonte, `\`${TELA}\` deixou de usar a classe medida no furo`).toContain(
      "font-serif text-3xl text-[var(--text)] tracking-tight leading-none"
    );

    // A geometria de que a medição depende. Mexer em qualquer uma destas muda o
    // furo, e aí `FURO_DA_ROSCA` tem de ser medido outra vez.
    for (const peca of [
      'viewBox="0 0 120 120"',
      "w-40 h-40 relative shrink-0",
      "const RAIO = 48",
      'strokeWidth="12"',
    ]) {
      expect(
        fonte,
        `a geometria da rosca mudou em \`${peca}\`: re-meça o furo (#522)`
      ).toContain(peca);
    }
  });
});

describe("o piso de largura", () => {
  const SPEC = "e2e/largura-do-valor.spec.ts";
  // Junta os espaços em volta da pontuação antes de medir: a asserção passa a
  // valer para a forma que o Biome produzir, e não para a de hoje.
  const APERTADO = readFileSync(SPEC, "utf8").replace(/\s*([(){}:,])\s*/g, "$1");

  it("a prova de tela mede no piso, e não numa largura datilografada", () => {
    // A promessa tem um dono só, `PISO_DE_LARGURA_PX`. Se alguém voltar a
    // escrever o número à mão na prova, o dia em que o piso mudar deixa a prosa
    // a prometer uma largura e a prova a medir outra — e as duas verdes.
    expect(
      APERTADO,
      `\`${SPEC}\` voltou a datilografar a largura do piso em vez de importar a constante`
    ).not.toMatch(new RegExp(`(?:width|largura):${PISO_DE_LARGURA_PX}\\b`));

    // Cada ponta separada, e não "alguma delas". Auditei a versão frouxa: com uma
    // asserção só, trocar o `setViewportSize` para outra largura passava verde,
    // porque as linhas do `MIOLO_ASSUMIDO` ainda usavam a constante. A prova
    // continuava a chamar-se "mede no piso" e já não media.
    expect(
      (APERTADO.match(/largura:PISO_DE_LARGURA_PX\b/g) ?? []).length,
      `\`${SPEC}\` deixou de assumir o miolo no piso nas duas famílias`
    ).toBe(2);

    expect(
      APERTADO,
      `\`${SPEC}\` deixou de pôr o viewport no piso antes de conferir que o número cabe`
    ).toMatch(/width:PISO_DE_LARGURA_PX\b/);
  });

  it("é o degrau de breakpoint de que o Tailwind parte, e não um número solto", () => {
    // 375 é a largura do iPhone de referência, e o ponto onde a grade do cartão
    // passa a duas colunas no Painel. Abaixo dele não há degrau nenhum na base —
    // e é por isso que a promessa começa aqui, e não em 320.
    expect(PISO_DE_LARGURA_PX).toBeGreaterThan(320);
    expect(PISO_DE_LARGURA_PX).toBeLessThan(640);
  });
});
