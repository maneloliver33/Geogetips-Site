import type { Idioma } from "@/lib/caminhos";
import type { Molde } from "./molde";
import type {
  IdDaAcao,
  IdDoFaq,
  IdDoTermo,
  TextoDaPergunta,
  ValoresDaUnidade,
} from "@/lib/perguntas";
import { AVISO } from "./conformidade";

/**
 * O texto da tela de perguntas frequentes.
 *
 * Quatro entradas vieram das 143 linhas de `src/app/[locale]/faq/page.tsx`, e
 * **cinquenta e cinco** vieram de `src/lib/perguntas.ts` na #151: as onze do PR
 * 7a — os seis nomes curtos do método e os cinco rótulos de link — e as
 * **quarenta e quatro** do 7b, que são as dezessete perguntas e as vinte e sete
 * respostas.
 *
 * ## O conteúdo sai em dois lugares, e por isso tem forma própria
 *
 * Cada pergunta do FAQ aparece na tela **e** no JSON-LD de `FAQPage` que o
 * Google lê. Era por isso que ela morava na biblioteca desde o #66, longe do
 * componente. Agora mora aqui, e as duas saídas leem este mapa: a tela indexa
 * por `id`, e `dadosEstruturados` recebe o mapa inteiro.
 *
 * O que ficou em `src/lib/perguntas.ts` é o catálogo: quais perguntas existem,
 * em que ordem, qual âncora cada uma tem, para onde o link aponta, e as contas
 * da unidade. Nada disso é palavra.
 *
 * A `pergunta` dos seis termos do método **não chega à tela**: o cartão escreve
 * o nome curto no `<dt>`, e a pergunta inteira existe para o `name` do JSON-LD.
 * Ela está aqui porque é texto, e o que fazer com ela em outro idioma — se o
 * rich result vai ao ar traduzido — é decisão de produto, não de código.
 *
 * O `<h1>` não está aqui — é de `rotas.ts`, como o das outras telas, porque o
 * mesmo texto vai ao metadado do título.
 */

/**
 * As dezessete perguntas e as vinte e sete respostas, indexadas pela âncora.
 *
 * É função, e não objeto, por causa de duas respostas: a da unidade e a das
 * travas escrevem valores em reais. Os números vêm prontos de
 * `valoresDaUnidade()`, que é aritmética e fica na biblioteca; aqui só se monta
 * a frase, como `intervaloEmPalavras` faz com um `Intervalo`.
 *
 * **E essas duas seguem em real depois da #228, de propósito.** Elas falam da
 * unidade DO GRUPO — `VALOR_UNIDADE` é R$ 100,00 e a planilha é em real —, e
 * não da moeda que o visitante escolhe. O mesmo motivo pelo qual o seletor de
 * unidade escreve "The group's unit is R$100.00" sem passar moeda nenhuma.
 *
 * Quem perdeu a moeda foi o segundo parágrafo da resposta da unidade, que fala
 * da escolha de quem lê: ali um "R$ 20" datilografado passou a ser exemplo numa
 * moeda que o leitor pode não ter escolhido. Esta tela é renderizada no
 * servidor e alimenta o JSON-LD, então ela **não pode** seguir uma escolha que
 * vive no navegador: a frase ficou sem sinal nenhum, e passou a citar o
 * controle novo.
 *
 * Sendo função, todas as dezesseis entradas têm a mesma forma — nenhuma é
 * "objeto às vezes, função às vezes" —, e o `satisfies` cobra o mapa inteiro
 * contra o catálogo de verdade: pergunta sem texto não compila, texto sem
 * pergunta também não.
 *
 * As respostas são texto puro, sem marcação, por causa do JSON-LD. Quando uma
 * precisa de link, ele vai no `acao` do catálogo, e a tela o desenha depois do
 * texto.
 *
 * **Três respostas citam texto que mora em outro dicionário**, entre aspas
 * curvas, e o teste ao lado prende cada par:
 *
 * - `unidade` e `banca` citam o quadro "How do you want to see the values?",
 *   que é `unidade.titulo` de `controles.ts`;
 * - `atualizacao` cita o selo "Updated", que é `selo.rotulo` de `painel.ts`;
 * - `como-entrar` cita o canal `@vemproGeogeTips`, que é o fim de
 *   `TELEGRAM_URL`, em `constants.ts`.
 *
 * Não se montam a partir da outra entrada de propósito: são citações dentro de
 * prosa, e a gramática em volta muda com o idioma. O que não pode é um lado
 * mudar sozinho — então o teste fica vermelho quando isso acontece.
 */
function conteudo(valores: ValoresDaUnidade) {
  return {
    // --- os seis termos do método ---
    lucro: {
      pergunta: "How is profit calculated?",
      resposta: [
        "The profit of each bet comes from the spreadsheet itself. On a green, it is the stake times the odd, minus the stake. On a red, it is the stake, negative. Void and pending are worth zero.",
        "The profit of a period is the sum of the profit of every bet in it.",
      ],
    },
    unidade: {
      pergunta: "How much is one unit worth?",
      resposta: [
        `One unit (1u) is worth ${valores.uma}, so the amount in reais is the number of units multiplied by ${valores.fator}: a bet of ${valores.aposta.unidades}u is ${valores.aposta.reais}, and a profit of ${valores.lucro.unidades}u is ${valores.lucro.reais}.`,
        "Values appear in units, the way the tips are published in the channel. In the “How do you want to see the values?” box, on the Dashboard and in Bets, you can switch to money, pick your currency and say how much 1 unit is worth to you: with the unit at 20, a bet of 1u shows as 20 in the currency you chose, and its profit follows.",
      ],
    },
    roi: {
      pergunta: "How is ROI calculated?",
      resposta: [
        "ROI is the profit divided by the stake of settled bets. It tells you how much every amount staked returned, and it is the measure for comparing periods, tipsters and groups.",
        "Void and pending bets are left out of that stake. A void gave the stake back without ever running, and a pending one has not run yet, so neither risked anything that is already over. It is the same figure the group's own report uses, which is why the two agree.",
      ],
    },
    "taxa-de-acerto": {
      pergunta: "How is the win rate calculated?",
      resposta: [
        "It is the number of greens divided by the number of settled bets, that is, greens plus reds. Voids and pending bets are left out.",
        "On its own, it does not say whether a group makes money. Hitting 35% at odds near 4 returns more than hitting 60% at odds near 1.5. ROI is what says that.",
      ],
    },
    "maior-queda": {
      pergunta: "What is max drawdown?",
      resposta: [
        "It is the largest distance between a high point of the cumulative profit curve, closed day by day, and the lowest point that came after it.",
        "It answers how much the bankroll gave back before it started climbing again. Profit and ROI say where the group got to; max drawdown says how much it hurt on the way.",
      ],
    },
    "void-e-pendente": {
      pergunta: "What are void and pending bets?",
      resposta: [
        "Void is a bet cancelled by the bookmaker, because the match was called off or the market was invalidated. The stake comes back, the profit is zero, and it counts neither as a hit nor as a miss.",
        "Pending is a bet that is still waiting for the result. Long-term bets, like league winner, stay pending until the event happens and appear at the end of the feed.",
      ],
    },

    // --- as onze perguntas gerais ---
    "de-onde-vem": {
      pergunta: "Where do the numbers come from?",
      resposta: [
        "From a public spreadsheet on Google Sheets that anyone can open. Every bet sent in the channel is recorded there automatically by a bot, with match, market, bookmaker, odd and stake.",
        "The site reads that spreadsheet and does the maths. No number is typed in by hand here.",
      ],
    },
    atualizacao: {
      pergunta: "How often does the site update?",
      resposta: [
        "The pages reread the spreadsheet on their own every minute while they are open. A result entered in the spreadsheet usually shows up on the site within a minute or two.",
        "The “Updated” badge, on the Dashboard, says how long ago the last read was.",
      ],
    },
    conferir: {
      pergunta: "Can I check bet by bet?",
      resposta: [
        "Yes. Every page of numbers has the link to the original spreadsheet, and the Bet Feed has search and filters by day, tipster, bookmaker, sport, result and odd range.",
      ],
    },
    adm: {
      pergunta: "What is a tipster?",
      resposta: [
        "It is whoever sends the tips in the channel. Every bet records the tipster who sent it, and the Tipsters page shows each one's result separately, by bookmaker and by sport.",
      ],
    },
    travas: {
      pergunta: "What are the safety limits?",
      resposta: [
        `The bot reads the limit given in each tip and flags when the bookmaker accepts less than the recommended unit (base 1u = ${valores.uma}).`,
      ],
    },
    "como-entrar": {
      pergunta: "How do I join the group?",
      resposta: [
        "Through Telegram: just open the @vemproGeogeTips channel and join. There is no sign-up on the site.",
      ],
    },
    pago: {
      pergunta: "Is the group paid?",
      resposta: [
        "Today the way in is the free channel on Telegram. A paid channel is in preparation and, when it opens, it will be announced in the channel and here on the site.",
      ],
    },
    banca: {
      pergunta: "Do I need a big bankroll to follow?",
      resposta: [
        "There is no minimum. The “How do you want to see the values?” box shows the whole history on the scale of your bankroll.",
        "What matters is the unit being a small part of the bankroll, so it can take the bad runs. Max drawdown, on the Dashboard chart, shows how big the bad runs have already been.",
      ],
    },
    garantia: {
      pergunta: "Do past results guarantee future profit?",
      resposta: [
        `No. The history shows what happened, negative months included, but it does not promise what will happen. ${AVISO.risco}`,
        AVISO.naoPersiga,
      ],
    },
    "casa-de-apostas": {
      pergunta: "Is GeogeTips a bookmaker?",
      resposta: [
        `No. GeogeTips records and analyses the tips sent in the channel. ${AVISO.naoSomos}`,
      ],
    },
    ajuda: {
      pergunta: "What if gambling stops being fun?",
      resposta: [
        "Seek help. BeGambleAware offers free, confidential advice on gambling harm, and Samaritans answers on 116 123, at any hour. Betting is prohibited for anyone under 18.",
      ],
    },
  } as const satisfies Record<IdDoFaq, TextoDaPergunta>;
}

const PERGUNTAS = {
  /** A frase sob o título, que promete de onde vêm as respostas. */
  descricao:
    "How every number on the site is calculated, and what people usually ask " +
    "before joining the group. It all comes from the public spreadsheet, which " +
    "stays open for checking.",

  /** A primeira seção: os termos do método, em cartões. */
  metodo: {
    titulo: "How the numbers are calculated",
    descricao: "The same maths the spreadsheet does, so the numbers match line by line.",
  },

  /** A segunda seção: as perguntas em sanfona. */
  grupo: {
    titulo: "About the group",
  },

  /**
   * O nome curto de cada termo do método, no `<dt>` do cartão.
   *
   * Indexado pelo `id`, que é a âncora da página — `/en/faq#roi` sai de
   * `[locale]/dashboard/page.tsx`. A chave **não** se traduz; o nome, sim.
   *
   * "ROI" fica em caixa alta porque é sigla, e as outras cinco são capitalizadas
   * só na primeira: é o que a tela escrevia, e o `<dt>` não tem
   * `text-transform` nenhum. A mesma palavra está em mais seis arquivos, em
   * duas caixas: "Win Rate" nos cartões de indicador de `painel.ts`,
   * `apostas.ts`, `home.ts` e `historico.ts`, e "Win rate" aqui, em
   * `estatisticas.ts`, em `adms.ts` e na coluna de tabela do próprio
   * `historico.ts` — que é o único nos dois grupos. O que separa as duas não
   * é a tela, é o papel — rótulo de cartão contra nome curto de termo —, e em
   * português a divisão era a mesma ("Taxa de Acerto" contra "Acerto").
   */
  termos: {
    lucro: "Profit",
    unidade: "Unit",
    roi: "ROI",
    "taxa-de-acerto": "Win rate",
    "maior-queda": "Max drawdown",
    "void-e-pendente": "Void and pending",
  } as const satisfies Record<IdDoTermo, string>,

  /**
   * O rótulo de cada link que uma resposta oferece.
   *
   * O `href` continua em `lib/perguntas.ts`: é destino, não palavra. O que vem
   * para cá é só o que a pessoa lê.
   *
   * ## `ajuda` é um par, e os dois lados mudam juntos
   *
   * O rótulo é nome próprio de organização e o `href` é o site dela, então
   * traduzir um sem trocar o outro manda quem está pedindo ajuda para o lugar
   * errado — e nada no código reclamaria. Foi por isso que a #218 **não**
   * traduziu o rótulo: ele não se traduz, ele se troca junto com o destino.
   *
   * Trocou na #307: era "Jogadores Anônimos" → `jogadoresanonimos.com.br`, que
   * atende em português, e virou "BeGambleAware" → `begambleaware.org`, pela
   * decisão da #130 pelo Reino Unido.
   *
   * É o contrário dos 99 nomes de casa, que `selos.ts` deixou fora do
   * dicionário por serem marca: este **precisa** mudar com o público, porque o
   * que ele nomeia é um serviço local. O que não pode é mudar sozinho. O teste
   * ao lado trava o par, para a mudança passar por quem decide os dois.
   */
  acoes: {
    planilha: "Open the public spreadsheet",
    feed: "Go to the Bet Feed",
    adms: "See the tipsters",
    telegram: "Open the channel on Telegram",
    ajuda: "BeGambleAware",
  } as const satisfies Record<IdDaAcao, string>,

  conteudo,
} as const;

/** A tabela por idioma, e o porquê desta forma: ver `GLOSSARIO.md`. */
const PERGUNTAS_POR_IDIOMA = { en: PERGUNTAS } satisfies Record<
  Idioma,
  Molde<typeof PERGUNTAS>
>;

/** O acessador: entrega o dicionário do idioma pedido. */
export function textoDasPerguntas(idioma: Idioma) {
  return PERGUNTAS_POR_IDIOMA[idioma];
}
