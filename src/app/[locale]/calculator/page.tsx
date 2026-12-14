import { idiomaDaRota } from "@/lib/metadados";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalculadoraEV } from "@/components/CalculadoraEV";
import { caminho, idiomaPublicado } from "@/lib/caminhos";
import type { ParamsDeIdioma } from "@/lib/metadados";
import { textoDaCalculadora } from "@/texto/calculadora";
import { textoDasRotas } from "@/texto/rotas";

/**
 * A calculadora de valor esperado (#71).
 *
 * Ainda não está decidido se ela vai ser aberta a todos ou exclusiva do canal
 * pago. Até lá, a página existe só para quem tem o endereço: fica fora do menu,
 * fora do sitemap e pede para não ser indexada. Divulgar é tirar o `robots`
 * daqui, pôr a rota no `sitemap.ts` e um link no menu ou no rodapé.
 *
 * É **uma das duas** rotas que não passam por `metadadosDeRota` (#128, #327):
 * a outra é a home, que refaz a fiação à mão no layout. A isenção das duas está
 * declarada, com motivo, em `src/texto/metadadosDeRota.test.ts`, e o teste fica
 * vermelho no dia em que uma delas passar a usar o invólucro. Aquela função
 * monta `hreflang`, `openGraph` e `twitter`, e numa página que pede para não
 * ser indexada oferecer alternativas de idioma ao buscador é dizer duas
 * coisas opostas. O canônico, esse sim, sai de `caminhos.ts` como o das
 * outras — era o literal que envelhecia.
 */
export async function generateMetadata({ params }: ParamsDeIdioma): Promise<Metadata> {
  const { locale } = await params;
  if (!idiomaPublicado(locale)) notFound();
  return {
    title: textoDasRotas(locale).calculadora.titulo,
    description: textoDasRotas(locale).calculadora.descricao,
    alternates: { canonical: caminho("calculadora", locale) },
    robots: { index: false, follow: false },
  };
}

export default async function CalculadoraPage({ params }: ParamsDeIdioma) {
  const idioma = await idiomaDaRota(params);
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6 animate-entrada">
      <header>
        <h1 className="font-serif text-3xl sm:text-4xl text-[var(--text)] tracking-tight">
          {textoDasRotas(idioma).calculadora.titulo}
        </h1>
        <p className="text-sm text-[var(--text-2)] mt-2 leading-relaxed max-w-2xl">
          {textoDaCalculadora(idioma).pagina.intro}
        </p>
      </header>

      <CalculadoraEV />

      <p className="text-[11.5px] text-[var(--text-3)] leading-relaxed max-w-3xl">
        {textoDaCalculadora(idioma).pagina.aviso}
      </p>
    </div>
  );
}
