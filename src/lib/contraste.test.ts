import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  precisaDeContornoNoClaro,
  razaoDeContraste,
  SUPERFICIE_CLARA,
  TETO_DO_CONTORNO,
} from "./contraste";

/**
 * A conta de contraste que o site usa para decidir desenho (#568).
 *
 * É a quarta cópia da fórmula no repositório — o módulo diz por que as outras
 * três não dão para reaproveitar. O preço de quatro cópias é divergirem, então
 * aqui os valores de referência são os **canônicos da WCAG**, não números que
 * saíram desta implementação: `#767676` sobre branco é o cinza mais claro que
 * passa de 4,5:1, e `#595959` o que passa de 7:1. Uma cópia que erre o
 * expoente ou o ponto de corte falha nestes dois antes de falhar na tela.
 */
describe("a razão de contraste", () => {
  it("dá os extremos da escala", () => {
    expect(razaoDeContraste("#FFFFFF", "#000000")).toBeCloseTo(21, 6);
    expect(razaoDeContraste("#FFFFFF", "#FFFFFF")).toBeCloseTo(1, 6);
    expect(razaoDeContraste("#4A4A4A", "#4A4A4A")).toBeCloseTo(1, 6);
  });

  it("bate com os cinzas de referência da WCAG sobre branco", () => {
    // Os dois limiares que a própria norma usa de exemplo.
    expect(razaoDeContraste("#767676", "#FFFFFF")).toBeCloseTo(4.5422, 3);
    expect(razaoDeContraste("#595959", "#FFFFFF")).toBeCloseTo(7.0047, 3);
  });

  it("não depende da ordem dos argumentos", () => {
    expect(razaoDeContraste("#16131F", "#FFFFFF")).toBeCloseTo(
      razaoDeContraste("#FFFFFF", "#16131F"),
      12
    );
  });

  it("aceita hexadecimal em maiúscula e em minúscula", () => {
    expect(razaoDeContraste("#ffc300", "#ffffff")).toBeCloseTo(
      razaoDeContraste("#FFC300", "#FFFFFF"),
      12
    );
  });

  /**
   * O que ela recusa, e por que recusar é melhor que chutar.
   *
   * Devolver zero para cor ilegível daria contraste alto, o contorno sumiria e
   * ninguém saberia. É a lição do `checar-cores.mjs`: portão que não distingue
   * "está claro" de "não sei ler isto" dá a senha.
   */
  it.each(["#FFF", "#ffffffff", "white", "rgb(255, 255, 255)", "#GGGGGG", "", "FFFFFF"])(
    "recusa %o em vez de inventar um valor",
    (entrada) => {
      expect(() => razaoDeContraste(entrada, "#FFFFFF")).toThrow(
        /não é hexadecimal de seis dígitos/
      );
      // Também no segundo argumento: um só lado conferido deixaria metade do
      // portão aberto.
      expect(() => razaoDeContraste("#FFFFFF", entrada)).toThrow(
        /não é hexadecimal de seis dígitos/
      );
    }
  );
});

describe("o teto do contorno da pílula clara", () => {
  it("decide pelos dois lados da fronteira", () => {
    // Futamina, a mais escura das nove, e Vai de Bet, a mais clara de fora.
    expect(precisaDeContornoNoClaro("#FFEBE0")).toBe(true);
    expect(precisaDeContornoNoClaro("#FFC300")).toBe(false);
    // Branco puro sobre cartão branco: identidade, não aproximação.
    expect(precisaDeContornoNoClaro("#FFFFFF")).toBe(true);
    // E o outro extremo, que nunca precisou.
    expect(precisaDeContornoNoClaro("#000000")).toBe(false);
  });

  it("o teto é o que decide, e não um número escrito duas vezes", () => {
    // Cinza cujo contraste contra o branco cai logo abaixo e logo acima do
    // teto, derivado DO teto em vez de datilografado: se `TETO_DO_CONTORNO`
    // mudar, estas duas acompanham, e o que esta asserção mede continua a ser
    // "a função usa o teto" e não "o teto vale 1,3".
    const logoAbaixo = TETO_DO_CONTORNO - 0.05;
    const logoAcima = TETO_DO_CONTORNO + 0.05;
    const cinza = (alvo: number) => {
      for (let v = 255; v >= 0; v--) {
        const hex = `#${v.toString(16).padStart(2, "0").repeat(3).toUpperCase()}`;
        if (razaoDeContraste(hex, SUPERFICIE_CLARA) >= alvo) return hex;
      }
      throw new Error(`nenhum cinza chega a ${alvo}`);
    };
    expect(precisaDeContornoNoClaro(cinza(logoAbaixo))).toBe(true);
    expect(precisaDeContornoNoClaro(cinza(logoAcima))).toBe(false);
  });
});

/**
 * A superfície de referência é a mesma que o CSS pinta.
 *
 * `SUPERFICIE_CLARA` é a quarta cópia de um valor que já existe no
 * `globals.css`, e cópia de cor é o que o `checar:cores` existe para vigiar.
 * Este bloco faz o mesmo serviço para esta cópia, que não entra naquele portão
 * por não estar no espelho da paleta — e não entra de propósito: ver o
 * docblock de `SUPERFICIE_CLARA`.
 */
describe("a superfície contra a qual a pílula clara é medida", () => {
  const css = readFileSync("src/app/globals.css", "utf8");
  const claro = css.slice(
    css.indexOf(":root {"),
    css.indexOf(':root[data-tema="escuro"]')
  );

  const token = (nome: string) => {
    const achado = new RegExp(`--${nome}:\\s*(#[0-9A-Fa-f]{6})\\s*;`).exec(claro);
    if (!achado) {
      throw new Error(
        `--${nome} não está no bloco claro do globals.css como hexadecimal`
      );
    }
    return achado[1].toUpperCase();
  };

  it("a varredura achou o bloco claro, e não o arquivo inteiro", () => {
    // Controle positivo: `indexOf` que devolvesse -1 daria uma fatia vazia ou
    // o arquivo todo, e os tokens abaixo casariam com o bloco errado.
    expect(claro.length).toBeGreaterThan(400);
    expect(claro).not.toContain('data-tema="escuro"');
    expect(claro).toContain("--bg-card");
  });

  it("é exatamente o --bg-card do tema claro", () => {
    expect(SUPERFICIE_CLARA.toUpperCase()).toBe(token("bg-card"));
  });

  /**
   * Medido na tela ao vivo em 22/12/2026: toda pílula clara se apoia em
   * `--bg-card` ou em `--bg-soft`. Medir contra uma só delas é uma simplificação,
   * e esta asserção é o que a sustenta — as duas estão tão perto que a escolha
   * entre elas não tem como mover casa nenhuma de lado.
   */
  it("a outra superfície que a pílula toca está perto demais para mudar a conta", () => {
    const espalhamento = razaoDeContraste(token("bg-card"), token("bg-soft"));
    expect(espalhamento).toBeGreaterThan(1); // as duas são cores diferentes
    expect(espalhamento).toBeLessThan(1.05);
  });
});
