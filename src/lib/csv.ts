import { classificarAba } from "./constants";
import { casasDaMoeda, casasDaOdd } from "./format";
import { GRUPO_PADRAO, type IdGrupo } from "./grupos";
import { type BetItem, type FiltroDeResultado, SEM_RECORTE } from "./types";

/**
 * O recorte do feed em CSV (#69).
 *
 * No formato que o Excel brasileiro abre com dois cliques: ponto e vírgula
 * entre as colunas (a vírgula é o decimal), BOM no começo para os acentos não
 * virarem "Ã©", e quebra de linha do Windows. O Google Sheets lê igual.
 */

const BOM = "﻿";

/**
 * O formato do arquivo, que é do Excel brasileiro e **não** segue o
 * `LOCALE_DOS_NUMEROS` da tela.
 *
 * Os dois valores são um só assunto: o ponto e vírgula separa coluna porque a
 * vírgula já é o decimal. No dia em que a página virar o separador decimal,
 * este arquivo não vira junto — quem abre a planilha baixada é o Excel de quem
 * baixou, não a página. Por isso a constante mora aqui, e por isso a coluna
 * Odd deixou de reusar `formatarOddExata`, que é formatação de tela.
 */
const FORMATO_DO_EXCEL = { decimal: ",", campo: ";" } as const;

const SEPARADOR = FORMATO_DO_EXCEL.campo;

/** Precisa de aspas: separador de coluna, aspas ou quebra de linha dentro. */
const PRECISA_DE_ASPAS = new RegExp(`["${FORMATO_DO_EXCEL.campo}\\r\\n]`);

/**
 * Uma célula de texto pronta para o CSV.
 *
 * Aspas quando o texto tem separador, aspas ou quebra de linha, com as aspas
 * de dentro dobradas. E um apóstrofo na frente do que começa com `=`, `+`, `-`
 * ou `@`: o Excel leria como fórmula, e "+2.5 gols" viraria erro na célula, ou
 * coisa pior se alguém escrevesse uma fórmula de propósito numa tip. Tabulação
 * e retorno de carro no começo também: parte das planilhas os pula e lê o que
 * vem depois como fórmula (é a lista da OWASP).
 */
export function celula(texto: string): string {
  const seguro = /^[=+\-@\t\r]/.test(texto) ? `'${texto}` : texto;
  return PRECISA_DE_ASPAS.test(seguro) ? `"${seguro.replace(/"/g, '""')}"` : seguro;
}

/** Número com vírgula decimal e sem milhar, que o Excel em português lê como número. */
export function numero(valor: number, casas = 2): string {
  return valor.toFixed(casas).replace(".", FORMATO_DO_EXCEL.decimal);
}

/**
 * O cabeçalho, com o CÓDIGO da moeda nas duas colunas de dinheiro (#242).
 *
 * Era fixo em "R$", e isso estava certo enquanto a moeda era uma só: a escala
 * mudava com a unidade escolhida, a moeda não. Com o seletor da #228 o arquivo
 * passou a sair em euro, libra ou rand debaixo de um cabeçalho que afirma
 * real, e quem abre a planilha três meses depois não tem como saber.
 *
 * **Código, e não símbolo**, por dois motivos. Símbolo depende da codificação
 * do arquivo, e código é ASCII — o BOM existe neste CSV justamente porque
 * acento já quebrou aqui. E vários símbolos são o mesmo desenho: "$" serve a
 * oito moedas desta lista, então o símbolo nem sempre responde a pergunta que
 * o cabeçalho existe para responder.
 *
 * Vale **também para o real**: sai "Valor (BRL)", e não "Valor (R$)". Uma
 * regra só, sem caso especial — e com o seletor no ar dois arquivos baixados
 * no mesmo mês já podem estar em moedas diferentes, então o real não é mais o
 * caso normal de que os outros fogem. É mudança no arquivo de hoje, e é
 * deliberada: `csv.test.ts` tem asserção dizendo exatamente isto.
 *
 * As colunas em unidade não levam moeda, e não é esquecimento: unidade é
 * razão, não dinheiro.
 */
function cabecalho(moeda: string): readonly string[] {
  return [
    "Data",
    "Esporte",
    "Adm",
    "Partida",
    "Tip",
    "Casa",
    "Odd",
    `Valor (${moeda})`,
    "Resultado",
    `Lucro (${moeda})`,
    "Unidades apostadas",
    "Lucro em unidades",
  ];
}

/**
 * As apostas em CSV, na ordem em que vieram.
 *
 * `converter` passa os reais para a escala do visitante, como na tela: quem
 * escolheu R$ 20 por unidade baixa a planilha em R$ 20. As colunas em
 * unidades não mudam com ela.
 *
 * `moeda` é a terceira peça do mesmo assunto, e é **obrigatória** de propósito
 * (#242): com valor padrão, um chamador novo baixaria em euro dizendo real sem
 * escrever uma linha errada. Ela decide duas coisas — o que o cabeçalho afirma
 * e **quantas casas** o número de dinheiro leva.
 *
 * As casas vêm de `casasDaMoeda`, como a coluna Odd já tira as suas de
 * `casasDaOdd`. O duas cravado era um dos dois defeitos que seguravam as
 * moedas de zero casa fora da lista: em iene, `333` sairia `333,00`, e o
 * arquivo deixaria de bater com a tela num site cuja promessa é bater com a
 * planilha. Desde a #268 o seletor oferece sete moedas assim, e esta linha
 * deixou de ser preparo para passar a ser o que o arquivo faz todo dia.
 */
export function apostasParaCsv(
  bets: readonly BetItem[],
  converter: (reais: number) => number,
  valorDaUnidade: number,
  moeda: string
): string {
  const casas = casasDaMoeda(moeda);

  const linhas = bets.map((b) =>
    [
      celula(b.data),
      celula(b.esporte),
      celula(b.tipster),
      celula(b.partida),
      celula(b.tip),
      celula(b.casa),
      numero(b.odd, casasDaOdd(b.odd)),
      numero(converter(b.valor), casas),
      b.resultado,
      numero(converter(b.lucro), casas),
      numero(b.valor / valorDaUnidade),
      numero(b.lucro / valorDaUnidade),
    ].join(SEPARADOR)
  );
  return `${BOM}${[cabecalho(moeda).join(SEPARADOR), ...linhas].join("\r\n")}\r\n`;
}

/**
 * A fatia do nome que diz qual aba, quando é o agregado de todos os meses.
 *
 * É **slug**, e não rótulo de tela. Até a #151 esta fatia saía de
 * `rotuloDaAba(aba).toLowerCase()`, em `constants.ts` — ou seja, o nome do
 * arquivo seguia o texto que a tela escreve. Traduzir aquele rótulo para
 * "Resumo Geral" ou "Résumé" punha espaço ou acento num nome de arquivo, e
 * `e2e/csv.spec.ts` peneira com `/^geogetips-[a-z0-9]+-green\.csv$/`.
 *
 * Coincidia com o rótulo, em minúscula, até a #218 traduzi-lo para "Overall";
 * esta fatia ficou "geral" de propósito, pelo mesmo motivo que o resto deste
 * arquivo não segue o locale da página: o CSV é aberto pelo Excel de quem
 * baixou e não pela página. Se um dia tiver de seguir o idioma, é decisão
 * própria, e esta constante é onde ela aterrissa.
 *
 * O nome do mês vai cru, em minúscula: "agosto26" é vocabulário da planilha.
 */
const FATIA_DE_TODAS = "geral";

/**
 * Nome do arquivo pelo recorte: `geogetips-setembro26-green-2026-09-01-a-2026-09-15.csv`.
 *
 * Só o que ajuda a achar o arquivo depois na pasta de downloads: grupo, aba,
 * resultado e datas. Casa, esporte e adm iriam deixar o nome gigante. O grupo
 * só aparece quando não é o gratuito, para os dois arquivos nunca se
 * confundirem: `geogetips-sigma-setembro26.csv`.
 */
export function nomeDoArquivo(
  aba: string,
  resultado: FiltroDeResultado,
  de: string,
  ate: string,
  grupo: IdGrupo = GRUPO_PADRAO
): string {
  const partes = ["geogetips"];
  if (grupo !== GRUPO_PADRAO) partes.push(grupo);
  const recorte = classificarAba(aba);
  partes.push(recorte.tipo === "todas" ? FATIA_DE_TODAS : recorte.nome.toLowerCase());
  if (resultado !== SEM_RECORTE) partes.push(resultado.toLowerCase());
  if (de && ate) partes.push(de === ate ? de : `${de}-a-${ate}`);
  else if (de) partes.push(`desde-${de}`);
  else if (ate) partes.push(`ate-${ate}`);
  return `${partes.join("-")}.csv`;
}
