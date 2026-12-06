import { describe, expect, it } from "vitest";
import { IDIOMA_PADRAO } from "./caminhos";
import { MOEDA_PADRAO, casasDaMoeda, formatarReais } from "./format";
import { MOEDAS, type Moeda, ehMoeda, moedaGuardada, nomeDaMoeda } from "./moeda";

/**
 * A lista de moedas, e a porta que ela guarda (#228).
 *
 * Tudo aqui existe por uma razão só: a partir do seletor, o código da moeda
 * vem do navegador. Enquanto era `const` no código, nada disto podia dar
 * errado; agora pode, e de duas formas opostas — o `Intl` aceita qualquer
 * trigrama e escreve lixo, ou recusa o que não é trigrama e derruba a página.
 */
describe("a lista de moedas", () => {
  it("é o que diz ser: trinta códigos ISO, sem repetição", () => {
    expect(MOEDAS.length).toBe(30);
    expect(new Set(MOEDAS).size).toBe(MOEDAS.length);
    for (const moeda of MOEDAS) {
      expect(moeda).toMatch(/^[A-Z]{3}$/);
    }
  });

  it("a moeda do grupo está na lista", () => {
    // A trava de verdade disto é de compilação, dentro de `moedaGuardada`:
    // sem conversão forçada, o `return` do caso padrão só compila enquanto
    // `MOEDA_PADRAO` for uma das `MOEDAS`. Esta asserção é a leitura em voz
    // alta da mesma coisa, para quem lê o teste antes do código.
    expect(ehMoeda(MOEDA_PADRAO)).toBe(true);
  });

  it("todas são códigos que o ISO tem de verdade", () => {
    // A peneira que o `Intl.NumberFormat` NÃO faz: ele aceita qualquer
    // trigrama e escreve `XYZ 1,234.50` sem reclamar, então um código
    // datilografado errado na lista passaria por todos os outros testes deste
    // arquivo. `supportedValuesOf` é a lista do CLDR — 162 códigos, sem `XYZ`
    // — e serve de peneira aqui, no teste, onde um dígito trocado tem de ficar
    // vermelho. Fora daqui o site não a usa: ver o docblock de `moeda.ts`.
    const iso = Intl.supportedValuesOf("currency");
    expect(iso).not.toContain("XYZ");
    for (const moeda of MOEDAS) {
      expect(iso).toContain(moeda);
    }
  });

  it("o Intl formata todas as trinta, e com símbolo", () => {
    for (const moeda of MOEDAS) {
      const escrito = formatarReais(1234.5, moeda);
      expect(escrito).toMatch(/\d/);
      // O símbolo pode ser o próprio código (SEK, ZAR, CHF) ou um sinal (€,
      // ₪). O que não pode é não haver nada antes do número.
      expect(escrito.replace(/[\d.,\s]/g, "")).not.toBe("");
    }
  });

  it("todas as trinta têm nome por extenso, e nenhuma repete o código", () => {
    // Se o CLDR não conhecesse um código, `Intl.DisplayNames` devolveria o
    // próprio código sem lançar, e a opção do seletor apareceria como
    // "ZZZ — ZZZ". É o modo silencioso de um código errado entrar na lista.
    for (const moeda of MOEDAS) {
      const nome = nomeDaMoeda(moeda);
      expect(nome).not.toBe(moeda);
      expect(nome.length).toBeGreaterThan(2);
    }
    expect(nomeDaMoeda("BRL")).toBe("Brazilian Real");
  });

  it("o nome segue o idioma da página, e não o locale dos números", () => {
    // Hoje os dois dizem inglês, então esta asserção não distingue nada por
    // valor — o que ela trava é a assinatura: o nome é palavra, e palavra tem
    // de entrar por `Idioma`. Com um segundo idioma na lista, é aqui que a
    // tradução aparece.
    expect(nomeDaMoeda("EUR", IDIOMA_PADRAO)).toBe(nomeDaMoeda("EUR"));
    expect(nomeDaMoeda("EUR")).toBe("Euro");
  });

  it("a lista tem uma classe de casa decimal só, e é a de duas", () => {
    // Afirmação forte de propósito, e é `toEqual` e não `has`: o que decide
    // quais moedas o seletor pode oferecer **não** é o `Intl` nem esta lista.
    // O docblock de `moeda.ts` tem a tabela e os motivos; o resumo é:
    //
    // - zero casa (iene, won, dong...) não espera defeito nenhum: os dois que
    //   a seguravam fecharam — o CSV na #242, que passou a moeda a
    //   `apostasParaCsv`, e a surebet na #241, que passou as casas a
    //   `calcularSurebet`. Espera a #268, que é acrescentar as sete, e é por
    //   ela que esta asserção vira `[0, 2]`;
    // - três casas (os seis dinares) espera a cor: os 57 sítios de JSX usam o
    //   padrão de duas casas, e a #239 mediu que a propriedade cai na terceira.
    //
    // Quem acrescentar uma moeda de outra classe chega aqui, em vermelho, e
    // não na tela de alguém.
    const classes = [...new Set(MOEDAS.map((m) => casasDaMoeda(m)))].sort();
    expect(classes).toEqual([2]);
  });
});

describe("a guarda do que vem do navegador", () => {
  /**
   * O que foi medido, e por isso está aqui.
   *
   * `XYZ` é o caso perigoso: o `Intl` **não** lança, e formata
   * `XYZ 1,234.50`. Os outros lançam `RangeError`, que numa renderização de
   * React leva a página inteira.
   */
  const LIXO = ["XYZ", "US", "USDD", "", "123", "usd", "BRL ", " BRL", "R$"];

  it.each(LIXO)("recusa %o", (bruto) => {
    expect(ehMoeda(bruto)).toBe(false);
    expect(moedaGuardada(bruto)).toBe(MOEDA_PADRAO);
  });

  it("recusa o que não é texto", () => {
    expect(ehMoeda(null)).toBe(false);
    expect(ehMoeda(undefined)).toBe(false);
    expect(ehMoeda(978)).toBe(false);
    expect(ehMoeda(["EUR"])).toBe(false);
    expect(ehMoeda({ moeda: "EUR" })).toBe(false);
    // `getItem` devolve `null` quando a chave não existe, que é o caso normal
    // da primeira visita — e não um erro.
    expect(moedaGuardada(null)).toBe(MOEDA_PADRAO);
  });

  it("aceita, e devolve, cada uma das trinta", () => {
    for (const moeda of MOEDAS) {
      expect(ehMoeda(moeda)).toBe(true);
      expect(moedaGuardada(moeda)).toBe(moeda);
    }
  });

  it("o `XYZ` que o Intl aceitaria passa a ser a moeda do grupo", () => {
    // A trava das duas pontas: a guarda só vale se o que ela recusa não
    // chegar ao formatador. Sem ela, isto escreveria "XYZ 1,234.50".
    const escolhida = moedaGuardada("XYZ");
    expect(formatarReais(1234.5, escolhida)).toBe(formatarReais(1234.5, MOEDA_PADRAO));
  });

  it("uma moeda válida de fora da lista também volta ao padrão", () => {
    // `JPY` é ISO, o `Intl` a formata, e ela **não** está na lista — é o caso
    // da chave guardada por uma versão futura do site, ou pela de ontem se a
    // lista encurtar. Não é erro de ninguém, e volta ao padrão em silêncio.
    expect(moedaGuardada("JPY")).toBe(MOEDA_PADRAO);
  });
});

/**
 * A mesma guarda de exaustividade de `format.test.ts`, pela mesma razão:
 * export novo sem classificação deixa isto vermelho antes de qualquer
 * asserção, e quem acrescenta algo tem de dizer de que lado da porta ele está.
 */
describe("a convenção deste módulo", () => {
  const CLASSIFICACAO = {
    // A lista e o seu tipo.
    MOEDAS: "oferta",
    // Guardam a porta.
    ehMoeda: "guarda",
    moedaGuardada: "guarda",
    // Deriva do Intl, nunca de tabela à mão.
    nomeDaMoeda: "deriva",
  } as const;

  it("todo export do módulo está classificado acima", async () => {
    const exportados = Object.keys(await import("./moeda")).sort();
    expect(exportados).toEqual(Object.keys(CLASSIFICACAO).sort());
  });

  it("o tipo `Moeda` é a união dos códigos, e não `string`", () => {
    // Esta trava é do `tsc`, não do vitest: se `MOEDAS` perder o `as const` o
    // tipo vira `string`, o `@ts-expect-error` abaixo deixa de ter erro para
    // esperar, e a compilação fica vermelha. É o que impede a guarda de
    // `ehMoeda` de passar a aceitar qualquer texto sem ninguém notar.
    const daLista: Moeda = "EUR";
    // @ts-expect-error — código fora da lista não compila.
    const deFora: Moeda = "XYZ";
    expect(daLista).toBe("EUR");
    expect(ehMoeda(deFora)).toBe(false);
  });
});
