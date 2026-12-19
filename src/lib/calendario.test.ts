import { IDIOMA_PADRAO } from "@/lib/caminhos";
import { describe, expect, it } from "vitest";
import { compacto, mesDaAba, mesesComAposta, mesmoMes, montarMes } from "./calendario";
import type { BetItem, BetResult } from "./types";

/** "Hoje" é 21/09/2026. */
const REF = new Date("2026-09-21T15:00:00-03:00");

let sequencia = 0;

function aposta(data: string, resultado: BetResult, lucro = 0): BetItem {
  sequencia += 1;
  return {
    id: `c${sequencia}`,
    data,
    esporte: "Futebol",
    tipster: "Manel",
    partida: "A x B",
    tip: "Over 2.5",
    casa: "Bet365",
    odd: 2,
    valor: 100,
    unidades: 1,
    resultado,
    lucro,
  };
}

describe("montarMes", () => {
  // Setembro de 2026 começa numa terça: domingo e segunda da primeira semana
  // são de agosto.
  it("abre a grade no dia da semana certo e fecha a última semana", () => {
    const mes = montarMes([], { ano: 2026, mes: 9 }, REF);
    expect(mes.semanas[0].slice(0, 2)).toEqual([null, null]);
    expect(mes.semanas[0][2]?.dia).toBe(1);
    expect(mes.semanas.every((s) => s.length === 7)).toBe(true);
    const dias = mes.semanas.flat().filter((d) => d !== null);
    expect(dias).toHaveLength(30);
    expect(dias[29]?.data).toBe("30/09/2026");
    expect(dias[29]?.iso).toBe("2026-09-30");
  });

  it("dá conta de fevereiro, de 28 e de 29 dias", () => {
    const dias = (ano: number) =>
      montarMes([], { ano, mes: 2 }, REF)
        .semanas.flat()
        .filter((d) => d !== null).length;
    expect(dias(2026)).toBe(28);
    expect(dias(2028)).toBe(29);
  });

  it("soma cada dia e marca hoje e o futuro", () => {
    const mes = montarMes(
      [
        aposta("03/09/2026", "GREEN", 120),
        aposta("03/09/2026", "RED", -50),
        aposta("05/09/2026", "RED", -100),
        aposta("21/09/2026", "PENDENTE"),
        aposta("25/09/2026", "PENDENTE"),
        aposta("03/08/2026", "GREEN", 999),
      ],
      { ano: 2026, mes: 9 },
      REF
    );
    const dia = (d: number) => mes.semanas.flat().find((x) => x?.dia === d);
    expect(dia(3)).toMatchObject({ lucro: 70, apostas: 2, futuro: false });
    expect(dia(4)).toMatchObject({ lucro: 0, apostas: 0 });
    expect(dia(21)).toMatchObject({ hoje: true, futuro: false, apostas: 1 });
    expect(dia(25)).toMatchObject({ futuro: true, apostas: 1 });

    // O total é a soma dos dias já vividos: a pendente de amanhã fica fora.
    expect(mes.lucro).toBe(-30);
    expect(mes.apostas).toBe(4);
    expect(mes.diasComAposta).toBe(3);
  });
});

describe("mesesComAposta", () => {
  it("lista os meses com aposta em dia vivido, em ordem", () => {
    expect(
      mesesComAposta(
        [
          aposta("10/09/2026", "GREEN", 10),
          aposta("30/12/2026", "PENDENTE"),
          aposta("28/08/2026", "RED", -10),
          aposta("11/09/2026", "RED", -10),
          aposta("—", "GREEN", 10),
        ],
        REF
      )
    ).toEqual([
      { ano: 2026, mes: 8 },
      { ano: 2026, mes: 9 },
    ]);
  });
});

describe("nomes e abas", () => {
  // O nome do mês por extenso saiu daqui na #151: é texto, e a trava dele está
  // em `src/texto/forma.test.ts`, com os doze nomes.
  it("tira o mês do nome da aba", () => {
    expect(mesDaAba("Setembro26")).toEqual({ ano: 2026, mes: 9 });
    expect(mesDaAba("TODOS")).toBeNull();
  });

  it("compara meses", () => {
    expect(mesmoMes({ ano: 2026, mes: 9 }, { ano: 2026, mes: 9 })).toBe(true);
    expect(mesmoMes({ ano: 2026, mes: 9 }, { ano: 2025, mes: 9 })).toBe(false);
    expect(mesmoMes(null, { ano: 2026, mes: 9 })).toBe(false);
  });
});

describe("compacto", () => {
  it("cabe numa célula", () => {
    expect(compacto(459.4, IDIOMA_PADRAO)).toBe("+459");
    expect(compacto(-969, IDIOMA_PADRAO)).toBe("-969");
    expect(compacto(-2340, IDIOMA_PADRAO)).toBe("-2.3k");
    expect(compacto(12000, IDIOMA_PADRAO)).toBe("+12k");
    expect(compacto(999.6, IDIOMA_PADRAO)).toBe("+1k");
    expect(compacto(0, IDIOMA_PADRAO)).toBe("0");
  });

  /**
   * O orçamento de caracteres da célula, medido (#234).
   *
   * Em 375 px a célula do calendário tem de 34 a 36 px de área útil — 26 a 28
   * antes de esta issue afrouxar o padding, conforme o navegador reserve barra
   * de rolagem — e a fonte é 9 px. Medido com a régua do próprio `font-mono`
   * da tela: `+1.2M` ocupa 34 px e `+271.5k` ocupa 43. O que cabe é **cinco
   * caracteres**, contando sinal e letra.
   *
   * Por isso a régua aqui é um comprimento, e não uma lista de strings: é a
   * propriedade que a célula impõe, e qualquer degrau novo tem de respeitá-la.
   */
  const CABE_NA_CELULA = 5;

  it("nunca passa de cinco caracteres, em nenhuma ordem de grandeza", () => {
    // Varre do centavo ao bilhão, nos dois sinais, incluindo as bordas de cada
    // degrau — que é onde o arredondamento cruza e o texto cresce.
    for (let v = 0.01; v < 1e10; v *= 1.37) {
      for (const valor of [v, -v, Math.round(v), v - 0.5, v + 0.5]) {
        const texto = compacto(valor, IDIOMA_PADRAO);
        expect(texto.length, `${valor} virou ${texto}`).toBeLessThanOrEqual(
          CABE_NA_CELULA
        );
      }
    }
  });

  it("sobe de degrau: k, M e B", () => {
    // O defeito da #234: havia um degrau só, o do milhar, então com 1u grande
    // a célula recebia "+271.5k" — sete caracteres em 28 px, mais da metade
    // para fora, e sem reticências que avisassem do corte.
    expect(compacto(271_500, IDIOMA_PADRAO)).toBe("+272k");
    expect(compacto(2_715_000, IDIOMA_PADRAO)).toBe("+2.7M");
    expect(compacto(-9_900_000, IDIOMA_PADRAO)).toBe("-9.9M");
    expect(compacto(12_000_000, IDIOMA_PADRAO)).toBe("+12M");
    expect(compacto(1_200_000_000, IDIOMA_PADRAO)).toBe("+1.2B");
  });

  it("decide o degrau pelo número já arredondado", () => {
    // A mesma lição da #272, um módulo adiante: 999.999 dividido por mil são
    // 999,999, que arredondados sem casa viram "1000" — e sairia "+1000k",
    // seis caracteres e quatro dígitos antes da letra. Quem decide o degrau
    // tem de olhar o número como ele vai ser impresso.
    expect(compacto(999_999, IDIOMA_PADRAO)).toBe("+1M");
    expect(compacto(999_999_999, IDIOMA_PADRAO)).toBe("+1B");
    // E um passo abaixo da borda não sobe.
    expect(compacto(999_400, IDIOMA_PADRAO)).toBe("+999k");
  });

  it("a casa decimal só aparece quando diz alguma coisa", () => {
    // Regra que já existia no milhar e agora vale em todos os degraus.
    expect(compacto(2_340, IDIOMA_PADRAO)).toBe("+2.3k");
    expect(compacto(2_300_000, IDIOMA_PADRAO)).toBe("+2.3M");
    expect(compacto(1_000_000, IDIOMA_PADRAO)).toBe("+1M");
    expect(compacto(2_000_000, IDIOMA_PADRAO)).toBe("+2M");
    // 2,04 escreve "2.0" com uma casa, que não diz nada que "2" não diga.
    expect(compacto(2_040_000, IDIOMA_PADRAO)).toBe("+2M");
  });

  it("não deixa sinal sozinho no que arredondou para zero", () => {
    // O sinal vinha do valor cru e a magnitude do arredondado: o dia de trinta
    // centavos virava "+0", e o de trinta centavos negativos, "-0".
    expect(compacto(0.4, IDIOMA_PADRAO)).toBe("0");
    expect(compacto(-0.4, IDIOMA_PADRAO)).toBe("0");
    expect(compacto(0.49, IDIOMA_PADRAO)).toBe("0");
    expect(compacto(-0.49, IDIOMA_PADRAO)).toBe("0");
    expect(compacto(0.5, IDIOMA_PADRAO)).toBe("+1");
    expect(compacto(-0.5, IDIOMA_PADRAO)).toBe("-1");
  });
});
