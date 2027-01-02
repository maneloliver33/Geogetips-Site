/**
 * Leitura da planilha SEM credencial nenhuma, aproveitando que ela está
 * compartilhada publicamente. Serve como caminho padrão: o site sobe no Vercel
 * sem service account, sem JSON, sem segredo para vazar.
 *
 * Limitação: o endpoint gviz não erra quando a aba não existe — ele devolve a
 * primeira aba da planilha. Por isso toda aba lida é validada pelo conteúdo.
 */

import { colunaDeData, localizarCabecalho } from "./linhas";

const BASE = "https://docs.google.com/spreadsheets/d";

/** Divide uma linha de CSV respeitando aspas e vírgulas dentro do campo. */
function parseLinhaCsv(linha: string): string[] {
  const campos: string[] = [];
  let atual = "";
  let dentroDeAspas = false;

  for (let i = 0; i < linha.length; i++) {
    const c = linha[i];

    if (dentroDeAspas) {
      if (c !== '"') {
        atual += c;
      } else if (linha[i + 1] === '"') {
        atual += '"'; // aspas escapadas dentro do campo
        i++;
      } else {
        dentroDeAspas = false;
      }
      continue;
    }

    if (c === '"') {
      dentroDeAspas = true;
    } else if (c === ",") {
      campos.push(atual);
      atual = "";
    } else {
      atual += c;
    }
  }

  campos.push(atual);
  return campos;
}

/** CSV completo em matriz. Lida com quebras de linha dentro de campos citados. */
function parseCsv(texto: string): string[][] {
  const linhas: string[] = [];
  let atual = "";
  let dentroDeAspas = false;

  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (c === '"') {
      dentroDeAspas = !dentroDeAspas;
      atual += c;
    } else if ((c === "\n" || c === "\r") && !dentroDeAspas) {
      if (c === "\r" && texto[i + 1] === "\n") i++;
      linhas.push(atual);
      atual = "";
    } else {
      atual += c;
    }
  }
  if (atual) linhas.push(atual);

  return linhas.map(parseLinhaCsv);
}

function urlCsvDaAba(spreadsheetId: string, aba: string): string {
  // O ID vai codificado como cerca, e não como conserto: `idDePlanilha`
  // (`src/lib/sheets.ts`) já recusa o que não tem forma de ID, e sobre um ID
  // válido — letra, dígito, `-` e `_` — isto não muda nada. Está aqui porque
  // esta função é exportada por módulo próprio e não tem como saber por onde o
  // valor passou (#331).
  return `${BASE}/${encodeURIComponent(spreadsheetId)}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(aba)}`;
}

/**
 * Qual das duas ordens a coluna DATA está usando (#328).
 *
 * ## Por que a regex não serve, e nunca serviu
 *
 * `pertenceAoMes` exige `^\d{2}/\d{2}/\d{4}$`, e isso **não afirma o formato**:
 * `DD/MM/YYYY` e `MM/DD/YYYY` casam a mesma regex. `03/09/2026` passa nas duas
 * leituras. A regex não recusa a ordem trocada — ela a **aceita e interpreta ao
 * contrário**, calada. Formato mais estrito não ajudaria: as duas formas têm a
 * mesma forma.
 *
 * ## O discriminador que funciona
 *
 * Uma data é inequívoca quando um dos dois primeiros números passa de 12:
 *
 * | linha | o que ela prova |
 * | --- | --- |
 * | `13/09/2026` | o primeiro campo é o dia — `DD/MM` |
 * | `09/13/2026` | o segundo campo é o dia — `MM/DD`, locale trocado |
 * | `03/09/2026` | nada: cabe nas duas |
 *
 * Numa aba de um mês há quase sempre linha de dia maior que 12 — medido em
 * Dezembro26, há linhas de 13 a 31 —, então o veredicto é alcançável na prática.
 *
 * ## Os quatro estados, e por que nenhum deles pode ser mentira
 *
 * - `dia-primeiro`: achou dia maior que 12 na primeira posição, e nenhum na
 *   segunda. É o formato que o projeto inteiro supõe.
 * - `mes-primeiro`: o contrário. O locale do documento virou, e ler assim
 *   reordenaria o feed e desenharia a curva errada **mostrando os mesmos
 *   totais**.
 * - `ambiguo`: nenhuma linha decide. Não é falha — é aba com poucas linhas, todas
 *   de dia até 12. Tratar isto como erro faria o começo de todo mês acusar
 *   defeito.
 * - `misturado`: achou prova das duas. A coluna tem linhas em formatos
 *   diferentes, o que acontece quando alguém edita à mão com outro locale.
 *   Estado próprio de propósito: encaixá-lo em `mes-primeiro` seria afirmar uma
 *   ordem que a coluna não tem.
 */
export type FormatoDaData = "dia-primeiro" | "mes-primeiro" | "ambiguo" | "misturado";

export function formatoDaColunaData(linhas: string[][], coluna: number): FormatoDaData {
  let diaPrimeiro = 0;
  let mesPrimeiro = 0;

  for (const l of linhas) {
    const m = (l[coluna] || "").trim().match(/^(\d{2})\/(\d{2})\/\d{4}$/);
    if (!m) continue;
    const primeiro = Number.parseInt(m[1], 10);
    const segundo = Number.parseInt(m[2], 10);
    if (primeiro > 12 && segundo <= 12) diaPrimeiro += 1;
    else if (segundo > 12 && primeiro <= 12) mesPrimeiro += 1;
  }

  if (diaPrimeiro > 0 && mesPrimeiro > 0) return "misturado";
  if (diaPrimeiro > 0) return "dia-primeiro";
  if (mesPrimeiro > 0) return "mes-primeiro";
  return "ambiguo";
}

/**
 * Confere se as linhas realmente pertencem à aba pedida, comparando o mês/ano
 * da coluna DATA com o nome da aba. É o que impede a aba-fallback do gviz de
 * entrar no lugar de um mês que não existe.
 *
 * `colunaData` é parâmetro, e obrigatório, porque aqui havia um `l[1]` fixo —
 * a coluna DATA enquanto a planilha tinha a coluna A de enfeite. A faxina
 * encostou a tabela na coluna A, a DATA virou `l[0]`, e esta função passou a
 * recusar as seis abas: nenhuma linha casava com a data, `porMes` ficava
 * vazio, `doEsperado` dava zero e cada mês era dado como inexistente. Era o
 * último leitor posicional do projeto, e ficou atrás da #192 por rodar antes
 * de existir um mapa de cabeçalho.
 *
 * Decide pelo mês da **maioria** das linhas, e não pelo da primeira: se a
 * primeira linha de um mês novo fosse uma aposta de longo prazo, a aba passaria
 * por inexistente e o mês inteiro sumiria do site.
 *
 * Aposta de longo prazo guarda a data do evento, meses à frente, e por isso
 * **não vota**: contar essas linhas fazia o mesmo mês sumir pelo motivo
 * contrário, bastando serem mais que as do dia — o que acontece justamente nos
 * primeiros dias de um mês, quando a aba tem poucas linhas.
 *
 * Quem denuncia a aba-fallback do gviz é linha de mês **anterior** ao pedido:
 * a varredura só sonda meses até o corrente, então a aba que vem no lugar é
 * sempre de um mês já passado, e as linhas dela contam e vencem o esperado,
 * que fica em zero.
 */
export function pertenceAoMes(
  linhas: string[][],
  mes: number,
  ano2: number,
  colunaData: number
): boolean {
  const limite = (2000 + ano2) * 100 + mes;
  const porMes = new Map<number, number>();
  for (const l of linhas) {
    const data = (l[colunaData] || "").trim();
    const m = data.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!m) continue;
    const ordem = parseInt(m[3], 10) * 100 + parseInt(m[2], 10);
    if (ordem > limite) continue;
    porMes.set(ordem, (porMes.get(ordem) ?? 0) + 1);
  }
  // Aba sem nenhuma linha do mês pedido: não dá para afirmar que é a certa
  const doEsperado = porMes.get(limite) ?? 0;
  if (doEsperado === 0) return false;
  return Array.from(porMes.values()).every((n) => n <= doEsperado);
}

interface AbaPublica {
  aba: string;
  linhas: string[][];
  /**
   * A linha de cabeçalho, para o leitor achar as colunas pelo nome.
   *
   * Vem separada das linhas de dados porque o gviz já a consome: no CSV ela é
   * a primeira linha, e `linhas` começa depois dela. Sem devolvê-la, o único
   * jeito de saber onde está a ODD seria contar colunas — que é o que esta
   * mudança existe para acabar.
   */
  cabecalho: string[];
}

/**
 * Por que a leitura não deu certo.
 *
 * As quatro são coisas diferentes e exigem respostas diferentes, e foi por
 * devolver `null` para as primeiras três que o site passou meses podendo acusar
 * a causa errada: em 01/10/2026 o antivírus interceptou o HTTPS, o Node recusou o
 * certificado, e a tela mandou conferir o compartilhamento de uma planilha que
 * estava pública.
 *
 * - `nao-publica`: o gviz devolveu HTML. A planilha não está compartilhada.
 * - `outro-mes`: veio a aba-fallback do gviz. A aba pedida **não existe**, e
 *   esta é a única das três que é resposta definitiva sobre a aba.
 * - `falhou`: não deu para ler — HTTP ruim, rede, DNS, certificado, tempo
 *   esgotado. Não diz nada sobre a aba existir ou não.
 * - `data-trocada`: a coluna DATA está em `MM/DD/YYYY`, ou em dois formatos ao
 *   mesmo tempo. A aba existe e foi lida; o que não dá é confiar nas datas. Sem
 *   este motivo, `pertenceAoMes` recusava a aba e o site a dava por
 *   **inexistente** — acusando a aba de não existir quando o problema é o locale
 *   do documento (#328).
 */
export type MotivoDeFalha = "nao-publica" | "outro-mes" | "falhou" | "data-trocada";

export type LeituraPublica =
  | ({ ok: true } & AbaPublica)
  | { ok: false; motivo: MotivoDeFalha; detalhe?: string };

/** Quantos elos da cadeia de causas entram na frase, para ela nao crescer sem fim. */
const ELOS_DA_CAUSA = 4;

/**
 * A frase que nomeia um erro de rede, com a causa e nao so o embrulho.
 *
 * `fetch failed` nao e o erro: e a mensagem generica que o `fetch` do Node poe
 * por cima de qualquer falha de conexao. O erro esta em `cause`, e as vezes
 * numa cadeia — e era ele que este arquivo deitava fora (#683).
 *
 * A diferenca e pratica. `ENOTFOUND` e DNS; `ECONNRESET` e o outro lado a
 * derrubar; `UND_ERR_CONNECT_TIMEOUT` e nao ter chegado a ligar; certificado e
 * outra coisa ainda. Cada uma leva a um conserto diferente, e sem o nome nao
 * ha como escolher — o que custou duas leituras erradas da mesma falha.
 *
 * `AggregateError` entra porque e o que o Node monta quando tentou varios
 * enderecos do mesmo host e todos falharam: a mensagem de fora e vazia, e o
 * que interessa esta em `errors`.
 *
 * O teto de elos e o `vistos` nao sao zelo: cadeia de causas pode ser circular,
 * e uma frase de log que nao termina derruba o que a escreve.
 */
export function detalheDoErro(erro: unknown, elos = ELOS_DA_CAUSA): string {
  const partes: string[] = [];
  const vistos = new Set<unknown>();
  let atual: unknown = erro;

  while (atual instanceof Error && partes.length < elos && !vistos.has(atual)) {
    vistos.add(atual);
    const codigo = (atual as { code?: unknown }).code;
    const dentro =
      atual instanceof AggregateError
        ? [...new Set(atual.errors.map((e: unknown) => detalheDoErro(e, 1)))].join(", ")
        : "";
    const texto = [atual.message, dentro].filter(Boolean).join(": ");
    partes.push(typeof codigo === "string" ? `${texto} [${codigo}]` : texto);
    atual = atual.cause;
  }

  if (partes.length === 0) return String(erro);
  return partes.join(" <- ");
}

/**
 * Lê uma aba pública e, quando não dá certo, diz por quê.
 *
 * Nunca lança: o erro de rede vira `motivo: "falhou"` com a causa em
 * `detalhe`, para quem chama decidir o que fazer com a informação em vez de
 * descobri-la por exclusão.
 */
export async function lerAbaPublica(
  spreadsheetId: string,
  aba: string,
  mesEsperado?: { mes: number; ano2: number }
): Promise<LeituraPublica> {
  let res: Response;
  try {
    res = await fetch(urlCsvDaAba(spreadsheetId, aba), {
      // Deixa o cache do Next tomar conta; sem isto cada render refaz a chamada.
      //
      // Este número é a **fonte única** da frescura de quem lê a planilha, a
      // home inclusive (#372). A home declarava o dela, com o mesmo 60, e a
      // declaração era inerte — a coincidência era o que escondia. Medido em
      // dois builds, na coluna `Revalidate` da tabela de rotas: sem a
      // declaração de lá, `/en` reporta `1m`; com este número em 30s, reporta
      // `30s`. Quem governa é esta linha.
      //
      // E o prazo é o mesmo da API de propósito: com valores diferentes, home e
      // painel mostrariam totais diferentes do mesmo dado.
      next: { revalidate: 60 },
    });
  } catch (erro) {
    return { ok: false, motivo: "falhou", detalhe: detalheDoErro(erro) };
  }

  if (!res.ok) {
    return { ok: false, motivo: "falhou", detalhe: `HTTP ${res.status}` };
  }

  const texto = await res.text();
  // O gviz devolve HTML quando a planilha não é pública
  if (texto.trimStart().startsWith("<")) {
    return { ok: false, motivo: "nao-publica" };
  }

  const todas = parseCsv(texto);

  /*
   * Onde está o cabeçalho — procurado, e não fixado na linha 0 (#207).
   *
   * O gviz consome a primeira linha da aba como rótulo de coluna e devolve o
   * resto. Com a aba limpa de hoje as duas coisas coincidem: a linha 0 do CSV
   * **é** o cabeçalho, `localizarCabecalho` o acha ali, e a leitura não muda
   * em nada.
   *
   * Com uma linha de enfeite antes do cabeçalho elas deixam de coincidir: o
   * gviz rotula as colunas com o enfeite, o cabeçalho de verdade desce para o
   * meio dos dados, e fixar a linha 0 fazia a aba inteira ser recusada. O
   * caminho com credencial já procurava; este não — e é este que roda em
   * produção, onde não há credencial.
   *
   * Sem cabeçalho achado, fica exatamente como antes: linha 0, dados a partir
   * da 1. Quem recusa a aba é o `mapaDeCabecalho` adiante, com a frase que
   * explica a forma esperada — e não esta função, que de propósito não afirma
   * nada sobre a aba.
   *
   * Pular mais do que o cabeçalho descartaria apostas reais, e já aconteceu:
   * por isso o corte é onde ele está, e não um número combinado.
   */
  const achado = localizarCabecalho(todas);
  const primeiraDeDados = achado ? achado.primeiraLinha : 1;
  const cabecalho = todas[primeiraDeDados - 1] ?? [];
  const linhas = todas
    .slice(primeiraDeDados)
    .filter((l) => l.some((c) => c.trim() !== ""));

  const colunaData = colunaDeData(cabecalho);
  /*
   * Sem coluna DATA não há conferência de mês possível, e a aba segue.
   *
   * Recusar aqui seria devolver "outro-mes", a única das três falhas que
   * **afirma** algo sobre a aba: o mês sairia da lista e desapareceria do site
   * em silêncio — exatamente o que esta conferência existe para evitar. Quem
   * recusa aba sem cabeçalho legível é o `mapaDeCabecalho`, logo depois, e ele
   * diz isso com essas palavras.
   *
   * A proteção contra a aba-fallback do gviz não afrouxa: a aba que vem no
   * lugar é uma aba de apostas de outro mês, com cabeçalho e com DATA, e cai
   * na conferência normal.
   */
  /*
   * A ordem da coluna DATA, **antes** da conferência de mês (#328).
   *
   * Tem de vir antes porque `pertenceAoMes` lê a data pela ordem suposta: com o
   * locale do documento virado, ela recusaria a aba e o site a daria por
   * **inexistente** — acusando a planilha de não ter o mês quando o problema é o
   * locale. Era o defeito, e ele é calado porque a regex aceita as duas ordens.
   *
   * `ambiguo` segue: aba de começo de mês, com todas as linhas de dia até 12,
   * não decide nada e não é falha.
   */
  const formato = colunaData >= 0 ? formatoDaColunaData(linhas, colunaData) : "ambiguo";
  if (formato === "mes-primeiro" || formato === "misturado") {
    // O diagnóstico específico vai ao log; a tela recebe a frase de
    // `cabecalho`, pela decisão escrita em `causaDaLeitura`. Aqui está o que a
    // tela não pode dizer: qual é a causa de verdade, e onde mexê-la.
    console.warn(
      `[planilha] a aba "${aba}" tem a coluna DATA em ${
        formato === "misturado" ? "dois formatos ao mesmo tempo" : "MM/DD/YYYY"
      }, e o site lê DD/MM/YYYY. Confira o locale do documento em ` +
        "Arquivo > Configurações da planilha. Lida como está, a aba reordenaria o " +
        "feed e desenharia a curva errada mostrando os mesmos totais."
    );
    return { ok: false, motivo: "data-trocada" };
  }

  if (
    mesEsperado &&
    colunaData >= 0 &&
    !pertenceAoMes(linhas, mesEsperado.mes, mesEsperado.ano2, colunaData)
  ) {
    return { ok: false, motivo: "outro-mes" };
  }

  return { ok: true, aba, linhas, cabecalho };
}
