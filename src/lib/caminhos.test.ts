import { describe, expect, it } from "vitest";
import {
  caminho,
  CHAVES_DE_ROTA,
  destinoDoIdioma,
  FORA_DO_IDIOMA,
  IDIOMA_PADRAO,
  IDIOMAS,
  idiomaPublicado,
  textoEm,
} from "./caminhos";

/**
 * Os endereços do site (#128).
 *
 * Os valores esperados aqui são **datilografados**, e não montados com
 * `caminho()`. Montar com a própria função faria o teste concordar com ela em
 * qualquer valor que ela devolvesse.
 */
describe("caminho", () => {
  it("a home é o próprio prefixo, sem barra sobrando", () => {
    // `/en/` sairia no canônico e no sitemap como um endereço diferente de
    // `/en`, e o Next ainda redirecionaria um para o outro.
    expect(caminho("home")).toBe("/en");
  });

  it("os nove slugs são os aprovados, em inglês", () => {
    expect(caminho("painel")).toBe("/en/dashboard");
    expect(caminho("apostas")).toBe("/en/bets");
    expect(caminho("historico")).toBe("/en/history");
    expect(caminho("adms")).toBe("/en/tipsters");
    expect(caminho("estatisticas")).toBe("/en/stats");
    expect(caminho("perguntas")).toBe("/en/faq");
    expect(caminho("calculadora")).toBe("/en/calculator");
    expect(caminho("termos")).toBe("/en/terms");
    expect(caminho("privacidade")).toBe("/en/privacy");
  });

  it("toda chave tem caminho, e nenhum repete", () => {
    const todos = CHAVES_DE_ROTA.map((chave) => caminho(chave));
    expect(todos).toHaveLength(10);
    expect(new Set(todos).size).toBe(todos.length);
    for (const c of todos) expect(c.startsWith(`/${IDIOMA_PADRAO}`)).toBe(true);
  });
});

describe("textoEm", () => {
  it("o `/en` serve inglês, e diz isso", () => {
    // Entre a #128 e a #218 esta asserção dizia o contrário, e era verdade: as
    // rotas viraram primeiro e o dicionário depois, então o `lang`, o
    // `og:locale` e a chave do `hreflang` descreviam o texto que existia
    // — português — e não o endereço em que ele morava. A #218 traduziu, e os
    // dois lados passaram a coincidir.
    //
    // A asserção continua datilografada, e não montada de `IDIOMA_PADRAO`:
    // é ela que fica vermelha se alguém publicar um idioma sem traduzir o
    // dicionário dele, que é o erro que a tabela existe para tornar visível.
    expect(textoEm("en")).toEqual({ lang: "en", og: "en_US" });
  });

  it("todo idioma publicado tem as duas etiquetas", () => {
    for (const idioma of IDIOMAS) {
      expect(textoEm(idioma).lang.length, idioma).toBeGreaterThan(0);
      expect(textoEm(idioma).og, idioma).toMatch(/^[a-z]{2}(_[A-Z]{2})?$/);
    }
  });
});

describe("idiomaPublicado", () => {
  it("diz sim para o publicado e não para o resto", () => {
    expect(idiomaPublicado("en")).toBe(true);
    expect(idiomaPublicado("pt")).toBe(false);
    expect(idiomaPublicado("")).toBe(false);
    expect(idiomaPublicado("EN")).toBe(false);
  });
});

describe("destinoDoIdioma", () => {
  it("a raiz vai para o idioma padrão, sem barra no fim", () => {
    expect(destinoDoIdioma("/")).toBe("/en");
  });

  it("endereço sem idioma ganha o prefixo", () => {
    expect(destinoDoIdioma("/dashboard")).toBe("/en/dashboard");
    // O que não existe também ganha: é assim que ele cai no 404 **do site**,
    // com menu e com os seis atalhos, em vez da tela padrão do Next.
    expect(destinoDoIdioma("/nao-existe")).toBe("/en/nao-existe");
  });

  it("quem já tem idioma fica onde está", () => {
    expect(destinoDoIdioma("/en")).toBeNull();
    expect(destinoDoIdioma("/en/dashboard")).toBeNull();
    expect(destinoDoIdioma("/en/nao-existe")).toBeNull();
  });

  it("o que não é página fica onde está", () => {
    for (const fora of FORA_DO_IDIOMA) {
      expect(destinoDoIdioma(`/${fora}`), fora).toBeNull();
      expect(destinoDoIdioma(`/${fora}/qualquer`), fora).toBeNull();
    }
    // Arquivo tem ponto no nome, e endereço de norma também.
    expect(destinoDoIdioma("/robots.txt")).toBeNull();
    expect(destinoDoIdioma("/sitemap.xml")).toBeNull();
    expect(destinoDoIdioma("/fontes/dm-serif-display.ttf")).toBeNull();
  });
});

/**
 * ## A trava do segundo idioma
 *
 * Este teste fica **vermelho** no dia em que `IDIOMAS` ganhar um segundo item.
 * Não é defeito: é o recado de que os lugares listados abaixo decidem o idioma
 * por `IDIOMA_PADRAO` e precisam passar a decidi-lo por pedido.
 *
 * A estrutura — segmento `[locale]`, `caminhos.ts`, `hreflang`, sitemap por
 * idioma × rota — já está pronta e não muda. O que falta é a seleção por
 * pedido nos links, e está escrito aqui para a decisão não depender de alguém
 * se lembrar.
 */
describe("o que o segundo idioma vai cobrar", () => {
  it("enquanto há um idioma só, estes lugares podem usar o padrão", () => {
    const PENDENTES = [
      "src/components/Navigation.tsx — os sete links do menu e a marca",
      "src/components/Footer.tsx — os oito links do rodapé",
      "src/app/not-found.tsx — os seis atalhos e o botão de voltar",
      "src/app/layout.tsx — o `lang` do <html>, que hoje sai do idioma padrão",
      "src/app/[locale]/error.tsx — o botão de voltar ao início",
      "src/app/[locale]/page.tsx — os dois links da home",
      "src/app/[locale]/dashboard/page.tsx — os quatro links do painel",
      "src/app/[locale]/history/page.tsx — o link para o painel",
      "src/components/BlocoDeRisco.tsx — o link para o dia",
      "src/components/CalendarioDeLucro.tsx — o link para o dia",
      "src/lib/perguntas.ts — as duas ações de resposta",
      "src/texto/home.ts — a barra de endereço falsa da prévia",
    ];

    expect(
      IDIOMAS.length,
      `há mais de um idioma publicado: estes lugares precisam escolher por pedido, e não pelo padrão.\n- ${PENDENTES.join("\n- ")}`
    ).toBe(1);
  });
});
