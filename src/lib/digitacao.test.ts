import { IDIOMA_PADRAO } from "@/lib/caminhos";
import { describe, expect, it } from "vitest";
import {
  DIGITACAO,
  digitandoDecimal,
  digitandoValor,
  oddAoSair,
  porcentagemAoSair,
  reaisAoSair,
  unidadesAoSair,
} from "./digitacao";
import { lerNumeroDigitado } from "./format";

/**
 * Os campos da calculadora enquanto se digita (#82). Espaço não separável do
 * Intl não aparece aqui: nenhum destes formatos leva "R$".
 */

describe("digitandoDecimal", () => {
  const odd = (t: string, locale?: string) => digitandoDecimal(t, 3, 4, locale);

  it("os dois sinais entram e sai o decimal do locale", () => {
    // Quem digita vem de teclado brasileiro ou de linha de casa estrangeira, e
    // o campo não sabe qual. Os dois chegam ao mesmo lugar.
    expect(odd("1.85", "en-US")).toBe("1.85");
    expect(odd("1,85", "en-US")).toBe("1.85");
    expect(odd("1.85", "pt-BR")).toBe("1,85");
    expect(odd("1,85", "pt-BR")).toBe("1,85");
    expect(odd("1.850", "en-US")).toBe("1.850");
    expect(odd("2", "en-US")).toBe("2");
    expect(odd("2.", "en-US")).toBe("2.");
  });

  it("não deixa entrar letra, sinal nem segundo decimal", () => {
    expect(odd("abc", "en-US")).toBe("");
    expect(odd("1.8a5", "en-US")).toBe("1.85");
    expect(odd("-2.10", "en-US")).toBe("2.10");
    expect(odd("1.8.5", "en-US")).toBe("1.85");
    expect(odd("1,8,5", "en-US")).toBe("1.85");
  });

  it("para na terceira casa e no quarto dígito antes do decimal", () => {
    expect(odd("1.8756", "en-US")).toBe("1.875");
    expect(odd("123456", "en-US")).toBe("1234");
  });

  it("tira zero à esquerda e completa o decimal do começo", () => {
    expect(odd("01.85", "en-US")).toBe("1.85");
    expect(odd("0.5", "en-US")).toBe("0.5");
    expect(odd(".5", "en-US")).toBe("0.5");
    expect(odd(",5", "pt-BR")).toBe("0,5");
    expect(odd("0", "en-US")).toBe("0");
  });

  it("vale para porcentagem com duas casas", () => {
    expect(digitandoDecimal("4.567", 2, 2, "en-US")).toBe("4.56");
    expect(digitandoDecimal("123", 2, 2, "en-US")).toBe("12");
  });

  /**
   * A trava das duas pontas do mesmo campo (#224).
   *
   * Esta é a asserção que teria ficado vermelha quando `LOCALE_DOS_NUMEROS`
   * virou `en-US` com a vírgula ainda datilografada em `digitandoDecimal`: o
   * campo montava "1,85" a cada tecla e `oddAoSair` devolvia "1.85" ao clicar
   * fora, a mesma odd com dois sinais, trocando debaixo do cursor.
   *
   * Nenhum dos outros testes podia pegar isso, porque cada um olha uma ponta.
   * E não há locale escrito aqui de propósito: é o **padrão** que as duas
   * pontas têm de compartilhar, e é dele que a asserção fala.
   */
  it("o sinal de teclar e o de sair do campo são o mesmo", () => {
    for (const digitado of ["1.85", "1,85", "1.875", "2.10"]) {
      expect(odd(digitado)).toBe(oddAoSair(digitado, IDIOMA_PADRAO));
    }
    for (const digitado of ["4.5", "4,5"]) {
      expect(digitandoDecimal(digitado, 2, 2)).toBe(porcentagemAoSair(digitado));
    }
  });
});

describe("digitandoValor", () => {
  it("em pt-BR deixa os pontos para quem lê decidir se são milhar", () => {
    expect(digitandoValor("1.000", "pt-BR")).toBe("1.000");
    expect(digitandoValor("1.000,5", "pt-BR")).toBe("1.000,5");
  });

  it("em pt-BR para na segunda casa depois da vírgula e tira o resto", () => {
    expect(digitandoValor("R$ 1.000,509", "pt-BR")).toBe("1.000,50");
    expect(digitandoValor("100,5,0", "pt-BR")).toBe("100,50");
    expect(digitandoValor("abc", "pt-BR")).toBe("");
  });

  it("com zero casa o decimal não entra, e não sobra pendurado", () => {
    // O cuidado está no "não sobra": cortar só a fração deixaria "2000." no
    // campo, com um separador apontando para nada.
    expect(digitandoValor("2000.50", "en-US", 0)).toBe("2000");
    expect(digitandoValor("2000.", "en-US", 0)).toBe("2000");
    expect(digitandoValor("2,000", "en-US", 0)).toBe("2,000");
    expect(digitandoValor(".5", "en-US", 0)).toBe("");
    // Três casas entram inteiras quando a moeda as tem.
    expect(digitandoValor("0.1234", "en-US", 3)).toBe("0.123");
  });

  /**
   * O corte tem de ser no decimal **do locale** (#222).
   *
   * Esta função roda a cada tecla, antes do leitor, e o leitor só vê o que
   * sobra dela. Enquanto o decimal estava escrito à mão aqui, "10,000.00" em
   * `en-US` parava em "10,00" — o corte caía na vírgula, que lá é milhar — e
   * virava 10 na leitura. Mil vezes menor, em silêncio, e a banca alimenta o
   * cálculo de Kelly.
   *
   * São as quatro linhas da tabela do sintoma da #222, pela porta da digitação.
   */
  it.each([
    ["1,000", "1,000"],
    ["10,000.00", "10,000.00"],
    ["1,500.50", "1,500.50"],
    ["12,345.678", "12,345.67"],
    ["$ 1,000.5", "1,000.5"],
    ["100.5.0", "100.50"],
    ["abc", ""],
  ])("em en-US deixa %s como %s", (digitado, esperado) => {
    expect(digitandoValor(digitado, "en-US")).toBe(esperado);
  });

  it("em en-US o que sai daqui chega inteiro ao leitor", () => {
    // A corrente completa, que é o que a #222 promete: campo -> leitor.
    for (const [digitado, valor] of [
      ["1,000", 1000],
      ["10,000.00", 10000],
      ["1,500.50", 1500.5],
      ["2,500", 2500],
    ] as const) {
      expect(
        lerNumeroDigitado(digitandoValor(digitado, "en-US"), IDIOMA_PADRAO, "en-US")
      ).toBe(valor);
    }
  });
});

describe("ao sair do campo", () => {
  /**
   * Estas quatro saem no `LOCALE_DE_ENTRADA`, que a #224 virou para `en-US`:
   * é a camada de formatação que as escreve, e não texto montado à mão aqui.
   *
   * A entrada continua aceitando os dois sinais — `lerOdd` e `lerPorcentagem`
   * leem vírgula e ponto, e `lerNumeroDigitado` deriva as regras do locale.
   * Por isso há linha com vírgula digitada em cada uma: o que muda com a
   * constante é o que o campo **devolve**, não o que ele aceita.
   */
  it("odd com duas casas, ou três quando a terceira existe", () => {
    expect(oddAoSair("2", IDIOMA_PADRAO)).toBe("2.00");
    expect(oddAoSair("2.1", IDIOMA_PADRAO)).toBe("2.10");
    expect(oddAoSair("2,1", IDIOMA_PADRAO)).toBe("2.10");
    expect(oddAoSair("1.850", IDIOMA_PADRAO)).toBe("1.85");
    expect(oddAoSair("1.875", IDIOMA_PADRAO)).toBe("1.875");
  });

  it("odd inválida fica como foi digitada, para o erro apontar o que está lá", () => {
    expect(oddAoSair("1", IDIOMA_PADRAO)).toBe("1");
    expect(oddAoSair("0.5", IDIOMA_PADRAO)).toBe("0.5");
    expect(oddAoSair("", IDIOMA_PADRAO)).toBe("");
  });

  it("porcentagem sem zero sobrando", () => {
    expect(porcentagemAoSair("4.50")).toBe("4.5");
    expect(porcentagemAoSair("4,50")).toBe("4.5");
    expect(porcentagemAoSair("4")).toBe("4");
    expect(porcentagemAoSair("0")).toBe("0");
  });

  it("reais com milhar e centavos", () => {
    expect(reaisAoSair("1000", IDIOMA_PADRAO)).toBe("1,000.00");
    expect(reaisAoSair("1,000", IDIOMA_PADRAO)).toBe("1,000.00");
    expect(reaisAoSair("99.9", IDIOMA_PADRAO)).toBe("99.90");
    expect(reaisAoSair("", IDIOMA_PADRAO)).toBe("");
  });

  it("em moeda sem subunidade, o campo sai inteiro", () => {
    // Em iene não existe meio iene: o campo que mostrava "2,000.50" ao lado de
    // um resultado "¥2,001" contradizia o próprio resultado.
    expect(reaisAoSair("2000", IDIOMA_PADRAO, 0)).toBe("2,000");
    expect(reaisAoSair("2000.5", IDIOMA_PADRAO, 0)).toBe("2,001");
    expect(reaisAoSair("99.4", IDIOMA_PADRAO, 0)).toBe("99");
    // E o padrão continua o centavo, que é o do real.
    expect(reaisAoSair("2000", IDIOMA_PADRAO)).toBe(
      reaisAoSair("2000", IDIOMA_PADRAO, 2)
    );
  });

  it("unidades com milhar e sem zero sobrando", () => {
    expect(unidadesAoSair("100", IDIOMA_PADRAO)).toBe("100");
    expect(unidadesAoSair("1000", IDIOMA_PADRAO)).toBe("1,000");
    expect(unidadesAoSair("50.50", IDIOMA_PADRAO)).toBe("50.5");
    expect(unidadesAoSair("x", IDIOMA_PADRAO)).toBe("x");
  });
});

describe("DIGITACAO", () => {
  it("liga cada tipo de campo às suas duas funções", () => {
    expect(DIGITACAO.odd.digitando("1.8756", 2)).toBe("1.875");
    expect(DIGITACAO.porcentagem.digitando("4.567", 2)).toBe("4.56");
    expect(DIGITACAO.reais.aoSair("1000", IDIOMA_PADRAO, 2)).toBe("1,000.00");
    expect(DIGITACAO.unidades.aoSair("1000", IDIOMA_PADRAO, 2)).toBe("1,000");
  });

  /**
   * As casas são da moeda, e só o campo de dinheiro as escuta.
   *
   * Odd tem três casas por natureza e porcentagem duas; unidade tem duas
   * porque unidade **não é moeda** — o "u" não muda com a moeda escolhida. Sem
   * esta trava, passar as casas a todos os campos de uma vez (que é o que
   * `useDigitacao` faz) poderia encurtar a odd de quem lê em iene.
   */
  it("zero casa encurta só o campo de dinheiro", () => {
    expect(DIGITACAO.reais.digitando("2000.50", 0)).toBe("2000");
    expect(DIGITACAO.reais.aoSair("2000.50", IDIOMA_PADRAO, 0)).toBe("2,001");

    expect(DIGITACAO.odd.digitando("1.8756", 0)).toBe("1.875");
    expect(DIGITACAO.porcentagem.digitando("4.567", 0)).toBe("4.56");
    expect(DIGITACAO.unidades.digitando("100.55", 0)).toBe("100.55");
    expect(DIGITACAO.unidades.aoSair("100.55", IDIOMA_PADRAO, 0)).toBe("100.55");
  });

  /**
   * As duas portas de `digitandoValor` **sem locale na mão** (#224).
   *
   * As tabelas acima nomeiam o locale em toda chamada, o que é certo para
   * provar a regra dos dois separadores — e deixa o padrão sem ninguém
   * olhando. É justamente o padrão que o campo usa: a banca da calculadora
   * chama `DIGITACAO.reais.digitando` sem nomear locale, só com as casas da
   * moeda. Se `LOCALE_DE_ENTRADA` voltasse a `pt-BR` sozinha, as tabelas
   * seguiriam verdes e o campo pararia em "10,00" de novo — o sintoma da #222.
   *
   * (`SeletorUnidade` não passa por aqui: ele guarda o texto cru e chama
   * `lerNumeroDigitado` direto. Esta nota dizia que passava, e não passava.)
   */
  it("digitando no padrão, as duas portas cortam pelo decimal de en-US", () => {
    for (const campo of [DIGITACAO.reais, DIGITACAO.unidades]) {
      expect(campo.digitando("10,000.00", 2)).toBe("10,000.00");
      expect(campo.digitando("12,345.678", 2)).toBe("12,345.67");
      expect(campo.digitando("1,000", 2)).toBe("1,000");
    }
    // E o que sai daqui chega inteiro ao leitor, que é o que a #222 promete.
    expect(
      lerNumeroDigitado(DIGITACAO.reais.digitando("10,000.00", 2), IDIOMA_PADRAO)
    ).toBe(10000);
  });
});
