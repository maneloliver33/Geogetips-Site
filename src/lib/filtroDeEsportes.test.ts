import { describe, expect, it } from "vitest";
import {
  canonizarEsportes,
  chaveDoEsporteDaAposta,
  esportesMarcados,
  esportesParaFiltro,
} from "./filtroDeEsportes";

/**
 * O filtro de esporte de `/bets`, provado com os valores da planilha.
 *
 * As grafias daqui são as que a API devolveu em 13/12/2026, aba Dezembro26,
 * 1499 apostas: `Basquete` (878), `NFL` (373), `Futebol` (141), `NHL` (102),
 * `MMA` (4) e `Boxe` (1). As duas últimas caem na mesma regra `luta` e saem na
 * tela como "MMA / Fighting" — era a linha repetida da #426.
 *
 * `Outros` é da aba Abril26 (23 apostas), e é o caso que não pode ser unido
 * com ninguém: valor sem regra fica como está, porque é dado e não rótulo.
 */

const DEZEMBRO = [
  ...Array(878).fill("Basquete"),
  ...Array(373).fill("NFL"),
  ...Array(141).fill("Futebol"),
  ...Array(102).fill("NHL"),
  ...Array(4).fill("MMA"),
  "Boxe",
];

describe("uma opção por esporte, e não uma por grafia", () => {
  it("as duas grafias da mesma luta viram uma opção só", () => {
    const { opcoes, contagem } = esportesParaFiltro(DEZEMBRO);

    expect(opcoes).toHaveLength(5);
    expect(opcoes).toContain("MMA");
    expect(opcoes).not.toContain("Boxe");
    // A contagem é a soma das duas, e não a da grafia que ficou.
    expect(contagem.get("MMA")).toBe(5);
  });

  it("a opção é a grafia mais frequente", () => {
    const { opcoes } = esportesParaFiltro(["Boxe", "Boxe", "Boxe", "MMA", "MMA"]);

    expect(opcoes).toEqual(["Boxe"]);
  });

  it("empate desempata pela ordem alfabética, e não pela ordem de chegada", () => {
    const primeiro = esportesParaFiltro(["MMA", "Boxe"]).opcoes;
    const segundo = esportesParaFiltro(["Boxe", "MMA"]).opcoes;

    // A ordem das apostas muda a cada leitura da planilha; a opção, não.
    expect(primeiro).toEqual(["Boxe"]);
    expect(segundo).toEqual(["Boxe"]);
  });

  it("esporte vazio e ausente não viram opção", () => {
    const { opcoes } = esportesParaFiltro(["Futebol", "", "   ", undefined]);

    expect(opcoes).toEqual(["Futebol"]);
  });

  it("os outros esportes continuam separados", () => {
    const { contagem } = esportesParaFiltro(DEZEMBRO);

    expect(contagem.get("Basquete")).toBe(878);
    expect(contagem.get("NFL")).toBe(373);
    expect(contagem.get("Futebol")).toBe(141);
    expect(contagem.get("NHL")).toBe(102);
  });

  it("valor sem regra fica com opção própria, e não cai num balaio", () => {
    const { opcoes, contagem } = esportesParaFiltro([
      ...Array(23).fill("Outros"),
      "Cricket",
      "Futebol",
    ]);

    expect(opcoes).toContain("Outros");
    expect(opcoes).toContain("Cricket");
    expect(contagem.get("Outros")).toBe(23);
    expect(contagem.get("Cricket")).toBe(1);
  });

  it("valor sem regra ainda une as grafias do mesmo texto", () => {
    const { opcoes, contagem } = esportesParaFiltro(["Outros", "outros", "OUTROS"]);

    expect(opcoes).toHaveLength(1);
    expect(contagem.get(opcoes[0])).toBe(3);
  });
});

describe("o recorte compara por chave", () => {
  it("marcar a opção traz as duas grafias", () => {
    const marcados = esportesMarcados(["MMA"]);

    expect(marcados.has(chaveDoEsporteDaAposta("MMA"))).toBe(true);
    expect(marcados.has(chaveDoEsporteDaAposta("Boxe"))).toBe(true);
    expect(marcados.has(chaveDoEsporteDaAposta("Futebol"))).toBe(false);
  });

  it("lista vazia devolve conjunto vazio, e não 'tudo'", () => {
    expect(esportesMarcados([]).size).toBe(0);
  });

  it("aposta sem esporte não entra num recorte de esporte", () => {
    const marcados = esportesMarcados(["MMA"]);

    expect(marcados.has(chaveDoEsporteDaAposta(undefined))).toBe(false);
    expect(marcados.has(chaveDoEsporteDaAposta("  "))).toBe(false);
  });

  it("valor sem regra só casa com ele mesmo", () => {
    const marcados = esportesMarcados(["Outros"]);

    expect(marcados.has(chaveDoEsporteDaAposta("outros"))).toBe(true);
    expect(marcados.has(chaveDoEsporteDaAposta("Cricket"))).toBe(false);
  });
});

describe("a seleção vinda do endereço", () => {
  it("um link antigo com a outra grafia aparece marcado", () => {
    expect(canonizarEsportes(["Boxe"], ["MMA", "Futebol"])).toEqual(["MMA"]);
  });

  it("as duas grafias no mesmo endereço viram uma", () => {
    expect(canonizarEsportes(["MMA", "Boxe"], ["MMA", "Futebol"])).toEqual(["MMA"]);
  });

  it("esporte que não está na lista fica como veio", () => {
    expect(canonizarEsportes(["Cricket"], ["MMA"])).toEqual(["Cricket"]);
  });

  it("devolve a MESMA lista quando nada muda", () => {
    // Identidade, e não igualdade: quem chama isto de dentro de um `useEffect`
    // com `setState` entraria em laço infinito com um array novo a cada volta.
    const atual = ["MMA", "Futebol"];

    expect(canonizarEsportes(atual, ["MMA", "Futebol"])).toBe(atual);
    expect(canonizarEsportes([], ["MMA"])).toHaveLength(0);
  });
});
