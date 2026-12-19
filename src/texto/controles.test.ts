import { IDIOMA_PADRAO } from "@/lib/caminhos";
import { describe, expect, it } from "vitest";
import { EXEMPLO_DE_MILHAR, escreverUnidade, lerNumeroDigitado } from "@/lib/format";
import { nomeDaMoeda } from "@/lib/moeda";
import { CONTROLES_PT, textoDosControles } from "./controles";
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

const T = textoDosControles(IDIOMA_PADRAO);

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
      "The group's unit is R$ 100.00. Pick your currency, enter your own unit, " +
        "and every value moves to your bankroll — ROI and win rate don't change."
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

    // O campo nomeia a moeda escolhida pelo **código**, e não pelo símbolo nem
    // pelo nome por extenso: "$" é quatro moedas da lista ao mesmo tempo, e
    // "Value of 1 unit in US Dollar" é inglês torto. É rótulo de áudio, onde
    // ambiguidade não se desfaz olhando a tela.
    expect(T.unidade.rotuloDoCampo("BRL")).toBe("Value of 1 unit in BRL");
    expect(T.unidade.rotuloDoCampo("JPY")).toBe("Value of 1 unit in JPY");

    // O botão volta as duas coisas, e o rótulo promete as duas: é
    // `personalizada` que decide se ele aparece, e ela conta unidade e moeda.
    expect(T.unidade.restaurar).toBe("Back to the group's unit and currency");
  });

  it("o seletor de moeda nomeia a lista e cada opção, com código e nome", () => {
    expect(T.unidade.moeda.rotulo).toBe("Currency");

    // Código e nome juntos, porque os dois sozinhos falham: "KES" não diz nada
    // a quem não é do Quênia, e quem já sabe o código da sua procura por ele.
    // O nome vem do `Intl`, por `nomeDaMoeda`, e nunca datilografado aqui.
    expect(T.unidade.moeda.opcao("BRL", nomeDaMoeda("BRL"))).toBe("BRL — Brazilian Real");
    expect(T.unidade.moeda.opcao("USD", nomeDaMoeda("USD"))).toBe("USD — US Dollar");

    // O travessão é o do resto do site, e não hífen.
    expect(T.unidade.moeda.opcao("EUR", "Euro")).toContain("—");
  });

  it("o dicionário não desenha mais símbolo de moeda nenhum", () => {
    // Era `unidade.moeda: "R$"`, o símbolo que a tela punha dentro do campo.
    // Saiu na #228: com a moeda vindo de fora, símbolo datilografado é símbolo
    // que mente, e quem o escreve passou a ser `simboloDa`, pelo `Intl`.
    //
    // A varredura é do dicionário INTEIRO, e não da chave que saiu: é o que
    // impede o símbolo de voltar por outra porta. As palavras ("reais") são
    // outra decisão e seguem nas frases até a #228 fechar — por isso só o
    // sinal é procurado aqui.
    // E a varredura é dos **dois** dicionários, não só do inglês. A auditoria
    // da #488 escreveu "R$" dentro de `CONTROLES_PT.unidade.titulo` e as doze
    // provas deste arquivo continuaram verdes: `T` é só o lado inglês, e o lado
    // português nascia fora do alcance da única prova que guarda esta decisão —
    // justamente o lado em que escrever "R$" é a tentação natural.
    const varrer = (dicionario: unknown) =>
      JSON.stringify(dicionario, (_chave, valor) =>
        typeof valor === "function" ? valor.toString() : valor
      );
    for (const [idioma, dicionario] of [
      ["en", T],
      ["pt", CONTROLES_PT],
    ] as const) {
      expect(varrer(dicionario), `${idioma} escreve o sinal da moeda`).not.toContain(
        "R$"
      );
    }
  });

  it("o exemplo de milhar da recusa é um número que o campo de fato aceita", () => {
    const exemplo = escreverUnidade(EXEMPLO_DE_MILHAR);

    // 1. a frase mostra o que o ESCRITOR escreve.
    expect(
      T.unidade.recusado({ minimo: "R$0.01", maximo: "R$1,000,000.00", exemplo })
    ).toBe(
      "Value not accepted. Use something between R$0.01 and R$1,000,000.00 — " +
        `thousands can be grouped, as in ${exemplo}.`
    );

    // 2. e o LEITOR devolve o número inteiro. É esta que morde: a frase estava
    //    datilografada e dizia "as in 1,000" com a constante em `pt-BR`, onde
    //    `lerNumeroDigitado("1,000")` é **1**. Amarrar escritor a leitor é o
    //    que impede a frase de voltar a mentir, em qualquer locale.
    expect(lerNumeroDigitado(exemplo, IDIOMA_PADRAO)).toBe(EXEMPLO_DE_MILHAR);

    // 3. e o separador está mesmo lá — classe de caracteres, para a asserção
    //    não ficar verde se o agrupamento sumir do locale.
    expect(exemplo).toMatch(/^1\D000$/);
  });

  it("cada buraco da recusa está ligado ao campo certo", () => {
    // Três `string` na mesma frase: trocá-las de lugar não muda nada que o
    // `tsc` veja. Mesmo teste, e mesma razão, de `perguntas.test.ts`.
    expect(T.unidade.recusado({ minimo: "MIN", maximo: "MAX", exemplo: "EX" })).toBe(
      "Value not accepted. Use something between MIN and MAX — thousands can be " +
        "grouped, as in EX."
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
