import type { Idioma } from "@/lib/caminhos";
import type { Molde } from "./molde";
import type { ChaveGuardada, Destino } from "@/lib/juridico";
import { AVISO } from "./conformidade";

/**
 * O texto das duas páginas jurídicas: termos de uso e política de privacidade.
 *
 * ## O que este arquivo pode e não pode afirmar
 *
 * Todo fato que a política afirma sobre o comportamento do site é **medido**,
 * não suposto: as cinco chaves de `localStorage`, a ausência de `Set-Cookie`
 * nas **dez** rotas, a origem de todo script carregado e os domínios de saída.
 *
 * ## Onde a medição mora, e por que ela saiu daqui
 *
 * Até a #428 ela era manual, feita em 11/12/2026 e registrada neste docblock
 * com data. Isso tinha um defeito que só apareceu quando a verdade mudou: o
 * site ganhou um contador de visitas, três frases da política viraram mentira,
 * e um docblock não fica vermelho.
 *
 * As duas afirmações de comportamento agora são testes, em
 * `e2e/paginas-juridicas.spec.ts`: nenhuma das dez rotas serve cookie, e todo
 * `script`/`iframe` da página vem **desta mesma origem**. O segundo lê o DOM
 * **vivo**, e não os bytes servidos: rastreador injetado depois da hidratação
 * não aparece no HTML, e é assim que ele entraria sem ninguém ver.
 *
 * A guarda cobra origem, e não caminho, porque caminho aqui não é nosso: a
 * #430 mediu o site no ar e o contador vinha de `/5aca5dc6f182043d/script.js`,
 * não de `/_vercel/insights/` — a Vercel ofusca o endereço para não ser
 * bloqueada por extensão, e pode trocá-lo quando quiser. Por isso a política
 * também deixou de citar caminho: ela promete o que se sustenta.
 *
 * Afirmação de medição dentro de página jurídica é o pior lugar para um fato
 * desatualizado — e o melhor lugar para uma guarda.
 *
 * `src/texto/juridico.test.ts` e `src/lib/juridico.test.ts` prendem os fatos que
 * dão para prender por código; os outros estão registrados no PR que trouxe
 * este arquivo.
 *
 * O que este arquivo **não** é: parecer jurídico. A redação não passou por
 * advogado, e isso está dito no PR, não escondido aqui.
 *
 * ## Por que as frases de risco não estão escritas aqui
 *
 * `AVISO.risco`, `AVISO.naoPersiga` e `AVISO.naoSomos` vêm de
 * `conformidade.ts`. Redigitá-las seria repetir exatamente o defeito que a #297
 * consertou — três cópias que divergiram caladas —, e seriam a **quarta** e a
 * **quinta**, agora em página que existe para ser citada como compromisso.
 *
 * Duas frases de conformidade continuam fora: `"Past performance does not
 * indicate future results."` e a idade. A primeira os termos dizem com as
 * próprias palavras, dentro de uma oração mais longa, porque ali ela qualifica
 * os números e não o risco. A segunda aparece como seção inteira, com sujeito
 * próprio — é o motivo que o docblock de `conformidade.ts` já dá para a idade
 * ter duas formas, e as duas estarem certas.
 *
 * ## O responsável é a marca, por decisão
 *
 * Decidido em 11/12/2026: a política nomeia "GeogeTips", e não uma pessoa
 * física. O custo foi dito antes da escolha e está registrado — política que
 * não identifica o responsável é a lacuna que um pedido de dados expõe —, e a
 * escolha foi feita com ele à vista. Quem quiser revisar isso mexe em `quem`,
 * nos termos, e em `responsavel`, na privacidade: dois lugares, de propósito,
 * porque as duas páginas são lidas separadamente.
 */

/** Um pedaço de parágrafo: texto corrido, ou um trecho que a tela vira link. */
export type PedacoJuridico = string | { forte: string; destino?: Destino };

/** Um parágrafo, que é a sequência dos seus pedaços. */
export type Paragrafo = readonly PedacoJuridico[];

/**
 * Um bloco de uma seção.
 *
 * Um campo só, e não três opcionais, porque a **ordem** importa: na seção das
 * chaves do navegador a tabela fica no meio, com parágrafo antes e depois.
 * Três campos opcionais não teriam como dizer isso, e foi o que o docblock de
 * `MOLDURA.rotas` já avisou sobre acomodar exceção com campo opcional.
 */
export type Bloco =
  | { readonly p: Paragrafo }
  | { readonly lista: readonly Paragrafo[] }
  | {
      readonly tabela: readonly {
        readonly chave: ChaveGuardada;
        readonly guarda: string;
      }[];
    };

/** Uma seção: o `id` vira âncora, o título vira `<h2>`. */
export type Secao = {
  readonly id: string;
  readonly titulo: string;
  readonly blocos: readonly Bloco[];
};

const JURIDICO = {
  /**
   * A data de atualização, que as duas páginas mostram no alto.
   *
   * Escrita à mão, e não derivada do commit: é a data em que o **texto** mudou,
   * que não é a data em que o arquivo mudou. Corrigir uma vírgula não
   * reabre o prazo de quem leu a versão anterior.
   */
  atualizadoEm: "11 December 2026",
  rotuloDaData: "Last updated",

  termos: {
    /**
     * A abertura, antes da primeira seção.
     *
     * Diz o que o documento é e que usar o site é aceitá-lo. Fica fora das
     * seções porque não tem título: numerar "introdução" como seção 1 empurra
     * todas as outras e quebra qualquer citação a "seção 4" feita por fora.
     */
    abertura: [
      "These terms govern your use of geogetips.com (the ",
      { forte: "site" },
      "). By using the site, you agree to them. If you do not agree, please do not use the site.",
    ] as Paragrafo,

    secoes: [
      {
        id: "who-we-are",
        titulo: "Who we are",
        blocos: [
          {
            p: [
              "This site is published by GeogeTips, and is operated from Brazil. You can reach us at ",
              { forte: "contact@geogetips.com", destino: "contato" },
              ".",
            ],
          },
        ],
      },
      {
        id: "what-this-is",
        titulo: "What GeogeTips is",
        blocos: [
          {
            p: [
              "GeogeTips records and analyses the results of betting tips published in a free Telegram group. Every number on this site is calculated from a spreadsheet that ",
              { forte: "anyone can open and check line by line", destino: "planilha" },
              ".",
            ],
          },
          { p: ["That is the whole service. ", AVISO.naoSomos] },
          {
            p: [
              "We never hold your money. There is no account, no login, no deposit and no payment on this site, and there is nothing here to place a bet with.",
            ],
          },
        ],
      },
      {
        id: "age",
        titulo: "You must be 18 or over",
        blocos: [
          {
            p: [
              "This site is for adults only. Betting is prohibited for anyone under 18, and you may not use this site if you are under 18.",
            ],
          },
        ],
      },
      {
        id: "not-advice",
        titulo: "Nothing here is advice",
        blocos: [
          {
            p: [
              "The figures, statistics and tools on this site are information, not advice. They are not financial advice, not investment advice, and not a recommendation to place any bet.",
            ],
          },
          {
            p: [
              "That includes the expected value calculator. It does arithmetic on numbers you type in; it does not know your circumstances, and its output is not a recommendation.",
            ],
          },
          {
            p: [
              "Any decision to bet is yours, and so is the risk. ",
              AVISO.risco,
              " ",
              AVISO.naoPersiga,
            ],
          },
        ],
      },
      {
        id: "the-numbers",
        titulo: "The numbers, and their limits",
        blocos: [
          {
            p: [
              "We take care that this site matches the spreadsheet. We do not promise that every figure is accurate, complete or current: the data is kept by people, and the site reads it as it is. Past results on this site describe what happened, and do not indicate what will happen next.",
            ],
          },
          {
            p: [
              "Where the site cannot read the spreadsheet, it says so on screen. It never shows invented figures as though they were real.",
            ],
          },
          {
            p: [
              "We may change what the site shows, or how it calculates, without notice.",
            ],
          },
        ],
      },
      {
        id: "other-sites",
        titulo: "Links to other sites",
        blocos: [
          {
            p: [
              "This site links to places we do not control: the Telegram group, X, the public spreadsheet, and support services such as ",
              { forte: "BeGambleAware", destino: "begambleaware" },
              ". We are not responsible for their content or their practices. Opening them is your choice, and their terms apply there, not ours.",
            ],
          },
        ],
      },
      {
        id: "using-the-site",
        titulo: "Using the site",
        blocos: [
          { p: ["You may read, use and share what is on this site. You may not:"] },
          {
            lista: [
              ["use the site in a way that breaks the law where you are;"],
              ["attempt to disrupt the site or the systems it runs on;"],
              [
                "copy the site at a scale that interferes with other people using it. If you want the underlying data, ",
                { forte: "the spreadsheet is public", destino: "planilha" },
                " — take it from there instead.",
              ],
            ],
          },
        ],
      },
      {
        id: "availability",
        titulo: "Availability",
        blocos: [
          {
            p: [
              "The site is provided as it is. We do not promise that it will always be available, or free of error, and we may change, suspend or withdraw it at any time.",
            ],
          },
        ],
      },
      {
        id: "liability",
        titulo: "Our liability",
        blocos: [
          {
            p: [
              "Nothing in these terms limits liability that cannot be limited by law, including liability for death or personal injury caused by negligence, or for fraud.",
            ],
          },
          {
            p: [
              "Subject to that, we are not liable for any loss arising from your use of the site, from betting decisions you make, or from the site being unavailable or showing an incorrect figure.",
            ],
          },
        ],
      },
      {
        id: "getting-help",
        titulo: "If you need help",
        blocos: [
          { p: ["If gambling has stopped being fun, help is free and confidential:"] },
          {
            lista: [
              [
                { forte: "BeGambleAware", destino: "begambleaware" },
                " — free, confidential advice on gambling harm.",
              ],
              ["Samaritans — 116 123, at any hour."],
            ],
          },
        ],
      },
      {
        id: "changes",
        titulo: "Changes to these terms",
        blocos: [
          {
            p: [
              "We may update these terms. The date at the top of this page shows when they last changed.",
            ],
          },
        ],
      },
      {
        id: "law",
        titulo: "Law",
        blocos: [
          {
            p: [
              "These terms are governed by the law of England and Wales, and the courts of England and Wales have jurisdiction.",
            ],
          },
        ],
      },
    ] as readonly Secao[],
  },

  privacidade: {
    abertura: [
      "This site does not ask who you are, and it does not try to find out. The short version is in the first section; the rest of the page is the detail behind it.",
    ] as Paragrafo,

    secoes: [
      {
        id: "short-version",
        titulo: "The short version",
        blocos: [
          {
            p: [
              "There is no account, no login, no sign-up and no contact form on this site. We set ",
              { forte: "no cookies" },
              ". We count page views with ",
              {
                forte: "a cookieless measurement that cannot follow you to another site",
              },
              ", and we use no advertising trackers. The only things stored on your device are five small settings your browser keeps, listed below, and we never see them.",
            ],
          },
        ],
      },
      {
        id: "who-is-responsible",
        titulo: "Who is responsible",
        blocos: [
          {
            p: [
              "GeogeTips is the data controller for this site, and is operated from Brazil. Contact: ",
              { forte: "contact@geogetips.com", destino: "contato" },
              ".",
            ],
          },
        ],
      },
      {
        id: "what-we-collect",
        titulo: "What we collect from you",
        blocos: [
          {
            p: [
              "Nothing that you type or send us. There is no form on this site, and nowhere to enter your name, your email address, or anything else about you.",
            ],
          },
        ],
      },
      {
        id: "your-browser",
        titulo: "What your browser stores",
        blocos: [
          {
            p: [
              "The site keeps five settings in your browser's local storage, so that it looks and behaves the way you left it. These stay on your device. They are ",
              { forte: "not cookies" },
              ", they are never sent to our server, and we cannot read them.",
            ],
          },
          {
            tabela: [
              {
                chave: "geogetips-tema",
                guarda: "whether you chose the light or the dark theme",
              },
              {
                chave: "geogetips:unidade",
                guarda: "what one unit is worth, for showing amounts as money",
              },
              {
                chave: "geogetips:modo-valor",
                guarda: "whether amounts are shown in units or as money",
              },
              { chave: "geogetips:moeda", guarda: "which currency you picked" },
              {
                chave: "geogetips:kelly",
                guarda:
                  "on the calculator page only: the bankroll and the fraction you typed",
              },
            ],
          },
          {
            p: [
              "The last one is the only one that holds a figure of your own, and only if you use the calculator. It never leaves your browser.",
            ],
          },
          {
            p: [
              "You can clear all five at any time through your browser's settings for this site. The site then goes back to its defaults.",
            ],
          },
        ],
      },
      {
        id: "cookies",
        titulo: "Cookies",
        blocos: [
          {
            p: [
              "This site sets no cookies. Not for analytics, not for advertising, not for preferences — the settings above use local storage instead, which is why you were not asked to accept anything when you arrived.",
            ],
          },
          {
            p: [
              "One script on each page is not page content: the page-view counter described below. It is served from this site's own domain, and so is everything else: no fonts, no advertising pixels, no embedded players, nothing loaded from anyone else's server. Everything a page needs comes from here.",
            ],
          },
        ],
      },
      {
        id: "our-host",
        titulo: "What our host records",
        blocos: [
          {
            p: [
              "The site is hosted by Vercel. Like any web host, Vercel's servers process the technical details of each request in order to deliver the page and to protect the service from abuse: your IP address, the time of the request, the page asked for, and the browser you are using.",
            ],
          },
          {
            p: [
              "We do not use that to identify you and we do not combine it with anything else. We do count page views over our own traffic, and the next section says exactly what that counts. Vercel acts as our processor for both the hosting and the counting, and ",
              { forte: "their own privacy notice", destino: "vercel" },
              " covers how they handle it.",
            ],
          },
        ],
      },
      {
        id: "where-the-numbers-come-from",
        titulo: "Where the numbers come from",
        blocos: [
          {
            p: [
              "The betting results on this site are read by our server from a ",
              { forte: "public Google spreadsheet", destino: "planilha" },
              ". That read is anonymous: your browser never talks to Google for it, and nothing about you is sent there.",
            ],
          },
        ],
      },
      {
        id: "links-out",
        titulo: "Links out",
        blocos: [
          {
            p: [
              "This site links to Telegram, X, the public spreadsheet and support services such as ",
              { forte: "BeGambleAware", destino: "begambleaware" },
              ". This page itself also links to our host's privacy notice and to the UK supervisory authority. Following any link takes you to someone else's site, where their privacy policy applies. We share nothing about you with them, because we have nothing to share.",
            ],
          },
        ],
      },
      {
        id: "what-we-count",
        titulo: "What we count",
        blocos: [
          {
            p: [
              "We count how many times each page is opened, and where the visit came from — a search engine, a link somewhere else, or nothing at all. With it come the country, the browser and the kind of device that Vercel works out from the request itself.",
            ],
          },
          {
            p: [
              "Nothing is stored on your device for this: no cookie, no identifier, nothing added to the five settings listed above. Vercel turns each request into a hash and counts with that, which means a visit here cannot be joined to a visit on another day, and cannot be followed to another website.",
            ],
          },
          {
            p: [
              "We never see a visitor. We see totals: how many people opened a page, and which page. We use it to know whether what we publish reaches anyone. None of it is sold, shared with anyone else, or used for advertising.",
            ],
          },
        ],
      },
      {
        id: "legal-basis",
        titulo: "Legal basis",
        blocos: [
          {
            p: [
              "Where the technical data in the two sections above is personal data, we rely on our legitimate interest: in delivering a working, secure website, and in knowing whether the pages we publish reach anyone. We do not ask for consent because nothing is stored on or read from your device that would need it — no cookie, and no identifier of any kind.",
            ],
          },
        ],
      },
      {
        id: "how-long",
        titulo: "How long things are kept",
        blocos: [
          {
            p: [
              "Nothing on our side, because we store nothing about you. The five browser settings stay on your device until you clear them. Our host's logs are governed by Vercel's retention, not ours.",
            ],
          },
        ],
      },
      {
        id: "your-rights",
        titulo: "Your rights",
        blocos: [
          {
            p: [
              "Under UK data protection law you have the right to ask what personal data we hold about you, to have it corrected or erased, to object to or restrict its use, and to receive it in a portable form.",
            ],
          },
          {
            p: [
              "In practice we hold nothing about you, so there is usually nothing to hand over or delete — but if you want to ask, write to ",
              { forte: "contact@geogetips.com", destino: "contato" },
              " and we will answer.",
            ],
          },
          {
            p: [
              "If our answer does not satisfy you, you can complain to the ",
              { forte: "Information Commissioner's Office", destino: "ico" },
              ", the UK supervisory authority.",
            ],
          },
        ],
      },
      {
        id: "children",
        titulo: "Children",
        blocos: [
          {
            p: [
              "This site is for people aged 18 and over, and is not directed at children. We do not knowingly collect anything about anyone, children included.",
            ],
          },
        ],
      },
      {
        id: "changes",
        titulo: "Changes to this policy",
        blocos: [
          {
            p: [
              "We may update this policy. The date at the top of this page shows when it last changed.",
            ],
          },
        ],
      },
    ] as readonly Secao[],
  },
} as const;

/**
 * O acessador, como todo dicionário desta camada.
 *
 * A linha que o segundo idioma ia mexer, e mexeu na #444. As duas páginas
 * mudaram junto, ao contrário do que esta frase previa: elas passaram a dizer
 * qual idioma querem, que é o que torna possível haver um segundo.
 *
 * O **texto** daqui, esse continua só em inglês nos três idiomas, e por decisão
 * do dono em 13/12/2026: traduzir termos e privacidade muda o que o site afirma
 * sobre lei e sobre canal de ajuda, e isso tem issue própria. A tabela abaixo
 * aceita o idioma; o que ela devolve para todos eles é o mesmo documento.
 */
const JURIDICO_POR_IDIOMA = { en: JURIDICO, pt: JURIDICO } satisfies Record<
  Idioma,
  Molde<typeof JURIDICO>
>;

/** O acessador: entrega o dicionário do idioma pedido. */
export function textoJuridico(idioma: Idioma) {
  return JURIDICO_POR_IDIOMA[idioma];
}

/**
 * O aviso de que este documento não está na língua da página.
 *
 * ## Por que existe
 *
 * A tabela acima entrega o documento **inglês** em todo idioma, por decisão do
 * dono — traduzir termos e privacidade muda o que o site afirma sobre lei, e
 * isso não se faz sem revisão de quem responde por ele. A decisão da #451, de
 * 28/12/2026, acrescentou a metade que faltava: *as páginas ficam em inglês, e
 * a página diz isso*.
 *
 * Sem o aviso, um leitor português chega a `/pt/terms`, encontra inglês, e não
 * tem como saber se é escolha ou defeito. Com ele, sabe as duas coisas que
 * importam: que é de propósito, e que esta é a versão que vale.
 *
 * ## Por que o aviso traduz e o documento não
 *
 * Porque são coisas diferentes. O documento é o que o site **afirma**, e uma
 * tradução não revista criaria duas versões que podem discordar — e a que
 * valeria seria a que a pessoa não leu. O aviso não afirma nada sobre lei:
 * explica, e explicação em língua que o leitor não lê não explica.
 *
 * ## `null` é a resposta do inglês, e não um esquecimento
 *
 * `Record<Idioma, string | null>` cobra a entrada em todo idioma que entrar, e
 * o `null` do inglês diz que ali o aviso seria falso: o documento **está** na
 * língua da página. Idioma novo tem de escolher entre os dois.
 */
const AVISO_DE_IDIOMA: Record<Idioma, string | null> = {
  en: null,
  pt:
    "Este documento está em inglês, e é a versão que vale. Não há tradução: " +
    "traduzir texto jurídico sem revisão de quem responde por ele criaria duas " +
    "versões que podem discordar — e a que valeria seria a que você não leu.",
};

/** O aviso de idioma do documento jurídico, ou `null` quando não há o que avisar. */
export function avisoDeIdiomaJuridico(idioma: Idioma): string | null {
  return AVISO_DE_IDIOMA[idioma];
}
