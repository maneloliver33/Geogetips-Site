import { IDIOMA_PADRAO } from "@/lib/caminhos";
import { describe, expect, it } from "vitest";
import { textoDosAdms } from "./adms";
import { textoDasEstatisticas } from "./estatisticas";

/**
 * A trava da tela de Estatísticas (#127).
 *
 * A tela tem duas regiões que só existem no áudio — o `aria-label` da rosca e o
 * de cada cartão de Top — e seis contagens com plural. É onde uma extração
 * desatenta muda a saída sem aparecer em nenhuma captura de tela.
 */

const T = textoDasEstatisticas(IDIOMA_PADRAO);
const PERIODO = { agregado: true, nome: "all months" };

describe("texto das estatísticas", () => {
  it("a frase de escopo mantém o período em negrito no meio", () => {
    expect(T.escopo(PERIODO)).toEqual([
      "Result distribution, average odds and profit by sport and by bookmaker over ",
      { forte: "all months" },
      ".",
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
      "Result distribution, average odds and profit by sport and by bookmaker in ",
      { forte: "September 2026" },
      ".",
    ]);
  });

  it("as frases montadas saem como o JSX escrevia", () => {
    expect(T.distribuicao.titulo("Overall")).toBe("Result Distribution (Overall)");
    expect(T.odds.titulo("August 2026")).toBe("Average Odds (August 2026)");
    expect(T.distribuicao.linha("423", 38)).toBe("423 (38%)");
    expect(T.esportes.descricao(PERIODO)).toBe("Profitability by sport over all months");
    expect(T.esportes.roi("+9.69%")).toBe("ROI +9.69%");
    expect(T.casas.linha({ apostas: 11, roi: "+9.69%" })).toBe("11 bets · ROI +9.69%");
    expect(T.detalheDosEsportes.rotulo(PERIODO)).toBe("All sports over all months");
    expect(T.detalheDasCasas.rotulo(PERIODO)).toBe("All bookmakers over all months");
  });

  it("e as mesmas frases no ramo do mês (#172)", () => {
    // Cinco frases que só eram medidas no agregado. Ver o comentário de
    // `adms.test.ts`: dois ramos de código pedem duas provas.
    const MES = { agregado: false, nome: "September 2026" };
    expect(T.esportes.descricao(MES)).toBe("Profitability by sport in September 2026");
    expect(T.detalheDosEsportes.rotulo(MES)).toBe("All sports in September 2026");
    expect(T.detalheDosEsportes.resumo(7, MES)).toBe("7 sports in September 2026");
    expect(T.detalheDasCasas.rotulo(MES)).toBe("All bookmakers in September 2026");
    expect(T.detalheDasCasas.resumo(9, MES)).toBe("9 bookmakers in September 2026");
  });

  it("a rosca descreve quatro fatias só quando a quarta existe", () => {
    // Sem nenhuma anulada a rosca não desenha a quarta fatia, e a frase não
    // pode prometer uma proporção que não está na tela.
    expect(T.distribuicao.descricao(true)).toBe(
      "Proportion of Green, Red, Void and Pending"
    );
    expect(T.distribuicao.descricao(false)).toBe("Proportion of Green, Red and Pending");
  });

  it("a rosca falada monta os cinco números numa frase só", () => {
    expect(
      T.distribuicao.aria({
        greens: "423",
        reds: "280",
        anuladas: 7,
        pendentes: 11,
        total: 721,
      })
    ).toBe("423 green, 280 red, 7 voids, 11 pending, of 721 bets");
  });

  // A trava desta asserção era o inverso dela até a #180: cobrava "of 1
  // bets", para o conserto ser uma decisão com vermelho junto. Chegou o
  // conserto, e ela foi invertida em vez de apagada — agora cobra o singular.
  //
  // `pending` é adjetivo em inglês e tem uma forma só, então dos três números
  // que flexionavam em português sobram dois: o total e a anulada.
  it("a rosca falada tem singular nos números que flexionam", () => {
    const falada = T.distribuicao.aria({
      greens: "1",
      reds: "0",
      anuladas: 1,
      pendentes: 1,
      total: 1,
    });
    expect(falada).toBe("1 green, 0 red, 1 void, 1 pending, of 1 bet");
    expect(falada).not.toContain("1 bets");
    expect(falada).not.toContain("1 voids");
    // Não há linha contra "1 pendings": `contagem(n, "pending", "pending")`
    // não tem como produzi-la, e a asserção sairia vazia por construção. Quem
    // puser "pendings" numa das duas formas fica vermelho na asserção de cima,
    // a do dado cheio, que cobra "11 pending".
  });

  // "green" e "red" são estrangeirismo e não flexionam: o site escreve
  // "5 green, 3 red". "1 green" já estava certo, e continua.
  it("green e red ficam no singular invariável", () => {
    const falada = T.distribuicao.aria({
      greens: "1",
      reds: "1",
      anuladas: 2,
      pendentes: 4,
      total: 8,
    });
    expect(falada).toBe("1 green, 1 red, 2 voids, 4 pending, of 8 bets");
  });

  it("a rosca fala 'void' em minúscula e a legenda o escreve com maiúscula", () => {
    // Em português eram duas grafias para a mesma coisa: a fala dizia
    // "anuladas" e a legenda escrevia "Void (anulada)". No glossário da #218
    // `anulada` **é** `void`, e o parêntese era a glosa em português — sobra a
    // regra de caixa: minúscula dentro de frase, maiúscula como rótulo. É a
    // mesma divergência que Adms tinha entre a barra e o selo, e ela sumiu nas
    // duas telas pelo mesmo motivo.
    // Duas anuladas de propósito: com uma só a frase diz "1 void", e o que se
    // confere aqui é a escolha da palavra, não o plural dela.
    const falada = T.distribuicao.aria({
      greens: "0",
      reds: "0",
      pendentes: 0,
      anuladas: 2,
      total: 2,
    });
    expect(falada).toContain("2 voids");
    expect(falada).not.toContain("Void");
    expect(T.distribuicao.legenda.void).toBe("Void");
  });

  it("a legenda ordena green, red, void, pendente", () => {
    // Desde a #147 é a mesma ordem da fala desta tela, da barra de Tipsters e
    // dos botões de filtro de `/bets`. Era a única das três fora da sequência.
    expect(Object.values(T.distribuicao.legenda)).toEqual([
      "Green (Wins)",
      "Red (Losses)",
      "Void",
      "Pending",
    ]);
  });

  it("e com a mesma pontuação", () => {
    // A trava da #423. A ordem já era a mesma desde a #147; o que ainda separava
    // as duas frases era uma conjunção: `/tipsters` emendava o quarto item com
    // "and" e `/stats` com vírgula.
    //
    // Venceu a vírgula por dois motivos medidos na própria frase. O "and"
    // aparecia mesmo com o item zerado — "0 voids and 0 pending" liga com
    // conjunção dois números que a barra nem desenha. E a frase não termina no
    // quarto item: vem ", of 11 bets" depois, então a conjunção caía no meio e
    // quebrava o paralelismo da enumeração.
    //
    // Não se compara o texto inteiro de propósito: `/tipsters` começa com o nome
    // do adm e `/stats` não. O que tem de bater é a pontuação entre os quatro
    // números, que é o que a #423 abriu.
    const dado = { greens: "5", reds: "3", anuladas: 1, pendentes: 2, total: 11 };
    const daRosca = T.distribuicao.aria(dado);
    const daBarra = textoDosAdms(IDIOMA_PADRAO).cartao.ariaDaBarra({
      adm: "Quem seja",
      ...dado,
    });

    // Controle positivo: varredura que não lê nada passa calada.
    expect(daRosca, "a rosca não montou a frase").toContain("void");
    expect(daBarra, "a barra não montou a frase").toContain("void");

    expect(daRosca, "a rosca ganhou uma conjunção").not.toMatch(/\band\b/);
    expect(daBarra, "a barra ainda emenda o quarto item com conjunção").not.toMatch(
      /\band\b/
    );

    // E a frase da barra, do primeiro número em diante, é a da rosca: é assim
    // que uma divergência nova de pontuação fica vermelha aqui, e não só a
    // conjunção que esta issue tirou.
    expect(daBarra.slice(daBarra.indexOf("5 green"))).toBe(daRosca);
  });

  it("as duas telas da mesma composição falam na mesma ordem", () => {
    // A trava da #147: `/stats` e `/tipsters` desenham a mesma composição de
    // quatro resultados, e ninguém olha as duas ao mesmo tempo — que é o que
    // deixava a divergência passar. Aqui elas ficam lado a lado.
    const daRosca = T.distribuicao.aria({
      greens: "5",
      reds: "3",
      anuladas: 1,
      pendentes: 2,
      total: 11,
    });
    const daBarra = textoDosAdms(IDIOMA_PADRAO).cartao.ariaDaBarra({
      adm: "Quem seja",
      greens: "5",
      reds: "3",
      anuladas: 1,
      pendentes: 2,
      total: 11,
    });

    const ordem = (frase: string) =>
      ["green", "red", "void", "pending"].map((palavra) => ({
        palavra,
        onde: frase.indexOf(palavra),
      }));

    expect(ordem(daRosca), "a rosca perdeu uma das quatro palavras").not.toContainEqual(
      expect.objectContaining({ onde: -1 })
    );
    expect(ordem(daRosca).map((p) => p.palavra)).toEqual(
      [...ordem(daRosca)].sort((a, b) => a.onde - b.onde).map((p) => p.palavra)
    );
    expect(ordem(daBarra).map((p) => p.palavra)).toEqual(
      [...ordem(daBarra)].sort((a, b) => a.onde - b.onde).map((p) => p.palavra)
    );
  });

  it("as contagens de odd falam em 'tip', no singular e no plural", () => {
    expect(T.odds.greenSub(1)).toBe("1 winning tip");
    expect(T.odds.greenSub(423)).toBe("423 winning tips");
    expect(T.odds.redSub(1)).toBe("1 losing tip");
    expect(T.odds.redSub(280)).toBe("280 losing tips");
    expect(T.odds.geralSub(1)).toBe("1 tip in total");
    expect(T.odds.geralSub(721)).toBe("721 tips in total");
  });

  it("os resumos dos diálogos concordam no singular", () => {
    expect(T.detalheDosEsportes.resumo(1, PERIODO)).toBe("1 sport over all months");
    expect(T.detalheDosEsportes.resumo(7, PERIODO)).toBe("7 sports over all months");
    expect(T.detalheDasCasas.resumo(1, PERIODO)).toBe("1 bookmaker over all months");
    expect(T.detalheDasCasas.resumo(9, PERIODO)).toBe("9 bookmakers over all months");
    expect(T.casas.linha({ apostas: 1, roi: "0.0%" })).toBe("1 bet · ROI 0.0%");
  });

  it("as duas tabelas chamam a mesma coluna pelo mesmo nome", () => {
    // O cabeçalho curto e o longo são a razão de `tabela` existir: se um dia
    // "Resultado" mudar de palavra, muda nas duas juntas.
    expect(T.tabela.apostasCurto).toBe("Tips");
    expect(T.tabela.apostas).toBe("Bets");
    expect(T.tabela.roi).toBe("ROI");
    expect(T.tabela.resultado).toBe("Result");
    expect(T.tabela.fechar).toBe("Close");
  });

  it("as entradas fixas são as que já estavam na tela", () => {
    expect(T.selo).toBe("Analysis");
    expect(T.distribuicao.total).toBe("Bets");
    expect(T.odds.descricao).toBe("Comparison of won and lost bets");
    expect(T.odds.green).toBe("Bets with GREEN");
    expect(T.odds.red).toBe("Bets with RED");
    expect(T.odds.geral).toBe("Overall Average");
    expect(T.odds.semValor).toBe("—");
    expect(T.esportes.aria).toBe("View every sport in detail");
    expect(T.esportes.titulo).toBe("Top Sports");
    expect(T.esportes.vazio).toBe("No category data in this period.");
    expect(T.casas.aria).toBe("View every bookmaker in detail");
    expect(T.casas.titulo).toBe("Top Bookmakers");
    expect(T.casas.descricao).toBe(
      "Profit and ROI by bookmaker — the bar shows the volume"
    );
    expect(T.casas.vazio).toBe("No bookmaker data in this period.");
    expect(T.detalheDosEsportes.titulo).toBe("All sports");
    expect(T.detalheDosEsportes.esporte).toBe("Sport");
    expect(T.detalheDosEsportes.acerto).toBe("Win rate");
    expect(T.detalheDasCasas.titulo).toBe("All bookmakers");
    expect(T.detalheDasCasas.casa).toBe("Bookmaker");
    expect(T.detalheDasCasas.apostado).toBe("Staked");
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
    andar(T, "estatisticas");
    expect(folhas).toBeGreaterThan(40);
  });
});
