import type { Idioma } from "@/lib/caminhos";
import { ordemDaAba } from "./constants";
import { inicioDeHoje, paraISO, parseDateTimestamp } from "./date";
import { formatarDecimal } from "./format";
import type { BetItem } from "./types";

/**
 * O calendário de lucro por dia do Painel (#67).
 *
 * Só contas e datas, sem React: a grade do mês, o resultado de cada dia e o
 * texto curto que cabe numa célula de 45 px no celular.
 */

/**
 * Mês e ano. O nome por extenso **não** sai daqui: é texto, e mora em
 * `src/texto/forma.ts`, num mapa indexado por este `mes` (#151).
 */
export interface Mes {
  ano: number;
  /** De 1 a 12. */
  mes: number;
}

export interface DiaDoCalendario {
  dia: number;
  /** "DD/MM/YYYY", como a planilha escreve. */
  data: string;
  /** "YYYY-MM-DD", como o endereço do feed de Apostas recebe. */
  iso: string;
  lucro: number;
  apostas: number;
  futuro: boolean;
  hoje: boolean;
}

export interface MesDoCalendario extends Mes {
  /** Semanas de domingo a sábado; `null` é casa de outro mês. */
  semanas: (DiaDoCalendario | null)[][];
  lucro: number;
  apostas: number;
  diasComAposta: number;
}

/** "Setembro26" → { ano: 2026, mes: 9 }; `null` para o agregado e para nome fora do padrão. */
export function mesDaAba(aba: string): Mes | null {
  const ordem = ordemDaAba(aba);
  return ordem > 0 ? { ano: Math.floor(ordem / 100), mes: ordem % 100 } : null;
}

/**
 * Os meses que têm aposta em dia já vivido, do mais antigo ao mais novo.
 *
 * Dia futuro não conta: é aposta de longo prazo, pendente, e abriria um mês
 * vazio lá na frente — campeão do campeonato em dezembro.
 */
export function mesesComAposta(bets: readonly BetItem[], ref: Date = new Date()): Mes[] {
  const hoje = inicioDeHoje(ref);
  const chaves = new Set<number>();
  for (const b of bets) {
    const ts = parseDateTimestamp(b.data);
    if (ts === 0 || ts > hoje) continue;
    const [, m, a] = b.data.split("/").map(Number);
    chaves.add(a * 100 + m);
  }
  return Array.from(chaves)
    .sort((x, y) => x - y)
    .map((c) => ({ ano: Math.floor(c / 100), mes: c % 100 }));
}

/** Os dois meses são o mesmo? */
export function mesmoMes(a: Mes | null, b: Mes | null): boolean {
  return Boolean(a && b && a.ano === b.ano && a.mes === b.mes);
}

/**
 * A grade de um mês, de domingo a sábado, com o resultado de cada dia.
 *
 * Cada dia soma as apostas com aquela data. O total do mês é a soma dos dias,
 * então fecha com a curva do Painel no mesmo período.
 */
export function montarMes(
  bets: readonly BetItem[],
  { ano, mes }: Mes,
  ref: Date = new Date()
): MesDoCalendario {
  const hoje = inicioDeHoje(ref);
  const porDia = new Map<number, { lucro: number; apostas: number }>();
  for (const b of bets) {
    const [d, m, a] = b.data.split("/").map(Number);
    if (a !== ano || m !== mes || !d) continue;
    const dia = porDia.get(d) ?? { lucro: 0, apostas: 0 };
    dia.lucro += b.lucro;
    dia.apostas += 1;
    porDia.set(d, dia);
  }

  // UTC dos dois lados: estas datas são comparadas com `hoje` e com o que
  // `parseDateTimestamp` devolve. Ver a convenção no topo de lib/date.ts.
  const primeiroDiaDaSemana = new Date(Date.UTC(ano, mes - 1, 1)).getUTCDay();
  const diasNoMes = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  const casas: (DiaDoCalendario | null)[] = Array(primeiroDiaDaSemana).fill(null);

  let lucro = 0;
  let apostas = 0;
  let diasComAposta = 0;
  for (let d = 1; d <= diasNoMes; d++) {
    const data = `${String(d).padStart(2, "0")}/${String(mes).padStart(2, "0")}/${ano}`;
    const ts = Date.UTC(ano, mes - 1, d);
    const somado = porDia.get(d) ?? { lucro: 0, apostas: 0 };
    const futuro = ts > hoje;
    casas.push({
      dia: d,
      data,
      iso: paraISO(data),
      lucro: Math.round(somado.lucro * 100) / 100,
      apostas: somado.apostas,
      futuro,
      hoje: ts === hoje,
    });
    if (!futuro && somado.apostas > 0) {
      lucro += somado.lucro;
      apostas += somado.apostas;
      diasComAposta += 1;
    }
  }
  while (casas.length % 7 !== 0) casas.push(null);

  const semanas: (DiaDoCalendario | null)[][] = [];
  for (let i = 0; i < casas.length; i += 7) semanas.push(casas.slice(i, i + 7));

  return {
    ano,
    mes,
    semanas,
    lucro: Math.round(lucro * 100) / 100,
    apostas,
    diasComAposta,
  };
}

/**
 * Os degraus do resumido da célula, do chão para cima.
 *
 * É a mesma escada do eixo do gráfico (`degrauDoEixo`, em `format.ts`), e de
 * propósito **não** é a mesma função: lá o orçamento é "menos de mil" e a
 * largura vem do SVG; aqui é **cinco caracteres** numa célula de 36 px, e isso
 * muda quantas casas cada degrau pode gastar. Compartilhar a função faria uma
 * das duas obedecer à régua da outra.
 */
const DEGRAUS_DA_CELULA: ReadonlyArray<{ divisor: number; letra: string }> = [
  { divisor: 1, letra: "" },
  { divisor: 1_000, letra: "k" },
  { divisor: 1_000_000, letra: "M" },
  { divisor: 1_000_000_000, letra: "B" },
];

/**
 * Quantas casas aquele degrau pode gastar sem estourar a célula.
 *
 * O degrau do chão não gasta nenhuma: ali o número já é o valor. Nos
 * abreviados, uma casa só abaixo de dez — acima disso são três dígitos e a
 * casa não cabe — e só quando ela diz alguma coisa: `2.3k` sim, `1.0k` não,
 * que é o mesmo `1k` com um caractere a mais.
 */
function casasDoDegrau(dividido: number, degrau: number, idioma: Idioma): number {
  if (degrau === 0) return 0;
  if (Math.abs(dividido) >= 10) return 0;
  // A decisão olha o que o formatador **escreve**, e não uma conta paralela.
  // Decidir por `Math.round(x * 10) % 10` parecia o mesmo e não é: 2,05 mora
  // em binário logo abaixo de 2,05, então a conta dizia "tem casa" e o
  // formatador escrevia "2.0" — a casa vazia que esta regra existe para
  // evitar, gastando um dos cinco caracteres. É a régua única da #272.
  return /[.,]0$/.test(formatarDecimal(dividido, idioma, 1)) ? 0 : 1;
}

/**
 * O valor de um dia no espaço de uma célula: "+459", "-2.3k", "+12k", "+2.7M".
 *
 * ## A régua é a largura, e ela foi medida (#234)
 *
 * Em 375 px a célula tem cerca de 35 px de área útil e 9 px de fonte, e o que
 * cabe são **cinco caracteres** contando sinal e letra.
 *
 * O "cerca de" é honesto: a largura depende de o navegador reservar barra de
 * rolagem. Medido nos dois, em 375 px — navegador embutido 36 px, Chromium da
 * suíte 34 —, e antes desta issue eram 28 e 26. O que não varia é o veredito:
 * com a régua do próprio `font-mono` da tela, `+1.2M` ocupa 34 px e `+272k`
 * ocupa 33, enquanto `+271.5k` — o texto que esta issue registrou — pedia 43 e
 * sobrava 18 px para fora. Mais da metade ficava de fora, sem reticências que
 * avisassem do corte.
 *
 * Quem prende isso na tela é `e2e/calendario.spec.ts`, que varre a grade
 * inteira em vez de datilografar um número.
 *
 * Havia um degrau só, o do milhar. Com 1u grande o "k" passava a carregar o
 * que não cabia nele, e acima de um milhão nem isso: `+2715k`.
 *
 * ## Sobe olhando o número já arredondado
 *
 * É a lição da #272 um módulo adiante. `999.999 / 1000` são `999,999`, que sem
 * casa decimal viram **`1000`** — e sairia `+1000k`, seis caracteres e quatro
 * dígitos antes da letra. A escada compara o impresso, não o cru, então ele
 * sobe para o milhão e sai `+1M`.
 *
 * ## O sinal sai do impresso, não do valor
 *
 * O dia de trinta centavos arredonda a magnitude para zero; se o sinal viesse
 * do cru, a célula diria `+0` — lucro onde não houve.
 *
 * O valor exato continua no nome acessível da célula, que não abrevia nada.
 */
export function compacto(valor: number, idioma: Idioma): string {
  const abs = Math.abs(valor);

  let degrau = 0;
  let dividido = abs;
  let casas = 0;
  for (;;) {
    dividido = abs / DEGRAUS_DA_CELULA[degrau].divisor;
    casas = casasDoDegrau(dividido, degrau, idioma);
    const impresso = Number(dividido.toFixed(casas));
    if (impresso < 1000 || degrau === DEGRAUS_DA_CELULA.length - 1) break;
    degrau += 1;
  }

  const texto = formatarDecimal(dividido, idioma, casas);
  const zerou = Number(texto) === 0;
  const sinal = zerou ? "" : valor > 0 ? "+" : "-";
  return `${sinal}${texto}${zerou ? "" : DEGRAUS_DA_CELULA[degrau].letra}`;
}
