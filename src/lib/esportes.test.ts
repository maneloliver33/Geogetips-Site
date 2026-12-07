import { describe, expect, it } from "vitest";
import { type ChaveDeEsporte, chaveDoEsporte } from "./esportes";

/**
 * O catálogo de esportes, que até a #274 não tinha como ser testado (#225).
 *
 * Ele morava em `components/SportBadge.tsx`, e o `vitest` não consegue importar
 * um `.tsx`: o `tsconfig.json` tem `"jsx": "preserve"`, que é o que o Next
 * pede, e a importação morre no analisador antes da primeira asserção. Onze
 * regras casadas por pedaço de palavra, **em ordem**, sem guarda nenhuma.
 *
 * O que a suíte de tela alcança são três rótulos — o mock escreve Futebol, NBA
 * e Tênis. Os outros oito nunca apareceram em retrato nenhum.
 *
 * Aqui se testa a metade que **compara**. A que se **lê** está em
 * `src/texto/selos.test.ts`, junto do dicionário.
 */

/**
 * Um valor por chave, no formato em que a planilha escreve.
 *
 * Os cinco primeiros são o que a planilha de verdade escreve hoje: `Setembro26`
 * tem Futebol (949), NFL (299), Tênis (52), MMA (3) e F1 (1), contados na #248.
 * `NBA` é do mock. Os cinco últimos não aparecem em dado nenhum que o projeto
 * tenha visto, e é por isso que precisam de teste.
 *
 * Esta lista cobre as onze **chaves**; a de baixo cobre os 44 **padrões**. São
 * trabalhos diferentes: aqui entra o valor com acento, caixa e sobra de texto
 * como a célula traz, e é o que confere a normalização.
 */
const UM_POR_CHAVE: Array<[string, ChaveDeEsporte]> = [
  ["Futebol", "futebol"],
  ["NFL", "nfl"],
  ["Tênis", "tenis"],
  ["MMA", "luta"],
  ["F1", "formula1"],
  ["NBA", "basquete"],
  ["Corrida de Cavalos", "turfe"],
  ["CS2", "esports"],
  ["Vôlei", "volei"],
  ["NHL", "nhl"],
  ["MLB", "mlb"],
];

/**
 * Os 44 padrões do catálogo, um a um.
 *
 * Com só um valor por chave, **31 dos 44 padrões podiam ser apagados sem um
 * vermelho**: a regra sobrevive com um padrão só, e a asserção da chave
 * continua passando. Apagar "galope", "wta" ou "dota" é perder esporte em tela
 * sem nada reclamar, e era o buraco que sobrava depois da #274.
 *
 * **Escrita à mão de propósito.** A primeira versão desta lista era derivada da
 * fonte, lendo `REGRAS` do arquivo — e não servia para nada: apagar um padrão
 * apaga também a linha que o cobriria, e o teste segue verde. Uma lista
 * derivada só prova que o catálogo é coerente consigo mesmo.
 *
 * Medido: os 44 caem na própria regra, nenhum é sombreado por regra anterior.
 * Entra padrão novo? Entra linha nova aqui.
 */
const CADA_PADRAO: Array<[string, ChaveDeEsporte]> = [
  ["corrida de cavalo", "turfe"],
  ["turfe", "turfe"],
  ["jockey", "turfe"],
  ["galope", "turfe"],
  ["futebol americano", "nfl"],
  ["nfl", "nfl"],
  ["futebol", "futebol"],
  ["soccer", "futebol"],
  ["football", "futebol"],
  ["nba", "basquete"],
  ["basquete", "basquete"],
  ["basket", "basquete"],
  ["ncaa", "basquete"],
  ["tenis", "tenis"],
  ["tennis", "tenis"],
  ["atp", "tenis"],
  ["wta", "tenis"],
  ["esports", "esports"],
  ["e-sports", "esports"],
  ["cs2", "esports"],
  ["csgo", "esports"],
  ["counter", "esports"],
  ["lol", "esports"],
  ["league of legends", "esports"],
  ["valorant", "esports"],
  ["dota", "esports"],
  ["mma", "luta"],
  ["ufc", "luta"],
  ["boxe", "luta"],
  ["boxing", "luta"],
  ["luta", "luta"],
  ["volei", "volei"],
  ["volleyball", "volei"],
  ["hoquei", "nhl"],
  ["hockey", "nhl"],
  ["nhl", "nhl"],
  ["beisebol", "mlb"],
  ["baseball", "mlb"],
  ["mlb", "mlb"],
  ["f1", "formula1"],
  ["formula", "formula1"],
  ["nascar", "formula1"],
  ["automobilismo", "formula1"],
  ["corrida", "formula1"],
];

describe("chaveDoEsporte", () => {
  it.each(UM_POR_CHAVE)("%s casa a regra de %s", (valor, chave) => {
    expect(chaveDoEsporte(valor)).toBe(chave);
  });

  it.each(CADA_PADRAO)("o padrão %s é da regra de %s", (padrao, chave) => {
    expect(chaveDoEsporte(padrao)).toBe(chave);
  });

  it("as onze regras continuam alcançáveis", () => {
    // A lista acima tem um valor por chave; se uma regra for apagada, a chave
    // dela some daqui. O tipo não pega isso: `ChaveDeEsporte` continua válida
    // mesmo sem regra nenhuma que a produza — medido na #274, apagando a regra
    // de `volei` e vendo o `tsc` sair em zero.
    const chaves = new Set(UM_POR_CHAVE.map(([valor]) => chaveDoEsporte(valor)));
    expect(chaves.size).toBe(11);
    expect(chaves.has(undefined)).toBe(false);
  });

  it("os 44 padrões são 44, e cada chave tem pelo menos um", () => {
    // A trava da lista de cima, que é escrita à mão: padrão acrescentado ao
    // catálogo sem linha aqui não é pego por asserção nenhuma das outras.
    expect(CADA_PADRAO).toHaveLength(44);
    expect(new Set(CADA_PADRAO.map(([, chave]) => chave)).size).toBe(11);
    expect(new Set(CADA_PADRAO.map(([padrao]) => padrao)).size).toBe(44);
  });

  it("a ordem vale: específico antes de genérico", () => {
    // Os dois pares que a ordem existe para resolver. Invertida, "Futebol
    // Americano" vira futebol e "Corrida de Cavalos" vira Fórmula 1 — sem erro,
    // sem tipo errado e com a tela desenhando um selo bonito do esporte errado.
    expect(chaveDoEsporte("Futebol Americano")).toBe("nfl");
    expect(chaveDoEsporte("Corrida de Cavalos")).toBe("turfe");
  });

  it("acento e caixa não decidem nada", () => {
    // Quem digita na planilha escreve do jeito que sai. A comparação passa por
    // `normalizarTexto`, e é o que faz "TENIS" sem acento casar.
    expect(chaveDoEsporte("TENIS")).toBe("tenis");
    expect(chaveDoEsporte("tênis")).toBe("tenis");
    expect(chaveDoEsporte("FUTEBOL")).toBe("futebol");
  });

  it("espaço em volta não muda o resultado, e nem poderia", () => {
    // Fica registrado porque a célula da planilha vem com espaço sobrando mais
    // vezes do que se gostaria — mas aqui é propriedade do mecanismo, não
    // cuidado de ninguém: a comparação é `includes`, e espaço em volta não
    // afeta busca por pedaço de palavra. Medido: tirar um `.trim()` desta
    // função não deixa um teste vermelho, porque não há o que ficar vermelho.
    //
    // O `trim` que **se observa** é o de `rotuloDoEsporte`, que devolve o valor
    // cru quando nenhuma regra casa. Esse está preso em `texto/selos.test.ts`.
    expect(chaveDoEsporte("  Futebol ")).toBe("futebol");
    expect(chaveDoEsporte("Futebol  ")).toBe("futebol");
  });

  it("valor sem regra devolve undefined, e isso é resposta", () => {
    // Não é falha: o valor vai cru para a tela, sem cor. Inventar regra
    // esconderia que falta uma.
    expect(chaveDoEsporte("Bocha")).toBeUndefined();
    expect(chaveDoEsporte("Premier League")).toBeUndefined();
    expect(chaveDoEsporte("")).toBeUndefined();
    expect(chaveDoEsporte("   ")).toBeUndefined();
  });

  it("casa por pedaço de palavra, e é assim que a liga entra", () => {
    // O casamento é por substring, não por igualdade: é o que faz "NBA Finals"
    // e "Tênis - ATP Roma" caírem na regra certa sem a planilha padronizar
    // nada.
    expect(chaveDoEsporte("NBA Finals")).toBe("basquete");
    expect(chaveDoEsporte("Tênis - ATP Roma")).toBe("tenis");
  });

  it("o preço do pedaço de palavra: NCAAF sai basquete (#247)", () => {
    // Esta asserção prende um defeito **aberto**, e é de propósito. "NCAAF" é
    // futebol americano universitário e casa "ncaa", da regra do basquete,
    // porque a regra do basquete vem antes. A prosa dizia isso; asserção
    // nenhuma dizia, então o dia em que alguém consertar a #247 esta linha fica
    // vermelha e cobra a atualização — que é o único jeito de um defeito
    // conhecido não voltar calado.
    expect(chaveDoEsporte("NCAAF")).toBe("basquete");
  });
});
