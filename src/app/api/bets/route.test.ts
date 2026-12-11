import { describe, expect, it, vi } from "vitest";
import type { BetItem } from "@/lib/types";

/**
 * O ramo REAL de `/api/bets`, que nenhuma prova tocava (#330).
 *
 * A #350 fechou a primeira metade: `RespostaDeBets` é tipo compartilhado e os
 * dois literais da rota levam `satisfies`, então renomear campo reprova no
 * `tsc`. Este arquivo fecha a segunda, que a issue chama de "vale também, mas é
 * segundo": exercitar o ramo que roda em produção.
 *
 * ## Por que não havia prova nenhuma
 *
 * `playwright.config.mts` injeta `NEXT_PUBLIC_USE_MOCK: "1"` em **toda** rodada
 * de tela, e `scripts/preparar-e2e.mjs` faz o mesmo no build da suíte. Então as
 * 231 telas param no `if (USANDO_MOCK)` antes de alcançar este código. E nenhum
 * `.test.ts` importava `src/app/api`. Medido: zero cobertura do caminho que
 * serve gente de verdade.
 *
 * O que o `tsc` não pega e isto pega: **reserva silenciosa**. O campo mantém o
 * nome, o tipo continua certo, e o valor cai para lista vazia ou `null` —
 * `setBets(Array.isArray(json.data) ? json.data : [])` desenha zeros com
 * `success: true`, sem caixa de erro. É o cenário que a issue descreve.
 *
 * ## O que é falsificado, e o que não é
 *
 * Só o que fala com a planilha: `getAvailableTabs` e `getBetsFromTab`. A
 * agregação (`computeStatsFromBets`) e o catálogo de grupos são **os de
 * verdade** — é o que transforma linha em número na tela, e falsificá-los
 * deixaria o teste provando o falso.
 *
 * `gruposDisponiveis` é a exceção, e com motivo: a função real peneira por ID
 * de planilha no ambiente, e aqui não há ambiente. O falso devolve o catálogo
 * **de verdade**, `GRUPOS` — falsifica a peneira, não o dado.
 *
 * Falsificar o `const USANDO_MOCK` não bastaria sozinho: um `const` exportado
 * mockado troca o que o **importador** vê, e não o que o próprio módulo usa por
 * dentro. Foi medido ao escrever isto, e é a razão de `gruposDisponiveis` estar
 * na lista.
 *
 * ## O controle positivo
 *
 * `isMock: false` em toda resposta. É o único valor que **só** o ramo real
 * produz — o de demonstração escreve `true`. Se um dia o mock voltar a atender,
 * estes testes ficam vermelhos em vez de verdes por acidente.
 */

/**
 * O teto de tempo deste arquivo, e por que ele não cabe no padrão (#361).
 *
 * O primeiro `it` paga a conta de `await import("@/app/api/bets/route")`, que
 * arrasta o runtime de servidor do Next inteiro. Medido na suíte: `transform` é
 * **64% a 72%** do tempo total, e este é o único `.test.ts` que importa
 * `src/app`.
 *
 * Aconteceu de verdade: uma rodada reprovou com **5031 ms** contra o teto de
 * 5000 ms — o caminho feliz deste teste encostava no teto com margem de **0,6%**.
 *
 * O gatilho exato **não** está estabelecido, e isto importa para quem vier
 * depois: tentei reproduzir com `rm -rf node_modules/.vite` e a suíte passou
 * inteira. Então "cache frio" é hipótese, não diagnóstico — o vitest guarda
 * mais coisa que aquela pasta, e a rodada que falhou tinha também uma edição em
 * `src/lib/grupos.ts` invalidando o grafo no meio da sessão.
 *
 * O que justifica esta linha não é a hipótese: é a margem de 0,6%. Teste cujo
 * caminho feliz encosta no teto é frágil independentemente do gatilho.
 *
 * E o modo de falhar era o pior de diagnosticar: a mensagem não dizia "importar
 * o Next demorou", dizia o nome de um teste sobre reserva silenciosa. Quem a
 * lesse iria procurar defeito na rota.
 *
 * Teto, e não ausência de teto: trinta segundos reprovam qualquer demora que
 * seja da rota, e não da transformação. Fabricado — `await` de 40 s dá
 * `TestTimeoutError: Test timed out in 30000ms`.
 *
 * Só este arquivo precisa: nenhum outro `.test.ts` importa `src/app`.
 */
vi.setConfig({ testTimeout: 30_000 });

const ABAS = ["Dezembro26", "Novembro26", "Outubro26"];

const APOSTAS: BetItem[] = [
  {
    id: "1",
    data: "02/12/2026",
    esporte: "Futebol",
    tipster: "Lucas",
    partida: "Arsenal x Chelsea",
    tip: "Over 2.5",
    casa: "Bet365",
    odd: 1.9,
    valor: 100,
    unidades: 1,
    resultado: "GREEN",
    lucro: 90,
  },
  {
    id: "2",
    data: "03/12/2026",
    esporte: "NBA",
    tipster: "Lucas",
    partida: "Lakers x Celtics",
    tip: "Lakers -3.5",
    casa: "Betano",
    odd: 2,
    valor: 100,
    unidades: 1,
    resultado: "RED",
    lucro: -100,
  },
  {
    id: "3",
    data: "04/12/2026",
    esporte: "Futebol",
    tipster: "Ana",
    partida: "Real x Barça",
    tip: "BTTS",
    casa: "Bet365",
    odd: 1.7,
    valor: 50,
    unidades: 0.5,
    resultado: "PENDENTE",
    lucro: 0,
  },
];

const abas = vi.fn(async (_grupo?: string) => ABAS);
const apostas = vi.fn(async (_aba?: string, _grupo?: string) => APOSTAS);

vi.mock("@/lib/sheets", async () => {
  const { GRUPOS } = await import("@/lib/grupos");
  const { computeStatsFromBets } = await import("@/lib/stats");

  return {
    USANDO_MOCK: false,
    gruposDisponiveis: () => [...GRUPOS],
    getAvailableTabs: abas,
    getBetsFromTab: apostas,
    computeStatsFromBets,
  };
});

async function pedir(busca: string) {
  const { GET } = await import("@/app/api/bets/route");
  const { NextRequest } = await import("next/server");
  const resposta = await GET(new NextRequest(`http://localhost:3000/api/bets${busca}`));
  return { status: resposta.status, corpo: await resposta.json() };
}

describe("o ramo real de /api/bets", () => {
  it("serve o que a planilha devolveu, e não a reserva silenciosa", async () => {
    const { status, corpo } = await pedir("?tab=Dezembro26");

    // O controle positivo, antes de tudo: sem isto, o ramo de demonstração
    // responderia e todas as asserções abaixo passariam pelo motivo errado.
    expect(corpo.isMock, "a resposta veio do ramo de demonstração").toBe(false);

    expect(status).toBe(200);
    expect(corpo.success).toBe(true);
    expect(corpo.activeTab).toBe("Dezembro26");
    expect(corpo.tabs).toEqual(ABAS);
    expect(corpo.grupo).toBe("gratis");
    expect(corpo.grupos).toHaveLength(2);

    // As três que a reserva silenciosa esconderia. `count` e `data.length` são
    // conferidos contra o número de apostas que o falso entregou, e não contra
    // si mesmos.
    expect(corpo.count).toBe(APOSTAS.length);
    expect(corpo.data).toHaveLength(APOSTAS.length);
    expect(corpo.data.map((b: BetItem) => b.id)).toEqual(["1", "2", "3"]);
  });

  it("a agregação chega à resposta com os números das apostas", async () => {
    const { corpo } = await pedir("?tab=Dezembro26");
    expect(corpo.isMock).toBe(false);

    // `stats: null` passaria calado no hook (`json.stats ?? null`). A conferência
    // é contra valor derivado das apostas do falso, não contra "existe".
    expect(corpo.stats).not.toBeNull();
    const { computeStatsFromBets } = await import("@/lib/stats");
    expect(corpo.stats).toEqual(computeStatsFromBets(APOSTAS));
  });

  it("lidoEm é instante legível, e não string qualquer", async () => {
    const { corpo } = await pedir("?tab=Dezembro26");
    expect(corpo.isMock).toBe(false);

    // A tela arredonda isto para "agora" abaixo de um minuto e meio; string
    // ilegível viraria "Invalid Date" no rosto de quem lê.
    expect(typeof corpo.lidoEm).toBe("string");
    expect(Number.isNaN(Date.parse(corpo.lidoEm))).toBe(false);
  });

  it("only=stats poupa o array, e mantém a contagem", async () => {
    const { corpo } = await pedir("?tab=Dezembro26&only=stats");
    expect(corpo.isMock).toBe(false);

    // O contrato que o Tipsters e o Estatísticas usam: sem o array, com o
    // número. `count` vindo de `data.length` quebraria os dois em silêncio.
    expect(corpo.data).toEqual([]);
    expect(corpo.count).toBe(APOSTAS.length);
    expect(corpo.stats).not.toBeNull();
  });

  it("aba do mês que ainda não nasceu: serve a mais recente e diz qual", async () => {
    const { abaDoMesAtual } = await import("@/lib/constants");
    const { status, corpo } = await pedir(`?tab=${abaDoMesAtual()}`);
    expect(corpo.isMock).toBe(false);

    // Nos primeiros dias do mês a aba só nasce quando o bot registra a primeira
    // aposta. O site abria em erro; agora mostra o último mês com dados.
    expect(status).toBe(200);
    expect(corpo.activeTab).toBe(ABAS[0]);
    expect(corpo.count).toBe(APOSTAS.length);
  });

  it("aba que não é do mês atual e não existe: 404 com a aba no payload", async () => {
    const { status, corpo } = await pedir("?tab=Janeiro20");

    expect(status).toBe(404);
    expect(corpo.success).toBe(false);
    expect(corpo.isMock).toBe(false);
    // A aba viaja no payload porque a tela escreve o mês por extenso e em
    // inglês — ver `causaDaResposta`.
    expect(corpo.causa).toEqual({ causa: "mes-ausente", aba: "Janeiro20" });
  });

  it("grupo que não existe: 404 em silêncio, sem causa", async () => {
    const { status, corpo } = await pedir("?grupo=inventado");

    expect(status).toBe(404);
    expect(corpo.grupoIndisponivel).toBe(true);
    // Sem causa, de propósito: o hook volta ao gratuito sem pintar caixa
    // vermelha, e frase aqui seria texto que ninguém lê.
    expect(corpo.causa).toBeUndefined();
  });

  it("planilha que falha vira falha, e nunca dado inventado", async () => {
    apostas.mockRejectedValueOnce(new Error("quota"));
    const { status, corpo } = await pedir("?tab=Dezembro26");

    expect(status).toBeGreaterThanOrEqual(400);
    expect(corpo.success).toBe(false);
    expect(corpo.causa).toBeDefined();
    // A regra que o projeto não negocia: falha não serve MOCK_BETS.
    expect(corpo.data).toBeUndefined();
  });
});
