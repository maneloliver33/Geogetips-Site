import type { Metadata, ResolvingMetadata } from "next";
import { notFound } from "next/navigation";
import { type ChaveDeRota, idiomaPublicado } from "@/lib/caminhos";
import { metadadosDaRota } from "@/lib/metadados";
import { textoDasRotas } from "./rotas";

/**
 * O metadado de uma rota, a partir **só** da chave dela.
 *
 * Era a #327. Os oito sítios chamavam `metadadosDaRota` com a chave e o texto
 * como dois argumentos soltos:
 *
 * ```ts
 * return metadadosDaRota("termos", textoDasRotas().termos, params, pai);
 * ```
 *
 * Nada ligava um ao outro. `textoDasRotas().privacidade` ali compilava: o
 * canônico sairia `/en/terms` — certo, porque vem da chave — e o `<title>`
 * sairia "Privacy Policy", porque vem do texto. A página de termos se anunciaria
 * como a de privacidade no Google e no cartão do Telegram, sem reprovar em
 * nada. Era o defeito que `src/texto/rotas.ts` existe para evitar, de volta uma
 * camada acima: o título dito duas vezes, e nada casando as duas.
 *
 * Aqui o texto **sai da chave**, dentro da função. Não há mais par para formar
 * errado.
 *
 * ## Por que num arquivo próprio, e não dentro de `rotas.ts`
 *
 * Porque `@/texto/rotas` é importado por cinco componentes de cliente — as
 * páginas de apostas, painel, histórico, estatísticas e adms, todas com
 * `"use client"` na primeira linha. Pôr este invólucro lá dentro faria cada um
 * desses cinco pacotes carregar `src/lib/metadados.ts` para nada: nenhum deles
 * gera metadado. Aqui, só os oito `generateMetadata` importam.
 *
 * A seta de camada fica de pé: este arquivo é `src/texto/` importando
 * `src/lib/`, que é o sentido que a #151 decidiu e que `src/lib/format.ts` e
 * `src/lib/perguntas.ts` defendem em docblock. O contrário — `metadadosDaRota`
 * buscando o texto em `@/texto/rotas` — passaria lint, tipos, testes, build e
 * knip, porque a cerca de `src/lib/padroes.test.ts` não vigia `metadados.ts`;
 * passaria, e inverteria a seta em silêncio.
 *
 * ## O que isto ainda não impede
 *
 * Passar a chave **do vizinho**: `metadadosDeRota("privacidade", …)` dentro de
 * `terms/page.tsx` compila, e aí as duas metades saem erradas juntas. Quem pega
 * isso é a varredura de disco em `src/lib/caminhos.test.ts`, que confere a chave
 * de cada sítio contra a pasta em que ele está.
 *
 * E a home e a calculadora refazem esta fiação à mão, sem passar por aqui —
 * `src/app/layout.tsx`, `src/app/[locale]/layout.tsx` e
 * `src/app/[locale]/calculator/page.tsx`. Ficam fora de propósito, e a #348
 * registra o caso.
 */
export async function metadadosDeRota(
  rota: ChaveDeRota,
  params: Promise<{ locale: string }>,
  pai: ResolvingMetadata
): Promise<Metadata> {
  // O idioma é preciso **aqui**, antes de chamar, porque é o dicionário que o
  // pede. `metadadosDaRota` refaz a mesma conferência logo em seguida, e isso
  // não é descuido: ela também é chamada direto, por quem não passa por esta
  // função, e cada porta confere a sua.
  const { locale } = await params;
  if (!idiomaPublicado(locale)) notFound();
  return metadadosDaRota(rota, textoDasRotas(locale)[rota], params, pai);
}
