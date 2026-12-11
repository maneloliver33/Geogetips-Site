import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { caminho, CHAVES_DE_ROTA, IDIOMA_PADRAO } from "@/lib/caminhos";

/**
 * Cada sítio de metadado passa a chave da pasta em que ele está.
 *
 * Era a segunda metade da #327. O invólucro de `metadadosDeRota.ts` tirou o par
 * solto — o texto agora sai da chave —, mas ainda se pode passar a chave **do
 * vizinho**: `metadadosDeRota("privacidade", …)` dentro de `terms/page.tsx`
 * compila, e aí o canônico e o título saem errados **juntos**, que é o caso que
 * nenhuma varredura de canônico pegaria.
 *
 * A trava mora aqui, e não na suíte de tela, pelo argumento que a #315 já
 * escreveu: lê o disco em milissegundos e fica vermelha antes do build, antes
 * do sitemap anunciar o endereço e sem subir servidor.
 */

/** Rota que não passa pelo invólucro, e o motivo de cada uma. */
const FIACAO_PROPRIA = {
  home: "slug vazio: o título sai de src/app/layout.tsx e os cartões do [locale]/layout.tsx",
  calculadora:
    "declara o próprio metadata com robots.index = false, e fica fora do sitemap",
} as const;

function pastaDe(chave: (typeof CHAVES_DE_ROTA)[number]): string {
  return caminho(chave).slice(`/${IDIOMA_PADRAO}`.length);
}

/** Os arquivos de `src/app` rastreados pelo git, para a varredura não inventar. */
function arquivosDoApp(): string[] {
  return execSync("git ls-files src/app", { encoding: "utf8" })
    .split("\n")
    .filter((f) => f.endsWith(".tsx"));
}

describe("o sítio de metadado passa a chave da própria pasta", () => {
  const esperadas = CHAVES_DE_ROTA.filter((c) => !(c in FIACAO_PROPRIA));

  it("a varredura achou chamada, e não uma lista vazia", () => {
    // Controle positivo com valor que **não** sai da lista varrida: renomear o
    // invólucro, ou mudar a forma da chamada, deixaria o laço abaixo sem nada
    // para conferir e ele passaria calado.
    const achadas = arquivosDoApp().filter((f) =>
      readFileSync(f, "utf8").includes("metadadosDeRota(")
    );

    expect(
      achadas.length,
      "a varredura não achou chamada de metadadosDeRota nenhuma"
    ).toBe(esperadas.length);
    expect(achadas.length, "sobraram chaves de menos para valer a trava").toBeGreaterThan(
      5
    );
  });

  it("a chave de cada sítio é a da pasta dele", () => {
    const erradas: string[] = [];

    for (const chave of esperadas) {
      const pasta = pastaDe(chave);
      const candidatos = arquivosDoApp().filter(
        (f) => f.includes(`${pasta}/layout.tsx`) || f.includes(`${pasta}/page.tsx`)
      );

      const chamadas = candidatos.flatMap((f) => {
        const achado = readFileSync(f, "utf8").match(/metadadosDeRota\("([a-z]+)"/);
        return achado ? [{ arquivo: f, usada: achado[1] }] : [];
      });

      if (chamadas.length === 0) {
        erradas.push(`${pasta} não chama metadadosDeRota (esperava a chave ${chave})`);
        continue;
      }
      for (const { arquivo, usada } of chamadas) {
        if (usada !== chave) {
          erradas.push(`${arquivo} passa "${usada}", e a pasta é de "${chave}"`);
        }
      }
    }

    expect(
      erradas,
      `o canônico sai da pasta e o título sai da chave: divergir publica uma rota com o nome da outra.\n- ${erradas.join("\n- ")}`
    ).toEqual([]);
  });

  it("nenhum sítio chama metadadosDaRota direto, que é a porta do par solto", () => {
    // `metadadosDaRota` continua recebendo chave **e** texto, porque é ela que
    // monta o metadado e os testes de `src/lib/metadados.test.ts` a exercitam
    // assim. O que não pode é um sítio novo chamá-la direto: ali o par solto
    // volta a existir, e o `tsc` aceita a troca.
    const diretos = arquivosDoApp().filter((f) =>
      readFileSync(f, "utf8").includes("metadadosDaRota(")
    );

    expect(
      diretos,
      `chame metadadosDeRota (src/texto/metadadosDeRota.ts): ela deriva o texto da chave, e assim o par não se forma errado.\n- ${diretos.join("\n- ")}`
    ).toEqual([]);
  });

  it("as rotas de fiação própria estão declaradas com motivo, e são as que eu penso", () => {
    // Se uma delas passar a usar o invólucro, esta lista mente: a trava acima
    // deixaria de cobrar a chave de uma rota que agora dá para cobrar.
    for (const [chave, motivo] of Object.entries(FIACAO_PROPRIA)) {
      expect(CHAVES_DE_ROTA, `${chave} não é chave de rota`).toContain(chave);
      expect(motivo.length, `${chave} sem motivo escrito`).toBeGreaterThan(20);

      const pasta = pastaDe(chave as (typeof CHAVES_DE_ROTA)[number]);
      const usa = arquivosDoApp()
        .filter((f) => pasta !== "" && f.includes(`${pasta}/`))
        .some((f) => readFileSync(f, "utf8").includes("metadadosDeRota("));
      expect(usa, `${chave} já usa o invólucro: tire-a da lista de isenção`).toBe(false);
    }
  });
});
