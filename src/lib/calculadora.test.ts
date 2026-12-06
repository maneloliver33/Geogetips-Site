import { describe, expect, it } from "vitest";
import { pisoDaUnidade } from "./format";
import {
  calcularMultipla,
  calcularOddJusta,
  calcularPorHold,
  calcularSurebet,
  ehFracaoDeKelly,
  FRACAO_DE_KELLY_PADRAO,
  FRACOES_DE_KELLY,
  kelly,
  lerOdd,
  lerPorcentagem,
  margem,
  passosDaSurebet,
  probabilidadesJustas,
  stakeDeKelly,
  valorEsperado,
} from "./calculadora";

describe("ehFracaoDeKelly", () => {
  // É a guarda que protege o mapa de rótulos de `texto/calculadora.ts` e, de
  // carona, o que o navegador devolve do `localStorage`: fração desconhecida
  // faz a tela abrir no padrão, em vez de escrever "Kelly " sem fração (#151).
  it("aceita as quatro frações da tela, inclusive o padrão", () => {
    for (const f of FRACOES_DE_KELLY) expect(ehFracaoDeKelly(f)).toBe(true);
    expect(ehFracaoDeKelly(FRACAO_DE_KELLY_PADRAO)).toBe(true);
  });

  it("recusa o resto, incluindo a fração em texto", () => {
    expect(ehFracaoDeKelly(0.3)).toBe(false);
    expect(ehFracaoDeKelly(0)).toBe(false);
    expect(ehFracaoDeKelly("0.25")).toBe(false);
    expect(ehFracaoDeKelly(null)).toBe(false);
    expect(ehFracaoDeKelly(undefined)).toBe(false);
  });
});

describe("lerOdd", () => {
  it("aceita vírgula e ponto como decimal", () => {
    expect(lerOdd("1,85")).toBe(1.85);
    expect(lerOdd("1.85")).toBe(1.85);
    expect(lerOdd(" 2,5 ")).toBe(2.5);
    expect(lerOdd("12")).toBe(12);
  });

  // Em lerNumeroDigitado "1.850" é milhar. Em odd, é o jeito como a casa escreve 1,85.
  it("lê odd com três casas como decimal, e não como milhar", () => {
    expect(lerOdd("1.850")).toBe(1.85);
    expect(lerOdd("1,850")).toBe(1.85);
  });

  it("recusa o que não é odd", () => {
    expect(lerOdd("")).toBeNull();
    expect(lerOdd("abc")).toBeNull();
    expect(lerOdd("1.2.3")).toBeNull();
    expect(lerOdd("1")).toBeNull();
    expect(lerOdd("0,5")).toBeNull();
    expect(lerOdd("-2")).toBeNull();
    expect(lerOdd("1001")).toBeNull();
  });
});

describe("lerPorcentagem", () => {
  it("lê com ou sem o símbolo", () => {
    expect(lerPorcentagem("4,5")).toBe(4.5);
    expect(lerPorcentagem("4.5%")).toBe(4.5);
  });

  it("recusa zero, cem e texto", () => {
    expect(lerPorcentagem("0")).toBeNull();
    expect(lerPorcentagem("100")).toBeNull();
    expect(lerPorcentagem("x")).toBeNull();
  });
});

describe("margem e probabilidades", () => {
  it("1,90 contra 1,90 tem margem de 5,26%", () => {
    expect(margem([1.9, 1.9])).toBeCloseTo(0.05263, 5);
  });

  it("as probabilidades justas somam 1", () => {
    const p = probabilidadesJustas([2, 3.4, 3.6]);
    expect(p.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
  });

  it("valor esperado é odd vezes probabilidade, menos 1", () => {
    expect(valorEsperado(2.1, 0.5)).toBeCloseTo(0.05, 10);
    expect(valorEsperado(1.9, 0.5)).toBeCloseTo(-0.05, 10);
  });
});

describe("calcularOddJusta", () => {
  it("mercado de dois resultados", () => {
    const r = calcularOddJusta(1.9, [1.9], 2.1);
    expect(r.oddJusta).toBeCloseTo(2, 10);
    expect(r.probabilidadeJusta).toBeCloseTo(0.5, 10);
    expect(r.payout).toBeCloseTo(0.95, 10);
    expect(r.valorEsperado).toBeCloseTo(0.05, 10);
  });

  it("mercado de três resultados, o exemplo da tela", () => {
    const r = calcularOddJusta(2, [3.4, 3.6], 2.5);
    expect(r.margem).toBeCloseTo(0.0719, 4);
    expect(r.oddJusta).toBeCloseTo(2.1438, 4);
    expect(r.valorEsperado).toBeCloseTo(0.1662, 4);
  });

  it("odd encontrada abaixo da justa dá valor negativo", () => {
    expect(calcularOddJusta(1.9, [1.9], 1.95).valorEsperado).toBeLessThan(0);
  });
});

describe("calcularPorHold", () => {
  it("o exemplo da tela: 1,90 com 4% de margem", () => {
    const r = calcularPorHold(1.9, 4, 2.1);
    expect(r.oddJusta).toBeCloseTo(1.976, 10);
    expect(r.valorEsperado).toBeCloseTo(2.1 / 1.976 - 1, 10);
  });

  // A margem que o modo "Odd justa" mostra, digitada aqui, tem de dar a mesma
  // odd justa. Senão os dois modos se contradizem na mesma tela.
  it("bate com o modo Odd justa quando recebe a margem que ele calculou", () => {
    const justa = calcularOddJusta(1.9, [1.9], 2.1);
    const hold = calcularPorHold(1.9, justa.margem * 100, 2.1);
    expect(hold.oddJusta).toBeCloseTo(justa.oddJusta, 10);
  });
});

describe("calcularSurebet", () => {
  it("divide para o retorno ser igual e mostra o lucro garantido", () => {
    const r = calcularSurebet(100, [2.1, 2.1]);
    expect(r.apostas.map((a) => a.valor)).toEqual([50, 50]);
    expect(r.retornoGarantido).toBe(105);
    expect(r.lucro).toBe(5);
    expect(r.roi).toBeCloseTo(0.05, 10);
    expect(r.ehSurebet).toBe(true);
  });

  it("avisa quando não há surebet", () => {
    const r = calcularSurebet(100, [1.9, 1.9]);
    expect(r.lucro).toBe(-5);
    expect(r.ehSurebet).toBe(false);
  });

  it("três resultados, com odds diferentes, dão retornos iguais ao centavo", () => {
    const r = calcularSurebet(1000, [3.2, 3.5, 3.4]);
    const retornos = r.apostas.map((a) => a.retorno);
    expect(Math.max(...retornos) - Math.min(...retornos)).toBeLessThanOrEqual(0.05);
    expect(r.apostas.reduce((acc, a) => acc + a.valor, 0)).toBeCloseTo(1000, 1);
    expect(r.ehSurebet).toBe(true);
  });

  it("arredonda as apostas ao passo pedido, e o lucro garantido encolhe", () => {
    // Ao centavo: 49,27 e 50,73, com R$ 2,47 garantidos.
    expect(calcularSurebet(100, [2.08, 2.02]).lucro).toBe(2.47);

    const r = calcularSurebet(100, [2.08, 2.02], 5);
    expect(r.apostas.map((a) => a.valor)).toEqual([50, 50]);
    expect(r.investido).toBe(100);
    // Sai o primeiro: 104. Sai o segundo: 101. Garantido é o menor.
    expect(r.lucro).toBe(1);
    expect(r.lucroMaximo).toBe(4);
    expect(r.ehSurebet).toBe(true);
  });

  it("o investido é a soma das apostas arredondadas, não o digitado", () => {
    const r = calcularSurebet(100, [3.2, 3.5, 3.4], 5);
    expect(r.investido).toBe(r.apostas.reduce((acc, a) => acc + a.valor, 0));
  });

  it("separa a surebet que existe da que o arredondamento come", () => {
    // 2,001 e 2,000 somam 99,98%: existe. Com R$ 10, as apostas de 5,00 e
    // 5,00 voltam 10,01 e 10,00, e o garantido não passa do investido.
    const r = calcularSurebet(10, [2.001, 2]);
    expect(r.existe).toBe(true);
    expect(r.lucro).toBe(0);
    expect(r.ehSurebet).toBe(false);

    expect(calcularSurebet(100, [1.9, 1.9]).existe).toBe(false);
  });

  /**
   * A conta na moeda de quem lê (#241).
   *
   * O arredondamento era ao centavo **do real**, datilografado: `casas` não
   * existia, e `centavos()` era o fim de toda linha. Em moeda sem subunidade a
   * tela escreve zero casas, e a conta devolvia 50,50 — número que a tela não
   * sabe escrever e imprime como outro.
   *
   * Os números de "era" abaixo foram medidos no código anterior, rodando, e
   * são o que cada asserção põe vermelha se o centavo voltar.
   */
  describe("na moeda de quem lê", () => {
    /** As casas de iene, won, guarani, peso chileno: nenhuma. */
    const SEM_SUBUNIDADE = 0;

    it("não devolve número que a tela não possa escrever", () => {
      // Era `[50.5, 50.5]` com `investido: 101`, e a tela escrevia "¥51" e
      // "¥51" debaixo de um total de "¥101": as duas apostas impressas somavam
      // 102, e o visitante que somasse achava um iene de diferença.
      const r = calcularSurebet(101, [2.05, 2.05], undefined, SEM_SUBUNIDADE);
      expect(r.apostas.map((a) => a.valor)).toEqual([51, 51]);
      expect(r.investido).toBe(102);

      // E a propriedade, que é o que importa e vale para qualquer entrada:
      // inteiro impresso com zero casas é o próprio inteiro, e por isso as
      // apostas impressas somam o investido impresso. Vale para todo número
      // que o cartão escreve, e não só para as apostas.
      for (const investimento of [7, 20, 35, 101, 480, 1999]) {
        const x = calcularSurebet(investimento, [2.08, 2.02], undefined, SEM_SUBUNIDADE);
        const naTela = [
          ...x.apostas.map((a) => a.valor),
          ...x.apostas.map((a) => a.retorno),
          x.investido,
          x.retornoGarantido,
          x.lucro,
          x.lucroMaximo,
        ];
        for (const n of naTela) expect(Number.isInteger(n)).toBe(true);
        expect(x.apostas.reduce((acc, a) => acc + a.valor, 0)).toBe(x.investido);
      }
    });

    it("não declara surebet cujo lucro a tela escreve como zero", () => {
      // Era `ehSurebet: true` com `lucro: 0.03`: o cartão anunciava surebet e
      // escrevia "¥0" de lucro garantido duas linhas abaixo. Agora o
      // arredondamento é da moeda, e o que sobra é verdade — a surebet existe
      // (as odds somam menos de 100%), e arredondar come o lucro inteiro, que
      // é o aviso que a tela já tinha para esse caso.
      const r = calcularSurebet(20, [1.9, 2.12], undefined, SEM_SUBUNIDADE);
      expect(r.existe).toBe(true);
      expect(r.ehSurebet).toBe(false);
      expect(r.lucro).toBe(-1);

      // Declarada, o lucro é de um iene para cima. Nunca de um pedaço de iene
      // que a tela arredonda para zero, que era o caso de todo investimento
      // pequeno nessas odds.
      for (let investimento = 5; investimento <= 300; investimento += 1) {
        const x = calcularSurebet(investimento, [1.9, 2.12], undefined, SEM_SUBUNIDADE);
        if (x.ehSurebet) expect(x.lucro).toBeGreaterThanOrEqual(1);
      }
    });

    it("passo abaixo do piso não produz número impossível", () => {
      // O estado da tela guarda o passo escolhido, e ele atravessa a troca de
      // moeda: quem escolheu "Cent" em real e depois escolheu iene chega aqui
      // com 0,01. Não dá número impossível, porque toda linha termina em
      // `naMoeda` — mas pode dar OUTRO inteiro, e por isso o componente
      // levanta o passo ao piso (`passoEfetivo`) em vez de confiar nesta rede.
      for (let investimento = 5; investimento <= 600; investimento += 1) {
        const x = calcularSurebet(investimento, [2.05, 2.05], 0.01, SEM_SUBUNIDADE);
        for (const a of x.apostas) expect(Number.isInteger(a.valor)).toBe(true);
      }

      // Medido: em 467 o passo de centavo sai um iene acima do piso. É pouco,
      // e é exatamente o motivo de a tela não oferecer esse botão.
      expect(
        calcularSurebet(467, [2.05, 2.05], 0.01, SEM_SUBUNIDADE).apostas.map(
          (a) => a.valor
        )
      ).toEqual([234, 234]);
      expect(
        calcularSurebet(467, [2.05, 2.05], undefined, SEM_SUBUNIDADE).apostas.map(
          (a) => a.valor
        )
      ).toEqual([233, 233]);
    });

    it("em moeda de três casas desce ao milésimo", () => {
      // O dinar kuwaitiano tem 1000 fils, e o piso dele é 0,001. A conta não
      // conhece moeda: recebe as casas, e a tela as tira de `casasDaMoeda`.
      const r = calcularSurebet(100, [2.08, 2.02], undefined, 3);
      expect(r.apostas.map((a) => a.valor)).toEqual([49.268, 50.732]);
      expect(r.lucro).toBe(2.477);
    });

    it("em real nada muda, com ou sem as casas escritas", () => {
      // A #241 pôs um parâmetro novo com padrão, e isto é o que prova que o
      // padrão é o comportamento de antes: os dois lados desta igualdade são a
      // mesma chamada, uma escrita como o código de hoje e outra como o de
      // ontem. O 2,47 é o número da tela desde a #127.
      expect(calcularSurebet(100, [2.08, 2.02])).toEqual(
        calcularSurebet(100, [2.08, 2.02], 0.01, 2)
      );
      expect(calcularSurebet(100, [2.08, 2.02]).lucro).toBe(2.47);
      expect(calcularSurebet(100, [2.08, 2.02], 5)).toEqual(
        calcularSurebet(100, [2.08, 2.02], 5, 2)
      );
    });
  });
});

/**
 * Os passos que a tela oferece, por moeda (#241).
 *
 * Era a constante `[0.01, 1, 5]`, e o primeiro valor era o centavo do real.
 */
describe("passosDaSurebet", () => {
  it("em real são os três de sempre, na ordem dos botões", () => {
    expect(passosDaSurebet(pisoDaUnidade("BRL"))).toEqual([0.01, 1, 5]);
    expect(passosDaSurebet(pisoDaUnidade("EUR"))).toEqual([0.01, 1, 5]);
  });

  it("em moeda sem subunidade os três viram dois, por aritmética", () => {
    // O piso É 1, e 1 já era o segundo passo. Dois botões de "¥1" lado a lado
    // seria o que sairia sem o `Set` — e o de baixo não faria nada diferente
    // do de cima.
    expect(pisoDaUnidade("JPY")).toBe(1);
    expect(passosDaSurebet(pisoDaUnidade("JPY"))).toEqual([1, 5]);
    expect(passosDaSurebet(pisoDaUnidade("KRW"))).toEqual([1, 5]);
  });

  it("em moeda de três casas o piso entra na frente dos dois redondos", () => {
    expect(passosDaSurebet(pisoDaUnidade("KWD"))).toEqual([0.001, 1, 5]);
  });

  it("sai sempre em ordem crescente, que é a ordem em que a tela os desenha", () => {
    // O piso vem primeiro no literal, mas quem garante a ordem é o `sort`:
    // piso maior que 1 (se algum dia houver moeda assim) não pode abrir a fila.
    for (const piso of [0.001, 0.01, 1, 5, 10]) {
      const passos = passosDaSurebet(piso);
      expect([...passos].sort((a, b) => a - b)).toEqual(passos);
      expect(new Set(passos).size).toBe(passos.length);
      expect(passos[0]).toBe(Math.min(piso, 1));
    }
  });
});

describe("calcularMultipla", () => {
  it("multiplica as odds justas das seleções", () => {
    const r = calcularMultipla(
      [
        { analisada: 1.9, contrarias: [1.9] },
        { analisada: 1.9, contrarias: [1.9] },
      ],
      3.85
    );
    expect(r.oddsJustas[0]).toBeCloseTo(2, 10);
    expect(r.oddJusta).toBeCloseTo(4, 10);
    expect(r.probabilidadeJusta).toBeCloseTo(0.25, 10);
    expect(r.valorEsperado).toBeCloseTo(3.85 / 4 - 1, 10);
  });

  it("aceita seleção de três resultados junto com seleção de dois", () => {
    const r = calcularMultipla(
      [
        { analisada: 2, contrarias: [3.4, 3.6] },
        { analisada: 1.9, contrarias: [1.9] },
      ],
      5
    );
    expect(r.oddJusta).toBeCloseTo(2.1438 * 2, 3);
  });
});

describe("kelly", () => {
  it("é o valor esperado dividido pelo lucro que a odd paga", () => {
    // Probabilidade real de 50% numa odd 2,10: EV de 5%, e a odd paga 1,10
    // por real. Kelly inteiro: 0,05 / 1,10 = 4,55% da banca.
    expect(kelly(2.1, 0.5)).toBeCloseTo(0.05 / 1.1, 10);
  });

  it("não manda apostar sem valor esperado positivo", () => {
    expect(kelly(1.9, 0.5)).toBe(0);
    expect(kelly(2, 0.5)).toBe(0);
  });

  it("confere com o modo odd justa num 1X2", () => {
    // 2,62 / 3,80 / 2,40 na referência dão odd justa de 2,781 para o
    // primeiro resultado. Encontrada a 3,00: Kelly inteiro de 3,94%.
    const r = calcularOddJusta(2.62, [3.8, 2.4], 3);
    expect(r.oddJusta).toBeCloseTo(2.781, 3);
    expect(kelly(3, r.probabilidadeJusta)).toBeCloseTo(0.03935, 4);
  });
});

describe("stakeDeKelly", () => {
  it("aplica a fração e passa para unidades da banca", () => {
    const s = stakeDeKelly(2.1, 0.5, 0.25, 100);
    expect(s.kellyInteiro).toBeCloseTo(0.04545, 5);
    // Um quarto de Kelly: 1,14% da banca, que numa banca de 100u são 1,14u.
    expect(s.fracaoDaBanca).toBeCloseTo(0.01136, 5);
    expect(s.unidades).toBeCloseTo(1.136, 3);
  });

  it("numa banca menor em unidades, a mesma porcentagem é menos unidade", () => {
    expect(stakeDeKelly(2.1, 0.5, 0.25, 50).unidades).toBeCloseTo(0.568, 3);
  });

  it("é zero sem valor", () => {
    expect(stakeDeKelly(1.8, 0.5, 1, 100)).toEqual({
      kellyInteiro: 0,
      fracaoDaBanca: 0,
      unidades: 0,
    });
  });
});
