import { IDIOMA_PADRAO } from "@/lib/caminhos";
import { describe, expect, it } from "vitest";
import { ADMS_PT, textoDosAdms } from "./adms";

/**
 * A trava da tela de Adms (#127).
 *
 * A mais densa do site, e a que mais escreve para quem não enxerga: o cartão
 * inteiro é um botão com `aria-label`, e a barra de composição é um `role=img`
 * cuja frase é a única forma de ler aqueles quatro números sem ver a barra.
 */

const T = textoDosAdms(IDIOMA_PADRAO);
const PERIODO = { agregado: true, nome: "all months" };

describe("texto dos adms", () => {
  it("a frase de escopo mantém o período em negrito no meio", () => {
    // Três pedaços: o texto antes, o trecho forte, e o texto depois. A tela
    // decide como desenhar o forte; o dicionário só diz que ele existe.
    expect(T.escopo(PERIODO)).toEqual([
      "Win rate and profit per unit over ",
      { forte: "all months" },
      ". The rate counts settled bets only.",
    ]);

    // "September 2026" é o rótulo que a tela escreve, e não o nome da aba:
    // desde a #292 `periodoDaAba` converte "Setembro26" antes de devolver. O
    // identificador da planilha segue em português e não passa por esta frase
    // — vai pelo `value` do seletor e pelo `?aba=` do endereço.
    //
    // E a frase do mês é conferida **inteira**, não só no trecho forte: desde
    // a #172 os dois casos são ramos de código diferentes, e o elemento `[1]`
    // é idêntico nos dois. Olhar só para ele deixaria metade da frase sem
    // prova — foi exatamente assim que o "in all months" da #218 passou.
    expect(T.escopo({ agregado: false, nome: "September 2026" })).toEqual([
      "Win rate and profit per unit in ",
      { forte: "September 2026" },
      ". The rate counts settled bets only.",
    ]);
  });

  it("as frases montadas saem como o JSX escrevia", () => {
    expect(T.vazio(PERIODO)).toBe("No tipster with data over all months.");
    expect(T.cartao.aria("MarceloTips")).toBe(
      "View the performance of MarceloTips by bookmaker and by sport"
    );
    expect(T.cartao.oddMedia("1.91")).toBe("average odd 1.91");
    expect(T.detalhe.rotulo("MarceloTips")).toBe(
      "Performance of MarceloTips by bookmaker and by sport"
    );
    expect(T.detalhe.resumo({ apostas: 11, periodo: PERIODO, unidades: 4.61 })).toBe(
      "11 bets over all months · +4.61u"
    );
    expect(T.detalhe.linha({ apostas: 1, acerto: "100.0%", roi: "+9.69%" })).toBe(
      "1 bet · 100.0% win rate · ROI +9.69%"
    );
  });

  it("e as mesmas frases no ramo do mês (#172)", () => {
    // O ramo que não tinha asserção nenhuma. Enquanto a preposição era um
    // campo, a mesma string servia aos dois casos e bastava medir um; agora
    // são dois ramos de código, e um ramo sem prova é um ramo que ninguém vê.
    const MES = { agregado: false, nome: "September 2026" };
    expect(T.vazio(MES)).toBe("No tipster with data in September 2026.");
    expect(T.detalhe.resumo({ apostas: 11, periodo: MES, unidades: 4.61 })).toBe(
      "11 bets in September 2026 · +4.61u"
    );
  });

  it("o volume e o resumo concordam no singular", () => {
    expect(T.cartao.apostas(1)).toBe("1 bet");
    expect(T.cartao.apostas(11)).toBe("11 bets");
    expect(T.detalhe.resumo({ apostas: 1, periodo: PERIODO, unidades: 0 })).toContain(
      "1 bet over"
    );
  });

  it("o resumo e a barra em português dizem o que a sonda não consegue ler", () => {
    // O decimal é **vírgula** desde a #449, e até lá esta prova datilografava
    // `+4.61u`: ela não media o português, congelava o defeito de o dicionário
    // formatar com o locale inglês. Foi a única que reprovou quando a constante
    // de idioma dos números foi corrigida — as outras 1587 passaram, que é o
    // motivo de existir `numeros-do-idioma.test.ts`.
    //
    // `detalhe.resumo` chama `formatarUnidades`, e a sonda de `preparo.test.ts`
    // dá-lhe uma procuração: sai `NaN` e o montador entrega-se como ilegível. A
    // cobertura inglesa acima mede-o em três pontos — e **só** em inglês, porque
    // `T` é o lado inglês. Esta é a outra metade, e está declarada em
    // `SONDADOS_POR_OUTRA_PROVA`.
    const PERIODO_PT = { agregado: true, nome: "todos os meses" };
    const MES_PT = { agregado: false, nome: "setembro de 2026" };

    expect(
      ADMS_PT.detalhe.resumo({ apostas: 11, periodo: PERIODO_PT, unidades: 4.61 })
    ).toBe("11 apostas ao longo de todos os meses · +4,61u");
    expect(ADMS_PT.detalhe.resumo({ apostas: 11, periodo: MES_PT, unidades: 4.61 })).toBe(
      "11 apostas em setembro de 2026 · +4,61u"
    );

    // O singular, que é o que a #180 consertou: aqui ele tem de concordar nos
    // dois sítios, como na versão inglesa.
    expect(ADMS_PT.cartao.apostas(1)).toBe("1 aposta");
    expect(ADMS_PT.cartao.apostas(11)).toBe("11 apostas");
    expect(
      ADMS_PT.detalhe.resumo({ apostas: 1, periodo: PERIODO_PT, unidades: 0 })
    ).toContain("1 aposta ao longo");
  });

  it("em português, a barra falada e o selo dizem a mesma palavra para anulada", () => {
    // A divergência "anuladas" × "void" morreu com a virada, e a versão inglesa
    // prende as duas pontas ao mesmo tempo. Esta prende-as do lado português,
    // onde a palavra voltou a ser "anulada" por ser o par do glossário: descasar
    // as duas é o defeito a voltar, e tem de ficar vermelho.
    const falada = ADMS_PT.cartao.ariaDaBarra({
      adm: "LucasPicks",
      greens: "5",
      reds: "3",
      anuladas: 2,
      pendentes: 2,
      total: 12,
    });
    expect(falada).toBe(
      "LucasPicks: 5 green, 3 red, 2 anuladas, 2 pendentes, de 12 apostas"
    );
    expect(falada).toContain(`${2} ${ADMS_PT.cartao.fatias.void}s`);

    // E o adjetivo flexiona, que em inglês não flexionava: a frase que dizia
    // "1 pendentes" antes da #180 não volta por esta porta.
    const uma = ADMS_PT.cartao.ariaDaBarra({
      adm: "DiegoNBA",
      greens: "1",
      reds: "0",
      anuladas: 1,
      pendentes: 1,
      total: 3,
    });
    expect(uma).toContain("1 anulada,");
    expect(uma).toContain("1 pendente,");
    expect(uma).not.toContain("1 anuladas");
    expect(uma).not.toContain("1 pendentes");
  });

  it('o "s" colado do plural serve aos quatro rótulos portugueses', () => {
    // O docblock inglês previu que o "s" colado "quebra na primeira língua que
    // pluralize de outro jeito". O português é a primeira a testar a previsão, e
    // esta prova é a resposta: os quatro pluralizam com o mesmo "s", e o rótulo
    // da quarta fatia encurtou — em inglês teve de ser "pending bet" porque
    // "pendings" não existe.
    for (const [rotulo, plural] of [
      ["green", "greens"],
      ["red", "reds"],
      ["anulada", "anuladas"],
      ["pendente", "pendentes"],
    ] as const) {
      expect(ADMS_PT.cartao.fatia(1, rotulo)).toBe(`1 ${rotulo}`);
      expect(ADMS_PT.cartao.fatia(3, rotulo)).toBe(`3 ${plural}`);
    }

    // E os quatro rótulos do dicionário são exatamente esses quatro: a prova
    // acima seria verdadeira sobre palavras que o site não escreve.
    expect(Object.values(ADMS_PT.cartao.fatias)).toEqual([
      "green",
      "red",
      "anulada",
      "pendente",
    ]);
  });

  it("a barra falada monta os cinco números numa frase só", () => {
    expect(
      T.cartao.ariaDaBarra({
        adm: "MarceloTips",
        greens: "5",
        reds: "3",
        anuladas: 1,
        pendentes: 2,
        total: 11,
      })
    ).toBe("MarceloTips: 5 green, 3 red, 1 void, 2 pending, of 11 bets");
  });

  // Este caso saía errado **com o dado de demonstração**, não em teoria:
  // `LucasPicks` tem uma anulada e `DiegoNBA` tem uma pendente no MOCK_BETS, e
  // nenhum teste de tela lia este `aria-label`. É a #180.
  // `pending` não flexiona em inglês: "1 pending" e "2 pending" são a mesma
  // palavra, e é o adjetivo, não descuido. `void` flexiona.
  it("a barra falada flexiona anulada e pendente no singular", () => {
    expect(
      T.cartao.ariaDaBarra({
        adm: "LucasPicks",
        greens: "0",
        reds: "2",
        anuladas: 1,
        pendentes: 1,
        total: 4,
      })
    ).toBe("LucasPicks: 0 green, 2 red, 1 void, 1 pending, of 4 bets");
  });

  // A mesma composição, na mesma assinatura, que `distribuicao.aria` de
  // `estatisticas.ts` desenha. As duas telas discordam na ordem — está escrito
  // nos dois arquivos — mas não mais no plural.
  it("a barra fala o total no singular, como já fazia", () => {
    const falada = T.cartao.ariaDaBarra({
      adm: "X",
      greens: "1",
      reds: "0",
      anuladas: 0,
      pendentes: 0,
      total: 1,
    });
    expect(falada).toContain("of 1 bet");
    expect(falada).not.toContain("of 1 bets");
  });

  it("o selo da fatia pluraliza com um 's' colado, como já fazia", () => {
    // O componente filtra as fatias zeradas antes de desenhar, então n é
    // sempre pelo menos 1 — e o `n > 1 ? "s" : ""` do JSX era isto.
    expect(T.cartao.fatia(1, T.cartao.fatias.green)).toBe("1 green");
    expect(T.cartao.fatia(3, T.cartao.fatias.green)).toBe("3 greens");
    // O rótulo da quarta fatia é "pending bet", e não "pending", **por causa**
    // deste "s" colado: "2 pendings" não é inglês. Ver o topo de adms.ts.
    expect(T.cartao.fatia(1, T.cartao.fatias.pendente)).toBe("1 pending bet");
    expect(T.cartao.fatia(2, T.cartao.fatias.pendente)).toBe("2 pending bets");
  });

  it("a barra e o selo passam a dizer a mesma palavra para a anulada", () => {
    // Em português eram duas: a barra falava "anuladas" e o selo escrevia
    // "void" — a mesma coisa, com duas palavras, na mesma tela. No glossário
    // da #218 `anulada` **é** `void`, e não há segunda palavra inglesa para
    // escolher: a divergência sumiu com a virada, e esta asserção, que antes a
    // prendia, agora prende o encontro. É a única saída que a tradução
    // uniformizou sem ninguém decidir.
    // Duas anuladas de propósito: com uma só a frase diz "1 void", e o que se
    // confere aqui é a escolha da palavra, não o plural dela.
    const falada = T.cartao.ariaDaBarra({
      adm: "X",
      greens: "0",
      reds: "0",
      anuladas: 2,
      pendentes: 0,
      total: 2,
    });
    expect(falada).toContain("2 voids");
    expect(T.cartao.fatias.void).toBe("void");
  });

  it("as entradas fixas são as que já estavam na tela", () => {
    expect(T.selo).toBe("Ranking");
    expect(T.cartao.topo).toBe("Top #1");
    expect(T.cartao.lucro).toBe("Net profit");
    expect(T.cartao.acerto).toBe("Win rate");
    expect(T.cartao.volume).toBe("Volume");
    expect(T.cartao.roi).toBe("ROI");
    expect(T.cartao.composicao).toBe("Tip breakdown");
    expect(Object.values(T.cartao.fatias)).toEqual([
      "green",
      "red",
      "void",
      "pending bet",
    ]);
    expect(T.detalhe.porCasa).toBe("By bookmaker");
    expect(T.detalhe.porEsporte).toBe("By sport");
    expect(T.detalhe.vazio).toBe("Nothing in this period.");
    expect(T.detalhe.fechar).toBe("Close");
  });

  it("nenhuma entrada está vazia", () => {
    let folhas = 0;
    const andar = (valor: unknown, caminho: string) => {
      if (typeof valor === "function") {
        folhas += 1;
        return;
      }
      if (typeof valor === "string") {
        folhas += 1;
        expect(valor.length, `${caminho} está vazia`).toBeGreaterThan(0);
        return;
      }
      for (const [chave, dentro] of Object.entries(valor as object)) {
        andar(dentro, `${caminho}.${chave}`);
      }
    };
    andar(T, "adms");
    expect(folhas).toBeGreaterThan(20);
  });
});
