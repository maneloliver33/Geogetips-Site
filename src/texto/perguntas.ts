import type { Idioma } from "@/lib/caminhos";
import type { Molde } from "./molde";
import type {
  IdDaAcao,
  IdDoFaq,
  IdDoTermo,
  TextoDaPergunta,
  ValoresDaUnidade,
} from "@/lib/perguntas";
import { AVISO, AVISO_PT } from "./conformidade";

/**
 * O texto da tela de perguntas frequentes.
 *
 * Quatro entradas vieram de `src/app/[locale]/faq/page.tsx`, e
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
 * unidade escreve "The group's unit is R$100.00" sem passar moeda nenhuma — e
 * essa citação agora descreve só a tela inglesa, porque `controles.ts` já tem
 * irmão português.
 *
 * Quem perdeu a moeda foi o segundo parágrafo da resposta da unidade, que fala
 * da escolha de quem lê: ali um "R$ 20" datilografado passou a ser exemplo numa
 * moeda que o leitor pode não ter escolhido. Esta tela é renderizada no
 * servidor e alimenta o JSON-LD, então ela **não pode** seguir uma escolha que
 * vive no navegador: a frase ficou sem sinal nenhum, e passou a citar o
 * controle novo.
 *
 * Sendo função, todas as dezessete entradas têm a mesma forma — nenhuma é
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
   * português a divisão **era** a mesma ("Taxa de Acerto" contra "Acerto").
   *
   * Era, e deixou de ser. O glossário executa como prova desde a #480, e a
   * linha dele diz `taxa de acerto` ↔ `win rate`: escrever "Acerto" aqui
   * reprovaria, e seguir o docblock antigo exigiria uma desculpa escrita mais a
   * linha irmã no próprio glossário. Não vale o preço — os sete dicionários já
   * traduzidos escrevem "Taxa de acerto", e uma tela que diz a mesma coisa de
   * dois jeitos cobra do leitor um trabalho que o site devia fazer por ele.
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
   * E voltou a ser os dois, um por idioma, na #493: o destino deixou de ser
   * constante e passou a ter tabela, então o rótulo português tem para onde
   * mudar. Não é tradução — são serviços diferentes. O `116 123` do Samaritans
   * não disca do Brasil, e o 188 do CVV não disca de Londres.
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

/**
 * As dezessete perguntas e as vinte e sete respostas em português.
 *
 * ## O aviso de conformidade tinha um buraco que a sonda não via
 *
 * Três respostas embutem frases de `conformidade.ts`, e trocar `AVISO` por
 * `AVISO_PT` é obrigatório nas três. Duas delas a sonda de `preparo.test.ts`
 * cobraria sozinha — `naoPersiga` é parágrafo inteiro e idêntico ao irmão
 * inglês, `naoSomos` vem embutido, e ambas trazem a palavra "and", que está na
 * lista de marcas inglesas.
 *
 * A terceira, não. "Betting involves a risk of financial loss." não contém
 * nenhuma das dez palavras dessa lista (`the`, `your`, `and`, `with`, `this`,
 * `that`, `from`, `will`, `was`, `were`), e a frase montada — metade portuguesa
 * mais a cláusula inglesa — não é idêntica a frase inglesa nenhuma. Medido
 * antes de escrever este par: a resposta `garantia` sairia com o aviso de risco
 * em inglês e a bateria inteira verde.
 *
 * Pior: nada conferia a presença dos três avisos **em nenhum idioma** fora do
 * padrão. O `checar-conformidade.mjs` lê dois arquivos só — `conformidade.ts` e
 * `moldura.ts` —, então este aqui está fora do alcance dele, e o teste ao lado
 * montava a superfície do FAQ no idioma padrão. Perder, cortar ou redigitar um
 * dos três não deixava nada vermelho. É a classe de defeito da #297 — três
 * cópias que divergiram — reaberta pelo lado português.
 *
 * A prova nova percorre os idiomas preparados e cobra os três avisos daquele
 * idioma, por chave. É ela que torna este dicionário conferível.
 *
 * ## O que esta tradução cita, e onde o outro lado mora
 *
 * As três citações entre aspas curvas apontam para irmãos que já existem:
 * `CONTROLES_PT.unidade.titulo` é "Como você quer ver os valores?",
 * `PAINEL_PT.selo.rotulo` é "Atualizado", e o `@vemproGeogeTips` não muda de
 * idioma. Os nomes de tela saem da navegação portuguesa — "Painel", "Apostas",
 * "Tipsters" —, e não dos títulos longos de `rotas.ts`: é o que a pessoa lê no
 * menu enquanto lê esta frase.
 *
 * ## Duas coisas que parecem erro e não são
 *
 * O ponto decimal de "1.5" fica. Em inglês `formatarOdd` escreve com ponto, e o
 * glossário registra que os rótulos de faixa de odd de `apostas.ts` escrevem o
 * ponto dentro da string de propósito. Uma odd citada em prosa com vírgula
 * brigaria com a mesma odd impressa no feed logo ao lado.
 *
 * A #468 decidiu que o separador segue o idioma, e isto é o dicionário inglês:
 * aqui o ponto é o certo e fica. É o dicionário português, no dia em que for
 * ligado, que escreve vírgula nos dois lugares — nesta prosa e nos rótulos de
 * faixa —, e a prova de `apostas.test.ts` é quem manda fazê-lo junto.
 *
 * As duas respostas em real seguem em real, como as inglesas: elas falam da
 * unidade DO GRUPO, que é R$ 100,00 na planilha, e não da moeda que o visitante
 * escolhe no quadro.
 *
 * ## As seis que não chegam à tela
 *
 * A `pergunta` dos seis termos do método existe para o `name` do JSON-LD — o
 * cartão escreve o nome curto no `<dt>`. Elas estão traduzidas porque são
 * texto, e porque um `FAQPage` em português com perguntas inglesas seria pior
 * do que qualquer das duas coisas inteiras. Se o rich result deve ou não sair
 * traduzido é decisão de produto, e esta tradução não a toma: deixa as duas
 * saídas no mesmo idioma, que é o único estado defensável enquanto ninguém
 * decide.
 */
function conteudoPt(valores: ValoresDaUnidade) {
  return {
    // --- os seis termos do método ---
    lucro: {
      pergunta: "Como o lucro é calculado?",
      resposta: [
        "O lucro de cada aposta vem da própria planilha. Em green, é o valor apostado vezes a odd, menos o valor apostado. Em red, é o valor apostado, negativo. Anulada e pendente valem zero.",
        "O lucro de um período é a soma do lucro de todas as apostas dele.",
      ],
    },
    unidade: {
      pergunta: "Quanto vale uma unidade?",
      resposta: [
        `Uma unidade (1u) vale ${valores.uma}, então o valor em reais é o número de unidades multiplicado por ${valores.fator}: uma aposta de ${valores.aposta.unidades}u é ${valores.aposta.reais}, e um lucro de ${valores.lucro.unidades}u é ${valores.lucro.reais}.`,
        "Os valores aparecem em unidades, do jeito que as tips saem no canal. No quadro “Como você quer ver os valores?”, no Painel e em Apostas, você troca para dinheiro, escolhe a moeda e diz quanto 1 unidade vale para você: com a unidade em 20, uma aposta de 1u aparece como 20 na moeda escolhida, e o lucro dela acompanha.",
      ],
    },
    roi: {
      pergunta: "Como o ROI é calculado?",
      resposta: [
        "O ROI é o lucro dividido pelo valor apostado nas apostas resolvidas. Ele diz quanto cada valor apostado rendeu, e é a medida para comparar períodos, tipsters e grupos.",
        "Anuladas e pendentes ficam de fora desse valor apostado. A anulada devolveu o valor sem chegar a correr, e a pendente ainda não correu, então nenhuma das duas arriscou nada que já tenha acabado. É o mesmo número que o relatório do próprio grupo usa, e por isso os dois batem.",
      ],
    },
    "taxa-de-acerto": {
      pergunta: "Como a taxa de acerto é calculada?",
      resposta: [
        "É o número de greens dividido pelo número de apostas resolvidas, ou seja, greens mais reds. Anuladas e pendentes ficam de fora.",
        "Sozinha, ela não diz se um grupo ganha dinheiro. Acertar 35% em odds perto de 4 rende mais do que acertar 60% em odds perto de 1.5. Quem diz isso é o ROI.",
      ],
    },
    "maior-queda": {
      pergunta: "O que é a maior queda?",
      resposta: [
        "É a maior distância entre um ponto alto da curva de lucro acumulado, fechada dia a dia, e o ponto mais baixo que veio depois dele.",
        "Ela responde quanto a banca devolveu antes de voltar a subir. O lucro e o ROI dizem até onde o grupo chegou; a maior queda diz quanto doeu no caminho.",
      ],
    },
    "void-e-pendente": {
      pergunta: "O que são apostas anuladas e pendentes?",
      resposta: [
        "Anulada é a aposta cancelada pela casa, porque o jogo não aconteceu ou o mercado foi invalidado. O valor apostado volta, o lucro é zero, e ela não conta nem como acerto nem como erro.",
        "Pendente é a aposta que ainda espera o resultado. Apostas de longo prazo, como campeão de liga, ficam pendentes até o evento acontecer e aparecem no fim do feed.",
      ],
    },

    // --- as onze perguntas gerais ---
    "de-onde-vem": {
      pergunta: "De onde vêm os números?",
      resposta: [
        "De uma planilha pública no Google Sheets que qualquer pessoa pode abrir. Toda aposta enviada no canal é registrada lá automaticamente por um bot, com jogo, mercado, casa, odd e valor apostado.",
        "O site lê essa planilha e faz as contas. Nenhum número é digitado à mão aqui.",
      ],
    },
    atualizacao: {
      pergunta: "De quanto em quanto tempo o site atualiza?",
      resposta: [
        "As páginas releem a planilha sozinhas a cada minuto enquanto estão abertas. Um resultado lançado na planilha costuma aparecer no site em um ou dois minutos.",
        "O selo “Atualizado”, no Painel, diz há quanto tempo foi a última leitura.",
      ],
    },
    conferir: {
      pergunta: "Dá para conferir aposta por aposta?",
      resposta: [
        "Dá. Toda página de números tem o link para a planilha original, e o fluxo de apostas tem busca e filtros por dia, tipster, casa, esporte, resultado e faixa de odd.",
      ],
    },
    adm: {
      pergunta: "O que é um tipster?",
      resposta: [
        "É quem envia as tips no canal. Toda aposta registra o tipster que a enviou, e a página de Tipsters mostra o resultado de cada um separado, por casa e por esporte.",
      ],
    },
    travas: {
      pergunta: "O que são as travas?",
      resposta: [
        `O bot lê a trava informada em cada tip e avisa quando a casa aceita menos que a unidade recomendada (base 1u = ${valores.uma}).`,
      ],
    },
    "como-entrar": {
      pergunta: "Como entro no grupo?",
      resposta: [
        "Pelo Telegram: é só abrir o canal @vemproGeogeTips e entrar. Não há cadastro no site.",
      ],
    },
    pago: {
      pergunta: "O grupo é pago?",
      resposta: [
        "Hoje a entrada é o canal gratuito no Telegram. Um canal pago está em preparo e, quando abrir, será anunciado no canal e aqui no site.",
      ],
    },
    banca: {
      pergunta: "Preciso de banca grande para seguir?",
      resposta: [
        "Não há mínimo. O quadro “Como você quer ver os valores?” mostra o histórico inteiro na escala da sua banca.",
        "O que importa é a unidade ser uma parte pequena da banca, para ela aguentar as sequências ruins. A maior queda, no gráfico do Painel, mostra o tamanho que as sequências ruins já tiveram.",
      ],
    },
    garantia: {
      pergunta: "Resultado passado garante lucro futuro?",
      resposta: [
        `Não. O histórico mostra o que aconteceu, meses negativos incluídos, mas não promete o que vai acontecer. ${AVISO_PT.risco}`,
        AVISO_PT.naoPersiga,
      ],
    },
    "casa-de-apostas": {
      pergunta: "A GeogeTips é uma casa de apostas?",
      resposta: [
        `Não. A GeogeTips registra e analisa as tips enviadas no canal. ${AVISO_PT.naoSomos}`,
      ],
    },
    ajuda: {
      pergunta: "E se apostar deixar de ser diversão?",
      resposta: [
        "Procure ajuda. Os Jogadores Anônimos oferecem apoio gratuito e sigiloso a quem tem problema com jogo, e o CVV atende no 188, a qualquer hora. Apostar é proibido para menores de 18 anos.",
      ],
    },
  } as const satisfies Record<IdDoFaq, TextoDaPergunta>;
}

/** O dicionário português desta tela, em preparo. */
export const PERGUNTAS_PT: Molde<typeof PERGUNTAS> = {
  descricao:
    "Como cada número do site é calculado, e o que as pessoas costumam " +
    "perguntar antes de entrar no grupo. Tudo vem da planilha pública, que " +
    "fica aberta para conferência.",

  metodo: {
    titulo: "Como os números são calculados",
    descricao:
      "As mesmas contas que a planilha faz, para os números baterem linha a linha.",
  },

  grupo: {
    titulo: "Sobre o grupo",
  },

  /**
   * Quatro dos seis nomes saem do glossário, que executa como prova: `Profit` →
   * lucro, `Unit` → unidade, `Win rate` → taxa de acerto, `Max drawdown` →
   * maior queda. "ROI" é sigla e já tem desculpa escrita na sonda, e
   * "Void and pending" não casa como termo inteiro — "Anulada e pendente" segue
   * a palavra que a #490 decidiu para `void`.
   *
   * Só o primeiro nome é capitalizado, como no inglês: é o que o `<dt>` mostra,
   * e ele não tem `text-transform` nenhum.
   */
  termos: {
    lucro: "Lucro",
    unidade: "Unidade",
    roi: "ROI",
    "taxa-de-acerto": "Taxa de acerto",
    "maior-queda": "Maior queda",
    "void-e-pendente": "Anulada e pendente",
  },

  /**
   * O rótulo da ajuda é "Jogadores Anônimos" porque o destino passou a segui-lo
   * (#493): a tabela de `lib/perguntas.ts` tem uma linha por idioma, e a
   * portuguesa aponta para `jogadoresanonimos.com.br`. Os dois lados mudaram
   * na mesma entrega, que é a única forma de mudar este par.
   *
   * É o mesmo serviço que o rodapé em português nomeia desde a #474 — lá em
   * negrito, sem link, porque o rodapé não é link.
   */
  acoes: {
    planilha: "Abrir a planilha pública",
    feed: "Ir para o fluxo de apostas",
    adms: "Ver os tipsters",
    telegram: "Abrir o canal no Telegram",
    ajuda: "Jogadores Anônimos",
  },

  conteudo: conteudoPt,
};

/** A tabela por idioma, e o porquê desta forma: ver `GLOSSARIO.md`. */
const PERGUNTAS_POR_IDIOMA = { en: PERGUNTAS, pt: PERGUNTAS_PT } satisfies Record<
  Idioma,
  Molde<typeof PERGUNTAS>
>;

/** O acessador: entrega o dicionário do idioma pedido. */
export function textoDasPerguntas(idioma: Idioma) {
  return PERGUNTAS_POR_IDIOMA[idioma];
}
