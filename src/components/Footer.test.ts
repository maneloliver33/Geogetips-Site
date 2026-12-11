import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import sitemap from "../app/sitemap";
import { caminho, CHAVES_DE_ROTA, IDIOMAS } from "../lib/caminhos";
import { SITE_URL } from "../lib/constants";

/**
 * Rota linkada na moldura está no sitemap, e vice-versa.
 *
 * Era a #317. `LINKS` em `src/components/Footer.tsx` e `PAGINAS` em
 * `src/app/sitemap.ts` são duas listas datilografadas sobre o mesmo conjunto de
 * rotas, e **nada as tocava**: `grep -rn "Footer.tsx"` em fonte rastreada dá
 * dois acertos, e os dois são prosa de docblock.
 *
 * As duas pontas erradas doem de maneiras diferentes:
 *
 * - **Linkada e fora do sitemap**: um rastreador acha a página por toda rota do
 *   site e não a acha no sitemap. É literalmente o que o docblock de
 *   `sitemap.ts` diz que seria pior — e foi o argumento que pôs os dois
 *   documentos lá na #312.
 * - **No sitemap e sem link**: o buscador recebe o endereço e o visitante não
 *   tem como chegar. Página órfã com canônico e `hreflang`.
 *
 * ## "Linkada na moldura" é rodapé ∪ menu
 *
 * Não só o rodapé. A home está no menu e não no rodapé — e deve estar só lá, o
 * logotipo já leva para casa. Comparar contra o rodapé sozinho obrigaria uma
 * exceção datilografada para a home, que é o tipo de lista que este projeto
 * desconfia. Com a união, medido, o diferencial é vazio nos dois sentidos: a
 * trava nasce verde sem exceção nenhuma.
 *
 * ## O que esta trava não vê, e por que está bem assim
 *
 * Os dois lados passam por `caminho()`, então um slug errado **se cancela**: o
 * rodapé escreveria o mesmo endereço errado que o sitemap, e a comparação
 * passaria. É aceitável aqui porque o que se compara é a **chave**, não o
 * endereço — e o slug de cada chave já está preso, datilografado, em
 * `src/lib/caminhos.test.ts` e em `src/texto/rotas.test.ts`. Sem este parágrafo
 * a trava pareceria cometer o erro que `rotas.test.ts` proíbe.
 *
 * Também não vê `href` montado por fora de `caminho()`: um literal
 * `href: "/en/terms"` no rodapé não entrega chave nenhuma, e é por isso que o
 * controle positivo cobra `naoLidos` vazio em vez de só contar o que achou.
 *
 * O arquivo é lido como **texto**, e não importado, porque `tsconfig.json` tem
 * `jsx: "preserve"` e o vitest não parseia `.tsx` — o mesmo motivo que
 * `src/components/BookieBadge.test.ts` registra.
 */

/** Uma lista de links de uma moldura, pela chave de rota de cada entrada. */
function chavesLigadas(arquivo: string, abridor: string) {
  const fonte = readFileSync(arquivo, "utf8");
  const inicio = fonte.indexOf(abridor);
  if (inicio < 0)
    return { chaves: [], naoLidos: [`${abridor} não existe em ${arquivo}`] };

  const corpo = fonte.slice(inicio + abridor.length, fonte.indexOf("\n];", inicio));
  const blocos = corpo.split("\n  {").slice(1);

  const chaves: string[] = [];
  const naoLidos: string[] = [];
  for (const bloco of blocos) {
    const achado = bloco.match(/caminho\("([^"]+)"\)/);
    if (achado) chaves.push(achado[1]);
    else naoLidos.push(`${arquivo}: ${bloco.split("\n")[0].trim()}`);
  }
  return { chaves, naoLidos };
}

/** A chave de cada endereço que `caminho()` sabe montar, nos dois sentidos. */
function chaveDoEndereco(): Map<string, string> {
  return new Map(
    IDIOMAS.flatMap((idioma) =>
      CHAVES_DE_ROTA.map((chave) => [caminho(chave, idioma), chave] as const)
    )
  );
}

describe("rota linkada na moldura e rota no sitemap são o mesmo conjunto", () => {
  const rodape = chavesLigadas("src/components/Footer.tsx", "const LINKS = [");
  const menu = chavesLigadas("src/components/Navigation.tsx", "const navItems = [");
  const naMoldura = [...new Set([...rodape.chaves, ...menu.chaves])].sort();

  const porEndereco = chaveDoEndereco();
  const doSitemap = [
    ...new Set(
      sitemap().flatMap((p) => {
        const chave = porEndereco.get(p.url.replace(SITE_URL, ""));
        return chave ? [chave] : [];
      })
    ),
  ].sort();

  it("a varredura leu as duas listas, e leu todas as entradas delas", () => {
    // Controle positivo. `const LINKS = [` renomeado, ou um `href` montado por
    // fora de `caminho()`, deixaria as comparações abaixo sem o que conferir —
    // e um diferencial vazio pareceria acordo.
    expect(
      [...rodape.naoLidos, ...menu.naoLidos],
      "entrada de moldura sem chave de rota: a trava não a enxerga"
    ).toEqual([]);
    expect(rodape.chaves.length, "não achei link no rodapé").toBeGreaterThan(5);
    expect(menu.chaves.length, "não achei link no menu").toBeGreaterThan(5);
    expect(doSitemap.length, "não achei rota no sitemap").toBeGreaterThan(5);
  });

  it("toda rota linkada na moldura está no sitemap", () => {
    const foraDoSitemap = naMoldura.filter((c) => !doSitemap.includes(c));

    expect(
      foraDoSitemap,
      `rota linkada de toda página do site e ausente do sitemap. É o que um rastreador reporta como inconsistência — e o argumento que pôs os documentos lá na #312:\n- ${foraDoSitemap.join("\n- ")}`
    ).toEqual([]);
  });

  it("toda rota do sitemap tem link em algum lugar da moldura", () => {
    const semLink = doSitemap.filter((c) => !naMoldura.includes(c));

    expect(
      semLink,
      `rota no sitemap sem link no rodapé nem no menu. O buscador recebe o endereço e o visitante não tem como chegar:\n- ${semLink.join("\n- ")}`
    ).toEqual([]);
  });

  it("a calculadora continua fora dos dois, que é a decisão da #128", () => {
    // Ela pede para não ser indexada enquanto não se decide se é aberta ou
    // exclusiva do canal pago. Entrar num dos dois sem o outro é justamente o
    // que as duas guardas acima proíbem, então a decisão se declara aqui.
    expect(CHAVES_DE_ROTA, "calculadora deixou de ser rota").toContain("calculadora");
    expect(
      naMoldura,
      "a calculadora ganhou link: ponha-a no sitemap também"
    ).not.toContain("calculadora");
    expect(
      doSitemap,
      "a calculadora entrou no sitemap: dê-lhe link também"
    ).not.toContain("calculadora");
  });
});
