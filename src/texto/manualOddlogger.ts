/**
 * O manual do OddLogger, em inglês (a decisão de 15/12/2026: o site fica em
 * inglês por enquanto, e o manual acompanha).
 *
 * É prosa em estrutura de dados, e a tela só a desenha: cada seção tem `id`
 * (a âncora do índice), título, parágrafos, e opcionalmente lista, tabela de
 * comandos e exemplo de código. O que o manual diz do bot foi conferido contra
 * o código do OddLogger (`handlers.py`, `parser.py`, `contador.py`), e o que
 * ele **não** sabe — quem hospeda o bot, preço de instalação — fica de fora.
 *
 * ## A página do produto (15/12/2026)
 *
 * O mesmo dicionário guarda a **visão geral** que vem antes do manual na página
 * `/oddlogger`: o que o bot faz, os prints, os passos e o preço. O preço em si
 * não está aqui — é `produtos.ts`, a única fonte, e a tela o formata.
 *
 * Os prints são arquivos de `public/oddlogger/`, e aqui só estão o nome, o texto
 * alternativo e a legenda.
 *
 * Sem número de resultado, sem promessa: é o manual de uma ferramenta, não de
 * um palpite.
 */

import type { Idioma } from "@/lib/caminhos";

/** O ícone de um bloco da visão geral: a tela traduz a chave em componente. */
type IconeDoProduto =
  | "listas"
  | "marcacao"
  | "planilha"
  | "fechamentos"
  | "abertas"
  | "contador";

type Comando = { readonly cmd: string; readonly texto: string };

type SecaoDoManual = {
  readonly id: string;
  readonly titulo: string;
  readonly paragrafos: readonly string[];
  readonly itens?: readonly string[];
  readonly comandos?: readonly Comando[];
  readonly codigo?: string;
  readonly depois?: readonly string[];
};

const MANUAL: {
  readonly etiqueta: string;
  readonly subtitulo: string;
  readonly contato: string;
  readonly abas: { readonly visao: string; readonly manual: string };
  readonly oQueFaz: {
    readonly titulo: string;
    readonly texto: string;
    readonly itens: readonly {
      readonly icone: IconeDoProduto;
      readonly titulo: string;
      readonly texto: string;
    }[];
  };
  readonly prints: {
    readonly titulo: string;
    readonly texto: string;
    readonly itens: readonly {
      readonly arquivo: string;
      readonly largura: number;
      readonly altura: number;
      readonly alt: string;
      readonly legenda: string;
    }[];
  };
  readonly passos: {
    readonly titulo: string;
    readonly texto: string;
    readonly itens: readonly string[];
  };
  readonly precoTitulo: string;
  readonly lerManual: string;
  readonly selo: string;
  readonly titulo: string;
  readonly abertura: string;
  readonly indice: string;
  readonly voltar: string;
  readonly secoes: readonly SecaoDoManual[];
} = {
  etiqueta: "Telegram bot",
  subtitulo:
    "Reads the tips posted in your channel, groups them by match, keeps the list " +
    "updated as results come in, writes the spreadsheet and posts the daily, weekly " +
    "and monthly closings.",
  contato: "Talk to us on Telegram",
  abas: { visao: "Overview", manual: "Manual" },

  oQueFaz: {
    titulo: "What it does",
    texto: "Everything runs inside Telegram, with no spreadsheet to babysit.",
    itens: [
      {
        icone: "listas",
        titulo: "Lists by match",
        texto: "Groups every tip by match and posts the consolidated list at kickoff.",
      },
      {
        icone: "marcacao",
        titulo: "Live settling",
        texto:
          "Mark ✅ ❌ 🔙 with buttons or by editing the post, and the list updates by itself.",
      },
      {
        icone: "planilha",
        titulo: "Spreadsheet, automatic",
        texto:
          "Every result is written to your Google Sheets spreadsheet, and each new month gets its own tab.",
      },
      {
        icone: "fechamentos",
        titulo: "Daily, weekly and monthly closings",
        texto:
          "Posted by the bot at 08:00: result, ROI, by sport, bookmaker and tipster. The week runs Tuesday to Monday.",
      },
      {
        icone: "abertas",
        titulo: "Open units and pending bets",
        texto:
          "See how many units are still open and get every pending bet organized, by sport, bookmaker and tipster.",
      },
      {
        icone: "contador",
        titulo: "Reaction counter",
        texto: "Optional: voids a tip when more people could not place it than could.",
      },
    ],
  },

  prints: {
    titulo: "See it working",
    texto:
      "Real messages from the bot in the logs group and in the channel discussion. The figures and the admin names are blurred: they belong to a real channel.",
    itens: [
      {
        arquivo: "fechamento-mensal.png",
        largura: 505,
        altura: 795,
        alt: "Monthly closing report posted by the bot",
        legenda: "Monthly closing: result, ROI, by sport, bookmaker and tipster.",
      },
      {
        arquivo: "fechamento-diario.png",
        largura: 395,
        altura: 680,
        alt: "Daily closing report posted by the bot",
        legenda: "Daily closing, posted by the bot every morning at 08:00.",
      },
      {
        arquivo: "contador-de-reacoes.png",
        largura: 473,
        altura: 315,
        alt: "Reaction counter verdict posted under a tip",
        legenda: "Reaction counter: the verdict posted under each tip.",
      },
    ],
  },

  passos: {
    titulo: "How it works",
    texto: "From post to report, in four steps.",
    itens: [
      "An admin posts the tip in the channel. The bot reads it: league, match, units, odd, bookmaker and who sent it.",
      "At kickoff the bot publishes the match list in your logs group, grouped by category.",
      "Admins mark ✅ ❌ 🔙 and the list updates by itself.",
      "Results go to the spreadsheet by themselves, and the closings arrive every morning. Ask for /relatorio, /abertas or /pendentes whenever you want the numbers in between.",
    ],
  },

  precoTitulo: "Pricing",
  lerManual: "Read the manual",

  selo: "OddLogger manual",
  titulo: "How to use OddLogger",
  abertura:
    "OddLogger is a Telegram bot that reads the tips posted in a channel, groups them " +
    "by match, keeps the list up to date as results come in, and builds the reports. " +
    "This manual follows the order you will meet things in: what it does, what it " +
    "needs, how to write a tip it can read, the daily commands, and the reports.",
  indice: "On this page",
  voltar: "All products",

  secoes: [
    {
      id: "what-it-is",
      titulo: "1. What OddLogger is",
      paragrafos: [
        "Two Telegram chats are involved. The source is your tips channel, where admins " +
          "post bets. The destination is a group (we call it the logs group), where the " +
          "bot posts and where you give it commands.",
        "The bot does six things: it reads each tip posted in the channel, groups the " +
          "tips by match, publishes one consolidated list per match at kickoff, keeps " +
          "that list alive while admins mark results, writes the results to the " +
          "spreadsheet, and produces reports. It posts daily, weekly and monthly " +
          "closings by itself, tracks how many units are still open and organizes " +
          "the pending bets. It can also count reactions on the channel posts and " +
          "void a tip that the audience says nobody could place.",
      ],
    },
    {
      id: "how-it-works",
      titulo: "2. How it works, start to finish",
      paragrafos: ["A tip goes through the same path every time:"],
      itens: [
        "An admin posts the tip in the channel. The bot reads it and registers it " +
          "(league, match, description, units, odd, bookmaker, who sent it).",
        "The bot posts a notice in the logs group when a new match shows up, with " +
          "buttons to set the kickoff time and a label such as MNF.",
        "At kickoff the bot publishes the match list, grouped by category. If it was " +
          "already sent as a preview, it is refreshed.",
        "As admins edit the channel posts with ✅ (won), ❌ (lost) or 🔙 (void), the " +
          "bot updates the list by itself, with no command needed.",
        "Results are written to the spreadsheet automatically, about once a minute.",
        "Every morning at 08:00 the bot posts the closings by itself: the previous " +
          "day, the week that just ended (Tuesday to Monday, posted on Tuesday), and " +
          "the previous month on the first day of the month.",
      ],
      depois: [
        "The bot only reads what it can parse, and it ignores the lists it posts " +
          "itself, so nothing is counted twice.",
      ],
    },
    {
      id: "setup",
      titulo: "3. What the bot needs from your channel",
      paragrafos: [
        "The bot is an ordinary Telegram bot account, so it needs permissions. " +
          'Without them it fails quietly, and the most common cause of "it does ' +
          'nothing" is one of these:',
      ],
      itens: [
        "Admin in the channel, with the permission to edit messages. It is how the " +
          "bot rewrites a post with ✅ / ❌ / 🔙 and how it receives reaction counts.",
        "Admin in the linked discussion group of the channel (only for the reaction " +
          "counter), so it can see the copy of each post and comment on it.",
        "In the logs group, privacy mode off, or the bot as an admin. Otherwise " +
          "Telegram does not deliver the commands and messages to it.",
        "The channel and the logs group ids. Send /id in any chat and the bot " +
          "answers with that chat's id.",
      ],
      depois: [
        "On startup the bot checks these permissions and warns in the logs group " +
          "when something is missing.",
      ],
    },
    {
      id: "writing-tips",
      titulo: "4. Writing a tip the bot can read",
      paragrafos: [
        "The bot understands the format the channel already uses. A tip is a few " +
          "lines, and the screenshot can go along with it (the text in the caption " +
          "is read):",
      ],
      codigo:
        "NFL\n" +
        "Broncos @ Chiefs\n" +
        "Chiefs + P Mahomes - Over 1.5 passing TD\n" +
        "1u @3.08\n" +
        "Bookmaker link or name",
      depois: [
        "Units go on their own line before the odd (1u, 0,5u, 1.5u), and the odd " +
          "follows the @. A limit written near the odd (for example 8u limit 50.00 " +
          "@1.50) is understood: the bot uses the effective stake, which here is " +
          "0.5u, in lists and reports.",
        "Several bets can share one post when each one carries its own units and odd.",
        "The sender is the signature of the channel post. If the signature is missing, " +
          "the bot asks in the logs group who sent it, with two buttons. /semadm does " +
          "the same for old bets.",
        "To settle, edit the post with ✅, ❌ or 🔙. A struck-through post, or one " +
          'that ends with "Anulada por dislikes" or "Anulada por pombas", is ' +
          "treated as void.",
      ],
    },
    {
      id: "daily-commands",
      titulo: "5. Daily commands: matches and lists",
      paragrafos: [
        "All commands work in the logs group. <match> is either the number shown by " +
          "/jogos or the name of the match. When you use a name with /horario, the " +
          "bar before the time is required.",
      ],
      comandos: [
        {
          cmd: "/jogos [all|label|league|when]",
          texto: "Matches that have bets. Example: /jogos UCL hoje.",
        },
        {
          cmd: "/horario <match> <when> [| label]",
          texto: "Sets the kickoff. The list is published by itself at that time.",
        },
        { cmd: "/cancelar <match>", texto: "Removes the kickoff, so nothing is sent." },
        {
          cmd: "/enviar <match>",
          texto: "Sends the list now, as a preview. It is sent again at kickoff.",
        },
        {
          cmd: "/rotulo <match|filter> | <label>",
          texto: "Sets or removes the label (MNF, TNF, SNF, SB, WC, DIV, CC).",
        },
        {
          cmd: "/encerrar <match>",
          texto: "Takes the match off /jogos. It stays in the statistics.",
        },
        { cmd: "/reabrir <match>", texto: "Undoes /encerrar." },
      ],
      codigo:
        "/horario 1 22:15\n" +
        "/horario 2 amanhã 14:00\n" +
        "/horario 1 MNF 22:15\n" +
        "/horario 3 21/09 16:25 | Wild Card\n" +
        "/horario chiefs | MNF 22:15",
      depois: ["Without a label, the bot suggests one from the day of the week."],
    },
    {
      id: "settling",
      titulo: "6. Settling bets",
      paragrafos: [
        "Admins can edit the post in the channel by hand, or use the buttons the bot " +
          "offers in the logs group. Tapping a button only changes a draft. The " +
          "edits to the channel posts all go out when you press Pronto, one edit " +
          "per post. If one fails, the draft stays and the bot says so.",
      ],
      comandos: [
        {
          cmd: "/pendentes [sport] [label] [match] [period]",
          texto:
            "What is left to settle. Without a period, only matches that already started. With a match (/pendentes panthers), everything open in it.",
        },
        {
          cmd: "/abertas [sport] [label]",
          texto:
            "How many units and bets are still open, by sport, bookmaker and admin, whether the match started or not.",
        },
      ],
      depois: ["The pending list is live: a bet leaves it as soon as it is marked."],
    },
    {
      id: "reports",
      titulo: "7. Reports and checking the numbers",
      paragrafos: [
        "Reports count by the date of the match, not the date of the post. " +
          "Every report ends with blocks by bookmaker and by admin, showing profit only. " +
          "The daily, weekly (Tuesday to Monday) and monthly closings are posted by " +
          "the bot by itself at 08:00; the commands below are for anything in between.",
      ],
      comandos: [
        {
          cmd: "/relatorio [sport] [label] [period]",
          texto: "Closing report: profit, ROI, and the blocks by bookmaker and admin.",
        },
        {
          cmd: "/conferencia [period]",
          texto:
            "A CSV, line by line, with admin, bookmaker and message id, to check against the spreadsheet.",
        },
        { cmd: "/porque <description>", texto: "Shows why a bet landed in a category." },
        {
          cmd: "/cat <category> | <text>",
          texto: "Fixes the category of every bet with that text, including future ones.",
        },
        { cmd: "/semadm", texto: "Asks who sent the bets that have no admin." },
      ],
      codigo:
        "/relatorio hoje\n" +
        "/relatorio nfl\n" +
        "/relatorio futebol ucl setembro\n" +
        "/relatorio nfl geral\n" +
        "/relatorio 01/09-15/09",
      depois: [
        "Periods accepted: hoje, ontem, semana, mes, a month name, 21/09, or a range " +
          'like 01/09-15/09. "geral" means everything registered for that sport.',
        "ROI and win rate are computed over settled bets: pending and void bets stay " +
          "out of both.",
      ],
    },
    {
      id: "reaction-counter",
      titulo: "8. The reaction counter",
      paragrafos: [
        "When enabled, the bot watches the reactions on each tip for a short window " +
          "after it is posted (10 minutes plus a 3 minute margin, because Telegram " +
          "delivers counts in delayed batches). Only 👍, 👎 and 🕊 count.",
        "The tip stands if 👍 is at least as many as 👎 and as 🕊. A tie goes to the " +
          "👍, including 0 to 0. Otherwise the tip is voided, by 👎 or by 🕊. 🕊 " +
          "never adds up with 👍.",
        "A voided post is edited with the whole text struck through, a blank line, " +
          'and "Anulada por dislikes" or "Anulada por pombas". The bot then ' +
          "removes the bet from /pendentes and from the profit. It also comments on " +
          "the post with the final count and the verdict.",
      ],
      comandos: [
        {
          cmd: "/anular dislikes|pombas",
          texto:
            "Forces the void. Reply to the post in the channel discussion; admins only.",
        },
        {
          cmd: "/manter",
          texto:
            "Restores the original text of a voided bet. It works only on voided bets, so a settled ✅ / ❌ is never overwritten.",
        },
      ],
      depois: [
        "The counter is off by default. It requires the admin permissions listed in " +
          "section 3.",
      ],
    },
    {
      id: "spreadsheet",
      titulo: "9. Spreadsheet and dashboard",
      paragrafos: [
        "The bot writes every result to a Google Sheets spreadsheet by itself, about " +
          "once a minute, and creates the tab of each new month. That spreadsheet is " +
          "what the public dashboard of this site reads.",
      ],
      comandos: [
        {
          cmd: "/planilhar simular",
          texto:
            "Shows what would be written, without writing. The routine is automatic: use it to check or to force a pass.",
        },
        { cmd: "/planilhar agora", texto: "Writes what is missing in the spreadsheet." },
      ],
    },
    {
      id: "troubleshooting",
      titulo: "10. When something looks wrong",
      paragrafos: ["The usual causes, in the order worth checking:"],
      itens: [
        "The bot does not answer a command: the logs group has privacy mode on and " +
          "the bot is not an admin, or you are in another chat. Send /id and compare.",
        "A tip did not appear: the bot could not parse it. Put the units and the odd " +
          "on their own line (1u @2.50) and edit the post, since edits are re-read.",
        "A result did not update: the bot must be admin of the channel with the " +
          "permission to edit messages.",
        "A bet is in the wrong category: /porque shows the rule, /cat fixes it.",
        "Numbers differ from the spreadsheet: /conferencia gives the line-by-line CSV.",
        "Telegram answers slowly: the bot spaces its calls to avoid flood limits, and " +
          "waits when Telegram asks it to. Large refreshes take a moment.",
      ],
      depois: ["/help prints the short version of this page inside Telegram."],
    },
  ],
};

/** A tabela por idioma, como a das outras seções: ver `GLOSSARIO.md`. */
const MANUAL_POR_IDIOMA = { en: MANUAL, pt: MANUAL } satisfies Record<
  Idioma,
  typeof MANUAL
>;

/** O acessador: entrega o manual do idioma pedido. */
export function textoDoManual(idioma: Idioma) {
  return MANUAL_POR_IDIOMA[idioma];
}
