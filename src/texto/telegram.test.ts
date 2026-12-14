import { IDIOMA_PADRAO } from "@/lib/caminhos";
import { describe, expect, it } from "vitest";
import { textoDoTelegram } from "./telegram";

/**
 * A trava do bloco do Telegram (#127).
 *
 * Os textos esperados foram lidos do site rodando, antes da extração: seis
 * retratos do `body` inteiro — a home em quatro larguras e a tela de apostas
 * em duas —, com o texto, os atributos e a estrutura de cada um.
 *
 * O `body`, e não o `main`, porque o botão mora no cabeçalho. As quatro
 * larguras caem dos dois lados dos cortes em que o rótulo curto aparece e
 * some.
 */

const T = textoDoTelegram(IDIOMA_PADRAO);

describe("texto do Telegram", () => {
  it("o botão tem um rótulo inteiro e um curto, e os dois moram juntos", () => {
    expect(T.botao).toBe("Join the free group");
    expect(T.botaoCurto).toBe("Join free");
    // São o mesmo botão: o curto é o que cabe no cabeçalho. Se um dia
    // deixarem de falar da mesma coisa, é defeito, não escolha.
    expect(T.botaoCurto.length).toBeLessThan(T.botao.length);
  });

  it("a faixa de conversão sai como a tela escrevia", () => {
    expect(T.secao.selo).toBe("Free group");
    expect(T.secao.titulo).toEqual(["The numbers are open.", "So is the group."]);
    expect(T.secao.texto).toBe(
      "Everything you see on this site comes from the same tips that are sent on " +
        "the channel. Join, follow along for a few days and check the results in the " +
        "spreadsheet before deciding anything."
    );
    expect(T.secao.planilha).toBe("Check the spreadsheet");
    expect(T.secao.rodape).toBe(
      "@vemproGeogeTips · spreadsheet open in read-only mode · 18+"
    );
  });

  it("as três promessas saem na ordem em que a faixa as lista", () => {
    expect(T.secao.beneficios).toEqual([
      "The tips arrive on Telegram, the moment they go out",
      "Every bet becomes a row in the spreadsheet — including the ones that go red",
      "Free to join, no sign-up",
    ]);
  });

  it("a chamada da lista de espera recebe o nome do grupo de fora", () => {
    // O nome vem do catálogo de `lib/grupos.ts`, que é da #151.
    expect(T.secao.listaDeEspera("GeogeTips - Sigma")).toBe(
      "GeogeTips - Sigma, our paid group, is coming soon."
    );
    expect(T.secao.entrarNaLista).toBe("Join the waiting list");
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
    varrer(T, "telegram");
    expect(sobrando).toEqual([]);
  });
});
