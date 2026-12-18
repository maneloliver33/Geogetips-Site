import { readFileSync } from "node:fs";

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
  it("nenhuma prosa volta a afirmar o tamanho da lista do ICU (#528)", () => {
    // O 162 que estava escrito aqui e no docblock de `moeda.ts` não é um
    // número do projeto: é o tamanho de `Intl.supportedValuesOf("currency")`,
    // que vem da versão do ICU do runtime. Muda numa actualização de Node sem
    // ninguém tocar no repositório, e nenhuma prova o acusaria — a desta
    // bateria usa a lista como peneira, de propósito, sem medir o tamanho dela.
    //
    // A cerca da #513 não o apanha porque mede contagem de **linhas de
    // arquivo**, e está declarado no PR dela que o deixa passar.
    //
    // As quebras de comentário são desfeitas antes de medir, como lá: uma
    // frase partida em duas linhas com ` * ` no meio escapou à primeira versão
    // daquela cerca, e passou verde com o defeito ainda no lugar.
    //
    // O que fica permitido é a nota datada — "Era 162 em 18/12/2026" —, onde
    // o número é história e não afirmação. Ela não casa com o padrão por
    // não trazer a unidade colada.
    //
    // O `[\s*\`]{0,4}` entre o número e a unidade não é zelo: a primeira
    // versão desta cerca exigia espaço directo, e **passou verde** quando eu
    // repus o defeito original — onde o número vinha em negrito de markdown,
    // com os asteriscos entre ele e a palavra. A cerca parava nos asteriscos e
    // seguia em frente. Medido, não imaginado.
    //
    // Por isso também não se escreve aqui o texto velho tal e qual: a própria
    // cerca o leria e reprovaria este arquivo. Já aconteceu, nesta linha.
    const arquivos = ["src/lib/moeda.ts", "src/lib/moeda.test.ts"];

    const culpados = arquivos
      .map((f) => [f, readFileSync(f, "utf8").replace(/\n\s*\*/g, " ")] as const)
      .filter(([, prosa]) =>
        /\b\d+[\s*`]{0,4}(?:códigos|opções|moedas|linhas)\b/.test(prosa)
      )
      .map(([f]) => f);

    expect(
      culpados,
      "prosa que afirma um tamanho que o ICU decide, e cerca nenhuma mede:\n" +
        `- ${culpados.join("\n- ")}`
    ).toEqual([]);
  });

  it("é o que diz ser: trinta e sete códigos ISO, sem repetição", () => {
    expect(MOEDAS.length).toBe(37);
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
    // arquivo. `supportedValuesOf` é a lista do CLDR — que não tem `XYZ` — e
    // serve de peneira aqui, no teste, onde um dígito trocado tem de ficar
    // vermelho. Fora daqui o site não a usa: ver o docblock de `moeda.ts`.
    const iso = Intl.supportedValuesOf("currency");
    expect(iso).not.toContain("XYZ");
    for (const moeda of MOEDAS) {
      expect(iso).toContain(moeda);
    }
  });

  it("o Intl formata todas as trinta e sete, e com símbolo", () => {
    for (const moeda of MOEDAS) {
      const escrito = formatarReais(1234.5, IDIOMA_PADRAO, moeda);
      expect(escrito).toMatch(/\d/);
      // O símbolo pode ser o próprio código (SEK, ZAR, CHF) ou um sinal (€,
      // ₪). O que não pode é não haver nada antes do número.
      expect(escrito.replace(/[\d.,\s]/g, "")).not.toBe("");
    }
  });

  it("todas as trinta e sete têm nome por extenso, e nenhuma repete o código", () => {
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

  it("a lista tem duas classes de casa decimal: zero e duas", () => {
    // Afirmação forte de propósito, e é `toEqual` e não `has`: o que decide
    // quais moedas o seletor pode oferecer **não** é o `Intl` nem esta lista.
    // O docblock de `moeda.ts` tem a tabela e os motivos; o resumo é:
    //
    // - zero casa (iene, won, dong...) entrou na #268, depois de os dois
    //   defeitos que a seguravam fecharem — o CSV na #242, que passou a moeda
    //   a `apostasParaCsv`, e a surebet na #241, que passou as casas a
    //   `calcularSurebet`. Esta asserção era `[2]` até lá;
    // - três casas (os seis dinares) continua de fora, e espera a cor: os 57
    //   sítios de JSX usam o padrão de duas casas, e a #239 mediu que a
    //   propriedade cai na terceira.
    //
    // Quem acrescentar um dinar chega aqui, em vermelho, e não na tela de
    // alguém.
    const classes = [...new Set(MOEDAS.map((m) => casasDaMoeda(m)))].sort();
    expect(classes).toEqual([0, 2]);
  });

  /**
   * As sete sem subunidade (#268).
   *
   * Datilografadas, e não filtradas da própria lista com `casasDaMoeda`: um
   * teste que peneira com a mesma função que está sob teste passa até quando
   * ela erra. Aqui a lista das sete é uma afirmação independente — se o CLDR
   * mudar o número de casas de uma delas, ou se alguém tirá-la da lista, isto
   * fica vermelho.
   */
  describe("as sete sem subunidade", () => {
    const SEM_SUBUNIDADE = ["JPY", "KRW", "VND", "CLP", "COP", "HUF", "IDR"] as const;

    it("estão na lista, e o Intl diz que nenhuma tem casa decimal", () => {
      for (const moeda of SEM_SUBUNIDADE) {
        expect(ehMoeda(moeda)).toBe(true);
        expect(casasDaMoeda(moeda)).toBe(0);
      }
      // E são sete, não seis nem oito: a tabela do docblock de `moeda.ts` diz
      // sete, e as duas têm de concordar.
      expect(MOEDAS.filter((m) => casasDaMoeda(m) === 0)).toHaveLength(
        SEM_SUBUNIDADE.length
      );
    });

    it("nenhuma imprime casa decimal, nem em valor que a tem", () => {
      // O que o visitante vê. `1234.56` é o caso que importa: um valor que
      // veio da planilha em real e passou pela conversão. Em iene a tela
      // escreve "¥1,235" — e o que não pode aparecer é separador decimal.
      for (const moeda of SEM_SUBUNIDADE) {
        const escrito = formatarReais(1234.56, IDIOMA_PADRAO, moeda);
        expect(escrito).toMatch(/\d/);
        // O ponto é o separador decimal do locale dos números (en-US); a
        // vírgula é o milhar, e essa pode aparecer.
        expect(escrito).not.toContain(".");
      }
    });

    it("o iene escreve o que a #241 e a #242 prometeram", () => {
      // Os dois números do docblock de `moeda.ts`, agora alcançáveis pelo
      // seletor: é o que distingue "a porta está destrancada" de "alguém
      // passou por ela".
      expect(formatarReais(333, IDIOMA_PADRAO, "JPY")).toBe("¥333");
      expect(formatarReais(1000, IDIOMA_PADRAO, "JPY")).toBe("¥1,000");
    });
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

  it("aceita, e devolve, cada uma das trinta e sete", () => {
    for (const moeda of MOEDAS) {
      expect(ehMoeda(moeda)).toBe(true);
      expect(moedaGuardada(moeda)).toBe(moeda);
    }
  });

  it("o `XYZ` que o Intl aceitaria passa a ser a moeda do grupo", () => {
    // A trava das duas pontas: a guarda só vale se o que ela recusa não
    // chegar ao formatador. Sem ela, isto escreveria "XYZ 1,234.50".
    const escolhida = moedaGuardada("XYZ");
    expect(formatarReais(1234.5, IDIOMA_PADRAO, escolhida)).toBe(
      formatarReais(1234.5, IDIOMA_PADRAO, MOEDA_PADRAO)
    );
  });

  it("uma moeda válida de fora da lista também volta ao padrão", () => {
    // `KWD` é ISO, o `Intl` a formata, e ela **não** está na lista — é o caso
    // da chave guardada por uma versão futura do site, ou pela de ontem se a
    // lista encurtar. Não é erro de ninguém, e volta ao padrão em silêncio.
    //
    // Era `JPY` até a #268, que a pôs na lista. O dinar kuwaitiano é o
    // substituto certo porque a exclusão dele é **escrita**: três casas, e o
    // docblock de `moeda.ts` diz o que falta para entrar. No dia em que os
    // dinares entrarem, este teste e o das classes de casa decimal ficam
    // vermelhos juntos — que é o que se quer.
    expect(moedaGuardada("KWD")).toBe(MOEDA_PADRAO);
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
