import { IDIOMA_PADRAO } from "@/lib/caminhos";
import { Footer } from "@/components/Footer";
import { Navigation } from "@/components/Navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { caminho } from "@/lib/caminhos";
import { textoDaMoldura } from "@/texto/moldura";
import { textoDaPaginaNaoEncontrada } from "@/texto/naoEncontrada";

// Lido no idioma padrão: a casca da raiz não vê parâmetro de segmento, e
// `headers()` aqui tornaria todas as páginas dinâmicas. Está preso pela lista
// `PENDENTES` de `src/lib/caminhos.test.ts`, que acusa no segundo idioma.
const T = textoDaMoldura(IDIOMA_PADRAO);
const N = textoDaPaginaNaoEncontrada(IDIOMA_PADRAO);

const ATALHOS = [
  { href: caminho("painel"), nome: T.rotas.painel, texto: N.atalhos.painel },
  { href: caminho("apostas"), nome: T.rotas.apostas, texto: N.atalhos.apostas },
  { href: caminho("historico"), nome: T.rotas.historico, texto: N.atalhos.historico },
  { href: caminho("adms"), nome: T.rotas.adms, texto: N.atalhos.adms },
  {
    href: caminho("estatisticas"),
    nome: T.rotas.estatisticas,
    texto: N.atalhos.estatisticas,
  },
  { href: caminho("perguntas"), nome: T.rotas.perguntas, texto: N.atalhos.perguntas },
];

/**
 * O título e o `robots` do 404.
 *
 * O `metadata` de um `not-found.tsx` é lido quando o Next monta a rota
 * `/_not-found` a partir dele — o que só acontece porque existe um
 * `layout.tsx` na raiz de `app/`. Enquanto o `<html>` morou dentro de
 * `[locale]`, esta rota era a interna do Next e um `metadata` aqui não era
 * lido por ninguém; o docblock de `src/app/layout.tsx` conta o caso.
 */
export const metadata: Metadata = {
  title: textoDaPaginaNaoEncontrada(IDIOMA_PADRAO).titulo,
  // Página de erro não tem o que indexar, e ainda faria o buscador guardar um
  // endereço quebrado como se fosse conteúdo.
  robots: { index: false, follow: true },
};

/**
 * O 404 do site, na raiz de `app/`.
 *
 * Fica aqui, e não sob `[locale]`, porque é a raiz que o Next procura para
 * qualquer endereço que não case com rota nenhuma: `/en/nao-existe`,
 * `/index.html`, `/api/inexistente`. Sob o segmento, os três caíam na tela
 * padrão do Next — "404 — This page could not be found", título e mais nada.
 * Desde a #218 a diferença não é de idioma: é a voz do site, os seis atalhos e
 * a casca do documento que este `layout.tsx` da raiz garante.
 *
 * Os atalhos usam `caminho()`, então eles já saem com o prefixo do idioma.
 */
/**
 * O 404 desenha a sua própria moldura (#511).
 *
 * A moldura visível saiu do layout da raiz e foi para `[locale]/layout.tsx`,
 * que esta rota não atravessa: `/_not-found` compõe-se só de
 * `app/layout.tsx` mais este arquivo. Sem o que vem abaixo, o 404 perderia o
 * menu, o rodapé e o `<main>`.
 *
 * - `Navigation` sai de graça: é componente de cliente, não recebe
 *   propriedade nenhuma e tira o idioma de `useIdioma()`, que aqui cai em
 *   `IDIOMA_PADRAO` por desenho — o docblock do gancho nomeia este caso.
 * - O `<main id="conteudo">` não é enfeite: é o alvo do atalho "pular para o
 *   conteúdo", que ficou na raiz. Sem ele o atalho aponta para um id que não
 *   existe, e a página perde o landmark.
 * - O `mt-auto` do rodapé continua a prendê-lo em baixo, porque os dois
 *   provedores da raiz não emitem elemento no DOM.
 *
 * Não leva Fragment com chave: aqui não há `children` de roteador para
 * suspender.
 */
export default function NaoEncontrada() {
  return (
    <>
      <Navigation />
      <main id="conteudo" className="flex-1">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="bg-[var(--bg-card)] border border-tinta/[0.07] rounded-2xl p-8 sm:p-10 shadow-sm animate-entrada">
            <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] text-[11px] font-bold uppercase tracking-wider">
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              {N.selo}
            </span>

            <h1 className="font-serif text-3xl sm:text-4xl text-[var(--text)] tracking-tight mt-4">
              {N.cabecalho}
            </h1>
            <p className="text-sm text-[var(--text-2)] mt-2 leading-relaxed">{N.texto}</p>

            <nav aria-label={N.atalhos.aria} className="grid sm:grid-cols-2 gap-2 mt-6">
              {ATALHOS.map((a) => (
                <Link
                  key={a.href}
                  href={a.href}
                  className="group/atalho block p-3 rounded-xl border border-tinta/[0.07] bg-[var(--bg-soft)] hover:border-[color:color-mix(in_srgb,var(--accent)_45%,transparent)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] transition-colors"
                >
                  <span className="block text-sm font-bold text-[var(--text)] group-hover/atalho:text-[var(--accent)] transition-colors">
                    {a.nome}
                  </span>
                  <span className="block text-[11.5px] text-[var(--text-3)]">
                    {a.texto}
                  </span>
                </Link>
              ))}
            </nav>

            <Link
              href={caminho("home")}
              className="inline-flex items-center gap-2 mt-6 px-4 py-2 rounded-full bg-[var(--text)] text-[var(--bg)] text-xs font-bold hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--accent)] transition-opacity"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              {N.voltar}
            </Link>
          </div>
        </div>
      </main>
      <Footer idioma={IDIOMA_PADRAO} />
    </>
  );
}
