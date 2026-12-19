import { describe, expect, it } from "vitest";
import { chaveDeCasa, normalizarTexto } from "./texto";

/**
 * É esta função que casa o nome da casa vindo da planilha com o registro das
 * 103 logos. Quem digita escreve "Betão", "BETAO" ou " betao " na mesma semana,
 * e as três precisam encontrar a mesma pílula — senão a casa aparece em cinza,
 * sem logo, como se fosse desconhecida.
 */
describe("normalizarTexto", () => {
  it("ignora caixa", () => {
    expect(normalizarTexto("BET365")).toBe(normalizarTexto("bet365"));
  });

  it("ignora acento", () => {
    expect(normalizarTexto("Betão")).toBe("betao");
    expect(normalizarTexto("Esportes da Sorte é")).toBe("esportes da sorte e");
  });

  it("ignora espaço nas pontas", () => {
    expect(normalizarTexto("  Betano  ")).toBe("betano");
  });

  it("junta as três coisas", () => {
    expect(normalizarTexto("  BETÃO ")).toBe(normalizarTexto("betao"));
  });

  it("preserva o espaço do meio, que faz parte do nome", () => {
    // "Aposta Ganha" e "ApostaGanha" são casas diferentes no registro.
    expect(normalizarTexto("Aposta Ganha")).toBe("aposta ganha");
  });

  it("aguenta texto vazio", () => {
    expect(normalizarTexto("")).toBe("");
    expect(normalizarTexto("   ")).toBe("");
  });
});

/**
 * A chave que agrupa casa de apostas. Existe porque `CASA` é texto livre que o
 * parser do OddLoggerBot adivinha: a mesma casa chega `Br365` e `BR365` na
 * mesma aba da planilha. Antes da #289 só quem **mostrava** a casa usava esta
 * chave, e quem **somava** usava o texto cru — então a pílula acertava e o
 * ranking listava a mesma casa duas vezes.
 */
describe("chaveDeCasa", () => {
  it("junta as grafias que só diferem em caixa", () => {
    expect(chaveDeCasa("Br365")).toBe(chaveDeCasa("BR365"));
  });

  it("junta as que só diferem em acento", () => {
    expect(chaveDeCasa("Betão")).toBe(chaveDeCasa("Betao"));
  });

  it("junta as que só diferem em espaço, inclusive no meio", () => {
    // Aqui ela vai além da `normalizarTexto`, que preserva o espaço do meio:
    // o registro das casas sempre casou "Vai de Bet" com "VaideBet".
    expect(chaveDeCasa("Vai de Bet")).toBe(chaveDeCasa("VaideBet"));
    expect(chaveDeCasa("  Betano  ")).toBe(chaveDeCasa("Betano"));
  });

  it("não junta casas diferentes", () => {
    expect(chaveDeCasa("Betano")).not.toBe(chaveDeCasa("Bet365"));
    expect(chaveDeCasa("Aposta Ganha")).not.toBe(chaveDeCasa("Aposta Tudo"));
  });

  it("devolve vazio para célula vazia, que é o balde de quem não tem casa", () => {
    expect(chaveDeCasa("")).toBe("");
    expect(chaveDeCasa("   ")).toBe("");
  });
});
