import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { MOSTRAR_PRODUTOS } from "@/lib/bandeiras";
import { caminho, idiomaPublicado } from "@/lib/caminhos";
import type { ParamsDeIdioma } from "@/lib/metadados";
import { formatarReais } from "@/lib/format";
import {
  type DestinoDeProduto,
  MOEDA_DO_PRECO,
  textoDosProdutos,
} from "@/texto/produtos";
import { textoDasRotas } from "@/texto/rotas";

/**
 * A tela de produtos e serviços (#13), atrás de bandeira de ambiente.
 *
 * O que ela diz está em `src/texto/produtos.ts`, e por que ela existe antes do
 * produto está no docblock de lá. Aqui fica só a fiação.
 *
 * ## Desligada, a rota vai para a home — e quem decide isso é o `middleware`
 *
 * A alternativa seria deixar a tela no ar e confiar no `robots`. Não serve:
 * **página pública é página indexável**, e basta um link de fora ou alguém
 * colando o endereço num grupo para que uma tela que anuncia produto
 * inexistente vire a primeira coisa que o buscador mostra de `geogetips.com`.
 * `robots` pede, não obriga.
 *
 * A primeira versão disto usava `notFound()`, e **não funcionou**: a casca do
 * documento saía `<html id="__next_error__">`, sem `lang`. Três medições, a
 * tabela e o motivo estão no docblock de `src/middleware.ts`, e a #390 guarda
 * a limitação do Next para a próxima rota atrás de bandeira.
 *
 * Quem barra o pedido, hoje, é o `middleware`, antes de qualquer renderização:
 * redirecionamento não tem corpo, então não há casca para quebrar.
 *
 * As duas guardas daqui ficam de **para-quedas**, e redirecionam para o mesmo
 * lugar que ele: se o filtro do `middleware` mudar e deixar este caminho
 * passar, a tela ainda não se desenha, e o visitante cai onde cairia.
 *
 * ## É uma das três rotas com fiação de metadado própria
 *
 * As outras duas são a home e a calculadora, e a isenção das três está
 * declarada com motivo em `src/texto/metadadosDeRota.test.ts` — o teste de lá
 * fica vermelho no dia em que uma delas passar a usar o invólucro.
 *
 * O motivo aqui é o mesmo da calculadora: `metadadosDeRota` monta `hreflang`,
 * `openGraph` e `twitter`, e numa página que pede para não ser indexada
 * oferecer alternativas de idioma ao buscador é dizer duas coisas opostas. O
 * canônico sai de `caminhos.ts` como o das outras.
 *
 * Mais um motivo, só desta: com a bandeira desligada o corpo nem roda, e um
 * metadado completo para uma rota que redireciona é metadado de página que
 * não está publicada.
 *
 * ## As duas metades, e não uma
 *
 * O Next executa `generateMetadata` e o componente em caminhos separados.
 * Deixar a guarda só no componente faria o `<title>` da página existir para um
 * endereço que não a serve — o mesmo defeito, uma camada acima.
 *
 * `notFound()` continua importado e usado: ele é a resposta certa para idioma
 * que o site não publica, que é outra coisa — ali o endereço de fato não
 * existe, e quem o serve é o 404 estático, com a casca completa.
 */
export async function generateMetadata({ params }: ParamsDeIdioma): Promise<Metadata> {
  const { locale } = await params;
  if (!idiomaPublicado(locale)) notFound();
  if (!MOSTRAR_PRODUTOS) redirect(caminho("home", locale));

  return {
    title: textoDasRotas(locale).produtos.titulo,
    description: textoDasRotas(locale).produtos.descricao,
    alternates: { canonical: caminho("produtos", locale) },
    robots: { index: false, follow: false },
  };
}

/**
 * O que cada produto é, em cartão: arte, nome, uma frase e o preço. O cartão
 * inteiro é o link para a página do produto, e o que está nele vem de
 * `src/texto/produtos.ts`.
 *
 * Os endereços são traduzidos aqui, por chave, num `Record` fechado pelo tipo:
 * produto novo no texto sem endereço aqui não compila.
 */
export default async function ProdutosPage({ params }: ParamsDeIdioma) {
  const { locale } = await params;
  if (!idiomaPublicado(locale)) notFound();
  if (!MOSTRAR_PRODUTOS) redirect(caminho("home", locale));

  const T = textoDosProdutos(locale);
  const DESTINO: Record<DestinoDeProduto, string> = {
    oddlogger: caminho("oddlogger", locale),
  };
  const ARTE: Record<DestinoDeProduto, string> = {
    oddlogger: "/oddlogger/logo.png",
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10 animate-entrada">
      <header>
        <p className="text-[11.5px] uppercase tracking-[0.14em] text-[var(--text-3)]">
          {T.selo}
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl text-[var(--text)] tracking-tight mt-2">
          {T.cabecalho}
        </h1>
        <p className="text-sm text-[var(--text-2)] mt-4 max-w-xl leading-relaxed">
          {T.texto}
        </p>
      </header>

      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {T.produtos.map((produto) => (
          <li key={produto.destino}>
            <Link
              href={DESTINO[produto.destino]}
              aria-label={produto.rotulo}
              className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--linha)] bg-[var(--bg-card)] transition-all hover:-translate-y-0.5 hover:border-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              <span className="relative grid aspect-video place-items-center bg-[#15121c]">
                <span className="absolute left-3 top-3 rounded-full border border-white/20 px-2.5 py-0.5 text-[11px] uppercase tracking-[0.08em] text-[#cfc6ee]">
                  {produto.tipo}
                </span>
                <Image
                  src={ARTE[produto.destino]}
                  alt=""
                  width={96}
                  height={96}
                  className="h-24 w-24 rounded-[22%]"
                />
              </span>
              <span className="flex flex-1 flex-col gap-2 p-5">
                <span className="font-serif text-2xl text-[var(--text)] tracking-tight">
                  {produto.nome}
                </span>
                <span className="text-sm text-[var(--text-2)] leading-relaxed">
                  {produto.resumo}
                </span>
                <span className="mt-auto flex items-center justify-between pt-4 text-sm">
                  <span className="text-[var(--text)]">
                    <span className="font-semibold">
                      {formatarReais(produto.preco.valor, locale, MOEDA_DO_PRECO)}
                    </span>{" "}
                    <span className="text-[var(--text-2)]">{produto.preco.periodo}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent)]">
                    {produto.ver}
                    <ArrowRight
                      size={15}
                      aria-hidden="true"
                      className="transition-transform group-hover:translate-x-0.5"
                    />
                  </span>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <p className="text-[11.5px] text-[var(--text-3)] leading-relaxed border-t border-[var(--linha)] pt-6">
        {T.regua}
      </p>
    </div>
  );
}
