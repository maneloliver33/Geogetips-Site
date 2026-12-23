import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  logosDaPasta,
  medirAPasta,
  otimizar,
  PASTA,
  temComandoRelativo,
} from "./otimizador.mjs";

/**
 * As propriedades de que o `--conferir` depende para não mentir (#595).
 *
 * A trava do CI pergunta uma coisa só: este arquivo é igual ao que `otimizar()`
 * produziria? A pergunta só vale alguma coisa se a resposta for estável — se
 * `otimizar()` mexesse de novo no que já reduziu, a trava reprovaria a pasta
 * para sempre e ninguém conseguiria pô-la verde. É isso que se mede aqui.
 *
 * O que NÃO se mede aqui é o estado da pasta. Isso é trabalho do
 * `npm run checar:logos`, e de propósito: duas travas a cobrar a mesma coisa
 * dão duas listas para manter, e a segunda fica velha calada. Aqui ficam as
 * propriedades da função; lá fica o estado do disco.
 *
 * ## A divisão não é arrumação, é cobertura — e está medida
 *
 * As duas foram auditadas contra defeito plantado, uma de cada vez. A trava
 * apanha logo velha na pasta e pasta sem SVG nenhum; estes testes apanham
 * arredondamento em comando relativo, `otimizar()` instável, declaração XML
 * deixada para trás, e `mudaria` a mentir.
 *
 * O último é o que justifica existirem as duas. Com `mudaria: false` fixo, a
 * trava **passa** — ela confia na medida que recebe, e não tem como desconfiar
 * dela. Régua nenhuma se audita a si mesma. Quem desconfia é este arquivo, e é
 * por isso que ele não é cerimónia.
 *
 * Por que a lógica foi separada do executor: importar `otimizar-logos.mjs`
 * executava o programa inteiro, `process.exit` incluído. Lógica sem teste foi
 * o que deixou a trava da bateria passar um dia de CI verde com um buraco
 * dentro (#580), e não se repete por comodidade.
 */
describe("otimizar", () => {
  it("não mexe de novo no que já reduziu", () => {
    const nomes = logosDaPasta();
    expect(nomes, `a pasta ${PASTA} tem de existir`).not.toBeNull();

    // Sem esta cerca o teste passaria com a pasta vazia, medindo nada. Não leva
    // número: quantas logos há muda a cada casa nova, e número em prosa
    // apodrece calado.
    expect(nomes?.length, "pasta vazia não prova idempotência nenhuma").toBeGreaterThan(
      0
    );

    const instaveis = medirAPasta(nomes as string[])
      .filter((m) => otimizar(m.reduzido) !== m.reduzido)
      .map((m) => m.nome);

    expect(instaveis, "otimizar() tem de ser estável na segunda passagem").toEqual([]);
  });

  it("é estável também sobre número em notação exponencial", () => {
    // A pasta real tem um caso só, na rcasino. Um documento construído cobre o
    // que ela não cobre: expoente positivo, negativo e em maiúscula.
    const d =
      '<svg><path d="M 1.23456e3 2.5 L -2.38419e-07 9.87654E2 C 1.5e10 0.00012"/></svg>';
    const uma = otimizar(d);
    expect(otimizar(uma)).toBe(uma);
  });

  it("arredonda comando absoluto e deixa o relativo intacto", () => {
    const absoluto = '<svg><path d="M 10.123456 20.987654 L 30.555555 40.111111"/></svg>';
    const relativo = '<svg><path d="m 10.123456 20.987654 l 30.555555 40.111111"/></svg>';

    // As duas metades importam. Só a primeira, e uma função que arredondasse
    // tudo passaria — foi assim que o "65" sumiu do logo da bet365. Só a
    // segunda, e uma função que não arredondasse nada passaria também.
    expect(otimizar(absoluto)).toContain('d="M 10.1 21 L 30.6 40.1"');
    expect(otimizar(relativo)).toContain(
      'd="m 10.123456 20.987654 l 30.555555 40.111111"'
    );
  });

  it("deixa em paz o número em notação exponencial, e arredonda o vizinho", () => {
    const d = '<svg><path d="M 1.23456e3 2.98765 L -2.38419e-07 1.44444"/></svg>';
    const saida = otimizar(d);

    // Arredondar a mantissa e deixar o expoente de pé move o ponto pelo valor
    // do expoente: `1.23456e3` viraria `1.2e3` — 1234,56 lidos como 1200, logo
    // 34,56 unidades ao lado (#598).
    expect(saida).toContain("1.23456e3");
    expect(saida).toContain("-2.38419e-07");

    // E os números sem expoente ao lado continuam a ser arredondados, senão o
    // conserto teria desligado o otimizador em vez de o corrigir. As asserções
    // são NEGATIVAS de propósito: `toContain("3")` e `toContain("1.4")` passam
    // já na entrada crua — o "3" vem do próprio `1.23456e3` e o "1.4" de
    // `1.44444` —, logo não cercavam nada.
    expect(saida).not.toContain("2.98765");
    expect(saida).not.toContain("1.44444");
    expect(saida).toBe('<svg><path d="M 1.23456e3 3 L -2.38419e-07 1.4"/></svg>');
  });

  it("não deixa o motor retroceder até a mantissa caber antes do expoente", () => {
    // A primeira tentativa de conserto foi `/-?\d+\.\d+(?![eE])/`. O motor
    // retrocede: `1.23456` falha o lookahead, `1.2345` passa porque o próximo
    // carácter é `6`, e a saída fica `1.26e3` — pior do que o defeito original.
    // Esta prova existe para que esse conserto não volte a ser tentado.
    expect(otimizar('<svg><path d="M 1.23456e3 0"/></svg>')).not.toContain("1.26e3");
    expect(otimizar('<svg><path d="M 9.87654E2 0"/></svg>')).not.toContain("9.94E2");
  });

  it("reconhece o expoente em maiúscula", () => {
    const saida = otimizar('<svg><path d="M 9.87654E2 0"/></svg>');
    expect(saida).toContain("9.87654E2");
  });

  it("tira a declaração XML inteira em vez de arredondar o número dela", () => {
    const comDeclaracao = '<?xml version="1.0" encoding="UTF-8"?>\n<svg><g/></svg>';
    const saida = otimizar(comDeclaracao);

    // O defeito original: `version="1.0"` virava `version="1"`, XML inválido
    // que o navegador recusa sem dizer nada.
    expect(saida).not.toContain("<?xml");
    expect(saida).not.toContain('version="1"');
    expect(saida).toBe("<svg><g/></svg>");
  });

  it("tira a declaração e deixa as outras instruções em paz", () => {
    const duas = '<?xml version="1.0"?><?xml-stylesheet href="a.css"?><svg><g/></svg>';
    const uma = otimizar(duas);

    // Declaração XML há uma só, e vem primeiro. Enquanto o padrão apanhava
    // qualquer `<?xml`, tirava uma por passagem: com duas instruções,
    // `otimizar(otimizar(x))` deixava de ser `otimizar(x)` e a promessa de
    // idempotência — de que a trava do CI depende inteira — era falsa.
    expect(uma).toBe('<?xml-stylesheet href="a.css"?><svg><g/></svg>');
    expect(otimizar(uma)).toBe(uma);
  });

  it("reconhece comando relativo pela caixa da letra", () => {
    expect(temComandoRelativo("M 1 2 L 3 4")).toBe(false);
    expect(temComandoRelativo("M 1 2 l 3 4")).toBe(true);
    expect(temComandoRelativo("M 1 2 Z")).toBe(false);
  });
});

describe("medirAPasta", () => {
  it("diz qual arquivo mudaria, sem tocar no disco", () => {
    const pasta = mkdtempSync(join(tmpdir(), "logos-"));
    try {
      const sujo = '<?xml version="1.0"?> <svg> <path d="M 1.23456 2"/> </svg>';
      const limpo = otimizar(sujo);
      writeFileSync(join(pasta, "suja.svg"), sujo, "utf8");
      writeFileSync(join(pasta, "limpa.svg"), limpo, "utf8");

      const medidas = medirAPasta(logosDaPasta(pasta) as string[], pasta);
      const porNome = Object.fromEntries(medidas.map((m) => [m.nome, m.mudaria]));

      // `mudaria` é o campo em que a trava do CI se apoia para reprovar. Se ele
      // mentisse para baixo, a trava passaria com a pasta velha — que é
      // exatamente o defeito que ela existe para apanhar.
      expect(porNome).toEqual({ "suja.svg": true, "limpa.svg": false });

      // E medir não grava: o arquivo sujo continua sujo depois da medição.
      const depois = medirAPasta(["suja.svg"], pasta)[0];
      expect(depois.original).toBe(sujo);
      expect(depois.mudaria).toBe(true);
    } finally {
      rmSync(pasta, { recursive: true, force: true });
    }
  });

  it("marca o arquivo que não é UTF-8, e conta os bytes do disco (#599)", () => {
    const pasta = mkdtempSync(join(tmpdir(), "logos-"));
    try {
      // Um 0xE9 solto: é "é" em Latin-1, e não é UTF-8 nenhum. O documento leva
      // declaração e espaços de propósito, para ser dos que o otimizador
      // reescreveria — que é o único caso em que a corrupção chega ao disco.
      const bytes = Buffer.concat([
        Buffer.from("<?xml version='1.0'?> <svg> <title>Caf", "utf8"),
        Buffer.from([0xe9]),
        Buffer.from("</title> </svg>", "utf8"),
      ]);
      writeFileSync(join(pasta, "latin.svg"), bytes);
      writeFileSync(join(pasta, "boa.svg"), "<svg><title>Café</title></svg>", "utf8");

      const porNome = Object.fromEntries(
        medirAPasta(logosDaPasta(pasta) as string[], pasta).map((m) => [m.nome, m])
      );

      // Sem isto, o modo de escrita gravava o U+FFFD por cima do byte original
      // e a passagem seguinte ficava verde sobre a acentuação já perdida.
      expect(porNome["latin.svg"].utf8Valido).toBe(false);
      expect(porNome["boa.svg"].utf8Valido).toBe(true);

      // `antes` são os bytes do disco. Lidos como UTF-8 e recodificados, os 54
      // do arquivo mau viram 56, porque o U+FFFD ocupa três onde o 0xE9 ocupava
      // um. É esse par que as duas asserções seguintes separam.
      const noDisco = readFileSync(join(pasta, "latin.svg")).length;
      expect(porNome["latin.svg"].antes).toBe(noDisco);
      expect(Buffer.byteLength(porNome["latin.svg"].original, "utf8")).not.toBe(noDisco);

      // E `mudaria` fica a comparação crua, sem `utf8Valido &&` à frente. Este
      // arquivo é dos que o otimizador reescreveria, que é o único caso em que
      // a corrupção chega ao disco — e é por isso que ele tem de aparecer
      // VERMELHO se alguém um dia tirar a conferência do executor. Com
      // `mudaria` apagado por `utf8Valido`, ficaria verde.
      expect(porNome["latin.svg"].mudaria).toBe(true);
    } finally {
      rmSync(pasta, { recursive: true, force: true });
    }
  });
});

describe("logosDaPasta", () => {
  it("vê o que a trava promete cobrir: subpasta, maiúsculas, e por ordem", () => {
    const pasta = mkdtempSync(join(tmpdir(), "logos-"));
    try {
      mkdirSync(join(pasta, "antigas"));
      writeFileSync(join(pasta, "zebra.svg"), "<svg/>", "utf8");
      writeFileSync(join(pasta, "ALFA.SVG"), "<svg/>", "utf8");
      writeFileSync(join(pasta, "antigas", "meia.svg"), "<svg/>", "utf8");
      writeFileSync(join(pasta, "leia-me.txt"), "não é logo", "utf8");

      const achados = (logosDaPasta(pasta) as string[]).map((f) => f.replace(/\\/g, "/"));

      // Ficheiro que a trava não vê é ficheiro que fica velho em silêncio — que
      // é o defeito inteiro que ela existe para apanhar. A `.SVG` em maiúsculas
      // e a que está em subpasta contam.
      expect(achados).toEqual(["ALFA.SVG", "antigas/meia.svg", "zebra.svg"]);
    } finally {
      rmSync(pasta, { recursive: true, force: true });
    }
  });

  it("devolve null só quando a pasta não existe, e deixa o resto subir", () => {
    const pasta = mkdtempSync(join(tmpdir(), "logos-"));
    try {
      expect(logosDaPasta(join(pasta, "nao-existe"))).toBeNull();

      // Dizer "a pasta não existe" quando o erro foi outro é mentira — e no
      // modo de escrita seria mentira com código de saída verde.
      const ficheiro = join(pasta, "isto-e-ficheiro.txt");
      writeFileSync(ficheiro, "x", "utf8");
      expect(() => logosDaPasta(ficheiro)).toThrow();
    } finally {
      rmSync(pasta, { recursive: true, force: true });
    }
  });
});
