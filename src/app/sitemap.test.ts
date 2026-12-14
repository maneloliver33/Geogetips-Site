import { describe, expect, it } from "vitest";
import { caminho, CHAVES_DE_ROTA, type ChaveDeRota, IDIOMAS } from "@/lib/caminhos";
import { SITE_URL } from "@/lib/constants";
import sitemap from "./sitemap";

/**
 * O sitemap, e sobretudo os alternativos que a #447 acrescentou.
 *
 * Antes dela ele listava os endereços e não dizia que eram a mesma página em
 * idiomas diferentes — com um idioma isso não custava nada, e com três custaria
 * o site inteiro indexado como páginas soltas. Medido na produção de 13/12/2026:
 * **zero** ocorrências de `xhtml` no sitemap servido.
 *
 * As provas aqui percorrem `IDIOMAS`, então o dia do segundo idioma não pede
 * edição nenhuma neste arquivo — pede só que ele continue verde.
 */

const MAPA = sitemap();

describe("sitemap", () => {
  it("tem uma entrada por rota listada, vezes idioma publicado", () => {
    // Não compara com `CHAVES_DE_ROTA` inteiro de propósito: o sitemap tem a
    // lista `PAGINAS` dele, que é um recorte com frequência e prioridade por
    // rota. O que esta prova cobra é que o recorte dobre por idioma.
    expect(MAPA.length % IDIOMAS.length, "o sitemap não dobrou por idioma").toBe(0);
    expect(MAPA.length).toBeGreaterThan(0);
  });

  it("todo endereço é absoluto e começa no domínio do site", () => {
    for (const entrada of MAPA) {
      expect(entrada.url.startsWith(SITE_URL), entrada.url).toBe(true);
    }
  });

  it("toda entrada declara os alternativos, e um deles é o x-default", () => {
    // É o buraco que a #447 fechou. Sem `alternates`, o Next não emite
    // `xhtml:link` nenhum, e cada idioma vira página solta para quem indexa.
    for (const entrada of MAPA) {
      const idiomas = entrada.alternates?.languages;
      expect(idiomas, `${entrada.url} não declara alternativos`).toBeDefined();
      const chaves = Object.keys(idiomas ?? {});
      expect(chaves, `${entrada.url} sem x-default`).toContain("x-default");
      // Um por idioma publicado, mais o x-default.
      expect(chaves.length, `${entrada.url} tem ${chaves.length} chaves`).toBe(
        IDIOMAS.length + 1
      );
    }
  });

  it("o alternativo é absoluto, como o endereço — e não relativo", () => {
    // O formato é a razão de `idiomasAlternativos` ter ganhado a `base`. Um
    // alternativo relativo aqui passa pelo olho e não serve: sitemap não
    // resolve caminho contra nada.
    for (const entrada of MAPA) {
      for (const [chave, endereco] of Object.entries(
        entrada.alternates?.languages ?? {}
      )) {
        // O tipo do Next deixa o valor opcional; um alternativo ausente é
        // defeito tanto quanto um relativo, então as duas coisas reprovam aqui.
        expect(
          endereco,
          `${entrada.url}: o alternativo ${chave} veio vazio`
        ).toBeTruthy();
        expect(
          endereco?.startsWith(SITE_URL),
          `${entrada.url}: o alternativo ${chave} é ${endereco}`
        ).toBe(true);
      }
    }
  });

  it("cada entrada aponta para si mesma entre os alternativos", () => {
    // Conjunto de hreflang tem de ser auto-referente para o buscador aceitá-lo.
    // Com um idioma só isso parece tautologia; com três é o que impede que a
    // página em espanhol declare só inglês e português.
    for (const entrada of MAPA) {
      const enderecos = Object.values(entrada.alternates?.languages ?? {});
      expect(enderecos, `${entrada.url} não está nos próprios alternativos`).toContain(
        entrada.url
      );
    }
  });

  it("as rotas atrás de bandeira e as sem sitemap não entram por engano", () => {
    // Controle negativo: o sitemap tem lista própria, e o risco de uma lista
    // própria é ela ganhar entrada que a rota não tem. Toda entrada tem de ser
    // de rota que existe.
    const enderecosDeRota = new Set(
      IDIOMAS.flatMap((idioma) =>
        CHAVES_DE_ROTA.map((c: ChaveDeRota) => `${SITE_URL}${caminho(c, idioma)}`)
      )
    );
    for (const entrada of MAPA) {
      expect(enderecosDeRota.has(entrada.url), `${entrada.url} não é rota do SLUG`).toBe(
        true
      );
    }
  });
});
