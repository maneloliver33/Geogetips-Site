import { caminho, type Idioma, IDIOMAS, idiomaPublicado, textoEm } from "@/lib/caminhos";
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
 * O segmento do idioma não desenha nada: `<html>`, `<body>` e a moldura estão
 * no layout da raiz (ver o docblock de `src/app/layout.tsx`, que explica por
 * que eles voltaram para lá). Aqui ficam `generateStaticParams`,
 * `dynamicParams` e os metadados que dependem do idioma.
 */
export default async function LayoutDoIdioma({ children, params }: Props) {
  const { locale } = await params;
  // `dynamicParams = false` já barra o que não está publicado; esta pergunta
  // existe para o tipo: sem ela `locale` seria `string`.
  if (!idiomaPublicado(locale)) notFound();

  return children;
}
