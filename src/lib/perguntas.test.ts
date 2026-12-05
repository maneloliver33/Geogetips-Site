import { describe, expect, it } from "vitest";
import { VALOR_UNIDADE } from "./constants";
import { formatarDecimal, formatarReais } from "./format";
import {
  dadosEstruturados,
  type IdDoFaq,
  jsonParaScript,
  METODO,
  ORDEM_DO_FAQ,
  PERGUNTAS,
  type TextoDaPergunta,
  valoresDaUnidade,
} from "./perguntas";

/**
 * O que sobrou deste arquivo depois da #151: o catálogo e as duas funções.
 *
 * As palavras — as dezessete perguntas e as vinte e sete respostas — saíram
 * para `src/texto/perguntas.ts` no PR 7b, e é lá que estão presas, junto das
 * regras de conformidade sobre elas. Aqui só se confere o que não é palavra:
 * âncora, ordem, destino, e a forma do JSON-LD.
 */

describe("perguntas", () => {
  it("cada item tem âncora própria, sem repetir", () => {
    expect(new Set(ORDEM_DO_FAQ).size).toBe(ORDEM_DO_FAQ.length);
    for (const id of ORDEM_DO_FAQ) expect(id).toMatch(/^[a-z-]+$/);
  });

  // As outras telas apontam para estas âncoras. Renomear uma quebraria o link
  // sem erro nenhum.
  it("mantém as âncoras que o resto do site usa", () => {
    expect(METODO).toContain("roi");
    expect(METODO).toContain("maior-queda");
  });

  it("a ordem do FAQ é o método e depois o grupo, sem perder ninguém", () => {
    expect(ORDEM_DO_FAQ).toHaveLength(METODO.length + PERGUNTAS.length);
    expect(ORDEM_DO_FAQ.slice(0, METODO.length)).toEqual(METODO);
    expect(ORDEM_DO_FAQ.slice(METODO.length)).toEqual(PERGUNTAS.map((p) => p.id));
  });
});

describe("as contas da unidade", () => {
  // O exemplo e a conta dele são um par, e é por isso que moram juntos: a
  // frase escreve "a bet of 2u is R$200.00". Se o "2" fosse palavra, no
  // dicionário, e o "× 2" fosse conta, aqui, trocar o exemplo na tradução
  // deixaria o valor para trás sem nada ficar vermelho.
  it("cada exemplo tem as unidades e os reais de acordo", () => {
    const v = valoresDaUnidade();
    for (const exemplo of [v.aposta, v.lucro]) {
      const unidades = Number(exemplo.unidades.replace(",", "."));
      expect(Number.isNaN(unidades)).toBe(false);
      expect(exemplo.reais).toBe(formatarReais(unidades * VALOR_UNIDADE));
    }
  });

  it("inteiro sai sem casas e fracionário com duas, como as frases escrevem", () => {
    const v = valoresDaUnidade();
    expect(v.aposta.unidades).toBe("2");
    // O fracionário vem pelo formatador, e não como "9,35" literal: o que esta
    // linha prende é a regra de `exemplo()` — duas casas quando há centavos —, e
    // não o separador, que é de `format.ts` e muda com o idioma. Com o literal,
    // a virada do separador deixaria vermelho um teste que não fala de idioma.
    expect(v.lucro.unidades).toBe(formatarDecimal(9.35, 2));
    expect(v.lucro.unidades).toMatch(/^9[.,]35$/);
  });

  it("a base e o fator saem da mesma constante", () => {
    const v = valoresDaUnidade();
    expect(v.uma).toBe(formatarReais(VALOR_UNIDADE));
    expect(v.fator).toBe(VALOR_UNIDADE.toFixed(0));
  });
});

describe("os dados estruturados", () => {
  /**
   * Texto de mentira, uma entrada por âncora do catálogo.
   *
   * De propósito: o que se confere aqui é a **forma** — quantas entradas, em
   * que ordem, e como os parágrafos se juntam. As palavras de verdade estão
   * presas em `src/texto/perguntas.test.ts`, e a saída inteira, byte a byte, no
   * retrato de tela do PR.
   */
  const fixo = (() => {
    const mapa = {} as Record<IdDoFaq, TextoDaPergunta>;
    for (const id of ORDEM_DO_FAQ) {
      mapa[id] = {
        pergunta: `pergunta de ${id}`,
        resposta: [`primeiro de ${id}`, "segundo"],
      };
    }
    return mapa;
  })();

  it("monta o FAQPage com todas as perguntas, na ordem do catálogo", () => {
    const dados = dadosEstruturados(fixo) as {
      "@type": string;
      mainEntity: { name: string; acceptedAnswer: { text: string } }[];
    };
    expect(dados["@type"]).toBe("FAQPage");
    expect(dados.mainEntity).toHaveLength(ORDEM_DO_FAQ.length);
    expect(dados.mainEntity.map((e) => e.name)).toEqual(
      ORDEM_DO_FAQ.map((id) => `pergunta de ${id}`)
    );
  });

  // Dois parágrafos viram um texto só, separados por linha em branco. Juntar
  // com espaço colaria o fim de uma frase no começo da outra.
  it("junta os parágrafos da resposta com linha em branco", () => {
    const dados = dadosEstruturados(fixo) as {
      mainEntity: { acceptedAnswer: { text: string } }[];
    };
    expect(dados.mainEntity[0].acceptedAnswer.text).toBe(
      `primeiro de ${ORDEM_DO_FAQ[0]}\n\nsegundo`
    );
  });

  it("escapa o que fecharia a tag de script", () => {
    const texto = jsonParaScript({ a: "</script><b>" });
    expect(texto).not.toContain("<");
    expect(JSON.parse(texto)).toEqual({ a: "</script><b>" });
  });
});

describe("a fronteira com a camada de texto", () => {
  // Os nomes curtos e os rótulos saíram na #151 (PR 7a); as perguntas e as
  // respostas, no 7b. O que ficou é âncora, ordem ou destino — nada que se leia.
  it("o método é só âncora: nenhum termo guarda campo nenhum", () => {
    for (const id of METODO) expect(typeof id).toBe("string");
  });

  it("cada pergunta guarda só a âncora e, quando tem link, a ação", () => {
    for (const p of PERGUNTAS) {
      expect(Object.keys(p).sort()).toEqual(p.acao ? ["acao", "id"] : ["id"]);
    }
  });

  it("nenhuma ação guarda rótulo: só chave e destino", () => {
    const acoes = PERGUNTAS.map((p) => p.acao).filter((a) => a !== undefined);
    expect(acoes).toHaveLength(5);
    for (const acao of acoes) {
      expect(Object.keys(acao).sort()).toEqual(["href", "id"]);
    }
  });

  it("os cinco destinos continuam aqui, e são destino e não palavra", () => {
    const porId = Object.fromEntries(
      PERGUNTAS.map((p) => p.acao)
        .filter((a) => a !== undefined)
        .map((a) => [a.id, a.href])
    );
    expect(porId.feed).toBe("/en/bets");
    expect(porId.adms).toBe("/en/tipsters");
    expect(porId.ajuda).toBe("https://jogadoresanonimos.com.br");
    expect(porId.telegram).toContain("t.me/");
    expect(porId.planilha).toContain("docs.google.com");
  });
});
