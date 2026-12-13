import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { apostasParaCsv, celula, nomeDoArquivo, numero } from "./csv";
import { type BetItem, SEM_RECORTE } from "./types";

function aposta(parcial: Partial<BetItem>): BetItem {
  return {
    id: "x",
    data: "03/09/2026",
    esporte: "Futebol",
    tipster: "Manel",
    partida: "Internacional x Gremio",
    tip: "Gremio para se classificar",
    casa: "7Games",
    odd: 2.24,
    valor: 100,
    unidades: 1,
    resultado: "GREEN",
    lucro: 124,
    ...parcial,
  };
}

describe("celula", () => {
  it("deixa o texto comum como está", () => {
    expect(celula("Betano")).toBe("Betano");
  });

  it("põe aspas no que tem separador, aspas ou quebra de linha", () => {
    expect(celula("a;b")).toBe('"a;b"');
    expect(celula('o "lance"')).toBe('"o ""lance"""');
    expect(celula("linha 1\nlinha 2")).toBe('"linha 1\nlinha 2"');
  });

  // O Excel leria como fórmula.
  it("desarma o que o Excel leria como fórmula", () => {
    expect(celula("+2.5 gols")).toBe("'+2.5 gols");
    expect(celula("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(celula("-1 handicap")).toBe("'-1 handicap");
    expect(celula("@x")).toBe("'@x");
  });

  // Parte das planilhas pula a tabulação e o retorno de carro do começo e lê o
  // resto como fórmula. É a lista da OWASP.
  it("desarma também a tabulação e o retorno de carro no começo", () => {
    expect(celula("\t=1+1")).toBe("'\t=1+1");
    expect(celula("\r=1+1")).toBe('"\'\r=1+1"');
  });
});

describe("numero", () => {
  it("usa vírgula decimal e não põe milhar", () => {
    expect(numero(1234.5)).toBe("1234,50");
    expect(numero(-50)).toBe("-50,00");
  });
});

describe("apostasParaCsv", () => {
  it("escreve a odd como a planilha, com a terceira casa quando existe", () => {
    const csv = apostasParaCsv(
      [aposta({ odd: 2.625 }), aposta({ odd: 1.9 })],
      (r) => r,
      100,
      "BRL"
    );
    const [, primeira, segunda] = csv.slice(1).split("\r\n");
    expect(primeira.split(";")[6]).toBe("2,625");
    expect(segunda.split(";")[6]).toBe("1,90");
  });

  it("abre com BOM e cabeçalho, uma linha por aposta, fim de linha do Windows", () => {
    const csv = apostasParaCsv([aposta({})], (r) => r, 100, "BRL");
    expect(csv.startsWith("﻿Data;Esporte;Adm;")).toBe(true);
    const linhas = csv.slice(1).split("\r\n");
    expect(linhas).toHaveLength(3);
    expect(linhas[2]).toBe("");
    expect(linhas[1]).toBe(
      "03/09/2026;Futebol;Manel;Internacional x Gremio;Gremio para se classificar;7Games;2,24;100,00;GREEN;124,00;1,00;1,24"
    );
  });

  it("valores em reais seguem a unidade do visitante; unidades, não", () => {
    const csv = apostasParaCsv(
      [aposta({ resultado: "RED", lucro: -100 })],
      (r) => r / 5,
      100,
      "BRL"
    );
    const colunas = csv.split("\r\n")[1].split(";");
    expect(colunas[7]).toBe("20,00");
    expect(colunas[9]).toBe("-20,00");
    expect(colunas[10]).toBe("1,00");
    expect(colunas[11]).toBe("-1,00");
  });

  it("recorte vazio sai só com o cabeçalho", () => {
    expect(apostasParaCsv([], (r) => r, 100, "BRL").split("\r\n")).toHaveLength(2);
  });
});

/**
 * O arquivo diz em que moeda está, e arredonda nas casas dela (#242).
 *
 * Duas mentiras diferentes, e a segunda é número errado e não rótulo errado:
 *
 * 1. o cabeçalho afirmava real num arquivo que, desde o seletor da #228, sai
 *    em euro, libra ou rand;
 * 2. o dinheiro saía sempre com duas casas, que são as do real.
 *
 * A (2) não era alcançável pelo seletor quando estes testes foram escritos: as
 * 30 moedas de então tinham duas casas, e era `moeda.ts` quem segurava as
 * outras fora da lista — em parte por causa deste defeito. O caso do **iene**
 * abaixo deixou de ser preparo na #268, que pôs as sete de zero casa no
 * seletor: hoje ele é o arquivo que alguém baixa.
 *
 * O caso do **dinar** continua sendo preparo, e de propósito: as três casas
 * seguem fora da lista pela cor nos 57 sítios de JSX (#239), e chamar a função
 * direto é o que prova que a porta está destrancada do lado do CSV para quando
 * aquilo for resolvido.
 */
describe("o CSV e a moeda", () => {
  const colunasDe = (csv: string) => csv.slice(1).split("\r\n")[1].split(";");
  const cabecalhoDe = (csv: string) => csv.slice(1).split("\r\n")[0].split(";");

  it("escreve o código da moeda no cabeçalho, e não o símbolo", () => {
    const cab = cabecalhoDe(apostasParaCsv([aposta({})], (r) => r, 100, "EUR"));

    expect(cab[7]).toBe("Valor (EUR)");
    expect(cab[9]).toBe("Lucro (EUR)");
    // Símbolo depende da codificação do arquivo, e "$" serve a oito moedas da
    // lista do seletor.
    expect(cab.join(";")).not.toContain("€");
  });

  it("diz BRL também no real, e isto é decisão e não descuido", () => {
    // O arquivo de hoje muda **só** aqui: uma regra só, sem caso especial. Com
    // o seletor no ar, dois arquivos baixados no mesmo mês já podem estar em
    // moedas diferentes, e o real deixou de ser o caso normal de que os outros
    // fogem.
    const cab = cabecalhoDe(apostasParaCsv([aposta({})], (r) => r, 100, "BRL"));

    expect(cab[7]).toBe("Valor (BRL)");
    expect(cab[9]).toBe("Lucro (BRL)");
    expect(cab.join(";")).not.toContain("R$");
  });

  it("arredonda o dinheiro na casa da moeda, e a unidade não", () => {
    // Iene não tem subunidade: `333,00` é casa que a tela não imprime, e o
    // arquivo deixaria de bater com ela.
    const iene = colunasDe(
      apostasParaCsv([aposta({ valor: 100, lucro: 124 })], (r) => r * 3.33, 100, "JPY")
    );
    expect(iene[7]).toBe("333");
    expect(iene[9]).toBe("413");

    // E as duas colunas de unidade continuam com duas casas: unidade é razão,
    // não dinheiro, e não tem moeda.
    expect(iene[10]).toBe("1,00");
    expect(iene[11]).toBe("1,24");
  });

  it("vai até a terceira casa onde a moeda tem três", () => {
    const dinar = colunasDe(
      apostasParaCsv([aposta({ valor: 100, lucro: 124 })], (r) => r / 400, 100, "BHD")
    );

    expect(dinar[7]).toBe("0,250");
    expect(dinar[9]).toBe("0,310");
  });

  it("em moeda de duas casas, o arquivo é o de sempre", () => {
    // A garantia de que a mudança de casas não mexeu em nada do que já
    // existia: trinta das trinta e sete moedas do seletor têm duas casas, e
    // são elas que respondem por todo arquivo baixado até a #268.
    const colunas = colunasDe(apostasParaCsv([aposta({})], (r) => r, 100, "USD"));

    expect(colunas[7]).toBe("100,00");
    expect(colunas[9]).toBe("124,00");
  });
});

describe("nomeDoArquivo", () => {
  it("diz a aba, o resultado e as datas", () => {
    // A sentinela vem importada, e não datilografada: era o que faltava na
    // #155, e é o que faz este teste reprovar se a palavra mudar num lado só.
    expect(nomeDoArquivo("Setembro26", SEM_RECORTE, "", "")).toBe(
      "geogetips-setembro26.csv"
    );
    expect(nomeDoArquivo("Setembro26", SEM_RECORTE, "", "", "sigma")).toBe(
      "geogetips-sigma-setembro26.csv"
    );
    expect(nomeDoArquivo("TODOS", "GREEN", "", "")).toBe("geogetips-geral-green.csv");
    expect(nomeDoArquivo("Setembro26", "RED", "2026-09-01", "2026-09-15")).toBe(
      "geogetips-setembro26-red-2026-09-01-a-2026-09-15.csv"
    );
    expect(nomeDoArquivo("Setembro26", SEM_RECORTE, "2026-09-03", "2026-09-03")).toBe(
      "geogetips-setembro26-2026-09-03.csv"
    );
    expect(nomeDoArquivo("Setembro26", SEM_RECORTE, "2026-09-03", "")).toBe(
      "geogetips-setembro26-desde-2026-09-03.csv"
    );
    expect(nomeDoArquivo("Setembro26", SEM_RECORTE, "", "2026-09-03")).toBe(
      "geogetips-setembro26-ate-2026-09-03.csv"
    );
  });

  it("a fatia da aba é slug, e não o rótulo da tela", () => {
    // Até a #151 isto saía de `rotuloDaAba(aba).toLowerCase()`, em
    // `constants.ts` — o nome do arquivo seguia o texto que a tela escreve.
    // Agora `csv.ts` tem fatia própria, e o rótulo pode ser traduzido sem
    // pôr espaço, acento ou maiúscula num nome de arquivo.
    const codigo = readFileSync("src/lib/csv.ts", "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/^[ \t]*\/\/.*$/gm, "");
    expect(codigo).not.toContain("rotuloDaAba");
    expect(codigo).not.toMatch(/from ["']@\/texto/);
  });

  it("a sentinela do filtro não está datilografada aqui: ela vem de types.ts", () => {
    // A amarra da #155. Enquanto a palavra estava escrita nos dois lados, um
    // renomear na tela não quebrava nada: medido, fabricando, com a sentinela
    // trocada na página, no dicionário de `apostas.ts` e no teste dele, `tsc`,
    // Biome e os 1052 testes passavam — e o download sem filtro de resultado
    // saía `geogetips-setembro26-sem_filtro.csv`.
    //
    // O controle positivo é a primeira asserção: sem ela, um `csv.ts` que
    // deixasse de comparar com a sentinela passaria por este teste calado.
    const codigo = readFileSync("src/lib/csv.ts", "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/^[ \t]*\/\/.*$/gm, "");
    expect(codigo, "csv.ts parou de comparar com a sentinela").toContain("SEM_RECORTE");
    expect(codigo, "a sentinela voltou a ser literal em csv.ts").not.toContain(
      `"${SEM_RECORTE}"`
    );
  });

  it("todo nome que ele monta passa pelo peneirador do e2e", () => {
    // `e2e/csv.spec.ts` exige `/^geogetips-[a-z0-9]+-green\.csv$/`: um token
    // só, sem acento, sem espaço e sem maiúscula. É o que a fatia slug
    // garante, e o que um rótulo traduzido não garantiria.
    for (const aba of ["TODOS", "Setembro26", "Agosto26"]) {
      expect(nomeDoArquivo(aba, "GREEN", "", "")).toMatch(
        /^geogetips-[a-z0-9]+-green\.csv$/
      );
    }
  });
});
