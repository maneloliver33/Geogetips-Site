import { IDIOMA_PADRAO } from "@/lib/caminhos";
import { describe, expect, it } from "vitest";
import { formatarUnidades } from "@/lib/format";
import { contagem } from "./forma";
import { textoDoHistorico } from "./historico";

/**
 * A trava da tela de Histórico (#127).
 *
 * A extração promete que nenhum caractere muda na tela, e promessa dessas só
 * vale escrita. Aqui cada entrada montada é chamada com valores de mentira e
 * comparada com a string que o JSX produzia antes — inclusive as seis que só
 * existem no áudio, onde conferência visual não cobre nada.
 */

const T = textoDoHistorico(IDIOMA_PADRAO);

describe("texto do histórico", () => {
  it("as frases montadas saem como o JSX escrevia", () => {
    expect(T.consolidado.legenda({ unidades: 4.61, meses: 3 })).toBe(
      "+4.61u over 3 months"
    );
    expect(T.consolidado.legenda({ unidades: -1.5, meses: 1 })).toBe(
      "-1.50u over 1 month"
    );
    expect(T.consolidado.emAndamento("ago/26")).toBe("· ago/26 in progress");

    expect(T.apostas.legenda({ greens: 5, reds: 3, voids: 0 })).toBe("5 Green · 3 Red");
    expect(T.apostas.legenda({ greens: 5, reds: 3, voids: 1 })).toBe(
      "5 Green · 3 Red · 1 Void"
    );

    expect(T.taxa.legenda(0)).toBe("No negative months");
    expect(T.taxa.legenda(1)).toBe("1 negative month");
    expect(T.taxa.legenda(4)).toBe("4 negative months");

    expect(T.tabela.irParaPainel("set/26")).toBe("Open the Dashboard for set/26");
  });

  it("a lista falada das barras monta invólucro, item e separador", () => {
    // O valor chega formatado de fora desde a #256, pelo MESMO formatador que
    // escreve o rótulo visível da barra. Antes dela a frase saía
    // "ago/26 4.61 units": o mês positivo perdia o "+" que a barra mostra, e a
    // palavra "units" era datilografada aqui.
    const itens = [
      T.barras.aria.item({ mes: "ago/26", valor: formatarUnidades(4.61, IDIOMA_PADRAO) }),
      T.barras.aria.item({ mes: "set/26", valor: formatarUnidades(-1.5, IDIOMA_PADRAO) }),
    ];
    expect(itens).toEqual(["ago/26 +4.61u", "set/26 -1.50u"]);

    expect(
      T.barras.aria.involucro({
        meses: itens.length,
        lista: itens.join(T.barras.aria.separador),
      })
    ).toBe("Result for 2 months: ago/26 +4.61u, set/26 -1.50u");
  });

  it("a frase da barra diz exatamente o que a barra escreve", () => {
    // A trava da #256, e o ponto dela: a diferença entre `+2.40u` e `0.00u`
    // chega a quem VÊ por três canais — sinal, cor e altura — e a quem OUVE só
    // por um. Zero continua neutro, sem sinal, que é a regra do projeto.
    for (const unidades of [2.4, -1.25, 0]) {
      const naBarra = formatarUnidades(unidades, IDIOMA_PADRAO);
      expect(T.barras.aria.item({ mes: "Aug", valor: naBarra })).toBe(`Aug ${naBarra}`);
    }

    expect(formatarUnidades(2.4, IDIOMA_PADRAO), "o mês positivo perdeu o sinal").toBe(
      "+2.40u"
    );
    expect(formatarUnidades(0, IDIOMA_PADRAO), "zero não é lucro").toBe("0.00u");
  });

  // Invertida na #180: cobrava "Result for 1 months", para o conserto ser uma
  // decisão com vermelho junto. Agora cobra o singular, e o cartão e a tira
  // falam a mesma coisa.
  //
  // Alcançável em `/en/history?grupo=sigma`, onde o atraso de três dias deixa
  // uma aba de mês só.
  it("o aria das barras concorda com o cartão no singular", () => {
    expect(T.barras.aria.involucro({ meses: 1, lista: "ago/26 +4.61u" })).toBe(
      "Result for 1 month: ago/26 +4.61u"
    );
    expect(contagem(1, "month", "months", IDIOMA_PADRAO)).toBe("1 month");
    expect(T.barras.aria.involucro({ meses: 2, lista: "x" })).toContain("2 months");
  });

  it("as entradas fixas são as que já estavam na tela", () => {
    expect(T.selo).toBe("Overall");
    expect(T.recarregar).toBe("Reload data");
    expect(T.vazio).toBe("No month found in the spreadsheet.");
    expect(T.escopo).toBe(
      "Every month in the spreadsheet side by side, negatives included. The ROI is recalculated on the period's total — it is not the average of the monthly ROIs."
    );
    // Os quatro cartões em caixa de título, como o português e como o Painel;
    // a coluna da tabela, abaixo, é outro grupo e tem outra caixa.
    expect(T.consolidado.rotulo).toBe("Overall Result");
    expect(T.roi.rotulo).toBe("Period ROI");
    expect(T.roi.legenda).toBe("On the stake of settled bets");
    expect(T.apostas.rotulo).toBe("Bets");
    expect(T.taxa.rotulo).toBe("Win Rate");
    expect(T.barras.titulo).toBe("Result by month");
    expect(T.barras.sub).toBe("Bars above the line are profit, below are loss");
    expect(T.barras.parcial).toBe("partial");
    expect(T.tabela.legenda).toBe("Results by month: bets, greens, reds, result and ROI");
    expect(Object.values(T.tabela.colunas)).toEqual([
      "Month",
      "Bets",
      "Green",
      "Red",
      "Win rate",
      "Avg. odd",
      "Result",
      "ROI",
    ]);
    expect(T.tabela.emAndamento).toBe("in progress");
    expect(T.tabela.semValor).toBe("—");
    expect(T.tabela.total).toBe("Total");
    expect(T.barras.aria.separador).toBe(", ");
  });

  it("nenhuma entrada do dicionário é vazia", () => {
    // Pega a entrada que alguém apaga pela metade: uma string vazia renderiza
    // nada e não quebra teste nenhum, o que é o jeito mais silencioso de um
    // rótulo sumir da tela.
    let folhas = 0;
    const andar = (valor: unknown, caminho: string) => {
      if (typeof valor === "function") {
        folhas += 1;
        return;
      }
      if (typeof valor === "string") {
        folhas += 1;
        expect(valor.length, `${caminho} está vazia`).toBeGreaterThan(0);
        return;
      }
      for (const [chave, dentro] of Object.entries(valor as object)) {
        andar(dentro, `${caminho}.${chave}`);
      }
    };
    andar(T, "historico");
    expect(folhas).toBeGreaterThan(25);
  });
});
