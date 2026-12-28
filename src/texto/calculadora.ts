import type { Idioma } from "@/lib/caminhos";
import type { Molde } from "./molde";
import type { FracaoDeKelly } from "@/lib/calculadora";
import { EXEMPLO_DE_MILHAR, escreverUnidade } from "@/lib/format";
import { AVISO, AVISO_PT } from "./conformidade";
import type { Trecho } from "./forma";

/**
 * O centésimo, que é a subunidade das trinta moedas que o seletor oferece.
 *
 * Número num dicionário de texto, e é exceção consciente: ele não é dado, é a
 * CONDIÇÃO de um rótulo — "Cent" só é o nome do menor degrau quando o menor
 * degrau é um centésimo. Pôr a condição em `src/lib` obrigaria o lib a saber
 * que existe um rótulo chamado "Cent", e a seta deste arquivo é sempre
 * `src/texto` -> `src/lib`, nunca o contrário (ver o docblock do alto).
 */
const CENTESIMO = 0.01;

/**
 * O texto da calculadora de valor esperado (#71).
 *
 * A maior tela do site e a última da #127: cento e dez entradas — chaves que
 * carregam texto, sem contar os grupos —, doze frases com trecho destacado no
 * meio e quatro modos que compartilham dois blocos de campos.
 *
 * Eram **cem** antes dos sete rótulos da #151, e não noventa e oito: o número
 * antigo saiu de um contador de expressão regular que perdia duas chaves. Estas
 * foram contadas percorrendo o objeto montado — string, função e lista contam
 * uma; objeto é grupo —, que é o jeito que confirma `selos.ts` em doze.
 *
 * ## Rótulo que também é valor, outra vez
 *
 * O modo vai para o endereço — `/en/calculator?modo=hold` — e volta por
 * `escolher()`. Os quatro `id` são valor e os quatro rótulos são texto, como as
 * janelas do Painel. Aqui a separação já existia no código (`MODOS` tinha `id`
 * e `rotulo` lado a lado); o que mudou é que só o rótulo saiu, e o mapa é
 * indexado pelo próprio tipo `Modo`, então modo sem rótulo não compila.
 *
 * ## Os sete rótulos de `lib/calculadora.ts`, e a forma dos catorze (#151)
 *
 * `FRACOES_DE_KELLY` e `PASSOS_DA_SUREBET` carregavam um `rotulo` cada — "1/8",
 * "1/4", "1/2", "Full", "Cent", "R$ 1", "R$ 5". Vieram para cá, e com
 * eles a forma que os outros treze arquivos de `src/lib` seguem:
 *
 * **O valor fica em `src/lib` e o rótulo em `src/texto`, num mapa indexado pelo
 * tipo do valor que o `lib` exporta; frase que o `lib` montava vira estrutura
 * devolvida por ele e montada aqui; e a seta é sempre `src/texto` → `src/lib`,
 * nunca o contrário.**
 *
 * Os quatro números e os três passos continuam no `lib`, porque são lógica: o
 * padrão sai deles, o `localStorage` é conferido contra eles
 * (`ehFracaoDeKelly`) e a conta usa o passo. Deles sai a união que indexa
 * `stake.fracoes` e `surebet.passos` — valor sem rótulo não compila.
 *
 * A terceira cláusula é a que mais importa. `src/lib/padroes.test.ts` proíbe
 * quatro arquivos de importar `@/texto`; esta forma **nunca** faz essa
 * importação, então vale igual dentro e fora da cerca, e a cerca não precisa de
 * exceção. Quem já importava no sentido certo é `apostas.ts`, que traz
 * `BetResult` de `@/lib/types` para indexar os rótulos do filtro.
 *
 * ## Duas repetições de propósito
 *
 * **"Where you'll bet" é um bloco só, usado por três modos.** A descrição é
 * compartilhada entre "Fair odds" e "Hold" porque ali é literalmente o mesmo
 * bloco com o mesmo campo; "Multiples" tem a sua, porque fala da odd total.
 *
 * **"Reference bookmaker" é o mesmo título com descrições diferentes.** Em
 * "Fair odds" ele pede as odds de todos os resultados; em "Hold", uma odd e a
 * margem. Mesmo título, trabalhos diferentes — por isso o título está uma vez
 * e cada modo traz a sua descrição.
 */

const CALCULADORA = {
  /**
   * Os dois parágrafos da página, em volta do componente.
   *
   * O conselho que fecha o `aviso` vem de `conformidade.ts`: é o mesmo do
   * rodapé e do FAQ, e aqui chegava **cortado** antes da #297 — "afford to
   * lose" sem "and never to recover losses", que é metade do conselho.
   */
  pagina: {
    intro:
      "Find out whether an odd pays more than the true probability justifies, and " +
      "how much to stake on it. The bookmaker's margin is stripped out, what's left " +
      "is the fair odds, and the Kelly criterion gives the stake in units.",
    aviso:
      "The calculator does maths, not predictions. Positive expected value means the " +
      "odd pays more than the probability the reference bookmaker estimates, not " +
      `that the bet will land green. ${AVISO.naoPersiga}`,
  },

  /**
   * Os rótulos dos quatro modos: mapa de **valor para rótulo**.
   *
   * A chave é o que vai ao endereço e volta dele. Ver o topo do arquivo.
   */
  modos: {
    justa: "Fair odds",
    hold: "Hold",
    surebet: "Surebet",
    multipla: "Multiples",
  },
  ariaDosModos: "Calculator mode",

  dados: { titulo: "Bet details", limpar: "Clear" },

  resultado: {
    titulo: "Result",
    espera: "Fill in the odds to see the result.",
  },

  campo: {
    exemplo: (valor: string) => `e.g. ${valor}`,

    /**
     * O aviso de campo mal preenchido, um por tipo de campo.
     *
     * A chave é o `TipoDeCampo` de `lib/digitacao.ts`: tipo novo sem aviso não
     * compila.
     *
     * O exemplo de milhar do `reais` é derivado, pela mesma razão de
     * `controles.recusado` — e este era o pior dos dois, porque era o
     * silencioso: `calculadora.test.ts` confere as quatro chaves e o texto de
     * `erro.odd`, e `erro.reais` não tinha asserção de texto em lugar nenhum,
     * nem em `e2e/`. Datilografado, ele mandaria digitar um valor que o campo
     * leria mil vezes menor, com a bateria inteira verde (#224).
     *
     * O "in reais" saiu na #228, e **nenhuma** palavra de moeda entrou no
     * lugar. Nome de moeda não flexiona de graça — o `Intl` dá "US Dollar", e
     * "Use an amount in US Dollar" é inglês torto —, e o campo já diz qual é a
     * moeda pelo símbolo que a tela desenha ao lado dele. O aviso só precisa
     * dizer que forma de número serve, e é o que ele faz.
     *
     * A varredura que acha as palavras de moeda na camada de texto é
     * `grep -n 'R\$\|reais' src/texto/*.ts`, e `forma.test.ts` a tem como
     * trava. Contagem datilografada envelhece: esta nota já dizia "nos cinco
     * lugares" quando eram dez.
     */
    erro: {
      odd: "Use a number greater than 1, like 1.85.",
      porcentagem: "Use a percentage between 0 and 100, like 4 or 4.5.",
      reais: `Use an amount like 100 or ${escreverUnidade(EXEMPLO_DE_MILHAR)}.`,
      unidades: "Use a number of units greater than zero.",
    },

    /** Quando ainda não há odd para comparar. Travessão, como o resto do site. */
    semOdd: "—",
  },

  mercado: {
    quantos: (n: number) => `${n} results`,
    aria: "Market results",
    analisada: "Analysed odd",
    /** Com dois resultados só há uma contrária, e ela não leva número. */
    contraria: "Opposing odd",
    contrariaNumerada: (i: number) => `Opposing odd ${i}`,
    encontrada: "Odd you found",
    oddJusta: "Fair odds",
  },

  ajuda: { titulo: "How to use", exemplo: "Fill in the example" },

  veredito: {
    comValor: "Value bet",
    semValor: "No value",

    /** Dois valores destacados, os dois com o mesmo desenho. */
    frase: (d: { aposta: string; retorno: string; oddJusta: string }): Trecho[] => [
      `Expected value. For every ${d.aposta} staked at this odd, the average return is `,
      { forte: d.retorno },
      ". There's value in any odd above ",
      { forte: d.oddJusta },
      ".",
    ],
  },

  stake: {
    titulo: "Recommended stake",

    /**
     * O rótulo de cada fração do Kelly: mapa de **valor para rótulo**, indexado
     * pela união que `lib/calculadora.ts` exporta. Fração sem rótulo não
     * compila.
     *
     * Duas formas cada, porque a fração aparece em dois lugares: `sozinho` no
     * botão e `naFrase` dentro de "Kelly …". Só "Full" difere entre as duas,
     * e é por isso que elas existem. O rebaixamento era um `.toLowerCase()` no
     * ponto de chamada, isto é, código decidindo ortografia por todos os
     * idiomas de uma vez; o alemão não rebaixa substantivo, e escreveria as
     * duas iguais.
     *
     * Sem ordem, como em `selos.ts`: a ordem dos botões é a da lista do `lib`,
     * que é quem a tela percorre.
     */
    fracoes: {
      0.125: { sozinho: "1/8", naFrase: "1/8" },
      0.25: { sozinho: "1/4", naFrase: "1/4" },
      0.5: { sozinho: "1/2", naFrase: "1/2" },
      1: { sozinho: "Full", naFrase: "full" },
    } as const satisfies Record<FracaoDeKelly, { sozinho: string; naFrase: string }>,

    /**
     * "1/4 Kelly", "full Kelly". A fração entra na forma `naFrase`.
     *
     * A fração vem **antes** em inglês: "Kelly full" não é inglês, e o rodapé
     * do mesmo cartão, em `ajudaDaBanca`, já escreve "full Kelly".
     */
    kelly: (fracao: string) => `${fracao} Kelly`,

    semBanca: "Enter your bankroll in units to see the stake.",

    linha: (d: { daBanca: string; emReais: string; unidade: string }): Trecho[] => [
      `${d.daBanca} of bankroll · `,
      { forte: d.emReais },
      ` at 1u = ${d.unidade}`,
    ],

    alta: (limite: string) =>
      `More than ${limite} of bankroll on a single bet. Expected value that big is ` +
      "usually a mistyped odd or a market the bookmaker is about to correct: check " +
      "it first.",

    zero: "With no positive expected value, Kelly says not to bet.",

    fracao: "Kelly fraction",
    banca: "Bankroll",
    /** O "u" dentro do campo da banca, que o leitor de tela não anuncia. */
    sufixoDaBanca: "u",
    ajudaDaBanca:
      "Bankroll in units. With 100u, 1u is 1% of the bankroll. Quarter Kelly is the " +
      "most common: the probability is an estimate, and full Kelly makes the " +
      "bankroll swing too much.",
  },

  /** A odd justa sozinha, enquanto falta a odd onde se vai apostar. */
  faltaAOdd: {
    titulo: "Fair odds",
    frase: (d: { campo: string; oddJusta: string }): Trecho[] => [
      `Missing ${d.campo}. Any odd above `,
      { forte: d.oddJusta },
      " has value.",
    ],
    aEncontrada: "the odd you found",
    aDaMultipla: "the odd for the multiple",
  },

  /** A linha que só aparece no celular, entre os campos e o resultado. */
  resumo: {
    ver: "See result",
    comValor: (d: { valor: string; unidades: string }) =>
      d.unidades ? `${d.valor} value · ${d.unidades}` : `${d.valor} value`,
    semValor: (valor: string) => `No value: ${valor}`,
  },

  detalhes: {
    oddJusta: "Fair odds",
    probabilidade: "Probability",
    margem: "Bookmaker margin",
    payout: "Payout",
  },

  /** O bloco da odd onde se vai apostar. Três modos, dois textos. */
  onde: {
    titulo: "Where you'll bet",
    descricao:
      "The odd another bookmaker pays for the same result. It has value when it beats " +
      "the fair odds.",
    descricaoDaMultipla:
      "The total odd the bookmaker pays for the multiple. It has value when it beats " +
      "the fair odds, which are the selections' fair odds multiplied.",
  },

  /** O bloco da casa que serve de referência. Mesmo título, dois trabalhos. */
  referencia: {
    titulo: "Reference bookmaker",
    descricaoDaJusta:
      "The odds for every result in the market at a low-margin bookmaker. The first " +
      "is the result you want to bet on.",
    descricaoDoHold:
      "For when you only have one side's odd: the odd for the result and the margin " +
      "that bookmaker usually charges in the market.",
  },

  justa: {
    /** O "every" vai destacado, e é o ponto da frase. */
    ajuda1: (): Trecho[] => [
      "Take the odds for ",
      { forte: "every" },
      " result in a market at a low-margin bookmaker, which serves as the reference. " +
        "The calculator strips out its margin and arrives at the true probability of " +
        "each result.",
    ],
    ajuda2:
      "Then compare it with the odd you found at another bookmaker. If it pays more " +
      "than the fair odds, the bet has value.",
    ajuda3:
      "Example with 1X2: reference bookmaker at 2.00 / 3.40 / 3.60 and 2.50 found " +
      "for the home side.",
  },

  hold: {
    base: "Reference odd",
    margem: "Hold (bookmaker margin)",
    /** O "%" dentro do campo, que o leitor de tela não anuncia. */
    sufixo: "%",
    /** As aspas são curvas de propósito: é o nome de um modo citado na frase. */
    ajuda1:
      "The fair odds are the reference odd plus the bookmaker's margin. The margin " +
      "the “Fair odds” mode shows can be typed in here: with the same odd, the two " +
      "calculations reach the same fair odds.",
    ajuda2: "Example: reference odd 1.90 with a 4% hold and 2.10 found.",
  },

  surebet: {
    odds: {
      titulo: "Market odds",
      descricao: "One odd per result, each from the bookmaker that pays most for it.",
    },
    odd: (i: number) => `Odd for result ${i}`,

    investir: {
      titulo: "How much to invest",
      /**
       * O fim da frase é o menor degrau da moeda, e não a palavra "cent"
       * datilografada (#241): em iene não há centavo, e o conselho ficava sem
       * referente. Em qualquer das trinta moedas do seletor sai exatamente a
       * frase de antes.
       */
      descricao: (menorDegrau: string) =>
        "The total you want to split across the results. A bet in a round amount " +
        `draws less attention from the bookmaker than one broken down to ${menorDegrau}.`,
    },

    /**
     * O rótulo do campo leva o **código** da moeda, e não o símbolo.
     *
     * Pelo mesmo motivo que `controles.rotuloDoCampo`: "$" é dólar americano,
     * canadense, australiano e peso mexicano ao mesmo tempo, e este rótulo
     * existe justamente para dizer em que moeda o número está. Código não é
     * ambíguo e cabe em três caracteres.
     */
    investimento: (codigo: string) => `Total investment (${codigo})`,
    arredondar: "Round bets",

    /**
     * O rótulo de cada arredondamento: mapa de **valor para rótulo**, indexado
     * pela união de `lib/calculadora.ts`. Passo sem rótulo não compila.
     *
     * Continua sendo rótulo, e não dinheiro formatado: `formatarReais(1, idioma)`
     * devolve a quantia com as duas casas — "R$1.00" —, que é outra coisa na
     * tela, e "Cent" nenhum formatador de moeda produz. Os três botões não são
     * três quantias; são o nome de um arredondamento. Vale o mesmo para o "u"
     * de `stake.sufixoDaBanca`.
     *
     * O que mudou na #228 é de onde vem o sinal. Era "R$ " datilografado, com
     * espaço próprio, e isso afirmava real a quem escolheu euro — e o espaço
     * estava errado para parte da lista: o `Intl` cola o símbolo em real e em
     * euro (`R$1`, `€1`) e o separa quando ele é o próprio código
     * (`CHF 1`, `SEK 1`). Quem decide agora é `prefixoDeMoeda`, o mesmo que o
     * eixo do gráfico passou a usar na #239 — então em real o rótulo é "R$1",
     * sem o espaço de antes, igual ao que os cartões escrevem.
     *
     * **"Cent" fica**, e é consequência de uma decisão da lista: as trinta
     * moedas que o seletor oferece têm todas subunidade de 1/100, então o
     * passo menor é um centésimo em todas elas. O dia em que a lista ganhar
     * iene ou won, este rótulo precisa de outra forma — e é parte da #241, que
     * é o que mantém essas moedas fora por enquanto.
     */
    passos:
      (prefixo: string) =>
      (passo: number): string =>
        passo === CENTESIMO ? "Cent" : `${prefixo}${passo}`,

    /**
     * Como a frase chama o menor degrau desta moeda.
     *
     * "the cent" nas trinta do seletor, que têm todas subunidade de 1/100; o
     * próprio valor com o sinal da moeda nas outras. Não é tradução da palavra
     * "cent": é o NOME do menor degrau, e em iene esse degrau é o próprio
     * iene — "broken down to ¥1" é o que a frase quer dizer ali.
     */
    menorDegrau: (prefixo: string, piso: number): string =>
      piso === CENTESIMO ? "the cent" : `${prefixo}${piso}`,

    selo: {
      existe: "Surebet",
      semLucro: "Surebet with no profit",
      naoHa: "No surebet",
    },

    /**
     * As odds fecham abaixo de 100%, mas o arredondamento come o lucro.
     *
     * Dois pedaços entram e saem com o arredondamento, no meio da frase: por
     * isso ela é uma lista, e não duas frases com um `se` em volta.
     */
    semLucro: (d: {
      soma: string;
      investimento: string;
      arredondado: boolean;
      /** O menor degrau da moeda, por `menorDegrau` — "the cent" em real. */
      menorDegrau: string;
    }): Trecho[] => [
      "The odds add up to ",
      { forte: d.soma },
      ` of probability, so the surebet exists. But with ${d.investimento}`,
      d.arredondado ? " and the bets rounded" : "",
      ", rounding eats the whole profit. Increase the investment",
      // A saída que a frase oferece é descer ao menor degrau, e o nome dele
      // muda com a moeda (#241). Com "the cent" cravado, em iene a frase
      // mandava fazer uma coisa que não existe.
      d.arredondado ? ` or round to ${d.menorDegrau}` : "",
      ".",
    ],

    /**
     * Dois números destacados e desenhados diferente: a soma sai neutra, o
     * dinheiro que se perderia sai em vermelho. É o caso do papel `perda`.
     */
    naoHa: (d: { soma: string; perda: string }): Trecho[] => [
      "The odds add up to ",
      { forte: d.soma },
      " of probability. For a surebet to exist, the sum has to come in below 100%. " +
        "Splitting the investment across the results, you'd lose ",
      { forte: d.perda, papel: "perda" },
      " whatever the result.",
    ],

    lucro: (d: {
      lucro: string;
      maximo: string;
      temMaximo: boolean;
      investido: string;
      temInvestido: boolean;
    }): Trecho[] => [
      "Guaranteed profit of ",
      { forte: d.lucro },
      ", whatever the result",
      ...(d.temMaximo
        ? ([", and up to ", { forte: d.maximo }, ", depending on the result"] as Trecho[])
        : []),
      ".",
      ...(d.temInvestido
        ? ([
            " With the rounding, the total staked is ",
            { forte: d.investido },
            ".",
          ] as Trecho[])
        : []),
    ],

    tabela: {
      legenda: "How much to stake on each result",
      resultado: "Result",
      odd: "Odd",
      apostar: "Stake",
      retorno: "Return",
    },

    resumo: {
      comLucro: (d: { roi: string; lucro: string }) =>
        `Surebet of ${d.roi}: ${d.lucro} guaranteed`,
      semLucro: "Surebet with no profit at this rounding",
      naoHa: "No surebet",
    },

    ajuda1:
      "A surebet is when different bookmakers pay the results of the same market so " +
      "well that you can back them all and profit whatever the result. Each odd " +
      "comes from the bookmaker that pays most for that result.",
    ajuda2:
      "The calculator splits the investment so the return is the same on any " +
      "result. Rounded, the return varies a little from one result to another; the " +
      "guaranteed profit is the smallest of them.",
    /** O exemplo leva o sinal da moeda escolhida, pelo mesmo caminho dos passos. */
    ajuda3: (prefixo: string) =>
      `Example: ${prefixo}100 on over/under, 2.08 at one bookmaker and 2.02 at the other.`,
  },

  multipla: {
    selecoes: {
      titulo: "Selections",
      descricao:
        "For each selection, the odds for every result in the market at the " +
        "reference bookmaker. The first is the result that goes into the multiple.",
    },

    /** O número da seleção. Sai duas vezes: na legenda falada e no rótulo visto. */
    selecao: (i: number) => `Selection ${i}`,
    resultadosDaSelecao: (i: number) => `Market results for selection ${i}`,
    remover: (i: number) => `Remove selection ${i}`,

    /** A odd justa da seleção, no canto do campo. */
    oddJustaDaSelecao: (odd: string): Trecho[] => ["Fair odds ", { forte: odd }],

    adicionar: "Add selection",
    odd: "Odd for the multiple",

    /** A mesma odd justa na lista do resultado, agora em minúscula. */
    oddJustaNaLista: (odd: string) => `fair odds ${odd}`,

    /** As aspas são curvas de propósito, como no Hold. */
    ajuda1:
      "The calculator works out the fair odds of each selection, as in the " +
      "“Fair odds” mode, and multiplies them. Then it compares that with the odd " +
      "the bookmaker pays for the multiple.",
    ajuda2:
      "This works for selections from different matches: in the same match (bet " +
      "builder) the results pull on each other, and multiplying stops being the " +
      "right calculation.",
    ajuda3:
      "Example: an over/under at 1.90 / 1.90 and a 1X2 at 2.00 / 3.40 / 3.60, paid " +
      "at 4.60.",
  },
} as const;

/**
 * A calculadora em português, a quinta área da #449 (#484).
 *
 * ## A fração do Kelly troca de lado
 *
 * O `GLOSSARIO.md` registra, para este arquivo, que "a fração vem **antes**:
 * `1/4 Kelly`, `full Kelly`" — e o docblock de `kelly` diz o porquê: "Kelly
 * full" não é inglês.
 *
 * Em português é ao contrário. "1/4 Kelly" lê-se como se "1/4" fosse adjetivo de
 * "Kelly", que em português não funciona; o que se diz é **"Kelly 1/4"** e
 * **"Kelly cheio"**, com o nome do critério primeiro e a fração a qualificá-lo.
 * Não é desobedecer à decisão da tabela — é aplicar o mesmo raciocínio dela
 * ("escreva o que a língua diz") à outra língua.
 *
 * As duas formas de cada fração continuam duas, e `1` continua a ser a única que
 * difere entre elas: "Cheio" no botão, "cheio" dentro de "Kelly cheio". O
 * rebaixamento continua a ser dado e não `.toLowerCase()`, pelo motivo que o
 * docblock de `fracoes` já escreve.
 *
 * ## O exemplo de milhar continua derivado
 *
 * `campo.erro.reais` chama `escreverUnidade(EXEMPLO_DE_MILHAR)` nos dois
 * idiomas, e é **exceção consciente** à decisão da #468 de o número seguir o
 * idioma da tela: este exemplo diz o que **digitar**, e quem decide o que o
 * campo aceita é `LOCALE_DE_ENTRADA`, não a língua em que a página está. O
 * glossário registra isso na linha 201.
 *
 * Datilografar o número aqui era o defeito silencioso da #224 — mandava digitar
 * um valor que o campo leria mil vezes menor, com a bateria inteira verde.
 *
 * ## "Centavo" é o nome do degrau, não a tradução da palavra
 *
 * Como em inglês (#241). As trinta moedas do seletor têm todas subunidade de
 * 1/100, e por isso o menor degrau tem nome; o dia em que a lista ganhar iene,
 * este rótulo precisa de outra forma nos dois idiomas ao mesmo tempo.
 *
 * ## As aspas curvas citam o nome português do modo
 *
 * O Hold e a Múltipla citam o modo "Odd justa" dentro da frase. Citar "Fair
 * odds" em português mandaria procurar um botão que não existe na tela
 * traduzida.
 *
 * ## O que fica em inglês, e por quê
 *
 * `Surebet`, `Hold` e `Payout` são o vocabulário que quem aposta no Brasil usa
 * em inglês — a mesma política de `green`, `red` e `tip`. "Aposta segura" não é
 * o que ninguém procura, e "retorno total" já colide com `retorno`, que é o
 * `return` da tabela. `over/under` e `1X2` são nomes de mercado, não frases.
 */
export const CALCULADORA_PT: Molde<typeof CALCULADORA> = {
  pagina: {
    intro:
      "Descubra se uma odd paga mais do que a probabilidade real justifica, e " +
      "quanto apostar nela. A margem da casa sai da conta, o que sobra é a odd " +
      "justa, e o critério de Kelly dá o valor a apostar em unidades.",
    aviso:
      "A calculadora faz conta, não previsão. Valor esperado positivo quer dizer " +
      "que a odd paga mais do que a probabilidade estimada pela casa de " +
      `referência, não que a aposta vai dar green. ${AVISO_PT.naoPersiga}`,
  },

  modos: {
    justa: "Odd justa",
    hold: "Hold",
    surebet: "Surebet",
    multipla: "Múltiplas",
  },
  ariaDosModos: "Modo da calculadora",

  dados: { titulo: "Dados da aposta", limpar: "Limpar" },

  resultado: {
    titulo: "Resultado",
    espera: "Preencha as odds para ver o resultado.",
  },

  campo: {
    exemplo: (valor: string) => `ex.: ${valor}`,

    erro: {
      odd: "Use um número maior que 1, como 1.85.",
      porcentagem: "Use uma porcentagem entre 0 e 100, como 4 ou 4.5.",
      reais: `Use um valor como 100 ou ${escreverUnidade(EXEMPLO_DE_MILHAR)}.`,
      unidades: "Use um número de unidades maior que zero.",
    },

    semOdd: "—",
  },

  mercado: {
    quantos: (n: number) => `${n} resultados`,
    aria: "Resultados do mercado",
    analisada: "Odd analisada",
    contraria: "Odd contrária",
    contrariaNumerada: (i: number) => `Odd contrária ${i}`,
    encontrada: "Odd que você achou",
    oddJusta: "Odd justa",
  },

  ajuda: { titulo: "Como usar", exemplo: "Preencher o exemplo" },

  veredito: {
    comValor: "Aposta de valor",
    semValor: "Sem valor",

    frase: (d: { aposta: string; retorno: string; oddJusta: string }): Trecho[] => [
      `Valor esperado. A cada ${d.aposta} apostados nesta odd, o retorno médio é `,
      { forte: d.retorno },
      ". Há valor em qualquer odd acima de ",
      { forte: d.oddJusta },
      ".",
    ],
  },

  stake: {
    titulo: "Aposta recomendada",

    fracoes: {
      0.125: { sozinho: "1/8", naFrase: "1/8" },
      0.25: { sozinho: "1/4", naFrase: "1/4" },
      0.5: { sozinho: "1/2", naFrase: "1/2" },
      1: { sozinho: "Cheio", naFrase: "cheio" },
    },

    kelly: (fracao: string) => `Kelly ${fracao}`,

    semBanca: "Informe sua banca em unidades para ver quanto apostar.",

    linha: (d: { daBanca: string; emReais: string; unidade: string }): Trecho[] => [
      `${d.daBanca} da banca · `,
      { forte: d.emReais },
      ` com 1u = ${d.unidade}`,
    ],

    alta: (limite: string) =>
      `Mais de ${limite} da banca numa aposta só. Valor esperado desse tamanho ` +
      "costuma ser odd digitada errada ou mercado que a casa está prestes a " +
      "corrigir: confira antes.",

    zero: "Sem valor esperado positivo, o Kelly diz para não apostar.",

    fracao: "Fração do Kelly",
    banca: "Banca",
    sufixoDaBanca: "u",
    ajudaDaBanca:
      "Banca em unidades. Com 100u, 1u é 1% da banca. Kelly 1/4 é o mais comum: a " +
      "probabilidade é uma estimativa, e Kelly cheio faz a banca oscilar demais.",
  },

  faltaAOdd: {
    titulo: "Odd justa",
    frase: (d: { campo: string; oddJusta: string }): Trecho[] => [
      `Falta ${d.campo}. Qualquer odd acima de `,
      { forte: d.oddJusta },
      " tem valor.",
    ],
    aEncontrada: "a odd que você achou",
    aDaMultipla: "a odd da múltipla",
  },

  resumo: {
    ver: "Ver resultado",
    comValor: (d: { valor: string; unidades: string }) =>
      d.unidades ? `${d.valor} de valor · ${d.unidades}` : `${d.valor} de valor`,
    semValor: (valor: string) => `Sem valor: ${valor}`,
  },

  detalhes: {
    oddJusta: "Odd justa",
    probabilidade: "Probabilidade",
    margem: "Margem da casa",
    payout: "Payout",
  },

  onde: {
    titulo: "Onde você vai apostar",
    descricao:
      "A odd que outra casa paga pelo mesmo resultado. Tem valor quando supera a " +
      "odd justa.",
    descricaoDaMultipla:
      "A odd total que a casa paga pela múltipla. Tem valor quando supera a odd " +
      "justa, que é a multiplicação das odds justas das seleções.",
  },

  referencia: {
    titulo: "Casa de referência",
    descricaoDaJusta:
      "As odds de todos os resultados do mercado numa casa de margem baixa. A " +
      "primeira é o resultado em que você quer apostar.",
    descricaoDoHold:
      "Para quando você só tem a odd de um lado: a odd do resultado e a margem que " +
      "aquela casa costuma cobrar no mercado.",
  },

  justa: {
    ajuda1: (): Trecho[] => [
      "Pegue as odds de ",
      { forte: "todos" },
      " os resultados de um mercado numa casa de margem baixa, que serve de " +
        "referência. A calculadora tira a margem dela e chega à probabilidade real " +
        "de cada resultado.",
    ],
    ajuda2:
      "Depois compare com a odd que você achou em outra casa. Se ela paga mais do " +
      "que a odd justa, a aposta tem valor.",
    ajuda3:
      "Exemplo com 1X2: casa de referência a 2.00 / 3.40 / 3.60 e 2.50 achados no " +
      "mandante.",
  },

  hold: {
    base: "Odd de referência",
    margem: "Hold (margem da casa)",
    sufixo: "%",
    ajuda1:
      "A odd justa é a odd de referência mais a margem da casa. A margem que o modo " +
      "“Odd justa” mostra pode ser digitada aqui: com a mesma odd, as duas contas " +
      "chegam à mesma odd justa.",
    ajuda2: "Exemplo: odd de referência 1.90 com hold de 4% e 2.10 achados.",
  },

  surebet: {
    odds: {
      titulo: "Odds do mercado",
      descricao: "Uma odd por resultado, cada uma da casa que mais paga por ele.",
    },
    odd: (i: number) => `Odd do resultado ${i}`,

    investir: {
      titulo: "Quanto investir",
      descricao: (menorDegrau: string) =>
        "O total que você quer dividir entre os resultados. Aposta em valor " +
        `redondo chama menos atenção da casa do que uma quebrada até ${menorDegrau}.`,
    },

    investimento: (codigo: string) => `Investimento total (${codigo})`,
    arredondar: "Arredondar apostas",

    passos:
      (prefixo: string) =>
      (passo: number): string =>
        passo === CENTESIMO ? "Centavo" : `${prefixo}${passo}`,

    menorDegrau: (prefixo: string, piso: number): string =>
      piso === CENTESIMO ? "o centavo" : `${prefixo}${piso}`,

    selo: {
      existe: "Surebet",
      semLucro: "Surebet sem lucro",
      naoHa: "Sem surebet",
    },

    semLucro: (d: {
      soma: string;
      investimento: string;
      arredondado: boolean;
      menorDegrau: string;
    }): Trecho[] => [
      "As odds somam ",
      { forte: d.soma },
      ` de probabilidade, então a surebet existe. Mas com ${d.investimento}`,
      d.arredondado ? " e as apostas arredondadas" : "",
      ", o arredondamento come o lucro todo. Aumente o investimento",
      d.arredondado ? ` ou arredonde até ${d.menorDegrau}` : "",
      ".",
    ],

    naoHa: (d: { soma: string; perda: string }): Trecho[] => [
      "As odds somam ",
      { forte: d.soma },
      " de probabilidade. Para haver surebet, a soma tem de fechar abaixo de 100%. " +
        "Dividindo o investimento entre os resultados, você perderia ",
      { forte: d.perda, papel: "perda" },
      " dê no que der.",
    ],

    lucro: (d: {
      lucro: string;
      maximo: string;
      temMaximo: boolean;
      investido: string;
      temInvestido: boolean;
    }): Trecho[] => [
      "Lucro garantido de ",
      { forte: d.lucro },
      ", dê no que der",
      ...(d.temMaximo
        ? ([", e até ", { forte: d.maximo }, ", dependendo do resultado"] as Trecho[])
        : []),
      ".",
      ...(d.temInvestido
        ? ([
            " Com o arredondamento, o total apostado é ",
            { forte: d.investido },
            ".",
          ] as Trecho[])
        : []),
    ],

    tabela: {
      legenda: "Quanto apostar em cada resultado",
      resultado: "Resultado",
      odd: "Odd",
      apostar: "Apostar",
      retorno: "Retorno",
    },

    resumo: {
      comLucro: (d: { roi: string; lucro: string }) =>
        `Surebet de ${d.roi}: ${d.lucro} garantidos`,
      semLucro: "Surebet sem lucro neste arredondamento",
      naoHa: "Sem surebet",
    },

    ajuda1:
      "Surebet é quando casas diferentes pagam os resultados do mesmo mercado tão " +
      "bem que dá para apostar em todos e lucrar dê no que der. Cada odd vem da " +
      "casa que mais paga por aquele resultado.",
    ajuda2:
      "A calculadora divide o investimento para o retorno ser o mesmo em qualquer " +
      "resultado. Arredondado, o retorno varia um pouco de um resultado para " +
      "outro; o lucro garantido é o menor deles.",
    ajuda3: (prefixo: string) =>
      `Exemplo: ${prefixo}100 em over/under, 2.08 numa casa e 2.02 na outra.`,
  },

  multipla: {
    selecoes: {
      titulo: "Seleções",
      descricao:
        "Para cada seleção, as odds de todos os resultados do mercado na casa de " +
        "referência. A primeira é o resultado que entra na múltipla.",
    },

    selecao: (i: number) => `Seleção ${i}`,
    resultadosDaSelecao: (i: number) => `Resultados do mercado da seleção ${i}`,
    remover: (i: number) => `Remover a seleção ${i}`,

    oddJustaDaSelecao: (odd: string): Trecho[] => ["Odd justa ", { forte: odd }],

    adicionar: "Adicionar seleção",
    odd: "Odd da múltipla",

    oddJustaNaLista: (odd: string) => `odd justa ${odd}`,

    ajuda1:
      "A calculadora acha a odd justa de cada seleção, como no modo “Odd justa”, e " +
      "multiplica as odds. Depois compara isso com a odd que a casa paga pela " +
      "múltipla.",
    ajuda2:
      "Isso vale para seleções de partidas diferentes: na mesma partida (bet " +
      "builder) os resultados puxam uns pelos outros, e multiplicar deixa de ser a " +
      "conta certa.",
    ajuda3:
      "Exemplo: um over/under a 1.90 / 1.90 e um 1X2 a 2.00 / 3.40 / 3.60, pagos a " +
      "4.60.",
  },
};

/** A tabela por idioma, e o porquê desta forma: ver `GLOSSARIO.md`. */
const CALCULADORA_POR_IDIOMA = { en: CALCULADORA, pt: CALCULADORA_PT } satisfies Record<
  Idioma,
  Molde<typeof CALCULADORA>
>;

/** O acessador: entrega o dicionário do idioma pedido. */
export function textoDaCalculadora(idioma: Idioma) {
  return CALCULADORA_POR_IDIOMA[idioma];
}
