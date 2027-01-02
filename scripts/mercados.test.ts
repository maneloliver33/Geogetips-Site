/**
 * As contas do censo da coluna `TIP`, medidas contra um conjunto escrito à mão.
 *
 * O comando que as usa lê a planilha no ar, e por isso não corre no CI. Se a
 * lógica morasse lá dentro, a única maneira de a conferir seria com a rede de
 * pé — e ninguém conferiria. Aqui ela se mede sem rede nenhuma, que é a mesma
 * divisão do `bateria.test.ts` e do `norma.test.ts`.
 *
 * O conjunto abaixo não é inventado à toa: cada linha dele é a forma de uma
 * linha de verdade da planilha, e junta num punhado os quatro casos que a
 * medição da #229 encontrou espalhados por 1340 apostas — o mesmo mercado com
 * números diferentes, o mesmo número com vírgula e com ponto, o mesmo termo com
 * acento e sem, e a linha que é quase toda nome próprio.
 */
import { describe, expect, it } from "vitest";
import { censo, forma, termos } from "./mercados";

const MERCADOS = [
  "Over 2.5 Gols",
  "Over 3.5 Gols",
  "over 2,5 gols",
  "LeBron James +25.5 Pontos",
  "Stephen Curry +4.5 Cestas de 3",
  "Ambas Marcam — Sim",
  "Jamal Murray -3.5 Assistências",
  "Tari Eason -6.5 Assistencias",
  "ML Juventus",
];

describe("forma", () => {
  it("junta o mesmo mercado escrito com números diferentes", () => {
    expect(forma("Over 2.5 Gols")).toBe(forma("Over 3.5 Gols"));
  });

  it("junta a vírgula decimal com o ponto decimal", () => {
    expect(forma("Over 2.5 Gols")).toBe(forma("over 2,5 gols"));
  });

  it("não junta mercados que são mesmo diferentes", () => {
    expect(forma("Over 2.5 Gols")).not.toBe(forma("Under 2.5 Gols"));
  });

  it("troca o número por # em vez de o apagar", () => {
    // Apagar faria "Over 2.5 Gols" e "Over Gols" caírem na mesma forma.
    expect(forma("Over 2.5 Gols")).toBe("over # gols");
  });
});

describe("termos", () => {
  it("tira número e pontuação, e deixa a palavra", () => {
    expect(termos("LeBron James +25.5 Pontos")).toEqual(["lebron", "james", "pontos"]);
  });

  it("mantém o acento, que é o que revela as duas grafias", () => {
    expect(termos("Jamal Murray -3.5 Assistências")).toContain("assistências");
  });

  it("descarta termo de uma letra, que é resto de pontuação", () => {
    expect(termos("Inter x Milan")).toEqual(["inter", "milan"]);
  });

  it("não devolve termo vazio de uma linha só com número", () => {
    expect(termos("+2.5")).toEqual([]);
  });
});

describe("censo", () => {
  const c = censo(MERCADOS);

  it("conta as linhas cruas distintas", () => {
    expect(c.comMercado).toBe(9);
    expect(c.linhas).toBe(9);
  });

  it("conta menos formas do que linhas, que é o ponto da conta", () => {
    // As três de "Over ... Gols" são uma forma só.
    expect(c.formas).toBe(7);
    expect(c.formas).toBeLessThan(c.linhas);
  });

  it("conta termo, e não linha", () => {
    expect(c.termos.length).toBe(20);
    expect(c.umaVezSo).toBe(18);
  });

  it("põe o termo mais frequente à frente", () => {
    expect(c.termos[0]).toEqual(["gols", 3]);
  });

  it("separa vírgula decimal de ponto decimal", () => {
    expect(c.comVirgula).toBe(1);
    expect(c.comPonto).toBe(6);
  });

  it("acha o termo escrito em duas grafias", () => {
    expect(c.acentoEmDuas).toHaveLength(1);
    expect(c.acentoEmDuas[0].map(([t]) => t).sort()).toEqual([
      "assistencias",
      "assistências",
    ]);
  });

  it("não inventa par de grafias onde só há uma", () => {
    expect(censo(["Over 2.5 Gols", "Over 3.5 Gols"]).acentoEmDuas).toEqual([]);
  });

  it("de conjunto vazio devolve censo zerado, e não erro", () => {
    // Quem recusa a leitura vazia é o comando, que sabe que ela veio da rede.
    // Aqui vazio é vazio.
    const zero = censo([]);
    expect(zero.comMercado).toBe(0);
    expect(zero.termos).toEqual([]);
    expect(zero.umaVezSo).toBe(0);
  });
});
