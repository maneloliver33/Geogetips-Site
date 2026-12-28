import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * Os dois comandos do Biome têm de olhar para as mesmas pastas (#629).
 *
 * ## O que aconteceu
 *
 * A #611 alargou o `lint` para `e2e/` e não alargou o `lint:corrigir`. Quem
 * levasse reprova de formato num arquivo daquela pasta corria o corretor que o
 * `AGENTS.md` manda correr, via "Checked 239 files", e o arquivo continuava
 * torto — sem uma linha a dizer que a pasta não entrava. É a mesma confusão que
 * a #611 existia para acabar, reposta pelo conserto dela.
 *
 * A causa não foi distração: é que **o alcance estava escrito duas vezes**, e
 * nada obrigava as duas cópias a concordar. Alargar uma e esquecer a outra era
 * uma edição de uma linha.
 *
 * ## Por que esta trava não datilografa a lista
 *
 * Porque seria o mesmo defeito um andar acima. Se eu escrevesse aqui
 * `["src", "scripts", "e2e"]`, a pasta nova passaria a precisar de **três**
 * edições em vez de duas, e o esquecimento mudava de sítio em vez de acabar.
 *
 * Então ela não sabe quais são as pastas certas. Lê as duas listas do
 * `package.json` e cobra que sejam a mesma — qualquer que ela seja.
 *
 * ## O que ela não cobre, dito de frente
 *
 * - **Não corre o Biome.** Pastas iguais não provam que o `--write` conserta o
 *   que o `check` acusa; provam que os dois olham para o mesmo sítio, que é a
 *   parte que divergiu.
 * - **Lê a linha de comando como texto.** Essa leitura só é segura porque
 *   recusa tudo o que não seja uma chamada direta e única ao Biome. Cadeia,
 *   atalho de outro executor, script `.mjs`: reprova a dizer que não sabe ler,
 *   em vez de devolver uma lista inventada. Lista inventada sairia como "estão
 *   iguais", que é o verde que não se quer.
 */
const PACOTE = "package.json";
const COMANDOS = ["lint", "lint:corrigir"] as const;

/** Palavras que são o programa e o subcomando, nunca um caminho. */
const NAO_SAO_CAMINHO = new Set(["biome", "check", "lint", "format", "ci"]);

/** O que torna a linha mais do que uma chamada só, e portanto ilegível aqui. */
const JUNTA_COMANDOS = /&&|\|\||[;|><]|\$\(|`/u;

function scriptsDoPacote(): Record<string, string> {
  const cru = JSON.parse(readFileSync(PACOTE, "utf-8")) as {
    scripts?: Record<string, string>;
  };
  return cru.scripts ?? {};
}

/** As pastas que um comando do Biome nomeia, ou um erro que diz por que não leu. */
function pastasDe(nome: string, comando: string): string[] {
  const recusa = (porque: string) => {
    throw new Error(
      `não sei ler o alcance de "${nome}" ("${comando}"): ${porque}. Esta trava lê a ` +
        "linha de comando como texto e só a sabe ler quando é uma chamada direta e " +
        "única ao Biome — ensine-a, ou mova o alcance para um sítio só."
    );
  };
  if (!comando.startsWith("biome ")) recusa("não começa em `biome`");
  if (JUNTA_COMANDOS.test(comando)) recusa("tem mais de um comando na linha");

  return comando
    .split(/\s+/u)
    .filter((palavra) => !palavra.startsWith("-") && !NAO_SAO_CAMINHO.has(palavra));
}

function alcanceDe(nome: string): string[] {
  const comando = scriptsDoPacote()[nome];
  expect(comando, `o script "${nome}" sumiu do package.json`).toBeDefined();
  return pastasDe(nome, comando as string).sort();
}

describe("o alcance dos comandos do Biome", () => {
  it("o corretor olha exatamente as pastas que o conferidor olha", () => {
    const [conferidor, corretor] = COMANDOS;
    const olhaOConferidor = alcanceDe(conferidor);
    const olhaOCorretor = alcanceDe(corretor);

    expect(
      olhaOCorretor,
      `"${corretor}" olha ${JSON.stringify(olhaOCorretor)} e "${conferidor}" olha ` +
        `${JSON.stringify(olhaOConferidor)}. Alargar um sem o outro deixa reprova que ` +
        "o atalho óbvio não conserta — foi o que a #629 veio consertar."
    ).toEqual(olhaOConferidor);
  });

  it("a comparação acima tem o que comparar", () => {
    // Duas listas vazias também são iguais. Sem esta, um script que perdesse as
    // pastas todas passaria na prova de cima com louvor.
    for (const nome of COMANDOS) {
      const pastas = alcanceDe(nome);
      expect(pastas.length, `"${nome}" ficou sem pasta nenhuma`).toBeGreaterThan(0);
      for (const pasta of pastas) {
        expect(pasta, `"${nome}" nomeia algo que não parece pasta: "${pasta}"`).toMatch(
          /^[a-z][a-z0-9/-]*$/u
        );
      }
    }
  });

  it("o reconhecedor recusa toda forma que não sabe ler", () => {
    // Plantio. A porta de saída tem de gritar: devolver lista parcial faria a
    // prova de cima comparar duas invenções e sair verde.
    const ILEGIVEIS = [
      ["outro executor", "npm-run-all lint:*"],
      ["script próprio", "node scripts/lint.mjs src"],
      ["cadeia com &&", "biome check src && biome check e2e"],
      ["cano", "biome check src | tee saida.txt"],
      ["substituição", "biome check $(cat pastas.txt)"],
    ] as const;
    for (const [oQue, comando] of ILEGIVEIS) {
      expect(
        () => pastasDe("plantado", comando),
        `${oQue}: foi lido em vez de recusado`
      ).toThrow(/não sei ler o alcance/);
    }
    // E o outro lado: a forma que ela sabe ler, ela lê.
    expect(pastasDe("plantado", "biome check --write src scripts e2e")).toEqual([
      "src",
      "scripts",
      "e2e",
    ]);
  });
});
