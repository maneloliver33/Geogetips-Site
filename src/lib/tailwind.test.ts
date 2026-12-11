import { type Dirent, readdirSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";

import config from "../../tailwind.config";

/**
 * Todo globo do Tailwind aponta para pasta que existe, e toda pasta de `src`
 * está coberta por um globo ou isenta com motivo.
 *
 * Era a #333. A lista `content` tinha `./src/pages/**`, e `src/pages` **não
 * existe** — nunca existiu neste projeto, que é App Router desde o começo. O
 * globo morto era inofensivo; a **forma** da falha não é.
 *
 * ## Por que a falha é muda
 *
 * O Tailwind 3 varre os arquivos que `content` nomeia e gera **só** as classes
 * que encontra. Arquivo fora da lista que monta uma classe não produz erro de
 * build, não produz aviso, não produz nada: a regra simplesmente não existe no
 * CSS, e o elemento vai à tela sem estilo. Já aconteceu duas vezes aqui, e está
 * escrito no comentário do próprio config — o gradiente do avatar dos adms e o
 * degrau de `tamanhoDoValor` ficaram sem regra até `lib` entrar na lista.
 *
 * Então as duas pontas precisam de trava: globo que aponta para o nada (sinal
 * de lista desatualizada) e pasta de `src` fora da lista (a falha muda).
 *
 * ## O config é importado, não lido como texto
 *
 * Diferente de `BookieBadge.test.ts` e `Footer.test.ts`, que são obrigados a
 * regexar `.tsx`: este é `.ts`, o vitest o transforma, e `import type { Config }`
 * é apagado. Importar é mais forte — a trava enxerga o valor, não o
 * código-fonte, então `content` montado por concatenação continuaria coberto.
 */

/** Pasta de primeiro nível de `src` que não precisa estar nos globos. */
const SEM_CLASSE = {
  "middleware.ts":
    "roda no edge e devolve NextResponse e cabeçalho; não monta className, e globo do Tailwind é de pasta",
} as const;

/**
 * O prefixo de um globo até o primeiro curinga: de `./src/lib` com estrelas
 * atrás sai `./src/lib`.
 *
 * Escrito assim, e não com o globo literal, porque um globo de duas estrelas
 * seguido de barra fecha o próprio comentário — e o arquivo deixa de
 * compilar com erro que não aponta para a causa. Custou uma rodada.
 */
function pastaDoGlobo(globo: string): string {
  const corte = globo.indexOf("*");
  return (corte < 0 ? globo : globo.slice(0, corte)).replace(/\/+$/, "");
}

/**
 * Arquivo de teste na raiz de `src` não precisa de globo — por **regra**, e não
 * por item de lista.
 *
 * O que o Tailwind varre é o que vira classe na tela, e teste não vira tela: a
 * classe que ele escrevesse só existiria dentro do vitest. A resposta certa
 * para ele é "não se aplica", e não "isento com motivo".
 *
 * Regra em vez de lista pelo motivo que esta trava existe para registrar:
 * `./src/pages` ficou em `content` anos depois de a pasta morrer, porque
 * ninguém revisita lista. Regra não apodrece, e o próximo teste na raiz de
 * `src` entra sem linha nova aqui.
 *
 * O que a regra **não** afrouxa: pasta nova na raiz de `src` continua tendo de
 * aparecer num globo ou numa isenção com motivo escrito — fabricado e visto
 * vermelho.
 */
function naoVaiAoNavegador(entrada: Dirent): boolean {
  return entrada.isFile() && entrada.name.endsWith(".test.ts");
}

describe("os globos do Tailwind e as pastas de src são o mesmo conjunto", () => {
  it("content é uma lista de textos, e tem o tamanho de uma lista de verdade", () => {
    // Controle positivo de forma. O Tailwind também aceita
    // `content: { files: [...] }`; nessa forma, tudo abaixo passaria sobre
    // `undefined` sem conferir nada.
    //
    // O piso é três, e não cinco, de propósito: são cinco globos hoje, e
    // apertar o piso faria **tirar um globo** reprovar aqui também, junto da
    // trava que de fato mede isso. Dois vermelhos pelo mesmo defeito escondem
    // qual deles é o diagnóstico. Aqui só se mede a forma.
    expect(Array.isArray(config.content), "content deixou de ser lista").toBe(true);

    const globos = config.content as unknown[];
    expect(
      globos.every((g) => typeof g === "string"),
      "globo que não é texto"
    ).toBe(true);
    expect(
      globos.length,
      "content encurtou demais para ser a lista do projeto"
    ).toBeGreaterThan(3);
  });

  it("todo globo aponta para uma pasta que existe", () => {
    const orfaos: string[] = [];

    for (const globo of config.content as string[]) {
      const pasta = pastaDoGlobo(globo);
      try {
        if (!statSync(pasta).isDirectory())
          orfaos.push(`${globo} → ${pasta} não é pasta`);
      } catch {
        orfaos.push(`${globo} → ${pasta} não existe`);
      }
    }

    expect(
      orfaos,
      `globo do Tailwind apontando para o nada. Ele não gera erro — só indica que a lista não acompanhou o projeto:\n- ${orfaos.join("\n- ")}`
    ).toEqual([]);
  });

  it("toda pasta de src está coberta por algum globo, ou isenta com motivo", () => {
    const prefixos = (config.content as string[]).map(pastaDoGlobo);
    const descobertas: string[] = [];

    const noDisco = readdirSync("src", { withFileTypes: true });
    expect(noDisco.length, "a varredura não achou nada em src").toBeGreaterThan(3);

    for (const entrada of noDisco) {
      if (entrada.name in SEM_CLASSE || naoVaiAoNavegador(entrada)) continue;
      const alvo = `./src/${entrada.name}`;
      if (
        !prefixos.some(
          (p) => alvo === p || alvo.startsWith(`${p}/`) || p.startsWith(alvo)
        )
      ) {
        descobertas.push(alvo);
      }
    }

    expect(
      descobertas,
      `pasta de src fora dos globos do Tailwind. Classe montada ali não entra no CSS, e vai à tela sem estilo — sem erro de build e sem aviso:\n- ${descobertas.join("\n- ")}`
    ).toEqual([]);
  });

  it("a isenção não apodrece: todo nome dela existe no disco", () => {
    // É o que impede esta lista de virar o novo `src/pages`: nome que sumiu
    // deixa de isentar coisa alguma e passa a esconder a conferência.
    const noDisco = readdirSync("src").sort();
    const fantasmas = Object.keys(SEM_CLASSE).filter((n) => !noDisco.includes(n));

    expect(
      fantasmas,
      `isenção para entrada que não existe mais em src:\n- ${fantasmas.join("\n- ")}`
    ).toEqual([]);
  });
});
