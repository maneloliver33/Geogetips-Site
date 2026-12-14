import { IDIOMA_PADRAO } from "@/lib/caminhos";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";
import type { ChaveDeEsporte } from "@/lib/esportes";
import { rotuloDoEsporte, textoDosSelos } from "./selos";

/**
 * A trava do selo de esporte (#127).
 *
 * Três rótulos foram lidos do site rodando, antes da extração — Futebol,
 * Basquete e Tênis, os três esportes que o mock tem. Os outros nove não
 * aparecem em tela nenhuma com esse dado, e foram conferidos letra por letra
 * contra o catálogo de antes, com `git show main:`.
 *
 * A #218 virou para inglês os onze rótulos de então: o que este arquivo prende
 * agora é o rótulo traduzido, e o retrato em português fica no histórico. O
 * décimo segundo, "College Football", já nasceu em inglês na #247.
 *
 * ## Duas frases deste docblock envelheceram, e a #436 as tirou
 *
 * Ele dizia "a trava dos **dois** selos" e descrevia a medição da frase de casa
 * não cadastrada, "porque o mock aposta na BetPix365, que não está no
 * registro". As duas deixaram de valer, em momentos diferentes e por motivos
 * sem relação: a #416 tirou a frase do catálogo, e a #163 pôs a BetPix365 no
 * registro. Nenhuma das duas fez nada ficar vermelho.
 *
 * Daí a última `it` deste arquivo. Ela não prende rótulo: prende o docblock do
 * módulo contra o próprio objeto, que é o que faltava das duas vezes.
 */

const T = textoDosSelos(IDIOMA_PADRAO);

describe("texto dos selos", () => {
  it("os três esportes do mock saem no rótulo em inglês", () => {
    // A planilha continua escrevendo "Futebol", "NBA" e "Tênis" — isso é dado,
    // e é o padrão de busca que casa. O que sai em tela é o rótulo.
    expect(T.esportes.futebol).toBe("Football");
    expect(T.esportes.basquete).toBe("Basketball");
    expect(T.esportes.tenis).toBe("Tennis");
  });

  it("os outros nove rótulos do catálogo, que a suíte de tela não alcança", () => {
    // Nenhum aparece com o dado do mock. NFL, NHL e MLB são sigla e ficam; a
    // sigla "MMA" e o "eSports" já eram inglês. Quatro viraram palavra
    // inglesa: Turfe, "Luta", Vôlei e Fórmula 1 — esta última só perdeu o
    // acento.
    expect(T.esportes.turfe).toBe("Horse Racing");
    // "College Football" e não "NFL": o conserto barato da #247 era pôr "ncaaf"
    // nos padrões da NFL, e o selo de um jogo universitário passaria a dizer a
    // liga errada.
    expect(T.esportes.ncaaf).toBe("College Football");
    expect(T.esportes.nfl).toBe("NFL");
    expect(T.esportes.esports).toBe("eSports");
    expect(T.esportes.luta).toBe("MMA / Fighting");
    expect(T.esportes.volei).toBe("Volleyball");
    expect(T.esportes.nhl).toBe("NHL");
    expect(T.esportes.mlb).toBe("MLB");
    expect(T.esportes.formula1).toBe("Formula 1");
  });

  it("o catálogo tem doze rótulos, e são estas doze chaves", () => {
    // A trava de verdade é o tipo: `satisfies Record<ChaveDeEsporte, string>`
    // aqui e `chave: ChaveDeEsporte` em cada regra de `lib/esportes.ts`, que
    // juntos não deixam uma regra ficar sem rótulo. Esta lista pega o outro
    // lado — rótulo que sobrou de uma regra apagada, que o tipo não vê.
    const chaves: ChaveDeEsporte[] = [
      "turfe",
      "ncaaf",
      "nfl",
      "futebol",
      "basquete",
      "tenis",
      "esports",
      "luta",
      "volei",
      "nhl",
      "mlb",
      "formula1",
    ];
    expect(Object.keys(T.esportes).sort()).toEqual([...chaves].sort());
  });

  it("o rótulo sai do valor que a planilha escreve", () => {
    // O outro lado da ponte. `selos.ts` guarda chave → texto; `lib/esportes.ts`
    // guarda valor → chave; `rotuloDoEsporte` é a junção, e é o que as duas
    // telas chamam desde a #225 — o selo da linha e o filtro de esporte.
    expect(rotuloDoEsporte("Futebol", IDIOMA_PADRAO)).toBe("Football");
    expect(rotuloDoEsporte("NBA", IDIOMA_PADRAO)).toBe("Basketball");
    expect(rotuloDoEsporte("Tênis", IDIOMA_PADRAO)).toBe("Tennis");
    expect(rotuloDoEsporte("NFL", IDIOMA_PADRAO)).toBe("NFL");
    expect(rotuloDoEsporte("MMA", IDIOMA_PADRAO)).toBe("MMA / Fighting");
    expect(rotuloDoEsporte("Corrida de Cavalos", IDIOMA_PADRAO)).toBe("Horse Racing");
    expect(rotuloDoEsporte("F1", IDIOMA_PADRAO)).toBe("Formula 1");
  });

  it("valor sem regra volta cru, porque é dado e não rótulo", () => {
    // O caminho de reserva do selo, que escreve o valor da planilha sem cor.
    // Inventar rótulo aqui esconderia que falta regra.
    expect(rotuloDoEsporte("Bocha", IDIOMA_PADRAO)).toBe("Bocha");
    expect(rotuloDoEsporte("Premier League", IDIOMA_PADRAO)).toBe("Premier League");
    expect(rotuloDoEsporte("  Futebol ", IDIOMA_PADRAO)).toBe("Football");
    expect(rotuloDoEsporte("", IDIOMA_PADRAO)).toBe("");
    // O `trim` desta função é o único que se observa no caminho do esporte: é
    // ele que impede a sobra de espaço da célula de ir para a tela junto com o
    // valor cru. Em `chaveDoEsporte` não dá para medir — lá a comparação é
    // `includes`, e espaço em volta não muda busca por pedaço de palavra.
    expect(rotuloDoEsporte("  Bocha  ", IDIOMA_PADRAO)).toBe("Bocha");
  });

  it("os valores que a planilha escreve não disputam o mesmo rótulo", () => {
    // A trava do filtro de esporte (#225): duas opções lendo igual, cada uma
    // filtrando um valor diferente, fariam a lista parecer repetida. Com o dado
    // de hoje não acontece — `Setembro26` tem estes cinco, e o mock o sexto.
    const daPlanilha = ["Futebol", "NFL", "Tênis", "MMA", "F1", "NBA"];
    const rotulos = daPlanilha.map((n) => rotuloDoEsporte(n, IDIOMA_PADRAO));
    expect(new Set(rotulos).size).toBe(daPlanilha.length);
  });

  it("mas dois valores podem cair no mesmo rótulo, e isso é do catálogo", () => {
    // Escrito para não ser descoberto por acidente: a regra do futebol casa
    // "futebol", "soccer" e "football". O selo da linha já fazia isso antes da
    // #225 — duas linhas com valores diferentes já mostravam "Football" —, e o
    // filtro passou a fazer igual. É a natureza de um catálogo que casa por
    // pedaço de palavra, e não efeito da #225.
    expect(rotuloDoEsporte("Soccer", IDIOMA_PADRAO)).toBe(
      rotuloDoEsporte("Futebol", IDIOMA_PADRAO)
    );
  });

  it("nenhuma entrada de texto começa ou termina com espaço", () => {
    const sobrando: string[] = [];
    const varrer = (valor: unknown, caminho: string) => {
      if (typeof valor === "string") {
        if (valor !== valor.trim()) sobrando.push(`${caminho}: ${JSON.stringify(valor)}`);
      } else if (Array.isArray(valor)) {
        for (const [i, v] of valor.entries()) varrer(v, `${caminho}[${i}]`);
      } else if (valor && typeof valor === "object") {
        for (const [k, v] of Object.entries(valor)) varrer(v, `${caminho}.${k}`);
      }
    };
    varrer(T, "selos");
    expect(sobrando).toEqual([]);
  });
});

describe("e o docblock do módulo descreve o módulo (#436)", () => {
  const FONTE = join("src", "texto", "selos.ts");

  /** O docblock de cima do arquivo, que é o que fala do catálogo inteiro. */
  function docblockDoTopo(): string {
    const fonte = readFileSync(FONTE, "utf8");
    const fim = fonte.indexOf("*/");
    return fonte.slice(0, fim);
  }

  it("não promete a frase do selo de casa, que saiu na #416", () => {
    const prosa = docblockDoTopo();

    // Controle positivo: varredura que não lê nada passa calada.
    expect(prosa.length, "não li docblock nenhum").toBeGreaterThan(600);
    expect(prosa, "li outra coisa que não o docblock do catálogo").toContain("selo");

    // O objeto é a verdade; o docblock é que tem de acompanhar.
    const fonte = readFileSync(FONTE, "utf8");
    const corpo = fonte.slice(
      fonte.indexOf("const SELOS = {"),
      fonte.indexOf("\n} as const;")
    );
    const primeiroNivel = [...corpo.matchAll(/^ {2}([a-z]+):/gm)].map((m) => m[1]);
    expect(primeiroNivel, "o catálogo deixou de ter só esportes").toEqual(["esportes"]);

    // Então nada no docblock pode anunciar uma segunda metade. "selo de casa"
    // ainda aparece na seção que explica por que os nomes de casa NÃO vêm para
    // cá — por isso a varredura é das frases que prometem entrega, não da
    // palavra.
    expect(prosa, "o docblock voltou a prometer a frase de casa").not.toMatch(
      /frase do selo de casa|dois selos|Do selo de casa vem/
    );
  });

  it("a contagem escrita bate com os rótulos que existem", () => {
    const POR_EXTENSO: Record<number, string> = {
      10: "Dez",
      11: "Onze",
      12: "Doze",
      13: "Treze",
      14: "Catorze",
    };

    const quantos = Object.keys(T.esportes).length;
    const escrito = POR_EXTENSO[quantos];
    expect(escrito, `faltou a grafia de ${quantos} na tabela deste teste`).toBeDefined();

    // A contagem abre o docblock: "Onze rótulos, e nada além."
    expect(
      docblockDoTopo(),
      `o catálogo tem ${quantos} rótulos e o docblock não diz "${escrito}"`
    ).toContain(`${escrito} rótulos`);
  });
});
