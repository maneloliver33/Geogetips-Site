import { describe, expect, it } from "vitest";
import {
  DISPENSADOS,
  FORMAS,
  arquivosDoProjeto,
  conferirNorma,
  formasDoTexto,
} from "./norma.mjs";

/**
 * A cerca da trava de norma (#589).
 *
 * Este arquivo está em `DISPENSADOS` de propósito: ele **tem** de escrever as
 * formas proibidas, senão não há o que provar. Daí vir aqui também a prova de
 * que a dispensa existe — uma lista de exceção que ninguém relê vira mentira,
 * e este repositório já apanhou uma assim.
 */
describe("a trava de norma", () => {
  it("acha a forma europeia, e diz o que pôr no lugar", () => {
    const achados = formasDoTexto("// o ficheiro está na secção errada");
    expect(achados.map((a) => [a.achado, a.posto])).toEqual([
      ["ficheiro", "arquivo"],
      ["secção", "seção"],
    ]);
  });

  it("não confunde palavra inteira com pedaço de outra", () => {
    // `directory` tem `directo` dentro, e o repositório tem inglês em
    // identificador, em rota e no texto do site. Casar por pedaço reprovaria
    // código que está certo.
    expect(formasDoTexto("const directory = 'x'; // projecting")).toEqual([]);
    expect(formasDoTexto("readdirSync(directoryPath)")).toEqual([]);
  });

  it("apanha a forma com inicial maiúscula, que é como ela abre frase", () => {
    const achados = formasDoTexto("* Secção nova, e o Ficheiro que a descreve.");
    expect(achados.map((a) => a.achado)).toEqual(["Secção", "Ficheiro"]);
  });

  it("não deixa `_` colado contar como fronteira", () => {
    // `MEU_FICHEIRO` é identificador, não prosa; quem quiser trocá-lo que o
    // faça por renomeação, não por trava de texto.
    expect(formasDoTexto("const MEU_ficheiro_X = 1")).toEqual([]);
  });

  it("dá a linha, para a mensagem apontar e não só acusar", () => {
    const achados = formasDoTexto("linha um\nlinha dois com ficheiro\nlinha três");
    expect(achados).toHaveLength(1);
    expect(achados[0].linha).toBe(2);
  });

  it("reprova um arquivo plantado, e não reprova o limpo", () => {
    const ler = ((nome: string) =>
      nome === "sujo.ts" ? "// a secção do registo" : "// a seção do registro") as never;
    expect(conferirNorma(["limpo.ts"], ler)).toEqual([]);
    const sujos = conferirNorma(["sujo.ts"], ler);
    expect(sujos).toHaveLength(1);
    expect(sujos[0].achados.map((a) => a.achado)).toEqual(["secção", "registo"]);
  });

  it("não lê os dois arquivos da própria trava", () => {
    // Sem isto a trava nasceria vermelha: a lista e esta prova escrevem as
    // formas que ela proíbe.
    const correr = (() =>
      ["scripts/norma.mjs", "scripts/norma.test.ts", "src/x.ts"].join("\n")) as never;
    expect(arquivosDoProjeto(correr)).toEqual(["src/x.ts"]);
    expect([...DISPENSADOS]).toEqual(["scripts/norma.mjs", "scripts/norma.test.ts"]);
  });

  it("a lista não tem entrada que soletre igual em inglês", () => {
    // `actual` saiu da lista por isto: o conteúdo do site é em inglês, dentro
    // de `src/texto`, e cobrá-lo reprovaria uma frase legítima da página.
    const ingles = new Set([
      "act",
      "actual",
      "contact",
      "direct",
      "object",
      "project",
      "correct",
      "exact",
      "character",
      "genre",
      "bonus",
      "tonic",
      "section",
      "fact",
    ]);
    const colidem = [...FORMAS.keys()].filter((f) => ingles.has(f.toLowerCase()));
    expect(colidem, "entrada que o inglês do site também escreve").toEqual([]);
  });

  it("toda entrada aponta para forma diferente de si mesma", () => {
    const paradas = [...FORMAS].filter(([forma, posto]) => forma === posto);
    expect(paradas, "entrada que manda trocar a palavra por ela própria").toEqual([]);
  });
});
