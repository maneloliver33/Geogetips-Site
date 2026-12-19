import {
  ArrowLeft,
  CalendarClock,
  CheckCheck,
  FileSpreadsheet,
  Hourglass,
  LayoutList,
  ThumbsUp,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { MOSTRAR_PRODUTOS } from "@/lib/bandeiras";
import { caminho, idiomaPublicado } from "@/lib/caminhos";
import { TELEGRAM_URL } from "@/lib/constants";
import { formatarReais } from "@/lib/format";
import type { ParamsDeIdioma } from "@/lib/metadados";
import { textoDoManual } from "@/texto/manualOddlogger";
import { MOEDA_DO_PRECO, textoDosProdutos } from "@/texto/produtos";
import { textoDasRotas } from "@/texto/rotas";

/**
 * A página do OddLogger: o produto e o manual (15/12/2026).
 *
 * Duas partes numa página só, em ordem: a visão geral (o que faz, prints,
 * passos, preço) e o manual completo, cada uma com a própria âncora
 * (`#visao`, `#manual`). A barra do topo leva a elas. Uma página só, de
 * servidor, para que o manual apareça inteiro sem JavaScript e o `/help` do
 * bot possa apontar direto para `/en/oddlogger#manual`.
 *
 * É a página do produto, ligada a partir de `/products`, e tem o que a tela-mãe tem: atrás da mesma bandeira
 * (`MOSTRAR_PRODUTOS`, que o `middleware` lê antes de renderizar) e pedindo
 * para não ser indexada. As duas guardas daqui são o para-quedas, pelo mesmo
 * motivo escrito em `products/page.tsx`. O texto está em `src/texto/manualOddlogger.ts`.
 *
 * Página de servidor: é texto para ler, e tem de aparecer inteiro sem
 * JavaScript. O índice é âncora (`#id`), e o navegador cuida da rolagem.
 */
export async function generateMetadata({ params }: ParamsDeIdioma): Promise<Metadata> {
  const { locale } = await params;
  if (!idiomaPublicado(locale)) notFound();
  if (!MOSTRAR_PRODUTOS) redirect(caminho("home", locale));

  return {
    title: textoDasRotas(locale).oddlogger.titulo,
    description: textoDasRotas(locale).oddlogger.descricao,
    alternates: { canonical: caminho("oddlogger", locale) },
    robots: { index: false, follow: false },
  };
}

/** O ícone de cada bloco da visão geral, por chave: `Record` fechado pelo tipo. */
const ICONES: Record<
  ReturnType<typeof textoDoManual>["oQueFaz"]["itens"][number]["icone"],
  LucideIcon
> = {
  listas: LayoutList,
  marcacao: CheckCheck,
  planilha: FileSpreadsheet,
  fechamentos: CalendarClock,
  abertas: Hourglass,
  contador: ThumbsUp,
};

const TITULO_DE_SECAO =
  "font-serif text-2xl sm:text-3xl text-[var(--text)] tracking-tight";
const BOTAO_PRIMARIO =
  "inline-flex items-center rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]";
const BOTAO_SECUNDARIO =
  "inline-flex items-center rounded-lg border border-[var(--linha)] bg-[var(--bg-card)] px-4 py-2.5 text-sm font-semibold text-[var(--text)] transition-colors hover:border-[var(--text-3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]";

export default async function OddloggerPage({ params }: ParamsDeIdioma) {
  const { locale } = await params;
  if (!idiomaPublicado(locale)) notFound();
  if (!MOSTRAR_PRODUTOS) redirect(caminho("home", locale));

  const T = textoDoManual(locale);
  const produto = textoDosProdutos(locale).produtos[0];
  const preco = `${formatarReais(produto.preco.valor, locale, MOEDA_DO_PRECO)}`;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12 animate-entrada">
      <header>
        <Link
          href={caminho("produtos", locale)}
          className="inline-flex items-center gap-1.5 text-[12px] text-[var(--text-3)] hover:text-[var(--text)] transition-colors"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          {T.voltar}
        </Link>

        <div className="mt-6 flex flex-wrap items-center gap-6">
          <Image
            src="/oddlogger/logo.png"
            alt=""
            width={96}
            height={96}
            priority
            className="h-24 w-24 rounded-[22%]"
          />
          <div className="min-w-0 flex-1 basis-72">
            <p className="text-[11.5px] uppercase tracking-[0.14em] text-[var(--text-3)]">
              {T.etiqueta}
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl text-[var(--text)] tracking-tight mt-1">
              {produto.nome}
            </h1>
            <p className="text-sm text-[var(--text-2)] mt-3 max-w-xl leading-relaxed">
              {T.subtitulo}
            </p>
          </div>
          <div className="sm:text-right">
            <p className="text-lg text-[var(--text)]">
              <span className="font-semibold">{preco}</span>{" "}
              <span className="text-sm text-[var(--text-2)]">
                {produto.preco.periodo}
              </span>
            </p>
            <a
              href={TELEGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={`${BOTAO_PRIMARIO} mt-3`}
            >
              {T.contato}
            </a>
          </div>
        </div>

        <nav
          aria-label={produto.nome}
          className="mt-8 flex gap-1 border-b border-[var(--linha)] text-sm font-semibold"
        >
          <a
            href="#visao"
            className="-mb-px border-b-2 border-[var(--accent)] px-4 py-2.5 text-[var(--text)]"
          >
            {T.abas.visao}
          </a>
          <a
            href="#manual"
            className="-mb-px border-b-2 border-transparent px-4 py-2.5 text-[var(--text-2)] hover:text-[var(--text)] transition-colors"
          >
            {T.abas.manual}
          </a>
        </nav>
      </header>

      <div id="visao" className="scroll-mt-20 space-y-14">
        <section aria-labelledby="faz">
          <h2 id="faz" className={TITULO_DE_SECAO}>
            {T.oQueFaz.titulo}
          </h2>
          <p className="text-sm text-[var(--text-2)] mt-2">{T.oQueFaz.texto}</p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {T.oQueFaz.itens.map((item) => {
              const Icone = ICONES[item.icone];
              return (
                <li
                  key={item.icone}
                  className="rounded-xl border border-[var(--linha)] bg-[var(--bg-card)] p-5"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                    <Icone size={18} aria-hidden="true" />
                  </span>
                  <h3 className="mt-3 text-sm font-semibold text-[var(--text)]">
                    {item.titulo}
                  </h3>
                  <p className="mt-1 text-[13.5px] text-[var(--text-2)] leading-relaxed">
                    {item.texto}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="prints">
          <h2 id="prints" className={TITULO_DE_SECAO}>
            {T.prints.titulo}
          </h2>
          <p className="text-sm text-[var(--text-2)] mt-2">{T.prints.texto}</p>
          <ul className="mt-6 grid items-start gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {T.prints.itens.map((print) => (
              <li key={print.arquivo}>
                <figure>
                  <Image
                    src={`/oddlogger/${print.arquivo}`}
                    alt={print.alt}
                    width={print.largura}
                    height={print.altura}
                    sizes="(min-width: 1024px) 320px, (min-width: 640px) 45vw, 90vw"
                    className="h-auto w-full rounded-xl border border-[var(--linha)]"
                  />
                  <figcaption className="mt-2 text-[13px] text-[var(--text-2)]">
                    {print.legenda}
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="passos">
          <h2 id="passos" className={TITULO_DE_SECAO}>
            {T.passos.titulo}
          </h2>
          <p className="text-sm text-[var(--text-2)] mt-2">{T.passos.texto}</p>
          <ol className="mt-6 space-y-3">
            {T.passos.itens.map((passo, n) => (
              <li
                key={passo}
                className="flex gap-4 rounded-xl border border-[var(--linha)] bg-[var(--bg-card)] px-4 py-3.5 text-sm text-[var(--text-2)] leading-relaxed"
              >
                <span
                  aria-hidden="true"
                  className="grid h-7 w-7 flex-none place-items-center rounded-full bg-[var(--accent-soft)] text-[13px] font-bold text-[var(--accent)]"
                >
                  {n + 1}
                </span>
                {passo}
              </li>
            ))}
          </ol>
        </section>

        <section
          aria-labelledby="preco"
          className="flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-[var(--accent)] bg-[var(--bg-card)] p-6"
        >
          <div>
            <h2
              id="preco"
              className="text-[11.5px] uppercase tracking-[0.14em] text-[var(--text-3)]"
            >
              {T.precoTitulo}
            </h2>
            <p className="mt-1 font-serif text-3xl text-[var(--text)]">
              {preco}{" "}
              <span className="font-sans text-sm text-[var(--text-2)]">
                {produto.preco.periodo}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href="#manual" className={BOTAO_SECUNDARIO}>
              {T.lerManual}
            </a>
            <a
              href={TELEGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={BOTAO_PRIMARIO}
            >
              {T.contato}
            </a>
          </div>
        </section>
      </div>

      <div
        id="manual"
        className="scroll-mt-20 space-y-8 border-t border-[var(--linha)] pt-10"
      >
        <header>
          <p className="text-[11.5px] uppercase tracking-[0.14em] text-[var(--text-3)]">
            {T.selo}
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[var(--text)] tracking-tight mt-1">
            {T.titulo}
          </h2>
          <p className="text-sm text-[var(--text-2)] mt-4 max-w-2xl leading-relaxed">
            {T.abertura}
          </p>
        </header>

        <div className="grid gap-10 lg:grid-cols-[15rem_1fr]">
          <nav aria-labelledby="indice" className="lg:sticky lg:top-24 lg:self-start">
            <h3
              id="indice"
              className="text-[11.5px] uppercase tracking-[0.14em] text-[var(--text-3)]"
            >
              {T.indice}
            </h3>
            <ol className="mt-3 flex flex-col gap-0.5 text-[13px]">
              {T.secoes.map((secao) => (
                <li key={secao.id}>
                  <a
                    href={`#${secao.id}`}
                    className="block border-l-2 border-[var(--linha)] px-3 py-1.5 text-[var(--text-2)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    {secao.titulo}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="min-w-0 space-y-12">
            {T.secoes.map((secao) => (
              <section
                key={secao.id}
                id={secao.id}
                aria-labelledby={`${secao.id}-titulo`}
                className="scroll-mt-20 space-y-4"
              >
                <h3
                  id={`${secao.id}-titulo`}
                  className="font-serif text-xl sm:text-2xl text-[var(--text)] tracking-tight"
                >
                  {secao.titulo}
                </h3>

                {secao.paragrafos.map((texto) => (
                  <p key={texto} className="text-sm text-[var(--text-2)] leading-relaxed">
                    {texto}
                  </p>
                ))}

                {secao.itens && (
                  <ul className="space-y-2 text-sm text-[var(--text-2)] leading-relaxed list-disc pl-5">
                    {secao.itens.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}

                {secao.comandos && (
                  <dl className="space-y-3">
                    {secao.comandos.map((c) => (
                      <div
                        key={c.cmd}
                        className="rounded-lg border border-[var(--linha)] bg-[var(--bg-card)] px-4 py-3"
                      >
                        <dt>
                          <code className="font-mono text-[13px] text-[var(--text)] break-words">
                            {c.cmd}
                          </code>
                        </dt>
                        <dd className="mt-1 text-[13px] text-[var(--text-2)] leading-relaxed">
                          {c.texto}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}

                {secao.codigo && (
                  <pre className="overflow-x-auto rounded-lg border border-[var(--linha)] bg-[var(--bg-card)] px-4 py-3 font-mono text-[13px] leading-relaxed text-[var(--text)]">
                    {secao.codigo}
                  </pre>
                )}

                {secao.depois?.map((texto) => (
                  <p key={texto} className="text-sm text-[var(--text-2)] leading-relaxed">
                    {texto}
                  </p>
                ))}
              </section>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
