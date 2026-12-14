import { IDIOMA_PADRAO } from "@/lib/caminhos";
import { describe, expect, it } from "vitest";
import { textoDaHome } from "./home";

/**
 * A trava do texto da home (#127).
 *
 * Os textos longos desta tela são montados por concatenação no dicionário, e
 * concatenação perde espaço calada. Quem provou que nenhuma perdeu foi o
 * retrato: o texto da home, os atributos, a estrutura inteira do `main` e o
 * HTML que o servidor manda saíram idênticos antes e depois da extração. Estes
 * testes são o que segura isso daqui para a frente.
 *
 * Quatro entradas o retrato **não** alcançou, porque dependem de a planilha
 * falhar e no modo demonstração ela sempre responde — `previa.*.semDado` e
 * `previa.semValor`. Essas foram conferidas caractere a caractere contra o
 * código da `main`, e é aqui que elas ficam travadas.
 */

const T = textoDaHome(IDIOMA_PADRAO);

describe("título do hero", () => {
  // Era `TITULO_DA_HOME`, em `src/lib/constants.ts`, e **não tinha teste
  // nenhum** antes da #151: as duas strings mais vistas do site, a primeira
  // coisa que alguém lê na home e no cartão de link, sem trava.
  it("as duas metades são as que a home e a imagem escreviam", () => {
    expect(T.hero.primeira).toBe("Your bets deserve");
    expect(T.hero.segunda).toBe("real maths.");
  });

  it("só a segunda metade tem ponto final, e ela fecha a frase", () => {
    // As duas são uma frase só, partida em duas linhas: a primeira não fecha.
    expect(T.hero.primeira).not.toMatch(/[.!?]$/);
    expect(T.hero.segunda).toMatch(/\.$/);
  });

  it("nenhuma das duas tem espaço sobrando nas pontas", () => {
    // Entram no recorte da fonte e na animação letra a letra: espaço na ponta
    // vira um passo de animação vazio e um caractere a mais no pedido.
    expect(T.hero.primeira).toBe(T.hero.primeira.trim());
    expect(T.hero.segunda).toBe(T.hero.segunda.trim());
  });

  it("a segunda metade tem letra que a primeira não tem, e por isso as duas chamadas de fonte", () => {
    // O gerador da imagem pede a fonte ao Google **recortada** pelos
    // caracteres que vai desenhar, e faz uma chamada por face: a romana recebe
    // "GeogeTips" + a primeira metade, a itálica recebe a segunda.
    //
    // Este teste mostra por que as duas chamadas não são intercambiáveis: o
    // "m" de "maths" existe só na segunda, e só a face itálica o desenha.
    // Apontar as duas chamadas para a mesma metade tiraria o glifo do PNG —
    // sem erro e sem teste vermelho. O guarda contra isso está em
    // `compartilhamento.test.ts`, que lê o código do gerador.
    const romana = new Set(`GeogeTips${T.hero.primeira}`);
    const faltando = [...new Set(T.hero.segunda)].filter((c) => !romana.has(c));
    expect(faltando).toContain("m");
  });
});

describe("texto da home", () => {
  it("o hero sai como a tela escrevia", () => {
    expect(T.selo).toBe("Analysis · Data · Bets · Results");
    expect(T.chamada).toBe(
      "GeogeTips turns raw data into sharp decisions. Record, track and " +
        "analyse every bet with the clarity of someone who uses numbers — not hunches."
    );
    expect(T.verResultados).toBe("See the results");
    expect(T.promessa).toBe(
      "Free to join on Telegram · results open in the public spreadsheet"
    );
  });

  it("a faixa de números traz só a palavra, e não o número", () => {
    // O número mora num <span> com fonte mono e peso forte, e a palavra é nó de
    // texto irmão. Por isso `dias` não usa a `contagem` de forma.ts: ela
    // devolveria os dois juntos e o número perderia a fonte.
    expect(T.numeros.dias(1)).toBe("betting day");
    expect(T.numeros.dias(5)).toBe("betting days");
    expect(T.numeros.dias(0)).toBe("betting days");
    expect(T.numeros.apostas({ quantas: 11, desde: "August 2026" })).toBe(
      "bets recorded since August 2026"
    );
    expect(T.numeros.apostasSemPeriodo(11)).toBe("bets recorded");
    expect(T.numeros.acerto).toBe("win rate");
    expect(T.numeros.roi).toBe("ROI");
    expect(T.numeros.bot).toBe("24/7");
    expect(T.numeros.botRotulo).toBe("automated bot");
  });

  // A nota do topo do arquivo dizia que o plural por ternário valia "para
  // `numeros.dias` e para mais nada nesta tela". Estava errada: `apostas` tem a
  // mesma estrutura e não escolhia o plural. Com uma aposta só, a faixa dizia
  // "1 apostas registradas" — e errava **duas** palavras, porque em português o
  // particípio concorda junto do substantivo. Em inglês só o substantivo muda, e
  // o defeito sairia como "1 bets recorded". É a #180.
  it("a faixa escolhe o singular quando a aposta é uma só", () => {
    expect(T.numeros.apostas({ quantas: 1, desde: "August 2026" })).toBe(
      "bet recorded since August 2026"
    );
    expect(T.numeros.apostasSemPeriodo(1)).toBe("bet recorded");

    // Zero no plural, como o resto do site.
    expect(T.numeros.apostasSemPeriodo(0)).toBe("bets recorded");
    expect(T.numeros.apostas({ quantas: 2, desde: "Aug 2026" })).toBe(
      "bets recorded since Aug 2026"
    );
  });

  it("a prévia do Painel repete os rótulos dele, de propósito", () => {
    expect(T.previa.lucro.titulo).toBe("Cumulative Profit");
    expect(T.previa.acerto.titulo).toBe("Win Rate");
    expect(T.previa.roi.titulo).toBe("ROI");
    expect(T.previa.lucro.unidades("4.61")).toBe("4.61u accumulated");
    expect(T.previa.acerto.placar({ greens: "5", reds: "3" })).toBe("5 green · 3 red");
    expect(T.previa.roi.oddMedia("2.28")).toBe("average odd 2.28");
  });

  it("o ramo sem planilha, que a suíte de tela não alcança, fica travado aqui", () => {
    expect(T.previa.semValor).toBe("—");
    expect(T.previa.lucro.semDado).toBe("full history");
    expect(T.previa.acerto.semDado).toBe("of settled bets");
    expect(T.previa.roi.semDado).toBe("profit over settled stake");
  });

  it("o endereço desenhado na barra falsa é o mesmo caminho do botão", () => {
    // Um é texto na tela, o outro é o href de "Ver os resultados". A #128
    // renomeou a rota, e agora os dois saem de `caminho("painel")` — não dá
    // mais para um mudar sem o outro. A literal fica aqui, datilografada, para
    // o valor em si continuar afirmado em algum lugar.
    expect(T.previa.endereco).toBe("/en/dashboard");
  });

  it("o título das funcionalidades vem em duas linhas, para quebrar onde quiser", () => {
    expect(T.funcionalidades.selo).toBe("Features");
    expect(T.funcionalidades.titulo).toEqual([
      "Everything you need,",
      "nothing you don't.",
    ]);
  });

  it("os cinco cartões saem inteiros, sem espaço perdido na emenda", () => {
    const f = T.funcionalidades;
    expect(f.registro.titulo).toBe("Automatic Recording");
    expect(f.registro.texto).toBe(
      "Every tip sent on the channel becomes a row in the spreadsheet automatically, " +
        "with match, market, odd and stake. No manual typing and none missed."
    );
    expect(f.planilha.titulo).toBe("Synced Spreadsheet");
    expect(f.planilha.texto).toBe(
      "The Google Sheets spreadsheet stays live and is the source of everything you " +
        "see here — open for row-by-row checking."
    );
    expect(f.adms.titulo).toBe("Analysis by Tipster");
    expect(f.adms.texto).toBe(
      "Find out who really puts money in your pocket and who runs at a loss, " +
        "with win rate, volume and ROI for each one."
    );
    expect(f.estatisticas.titulo).toBe("Complete Statistics");
    expect(f.estatisticas.texto).toBe(
      "Profit by sport, bookmaker, average odds and real ROI — month by month, " +
        "including the negative months."
    );
  });

  it("o cartão da banca fala em unidade e não cita moeda", () => {
    expect(T.funcionalidades.banca.titulo).toBe("Bankroll Management");
    expect(T.funcionalidades.banca.texto).toBe(
      "Control in units, the way tips go out on the channel, with safety " +
        "locks and maximum limits. Prefer money? Say what 1u is worth and see " +
        "the whole history in your own bankroll."
    );

    // O cartão era o único da home com valor em reais dentro. Com o público
    // fora do Brasil, citar moeda aqui fala com menos gente do que explicar a
    // unidade — e o valor de 1u continua a um clique, no Painel.
    expect(T.funcionalidades.banca.texto).not.toContain("R$");
  });

  it("os três passos saem na ordem e inteiros", () => {
    expect(T.passos.selo).toBe("How It Works");
    expect(T.passos.titulo).toBe("Three steps. No fuss.");
    expect([
      T.passos.entrada.titulo,
      T.passos.registro.titulo,
      T.passos.conferencia.titulo,
    ]).toEqual(["The tip arrives", "It goes into the spreadsheet", "You check"]);
    expect(T.passos.entrada.texto).toBe(
      "The tipster sends the bet on the Telegram channel, with the bookmaker, the " +
        "market and the odd."
    );
    expect(T.passos.registro.texto).toBe(
      "Every tip is recorded right away — green, red or void. Nothing is left out."
    );
    expect(T.passos.conferencia.texto).toBe(
      "The numbers on this site come from that spreadsheet, which stays open to " +
        "check at any time."
    );
    expect(T.passos.link).toBe("More frequently asked questions");
  });

  it("nenhuma entrada de texto começa ou termina com espaço", () => {
    // A emenda de duas linhas é onde o espaço some ou dobra, e nenhuma destas
    // frases deveria carregar espaço nas pontas — as que precisam de espaço no
    // meio o têm dentro da própria string.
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
    varrer(T, "home");
    expect(sobrando).toEqual([]);
  });
  it("o contador do carrossel junta os dois números com a barra", () => {
    // Medido na home: os cinco cards escrevem de "01 / 05" a "05 / 05".
    expect(T.carrossel.contador({ atual: "01", total: "05" })).toBe("01 / 05");
    expect(T.carrossel.contador({ atual: "05", total: "05" })).toBe("05 / 05");
    // O zero à esquerda vem de fora: a casa decimal é desenho, e quem a
    // escolheu foi o componente.
    expect(T.carrossel.contador({ atual: "1", total: "5" })).toBe("1 / 5");
  });
});
