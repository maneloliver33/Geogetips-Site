/**
 * O aquecimento da suíte de tela: pedir cada rota uma vez antes do primeiro
 * teste (#133).
 *
 * ## Por que existe
 *
 * A #133 descreve a primeira navegação de uma rodada fria estourando 30 s,
 * com as seguintes a voltar para 400-800 ms. O servidor **está** no ar quando
 * o primeiro teste corre — o `webServer.url` já o sondou —, mas sondar a
 * origem não é o mesmo que renderizar uma página: a origem sai do middleware
 * com 307 para `/en` sem tocar em rota nenhuma.
 *
 * Aquecer é pedir cada rota uma vez. A primeira renderização passa a ser deste
 * script, que não tem teto de teste a estourar, e a primeira do navegador já
 * encontra tudo quente.
 *
 * ## Por que em série
 *
 * Dez renderizações frias ao mesmo tempo fabricam a contenção que a #213 mediu
 * e que a #214 resolveu pondo a suíte em um worker. Aquecer em paralelo seria
 * repor o problema do lado de cá.
 *
 * ## O que ele NÃO faz
 *
 * Não reprova a rodada por lentidão: o aquecimento mede, imprime e segue. Quem
 * reprova por tempo é o teste, com o teto dele. Um aquecimento que reprovasse
 * aos 30 s seria o mesmo teto escondido noutro sítio, e a #133 recusa isso em
 * letra redonda.
 *
 * Reprova, sim, rota que **não responda 200**: isso não é lentidão, é rota
 * quebrada ou endereço errado em `e2e/rotas.ts`, e sair calado aqui deixaria a
 * suíte inteira a bater numa porta que não existe.
 */

/** O teto por rota. Generoso de propósito: ver o docblock acima. */
const TETO_POR_ROTA_MS = 60_000;

/**
 * Pede cada caminho uma vez, em série, e devolve quanto cada um levou.
 *
 * @param {string} base origem do servidor, sem barra no fim
 * @param {string[]} caminhos caminhos absolutos, como `/en/bets`
 * @param {(texto: string) => void} [escrever] para onde vai o relato
 * @returns {Promise<{caminho: string, ms: number}[]>}
 */
export async function aquecer(base, caminhos, escrever = console.log) {
  if (!base) throw new Error("[aquecimento] sem endereço do servidor.");
  if (!caminhos.length) {
    throw new Error(
      "[aquecimento] a lista de caminhos veio vazia: ninguém seria aquecido, e " +
        "a rodada seguiria como se tivesse sido."
    );
  }

  const medidas = [];
  for (const caminho of caminhos) {
    const antes = performance.now();
    let resposta;
    try {
      resposta = await fetch(`${base}${caminho}`, {
        signal: AbortSignal.timeout(TETO_POR_ROTA_MS),
      });
    } catch (erro) {
      throw new Error(`[aquecimento] ${caminho} não respondeu: ${erro.message}`);
    }
    if (!resposta.ok) {
      throw new Error(
        `[aquecimento] ${caminho} respondeu HTTP ${resposta.status}. Rota quebrada, ` +
          "ou endereço errado em `e2e/rotas.ts`."
      );
    }
    // O corpo tem de ser lido: sem isto o Next pode nem terminar de renderizar,
    // e o aquecimento mediria o cabeçalho em vez da página.
    await resposta.text();
    medidas.push({ caminho, ms: Math.round(performance.now() - antes) });
  }

  const total = medidas.reduce((s, m) => s + m.ms, 0);
  const pior = medidas.reduce((a, b) => (b.ms > a.ms ? b : a));
  escrever(
    `[aquecimento] ${medidas.length} rota(s) em ${total} ms — ` +
      `a mais lenta foi ${pior.caminho} com ${pior.ms} ms.`
  );
  return medidas;
}
