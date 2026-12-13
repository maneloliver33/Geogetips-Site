import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  caminho,
  CHAVES_DE_ROTA,
  destinoDoIdioma,
  FORA_DO_IDIOMA,
  IDIOMA_PADRAO,
  IDIOMAS,
  idiomaPublicado,
  ROTAS_DE_BANDEIRA,
  rotaDeBandeira,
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
    expect(caminho("produtos")).toBe("/en/products");
  });

  it("toda chave tem caminho, e nenhum repete", () => {
    const todos = CHAVES_DE_ROTA.map((chave) => caminho(chave));
    // A contagem é datilografada de propósito: derivar de `CHAVES_DE_ROTA`
    // faria o teste conferir a lista contra ela mesma, e apagar uma chave
    // ficaria verde. Quem acrescenta rota vem mexer aqui, que é o pedido.
    //
    // Onze desde a #13, e a décima primeira é a única que pode redirecionar
    // com a chave declarada — ela depende de bandeira de ambiente, e o mapa de
    // caminhos não consulta bandeira. O docblock de `SLUG` diz por quê.
    expect(todos).toHaveLength(11);
    expect(new Set(todos).size).toBe(todos.length);
    for (const c of todos) expect(c.startsWith(`/${IDIOMA_PADRAO}`)).toBe(true);
  });
});

/**
 * A rota atrás de bandeira, reconhecida pelo caminho (#13).
 *
 * Função pura, aqui fora do `middleware` pelo mesmo motivo que
 * `destinoDoIdioma`: a decisão se testa sem subir servidor.
 */
describe("rotaDeBandeira", () => {
  it("reconhece o caminho da rota de bandeira, com e sem barra no fim", () => {
    expect(rotaDeBandeira("/en/products")).toEqual({ chave: "produtos", idioma: "en" });
    // Barra no fim chega de link colado e de redirecionamento de outra gente.
    // Sem este recorte, o `middleware` deixaria passar e a página renderizaria.
    expect(rotaDeBandeira("/en/products/")).toEqual({ chave: "produtos", idioma: "en" });
  });

  it("devolve o idioma que casou, em todos os idiomas publicados", () => {
    // Percorre `IDIOMAS` de propósito: hoje é um, e no dia do segundo esta
    // asserção cobre o caminho novo sem ninguém vir editá-la. É o contrário da
    // lista `PENDENTES` lá embaixo, que é datilografada e por isso apodreceu —
    // foi assim que esta tela ficou de fora dela (#396).
    //
    // O idioma tem de sobreviver daqui até o redirecionamento: o `middleware`
    // usa `bandeira.idioma` para montar a home. Antes do #396 a função
    // devolvia só a chave, e quem pedia `/fr/products` com a bandeira
    // desligada caía na home inglesa.
    for (const idioma of IDIOMAS) {
      for (const chave of ROTAS_DE_BANDEIRA) {
        expect(rotaDeBandeira(caminho(chave, idioma)), `${chave} em ${idioma}`).toEqual({
          chave,
          idioma,
        });
      }
    }
  });

  it("não confunde rota nenhuma com ela", () => {
    for (const caso of [
      "/en",
      "/en/dashboard",
      "/en/bets",
      "/en/calculator",
      // Sem prefixo de idioma: quem trata é `destinoDoIdioma`, antes. Devolver
      // a chave aqui faria o `middleware` mandar para a home quem merecia
      // o prefixo de idioma — dois redirecionamentos diferentes, e o errado.
      "/products",
      // Prefixo do caminho, e caminho mais fundo: nenhum dos dois é a rota.
      "/en/productsx",
      "/en/products/extra",
      "/",
    ]) {
      expect(rotaDeBandeira(caso), caso).toBeNull();
    }
  });

  it("toda rota declarada atrás de bandeira existe de verdade", () => {
    // Controle positivo, e cerca contra lista que apodrece: entrada aqui com
    // chave que saiu do `SLUG` nem compila, e lista vazia deixaria os dois
    // testes de cima sem o que reconhecer — o primeiro ficaria vermelho, mas o
    // segundo passaria calado, que é o que este pega.
    expect(ROTAS_DE_BANDEIRA.length, "a lista de rotas de bandeira veio vazia").toBe(1);

    for (const chave of ROTAS_DE_BANDEIRA) {
      expect(CHAVES_DE_ROTA, `${chave} não é rota`).toContain(chave);
      expect(rotaDeBandeira(caminho(chave))?.chave, `${chave} não se reconhece`).toBe(
        chave
      );
    }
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

/**
 * ## A rota declarada existe no disco (#315)
 *
 * ### O buraco que isto fecha
 *
 * `ChaveDeRota` sai de `keyof typeof SLUG`, então o compilador cobra que **quem
 * usa** uma chave a tenha declarado. O que ninguém cobrava era o contrário: que
 * a chave declarada tivesse **página**.
 *
 * Uma chave no `SLUG` sem pasta em `src/app/[locale]/` compila, passa
 * `npx tsc --noEmit`, passa a suíte inteira, **entra no `sitemap.xml`** se
 * alguém a acrescentar a `PAGINAS` — e só se manifesta como 404 servido num
 * endereço que o próprio sitemap anuncia ao buscador.
 *
 * A suíte de tela parecia cobrir, e não cobria. `celular-e-compartilhamento`
 * percorre `Object.values(ROTA)` e exige 200 — mas `ROTA` é o mapa
 * **datilografado** de `e2e/rotas.ts`, que não importa de `src/` de propósito.
 * Quem mexer no `SLUG` e esquecer aquele arquivo fica verde dos dois lados. E
 * `conformidade-na-tela` também não pega, por um motivo preciso: **o 404 desenha
 * o rodapé**, porque ele vem do layout da raiz.
 *
 * ### Por que no disco, e não por rota pedida
 *
 * Porque esta trava tem de ficar vermelha **antes** do build, antes do CI de
 * tela e antes de o sitemap anunciar o endereço. Ler o diretório custa
 * milissegundos e não pede servidor.
 */

/** A raiz do segmento de idioma. Datilografada: é a única coisa que não dá para derivar. */
const RAIZ_DAS_ROTAS = join("src", "app", "[locale]");

/**
 * As rotas que existem de verdade: pasta sob `[locale]` **com `page.tsx` dentro**.
 *
 * A pasta sozinha não basta. Uma pasta com só `layout.tsx` — estado meio a
 * meio de quem começou uma rota e parou — não serve página nenhuma, e contar
 * com ela faria a trava dizer que está tudo certo no exato caso que ela existe
 * para pegar.
 */
function rotasNoDisco(): string[] {
  const achadas: string[] = [];
  for (const item of readdirSync(RAIZ_DAS_ROTAS, { withFileTypes: true })) {
    if (!item.isDirectory()) continue;
    if (!readdirSync(join(RAIZ_DAS_ROTAS, item.name)).includes("page.tsx")) continue;
    achadas.push(`/${item.name}`);
  }
  return achadas;
}

/** O slug de uma chave, sem o prefixo de idioma: `painel` dá `/dashboard`, `home` dá `""`. */
function slugDe(chave: (typeof CHAVES_DE_ROTA)[number]): string {
  return caminho(chave).slice(`/${IDIOMA_PADRAO}`.length);
}

describe("a rota declarada existe no disco", () => {
  it("toda chave do SLUG tem página", () => {
    const noDisco = rotasNoDisco();

    // O controle positivo. Sem ele, um diretório ilegível ou renomeado daria
    // lista vazia, o laço abaixo reprovaria tudo — ou, pior, numa versão com
    // `toContain` invertido, passaria calado.
    expect(noDisco.length, "a varredura não achou pasta de rota nenhuma").toBeGreaterThan(
      5
    );

    const orfas: string[] = [];
    for (const chave of CHAVES_DE_ROTA) {
      const slug = slugDe(chave);
      const existe =
        slug === ""
          ? readdirSync(RAIZ_DAS_ROTAS).includes("page.tsx")
          : noDisco.includes(slug);
      if (!existe) orfas.push(`${chave} → ${slug === "" ? "(home)" : slug}`);
    }

    expect(
      orfas,
      `rota declarada em SLUG sem página em ${RAIZ_DAS_ROTAS}. Ela compila, entra no sitemap e responde 404:\n- ${orfas.join("\n- ")}`
    ).toEqual([]);
  });

  it("toda página no disco está declarada", () => {
    // O lado inverso: a rota órfã. Ela responde, e ninguém lhe dá canônico,
    // `hreflang` nem lugar no sitemap — existe para o visitante e não existe
    // para o buscador.
    const declarados = CHAVES_DE_ROTA.map(slugDe);
    const semChave = rotasNoDisco().filter((slug) => !declarados.includes(slug));

    expect(
      semChave,
      `página em ${RAIZ_DAS_ROTAS} sem chave no SLUG. Ela responde, e fica fora do canônico e do sitemap:\n- ${semChave.join("\n- ")}`
    ).toEqual([]);
  });

  it("nenhum slug tem mais de um segmento, que é o que esta trava sabe ler", () => {
    // `rotasNoDisco` lê **um** nível. No dia em que existir `/a/b`, as duas
    // guardas acima passariam a mentir em silêncio: a pasta `b` não apareceria
    // na lista e a chave seria acusada de órfã, ou pior, o contrário.
    //
    // Então a limitação se declara aqui, e fica vermelha quando for ultrapassada.
    // Quem criar rota aninhada torna `rotasNoDisco` recursiva e apaga este teste.
    for (const chave of CHAVES_DE_ROTA) {
      const slug = slugDe(chave);
      expect(
        slug.split("/").length,
        `${chave} → ${slug} tem mais de um segmento`
      ).toBeLessThan(3);
    }
  });
});
