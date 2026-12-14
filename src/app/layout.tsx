import { CORES, CORES_ESCURO } from "@/lib/cores";
import { SITE_URL } from "@/lib/constants";
import { IDIOMA_PADRAO, textoEm } from "@/lib/caminhos";
import { textoDaMoldura } from "@/texto/moldura";
import { textoDasRotas } from "@/texto/rotas";
import { SCRIPT_TEMA_INICIAL } from "@/lib/tema";
import type { Metadata, Viewport } from "next";
import { Fragment } from "react";
import { DM_Serif_Display, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Navigation } from "@/components/Navigation";
import { ProvedorDeMovimento } from "@/components/ProvedorDeMovimento";
import { Footer } from "@/components/Footer";
import { UnidadeProvider } from "@/hooks/useUnidade";
import { Analytics } from "@vercel/analytics/next";
import { MEDIR_AUDIENCIA } from "@/lib/bandeiras";

const dmSerif = DM_Serif_Display({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-serif",
});

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-mono",
});

// Lido no idioma padrão: a casca da raiz não vê parâmetro de segmento, e
// `headers()` aqui tornaria todas as páginas dinâmicas. Está preso pela lista
// `PENDENTES` de `src/lib/caminhos.test.ts`, que acusa no segundo idioma.
const { titulo: TITULO, descricao: DESCRICAO } = textoDasRotas(IDIOMA_PADRAO).home;

/**
 * O layout raiz: quem desenha `<html>`, `<body>` e a moldura do site.
 *
 * ## Por que ele está aqui, e não em `[locale]/layout.tsx`
 *
 * O padrão de i18n do Next põe o layout raiz dentro do segmento do idioma, para
 * o `lang` sair do parâmetro da rota. A #128 fez isso, e **custou o 404**: sem
 * um `layout.tsx` na raiz de `app/`, a rota interna `/_not-found` — a que o Next
 * serve para endereço que não casa com rota nenhuma — fica sem moldura, e o que
 * sai é a tela dele, em inglês.
 *
 * O HTML servido virava `<html id="__next_error__">` — sem `lang`, sem as
 * fontes, com o `<body>` vazio e o título da **home** no `<head>` —, e só a
 * hidratação consertava. Para quem lê sem JS (o robô de prévia do Telegram, do
 * WhatsApp, do Slack) o 404 era uma página branca anunciada como a home. Medido
 * com `curl`, não suposto: o teste de tela passava porque o navegador hidrata.
 *
 * Com o layout aqui, `/_not-found` volta a ser gerado no build, completo, e
 * `[locale]/layout.tsx` fica só com o que depende do idioma.
 *
 * ## O que isto NÃO consertou: a #390
 *
 * Mover o layout curou `/_not-found`, e **só** ele. Rota que **casa** e então
 * chama `notFound()` continua perdendo a casca, exatamente como antes — a #390
 * mediu três vezes, com o layout já aqui, e nas três saiu
 * `<html id="__next_error__">` sem `lang`.
 *
 * A diferença entre os dois casos não é onde o `<html>` mora, é se o pedido
 * passa por renderização: `/_not-found` o build gera **como arquivo**, e
 * arquivo não tem como quebrar. Quem renderiza cai no documento de erro do
 * Next, porque o limite que deveria pegar o `notFound()`
 * (`HTTPAccessFallbackBoundary`) é um error boundary **de classe**, e o
 * renderizador de servidor do React não roda limite de classe — só
 * `<Suspense>`. Mudar de segmento não cria limite nenhum, e por isso a posição
 * do `<html>` nunca ia resolver este caso.
 *
 * É defeito aberto do Next, não nosso: o conserto rio acima foi mergeado e
 * depois revertido, e o PR que o retoma está aberto. A #390 tem os números de
 * issue e o que já foi descartado — inclusive `experimental.globalNotFound`,
 * que não toca este caminho e ainda tira o layout da raiz de `/_not-found`,
 * quebrando o que hoje passa.
 *
 * ## O `lang` enquanto há um idioma só
 *
 * O `lang` sai de `textoEm(IDIOMA_PADRAO)`, e não do parâmetro da rota: um
 * layout de raiz não vê parâmetro de segmento. Isso vale **enquanto
 * `IDIOMAS` tiver um item** — e é por isso que este arquivo está na lista
 * `PENDENTES` de `src/lib/caminhos.test.ts`, que fica vermelha no dia em que o
 * segundo idioma entrar. Ler a língua do pedido aqui não serve: `headers()`
 * num layout de raiz torna **todas** as páginas dinâmicas, e todas são
 * estáticas hoje.
 */
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: TITULO,
    template: "%s · GeogeTips",
  },
  description: DESCRICAO,
  applicationName: "GeogeTips",
  // Termo de busca, não rótulo de interface: é o que a pessoa digita, com as
  // palavras dela. Por isso não sai do glossário nem do dicionário — sete
  // frases em inglês, porque público fora do Brasil não digita "apostas
  // esportivas" nem "palpites", que eram os dois primeiros desta lista até a
  // #218.
  //
  // "tipster" já não é exceção aqui: desde a #128 a rota é `/tipsters` e o
  // site chama assim na tela. Antes, era o único lugar do projeto a usar a
  // palavra, justamente porque é a que o Google recebe.
  keywords: [
    "sports betting tips",
    "tipster results",
    "public betting record",
    "bankroll management",
    "betting ROI",
    "betting statistics",
    "free telegram betting group",
  ],
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  // Pelo aparelho, para a primeira pintura. Quando a pessoa escolhe o
  // contrário do aparelho, o BotaoTema reescreve as duas tags.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: CORES.bg },
    { media: "(prefers-color-scheme: dark)", color: CORES_ESCURO.bg },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      // Do texto, e não do segmento. Desde a #218 os dois coincidem, mas
      // continua saindo de `TEXTO_EM`: é de lá que vem a região que o Open
      // Graph exige, e é lá que a guarda de `acessibilidade.spec.ts` olha se
      // um dia voltarem a divergir.
      lang={textoEm(IDIOMA_PADRAO).lang}
      className={`${dmSerif.variable} ${inter.variable} ${jetbrainsMono.variable}`}
      // O script abaixo põe `data-tema` antes de o React chegar, e o servidor
      // não tem como saber o valor. A diferença é esperada; o aviso só vale
      // para os atributos deste elemento, não para os filhos.
      suppressHydrationWarning
    >
      <head>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: texto fixo, montado no código a partir de uma constante; não passa nada vindo de fora. */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA_INICIAL }} />
      </head>
      <body className="antialiased min-h-screen flex flex-col bg-[var(--bg)] text-[var(--text)]">
        {/* Os elementos animados saem do servidor com opacity 0, e só o JS os
            revela. Sem JS o título da home ficaria invisível — isto garante
            que a página continue legível de qualquer forma. */}
        <noscript>
          <style>{`
            [style*="opacity:0"], [style*="opacity: 0"] {
              opacity: 1 !important;
              filter: none !important;
              transform: none !important;
            }
          `}</style>
        </noscript>
        <a
          href="#conteudo"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:bg-[var(--text)] focus:text-[var(--bg)] focus:rounded-full focus:text-xs focus:font-bold"
        >
          {textoDaMoldura(IDIOMA_PADRAO).pularParaConteudo}
        </a>
        <ProvedorDeMovimento>
          <UnidadeProvider>
            <Navigation />
            <main id="conteudo" className="flex-1">
              {/* O Fragment com chave não é enfeite (#86). Este `children` é o
                  roteador do Next, que recebe o componente do error.tsx como
                  propriedade: se o chunk dele ainda não carregou quando o React
                  chega aqui, o elemento fica pendente e a hidratação suspende.
                  Suspendendo direto no <main>, o React do Next 15 às vezes
                  retoma sem voltar o cursor e acusa o erro 418 de hidratação
                  (react/react#37584); no Fragment, que vira nó próprio, retomar
                  não mexe no cursor. Sem a chave o React desfaz o Fragment e o
                  defeito volta. Vale o mesmo para um error.tsx num segmento
                  cujo layout ponha `children` dentro de um elemento HTML.
                  Pode sair quando o react-dom embutido no Next já tiver
                  `popHydrationStateOnInterruptedWork` (react/react#35494, no
                  react-dom 19.3.0). */}
              <Fragment key="pagina">{children}</Fragment>
            </main>
            <Footer />
          </UnidadeProvider>
        </ProvedorDeMovimento>
        {/* A contagem de visitas (#428). Fica no fim do `<body>`, depois do
            conteúdo, porque é a única coisa aqui que não é página: assim ela
            nunca atrasa a primeira pintura.

            Não é script de terceiro: o Vercel serve o arquivo do PRÓPRIO
            domínio, em `/_vercel/insights`, e o visitante é contado por um
            hash do pedido — sem cookie, sem identificador no aparelho, e sem
            atravessar dias nem sites.

            O que isto afirma está escrito para o visitante em
            `src/texto/juridico.ts`, na seção "What we count", e medido pelas
            guardas de `src/texto/juridico.test.ts` e
            `e2e/paginas-juridicas.spec.ts`. Mexer aqui sem reler aquilo põe
            mentira numa página jurídica.

            `MEDIR_AUDIENCIA` é `VERCEL_ENV === "production"`, e não uma
            variável nossa. Fora da Vercel o caminho `/_vercel/insights` não
            existe e o contador vira dois erros de console — reprovou sete
            testes de tela antes desta guarda. E deploy de prévia também roda
            na Vercel: sem a comparação com `production`, as visitas de todo
            ramo entrariam na mesma cota do site. O porquê inteiro está em
            `src/lib/bandeiras.ts`. */}
        {MEDIR_AUDIENCIA ? <Analytics /> : null}
      </body>
    </html>
  );
}
