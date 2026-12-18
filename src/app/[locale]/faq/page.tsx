import { idiomaDaRota } from "@/lib/metadados";
import type { ResolvingMetadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import { LinkPlanilha } from "@/components/LinkPlanilha";
import { SecaoTelegram } from "@/components/Telegram";
import type { ParamsDeIdioma } from "@/lib/metadados";
import { metadadosDeRota } from "@/texto/metadadosDeRota";
import { textoDasRotas } from "@/texto/rotas";
import { textoDasPerguntas } from "@/texto/perguntas";

import {
  type Acao,
  dadosEstruturados,
  jsonParaScript,
  METODO,
  perguntasDe,
  valoresDaUnidade,
} from "@/lib/perguntas";

/**
 * As dezessete perguntas, montadas uma vez para a tela e para o JSON-LD.
 *
 * Os valores em reais vêm da biblioteca, que é quem faz a conta; o dicionário
 * monta a frase. Página do servidor, sem estado: roda uma vez, no build.
 */

// O `pai` é por onde as imagens do cartão chegam — ver o docblock de
// `metadadosDaPagina` em `src/lib/metadados.ts` (#221).
export function generateMetadata({ params }: ParamsDeIdioma, pai: ResolvingMetadata) {
  return metadadosDeRota("perguntas", params, pai);
}

/** Link de uma resposta: para fora do site abre em outra aba, dentro dele navega. */
type Texto = ReturnType<typeof textoDasPerguntas>;

function LinkDaResposta({ acao, T }: { acao: Acao; T: Texto }) {
  const classe =
    "inline-flex items-center gap-1 py-[5px] -my-[5px] text-xs font-bold text-[var(--accent)] hover:underline focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded";
  if (acao.href.startsWith("/")) {
    return (
      <Link href={acao.href} className={classe}>
        {T.acoes[acao.id]}
        <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
      </Link>
    );
  }
  return (
    <a href={acao.href} target="_blank" rel="noopener noreferrer" className={classe}>
      {T.acoes[acao.id]}
      <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
    </a>
  );
}

/**
 * Perguntas frequentes e o método dos números (#66).
 *
 * Página do servidor, sem nenhum JavaScript próprio: é texto para ler, e tem
 * de aparecer inteiro para quem chega pela busca e para o robô que indexa.
 *
 * O método vem aberto, em cartões, porque é para onde as outras telas apontam
 * (`/en/faq#roi`): quem clica em "como é calculado" tem de cair na resposta,
 * e não numa pergunta fechada. As perguntas gerais vêm em `<details>`, que abre
 * e fecha sem script, e a busca do navegador abre sozinha quando acha o termo
 * dentro de uma resposta fechada.
 */
export default async function PerguntasPage({ params }: ParamsDeIdioma) {
  const idioma = await idiomaDaRota(params);
  const T = textoDasPerguntas(idioma);
  const CONTEUDO = T.conteudo(valoresDaUnidade(idioma));
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12 animate-entrada">
      <header>
        <h1 className="font-serif text-3xl sm:text-4xl text-[var(--text)] tracking-tight">
          {textoDasRotas(idioma).perguntas.titulo}
        </h1>
        <p className="text-sm text-[var(--text-2)] mt-2 leading-relaxed max-w-2xl">
          {T.descricao}
        </p>
        <LinkPlanilha idioma={idioma} className="mt-3" />
      </header>

      <section aria-labelledby="titulo-metodo" className="space-y-4">
        <div>
          <h2
            id="titulo-metodo"
            className="font-serif text-2xl text-[var(--text)] tracking-tight"
          >
            {T.metodo.titulo}
          </h2>
          <p className="text-xs text-[var(--text-3)] mt-1">{T.metodo.descricao}</p>
        </div>

        <dl className="grid sm:grid-cols-2 gap-3">
          {METODO.map((id) => (
            // scroll-mt: a barra do topo é fixa e cobriria o título do cartão
            // de quem chega pela âncora.
            <div
              key={id}
              id={id}
              className="scroll-mt-24 bg-[var(--bg-card)] border border-tinta/[0.07] rounded-2xl p-5 shadow-sm target:border-[color:color-mix(in_srgb,var(--accent)_45%,transparent)] target:ring-2 target:ring-[var(--accent-soft)]"
            >
              <dt className="text-sm font-bold text-[var(--text)] tracking-tight">
                {T.termos[id]}
              </dt>
              <dd className="mt-2 space-y-2 text-[13px] leading-relaxed text-[var(--text-2)]">
                {CONTEUDO[id].resposta.map((paragrafo) => (
                  <p key={paragrafo}>{paragrafo}</p>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="titulo-grupo" className="space-y-4">
        <h2
          id="titulo-grupo"
          className="font-serif text-2xl text-[var(--text)] tracking-tight"
        >
          {T.grupo.titulo}
        </h2>

        <div className="bg-[var(--bg-card)] border border-tinta/[0.07] rounded-2xl shadow-sm divide-y divide-tinta/[0.06]">
          {perguntasDe(idioma).map((p) => (
            <details key={p.id} id={p.id} className="group scroll-mt-24">
              <summary className="flex items-center justify-between gap-4 px-5 py-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden text-sm font-bold text-[var(--text)] hover:text-[var(--accent)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent)] rounded-2xl transition-colors">
                {CONTEUDO[p.id].pergunta}
                <Plus
                  className="w-4 h-4 shrink-0 text-[var(--text-3)] transition-transform duration-200 group-open:rotate-45"
                  aria-hidden="true"
                />
              </summary>
              <div className="px-5 pb-5 -mt-1 space-y-2 text-[13px] leading-relaxed text-[var(--text-2)]">
                {CONTEUDO[p.id].resposta.map((paragrafo) => (
                  <p key={paragrafo}>{paragrafo}</p>
                ))}
                {p.acao && (
                  <p className="pt-1">
                    <LinkDaResposta T={T} acao={p.acao} />
                  </p>
                )}
              </div>
            </details>
          ))}
        </div>
      </section>

      <SecaoTelegram idioma={idioma} />

      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: é o jeito de pôr JSON-LD na página; o texto é fixo, sai de texto/perguntas.ts, e jsonParaScript escapa o "<".
        dangerouslySetInnerHTML={{ __html: jsonParaScript(dadosEstruturados(CONTEUDO)) }}
      />
    </div>
  );
}
