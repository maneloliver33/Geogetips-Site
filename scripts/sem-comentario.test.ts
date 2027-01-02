/**
 * O tira-comentário, medido contra texto plantado e contra o arquivo de
 * verdade.
 *
 * Nasceu dentro de `src/components/BookieBadge.test.ts`, na #657, quando só a
 * suíte o usava. A #670 tirou-o de lá porque havia **três** leituras do mesmo
 * registro e só aquela tinha o conserto — as outras duas, a trava
 * `checar:contraste` e o comando `checar:casas`, continuavam a ler comentário
 * como declaração.
 *
 * As provas abaixo plantam em texto de mentira, e a última planta no arquivo de
 * verdade: sem ela, um `semComentario` que devolvesse o texto inteiro passaria
 * em todas as outras pela via do "não havia o que tirar".
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { corpoDoRegistro, semComentario } from "./sem-comentario.mjs";

const REGISTRO = join("src", "components", "BookieBadge.tsx");

describe("semComentario", () => {
  // O defeito que isto fecha: o `logo:` escrito em comentário era lido como a
  // declaração da casa e tapava a de verdade, que vem depois. Não passava
  // defeito — as travas do arquivo órfão e da proporção ficavam vermelhas —,
  // mas a mensagem apontava para um arquivo que ninguém tinha declarado, e
  // quem tropeçasse ia procurar o arquivo antes de desconfiar do comentário.

  it("não lê o `logo:` de um comentário de linha inteira", () => {
    const bloco = [
      "  {",
      '    // logo: "fantasma.webp"',
      '    logo: "real.webp",',
      "  },",
    ].join("\n");
    expect(semComentario(bloco)).not.toContain("fantasma.webp");
    expect(semComentario(bloco)).toContain('logo: "real.webp"');
  });

  it("não lê o `logo:` de um comentário de cauda", () => {
    // O caso que o molde de linha inteira deixa passar, e que este registro
    // produziria com facilidade: comentário de cauda já é convenção lá.
    const linha = '    logo: "real.webp", // logo: "fantasma.webp"';
    const limpo = semComentario(linha);
    expect(limpo).toContain('logo: "real.webp"');
    expect(limpo).not.toContain("fantasma.webp");
  });

  it("não lê o `logo:` de um comentário de bloco", () => {
    const bloco = '  {\n    /* logo: "fantasma.webp" */\n    logo: "real.webp",\n  },';
    expect(semComentario(bloco)).not.toContain("fantasma.webp");
    expect(semComentario(bloco)).toContain('logo: "real.webp"');
  });

  it("não corta a linha numa barra dupla que está dentro de string", () => {
    // Nenhuma string do registro tem endereço hoje, e por isso esta prova é a
    // que segura o conserto para o dia em que tiver: um corte cego comeria o
    // resto da linha e a leitura seguinte mediria meia declaração.
    const linha = '    site: "https://exemplo.test/a", // nota';
    const limpo = semComentario(linha);
    expect(limpo).toContain('"https://exemplo.test/a"');
    expect(limpo).not.toContain("nota");
  });

  it("aspa dentro de comentário não desalinha a declaração seguinte", () => {
    // O registro tem prosa com aspas ("ZEUS", na nota da 99play). Contar aspas
    // antes de saltar o comentário deixaria a string seguinte aberta, e tudo
    // depois dela viraria conteúdo de string.
    const bloco = '  {\n    // o letreiro diz "ZEUS"\n    logo: "real.webp",\n  },';
    expect(semComentario(bloco)).toContain('logo: "real.webp"');
  });

  it("tira comentário do arquivo de verdade sem comer a declaração", () => {
    const cru = readFileSync(REGISTRO, "utf8");
    const limpo = semComentario(cru);
    expect(limpo.length, "não tirou comentário nenhum").toBeLessThan(cru.length);
    expect(limpo, "comeu a declaração do registro junto").toContain(
      "const CASAS: Casa[] = ["
    );
    expect(limpo, "sobrou comentário de linha no texto limpo").not.toMatch(/^\s*\/\//m);
  });
});

describe("corpoDoRegistro", () => {
  it("recorta do `const CASAS` até o `];`", () => {
    const corpo = corpoDoRegistro(readFileSync(REGISTRO, "utf8"));
    expect(corpo, "o corpo do registro veio vazio").toContain('nome: "');
    expect(corpo.startsWith("const CASAS: Casa[] = ["), "não começou na declaração").toBe(
      true
    );
  });

  it("devolve vazio quando a declaração não está lá", () => {
    // Quem chama trata vazio como reprovação. Devolver o arquivo inteiro aqui
    // faria a leitura seguinte varrer o resto do módulo como se fosse registro.
    expect(corpoDoRegistro("const OUTRA_COISA = [];")).toBe("");
  });

  it("não deixa o comentário de dentro do registro entrar no corpo", () => {
    const fonte = [
      "const CASAS: Casa[] = [",
      "  {",
      '    // nome: "Fantasma",',
      '    nome: "Real",',
      "  },",
      "];",
    ].join("\n");
    const corpo = corpoDoRegistro(fonte);
    expect(corpo).not.toContain("Fantasma");
    expect(corpo).toContain('nome: "Real"');
  });
});
