/**
 * Cálculos puros sobre apostas. Sem dependência de servidor, para que
 * client components possam importar as mesmas contas que a API usa.
 */
import type {
  BetItem,
  BookieBreakdown,
  RecorteDoAdm,
  SportBreakdown,
  TipsterStat,
} from "./types";
import { reaisParaUnidades } from "./constants";
import { parseDateTimestamp } from "./date";
import { OUTROS_ESPORTES } from "./padroes";
import { chaveDeCasa } from "./texto";

/**
 * Quem é quem no ranking de adms, quando a planilha traz `ADM_ID` (#187).
 *
 * O nome do adm é texto digitado, e muda: a pessoa troca de @ no Telegram e o
 * histórico dela se parte em dois adms que são a mesma pessoa, cada um com
 * metade das apostas, do lucro e do ROI. O ID não muda. Então o ID agrupa, e o
 * nome apenas rotula.
 *
 * Duas regras, e as duas vêm do que a planilha realmente contém:
 *
 * **Um ID com vários nomes é uma pessoa só.** Mostra o nome da aposta mais
 * recente dele — o @ atual, e não o de dois anos atrás. Empate de data: fica o
 * primeiro visto, que é determinístico para um mesmo conjunto.
 *
 * **Aposta sem ID herda o ID do nome dela, quando o nome tem um só.** É o que
 * importa de verdade aqui: as oito mil apostas de abril a setembro de 2026 não
 * têm `ADM_ID`, e sem esta regra cada adm apareceria duas vezes — o histórico
 * sem ID de um lado, as apostas novas do outro. Nome usado por dois IDs
 * diferentes não se resolve, e as apostas sem ID dele ficam no balde do nome.
 *
 * **Sem nenhum `ADM_ID` na planilha o resultado é idêntico ao de antes desta
 * função**: nenhum nome resolve para ID, a chave de toda aposta é o nome e o
 * rótulo é a própria chave. É o estado de hoje, e há teste.
 */
function identidadeDosAdms(bets: readonly BetItem[]) {
  /** Para cada ID, o nome da aposta mais recente dele. */
  const nomeDoId = new Map<string, { nome: string; ts: number }>();
  /** Para cada nome, os IDs que o usaram. */
  const idsDoNome = new Map<string, Set<string>>();

  bets.forEach((b) => {
    const id = b.admId;
    if (!id) return;
    const ts = parseDateTimestamp(b.data);
    // Nome vazio não nomeia ninguém: desde a #226 a célula de adm em branco
    // chega vazia, e deixá-la entrar aqui daria ao ID um rótulo em branco e
    // fundiria todas as apostas sem adm num nome só.
    if (!b.tipster) return;
    const atual = nomeDoId.get(id);
    if (!atual || ts > atual.ts) nomeDoId.set(id, { nome: b.tipster, ts });
    const ids = idsDoNome.get(b.tipster) ?? new Set<string>();
    ids.add(id);
    idsDoNome.set(b.tipster, ids);
  });

  const idDoNome = new Map<string, string>();
  Array.from(idsDoNome.entries()).forEach(([nome, ids]) => {
    // Nome ambíguo não resolve: dois adms homônimos com IDs diferentes são
    // duas pessoas, e fundi-los é o erro que o ID existe para evitar.
    if (ids.size === 1) idDoNome.set(nome, Array.from(ids)[0]);
  });

  return {
    chave: (b: BetItem): string => b.admId || idDoNome.get(b.tipster) || b.tipster,
    nome: (chave: string): string => nomeDoId.get(chave)?.nome ?? chave,
  };
}

/**
 * Para cada casa, a grafia que vai à tela.
 *
 * `CASA` é texto livre que o parser do OddLoggerBot adivinha, então a mesma
 * casa chega grafada de várias formas — `Br365` e `BR365` na mesma aba.
 * Agrupar pela `chaveDeCasa` resolve a soma, mas a chave (`br365`) não serve
 * de rótulo, e as chaves de `porCasa` vão à tela. Então a chave agrupa e a
 * grafia mais usada nomeia.
 *
 * Empate se desfaz pela ordem alfabética, não pela ordem das linhas: assim o
 * rótulo não muda só porque a planilha ganhou uma linha no meio.
 */
function grafiasDasCasas(bets: readonly BetItem[]) {
  /** chave -> grafia -> quantas apostas usaram essa grafia. */
  const porChave = new Map<string, Map<string, number>>();
  bets.forEach((b) => {
    const chave = chaveDeCasa(b.casa);
    // Casa vazia não tem grafia a escolher: o balde dela é a string vazia, e
    // quem o nomeia é a tela.
    if (!chave) return;
    const grafias = porChave.get(chave) ?? new Map<string, number>();
    grafias.set(b.casa, (grafias.get(b.casa) ?? 0) + 1);
    porChave.set(chave, grafias);
  });

  const escolhida = new Map<string, string>();
  porChave.forEach((grafias, chave) => {
    const [melhor] = Array.from(grafias.entries()).sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR")
    )[0];
    escolhida.set(chave, melhor);
  });

  return {
    /** Casa vazia volta vazia, e casa de uma grafia só volta como veio. */
    nome: (casa: string): string => escolhida.get(chaveDeCasa(casa)) ?? casa,
  };
}

/**
 * Taxa de acerto sobre apostas FINALIZADAS.
 * Pendente não conta como perdida — é a única definição usada no site.
 */
export function taxaDeAcerto(greens: number, reds: number): number {
  const finalizadas = greens + reds;
  if (finalizadas === 0) return 0;
  return parseFloat(((greens / finalizadas) * 100).toFixed(1));
}

/**
 * Aposta resolvida: é o recorte que o ROI enxerga no denominador.
 *
 * Green ou red, pelo motivo da #283: anulada devolveu a stake sem disputar
 * resultado, e pendente ainda não exerceu a odd — nenhuma das duas arriscou
 * algo que já tenha acabado. É a definição do OddLoggerBot, cujo
 * `Resumo.somar` sai fora antes de somar a stake nos dois casos.
 *
 * ## E a terceira, que a #321 acrescentou
 *
 * Pendente **com lucro** também conta. Não é exceção à regra de cima: é a
 * mesma regra lida até o fim. Lucro declarado na planilha só existe se a
 * aposta foi disputada — ninguém escreve lucro de algo que ainda vai
 * acontecer. Então ela arriscou, e a stake dela pertence ao denominador.
 *
 * Essa linha nasce quando a planilha encerra com palavra que `parseResultado`
 * não reconhece ("CASH OUT", "ENCERRADA") e preenche LUCRO: em
 * `linhasParaBets` o ramo `else if (lucroRaw)` vem **antes** de GREEN e RED,
 * então o lucro declarado vence o resultado e a linha sai PENDENTE com lucro.
 *
 * Sem isto, o lucro dela entrava no numerador e a stake não entrava embaixo, e
 * o ROI publicado **inflava** — medido na #321: três apostas que davam −25%
 * saíam como +15%, com o sinal trocado.
 *
 * ## O que esta função não consegue ver
 *
 * Lucro declarado **exatamente zero**. Depois de `linhasParaBets`, célula
 * vazia e célula com `0` chegam aqui iguais: `lucro: 0`. Então um cashout que
 * empatou na vírgula continua fora do denominador. É limitação conhecida e
 * inofensível — lucro zero não entra no numerador também, então o ROI
 * continua certo; a stake só dilui menos do que deveria. Distinguir os dois
 * casos pediria campo novo em `BetItem`. Até a #309 isso custava mais, porque o
 * painel-ponte serializava a aposta inteira por aposta; hoje o custo é só o de
 * mais um campo atravessando o parser.
 *
 * ## Os três lugares que continuam com `GREEN || RED` cru, de propósito
 *
 * `grep -rn '=== "GREEN" || b.resultado === "RED"' src/` acha quatro
 * casamentos: a primeira linha **desta** função, e três que seguem estreitos
 * de propósito. Nenhum dos três é denominador de ROI, e nenhum foi esquecido:
 *
 * - `somaOdds` e `finalizadas`, na volta do tipster: cashout não exerceu a odd
 *   pelo valor de face, então tirá-la da odd média é **mais** correto;
 * - `maiorGreen` e `maiorRed`, logo abaixo e em `risco.ts` — são cartões de
 *   extremo. Incluir a linha faria a tela dizer "maior green" sobre uma aposta
 *   que ela mesma mostra como pendente, e divergir de si na mesma página é
 *   pior que subestimar um extremo.
 *
 * `taxaDeAcerto` não entra nessa conta por um motivo diferente: ela recebe
 * **contagens** de green e red, não apostas, e esta linha não é nem um nem
 * outro. A taxa de acerto não muda, e nem teria por onde mudar.
 */
function ehResolvida(b: BetItem): boolean {
  if (b.resultado === "GREEN" || b.resultado === "RED") return true;
  return b.resultado === "PENDENTE" && b.lucro !== 0;
}

/**
 * ROI = lucro ÷ investido, em %.
 *
 * É a métrica que o mercado usa para comparar grupos, e não é intercambiável
 * com taxa de acerto: 32% de acerto em odds 5 rende mais que 63% em odds 1,5.
 *
 * O denominador é o investido das apostas **resolvidas**, a mesma conta do
 * `/relatorio` do bot — o `Apostado:` que ele imprime é esse número, e não o
 * volume todo. O numerador é o lucro de **todas**.
 *
 * As duas somas só fecham porque `ehResolvida` garante que toda aposta com
 * lucro esteja no denominador — inclusive a pendente com lucro declarado, que
 * é o caso da #321. A frase que estava aqui antes dizia que "pendente não tem
 * lucro para declarar"; era falsa, e dava a quem mexesse nesta conta a
 * garantia de que o caso não existia.
 *
 * É isso que mantém a tela fechando: em cada card e em cada linha de tabela,
 * lucro ÷ investido é o ROI mostrado ao lado.
 */
export function calcularRoi(bets: BetItem[]): number {
  const investido = bets.reduce((acc, b) => acc + (ehResolvida(b) ? b.valor : 0), 0);
  if (investido === 0) return 0;
  const lucro = bets.reduce((acc, b) => acc + b.lucro, 0);
  return parseFloat(((lucro / investido) * 100).toFixed(2));
}

/** Média de odd de um conjunto de apostas. 0 se vazio. */
export function mediaDeOdd(bets: BetItem[]): number {
  if (bets.length === 0) return 0;
  const soma = bets.reduce((acc, b) => acc + b.odd, 0);
  return parseFloat((soma / bets.length).toFixed(2));
}

/** Acumulador de um recorte: uma casa ou um esporte dentro de um adm. */
interface Acumulado {
  apostas: number;
  greens: number;
  reds: number;
  lucro: number;
  apostado: number;
}

function somar(mapa: Map<string, Acumulado>, chave: string, b: BetItem): void {
  const a = mapa.get(chave) || {
    apostas: 0,
    greens: 0,
    reds: 0,
    lucro: 0,
    apostado: 0,
  };
  a.apostas += 1;
  a.lucro += b.lucro;
  if (ehResolvida(b)) a.apostado += b.valor;
  if (b.resultado === "GREEN") a.greens += 1;
  if (b.resultado === "RED") a.reds += 1;
  mapa.set(chave, a);
}

/**
 * Fecha os recortes de um adm, do mais usado para o menos.
 *
 * Mesmas definições do resto do site, e é o que importa: taxa de acerto e ROI
 * sobre as resolvidas, cada uma com o seu denominador. Recorte que calculasse
 * diferente do total faria as duas contas não fecharem na mesma tela.
 */
function recortes(mapa: Map<string, Acumulado>): RecorteDoAdm[] {
  return Array.from(mapa.entries())
    .map(([nome, a]) => ({
      nome,
      apostas: a.apostas,
      taxaAcerto: taxaDeAcerto(a.greens, a.reds),
      lucro: parseFloat(a.lucro.toFixed(2)),
      roi: a.apostado > 0 ? parseFloat(((a.lucro / a.apostado) * 100).toFixed(2)) : 0,
    }))
    .sort((x, y) => y.apostas - x.apostas);
}

export function computeStatsFromBets(bets: BetItem[]) {
  const totalBets = bets.length;
  const greenBets = bets.filter((b) => b.resultado === "GREEN");
  const redBets = bets.filter((b) => b.resultado === "RED");
  const greens = greenBets.length;
  const reds = redBets.length;
  const pendings = bets.filter((b) => b.resultado === "PENDENTE").length;
  const voids = bets.filter((b) => b.resultado === "VOID").length;

  const totalLucro = bets.reduce((acc, b) => acc + b.lucro, 0);
  // Investido = só as resolvidas, na definição do ROI (#283). É este número
  // que sai no `apostado` da API e na coluna Staked do diálogo de casas,
  // encostada no ROI da mesma casa: se um contasse anulada e o outro não, a
  // linha não fecharia para quem dividisse um pelo outro na tela.
  const totalApostado = bets.reduce((acc, b) => acc + (ehResolvida(b) ? b.valor : 0), 0);

  const lucros = bets
    .filter((b) => b.resultado === "GREEN" || b.resultado === "RED")
    .map((b) => b.lucro);
  const maiorGreen = lucros.length > 0 ? Math.max(...lucros, 0) : 0;
  const maiorRed = lucros.length > 0 ? Math.min(...lucros, 0) : 0;

  // Tipsters — agrupados por identidade, que é o ADM_ID quando a planilha o
  // traz e o nome quando não.
  const adms = identidadeDosAdms(bets);
  const grafia = grafiasDasCasas(bets);
  const tipsterMap = new Map<
    string,
    {
      esportes: Set<string>;
      greens: number;
      reds: number;
      total: number;
      voids: number;
      pendentes: number;
      lucro: number;
      apostado: number;
      somaOdds: number;
      finalizadas: number;
      porCasa: Map<string, Acumulado>;
      porEsporte: Map<string, Acumulado>;
    }
  >();

  bets.forEach((b) => {
    const chave = adms.chave(b);
    const t = tipsterMap.get(chave) || {
      esportes: new Set<string>(),
      greens: 0,
      reds: 0,
      voids: 0,
      pendentes: 0,
      total: 0,
      lucro: 0,
      apostado: 0,
      somaOdds: 0,
      finalizadas: 0,
      porCasa: new Map(),
      porEsporte: new Map(),
    };
    // A grafia escolhida, inclusive vazia: desde a #226 a célula de casa em
    // branco chega vazia, e o balde dela **continua** aqui. É invariante com
    // teste — a decomposição por casa de um adm soma o total dele —, e quem
    // escreve a palavra do balde vazio é a tela, pelo `CAMPO_VAZIO` de
    // `texto/forma.ts`. Antes da #289 a chave era o texto cru, e `Br365` e
    // `BR365` viravam dois baldes da mesma casa.
    //
    // O ranking GLOBAL de casas é o contrário, logo abaixo: lá `if (!b.casa)`
    // deixa a aposta de fora, porque "Top Bookmakers" é lista de casas e
    // aposta sem casa não é uma casa. Essa guarda existia desde sempre e nunca
    // disparava, porque `linhas.ts` preenchia o campo com "Sem Casa" — era ela
    // que punha a sentinela no ranking, dizendo "Sem Casa — bookmaker not yet
    // registered".
    somar(t.porCasa, grafia.nome(b.casa), b);
    somar(t.porEsporte, b.esporte || OUTROS_ESPORTES, b);
    t.total += 1;
    t.lucro += b.lucro;
    if (b.esporte) t.esportes.add(b.esporte);
    if (b.resultado === "GREEN") t.greens += 1;
    if (b.resultado === "RED") t.reds += 1;
    if (b.resultado === "VOID") t.voids += 1;
    if (b.resultado === "PENDENTE") t.pendentes += 1;
    // Só apostas resolvidas entram na odd média: pendente ainda não é
    // resultado, e anulada devolve o valor sem exercer a odd.
    if (b.resultado === "GREEN" || b.resultado === "RED") {
      t.somaOdds += b.odd;
      t.finalizadas += 1;
    }
    if (ehResolvida(b)) t.apostado += b.valor;
    tipsterMap.set(chave, t);
  });

  const tipsters: TipsterStat[] = Array.from(tipsterMap.entries())
    .map(([chave, d]) => ({
      nome: adms.nome(chave),
      esportes: Array.from(d.esportes),
      taxaAcerto: taxaDeAcerto(d.greens, d.reds),
      totalApostas: d.total,
      lucroUnidades: reaisParaUnidades(d.lucro),
      oddMedia:
        d.finalizadas > 0 ? parseFloat((d.somaOdds / d.finalizadas).toFixed(2)) : 0,
      greens: d.greens,
      reds: d.reds,
      voids: d.voids,
      pendentes: d.pendentes,
      roi: d.apostado > 0 ? parseFloat(((d.lucro / d.apostado) * 100).toFixed(2)) : 0,
      porCasa: recortes(d.porCasa),
      porEsporte: recortes(d.porEsporte),
    }))
    .sort((a, b) => b.lucroUnidades - a.lucroUnidades);

  // Esportes
  const sportMap = new Map<
    string,
    { total: number; greens: number; reds: number; lucro: number; apostado: number }
  >();
  bets.forEach((b) => {
    let cleanSport = (b.esporte || OUTROS_ESPORTES).trim() || OUTROS_ESPORTES;
    cleanSport = cleanSport.charAt(0).toUpperCase() + cleanSport.slice(1);
    const s = sportMap.get(cleanSport) || {
      total: 0,
      greens: 0,
      reds: 0,
      lucro: 0,
      apostado: 0,
    };
    s.total += 1;
    s.lucro += b.lucro;
    if (b.resultado === "GREEN") s.greens += 1;
    if (b.resultado === "RED") s.reds += 1;
    if (ehResolvida(b)) s.apostado += b.valor;
    sportMap.set(cleanSport, s);
  });

  const sports: SportBreakdown[] = Array.from(sportMap.entries())
    .map(([esporte, d]) => {
      let icone: "soccer" | "basketball" | "tennis" = "soccer";
      const lower = esporte.toLowerCase();
      if (lower.includes("nba") || lower.includes("basquete")) icone = "basketball";
      else if (lower.includes("tênis") || lower.includes("tenis")) icone = "tennis";

      return {
        esporte,
        icone,
        apostas: d.total,
        taxaAcerto: taxaDeAcerto(d.greens, d.reds),
        lucro: parseFloat(d.lucro.toFixed(2)),
        roi: d.apostado > 0 ? parseFloat(((d.lucro / d.apostado) * 100).toFixed(2)) : 0,
      };
    })
    .sort((a, b) => b.apostas - a.apostas);

  // Casas. Antes só contava volume, e a home prometia "lucro por casa" sem que
  // nenhuma tela mostrasse isso.
  const bookieMap = new Map<
    string,
    { apostas: number; lucro: number; apostado: number }
  >();
  bets.forEach((b) => {
    if (!b.casa) return;
    // Pela grafia escolhida, não pelo texto cru: senão a mesma casa escrita de
    // duas formas vira duas linhas do ranking, com as apostas repartidas (#289).
    const nome = grafia.nome(b.casa);
    const c = bookieMap.get(nome) || { apostas: 0, lucro: 0, apostado: 0 };
    c.apostas += 1;
    c.lucro += b.lucro;
    if (ehResolvida(b)) c.apostado += b.valor;
    bookieMap.set(nome, c);
  });

  const maxBookie = Math.max(...Array.from(bookieMap.values()).map((c) => c.apostas), 1);
  const bookies: BookieBreakdown[] = Array.from(bookieMap.entries())
    .map(([casa, c]) => ({
      casa,
      apostas: c.apostas,
      percentual: Math.round((c.apostas / maxBookie) * 100),
      lucro: parseFloat(c.lucro.toFixed(2)),
      apostado: parseFloat(c.apostado.toFixed(2)),
      roi: c.apostado > 0 ? parseFloat(((c.lucro / c.apostado) * 100).toFixed(2)) : 0,
    }))
    // Sem corte aqui de propósito: quantas casas mostrar é decisão de quem
    // desenha, não de quem calcula. O Painel e o card de Estatísticas cortam em
    // oito; o diálogo que lista todas precisa da lista inteira, e ela não podia
    // sair truncada da conta.
    .sort((a, b) => b.apostas - a.apostas);

  return {
    totalBets,
    greens,
    reds,
    pendings,
    voids,
    totalLucro: parseFloat(totalLucro.toFixed(2)),
    totalUnidades: reaisParaUnidades(totalLucro),
    totalApostado: parseFloat(totalApostado.toFixed(2)),
    taxaAcerto: taxaDeAcerto(greens, reds),
    roi: calcularRoi(bets),
    maiorGreen: parseFloat(maiorGreen.toFixed(2)),
    maiorRed: parseFloat(maiorRed.toFixed(2)),
    // Odds reais — antes eram três literais escritos no JSX da página de estatísticas
    somaOdds: parseFloat(bets.reduce((acc, b) => acc + b.odd, 0).toFixed(2)),
    oddMediaGeral: mediaDeOdd(bets),
    oddMediaGreen: mediaDeOdd(greenBets),
    oddMediaRed: mediaDeOdd(redBets),
    tipsters,
    sports,
    bookies,
  };
}

export type BetStats = ReturnType<typeof computeStatsFromBets>;
