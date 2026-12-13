import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { CORES, CORES_ESCURO } from "./cores";

/**
 * Toda chave do espelho da paleta tem leitor (#144).
 *
 * `cores.ts` abre dizendo que existe **só** para os lugares que não conseguem
 * resolver CSS variable. Chave sem leitor contraria a razão de ser do arquivo,
 * e a palavra "só" é do próprio docblock de lá.
 *
 * Ninguém pegava isso. O Knip não vê propriedade de objeto: ele reclama de
 * módulo e de export não usados, e `CORES` **é** usado. O `tsc` também não tem
 * o que dizer — propriedade a mais num objeto literal não é erro. E o portão
 * da paleta, `scripts/checar-cores.mjs`, compara os valores contra o
 * `globals.css`: ele garante que a cópia está certa, não que alguém a lê.
 *
 * Medido quando a #144 fechou: `bgCard` e `amber` tinham zero leitores, e cada
 * um custava três cópias do nome — a declaração no `globals.css`, a entrada
 * aqui e o nome na lista de espelhados do portão.
 *
 * ## Por que a varredura filtra por quem importa a paleta
 *
 * Porque `CORES` não é nome exclusivo deste módulo: `src/components/SportBadge.tsx`
 * tem um `CORES` próprio, local, com o estilo de cada esporte. Varrer por
 * `CORES.<chave>` em `src/` inteiro contaria leitor de outro objeto — hoje não
 * daria falso positivo, porque as chaves de lá são `estilo` e `ponto`, mas é
 * coincidência, e trava que depende de coincidência volta a mentir.
 */
function fontesQueImportamAPaleta() {
  const rastreados = execFileSync("git", ["ls-files", "src"], { encoding: "utf8" })
    .split("\n")
    .filter(
      (f) => /\.tsx?$/.test(f) && f !== "src/lib/cores.ts" && !f.includes(".test.")
    );

  return rastreados
    .map((arquivo) => ({ arquivo, codigo: readFileSync(arquivo, "utf8") }))
    .filter(({ codigo }) =>
      /from "(?:@\/lib\/cores|\.\/cores|\.\.\/lib\/cores)"/.test(codigo)
    );
}

const FONTES = fontesQueImportamAPaleta();

/** `CORES.bg` não pode casar dentro de `CORES.bgCard` nem de `CORES_ESCURO.bg`. */
function leem(objeto: string, chave: string) {
  const padrao = new RegExp(`\\b${objeto}\\.${chave}\\b`);
  return FONTES.filter(({ codigo }) => padrao.test(codigo)).map((f) => f.arquivo);
}

describe("o espelho da paleta não tem chave sem leitor", () => {
  it("a varredura achou os três lugares que o docblock de cores.ts promete", () => {
    // Controle positivo, e ao mesmo tempo a prova do "só três" que o docblock
    // de `cores.ts` afirma. Sem esta asserção, um filtro que não casasse com
    // nada deixaria as duas comparações de baixo verdes por não terem o que
    // conferir — que é o jeito mais comum de uma varredura mentir.
    expect(
      FONTES.map((f) => f.arquivo).sort(),
      "a paleta ganhou ou perdeu um leitor: atualize esta lista e o docblock de cores.ts"
    ).toEqual(["src/app/icon.tsx", "src/app/layout.tsx", "src/app/opengraph-image.tsx"]);
  });

  it("toda chave de CORES é lida por alguém", () => {
    const semLeitor = Object.keys(CORES).filter(
      (chave) => leem("CORES", chave).length === 0
    );

    expect(
      semLeitor,
      `chave no espelho da paleta que ninguém lê. Cada uma custa três cópias do nome —\n` +
        `globals.css, cores.ts e a lista de espelhados de scripts/checar-cores.mjs —\n` +
        `e o arquivo existe SÓ para o que precisa de literal:\n- ${semLeitor.join("\n- ")}`
    ).toEqual([]);
  });

  it("toda chave de CORES_ESCURO é lida por alguém", () => {
    const semLeitor = Object.keys(CORES_ESCURO).filter(
      (chave) => leem("CORES_ESCURO", chave).length === 0
    );

    expect(
      semLeitor,
      `chave de CORES_ESCURO sem leitor:\n- ${semLeitor.join("\n- ")}`
    ).toEqual([]);
  });
});
