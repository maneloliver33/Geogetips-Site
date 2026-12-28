import type { ResolvedMetadata, ResolvingMetadata } from "next";
import { describe, expect, it } from "vitest";
import { IDIOMA_PADRAO, IDIOMAS } from "./caminhos";
import { idiomasAlternativos, metadadosDaRota } from "./metadados";

/**
 * O endereço que o Next monta para `src/app/opengraph-image.tsx`, como ele sai
 * no HTML do build: absoluto pelo `metadataBase`, e com a chave de versão que
 * o Next tira do conteúdo do arquivo.
 *
 * É um exemplo **real**, lido no `.next-verifica` em 10/12, e serve para a
 * forma ficar à vista: absoluto, e com chave de versão. A chave muda quando o
 * arquivo da imagem muda, e nada aqui a confere contra o build — aqui ela só
 * entra e volta. Quem confere o endereço de verdade é
 * `e2e/celular-e-compartilhamento.spec.ts`, nos bytes servidos.
 */
const IMAGEM = "https://geogetips.com/opengraph-image?e8bbe2ec3f21fcee";

/**
 * Um pai resolvido, de mentira.
 *
 * O segundo argumento de `generateMetadata` é uma promessa dos metadados já
 * resolvidos dos segmentos de cima. `ResolvedMetadata` tem perto de quarenta
 * campos obrigatórios, e montá-los todos aqui não provaria nada a mais: o que
 * esta função faz com o pai são **duas leituras**, `openGraph.images` e
 * `twitter.images`. Por isso o molde, com o `as` explicado em vez de
 * escondido.
 */
function paiCom(imagens: { url: string }[] | undefined): ResolvingMetadata {
  return Promise.resolve({
    openGraph: { images: imagens },
    twitter: { images: imagens },
  } as unknown as ResolvedMetadata);
}

/** O pai de verdade: o layout da raiz, com a imagem da convenção de arquivo. */
const PAI = () => paiCom([{ url: IMAGEM }]);

/**
 * O que estes testes seguram é o **argumento central da #128**: a chave do
 * `hreflang`, o `og:locale` e o `lang` do `<html>` dizem a língua do *texto*,
 * e o segmento da URL diz qual *edição* é a página. São perguntas diferentes,
 * e a tabela `TEXTO_EM` de `caminhos.ts` é o único lugar onde a resposta de
 * cada uma está escrita.
 *
 * Os valores esperados são **datilografados**, e não montados com `caminho()`
 * nem com `textoEm()`: um teste que recalcula com a mesma função passa até
 * quando a função está errada.
 *
 * ## Estes testes já cobraram uma vez, e foi o serviço deles
 *
 * Escritos na #219 com `pt-BR`/`pt_BR`, porque era o que o site servia: a rota
 * `/en` existia e o dicionário ainda estava em português. O docblock deles
 * dizia que a #218 os deixaria vermelhos, pedindo `en`/`en_US` — e foi o que
 * aconteceu. A lista de linhas trocadas abaixo é a lista do que a tradução
 * tinha de acertar junto, e nenhum item dela dependeu de alguém se lembrar.
 *
 * Cobraram outra vez na #449, ao contrário: o português voltou, agora como
 * segundo idioma, e estas duas reprovaram a pedir a chave `pt-BR` que o
 * conjunto passou a ter. De novo, ninguém teve de se lembrar.
 */
describe("idiomasAlternativos", () => {
  it("a chave é a língua do texto, e não o segmento da URL", () => {
    expect(idiomasAlternativos("home")).toEqual({
      en: "/en",
      "pt-BR": "/pt",
      "x-default": "/en",
    });
  });

  it("vale para rota interna, com o slug em inglês", () => {
    // O slug não se traduz: `SLUG`, em `caminhos.ts`, não é por idioma, e
    // `/pt/dashboard` é o mesmo endereço noutra língua. Quem muda é a chave
    // — `pt-BR`, que é o `lang` do texto, e não o `pt` do segmento.
    expect(idiomasAlternativos("painel")).toEqual({
      en: "/en/dashboard",
      "pt-BR": "/pt/dashboard",
      "x-default": "/en/dashboard",
    });
  });

  it("tem uma chave por idioma publicado, mais o x-default", () => {
    const mapa = idiomasAlternativos("apostas");
    expect(Object.keys(mapa)).toHaveLength(IDIOMAS.length + 1);
    expect(mapa["x-default"]).toBe(`/${IDIOMA_PADRAO}/bets`);
  });

  it("o conjunto é auto-referente: a rota aponta para si mesma", () => {
    // Sem isto o buscador descarta o conjunto inteiro de hreflang.
    const mapa = idiomasAlternativos("historico");
    expect(Object.values(mapa)).toContain("/en/history");
  });
});

describe("metadadosDaRota", () => {
  const TEXTO = { titulo: "Bets", descricao: "Every bet the group has sent." };

  it("o canônico sai da chave e do idioma, e não de literal", async () => {
    const meta = await metadadosDaRota(
      "apostas",
      TEXTO,
      Promise.resolve({ locale: "en" }),
      PAI()
    );
    expect(meta.alternates?.canonical).toBe("/en/bets");
  });

  it("o og:locale e a chave do hreflang falam da mesma língua", async () => {
    const meta = await metadadosDaRota(
      "apostas",
      TEXTO,
      Promise.resolve({ locale: "en" }),
      PAI()
    );
    // Os dois saem de `TEXTO_EM`: um com hífen, como manda o BCP 47, o outro
    // com sublinhado, como manda o Open Graph. Se um deles passar a sair do
    // segmento da URL, este par deixa de casar.
    expect(meta.openGraph?.locale).toBe("en_US");
    expect(meta.alternates?.languages).toHaveProperty("en");
  });

  it("o título da aba é o da rota, e o template compõe o resto", async () => {
    const meta = await metadadosDaRota(
      "apostas",
      TEXTO,
      Promise.resolve({ locale: "en" }),
      PAI()
    );
    expect(meta.title).toBe("Bets");
    expect(meta.openGraph?.title).toBe("Bets · GeogeTips");
  });

  /**
   * A imagem do cartão (#221).
   *
   * A mescla de metadados do Next é rasa: declarar `openGraph` numa rota
   * substitui o do pai, imagens inclusas. Esta função declarava os dois
   * cartões sem as imagens, e as seis rotas internas saíam **sem `og:image`**
   * enquanto declaravam `twitter:card = summary_large_image` — prévia de
   * texto onde se prometeu cartão com imagem grande.
   *
   * Medido no HTML do build de 06/12: `/en` e `/en/calculator` com 1
   * `property="og:image"`, as seis com 0.
   */
  describe("a imagem do cartão", () => {
    it("sai do pai, nos dois cartões, com o endereço que ele resolveu", async () => {
      const meta = await metadadosDaRota(
        "apostas",
        TEXTO,
        Promise.resolve({ locale: "en" }),
        PAI()
      );
      // O endereço vai inteiro, com a chave de versão: é ela que faz o robô
      // de prévia buscar a imagem de novo quando o arquivo muda. Reescrever
      // como `/opengraph-image` daria duas URLs para a mesma imagem.
      expect(meta.openGraph?.images).toEqual([{ url: IMAGEM }]);
      expect(meta.twitter?.images).toEqual([{ url: IMAGEM }]);
    });

    it("não promete cartão grande sem mandar imagem", async () => {
      // As duas metades da promessa, na mesma asserção: era exatamente este
      // par que a #221 encontrou desfeito.
      const meta = await metadadosDaRota(
        "perguntas",
        TEXTO,
        Promise.resolve({ locale: "en" }),
        PAI()
      );
      // Por `toMatchObject` porque o tipo de `twitter` é uma união — `card` é
      // o que escolhe o ramo, e não existe no tipo de cima.
      expect(meta.twitter).toMatchObject({ card: "summary_large_image" });
      expect(meta.twitter?.images).not.toBeUndefined();
    });

    it("pai sem imagem não vira imagem inventada", async () => {
      // O endereço da imagem mora em um lugar só, que é a convenção de
      // arquivo. Se um dia ela sair, isto fica sem imagem — e não com um
      // caminho datilografado aqui apontando para o que não existe mais.
      const meta = await metadadosDaRota(
        "apostas",
        TEXTO,
        Promise.resolve({ locale: "en" }),
        paiCom(undefined)
      );
      expect(meta.openGraph?.images).toBeUndefined();
      expect(meta.twitter?.images).toBeUndefined();
    });
  });
});
