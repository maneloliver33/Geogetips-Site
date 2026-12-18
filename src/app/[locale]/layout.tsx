import { caminho, type Idioma, IDIOMAS, idiomaPublicado, textoEm } from "@/lib/caminhos";
import { Fragment } from "react";
import { Footer } from "@/components/Footer";
import { Navigation } from "@/components/Navigation";
import { idiomasAlternativos } from "@/lib/metadados";
import { textoDasRotas } from "@/texto/rotas";
import type { Metadata, ResolvingMetadata } from "next";
import { notFound } from "next/navigation";

/** As páginas que o Next gera: uma árvore por idioma publicado. */
export function generateStaticParams(): { locale: Idioma }[] {
  return IDIOMAS.map((locale) => ({ locale }));
}

/**
 * Fora de `generateStaticParams`, 404.
 *
 * O segmento `[locale]` casa com qualquer coisa, e sem isto `/qualquer-coisa`
 * renderizaria a home inteira como se fosse um idioma — endereço que o
 * buscador indexaria e que nunca deixaria de existir.
 */
export const dynamicParams = false;

/** Os parâmetros da rota chegam como promessa no Next 15. */
interface Props {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

/**
 * Os metadados da home — o que depende do idioma da URL.
 *
 * É `generateMetadata`, e não `export const metadata`, porque um `const` não vê
 * os parâmetros da rota, e o canônico e o `hreflang` saem do idioma.
 *
 * O que **não** está aqui, e sim no layout da raiz: `metadataBase`,
 * `title.template`, `description`, `applicationName`, `keywords` e `robots`.
 * Nenhum deles depende do idioma, e a raiz precisa deles para a rota
 * `/_not-found` sair com título e `metadataBase` resolvido.
 *
 * As **imagens** do cartão saem do `pai`, que aqui é o layout da raiz — onde a
 * convenção `src/app/opengraph-image.tsx` as põe. A home saía com imagem mesmo
 * sem esta linha, e por um comportamento do Next que não consegui explicar; a
 * #221 pôs a linha para ela não depender dele. O docblock de
 * `metadadosDaPagina`, em `src/lib/metadados.ts`, tem a medição.
 */
export async function generateMetadata(
  { params }: Props,
  pai: ResolvingMetadata
): Promise<Metadata> {
  const { locale } = await params;
  if (!idiomaPublicado(locale)) notFound();
  const { titulo: TITULO, descricao: DESCRICAO } = textoDasRotas(locale).home;
  const url = caminho("home", locale);
  const herdado = await pai;

  return {
    alternates: { canonical: url, languages: idiomasAlternativos("home") },
    openGraph: {
      type: "website",
      locale: textoEm(locale).og,
      url,
      siteName: "GeogeTips",
      title: TITULO,
      description: DESCRICAO,
      images: herdado.openGraph?.images,
    },
    twitter: {
      card: "summary_large_image",
      site: "@GeogeTips",
      title: TITULO,
      description: DESCRICAO,
      images: herdado.twitter?.images,
    },
  };
}

/**
 * O segmento do idioma desenha a moldura visível (#511).
 *
 * Até esta issue ele devolvia `children` pelado, e `Navigation`, `<main>` e
 * `Footer` viviam no layout da raiz. Quem está fora de `[locale]` não vê o
 * parâmetro da rota, então o rodapé não conseguia seguir o idioma por mais
 * que se mexesse nele — o que o prendia era o pai.
 *
 * `<html>`, `<body>`, o script de tema, o atalho de pular e os dois
 * provedores ficam na raiz, porque o `/_not-found` também precisa deles e
 * aquela rota não tem segmento de idioma.
 *
 * ## O Fragment com chave veio junto, e tinha de vir
 *
 * Este `children` é o roteador do Next, que recebe o componente do `error.tsx`
 * por propriedade. Pô-lo dentro de um `<main>` sem o Fragment é a forma que o
 * docblock da raiz avisava ser perigosa.
 *
 * Medido nas duas formas que faltariam, com a moldura já aqui: `{children}`
 * direto no `<main>`, e `<>{children}</>`. As duas põem vermelhas, em
 * `e2e/hidratacao.spec.ts`, a prova *"nenhum elemento HTML hidrata um filho
 * que espera chunk"* — que corre uma vez por entrada de `TELAS` — e *"com o
 * chunk do error.tsx atrasado, a Home hidrata sem erro"*.
 *
 * Pelo nome e não pelo número, porque número de linha num comentário apodrece
 * à primeira edição do arquivo ao lado.
 *
 * Antes havia dois Fragments entre o `<main>` e o roteador, e um era do
 * próprio Next. Com a moldura aqui, o do Next passou a estar **acima** do
 * `<main>`: a proteção de brinde desapareceu, e por isso o nosso desceu.
 *
 * A chave é obrigatória. `<>{children}</>` não serve: o React desfaz Fragment
 * de filho único e não sobra fibra para segurar o cursor.
 */
export default async function LayoutDoIdioma({ children, params }: Props) {
  const { locale } = await params;
  // `dynamicParams = false` já barra o que não está publicado; esta pergunta
  // existe para o tipo: sem ela `locale` seria `string`.
  if (!idiomaPublicado(locale)) notFound();

  return (
    <>
      <Navigation />
      <main id="conteudo" className="flex-1">
        <Fragment key="pagina">{children}</Fragment>
      </main>
      <Footer idioma={locale} />
    </>
  );
}
