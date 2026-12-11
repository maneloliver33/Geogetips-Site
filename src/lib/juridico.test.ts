import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CONTATO_EMAIL } from "./constants";
import { CHAVES_GUARDADAS, DESTINOS } from "./juridico";

/**
 * A trava da política de privacidade.
 *
 * ## Por que ela precisa de uma
 *
 * Porque a política **afirma um fato sobre o código**: que são cinco as chaves
 * que o site guarda no navegador de quem visita, e que a última é a única com
 * número de quem digita. Afirmação assim envelhece calada — quem acrescentar
 * uma sexta chave amanhã não vai abrir o arquivo da política, e o documento
 * passa a mentir sem nada ficar vermelho.
 *
 * Mentir numa política de privacidade não é o mesmo que mentir num docblock.
 * É a página que a pessoa lê para decidir se confia no site, e é o texto que
 * ela citaria se quisesse reclamar.
 *
 * ## Como ela funciona, e por que é confiável
 *
 * Em duas guardas que se sustentam:
 *
 * 1. **Toda chave é uma constante `CHAVE*`.** Medido em 11/12/2026: as cinco
 *    seguem a convenção, e não há uma só chamada de `localStorage` com literal
 *    direto. A primeira guarda varre `src/` e compara as constantes achadas com
 *    a lista publicada.
 * 2. **Ninguém pode fugir da convenção.** A segunda guarda é a que torna a
 *    primeira sólida: ela fica vermelha se alguém escrever
 *    `localStorage.getItem("geogetips:nova")` sem declarar a constante — que é
 *    exatamente como a primeira guarda seria burlada sem querer.
 *
 * Sem a segunda, a primeira seria uma trava que o próximo descuido atravessa
 * sem tocar.
 *
 * ## A varredura descobre os arquivos, não os recebe
 *
 * De propósito. Uma lista datilografada de arquivos a varrer teria o mesmo
 * defeito que a lista de chaves: chave nova em arquivo novo não entraria na
 * varredura. Aqui a varredura anda `src/` inteiro, e é por isso que ela pega
 * arquivo que ainda não existe.
 */

/** Os fontes que o navegador roda: `src/` inteiro, menos teste e menos esta política. */
function fontesDoNavegador(raiz = "src"): string[] {
  const achados: string[] = [];
  for (const item of readdirSync(raiz, { withFileTypes: true })) {
    const caminho = join(raiz, item.name);
    if (item.isDirectory()) {
      achados.push(...fontesDoNavegador(caminho));
      continue;
    }
    if (!/\.tsx?$/.test(item.name)) continue;
    // Teste fica fora: chave usada só em teste não chega ao navegador de
    // ninguém. E a própria política fica fora, senão ela se confirmaria.
    if (/\.test\.tsx?$/.test(item.name)) continue;
    if (/^juridico\.ts$/.test(item.name)) continue;
    achados.push(caminho);
  }
  return achados;
}

/** `const CHAVE_GESTAO = "geogetips:kelly"` — a convenção, medida. */
const DECLARACAO = /\bCHAVE[A-Z_]*\s*=\s*"([^"]+)"/g;

/** `localStorage.getItem("...")` — a fuga da convenção, que não pode existir. */
const FUGA = /localStorage\s*\.\s*(?:get|set|remove)Item\s*\(\s*"/g;

describe("as chaves que a política publica", () => {
  it("são exatamente as que o código declara", () => {
    const fontes = fontesDoNavegador();

    // O controle positivo. Sem ele, uma varredura que não achasse arquivo
    // nenhum passaria o laço inteiro e diria "verde" — o mesmo defeito que o
    // guarda de `rotas.test.ts` existe para evitar no sitemap.
    expect(fontes.length, "a varredura não achou fonte nenhuma").toBeGreaterThan(40);

    const noCodigo = new Set<string>();
    for (const caminho of fontes) {
      const codigo = readFileSync(caminho, "utf8");
      for (const achado of codigo.matchAll(DECLARACAO)) noCodigo.add(achado[1]);
    }

    expect([...noCodigo].sort()).toEqual([...CHAVES_GUARDADAS].sort());
  });

  it("ninguém guarda nada sem declarar a constante", () => {
    // Esta é a guarda que sustenta a de cima: com um literal direto, a chave
    // nunca apareceria na varredura, e a política continuaria dizendo cinco.
    const culpados: string[] = [];
    for (const caminho of fontesDoNavegador()) {
      const codigo = readFileSync(caminho, "utf8");
      const quantas = [...codigo.matchAll(FUGA)].length;
      if (quantas > 0) culpados.push(`${caminho}: ${quantas}`);
    }

    expect(
      culpados,
      `localStorage com literal direto — declare uma constante CHAVE* e acrescente-a a CHAVES_GUARDADAS, em src/lib/juridico.ts:\n- ${culpados.join("\n- ")}`
    ).toEqual([]);
  });

  it("a da calculadora é a última, porque é a única com número de quem digita", () => {
    // A política diz "the last one is the only one that holds a figure of your
    // own". É afirmação sobre a **ordem** desta lista, e por isso se prende.
    expect(CHAVES_GUARDADAS[CHAVES_GUARDADAS.length - 1]).toBe("geogetips:kelly");
  });
});

describe("os destinos das duas páginas", () => {
  it("todos são endereço absoluto, e nenhum está vazio", () => {
    for (const [nome, href] of Object.entries(DESTINOS)) {
      expect(href.length, nome).toBeGreaterThan(8);
      expect(href, nome).toMatch(/^(https:\/\/|mailto:)/);
      // Endereço relativo ou `http:` numa página jurídica é link que o
      // navegador bloqueia ou que aponta para dentro do próprio site.
      expect(href, nome).not.toMatch(/^http:/);
    }
  });

  it("o contato é o endereço do domínio, e sai de um lugar só", () => {
    // Datilografar o endereço no `mailto:` deixaria duas verdades sobre o
    // mesmo e-mail, e a política é o pior lugar para elas divergirem.
    expect(DESTINOS.contato).toBe(`mailto:${CONTATO_EMAIL}`);
    expect(CONTATO_EMAIL).toMatch(/^[a-z]+@geogetips\.com$/);
  });

  it("o canal de apoio é o do Reino Unido, como a #307 decidiu", () => {
    expect(DESTINOS.begambleaware).toContain("begambleaware.org");
    expect(DESTINOS.ico).toContain("ico.org.uk");
  });
});
