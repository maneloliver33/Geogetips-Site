import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ERRO_PT, textoDoErro } from "./erro";

/**
 * Os dicionários já traduzidos e ainda não ligados, ao lado do inglês irmão.
 *
 * Datilografada de propósito, e conferida contra o diretório logo abaixo: é o
 * par que faz esquecer um dicionário acusar em vez de passar calado. Uma lista
 * montada por varredura concordaria com o esquecimento.
 *
 * O inglês vem pelo acessador, e não lendo o arquivo: assim a comparação é
 * entre dois objetos e não entre dois pedaços de texto, e não há como ela
 * confundir o irmão português com o inglês por estarem no mesmo arquivo.
 */
const EM_PREPARO = {
  ERRO_PT: { pt: ERRO_PT, en: textoDoErro("en") },
} as const;

/**
 * Frases que podem sair idênticas em português sem ser esquecimento.
 *
 * Cada uma com o motivo escrito. A lista é curta de propósito: ela é o lugar
 * onde um "não traduzi" se disfarça de "não se traduz", e por isso cada entrada
 * tem de se justificar sozinha.
 */
const IGUAIS_DE_PROPOSITO: ReadonlyArray<readonly [string, string]> = [
  // nenhuma ainda — `erro.ts` não tem sigla nem nome próprio.
];

/** Marcas de língua inglesa, parentes das de `e2e/acessibilidade.spec.ts`. */
const MARCA_INGLESA = /\b(the|your|and|with|this|that|from|will|was|were)\b/i;

/** Todo texto de um dicionário, incluindo o que está dentro de lista e objeto. */
function frases(valor: unknown): string[] {
  if (typeof valor === "string") return [valor];
  if (typeof valor === "function") return [];
  if (Array.isArray(valor)) return valor.flatMap(frases);
  if (valor && typeof valor === "object") return Object.values(valor).flatMap(frases);
  return [];
}

describe("dicionários em preparo", () => {
  it("a lista datilografada bate com o que existe no diretório", () => {
    // Sem isto, traduzir um dicionário e esquecer de o pôr aqui faria a bateria
    // continuar verde — e o dicionário iria ao ar sem nunca ter sido lido por
    // prova nenhuma. É o mesmo raciocínio dos PENDENTES de `caminhos.test.ts`:
    // a lista prende o que eu escrevi, a varredura prende o que eu esqueceria.
    const noDiretorio = execSync("git ls-files src/texto", { encoding: "utf8" })
      .split("\n")
      .filter((f) => f.endsWith(".ts") && !f.includes(".test."))
      .flatMap((f) => [...readFileSync(f, "utf8").matchAll(/^export const (\w+_PT)\b/gm)])
      .map((m) => m[1])
      .sort();

    expect(noDiretorio).toEqual(Object.keys(EM_PREPARO).sort());
  });

  for (const [nome, { pt, en }] of Object.entries(EM_PREPARO)) {
    describe(nome, () => {
      it("não deixou frase em inglês", () => {
        // O tipo cobra a chave; não cobra que a frase mudou de idioma.
        // `{ selo: "Something went wrong" }` passa no molde sem reclamar.
        for (const frase of frases(pt)) {
          expect(frase, `"${frase}" parece inglês`).not.toMatch(MARCA_INGLESA);
        }
      });

      it("não deixou frase idêntica à inglesa sem motivo escrito", () => {
        // A marca de língua acima não pega rótulo curto — "Try again" não tem
        // artigo nenhum, e passaria. Esta pega, comparando com o irmão inglês.
        const inglesas = new Set(frases(en));
        const desculpas = new Set(IGUAIS_DE_PROPOSITO.map(([f]) => f));

        for (const frase of frases(pt)) {
          if (desculpas.has(frase)) continue;
          expect(
            inglesas.has(frase),
            `"${frase}" está igual no dicionário inglês — traduza, ou escreva o motivo em IGUAIS_DE_PROPOSITO`
          ).toBe(false);
        }
      });

      it("tem exatamente as frases do inglês, nem mais nem menos", () => {
        // O molde já cobra as chaves. Esta conta as FRASES, que é outra coisa:
        // uma tradução que emendou duas frases numa só, ou que deixou um item
        // de lista para trás, passa no tipo e morre aqui.
        expect(frases(pt).length).toBe(frases(en).length);
      });
    });
  }
});
