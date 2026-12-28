"use client";

import "./globals.css";

import { useIdioma } from "@/hooks/useIdioma";
import { useEffect } from "react";
import { AlertTriangle, ArrowLeft, RotateCcw } from "lucide-react";
import { LinkPlanilha } from "@/components/LinkPlanilha";
import { caminho, textoEm } from "@/lib/caminhos";
import { CHAVE_TEMA, type Tema, resolverTema } from "@/lib/tema";
import { textoDoErro } from "@/texto/erro";

/**
 * O tema para esta tela, resolvido no desenho.
 *
 * O `data-tema` que o script do `<head>` põe no `<html>` **não sobrevive** a
 * esta fronteira: medido em build de produção, com o aparelho em escuro, o
 * atributo saiu `null` e a tela desenhou clara. O React reconcilia o `<html>`
 * inteiro quando o limite dispara, e leva os atributos que não são dele.
 *
 * Repetir o `SCRIPT_TEMA_INICIAL` aqui não serviria: script que o React insere
 * no desenho do cliente não executa. Então a regra é aplicada em TypeScript,
 * pela mesma `resolverTema` que o script repete em texto — e que
 * `src/lib/tema.test.ts` já prende às duas, executando o texto do script e
 * conferindo que concordam.
 *
 * Fora do navegador devolve `undefined`, e o React omite o atributo: é o claro,
 * que é o que um documento servido sem script mostraria de qualquer maneira.
 */
function temaDaPessoa(): Tema | undefined {
  if (typeof window === "undefined") return undefined;
  let escolha: string | null = null;
  try {
    escolha = window.localStorage.getItem(CHAVE_TEMA);
  } catch {
    // Aba anônima de alguns navegadores bloqueia o acesso; cai no aparelho.
    escolha = null;
  }
  return resolverTema(escolha, window.matchMedia("(prefers-color-scheme: dark)").matches);
}

/**
 * A fronteira de erro de **fora** do segmento.
 *
 * Até aqui o site tinha uma só: `[locale]/error.tsx`, que cobre o que quebra
 * dentro do segmento do idioma. Fora dele não havia nenhuma, e o que aparecia
 * era a tela embutida do Next — em inglês fixo, sem moldura, sem marca e sem
 * caminho de volta.
 *
 * ## O que ela cobre, que não é o que o nome sugere
 *
 * O nome diz "erro no layout da raiz", e esse é o caso menos provável aqui:
 * toda página de `[locale]` é gerada no build (`[locale]/layout.tsx` declara
 * `generateStaticParams` e `dynamicParams = false`), então o layout da raiz
 * corre com o build a correr, e o que ele lançar **mata o build** em vez de
 * chegar a alguém.
 *
 * O caso real é o outro: `src/app/` não tem `error.tsx` nenhum, e a página de
 * 404 vive ali. `not-found.tsx` desenha `Navigation` e `Footer` por conta
 * própria desde a #511 — dois componentes de cliente, fora de qualquer
 * fronteira. Sem este arquivo, um defeito em qualquer um deles levava o 404
 * inteiro à tela do Next. Foi assim que esta tela foi conferida: um erro
 * plantado no `Navigation`, build de produção próprio, servido e aberto.
 *
 * ## Por que ela desenha `<html>`, `<head>` e `<body>`
 *
 * Porque **substitui** o layout da raiz, não se aninha nele. A tela embutida do
 * Next faz o mesmo, e é de lá que vem o `<html id="__next_error__">` que a #390
 * mediu três vezes: `node_modules/next/dist/client/components/builtin/global-error.js`.
 *
 * Substituir o layout significa perder tudo o que ele monta — o script do tema,
 * o atalho "pular para o conteúdo", os dois provedores, o contador. Nada disso
 * volta aqui: o que quebrou pode ter sido justamente um deles, e uma tela de
 * erro que repete a causa não é tela de erro. O que volta é só o que a pessoa
 * perde sem ele: o tema, resolvido acima, e o `<title>`, que o Next não tira de
 * metadado nenhum nesta convenção.
 *
 * ## O CSS vem porque este arquivo o importa
 *
 * O `import "./globals.css"` da terceira linha não é repetição do layout: é a
 * única forma de a paleta chegar aqui. O Next recolhe o CSS do módulo de
 * `global-error` à parte, em `getGlobalErrorStyles`
 * (`node_modules/next/dist/server/app-render/app-render.js:2876-2890`), e
 * injeta-o junto do componente. Medido no build: sai um
 * `static/chunks/app/global-error-*.js`, a chave `src\app\global-error` entra no
 * manifesto, e na tela servida as duas folhas de estilo do site estão no
 * `<head>` — ele sobrevive à troca, só os atributos do `<html>` é que não.
 *
 * Fonte da web, nenhuma: as três variáveis `--font-*` moram na `className` que o
 * layout põe no `<html>`, e essa `className` some aqui junto com o resto. O que
 * desenha a letra é a reserva de `tailwind.config.ts` — que **não funcionava**
 * até este PR: `var(--font-sans)` sem valor invalida a declaração inteira, e a
 * lista a seguir nunca chegava a ser lida. A primeira medição desta tela saiu em
 * Times New Roman, e o conserto foi dar reserva ao próprio `var()`.
 *
 * ## O idioma sai do endereço, e não do padrão
 *
 * Esta é a diferença que importa em relação a `not-found.tsx` e a
 * `layout.tsx`, os dois presos na lista `PENDENTES` de
 * `src/lib/caminhos.test.ts` por lerem `IDIOMA_PADRAO`: aqui o idioma vem de
 * `useIdioma()`, como em `[locale]/error.tsx`.
 *
 * Funciona porque a fronteira que usa este arquivo fica **dentro** dos
 * contextos do roteador. Em `node_modules/next/dist/client/components/app-router.js`
 * o limite de produção recebe este componente (`:448-452`) e o `content` que
 * ele embrulha é montado dentro de `PathParamsContext.Provider`,
 * `PathnameContext.Provider` e `AppRouterContext.Provider` (`:460-478`). Logo
 * `useParams()` — o que `useIdioma()` usa — enxerga o `locale` da rota em que a
 * pessoa estava.
 *
 * Quando não houver `locale` na rota, `useIdioma()` cai em `IDIOMA_PADRAO` por
 * desenho, e o docblock do gancho nomeia esse caso: é o `/_not-found`, que é
 * também o caso mais provável de chegar aqui. Isso não põe este arquivo em
 * `PENDENTES` porque o que ele escreve não é o padrão — é o idioma da rota,
 * quando há rota. Plantar a forma direta do defeito confirma-o: a varredura
 * acusa o arquivo pelo nome.
 *
 * ## O `reset` é opcional, e não por zelo
 *
 * O tipo público do Next para esta convenção é `{ error: any }`, sem `reset`
 * (`builtin/global-error.d.ts`), e as duas pontas discordam: em produção o
 * limite entrega `{ error, reset }` (`client/components/error-boundary.js:87-90`),
 * e em desenvolvimento desenha só `{ error }`
 * (`next-devtools/userspace/app/app-dev-overlay-error-boundary.js:33-35`).
 *
 * Declarar `reset: () => void` seria promessa que o Next não cumpre em metade
 * dos casos, e o `tsc` não a apanharia — o botão ficava inerte em
 * desenvolvimento, calado. Com a reserva, "tentar outra vez" tenta sempre:
 * recarregar é o que o `reset` faria de mais forte, e é o que serve depois de
 * uma falha na raiz.
 *
 * ## O que ela NÃO é
 *
 * Não é a última reserva. Acima dela o Next mantém a própria tela para o caso
 * de o roteador ser o que falhou (`app-router.js:490-495`, com o comentário
 * *"When the app router itself fails"*). Se um dia aparecer
 * `<html id="__next_error__">` servido, é esse limite, e não este arquivo.
 *
 * E não traz serviço de erros: continua a não haver nenhum ligado, e o console
 * é o que sobra — a mesma nota que `[locale]/error.tsx` já faz. Ficou adiado,
 * e não esquecido.
 */
export default function ErroGlobal({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset?: () => void;
}) {
  const idioma = useIdioma();
  const T = textoDoErro(idioma);
  const tentarDeNovo = reset ?? (() => window.location.reload());

  useEffect(() => {
    // "A casca" e não "Tela", para quem ler o console saber qual das duas
    // fronteiras disparou sem ter de adivinhar pelo resto da linha.
    console.error("A casca quebrou:", error.digest ?? "", error);
  }, [error]);

  return (
    <html lang={textoEm(idioma).lang} data-tema={temaDaPessoa()}>
      <head>
        <title>{`${T.selo} · GeogeTips`}</title>
      </head>
      <body className="antialiased min-h-screen flex flex-col font-sans bg-[var(--bg)] text-[var(--text)]">
        {/* Sem `id="conteudo"`: o atalho "pular para o conteúdo" mora no layout
            da raiz, que esta tela substitui. Um id sem âncora que o aponte
            seria enfeite. O `<main>` fica — é o landmark, e ele não depende do
            atalho para servir. */}
        <main className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div
            role="alert"
            className="bg-[var(--bg-card)] border border-tinta/[0.07] rounded-2xl p-8 sm:p-10 shadow-sm"
          >
            <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[var(--amber-soft)] text-[var(--amber)] text-[11px] font-bold uppercase tracking-wider">
              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
              {T.selo}
            </span>

            <h1 className="font-serif text-3xl sm:text-4xl text-[var(--text)] tracking-tight mt-4">
              {T.titulo}
            </h1>
            <p className="text-sm text-[var(--text-2)] mt-2 leading-relaxed">{T.texto}</p>

            <div className="flex flex-wrap items-center gap-2 mt-6">
              <button
                type="button"
                onClick={tentarDeNovo}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--accent)] text-[var(--sobre-cor)] text-xs font-bold hover:bg-[var(--accent-hover)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                {T.tentar}
              </button>
              {/* Âncora comum, e não `Link`: navegação do roteador mantém a
                  árvore que acabou de falhar. Daqui o que serve é um pedido
                  novo, que monta a casca de novo a partir do servidor. */}
              <a
                href={caminho("home", idioma)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-tinta/[0.1] bg-[var(--bg-card)] text-[var(--text)] text-xs font-bold hover:border-[var(--accent)] hover:text-[var(--accent)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                {T.inicio}
              </a>
            </div>

            <LinkPlanilha idioma={idioma} className="mt-6" />
          </div>
        </main>
      </body>
    </html>
  );
}
