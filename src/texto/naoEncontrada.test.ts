import { IDIOMA_PADRAO } from "@/lib/caminhos";
import { describe, expect, it } from "vitest";
import { textoDaPaginaNaoEncontrada } from "./naoEncontrada";

/**
 * A trava do 404 (#127).
 *
 * Três destas entradas têm testemunha no `e2e/celular-e-visual.spec.ts`: o
 * título, o cabeçalho e o "Back to home". As outras seis — uma frase por
 * atalho — não têm nenhuma, e é aqui que elas ficam presas.
 */

const N = textoDaPaginaNaoEncontrada(IDIOMA_PADRAO);

describe("texto do 404", () => {
  it("é o que a tela diz", () => {
    expect(N.titulo).toBe("Page not found");
    expect(N.selo).toBe("Error 404");
    expect(N.cabecalho).toBe("This page does not exist.");
    expect(N.texto).toBe(
      "The address may have changed, or the link that brought you here is wrong. The numbers are all still where they were — just pick where to start."
    );
    expect(N.atalhos.aria).toBe("Site shortcuts");
    expect(N.voltar).toBe("Back to home");
  });

  it("cada atalho tem a sua frase, e nenhuma se repete", () => {
    const frases = [
      N.atalhos.painel,
      N.atalhos.apostas,
      N.atalhos.historico,
      N.atalhos.adms,
      N.atalhos.estatisticas,
      N.atalhos.perguntas,
    ];
    expect(frases).toEqual([
      "Profit, ROI and bankroll over time",
      "The feed, day by day",
      "Every month side by side",
      "Each tipster's result",
      "By sport and by bookmaker",
      "How each number is calculated",
    ]);

    // Copiar e colar uma entrada é o jeito mais fácil de dois atalhos passarem
    // a dizer a mesma coisa, e isso não quebra nada nem aparece num diff curto.
    expect(new Set(frases).size).toBe(frases.length);
  });
});
