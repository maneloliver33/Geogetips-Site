import type { Grupo, IdGrupo } from "./grupos";
import type { BetStats } from "./stats";
import type { BetItem } from "./types";

/**
 * O corpo que `/api/bets` devolve quando dá certo.
 *
 * Era a #330. A rota montava **dois** literais independentes — um no ramo de
 * demonstração e outro no real — e o hook lia a resposta campo por campo, de um
 * `json` que entra como `any`. Nada ligava as três pontas.
 *
 * O hook se defende: `Array.isArray(json.data) ? json.data : []`,
 * `typeof json.lidoEm === "string" ? … : null`, `json.stats ?? null`. É
 * defesa contra corpo ilegível, e foi escrita para isso. Só que, sem contrato,
 * ela também **engole o nome trocado**: renomear `data` no servidor faz
 * `json.data` virar `undefined`, a guarda devolver `[]`, e a resposta continuar
 * `success: true`. O painel, o feed, as estatísticas e o bloco de risco
 * desenham zeros, e o site cuja promessa inteira é bater com a planilha linha a
 * linha não acusa nada.
 *
 * ## Por que o ramo real é o perigoso
 *
 * Renomear nos **dois** literais fica vermelho na suíte de tela: ela exercita o
 * ramo de demonstração e cobra os números por nome. Mas
 * `playwright.config.mts:149` e `scripts/preparar-e2e.mjs:46` embutem
 * `NEXT_PUBLIC_USE_MOCK: "1"`, e `USANDO_MOCK` (`src/lib/sheets.ts`) lê isso no
 * build —
 * então **as 230 telas nunca passam pelo ramo real**. Nome trocado só lá
 * atravessava lint, tipos, testes, build e a suíte inteira, e só aparecia em
 * produção.
 *
 * Com `satisfies RespostaDeBets` nos dois literais, o `tsc` reprova na rota, no
 * commit que renomeia.
 *
 * ## Sem dependência de execução, de propósito
 *
 * Só `import type`, pela mesma regra que `falhaDeLeitura.ts` escreve: este
 * arquivo é o vocabulário de uma fronteira, e os dois lados dela precisam
 * poder importá-lo sem arrastar código. Os tijolos já existiam — `BetItem`,
 * `BetStats`, `Grupo` e `IdGrupo` —, e o hook já importava os quatro.
 *
 * ## O que isto ainda não fecha
 *
 * O lado do hook. `satisfies` prova que o servidor **escreve** o contrato; não
 * prova que o cliente o **lê**. Enquanto `json` for `any`, campo somado ao
 * contrato e esquecido no hook continua passando. O estreitamento campo por
 * campo — `lerRespostaDeBets(corpo: unknown)`, no molde de `causaDaResposta` —
 * é a outra metade, e fica na #330 para um PR próprio: nunca um
 * `as RespostaDeBets`, que é declaração sobre dado de fora sem nada comparando
 * os dois lados.
 */
export type RespostaDeBets = {
  success: true;
  isMock: boolean;
  activeTab: string;
  tabs: string[];
  grupo: IdGrupo;
  grupos: Grupo[];
  count: number;
  stats: BetStats;
  lidoEm: string;
  data: BetItem[];
};
