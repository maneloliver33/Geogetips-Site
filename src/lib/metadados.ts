import type { Metadata, ResolvedMetadata, ResolvingMetadata } from "next";
import { notFound } from "next/navigation";
import {
  caminho,
  type ChaveDeRota,
  type Idioma,
  IDIOMA_PADRAO,
  IDIOMAS,
  idiomaPublicado,
  textoEm,
} from "./caminhos";

interface Pagina {
  titulo: string;
  descricao: string;
  /** A chave da rota, que não se traduz. O caminho sai dela e do idioma. */
  rota: ChaveDeRota;
  idioma: Idioma;
  /**
   * O que os segmentos de cima já resolveram.
   *
   * Entra só pelas **imagens** do cartão: é de lá que elas vêm, e sem elas
   * esta função apagava as que a convenção de arquivo havia posto (#221).
   */
  herdado: ResolvedMetadata;
}

/**
 * Os `hreflang` de uma rota: um por idioma publicado, mais o `x-default`.
 *
 * Com **um** idioma isso parece inútil e não é: um conjunto de hreflang tem de
 * ser auto-referente para o buscador aceitá-lo, ou seja, a página precisa
 * apontar para si mesma. E o `x-default` diz para onde mandar quem não casa
 * com nenhum idioma.
 *
 * A **chave** é a língua do texto (`textoEm`), e não o segmento da URL. O
 * hreflang serve para o buscador escolher a quem servir cada endereço: dizer
 * `en -> /en` enquanto o texto estivesse em português pediria para servir uma
 * página portuguesa a quem fala inglês. Entre a #128 e a #218 saía
 * `pt-BR -> /en`, que era o que de fato existia; a #218 traduziu o dicionário,
 * e hoje os dois lados coincidem: sai `en -> /en`. Ver a tabela `TEXTO_EM` em
 * `caminhos.ts`.
 *
 * Quando o segundo idioma entrar, esta função já o inclui sem ninguém mexer
 * nela: ela percorre `IDIOMAS`.
 *
 * ## Por que a `base`, e por que não uma função irmã (#447)
 *
 * Os dois consumidores querem o mesmo mapa em formatos diferentes. O metadado
 * da página quer **relativo**, porque o `metadataBase` do layout da raiz já o
 * resolve; o sitemap quer **absoluto**, porque um sitemap só aceita endereço
 * completo. A diferença é real e não é gosto de quem escreveu.
 *
 * Escrever uma `idiomasAlternativosAbsolutos` seria o segundo laço sobre
 * `IDIOMAS` — e é a divergência que a #445 acabou de tirar de `caminhos.ts`:
 * idioma novo entra num dos dois e some do outro, e o que some é o do sitemap,
 * que ninguém olha. Com a base no argumento, o laço é um e quem chama diz de
 * que formato precisa.
 *
 * O padrão é `""`, então a chamada sem argumento continua devolvendo relativo
 * — é isso que mantém verdes as travas de formato de `metadados.test.ts`, que
 * existem para alguém não "consertar" o relativo achando que é esquecimento.
 */
export function idiomasAlternativos(
  rota: ChaveDeRota,
  base = ""
): Record<string, string> {
  const mapa: Record<string, string> = {};
  for (const idioma of IDIOMAS) {
    mapa[textoEm(idioma).lang] = `${base}${caminho(rota, idioma)}`;
  }
  mapa["x-default"] = `${base}${caminho(rota, IDIOMA_PADRAO)}`;
  return mapa;
}

/**
 * Metadados de uma página interna.
 *
 * As páginas são client components e não podem exportar `metadata`, então cada
 * rota ganhou um layout.tsx só para isto. Antes as seis saíam com o mesmo
 * <title>: aba do navegador, histórico e resultado de busca não distinguiam o
 * Painel das Apostas.
 *
 * O openGraph vai inteiro, e não só o título: a mescla de metadados do Next é
 * **rasa**, e um openGraph declarado numa rota substitui o do pai em vez de se
 * somar a ele. Daí siteName, locale e url estarem repetidos aqui.
 *
 * ## As imagens vêm do pai, e não de um endereço escrito aqui (#221)
 *
 * A substituição rasa também levava as **imagens**. `src/app/opengraph-image.tsx`
 * é convenção de arquivo: o Next põe o `og:image` e o `twitter:image` nos
 * metadados das rotas abaixo dele, e esta função os apagava ao declarar o
 * openGraph de novo. Medido no HTML do build de 06/12, contando
 * `property="og:image"`:
 *
 * | página | antes | depois |
 * | --- | --- | --- |
 * | `/en`, `/en/calculator` | 1 | 1 |
 * | as seis de então que passavam por aqui | **0** | 1 |
 *
 * E as oito de então declaravam `twitter:card = summary_large_image` — prometiam cartão
 * com imagem grande e não mandavam imagem. Link de `/en/bets` colado no
 * Telegram saía como prévia de texto.
 *
 * Por que a home escapava, com o mesmo openGraph declarado em
 * `[locale]/layout.tsx`: a diferença medida é o número de segmentos que
 * declaram openGraph no caminho — um na home, dois nas seis de então. Não afirmo o
 * mecanismo do Next; o que está medido é a tabela. **O arranjo de agora não
 * depende dele:** todo segmento que declara openGraph passa adiante as imagens
 * que recebeu, e por isso todas saem iguais.
 *
 * As imagens vêm do `parent` de `generateMetadata`, e não de um
 * `"/opengraph-image"` datilografado, por dois motivos. A convenção de arquivo
 * continua sendo o único lugar que decide qual é a imagem — tamanho e texto
 * alternativo inclusos. E o endereço que o Next monta leva uma chave de versão
 * (`?e8bbe2ec…`, do conteúdo do arquivo): escrever o caminho nu daria **duas**
 * URLs para a mesma imagem, e a dos seis ficaria presa no cache do robô de
 * prévia para sempre.
 *
 * ## Recebe a chave da rota, e não o caminho (#128)
 *
 * Não é exportada: quem chama de fora é `metadadosDaRota`, que espera o
 * `params` antes. Exportar as duas deixaria a porta sem o estreitamento de
 * tipo que ela faz.
 *
 * O caminho sai de `caminhos.ts`, a partir da chave e do idioma. Antes era
 * `caminho: "/painel"`, datilografado em sete lugares — e cada um deles era uma
 * chance de o canônico apontar para um endereço que não existe mais.
 */
function metadadosDaPagina({
  titulo,
  descricao,
  rota,
  idioma,
  herdado,
}: Pagina): Metadata {
  const tituloCompleto = `${titulo} · GeogeTips`;
  const url = caminho(rota, idioma);
  return {
    title: titulo,
    description: descricao,
    alternates: { canonical: url, languages: idiomasAlternativos(rota) },
    openGraph: {
      type: "website",
      locale: textoEm(idioma).og,
      siteName: "GeogeTips",
      url,
      title: tituloCompleto,
      description: descricao,
      images: herdado.openGraph?.images,
    },
    twitter: {
      card: "summary_large_image",
      site: "@GeogeTips",
      title: tituloCompleto,
      description: descricao,
      images: herdado.twitter?.images,
    },
  };
}

/** O que o Next entrega a uma rota sob `[locale]`. */
export interface ParamsDeIdioma {
  params: Promise<{ locale: string }>;
}

/**
 * O idioma de uma rota, para componente de **servidor** (#444).
 *
 * O par do `useIdioma` de `src/hooks`, e existe pelo mesmo motivo: sem ele cada
 * página repetiria a mesma dança de três linhas — esperar `params`, estreitar o
 * `locale`, decidir o que fazer com valor fora da lista.
 *
 * O `notFound()` não é precaução: o segmento `[locale]` casa com **qualquer**
 * coisa, e `dynamicParams = false` só vale para o que o build gerou. Pedido
 * direto a `/xx/dashboard` chega aqui com `locale = "xx"`, e sem a conferência
 * entraria no dicionário como chave inexistente.
 *
 * `metadadosDaRota` faz a mesma conferência, e as duas são necessárias: o
 * metadado e o corpo da página são renderizados por caminhos diferentes.
 */
export async function idiomaDaRota(params: Promise<{ locale: string }>): Promise<Idioma> {
  const { locale } = await params;
  if (!idiomaPublicado(locale)) notFound();
  return locale;
}

/**
 * Os metadados de uma rota interna, a partir da chave e do idioma da URL.
 *
 * As sete rotas faziam isto com `export const metadata`, e um `const` não vê
 * os parâmetros da rota — então o canônico era datilografado em cada uma.
 * Aqui o caminho sai de `caminhos.ts`, e a espera do `params` (promessa, no
 * Next 15) acontece num lugar só.
 *
 * O 404 é defensivo: `dynamicParams = false` no layout do segmento já barra
 * idioma que não esteja publicado. Ele está aqui porque é o que **estreita o
 * tipo** — sem ele `locale` seria `string`, e o canônico sairia com o que
 * viesse na URL.
 *
 * O `pai` é o segundo argumento que o Next entrega a `generateMetadata`, e é
 * por onde as imagens do cartão chegam (#221). Esperá-lo não torna a rota
 * dinâmica: todas continuam estáticas no build.
 */
export async function metadadosDaRota(
  rota: ChaveDeRota,
  texto: { titulo: string; descricao: string },
  params: Promise<{ locale: string }>,
  pai: ResolvingMetadata
): Promise<Metadata> {
  const { locale } = await params;
  if (!idiomaPublicado(locale)) notFound();
  return metadadosDaPagina({ ...texto, rota, idioma: locale, herdado: await pai });
}
