import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  precisaDeContornoNoClaro,
  razaoDeContraste,
  SUPERFICIE_CLARA,
  TETO_DO_CONTORNO,
} from "./contraste";

/**
 * A conta de contraste que o site usa para decidir desenho (#568).
 *
 * Não é a única cópia da fórmula no repositório — o módulo nomeia as outras e
 * diz por que cada uma fica, e a trava no fim deste ficheiro mantém essa lista
 * honesta. O preço de haver cópias é divergirem, então aqui os valores de
 * referência são os **canônicos da WCAG**, não números que
 * saíram desta implementação: `#767676` sobre branco é o cinza mais claro que
 * passa de 4,5:1, e `#595959` o que passa de 7:1. Uma cópia que erre o
 * expoente ou o ponto de corte falha nestes dois antes de falhar na tela.
 */
describe("a razão de contraste", () => {
  it("dá os extremos da escala", () => {
    expect(razaoDeContraste("#FFFFFF", "#000000")).toBeCloseTo(21, 6);
    expect(razaoDeContraste("#FFFFFF", "#FFFFFF")).toBeCloseTo(1, 6);
    expect(razaoDeContraste("#4A4A4A", "#4A4A4A")).toBeCloseTo(1, 6);
  });

  it("bate com os cinzas de referência da WCAG sobre branco", () => {
    // Os dois limiares que a própria norma usa de exemplo.
    expect(razaoDeContraste("#767676", "#FFFFFF")).toBeCloseTo(4.5422, 3);
    expect(razaoDeContraste("#595959", "#FFFFFF")).toBeCloseTo(7.0047, 3);
  });

  it("não depende da ordem dos argumentos", () => {
    expect(razaoDeContraste("#16131F", "#FFFFFF")).toBeCloseTo(
      razaoDeContraste("#FFFFFF", "#16131F"),
      12
    );
  });

  it("aceita hexadecimal em maiúscula e em minúscula", () => {
    expect(razaoDeContraste("#ffc300", "#ffffff")).toBeCloseTo(
      razaoDeContraste("#FFC300", "#FFFFFF"),
      12
    );
  });

  /**
   * O que ela recusa, e por que recusar é melhor que chutar.
   *
   * Devolver zero para cor ilegível daria contraste alto, o contorno sumiria e
   * ninguém saberia. É a lição do `checar-cores.mjs`: portão que não distingue
   * "está claro" de "não sei ler isto" dá a senha.
   */
  it.each(["#FFF", "#ffffffff", "white", "rgb(255, 255, 255)", "#GGGGGG", "", "FFFFFF"])(
    "recusa %o em vez de inventar um valor",
    (entrada) => {
      expect(() => razaoDeContraste(entrada, "#FFFFFF")).toThrow(
        /não é hexadecimal de seis dígitos/
      );
      // Também no segundo argumento: um só lado conferido deixaria metade do
      // portão aberto.
      expect(() => razaoDeContraste("#FFFFFF", entrada)).toThrow(
        /não é hexadecimal de seis dígitos/
      );
    }
  );
});

describe("o teto do contorno da pílula clara", () => {
  it("decide pelos dois lados da fronteira", () => {
    // Futamina, a mais escura das nove, e Vai de Bet, a mais clara de fora.
    expect(precisaDeContornoNoClaro("#FFEBE0")).toBe(true);
    expect(precisaDeContornoNoClaro("#FFC300")).toBe(false);
    // Branco puro sobre cartão branco: identidade, não aproximação.
    expect(precisaDeContornoNoClaro("#FFFFFF")).toBe(true);
    // E o outro extremo, que nunca precisou.
    expect(precisaDeContornoNoClaro("#000000")).toBe(false);
  });

  it("o teto é o que decide, e não um número escrito duas vezes", () => {
    // Cinza cujo contraste contra o branco cai logo abaixo e logo acima do
    // teto, derivado DO teto em vez de datilografado: se `TETO_DO_CONTORNO`
    // mudar, estas duas acompanham, e o que esta asserção mede continua a ser
    // "a função usa o teto" e não "o teto vale 1,3".
    const logoAbaixo = TETO_DO_CONTORNO - 0.05;
    const logoAcima = TETO_DO_CONTORNO + 0.05;
    const cinza = (alvo: number) => {
      for (let v = 255; v >= 0; v--) {
        const hex = `#${v.toString(16).padStart(2, "0").repeat(3).toUpperCase()}`;
        if (razaoDeContraste(hex, SUPERFICIE_CLARA) >= alvo) return hex;
      }
      throw new Error(`nenhum cinza chega a ${alvo}`);
    };
    expect(precisaDeContornoNoClaro(cinza(logoAbaixo))).toBe(true);
    expect(precisaDeContornoNoClaro(cinza(logoAcima))).toBe(false);
  });
});

/**
 * A superfície de referência é a mesma que o CSS pinta.
 *
 * `SUPERFICIE_CLARA` repete um valor que o `globals.css` já declara, e cópia
 * de cor é o que o `checar:cores` existe para vigiar. Este bloco faz o mesmo
 * serviço para esta cópia, que não entra naquele portão por não estar no
 * espelho da paleta — e não entra de propósito: ver o docblock de
 * `SUPERFICIE_CLARA`.
 *
 * Qual valor é, está medido logo abaixo, contra o `--bg-card` lido do próprio
 * arquivo. Até 23/12/2026 esta frase chamava-lhe "a quarta cópia", e esse
 * ordinal não se deixava conferir, porque não dizia de que população saía.
 * Contra as declarações do `globals.css` podia ser a quarta ou a quinta,
 * conforme a primeira contasse como original ou como cópia; contra o branco
 * escrito à mão em `src`, que é sobretudo o `fg` das casas, não chegava perto.
 * Quantas cópias há não interessa a ninguém — interessa que esta é medida, e
 * medida continua a ser depois da próxima casa branca entrar (#586).
 */
describe("a superfície contra a qual a pílula clara é medida", () => {
  const css = readFileSync("src/app/globals.css", "utf8");
  const claro = css.slice(
    css.indexOf(":root {"),
    css.indexOf(':root[data-tema="escuro"]')
  );

  const token = (nome: string) => {
    const achado = new RegExp(`--${nome}:\\s*(#[0-9A-Fa-f]{6})\\s*;`).exec(claro);
    if (!achado) {
      throw new Error(
        `--${nome} não está no bloco claro do globals.css como hexadecimal`
      );
    }
    return achado[1].toUpperCase();
  };

  it("a varredura achou o bloco claro, e não o arquivo inteiro", () => {
    // Controle positivo: `indexOf` que devolvesse -1 daria uma fatia vazia ou
    // o arquivo todo, e os tokens abaixo casariam com o bloco errado.
    expect(claro.length).toBeGreaterThan(400);
    expect(claro).not.toContain('data-tema="escuro"');
    expect(claro).toContain("--bg-card");
  });

  it("é exatamente o --bg-card do tema claro", () => {
    expect(SUPERFICIE_CLARA.toUpperCase()).toBe(token("bg-card"));
  });

  /**
   * Medido na tela ao vivo em 22/12/2026: toda pílula clara se apoia em
   * `--bg-card` ou em `--bg-soft`. Medir contra uma só delas é uma simplificação,
   * e esta asserção é o que a sustenta — as duas estão tão perto que a escolha
   * entre elas não tem como mover casa nenhuma de lado.
   */
  it("a outra superfície que a pílula toca está perto demais para mudar a conta", () => {
    const espalhamento = razaoDeContraste(token("bg-card"), token("bg-soft"));
    expect(espalhamento).toBeGreaterThan(1); // as duas são cores diferentes
    expect(espalhamento).toBeLessThan(1.05);
  });
});

/**
 * A enumeração das cópias, medida em vez de contada à mão (#582).
 *
 * O docblock do módulo nomeia as outras cópias da fórmula e dá a cada uma o
 * motivo de não reaproveitar esta. Essa lista era escrita à mão, e lista
 * escrita à mão apodrece: até 23/12/2026 dizia "quarta cópia" e enumerava três
 * outras quando havia quatro. A que faltava é a mais interessante das cinco —
 * a única que **importa** `razaoDeContraste` daqui e mesmo assim mantém a sua.
 *
 * Por isso o docblock deixou de contar. Esta trava varre `src`, `e2e` e
 * `scripts` à procura do ponto de corte da WCAG e confere as duas direcções
 * contra o que o docblock do módulo cita: cópia que ele não cita reprova, e
 * caminho que ele cita sem ter a fórmula reprova também. Fora da comparação
 * fica só o próprio módulo, que é medido e nunca precisa de se citar.
 *
 * O que ela não mede é se o motivo escrito presta — isso é prosa, e prosa não
 * se mede. Mas a lista a que o motivo está preso deixa de poder estar errada.
 */
describe("as cópias da fórmula, contra o que o docblock cita (#582)", () => {
  // Montado por pedaços de propósito. Escrito inteiro, este ficheiro passava a
  // ser ele próprio uma cópia aos olhos da varredura, e a trava exigia uma
  // linha no docblock para si mesma.
  const MARCADOR = ["0", "03928"].join(".");
  const MODULO = "src/lib/contraste.ts";

  /** Os ficheiros que têm a fórmula, medidos agora. */
  function copias(): string[] {
    const achados: string[] = [];
    for (const pasta of ["src", "e2e", "scripts"]) {
      for (const nome of readdirSync(pasta, { recursive: true })) {
        const caminho = `${pasta}/${String(nome).replaceAll("\\", "/")}`;
        if (!/\.(?:ts|tsx|mjs)$/.test(caminho)) continue;
        if (readFileSync(caminho, "utf8").includes(MARCADOR)) achados.push(caminho);
      }
    }
    return achados.sort();
  }

  /** O docblock do módulo, que é onde as cópias se declaram. */
  function docblockDoModulo(): string {
    const fonte = readFileSync(MODULO, "utf8");
    return fonte.slice(0, fonte.indexOf("*/"));
  }

  /**
   * Os caminhos de fonte que um texto cita, com que decoração for.
   *
   * Não lê marcador de lista, de propósito. A primeira versão disto exigia a
   * forma `` * - `caminho` ``, e esta casa escreve o mesmo marcador de pelo
   * menos três maneiras que o Biome aceita e não normaliza: com o caminho em
   * negrito (17 ficheiros, entre eles `src/lib/padroes.test.ts`, que é o
   * docblock de outra trava de lista), com recuo de três espaços
   * (`src/lib/cores.ts`) e a desta aqui. Presa à pontuação, a trava reprovava
   * "cópia que o docblock não cita" com a linha lá escrita, e quem recebesse
   * esse vermelho ia procurar uma cópia por nomear que não existe. Uma trava
   * que mente sobre o que achou é pior do que nenhuma, então aqui só conta o
   * caminho estar escrito.
   */
  function citadosEm(texto: string): string[] {
    const achados = texto.matchAll(
      /\b((?:src|e2e|scripts)\/[\w./-]*\.(?:ts|tsx|mjs))\b/g
    );
    return [...new Set([...achados].map((achado) => achado[1]))].sort();
  }

  it("vê o caminho em qualquer das formas de marcador que a casa escreve", () => {
    // Medidas no repositório, não inventadas: a segunda forma está em 17
    // ficheiros e a terceira no `cores.ts`. Enquanto isto não existia, as duas
    // eram cegas, e a queixa saía a apontar uma cópia por nomear que lá estava.
    const formas = [
      " * - `src/lib/alvo.ts` o motivo dela;",
      " * - **`src/lib/alvo.ts`** o motivo dela;",
      " *   - `src/lib/alvo.ts` o motivo dela;",
      " * - o `src/lib/alvo.ts` tem o seu motivo;",
      " * O `src/lib/alvo.ts` fica, e nem é marcador de lista.",
    ];

    for (const forma of formas) {
      expect(citadosEm(forma), forma).toEqual(["src/lib/alvo.ts"]);
    }
  });

  it("não inventa caminho onde não há", () => {
    const semCaminho = " * fala de `contraste.test.ts`, de `src/` e do `casa.bg`.";

    expect(citadosEm(semCaminho)).toEqual([]);
  });

  it("a varredura mede alguma coisa, antes de comparar", () => {
    // Controle positivo. Varredura que não achasse nada bateria com um docblock
    // vazio — duas listas vazias são iguais —, e a trava passava sobre o nada.
    expect(copias(), "a varredura não achou nem o próprio módulo").toContain(MODULO);
    expect(copias().length, "a varredura perdeu cópias pelo caminho").toBeGreaterThan(2);
    expect(
      citadosEm(docblockDoModulo()).length,
      "o docblock do módulo deixou de citar cópias"
    ).toBeGreaterThan(2);
  });

  // As duas direcções ficam em contas separadas de propósito: são dois defeitos
  // diferentes, com conserto diferente, e numa só afirmação davam a mesma
  // mensagem. Isto não impede ninguém de enfraquecer a conta — nenhum teste
  // nota isso de si mesmo —, mas põe cada direcção num nome que se vê no diff.
  it("toda cópia que existe está citada no docblock", () => {
    const citados = citadosEm(docblockDoModulo());
    const semCitacao = copias()
      .filter((caminho) => caminho !== MODULO)
      .filter((caminho) => !citados.includes(caminho));

    expect(semCitacao, "cópia da fórmula que o docblock do módulo não cita").toEqual([]);
  });

  it("todo caminho citado no docblock ainda é uma cópia", () => {
    const medidas = copias();
    const orfaos = citadosEm(docblockDoModulo()).filter(
      (caminho) => !medidas.includes(caminho)
    );

    expect(orfaos, "o docblock do módulo cita ficheiro que já não tem a fórmula").toEqual(
      []
    );
  });
});
