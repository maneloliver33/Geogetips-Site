import { IDIOMA_PADRAO } from "@/lib/caminhos";
import { describe, expect, it } from "vitest";
import { GRUPOS } from "@/lib/grupos";
import { textoDosGrupos } from "./grupos";

const T = textoDosGrupos(IDIOMA_PADRAO);

describe("texto dos grupos", () => {
  it("a descrição do gratuito está em inglês, e a marca do Sigma não mudou", () => {
    expect(T.gratis).toEqual({ nome: "Free channel", curto: "Free" });
    // A trava da marca. "GeogeTips - Sigma" é nome próprio de canal do
    // Telegram: traduzir qualquer um dos dois é renomear o produto, e é o risco
    // que o docblock de `selos.ts` avisa quando marca mora num arquivo de
    // tradução. O aviso é administrado por este teste.
    expect(T.sigma).toEqual({ nome: "GeogeTips - Sigma", curto: "Sigma" });
  });

  it("todo grupo do catálogo tem rótulo, e nenhum rótulo sobra", () => {
    // O `satisfies` do outro arquivo já cobra isto em tempo de compilação, e
    // esta é a mesma cobrança em tempo de execução: grupo novo sem rótulo não
    // compila, e rótulo que sobrou de um grupo apagado fica vermelho aqui.
    expect(Object.keys(T).sort()).toEqual(GRUPOS.map((g) => g.id).sort());
  });

  it("o catálogo de dados não guarda mais palavra nenhuma", () => {
    // O que a #171 comprou: `Grupo` é `{ id, atrasoDias }`, e por isso
    // `json.grupos` — que as duas rotas serializam e `useBets` lê de volta —
    // não atravessa mais a fronteira da API com texto de tela dentro.
    for (const g of GRUPOS) {
      expect(Object.keys(g).sort()).toEqual(["atrasoDias", "id"]);
    }
  });
});
