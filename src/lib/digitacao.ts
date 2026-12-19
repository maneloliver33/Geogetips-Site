import type { Idioma } from "@/lib/caminhos";
import { lerOdd, lerPorcentagem } from "./calculadora";
import {
  LOCALE_DE_ENTRADA,
  formatarOddExata,
  lerNumeroDigitado,
  separadoresDe,
} from "./format";

/**
 * O que se digita nos campos da calculadora, arrumado tecla a tecla (#82).
 *
 * Cada tipo de campo tem duas funções: a que limpa o texto enquanto a pessoa
 * digita, e a que o deixa no formato final quando ela sai do campo. A primeira
 * nunca muda o valor, só a escrita: o decimal vira o do locale, letra não
 * entra, e a
 * odd não passa de três casas. A segunda só age quando o valor é válido; o
 * que não é fica como está, para o aviso de erro apontar o que foi digitado.
 */

/**
 * Número decimal sem milhar: odd e porcentagem.
 *
 * Ponto e vírgula entram os dois e saem como o decimal do locale: odd não tem
 * milhar, nem porcentagem, então nenhum dos dois sinais pode significar
 * agrupamento aqui — e casa de aposta escreve "1.850" querendo 1,85, que é o
 * mesmo motivo de `lerOdd` aceitar os dois. Zero à esquerda sai ("01.85" →
 * "1.85"), e um decimal no começo ganha o zero (".5" → "0.5").
 *
 * ## Por que o sinal não é mais datilografado
 *
 * Era a vírgula, escrita à mão, e passou sem incomodar enquanto o site falava
 * português: teclar e sair do campo escreviam o mesmo sinal. Na #224
 * `LOCALE_DOS_NUMEROS` virou `en-US`, e `formatarOddExata` — que é quem monta
 * o texto de `oddAoSair` — passou a escrever "1.85" enquanto esta função
 * continuava montando "1,85" a cada tecla. A mesma odd com dois sinais
 * diferentes **dentro do mesmo campo**, trocando de um para o outro quando a
 * pessoa clicasse fora.
 *
 * E a suíte ficaria verde: as asserções de `digitacao.test.ts` só falavam do
 * lado de digitar, e as de `format.test.ts` só do lado de formatar. Nenhuma
 * das duas tinha como ver o desacordo. A trava que vê é a do fim de
 * `digitandoDecimal` no teste, que compara as duas pontas.
 */
export function digitandoDecimal(
  texto: string,
  casas: number,
  inteiros: number,
  locale: string = LOCALE_DE_ENTRADA
): string {
  const { decimal } = separadoresDe(locale);
  const permitidos = new Set([..."0123456789", ...decimal]);
  const s = [...texto.replace(/[.,]/g, decimal)]
    .filter((c) => permitidos.has(c))
    .join("");

  const i = s.indexOf(decimal);
  let inteira = (i === -1 ? s : s.slice(0, i))
    .replace(/^0+(?=\d)/, "")
    .slice(0, inteiros);
  if (i === -1) return inteira;
  if (inteira === "") inteira = "0";
  const fracao = [...s.slice(i + decimal.length)]
    .filter((c) => c !== decimal)
    .join("")
    .slice(0, casas);
  return `${inteira}${decimal}${fracao}`;
}

/**
 * Valor em reais ou em unidades, que pode ter milhar.
 *
 * O milhar fica como a pessoa escreveu, e quem decide se é milhar mesmo é
 * `lerNumeroDigitado`, pelas mesmas regras do campo de unidade do Painel.
 * Depois do decimal, no máximo duas casas.
 *
 * ## Por que esta função também pergunta o locale
 *
 * Porque ela roda **antes** do leitor, a cada tecla, e o leitor só vê o que
 * sobra dela. Enquanto o decimal estava escrito à mão aqui, consertar
 * `lerNumeroDigitado` não chegava à calculadora: com a constante em `en-US`,
 * quem digitasse "10,000.00" via o campo parar em "10,00" — o corte caía na
 * vírgula, que lá é milhar —, e o leitor recebia os destroços e devolvia 10.
 * Mil vezes menor, em silêncio, que é o sintoma inteiro da #222 voltando pela
 * porta da digitação.
 *
 * `SeletorUnidade` não passava por aqui (guarda o texto cru), e por isso o
 * conserto valia lá e não aqui — o tipo de assimetria que só aparece quando se
 * segue a corrente até o fim.
 *
 * ## E por que ela também pergunta as casas
 *
 * Porque duas casas são as do real. Em iene não existe meio iene, e o campo
 * deixava digitar "2000.50" num valor que a conta ao lado arredonda para 2001
 * — o campo contradizendo o resultado que ele mesmo alimenta. Com zero casas o
 * decimal não entra, e é isso que `casas === 0` faz logo abaixo: corta o
 * separador junto com a fração, em vez de deixar um "2000." pendurado.
 */
export function digitandoValor(
  texto: string,
  locale: string = LOCALE_DE_ENTRADA,
  casas = 2
): string {
  const { milhar, decimal } = separadoresDe(locale);
  const permitidos = new Set([..."0123456789", ...milhar, ...decimal]);
  const s = [...texto].filter((c) => permitidos.has(c)).join("");

  const i = s.indexOf(decimal);
  if (i === -1) return s;
  // Moeda sem subunidade: o decimal não sobra sozinho na ponta.
  if (casas === 0) return s.slice(0, i);

  // Depois do decimal não cabe separador nenhum: nem outro decimal, nem milhar.
  const fracao = [...s.slice(i + decimal.length)]
    .filter((c) => c !== milhar && c !== decimal)
    .join("")
    .slice(0, casas);
  return `${s.slice(0, i)}${decimal}${fracao}`;
}

/** Odd com duas casas, ou três quando a terceira existe: "2" → "2.00", "1.875" fica. */
export function oddAoSair(texto: string, idioma: Idioma): string {
  const odd = lerOdd(texto);
  return odd === null ? texto : formatarOddExata(odd, idioma);
}

const CURTO = new Intl.NumberFormat(LOCALE_DE_ENTRADA, { maximumFractionDigits: 2 });

/**
 * O formatador do campo de dinheiro, um por número de casas.
 *
 * Era uma constante de módulo com duas casas, porque só havia o real. Guardar
 * por casa em vez de construir a cada tecla é o mesmo motivo de
 * `format.ts`: `Intl.NumberFormat` é objeto sem estado, e o campo formata a
 * cada saída de foco.
 */
const DINHEIRO_DIGITADO = new Map<number, Intl.NumberFormat>();

function comCasas(casas: number): Intl.NumberFormat {
  const guardado = DINHEIRO_DIGITADO.get(casas);
  if (guardado) return guardado;
  const feito = new Intl.NumberFormat(LOCALE_DE_ENTRADA, {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
  DINHEIRO_DIGITADO.set(casas, feito);
  return feito;
}

/** Porcentagem sem zero sobrando: "4.50" → "4.5", "4.0" → "4". */
export function porcentagemAoSair(texto: string): string {
  const n = lerPorcentagem(texto);
  return n === null ? texto : CURTO.format(n);
}

/** Dinheiro com milhar e as casas da moeda: "1000" → "1,000.00", ou "1,000". */
export function reaisAoSair(texto: string, idioma: Idioma, casas = 2): string {
  const n = lerNumeroDigitado(texto, idioma);
  return n === null ? texto : comCasas(casas).format(n);
}

/** Unidades com milhar e sem zero sobrando: "1000" → "1,000", "100.50" → "100.5". */
export function unidadesAoSair(texto: string, idioma: Idioma): string {
  const n = lerNumeroDigitado(texto, idioma);
  return n === null ? texto : CURTO.format(n);
}

export type TipoDeCampo = "odd" | "porcentagem" | "reais" | "unidades";

/**
 * As duas funções de cada tipo de campo.
 *
 * As assinaturas recebem `casas`, e **só o campo de dinheiro a usa**: odd tem
 * três casas por natureza, porcentagem duas, e unidade duas porque unidade não
 * é moeda. Quem chama não precisa saber qual é qual — passa as casas da moeda
 * escolhida e cada campo decide se elas lhe dizem algo.
 */
export const DIGITACAO: Record<
  TipoDeCampo,
  {
    digitando: (texto: string, casas: number) => string;
    aoSair: (texto: string, idioma: Idioma, casas: number) => string;
  }
> = {
  // Odd até 1000 (o teto de `lerOdd`): quatro dígitos antes da vírgula.
  odd: { digitando: (t) => digitandoDecimal(t, 3, 4), aoSair: oddAoSair },
  porcentagem: { digitando: (t) => digitandoDecimal(t, 2, 2), aoSair: porcentagemAoSair },
  reais: {
    digitando: (t, casas) => digitandoValor(t, LOCALE_DE_ENTRADA, casas),
    aoSair: reaisAoSair,
  },
  unidades: {
    digitando: (t) => digitandoValor(t),
    aoSair: (t, idioma) => unidadesAoSair(t, idioma),
  },
};
