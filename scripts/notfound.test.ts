import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { arquivosDoApp, conferirNotFound, PASTA } from "./notfound.mjs";

/**
 * A cerca da trava de `notFound()` alcançável (#623).
 *
 * A trava diz que uma chamada está protegida quando desce do ramo verdadeiro
 * de um `if (!idiomaPublicado(…))`. Isso é uma condição sobre a ÁRVORE, e é
 * fácil de escrever frouxa de duas maneiras: aceitando o que está no `else`,
 * ou aceitando qualquer `if` que esteja acima na pilha, mesmo de outra função.
 * As duas saem verdes contra o repositório de hoje, porque hoje não há nenhum
 * caso assim — por isso os casos vivem aqui, escritos à mão.
 *
 * Três partes:
 *
 * 1. a trava APANHA cada forma desprotegida, incluindo as duas que derrubam as
 *    versões frouxas;
 * 2. a trava ACEITA as formas protegidas, incluindo a escrita em bloco — se
 *    reprovasse o código real, seria desligada na primeira semana;
 * 3. a varredura ALCANÇA o `src/app/` de verdade, e as sete de hoje passam.
 */
const pasta = mkdtempSync(join(tmpdir(), "notfound-"));
afterAll(() => rmSync(pasta, { recursive: true, force: true }));

/** Escreve um arquivo de mentira e devolve o que a trava diz dele. */
function medir(codigo: string) {
  const caminho = join(pasta, `caso-${Math.abs(hash(codigo))}.tsx`);
  writeFileSync(caminho, codigo, "utf8");
  return conferirNotFound([caminho]) as {
    arquivos: number;
    chamadas: number;
    desprotegidas: { arquivo: string; linha: number; trecho: string }[];
  };
}
/** Nome estável por conteúdo, para dois casos não se pisarem. */
function hash(texto: string) {
  let n = 0;
  for (const c of texto) n = (n * 31 + c.charCodeAt(0)) | 0;
  return n;
}

describe("a trava de notFound() alcançável", () => {
  const DESPROTEGIDAS = [
    ["solta", "export default function P() {\n  notFound();\n}\n"],
    [
      "no else",
      "export default function P() {\n  if (!idiomaPublicado(l)) x();\n  else notFound();\n}\n",
    ],
    [
      "sob outra condição",
      "export default function P() {\n  if (!dadoExiste(l)) notFound();\n}\n",
    ],
    [
      "sob a guarda sem a negação",
      "export default function P() {\n  if (idiomaPublicado(l)) notFound();\n}\n",
    ],
    [
      "dentro de função aninhada, com a guarda de fora",
      "export default function P() {\n  if (!idiomaPublicado(l)) {\n    const f = () => notFound();\n    f();\n  }\n}\n",
    ],
  ] as const;

  it.each(DESPROTEGIDAS)("apanha notFound() %s", (_forma, codigo) => {
    expect(medir(codigo).desprotegidas.length).toBe(1);
  });

  const PROTEGIDAS = [
    [
      "numa linha",
      "export default function P() {\n  if (!idiomaPublicado(l)) notFound();\n}\n",
    ],
    [
      "em bloco",
      "export default function P() {\n  if (!idiomaPublicado(l)) {\n    notFound();\n  }\n}\n",
    ],
    [
      "com a chamada depois de outra coisa no bloco",
      "export default function P() {\n  if (!idiomaPublicado(l)) {\n    registrar();\n    notFound();\n  }\n}\n",
    ],
  ] as const;

  it.each(PROTEGIDAS)("aceita notFound() %s", (_forma, codigo) => {
    const { chamadas, desprotegidas } = medir(codigo);
    expect(chamadas).toBe(1);
    expect(desprotegidas).toEqual([]);
  });

  it("a varredura alcança o src/app de verdade", () => {
    const lista = arquivosDoApp() as string[];
    expect(lista.length).toBeGreaterThan(10);
    expect(lista.some((c) => c.includes("layout"))).toBe(true);
    const { chamadas, desprotegidas } = conferirNotFound(lista) as {
      chamadas: number;
      desprotegidas: unknown[];
    };
    expect(
      chamadas,
      `nenhuma chamada a notFound() em ${PASTA}: a leitura quebrou, ou a trava perdeu o objeto`
    ).toBeGreaterThan(0);
    expect(desprotegidas).toEqual([]);
  });
});
