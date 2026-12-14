import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AVISO, AVISO_PT } from "./conformidade";
import { ERRO_PT, textoDoErro } from "./erro";
import { MOLDURA_PT, textoDaMoldura } from "./moldura";
import { PALAVRAS_DA_FORMA, PALAVRAS_DA_FORMA_PT } from "./forma";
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
  PALAVRAS_DA_FORMA_PT: { pt: PALAVRAS_DA_FORMA_PT, en: PALAVRAS_DA_FORMA },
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
    ", ",
    'a vírgula que separa data de hora: os dois idiomas escrevem "03 de set de 2026, 14:32" com a mesma pontuação. Está aqui porque a sonda de montador lê o que fica entre os argumentos, e entre eles não há palavra nenhuma',
  ],
  [
    " · Samaritans 116 123.",
    "serviço britânico mantido enquanto a jurisdição da página em português não estiver decidida (#474); a entrada sai quando a decisão entrar, e bloqueia publicar /pt",
  ],
  [
    "No account, no cookies and no trackers. The five settings your browser keeps, what our host records, and your rights under UK data protection law.",
    "mesma razão de /terms (#451)",
  ],
];

/** Marcas de língua inglesa, parentes das de `e2e/acessibilidade.spec.ts`. */
const MARCA_INGLESA = /\b(the|your|and|with|this|that|from|will|was|were)\b/i;

/**
 * A marca que entra no lugar de um argumento ao sondar um montador.
 *
 * Em guilhemés porque nenhuma frase do site as usa, e porque sobrevive ao
 * `String()` de qualquer montador — se saísse na frase medida, saía visível.
 */
const marca = (i: number) => `«arg${i}»`;

/**
 * Todo texto de um dicionário, incluindo o que está dentro de lista, objeto e
 * **montador**.
 *
 * ## Por que sondar as funções (#467)
 *
 * Porque `return []` para função era um buraco, e a `forma.ts` mostrou o
 * tamanho dele: oito das suas 34 palavras — as cinco junções e as quatro
 * preposições de intervalo — vivem dentro de montadores. Com o buraco aberto,
 * `mesEAno: (mes, ano) => \`${mes} ${ano}\`` escrito em português passava nas
 * três provas: não tem marca inglesa, não é idêntico ao inglês (é o mesmo
 * código, não a mesma frase), e nem sequer entrava na contagem.
 *
 * Ou seja: o dicionário parecia completo, a bateria ficava verde, e o site
 * imprimia "agosto 2026".
 *
 * A sonda chama o montador com marcas no lugar dos argumentos e mede o que
 * sobra depois de as tirar. `(de, ate) => \`de ${de} a ${ate}\`` devolve
 * "de «arg0» a «arg1»", e o que fica a conferir é " de  a " — as palavras de
 * ligação, que é precisamente o que o português muda.
 *
 * Montador que não aceita texto nos argumentos vai para `naoSondados` em vez de
 * ser ignorado em silêncio: a prova conta-os e cobra que a lista escrita bata
 * com os que existem. Buraco visível não é buraco.
 */
function frases(valor: unknown, naoSondados: string[] = [], caminho = ""): string[] {
  if (typeof valor === "string") return [valor];
  if (typeof valor === "function") {
    const montador = valor as (...args: unknown[]) => unknown;
    const args = Array.from({ length: montador.length }, (_, i) => marca(i));
    const semMarcas = (texto: string) =>
      args.reduce((t, a) => t.split(a).join(""), texto);
    try {
      // A saída não é sempre texto: `rodape.ajuda` devolve `Trecho[]`, que já é
      // estrutura que este mesmo varredor percorre. Então desce nela em vez de
      // desistir — desistir é só para montador que a sonda não consegue chamar.
      return frases(montador(...args), naoSondados, caminho).map(semMarcas);
    } catch {
      naoSondados.push(caminho);
      return [];
    }
  }
  if (Array.isArray(valor))
    return valor.flatMap((v, i) => frases(v, naoSondados, `${caminho}[${i}]`));
  if (valor && typeof valor === "object")
    return Object.entries(valor).flatMap(([k, v]) =>
      frases(v, naoSondados, caminho ? `${caminho}.${k}` : k)
    );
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

      it("não tem montador que a sonda não consiga ler", () => {
        // A sonda chama cada montador com marcas no lugar dos argumentos. Um
        // que não aceite texto — por esperar um objeto, ou outra função — sai
        // da conferência, e sem esta prova sairia em silêncio: a frase lá
        // dentro nunca seria lida por prova nenhuma.
        //
        // Hoje a lista está vazia, e é essa a afirmação que importa: as 34
        // palavras da forma e as 51 da moldura são todas legíveis. No dia em
        // que um montador precisar de argumento que não é texto, esta prova
        // fica vermelha e obriga a escrever como se confere a frase dele.
        const naoSondados: string[] = [];
        frases(pt, naoSondados);
        expect(
          naoSondados,
          `montador que a sonda não leu — a frase lá dentro não está a ser conferida por ninguém:\n- ${naoSondados.join("\n- ")}`
        ).toEqual([]);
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
