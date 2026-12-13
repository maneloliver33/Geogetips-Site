import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { MODO_PADRAO, modoGuardado } from "./modoDeValor";
import { valorDaChave } from "./preferencias";

const CHAVE = "geogetips:modo-valor";

describe("o que um evento storage diz sobre uma chave", () => {
  it("evento de outra chave não é desta", () => {
    expect(valorDaChave(CHAVE, { key: "geogetips:tema", newValue: "escuro" })).toBeNull();
  });

  it("evento da chave entrega o valor novo", () => {
    expect(valorDaChave(CHAVE, { key: CHAVE, newValue: "dinheiro" })).toEqual({
      valor: "dinheiro",
    });
  });

  it("chave removida entrega valor nulo, e não é descartada", () => {
    // `removeItem` chega com `newValue: null`. Quem ouve tem de voltar ao
    // padrão, e não ficar com o que estava na tela.
    expect(valorDaChave(CHAVE, { key: CHAVE, newValue: null })).toEqual({ valor: null });
  });

  it("localStorage.clear() fala por TODAS as chaves", () => {
    // É o defeito da #244, e o motivo de esta função existir. O navegador manda
    // `key: null` porque sumiram todas; os dois ouvintes do site abriam com
    // `if (e.key !== CHAVE) return;` e mandavam esse evento embora — então a
    // outra aba seguia com a preferência antiga na tela e nada guardado atrás
    // dela.
    const limpou = { key: null, newValue: null };

    expect(valorDaChave(CHAVE, limpou)).toEqual({ valor: null });
    expect(valorDaChave("geogetips:unidade", limpou)).toEqual({ valor: null });
    expect(valorDaChave("geogetips:tema", limpou)).toEqual({ valor: null });
  });

  it("a comparação antiga descartaria o clear(), e é o que mudou", () => {
    // O controle positivo desta trava: mostra que o caso novo é mesmo o que a
    // forma antiga perdia. Sem ele, os quatro testes acima passariam com uma
    // implementação que só trocou de nome.
    const limpou = { key: null, newValue: null } as const;

    expect(limpou.key !== CHAVE, "a forma antiga saía aqui").toBe(true);
    expect(valorDaChave(CHAVE, limpou), "a forma nova não sai").not.toBeNull();
  });
});

describe("o modo de valor guardado", () => {
  it("os dois valores válidos voltam como vieram", () => {
    expect(modoGuardado("unidade")).toBe("unidade");
    expect(modoGuardado("dinheiro")).toBe("dinheiro");
  });

  it("qualquer outra coisa volta no padrão", () => {
    for (const bruto of [null, "", "Dinheiro", "money", "0", "undefined"]) {
      expect(modoGuardado(bruto), `"${bruto}" devia cair no padrão`).toBe(MODO_PADRAO);
    }
  });

  it("o padrão é a unidade, que é como o canal publica", () => {
    expect(MODO_PADRAO).toBe("unidade");
  });
});

describe("os ouvintes de outra aba não voltam à comparação antiga", () => {
  // Trava sobre ESTRUTURA de código, não sobre prosa: procura a forma
  // `e.key !== …` nos dois arquivos que ouvem `storage`. É ela que descartava o
  // `clear()`, e é ela que `valorDaChave` existe para substituir.
  const OUVINTES = ["src/hooks/useUnidade.tsx", "src/components/BotaoTema.tsx"];

  function codigoSemComentario(arquivo: string) {
    return readFileSync(arquivo, "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/^[ \t]*\/\/.*$/gm, "");
  }

  it("os dois arquivos existem e chamam valorDaChave", () => {
    // Controle positivo: sem isto, a trava abaixo passaria com os arquivos
    // renomeados, apagados ou sem ouvinte nenhum.
    for (const arquivo of OUVINTES) {
      expect(
        codigoSemComentario(arquivo),
        `${arquivo} parou de usar a peneira`
      ).toContain("valorDaChave(");
    }
  });

  it("nenhum deles compara a chave por desigualdade", () => {
    for (const arquivo of OUVINTES) {
      expect(
        codigoSemComentario(arquivo),
        `${arquivo} voltou a descartar o clear()`
      ).not.toMatch(/e\.key\s*!==/);
    }
  });
});

describe("a unidade guardada passa pela faixa do campo", () => {
  // Trava sobre ESTRUTURA de código, como a de cima e pelo mesmo motivo: o
  // `useUnidade.tsx` não é alcançável por teste de unidade (o vitest não
  // parseia `.tsx` com `jsx: "preserve"`), e os caminhos que leem a chave vivem
  // lá dentro.
  const HOOK = "src/hooks/useUnidade.tsx";

  function codigo() {
    return readFileSync(HOOK, "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/^[ \t]*\/\/.*$/gm, "");
  }

  it("os quatro caminhos que mexem na unidade chamam a mesma peneira", () => {
    // Quatro, medidos: leitura inicial, troca de moeda, ouvinte de outra aba e
    // `definirUnidade`. Eram guardas datilografadas como `valido(n)`, que
    // aceitava qualquer número positivo (#243).
    //
    // O número é exato de propósito. Com "pelo menos três" a trava passava
    // calada quando um caminho deixava de medir — conferido tirando a peneira
    // de `definirUnidade`: só a asserção de baixo ficava vermelha.
    const chamadas = codigo().match(/unidadeNaFaixa\(/g) ?? [];
    expect(chamadas.length, "um caminho da unidade deixou de medir a faixa").toBe(4);
  });

  it("não sobrou guarda caseira de unidade no hook", () => {
    expect(codigo(), "a guarda antiga voltou: aceita qualquer positivo").not.toMatch(
      /Number\.isFinite\([^)]*\)\s*&&\s*\w+\s*>\s*0/
    );
  });
});
