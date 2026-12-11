import type { ChaveGuardada, Destino } from "@/lib/juridico";
import { AVISO } from "./conformidade";

/**
 * O texto das duas páginas jurídicas: termos de uso e política de privacidade.
 *
 * ## O que este arquivo pode e não pode afirmar
 *
 * Todo fato que a política afirma sobre o comportamento do site foi **medido**
 * em 11/12/2026, não suposto: as cinco chaves de `localStorage`, a ausência de
 * `Set-Cookie` nas **dez** rotas, a ausência de script de terceiro e os
 * domínios de saída.
 *
 * A contagem importa, e quase saiu errada: a medição da produção cobriu oito
 * rotas, porque estas duas ainda não existiam lá. As dez foram medidas no
 * build da suíte, servido nesta máquina — `/en/terms` e `/en/privacy` devolvem
 * 200 com zero `Set-Cookie`, e nenhuma das duas carrega script ou `iframe` de
 * terceiro. Afirmação de medição dentro de página jurídica é o pior lugar para
 * um número desatualizado.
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
              ". We use ",
              { forte: "no analytics and no third-party trackers" },
              " of any kind. The only things stored on your device are five small settings your browser keeps, listed below, and we never see them.",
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
              "We also load nothing from third parties: no fonts, no scripts, no pixels, no embedded players. Everything a page needs comes from this site.",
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
              "We do not use that to identify you, we do not combine it with anything else, and we run no analytics product over it. Vercel acts as our processor for hosting, and ",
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
        id: "legal-basis",
        titulo: "Legal basis",
        blocos: [
          {
            p: [
              "Where the technical data in the section above is personal data, we rely on our legitimate interest in delivering a working, secure website. We do not rely on consent, because we set no cookies and run no trackers that would need it.",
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
 * É a linha que o segundo idioma vai mexer, e nenhuma das duas páginas muda.
 */
export function textoJuridico() {
  return JURIDICO;
}
