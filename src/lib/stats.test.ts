import { describe, expect, it } from "vitest";
import { calcularRoi, computeStatsFromBets, mediaDeOdd, taxaDeAcerto } from "./stats";
import type { BetItem, BetResult } from "./types";

/**
 * As contas que o site promete.
 *
 * O link da planilha aparece em todas as telas de dados de propósito: qualquer
 * um confere linha a linha. Estes testes existem para que a conferência não
 * dependa de alguém lembrar de fazê-la.
 *
 * A regra que mais dói se quebrar é o recorte do investido: **anulada e
 * pendente ficam fora do denominador do ROI, como já ficavam fora do da taxa
 * de acerto** (#283). Stake de anulada voltou para o bolso e stake de pendente
 * ainda não foi exercida — nenhuma das duas arriscou algo que já tenha
 * acabado, e é a conta do `/relatorio` do grupo. Mexer no recorte não derruba
 * o site nem quebra o build: só publica número errado.
 */

let sequencia = 0;

function aposta(parcial: Partial<BetItem> & { resultado: BetResult }): BetItem {
  sequencia += 1;
  return {
    id: `t${sequencia}`,
    data: "10/09/2026",
    esporte: "Futebol",
    tipster: "Manel",
    partida: "A x B",
    tip: "Over 2.5",
    casa: "Bet365",
    odd: 2,
    valor: 100,
    unidades: 1,
    lucro: 0,
    ...parcial,
  };
}

/** Um green, um red, uma anulada e uma pendente — as quatro de uma vez. */
function carteiraCompleta(): BetItem[] {
  return [
    aposta({ resultado: "GREEN", valor: 100, lucro: 100, odd: 2 }),
    aposta({ resultado: "RED", valor: 100, lucro: -100, odd: 3 }),
    aposta({ resultado: "VOID", valor: 100, lucro: 0, odd: 1.5 }),
    aposta({ resultado: "PENDENTE", valor: 100, lucro: 0, odd: 4 }),
  ];
}

describe("taxaDeAcerto", () => {
  it("divide pelos finalizados, não pelo total", () => {
    expect(taxaDeAcerto(1, 1)).toBe(50);
    expect(taxaDeAcerto(3, 1)).toBe(75);
  });

  it("devolve 0 quando nada finalizou, em vez de dividir por zero", () => {
    expect(taxaDeAcerto(0, 0)).toBe(0);
  });

  it("arredonda para uma casa", () => {
    expect(taxaDeAcerto(1, 2)).toBe(33.3);
  });
});

describe("calcularRoi", () => {
  it("tira anulada e pendente do investido", () => {
    // Lucro 0 sobre as duas que resolveram, 200. Dá 0% tanto aqui quanto na
    // regra velha, que somava as quatro — é o caso seguinte que separa as duas.
    expect(calcularRoi(carteiraCompleta())).toBe(0);
  });

  it("não afunda o ROI com stake que ainda não correu", () => {
    const bets = [
      aposta({ resultado: "GREEN", valor: 100, lucro: 50 }),
      aposta({ resultado: "PENDENTE", valor: 100, lucro: 0 }),
    ];
    // 50 de lucro sobre os 100 que resolveram = 50%. Pôr a pendente no
    // denominador daria 25% — metade, e é o número que o `/relatorio` do grupo
    // não reconhece.
    expect(calcularRoi(bets)).toBe(50);
  });

  it("não conta a stake devolvida da anulada", () => {
    const bets = [
      aposta({ resultado: "GREEN", valor: 100, lucro: 50 }),
      aposta({ resultado: "VOID", valor: 900, lucro: 0 }),
    ];
    // A anulada é grande de propósito: no denominador, derrubaria o ROI de 50%
    // para 5% sem que uma só aposta tivesse corrido diferente.
    expect(calcularRoi(bets)).toBe(50);
  });

  it("conta a stake de quem tem lucro declarado e resultado não reconhecido", () => {
    // A #321. A planilha encerrou a linha com palavra que `parseResultado` não
    // conhece — "CASH OUT", "ENCERRADA", "REDUZIDA" — e escreveu o lucro. A
    // linha sai PENDENTE **com lucro**, porque em `linhasParaBets` o ramo
    // `else if (lucroRaw)` vem antes de GREEN e RED.
    const bets = [
      aposta({ resultado: "GREEN", valor: 100, lucro: 50 }),
      aposta({ resultado: "RED", valor: 100, lucro: -100 }),
      aposta({ resultado: "PENDENTE", valor: 100, lucro: 80 }),
    ];
    // Lucro 30 sobre investido 300. Antes da #321 a stake de 100 ficava fora do
    // denominador e saía 15% — **sinal trocado**, porque o lucro entrava no
    // numerador sem a stake entrar embaixo.
    expect(calcularRoi(bets)).toBe(10);
  });

  it("deixa fora a pendente de verdade, que não tem lucro declarado", () => {
    // O contraste da anterior, e o que mantém a regra da #284 de pé: stake que
    // ainda não correu continua fora do denominador.
    const bets = [
      aposta({ resultado: "GREEN", valor: 100, lucro: 50 }),
      aposta({ resultado: "PENDENTE", valor: 900, lucro: 0 }),
    ];
    expect(calcularRoi(bets)).toBe(50);
  });

  it("devolve 0 sem investimento, em vez de NaN", () => {
    expect(calcularRoi([])).toBe(0);
    expect(calcularRoi([aposta({ resultado: "VOID", valor: 0, lucro: 0 })])).toBe(0);
    // Carteira parada: há stake na mesa, mas nada resolveu, e dividir por ela
    // seria inventar denominador.
    expect(calcularRoi([aposta({ resultado: "PENDENTE", valor: 500, lucro: 0 })])).toBe(
      0
    );
  });

  it("aceita prejuízo", () => {
    const bets = [aposta({ resultado: "RED", valor: 200, lucro: -50 })];
    expect(calcularRoi(bets)).toBe(-25);
  });
});

describe("mediaDeOdd", () => {
  it("tira a média com duas casas", () => {
    expect(mediaDeOdd(carteiraCompleta())).toBe(2.63);
  });

  it("devolve 0 para lista vazia", () => {
    expect(mediaDeOdd([])).toBe(0);
  });
});

describe("computeStatsFromBets", () => {
  it("separa os quatro resultados", () => {
    const s = computeStatsFromBets(carteiraCompleta());
    expect(s.totalBets).toBe(4);
    expect(s.greens).toBe(1);
    expect(s.reds).toBe(1);
    expect(s.voids).toBe(1);
    expect(s.pendings).toBe(1);
  });

  it("põe os dois denominadores no mesmo recorte", () => {
    const s = computeStatsFromBets(carteiraCompleta());
    // Taxa: 1 green de 2 finalizadas. Anulada e pendente fora.
    expect(taxaDeAcerto(s.greens, s.reds)).toBe(50);
    // Investido: só as duas que resolveram, e não as quatro.
    expect(s.totalApostado).toBe(200);
  });

  it("fecha na tela: lucro ÷ investido é o ROI que sai ao lado", () => {
    // Os dois aparecem no mesmo card, e no diálogo de casas na mesma linha. Se
    // os denominadores divergissem, quem dividisse um pelo outro acharia erro
    // onde não há — foi por isso que o `totalApostado` mudou junto com o ROI.
    const s = computeStatsFromBets([
      aposta({ resultado: "GREEN", valor: 100, lucro: 80 }),
      aposta({ resultado: "RED", valor: 100, lucro: -100 }),
      aposta({ resultado: "VOID", valor: 100, lucro: 0 }),
      aposta({ resultado: "PENDENTE", valor: 100, lucro: 0 }),
    ]);
    expect(s.totalApostado).toBe(200);
    expect(s.roi).toBe(-10);
    expect(parseFloat(((s.totalLucro / s.totalApostado) * 100).toFixed(2))).toBe(s.roi);
    const casa = s.bookies[0];
    expect(parseFloat(((casa.lucro / casa.apostado) * 100).toFixed(2))).toBe(casa.roi);
  });

  it("soma o lucro com sinal", () => {
    const s = computeStatsFromBets([
      aposta({ resultado: "GREEN", lucro: 120 }),
      aposta({ resultado: "RED", lucro: -80 }),
    ]);
    expect(s.totalLucro).toBe(40);
  });

  it("não deixa anulada nem pendente virar maior green ou maior red", () => {
    const s = computeStatsFromBets([
      aposta({ resultado: "GREEN", lucro: 10 }),
      aposta({ resultado: "RED", lucro: -5 }),
      aposta({ resultado: "VOID", lucro: 0 }),
      aposta({ resultado: "PENDENTE", lucro: 0 }),
    ]);
    expect(s.maiorGreen).toBe(10);
    expect(s.maiorRed).toBe(-5);
  });

  it("agrupa por adm sem misturar quem é quem", () => {
    const s = computeStatsFromBets([
      aposta({ tipster: "Manel", resultado: "GREEN", lucro: 100 }),
      aposta({ tipster: "Manel", resultado: "RED", lucro: -100 }),
      aposta({ tipster: "Augusto", resultado: "GREEN", lucro: 200 }),
    ]);
    const manel = s.tipsters.find((t) => t.nome === "Manel");
    const augusto = s.tipsters.find((t) => t.nome === "Augusto");
    expect(manel?.totalApostas).toBe(2);
    expect(manel?.taxaAcerto).toBe(50);
    expect(augusto?.totalApostas).toBe(1);
    expect(augusto?.taxaAcerto).toBe(100);
  });

  it("conta anulada e pendente do adm sem pôr na taxa dele", () => {
    const s = computeStatsFromBets([
      aposta({ tipster: "Manel", resultado: "GREEN", lucro: 100 }),
      aposta({ tipster: "Manel", resultado: "VOID", lucro: 0 }),
      aposta({ tipster: "Manel", resultado: "PENDENTE", lucro: 0 }),
    ]);
    const manel = s.tipsters[0];
    expect(manel.totalApostas).toBe(3);
    expect(manel.voids).toBe(1);
    expect(manel.pendentes).toBe(1);
    // Uma finalizada, e ela foi green.
    expect(manel.taxaAcerto).toBe(100);
  });

  it("agrupa por esporte e por casa", () => {
    const s = computeStatsFromBets([
      aposta({ esporte: "Futebol", casa: "Bet365", resultado: "GREEN", lucro: 50 }),
      aposta({ esporte: "Futebol", casa: "Betano", resultado: "RED", lucro: -50 }),
      aposta({ esporte: "NBA", casa: "Bet365", resultado: "GREEN", lucro: 30 }),
    ]);
    const futebol = s.sports.find((e) => e.esporte === "Futebol");
    expect(futebol?.apostas).toBe(2);
    expect(futebol?.taxaAcerto).toBe(50);
    const bet365 = s.bookies.find((b) => b.casa === "Bet365");
    expect(bet365?.apostas).toBe(2);
    expect(bet365?.lucro).toBe(80);
    // ROI da casa na mesma definição do resto do site.
    expect(bet365?.roi).toBe(40);
  });

  it("conta a mesma casa uma vez só, grafada como for (#289)", () => {
    const s = computeStatsFromBets([
      aposta({ casa: "Br365", resultado: "GREEN", valor: 100, lucro: 100 }),
      aposta({ casa: "Br365", resultado: "RED", valor: 100, lucro: -50 }),
      aposta({ casa: "BR365", resultado: "GREEN", valor: 100, lucro: 10 }),
      aposta({ casa: "br 365", resultado: "VOID", valor: 100, lucro: 0 }),
    ]);
    // Uma linha no ranking, não três.
    expect(s.bookies).toHaveLength(1);
    const casa = s.bookies[0];
    expect(casa.apostas).toBe(4);
    expect(casa.lucro).toBe(60);
    // A anulada entra na contagem e fica fora do investido, como manda a #283.
    expect(casa.apostado).toBe(300);
    // O rótulo é a grafia mais usada, não a chave normalizada nem a última lida.
    expect(casa.casa).toBe("Br365");
  });

  it("desempata o rótulo pela ordem alfabética, não pela ordem das linhas", () => {
    // Uma de cada grafia: sem regra de desempate o rótulo mudaria quando a
    // planilha ganhasse uma linha no meio.
    const primeiro = computeStatsFromBets([
      aposta({ casa: "BR365", resultado: "GREEN", lucro: 10 }),
      aposta({ casa: "Br365", resultado: "GREEN", lucro: 10 }),
    ]);
    const invertido = computeStatsFromBets([
      aposta({ casa: "Br365", resultado: "GREEN", lucro: 10 }),
      aposta({ casa: "BR365", resultado: "GREEN", lucro: 10 }),
    ]);
    expect(primeiro.bookies[0].casa).toBe(invertido.bookies[0].casa);
  });

  it("não funde casas diferentes ao agrupar", () => {
    const s = computeStatsFromBets([
      aposta({ casa: "Betano", resultado: "GREEN", lucro: 10 }),
      aposta({ casa: "Bet365", resultado: "GREEN", lucro: 10 }),
    ]);
    expect(s.bookies).toHaveLength(2);
  });

  it("deixa a aposta sem casa fora do ranking, como antes da #289", () => {
    const s = computeStatsFromBets([
      aposta({ casa: "Betano", resultado: "GREEN", lucro: 10 }),
      aposta({ casa: "", resultado: "GREEN", lucro: 10 }),
    ]);
    expect(s.bookies.map((b) => b.casa)).toEqual(["Betano"]);
  });

  it("aguenta lista vazia sem estourar", () => {
    const s = computeStatsFromBets([]);
    expect(s.totalBets).toBe(0);
    expect(s.totalLucro).toBe(0);
    expect(s.totalApostado).toBe(0);
    expect(s.tipsters).toEqual([]);
  });
});

describe("recortes do adm", () => {
  it("separa o desempenho por casa e por esporte", () => {
    const s = computeStatsFromBets([
      aposta({
        tipster: "Manel",
        casa: "Bet365",
        esporte: "Futebol",
        resultado: "GREEN",
        valor: 100,
        lucro: 100,
      }),
      aposta({
        tipster: "Manel",
        casa: "Bet365",
        esporte: "NBA",
        resultado: "RED",
        valor: 100,
        lucro: -100,
      }),
      aposta({
        tipster: "Manel",
        casa: "Betano",
        esporte: "Futebol",
        resultado: "GREEN",
        valor: 100,
        lucro: 50,
      }),
    ]);
    const manel = s.tipsters[0];

    // Da casa mais usada para a menos.
    expect(manel.porCasa.map((c) => c.nome)).toEqual(["Bet365", "Betano"]);
    const bet365 = manel.porCasa[0];
    expect(bet365.apostas).toBe(2);
    expect(bet365.taxaAcerto).toBe(50);
    expect(bet365.lucro).toBe(0);
    expect(bet365.roi).toBe(0);

    const futebol = manel.porEsporte.find((e) => e.nome === "Futebol");
    expect(futebol?.apostas).toBe(2);
    expect(futebol?.lucro).toBe(150);
  });

  it("une as grafias da mesma casa no recorte do adm (#289)", () => {
    const s = computeStatsFromBets([
      aposta({
        tipster: "Manel",
        casa: "Br365",
        resultado: "GREEN",
        valor: 100,
        lucro: 100,
      }),
      aposta({
        tipster: "Manel",
        casa: "BR365",
        resultado: "RED",
        valor: 100,
        lucro: -40,
      }),
      aposta({
        tipster: "Manel",
        casa: "Betano",
        resultado: "GREEN",
        valor: 100,
        lucro: 10,
      }),
    ]);
    const manel = s.tipsters[0];
    expect(manel.porCasa.map((c) => c.nome)).toEqual(["Br365", "Betano"]);
    expect(manel.porCasa[0].apostas).toBe(2);
    expect(manel.porCasa[0].lucro).toBe(60);
    // O recorte continua fechando com o total do adm.
    expect(manel.porCasa.reduce((n, c) => n + c.apostas, 0)).toBe(manel.totalApostas);
  });

  it("mantém de pé o balde de quem não tem casa (#226)", () => {
    const s = computeStatsFromBets([
      aposta({
        tipster: "Manel",
        casa: "Betano",
        resultado: "GREEN",
        valor: 100,
        lucro: 10,
      }),
      aposta({ tipster: "Manel", casa: "", resultado: "RED", valor: 100, lucro: -10 }),
    ]);
    const manel = s.tipsters[0];
    // O balde vazio continua sendo a string vazia: quem escreve a palavra é a
    // tela, pelo `CAMPO_VAZIO`.
    expect(manel.porCasa.map((c) => c.nome)).toContain("");
    expect(manel.porCasa.reduce((n, c) => n + c.apostas, 0)).toBe(manel.totalApostas);
  });

  it("fecha com o total do adm: a soma dos recortes é o todo", () => {
    // Se um recorte calculasse diferente do total, as duas contas não fechariam
    // na mesma tela — e a tela mostra as duas.
    const s = computeStatsFromBets([
      aposta({
        tipster: "Manel",
        casa: "A",
        esporte: "Futebol",
        resultado: "GREEN",
        valor: 100,
        lucro: 80,
      }),
      aposta({
        tipster: "Manel",
        casa: "B",
        esporte: "NBA",
        resultado: "RED",
        valor: 100,
        lucro: -100,
      }),
      aposta({
        tipster: "Manel",
        casa: "B",
        esporte: "NBA",
        resultado: "VOID",
        valor: 100,
        lucro: 0,
      }),
      aposta({
        tipster: "Manel",
        casa: "A",
        esporte: "Futebol",
        resultado: "PENDENTE",
        valor: 100,
        lucro: 0,
      }),
    ]);
    const manel = s.tipsters[0];
    const somaCasas = manel.porCasa.reduce((n, c) => n + c.apostas, 0);
    const somaEsportes = manel.porEsporte.reduce((n, e) => n + e.apostas, 0);
    expect(somaCasas).toBe(manel.totalApostas);
    expect(somaEsportes).toBe(manel.totalApostas);

    // ROI do recorte na mesma definição do site: só o investido que resolveu,
    // e a casa A tem uma pendente de 100 que fica fora.
    const casaA = manel.porCasa.find((c) => c.nome === "A");
    expect(casaA?.roi).toBe(80);
  });

  it("não deixa aposta sem casa nem sem esporte cair fora da conta", () => {
    const s = computeStatsFromBets([
      aposta({ tipster: "Manel", casa: "", esporte: "", resultado: "GREEN", lucro: 10 }),
    ]);
    const manel = s.tipsters[0];
    // A casa em branco chega vazia desde a #226, e o balde dela **continua**
    // aqui: a palavra da linha é da tela (`CAMPO_VAZIO.casa`), e a conta não
    // perde a aposta. O esporte ainda tem sentinela, porque "Outros" é chave de
    // agregação e não frase inventada para o campo vazio.
    expect(manel.porCasa[0].nome).toBe("");
    expect(manel.porCasa[0].apostas).toBe(1);
    expect(manel.porEsporte[0].nome).toBe("Outros");
  });

  it("junta num balde só todas as apostas sem casa, e sem adm também", () => {
    // A guarda que faltava, e que é o motivo de a #226 existir: com UMA aposta
    // só, duas chaves conviventes passam verde. O cenário que pega a quebra
    // precisa de duas, e precisa que elas caiam juntas.
    const s = computeStatsFromBets([
      aposta({ tipster: "", casa: "", resultado: "GREEN", lucro: 10 }),
      aposta({ tipster: "", casa: "", resultado: "RED", lucro: -10 }),
      aposta({ tipster: "Manel", casa: "Bet365", resultado: "GREEN", lucro: 5 }),
    ]);

    const semAdm = s.tipsters.filter((t) => t.nome === "");
    expect(semAdm).toHaveLength(1);
    expect(semAdm[0].totalApostas).toBe(2);
    expect(semAdm[0].porCasa).toHaveLength(1);
    expect(semAdm[0].porCasa[0].apostas).toBe(2);

    // E o ranking GLOBAL de casas não ganha linha por elas: "Top Bookmakers" é
    // lista de casas, e aposta sem casa não é uma casa. A guarda que faz isso
    // (`if (!b.casa) return;`) existia desde sempre e **nunca disparava**,
    // porque a camada de dados preenchia o campo — era ela que punha a
    // sentinela no ranking, dizendo "Sem Casa — bookmaker not yet registered"
    // (frase de cadastro que a #416 tirou).
    expect(s.bookies.map((c) => c.casa)).toEqual(["Bet365"]);
  });
});

/**
 * Quem é quem no ranking, quando a planilha traz `ADM_ID` (#187).
 *
 * A coluna ainda não existe na planilha. Estes testes descrevem o que vai
 * acontecer quando ela chegar — e o primeiro descreve o que acontece enquanto
 * não chega, que tem de ser exatamente o comportamento de hoje.
 */
describe("identidade do adm", () => {
  it("sem ADM_ID, agrupa pelo nome como sempre fez", () => {
    const s = computeStatsFromBets([
      aposta({ tipster: "Manel Oliveira", resultado: "GREEN", lucro: 100 }),
      aposta({ tipster: "Manel Oliveira", resultado: "RED", lucro: -100 }),
      aposta({ tipster: "Meckler", resultado: "GREEN", lucro: 50 }),
    ]);

    expect(s.tipsters.map((t) => t.nome).sort()).toEqual(["Manel Oliveira", "Meckler"]);
    expect(s.tipsters.find((t) => t.nome === "Manel Oliveira")?.totalApostas).toBe(2);
  });

  /**
   * O defeito que a coluna existe para consertar: quem troca de @ no Telegram
   * passava a aparecer duas vezes, com metade do histórico em cada — dois ROIs
   * de uma pessoa só, e nenhum dos dois verdadeiro.
   */
  it("junta o mesmo ID sob dois nomes, e mostra o mais recente", () => {
    const s = computeStatsFromBets([
      aposta({
        admId: "77",
        tipster: "Manel",
        data: "01/04/2026",
        resultado: "GREEN",
        lucro: 100,
      }),
      aposta({
        admId: "77",
        tipster: "Manel Oliveira",
        data: "10/09/2026",
        resultado: "GREEN",
        lucro: 100,
      }),
    ]);

    expect(s.tipsters).toHaveLength(1);
    expect(s.tipsters[0].nome).toBe("Manel Oliveira");
    expect(s.tipsters[0].totalApostas).toBe(2);
  });

  it("puxa para o ID o histórico sem ID do mesmo nome", () => {
    // De abril a setembro de 2026 são oito mil apostas sem ADM_ID. Sem esta
    // regra, cada adm apareceria duas vezes no dia em que o planilhador
    // começasse a gravar a coluna.
    const s = computeStatsFromBets([
      aposta({ tipster: "Meckler", data: "01/06/2026", resultado: "GREEN", lucro: 100 }),
      aposta({
        admId: "88",
        tipster: "Meckler",
        data: "10/12/2026",
        resultado: "GREEN",
        lucro: 100,
      }),
    ]);

    expect(s.tipsters).toHaveLength(1);
    expect(s.tipsters[0].nome).toBe("Meckler");
    expect(s.tipsters[0].totalApostas).toBe(2);
  });

  it("não funde dois adms homônimos de IDs diferentes", () => {
    const s = computeStatsFromBets([
      aposta({ admId: "1", tipster: "Carlos", resultado: "GREEN", lucro: 100 }),
      aposta({ admId: "2", tipster: "Carlos", resultado: "RED", lucro: -100 }),
    ]);

    // Duas pessoas, e não um adm de ROI zero: é essa diferença que o ID
    // preserva, e por isso o nome não pode ser a chave.
    expect(s.tipsters).toHaveLength(2);
    expect(s.tipsters.map((t) => t.totalApostas)).toEqual([1, 1]);
  });

  it("deixa no balde do nome a aposta sem ID de nome ambíguo", () => {
    const s = computeStatsFromBets([
      aposta({ admId: "1", tipster: "Carlos", resultado: "GREEN", lucro: 100 }),
      aposta({ admId: "2", tipster: "Carlos", resultado: "GREEN", lucro: 100 }),
      aposta({ tipster: "Carlos", resultado: "GREEN", lucro: 100 }),
    ]);

    // Três grupos: não há como saber de qual dos dois Carlos é a terceira
    // aposta, e chutar faria o número de um deles mentir.
    expect(s.tipsters).toHaveLength(3);
  });
});
