import type { Idioma } from "@/lib/caminhos";
import type { Molde } from "./molde";
import { formatarInteiro } from "@/lib/format";
import type { FiltroDeResultado } from "@/lib/types";
import { contagem, type Periodo, type Trecho } from "./forma";
/**
 * O idioma que os números deste arquivo seguem.
 *
 * Cada dicionário escreve um idioma só, então o idioma dos números dele é
 * constante — não vem de fora, como vem nas telas.
 *
 * Até a #449 o do português era `NUMEROS_EN`, e a prosa daqui dizia que o
 * `Record<Idioma, …>` do mapa obrigaria a voltar aqui no dia do segundo
 * idioma. **Não obrigou.** Ligar o português compilou verde com estas linhas
 * intactas, porque `"en"` e `"pt"` têm o mesmo tipo: o `Record` cobra a
 * entrada na tabela, e não o que vai dentro dela.
 *
 * O que estava a um compilado de distância era isto: toda frase de leitor de
 * tela em português a escrever `1,234` onde devia escrever `1.234`.
 */
const NUMEROS_EN = "en" satisfies Idioma;
const NUMEROS_PT = "pt" satisfies Idioma;

/**
 * O texto de `src/app/[locale]/bets/page.tsx`.
 *
 * Cinquenta e duas entradas, onze delas montadas, tiradas do texto de
 * `src/app/[locale]/bets/page.tsx`.
 *
 * É a seção mais amarrada à suíte de tela: **dez** arquivos de `e2e/` acham
 * botão, campo, cartão ou grupo por um rótulo que está aqui, e só o prefixo
 * "View details: " responde por seis deles. Quase toda tradução daqui quebra
 * barulhento, que é o caso fácil — o silêncio desta tela está nas chaves, não
 * nos rótulos.
 *
 * ## O que esta seção **não** cobre
 *
 * A tela de apostas, essa não vem toda deste arquivo. A página monta dez
 * componentes, e nove deles trazem texto que não passa por aqui — o décimo é o
 * `DetalheAposta`, que deixou de trazer o seu quando `detalhe` entrou neste
 * dicionário. Nenhum passa um literal pela página — na árvore do JSX são tags de uma linha, então varredura por string
 * não os encontra:
 *
 * | componente | o texto que ele traz, e que não passa por aqui |
 * |---|---|
 * | `Telegram` | o maior bloco da tela: título, parágrafo, três linhas e dois botões |
 * | `FiltroPeriodo` | "Start date", "End date", "Clear date range" e a frase do intervalo invertido — hoje em `controles.ts` |
 * | `SeletorMultiplo` | "{n} {substantivo}" e "Clear {substantivo} filter", montadas com o substantivo que vem daqui — hoje em `controles.ts` |
 * | `SportBadge` | doze rótulos de esporte, que ele pede a `rotuloDoEsporte` |
 * | `BookieBadge` | o nome da casa: do catálogo quando ela está cadastrada, cru da planilha quando não está |
 * | `SeletorAba`, `SeletorGrupo`, `SeletorUnidade`, `AvisoDados` | os rótulos de cada controle |
 *
 * **`DetalheAposta` saiu desta tabela.** O diálogo inteiro está neste arquivo
 * desde que `detalhe` entrou, o "Copied!" incluído, e `DetalheAposta.tsx:49` lê
 * `textoDasApostas(idioma).detalhe`. A linha afirmava que aquele texto "não
 * passa por aqui" enquanto o docblock de `detalhe`, no fim do arquivo, dizia que
 * esta tabela "já o listava como pendente": os dois a descrever o mesmo arquivo
 * de maneiras incompatíveis, e um deles errado. A contagem do topo já o conta —
 * cinquenta e duas mais as dezesseis de lá.
 *
 * Os dois selos merecem o detalhe, porque é fácil tomá-los por dado: o valor da
 * planilha entra neles como **padrão de busca** e o que sai na tela é o rótulo
 * do catálogo. A planilha escreve `NBA` e o cartão desenha "Basketball";
 * `src/lib/padroes.ts` já registra que esses rótulos se traduzem e os padrões
 * não. No do esporte os dois lados ficam em arquivos diferentes desde a #274:
 * os padrões em `src/lib/esportes.ts`, os rótulos em `selos.ts`.
 *
 * Fica fora também o texto que a página copia para a área de transferência —
 * `"{partida} - {tip} @{odd} ({casa})"`. O código escreve o " - ", a arroba e
 * os parênteses, e alguém lê aquilo no Telegram; mas não vai à tela nem ao
 * áudio, que é o critério desta camada. Igual ao `CABECALHO` do CSV, em
 * `src/lib/csv.ts`: quem decidir que o critério é "o código escreve e alguém
 * lê" decide pelos dois juntos.
 *
 * ## Rótulo que também é valor
 *
 * **Dois mapas de valor para rótulo**, a mesma forma das janelas do Painel. Os
 * cinco rótulos do filtro de resultado e os quatro das faixas de odd: a chave é
 * código — estado, comparação e `?resultado=green` / `?odd=baixa` no endereço —
 * e só o lado direito é texto. Os dois são indexados pela união de tipos da
 * tela, então valor novo sem rótulo não compila.
 *
 * Quatro chaves do primeiro mapa vêm de `BetResult`, que é o vocabulário da
 * planilha: renomear uma delas não compila. A quinta, `TODAS`, é invenção
 * local, e é a **quebra calada** desta tela — `nomeDoArquivo`, em
 * `src/lib/csv.ts`, recebe o filtro como `string` e compara contra a palavra
 * `"TODAS"` escrita à mão. Renomear a sentinela compila, e o arquivo baixado
 * sem filtro passa a ganhar sufixo, sem erro e sem teste vermelho. Está na
 * #155; o mapa daqui não conserta, só deixa de espalhar mais uma cópia.
 *
 * **Homógrafo de dado**, o mesmo que `painel.ts` registra. Os botões de filtro
 * escrevem "Green", "Red", "Void" e "Pending"; a pílula do cartão e a célula
 * da tabela escrevem `bet.resultado` **cru** — `GREEN`, `RED`, `VOID`,
 * `PENDENTE`, em caixa alta, como a planilha manda. Usar uma entrada daqui numa
 * comparação (`bet.resultado === T.resultado.rotulos.GREEN`) faz a contagem de
 * greens virar zero e o filtro devolver lista vazia, sem erro nenhum — com a
 * tela escrevendo "No bets match the filters." como se fosse resposta
 * legítima.
 *
 * **"tabela" no endereço.** O estado se chama `"table"`, o endereço carrega
 * `?vista=tabela` e o rótulo falado diz "View as table": três grafias do
 * mesmo conceito no mesmo arquivo. Só a terceira é texto. Quem traduzir o
 * rótulo e, por coerência, o valor do endereço, derruba todo `?vista=tabela` já
 * compartilhado — a tela abre em cartões e não há erro.
 *
 * ## Os números que os rótulos repetem à mão
 *
 * "< 1.8", "1.8 – 3.0" e "> 3.0" escrevem os limiares que o filtro compara como
 * `1.8` e `3.0`. Nada liga os dois: mudar o limiar sem mudar o rótulo deixa a
 * tela prometendo uma faixa que o código não aplica, e não quebra nada.
 *
 * São também os únicos números desta tela que não saem de `localeDosNumeros`,
 * de `src/lib/format.ts` — o separador decimal deles está escrito na string.
 * Escreviam vírgula, e na virada de idioma passaram a escrever ponto, à mão. A
 * #224 virou a constante atrás deles, então hoje os dois concordam: a odd da
 * tabela sai "1.80" e o rótulo do filtro diz "< 1.8". O acordo é de fato, e não
 * de construção — quem virar a constante de novo tem de vir mexer aqui à mão, e
 * nada avisa.
 *
 * ## Três travessões, e um que não pode vir daqui
 *
 * `resumo.semValor` é o "não há o que calcular" dos cartões de taxa e de ROI,
 * mais a odd média zerada. `linha.semLucro` é o "esta aposta não tem lucro para
 * mostrar", da pendente e da anulada, nos cartões e na tabela. Os dois são o
 * mesmo glifo com razões diferentes, e ficam separados para a #128 poder
 * traduzir um sem o outro.
 *
 * O terceiro é o `SEM_DATA` de `src/lib/padroes.ts`, e é **sentinela**: uma
 * aposta com data ilegível abre um dia cujo cabeçalho se chama "—". Quem der ao
 * cabeçalho do dia a entrada de "sem valor" quebra a comparação de `padroes.ts`
 * sem erro.
 *
 * ## Duas inconsistências preservadas de propósito
 *
 * **O título do CSV não tinha singular — consertado na #180.** Dizia "Baixar as
 * 1 apostas do filtro", e a `contagem` de `forma.ts` não bastava: o **artigo**
 * concordava junto ("as 7 apostas" contra "a 1 aposta"), e ela resolve só o
 * substantivo. São duas frases inteiras, como `vazio.naAba` e
 * `vazio.nosFiltros` logo abaixo.
 *
 * Em inglês o artigo é o mesmo nos dois ramos — "the 1 bet", "the 7 bets" —, e
 * por isso a razão de serem duas frases inteiras morreu na virada: `contagem`
 * bastaria agora. Juntá-las é mudança de forma, com dois ramos de teste virando
 * um, e fica para outra issue.
 *
 * **Três grafias de "void" na mesma tela.** O rodapé do cartão Green/Red
 * escreve "void" em minúscula, o botão de filtro "Void", e a pílula "VOID"
 * (essa é dado). Uniformizar muda a saída de pelo menos uma.
 *
 * ## Duas repetições que ficam
 *
 * "Win Rate" também está em `painel.ts`, e os oito cabeçalhos da tabela quase
 * repetem as doze colunas do `CABECALHO` de `src/lib/csv.ts` com outros nomes
 * — o "Match / Market" daqui é "Partida" e "Tip" lá, o "Stake" é "Valor (R$)"
 * e o "Status" é "Resultado". Oito rótulos num dicionário e doze noutro lugar,
 * descrevendo as mesmas apostas: quem mudar um nome decide pelos dois. O CSV
 * mora em `src/lib`, continua em português, e por isso é da #151.
 *
 * ## O `%` que fica no JSX
 *
 * A taxa e o ROI saem de `NumeroAnimado` com `suffix="%"`. Fica lá, como no
 * Painel: é a unidade do `FORMATO_TAXA` e do `FORMATO_ROI`, de `format.ts`, e
 * não rótulo desta tela. O `"%"` que está num dicionário é outro — o da
 * calculadora, que a própria tela desenha dentro do campo.
 */

const APOSTAS = {
  /**
   * O subtítulo, com o nome do período destacado no meio.
   *
   * É a frase irmã do `escopo` do Painel, e o outro lado da divergência que
   * `painel.ts` manda quem extrair esta tela encontrar: lá o intervalo de datas
   * vai dentro de um `<strong>`, aqui o parêntese **não** leva destaque nenhum.
   * Um destaque só, então sem `papel` — quem desenha é a tela.
   *
   * O intervalo chega como string, e vazio quer dizer "sem intervalo". Aqui não
   * há booleano separado, ao contrário do Painel: o JSX desta tela já decidia
   * pela própria string (`{periodo && ...}`), e manter isso deixa a promessa de
   * não mudar saída conferível.
   */
  escopo: (p: Periodo, intervalo: string): Trecho[] => [
    p.agregado ? "Chronological feed over " : "Chronological feed in ",
    { forte: p.nome },
    intervalo ? ` (${intervalo})` : "",
    ".",
  ],

  csv: {
    rotulo: "Download CSV",
    /**
     * A dica do mouse do botão.
     *
     * Duas frases inteiras, e não uma com buraco: era o artigo que concordava
     * junto do substantivo em português, e `contagem` resolve só o
     * substantivo. Ver o topo do arquivo — em inglês o artigo é o mesmo nos
     * dois ramos, e por isso as duas frases agora diferem só na palavra
     * "bet"/"bets".
     *
     * O zero cai no ramo plural — "Download the 0 bets" —, e em inglês isso
     * também é o certo. `forma.test.ts` fixa a mesma regra para `contagem`.
     *
     * "Excel" e "Google Sheets" são nomes de produto e não se traduzem.
     */
    titulo: (quantas: number) =>
      quantas === 1
        ? "Download the 1 bet in the filter, to open in Excel or Google Sheets"
        : `Download the ${formatarInteiro(quantas, NUMEROS_EN)} bets in the filter, to open ` +
          "in Excel or Google Sheets",
  },

  /**
   * Os dois botões de vista, que são só ícone: o rótulo falado é o único nome
   * que eles têm. A palavra "table" aqui é texto; o `?vista=tabela` do
   * endereço não é.
   */
  vista: {
    aria: "View mode",
    cartoes: "View as cards",
    tabela: "View as table",
  },

  resumo: {
    /** Os quatro rótulos saem em caixa alta por CSS, e não na string. */
    lucro: "Filter Profit",
    greenRed: "Green / Red",
    acerto: "Win Rate",
    roi: "Filter ROI",

    /** O que se emenda ao Green/Red quando há anulada: " · 2 void". */
    voids: (voids: string) => ` · ${voids} void`,

    oddMedia: (odd: string) => `average odd ${odd}`,

    /** Sem aposta decidida não há taxa nem ROI, e a odd média pode ser zero. */
    semValor: "—",
  },

  busca: {
    /** O rótulo do campo, só no áudio. Três arquivos de `e2e/` acham o campo por ele. */
    rotulo: "Search bets",
    /**
     * A dica dentro do campo.
     *
     * As quatro palavras são os quatro campos que o índice de busca concatena,
     * na mesma ordem — partida, tip, casa e adm. Nada liga as duas listas: campo
     * novo no índice sem palavra nova aqui deixa a frase mentindo por omissão.
     */
    dica: "Search match, market, bookmaker, tipster...",
  },

  resultado: {
    aria: "Filter by result",

    /**
     * Mapa de **valor para rótulo**. A chave é o estado, a comparação contra
     * `bet.resultado` e o `?resultado=` do endereço em minúsculas. Ver o topo
     * do arquivo: quatro chaves vêm da planilha, e a quinta é a sentinela que
     * atravessa até o nome do arquivo baixado.
     */
    rotulos: {
      TODAS: "All",
      GREEN: "Green",
      RED: "Red",
      VOID: "Void",
      PENDENTE: "Pending",
    } as const satisfies Record<FiltroDeResultado, string>,
  },

  /**
   * O que cada seletor múltiplo escreve quando nada está marcado, e o
   * substantivo com que o componente monta as frases dele.
   *
   * O `vazio` sai em dois papéis — rótulo do botão e nome da lista aberta —, e
   * o `substantivo` entra no meio das duas frases que o `SeletorMultiplo`
   * monta: a contagem, que agora sai "2 bookmakers", e a de limpar o filtro.
   * Essas duas moram em `controles.ts`, e por isso a frase está partida entre
   * dois arquivos: as duas metades tinham de virar juntas, e viraram no mesmo
   * PR — quem mexer numa decide pelas duas.
   *
   * As três entradas de `vazio` eram inteiras porque a concordância de gênero
   * é gramática do português — "Todos os Esportes" contra "Todas as Casas".
   * Em inglês as três viraram "All " mais a palavra, e o `substantivo` já tem
   * a palavra: juntá-las num molde só é mudança de forma, e fica para outra
   * issue.
   */
  filtros: {
    esportes: {
      vazio: "All Sports",
      substantivo: "sports",
    },
    casas: {
      vazio: "All Bookmakers",
      substantivo: "bookmakers",
    },
    adms: {
      vazio: "All Tipsters",
      substantivo: "tipsters",
    },
  },

  odd: {
    aria: "Filter by odd range",
    /** Com os dois-pontos dentro da string: noutro idioma a pontuação pode mudar. */
    rotulo: "Odd:",

    /**
     * Mapa de **valor para rótulo**, com os limiares escritos à mão nos
     * rótulos — ver o topo do arquivo. O travessão de "1.8 – 3.0" é meia-risca,
     * não hífen. A ordem dos botões é do ponto de chamada, não deste mapa.
     *
     * O decimal virou **ponto** junto com o idioma: era "1,8" com vírgula, que
     * é o separador do português. Na #224 `LOCALE_DOS_NUMEROS` veio atrás, e a
     * odd formatada ao lado destes rótulos passou a usar o mesmo sinal.
     */
    faixas: {
      TODAS: "All",
      BAIXA: "< 1.8",
      MEDIA: "1.8 – 3.0",
      ALTA: "> 3.0",
    },
  },

  /**
   * O cabeçalho de cada dia e o botão que abre e fecha todos.
   *
   * O botão alterna entre duas ações e `e2e/dias.spec.ts` prova isso lendo o
   * rótulo dele em oito asserções: as duas entradas têm de mudar juntas.
   */
  dias: {
    expandir: "Expand all",
    recolher: "Collapse all",
    /** "(3 bets)", com os parênteses. O ternário de plural estava no JSX. */
    contagem: (apostas: number) => `(${contagem(apostas, "bet", "bets", NUMEROS_EN)})`,
  },

  /** As duas ausências são frases separadas: uma fala da aba, a outra do filtro. */
  vazio: {
    naAba: (p: Periodo) =>
      p.agregado ? "No bets recorded over all months." : `No bets recorded in ${p.nome}.`,
    nosFiltros: "No bets match the filters.",
  },

  /**
   * A linha de uma aposta, nos cartões e na tabela.
   *
   * O prefixo "View details: " é o seletor de seis arquivos de `e2e/`, sempre
   * por expressão ancorada. Mudar o texto derruba a suíte de cinco telas — é
   * quebra larga, mas barulhenta.
   */
  linha: {
    aria: (d: { partida: string; tip: string }) => `View details: ${d.partida}, ${d.tip}`,
    /** A arroba antes da odd, que é notação e não palavra. */
    odd: (odd: string) => `@${odd}`,
    /** Pendente e anulada não têm lucro para mostrar. Não é o `SEM_DATA`. */
    semLucro: "—",
  },

  tabela: {
    /** A tabela inteira numa frase, para quem não a vê. */
    legenda: (p: Periodo) =>
      p.agregado ? "Bets recorded over all months" : `Bets recorded in ${p.nome}`,

    /** Os oito cabeçalhos, na ordem das colunas. Caixa alta por CSS. */
    data: "Date",
    esporte: "Sport",
    partida: "Match / Market",
    casa: "Bookmaker",
    odd: "Odd",
    valor: "Stake",
    status: "Status",
    lucro: "Profit",
  },

  /**
   * O rodapé que só aparece na tabela, acima de cem apostas.
   *
   * É o único texto desta seção que a suíte de tela não alcança: o modo
   * demonstração tem onze apostas, e `e2e/filtro-de-adm.spec.ts` registra em
   * comentário que por isso conta cartões em vez de ler esta frase.
   */
  mais: {
    rotulo: (quantas: number) => `Show ${quantas} more`,
    quantos: (d: { exibindo: string; total: string }) =>
      `Showing ${d.exibindo} of ${d.total} bets`,
  },

  /**
   * O diálogo de detalhe, que é o que o cartão existe para abrir.
   *
   * Dezesseis entradas, tiradas do texto de
   * `src/components/DetalheAposta.tsx`. O componente é só desta tela — nenhuma
   * outra o abre —, então entra aqui, e não em arquivo próprio. A tabela no
   * topo deste arquivo já o listava como pendente.
   *
   * ## Três rótulos que repetem os da tabela, e ficam separados
   *
   * "Odd" e "Stake" existem também em `tabela`, e "Profit / Loss" é o que o
   * diálogo escreve onde a tabela escreve "Profit". São cabeçalho de coluna e
   * rótulo de campo: cabem palavras diferentes no espaço de cada um, e a
   * terceira já diverge hoje. Separados de propósito, como `esportes.linha` e
   * `ranking.linha` no Painel.
   *
   * ## O resultado cru não é texto
   *
   * O selo do topo escreve `bet.resultado` como vem da planilha — `GREEN`,
   * `RED`, `VOID`, `PENDENTE`, em caixa alta. É dado, e fica no componente. O
   * Painel escreve "Green" e "Red" com inicial maiúscula no rodapé de um
   * cartão, e **essas** são texto; `painel.ts` registra o par. Os dois lados
   * da mesma armadilha agora estão escritos.
   */
  detalhe: {
    /** O nome do diálogo, que o leitor de tela anuncia ao abrir. */
    rotulo: (partida: string) => `Bet details: ${partida}`,
    /** O identificador da linha na planilha, para quem for conferir lá. */
    id: (id: string) => `ID: ${id}`,
    fechar: "Close details",

    partida: "Match / Fixture",
    tip: "Market / Tip",

    odd: "Odd",
    valor: "Stake",
    lucro: "Profit / Loss",
    /** Pendente e anulada não têm lucro para mostrar. Travessão, como o resto. */
    semLucro: "—",

    esporte: "Sport:",
    casa: "Bookmaker:",
    adm: "Tipster:",
    data: "Date:",

    /** O botão de copiar e o que ele vira por dois segundos depois do clique. */
    copiar: "Copy tip",
    copiado: "Copied!",

    /** O botão de fechar lá embaixo, que é escrito; o de cima é só ícone. */
    fecharBotao: "Close",
  },
} as const;

/**
 * As apostas em português, **em preparo**: traduzidas e conferidas, não ligadas.
 *
 * As 66 frases das 68 entradas. Sete literais não têm letra nenhuma — os três
 * travessões, os três rótulos numéricos de faixa de odd e a arroba — e a sonda
 * de `preparo.test.ts` não os confere, por isso não aparecem na contagem.
 *
 * ## A preposição distingue os dois ramos, como em `estatisticas.ts`
 *
 * `escopo`, `vazio.naAba` e `tabela.legenda` abrem num ternário entre a aba de
 * um mês e a agregação de todos. O inglês separa as pontas com "over" e "in"; o
 * português separa com **"ao longo de"** e **"em"**, exatamente pelo motivo que
 * o docblock de `estatisticas.ts` já escreveu: traduzir as duas por "em" funde os
 * ramos, a
 * contagem da sonda cai e o ternário vira código morto.
 *
 * ## O artigo volta a concordar, e `csv.titulo` volta a ter razão de ser
 *
 * O docblock do topo registra que as duas frases inteiras de `csv.titulo`
 * existiam porque o artigo português concorda junto do substantivo — "a 1
 * aposta" contra "as 7 apostas" — e que em inglês essa razão morreu. Em
 * português ela está viva outra vez: `contagem` resolve o substantivo e deixa o
 * artigo errado. As duas frases ficam, e agora com o motivo a valer.
 *
 * ## O que não se traduz, e por quê
 *
 * - **"Green" e "Red"** são o vocabulário de quem aposta no Brasil, e a planilha
 *   escreve-os em caixa alta. "Void" vira "Anulada" porque o glossário tem o par
 *   e o site já diz "anulada" nas legendas desde a #480.
 * - **"tipster" fica**, pela decisão escrita no `GLOSSARIO.md` debaixo da linha
 *   de `adm`: era gíria de canal, e a rota `/tipsters` já concorda nos dois
 *   idiomas.
 * - **"tip" fica** pelo mesmo motivo, e é a palavra que o canal publica.
 * - **Os três rótulos de faixa de odd escrevem o separador do idioma
 *   deles**: vírgula em português, ponto em inglês. Quem manda é
 *   `localeDosNumeros`, que escreve a odd ao lado — e não este arquivo. A
 *   regra escrita aqui antes dizia "ponto, de propósito e sem mudar", e
 *   valia enquanto `en-US` era o locale de todo o site; com `pt-BR`
 *   publicado inverteu-se, e quem a virou foi a prova de `apostas.test.ts`.
 * - **"Excel" e "Google Sheets"** são nomes de produto.
 * - **A caixa alta dos rótulos de `resumo` e dos cabeçalhos de `tabela` é CSS**,
 *   e não está na string: escrevê-la aqui dobrava a decisão em dois lugares.
 */
export const APOSTAS_PT: Molde<typeof APOSTAS> = {
  escopo: (p: Periodo, intervalo: string): Trecho[] => [
    p.agregado ? "Lista cronológica ao longo de " : "Lista cronológica em ",
    { forte: p.nome },
    intervalo ? ` (${intervalo})` : "",
    ".",
  ],

  csv: {
    rotulo: "Baixar CSV",
    titulo: (quantas: number) =>
      quantas === 1
        ? "Baixe a 1 aposta do filtro, para abrir no Excel ou no Google Sheets"
        : `Baixe as ${formatarInteiro(quantas, NUMEROS_PT)} apostas do filtro, para abrir ` +
          "no Excel ou no Google Sheets",
  },

  vista: {
    aria: "Modo de exibição",
    cartoes: "Ver em cartões",
    tabela: "Ver em tabela",
  },

  resumo: {
    lucro: "Lucro do filtro",
    greenRed: "Green / Red",
    acerto: "Taxa de acerto",
    roi: "ROI do filtro",
    voids: (voids: string) => ` · ${voids} anuladas`,
    oddMedia: (odd: string) => `odd média ${odd}`,
    semValor: "—",
  },

  busca: {
    rotulo: "Buscar apostas",
    // As quatro palavras são os quatro campos que o índice concatena, na mesma
    // ordem: partida, tip, casa e tipster. "mercado" está no lugar de "tip"
    // porque é isso que a pessoa digita, e é o que o inglês também faz.
    dica: "Busque partida, mercado, casa, tipster...",
  },

  resultado: {
    aria: "Filtrar por resultado",
    rotulos: {
      TODAS: "Todas",
      GREEN: "Green",
      RED: "Red",
      VOID: "Anulada",
      PENDENTE: "Pendente",
    },
  },

  filtros: {
    // A concordância de gênero volta a ser gramática: "Todos os Esportes"
    // contra "Todas as Casas". É a razão pela qual as três entradas eram
    // frases inteiras, e em português ela está viva outra vez.
    esportes: {
      vazio: "Todos os Esportes",
      substantivo: "esportes",
    },
    casas: {
      vazio: "Todas as Casas",
      substantivo: "casas",
    },
    adms: {
      vazio: "Todos os Tipsters",
      substantivo: "tipsters",
    },
  },

  odd: {
    aria: "Filtrar por faixa de odd",
    rotulo: "Odd:",
    /**
     * O decimal aqui é **vírgula**, e segue `localeDosNumeros("pt")`.
     *
     * Era ponto, pela decisão de `GLOSSARIO.md:402-404` — que valia enquanto
     * `pt-BR` não era locale de ninguém, e a odd ao lado saía sempre com
     * ponto. Com o português publicado, `formatarDecimal(1.8, "pt")` escreve
     * `1,80`, e o ponto passou a ser o sinal que discorda.
     */
    faixas: {
      TODAS: "Todas",
      BAIXA: "< 1,8",
      MEDIA: "1,8 – 3,0",
      ALTA: "> 3,0",
    },
  },

  dias: {
    expandir: "Abrir todos",
    recolher: "Fechar todos",
    contagem: (apostas: number) =>
      `(${contagem(apostas, "aposta", "apostas", NUMEROS_PT)})`,
  },

  vazio: {
    naAba: (p: Periodo) =>
      p.agregado
        ? "Nenhuma aposta registrada ao longo de todos os meses."
        : `Nenhuma aposta registrada em ${p.nome}.`,
    nosFiltros: "Nenhuma aposta corresponde aos filtros.",
  },

  linha: {
    aria: (d: { partida: string; tip: string }) => `Ver detalhes: ${d.partida}, ${d.tip}`,
    // A arroba e a odd, sem palavra nenhuma no meio: aponta para o inglês em
    // vez de copiar o corpo. Ver `controles.ts`, que faz o mesmo com dois.
    odd: APOSTAS.linha.odd,
    semLucro: "—",
  },

  tabela: {
    legenda: (p: Periodo) =>
      p.agregado
        ? "Apostas registradas ao longo de todos os meses"
        : `Apostas registradas em ${p.nome}`,

    data: "Data",
    esporte: "Esporte",
    partida: "Partida / Mercado",
    casa: "Casa",
    odd: "Odd",
    valor: "Valor",
    status: "Status",
    lucro: "Lucro",
  },

  mais: {
    rotulo: (quantas: number) => `Mostrar mais ${quantas}`,
    quantos: (d: { exibindo: string; total: string }) =>
      `Mostrando ${d.exibindo} de ${d.total} apostas`,
  },

  detalhe: {
    rotulo: (partida: string) => `Detalhes da aposta: ${partida}`,
    // `ID` é a mesma abreviatura nos dois idiomas, então a função é a mesma.
    id: APOSTAS.detalhe.id,
    fechar: "Fechar detalhes",

    partida: "Partida / Jogo",
    tip: "Mercado / Tip",

    odd: "Odd",
    valor: "Valor",
    lucro: "Lucro / Perda",
    semLucro: "—",

    esporte: "Esporte:",
    casa: "Casa:",
    adm: "Tipster:",
    data: "Data:",

    copiar: "Copiar tip",
    copiado: "Copiado!",

    fecharBotao: "Fechar",
  },
};

/** A tabela por idioma, e o porquê desta forma: ver `GLOSSARIO.md`. */
const APOSTAS_POR_IDIOMA = { en: APOSTAS, pt: APOSTAS_PT } satisfies Record<
  Idioma,
  Molde<typeof APOSTAS>
>;

/** O acessador: entrega o dicionário do idioma pedido. */
export function textoDasApostas(idioma: Idioma) {
  return APOSTAS_POR_IDIOMA[idioma];
}
