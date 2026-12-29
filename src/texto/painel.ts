import type { Idioma } from "@/lib/caminhos";
import type { Molde } from "./molde";
import {
  type DegrauAbreviado,
  degrauDoEixo,
  ehZero,
  formatarDecimal,
  type TempoDecorrido,
} from "@/lib/format";
import { contagem, type Periodo, type Trecho } from "./forma";
/**
 * O idioma que os números deste arquivo seguem.
 *
 * Cada dicionário escreve um idioma só, então o idioma dos números dele é
 * constante — não vem de fora, como vem nas telas. O do português ainda não
 * existe: `IDIOMAS` tem só `"en"`, e o dicionário português não está ligado no
 * mapa por idioma. Enquanto for assim, ele aponta ao mesmo `"en"`, e é o
 * `Record<Idioma, …>` do mapa que obriga a voltar a este arquivo no dia em que
 * `"pt"` entrar na lista.
 *
 * Obriga a voltar, e só isso: medido na #650, plantar `"pt"` em `IDIOMAS` dá 103
 * erros de tipo e **nenhum** nomeia esta constante. Ligar o dicionário no mapa
 * compila com ela a apontar ao inglês, e aí o texto vira e os números ficam para
 * trás, calados. Quem nomeia esta linha é a cerca de `apostas.test.ts`, que varre
 * os dicionários e lista os seis.
 */
const NUMEROS_EN = "en" satisfies Idioma;
const NUMEROS_PT = NUMEROS_EN;

/**
 * O texto da tela do Painel.
 *
 * Noventa e três entradas, tiradas do texto de três arquivos:
 * `src/app/[locale]/dashboard/page.tsx`, `components/BlocoDeRisco.tsx` e
 * `components/CalendarioDeLucro.tsx`. Uma delas é lista de sete pares — os dias
 * da semana. Nove são montadas por ternário porque mudam quando há intervalo de
 * datas na tela.
 *
 * Os dois blocos entraram aqui, e não em arquivo próprio, porque aparecem **só
 * nesta tela**: a regra que este diretório segue é um arquivo por tela, e
 * `controles.ts` e `telegram.ts` são arquivo próprio justamente por serem o
 * contrário — texto que aparece em várias.
 *
 * ## Quando a entrada recebe número e quando recebe texto já formatado
 *
 * Recebe **número** a frase que tem palavra no plural: só ela precisa escolher
 * entre "1 bet" e "2 bets", e é `contagem` quem decide. Recebe **texto**
 * a que só emenda um valor já pronto — `dias.valor` com "3 of 5", `fase.entre`
 * com "1.00u". Formatar dinheiro, porcentagem e unidade é de `lib/format.ts`, e
 * não deste diretório.
 *
 * ## O que esta tela tem e as outras não tinham
 *
 * **Rótulo que também é valor.** As cinco janelas do gráfico — `7D`, `30D`,
 * `90D`, `120D` e `Tudo` — são ao mesmo tempo o que se lê no botão e a chave
 * que o código compara, guarda em estado e **escreve no endereço** como
 * `?janela=Tudo`. Quatro delas são iguais em qualquer idioma; `Tudo` não é. Por
 * isso os rótulos moram em `grafico.janelas`, um mapa de **valor para rótulo**:
 * a chave fica no código, e só o lado direito viaja. Quem traduzir os dois
 * juntos quebra todo link já compartilhado — e quebra calado, porque
 * `escolher()` devolve `undefined` e a tela abre na janela que ela mesma
 * escolheu, sem erro nenhum.
 *
 * O mapa é indexado pela própria união de tipos da tela, então acrescentar uma
 * janela sem acrescentar o rótulo não compila. É a trava que um `?? chave`
 * não daria.
 *
 * **Homógrafo de dado.** O rodapé do cartão de apostas escreve "Green", "Red" e
 * "Void" com inicial maiúscula; a planilha escreve `GREEN`, `RED` e `VOID`, e
 * esses chegam à tela crus, como valor de `bet.resultado`. São palavras
 * parecidas com papéis opostos: as daqui são interface e estão neste arquivo,
 * as da planilha são dado e não entram. Usar uma entrada daqui numa comparação
 * — `bet.resultado === T.…` — faz a contagem de greens virar zero sem erro.
 *
 * ## Três inconsistências preservadas de propósito
 *
 * **Quatro grafias de "max drawdown", e agora todas neste arquivo.** O selo do
 * gráfico escreve "max drawdown" em minúscula, o `title` dele "Max drawdown
 * from a peak...", o `aria-label` da curva "Max drawdown: ", e o cartão do
 * bloco Risk "Max drawdown" — que a tela imprime em caixa alta por CSS, "MAX
 * DRAWDOWN". Com o bloco aqui dentro, as quatro ficaram visíveis de uma vez em
 * `grafico` e `risco`; antes a última morava noutro arquivo e a divergência não
 * aparecia a quem lesse só este. Quem uniformizar muda a saída de pelo menos
 * uma, e mexe em `e2e/risco.spec.ts`, que acha o selo pelo `title`.
 *
 * **"Top Sports" e "Top Bookmakers" existem também em `estatisticas.ts`.** Os
 * mesmos dois títulos, em dois dicionários, para duas telas que mostram a mesma
 * coisa com profundidades diferentes. Ficam repetidos porque unificar agora
 * significaria uma seção comum sem terceiro consumidor; o dia em que uma mudar,
 * as duas têm de mudar.
 *
 * **`esportes.linha` e `ranking.linha` são a mesma frase.** "4 bets · 75.0% win
 * rate", nos dois. Não foram compartilhadas: descrevem sujeitos diferentes —
 * uma modalidade e uma pessoa — e a frase igual é coincidência de hoje, não um
 * mesmo rótulo em dois lugares. `adms.ts` tem a terceira, com ROI no fim. Quem
 * unificar decide pelas três de uma vez.
 */

/**
 * O recorte que vale para a tela inteira: a aba, e o intervalo quando há um.
 *
 * `comIntervalo` vem separado de `intervalo` de propósito. Hoje os dois dizem a
 * mesma coisa — `intervaloEmPalavras` devolve string vazia exatamente quando
 * `intervaloDeDatas` devolve `null`, que é quando `de` e `ate` estão vazios —, e
 * dava para inferir um do outro. Mas o
 * JSX decidia por `periodoAtivo`, e esta extração promete não mudar saída
 * nenhuma: manter o mesmo booleano deixa a promessa conferível, em vez de
 * apoiá-la numa equivalência que pode deixar de valer.
 */
type Recorte = {
  /** A aba dentro de uma frase. É o `periodoDaAba`, de `forma.ts`. */
  aba: Periodo;
  /**
   * O rótulo curto da aba. É o `rotuloDaAba`, de `forma.ts`: "Overall" ou
   * "August 2026" — o mês escrito para quem lê.
   *
   * O nome da aba da planilha ("Agosto26") é que não se traduz, e ele não chega
   * aqui: vai pelo `value` do seletor e pelo `?aba=` do endereço. Era ele que
   * este campo carregava até a #292.
   */
  rotulo: string;
  /** Verdadeiro na aba que agrega todos os meses. */
  todasAsAbas: boolean;
  /** O `periodoAtivo` do JSX: há intervalo de datas na tela. */
  comIntervalo: boolean;
  /** O intervalo em palavras, ou vazio. É o `intervaloEmPalavras`, de `forma.ts`. */
  intervalo: string;
};

/**
 * Os dois fins do nome acessível de um dia do calendário.
 *
 * Ficam fora do dicionário porque **duas** entradas dele os usam: `calendario.dia`
 * os cola no fim da frase, e `calendario.hoje` sai sozinho na célula que não é
 * link. Uma fonte só para cada um, e não uma cópia em cada lugar.
 */
const DIA_DE_HOJE = ", today";
const FORA_DO_PERIODO = ", outside the chosen period";

/**
 * As unidades do selo de frescura, abreviadas como a tela as mostra: "5 min
 * ago", "3 h ago", "2 d ago".
 *
 * Fica fora do dicionário por motivo **diferente** dos dois acima: não é que
 * duas entradas a usem — é que quem a indexa é o próprio `selo.desde`, e não a
 * tela. A tela recebe o degrau de `tempoDecorrido` (`lib/format.ts`) e não sabe
 * que existe abreviação. É a forma que a #151 decidiu, com a indexação do lado
 * de quem escreve a palavra.
 *
 * O `satisfies` cobra os três degraus que levam número, e **só** eles: "agora"
 * não entra porque não tem unidade, e é o `Exclude` que prova isso em vez de
 * deixar uma chave sobrando sem ninguém notar.
 */
const UNIDADE_DECORRIDA = {
  minutos: "min",
  horas: "h",
  dias: "d",
} as const satisfies Record<Exclude<TempoDecorrido["degrau"], "agora">, string>;

/**
 * As formas do rótulo do eixo: uma por degrau, mais a da linha de base.
 *
 * São quatro degraus — `exato`, `milhar`, `milhao`, `bilhao` — e `zero`, que
 * **não é degrau**: `degrauDoEixo` nunca o devolve, e por isso ele fica fora
 * do `Record` num `&`. Quem o chama é o componente, direto, para a linha de
 * baixo do eixo.
 *
 * Ficam fora do objeto `PAINEL` porque `eixo.rotulo` precisa chamá-las, e um
 * literal não se referencia por dentro. `milhar`, `exato` e `zero` vieram de
 * lá sem mudar uma letra; `milhao` e `bilhao` são da #272.
 *
 * **O prefixo entra inteiro, e nunca aparado.** `prefixoDeMoeda` devolve
 * símbolo e espaço juntos porque em 22 das 37 moedas o símbolo é o próprio
 * código e o `Intl` o separa do número com espaço duro. Aparar aqui escreve
 * "CHF1.3k" no topo ao lado de "CHF 0" na base do mesmo eixo — foi o que a
 * primeira versão desta mudança fez, e o que o teste "o eixo espaça o símbolo
 * como o Intl espaça" passou a cobrir nos degraus abreviados por causa disso.
 *
 * A trava dos dois lados é o tipo: `eixo.rotulo` indexa este objeto com a
 * chave que vem de `degrauDoEixo`, então degrau novo em `src/lib/format.ts`
 * sem letra aqui não compila. É o mesmo mecanismo que a #274 usou entre o
 * catálogo de esportes e as cores do selo.
 */
const SELOS_DO_EIXO: Record<
  DegrauAbreviado | "exato",
  (valor: string, emUnidade: boolean, prefixo: string) => string
> & { zero: (emUnidade: boolean, prefixo: string) => string } = {
  milhar: (valor, emUnidade, prefixo) =>
    emUnidade ? `${valor}k u` : `${prefixo}${valor}k`,
  milhao: (valor, emUnidade, prefixo) =>
    emUnidade ? `${valor}M u` : `${prefixo}${valor}M`,
  bilhao: (valor, emUnidade, prefixo) =>
    emUnidade ? `${valor}B u` : `${prefixo}${valor}B`,
  exato: (valor, emUnidade, prefixo) => (emUnidade ? `${valor}u` : `${prefixo}${valor}`),
  zero: (emUnidade, prefixo) => (emUnidade ? "0u" : `${prefixo}0`),
};

/**
 * O topo do eixo inteiro, a partir de um número só.
 *
 * ## Por que mora aqui fora, com `SELOS_DO_EIXO` (#482)
 *
 * Porque não tem texto nenhum lá dentro. É escala, casas decimais e um índice —
 * o que a pessoa lê sai todo de `SELOS_DO_EIXO`, que já estava fora pelo mesmo
 * motivo. Enquanto morava dentro do dicionário, o português teve de levar uma
 * cópia do corpo, e duas cópias de uma função pura são duas chances de
 * divergirem sem que uma frase mude.
 *
 * A sonda de `preparo.test.ts` apanhou isto: a regra da referência partilhada
 * absolveu os cinco selos do eixo, que os dois idiomas espalham do mesmo objeto,
 * e deixou `rotulo` a pedir motivo escrito para ".00u" — a única parte do eixo
 * que estava duplicada em vez de partilhada.
 *
 * ## Por que é função, e não um ternário na tela
 *
 * O ternário estava no `.tsx`, e o defeito da #235 nasceu ali: comparava o
 * `yMax` numa escala e imprimia noutra, e com 1u = R$ 100.000 escrevia "0.0k u".
 * Recebendo **um** número e devolvendo a frase pronta, escolher um degrau e
 * imprimir outra escala deixa de ser possível — não há duas expressões para
 * discordarem. E, de quebra, a composição ganhou teste de unidade: enquanto
 * morava no componente, só a suíte de tela a alcançava, porque `vitest` não
 * importa `.tsx`.
 *
 * ## As casas
 *
 * Abreviado escreve uma casa — é o que faz "5.0M" caber onde "R$5018.8k" não
 * cabia. Exato escreve duas em unidade.
 *
 * Em dinheiro escreve **nenhuma**, que é o que faz "R$316" não sair "R$316.00"
 * — **menos abaixo de 1**, onde zero casas apagavam o número inteiro: com 1u no
 * piso do campo, um topo real de R$ 0,05 saía "R$0", a mesma coisa que a linha
 * de base escreve. O eixo ficava com dois rótulos idênticos e a curva sem como
 * dizer que subiu (#280).
 *
 * Abaixo de 1 as casas são as **da moeda**, como os cartões já fazem, e não um
 * dois datilografado: em iene não há centavo, e "¥0.05" afirmaria uma fração que
 * a moeda não representa. Por isso `casasDoDinheiro` entra como argumento — e
 * **obrigatório**, pelo motivo da #242: com valor padrão, um chamador novo
 * escreveria centavo em iene sem escrever uma linha errada.
 *
 * Zero segue com zero casas. Ali o topo e a base dizem a mesma coisa porque
 * **são** a mesma coisa, e "R$0.00" ao lado de "R$0" seria duas grafias do
 * mesmo número.
 */
const ROTULO_DO_EIXO = (
  valorNaTela: number,
  emUnidade: boolean,
  prefixo: string,
  casasDoDinheiro: number,
  idioma: Idioma
): string => {
  const miudo = !ehZero(valorNaTela, casasDoDinheiro) && Math.abs(valorNaTela) < 1;
  const casasDoExato = emUnidade ? 2 : miudo ? casasDoDinheiro : 0;
  const { degrau, valor, casas } = degrauDoEixo(valorNaTela, casasDoExato);
  return SELOS_DO_EIXO[degrau](formatarDecimal(valor, idioma, casas), emUnidade, prefixo);
};

const PAINEL = {
  /** O selo que só aparece quando a leitura veio mesmo da planilha. */
  selo: {
    rotulo: "Updated",
    /**
     * " · just now", " · 5 min ago", " · 3 h ago", " · 2 d ago".
     *
     * Recebe o degrau, não a frase: as palavras eram de `tempoRelativo`, em
     * `lib/format.ts`, e vieram para cá na #151. O espaço nas pontas é emenda
     * de propósito — a tela escreve `{T.selo.rotulo}{T.selo.desde(...)}` —, e é
     * por isso que a varredura de espaço sobrando não olha funções.
     */
    desde: (decorrido: TempoDecorrido) =>
      decorrido.degrau === "agora"
        ? " · just now"
        : ` · ${decorrido.quanto} ${UNIDADE_DECORRIDA[decorrido.degrau]} ago`,
    titulo: (data: string) => `Spreadsheet read at ${data}`,
  },

  /**
   * A frase do cabeçalho, com **dois** trechos destacados de jeitos diferentes.
   *
   * O nome do período leva o destaque comum; o intervalo leva o papel
   * `recorte`, que esta tela desenha com `<strong>`. Ver `Trecho`, em forma.ts.
   *
   * Apostas tem a mesma frase na forma — o feed cronológico, com o nome do
   * período em destaque e o intervalo entre parênteses —, e lá o parêntese
   * **não** tem destaque nenhum. É a mesma divergência de duas telas que o
   * resto deste arquivo registra; quem extrair Apostas encontra o outro lado
   * dela.
   */
  escopo: (r: Recorte): Trecho[] => [
    r.aba.agregado
      ? "Consolidated metrics, the real bankroll curve and activity over "
      : "Consolidated metrics, the real bankroll curve and activity in ",
    { forte: r.aba.nome },
    ...(r.comIntervalo
      ? ([" (", { forte: r.intervalo, papel: "recorte" }, ")"] as Trecho[])
      : []),
    ".",
  ],

  indicadores: {
    /**
     * O nome da região dos cinco cartões, e só no áudio.
     *
     * Sete arquivos de `e2e/` acham o Painel por este nome. Traduzir sem mexer
     * neles derruba a suíte da tela inteira — quebra larga, mas barulhenta, que
     * é o contrário das outras travas deste arquivo.
     */
    aria: "Period indicators",

    lucro: {
      titulo: (r: Recorte) => (r.comIntervalo ? "Period Profit" : "Cumulative Profit"),
      rodape: (r: Recorte) =>
        r.comIntervalo
          ? `Result ${r.intervalo}`
          : r.todasAsAbas
            ? "Result for all months"
            : `Total result in ${r.aba.nome}`,
    },

    roi: {
      titulo: "ROI",
      /** Leva a `/faq#roi`: anulada e pendente ficam fora do investido. */
      rodape: "Profit over settled stake",
    },

    apostas: {
      titulo: "Total Bets",

      /**
       * "3 Green · 2 Red", com " · 1 Void" só quando há anulada.
       *
       * As três palavras são interface, e não os valores `GREEN`/`RED`/`VOID`
       * da planilha — ver o topo do arquivo.
       */
      rodape: (d: { greens: string; reds: string; voids: string; temVoids: boolean }) =>
        `${d.greens} Green · ${d.reds} Red${d.temVoids ? ` · ${d.voids} Void` : ""}`,
    },

    acerto: {
      titulo: "Win Rate",
      rodape: "Of settled bets",
    },

    pendentes: {
      titulo: "Pending Bets",
      /** Zero pendência é a situação boa, e por isso tem frase própria. */
      rodape: (tem: boolean) =>
        tem ? "Waiting for the official result" : "Every result is in",
    },
  },

  grafico: {
    titulo: (r: Recorte) => `Bankroll Curve (${r.rotulo})`,

    /** O que vem depois do valor no selo: espaço, e a janela entre parênteses. */
    seloDaJanela: (janela: string) => ` (${janela})`,

    queda: (valor: string) => `max drawdown ${valor}`,
    tituloDaQueda: "Max drawdown from a peak to the next trough within the window shown",

    /**
     * A frase do ponto apontado na curva, com dois trechos destacados.
     *
     * O dia leva o destaque comum; o acumulado leva o papel `valor`, porque a
     * tela pinta esse número pelo sinal e não pode recebê-lo colado numa string
     * com o resto da frase.
     */
    ponto: (d: {
      dia: string;
      acumulado: string;
      noDia: string;
      apostas: number;
    }): Trecho[] => [
      "Day ",
      { forte: d.dia },
      ": cumulative ",
      { forte: d.acumulado, papel: "valor" },
      ` (${d.noDia} on the day · ${contagem(d.apostas, "bet", "bets", NUMEROS_EN)})`,
    ],

    /** O que o parágrafo diz enquanto ninguém aponta a curva. */
    semPonto: "Real curve, calculated from every recorded bet",

    vazio: "No dated bets in this period.",

    /** A curva inteira numa frase, para quem não a vê. */
    aria: (d: {
      aba: Periodo;
      primeiroDia: string;
      ultimoDia: string;
      resultado: string;
      queda: string;
    }) =>
      (d.aba.agregado
        ? "Bankroll curve over all months"
        : `Bankroll curve in ${d.aba.nome}`) +
      `, from ${d.primeiroDia} to ${d.ultimoDia}. ` +
      `Period result: ${d.resultado}. Max drawdown: ${d.queda}.`,

    /**
     * Os rótulos do eixo, nas duas linguagens de valor.
     *
     * O símbolo é desenhado aqui, e não pelo `format.ts`: por isso o eixo
     * precisa da própria forma em unidade — foi o último lugar do painel a
     * continuar dizendo "R$" com a tela inteira em unidade.
     *
     * O "mil" do milhar virou o "k" que o eixo em inglês usa: "1.3k u".
     *
     * ## Três degraus, três letras (#272)
     *
     * `k`, `M` e `B`. Quem decide em qual deles o número cai é
     * `degrauDoEixo`, de `src/lib/format.ts`: lá é a comparação, aqui é o que
     * a pessoa lê. O componente indexa este objeto pela chave que vem de lá,
     * e é o tipo que trava os dois lados — degrau novo sem letra não compila.
     *
     * O bilhão é `B`, e não `MM`. Em inglês `MM` é convenção de finanças para
     * **milhões**, e o eixo já escreve `M` para milhão: apareceriam `M` e `MM`
     * lado a lado, com significados vizinhos, para um leitor que não tem como
     * saber qual é qual.
     *
     * ## E o símbolo deixou de ser datilografado
     *
     * Era `R$ ` com espaço, e isso combinava com o `pt-BR`, que escreve
     * `R$ 11.771,29` com espaço duro; o `en-US` da #224 escreve
     * `R$11,771.29` sem espaço nenhum, e a #228 tirou o espaço daqui para o
     * único lugar que desenha o símbolo à mão não destoar dos cartões ao lado.
     *
     * Agora nem o símbolo nem o espaço são escritos aqui: o `prefixo` chega
     * pronto de `prefixoDeMoeda`, que pergunta ao `Intl` o que ele põe antes
     * do número. Tirar o espaço à mão era certo para o real e errado para a
     * maior parte das moedas — em 22 das 37 o símbolo É o próprio código e vem
     * com espaço ("CHF 1,234.50"), e colar escreveria "CHF1.3k" no eixo ao
     * lado de cartões com "CHF 11,771.29".
     */
    eixo: {
      ...SELOS_DO_EIXO,

      /**
       * O topo do eixo inteiro, a partir de um número só.
       *
       * ## Por que é uma função, e não um ternário na tela
       *
       * Porque o ternário estava no `.tsx`, e o defeito da #235 nasceu
       * exatamente ali: ele comparava o `yMax` numa escala e imprimia noutra,
       * e com 1u = R$ 100.000 escrevia "0.0k u". Recebendo **um** número e
       * devolvindo a frase pronta, escolher um degrau e imprimir outra escala
       * deixa de ser possível — não há duas expressões para discordarem.
       *
       * E, de quebra, a composição passa a ter teste de unidade. Enquanto
       * morava no componente, só a suíte de tela a alcançava, pelo mesmo
       * motivo que o catálogo de esportes da #274: `vitest` não importa `.tsx`.
       *
       * ## As casas
       *
       * Abreviado escreve uma casa — é o que faz "5.0M" caber onde
       * "R$5018.8k" não cabia. Exato escreve duas em unidade.
       *
       * Em dinheiro escreve **nenhuma**, que é o que faz "R$316" não sair
       * "R$316.00" — **menos abaixo de 1**, onde zero casas apagavam o número
       * inteiro: com 1u no piso do campo, um topo real de R$ 0,05 saía "R$0",
       * a mesma coisa que a linha de base escreve. O eixo ficava com dois
       * rótulos idênticos e a curva sem como dizer que subiu (#280).
       *
       * Abaixo de 1 as casas são as **da moeda**, como os cartões já fazem, e
       * não um dois datilografado: em iene não há centavo, e "¥0.05" afirmaria
       * uma fração que a moeda não representa. Por isso `casasDoDinheiro`
       * entra como argumento — e **obrigatório**, pelo motivo da #242: com
       * valor padrão, um chamador novo escreveria centavo em iene sem escrever
       * uma linha errada.
       *
       * Zero segue com zero casas. Ali o topo e a base dizem a mesma coisa
       * porque **são** a mesma coisa, e "R$0.00" ao lado de "R$0" seria duas
       * grafias do mesmo número.
       */
      rotulo: ROTULO_DO_EIXO,
    },

    /**
     * Os rótulos das janelas: mapa de **valor para rótulo**.
     *
     * A chave é código — estado, comparação e `?janela=` no endereço. Só o lado
     * direito é texto. Ver o topo do arquivo.
     */
    janelas: {
      "7D": "7D",
      "30D": "30D",
      "90D": "90D",
      "120D": "120D",
      Tudo: "All",
    },
  },

  /**
   * O bloco Risk: como a banca se comportou no caminho (#68, #80).
   *
   * ## Uma frase para as duas fases
   *
   * O cartão da maior queda escreve "1.00u, from 25 Aug to 26 Aug", e o da
   * maior alta "5.11u, from 23 Aug to 27 Aug". Mesma frase, com os mesmos
   * papéis: um valor, um começo e um fim. A queda vai do pico ao vale e a alta
   * do vale ao pico — mas isso é **qual ponta é qual**, decisão do componente,
   * não do texto. Por isso `fase` é uma entrada só, usada pelos dois.
   *
   * É o contrário do que este arquivo faz com `esportes.linha` e
   * `ranking.linha`: lá a frase igual descreve sujeitos diferentes — uma
   * modalidade e uma pessoa — e pode divergir sem que nada esteja errado. Aqui
   * o sujeito é o mesmo, um trecho da curva, dito duas vezes.
   *
   * ## As quatro vezes de "None"
   *
   * Quatro cartões podem não ter o que mostrar — queda, alta, red e green —, e
   * os quatro escrevem a mesma palavra. Uma entrada só, de propósito: é a mesma
   * ausência. Quem precisar de palavra diferente por cartão parte a entrada, e
   * o teste que a trava avisa que havia quatro pontos de uso.
   *
   * ## Um ramo que a suíte de tela não alcança
   *
   * `dias.zero` só aparece com um dia de lucro exatamente zero no recorte, e o
   * mock não tem nenhum. Ficou travado na suíte de unidade, conferido letra por
   * letra contra o componente de antes.
   */
  risco: {
    titulo: "Risk",

    /**
     * O recorte da tela em palavras, que a página calcula e passa por prop.
     *
     * Mora aqui, e não solto no alto do arquivo, porque é frase deste bloco e
     * de mais nenhum — mesmo sendo a página quem a monta.
     */
    recorte: (r: Recorte) =>
      r.comIntervalo ? `${r.aba.nome} (${r.intervalo})` : r.aba.nome,

    descricao: (recorte: string) =>
      `How the bankroll behaved over ${recorte}: the size of the good and bad ` +
      "runs; not just where the group ended up.",

    /**
     * "recorte" é a janela de aba e intervalo que a tela mostra, e em inglês
     * ela é **view**. Não é "selection": num site de apostas essa palavra é a
     * perna de uma múltipla, e é o que `calculadora.ts` chama assim. A
     * tradução colapsou as duas numa só, e a conferência da #218 as separou.
     */
    vazio: "No settled bets in this view.",

    /** O valor dos quatro cartões que podem não ter o que mostrar. */
    nenhuma: "None",

    /** O trecho da curva, nos dois sentidos. Ver o topo desta seção. */
    fase: {
      entre: (d: { valor: string; de: string; ate: string }) =>
        `${d.valor}, from ${d.de} to ${d.ate}`,
      doInicio: (d: { valor: string; ate: string }) =>
        `${d.valor}, from the start to ${d.ate}`,
    },

    queda: { rotulo: "Max drawdown", vazio: "The curve didn't fall in this view" },
    alta: { rotulo: "Max run-up", vazio: "The curve didn't rise in this view" },

    piorDia: "Worst day",
    melhorDia: "Best day",
    /** O que vem depois da data, no cartão do pior e do melhor dia. */
    apostasDoDia: (apostas: number) =>
      ` · ${contagem(apostas, "bet", "bets", NUMEROS_EN)}`,

    red: { rotulo: "Biggest red", vazio: "No reds in this view" },
    green: { rotulo: "Biggest green", vazio: "No greens in this view" },
    /** Red e green medem uma aposta, e não um dia como os cartões ao lado. */
    umaAposta: "in a single bet",

    dias: {
      rotulo: "Days in the green",
      valor: (d: { verde: string; total: string }) => `${d.verde} of ${d.total}`,
      vermelho: (dias: string) => `${dias} in the red`,
      /** Só quando há dia zerado no recorte. Ver o topo desta seção. */
      zero: (dias: string) => `, ${dias} at zero`,
    },

    porDia: {
      rotulo: "Bets per day",
      media: (dias: number) =>
        `average over ${contagem(dias, "day", "days", NUMEROS_EN)} with bets`,
    },
  },

  /**
   * O calendário de lucro por dia (#67).
   *
   * ## Os sete dias, com nome e abreviação no mesmo par
   *
   * A coluna escreve "SUN" e o `abbr` dela diz "Sunday" — é o que faz um
   * leitor de tela ler o dia inteiro ao andar pelas colunas. Os dois ficam no
   * mesmo par porque são o mesmo dia em dois tamanhos; separá-los em duas
   * listas obrigaria a tradução a casar sete abreviações com sete nomes pela
   * ordem, de memória.
   *
   * Os nomes dos **meses** não estão aqui, e também não estão mais no `lib`:
   * saem de `mesEAno`, em `forma.ts`, porque o calendário e a home precisam
   * dos mesmos doze (#151).
   *
   * ## "No dated bets in this period." aparece duas vezes
   *
   * A mesma frase está em `grafico.vazio`, e não foi compartilhada: uma é a
   * curva sem ponto para desenhar, a outra é o calendário sem mês para abrir.
   * Hoje dizem a mesma coisa, e o calendário pode passar a dizer "in this
   * month" sem que a curva mude. É a política que este arquivo já aplica às
   * linhas de esportes e de adms.
   *
   * ## Três ramos que a suíte de tela não alcança
   *
   * As setas só aparecem com dois meses de aposta, `hoje` só num dia de hoje
   * com aposta, e `vazio` só num grupo sem aposta nenhuma — e o mock não tem
   * nenhum dos três. Ficaram travados na suíte de unidade, conferidos letra por
   * letra contra o componente de antes.
   */
  calendario: {
    titulo: "Profit by day",
    descricao:
      "Every day of the month, with the bad ones in plain sight. Tap a day to " +
      "see its bets.",
    vazio: "No dated bets in this period.",

    anterior: "Previous month",
    proximo: "Next month",

    /** A legenda da tabela, só no áudio. */
    legenda: (mes: string) => `Profit by day in ${mes}`,

    /**
     * Os sete dias: a abreviação da coluna e o nome que o `abbr` dela diz.
     *
     * Em português o nome ia em minúscula porque entrava no meio de frase; em
     * inglês dia da semana é nome próprio e vai sempre com maiúscula.
     */
    semana: [
      { curto: "Sun", nome: "Sunday" },
      { curto: "Mon", nome: "Monday" },
      { curto: "Tue", nome: "Tuesday" },
      { curto: "Wed", nome: "Wednesday" },
      { curto: "Thu", nome: "Thursday" },
      { curto: "Fri", nome: "Friday" },
      { curto: "Sat", nome: "Saturday" },
    ],

    /** O resultado em unidades, entre parênteses: "(9.35u)". */
    unidades: (valor: string) => `(${valor})`,

    /**
     * A contagem escrita na célula, a partir de `sm`.
     *
     * Entrada própria, e não a mesma de `risco.apostasDoDia`: aquela já vem com
     * o separador ` · ` na frente, porque lá a contagem vem depois da data.
     */
    apostas: (apostas: number) => contagem(apostas, "bet", "bets", NUMEROS_EN),

    hoje: DIA_DE_HOJE,
    fora: FORA_DO_PERIODO,

    /**
     * O dia inteiro numa frase, para quem não vê a célula.
     *
     * Os dois fins da frase são as entradas `hoje` e `fora`, e não cópias
     * delas: `hoje` sai também sozinho, na célula que não é link.
     */
    dia: (d: {
      data: string;
      valor: string;
      /** Vazio quando a tela já fala em unidade: seria dizer duas vezes. */
      unidades: string;
      apostas: number;
      hoje: boolean;
      fora: boolean;
    }) =>
      `${d.data}: ${[d.valor, d.unidades].filter(Boolean).join(" ")} from ` +
      `${contagem(d.apostas, "bet", "bets", NUMEROS_EN)}` +
      `${d.hoje ? DIA_DE_HOJE : ""}${d.fora ? FORA_DO_PERIODO : ""}`,

    /**
     * O rodapé do mês, com o resultado destacado.
     *
     * Um destaque só, e por isso sem papel: quem decide como ele aparece é a
     * tela, que o pinta pelo sinal.
     */
    total: (d: {
      mes: string;
      valor: string;
      /** Vazio quando a tela já fala em unidade. */
      unidades: string;
      apostas: number;
      dias: number;
      comIntervalo: boolean;
    }): Trecho[] => [
      `Total for ${d.mes}: `,
      { forte: d.valor },
      `${d.unidades ? ` ${d.unidades}` : ""} · ${contagem(d.apostas, "bet", "bets", NUMEROS_EN)} over ` +
        `${contagem(d.dias, "day", "days", NUMEROS_EN)}`,
      d.comIntervalo ? ". Days outside the chosen period appear without colour" : "",
      ".",
    ],
  },

  esportes: {
    titulo: "Top Sports",
    link: "Details",
    descricao: (r: Recorte) =>
      r.comIntervalo ? `Breakdown ${r.intervalo}` : "Breakdown by recorded sports",
    vazio: "No sports in this period.",
    linha: (d: { apostas: number; acerto: string }) =>
      `${contagem(d.apostas, "bet", "bets", NUMEROS_EN)} · ${d.acerto} win rate`,
  },

  casas: {
    titulo: "Top Bookmakers",
    link: "See all",
    descricao: (r: Recorte) =>
      r.comIntervalo
        ? `Most used ${r.intervalo}`
        : r.aba.agregado
          ? "Most used over all months"
          : `Most used in ${r.aba.nome}`,
    vazio: "No bookmakers in this period.",
    linha: (d: { apostas: number; roi: string }) =>
      `${contagem(d.apostas, "bet", "bets", NUMEROS_EN)} · ROI ${d.roi}`,
  },

  ultimas: {
    titulo: "Latest Recorded Bets",
    link: "See all",
    descricao: (r: Recorte) =>
      r.comIntervalo
        ? `Bets recorded ${r.intervalo}`
        : r.aba.agregado
          ? "The most recent tips over all months"
          : `The most recent tips in ${r.aba.nome}`,
    vazio: (r: Recorte) =>
      r.comIntervalo ? `No bets ${r.intervalo}.` : "No bets in this period.",
    /** Pendente e anulada não têm lucro para mostrar. Travessão, como o resto. */
    semLucro: "—",
  },

  ranking: {
    titulo: (r: Recorte) => `Tipster Ranking (${r.rotulo})`,
    link: "Details",
    descricao: (r: Recorte) =>
      r.comIntervalo
        ? `Who generated the most return ${r.intervalo}`
        : r.aba.agregado
          ? "Who generated the most return over all months"
          : `Who generated the most return in ${r.aba.nome}`,
    vazio: "No tipsters in this period.",
    linha: (d: { apostas: number; acerto: string }) =>
      `${contagem(d.apostas, "bet", "bets", NUMEROS_EN)} · ${d.acerto} win rate`,
    unidades: "Units",
  },
} as const;

const DIA_DE_HOJE_PT = ", hoje";
const FORA_DO_PERIODO_PT = ", fora do período escolhido";

/**
 * O painel em português, a quarta área da #449 (#482).
 *
 * ## As quatro grafias de "maior queda" continuam quatro
 *
 * O docblock do bloco Risk avisa que `max drawdown` aparece em quatro formas de
 * propósito — minúscula no selo da curva, frase inteira no `title`, com
 * dois-pontos no `aria-label`, e rótulo de cartão que o CSS imprime em caixa
 * alta. "Quem uniformizar muda a saída de pelo menos uma, e mexe em
 * `e2e/risco.spec.ts`, que acha o selo pelo `title`."
 *
 * Em português são "maior queda", "Maior queda de um pico até o vale seguinte,
 * dentro da janela mostrada", "Maior queda: " e "Maior queda". O termo é o do
 * `GLOSSARIO.md` (`maior queda ↔ max drawdown`), e as quatro continuam
 * distintas pelo mesmo motivo que em inglês.
 *
 * ## "no verde" não é o `green` do canal
 *
 * `risco.green.rotulo` é "Maior green" — a aposta ganha, no estrangeirismo que o
 * canal usa. Mas `risco.dias.rotulo` é "Dias no verde", e aí a cor é a do
 * dinheiro, não a do resultado da aposta: o inglês também troca de registro ali
 * ("Biggest green" contra "Days in the green"), e o português tem a mesma figura
 * pronta. Trocar uma pela outra diria que o dia foi uma aposta.
 *
 * ## "em" contra "ao longo de"
 *
 * Mesma decisão da #478. O inglês distingue `in` de `over`, e traduzir os dois
 * por "em" colapsaria os ternários em código morto. O agregado leva "ao longo
 * de todos os meses"; o mês único leva "em agosto de 2026".
 *
 * Isto obedece a decisão que o `GLOSSARIO.md` registra só para este arquivo:
 * **a preposição da aba é da frase, escrita nos dois casos.** Ela não se cola ao
 * nome da aba por concatenação — cada ramo escreve a sua, que é o que permite
 * "em" num e "ao longo de" no outro.
 *
 * ## "recorte", e não "seleção"
 *
 * `view` volta a ser "recorte", que é a palavra que o `GLOSSARIO.md` prende a
 * este arquivo. "Seleção" é a perna de uma múltipla, e mora em
 * `calculadora.ts` — a tradução de antes da #218 colapsava as duas.
 *
 * ## Os dois títulos que mudam acompanhados
 *
 * `esportes.titulo` e `casas.titulo` dizem o mesmo que `estatisticas.ts`, e a
 * cerca da #479 passa a cobrar isso **em português** a partir deste dicionário.
 * Mudar um dos dois sozinho fica vermelho.
 */
export const PAINEL_PT: Molde<typeof PAINEL> = {
  selo: {
    rotulo: "Atualizado",
    desde: (decorrido: TempoDecorrido) =>
      decorrido.degrau === "agora"
        ? " · agora mesmo"
        : ` · há ${decorrido.quanto} ${UNIDADE_DECORRIDA[decorrido.degrau]}`,
    titulo: (data: string) => `Planilha lida às ${data}`,
  },

  escopo: (r: Recorte): Trecho[] => [
    r.aba.agregado
      ? "Métricas consolidadas, a curva real da banca e a atividade ao longo de "
      : "Métricas consolidadas, a curva real da banca e a atividade em ",
    { forte: r.aba.nome },
    ...(r.comIntervalo
      ? ([" (", { forte: r.intervalo, papel: "recorte" }, ")"] as Trecho[])
      : []),
    ".",
  ],

  indicadores: {
    aria: "Indicadores do período",

    lucro: {
      titulo: (r: Recorte) => (r.comIntervalo ? "Lucro do período" : "Lucro acumulado"),
      rodape: (r: Recorte) =>
        r.comIntervalo
          ? `Resultado ${r.intervalo}`
          : r.todasAsAbas
            ? "Resultado de todos os meses"
            : `Resultado total em ${r.aba.nome}`,
    },

    roi: {
      titulo: "ROI",
      rodape: "Lucro sobre o valor apostado finalizado",
    },

    apostas: {
      titulo: "Total de apostas",
      rodape: (d: { greens: string; reds: string; voids: string; temVoids: boolean }) =>
        `${d.greens} Green · ${d.reds} Red${d.temVoids ? ` · ${d.voids} anuladas` : ""}`,
    },

    acerto: {
      titulo: "Taxa de acerto",
      rodape: "Das apostas finalizadas",
    },

    pendentes: {
      titulo: "Apostas pendentes",
      rodape: (tem: boolean) =>
        tem ? "À espera do resultado oficial" : "Todos os resultados chegaram",
    },
  },

  grafico: {
    titulo: (r: Recorte) => `Curva da banca (${r.rotulo})`,

    // Só a ordem das peças, sem palavra nenhuma: aponta para o inglês em vez de
    // copiar o corpo (#489).
    seloDaJanela: PAINEL.grafico.seloDaJanela,

    queda: (valor: string) => `maior queda ${valor}`,
    tituloDaQueda:
      "Maior queda de um pico até o vale seguinte, dentro da janela mostrada",

    ponto: (d: {
      dia: string;
      acumulado: string;
      noDia: string;
      apostas: number;
    }): Trecho[] => [
      "Dia ",
      { forte: d.dia },
      ": acumulado ",
      { forte: d.acumulado, papel: "valor" },
      ` (${d.noDia} no dia · ${contagem(d.apostas, "aposta", "apostas", NUMEROS_PT)})`,
    ],

    semPonto: "Curva real, calculada a partir de cada aposta registrada",

    vazio: "Sem apostas com data neste período.",

    aria: (d: {
      aba: Periodo;
      primeiroDia: string;
      ultimoDia: string;
      resultado: string;
      queda: string;
    }) =>
      (d.aba.agregado
        ? "Curva da banca ao longo de todos os meses"
        : `Curva da banca em ${d.aba.nome}`) +
      `, de ${d.primeiroDia} a ${d.ultimoDia}. ` +
      `Resultado do período: ${d.resultado}. Maior queda: ${d.queda}.`,

    eixo: {
      ...SELOS_DO_EIXO,

      rotulo: ROTULO_DO_EIXO,
    },

    janelas: {
      "7D": "7D",
      "30D": "30D",
      "90D": "90D",
      "120D": "120D",
      Tudo: "Tudo",
    },
  },

  risco: {
    titulo: "Risco",

    // Só a ordem das peças, sem palavra nenhuma: aponta para o inglês em vez de
    // copiar o corpo (#489).
    recorte: PAINEL.risco.recorte,

    descricao: (recorte: string) =>
      `Como a banca se comportou em ${recorte}: o tamanho das sequências boas e ` +
      "ruins; não só onde o grupo parou.",

    vazio: "Sem apostas finalizadas neste recorte.",

    nenhuma: "Nenhuma",

    fase: {
      entre: (d: { valor: string; de: string; ate: string }) =>
        `${d.valor}, de ${d.de} a ${d.ate}`,
      doInicio: (d: { valor: string; ate: string }) =>
        `${d.valor}, do começo até ${d.ate}`,
    },

    queda: { rotulo: "Maior queda", vazio: "A curva não caiu neste recorte" },
    alta: { rotulo: "Maior alta", vazio: "A curva não subiu neste recorte" },

    piorDia: "Pior dia",
    melhorDia: "Melhor dia",
    apostasDoDia: (apostas: number) =>
      ` · ${contagem(apostas, "aposta", "apostas", NUMEROS_PT)}`,

    red: { rotulo: "Maior red", vazio: "Nenhum red neste recorte" },
    green: { rotulo: "Maior green", vazio: "Nenhum green neste recorte" },
    umaAposta: "numa aposta só",

    dias: {
      rotulo: "Dias no verde",
      valor: (d: { verde: string; total: string }) => `${d.verde} de ${d.total}`,
      vermelho: (dias: string) => `${dias} no vermelho`,
      zero: (dias: string) => `, ${dias} zerados`,
    },

    porDia: {
      rotulo: "Apostas por dia",
      media: (dias: number) =>
        `média em ${contagem(dias, "dia", "dias", NUMEROS_PT)} com apostas`,
    },
  },

  calendario: {
    titulo: "Lucro por dia",
    descricao:
      "Cada dia do mês, com os ruins à vista. Toque num dia para ver as " +
      "apostas dele.",
    vazio: "Sem apostas com data neste período.",

    anterior: "Mês anterior",
    proximo: "Próximo mês",

    legenda: (mes: string) => `Lucro por dia em ${mes}`,

    semana: [
      { curto: "Dom", nome: "domingo" },
      { curto: "Seg", nome: "segunda-feira" },
      { curto: "Ter", nome: "terça-feira" },
      { curto: "Qua", nome: "quarta-feira" },
      { curto: "Qui", nome: "quinta-feira" },
      { curto: "Sex", nome: "sexta-feira" },
      { curto: "Sáb", nome: "sábado" },
    ],

    // Só a ordem das peças, sem palavra nenhuma: aponta para o inglês em vez de
    // copiar o corpo (#489).
    unidades: PAINEL.calendario.unidades,

    apostas: (apostas: number) => contagem(apostas, "aposta", "apostas", NUMEROS_PT),

    hoje: DIA_DE_HOJE_PT,
    fora: FORA_DO_PERIODO_PT,

    dia: (d: {
      data: string;
      valor: string;
      unidades: string;
      apostas: number;
      hoje: boolean;
      fora: boolean;
    }) =>
      `${d.data}: ${[d.valor, d.unidades].filter(Boolean).join(" ")} de ` +
      `${contagem(d.apostas, "aposta", "apostas", NUMEROS_PT)}` +
      `${d.hoje ? DIA_DE_HOJE_PT : ""}${d.fora ? FORA_DO_PERIODO_PT : ""}`,

    total: (d: {
      mes: string;
      valor: string;
      unidades: string;
      apostas: number;
      dias: number;
      comIntervalo: boolean;
    }): Trecho[] => [
      `Total de ${d.mes}: `,
      { forte: d.valor },
      `${d.unidades ? ` ${d.unidades}` : ""} · ${contagem(d.apostas, "aposta", "apostas", NUMEROS_PT)} ao longo de ` +
        `${contagem(d.dias, "dia", "dias", NUMEROS_PT)}`,
      d.comIntervalo ? ". Dias fora do período escolhido aparecem sem cor" : "",
      ".",
    ],
  },

  esportes: {
    titulo: "Principais esportes",
    link: "Detalhes",
    descricao: (r: Recorte) =>
      r.comIntervalo ? `Desempenho ${r.intervalo}` : "Desempenho por esporte registrado",
    vazio: "Nenhum esporte neste período.",
    linha: (d: { apostas: number; acerto: string }) =>
      `${contagem(d.apostas, "aposta", "apostas", NUMEROS_PT)} · taxa de acerto de ${d.acerto}`,
  },

  casas: {
    titulo: "Principais casas",
    link: "Ver todas",
    descricao: (r: Recorte) =>
      r.comIntervalo
        ? `Mais usadas ${r.intervalo}`
        : r.aba.agregado
          ? "Mais usadas ao longo de todos os meses"
          : `Mais usadas em ${r.aba.nome}`,
    vazio: "Nenhuma casa neste período.",
    linha: (d: { apostas: number; roi: string }) =>
      `${contagem(d.apostas, "aposta", "apostas", NUMEROS_PT)} · ROI ${d.roi}`,
  },

  ultimas: {
    titulo: "Últimas apostas registradas",
    link: "Ver todas",
    descricao: (r: Recorte) =>
      r.comIntervalo
        ? `Apostas registradas ${r.intervalo}`
        : r.aba.agregado
          ? "As tips mais recentes ao longo de todos os meses"
          : `As tips mais recentes em ${r.aba.nome}`,
    vazio: (r: Recorte) =>
      r.comIntervalo ? `Nenhuma aposta ${r.intervalo}.` : "Nenhuma aposta neste período.",
    semLucro: "—",
  },

  ranking: {
    titulo: (r: Recorte) => `Ranking de tipsters (${r.rotulo})`,
    link: "Detalhes",
    descricao: (r: Recorte) =>
      r.comIntervalo
        ? `Quem gerou mais retorno ${r.intervalo}`
        : r.aba.agregado
          ? "Quem gerou mais retorno ao longo de todos os meses"
          : `Quem gerou mais retorno em ${r.aba.nome}`,
    vazio: "Nenhum tipster neste período.",
    linha: (d: { apostas: number; acerto: string }) =>
      `${contagem(d.apostas, "aposta", "apostas", NUMEROS_PT)} · taxa de acerto de ${d.acerto}`,
    unidades: "Unidades",
  },
};

/** A tabela por idioma, e o porquê desta forma: ver `GLOSSARIO.md`. */
const PAINEL_POR_IDIOMA = { en: PAINEL } satisfies Record<Idioma, Molde<typeof PAINEL>>;

/** O acessador: entrega o dicionário do idioma pedido. */
export function textoDoPainel(idioma: Idioma) {
  return PAINEL_POR_IDIOMA[idioma];
}
