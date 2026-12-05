import { describe, expect, it } from "vitest";
import { textoDosControles } from "./controles";
import type { Trecho } from "./forma";

/**
 * A trava dos controles compartilhados (#127).
 *
 * Os textos esperados aqui foram lidos das telas rodando, com
 * `NEXT_PUBLIC_USE_MOCK=1`, antes da extração: treze estados em cinco rotas,
 * com o texto, os atributos e a estrutura do `main` em cada um. Não são o que
 * eu acho que os controles diziam — são o que eles diziam.
 *
 * Uma entrada o retrato não alcançou: `multiplo.vazio`, que precisa de uma aba
 * sem opção nenhuma para filtrar. As opções saem de todas as apostas da aba, e
 * no modo demonstração toda aba tem apostas.
 */

const T = textoDosControles();

const corrido = (partes: readonly Trecho[]) =>
  partes.map((p) => (typeof p === "string" ? p : p.forte)).join("");

const destaques = (partes: readonly Trecho[]) =>
  partes.filter((p): p is Exclude<Trecho, string> => typeof p !== "string");

describe("texto dos controles", () => {
  it("o filtro de período nomeia os dois campos e a inversão", () => {
    expect([T.periodo.de, T.periodo.ate]).toEqual(["From", "to"]);
    expect([T.periodo.dataInicial, T.periodo.dataFinal]).toEqual([
      "Start date",
      "End date",
    ]);
    expect(T.periodo.invertido).toBe("The start date is after the end date — swap");
    expect(T.periodo.limpar).toBe("Clear date range");
  });

  it("o seletor múltiplo monta as duas frases com o substantivo de fora", () => {
    // O substantivo vem de quem usa o componente — hoje `apostas.ts`.
    expect(T.multiplo.varios({ quantas: 2, substantivo: "bookmakers" })).toBe(
      "2 bookmakers"
    );
    // Em inglês o substantivo vem antes de "filter", e não depois de "de".
    expect(T.multiplo.limpar("sports")).toBe("Clear sports filter");
    expect(T.multiplo.vazio).toBe("Nothing to filter in this period.");
  });

  it("o seletor de mês tem a opção do agregado e o botão de recarregar", () => {
    expect(T.aba.rotulo).toBe("Select month");
    // "All Months (Overall)" aqui, e "Overall" em `rotuloDaAba`, de
    // `src/texto/forma.ts`: duas palavras para a mesma aba, de propósito. Em
    // português as duas colidiam com o `ADM_GERAL` de `lib/padroes.ts`, que
    // valia "Geral" e não podia se traduzir — a #226 apagou aquela sentinela, e
    // a colisão deixou de existir dos dois lados.
    expect(T.aba.todas).toBe("All Months (Overall)");
    expect(T.aba.recarregar).toBe("Reload data");
  });

  it("o aviso de atraso sai como a tela escrevia, com dois destaques iguais", () => {
    const frase = T.grupo.atraso({
      grupo: "GeogeTips - Sigma",
      dias: 3,
      ate: "24 Nov 2026",
    });
    expect(corrido(frase)).toBe(
      "Results from GeogeTips - Sigma are delayed by 3 days. Each bet shows up here " +
        "3 days after the match date, so the group's tips don't circulate for free. " +
        "Today the site shows bets up to 24 Nov 2026."
    );
    // Dois destaques, e nenhum leva papel: a tela desenha os dois igual.
    expect(destaques(frase)).toEqual([
      { forte: "Results from GeogeTips - Sigma are delayed by 3 days." },
      { forte: "24 Nov 2026" },
    ]);
    expect(T.grupo.aria).toBe("Group");
  });

  // Invertida na #180: cobrava "com 1 dias de atraso", para o conserto ser uma
  // decisão com vermelho junto. Agora cobra o singular — nos **dois** lugares,
  // porque o mesmo número é escrito duas vezes na mesma frase e bastava
  // consertar um para o defeito continuar vivo no outro.
  it("o aviso de atraso flexiona o dia nos dois lugares da frase", () => {
    const umDia = corrido(
      T.grupo.atraso({ grupo: "Sigma", dias: 1, ate: "24 Nov 2026" })
    );
    expect(umDia).toContain("delayed by 1 day.");
    expect(umDia).toContain("here 1 day after");
    expect(umDia).not.toContain("1 days");
  });

  it("o seletor de unidade explica a troca e nomeia cada campo", () => {
    expect(T.unidade.titulo).toBe("How do you want to see the values?");

    // Em dinheiro, a pergunta é quanto vale 1u para quem lê.
    expect(T.unidade.explicacao("R$ 100.00", false)).toBe(
      "The group's unit is R$ 100.00. Enter yours and every value moves to your " +
        "bankroll — ROI and win rate don't change."
    );

    // Em unidade não há o que configurar, e a explicação não cita moeda
    // nenhuma — é o ponto da virada, e virou o modo em que a tela abre, para o
    // número significar o mesmo em qualquer país.
    const emUnidade = T.unidade.explicacao("R$ 100.00", true);
    expect(emUnidade).toContain("units");
    expect(emUnidade).not.toContain("R$");

    expect(T.unidade.modo.rotulo).toBe("Units or money");
    expect(T.unidade.modo.unidade).toBe("Unit");
    expect(T.unidade.modo.dinheiro).toBe("Money");
    expect(T.unidade.sugeridos).toBe("Suggested values");
    // O campo continua falando em reais: é a moeda em que a banca foi operada.
    expect(T.unidade.rotuloDoCampo).toBe("Value of 1 unit in reais");
    expect(T.unidade.restaurar).toBe("Back to the group's unit");
    // O símbolo que a tela desenha dentro do campo, como o "%" da calculadora.
    expect(T.unidade.moeda).toBe("R$");
  });

  it("a recusa diz os limites e dá o exemplo do ponto de milhar", () => {
    // Os limites vêm formatados de `formatarReais`, então são exatamente estes
    // dois — e o separador do exemplo é o deles, o de `LOCALE_DE_ENTRADA`, que
    // é o único que `lerNumeroDigitado` lê como milhar. Vira vírgula junto com
    // a constante, na #224.
    expect(T.unidade.recusado({ minimo: "R$ 0,01", maximo: "R$ 1.000.000,00" })).toBe(
      "Value not accepted. Use something between R$ 0,01 and R$ 1.000.000,00 — a " +
        "dot can separate thousands, as in 1.000."
    );
  });

  it("o aviso de simulação tem dois destaques, e só o primeiro leva papel", () => {
    const frase = T.unidade.simulacao({
      original: "R$ 100.00",
      escolhida: "R$ 250.00",
    });
    expect(corrido(frase)).toBe(
      "Approximate simulation, not an exact result. The real history was staked at " +
        "R$ 100.00 per unit, and recalculating it to R$ 250.00 only scales the values " +
        "proportionally. It does not account for bet limits or the liquidity of each " +
        "market: at larger stakes the bookmaker may not accept the full amount, and " +
        "high odds tend to drop as volume comes in. Treat it as an order of magnitude."
    );
    // A abertura sai em âmbar e o do meio na ênfase comum: é para isso que o
    // `papel` existe, e por isso o quarto deles entrou em `forma.ts`.
    expect(destaques(frase)).toEqual([
      { forte: "Approximate simulation, not an exact result.", papel: "aviso" },
      { forte: "does not account for bet limits or the liquidity" },
    ]);
  });

  it("nenhuma entrada de texto começa ou termina com espaço", () => {
    // Menos as que montam frase em volta de um valor, que precisam do espaço
    // nas pontas — essas são `Trecho[]` e saem na varredura como função.
    const sobrando: string[] = [];
    const varrer = (valor: unknown, caminho: string) => {
      if (typeof valor === "string") {
        if (valor !== valor.trim()) sobrando.push(`${caminho}: ${JSON.stringify(valor)}`);
      } else if (valor && typeof valor === "object" && !Array.isArray(valor)) {
        for (const [k, v] of Object.entries(valor)) varrer(v, `${caminho}.${k}`);
      }
    };
    varrer(T, "controles");
    expect(sobrando).toEqual([]);
  });
});
