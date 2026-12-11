import { describe, expect, it, vi } from "vitest";
import {
  aplicarAtraso,
  ehGrupo,
  GRUPO_PADRAO,
  grupoDoId,
  urlExterna,
  grupoParaEndereco,
  ultimoDiaVisivel,
} from "./grupos";
import type { BetItem } from "./types";

/** "Hoje" é 21/09/2026. */
const REF = new Date("2026-09-21T15:00:00-03:00");

function aposta(data: string): BetItem {
  return {
    id: data,
    data,
    esporte: "Futebol",
    tipster: "Manel",
    partida: "A x B",
    tip: "Over 2.5",
    casa: "Bet365",
    odd: 2,
    valor: 100,
    unidades: 1,
    resultado: "GREEN",
    lucro: 100,
  };
}

describe("grupos", () => {
  it("o gratuito é o padrão e não tem atraso; o Sigma tem três dias", () => {
    expect(GRUPO_PADRAO).toBe("gratis");
    expect(grupoDoId("gratis").atrasoDias).toBe(0);
    // O nome saiu daqui na #171: o catálogo de dados guarda só o `id` e o
    // atraso, e os rótulos estão em `src/texto/grupos.ts`, com teste próprio.
    expect(grupoDoId("sigma")).toEqual({ id: "sigma", atrasoDias: 3 });
  });

  it("reconhece só os grupos que existem", () => {
    expect(ehGrupo("sigma")).toBe(true);
    expect(ehGrupo("vip")).toBe(false);
    expect(ehGrupo(undefined)).toBe(false);
  });

  it("o padrão não vai para o endereço", () => {
    expect(grupoParaEndereco("gratis")).toBe("");
    expect(grupoParaEndereco("sigma")).toBe("sigma");
  });
});

describe("atraso público", () => {
  it("com três dias, no dia 21 aparece até o dia 18", () => {
    expect(ultimoDiaVisivel(3, REF)).toBe(Date.UTC(2026, 8, 18));
  });

  it("tira do recorte o que ainda está dentro do atraso", () => {
    const visiveis = aplicarAtraso(
      [
        aposta("21/09/2026"),
        aposta("19/09/2026"),
        aposta("18/09/2026"),
        aposta("01/09/2026"),
        aposta("30/12/2026"),
        aposta("—"),
      ],
      3,
      REF
    );
    expect(visiveis.map((b) => b.data)).toEqual(["18/09/2026", "01/09/2026"]);
  });

  // Aposta de amanhã, lançada hoje, também espera: a data é a do jogo.
  it("aposta com data futura nunca aparece antes da hora", () => {
    expect(aplicarAtraso([aposta("22/09/2026")], 3, REF)).toEqual([]);
  });

  it("sem atraso, devolve tudo como veio", () => {
    const todas = [aposta("21/09/2026"), aposta("—")];
    expect(aplicarAtraso(todas, 0, REF)).toEqual(todas);
  });
});

describe("urlExterna", () => {
  // A saída de teste do vitest 5 não imprime `console` em modo não interativo,
  // então o aviso só é conferido por espão. Sem isto, "reclama no log" seria
  // outra declaração sem prova — que é o defeito que a #331 registra.
  function comEspiao<T>(corpo: () => T): { valor: T; avisos: string[] } {
    const avisos: string[] = [];
    const espiao = vi.spyOn(console, "warn").mockImplementation((...partes) => {
      avisos.push(partes.join(" "));
    });
    try {
      return { valor: corpo(), avisos };
    } finally {
      espiao.mockRestore();
    }
  }

  it("o endereço bem formado atravessa inteiro, e em silêncio", () => {
    const { valor, avisos } = comEspiao(() => urlExterna("https://prop.ag/sigma", "VAR"));
    expect(valor).toBe("https://prop.ag/sigma");
    expect(avisos, "reclamou de valor que estava certo").toEqual([]);
  });

  it("sem esquema, completa e avisa nomeando a variável", () => {
    const { valor, avisos } = comEspiao(() =>
      urlExterna("prop.ag/sigma", "NEXT_PUBLIC_SIGMA_URL")
    );
    // Era o defeito: isto ia cru para o href e virava /en/prop.ag/sigma.
    expect(valor).toBe("https://prop.ag/sigma");
    expect(avisos).toHaveLength(1);
    expect(avisos[0]).toContain("NEXT_PUBLIC_SIGMA_URL");
    expect(avisos[0]).toContain("sem esquema");
  });

  it("espaço em volta sai, e não conta como valor torto", () => {
    const { valor, avisos } = comEspiao(() =>
      urlExterna("  https://prop.ag/sigma  ", "VAR")
    );
    expect(valor).toBe("https://prop.ag/sigma");
    expect(avisos).toEqual([]);
  });

  it("vazio e ausente devolvem vazio, calados: a variável é opcional", () => {
    for (const bruto of ["", "   ", undefined]) {
      const { valor, avisos } = comEspiao(() => urlExterna(bruto, "VAR"));
      expect(valor, `"${bruto}" devia virar vazio`).toBe("");
      expect(avisos, `"${bruto}" não é erro de digitação`).toEqual([]);
    }
  });

  it("esquema que não serve a href público é recusado, com aviso", () => {
    for (const bruto of ["javascript:alert(1)", "data:text/html,oi", "ftp://prop.ag"]) {
      const { valor, avisos } = comEspiao(() => urlExterna(bruto, "VAR"));
      expect(valor, `"${bruto}" devia ser recusado`).toBe("");
      expect(avisos.join(" "), `"${bruto}" passou calado`).toContain("VAR");
    }
  });

  it("sem domínio é recusado: é o que sobra de caixa apagada pela metade", () => {
    for (const bruto of ["https://", "http://"]) {
      const { valor, avisos } = comEspiao(() => urlExterna(bruto, "VAR"));
      expect(valor, `"${bruto}" devia ser recusado`).toBe("");
      expect(avisos.join(" "), `"${bruto}" passou calado`).toContain("VAR");
    }
  });

  it("barra a mais no esquema vira domínio, como no navegador", () => {
    // `https:///caminho` normaliza para host `caminho` pela especificação de
    // URL — é o que o navegador faria com esse `href`. Aceitar mantém o site e
    // o navegador dizendo a mesma coisa, que vale mais do que acertar a
    // intuição de quem digitou. Conferido porque é contraintuitivo, e eu
    // escrevi o teste esperando recusa antes de medir.
    const { valor } = comEspiao(() => urlExterna("https:///caminho", "VAR"));
    expect(valor).toBe("https://caminho");
  });

  it("host com porta e sem esquema é recusado, e isso é decisão", () => {
    // `prop.ag:8080/x` tem esquema `prop.ag:` pela especificação de URL, então
    // cai na recusa. É o lado seguro de uma entrada ambígua: completar daria
    // `https://prop.ag:8080/x`, que pode não ser o que a pessoa quis, e o
    // aviso nomeia a variável para ela escrever o endereço inteiro.
    const { valor, avisos } = comEspiao(() => urlExterna("prop.ag:8080/x", "VAR"));
    expect(valor).toBe("");
    expect(avisos).toHaveLength(1);
  });

  it("a barra final sai, como em enderecoDoSite", () => {
    const { valor } = comEspiao(() => urlExterna("https://prop.ag/sigma/", "VAR"));
    expect(valor).toBe("https://prop.ag/sigma");
  });

  it("o botão só aparece com valor que vira href absoluto", () => {
    // O contrato que `Telegram.tsx` usa: `URL_LISTA_DE_ESPERA &&`. Tudo o que a
    // peneira recusa tem de ser falso para aquele guarda.
    for (const bruto of ["", "javascript:alert(1)", "http://"]) {
      const { valor } = comEspiao(() => urlExterna(bruto, "VAR"));
      expect(Boolean(valor), `"${bruto}" deixaria o botão aparecer`).toBe(false);
    }
  });
});
