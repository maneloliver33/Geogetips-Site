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

/**
 * O código de cada arquivo do site, sem comentário, lido **uma vez** na carga do
 * módulo: todo `.ts`/`.tsx` versionado em `src`, fora os de teste — que citam
 * `replaceState` e `pushState` em prosa e asserção.
 *
 * ## Por que é constante de módulo, e não varredura dentro do `it` (#651)
 *
 * Dentro do `it`, o `git ls-files` e as leituras eram pagos **dentro do relógio
 * da prova**, e o `testTimeout` aqui é o padrão de cinco segundos — o
 * `vitest.config.mts` não o define. O custo não é o disco: é levantar o
 * processo do git, e ele varia com o que mais estiver a correr na máquina. Com
 * os oitenta e cinco processos que `npm run teste` levanta ao mesmo tempo, a
 * mesma varredura que passa sozinha estoura o teto — e cerca que reprova por
 * relógio é cerca em que ninguém acredita, porque o jeito de ela ficar verde é
 * rodar de novo.
 *
 * Avaliada na carga, a varredura acontece fora do relógio de qualquer prova: o
 * tempo de importar não é cobrado por `testTimeout`. O que sobra dentro do `it`
 * é regex sobre texto já lido. É o mesmo conserto da #646, e o modelo está em
 * `src/lib/caminhos.test.ts`.
 *
 * `Map`, e não objeto, porque a asserção abaixo compara com `toEqual` e depende
 * da ordem em que o `git ls-files` devolveu os caminhos.
 */
const FONTES_DO_SITE: ReadonlyMap<string, string> = new Map(
  execSync("git ls-files src", { encoding: "utf8" })
    .split("\n")
    .filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f))
    .map((f) => [f, codigoDe(readFileSync(f, "utf8"))])
);

describe("quem escreve no endereço", () => {
  it("é só este gancho, em todo o `src`", () => {
    expect(FONTES_DO_SITE.size).toBeGreaterThan(30);

    const escrevem = [...FONTES_DO_SITE]
      .filter(([, fonte]) => /\b(?:replaceState|pushState)\b/.test(fonte))
      .map(([f]) => f);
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

  it("as duas pontas usam a constante, e não o nome datilografado", () => {
    // **As duas pontas**, e não só uma: foi aqui que a primeira versão desta
    // trava tinha o furo. Ela cobrava a constante, cobrava que o literal
    // aparecesse uma vez só, e prendia o **ouvinte** ao nome — mas o lado que
    // avisa só era visto por `indexOf("window.dispatchEvent(")`, que aceita
    // qualquer evento.
    //
    // O furo foi reproduzido: trocando a linha do aviso para
    // `new Event("geogetips:enderecos")` — um `s` a mais, nome à mão —, as 59
    // provas destes três arquivos ficavam **verdes**, o `tsc` saía 0, e a única
    // queixa do Biome era de formatação, que `--write` apaga. O ouvinte nunca
    // acordava e o defeito da #458 voltava inteiro, calado.
    //
    // A constante continua usada por `assinarEndereco`, então nem "variável
    // morta" acusaria. Por isso a asserção é sobre a chamada, e não sobre o
    // nome existir em algum lugar do arquivo.
    expect(FONTE).toMatch(/const AVISO_DE_ENDERECO = "[^"]+";/);
    expect(FONTE, "o aviso saiu com nome datilografado em vez da constante").toMatch(
      /dispatchEvent\(\s*new Event\(AVISO_DE_ENDERECO\)\s*\)/
    );
    expect(FONTE, "o ouvinte deixou de usar a constante").toContain(
      "addEventListener(AVISO_DE_ENDERECO"
    );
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

/**
 * A escrita não sai da rota desta tela (#530).
 *
 * `replaceState` troca a entrada **atual** do histórico, seja qual for o
 * endereço que se lhe passe. Numa navegação do cliente o React monta a tela
 * nova e corre os efeitos dela **antes** de o Next empurrar o endereço novo —
 * efeito de filho antes de efeito de pai, e quem escreve o endereço é o
 * `app-router`, pai de toda a gente.
 *
 * Sem guarda, o gancho da tela que chega montava `pathname` + `consulta` com o
 * `pathname` da tela que sai, e gravava por cima da entrada dela. Quem filtrava
 * em /en/bets, ia ao Painel e voltava, voltava sem recorte. O dedo digital
 * media-se no histórico: `/en/bets?janela=30D`, com a janela do Painel colada
 * ao caminho das apostas.
 *
 * Isto era vermelho uma vez em quinze na suíte, e dezanove em trinta quando a
 * máquina satura. Auditado nas mesmas condições: sem a guarda, vermelho; com
 * ela, verde.
 *
 * A trava é de fonte porque o vitest deste projeto não monta React — o que se
 * cobra é que a comparação exista, que ela venha do roteador e não de outra
 * leitura de `window.location`, e que a rota esteja nas dependências, senão a
 * escrita adiada nunca voltaria.
 */
describe("a escrita fica na rota desta tela", () => {
  it("compara o caminho do navegador com o do roteador antes de escrever", () => {
    // Amarra as duas pontas: o nome que a guarda compara TEM de ser o que
    // recebeu `usePathname()`.
    //
    // A primeira versão desta trava cobrava só a palavra `usePathname` no
    // arquivo, e passou verde com o defeito: a linha de importação continua lá
    // quando se troca a chamada por `window.location.pathname`. E essa troca é
    // pior do que tirar a guarda, porque a deixa a comparar uma leitura
    // consigo mesma — nunca dispara, e não há nada na tela a dizê-lo.
    const vemDoRoteador = FONTE.match(/const\s+(\w+)\s*=\s*usePathname\(\);/);
    expect(
      vemDoRoteador?.[1],
      "o caminho desta tela deixou de vir do roteador"
    ).toBeTruthy();

    const nome = vemDoRoteador?.[1] ?? "(nenhum)";
    expect(FONTE, "a guarda da #530 saiu, ou passou a comparar outra coisa").toContain(
      `pathname !== ${nome}) return;`
    );
  });

  it("a rota entra nas dependências do efeito que escreve", () => {
    // Sem ela, a tela que adiou a escrita por discordância nunca a retomaria:
    // o efeito não voltaria a correr quando o endereço a alcançasse.
    const deps = FONTE.match(/\}, \[pronto, habilitado, consulta[^\]]*\]\);/);
    expect(
      deps?.[0],
      "as dependências do efeito de escrita mudaram de forma"
    ).toBeTruthy();
    expect(deps?.[0], "a rota saiu das dependências").toMatch(/consulta,\s*\w+\]/);
  });

  it("a guarda vem antes de escrever, e não depois", () => {
    const i = FONTE.indexOf("pathname !==");
    const j = FONTE.indexOf("window.history.replaceState");
    expect(i, "a guarda da #530 saiu").toBeGreaterThan(-1);
    expect(i, "a guarda ficou depois da escrita, onde não serve").toBeLessThan(j);
  });
});
