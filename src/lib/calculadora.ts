/**
 * As contas da calculadora de valor esperado (#71).
 *
 * Tudo aqui é função pura sobre número: a tela só lê os campos, chama estas
 * funções e desenha o resultado. É onde um engano vira conselho errado para
 * quem vai apostar, então cada conta tem teste ao lado.
 *
 * O método de tirar a margem é o proporcional: a margem da casa é repartida
 * entre os resultados na proporção da probabilidade de cada um. É o mais usado
 * e o mais simples de conferir à mão. Existem métodos que pesam mais a margem
 * nas zebras (Shin, potência); ficam de fora de propósito, porque mudam pouco
 * nos mercados de dois ou três resultados e deixariam a tela mais difícil.
 */

/** Maior odd que a calculadora aceita. Acima disto é quase sempre erro de digitação. */
const ODD_MAXIMA = 1000;

/**
 * Lê uma odd digitada: "1,85", "1.85" e "1.850" são todas 1,85.
 *
 * Não usa `lerNumeroDigitado` de propósito. Lá, "1.850" é mil oitocentos e cinquenta
 * (ponto de milhar), que é o certo para dinheiro e o errado para odd: casa de
 * aposta escreve odd com três casas, e quem cola "1.850" quer 1,85. Odd não
 * tem milhar, então aqui ponto e vírgula são sempre a vírgula decimal.
 *
 * Devolve `null` para o que não é odd: vazio, texto, mais de um separador, ou
 * valor fora de (1, ODD_MAXIMA]. Odd 1 não paga nada e não entra na conta.
 */
export function lerOdd(texto: string): number | null {
  const n = lerDecimal(texto);
  if (n === null || n <= 1 || n > ODD_MAXIMA) return null;
  return n;
}

/** Lê uma porcentagem digitada ("4,5", "4.5%"), entre 0 e 100 exclusive. */
export function lerPorcentagem(texto: string): number | null {
  const n = lerDecimal(texto.replace("%", ""));
  if (n === null || n <= 0 || n >= 100) return null;
  return n;
}

function lerDecimal(texto: string): number | null {
  const limpo = texto.trim().replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(limpo)) return null;
  const n = Number.parseFloat(limpo);
  return Number.isFinite(n) ? n : null;
}

/**
 * A margem da casa num mercado: quanto a soma das probabilidades implícitas
 * passa de 100%. Odds 1,90 e 1,90 somam 105,26%, então a margem é 5,26%.
 *
 * Em fração: 0,0526. Negativa quando as odds vêm de casas diferentes e somam
 * menos de 100% — é aí que existe surebet.
 */
export function margem(odds: readonly number[]): number {
  return odds.reduce((acc, o) => acc + 1 / o, 0) - 1;
}

/**
 * Probabilidade justa de cada resultado, sem a margem da casa.
 *
 * Proporcional: cada probabilidade implícita (1 / odd) é dividida pela soma de
 * todas. As justas somam exatamente 1.
 */
export function probabilidadesJustas(odds: readonly number[]): number[] {
  const soma = odds.reduce((acc, o) => acc + 1 / o, 0);
  return odds.map((o) => 1 / o / soma);
}

/**
 * Valor esperado de apostar numa odd, dada a probabilidade real do resultado,
 * em fração do valor apostado: 0,05 é ganhar, em média, 5 centavos por real.
 */
export function valorEsperado(odd: number, probabilidade: number): number {
  return odd * probabilidade - 1;
}

/**
 * Fração da banca que o critério de Kelly manda apostar, com Kelly inteiro.
 *
 * f = (p × odd − 1) / (odd − 1): o valor esperado dividido pelo lucro que a
 * odd paga por real. É a stake que mais faz a banca crescer no longo prazo,
 * desde que a probabilidade esteja certa. Aqui ela é estimada pela casa de
 * referência, e por isso a tela aplica só uma fração do Kelly.
 *
 * Zero quando não há valor esperado positivo: Kelly nunca manda apostar sem
 * valor.
 */
export function kelly(odd: number, probabilidade: number): number {
  const ev = valorEsperado(odd, probabilidade);
  return ev > 0 ? ev / (odd - 1) : 0;
}

/**
 * As frações de Kelly que a tela oferece. Um quarto é o padrão: Kelly inteiro
 * com probabilidade estimada faz a banca oscilar demais, e meio erro na
 * estimativa já transforma a stake certa em excesso.
 *
 * Só os valores. Os rótulos — "1/8", "1/4", "1/2", "Inteiro" — são texto de
 * interface, e moram em `src/texto/calculadora.ts`, num mapa indexado por este
 * valor (#151). A ordem é desta lista: é ela que a tela percorre, e é por isso
 * que o mapa de rótulos não tem ordem nenhuma.
 *
 * Acrescentar valor aqui sem acrescentar o rótulo não compila. Trocar um valor
 * por outro é que quebra calado: `ehFracaoDeKelly` passa a devolver `false`
 * para a fração que já estava guardada no navegador, a tela abre no padrão, e
 * não há erro nem teste vermelho. Valor novo entra; valor existente não muda.
 */
export const FRACOES_DE_KELLY = [0.125, 0.25, 0.5, 1] as const;

/** Uma das frações que a tela oferece. É a chave do mapa de rótulos. */
export type FracaoDeKelly = (typeof FRACOES_DE_KELLY)[number];

/**
 * O que veio do navegador é uma das frações que a tela oferece?
 *
 * Era um `some` escrito no componente, sobre o que o `localStorage` devolve.
 * Virou guarda de tipo porque a fração agora **indexa** o mapa de rótulos:
 * fração desconhecida não passa daqui, e quem cobra é o compilador. De carona,
 * morre o `?? ""` do ponto de chamada, que escrevia "Kelly " sem fração
 * nenhuma se a lista e o valor guardado discordassem.
 */
export function ehFracaoDeKelly(valor: unknown): valor is FracaoDeKelly {
  return (FRACOES_DE_KELLY as readonly unknown[]).includes(valor);
}

export const FRACAO_DE_KELLY_PADRAO: FracaoDeKelly = 0.25;

/** Banca de 100 unidades: 1u é 1% da banca, e a stake em unidades é a porcentagem. */
export const BANCA_PADRAO_EM_UNIDADES = 100;

/**
 * Stake acima de 5% da banca numa aposta só. Com um quarto de Kelly, isso pede
 * valor esperado de dois dígitos, que quase sempre é odd digitada errada ou
 * mercado que a casa ainda vai corrigir. A tela mostra, mas pede para conferir.
 */
export const STAKE_ALTA = 0.05;

export interface Stake {
  /** Kelly inteiro, em fração da banca. */
  kellyInteiro: number;
  /** A stake com a fração escolhida, em fração da banca: 0,0114 é 1,14%. */
  fracaoDaBanca: number;
  /** A mesma stake em unidades, numa banca do tamanho informado. */
  unidades: number;
}

/**
 * A stake recomendada: a fração escolhida do Kelly, em porcentagem da banca e
 * em unidades. Com a banca de 100u, 1,14% da banca são 1,14u.
 */
export function stakeDeKelly(
  odd: number,
  probabilidade: number,
  fracaoDeKelly: number,
  bancaEmUnidades: number
): Stake {
  const kellyInteiro = kelly(odd, probabilidade);
  const fracaoDaBanca = kellyInteiro * fracaoDeKelly;
  return { kellyInteiro, fracaoDaBanca, unidades: fracaoDaBanca * bancaEmUnidades };
}

export interface ResultadoOddJusta {
  /** Margem da casa de referência, em fração. */
  margem: number;
  /** Quanto a casa de referência devolve do apostado: 1 / (1 + margem). */
  payout: number;
  probabilidadeJusta: number;
  oddJusta: number;
  /** Valor esperado da odd encontrada, em fração. */
  valorEsperado: number;
}

/**
 * Modo "Odd justa": o mercado inteiro de uma casa de referência (a odd do
 * resultado analisado e as dos outros resultados) dá a probabilidade justa;
 * a odd encontrada em outra casa é comparada com ela.
 */
export function calcularOddJusta(
  analisada: number,
  contrarias: readonly number[],
  encontrada: number
): ResultadoOddJusta {
  const odds = [analisada, ...contrarias];
  const m = margem(odds);
  const probabilidadeJusta = probabilidadesJustas(odds)[0];
  return {
    margem: m,
    payout: 1 / (1 + m),
    probabilidadeJusta,
    oddJusta: 1 / probabilidadeJusta,
    valorEsperado: valorEsperado(encontrada, probabilidadeJusta),
  };
}

/**
 * Modo "Hold": quando só se conhece a odd de um lado e a margem que a casa
 * de referência costuma cobrar.
 *
 * É a mesma conta do modo "Odd justa", com a margem informada em vez de
 * calculada: a odd justa é a odd vezes (1 + margem). Por isso a margem que o
 * primeiro modo mostra pode ser digitada aqui e dá a mesma odd justa.
 */
export function calcularPorHold(
  oddBase: number,
  holdPorcentagem: number,
  encontrada: number
): Omit<ResultadoOddJusta, "payout" | "margem"> {
  const oddJusta = oddBase * (1 + holdPorcentagem / 100);
  const probabilidadeJusta = 1 / oddJusta;
  return {
    probabilidadeJusta,
    oddJusta,
    valorEsperado: valorEsperado(encontrada, probabilidadeJusta),
  };
}

interface ApostaDaSurebet {
  odd: number;
  /** Quanto apostar neste resultado, em reais, arredondado ao passo escolhido. */
  valor: number;
  /** Quanto volta se este resultado sair. */
  retorno: number;
}

export interface ResultadoSurebet {
  apostas: ApostaDaSurebet[];
  /** A soma das apostas. Com arredondamento, pode passar ou faltar do investimento. */
  investido: number;
  /** Menor retorno entre os resultados: é o que está garantido. */
  retornoGarantido: number;
  /** Retorno garantido menos o investido. Negativo quando não há surebet. */
  lucro: number;
  /** O lucro se sair o resultado de maior retorno. */
  lucroMaximo: number;
  /** Lucro sobre o investido, em fração. */
  roi: number;
  /** As odds somam menos de 100% de probabilidade: existe surebet no mercado. */
  existe: boolean;
  /** Existe, e as apostas arredondadas fecham com lucro. */
  ehSurebet: boolean;
}

/**
 * Os arredondamentos que a tela oferece para as apostas da surebet. Aposta
 * quebrada no centavo é o sinal mais óbvio de surebet para a casa; em quantia
 * redonda, ela passa por aposta comum, e o lucro encolhe um pouco.
 *
 * Só os valores, como em `FRACOES_DE_KELLY`: os rótulos estão no dicionário
 * (#151). Dos três, só o primeiro é palavra — "Cent" —, e os outros dois são
 * montados com o sinal da moeda que o visitante escolheu (#228): em real saem
 * "R$1" e "R$5", em franco suíço "CHF 1" e "CHF 5". Por isso não se citam
 * aqui; citá-los era citar o real, e esta constante não sabe de moeda nenhuma.
 *
 * E o menor passo ainda é o centavo **do real**, datilografado: em moeda sem
 * subunidade ele não arredonda nada, e três apostas de 333,33 iene imprimiriam
 * "¥333" sem somar o total ao lado. É a #241, e é o que mantém essas moedas
 * fora da lista do seletor por enquanto.
 *
 * O `passo` de `calcularSurebet` continua `number` de propósito: a conta
 * arredonda a qualquer passo, e esta lista é só a dos três que a tela oferece.
 * Estreitar o parâmetro misturaria a oferta da tela com a capacidade da conta.
 */
export const PASSOS_DA_SUREBET = [0.01, 1, 5] as const;

/** Um dos arredondamentos que a tela oferece. É a chave do mapa de rótulos. */
export type PassoDaSurebet = (typeof PASSOS_DA_SUREBET)[number];

/**
 * Modo "Surebet": divide o investimento entre todos os resultados, cada um em
 * uma casa, para o retorno ser o mesmo saia o que sair.
 *
 * O valor de cada resultado é proporcional a 1 / odd, arredondado ao `passo`
 * (centavo, a não ser que se peça outro). Arredondado, o retorno varia de um
 * resultado para outro; o garantido é o menor deles, e é esse que a tela
 * mostra como lucro.
 *
 * `existe` e `ehSurebet` são perguntas diferentes: as odds podem somar menos
 * de 100% e, ainda assim, o arredondamento comer o lucro inteiro.
 */
export function calcularSurebet(
  investimento: number,
  odds: readonly number[],
  passo = 0.01
): ResultadoSurebet {
  const soma = odds.reduce((acc, o) => acc + 1 / o, 0);
  const apostas = odds.map((odd) => {
    const valor = centavos(Math.round((investimento * (1 / odd)) / soma / passo) * passo);
    return { odd, valor, retorno: centavos(valor * odd) };
  });
  const investido = centavos(apostas.reduce((acc, a) => acc + a.valor, 0));
  const retornos = apostas.map((a) => a.retorno);
  const retornoGarantido = Math.min(...retornos);
  const lucro = centavos(retornoGarantido - investido);
  return {
    apostas,
    investido,
    retornoGarantido,
    lucro,
    lucroMaximo: centavos(Math.max(...retornos) - investido),
    roi: investido > 0 ? lucro / investido : 0,
    existe: soma < 1,
    ehSurebet: soma < 1 && lucro > 0,
  };
}

export interface SelecaoDaMultipla {
  analisada: number;
  contrarias: readonly number[];
}

export interface ResultadoMultipla {
  /** Odd justa de cada seleção, na ordem em que vieram. */
  oddsJustas: number[];
  oddJusta: number;
  probabilidadeJusta: number;
  valorEsperado: number;
}

/**
 * Modo "Múltiplas": a odd justa de cada seleção, como no modo "Odd justa",
 * multiplicadas, contra a odd que a casa paga pela múltipla.
 *
 * Multiplicar supõe seleções independentes, de jogos diferentes. Na mesma
 * partida (criar aposta) os resultados se puxam, e a conta deixa de valer —
 * a tela avisa.
 */
export function calcularMultipla(
  selecoes: readonly SelecaoDaMultipla[],
  oddMultipla: number
): ResultadoMultipla {
  const oddsJustas = selecoes.map(
    (s) => 1 / probabilidadesJustas([s.analisada, ...s.contrarias])[0]
  );
  const oddJusta = oddsJustas.reduce((acc, o) => acc * o, 1);
  const probabilidadeJusta = 1 / oddJusta;
  return {
    oddsJustas,
    oddJusta,
    probabilidadeJusta,
    valorEsperado: valorEsperado(oddMultipla, probabilidadeJusta),
  };
}

function centavos(valor: number): number {
  return Math.round(valor * 100) / 100;
}
