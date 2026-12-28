import type { Idioma } from "@/lib/caminhos";

/**
 * Formatação de número centralizada.
 *
 * ## A decisão mora aqui, e num lugar só
 *
 * `localeDosNumeros(idioma)` decide separador decimal, separador de milhar e
 * símbolo de moeda de tudo que o site **escreve**. Nenhum outro arquivo de
 * `src` escreve locale literal.
 *
 * O separador é **derivado** do locale, nunca escrito à mão: separador literal
 * ao lado de um nome de locale é a forma mais fácil de os dois discordarem.
 *
 * ## Por que o `toFixed` continua aqui, em vez de virar `Intl`
 *
 * Parece melhoria óbvia trocar os `toFixed` abaixo pelo `Intl`, que já segue o
 * locale. Medido antes de confiar: os dois arredondam diferente, porque o
 * `toFixed` enxerga a representação binária e o `Intl` não. `0,015` vira "0,01"
 * num e "0,02" no outro — 960 divergências em 200 mil valores.
 *
 * E não é caso de borda aqui: `stake.unidades` nasce de multiplicação crua em
 * `calculadora.ts` e `mediaDeApostasPorDia` de divisão crua em `risco.ts`, então
 * a troca mudaria dígito na tela da calculadora e do bloco de risco, sem nenhum
 * teste de hoje reclamar. Fica como está.
 *
 * Onde o valor **já chega arredondado** o `Intl` é seguro, e aí ele é usado:
 * `taxaDeAcerto` (stats.ts) devolve uma casa, e é o que `formatarTaxa` recebe.
 */

/**
 * O separador segue o **idioma da tela** — decidido em 18/12/2026, na #468.
 *
 * Era `en-US` fixo, e a escolha estava tomada por omissão em vez de escrita.
 * As duas saídas eram defensáveis: número fixo é copiável entre idiomas, e há
 * sites de dados que o fazem de propósito. Ficou a outra — quem lê um
 * parágrafo em português lê `11.771,29`, e não `11,771.29` no meio da frase.
 *
 * ## Por que o idioma é obrigatório, e não tem valor por omissão
 *
 * Com omissão, uma chamada que esquecesse o idioma continuaria a compilar e a
 * escrever no idioma padrão — calada.
 *
 * Dava para fechar isso por varredura: é o que `caminhos.test.ts` faz com
 * `caminho()`, onde uma prova mede **aridade** — chamada de um argumento só — e
 * outra apanha quem escreve `IDIOMA_PADRAO` para se calar. Funciona, e custa
 * uma prova por função: aqui seriam vinte e seis, cada uma a contar argumentos
 * de uma assinatura diferente, e nenhuma a dizer se o idioma passado é o certo.
 *
 * Obrigatório, o compilador dá a mesma garantia de graça e para todas de uma
 * vez — e foi ele que apontou cada chamada quando esta mudança entrou.
 *
 * O padrão vizinho é `nomeDaMoeda` em `moeda.ts`, que tem omissão — e tem
 * porque ali o custo de errar é uma palavra em inglês numa tela portuguesa,
 * não um número com o separador trocado.
 *
 * O custo foi pago: o seletor de unidade chamava `nomeDaMoeda(m)` com o idioma
 * à mão desde a primeira linha do componente, e nada ficava vermelho. A omissão
 * fica, porque a razão dela continua de pé; o que mudou na #646 é que deixou de
 * ser calada — `caminhos.test.ts` descobre pela assinatura quem tem omissão e
 * conta os argumentos de cada chamada. Era isto que a varredura de uma prova por
 * função custava caro demais para dar, e uma prova que descobre a família dá.
 *
 * ## Duas consequências medidas, que não são óbvias ao ler o nome do locale
 *
 * - **o `Intl` tira o espaço do símbolo.** `pt-BR` escreve `R$ 11.771,29`, com
 *   espaço duro; `en-US` escreve `R$11,771.29`, colado. Não é defeito e não se
 *   conserta à mão: quem desenhar `R$ ` com espaço próprio em algum canto passa
 *   a destoar dos cartões, e foi por isso que o eixo do /dashboard perdeu o
 *   dele;
 * - **a moeda continua `BRL`.** Este locale decide só como o número se
 *   escreve; qual moeda é é a #228.
 *
 * Até a #309 havia uma divergência de propósito: o painel-ponte falava
 * português de ponta a ponta, e o gerador dele fixava `pt-BR` no bundle. O
 * painel saiu, e com ele a única superfície que formatava número noutro locale.
 *
 * ## A tabela é exaustiva de propósito
 *
 * `Record<Idioma, string>` obriga a entrada no dia em que `IDIOMAS` crescer:
 * acrescentar `"pt"` à lista sem decidir o locale dele não compila. É a mesma
 * ideia da lista de moedas em `moeda.ts` — o tipo faz a pergunta antes de a
 * tela a fazer.
 */
const LOCALE_POR_IDIOMA: Record<Idioma, string> = {
  en: "en-US",
};

/**
 * O locale de quem pergunta coisa que **não** depende de locale.
 *
 * Quantas casas decimais uma moeda escreve sai do ISO 4217, não do idioma de
 * quem lê. Medido antes de confiar, em `en-US`, `pt-BR` e `es-419`: BRL dá 2
 * nos três, JPY dá 0 nos três. Por isso `casasDaMoeda` não pede idioma — pedir
 * seria espalhar um parâmetro que não muda resposta nenhuma.
 *
 * Qual locale se usa para perguntar é indiferente, e é por isso que esta linha
 * pode ser `en-US` sem escolher nada: ela não chega à tela.
 */
const LOCALE_PARA_PERGUNTA_ISO = LOCALE_POR_IDIOMA.en;

export function localeDosNumeros(idioma: Idioma): string {
  return LOCALE_POR_IDIOMA[idioma];
}

/**
 * O locale que os **campos** leem e escrevem, separado do de exibição de
 * propósito.
 *
 * Virar esta linha vira a leitura junto, e é a #222 que fez valer: antes, as
 * regras de `lerNumeroDigitado` estavam escritas à mão no corpo da função, e trocar
 * só o nome do locale deixaria a leitura mentindo em silêncio — quem digitasse
 * "10,000.00" teria o número lido como 10, sem aviso nenhum, porque a função
 * devolve valor válido em vez de `null`.
 *
 * Continua separado do de exibição, e vale dizer o que a separação **não** é:
 * ela não protege a leitura da planilha. Quem lê número da planilha é
 * `parseCurrency`, `parseUnidades` e `parseOdd`, em `linhas.ts`, e os três têm
 * o separador no corpo sem consultar constante nenhuma daqui. Esta constante
 * governa só o que o visitante **digita** — banca, investimento e unidade.
 *
 * A separação existe porque as duas decisões podem divergir de propósito: um
 * site em inglês com campo que aceita o jeito brasileiro de escrever é escolha
 * defensável. Nunca divergiram: as duas nasceram `pt-BR` na #132 e viraram
 * juntas para `en-US` na #224. A separação fica porque o dia em que divergirem
 * é o dia em que ter uma constante só custaria caro.
 */
export const LOCALE_DE_ENTRADA = "en-US";

/**
 * A moeda do grupo, e o padrão de tudo que escreve dinheiro.
 *
 * A planilha é em real e continua sendo: `VALOR_UNIDADE` é R$ 100,00 e
 * `parseCurrency` lê "R$ 150,00" da aba. O que a #228 vai decidir é outra
 * coisa — em que moeda o **visitante** lê o próprio dinheiro, que é dele e
 * não do grupo. Esta constante é o chão: enquanto ninguém escolher, é ela.
 */
export const MOEDA_PADRAO = "BRL";

/**
 * O separador decimal do locale, perguntado a ele: "1.1" sem os dígitos.
 *
 * Guardado por idioma porque é chamado em laço — o feed formata uma vez por
 * aposta — e porque `toLocaleString` constrói um formatador a cada chamada.
 */
const DECIMAL_POR_IDIOMA = new Map<Idioma, string>();

function decimalDe(idioma: Idioma): string {
  const guardado = DECIMAL_POR_IDIOMA.get(idioma);
  if (guardado !== undefined) return guardado;
  const feito = (1.1).toLocaleString(localeDosNumeros(idioma)).replace(/\d/g, "");
  DECIMAL_POR_IDIOMA.set(idioma, feito);
  return feito;
}

/**
 * Quantas casas decimais esta moeda escreve — perguntado ao `Intl`, nunca
 * escrito à mão.
 *
 * Não é detalhe de formatação: é o que decide quando um valor **é zero na
 * tela**, e daí sai a cor. O iene não tem subunidade, então 0,4 imprime "¥0";
 * o dinar do Bahrein tem três casas, e 0,004 imprime "BHD 0.004", que é ganho
 * de verdade. Uma régua de centavo para as duas erra nos dois sentidos — pinta
 * de verde um zero num caso e de cinza um ganho no outro.
 *
 * Medido: BRL 2, USD 2, EUR 2, GBP 2, JPY 0, KRW 0, CLP 0, VND 0, ISK 0,
 * BHD 3. Tabela à mão envelheceria; o `Intl` já sabe.
 */
const CASAS_POR_MOEDA = new Map<string, number>();

export function casasDaMoeda(moeda: string = MOEDA_PADRAO): number {
  const guardado = CASAS_POR_MOEDA.get(moeda);
  if (guardado !== undefined) return guardado;
  // O tipo diz `number | undefined` porque a opção é opcional na ENTRADA; com
  // `style: "currency"` o CLDR sempre resolve uma. O `?? 2` é o padrão do
  // próprio ISO 4217 para moeda desconhecida, e é o que o `Intl` usaria.
  const casas =
    new Intl.NumberFormat(LOCALE_PARA_PERGUNTA_ISO, {
      style: "currency",
      currency: moeda,
    }).resolvedOptions().maximumFractionDigits ?? 2;
  CASAS_POR_MOEDA.set(moeda, casas);
  return casas;
}

/**
 * Os formatadores, um por moeda, construídos na primeira vez e guardados.
 *
 * Antes eram duas constantes de módulo, porque só havia uma moeda. Construir
 * um `Intl.NumberFormat` a cada chamada custaria caro nas listas — o feed
 * formata uma vez por aposta —, e são objetos sem estado: dá para guardar.
 */
const DINHEIRO = new Map<string, Intl.NumberFormat>();
const DINHEIRO_COM_SINAL = new Map<string, Intl.NumberFormat>();

/**
 * A chave do cache leva o idioma, e não só a moeda.
 *
 * Com a chave só na moeda, a primeira tela a formatar BRL decidiria o
 * separador de todas as outras até o processo reiniciar — no servidor isso
 * atravessa visitantes. É o tipo de defeito que não aparece em tela nenhuma
 * enquanto houver um idioma só.
 */
function chaveDe(idioma: Idioma, moeda: string): string {
  return `${idioma}|${moeda}`;
}

function formatadorDe(
  moeda: string,
  comSinal: boolean,
  idioma: Idioma
): Intl.NumberFormat {
  const cache = comSinal ? DINHEIRO_COM_SINAL : DINHEIRO;
  const chave = chaveDe(idioma, moeda);
  const guardado = cache.get(chave);
  if (guardado) return guardado;
  const feito = new Intl.NumberFormat(localeDosNumeros(idioma), {
    style: "currency",
    currency: moeda,
    ...(comSinal ? { signDisplay: "exceptZero" as const } : {}),
  });
  cache.set(chave, feito);
  return feito;
}

/** 9.22 -> "R$9.22"  ·  (9.22, "JPY") -> "¥9" */
export function formatarReais(
  valor: number,
  idioma: Idioma,
  moeda: string = MOEDA_PADRAO
): string {
  return formatadorDe(moeda, false, idioma).format(valor);
}

/**
 * 9.22 -> "+R$9.22"  ·  -9.22 -> "-R$9.22"  ·  0 -> "R$0.00"
 *
 * Zero sai sem sinal. Com `signDisplay: "always"`, o dia só com apostas
 * pendentes aparecia no feed como "+R$ 0,00", que se lê como lucro, e um zero
 * negativo de soma de ponto flutuante sairia "-R$ 0,00". `exceptZero` decide
 * depois de arredondar: -0,001 também vira "R$ 0,00".
 */
export function formatarReaisComSinal(
  valor: number,
  idioma: Idioma,
  moeda: string = MOEDA_PADRAO
): string {
  return formatadorDe(moeda, true, idioma).format(valor);
}

/**
 * Os mesmos formatos, para os números animados (`NumeroAnimado`), que recebem
 * as opções do `Intl` em vez de texto pronto.
 *
 * ROI com duas casas e taxa de acerto com uma, sempre: sem o mínimo, um ROI de
 * 5,10% aparecia "+5,1%" no cartão e "+5,10%" na tabela logo abaixo.
 *
 * ## Por que este é função e os outros três são constantes
 *
 * Porque é o único que carrega moeda. Era `const` com `MOEDA_PADRAO` dentro, e
 * foi o último lugar do site a continuar em real depois do seletor: o número
 * grande dos cartões não passa pelas funções de formatar — ele rola até o
 * valor e recebe as opções cruas —, então os KPIs seguiriam em R$ com a tela
 * inteira em euro. É o mesmo defeito que a #186 teve na primeira versão, com
 * unidade no lugar de moeda.
 *
 * O `as const` é o que mantém o tipo estreito o bastante para o `NumeroAnimado`
 * (ver o comentário em `useUnidade.tsx`): `Intl.NumberFormatOptions` inteiro
 * não encaixa, porque o `notation` dele é mais largo que o do componente.
 */
export function formatoReaisComSinal(moeda: string = MOEDA_PADRAO) {
  return {
    style: "currency",
    currency: moeda,
    signDisplay: "exceptZero",
  } as const satisfies Intl.NumberFormatOptions;
}

/**
 * O par do `formatoReaisComSinal` para unidade, no `NumeroAnimado`.
 *
 * Sem `style: "currency"`, porque unidade não é moeda: o "u" entra como
 * `suffix` do componente, do mesmo jeito que o "%" do ROI. As duas casas
 * fixas mantêm o número do cartão estável enquanto ele rola.
 */
export const FORMATO_UNIDADE_COM_SINAL = {
  signDisplay: "exceptZero",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
} as const satisfies Intl.NumberFormatOptions;

export const FORMATO_ROI = {
  signDisplay: "exceptZero",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
} as const satisfies Intl.NumberFormatOptions;

export const FORMATO_TAXA = {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
} as const satisfies Intl.NumberFormatOptions;

/**
 * A cor de um resultado: verde acima de zero, vermelho abaixo, neutro no zero.
 *
 * Zero não é ganho nem perda. Espalhado como `valor >= 0 ? verde : vermelho`,
 * ele saía verde em toda lista do site — a casa que só tem aposta pendente, o
 * adm que empatou, o mês em andamento.
 */
export function corDoValor(valor: number): string {
  if (ehZero(valor)) return "text-[var(--text)]";
  return valor > 0 ? "text-[var(--green)]" : "text-[var(--red)]";
}

/**
 * A mesma regra de `corDoValor` para quem pinta por atributo, e não por classe:
 * o SVG do gráfico, que preenche com `fill` e `stroke`.
 *
 * O neutro aqui é `--text-3`, não `--text`: é o cinza das marcas desenhadas, o
 * mesmo da barra zerada em Estatísticas e Histórico. Para texto, `corDoValor`.
 */
export function varDoValor(valor: number): string {
  if (ehZero(valor)) return "var(--text-3)";
  return valor > 0 ? "var(--green)" : "var(--red)";
}

const PORCENTAGEM = new Map<Idioma, Intl.NumberFormat>();

/** "+9.69%", "-9.17%" e "0.00%" — o zero sem sinal, como nos reais. */
export function formatarPorcentagem(valor: number, idioma: Idioma): string {
  let feito = PORCENTAGEM.get(idioma);
  if (!feito) {
    feito = new Intl.NumberFormat(localeDosNumeros(idioma), FORMATO_ROI);
    PORCENTAGEM.set(idioma, feito);
  }
  return `${feito.format(valor)}%`;
}

const TAXA = new Map<Idioma, Intl.NumberFormat>();

/**
 * 68.2 -> "68.2%". O mesmo `FORMATO_TAXA` do KPI animado, para o número da
 * tabela e o do cartão não discordarem na primeira casa.
 *
 * Aqui o `Intl` é seguro, ao contrário do resto do arquivo: `taxaDeAcerto`
 * (stats.ts) já devolve o valor com uma casa, então não sobra meio caminho para
 * arredondar de novo. Conferido contra o `toFixed(1)` que estava espalhado pelas
 * telas, em 160.801 combinações de green e red: nenhuma divergência.
 */
export function formatarTaxa(valor: number, idioma: Idioma): string {
  let feito = TAXA.get(idioma);
  if (!feito) {
    feito = new Intl.NumberFormat(localeDosNumeros(idioma), FORMATO_TAXA);
    TAXA.set(idioma, feito);
  }
  return `${feito.format(valor)}%`;
}

/**
 * Decimal sem separador de milhar, com o arredondamento do `toFixed` — que é o
 * que a tela já mostrava. `(1.4, 1)` -> "1.4", `(2, 2)` -> "2.00".
 *
 * É o **único** lugar do módulo que escreve o separador, e ele vem de
 * `decimalDe(idioma)`.
 */
export function formatarDecimal(valor: number, idioma: Idioma, casas = 2): string {
  return valor.toFixed(casas).replace(".", decimalDe(idioma));
}

/**
 * Quantas casas a odd pede: três quando a terceira existe, duas quando não.
 *
 * É regra de domínio, sem separador dentro — e é o que deixa a tela e o CSV
 * compartilharem a decisão sem compartilharem o locale. O CSV sai em formato
 * de Excel brasileiro por motivo próprio (ver csv.ts) e não pode virar de
 * carona com a página.
 */
export function casasDaOdd(odd: number): 2 | 3 {
  return odd.toFixed(3).endsWith("0") ? 2 : 3;
}

/**
 * O valor é zero **depois de arredondado para o que a tela mostra**?
 *
 * Para a cor: zero não é ganho nem perda. O dia só com pendentes saía verde.
 *
 * ## Por que o parâmetro é a casa, e não a moeda
 *
 * A pergunta que decide a cor não é "que moeda é esta", é "quantas casas vão
 * ser impressas" — e quem chama isto com **unidade** não tem moeda nenhuma:
 * `ehZero(stats.totalUnidades)`, `ehZero(adm.lucroUnidades)`. Unidade sempre
 * sai com duas casas, que é o padrão daqui; dinheiro pergunta à moeda, com
 * `casasDaMoeda`.
 *
 * O limiar é meia unidade da última casa, que é onde o arredondamento vira:
 * 0,005 com duas casas, 0,5 com nenhuma, 0,0005 com três. Com o centavo
 * cravado, o iene pintava de verde um valor que imprime "¥0", e o dinar
 * pintava de cinza um "BHD 0.004" que é ganho de verdade.
 */
export function ehZero(valor: number, casas = 2): boolean {
  return Math.abs(valor) < 0.5 * 10 ** -casas;
}

/**
 * Arredonda para o que a tela vai mostrar, antes de qualquer conta seguir.
 *
 * O par de `ehZero`, e pelo mesmo motivo: a conversão para a banca de quem lê
 * fixava duas casas (`toFixed(2)`), o que inventa uma casa em iene e **come**
 * uma em dinar — um lucro de 2,5u a 0,25 BHD saía `BHD 0.010` onde o certo é
 * `BHD 0.006`. Num site cuja promessa é bater com a planilha, isso é defeito
 * e não arredondamento.
 */
export function arredondarPara(valor: number, casas = 2): number {
  return Number.parseFloat(valor.toFixed(casas));
}

const INTEIRO = new Map<Idioma, Intl.NumberFormat>();

/**
 * Contagem inteira com separador de milhar.
 *
 * Os valores em real já saíam pelo Intl, mas as contagens iam cruas ao lado
 * deles: a home mostrava "+R$ 39.867,60" e, no mesmo cartão, "1970 green".
 */
export function formatarInteiro(valor: number, idioma: Idioma): string {
  let feito = INTEIRO.get(idioma);
  if (!feito) {
    feito = new Intl.NumberFormat(localeDosNumeros(idioma), {
      maximumFractionDigits: 0,
    });
    INTEIRO.set(idioma, feito);
  }
  return feito.format(valor);
}

/**
 * Quantos dígitos inteiros a unidade pode ter.
 *
 * Era `UNIDADE_MAXIMA = 1_000_000`, um número escolhido por parecer redondo. A
 * #240 trocou o critério: o teto passou a ser sobre os **dígitos**, porque é
 * isso que o teto sempre protegeu — a largura do KPI no cartão — e porque um
 * teto em valor não tem como ser justo entre moedas sem uma cotação que o site
 * não tem e não deve ter (#228).
 *
 * ## De onde vem o 7
 *
 * Três medições. A prova em `format.test.ts` refaz **as duas primeiras** a
 * cada rodada, a partir de `DEGRAUS_*`, `MIOLO_DO_CARTAO`,
 * `FOLGA_DE_RENDERIZACAO` e `MOEDAS`: se a geometria do cartão, a folga ou a
 * lista de moedas mudar, ela reprova em vez de deixar este número virar lenda.
 *
 * A terceira — a reserva de 4 dígitos — é juízo meu, não medição, e nada a
 * cobra: é uma aposta sobre quanto o agregado ainda vai crescer, e nenhuma
 * prova desta suíte vê a planilha de produção. O que a sustenta está no ponto
 * 3, e é a distância até lá que a torna barata de errar para o lado seguro.
 *
 * 1. **A superfície mais estreita é o cartão largo**, não o compacto: 10,5274
 *    em contra 10,9778, medidos no último degrau de cada família com os 5% de
 *    `FOLGA_DE_RENDERIZACAO` já descontados. Vale dizê-lo porque a intuição
 *    erra — "compacto" descreve a família, não o espaço que sobra.
 * 2. **A moeda mais larga das 37 é a MYR**, que o `Intl` escreve por código e
 *    não por símbolo. Nela o produto cabe com 11 dígitos inteiros (10,2740 em)
 *    e estoura com 12 (10,7810).
 * 3. **O agregado leva 4 desses 11.** Quem multiplica a unidade é o lucro
 *    consolidado, e não o apostado: medido em 19/12/2026 em `/api/resumo`,
 *    `consolidado.unidades` é 617,02 em 10 414 apostas — três dígitos, a
 *    crescer uns 0,06 por aposta. Quatro dígitos cobrem até 9 999 unidades, uns
 *    **156 mil** registros acima de hoje — quinze vezes tudo o que a planilha
 *    acumulou desde que existe. É por essa distância que a reserva pode ser
 *    juízo e não medição: para ela apertar, o volume teria de mudar de escala,
 *    e isso não acontece sem alguém reparar.
 *
 * 11 − 4 = 7.
 */
const DIGITOS_DA_UNIDADE = 7;

/**
 * Maior unidade que o site aceita de quem digita: 9 999 999, **inteiro e igual
 * em todas as moedas**.
 *
 * Igual em todas por decisão do dono em 19/12/2026, sabendo o que isso custa: o
 * teto deixa de ser o mesmo *valor* entre moedas, mas continua a ser o mesmo
 * *número* — em dong ele vale uns quatrocentos dólares e em real uns dois
 * milhões. Igualar poder de compra exigiria cotação, que a #228 proibiu.
 *
 * Quatrocentos dólares é pouco, e é de propósito pouco: o teto antigo dava
 * quarenta, e era aí que ele recusava banca de gente real. A #240 tirou a
 * recusa absurda; não prometeu paridade.
 *
 * ## Por que inteiro, e não `10 ** DIGITOS_DA_UNIDADE - pisoDaUnidade(moeda)`
 *
 * Porque um teto com casas decimais quebraria a troca de moeda, em silêncio.
 * `unidadeNaFaixa` arredonda **antes** de medir, então 9 999 999,99 guardado em
 * real vira 10 000 000 ao passar para iene — acima de um teto de 9 999 999 — e
 * `useUnidade` troca a unidade pelo padrão sem avisar ninguém. Um teto inteiro
 * é representável na precisão de qualquer moeda, e nenhum arredondamento o
 * atravessa. É a mesma propriedade que o `1_000_000` de antes tinha de graça, e
 * que se perderia sem reparar.
 */
export const UNIDADE_MAXIMA = 10 ** DIGITOS_DA_UNIDADE - 1;

/**
 * O menor valor que a moeda escreve, e por isso o piso da unidade: um centavo
 * em real, **um iene** em iene, um milésimo em dinar.
 *
 * Era a constante `UNIDADE_MINIMA = 0.01`, que é o centavo do real e nada
 * mais. Em iene `formatarReais(0.01, idioma, "JPY")` é `"¥0"`, e a frase de
 * recusa do
 * campo de 1u passava a mandar "usar algo entre ¥0 e ¥1,000,000" — um piso de
 * zero, num campo que recusa zero.
 *
 * Mora aqui, e não em `moeda.ts` com a lista, por dois motivos: é derivado de
 * `casasDaMoeda`, que é deste arquivo, e `lerNumeroDigitado` o consome logo
 * abaixo — pôr no outro módulo poria os dois em ciclo.
 */
export function pisoDaUnidade(moeda: string = MOEDA_PADRAO): number {
  return 10 ** -casasDaMoeda(moeda);
}

/**
 * A faixa da unidade, num lugar só: `[piso da moeda, UNIDADE_MAXIMA]`.
 *
 * Privada de propósito. Quem vem de fora passa por `lerNumeroDigitado` (texto
 * digitado) ou por `unidadeNaFaixa` (número guardado), e os dois a aplicam em
 * momentos diferentes — ver o docblock de `unidadeNaFaixa`.
 */
function dentroDaFaixa(n: number, moeda: string): boolean {
  return Number.isFinite(n) && n >= pisoDaUnidade(moeda) && n <= UNIDADE_MAXIMA;
}

/**
 * A unidade que veio guardada, arredondada à casa da moeda — ou `null` se está
 * fora da faixa que o campo aceita (#243).
 *
 * ## Por que existe
 *
 * O `localStorage` não é digitado: é texto puro que qualquer pessoa com o
 * console aberto escreve, e que sobrevive a uma mudança de piso ou de teto. A
 * guarda do contexto era `Number.isFinite(n) && n > 0`, que deixava passar o
 * que o campo recusaria:
 *
 * | guardado | o campo | o estado, antes desta função |
 * | --- | --- | --- |
 * | `0.004` | recusa, abaixo do piso | aceitava; 1u valia meio centavo |
 * | `1e9` | recusa, acima do teto | aceitava; o KPI virava tira de dígitos |
 *
 * ## Por que arredonda ANTES de medir, e `lerNumeroDigitado` depois
 *
 * Não é descuido: são perguntas diferentes.
 *
 * `lerNumeroDigitado` responde "esta pessoa digitou um valor aceitável?", e
 * quem digita `0,006` em real digitou abaixo do centavo — recusar é dizer a
 * verdade, e a frase de recusa nomeia o piso.
 *
 * Aqui a pergunta é "este valor guardado é algum dos que o campo produz?". O
 * campo produz `arredondarPara(n, casas)`, e por isso a medição é sobre o
 * valor já arredondado. Em iene, `20.5` guardado vira `21`, que é exatamente o
 * que teria sido guardado se a pessoa tivesse digitado `20,5` no campo.
 *
 * Devolver o número arredondado, e não um booleano, é o que impede o estado de
 * guardar um valor que a tela ao lado imprime diferente — "três números para a
 * mesma unidade", que é o defeito que a #239 consertou no campo.
 */
export function unidadeNaFaixa(n: number, moeda: string = MOEDA_PADRAO): number | null {
  if (!Number.isFinite(n)) return null;
  const naMoeda = arredondarPara(n, casasDaMoeda(moeda));
  return dentroDaFaixa(naMoeda, moeda) ? naMoeda : null;
}

/**
 * O número que as frases usam para **mostrar** como se agrupa o milhar.
 *
 * É número, e não a string `"1,000"`, e a diferença é o ponto inteiro: quem
 * escreve a frase passa isto por `escreverUnidade`, que usa o mesmo
 * `LOCALE_DE_ENTRADA` que `lerNumeroDigitado` lê. A frase deixa de poder
 * discordar do campo.
 *
 * Nasceu porque discordou. A #218 traduziu "o ponto pode separar o milhar,
 * como em 1.000" para "a comma can separate thousands, as in 1,000" — inglês
 * correto, formato errado: a constante ainda era `pt-BR`, e quem seguisse a
 * instrução digitava `1,000` e tinha a banca lida como **1**, sem recusa e sem
 * aviso. A #224 virou a constante e tirou o exemplo da prosa no mesmo PR, para
 * não repetir o erro do outro lado.
 */
export const EXEMPLO_DE_MILHAR = 1000;

/**
 * Os dois separadores de um locale, perguntados a ele.
 *
 * Mesmo princípio do `decimalDe` lá em cima, e pela mesma razão: separador
 * literal ao lado de um nome de locale é a forma mais fácil de os dois
 * discordarem. A diferença é que quem **lê** precisa dos dois, e não de um —
 * precisa saber qual símbolo descartar como milhar e qual respeitar como
 * decimal, e eles trocam de papel entre `pt-BR` e `en-US`.
 *
 * `formatToParts` em vez de regex sobre o texto formatado: a amostra traz os
 * dois de uma vez, já etiquetados pelo próprio Intl.
 *
 * ## A amostra tem sete dígitos de propósito
 *
 * Com 1234,5 isto estaria errado em quinze locales. `es`, `it`, `pl`, `pt-PT`,
 * `bg`, `lv`, `et`, `hu`, `sl` e companhia têm `minimumGroupingDigits = 2`:
 * agrupam a partir de cinco dígitos, e escrevem 1234,5 **sem** separador. O
 * `formatToParts` não devolveria parte `group` nenhuma, `milhar` cairia em
 * `""`, e aí o leitor desmonta — `^-?\d+\d{1,2}$` passa a casar com qualquer
 * inteiro de dois ou três dígitos, e "250" vira 0,25. Cem vezes menor, em
 * silêncio, que é o modo de falha que esta issue existe para matar.
 *
 * 1234567,5 tem os dois nos quinze e nos dois daqui.
 */
export function separadoresDe(locale: string): { milhar: string; decimal: string } {
  const partes = new Intl.NumberFormat(locale).formatToParts(1234567.5);
  const achar = (tipo: Intl.NumberFormatPartTypes) =>
    partes.find((p) => p.type === tipo)?.value ?? "";
  return { milhar: achar("group"), decimal: achar("decimal") };
}

/**
 * O símbolo de uma moeda, perguntado ao `Intl`, e o par que o tira de volta.
 *
 * Os dois existem porque há dois lugares onde o site encosta no símbolo sem
 * estar formatando um número:
 *
 * - **a tela o desenha.** O campo de 1u o põe ao lado do número, e o eixo do
 *   gráfico o escreve colado ao valor (`src/texto/painel.ts`). Nenhum dos dois
 *   passa por `formatarReais`, porque nenhum dos dois está escrevendo uma
 *   quantia — um é adorno de campo, o outro é rótulo de eixo abreviado em "k".
 * - **o leitor o tira.** Como o campo o desenha, colar "R$ 20" de volta nele é
 *   o caso normal, não o estranho.
 *
 * Era um literal `R\$` no corpo de `lerNumeroDigitado`, e isso bastava
 * enquanto a moeda era uma só: quem lesse em euro e digitasse "€20" seria
 * **recusado**, porque o "€" não está no conjunto de permitidos e a função
 * devolve `null`.
 *
 * O símbolo sai do `Intl` pelo mesmo motivo que o separador sai do locale —
 * símbolo escrito à mão ao lado de um código de moeda é a forma mais fácil de
 * os dois discordarem. E ele não é só sinal: para mais da metade das moedas da
 * lista o símbolo **é** o próprio código ("SEK 1,500.50", "ZAR 1,500.50"), o
 * que torna qualquer suposição de um caractere errada.
 */
const SIMBOLO_POR_MOEDA = new Map<string, string>();

export function simboloDa(idioma: Idioma, moeda: string = MOEDA_PADRAO): string {
  const chave = chaveDe(idioma, moeda);
  const guardado = SIMBOLO_POR_MOEDA.get(chave);
  if (guardado !== undefined) return guardado;
  const simbolo =
    new Intl.NumberFormat(localeDosNumeros(idioma), {
      style: "currency",
      currency: moeda,
    })
      .formatToParts(0)
      .find((p) => p.type === "currency")?.value ?? "";
  SIMBOLO_POR_MOEDA.set(chave, simbolo);
  return simbolo;
}

/**
 * O que o `Intl` escreve **antes** do número, símbolo e espaço juntos.
 *
 * Existe porque `simboloDa` sozinho não basta para desenhar à mão: o eixo do
 * gráfico escreve "R$1.3k" colado, e isso combina com as moedas de sinal
 * ($, €, ¥, R$), que o `en-US` cola mesmo. Medido nas 37 da lista: **22**
 * levam espaço, porque o símbolo delas é o próprio código — "CHF 1,234.50",
 * "ZAR 1,234.50". Colar à mão escreveria "CHF1.3k" no eixo ao lado de cartões
 * com "CHF 11,771.29".
 *
 * Não serve ao `semSimbolo` logo abaixo, e é por isso que são duas funções: lá
 * o espaço já foi tirado do texto digitado, e procurar "CHF " num "CHF20"
 * colado não acharia nada.
 *
 * Pressupõe símbolo **à frente** do número, que é o que `en-US` faz em todas
 * as 37. Num locale que o ponha atrás — e há — o eixo precisa de outra forma,
 * não só de outro valor. Quem acrescentar idioma a `LOCALE_POR_IDIOMA` olha
 * para cá.
 */
const PREFIXO_POR_MOEDA = new Map<string, string>();

export function prefixoDeMoeda(idioma: Idioma, moeda: string = MOEDA_PADRAO): string {
  const chave = chaveDe(idioma, moeda);
  const guardado = PREFIXO_POR_MOEDA.get(chave);
  if (guardado !== undefined) return guardado;
  const partes = new Intl.NumberFormat(localeDosNumeros(idioma), {
    style: "currency",
    currency: moeda,
  }).formatToParts(0);
  const ondeComeca = partes.findIndex((p) => p.type === "integer");
  const prefixo = partes
    .slice(0, ondeComeca === -1 ? partes.length : ondeComeca)
    .map((p) => p.value)
    .join("");
  PREFIXO_POR_MOEDA.set(chave, prefixo);
  return prefixo;
}

function semSimbolo(texto: string, moeda: string, idioma: Idioma): string {
  const simbolo = simboloDa(idioma, moeda);
  return simbolo ? texto.split(simbolo).join("") : texto;
}

/** Separador vira trecho de regex: o ponto do `pt-BR` precisa de escape. */
const escaparParaRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Lê um número como quem digita no locale de entrada escreve.
 *
 * O campo de unidade só trocava vírgula por ponto e entregava a `parseFloat`.
 * Quem digitava **"1.000"**, pensando em mil reais, recebia **R$ 1,00** — e daí
 * em diante o site inteiro mostrava valores cem vezes menores, em silêncio, num
 * site cuja promessa é bater com a planilha.
 *
 * As regras, na ordem em que decidem — e nenhuma com símbolo escrito à mão:
 *
 * - tem o decimal do locale: ele manda, e o milhar antes dele cai fora
 *   ("1.500,50" → 1500.5 em pt-BR; "1,500.50" → 1500.5 em en-US)
 * - só o milhar, em grupos de três: milhar mesmo ("1.000" → 1000)
 * - um milhar solto, com uma ou duas casas: é decimal, porque é assim que sai
 *   de teclado de celular e de copiar-colar ("1.5", "12.34"). Em `pt-BR` isso é
 *   concessão, e em `en-US` é o caso normal — lá o ponto já é o decimal, e o
 *   ramo de cima o pega antes
 * - texto sem dígito, zero, negativo ou fora dos limites: `null`, e quem chamou
 *   decide o que fazer
 *
 * ## Por que o locale é parâmetro, e não só a constante
 *
 * Para a promessa ser demonstrável. O bloco de guarda de `format.test.ts`
 * registra que não dá para simular outro locale trocando constante do módulo
 * sob teste, e que inventar módulo só para isso seria desenhar o código em
 * função do teste. Aqui não é invenção: a função passou a **derivar** as regras
 * de um locale, então recebê-lo é a forma dela. O padrão é a constante, e
 * nenhum chamador de **produção** passa o locale — só o teste deste módulo, que
 * é justamente quem precisa do outro.
 *
 * Depois da #468 a ordem é `(texto, idioma, locale, moeda)`, e vale escrevê-la
 * porque errá-la **compila**: `lerNumeroDigitado(texto, idioma, moeda)` põe o
 * código da moeda onde vai o locale, `separadoresDe` cai na reserva e o símbolo
 * descartado passa a ser o do real em qualquer moeda — tudo sem uma queixa.
 *
 * O idioma é o **segundo** e a produção passa-o sempre: dele sai o símbolo a
 * descartar, que é o que a tela escreveu. A moeda é o **quarto**, e a produção
 * passa-a no campo de 1u e no de investimento da calculadora, porque dela saem
 * o símbolo e o piso a respeitar.
 *
 * O que sobra fora das três regras é malformado, e `parseFloat` decide, como
 * sempre decidiu. Em `pt-BR` esse resto ainda é útil — "1.2345" vale 1.2345 —,
 * em `en-US` é só lixo entrando.
 */
export function lerNumeroDigitado(
  texto: string,
  idioma: Idioma,
  locale: string = LOCALE_DE_ENTRADA,
  moeda: string = MOEDA_PADRAO
): number | null {
  const { milhar, decimal } = separadoresDe(locale);
  const limpo = semSimbolo(texto.replace(/\s/g, "").trim(), moeda, idioma);
  if (!/\d/.test(limpo)) return null;

  const permitidos = new Set([..."0123456789-", ...milhar, ...decimal]);
  if ([...limpo].some((c) => !permitidos.has(c))) return null;

  const m = escaparParaRegex(milhar);
  const semMilhar = milhar ? limpo.split(milhar).join("") : limpo;

  let normalizado: string;
  if (limpo.includes(decimal)) {
    normalizado = semMilhar.replace(decimal, ".");
  } else if (new RegExp(`^-?\\d{1,3}(${m}\\d{3})+$`).test(limpo)) {
    normalizado = semMilhar;
  } else if (new RegExp(`^-?\\d+${m}\\d{1,2}$`).test(limpo)) {
    normalizado = limpo.replace(milhar, ".");
  } else {
    normalizado = limpo;
  }

  const n = Number.parseFloat(normalizado);
  // O piso sai da moeda, e não do centavo: em iene o menor valor que existe é
  // 1, e aceitar 0,5 faria o campo guardar uma unidade que a tela ao lado
  // imprime arredondada — o campo dizendo "0.50" e a frase dizendo "¥1".
  if (!dentroDaFaixa(n, moeda)) return null;
  return n;
}

/**
 * O par de escrita do `lerNumeroDigitado`: escreve a unidade como se escreve
 * dinheiro, sem o "R$" que já está no campo. 1000 vira "1,000" e 1500.5 vira
 * "1,500.50" — e não "1,500.5", que parece valor pela metade.
 *
 * Mora aqui, e não no componente do campo, porque é o inverso exato da função
 * logo acima: as duas têm de virar juntas, e separadas uma esquece a outra.
 * Por isso lê `LOCALE_DE_ENTRADA`, e não o locale de exibição — e por isso
 * recebe o locale pelo mesmo caminho que ela, para a ida e volta poder ser
 * demonstrada nos dois.
 *
 * ## As casas também são parâmetro, e pela mesma razão que o piso
 *
 * O valor de 1u é uma quantia na moeda de quem lê, e em iene não existe meio
 * iene. Com as duas casas cravadas, escolher iene fazia o campo mostrar
 * "20.50" enquanto a frase ao lado — que passa por `formatarReais` — dizia
 * "¥21": o campo e a prosa discordando sobre o número que a própria pessoa
 * acabou de digitar.
 */
export function escreverUnidade(
  valor: number,
  locale: string = LOCALE_DE_ENTRADA,
  casas = 2
): string {
  return valor.toLocaleString(locale, {
    minimumFractionDigits: Number.isInteger(valor) ? 0 : casas,
    maximumFractionDigits: casas,
  });
}

/** 1.72 -> "1.72" */
export function formatarOdd(odd: number, idioma: Idioma): string {
  return formatarDecimal(odd, idioma, 2);
}

/**
 * Odd como a casa escreve: duas casas, ou três quando a terceira existe.
 * 2 -> "2.00", 1.875 -> "1.875", 1.85 -> "1.85". É a odd digitada na
 * calculadora, que aceita três casas: com duas, 1,875 viraria "1,88".
 */
export function formatarOddExata(odd: number, idioma: Idioma): string {
  return formatarDecimal(odd, idioma, casasDaOdd(odd));
}

/**
 * Odd justa, sempre com três casas: 2.7811 -> "2.781".
 *
 * É a régua contra a qual se compara a odd encontrada, que pode ter três
 * casas. Com duas, a odd justa de 2,781 aparecia como "2,78", e a tela dizia
 * "No value" para uma odd de 2,78 e, na mesma frase, "There's value in any odd
 * above 2,78".
 */
export function formatarOddJusta(odd: number, idioma: Idioma): string {
  return formatarDecimal(odd, idioma, 3);
}

/**
 * 2.5 -> "+2.50u"  ·  -1.25 -> "-1.25u"  ·  0 -> "0.00u", sem sinal, como nos reais.
 *
 * O zero é decidido por `ehZero`, e não comparando o texto contra "0,00" como
 * antes: ali o separador estava no **fluxo de controle**, não só na saída, e
 * bastava trocá-lo para o zero voltar a receber sinal — em silêncio, que é o
 * pior jeito de "zero não é lucro" quebrar. As duas regras coincidem hoje
 * (`abs.toFixed(2) === "0.00"` vale exatamente para `abs < 0,005`), então esta
 * troca não muda nada na tela; ela só tira o literal do caminho.
 */
export function formatarUnidades(unidades: number, idioma: Idioma): string {
  const tamanho = formatarDecimal(Math.abs(unidades), idioma, 2);
  if (ehZero(unidades)) return `${tamanho}u`;
  return `${unidades > 0 ? "+" : "-"}${tamanho}u`;
}

/**
 * -9.35 -> "9.35u": o tamanho, para ir ao lado de um valor em reais que já
 * leva o sinal e a cor. "-R$935.00 (-9.35u)" diria o sinal duas vezes.
 */
export function formatarUnidadesSemSinal(unidades: number, idioma: Idioma): string {
  return `${formatarDecimal(Math.abs(unidades), idioma, 2)}u`;
}

/**
 * -9.35 -> "-9.35u"; 9.35 -> "9.35u". O par de `formatarReais` para unidade.
 *
 * Diferente de `formatarUnidadesSemSinal`, que joga fora o sinal porque vai ao
 * lado de um valor que já o carrega: aqui o número aparece sozinho, e um lucro
 * negativo que saísse positivo seria o pior defeito possível numa tela de
 * resultado. Diferente também de `formatarUnidades`, que acrescenta "+" ao
 * positivo — isso é para onde o ganho precisa saltar, não para todo valor.
 */
export function formatarUnidadesSimples(unidades: number, idioma: Idioma): string {
  const tamanho = formatarDecimal(Math.abs(unidades), idioma, 2);
  if (ehZero(unidades) || unidades > 0) return `${tamanho}u`;
  return `-${tamanho}u`;
}

/**
 * A largura de cada glifo do número grande do cartão, em `em` da fonte.
 *
 * Medida em 15/12/2026 no site no ar, na fonte que o cartão usa de verdade — a
 * `DM Serif Display` 400 que `src/app/layout.tsx` carrega em `--font-serif` —,
 * glifo a glifo. `larguraDoValorEm` soma estas larguras e acrescenta
 * `ENTRELETRA` por caractere; conferido contra a medição do próprio DOM em seis
 * cadeias, o erro ficou em 0,005 em — 0,16 px no maior degrau.
 *
 * ## Por que tabela, e não contagem de caractere
 *
 * Porque nesta fonte os glifos não têm a mesma largura, nem perto. O `1` ocupa
 * 0,350 e o `4` ocupa 0,538, 54% a mais. O `%` ocupa 0,871, o `₩` ocupa 1,036 e
 * a vírgula ocupa 0,300. O `MX$` do peso mexicano ocupa 1,937 contra 1,160 do
 * `R$`.
 *
 * Contar caractere dava a `+MX$44,444.00` e a `+R$461,000.00` o mesmo tamanho:
 * treze. Na tela um tem 181,3 px e o outro 166,0, e o cartão mais estreito do
 * Painel tem 176,5 px de miolo — o primeiro estourava e o segundo não. Era esse
 * o defeito da #232, e o real nunca foi a moeda em que ele aparecia: das 37
 * moedas de `MOEDAS`, cinco combinações de moeda e ordem de grandeza passavam
 * da borda, e BRL não era nenhuma delas.
 *
 * ## O glifo que não está aqui
 *
 * `LARGURA_DESCONHECIDA` é o **maior** valor da tabela, e não a média: glifo
 * novo erra para o lado de encolher a fonte, que é feio, e não para o lado de
 * estourar o cartão, que é defeito. E a prova de cobertura em `format.test.ts`
 * reprova se alguma moeda de `MOEDAS` escrever glifo que não esteja aqui, em
 * qualquer ordem de grandeza — então a reserva é rede, não plano.
 *
 * O espaço é o **duro** (U+00A0), que é o único que o `Intl` escreve: moeda sem
 * símbolo próprio sai como `MYR\u00a0461.00`. Escrito com a sequência de escape
 * porque um U+00A0 cru no código é invisível para quem revisa.
 */
export const LARGURA_DO_GLIFO: Readonly<Record<string, number>> = {
  // Os dígitos, e eles sozinhos já variam 54%.
  "0": 0.502,
  "1": 0.35,
  "2": 0.532,
  "3": 0.532,
  "4": 0.538,
  "5": 0.532,
  "6": 0.53,
  "7": 0.489,
  "8": 0.502,
  "9": 0.532,
  // Sinal, separadores e sufixos.
  "+": 0.541,
  "-": 0.332,
  ".": 0.3,
  ",": 0.3,
  "%": 0.871,
  u: 0.567,
  // Os dois espaços. O `Intl` só escreve o duro; o normal está aqui porque a
  // função mede qualquer cadeia, e um glifo tão estreito caindo na reserva
  // (que é a mais larga da tabela) encolheria a fonte por nada.
  " ": 0.218,
  "\u00a0": 0.218,
  // Os símbolos de moeda que o `Intl` escreve em `en-US`.
  $: 0.532,
  "£": 0.532,
  "¥": 0.532,
  "€": 0.532,
  "₩": 1.0361,
  "₪": 0.8523,
  "₫": 0.5628,
  "₱": 0.6105,
  "₹": 0.5489,
  // As letras dos códigos de três letras (MYR, NOK, CHF…) e dos símbolos
  // compostos (MX$, CA$, NT$, NZ$, R$).
  A: 0.65,
  B: 0.598,
  C: 0.603,
  D: 0.648,
  E: 0.555,
  F: 0.538,
  G: 0.656,
  H: 0.691,
  I: 0.301,
  K: 0.654,
  L: 0.54,
  M: 0.791,
  N: 0.653,
  O: 0.67,
  P: 0.565,
  R: 0.628,
  S: 0.521,
  T: 0.627,
  U: 0.649,
  X: 0.614,
  Y: 0.59,
  Z: 0.56,
};

/** O maior valor da tabela: glifo novo encolhe a fonte, não estoura o cartão. */
const LARGURA_DESCONHECIDA = 1.0361;

/** O `tracking-tight` que todos os números grandes levam, em `em`. */
const ENTRELETRA = -0.025;

/**
 * Quanto o texto ocupa, em `em` da fonte em que for desenhado.
 *
 * Em `em` e não em px de propósito: o degrau multiplica isto pelo tamanho de
 * cada classe, e assim a mesma conta serve à base e ao `sm` sem repetir nada.
 */
export function larguraDoValorEm(texto: string): number {
  let soma = 0;
  let glifos = 0;
  for (const glifo of texto) {
    soma += LARGURA_DO_GLIFO[glifo] ?? LARGURA_DESCONHECIDA;
    glifos += 1;
  }
  // O Chrome aplica o `letter-spacing` depois de **todo** caractere, inclusive
  // o último; foi o que fechou o modelo com a medição do DOM na casa do milésimo.
  return soma + ENTRELETRA * glifos;
}

/** Um degrau: as duas classes, e quanto cada uma vale em px. */
type DegrauDoValor = {
  readonly classe: string;
  readonly base: number;
  readonly sm: number;
};

/**
 * Os degraus do cartão compacto, do maior para o menor.
 *
 * Compacto é o cartão de meia largura do celular, que no Painel vira um de
 * cinco colunas a partir de `xl` — é lá, e não no celular, que o miolo é mais
 * estreito.
 *
 * ## Por que este tem seis degraus e o largo tem quatro
 *
 * Porque a caixa é outra. Com nove dígitos inteiros numa moeda que o `Intl`
 * escreve por código de três letras — `+MYR\u00a0444,444,444.00` —, o texto dá
 * 9,04 em, e `text-base` no celular põe 135,6 px num miolo de 130. É alcançável:
 * o Painel tem "All Months" no seletor de mês, o consolidado anda na casa das
 * centenas de unidades e `UNIDADE_MAXIMA` deixa cada unidade valer 9 999 999
 * (era um milhão, antes de a #240 medir o teto em dígitos).
 *
 * No cartão largo o mesmo texto cabe de sobra — 296 px de miolo contra 130 —, e
 * um quinto degrau ali só encolheria fonte sem motivo.
 *
 * O sexto veio de `FOLGA_DE_RENDERIZACAO`: com 5% do miolo reservado, dez
 * dígitos inteiros em moeda de código já não cabem em `text-sm`.
 *
 * O último degrau continua a ser piso, não garantia: a partir de **11,56 em** o
 * texto passa da borda mesmo em `text-xs`. São treze dígitos inteiros em moeda
 * de código, e a prova exaustiva mostra que onze ainda cabem.
 */
export const DEGRAUS_COMPACTO: readonly DegrauDoValor[] = [
  { classe: "text-2xl sm:text-4xl", base: 22.5, sm: 33.75 },
  { classe: "text-xl sm:text-3xl", base: 18.75, sm: 28.125 },
  { classe: "text-lg sm:text-2xl", base: 16.875, sm: 22.5 },
  { classe: "text-base sm:text-xl", base: 15, sm: 18.75 },
  { classe: "text-sm sm:text-lg", base: 13.125, sm: 16.875 },
  { classe: "text-xs sm:text-base", base: 11.25, sm: 15 },
];

/**
 * Os degraus do cartão largo, o do Histórico, que nunca passa de quatro colunas.
 *
 * Cinco, e o quinto é recente: enquanto `MIOLO_DO_CARTAO.largo.sm` foi 234,5 px
 * — o cartão a 1280 px — quatro bastavam. Medido o ponto onde a família de
 * fato aperta (188,5 px, a 1024 px), o pior caso deixou de caber no quarto.
 *
 * O último degrau é piso, não garantia: a partir de 11,08 em o texto passa da
 * borda mesmo em `text-base`.
 */
export const DEGRAUS_LARGO: readonly DegrauDoValor[] = [
  { classe: "text-3xl sm:text-4xl", base: 28.125, sm: 33.75 },
  { classe: "text-2xl sm:text-3xl", base: 22.5, sm: 28.125 },
  { classe: "text-xl sm:text-2xl", base: 18.75, sm: 22.5 },
  { classe: "text-lg sm:text-xl", base: 16.875, sm: 18.75 },
  { classe: "text-base sm:text-lg", base: 15, sm: 16.875 },
];

/**
 * O miolo do cartão em px, medido no ponto mais **estreito** de cada família.
 *
 * Medido em 15/12/2026, com a raiz em 15 px (`src/app/globals.css`). A grade
 * inteira é em `rem` — `max-w-7xl`, `px-8`, `gap-4`, `p-5` —, então a razão
 * entre miolo e tamanho de fonte não depende da raiz; os px estão aqui porque
 * são o que se mede, não porque a conta precise deles.
 *
 * ## O ponto que aperta não é o que se olha primeiro
 *
 * Cada classe tem duas pontas: a da base (abaixo de 640 px) e a do `sm` (daí
 * para cima). O valor tem de ser o **menor** miolo de toda a faixa, e para o
 * `sm` isso não é a largura de secretária. Varrido na página de verdade:
 *
 * | viewport | Painel (compacto) | Histórico (largo) |
 * | -------: | ----------------: | ----------------: |
 * |      320 |           103     |         242,5     |
 * |      375 |           131     |         297,5     |
 * |      640 |           246,5   |         246,5     |
 * |     1023 |           438,5   |         438,5     |
 * | **1024** |           269,5   |     **188,5**     |
 * |     1100 |           207,5   |         207,5     |
 * |     1280 |       **176,5**   |         234,5     |
 * |     1536 |           176,5   |         234,5     |
 *
 * O Histórico passa a quatro colunas em `lg` (1024 px), mas `max-w-7xl` só
 * satura perto de 1200: entre os dois o cartão é bem mais estreito do que a
 * 1280. Medir só a 1280 dava 234,5 px e punha `text-3xl sm:text-4xl` num
 * cartão de 188,5 — 217 px de número numa caixa de 188, a passar da borda em
 * máquina nenhuma de exceção, só numa janela de 1024.
 *
 * | família  | onde aperta de fato                | medido   | aqui     |
 * | -------- | ----------------------------------- | -------- | -------- |
 * | compacto | Painel, cinco colunas, >= 1280 px   | 176,5 px | 176,5 px |
 * | compacto | Painel, duas colunas, 375 px        | 131 px   | 130 px   |
 * | largo    | Histórico, quatro colunas, 1024 px  | 188,5 px | 187 px   |
 * | largo    | Histórico, uma coluna, 375 px       | 297,5 px | 296 px   |
 *
 * ## O que a ponta da base promete, e a partir de onde
 *
 * A partir de `PISO_DE_LARGURA_PX`, e não abaixo — **decidido**, e não herdado.
 *
 * Entre 320 e 639 px a largura do cartão varia quase três vezes, e um número só
 * não pode descrever isso: a 320 px o compacto tem 103 px de miolo e o largo
 * 242,5. Com os valores do piso, o pior caso passa da borda a 320.
 *
 * Cobri-lo custaria um terceiro degrau de breakpoint nas duas famílias — dobrar
 * esta tabela e a de `DEGRAUS`, mais uma variante por degrau — ou, com um número
 * só, um degrau de fonte a menos em **todo** celular de 375 a 639 px para
 * servir um de 320. A #519 mediu os dois caminhos e o dono escolheu o piso, em
 * 17/12/2026.
 *
 * ## Por que os valores aqui ficam abaixo do medido
 *
 * Arredondamento. A largura da coluna sai fracionária e o `clientWidth` do
 * cartão volta inteiro; um px a menos (ou um e meio, no largo) tira a prova de
 * tela da casa do empate, onde ela ficaria intermitente sem defeito nenhum.
 */
/**
 * A largura mínima que o site se propõe a servir, em px (#519).
 *
 * Mora aqui porque é a ponta da base de `MIOLO_DO_CARTAO` que a promete: os 130
 * e os 296 ali abaixo foram medidos **nesta** largura, e abaixo dela o número
 * grande pode passar da borda do cartão.
 *
 * É uma constante, e não um número escrito em cada lugar, para a promessa ter um
 * só dono: `e2e/largura-do-valor.spec.ts` importa-a para medir exatamente no
 * piso, e o docblock acima aponta para ela em vez de a repetir. Duas contagens
 * datilografadas são duas coisas a apodrecer, e neste repitório isso já custou
 * treze frases erradas de uma vez (#513).
 *
 * Os 375 da tabela de medição logo acima continuam escritos à mão de propósito:
 * ali são o **registro de uma medição datada**, e não a promessa. Medição não
 * muda quando a promessa muda.
 */
export const PISO_DE_LARGURA_PX = 375;

/**
 * O furo da rosca de distribuição, medido (#522).
 *
 * O total de apostas no centro da rosca de `stats/page.tsx` é o único número
 * grande em `font-serif` do site que **não** passa por `tamanhoDoValor`, e a
 * classe dele é datilografada. Esta constante é o que faltava ao lado dela: a
 * medida do espaço, para a classe fixa deixar de ser afirmação sem conta.
 *
 * ## Por que não entra em `MIOLO_DO_CARTAO`
 *
 * Porque o furo **não varia com a largura da janela**, e as entradas daquela
 * tabela variam — é a razão de elas terem duas pontas, `base` e `sm`. O
 * contentor da rosca é `w-40 h-40 shrink-0` e o `viewBox` é fixo, então não há
 * nada que o encolha. Medido na página de verdade, em 17/12/2026: **150 px de
 * caixa a 320, 642, 1026 e 1536 px de viewport**, os quatro iguais.
 *
 * É também por isso que a classe fixa não tem par `sm:`, e estaria errada se
 * tivesse: as duas pontas dos degraus existem porque o cartão muda de largura, e
 * este não muda.
 *
 * ## O que é cada número
 *
 * `raioInternoPx` — a caixa tem 150 px e o `viewBox` 120 unidades, então a
 * escala é 1,25. O círculo é `r=48` com `strokeWidth=12`, e o traço monta
 * metade para cada lado: `(48 - 6) * 1,25 = 52,5`.
 *
 * `tintaAcimaDoCentroPx` — este **mede-se**, não se deriva. O número não está
 * no centro do furo: por baixo dele há o rótulo, e a coluna centra os dois
 * juntos. Medido no próprio lugar, com uma âncora de linha de base dentro do
 * `<span>` real: a tinta do dígito sobe até 20,14 px acima do centro do círculo.
 *
 * Reconstruir este valor a partir da posição do rótulo deu 36,20 px, e estava
 * errado por 16 — a caixa colapsada do `NumberFlow` não é a caixa de linha. Com
 * 36,20 a conta acusava defeito onde não há. Medir no lugar, e não deduzir da
 * vizinhança.
 */
export const FURO_DA_ROSCA = {
  raioInternoPx: 52.5,
  tintaAcimaDoCentroPx: 20.14,
  /** `text-3xl` com a raiz em 15 px. */
  tamanhoDaFontePx: 28.125,
} as const;

/**
 * A maior largura de texto que cabe no furo, em px (#522).
 *
 * A corda do círculo à altura onde a tinta do número mais se afasta do centro.
 * Não é o diâmetro: o número senta-se acima do centro, e ali o furo já estreitou.
 *
 * | cadeia      | largura  | canto até o centro | cabe |
 * | ----------- | -------: | -----------------: | ---- |
 * | `9,999`     |  64,76   |            38,13   | sim  |
 * | `10,249`    |  73,22   |            41,78   | sim  |
 * | `99,999`    |  79,03   |            44,35   | sim  |
 * | `999,999`   |  93,28   |            50,80   | sim  |
 * | `1,234,567` | 109,05   |            58,13   | **não** |
 *
 * Medido no site no ar em 17/12/2026, com a `DM Serif Display` carregada. O
 * grupo tinha **10 249** apostas nesse dia, com 10,72 px de folga, e o teto é
 * **999 999**: seis dígitos cabem, sete não.
 *
 * As larguras acima batem com `larguraDoValorEm` deste arquivo dentro de
 * **0,02 px** nas nove cadeias conferidas, e é por isso que a prova desta
 * constante pode usar a régua em vez de abrir um navegador.
 */
export const LARGURA_UTIL_DO_FURO_PX =
  2 *
  Math.sqrt(FURO_DA_ROSCA.raioInternoPx ** 2 - FURO_DA_ROSCA.tintaAcimaDoCentroPx ** 2);

export const MIOLO_DO_CARTAO = {
  compacto: { base: 130, sm: 176.5 },
  largo: { base: 296, sm: 187 },
} as const;

/**
 * A fração do miolo que o degrau se permite usar — reserva 5%, portanto.
 *
 * A mesma cadeia não mede igual em toda a parte. Medido em 15/12/2026, as oito
 * cadeias da prova de tela entre o Chrome em Windows e o do CI em Linux:
 *
 * | cadeia | Windows | Linux | |
 * | --- | ---: | ---: | ---: |
 * | `+CHF\u00a0461,000.00` | 151,75 | 157,56 | +3,8% |
 * | `+R$461.00` | 94,47 | 97,94 | +3,7% |
 * | `+MYR\u00a04,610,000.00` | 172,66 | 177,44 | +2,8% |
 * | `+12,212.95u` | 107,84 | 105,81 | **−1,9%** |
 * | `44.6%`, `1,663` | — | — | iguais |
 *
 * Dígito, vírgula e porcentagem batem; letra e símbolo de moeda não, e nem
 * sempre para o mesmo lado. Sem folga isto não era risco teórico: varrendo as
 * cadeias que os cartões desenham, o pior caso enchia **99,99%** do miolo do
 * compacto e 99,97% do largo, e 78 pares cartão-cadeia ficavam acima de 98,8%.
 * Décimos de px não sobrevivem a 3,8% noutra máquina.
 *
 * Cinco por cento cobre a maior diferença medida com alguma sobra, e é menos do
 * que os 8% a 13% que a fonte de reserva acrescenta, então a prova de tela
 * continua a conseguir distinguir "outra máquina" de "outra fonte".
 *
 * O preço é fonte um degrau menor em alguns casos. É o lado certo para errar:
 * número menor do que podia lê-se; número que sai do cartão, não.
 */
export const FOLGA_DE_RENDERIZACAO = 0.95;

/** O primeiro degrau que cabe nas duas pontas; o menor, se nenhum couber. */
function degrauQueCabe(
  degraus: readonly DegrauDoValor[],
  miolo: { readonly base: number; readonly sm: number },
  larguraEm: number
): string {
  const cabeBase = miolo.base * FOLGA_DE_RENDERIZACAO;
  const cabeSm = miolo.sm * FOLGA_DE_RENDERIZACAO;
  for (const degrau of degraus) {
    if (larguraEm * degrau.base <= cabeBase && larguraEm * degrau.sm <= cabeSm) {
      return degrau.classe;
    }
  }
  return degraus[degraus.length - 1].classe;
}

/**
 * A cadeia que o `NumeroAnimado` escreve, para um conjunto de props dele.
 *
 * O NumberFlow desenha algarismo por algarismo e não expõe o valor formatado,
 * mas passa pelo mesmo `Intl.NumberFormat` que esta função — então isto é o que
 * está na tela, caractere por caractere, e é também o que o `NumeroAnimado` põe
 * no `sr-only` para quem ouve.
 *
 * Existe para ter **uma** cadeia onde havia duas: a medida e a desenhada (#517).
 * Os padrões precisam ser os mesmos do `NumeroAnimado`, e é isso que a prova de
 * tela cobra, comparando a classe do cartão com o texto do `sr-only`.
 *
 * O tipo de `format` é `Intl.NumberFormatOptions`, mais largo do que o `Format`
 * do NumberFlow — que é o mesmo menos duas notações. O largo aceita o estreito,
 * e assim esta função não precisa importar o pacote da interface.
 */
export function cadeiaDoNumero({
  value,
  locales,
  format,
  prefix = "",
  suffix = "",
}: {
  value: number;
  locales: string;
  format?: Intl.NumberFormatOptions;
  prefix?: string;
  suffix?: string;
}): string {
  return `${prefix}${new Intl.NumberFormat(locales, format).format(value)}${suffix}`;
}

/**
 * Classe de tamanho para o número grande de um card de KPI.
 *
 * O cartão tem largura fixa e o valor cresce com a banca e com a moeda de quem
 * lê. Encolher a fonte conforme o texto cresce evita estouro sem quebrar linha
 * no meio de um valor monetário.
 *
 * A escolha é por **largura estimada**, não por contagem de caractere: a tabela
 * de `LARGURA_DO_GLIFO` diz quanto cada glifo ocupa, e o degrau é o primeiro
 * que cabe no miolo medido do cartão — nas duas pontas, a da base e a do `sm`,
 * porque as duas classes saem juntas.
 *
 * ## Chame pelo `ValorGrande`, não daqui
 *
 * O degrau vale para o texto que for **desenhado**. `String(n)` e
 * `formatarInteiro(n)` diferem pelos separadores de milhar, e um ROI positivo
 * ganha "+" só depois de passar pelo `Intl` — quem chamar com a cadeia crua
 * mede uma que ninguém vê. Foi o que aconteceu em quatro dos nove cartões
 * (#517): nenhuma cruzava um degrau nas ordens de grandeza que o site alcança,
 * então o defeito não aparecia, mas era sorte de magnitude.
 *
 * Esta seção já dizia isso antes da #517 e não impedia nada — descrever o
 * acordo não é o mesmo que o impor. Agora quem desenha número grande é o
 * `ValorGrande`, que recebe as props do número **uma vez** e tira delas tanto o
 * degrau quanto o que vai à tela, por `cadeiaDoNumero`. Duas cadeias deixam de
 * existir, e por isso não podem divergir.
 *
 * Chamar esta função direto de um componente é o caminho de volta ao defeito.
 *
 * ## O que o último degrau não promete
 *
 * Ele é piso, e não garantia: passada a largura do menor degrau, o texto sai da
 * borda. A prova exaustiva de `format.test.ts` varre as 37 moedas de `MOEDAS`
 * até onze dígitos inteiros e mostra que nada chega lá.
 */
export function tamanhoDoValor(texto: string, compacto = false): string {
  const largura = larguraDoValorEm(texto);
  return compacto
    ? degrauQueCabe(DEGRAUS_COMPACTO, MIOLO_DO_CARTAO.compacto, largura)
    : degrauQueCabe(DEGRAUS_LARGO, MIOLO_DO_CARTAO.largo, largura);
}

/**
 * Quanto tempo passou desde um ISO, em **degraus** — não em palavras. Alimenta
 * o selo de frescura do painel.
 *
 * A precisão é limitada pelo cache da API: o carimbo marca quando o servidor
 * montou a resposta, e ela vale até a leitura da planilha expirar (60 s). Por
 * isso o menor degrau é "agora" em vez de contar segundos, que daria falsa
 * precisão — e por isso "agora" não leva número.
 *
 * ## Por que degrau, e não a frase pronta
 *
 * Era `tempoRelativo`, e devolvia "há 3 min". Este arquivo **não** está na cerca
 * de `padroes.test.ts` e poderia importar `@/texto`, mas a seta que a #151
 * decidiu é `src/texto` → `src/lib` e nunca o contrário: a forma vale igual
 * dentro e fora da cerca justamente porque nunca escreve aquela importação.
 * As quatro palavras estão em `src/texto/painel.ts`, no `selo.desde`.
 *
 * O número sai cru, sem `formatarInteiro`, que é o que a tela já mostrava: os
 * minutos param em 59 e as horas em 23, e só os dias passariam de mil — depois
 * de quase três anos sem leitura, quando o selo já não é o problema.
 */
export type TempoDecorrido =
  | { degrau: "agora" }
  | { degrau: "minutos" | "horas" | "dias"; quanto: number };

export function tempoDecorrido(iso: string, agora: Date = new Date()): TempoDecorrido {
  const seg = Math.max(0, Math.floor((agora.getTime() - new Date(iso).getTime()) / 1000));
  if (seg < 90) return { degrau: "agora" };
  const min = Math.floor(seg / 60);
  if (min < 60) return { degrau: "minutos", quanto: min };
  const horas = Math.floor(min / 60);
  if (horas < 24) return { degrau: "horas", quanto: horas };
  return { degrau: "dias", quanto: Math.floor(horas / 24) };
}

/**
 * Reparte 100% entre os valores sem sobrar nem faltar ponto.
 *
 * Arredondar cada fatia por conta própria não fecha a conta: 305, 623, 107 e 64
 * de 1.099 apostas viravam 28 + 57 + 10 + 6 = **101%** na legenda da rosca.
 * Aqui cada fatia leva a parte inteira, e os pontos que sobram vão para quem
 * tem a maior fração descartada — o método do maior resto, que é o jeito
 * clássico de repartir cadeira em eleição pelo mesmo motivo.
 */
export function percentuaisRedondos(valores: readonly number[]): number[] {
  const total = valores.reduce((acc, v) => acc + v, 0);
  if (total <= 0) return valores.map(() => 0);

  const exatos = valores.map((v) => (v / total) * 100);
  const inteiros = exatos.map(Math.floor);
  let sobra = 100 - inteiros.reduce((acc, v) => acc + v, 0);

  const porResto = exatos
    .map((exato, i) => ({ i, resto: exato - Math.floor(exato) }))
    .sort((a, b) => b.resto - a.resto);

  for (let k = 0; sobra > 0 && k < porResto.length; k++, sobra--) {
    inteiros[porResto[k].i] += 1;
  }
  return inteiros;
}

/**
 * Os degraus em que o topo do eixo do gráfico abrevia (#272).
 *
 * `"exato"` escreve o número como ele é; os outros três dividem e ganham uma
 * letra, que mora em `src/texto/painel.ts` — aqui é a **comparação**, lá é o
 * que a pessoa lê. É a mesma fronteira de `padroes.ts`, e a mesma divisão que
 * a #274 fez com o catálogo de esportes.
 */
export type DegrauAbreviado = "milhar" | "milhao" | "bilhao";
export type DegrauDoEixo = DegrauAbreviado | "exato";

/** Quantas casas o rótulo abreviado escreve. Uma é o que faz "5.0M" caber. */
const CASAS_ABREVIADAS = 1;

/** A escada, do chão para cima. Cada degrau divide pelo próprio divisor. */
const ESCADA: ReadonlyArray<{ degrau: DegrauDoEixo; divisor: number }> = [
  { degrau: "exato", divisor: 1 },
  { degrau: "milhar", divisor: 1_000 },
  { degrau: "milhao", divisor: 1_000_000 },
  { degrau: "bilhao", divisor: 1_000_000_000 },
];

/**
 * Em que degrau o topo do eixo escreve, o número já dividido e as casas dele.
 *
 * ## A régua: sobe enquanto o que SERIA IMPRESSO não couber
 *
 * Não há limiar escrito à mão. A função divide, arredonda com as casas
 * daquele degrau e pergunta se o resultado cabe — menos de mil — e sobe
 * enquanto não couber. Os limiares de mil, um milhão e um bilhão saem disso
 * sozinhos, e não precisam ser mantidos em sincronia com nada.
 *
 * **Por que o arredondamento entra na conta.** Porque ele cruza o degrau.
 * `999.950 / 1000` são `999,95`, que impressos com uma casa viram **`1000.0`**
 * — e o eixo escrevia `R$1000.0k`, que é o próprio defeito desta issue com
 * outro número. Alcançável na tela: com o dado de demonstração, qualquer 1u
 * de R$ 199.241 a R$ 199.250 caía nele, todos abaixo do teto do campo.
 *
 * É a lição da #235 levada até o fim. Lá, o eixo comparava um número e
 * imprimia outro, e escrevia `0.0k u`; a correção foi comparar o mesmo número
 * que vai impresso. Só que "o número que vai impresso" é o **arredondado**, e
 * era essa metade que faltava.
 *
 * ## As casas saem junto, e de propósito
 *
 * Quem chama recebe `casas` e não escolhe: escolher de fora seria arredondar
 * com uma régua diferente da que decidiu o degrau, que é exatamente como o
 * defeito acima nasce. Exato escreve as casas que a tela pedir — duas em
 * unidade, nenhuma em dinheiro —, abreviado escreve uma.
 *
 * ## O sinal atravessa, por garantia e não por tela
 *
 * A comparação olha o módulo e a divisão preserva o sinal, então um valor
 * negativo abrevia igual e sai `-1.2M`. **Não é um estado que o painel
 * produza**: o topo do eixo é `maxVal = Math.max(VALOR_UNIDADE, ...profits)`
 * mais folga, e `VALOR_UNIDADE` é positivo, então nem com a curva inteira
 * abaixo de zero o topo fica negativo. Isto aqui é para a função não depender
 * de quem a chama — ela é de `lib/`, e `lib/` não sabe quem chama.
 *
 * ## A escada tem teto, e ele é o bilhão
 *
 * O laço para no último degrau mesmo quando o impresso não cabe: medido,
 * `1e12` sai como `1000.0` no degrau do bilhão, e `NaN` sai `NaN`. A promessa
 * de três dígitos vale abaixo de `1e12` — um trilhão —, e não acima.
 *
 * Não há degrau acima porque não há letra acima que se leia sem pensar: `T` e
 * `Q` não são isso. E não é alcançável na tela: o topo é o `yMax` da planilha
 * vezes o valor de 1u, e o campo de 1u tem teto de 9 999 999, então chegar a
 * `1e12` pediria cem mil unidades de banca — o consolidado anda em 617.
 */
export function degrauDoEixo(
  valor: number,
  casasDoExato: number
): { degrau: DegrauDoEixo; valor: number; casas: number } {
  const casasDe = (i: number) => (i === 0 ? casasDoExato : CASAS_ABREVIADAS);

  let i = 0;
  while (i < ESCADA.length - 1) {
    const impresso = Math.abs(Number((valor / ESCADA[i].divisor).toFixed(casasDe(i))));
    if (impresso < 1000) break;
    i += 1;
  }
  return {
    degrau: ESCADA[i].degrau,
    valor: valor / ESCADA[i].divisor,
    casas: casasDe(i),
  };
}
