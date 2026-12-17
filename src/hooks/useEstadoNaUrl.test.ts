import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * O endereço como fonte observável (#458).
 *
 * O vitest deste projeto não monta React, então o que se prova aqui é o
 * **contrato entre quem escreve no endereço e quem o lê** — que é exatamente
 * onde o defeito da #458 morava e onde prova de comportamento não chegaria.
 *
 * ## O defeito que isto impede de voltar
 *
 * `history.replaceState` não dispara evento nenhum. Enquanto só a própria
 * página lia o recorte, isso não incomodava: ela já tinha o estado em React. A
 * #458 pôs um segundo leitor **fora** da página — o seletor de idioma, que mora
 * no cabeçalho e no rodapé — e aí a mudez passou a custar: o seletor ficava com
 * a busca que havia quando desenhou pela última vez.
 *
 * `useSearchParams` parecia a saída e não é: ele lê o estado do **roteador**, e
 * `replaceState` não passa pelo roteador. Medido na #458, com o seletor
 * destravado numa máquina local — a barra de endereço dizia
 * `/en/bets?esporte=Football&casa=Bet365` e o `href` do seletor saía
 * `/en/bets`. Tudo verde: a função pura estava certa, o build compilava, e o
 * conserto não funcionava.
 *
 * Por isso a trava que importa não é sobre este arquivo, e sim sobre **todos**:
 * se amanhã outra tela escrever no endereço por conta própria, ela escapa do
 * aviso e o seletor volta a mentir — calado, de novo.
 */

/**
 * O arquivo sem comentário, que é o que estas travas têm de medir.
 *
 * A primeira versão desta varredura lia o arquivo inteiro e reprovou na hora:
 * `replaceState` e `useSearchParams` aparecem aqui e no seletor **em prosa**,
 * nos docblocks que explicam por que um se usa e o outro não. Trava que conta
 * palavra citada mede a documentação, não o código — e o jeito de ela ficar
 * verde seria parar de documentar.
 */
const codigoDe = (texto: string) =>
  texto.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const FONTE = codigoDe(readFileSync("src/hooks/useEstadoNaUrl.ts", "utf8"));

describe("quem escreve no endereço", () => {
  it("é só este gancho, em todo o `src`", () => {
    // Fora os de teste, que citam os nomes em prosa e asserção.
    const rastreados = execSync("git ls-files src", { encoding: "utf8" })
      .split("\n")
      .filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f));
    expect(rastreados.length).toBeGreaterThan(30);

    const escrevem = rastreados.filter((f) =>
      /\b(?:replaceState|pushState)\b/.test(codigoDe(readFileSync(f, "utf8")))
    );
    expect(escrevem, "alguém passou a escrever no endereço por fora").toEqual([
      "src/hooks/useEstadoNaUrl.ts",
    ]);
  });

  it("avisa depois de escrever, e não antes", () => {
    // Antes da escrita o aviso chegaria com o endereço velho, e quem acordasse
    // com ele leria o que já lia. A ordem é a prova.
    const escreve = FONTE.indexOf("window.history.replaceState(");
    const avisa = FONTE.indexOf("window.dispatchEvent(");
    expect(escreve, "sumiu a escrita no endereço").toBeGreaterThan(-1);
    expect(
      avisa,
      "a escrita deixou de avisar — o leitor de fora congela"
    ).toBeGreaterThan(escreve);
  });

  it("o nome do aviso é uma constante, e não texto repetido nas duas pontas", () => {
    // Escritor e leitor moram neste arquivo de propósito: com o nome
    // datilografado dos dois lados, trocar um e esquecer o outro não reprova em
    // lado nenhum — o aviso simplesmente deixa de ser ouvido.
    expect(FONTE).toMatch(/const AVISO_DE_ENDERECO = "[^"]+";/);
    const literais = FONTE.match(/"geogetips:endereco"/g) ?? [];
    expect(literais.length, "o nome do aviso foi datilografado mais de uma vez").toBe(1);
  });
});

describe("quem lê o endereço", () => {
  it("acorda com o aviso nosso e com o voltar do navegador", () => {
    // Dois caminhos, e os dois precisam: o aviso cobre o que a tela escreve,
    // `popstate` cobre o voltar e o avançar, que não passam por `replaceState`.
    expect(FONTE).toContain("addEventListener(AVISO_DE_ENDERECO");
    expect(FONTE).toContain('addEventListener("popstate"');
    // Ouvinte que entra e não sai vaza a cada montagem do cabeçalho.
    expect(FONTE).toContain("removeEventListener(AVISO_DE_ENDERECO");
    expect(FONTE).toContain('removeEventListener("popstate"');
  });

  it('dá `""` no servidor, que é o que torna a diferença legítima', () => {
    // `useSyncExternalStore` com instantâneo de servidor próprio é o que
    // distingue "o servidor não tem endereço" de divergência de hidratação. Sem
    // ele, ou se lê `window` no servidor e quebra, ou se finge que a busca é
    // vazia e o React acusa a diferença.
    expect(FONTE).toContain("useSyncExternalStore");
    expect(FONTE).toMatch(/\(\) => window\.location\.search,\s*\(\) => ""/);
  });

  it("não volta a ler a busca pelo roteador", () => {
    // A regra é do projeto, e não de um componente: `useSearchParams` não vê
    // `replaceState`. O motivo inteiro está no docblock do gancho.
    expect(FONTE, "voltou o `useSearchParams`").not.toContain("useSearchParams");
  });
});
