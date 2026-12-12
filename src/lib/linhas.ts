/**
 * Da linha da planilha para a aposta: parsing e ordenação, sem I/O.
 *
 * Saiu de sheets.ts para poder ser reaproveitado fora do Next. O arquivo de
 * lá carrega googleapis e node:fs, que não existem em todo lugar onde estas
 * regras precisam valer — o painel-ponte do Apps Script foi o primeiro caso, e
 * saiu na #309.
 *
 * A separação fica, e por razão própria: aqui dentro não entra leitura de
 * planilha, credencial nem cache, só função pura. Isso faz GREEN, RED e VOID
 * terem **uma** definição, e faz os testes de `linhas.test.ts` rodarem sem
 * planilha, sem credencial e sem rede.
 *
 * Sem contagem aqui de propósito: a primeira versão desta frase dizia "setenta
 * testes" e já nasceu errada — a mesma mudança que a escreveu tirou um teste
 * deste arquivo, e eram 69.
 *
 * O dia em que isto virar dois lugares é o dia em que duas telas do mesmo grupo
 * passam a mostrar números diferentes.
 */
import type { BetItem, BetResult } from "./types";
import { reaisParaUnidades, VALOR_UNIDADE } from "./constants";
import { inicioDeHoje, parseDateTimestamp } from "./date";
import { SEM_DATA, ESPORTE_PADRAO } from "./padroes";

/**
 * Onde cada campo da aposta está na linha. `-1` significa ausente.
 *
 * Existe para a planilha poder mudar de forma sem derrubar o site. Até aqui a
 * leitura era posicional — `row[7]` *era* a odd — e inserir uma coluna no meio
 * não dava erro em lugar nenhum: o site passava a publicar odd no lugar de
 * valor, com cara de número certo. A planilha é editada por fora do
 * repositório, por gente e pelo planilhador, então essa suposição não se
 * sustentava.
 */
export interface MapaDeColunas {
  data: number;
  esporte: number;
  tipster: number;
  partida: number;
  tip: number;
  casa: number;
  odd: number;
  resultado: number;
  /** Stake em reais. `-1` nas abas já convertidas para unidade. */
  valor: number;
  /** Stake em unidades. `-1` nas abas que ainda guardam reais. */
  unidades: number;
  lucro: number;
  id: number;
  /**
   * A URL do mercado, que na mensagem do canal vem junto do nome da casa.
   * `-1` nas abas que não trazem a coluna.
   */
  link: number;
  /**
   * O ID de quem enviou a aposta. `-1` nas abas que não trazem a coluna.
   *
   * O nome é o que a tela mostra, e ele muda: alguém troca de @ no Telegram e
   * o histórico se parte em dois adms que são a mesma pessoa. O ID não muda, e
   * é por isso que ele existe — a chave do ranking, não o rótulo.
   */
  admId: number;
}

/**
 * O layout histórico, B..L, usado quando ninguém informa um mapa.
 *
 * Mantido para o teste de unidade continuar descrevendo linhas soltas, sem ter
 * de montar cabeçalho a cada caso.
 */
const MAPA_PADRAO: MapaDeColunas = {
  data: 0,
  esporte: 1,
  tipster: 2,
  partida: 3,
  tip: 4,
  casa: 5,
  valor: 6,
  odd: 7,
  resultado: 8,
  lucro: 9,
  id: 10,
  unidades: -1,
  link: -1,
  admId: -1,
};

/**
 * Os nomes de cabeçalho aceitos para cada campo, já normalizados.
 *
 * **O primeiro de cada lista é o canônico**: o que a planilha escreve e o que
 * o planilhador grava. Os seguintes são histórico, e existem para a planilha
 * poder ser renomeada aba por aba com o site no ar — entre a troca de uma aba
 * e a da seguinte, as duas formas são lidas e nenhum número muda.
 *
 * `tipster` e `unidades` mostram a regra em uso: a planilha escrevia TIPSTER e
 * UNIDADES e passa a escrever ADM e STAKE_U (#198). ADM porque o site, o canal
 * e o CSV exportado já dizem "adm", e a #187 traz ADM_ID — TIPSTER ao lado de
 * ADM_ID seriam dois nomes para a mesma pessoa. STAKE_U porque o par com
 * LUCRO_U precisa dizer a unidade dos dois lados.
 *
 * ## Batizando coluna nova
 *
 * - `MAIÚSCULAS_COM_UNDERSCORE`, no singular
 * - `_U` quer dizer *em unidade*; `_ID` quer dizer *identificador*
 * - o nome entra **aqui primeiro**, depois na planilha, depois no planilhador.
 *   Na ordem inversa a aba fica ilegível entre um passo e o outro, e aba
 *   ilegível é mês que some da tela
 */
const NOMES: Record<keyof MapaDeColunas, readonly string[]> = {
  data: ["data"],
  esporte: ["esporte"],
  tipster: ["adm", "tipster"],
  partida: ["partida"],
  tip: ["tip"],
  casa: ["casa"],
  valor: ["valor"],
  unidades: ["stake_u", "unidades", "stake"],
  odd: ["odd"],
  resultado: ["resultado"],
  lucro: ["lucro_u", "lucro/perda", "lucro"],
  id: ["msg_id", "record_id", "id"],
  link: ["link"],
  admId: ["adm_id"],
};

/**
 * Campos sem os quais a aba não é uma aba de apostas.
 *
 * `valor` e `unidades` ficam fora: basta UM dos dois, e é isso que deixa a
 * migração para unidade acontecer aba por aba, com o site no ar lendo as duas
 * formas ao mesmo tempo.
 *
 * `link`, `admId` e `id` também ficam fora, por outro motivo: coluna que o
 * planilhador ainda não escreve não pode derrubar a aba. **Ausente não é
 * falha, é campo vazio** — do contrário, acrescentar coluna no código apagaria
 * seis meses de histórico da tela até a planilha ser atualizada, que é a ordem
 * inversa da que esta lista de nomes existe para permitir.
 */
const OBRIGATORIOS = [
  "data",
  "esporte",
  "tipster",
  "partida",
  "tip",
  "casa",
  "odd",
  "resultado",
] as const;

/**
 * Os nomes canônicos das colunas obrigatórias, em caixa alta.
 *
 * Derivado de `NOMES` e `OBRIGATORIOS`, e **não datilografado**: é daqui que
 * sai a linha que ensina a forma da planilha a quem for ler o log do erro de
 * leitura, e essa linha não pode envelhecer sozinha. Já envelheceu uma vez —
 * dizia TIPSTER e "VALOR ou UNIDADES" meses depois de a #199 eleger ADM e
 * STAKE_U, e naquela época chegava assim **à tela**.
 *
 * Hoje não chega mais (#176): quem visita lê "Its columns are not in a shape
 * the site can read.", do dicionário, e a lista de colunas fica no
 * `console.error` do servidor — que é para quem ela sempre serviu. A derivação
 * continua valendo pelo mesmo motivo, só que para o outro leitor.
 */
export const COLUNAS_ESPERADAS: readonly string[] = OBRIGATORIOS.map((campo) =>
  NOMES[campo][0].toUpperCase()
);

/**
 * As duas colunas de aposta, das quais basta uma.
 *
 * Na ordem em que a linha de log as oferece: primeiro a canônica de hoje,
 * depois a que a migração ainda aceita.
 */
export const COLUNAS_DE_STAKE: readonly string[] = [
  NOMES.unidades[0].toUpperCase(),
  NOMES.valor[0].toUpperCase(),
];

/** Minúsculas, sem acento e sem espaço de sobra: "LUCRO/PERDA" casa com "lucro/perda". */
function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();
}

/**
 * O mapa de uma linha de cabeçalho, ou `null` se ela não for um cabeçalho.
 *
 * Devolver `null` em vez de um mapa pela metade é o ponto: meia leitura vira
 * número errado no ar, e a regra do projeto é que falha de leitura apareça
 * como falha.
 */
export function mapaDeCabecalho(linha: readonly string[]): MapaDeColunas | null {
  const indices = new Map<string, number>();
  linha.forEach((celula, i) => {
    const nome = normalizar(celula || "");
    // `set` só na primeira ocorrência: coluna repetida não rouba a anterior.
    if (nome && !indices.has(nome)) indices.set(nome, i);
  });

  const achar = (campo: keyof MapaDeColunas): number => {
    for (const nome of NOMES[campo]) {
      const i = indices.get(nome);
      if (i !== undefined) return i;
    }
    return -1;
  };

  const mapa: MapaDeColunas = {
    data: achar("data"),
    esporte: achar("esporte"),
    tipster: achar("tipster"),
    partida: achar("partida"),
    tip: achar("tip"),
    casa: achar("casa"),
    odd: achar("odd"),
    resultado: achar("resultado"),
    valor: achar("valor"),
    unidades: achar("unidades"),
    lucro: achar("lucro"),
    id: achar("id"),
    link: achar("link"),
    admId: achar("admId"),
  };

  if (OBRIGATORIOS.some((campo) => mapa[campo] < 0)) return null;
  // Sem nenhuma das duas não há aposta nenhuma para contar.
  if (mapa.valor < 0 && mapa.unidades < 0) return null;

  return mapa;
}

/**
 * Em que coluna está a DATA nesta linha de cabeçalho, ou `-1`.
 *
 * Existe separado do `mapaDeCabecalho` porque quem pergunta isto ainda não
 * sabe se a aba é de apostas: a conferência de mês da leitura pública roda
 * **antes** de montar o mapa, para decidir se vale a pena ler a aba. Pedindo o
 * mapa inteiro, uma aba com DATA e sem ODD seria recusada como "aba
 * inexistente" em vez de "cabeçalho que não dá para ler" — a mensagem errada
 * para o problema, e a pior das três de errar.
 *
 * Usa a mesma lista de nomes e a mesma normalização do mapa, de propósito:
 * duas noções de "o que é a coluna DATA" é como a leitura volta a divergir.
 */
export function colunaDeData(linha: readonly string[]): number {
  for (let i = 0; i < linha.length; i++) {
    // Primeira ocorrência vence, como no mapa.
    if (NOMES.data.includes(normalizar(linha[i] || ""))) return i;
  }
  return -1;
}

/**
 * Procura o cabeçalho nas primeiras linhas e devolve onde os dados começam.
 *
 * A aba do grupo **tinha** duas linhas de enfeite antes do cabeçalho, e fixar
 * a linha 4 era a outra metade da suposição posicional. Hoje a aba está limpa
 * e o cabeçalho é a primeira linha — mas procurar resolve as duas formas, e é
 * o que permite ao cabeçalho subir ou descer sem combinar com ninguém.
 *
 * Os **dois** leitores passam por aqui: o que tem credencial, em `sheets.ts`,
 * e o público, em `planilhaPublica.ts`. O público fixava a linha 0 até a #207,
 * e é ele que roda em produção — onde não há credencial. A tolerância morava
 * só no caminho que o site não usa no ar.
 */
export function localizarCabecalho(
  linhas: readonly (readonly string[])[],
  limite = 10
): { mapa: MapaDeColunas; primeiraLinha: number } | null {
  const ate = Math.min(limite, linhas.length);
  for (let i = 0; i < ate; i++) {
    const mapa = mapaDeCabecalho(linhas[i]);
    if (mapa) return { mapa, primeiraLinha: i + 1 };
  }
  return null;
}

export function parseCurrency(str: string): number {
  if (!str) return 0;
  // "-R$ 50,00", "R$ 150,00", "-R$160,00", "R$11.771,29"
  const cleaned = str
    .replace(/R\$/g, "")
    .replace(/\s+/g, "")
    .replace(/\./g, "")
    .replace(",", ".");
  const num = parseFloat(cleaned);
  return Number.isNaN(num) ? 0 : num;
}

/**
 * Número de unidades: "0,25", "0.25", "0.25u", "1u", "-0,5".
 *
 * Separado do `parseOdd` porque o default deles é oposto e por bom motivo:
 * odd ausente vale 1 (multiplicador neutro), stake ausente vale 0 (não houve
 * aposta). Trocar os dois faria aposta vazia virar uma unidade apostada.
 *
 * O "u" da mensagem do canal é descartado aqui, para a planilha poder guardar
 * tanto `0.25` quanto `0.25u` sem que a conta mude.
 */
export function parseUnidades(str: string): number {
  if (!str) return 0;

  const limpo = str.replace(/[^\d,.-]/g, "");
  // Com os dois separadores, o ponto é milhar e a vírgula é decimal
  // ("1.234,5"). Com só a vírgula, ela é o decimal ("0,25").
  const normalizado =
    limpo.includes(",") && limpo.includes(".")
      ? limpo.replace(/\./g, "").replace(",", ".")
      : limpo.replace(",", ".");

  const num = parseFloat(normalizado);
  return Number.isNaN(num) ? 0 : num;
}

/**
 * Só o que pode virar `href` passa: `https://` e mais nada.
 *
 * A URL vem da mensagem do canal, ou seja, é texto de fora do repositório que
 * um dia aterrissa num atributo de HTML. `javascript:alert(1)` num `href` é
 * script executando no domínio do site, e `data:text/html,...` é uma página
 * inteira servida como se fosse nossa. Peneirar no `href` seria tarde: basta
 * um lugar novo esquecer a peneira. Então a peneira é aqui, na leitura — o que
 * não é `https:` nunca chega a existir como link.
 *
 * Fora o esquema, recusa espaço, aspas, sinal de maior e menor, acento grave e
 * barra invertida: nenhum deles tem o que fazer numa URL de casa de aposta, e
 * todos são a saída de um atributo para o documento.
 *
 * Nada de `new URL()` aqui: o motivo era o V8 do Apps Script, onde `URL` não
 * existe, e o painel-ponte saiu na #309. A expressão fica porque trocar peneira
 * que funciona por outra é risco sem ganho — e porque a #384 pergunta se esta
 * peneira inteira ainda tem o que peneirar: nada na tela lê `bet.link`.
 */
const LINK_PERMITIDO = /^https:\/\/[^\s"'<>`\\]+$/i;

export function linkSeguro(bruto: string): string {
  const limpo = bruto.trim();
  return LINK_PERMITIDO.test(limpo) ? limpo : "";
}

export function parseOdd(str: string): number {
  if (!str) return 1.0;
  const num = parseFloat(str.replace(",", ".").trim());
  return Number.isNaN(num) ? 1.0 : num;
}

/**
 * As palavras de cada categoria, e por que umas são radical e outras não.
 *
 * A célula RESULTADO é digitada por gente, e a mesma aposta já apareceu como
 * "GANHA", "GANHOU", "WON", "LOST" e "PERDEU". Enquanto a lista era de palavras
 * inteiras, cada conjugação que ninguém previu virava PENDENTE em silêncio:
 * `GANHOU` não contém `GANHA`, `WON` não contém `WIN` e `LOST` não contém
 * `LOSS` (#285). Então em português o que entra é o radical: `GANH` e `PERD`
 * cobrem as formas que existem e as que ainda não foram escritas.
 *
 * Em inglês não há radical seguro, e as quatro ficam por extenso: `WIN` e `WON`
 * só compartilham o W, e `LOSS` e `LOST` compartilham `LOS`, que casaria "Los
 * Angeles" caído na coluna errada.
 *
 * Linha mal lida não é só uma aposta fora da conta. Em `linhasParaBets`,
 * PENDENTE com a coluna LUCRO preenchida fica com o lucro declarado — e o ROI
 * soma o lucro de todas as apostas, mas só a stake das resolvidas (#283, #284).
 * Lucro no numerador sem stake no denominador **infla** o ROI publicado.
 */
const PALAVRAS_DE_VOID = ["VOID", "ANULAD", "CANCELAD", "REEMBOLS", "DEVOLVID"];
const PALAVRAS_DE_GREEN = ["GREEN", "WIN", "WON", "GANH"];
const PALAVRAS_DE_RED = ["RED", "LOSS", "LOST", "PERD"];

const contemUma = (r: string, palavras: readonly string[]): boolean =>
  palavras.some((palavra) => r.includes(palavra));

/**
 * A ordem das três regras é significativa: cada uma está onde está por um
 * motivo, e trocar a sequência muda a categoria de células que hoje acertam.
 */
export function parseResultado(raw: string): BetResult {
  const r = raw.toUpperCase();
  // VOID antes de tudo: "ANULADA" e "REEMBOLSADA" não podem cair em GREEN/RED
  if (contemUma(r, PALAVRAS_DE_VOID)) return "VOID";
  // "HALF LOST" contém LOST e cairia em RED por acidente. Perda/ganho parcial
  // fica na categoria do sinal, e o lucro real vem da coluna LUCRO da planilha.
  if (r.includes("HALF")) return contemUma(r, PALAVRAS_DE_GREEN) ? "GREEN" : "RED";
  if (contemUma(r, PALAVRAS_DE_GREEN)) return "GREEN";
  if (contemUma(r, PALAVRAS_DE_RED)) return "RED";
  return "PENDENTE";
}
/**
 * Transforma as linhas B..L em apostas. Igual para API e leitura pública.
 *
 * Exportada — junto dos quatro parsers acima — para o teste alcançar. São as
 * funções onde um engano vira número errado no ar sem quebrar nada, que é
 * exatamente o tipo de defeito que só teste pega.
 */
export function linhasParaBets(
  tab: string,
  rows: string[][],
  mapa: MapaDeColunas = MAPA_PADRAO
): BetItem[] {
  const bets: BetItem[] = [];
  const emUnidades = mapa.unidades >= 0;

  rows.forEach((row, index) => {
    /** Célula pelo mapa; coluna ausente (`-1`) devolve vazio. */
    const cel = (coluna: number): string =>
      coluna < 0 ? "" : (row[coluna] || "").trim();

    const dataStr = cel(mapa.data);
    const partida = cel(mapa.partida);
    if (!dataStr && !partida) return;

    const odd = parseOdd(cel(mapa.odd));
    const resultado = parseResultado(cel(mapa.resultado) || "PENDENTE");

    // A stake vem em reais ou em unidades, conforme a aba, e o BetItem carrega
    // as duas. Converter aqui é o que deixa o site ler, no mesmo dia, uma aba
    // já migrada e outra ainda em reais.
    const valor = emUnidades
      ? parseUnidades(cel(mapa.unidades)) * VALOR_UNIDADE
      : parseCurrency(cel(mapa.valor));

    // O lucro declarado segue a unidade da própria aba: numa aba de unidades,
    // "0,25" é um quarto de unidade, e não vinte e cinco centavos.
    const lucroRaw = cel(mapa.lucro);
    const lucroDeclarado = emUnidades
      ? parseUnidades(lucroRaw) * VALOR_UNIDADE
      : parseCurrency(lucroRaw);

    let lucro = 0;
    if (resultado === "VOID") {
      lucro = 0;
    } else if (lucroRaw) {
      lucro = lucroDeclarado;
    } else if (resultado === "GREEN") {
      lucro = valor * (odd - 1);
    } else if (resultado === "RED") {
      lucro = -valor;
    }

    // Os dois campos da #187 entram só quando têm conteúdo, e não como string
    // vazia. O motivo era o painel-ponte, que serializava as apostas em JSON e
    // guardava em pedaços de 80 KB no cache do Apps Script: `"link":"",
    // "admId":""` em mil e trezentas apostas era um pedaço inteiro de nada. Ele
    // saiu na #309.
    //
    // A omissão fica porque `admId` opcional é o que distingue "a planilha não
    // traz a coluna" de "a aposta não tem adm" — seis meses de aba antiga não
    // têm a coluna, e string vazia apagaria essa diferença. O `link` está na
    // #384, que pergunta se ele serve a alguém.
    const link = linkSeguro(cel(mapa.link));
    const admId = cel(mapa.admId);

    bets.push({
      id: cel(mapa.id) || `${tab}-${index + 4}`,
      data: dataStr || SEM_DATA,
      esporte: cel(mapa.esporte) || ESPORTE_PADRAO,
      // Célula vazia chega **vazia** (#226): quem nomeia o que falta é a tela,
      // pelo `CAMPO_VAZIO` de `src/texto/forma.ts`, e não este arquivo. Antes
      // daqui saíam "Geral", "Aposta Registrada", "Aposta" e "Sem Casa", e as
      // quatro iam à tela em português num site inglês.
      //
      // Esvaziar é mais seguro que traduzir, e não é questão de gosto: a
      // comparação que esconde o selo do adm vive num componente de cliente
      // (`bets/page.tsx` é "use client"), então a constante viaja no bundle do
      // navegador enquanto a aposta chega do servidor a cada 60 s. Trocar o
      // valor faria, por uma janela de deploy, dado novo encontrar constante
      // velha — e o selo apareceria em toda aposta sem adm, sem erro nenhum.
      // Com o campo vazio, `bet.tipster && …` já é falso: o código **antigo**
      // acerta com o dado novo.
      tipster: cel(mapa.tipster),
      partida,
      tip: cel(mapa.tip),
      casa: cel(mapa.casa),
      // Três casas: a planilha tem odds como 2,625, e duas as mostravam
      // "2,63" no feed, no detalhe e no CSV. A tela escreve a terceira só
      // quando ela existe (`formatarOddExata`).
      odd: parseFloat(odd.toFixed(3)),
      valor: parseFloat(valor.toFixed(2)),
      unidades: reaisParaUnidades(valor),
      resultado,
      lucro: parseFloat(lucro.toFixed(2)),
      ...(link ? { link } : {}),
      ...(admId ? { admId } : {}),
    });
  });

  return ordenarApostas(bets);
}
/**
 * Ordem do feed: mais recente primeiro, com as de longo prazo no fim.
 *
 * Duas regras, nesta ordem.
 *
 * **Aposta de longo prazo pendente vai para o fim.** Campeão de campeonato,
 * artilheiro e rebaixamento são lançados com a data do evento, meses à frente.
 * Ordenando só por data decrescente, elas ficavam acima das apostas de hoje —
 * e a primeira linha do feed, que qualquer um lê como "a mais recente", era uma
 * aposta que só resolve no ano que vem. Entre elas, a que resolve antes vem
 * primeiro. Quando o resultado sai, a aposta deixa de ser pendente e volta ao
 * lugar cronológico dela.
 *
 * **O resto é do mais recente para o mais antigo, com desempate dentro do
 * mesmo dia.** Ordenar só pela data preservava a ordem da planilha, que é
 * crescente: "Latest Recorded Bets" mostrava as PRIMEIRAS do dia. A
 * posição na planilha desempata.
 *
 * Nada aqui muda número: a aposta de longo prazo continua contando no ROI, no
 * investido e nos pendentes exatamente como contava. Isto é ordenação.
 */
export function ordenarApostas(bets: BetItem[], ref: Date = new Date()): BetItem[] {
  const hoje = inicioDeHoje(ref);

  return bets
    .map((bet, posicao) => {
      const ts = parseDateTimestamp(bet.data);
      return {
        bet,
        posicao,
        ts,
        longoPrazo: bet.resultado === "PENDENTE" && ts > hoje,
      };
    })
    .sort((a, b) => {
      if (a.longoPrazo !== b.longoPrazo) return a.longoPrazo ? 1 : -1;
      // Entre as de longo prazo, a que resolve antes vem primeiro.
      if (a.longoPrazo) return a.ts - b.ts || a.posicao - b.posicao;
      return b.ts - a.ts || b.posicao - a.posicao;
    })
    .map((x) => x.bet);
}
