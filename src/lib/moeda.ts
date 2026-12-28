import { IDIOMA_PADRAO, type Idioma } from "./caminhos";
import { MOEDA_PADRAO } from "./format";

/**
 * A moeda que o visitante escolhe, e a única porta por onde ela entra.
 *
 * ## Por que uma lista curada, se o `Intl` tem a dele
 *
 * `Intl.supportedValuesOf("currency")` existe e devolve a lista inteira do
 * CLDR, e é tentador usá-lo. Três motivos para não:
 *
 * 1. **Ele não dá tipo.** Devolve `string[]`, então `Moeda` seria `string` e
 *    `ehMoeda` não seria guarda de tipo nenhuma. É o `as const` daqui que faz
 *    o `tsc` recusar `formatarValor` com moeda que o seletor não oferece, e
 *    que faz o `<select>` ser exaustivo por construção.
 * 2. **O CLDR inteiro não é um menu.** Quem só quer dizer "euro" rolaria
 *    uma lista de mais de uma centena de linhas. Trinta e sete já é muito; o
 *    CLDR é uma tabela de referência disfarçada de controle.
 *
 *    O tamanho exato dessa lista não se escreve aqui de propósito (#528):
 *    ele vem da versão do ICU do runtime, muda numa atualização de Node sem
 *    ninguém tocar no repositório, e não há prova que o acuse. Era 162 em
 *    18/12/2026, e o argumento não precisa do número para se sustentar.
 * 3. **A lista decide o que o resto do código precisa aguentar** — e é o
 *    motivo que vale mais, porque é medido. Ver a seção seguinte.
 *
 * O `Intl` em si não ajuda a peneirar: ele aceita **qualquer** código de três
 * letras. Medido: `XYZ` não lança e formata `XYZ 1,234.50`, enquanto `US`,
 * `USDD`, `""` e `"123"` lançam `RangeError`. Enquanto a moeda era `const` no
 * código isso era impossível; a partir do seletor ela vem do `localStorage`,
 * que é do navegador — e um valor adulterado, truncado ou escrito por uma
 * versão futura do site **ou** enche todas as telas de lixo, ou derruba a
 * renderização inteira.
 *
 * ## As três classes de casa decimal, e por que a lista tem uma só
 *
 * O número de casas é sempre **derivado** de `casasDaMoeda`, nunca escrito à
 * mão (#237/#239). Mesmo assim, qual classe de moeda a lista oferece não é
 * indiferente:
 *
 * | casas | quantas no ISO | na lista | o que falta |
 * | --- | --- | --- | --- |
 * | 2 | a maioria | **as 30 daqui** | nada |
 * | 0 | 33 | **as 7 daqui** | nada |
 * | 3 | 6 (BHD, JOD, KWD, LYD, OMR, TND) | nenhuma | a cor, nos 57 sítios |
 *
 * **Zero casa** (iene, won, dong, peso chileno, peso colombiano, forint, rupia
 * indonésia) entrou na #268, depois de os dois defeitos que a seguravam
 * fecharem. Um era o CSV, que escrevia a escala do leitor com duas casas sob um
 * cabeçalho que diz real; a #242 fechou-o passando a moeda a `apostasParaCsv`,
 * que tira as casas de `casasDaMoeda` e escreve o código no cabeçalho. O outro
 * era a surebet, que arredondava ao centavo **do real** e imprimia três apostas
 * de `¥333` sem somar o `¥1,000` impresso ao lado; a #241 fechou-o passando as
 * casas a `calcularSurebet` e tirando os passos de `pisoDaUnidade`.
 *
 * As sete são 33 no ISO, e estas são as sete que alguém poderia querer: as
 * outras 26 são moedas de país em que o canal não tem público nenhum, e o
 * motivo de a lista ser curada vale para elas como vale para as 125 de duas
 * casas que também ficaram fora.
 *
 * O que a #268 **não** mudou, e vale saber antes de mexer: `UNIDADE_MAXIMA` é o
 * mesmo **número** em todas as moedas, não o mesmo valor. A #240 mediu-o em
 * dígitos e subiu-o de um milhão para 9 999 999, o que tirou a recusa sem
 * explicação que as moedas fracas sofriam — em dongue o teto era uns quarenta
 * dólares. Igualar poder de compra continua fora de alcance: exigiria cotação,
 * que a #228 proibiu.
 *
 * **Três casas** está de fora por uma propriedade medida na #239: os 57 pontos
 * de JSX que decidem zero e cor usam o padrão de duas casas, e isso só está
 * certo porque `converter` arredonda à casa da moeda antes. A propriedade vale
 * até duas casas e **cai na terceira** — quatro milésimos de dinar imprimem
 * ganho de verdade e a régua os chama de zero. Oferecer um dinar exige passar
 * as casas aos 57 sítios primeiro. Há teste dizendo isso em `format.test.ts`.
 *
 * ## A ordem não é alfabética no começo, e é de propósito
 *
 * As quatro primeiras são as do público do site (#218: inglês, fora do Brasil)
 * e a do grupo; o resto segue o código, que é o que a pessoa procura quando a
 * sua não está no topo. Alfabética do começo ao fim enterraria o dólar entre o
 * dirham e o peso.
 */
export const MOEDAS = [
  // O público do site, e a do grupo.
  "USD",
  "EUR",
  "GBP",
  "BRL",
  // Daqui em diante, pelo código.
  "AED",
  "ARS",
  "AUD",
  "CAD",
  "CHF",
  "CLP",
  "COP",
  "CZK",
  "DKK",
  "HUF",
  "IDR",
  "ILS",
  "INR",
  "JPY",
  "KES",
  "KRW",
  "MXN",
  "MYR",
  "NGN",
  "NOK",
  "NZD",
  "PEN",
  "PHP",
  "PLN",
  "RON",
  "SEK",
  "SGD",
  "THB",
  "TRY",
  "TWD",
  "UYU",
  "VND",
  "ZAR",
] as const;

/** Uma das moedas que o seletor oferece. */
export type Moeda = (typeof MOEDAS)[number];

/**
 * A guarda do valor que vem de fora, na forma que o resto do site já usa
 * (`ehGrupo`, `ehIdioma`): pergunta, não converte.
 */
export function ehMoeda(valor: unknown): valor is Moeda {
  return typeof valor === "string" && (MOEDAS as readonly string[]).includes(valor);
}

/**
 * O que o `localStorage` devolveu, virado em moeda — ou a do grupo.
 *
 * Volta ao padrão em silêncio, e não com aviso na tela, porque o caso real
 * disto não é adulteração: é a lista ter mudado entre duas visitas. Quem
 * escolheu uma moeda que saiu da lista não cometeu erro nenhum, e um aviso
 * sobre uma decisão nossa não ajudaria em nada.
 *
 * Recebe `string | null` porque é exatamente o que `getItem` devolve, e é
 * também por onde passa o `<select>`: o `onChange` entrega `string`, e é aqui
 * que ele vira `Moeda` — sem `as`, que é afirmação, não conferência.
 *
 * E o `return` é a trava de que a moeda do grupo está na lista: sem conversão
 * forçada, esta linha só compila enquanto `MOEDA_PADRAO` for uma das `MOEDAS`.
 * Trocar o padrão por um código de fora não passa do `tsc`.
 */
export function moedaGuardada(bruto: string | null): Moeda {
  return ehMoeda(bruto) ? bruto : MOEDA_PADRAO;
}

/**
 * O nome por extenso de uma moeda, perguntado ao `Intl`.
 *
 * Pelo mesmo motivo que o separador sai do locale e que as casas saem de
 * `casasDaMoeda`: trinta e sete nomes datilografados ao lado de trinta e sete
 * códigos são trinta e sete chances de os dois discordarem — e o `Intl` já os
 * tem.
 *
 * O locale é o **idioma da página**: nome de moeda é palavra, e palavra segue o
 * idioma de quem lê.
 *
 * O parâmetro tem omissão, ao contrário do dos formatadores de `format.ts`, e a
 * razão está escrita lá: aqui o custo de errar é uma palavra em inglês, e não um
 * número com o separador trocado. Isto já dizia que o arquivo "pede o idioma em
 * vez de o supor" enquanto a assinatura logo abaixo o supunha — e o custo
 * foi pago, porque o seletor de unidade chamou `nomeDaMoeda(m)` tendo o idioma à
 * mão. A omissão fica; o que a #646 lhe pôs foi cerca, em `caminhos.test.ts`,
 * que descobre pela assinatura quem a tem e conta os argumentos de cada chamada.
 *
 * Até a #468 isto era um contraste: o nome da moeda seguia o idioma e o
 * número seguia um locale fixo, e a distinção tinha de estar escrita porque
 * os dois davam o mesmo resultado em inglês. Agora o separador também segue
 * o idioma (`localeDosNumeros`, em `format.ts`), e o que resta é mais
 * simples: palavra e número saem do mesmo idioma, por caminhos diferentes
 * porque `Intl.DisplayNames` e `Intl.NumberFormat` são objetos diferentes.
 *
 * Só serve para quem está na lista: `Intl.DisplayNames` devolve o próprio
 * código quando não conhece (`XYZ` → `"XYZ"`), sem lançar, e é a lista que
 * impede isso de chegar à tela.
 */
const NOMES = new Map<Idioma, Intl.DisplayNames>();

export function nomeDaMoeda(moeda: Moeda, idioma: Idioma = IDIOMA_PADRAO): string {
  let nomes = NOMES.get(idioma);
  if (!nomes) {
    nomes = new Intl.DisplayNames([idioma], { type: "currency" });
    NOMES.set(idioma, nomes);
  }
  return nomes.of(moeda) ?? moeda;
}
