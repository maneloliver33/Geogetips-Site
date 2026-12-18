import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { FUSO_DO_DADO, dataDoDado, diaCivil, limiteEmDias } from "./janela-de-dias.mjs";

/**
 * A janela de dias da suíte de tela (#542).
 *
 * O que está sob prova é o que o defeito original fazia: a janela encolher de
 * três dias para dois conforme a hora do dia. Por isso as provas fixam
 * instantes dos **dois lados** da meia-noite de São Paulo, em vez de
 * argumentarem sobre fusos.
 *
 * Os instantes estão em UTC com o `Z` explícito: escritos sem ele, seriam
 * lidos no fuso de quem corre a bateria, e a prova mediria coisa diferente em
 * cada máquina — que é o defeito que ela existe para apanhar.
 */

/** 18/12/2026, 23h30 em São Paulo — ainda dia 18 lá, já dia 19 em Tóquio. */
const ANTES_DA_MEIA_NOITE = new Date("2026-12-19T02:30:00Z");

/** 19/12/2026, 00h30 em São Paulo — dia 19 nos dois. */
const DEPOIS_DA_MEIA_NOITE = new Date("2026-12-19T03:30:00Z");

describe("a janela de dias, contada no fuso do dado", () => {
  it("o dia civil é o de São Paulo, e não o do processo", () => {
    // Às 02h30 UTC o Japão já virou o dia e São Paulo não. Era exatamente
    // nessa faixa que a janela de três dias passava a valer para dois.
    expect(diaCivil(ANTES_DA_MEIA_NOITE)).toEqual([2026, 12, 18]);
    expect(diaCivil(DEPOIS_DA_MEIA_NOITE)).toEqual([2026, 12, 19]);
  });

  it("a janela de três dias é sempre três dias, de um lado e do outro", () => {
    // O coração da #542. Antes, estes dois davam limites com um dia de
    // diferença entre si quando lidos no relógio de Tóquio, e a asserção da
    // suíte ficava mais frouxa sem nunca ficar vermelha.
    const tresAntes = limiteEmDias(3, ANTES_DA_MEIA_NOITE);
    const tresDepois = limiteEmDias(3, DEPOIS_DA_MEIA_NOITE);

    expect(tresAntes, "o limite deixou de ser 15/12 às 23h30 de São Paulo").toBe(
      dataDoDado("15/12/2026")
    );
    expect(tresDepois, "o limite deixou de ser 16/12 às 00h30 de São Paulo").toBe(
      dataDoDado("16/12/2026")
    );

    const UM_DIA = 24 * 60 * 60 * 1000;
    expect(
      tresDepois - tresAntes,
      "a janela mexeu-se mais de um dia ao cruzar a meia-noite"
    ).toBe(UM_DIA);
  });

  it("uma aposta de hoje fica fora da janela, e uma de quatro dias fica dentro", () => {
    // A afirmação que a suíte faz de verdade: a API não entrega aposta dentro
    // do atraso. Medida aqui contra as duas pontas, para que o sentido da
    // comparação não possa inverter-se sem ninguém ver.
    const limite = limiteEmDias(3, ANTES_DA_MEIA_NOITE);

    expect(dataDoDado("18/12/2026") <= limite, "aposta de hoje passou a caber").toBe(
      false
    );
    expect(
      dataDoDado("15/12/2026") <= limite,
      "aposta de três dias deixou de caber"
    ).toBe(true);
    expect(
      dataDoDado("14/12/2026") <= limite,
      "aposta de quatro dias deixou de caber"
    ).toBe(true);
  });

  it("nenhuma das contas depende do fuso de quem corre", () => {
    // Controle: as duas funções devolvem instantes em UTC, e `Date.UTC` não
    // olha para o `TZ`. Se alguém trocar por `new Date(a, m - 1, d)`, este
    // número muda em toda máquina que não esteja em UTC.
    expect(dataDoDado("01/01/2026")).toBe(Date.UTC(2026, 0, 1));
    expect(new Date(dataDoDado("01/01/2026")).toISOString()).toBe(
      "2026-01-01T00:00:00.000Z"
    );
  });

  it("o fuso está escrito, e é o do dado", () => {
    // A suíte corre com três relógios de propósito. Qual deles vale aqui tem
    // de estar no código, e não herdado do ambiente.
    expect(FUSO_DO_DADO).toBe("America/Sao_Paulo");
  });

  it("a prova de tela usa estas contas, e não as suas próprias", () => {
    // Varredura de fonte porque executar o spec pediria a suíte inteira. O que
    // isto impede é a conta certa ficar aqui enquanto o spec volta a montar a
    // dele — que foi o estado que a #542 descreve.
    const fonte = readFileSync("e2e/grupos.spec.ts", "utf8");

    expect(fonte, "o spec deixou de importar a janela medida").toContain(
      'from "../scripts/janela-de-dias.mjs"'
    );
    expect(fonte, "o spec voltou a montar data com o fuso do processo").not.toMatch(
      /new Date\(\s*a\s*,\s*m\s*-\s*1\s*,\s*d\s*\)/
    );
    expect(fonte, "o spec voltou a usar setHours para achar a meia-noite").not.toContain(
      "setHours(0, 0, 0, 0)"
    );
  });
});
