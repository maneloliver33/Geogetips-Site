import { describe, expect, it } from "vitest";
import { chaveDeCasa, monograma, normalizarTexto } from "./texto";

/**
 * É esta função que casa o nome da casa vindo da planilha com o registro das
 * 131 casas. Quem digita escreve "Betão", "BETAO" ou " betao " na mesma semana,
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

/**
 * O desenho que a pílula usa quando a casa entra sem arquivo de logo.
 *
 * Nenhuma casa do registro cai aqui hoje, e isso já foi verdade antes: treze
 * passaram por este caminho entre 13 e 21/12/2026, e saíram todas no dia em
 * que a arte delas chegou. O caminho fica porque a próxima casa sem arte vai
 * precisar dele, e casa sem arte aparece quase todo mês.
 *
 * Os testes abaixo continuam a valer com o registro vazio deste lado, porque a
 * regra é da função e não da entrada. Quem mostrou o buraco do "em" foi a
 * "Bingo em Casa": sem "em" na lista de palavras ignoradas as iniciais dela
 * saíam "BE" em vez de "BC". A casa hoje tem logo e já não passa por aqui, e o
 * teste guarda a regra na mesma.
 */
describe("monograma", () => {
  it("tira a inicial de cada palavra que conta", () => {
    expect(monograma("Aposta Ganha")).toBe("AG");
    expect(monograma("Casa de Apostas")).toBe("CA");
  });

  it("ignora as preposições e o artigo, que não são inicial de nada", () => {
    expect(monograma("Rei do Pitaco")).toBe("RP");
    expect(monograma("Gol de Bet")).toBe("GB");
    expect(monograma("Sorte na Bet")).toBe("SB");
    expect(monograma("Esportes da Sorte")).toBe("ES");
    expect(monograma("Bingo em Casa")).toBe("BC");
  });

  it("corta também na barra, que separa duas marcas no mesmo nome", () => {
    // "Fla / Ganhei" é uma entrada só no registro, com as duas marcas.
    expect(monograma("Fla / Ganhei")).toBe("FG");
  });

  it("nome de uma palavra só devolve uma letra", () => {
    // De propósito: a saída de duas iniciais existe para separar palavras, e
    // aqui não há o que separar. O nome vem escrito por extenso ao lado.
    expect(monograma("Betano")).toBe("B");
    expect(monograma("KTO")).toBe("K");
    expect(monograma("99play")).toBe("9");
  });

  it("sobe a caixa, venha o nome como vier da planilha", () => {
    expect(monograma("aposta ganha")).toBe("AG");
    expect(monograma("bingo em casa")).toBe("BC");
  });

  it("o nome que é só preposição não quebra", () => {
    // Não existe casa assim, mas a coluna CASA é texto livre do parser do bot:
    // o que chega aqui não é escolhido por nós. Antes de cair no `slice`, o
    // ramo de duas iniciais leria `palavras[0][0]` de uma lista vazia.
    expect(monograma("de")).toBe("D");
    expect(monograma("")).toBe("");
  });
});
