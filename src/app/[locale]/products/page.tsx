import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { MOSTRAR_PRODUTOS } from "@/lib/bandeiras";
import { caminho, type Idioma, idiomaPublicado } from "@/lib/caminhos";
import { TELEGRAM_URL } from "@/lib/constants";
import type { ParamsDeIdioma } from "@/lib/metadados";
import { type DestinoDeProduto, textoDosProdutos } from "@/texto/produtos";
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
 * O endereço de cada destino de `hoje.itens`.
 *
 * A tela traduz **chave** em endereço, e o dicionário não guarda URL: é a
 * fronteira da #127, e a mesma que `PaginaJuridica.tsx` usa com `DESTINOS`.
 * Um `Record` fechado pelo tipo, e não um `switch`, para que acrescentar
 * destino no texto sem acrescentar endereço aqui não compile.
 */
function destinosDoIdioma(idioma: Idioma): Record<DestinoDeProduto, string> {
  return {
    // Com o idioma do pedido, e não com o padrão (#396): como constante de
    // módulo isto era avaliado uma vez, no carregar, e não podia nem receber o
    // `locale` que a página tem em mãos — então `/fr/products` mostraria o
    // cartão do painel apontando para `/en/dashboard`.
    painel: caminho("painel", idioma),
    telegram: TELEGRAM_URL,
  };
}

/**
 * Destino de fora do site.
 *
 * Decide entre `<a>` e `Link`, e também entre abrir ou não em aba nova.
 *
 * A diferença de comportamento é pequena, e vale dizer qual é em vez de
 * inventar uma maior: `next/link` com URL absoluta renderiza um `<a>` e **não**
 * faz navegação de cliente — a documentação do `onNavigate` diz que ele não
 * dispara para endereço externo, ou seja, o próprio Next exclui esse caso. E
 * ele também não pré-busca o que é de fora.
 *
 * O que decide, então, é convenção e peso: o resto do site usa `<a>` cru para
 * o Telegram — `Footer.tsx` e `Navigation.tsx` — e envolver link externo no
 * componente de rota paga maquinário de roteador por nada. A própria
 * documentação do Next diz que endereço externo não precisa dela.
 *
 * `LinkInterno` fica fora de propósito, mesmo no destino interno. Ele existe
 * para recomeçar a tela quando o link aponta para a página em que a pessoa já
 * está, com recorte no endereço — o que daqui nunca acontece, porque o destino
 * é outra tela. Usá-lo custaria uma fronteira de cliente nesta página, que é
 * de servidor, para um comportamento que não pode ocorrer.
 */
function externo(href: string): boolean {
  return href.startsWith("http");
}

export default async function ProdutosPage({ params }: ParamsDeIdioma) {
  const { locale } = await params;
  if (!idiomaPublicado(locale)) notFound();
  if (!MOSTRAR_PRODUTOS) redirect(caminho("home", locale));

  const T = textoDosProdutos(locale);
  const DESTINO = destinosDoIdioma(locale);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8 animate-entrada">
      <header>
        <p className="text-[11.5px] uppercase tracking-[0.14em] text-[var(--text-3)]">
          {T.selo}
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl text-[var(--text)] tracking-tight mt-2">
          {textoDasRotas(locale).produtos.titulo}
        </h1>
        <p className="font-serif text-xl sm:text-2xl text-[var(--text)] mt-5 leading-snug">
          {T.cabecalho}
        </p>
        <p className="text-sm text-[var(--text-2)] mt-3 leading-relaxed">{T.texto}</p>
      </header>

      <section aria-labelledby="hoje" className="border-t border-[var(--linha)] pt-7">
        <h2
          id="hoje"
          className="text-[11.5px] uppercase tracking-[0.14em] text-[var(--text-3)]"
        >
          {T.hoje.titulo}
        </h2>

        <ul className="mt-4 space-y-4">
          {T.hoje.itens.map((item) => {
            const href = DESTINO[item.destino];
            const cartao =
              "group block rounded-lg border border-[var(--linha)] px-4 py-3.5 transition-colors hover:border-[var(--text-3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--acento)]";
            const miolo = (
              <>
                <span className="text-sm text-[var(--text)] group-hover:text-[var(--acento)] transition-colors">
                  {item.nome}
                </span>
                <span className="block text-[13px] text-[var(--text-2)] mt-1 leading-relaxed">
                  {item.texto}
                </span>
              </>
            );

            return (
              <li key={item.destino}>
                {externo(href) ? (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cartao}
                  >
                    {miolo}
                  </a>
                ) : (
                  <Link href={href} className={cartao}>
                    {miolo}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <p className="text-[11.5px] text-[var(--text-3)] leading-relaxed border-t border-[var(--linha)] pt-6">
        {T.regua}
      </p>
    </div>
  );
}
