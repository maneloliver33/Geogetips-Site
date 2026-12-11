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
 * As três são coisas diferentes e exigem respostas diferentes, e foi por
 * devolver `null` para as três que o site passou meses podendo acusar a causa
 * errada: em 01/10/2026 o antivírus interceptou o HTTPS, o Node recusou o
 * certificado, e a tela mandou conferir o compartilhamento de uma planilha que
 * estava pública.
 *
 * - `nao-publica`: o gviz devolveu HTML. A planilha não está compartilhada.
 * - `outro-mes`: veio a aba-fallback do gviz. A aba pedida **não existe**, e
 *   esta é a única das três que é resposta definitiva sobre a aba.
 * - `falhou`: não deu para ler — HTTP ruim, rede, DNS, certificado, tempo
 *   esgotado. Não diz nada sobre a aba existir ou não.
 */
export type MotivoDeFalha = "nao-publica" | "outro-mes" | "falhou";

export type LeituraPublica =
  | ({ ok: true } & AbaPublica)
  | { ok: false; motivo: MotivoDeFalha; detalhe?: string };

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
      // Deixa o cache do Next tomar conta; sem isto cada render refaz a chamada
      next: { revalidate: 60 },
    });
  } catch (erro) {
    const detalhe = erro instanceof Error ? erro.message : String(erro);
    return { ok: false, motivo: "falhou", detalhe };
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
  if (
    mesEsperado &&
    colunaData >= 0 &&
    !pertenceAoMes(linhas, mesEsperado.mes, mesEsperado.ano2, colunaData)
  ) {
    return { ok: false, motivo: "outro-mes" };
  }

  return { ok: true, aba, linhas, cabecalho };
}
