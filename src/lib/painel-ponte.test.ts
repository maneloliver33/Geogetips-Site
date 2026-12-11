import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * A regra de cor do painel-ponte (#255).
 *
 * O painel decidia a cor do valor com `v >= 0 ? "verde" : "vermelho"`, escrito
 * à mão em dois lugares — e por isso **o zero saía verde**, que é o defeito que
 * o site corrigiu na #93 e tranca desde então. O docblock de `corDoValor`
 * condena a expressão pelo nome.
 *
 * Dois estados alcançáveis, não hipotéticos: recorte só com apostas pendentes
 * (`totalLucro` zerado, e os filtros da #205 chegam lá) e aposta anulada no
 * feed, que é rotina. Nos dois o painel escrevia `0.00u` em verde onde o site
 * escreve o mesmo número em neutro.
 *
 * ## Por que o teste está aqui, e não perto do painel
 *
 * Porque **nenhum** teste chegava ao painel, e foi por isso que o defeito
 * viveu: o `vitest.config.mts` inclui só `src/**` e o Playwright aponta para o
 * app Next. A única guarda sobre `apps-script/` era a de sintaxe de scriptlet.
 * Este arquivo mora onde o runner olha e lê o painel do disco — o mesmo que
 * `src/lib/csv.test.ts` e `src/texto/forma.test.ts` já fazem com o código que
 * vigiam.
 *
 * ## As duas pontas
 *
 * A regra tem de **chegar** ao navegador do painel (o bundle gerado a exporta)
 * e tem de **ser usada** (o cliente escrito à mão não pode ter uma segunda
 * definição de cor). As duas são cobradas abaixo, e a primeira executando o
 * bundle de verdade em vez de procurar o nome dentro dele: nome encontrado não
 * prova função chamável.
 */

const CLIENTE = readFileSync("apps-script/cliente.html", "utf8");
const ESTILO = readFileSync("apps-script/estilo.html", "utf8");

/**
 * O cliente sem os comentários, que é sobre o que a varredura afirma.
 *
 * Medido, sem isto: a varredura por `>= 0 ?` reprovava no próprio docblock de
 * `sinal`, que cita a expressão velha para dizer por que ela saiu, e a
 * contagem de `"verde"` dava dois pelo mesmo motivo. Uma cerca que não
 * distingue a regra da explicação sobre a regra obriga quem documenta a
 * escolher entre a cerca e o comentário — e nesse par é o comentário que
 * costuma ceder.
 */
const CLIENTE_SEM_COMENTARIO = CLIENTE.replace(/\/\*[\s\S]*?\*\//g, " ").replace(
  /^\s*\/\/.*$/gm,
  " "
);

/**
 * O bundle gerado, executado.
 *
 * `contas-cliente.html` é o mesmo `Contas.gs` embrulhado em `<script>` para o
 * `HtmlService` poder incluí-lo. Aqui as etiquetas saem e o IIFE roda: o que
 * se afirma depois é o que o navegador do painel teria em mãos.
 *
 * O `new Function` é deliberado e o conteúdo não é de fora: é o arquivo que
 * `npm run gerar:contas` escreveu a partir de `src/lib`, versionado neste
 * repositório, lido por um teste. Executá-lo é o ponto: procurar o nome
 * `ehZero` dentro do texto acharia também o `ehZero` que `arredondarPara` cita
 * num comentário, e não provaria que o painel consegue chamá-lo.
 */
function contasDoPainel(): Record<string, (...args: never[]) => unknown> {
  const js = readFileSync("apps-script/contas-cliente.html", "utf8")
    .replace(/^[\s\S]*?<script>/, "")
    .replace(/<\/script>[\s\S]*$/, "");

  return new Function(`${js}\nreturn Contas;`)();
}

describe("a regra de zero chega ao painel-ponte", () => {
  const Contas = contasDoPainel();

  it("exporta `ehZero`, e ela é chamável", () => {
    expect(typeof Contas.ehZero).toBe("function");
  });

  it("decide o zero com meio centavo, como o site", () => {
    const ehZero = Contas.ehZero as (v: number, casas?: number) => boolean;

    expect(ehZero(0)).toBe(true);
    expect(ehZero(0.004)).toBe(true);
    expect(ehZero(-0.004)).toBe(true);
    expect(ehZero(0.005)).toBe(false);
    expect(ehZero(-0.005)).toBe(false);
  });

  it("casa com a escala em que o painel ESCREVE o número", () => {
    const ehZero = Contas.ehZero as (v: number) => boolean;
    const emUnidades = Contas.reaisParaUnidades as (v: number) => number;
    const unidades = Contas.formatarUnidades as (v: number) => string;

    // O painel escreve unidade, sempre: `unidades(emUnidades(reais))`. Então é
    // em unidade que a cor se decide — a lição da #259 e da #263, que o site
    // pagou para aprender. Um lucro de R$ 0,40 vira 0,00u na tela: pintá-lo de
    // verde porque 0,40 é maior que zero é mentir sobre o número impresso.
    //
    // A vírgula não é engano: o painel é português e o bundle dele fixa pt-BR
    // (#224), enquanto o site escreve `0.00u`. É a única divergência de
    // propósito entre os dois, e o gerador tem guarda de contagem para ela.
    expect(unidades(emUnidades(0.4))).toBe("0,00u");
    expect(ehZero(emUnidades(0.4))).toBe(true);
    expect(ehZero(0.4)).toBe(false);

    // E o que a tela escreve com sinal continua colorido.
    expect(unidades(emUnidades(461))).toBe("+4,61u");
    expect(ehZero(emUnidades(461))).toBe(false);
  });
});

describe("o painel não tem uma segunda definição de cor", () => {
  it("não compara com zero à mão para escolher a cor", () => {
    // A varredura que impede a comparação de voltar por uma porta nova — a
    // mesma ideia de `src/texto/forma.test.ts` com o "R$" datilografado.
    expect(CLIENTE_SEM_COMENTARIO).not.toMatch(/>=\s*0\s*\?/);
    expect(CLIENTE_SEM_COMENTARIO).not.toMatch(/<\s*0\s*\?\s*["']vermelho/);
  });

  it("escreve o nome de cada cor em um lugar só", () => {
    for (const cor of ["verde", "vermelho", "neutro"]) {
      const quantas = CLIENTE_SEM_COMENTARIO.match(new RegExp(`"${cor}"`, "g")) ?? [];
      expect(
        quantas,
        `"${cor}" aparece ${quantas.length} vezes no cliente.html`
      ).toHaveLength(1);
    }
  });

  it("decide a cor consultando `ehZero` do bundle", () => {
    const sinal =
      /function sinal\([\s\S]*?\n {4}\}/.exec(CLIENTE_SEM_COMENTARIO)?.[0] ?? "";

    expect(sinal, "não achei a função `sinal` no cliente.html").not.toBe("");
    expect(sinal).toContain("Contas.ehZero");
    expect(sinal).toContain('"neutro"');
  });
});

describe("as três cores existem no estilo do painel", () => {
  it("tem classe para cada cor que o cliente escreve", () => {
    for (const cor of ["verde", "vermelho", "neutro"]) {
      expect(ESTILO, `falta a classe .${cor} no estilo.html`).toMatch(
        new RegExp(`\\.${cor}\\s*\\{`)
      );
    }
  });

  it("pinta o neutro com a cor do texto, como `corDoValor` faz no site", () => {
    // `corDoValor` devolve `text-[var(--text)]` para o zero. O painel não tem
    // Tailwind, mas tem o mesmo token.
    expect(ESTILO).toMatch(/\.neutro\s*\{\s*color:\s*var\(--text\);?\s*\}/);
  });
});

/**
 * Todo nome `Contas.*` que o painel escreve existe no bundle e é chamável.
 *
 * O painel chama o bundle **por texto**: `Contas.agruparPorDia(...)`. Do outro
 * lado, `scripts/gerar-apps-script.mjs` lista à mão em `ENTRADA` o que entra.
 * São duas declarações independentes sobre a mesma coisa, e até a #322 só três
 * dos dezessete nomes tinham prova.
 *
 * A #322 prendeu um sentido: **escrito pelo painel → existe no bundle**. A #342
 * prendeu o inverso, no último teste daqui: **exportado pelo bundle → escrito
 * pelo painel**. Com os dois, a lista do `ENTRADA` e as chamadas do painel não
 * podem mais divergir em silêncio, nem para mais nem para menos.
 *
 * O cenário: renomear uma função em `src/lib`. O esbuild reprova a linha do
 * `ENTRADA`, quem renomeia conserta **ali**, regenera, e `checar:gerado` fica
 * verde — com a chamada no `cliente.html` ainda no nome antigo. O painel abre e
 * morre em `TypeError: Contas.agruparPorDia is not a function`, e é a vitrine
 * pública e anônima dos números do grupo.
 *
 * Procurar o nome dentro do texto do bundle não serviria, e o docblock de
 * `contasDoPainel` já diz por quê: acharia o `ehZero` citado num comentário. É
 * por isso que esta trava **executa** o bundle.
 */
describe("os nomes que o painel chama existem no bundle", () => {
  const Contas = contasDoPainel();

  /**
   * `Contas.gs` é o **nome do arquivo**, citado em comentário nos dois lados —
   * não uma chamada. Está excluído pelo nome, e de propósito: a alternativa
   * seria escrever um analisador de comentários de JS e de HTML aqui, que seria
   * mais código e mais superfície de defeito que a lista de um item.
   */
  const NAO_E_CHAMADA = new Set(["gs"]);

  /** Os nomes que o painel escreve, colhidos dos dois arquivos que o compõem. */
  function nomesQueOPainelEscreve(): string[] {
    const achados = new Set<string>();
    for (const arquivo of ["apps-script/cliente.html", "apps-script/Painel.gs"]) {
      const texto = readFileSync(arquivo, "utf8");
      for (const achado of texto.matchAll(/Contas\.([A-Za-z_][A-Za-z0-9_]*)/g)) {
        if (!NAO_E_CHAMADA.has(achado[1])) achados.add(achado[1]);
      }
    }
    return [...achados].sort();
  }

  it("a varredura achou os nomes, e não um arquivo que mudou de forma", () => {
    // Controle positivo. Sem ele, um `Contas` renomeado no painel faria a
    // asserção de baixo passar sobre lista vazia.
    expect(nomesQueOPainelEscreve().length).toBeGreaterThan(10);
  });

  it("cada nome é uma função no bundle", () => {
    // Função, e não só definido: os dezessete de hoje são todos chamados, ou
    // atribuídos a uma variável e chamados depois — `var unidades =
    // Contas.formatarUnidades;` no `cliente.html`. Nenhum é lido como valor.
    //
    // Se algum dia o painel usar uma **constante** do bundle, esta asserção
    // tem de ser afrouxada de propósito, e não por acidente. Hoje o bundle não
    // exporta nenhuma: `VALOR_UNIDADE` era a única, e saiu do `ENTRADA` na #342
    // por ninguém a chamar. Quem precisar dela vai acrescentar os dois lados na
    // mesma mudança, porque a trava de baixo exige isso — e aí verá esta falha
    // e tomará a decisão com ela na mão.
    const quebrados = nomesQueOPainelEscreve()
      .filter((nome) => typeof Contas[nome] !== "function")
      .map((nome) => `Contas.${nome} é ${typeof Contas[nome]}`);
    expect(quebrados).toEqual([]);
  });

  /**
   * O sentido inverso: export que ninguém chama reprova.
   *
   * A lista do `ENTRADA` é escrita à mão, e até a #342 divergia da necessidade
   * em **nove de vinte e seis** entradas. Não era código morto — o código dos
   * nove entra no bundle de qualquer jeito, porque os dezessete usados dependem
   * dele —, era superfície pública que não servia a ninguém.
   *
   * O knip não tem como pegar isto: ele olha o grafo de `src/`, onde essas
   * funções são genuinamente usadas por outros módulos e pelos testes. "O
   * painel usa este export?" não é pergunta que ele possa fazer, porque ele não
   * sabe que `apps-script/cliente.html` é um consumidor.
   *
   * Quem acrescentar um nome ao `ENTRADA` antes de usá-lo vê esta falha. É de
   * propósito: a lista passa a dizer o que o painel usa, e não o que ele
   * poderia usar.
   */
  it("cada export do bundle é escrito pelo painel", () => {
    const escritos = new Set(nomesQueOPainelEscreve());
    const orfaos = Object.keys(Contas)
      .filter((nome) => !escritos.has(nome))
      .sort();
    expect(orfaos).toEqual([]);
  });

  it("o bundle exportou algo, e não um objeto vazio", () => {
    // Controle positivo do teste de cima. Um `globalName` trocado, ou um
    // `ENTRADA` que deixasse de exportar, faria `Object.keys` devolver lista
    // vazia — e "nenhum órfão" sairia verde sobre nada.
    expect(Object.keys(Contas).length).toBeGreaterThan(10);
  });
});
