import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  CAMINHO_DO_CI,
  comandosDoCi,
  conferir,
  conferirSemLista,
  DISPENSADOS,
  DOCUMENTOS,
  SEM_LISTA,
} from "./bateria.mjs";

/**
 * A trava que compara a bateria dos documentos com a do CI (#576), e os dois
 * buracos que a #580 lhe achou.
 *
 * Até aqui ela não tinha teste nenhum. Foi por isso que a primeira versão
 * passou um dia inteiro de CI verde sem ver um passo escrito como
 * `- run: <comando>`: não havia nada a perguntar-lhe o que fazia com uma forma
 * que não fosse a única que o autor tinha escrito à mão.
 *
 * Por isso os casos abaixo atacam **pela forma**, não pelo comando. O que se
 * mede é se a trava reprova o mesmo defeito escrito de maneiras diferentes, e
 * se grita quando não sabe ler em vez de sair 0.
 */

/**
 * Um `ci.yml` mínimo mas honesto: dois jobs, e os quatro comandos que o
 * `DISPENSADOS` dispensa, porque dispensa sem passo correspondente no CI é
 * queixa — e a queixa certa, que o caso da dispensa órfã mede mais abaixo.
 *
 * Cobrados daqui: `npm run lint` e `npm run e2e`.
 */
const CI = `name: CI
on:
  pull_request:
    branches: [main]
jobs:
  verificar:
    runs-on: ubuntu-26.04
    steps:
      - uses: actions/checkout@v4
      - name: Dependências
        run: npm ci
      - name: Lint
        run: npm run lint
      - name: Testes
        run: npm run teste:cobertura
      - name: Build
        run: npm run build
  telas:
    runs-on: ubuntu-26.04
    steps:
      - name: Dependências
        run: npm ci
      - name: Navegador
        run: npm run e2e:navegador
      - name: Telas
        run: npm run e2e
`;

/** Um documento com a secção que o `DOCUMENTOS` aponta e a cerca dela. */
function documento(titulo: string, comandos: string[]): string {
  return [
    "# Documento",
    "",
    titulo,
    "",
    "```bash",
    ...comandos,
    "```",
    "",
    "Prosa depois da cerca.",
    "",
  ].join("\n");
}

/**
 * Uma secção do `SEM_LISTA` no estado que a trava aceita: remete para a lista
 * que vale e não nomeia comando nenhum além da própria trava.
 */
function seccaoSemLista({ titulo, remeteA }: (typeof SEM_LISTA)[number]): string {
  return [
    "",
    titulo,
    "",
    `É a bateria do passo **${remeteA}**, e é lá que ela está escrita.`,
    "Quem reclama se divergirem é o `npm run checar:bateria`.",
    "",
  ].join("\n");
}

/**
 * Os dois documentos de uma vez, com a mesma lista nos dois — e, nos que o
 * `SEM_LISTA` nomeia, a secção que não lista nada, no estado bom.
 */
function textos(comandos: string[]): Map<string, string> {
  const mapa = new Map(
    DOCUMENTOS.map(({ arquivo, titulo }) => [arquivo, documento(titulo, comandos)])
  );
  for (const configuracao of SEM_LISTA) {
    const antes = mapa.get(configuracao.arquivo) ?? "";
    mapa.set(configuracao.arquivo, antes + seccaoSemLista(configuracao));
  }
  return mapa;
}

/** A bateria que o `CI` acima cobra. */
const COBRADOS = ["npm run lint", "npm run e2e"];

const queixas = (yml: string, comandos: string[] = COBRADOS) =>
  conferir({ yml, textos: textos(comandos) }).problemas;

describe("a trava da bateria, contra as formas do ci.yml (#580)", () => {
  it("com tudo em dia, não tem queixa nenhuma — e comparou alguma coisa", () => {
    const { problemas, cobrados, listas } = conferir({
      yml: CI,
      textos: textos(COBRADOS),
    });

    expect(problemas).toEqual([]);
    // Controle positivo: sem isto, uma leitura que devolvesse lista vazia
    // também passaria neste teste, e seria o portão a dar a senha.
    expect(cobrados, "não cobrou os comandos do CI").toEqual(COBRADOS);
    expect(listas.size, "não leu os dois documentos").toBe(DOCUMENTOS.length);
  });

  /**
   * Os dois buracos da #580, um por caso. As duas formas são YAML válido e o
   * GitHub roda-as; o que mudava era a trava vê-las ou não.
   */
  it("reprova o passo na forma curta `- run:`, sem `name:`", () => {
    const yml = CI.replace(
      "      - name: Lint\n        run: npm run lint\n",
      "      - run: npm run inventado\n"
    );

    expect(queixas(yml)).toContain(
      "AGENTS.md não manda rodar `npm run inventado`, e o CI roda"
    );
  });

  it("reprova o passo com o comando na linha a seguir a `run:`", () => {
    const yml = CI.replace(
      "        run: npm run lint\n",
      "        run:\n          npm run inventado\n"
    );

    expect(queixas(yml)).toContain(
      "AGENTS.md não manda rodar `npm run inventado`, e o CI roda"
    );
  });

  it("continua a reprovar a forma longa, que já reprovava", () => {
    const yml = CI.replace("run: npm run lint", "run: npm run inventado");

    expect(queixas(yml)).toContain(
      "AGENTS.md não manda rodar `npm run inventado`, e o CI roda"
    );
  });

  it("as três formas dão a mesma queixa, que é o ponto", () => {
    const curta = CI.replace(
      "      - name: Lint\n        run: npm run lint\n",
      "      - run: npm run inventado\n"
    );
    const linhaSeguinte = CI.replace(
      "        run: npm run lint\n",
      "        run:\n          npm run inventado\n"
    );
    const longa = CI.replace("run: npm run lint", "run: npm run inventado");

    const esperada = "README.md não manda rodar `npm run inventado`, e o CI roda";
    for (const [nome, yml] of [
      ["curta", curta],
      ["linha seguinte", linhaSeguinte],
      ["longa", longa],
    ] as const) {
      expect(queixas(yml), `a forma ${nome} escapou`).toContain(esperada);
    }
  });

  it("não reprova comando que o documento manda e o CI não roda", () => {
    // `build:verifica` é ferramenta de quem trabalha; o CI não a roda e não
    // devia rodar. A comparação é num sentido só, e isto mede esse sentido.
    expect(queixas(CI, [...COBRADOS, "npm run build:verifica"])).toEqual([]);
  });

  it("não se engana com comando entre aspas", () => {
    const yml = CI.replace("run: npm run lint", 'run: "npm run lint"');

    expect(queixas(yml)).toEqual([]);
  });
});

describe("a trava da bateria grita quando não sabe ler (#580)", () => {
  it("YAML que não analisa é erro, não silêncio", () => {
    const { comandos, problemas } = comandosDoCi("jobs:\n  - isto: [não\n fecha");

    expect(comandos).toEqual([]);
    expect(problemas.join(" ")).toContain("como YAML");
  });

  it("ficheiro sem `jobs` é erro", () => {
    const { comandos, problemas } = comandosDoCi("name: CI\non:\n  push:\n");

    expect(comandos).toEqual([]);
    expect(problemas.join(" ")).toContain("não declara `jobs`");
  });

  it("job sem passo nenhum com comando é erro", () => {
    const yml = `jobs:
  verificar:
    steps:
      - uses: actions/checkout@v4
`;

    expect(comandosDoCi(yml).problemas.join(" ")).toContain(
      "o job `verificar` do .github/workflows/ci.yml não tem passo nenhum com comando"
    );
  });

  it("passo de várias linhas é erro, e não comparação torta", () => {
    const yml = CI.replace(
      "        run: npm run lint\n",
      "        run: |\n          npm run lint\n          npm run outra\n"
    );
    const { problemas } = comandosDoCi(yml);

    expect(problemas.join(" ")).toContain("passo de várias linhas");
    // E a queixa não é a de comparação, que seria comparar um bloco com uma
    // linha de documento e dizer que o documento está errado.
    expect(problemas.join(" ")).not.toContain("não manda rodar");
  });

  /**
   * A segunda régua. O `run:` aqui está debaixo de `with:`, onde o passeio
   * pelos jobs não vai — é o modo de falhar de um passeio incompleto, e é
   * exatamente o que a varredura do texto existe para denunciar.
   */
  it("`run:` que o texto mostra e o passeio não traz é erro", () => {
    const yml = CI.replace(
      "      - name: Lint\n        run: npm run lint\n",
      "      - name: Lint\n        with:\n          run: npm run escondido\n        run: npm run lint\n"
    );
    const { comandos, problemas } = comandosDoCi(yml);

    expect(comandos, "trouxe o escondido, e então não era escondido").not.toContain(
      "npm run escondido"
    );
    expect(problemas.join(" ")).toContain("npm run escondido");
    expect(problemas.join(" ")).toContain("a leitura está incompleta");
  });

  it("dispensa de passo que o CI já não roda é erro", () => {
    const yml = CI.replace("      - name: Build\n        run: npm run build\n", "");

    expect(queixas(yml).join(" ")).toContain("`npm run build` está dispensado");
  });
});

describe("a trava da bateria, do lado do documento (#580)", () => {
  const soUm = (arquivo: string, texto: string) => {
    const mapa = textos(COBRADOS);
    mapa.set(arquivo, texto);
    return conferir({ yml: CI, textos: mapa }).problemas.join(" ");
  };

  it("secção que mudou de nome é erro", () => {
    expect(soUm("AGENTS.md", "# Documento\n\nsem a secção\n")).toContain(
      "não tem a secção"
    );
  });

  it("secção repetida é erro, porque a escolha não é minha", () => {
    const { titulo } = DOCUMENTOS[0];
    const texto = `${documento(titulo, COBRADOS)}\n${titulo}\n\n\`\`\`bash\nnpm run outra\n\`\`\`\n`;

    expect(soUm("AGENTS.md", texto)).toContain("mais de uma vez");
  });

  it("secção sem cerca de código é erro", () => {
    const { titulo } = DOCUMENTOS[0];

    expect(soUm("AGENTS.md", `${titulo}\n\nprosa, sem cerca\n`)).toContain(
      "não achei cerca de código"
    );
  });

  it("cerca que não fecha é erro", () => {
    const { titulo } = DOCUMENTOS[0];

    expect(soUm("AGENTS.md", `${titulo}\n\n\`\`\`bash\nnpm run lint\n`)).toContain(
      "não fecha"
    );
  });

  it("cerca sem comando nenhum é erro", () => {
    const { titulo } = DOCUMENTOS[0];

    expect(soUm("AGENTS.md", `${titulo}\n\n\`\`\`bash\ncd algures\n\`\`\`\n`)).toContain(
      "não tem comando nenhum"
    );
  });

  it("documento que ninguém entregou é erro, e reclama uma vez só", () => {
    const { problemas } = conferir({ yml: CI, textos: new Map() });

    for (const { arquivo } of [...DOCUMENTOS, ...SEM_LISTA]) {
      const queixa = `não me deram o conteúdo de ${arquivo}`;
      expect(problemas.join(" ")).toContain(queixa);
      // O AGENTS.md tem os dois papéis. Reclamar dele duas vezes é ruído, e
      // ruído numa lista de queixas esconde a queixa seguinte.
      expect(
        problemas.filter((p) => p.includes(queixa)),
        arquivo
      ).toHaveLength(1);
    }
  });
});

describe("a trava da bateria contra o repositório de hoje", () => {
  it("o ci.yml e os dois documentos estão de acordo", () => {
    const { problemas, cobrados, listas } = conferir({
      yml: readFileSync(CAMINHO_DO_CI, "utf8"),
      textos: new Map(
        DOCUMENTOS.map(({ arquivo }) => [arquivo, readFileSync(arquivo, "utf8")])
      ),
    });

    expect(problemas).toEqual([]);
    // Controles positivos: sem eles este teste passaria com a leitura partida.
    expect(cobrados.length, "cobrou poucos comandos para ser verdade").toBeGreaterThan(5);
    expect(listas.size).toBe(DOCUMENTOS.length);
    for (const [arquivo, lista] of listas) {
      expect(lista.length, `${arquivo} com cerca curta de mais`).toBeGreaterThan(5);
    }
  });

  it("toda dispensa escrita corresponde a um passo que o CI roda", () => {
    const { comandos } = comandosDoCi(readFileSync(CAMINHO_DO_CI, "utf8"));

    for (const [comando, motivo] of DISPENSADOS) {
      expect(comandos, `dispensa órfã: ${comando}`).toContain(comando);
      expect(motivo.length, `dispensa sem motivo escrito: ${comando}`).toBeGreaterThan(
        20
      );
    }
  });

  it("nenhuma secção do SEM_LISTA lista comandos, no documento de hoje", () => {
    for (const configuracao of SEM_LISTA) {
      const texto = readFileSync(configuracao.arquivo, "utf8");

      expect(conferirSemLista(texto, configuracao)).toEqual([]);

      // Controle positivo: sem isto, um ficheiro onde a secção não existisse
      // também passaria — e a trava teria olhado para nada.
      const inicio = texto.indexOf(configuracao.titulo);
      expect(
        inicio,
        `${configuracao.arquivo} não tem "${configuracao.titulo}"`
      ).toBeGreaterThan(-1);
      const seguinte = texto.indexOf("\n## ", inicio + configuracao.titulo.length);
      const seccao = texto.slice(inicio, seguinte === -1 ? undefined : seguinte);
      expect(
        seccao.length,
        "a secção é curta de mais para ser a de verdade"
      ).toBeGreaterThan(200);
      expect(seccao).toContain(configuracao.remeteA);
    }
  });
});

/**
 * A segunda lista (#581).
 *
 * O defeito é o da #576 outra vez, noutro sítio: até 23/12/2026 o AGENTS.md
 * enumerava os passos do job `verificar` numa secção que ninguém media, e
 * contava sete dos onze. Entre os quatro que faltavam estava o
 * `checar:bateria`, que o commit da #577 acrescentou ao CI sem o acrescentar
 * ali — ou seja, a trava contra listas podres nasceu fora de uma lista podre
 * do mesmo ficheiro.
 *
 * O conserto foi tirar a lista. Estes casos são a cerca que a impede de
 * voltar, e o primeiro deles é a prosa que lá estava, letra por letra.
 */
describe("secção que não é dona da lista não pode ter uma (#581)", () => {
  const CONFIG = SEM_LISTA[0];

  const comSeccao = (corpo: string) =>
    conferirSemLista(
      ["# Documento", "", "## Antes", "", "prosa", "", corpo, "", "## Depois", ""].join(
        "\n"
      ),
      CONFIG
    );

  const bom = [
    CONFIG.titulo,
    "",
    `É a bateria do passo **${CONFIG.remeteA}**, e é lá que ela está escrita.`,
    "Quem reclama é o `npm run checar:bateria`.",
  ].join("\n");

  it("a enumeração que lá estava até 23/12/2026 reprova", () => {
    // Letra por letra do que o `git show ecf6fbf:AGENTS.md` mostra.
    const antiga = [
      bom,
      "",
      "**Lint, tipos, testes e build** — `npm ci`, lint e formatação, `tsc --noEmit`,",
      "paleta, testes com cobertura, build de produção e varredura de código morto.",
    ].join("\n");

    expect(comSeccao(antiga).join(" ")).toContain("nomeia `npm ci`");
  });

  it("no estado de hoje, não tem queixa", () => {
    expect(comSeccao(bom)).toEqual([]);
  });

  it("qualquer `npm run` que não seja a própria trava reprova", () => {
    expect(
      comSeccao(`${bom}\n\nE ainda roda o \`npm run checar:cores\`.`).join(" ")
    ).toContain("nomeia `npm run checar:cores`");
  });

  it("`npx` também reprova", () => {
    expect(comSeccao(`${bom}\n\nE os tipos com \`npx tsc\`.`).join(" ")).toContain(
      "nomeia `npx tsc`"
    );
  });

  it("secção que deixa de remeter para a lista reprova", () => {
    const semRemissao = [
      CONFIG.titulo,
      "",
      "Dois trabalhos paralelos, e mais nada.",
    ].join("\n");

    expect(comSeccao(semRemissao).join(" ")).toContain("deixou de remeter");
  });

  it("comando na secção seguinte não conta, que não é esta a secção", () => {
    // A secção acaba no `##` seguinte. Sem isto a trava reclamaria do ficheiro
    // inteiro, e uma trava que reclama de tudo ensina a ignorá-la.
    const texto = [
      CONFIG.titulo,
      "",
      `É a bateria do passo **${CONFIG.remeteA}**.`,
      "",
      "## Outra coisa",
      "",
      "Aqui sim: `npm run checar:cores` e `npm ci`.",
      "",
    ].join("\n");

    expect(conferirSemLista(texto, CONFIG)).toEqual([]);
  });

  it("secção que sumiu é erro, não silêncio", () => {
    expect(conferirSemLista("# Documento\n\nsem a secção\n", CONFIG).join(" ")).toContain(
      "não tem a secção"
    );
  });

  it("secção repetida é erro, porque a escolha não é minha", () => {
    expect(comSeccao(`${bom}\n\n${bom}`).join(" ")).toContain("mais de uma vez");
  });

  /**
   * A ligação, e não só a peça. Sem este caso, tirar a chamada de dentro do
   * `conferir` deixava o CLI a não conferir nada disto — e os casos acima,
   * que falam com a função directamente, continuavam todos verdes.
   */
  it("a conferência inteira leva a queixa até ao fim", () => {
    const mapa = textos(COBRADOS);
    const antes = mapa.get(CONFIG.arquivo) ?? "";
    mapa.set(CONFIG.arquivo, `${antes}\n\nE ainda roda o \`npm run checar:cores\`.\n`);

    const { problemas } = conferir({ yml: CI, textos: mapa });

    expect(problemas.join(" ")).toContain("nomeia `npm run checar:cores`");
  });
});
