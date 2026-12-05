/**
 * Utilidades de data sem dependência de servidor — client components
 * não podem importar de sheets.ts, que puxa fs/googleapis.
 *
 * ## A convenção deste módulo, que é contrato com quem o usa
 *
 * `parseDateTimestamp`, `timestampDoISO` e `inicioDeHoje` devolvem **meia-noite
 * UTC** da data de calendário — nunca um instante do relógio de quem roda. Por
 * isso são comparáveis entre si em qualquer máquina e para qualquer leitor, a
 * diferença entre duas é exatamente a diferença em dias, e nenhum horário de
 * verão as desloca.
 *
 * Em troca, três regras:
 *
 * 1. Quem lê um desses timestamps de volta usa acessor `getUTC*`, nunca
 *    `getDate()` ou `getMonth()` — ou `isoDoTimestamp`, que já faz isso.
 * 2. Quem precisa saber **o que já aconteceu** compara com `inicioDeHoje()`,
 *    nunca com `new Date()` nem com `Date.now()`. O relógio de quem lê não é o
 *    dia do grupo, e esse era o defeito da #124: o painel decidia o que era
 *    futuro pelo fuso do navegador, então o mesmo dado dava números diferentes
 *    para leitores em fusos diferentes.
 * 3. Quem faz conta de dia usa `MS_POR_DIA`.
 *
 * `date.test.ts` roda a invariante com `TZ` deslocado e fica vermelho se
 * alguma das três funções voltar a depender do fuso do processo.
 */

import { SEM_DATA } from "./padroes";

/** Um dia em milissegundos. Exato, porque os timestamps são meia-noite UTC. */
export const MS_POR_DIA = 86_400_000;

/** Converte "DD/MM/YYYY" em timestamp. Devolve 0 para entradas inválidas. */
export function parseDateTimestamp(dateStr: string): number {
  if (!dateStr || dateStr === SEM_DATA) return 0;
  const parts = dateStr.split("/");
  if (parts.length !== 3) return 0;

  const day = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const year = parseInt(parts[2], 10);
  if (Number.isNaN(day) || Number.isNaN(month) || Number.isNaN(year)) return 0;

  return Date.UTC(year, month, day);
}

/**
 * "DD/MM/YYYY" -> "YYYY-MM-DD", que é o formato que input[type=date] usa.
 * Devolve "" para entradas inválidas.
 */
export function paraISO(dateStr: string): string {
  if (!dateStr || dateStr === SEM_DATA) return "";
  const [d, m, a] = dateStr.split("/");
  if (!d || !m || !a) return "";
  return `${a}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
}

/** "YYYY-MM-DD" -> meia-noite UTC daquele dia. 0 para entradas inválidas. */
export function timestampDoISO(iso: string): number {
  if (!iso) return 0;
  const [a, m, d] = iso.split("-").map((n) => parseInt(n, 10));
  if (!a || !m || !d) return 0;
  return Date.UTC(a, m - 1, d);
}

/**
 * O caminho de volta: meia-noite UTC -> "YYYY-MM-DD". Par de `timestampDoISO`.
 *
 * Existe para ninguém precisar escrever `getUTCFullYear()` na mão — foi
 * exatamente onde o acessor local se escondeu antes.
 */
export function isoDoTimestamp(ts: number): string {
  const d = new Date(ts);
  const mes = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dia = String(d.getUTCDate()).padStart(2, "0");
  return `${d.getUTCFullYear()}-${mes}-${dia}`;
}

/**
 * Meia-noite de hoje, no fuso do grupo.
 *
 * Serve para decidir o que é "futuro" sem perguntar ao relógio de quem roda: a
 * Vercel roda em UTC, e entre 21h e meia-noite de São Paulo ela já virou o dia.
 * Sem isto, uma aposta lançada para amanhã seria tratada como futura durante o
 * dia e como passada à noite, e o feed mudaria de ordem sozinho.
 *
 * O mesmo valia, e pior, para o leitor: com o público fora do Brasil, o relógio
 * do navegador não é o dia do grupo, e o painel somava um dia a mais ou a menos
 * conforme de onde a página fosse aberta.
 *
 * O `Intl` descobre a data de calendário em São Paulo — isso independe do fuso
 * do processo —, e `Date.UTC` a transforma em timestamp sem reintroduzir esse
 * fuso. É o que torna o resultado igual em qualquer máquina.
 */
export function inicioDeHoje(ref: Date = new Date()): number {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(ref);
  const [ano, mes, dia] = partes.split("-").map((n) => Number.parseInt(n, 10));
  return Date.UTC(ano, mes - 1, dia);
}

/**
 * O intervalo que a tela está mostrando, **classificado** — não escrito.
 *
 * Os quatro casos são os que o cabeçalho precisa distinguir: as duas pontas
 * diferentes, as duas iguais (que se lê como um dia só, e é o que substituiu o
 * antigo seletor de dia do painel), e cada ponta sozinha. `null` quer dizer
 * "sem intervalo": quem chama decide o que mostrar no lugar, e a função não
 * inventa texto.
 *
 * ## Por que estrutura, e não a frase pronta
 *
 * Era `rotuloDoPeriodo`, e devolvia "a partir de 24/08/2026" — texto de tela
 * escrito dentro da biblioteca de contas. Este arquivo está na cerca de
 * `padroes.test.ts`, que **proíbe por teste** que ele importe `@/texto`, com o
 * motivo escrito lá: quem lê a planilha não pode depender do que a pessoa lê.
 * Então a saída não podia virar uma entrada de dicionário lida daqui — tinha de
 * virar estrutura, e as quatro palavras subiram para `src/texto/forma.ts`, onde
 * `intervaloEmPalavras` as escreve (#151).
 *
 * ## As datas continuam formatadas aqui, de propósito
 *
 * "24/08/2026" é número com separador, da mesma família de `formatarReais`, e
 * não rótulo que alguém traduza. A regra que a #151 decidiu: símbolo em volta
 * de número que o código calculou é da biblioteca; palavra que a pessoa lê é da
 * camada de texto. O corte fica entre `doISO` e as quatro preposições.
 *
 * ## E o que a tela mostra não é mais o que `doISO` devolve (#224)
 *
 * "24 Aug 2026" é o que a pessoa lê, e "Aug" é **palavra** — cai do lado da
 * camada de texto pela mesma regra. Quem a escreve é `dataPorExtenso`, em
 * `src/texto/forma.ts`, recebendo o "24/08/2026" daqui. Então a saída de
 * `doISO` virou um passo do meio: formato de dado, não de tela.
 *
 * Mexer nela para "consertar" o idioma seria o pior conserto possível, e é por
 * isso que este aviso está aqui. `src/lib/data.ts` monta as datas das apostas
 * de demonstração do grupo pago com `doISO`, e `parseDateTimestamp` devolve 0
 * para o que não souber ler: um `doISO` que devolvesse "24 Aug 2026" não daria
 * erro nenhum — `aplicarAtraso` simplesmente **sumiria** com as apostas, e o
 * teste de atraso de `e2e/grupos.spec.ts` passaria verde sem provar nada.
 */
export type Intervalo =
  | { tipo: "dia"; dia: string }
  | { tipo: "deAte"; de: string; ate: string }
  | { tipo: "desde"; de: string }
  | { tipo: "ate"; ate: string };

export function intervaloDeDatas(de: string, ate: string): Intervalo | null {
  if (de && ate) {
    return de === ate
      ? { tipo: "dia", dia: doISO(de) }
      : { tipo: "deAte", de: doISO(de), ate: doISO(ate) };
  }
  if (de) return { tipo: "desde", de: doISO(de) };
  if (ate) return { tipo: "ate", ate: doISO(ate) };
  return null;
}

/**
 * "YYYY-MM-DD" -> "DD/MM/YYYY", o padrão do grupo.
 *
 * Formato do meio, e não de tela: desde a #224 quem escreve data para alguém
 * ler é `dataPorExtenso`, em `src/texto/forma.ts`. Ver o aviso mais acima.
 */
export function doISO(iso: string): string {
  if (!iso) return "";
  const [a, m, d] = iso.split("-");
  return a && m && d ? `${d}/${m}/${a}` : iso;
}
