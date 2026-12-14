/**
 * O nome de cada rota: o título que vai no metadado e o que vai no `<h1>`.
 *
 * Mora aqui, e não na tela, pelo mesmo motivo que o texto do FAQ mora em
 * `src/lib/perguntas.ts`: **sai em dois lugares**. Cada rota escrevia o próprio
 * título duas vezes — uma no `metadata` do seu `layout.tsx` e outra no `<h1>`
 * da página — e nada ligava as duas. É o mesmo defeito que criou o título do
 * hero da home (hoje `hero`, em `home.ts`; era `TITULO_DA_HOME`, em
 * `src/lib/constants.ts`, até a #151), multiplicado por sete.
 *
 * ## O que entra aqui, e o que não entra
 *
 * Este é o primeiro pedaço da camada de texto da #127, e a fronteira dela é:
 * **aqui entra só o que a pessoa lê.**
 *
 * O **caminho** da rota não entra. Ele é identificador — viaja no endereço, no
 * sitemap e no canonical —, e quem decide o que fazer com ele é a #128. Separar
 * as duas coisas é a regra que o resto desta issue segue, e começa aqui.
 *
 * Os **nomes curtos** — os do menu, os do rodapé e os dos atalhos do 404 —
 * moram em `moldura.ts`, e são outra coisa: a rota de perguntas aparece como
 * "FAQ" na moldura e como "Frequently Asked Questions" aqui, que é o título
 * inteiro. O docblock de `MOLDURA.rotas` explica por que as duas listas são
 * separadas.
 *
 * ## Os títulos são os da tabela do glossário
 *
 * Oito vieram da #218, e são exatamente os oito da tabela "As telas" de
 * `src/texto/GLOSSARIO.md` — a home inclusive, que tem rota sob `/en` como as
 * outras, com slug vazio. Título de metadado e `<h1>` saem desta entrada, e o
 * slug em inglês mora em `caminhos.ts`, do outro lado da fronteira.
 *
 * Dois entraram com a #312 e **não** estão naquela tabela, de propósito:
 * "As telas" lista tela de dado, e termos e privacidade são documento. O
 * título deles é o nome do documento, e é por isso que soa diferente dos
 * outros oito — "Privacy Policy" não descreve uma tela. `GLOSSARIO.md` os
 * lista numa tabela própria, logo abaixo daquela.
 *
 * O último entrou com a #13 e tem **terceira** tabela no glossário, porque não
 * é nenhum dos dois: não mostra dado e não é documento. É a primeira tela do
 * site que responde ou não conforme uma variável de ambiente — ver
 * `src/lib/bandeiras.ts`. O texto dela mora aqui como o das outras; o que a
 * bandeira decide é se alguma coisa chega a ser desenhada.
 *
 * Em `estatisticas` o `<h1>` escrevia `&amp;` e o metadado escrevia `&`. Não era
 * divergência de saída: o JSX resolve a entidade em tempo de compilação, então
 * os dois sempre renderizaram o mesmo `&`. A divergência era de código-fonte, e
 * sumiu na #127 — o `&` de "Stats & Patterns" continua sendo um só.
 */

import type { Idioma } from "@/lib/caminhos";
import type { Molde } from "./molde";

const ROTAS = {
  home: {
    titulo: "GeogeTips — Maths that wins",
    descricao:
      "An open record of sports bets: every one on the spreadsheet, with ROI, " +
      "win rate and bankroll over time. Free group on Telegram.",
  },
  painel: {
    titulo: "Performance Dashboard",
    descricao:
      "Profit, ROI, win rate and bankroll over time for GeogeTips, all calculated from the public spreadsheet of bets.",
  },
  apostas: {
    titulo: "Bet Feed",
    descricao:
      "Every GeogeTips bet in chronological order, with odd, bookmaker, stake and result. Filter by date, sport, bookmaker and odd range.",
  },
  historico: {
    titulo: "Month-by-Month History",
    descricao:
      "Result, ROI and win rate for every GeogeTips month side by side, including the negative ones.",
  },
  adms: {
    titulo: "Tipster Performance",
    descricao: "Win rate, volume, ROI and profit in units for every GeogeTips tipster.",
  },
  estatisticas: {
    titulo: "Stats & Patterns",
    descricao:
      "Result distribution, average odds and profit by sport and by bookmaker on GeogeTips.",
  },
  perguntas: {
    titulo: "Frequently Asked Questions",
    descricao:
      "How GeogeTips profit, ROI, win rate and max drawdown are calculated, and what people ask before joining the group.",
  },
  calculadora: {
    titulo: "Expected Value Calculator",
    descricao:
      "Fair odds, hold, surebet and multiples: find out whether an odd pays more than the real probability justifies, and how much to stake on it by the Kelly criterion.",
  },
  termos: {
    titulo: "Terms of Use",
    descricao:
      "What GeogeTips is and is not: a public record of betting results, not a bookmaker. The age limit, the limits of the numbers, and where to get help.",
  },
  privacidade: {
    titulo: "Privacy Policy",
    descricao:
      "No account, no cookies and no trackers. The five settings your browser keeps, what our host records, and your rights under UK data protection law.",
  },

  /**
   * A tela da #13, atrás de bandeira de ambiente.
   *
   * O título é "Products & Services" e não "Plans": a #13 nasceu como
   * `/planos`, comparando canal gratuito com pago, e a decisão de 12/12/2026
   * trocou o assunto da tela. "Plans" prometeria preço numa tela que diz, na
   * primeira linha, que não há nada à venda.
   *
   * A descrição diz isso também. Ela quase nunca vai ser lida — a página pede
   * para não ser indexada —, e ainda assim não promete: no dia em que a
   * bandeira ligar em produção e o `robots` sair, ela já está verdadeira, em
   * vez de virar a primeira coisa a desmentir a tela.
   */
  produtos: {
    titulo: "Products & Services",
    descricao:
      "What GeogeTips offers beyond the free record of results. Nothing is for sale " +
      "yet: each product appears here once it exists, with its price and what it includes.",
  },
} as const;

/**
 * O acessador.
 *
 * A fronteira valeu: o conteúdo desta seção não mudou quando o idioma entrou, e
 * uma constante importada direto não teria dado isso — teria dado um idioma por
 * processo, e cinco das dez rotas de página são componentes de cliente, que não
 * enxergam a requisição.
 *
 * O que a versão anterior deste docblock previu errado foi a outra metade.
 * Dizia que **nenhuma** das treze telas consumidoras mudaria. Todas mudaram: a
 * #444 pôs o idioma no argumento, e agora cada tela tem de dizer qual é. Não é
 * efeito colateral, é o ponto — enquanto o acessador não pedia nada, nada
 * obrigava a tela a saber em que idioma ela está, e uma tela que não sabe o
 * idioma dela é uma tela que não traduz.
 *
 * Os três números seguem medidos e seguem valendo:
 * `grep -rl textoDasRotas src/` fora deste arquivo e dos de teste dá **treze**,
 * as rotas de página que consomem são **dez**, e **cinco** delas são clientes
 * (`bets`, `dashboard`, `history`, `stats`, `tipsters`).
 *
 * A tabela por idioma e o porquê dela: ver `GLOSSARIO.md`.
 */
const ROTAS_POR_IDIOMA = { en: ROTAS } satisfies Record<Idioma, Molde<typeof ROTAS>>;

/** O acessador: entrega o dicionário do idioma pedido. */
export function textoDasRotas(idioma: Idioma) {
  return ROTAS_POR_IDIOMA[idioma];
}
