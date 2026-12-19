import { IDIOMA_PADRAO } from "@/lib/caminhos";
import { describe, expect, it } from "vitest";
import { casasDaMoeda, formatarReais, prefixoDeMoeda } from "@/lib/format";
import { PAINEL_PT, textoDoPainel } from "./painel";
import type { Trecho } from "./forma";

/**
 * A trava da tela do Painel (#127).
 *
 * As duas frases com trecho destacado no meio são conferidas contra o que a
 * tela escreveu de verdade: os textos esperados aqui foram lidos do Painel
 * rodando com `NEXT_PUBLIC_USE_MOCK=1`, antes da extração. Não são o que eu
 * acho que a frase diz — são o que ela dizia.
 */

const T = textoDoPainel(IDIOMA_PADRAO);

/** O `Trecho[]` do jeito que a tela o lê em voz alta: só o texto, em ordem. */
const corrido = (partes: readonly Trecho[]) =>
  partes.map((p) => (typeof p === "string" ? p : p.forte)).join("");

// O `prefixo`, o `nome` do agregado e o rótulo curto vêm de `forma.ts`
// (`periodoDaAba` e `rotuloDaAba`); aqui são dado de entrada, como na tela.
//
// O mês vem escrito — "November 2026" —, que é o que aquelas duas devolvem
// desde a #292. Era "Novembro26", o nome da aba: estas frases nunca chamam
// `periodoDaAba`, só recebem o resultado dela, e por isso a fixture seguia
// verde afirmando um defeito. Quem prende o identificador é `forma.test.ts`,
// que chama as duas de verdade.
const MES: Recorte = {
  aba: { agregado: false, nome: "November 2026" },
  rotulo: "November 2026",
  todasAsAbas: false,
  comIntervalo: false,
  intervalo: "",
};
const COM_INTERVALO: Recorte = {
  ...MES,
  comIntervalo: true,
  intervalo: "24 Aug 2026 to 26 Aug 2026",
};
const TODAS: Recorte = {
  // "over", e não "in": é o que `periodoDaAba` devolve para a aba agregada, e
  // é a vista mais usada do Painel. Com "in" aqui, as asserções prendiam uma
  // frase que a tela nunca escreveu.
  aba: { agregado: true, nome: "all months" },
  rotulo: "Overall",
  todasAsAbas: true,
  comIntervalo: false,
  intervalo: "",
};

/** O mesmo formato que `src/texto/painel.ts` recebe. Não é exportado de lá. */
type Recorte = {
  aba: { agregado: boolean; nome: string };
  rotulo: string;
  todasAsAbas: boolean;
  comIntervalo: boolean;
  intervalo: string;
};

describe("texto do painel", () => {
  it("a frase do cabeçalho sai como a tela escrevia, com e sem intervalo", () => {
    expect(corrido(T.escopo(MES))).toBe(
      "Consolidated metrics, the real bankroll curve and activity in November 2026."
    );
    expect(corrido(T.escopo(COM_INTERVALO))).toBe(
      "Consolidated metrics, the real bankroll curve and activity in November 2026 " +
        "(24 Aug 2026 to 26 Aug 2026)."
    );
    expect(corrido(T.escopo(TODAS))).toBe(
      "Consolidated metrics, the real bankroll curve and activity over all months."
    );
  });

  it("os dois trechos destacados do cabeçalho têm papéis diferentes", () => {
    // A tela desenha os dois de jeitos diferentes — o nome com o destaque
    // comum, o intervalo com <strong>. Sem o papel, um dos dois muda de peso e
    // de cor. Ver o topo de forma.ts.
    expect(T.escopo(COM_INTERVALO).filter((p) => typeof p !== "string")).toEqual([
      { forte: "November 2026" },
      { forte: "24 Aug 2026 to 26 Aug 2026", papel: "recorte" },
    ]);

    // Sem intervalo existe um destaque só, e nenhum parêntese solto.
    expect(T.escopo(MES).filter((p) => typeof p !== "string")).toEqual([
      { forte: "November 2026" },
    ]);
  });

  it("a frase do ponto apontado na curva sai como a tela escrevia", () => {
    const partes = T.grafico.ponto({
      dia: "25 Aug 2026",
      acumulado: "+R$ 289.50",
      noDia: "+R$ 335.00",
      apostas: 2,
    });
    expect(corrido(partes)).toBe(
      "Day 25 Aug 2026: cumulative +R$ 289.50 (+R$ 335.00 on the day · 2 bets)"
    );

    // O acumulado é o trecho que a tela pinta pelo sinal.
    expect(partes.filter((p) => typeof p !== "string")).toEqual([
      { forte: "25 Aug 2026" },
      { forte: "+R$ 289.50", papel: "valor" },
    ]);

    // Uma aposta só não vira "1 bets".
    expect(
      corrido(
        T.grafico.ponto({
          dia: "23 Aug 2026",
          acumulado: "-R$ 50.00",
          noDia: "-R$ 50.00",
          apostas: 1,
        })
      )
    ).toBe("Day 23 Aug 2026: cumulative -R$ 50.00 (-R$ 50.00 on the day · 1 bet)");
  });

  it("o rodapé do lucro escolhe entre três frases", () => {
    expect(T.indicadores.lucro.rodape(COM_INTERVALO)).toBe(
      "Result 24 Aug 2026 to 26 Aug 2026"
    );
    expect(T.indicadores.lucro.rodape(TODAS)).toBe("Result for all months");
    expect(T.indicadores.lucro.rodape(MES)).toBe("Total result in November 2026");

    // O intervalo ganha das outras duas, inclusive na aba agregada.
    expect(
      T.indicadores.lucro.rodape({
        ...TODAS,
        comIntervalo: true,
        // Com a preposição, que é o que `intervaloEmPalavras` devolve no caso
        // de um dia só: "on 25 Aug 2026". A página passa esse valor inteiro.
        intervalo: "on 25 Aug 2026",
      })
    ).toBe("Result on 25 Aug 2026");
  });

  it("o rodapé das apostas só fala de Void quando há anulada", () => {
    expect(
      T.indicadores.apostas.rodape({
        greens: "3",
        reds: "2",
        voids: "1",
        temVoids: true,
      })
    ).toBe("3 Green · 2 Red · 1 Void");

    expect(
      T.indicadores.apostas.rodape({
        greens: "423",
        reds: "280",
        voids: "0",
        temVoids: false,
      })
    ).toBe("423 Green · 280 Red");
  });

  it("o título do lucro e o das pendentes trocam de frase, não de palavra", () => {
    expect(T.indicadores.lucro.titulo(MES)).toBe("Cumulative Profit");
    expect(T.indicadores.lucro.titulo(COM_INTERVALO)).toBe("Period Profit");
    expect(T.indicadores.pendentes.rodape(true)).toBe("Waiting for the official result");
    expect(T.indicadores.pendentes.rodape(false)).toBe("Every result is in");
  });

  it("a curva inteira numa frase, para quem não a vê", () => {
    expect(
      T.grafico.aria({
        aba: { agregado: false, nome: "November 2026" },
        primeiroDia: "24 Aug 2026",
        ultimoDia: "26 Aug 2026",
        resultado: "+R$ 239.50",
        queda: "R$ 100.00",
      })
    ).toBe(
      "Bankroll curve in November 2026, from 24 Aug 2026 to 26 Aug 2026. " +
        "Period result: +R$ 239.50. Max drawdown: R$ 100.00."
    );
  });

  it("as três grafias de max drawdown continuam três", () => {
    // Uniformizar muda a saída e mexe em e2e/risco.spec.ts, que acha o selo
    // pelo title. Fica escrito aqui para o conserto ter vermelho junto.
    expect(T.grafico.queda("R$ 100.00")).toBe("max drawdown R$ 100.00");
    expect(T.grafico.tituloDaQueda).toBe(
      "Max drawdown from a peak to the next trough within the window shown"
    );
    expect(
      T.grafico.aria({
        aba: { agregado: false, nome: "Overall" },
        primeiroDia: "1 Aug 2026",
        ultimoDia: "31 Aug 2026",
        resultado: "+R$ 1.00",
        queda: "R$ 2.00",
      })
    ).toContain("Max drawdown: R$ 2.00.");
  });

  it("as janelas do gráfico são um mapa de valor para rótulo", () => {
    // A chave vai ao endereço como ?janela=…; só o lado direito é texto. Em
    // português os cinco coincidiam, e era essa coincidência que escondia a
    // armadilha: a virada mudou "Tudo" para "All" à direita e **não** mexeu na
    // chave, ou todo link já compartilhado deixaria de ser reconhecido, sem
    // erro nenhum.
    expect(Object.keys(T.grafico.janelas)).toEqual(["7D", "30D", "90D", "120D", "Tudo"]);
    expect(T.grafico.janelas.Tudo).toBe("All");
    expect(T.grafico.seloDaJanela(T.grafico.janelas["30D"])).toBe(" (30D)");
  });

  it("as frases que mudam com o intervalo mudam todas as seis", () => {
    expect(T.esportes.descricao(MES)).toBe("Breakdown by recorded sports");
    expect(T.esportes.descricao(COM_INTERVALO)).toBe(
      "Breakdown 24 Aug 2026 to 26 Aug 2026"
    );

    expect(T.casas.descricao(MES)).toBe("Most used in November 2026");
    expect(T.casas.descricao(COM_INTERVALO)).toBe("Most used 24 Aug 2026 to 26 Aug 2026");

    expect(T.ultimas.descricao(MES)).toBe("The most recent tips in November 2026");
    expect(T.ultimas.descricao(COM_INTERVALO)).toBe(
      "Bets recorded 24 Aug 2026 to 26 Aug 2026"
    );

    expect(T.ranking.descricao(MES)).toBe(
      "Who generated the most return in November 2026"
    );
    expect(T.ranking.descricao(COM_INTERVALO)).toBe(
      "Who generated the most return 24 Aug 2026 to 26 Aug 2026"
    );

    // A aba agregada, que é a vista mais usada: a preposição sai do `prefixo`,
    // e não datilografada. Com "in" no lugar dele, as três escreviam
    // "in all months" enquanto o cabeçalho ao lado escrevia "over all months".
    expect(T.casas.descricao(TODAS)).toBe("Most used over all months");
    expect(T.ultimas.descricao(TODAS)).toBe("The most recent tips over all months");
    expect(T.ranking.descricao(TODAS)).toBe(
      "Who generated the most return over all months"
    );

    expect(T.ultimas.vazio(MES)).toBe("No bets in this period.");
    expect(T.ultimas.vazio(COM_INTERVALO)).toBe("No bets 24 Aug 2026 to 26 Aug 2026.");

    expect(T.risco.recorte(MES)).toBe("November 2026");
    expect(T.risco.recorte(COM_INTERVALO)).toBe(
      "November 2026 (24 Aug 2026 to 26 Aug 2026)"
    );
  });

  it("os títulos entre parênteses usam o rótulo curto da aba", () => {
    expect(T.grafico.titulo(MES)).toBe("Bankroll Curve (November 2026)");
    expect(T.grafico.titulo(TODAS)).toBe("Bankroll Curve (Overall)");
    expect(T.ranking.titulo(TODAS)).toBe("Tipster Ranking (Overall)");
  });

  it("as linhas de resumo trazem o singular e o separador", () => {
    expect(T.esportes.linha({ apostas: 4, acerto: "75.0%" })).toBe(
      "4 bets · 75.0% win rate"
    );
    expect(T.esportes.linha({ apostas: 1, acerto: "0.0%" })).toBe(
      "1 bet · 0.0% win rate"
    );
    expect(T.casas.linha({ apostas: 2, roi: "-100.00%" })).toBe("2 bets · ROI -100.00%");
    expect(T.casas.linha({ apostas: 1, roi: "0.00%" })).toBe("1 bet · ROI 0.00%");
    expect(T.ranking.linha({ apostas: 2, acerto: "100.0%" })).toBe(
      "2 bets · 100.0% win rate"
    );
  });

  it("o selo de leitura diz de quando é o dado", () => {
    expect(T.selo.rotulo).toBe("Updated");
    // Os quatro degraus. As palavras eram de `tempoRelativo`, em
    // `lib/format.ts`, e vieram para cá na #151. Em inglês o "há" virou o "ago"
    // do fim, e por isso a emenda mudou de ponta.
    //
    // **Nenhuma delas aparece em retrato**, e não por descuido: o selo só sai
    // com `!isMock`, e a suíte de tela roda com `NEXT_PUBLIC_USE_MOCK=1`.
    // Conferido por ausência — "Atualizado" não estava em nenhum dos onze
    // estados do retrato da #151. Então esta é a única trava que elas têm.
    expect(T.selo.desde({ degrau: "agora" })).toBe(" · just now");
    expect(T.selo.desde({ degrau: "minutos", quanto: 5 })).toBe(" · 5 min ago");
    expect(T.selo.desde({ degrau: "horas", quanto: 3 })).toBe(" · 3 h ago");
    expect(T.selo.desde({ degrau: "dias", quanto: 2 })).toBe(" · 2 d ago");
    expect(T.selo.titulo("26 Nov 2026, 23:10:00")).toBe(
      "Spreadsheet read at 26 Nov 2026, 23:10:00"
    );
  });

  it("o selo diz o mesmo em português, com o \u00abhá\u00bb na outra ponta", () => {
    // Esta prova existe porque a sonda de `preparo.test.ts` **não consegue**
    // chamar `selo.desde`: a frase sai de um ramo sobre `degrau`, que é união
    // discriminada, e molde de argumento genérico nenhum acerta um membro dela.
    // Sem isto aqui, as quatro frases portuguesas do selo não seriam lidas por
    // prova nenhuma — e `SONDADOS_POR_OUTRA_PROVA` aponta para cá a dizer isso.
    //
    // A emenda muda de ponta, como o comentário acima já registrava: o inglês
    // põe "ago" no fim, o português põe "há" na frente.
    expect(PAINEL_PT.selo.desde({ degrau: "agora" })).toBe(" · agora mesmo");
    expect(PAINEL_PT.selo.desde({ degrau: "minutos", quanto: 5 })).toBe(" · há 5 min");
    expect(PAINEL_PT.selo.desde({ degrau: "horas", quanto: 3 })).toBe(" · há 3 h");
    expect(PAINEL_PT.selo.desde({ degrau: "dias", quanto: 2 })).toBe(" · há 2 d");
    expect(PAINEL_PT.selo.titulo("26 nov 2026, 23:10:00")).toBe(
      "Planilha lida às 26 nov 2026, 23:10:00"
    );

    // O espaço da frente é emenda de propósito nos dois idiomas — a tela
    // escreve `{T.selo.rotulo}{T.selo.desde(...)}` —, e é por isso que a
    // varredura de espaço sobrando não olha funções.
    for (const desde of [T.selo.desde, PAINEL_PT.selo.desde])
      expect(desde({ degrau: "agora" }).startsWith(" · ")).toBe(true);
  });

  it("o eixo do gráfico escreve o k só acima de mil", () => {
    // O prefixo chega pronto, e aqui ele é o do real, que é o que a tela
    // escreve hoje. Sem espaço depois do símbolo: é o que `formatarReais`
    // passou a escrever na #224. Em `pt-BR` o `Intl` punha um espaço duro ali;
    // em `en-US` não põe nada.
    const real = prefixoDeMoeda(IDIOMA_PADRAO, "BRL");
    expect(T.grafico.eixo.milhar("1.3", false, real)).toBe("R$1.3k");
    expect(T.grafico.eixo.exato("316", false, real)).toBe("R$316");
    expect(T.grafico.eixo.zero(false, real)).toBe("R$0");
  });

  it("abaixo de 1, o topo do eixo em dinheiro não colapsa na linha de base", () => {
    const real = prefixoDeMoeda(IDIOMA_PADRAO, "BRL");

    // Com 1u no piso do campo (R$ 0,01) e um topo de 5u, o topo da curva é
    // R$ 0,05 — e o ramo exato escrevia zero casas em dinheiro, então saía
    // "R$0", igual à linha de base. O eixo ficava com dois rótulos idênticos e
    // um topo real anunciado como zero (#280).
    expect(
      T.grafico.eixo.rotulo(0.05, false, real, casasDaMoeda("BRL"), IDIOMA_PADRAO)
    ).toBe("R$0.05");

    // E o que prende o conserto no lugar: o topo tem de ser DIFERENTE da base.
    // Sem esta linha, qualquer forma que escreva algo passaria — inclusive
    // voltar a escrever "R$0".
    expect(
      T.grafico.eixo.rotulo(0.05, false, real, casasDaMoeda("BRL"), IDIOMA_PADRAO)
    ).not.toBe(T.grafico.eixo.zero(false, real));
  });

  it("o eixo abrevia no degrau certo, do milhar ao bilhão", () => {
    // A #272: até ela havia um degrau só, e o "k" carregava o que não cabia
    // nele — com 1u = R$ 1.000.000 o eixo escrevia `R$5018.8k`, seis dígitos
    // antes da letra, que é o que a abreviação existe para evitar.
    const real = prefixoDeMoeda(IDIOMA_PADRAO, "BRL");
    expect(
      T.grafico.eixo.rotulo(316, false, real, casasDaMoeda("BRL"), IDIOMA_PADRAO)
    ).toBe("R$316");
    expect(
      T.grafico.eixo.rotulo(1_300, false, real, casasDaMoeda("BRL"), IDIOMA_PADRAO)
    ).toBe("R$1.3k");
    expect(
      T.grafico.eixo.rotulo(5_018_800, false, real, casasDaMoeda("BRL"), IDIOMA_PADRAO)
    ).toBe("R$5.0M");
    expect(
      T.grafico.eixo.rotulo(
        2_500_000_000,
        false,
        real,
        casasDaMoeda("BRL"),
        IDIOMA_PADRAO
      )
    ).toBe("R$2.5B");
  });

  it("o bilhão é B, e não MM", () => {
    // Decisão do Carlos, em 07/12. Em inglês `MM` é convenção de finanças para
    // MILHÕES, e o eixo já escreve `M` para milhão: `M` e `MM` lado a lado, com
    // significados vizinhos, não têm como ser lidos por quem chega de fora.
    const real = prefixoDeMoeda(IDIOMA_PADRAO, "BRL");
    expect(
      T.grafico.eixo.rotulo(
        3_000_000_000,
        false,
        real,
        casasDaMoeda("BRL"),
        IDIOMA_PADRAO
      )
    ).toBe("R$3.0B");
    expect(
      T.grafico.eixo.rotulo(
        3_000_000_000,
        false,
        real,
        casasDaMoeda("BRL"),
        IDIOMA_PADRAO
      )
    ).not.toContain("MM");
  });

  it("o rótulo decide e imprime a partir do mesmo número (#235)", () => {
    // O defeito que a #235 registrou vivia na junta entre comparar e imprimir,
    // quando eram duas expressões no `.tsx`. Agora entra um número só, e o
    // caso exato dele — 5,02 unidades — tem de sair como unidades.
    expect(
      T.grafico.eixo.rotulo(
        5.02,
        true,
        prefixoDeMoeda(IDIOMA_PADRAO, "BRL"),
        casasDaMoeda("BRL"),
        IDIOMA_PADRAO
      )
    ).toBe("5.02u");
    expect(
      T.grafico.eixo.rotulo(
        5.02,
        true,
        prefixoDeMoeda(IDIOMA_PADRAO, "BRL"),
        casasDaMoeda("BRL"),
        IDIOMA_PADRAO
      )
    ).not.toContain("k");
  });

  it("o rótulo não sai com quatro dígitos nas bordas que a tela alcança", () => {
    // O defeito da #272 tinha dois lados. O primeiro é o da issue: dividir só
    // por mil deixava "R$5018.8k". O segundo a revisão achou, e é o da #235
    // outra vez — 999.950 por mil são 999,95, que impressos com uma casa viram
    // "1000.0", e o eixo escrevia "R$1000.0k". Quem decide o degrau tem de
    // olhar o número já arredondado, que é o que vai para a tela.
    //
    // Alcançável de verdade: com o dado de demonstração, qualquer 1u de
    // R$ 199.241 a R$ 199.250 caía nesse rótulo, todos abaixo do teto do campo.
    const real = prefixoDeMoeda(IDIOMA_PADRAO, "BRL");
    expect(
      T.grafico.eixo.rotulo(999_950, false, real, casasDaMoeda("BRL"), IDIOMA_PADRAO)
    ).toBe("R$1.0M");
    expect(
      T.grafico.eixo.rotulo(999_950_000, false, real, casasDaMoeda("BRL"), IDIOMA_PADRAO)
    ).toBe("R$1.0B");
    // E o degrau exato, que já escrevia "R$1000" antes desta issue existir.
    expect(
      T.grafico.eixo.rotulo(999.6, false, real, casasDaMoeda("BRL"), IDIOMA_PADRAO)
    ).toBe("R$1.0k");
    expect(
      T.grafico.eixo.rotulo(999.996, true, real, casasDaMoeda("BRL"), IDIOMA_PADRAO)
    ).toBe("1.0k u");
  });

  it("em unidade o rótulo abreviado leva o u, e ignora a moeda", () => {
    for (const moeda of ["BRL", "EUR", "CHF"]) {
      const prefixo = prefixoDeMoeda(IDIOMA_PADRAO, moeda);
      expect(
        T.grafico.eixo.rotulo(1_300, true, prefixo, casasDaMoeda("BRL"), IDIOMA_PADRAO)
      ).toBe("1.3k u");
      expect(
        T.grafico.eixo.rotulo(
          5_018_800,
          true,
          prefixo,
          casasDaMoeda("BRL"),
          IDIOMA_PADRAO
        )
      ).toBe("5.0M u");
      expect(
        T.grafico.eixo.rotulo(
          2_500_000_000,
          true,
          prefixo,
          casasDaMoeda("BRL"),
          IDIOMA_PADRAO
        )
      ).toBe("2.5B u");
    }
  });

  it("número negativo abrevia igual, por garantia", () => {
    // Não é tela: o topo do eixo é `Math.max(VALOR_UNIDADE, ...)` mais folga,
    // então nem com a curva inteira abaixo de zero ele fica negativo. Prende-se
    // aqui porque o construtor é de texto e não sabe quem o chama — e porque o
    // símbolo antes do sinal é o que o eixo já fazia no ramo exato antes da
    // #272, e não muda aqui.
    const real = prefixoDeMoeda(IDIOMA_PADRAO, "BRL");
    expect(
      T.grafico.eixo.rotulo(-1_200_000, false, real, casasDaMoeda("BRL"), IDIOMA_PADRAO)
    ).toBe("R$-1.2M");
    expect(
      T.grafico.eixo.rotulo(-1_200_000, true, real, casasDaMoeda("BRL"), IDIOMA_PADRAO)
    ).toBe("-1.2M u");
  });

  /**
   * O espaço do símbolo não é mais decisão deste arquivo (#228).
   *
   * Era `R$ ` com espaço, virou `R$` colado na #224, e as duas escolhas
   * estavam certas para o real e erradas para a maior parte das moedas: em 22
   * das 37 da lista o símbolo é o próprio código e o `Intl` o separa do número
   * ("CHF 1,234.50"). Esta trava compara o eixo com o que o `Intl` escreve de
   * verdade, e não com um literal — é o que impede alguém de voltar a colar,
   * ou a espaçar, à mão.
   */
  it("o eixo espaça o símbolo como o Intl espaça, em qualquer moeda", () => {
    for (const moeda of ["BRL", "USD", "EUR", "JPY", "CHF", "SEK"]) {
      const prefixo = prefixoDeMoeda(IDIOMA_PADRAO, moeda);
      // O que o `Intl` escreve antes do número de uma quantia qualquer.
      const doIntl = formatarReais(1234, IDIOMA_PADRAO, moeda).split("1")[0];
      expect(prefixo).toBe(doIntl);
      expect(T.grafico.eixo.exato("316", false, prefixo)).toBe(`${doIntl}316`);
      expect(T.grafico.eixo.zero(false, prefixo)).toBe(`${doIntl}0`);

      // Os degraus abreviados pelo caminho que a tela usa. Este pedaço é da
      // #272 e nasceu de um defeito meu: os três selos abreviados tinham
      // ganhado um `prefixo.trim()`, e o trim come o espaço duro do `Intl` —
      // o mesmo eixo escrevia "CHF5.0k" no topo e "CHF 0" na linha de base.
      // A trava de antes não pegava porque só exercitava `exato` e `zero`,
      // que não tinham trim; e o e2e de moeda não mexe no 1u, então nunca
      // saía do degrau exato.
      expect(
        T.grafico.eixo.rotulo(1_300, false, prefixo, casasDaMoeda("BRL"), IDIOMA_PADRAO)
      ).toBe(`${doIntl}1.3k`);
      expect(
        T.grafico.eixo.rotulo(
          5_018_800,
          false,
          prefixo,
          casasDaMoeda("BRL"),
          IDIOMA_PADRAO
        )
      ).toBe(`${doIntl}5.0M`);
      expect(
        T.grafico.eixo.rotulo(
          2_500_000_000,
          false,
          prefixo,
          casasDaMoeda("BRL"),
          IDIOMA_PADRAO
        )
      ).toBe(`${doIntl}2.5B`);
    }
  });

  /**
   * O eixo desenha o símbolo por conta própria, fora do `format.ts`, e foi o
   * último ponto do painel a continuar dizendo "R$" com a tela em unidade.
   */
  it("o eixo fala em unidade quando a tela fala em unidade", () => {
    // O prefixo chega mesmo assim, e o ramo de unidade tem de ignorá-lo: em
    // unidade não há moeda nenhuma, seja qual for a escolhida.
    for (const moeda of ["BRL", "EUR", "CHF"]) {
      const prefixo = prefixoDeMoeda(IDIOMA_PADRAO, moeda);
      expect(T.grafico.eixo.milhar("1.3", true, prefixo)).toBe("1.3k u");
      expect(T.grafico.eixo.exato("316", true, prefixo)).toBe("316u");
      expect(T.grafico.eixo.zero(true, prefixo)).toBe("0u");

      for (const texto of [
        T.grafico.eixo.milhar("1.3", true, prefixo),
        T.grafico.eixo.exato("316", true, prefixo),
        T.grafico.eixo.zero(true, prefixo),
      ]) {
        expect(texto).not.toContain(prefixo.trim());
      }
    }
  });

  // O bloco Risk. Os valores de exemplo são os que o Painel escreveu de
  // verdade, no retrato tirado antes da extração.

  it("o bloco Risk abre com o recorte da tela na frase", () => {
    const R = T.risco;
    expect(R.titulo).toBe("Risk");
    expect(R.descricao("November 2026")).toBe(
      "How the bankroll behaved over November 2026: the size of the good and bad " +
        "runs; not just where the group ended up."
    );
    expect(R.descricao("November 2026 (on 25 Aug 2026)")).toBe(
      "How the bankroll behaved over November 2026 (on 25 Aug 2026): the size of the " +
        "good and bad runs; not just where the group ended up."
    );
    // A preposição é a mesma nos três ramos, inclusive no agregado: "during
    // all months" era a frase que a vista mais usada do Painel escrevia.
    expect(R.descricao(T.risco.recorte(TODAS))).toBe(
      "How the bankroll behaved over all months: the size of the good and bad " +
        "runs; not just where the group ended up."
    );
    expect(R.vazio).toBe("No settled bets in this view.");
  });

  it("a fase da curva é a mesma frase para a queda e para a alta", () => {
    const F = T.risco.fase;
    // Queda: do pico ao vale. Medido no Painel em 1440 px.
    expect(F.entre({ valor: "1.00u", de: "25 Aug", ate: "26 Aug" })).toBe(
      "1.00u, from 25 Aug to 26 Aug"
    );
    // Alta: do vale ao pico. A mesma frase, com as pontas trocadas pelo
    // componente — é o que esta entrada única existe para registrar.
    expect(F.entre({ valor: "5.11u", de: "23 Aug", ate: "27 Aug" })).toBe(
      "5.11u, from 23 Aug to 27 Aug"
    );
    expect(F.doInicio({ valor: "3.35u", ate: "25 Aug" })).toBe(
      "3.35u, from the start to 25 Aug"
    );
    expect(F.doInicio({ valor: "1.25u", ate: "24 Aug" })).toBe(
      "1.25u, from the start to 24 Aug"
    );
  });

  it("os oito cartões do bloco têm rótulo e frase de ausência", () => {
    const R = T.risco;
    expect(R.queda.rotulo).toBe("Max drawdown");
    expect(R.queda.vazio).toBe("The curve didn't fall in this view");
    expect(R.alta.rotulo).toBe("Max run-up");
    expect(R.alta.vazio).toBe("The curve didn't rise in this view");
    expect(R.piorDia).toBe("Worst day");
    expect(R.melhorDia).toBe("Best day");
    expect(R.red.rotulo).toBe("Biggest red");
    expect(R.red.vazio).toBe("No reds in this view");
    expect(R.green.rotulo).toBe("Biggest green");
    expect(R.green.vazio).toBe("No greens in this view");
    expect(R.dias.rotulo).toBe("Days in the green");
    expect(R.porDia.rotulo).toBe("Bets per day");
    // Uma palavra para as quatro ausências de valor. Ver o topo da seção.
    expect(R.nenhuma).toBe("None");
    // E uma para os dois cartões que medem uma aposta, não um dia.
    expect(R.umaAposta).toBe("in a single bet");
  });

  it("as contagens do bloco trazem o singular", () => {
    const R = T.risco;
    expect(R.apostasDoDia(2)).toBe(" · 2 bets");
    expect(R.apostasDoDia(1)).toBe(" · 1 bet");
    expect(R.porDia.media(5)).toBe("average over 5 days with bets");
    expect(R.porDia.media(1)).toBe("average over 1 day with bets");
  });

  it("os dias no verde contam o vermelho e, só quando há, o zero", () => {
    const D = T.risco.dias;
    expect(D.valor({ verde: "3", total: "5" })).toBe("3 of 5");
    expect(D.vermelho("2")).toBe("2 in the red");
    expect(D.vermelho("0")).toBe("0 in the red");
    // Este ramo a suíte de tela não alcança: o mock não tem dia que feche
    // exatamente em zero. A frase foi conferida contra o componente de antes,
    // que escrevia `, ${formatarInteiro(...)} no zero` — é a mesma frase, agora
    // em inglês.
    expect(D.zero("1")).toBe(", 1 at zero");
  });

  // O calendário de lucro por dia.

  it("o calendário abre com o título e a chamada do toque", () => {
    const C = T.calendario;
    expect(C.titulo).toBe("Profit by day");
    expect(C.descricao).toBe(
      "Every day of the month, with the bad ones in plain sight. Tap a day to see " +
        "its bets."
    );
    expect(C.legenda("August 2026")).toBe("Profit by day in August 2026");
    // Ramos que a suíte de tela não alcança: as setas só existem com dois
    // meses de aposta, e o vazio só num grupo sem aposta nenhuma. Os três
    // foram conferidos contra o componente de antes.
    expect(C.anterior).toBe("Previous month");
    expect(C.proximo).toBe("Next month");
    expect(C.vazio).toBe("No dated bets in this period.");
  });

  // Em inglês o nome do dia vai com maiúscula, ao contrário do português, onde
  // ia em minúscula porque entrava no meio de frase.
  it("os sete dias da semana trazem a abreviação e o nome, na ordem", () => {
    expect(T.calendario.semana).toEqual([
      { curto: "Sun", nome: "Sunday" },
      { curto: "Mon", nome: "Monday" },
      { curto: "Tue", nome: "Tuesday" },
      { curto: "Wed", nome: "Wednesday" },
      { curto: "Thu", nome: "Thursday" },
      { curto: "Fri", nome: "Friday" },
      { curto: "Sat", nome: "Saturday" },
    ]);
  });

  it("o nome acessível de um dia diz valor, contagem e o que o distingue", () => {
    const C = T.calendario;
    expect(C.unidades("0.50u")).toBe("(0.50u)");
    expect(C.apostas(2)).toBe("2 bets");
    expect(C.apostas(1)).toBe("1 bet");

    const dia = {
      data: "23 Aug 2026",
      valor: "-R$ 50.00",
      unidades: "(0.50u)",
      apostas: 2,
      hoje: false,
      fora: false,
    };
    expect(C.dia(dia)).toBe("23 Aug 2026: -R$ 50.00 (0.50u) from 2 bets");
    expect(C.dia({ ...dia, fora: true })).toBe(
      "23 Aug 2026: -R$ 50.00 (0.50u) from 2 bets, outside the chosen period"
    );
    expect(C.dia({ ...dia, apostas: 1 })).toBe(
      "23 Aug 2026: -R$ 50.00 (0.50u) from 1 bet"
    );
    // "hoje" a suíte de tela não alcança: as apostas do mock são de agosto.
    expect(C.dia({ ...dia, hoje: true })).toBe(
      "23 Aug 2026: -R$ 50.00 (0.50u) from 2 bets, today"
    );
    expect(C.dia({ ...dia, hoje: true, fora: true })).toBe(
      "23 Aug 2026: -R$ 50.00 (0.50u) from 2 bets, today, outside the chosen period"
    );
    // Os dois fins vêm das mesmas entradas que a célula sem link usa.
    expect(C.hoje).toBe(", today");
    expect(C.fora).toBe(", outside the chosen period");
  });

  it("o rodapé do mês destaca o resultado e avisa do intervalo", () => {
    const total = {
      mes: "August 2026",
      valor: "+R$ 461.00",
      unidades: "(4.61u)",
      apostas: 11,
      dias: 5,
      comIntervalo: false,
    };
    expect(corrido(T.calendario.total(total))).toBe(
      "Total for August 2026: +R$ 461.00 (4.61u) · 11 bets over 5 days."
    );
    expect(corrido(T.calendario.total({ ...total, comIntervalo: true }))).toBe(
      "Total for August 2026: +R$ 461.00 (4.61u) · 11 bets over 5 days. Days " +
        "outside the chosen period appear without colour."
    );
    expect(corrido(T.calendario.total({ ...total, apostas: 1, dias: 1 }))).toBe(
      "Total for August 2026: +R$ 461.00 (4.61u) · 1 bet over 1 day."
    );
    // O destaque é um só, e é o resultado: a tela o pinta pelo sinal.
    const fortes = T.calendario
      .total(total)
      .filter((p) => typeof p !== "string")
      .map((p) => (typeof p === "string" ? p : p.forte));
    expect(fortes).toEqual(["+R$ 461.00"]);
  });

  it("nenhuma entrada de texto começa ou termina com espaço", () => {
    // As funções ficam de fora: há emenda que precisa do espaço nas pontas,
    // como `selo.desde` e `risco.apostasDoDia`. O que esta varredura protege é
    // a entrada fixa, onde espaço sobrando é sempre engano.
    const sobrando: string[] = [];
    const varrer = (valor: unknown, caminho: string) => {
      if (typeof valor === "string") {
        if (valor !== valor.trim()) sobrando.push(`${caminho}: ${JSON.stringify(valor)}`);
      } else if (Array.isArray(valor)) {
        for (const [i, v] of valor.entries()) varrer(v, `${caminho}[${i}]`);
      } else if (valor && typeof valor === "object") {
        for (const [k, v] of Object.entries(valor)) varrer(v, `${caminho}.${k}`);
      }
    };
    varrer(T, "painel");
    expect(sobrando).toEqual([]);
  });
});
