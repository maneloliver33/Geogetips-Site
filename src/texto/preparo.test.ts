import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AVISO, AVISO_PT } from "./conformidade";
import { ERRO_PT, textoDoErro } from "./erro";
import { MOLDURA_PT, textoDaMoldura } from "./moldura";
import { ROTAS_PT, textoDasRotas } from "./rotas";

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
  AVISO_PT: { pt: AVISO_PT, en: AVISO },
  ERRO_PT: { pt: ERRO_PT, en: textoDoErro("en") },
  MOLDURA_PT: { pt: MOLDURA_PT, en: textoDaMoldura("en") },
  ROTAS_PT: { pt: ROTAS_PT, en: textoDasRotas("en") },
} as const;

/**
 * Frases que podem sair idênticas em português sem ser esquecimento.
 *
 * Cada uma com o motivo escrito. A lista é curta de propósito: ela é o lugar
 * onde um "não traduzi" se disfarça de "não se traduz", e por isso cada entrada
 * tem de se justificar sozinha.
 */
const IGUAIS_DE_PROPOSITO: ReadonlyArray<readonly [string, string]> = [
  ["Tipsters", "é a palavra da comunidade de apostas em português do Brasil"],
  ["FAQ", "sigla usada em português tal como em inglês"],
  ["Menu", "a mesma palavra nos dois idiomas"],
  ["18+", "um número com um sinal, não uma frase"],
  ["BeGambleAware", "nome de entidade: se troca com a jurisdição, não se traduz"],
  [
    "Terms of Use",
    "o texto jurídico fica em inglês por decisão de 13/12/2026 (#451); título português sobre corpo inglês faria a página anunciar um idioma e escrever outro",
  ],
  [
    "What GeogeTips is and is not: a public record of betting results, not a bookmaker. The age limit, the limits of the numbers, and where to get help.",
    "mesma razão do título de /terms acima",
  ],
  ["Privacy Policy", "mesma razão de /terms (#451)"],
  [
    "No account, no cookies and no trackers. The five settings your browser keeps, what our host records, and your rights under UK data protection law.",
    "mesma razão de /terms (#451)",
  ],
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
        const desculpas = new Set(IGUAIS_DE_PROPOSITO.map(([f]) => f));
        for (const frase of frases(pt)) {
          // Uma frase que a lista de exceções já justifica não é conferida
          // aqui: as duas descrições jurídicas ficaram em inglês de propósito
          // (#451), e é a lista que carrega o motivo.
          if (desculpas.has(frase)) continue;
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
