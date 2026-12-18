import { IDIOMA_PADRAO } from "@/lib/caminhos";
import { describe, expect, it } from "vitest";
import { passosDaSurebet } from "@/lib/calculadora";
import { pisoDaUnidade, prefixoDeMoeda } from "@/lib/format";
import { CALCULADORA_PT, textoDaCalculadora } from "./calculadora";
import type { Trecho } from "./forma";

/**
 * A trava da calculadora (#127).
 *
 * As frases esperadas aqui foram lidas da calculadora rodando, antes da
 * extração. Não são o que eu acho que a frase diz — são o que ela dizia.
 *
 * É a tela com mais frase montada do site, e três delas mudam de forma no meio:
 * a da surebet sem lucro ganha e perde dois pedaços com o arredondamento, a do
 * lucro garantido ganha e perde dois com o máximo e o total apostado, e a do
 * resumo do celular ganha as unidades só quando há banca.
 *
 * A #218 virou as frases para inglês. O que está preso aqui continua sendo a
 * frase inteira, caractere a caractere, agora no vocabulário do
 * `GLOSSARIO.md`; as formas e os destaques não mudaram, só o idioma.
 */

/**
 * Toda frase pronta do dicionário, sem as chaves e sem o corpo das funções.
 *
 * Serve às varreduras de vocabulário: o que a tela escreve são os textos, e
 * nome de chave é identificador que não vai a lugar nenhum.
 */
function frases(no: unknown): string[] {
  if (typeof no === "string") return [no];
  if (Array.isArray(no)) return no.flatMap(frases);
  if (no && typeof no === "object") return Object.values(no).flatMap(frases);
  return [];
}

const T = textoDaCalculadora(IDIOMA_PADRAO);

/** O `Trecho[]` do jeito que a tela o lê em voz alta: só o texto, em ordem. */
const corrido = (partes: readonly Trecho[]) =>
  partes.map((p) => (typeof p === "string" ? p : p.forte)).join("");

const destaques = (partes: readonly Trecho[]) =>
  partes.filter((p): p is Exclude<Trecho, string> => typeof p !== "string");

describe("texto da calculadora", () => {
  it("o veredito diz o retorno e o piso da odd, com os dois destacados", () => {
    const partes = T.veredito.frase({
      aposta: "R$100.00",
      retorno: "R$105.00",
      oddJusta: "2.000",
    });
    expect(corrido(partes)).toBe(
      "Expected value. For every R$100.00 staked at this odd, the average return is " +
        "R$105.00. There's value in any odd above 2.000."
    );
    expect(destaques(partes)).toEqual([{ forte: "R$105.00" }, { forte: "2.000" }]);
  });

  it("a linha da stake junta a porcentagem, os reais e a unidade", () => {
    expect(
      corrido(
        T.stake.linha({
          daBanca: "1.14%",
          emReais: "R$ 113.64",
          unidade: "R$ 100.00",
        })
      )
    ).toBe("1.14% of bankroll · R$ 113.64 at 1u = R$ 100.00");

    expect(T.stake.kelly("1/4")).toBe("1/4 Kelly");
    expect(T.stake.kelly("full")).toBe("full Kelly");
  });

  it("as quatro frações do Kelly trazem duas formas, e só 'Full' difere", () => {
    // Vieram de `lib/calculadora.ts`, onde eram o campo `rotulo` de cada
    // fração (#151). Os quatro rótulos e as quatro frases "… Kelly" estão no
    // retrato da tela, nos dois estados de cada botão.
    expect(T.stake.fracoes[0.125]).toEqual({ sozinho: "1/8", naFrase: "1/8" });
    expect(T.stake.fracoes[0.25]).toEqual({ sozinho: "1/4", naFrase: "1/4" });
    expect(T.stake.fracoes[0.5]).toEqual({ sozinho: "1/2", naFrase: "1/2" });
    expect(T.stake.fracoes[1]).toEqual({ sozinho: "Full", naFrase: "full" });

    // A frase sai da forma `naFrase`, que é a única em que a maiúscula cai.
    expect(T.stake.kelly(T.stake.fracoes[1].naFrase)).toBe("full Kelly");
    expect(T.stake.kelly(T.stake.fracoes[0.25].naFrase)).toBe("1/4 Kelly");

    // O `satisfies` pega fração sem rótulo; isto pega rótulo que sobrou de uma
    // fração apagada. Ordenado porque `Object.keys` de chave numérica não sai
    // na ordem escrita: "1" é chave de índice de array e vem primeiro.
    expect(Object.keys(T.stake.fracoes).sort()).toEqual(["0.125", "0.25", "0.5", "1"]);
  });

  it("os arredondamentos são o nome do passo, não a quantia", () => {
    const emReal = T.surebet.passos(prefixoDeMoeda(IDIOMA_PADRAO, "BRL"));
    expect(emReal(0.01)).toBe("Cent");
    expect(emReal(1)).toBe("R$1");
    expect(emReal(5)).toBe("R$5");
    // E não a quantia que `formatarReais(1)` devolveria: estes três são o nome
    // de um arredondamento, não três quantias de dinheiro.
    //
    // A guarda proíbe os **dois** separadores, porque qual deles aparece é da
    // camada de formatação — "R$1.00" desde a #224, e vírgula de volta no dia
    // em que a constante virar — e uma guarda contra um só deixaria o defeito
    // passar metade do tempo.
    expect(emReal(1)).not.toMatch(/[.,]/);

    // Era mapa de três chaves, e a guarda era `Object.keys`. Virou função na
    // #241, porque a lista dos passos agora depende da moeda: quem a conhece é
    // `passosDaSurebet`, e o que se guarda aqui é que todo passo que a tela
    // oferece tem nome — os três de sempre em real, e em moeda sem subunidade
    // os dois que sobram quando o piso é 1 e já havia um botão de 1.
    expect(passosDaSurebet(pisoDaUnidade("BRL")).map(emReal)).toEqual([
      "Cent",
      "R$1",
      "R$5",
    ]);

    // O espaço não é datilografado, e é aqui que isso morde: em real o `Intl`
    // cola o símbolo ("R$1"), e em franco suíço o símbolo É o próprio código e
    // vem separado — por **espaço duro** (U+00A0), que é o que o ` `
    // abaixo escreve. Colar à mão escreveria "CHF1" ao lado de cartões com
    // "CHF 1,234.50"; datilografar " " escreveria o espaço errado.
    const emFranco = T.surebet.passos(prefixoDeMoeda(IDIOMA_PADRAO, "CHF"));
    expect(emFranco(1)).toBe("CHF 1");
    expect(emFranco(0.01)).toBe("Cent");

    // Em iene não há centavo, e "Cent" não é nome de passo nenhum: o menor
    // que a tela oferece é o próprio iene, e o rótulo dele é a quantia (#241).
    const emIene = T.surebet.passos(prefixoDeMoeda(IDIOMA_PADRAO, "JPY"));
    expect(passosDaSurebet(pisoDaUnidade("JPY")).map(emIene)).toEqual(["¥1", "¥5"]);
    expect(passosDaSurebet(pisoDaUnidade("JPY")).map(emIene)).not.toContain("Cent");
  });

  it("as duas formas da fração diferem exatamente onde o docblock diz", () => {
    // O docblock de `fracoes` escreve a razão de haver duas formas: a fração sai
    // no botão (`sozinho`) e dentro de "Kelly …" (`naFrase`), e **só a inteira**
    // muda de caixa entre as duas. O rebaixamento era um `.toLowerCase()` no
    // ponto de chamada — "código decidindo ortografia por todos os idiomas de
    // uma vez" —, e virou dado para que cada língua decida.
    //
    // Esta prova existe porque a sonda de `preparo.test.ts` **não apanha** o
    // colapso: se as duas formas da inteira ficarem iguais, o dicionário
    // continua a ter o mesmo número de frases, e todas em português. Conferido
    // na auditoria da #484, com "Cheio" rebaixado para "cheio" — bateria verde.
    for (const [idioma, T_] of [
      ["en", T],
      ["pt", CALCULADORA_PT],
    ] as const) {
      const fracoes = Object.entries(T_.stake.fracoes);
      const diferem = fracoes
        .filter(([, f]) => f.sozinho !== f.naFrase)
        .map(([chave]) => chave);
      expect(
        diferem,
        `em ${idioma}, as formas que diferem deixaram de ser a inteira`
      ).toEqual(["1"]);

      // E a que difere difere **só na caixa da primeira letra**: se alguém
      // escrever duas palavras diferentes ali, o botão e a frase deixam de
      // dizer a mesma coisa, e isso não é rebaixamento, é outra palavra.
      const inteira = T_.stake.fracoes[1];
      expect(
        inteira.sozinho.toLowerCase(),
        `em ${idioma}, o botão e a frase divergiram`
      ).toBe(inteira.naFrase.toLowerCase());
    }
  });

  it("o nome do passo e do menor degrau existem em português", () => {
    // A sonda de `preparo.test.ts` **não alcança** estas duas palavras, e não
    // por descuido dela: o ramo que as escreve depende de o passo ser `0.01`, e
    // os moldes de argumento dela oferecem 0, 1 e 2. Nenhum é um centésimo, e
    // pôr um lá seria a sonda genérica a conhecer a subunidade da moeda.
    //
    // Então são estas asserções que seguram "Centavo" e "o centavo". Sem elas,
    // as duas palavras ficariam na tela sem prova nenhuma a lê-las — que é o
    // mesmo buraco que a #478 tapou nos avisos e a #482 no selo do painel.
    const emReal = CALCULADORA_PT.surebet.passos(prefixoDeMoeda(IDIOMA_PADRAO, "BRL"));
    expect(emReal(0.01)).toBe("Centavo");
    expect(emReal(1)).toBe("R$1");
    expect(emReal(1)).not.toMatch(/[.,]/);

    // O sinal continua a vir do `Intl` nos dois idiomas: em franco o símbolo é o
    // próprio código e vem com espaço duro, e datilografá-lo escreveria o espaço
    // errado — o motivo é da moeda, não da língua. O `\u00a0` está escapado de
    // propósito: espaço duro e espaço comum são indistinguíveis a olho, e esta
    // asserção falhou uma vez a dizer "expected 'CHF 1' to be 'CHF 1'".
    expect(CALCULADORA_PT.surebet.passos(prefixoDeMoeda(IDIOMA_PADRAO, "CHF"))(1)).toBe(
      "CHF\u00a01"
    );

    expect(
      CALCULADORA_PT.surebet.menorDegrau(
        prefixoDeMoeda(IDIOMA_PADRAO, "BRL"),
        pisoDaUnidade("BRL")
      )
    ).toBe("o centavo");

    // E em moeda sem subunidade é a quantia nos dois idiomas, pela razão da
    // #241: em iene o menor degrau é o próprio iene, e "o centavo" mandaria
    // descer a um degrau que a moeda não tem.
    expect(
      CALCULADORA_PT.surebet.menorDegrau(
        prefixoDeMoeda(IDIOMA_PADRAO, "JPY"),
        pisoDaUnidade("JPY")
      )
    ).toBe("¥1");
    expect(passosDaSurebet(pisoDaUnidade("JPY")).map(emReal)).not.toContain("Centavo");

    // A frase que consome o degrau, inteira, para que o encaixe se veja: é onde
    // "até o centavo" tem de ler como português e não como tradução colada.
    expect(
      CALCULADORA_PT.surebet.investir.descricao(
        CALCULADORA_PT.surebet.menorDegrau(
          prefixoDeMoeda(IDIOMA_PADRAO, "BRL"),
          pisoDaUnidade("BRL")
        )
      )
    ).toBe(
      "O total que você quer dividir entre os resultados. Aposta em valor " +
        "redondo chama menos atenção da casa do que uma quebrada até o centavo."
    );
  });

  it("o menor degrau é palavra onde há centavo, e quantia onde não há", () => {
    // As duas frases que diziam "the cent" datilografado passaram a pedir
    // isto (#241). Nas trinta moedas do seletor sai exatamente a palavra de
    // antes, porque todas têm subunidade de 1/100.
    expect(
      T.surebet.menorDegrau(prefixoDeMoeda(IDIOMA_PADRAO, "BRL"), pisoDaUnidade("BRL"))
    ).toBe("the cent");
    expect(
      T.surebet.menorDegrau(prefixoDeMoeda(IDIOMA_PADRAO, "EUR"), pisoDaUnidade("EUR"))
    ).toBe("the cent");

    // E em moeda sem subunidade é o próprio valor, com o sinal: "the cent" ali
    // mandava o visitante descer a um degrau que a moeda não tem.
    expect(
      T.surebet.menorDegrau(prefixoDeMoeda(IDIOMA_PADRAO, "JPY"), pisoDaUnidade("JPY"))
    ).toBe("¥1");
  });

  it("o conselho da aposta redonda aponta o menor degrau da moeda", () => {
    // A frase de antes, caractere a caractere, que é o que a #241 tinha de
    // preservar em real.
    expect(
      T.surebet.investir.descricao(
        T.surebet.menorDegrau(prefixoDeMoeda(IDIOMA_PADRAO, "BRL"), pisoDaUnidade("BRL"))
      )
    ).toBe(
      "The total you want to split across the results. A bet in a round amount " +
        "draws less attention from the bookmaker than one broken down to the cent."
    );

    expect(
      T.surebet.investir.descricao(
        T.surebet.menorDegrau(prefixoDeMoeda(IDIOMA_PADRAO, "JPY"), pisoDaUnidade("JPY"))
      )
    ).toContain("broken down to ¥1.");
  });

  it("o rótulo do investimento leva o código da moeda, e o exemplo o sinal", () => {
    // Código no rótulo, e não símbolo: "$" é quatro moedas da lista ao mesmo
    // tempo (USD, CAD, AUD, MXN), e este rótulo existe para dizer qual é.
    expect(T.surebet.investimento("BRL")).toBe("Total investment (BRL)");
    expect(T.surebet.investimento("USD")).toBe("Total investment (USD)");

    // No exemplo é o contrário: ali o número é dinheiro, e dinheiro leva o
    // sinal que o `Intl` põe antes dele.
    expect(T.surebet.ajuda3(prefixoDeMoeda(IDIOMA_PADRAO, "BRL"))).toBe(
      "Example: R$100 on over/under, 2.08 at one bookmaker and 2.02 at the other."
    );
    expect(T.surebet.ajuda3(prefixoDeMoeda(IDIOMA_PADRAO, "EUR"))).toContain(
      "Example: €100 "
    );
  });

  it("nenhuma frase pronta da calculadora nomeia a moeda", () => {
    // O "in reais" do aviso do campo de dinheiro saiu na #228, e nada entrou
    // no lugar: nome de moeda não flexiona de graça — o `Intl` dá "US Dollar",
    // e "an amount in US Dollar" é inglês torto —, e o campo já diz qual é a
    // moeda pelo símbolo que a tela desenha ao lado.
    expect(T.campo.erro.reais).toBe("Use an amount like 100 or 1,000.");

    // A varredura é das **frases**, e não do dicionário serializado: a palavra
    // também é nome de chave (`erro.reais` é o `TipoDeCampo` de
    // `lib/digitacao.ts`, como `formatarReais` é nome de função), e chave é
    // identificador — não vai à tela e não se traduz. Quem pega o que sai de
    // função é a trava da camada inteira, em `forma.test.ts`.
    // A `investir.descricao` era string e virou função na #241, e `frases` não
    // chama nada — ela sairia da varredura sem ninguém notar. Volta montada, e
    // em real, que é o caso em que a palavra e o sinal poderiam reaparecer.
    const aQueVirouFuncao = T.surebet.investir.descricao(
      T.surebet.menorDegrau(prefixoDeMoeda(IDIOMA_PADRAO, "BRL"), pisoDaUnidade("BRL"))
    );

    for (const frase of [...frases(T), aQueVirouFuncao]) {
      expect(frase).not.toContain("reais");
      expect(frase).not.toContain("R$");
    }
  });

  it("a frase da odd que falta troca só o nome do campo", () => {
    expect(
      corrido(T.faltaAOdd.frase({ campo: T.faltaAOdd.aEncontrada, oddJusta: "2.000" }))
    ).toBe("Missing the odd you found. Any odd above 2.000 has value.");

    expect(
      corrido(T.faltaAOdd.frase({ campo: T.faltaAOdd.aDaMultipla, oddJusta: "4.33" }))
    ).toBe("Missing the odd for the multiple. Any odd above 4.33 has value.");
  });

  it("a surebet sem lucro ganha e perde dois pedaços com o arredondamento", () => {
    expect(
      corrido(
        T.surebet.semLucro({
          soma: "98.82%",
          investimento: "R$ 20.00",
          arredondado: true,
          menorDegrau: "the cent",
        })
      )
    ).toBe(
      "The odds add up to 98.82% of probability, so the surebet exists. But with " +
        "R$ 20.00 and the bets rounded, rounding eats the whole profit. Increase the " +
        "investment or round to the cent."
    );

    // Sem arredondamento os dois pedaços somem, e a frase continua inteira.
    expect(
      corrido(
        T.surebet.semLucro({
          soma: "99.50%",
          investimento: "R$ 10.00",
          arredondado: false,
          menorDegrau: "the cent",
        })
      )
    ).toBe(
      "The odds add up to 99.50% of probability, so the surebet exists. But with " +
        "R$ 10.00, rounding eats the whole profit. Increase the investment."
    );

    // Em moeda sem subunidade a saída que a frase oferece é outra, e é a única
    // que existe ali: descer ao iene (#241). Com "the cent" cravado, a frase
    // mandava arredondar a um degrau que a moeda não tem.
    expect(
      corrido(
        T.surebet.semLucro({
          soma: "98.82%",
          investimento: "¥2,000",
          arredondado: true,
          menorDegrau: T.surebet.menorDegrau(
            prefixoDeMoeda(IDIOMA_PADRAO, "JPY"),
            pisoDaUnidade("JPY")
          ),
        })
      )
    ).toBe(
      "The odds add up to 98.82% of probability, so the surebet exists. But with " +
        "¥2,000 and the bets rounded, rounding eats the whole profit. Increase the " +
        "investment or round to ¥1."
    );
  });

  it("a frase de não haver surebet pinta só a perda", () => {
    const partes = T.surebet.naoHa({ soma: "111.11%", perda: "R$ 10.00" });
    expect(corrido(partes)).toBe(
      "The odds add up to 111.11% of probability. For a surebet to exist, the sum has " +
        "to come in below 100%. Splitting the investment across the results, you'd " +
        "lose R$ 10.00 whatever the result."
    );

    // Dois destaques, e só o segundo é a perda: sem o papel os dois sairiam da
    // mesma cor e a frase deixaria de distinguir a soma do dinheiro perdido.
    expect(destaques(partes)).toEqual([
      { forte: "111.11%" },
      { forte: "R$ 10.00", papel: "perda" },
    ]);
  });

  it("o lucro garantido tem quatro formas, conforme o arredondamento", () => {
    const lucro = (temMaximo: boolean, temInvestido: boolean) =>
      corrido(
        T.surebet.lucro({
          lucro: "R$ 2.47",
          maximo: "R$ 3.10",
          temMaximo,
          investido: "R$ 99.00",
          temInvestido,
        })
      );

    expect(lucro(false, false)).toBe(
      "Guaranteed profit of R$ 2.47, whatever the result."
    );
    expect(lucro(true, false)).toBe(
      "Guaranteed profit of R$ 2.47, whatever the result, and up to R$ 3.10, " +
        "depending on the result."
    );
    expect(lucro(false, true)).toBe(
      "Guaranteed profit of R$ 2.47, whatever the result. With the rounding, the " +
        "total staked is R$ 99.00."
    );
    expect(lucro(true, true)).toBe(
      "Guaranteed profit of R$ 2.47, whatever the result, and up to R$ 3.10, " +
        "depending on the result. With the rounding, the total staked is R$ 99.00."
    );
  });

  it("o resumo do celular só mostra as unidades quando há banca", () => {
    // Esta é a região que o retrato de tela não pega: ela é `lg:hidden`, e o
    // navegador da suíte abre em 1280 px.
    expect(T.resumo.comValor({ valor: "+5.00%", unidades: "1.14u" })).toBe(
      "+5.00% value · 1.14u"
    );
    expect(T.resumo.comValor({ valor: "+5.00%", unidades: "" })).toBe("+5.00% value");
    expect(T.resumo.semValor("-2.50%")).toBe("No value: -2.50%");
    expect(T.surebet.resumo.comLucro({ roi: "+2.47%", lucro: "R$ 2.47" })).toBe(
      "Surebet of +2.47%: R$ 2.47 guaranteed"
    );
  });

  it("os modos são um mapa de valor para rótulo", () => {
    // A chave é o que vai ao endereço como ?modo=…; só o lado direito é texto.
    expect(Object.keys(T.modos)).toEqual(["justa", "hold", "surebet", "multipla"]);
    expect(T.modos.justa).toBe("Fair odds");
    expect(T.modos.multipla).toBe("Multiples");
  });

  it("há um aviso de erro para cada tipo de campo", () => {
    // A chave é o `TipoDeCampo` de lib/digitacao.ts: tipo sem aviso não compila,
    // e aqui fica a prova de que nenhum dos quatro sumiu.
    expect(Object.keys(T.campo.erro)).toEqual([
      "odd",
      "porcentagem",
      "reais",
      "unidades",
    ]);
    expect(T.campo.erro.odd).toBe("Use a number greater than 1, like 1.85.");
  });

  it("os rótulos numerados contam a partir de um", () => {
    expect(T.mercado.contraria).toBe("Opposing odd");
    expect(T.mercado.contrariaNumerada(1)).toBe("Opposing odd 1");
    expect(T.mercado.quantos(8)).toBe("8 results");
    expect(T.surebet.odd(2)).toBe("Odd for result 2");
    expect(T.multipla.selecao(3)).toBe("Selection 3");
    expect(T.multipla.remover(3)).toBe("Remove selection 3");
    expect(T.multipla.resultadosDaSelecao(2)).toBe("Market results for selection 2");
  });

  it("a odd justa da seleção sai com o número destacado, e em minúscula na lista", () => {
    expect(corrido(T.multipla.oddJustaDaSelecao("1.95"))).toBe("Fair odds 1.95");
    expect(destaques(T.multipla.oddJustaDaSelecao("1.95"))).toEqual([{ forte: "1.95" }]);
    expect(T.multipla.oddJustaNaLista("1.95")).toBe("fair odds 1.95");
  });

  it("o bloco de onde apostar é um só, com duas descrições", () => {
    // "Odd justa" e "Hold" compartilham a descrição porque é o mesmo bloco com
    // o mesmo campo; "Múltiplas" tem a sua, porque fala da odd total.
    expect(T.onde.descricao).not.toBe(T.onde.descricaoDaMultipla);
    expect(T.onde.descricao).toContain("for the same result");
    expect(T.onde.descricaoDaMultipla).toContain("for the multiple");

    // "Casa de referência" é o mesmo título com trabalhos diferentes.
    expect(T.referencia.descricaoDaJusta).not.toBe(T.referencia.descricaoDoHold);
  });

  it("as aspas curvas das duas citações continuam curvas", () => {
    // As duas ajudas citam o nome de um modo. Aspas retas aqui mudariam a tela.
    expect(T.hold.ajuda1).toContain("“Fair odds”");
    expect(T.multipla.ajuda1).toContain("“Fair odds”");
  });

  it("a ajuda do modo Odd justa destaca a palavra que é o ponto dela", () => {
    expect(corrido(T.justa.ajuda1())).toBe(
      "Take the odds for every result in a market at a low-margin bookmaker, which " +
        "serves as the reference. The calculator strips out its margin and arrives " +
        "at the true probability of each result."
    );
    expect(destaques(T.justa.ajuda1())).toEqual([{ forte: "every" }]);
  });
});
