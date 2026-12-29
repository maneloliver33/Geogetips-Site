import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ABA_TODOS,
  ID_DA_PLANILHA,
  PLANILHA_URL,
  enderecoDoSite,
  abaDoMesAtual,
  abaValida,
  abasRecentes,
  ehAbaDeMes,
  ordemDaAba,
  reaisParaUnidades,
  classificarAba,
} from "./constants";

/**
 * O mês que o site considera "atual".
 *
 * A Vercel roda em UTC e o grupo vive em São Paulo. Sem cuidado, das 21h à
 * meia-noite do último dia do mês o servidor já acha que virou: pede a aba do
 * mês seguinte, que ainda não existe na planilha, e o site aparece vazio bem
 * na hora de maior movimento.
 *
 * Os testes abaixo usam instantes em UTC de propósito — é assim que o horário
 * chega em produção.
 */
describe("abaDoMesAtual", () => {
  it("ainda é setembro às 23h de São Paulo do dia 30", () => {
    // 01/10 02:00 UTC = 30/09 23:00 em São Paulo.
    expect(abaDoMesAtual(new Date("2026-10-01T02:00:00Z"))).toBe("Setembro26");
  });

  it("vira outubro à meia-noite de São Paulo", () => {
    // 01/10 03:00 UTC = 01/10 00:00 em São Paulo.
    expect(abaDoMesAtual(new Date("2026-10-01T03:00:00Z"))).toBe("Outubro26");
  });

  it("não se confunde na virada do ano", () => {
    expect(abaDoMesAtual(new Date("2027-01-01T02:00:00Z"))).toBe("Dezembro26");
    expect(abaDoMesAtual(new Date("2027-01-01T03:00:00Z"))).toBe("Janeiro27");
  });

  it("usa meio do mês sem surpresa", () => {
    expect(abaDoMesAtual(new Date("2026-09-14T12:00:00Z"))).toBe("Setembro26");
  });
});

describe("abasRecentes", () => {
  it("volta no tempo a partir do mês de São Paulo", () => {
    const abas = abasRecentes(3, new Date("2026-09-14T12:00:00Z"));
    expect(abas).toEqual(["Setembro26", "Agosto26", "Julho26"]);
  });

  it("atravessa a virada do ano para trás", () => {
    const abas = abasRecentes(3, new Date("2027-01-15T12:00:00Z"));
    expect(abas).toEqual(["Janeiro27", "Dezembro26", "Novembro26"]);
  });

  it("respeita o fuso também aqui", () => {
    // 23h do dia 30/09 em São Paulo: a lista começa em setembro, não outubro.
    const abas = abasRecentes(2, new Date("2026-10-01T02:00:00Z"));
    expect(abas[0]).toBe("Setembro26");
  });
});

describe("ordemDaAba", () => {
  it("ordena mês e ano de forma comparável", () => {
    expect(ordemDaAba("Janeiro27")).toBeGreaterThan(ordemDaAba("Dezembro26"));
    expect(ordemDaAba("Setembro26")).toBeGreaterThan(ordemDaAba("Agosto26"));
  });

  it("devolve 0 para nome fora do padrão", () => {
    expect(ordemDaAba("Resumo")).toBe(0);
    expect(ordemDaAba("")).toBe(0);
  });
});

/**
 * O reconhecedor de aba de mês (#520).
 *
 * Decide quais abas da planilha chegam ao site. Antes dele a decisão era por
 * lista de exclusão — descartava "resumo" e "config" e aceitava o resto —, e
 * qualquer aba nova com outro nome entrava como mês no seletor, no "All
 * Months" e no `/api/resumo` ao mesmo tempo.
 */
describe("ehAbaDeMes", () => {
  it("aceita as oito abas que a planilha tem hoje", () => {
    // Lidas da produção em 16/12/2026. Outubro26 não existe mesmo: a operação
    // parou em 25/09 e voltou em novembro.
    const daProducao = [
      "Dezembro26",
      "Novembro26",
      "Setembro26",
      "Agosto26",
      "Julho26",
      "Junho26",
      "Maio26",
      "Abril26",
    ];
    for (const aba of daProducao) {
      expect(ehAbaDeMes(aba), aba).toBe(true);
    }
  });

  it("aceita os doze meses, com o acento e sem depender da caixa", () => {
    // `Março` é o único com acento, e é o que uma regex ASCII-only perderia.
    expect(ehAbaDeMes("Março27")).toBe(true);
    expect(ehAbaDeMes("março27")).toBe(true);
    expect(ehAbaDeMes("MARÇO27")).toBe(true);
  });

  it("recusa o que não é mês, que é a razão de existir", () => {
    for (const nome of ["ResumoGeral", "RelatorioGeral", "Config", "Dados", ""]) {
      expect(ehAbaDeMes(nome), nome).toBe(false);
    }
  });

  it("recusa o mês escrito fora do padrão, e isso é para ser visível", () => {
    // Estes são erro de digitação, não aba de resumo: o site perde um mês
    // inteiro. Por isso quem filtra avisa — ver `soAsDeMes` em sheets.ts.
    expect(ehAbaDeMes("Dezembro2026")).toBe(false);
    expect(ehAbaDeMes("Dezembro 26")).toBe(false);
    expect(ehAbaDeMes("Dez26")).toBe(false);
    expect(ehAbaDeMes("December26")).toBe(false);
  });

  it("concorda com ordemDaAba, que é de onde ele tira a resposta", () => {
    for (const nome of ["Dezembro26", "ResumoGeral", "Março27", "", "Dez26"]) {
      expect(ehAbaDeMes(nome), nome).toBe(ordemDaAba(nome) > 0);
    }
  });
});

describe("abaValida", () => {
  it("aceita o valor especial de todos os meses", () => {
    expect(abaValida(ABA_TODOS)).toBe(true);
  });

  it("aceita mês no padrão e recusa o resto", () => {
    expect(abaValida("Setembro26")).toBe(true);
    expect(abaValida("Xyz")).toBe(false);
    // A armadilha que isto protege: o gviz devolve a PRIMEIRA aba quando a
    // pedida não existe, então aba inválida precisa morrer antes da leitura.
    expect(abaValida("Config")).toBe(false);
  });
});

describe("rótulos de aba", () => {
  // O "Geral" do agregado saiu daqui na #151: é texto de tela, e a trava dele
  // está em `src/texto/forma.test.ts`, junto da do homógrafo.
  it("classifica a aba, sem escrever palavra nenhuma", () => {
    // Era `trechoDaAba`, e devolvia `{ prefixo: "de", nome: "todos os meses" }`.
    // As duas palavras foram para `src/texto/forma.ts` na #151, e as frases
    // estão travadas lá; aqui se confere só a classificação.
    expect(classificarAba(ABA_TODOS)).toEqual({ tipo: "todas" });
    expect(classificarAba("Setembro26")).toEqual({
      tipo: "mes",
      nome: "Setembro26",
    });
  });

  it("o nome do mês atravessa cru, porque é nome de aba da planilha", () => {
    // "Setembro26" é montado pelos doze capitalizados deste arquivo e
    // `ordemDaAba` o lê de volta. Entra no `nome` e sai no `nome`, sem passar
    // pelo dicionário: escrever "mês de " aqui deixa isto vermelho.
    for (const aba of ["Janeiro26", "Setembro26", "Dezembro27"]) {
      expect(classificarAba(aba)).toEqual({ tipo: "mes", nome: aba });
    }
    // E o agregado não carrega nome: não há nome de planilha para carregar.
    expect(Object.keys(classificarAba(ABA_TODOS))).toEqual(["tipo"]);
  });
});

describe("reaisParaUnidades", () => {
  it("usa 1u = R$ 100", () => {
    expect(reaisParaUnidades(250)).toBe(2.5);
    expect(reaisParaUnidades(-100)).toBe(-1);
    expect(reaisParaUnidades(0)).toBe(0);
  });
});

/**
 * O endereço público do site, conferido na borda (#210).
 *
 * Os dois erros abaixo cabem numa caixa de texto do painel da Vercel, e os
 * dois já estavam possíveis: a barra final saía calada como barra dupla no
 * sitemap, e o valor sem esquema matava o build de produção inteiro com uma
 * mensagem que não dizia qual variável estava errada.
 */
describe("o endereço do site", () => {
  const PADRAO = "https://geogetips.com";

  it("sem variável definida, cai no padrão", () => {
    expect(enderecoDoSite(undefined)).toBe(PADRAO);
    expect(enderecoDoSite("")).toBe(PADRAO);
    expect(enderecoDoSite("   ")).toBe(PADRAO);
  });

  it("o padrão é o domínio do site, e não um host da Vercel", () => {
    // Valia `https://geogetips.vercel.app`, que **não é** o projeto deste
    // repositório — ele é `geogetips-site.vercel.app` — e responde 404. Sem a
    // variável, o build escrevia canônico, og:image, robots e sitemap
    // apontando para um endereço que não existe, e passava calado: nada no
    // build busca o que ele declara (#281).
    //
    // A regra, e não só o valor: host da Vercel é por projeto e muda com o
    // projeto. O domínio é nosso, e é o canônico que o site publica.
    expect(enderecoDoSite(undefined)).not.toMatch(/vercel\.app/);
    expect(enderecoDoSite(undefined)).toBe("https://geogetips.com");
  });

  it("tira a barra final, que viraria barra dupla no sitemap", () => {
    expect(enderecoDoSite("https://geogetips.com/")).toBe("https://geogetips.com");
    expect(enderecoDoSite("https://geogetips.com///")).toBe("https://geogetips.com");
  });

  it("não mexe em quem já está certo", () => {
    expect(enderecoDoSite("https://geogetips.com")).toBe("https://geogetips.com");
  });

  it("recusa valor sem esquema, e a mensagem nomeia a variável", () => {
    // Antes isto era `Invalid URL` vindo do layout raiz, no meio da
    // prerenderização, sem dizer o que estava errado.
    expect(() => enderecoDoSite("geogetips.com")).toThrow(/NEXT_PUBLIC_SITE_URL/);
    // E mostra o valor que veio, para quem lê o log não ter de adivinhar.
    expect(() => enderecoDoSite("geogetips.com")).toThrow(/geogetips\.com/);
    /*
     * A mensagem **específica**, e não só o nome da variável.
     *
     * A bateria pegou isto: sem a conferência de esquema, `geogetips.com` cai
     * no `new URL`, que lança, e a mensagem genérica também nomeia a variável
     * — então uma asserção só por `NEXT_PUBLIC_SITE_URL` ficava verde com a
     * conferência removida.
     */
    expect(() => enderecoDoSite("geogetips.com")).toThrow(/começar com https/);
  });

  it("recusa esquema que não é http, mesmo quando o endereço parseia", () => {
    // `new URL("ftp://geogetips.com")` não lança. Quem recusa aqui é a
    // conferência de esquema, e este é o caso em que ela não tem substituto.
    expect(() => enderecoDoSite("ftp://geogetips.com")).toThrow(/começar com https/);
  });

  it("recusa endereço que não parseia", () => {
    expect(() => enderecoDoSite("https://")).toThrow(/NEXT_PUBLIC_SITE_URL/);
  });

  it("aceita http, que é o que um servidor local serve", () => {
    expect(enderecoDoSite("http://localhost:3000/")).toBe("http://localhost:3000");
  });

  it("espaço em volta não derruba nada", () => {
    expect(enderecoDoSite("  https://geogetips.com/  ")).toBe("https://geogetips.com");
  });
});

/**
 * O texto de cada arquivo rastreado de `src` e `scripts`, lido **uma vez** na
 * carga do módulo.
 *
 * ## O filtro de extensões, e por que é este
 *
 * Até a #309 a varredura passava também pelo `apps-script/`, e aceitava `.gs` e
 * `.html` por causa dele. As duas extensões saíram com o painel: medido, hoje
 * nenhum arquivo rastreado de `src` ou `scripts` as usa, e deixar o filtro
 * aceitando o que não existe faz o código mentir sobre o que varre.
 *
 * O `.md` entrou na mesma mudança: documentação é onde alguém cola uma URL
 * inteira sem pensar, e antes ela não era varrida.
 *
 * ## Por que é constante de módulo, e não varredura dentro do `it` (#651, #621)
 *
 * Porque dentro do `it` ela era paga **dentro do relógio da prova**, e o
 * `testTimeout` aqui é o padrão de cinco segundos — o `vitest.config.mts` não o
 * define. A #621 mediu-a a reprovar por tempo com a suíte inteira ao lado:
 * 1937 ms sozinha a frio contra 5340 ms acompanhada, sem o arquivo mudar.
 *
 * A #621 pediu que ficasse escrito quanto ela leva, e aqui está, medido em
 * 29/12/2026 nesta máquina, cinco repetições seguidas e com a lista inteira
 * lida: o `git ls-files src scripts` custou de **661 a 781 ms** e as leituras
 * dos 242 arquivos que ele devolveu, 2469 KiB ao todo, custaram de **80 a
 * 273 ms**. O preço é levantar o processo do git, e não o disco — por isso
 * encurtar a lista não era o conserto, e tirá-la do relógio é.
 *
 * Avaliada na carga, a varredura acontece fora do relógio de qualquer prova: o
 * tempo de importar não é cobrado por `testTimeout`. O que sobra dentro do `it`
 * é `matchAll` sobre texto já lido. É o conserto da #646, e o modelo está em
 * `src/lib/caminhos.test.ts`.
 *
 * O que isto **não** faz: baratear a rodada. O processo e as leituras continuam
 * a acontecer uma vez por rodada deste arquivo, e passam a ser pagos mesmo
 * quando a rodada filtra para uma prova só com `-t`. O que deixa de existir é a
 * cobrança contra os cinco segundos.
 */
const TEXTOS_RASTREADOS: ReadonlyMap<string, string> = new Map(
  execSync("git ls-files src scripts", { encoding: "utf8" })
    .split("\n")
    .filter((f) => /\.(ts|tsx|mjs|md)$/.test(f))
    .map((f) => [f, readFileSync(f, "utf8")])
);

/**
 * O ID da planilha tem uma fonte, e nenhum arquivo nomeia outra.
 *
 * Depois da #320 o `src/` tem **uma** fonte, e desde a #309 é a única: as duas
 * cópias datilografadas viviam no `apps-script/`, que era outro runtime, sem
 * bundler e sem import, e saiu com o painel-ponte.
 *
 * O que estava em jogo: o site pode somar uma planilha e publicar o link de
 * **outra**, em cinco superfícies, uma delas os termos de uso, onde a frase que
 * convida a conferir linha a linha é promessa jurídica. Isso continua valendo —
 * é por isso que a varredura deste arquivo ficou, mesmo sem cópia para comparar.
 *
 * ## A varredura passa sobre conjunto vazio, e é por isso que ela tem controle
 *
 * Medido, na mudança que apagou o painel:
 *
 * | | arquivos varridos | o regex casou |
 * | --- | --- | --- |
 * | antes (#309) | 186 | **1×**, em `apps-script/pagina.html` |
 * | depois | 177 | **0×** |
 *
 * Aquele único casamento era o que exercia a comparação. Sem ele, `estranhos`
 * fica vazio porque **nada foi examinado**, e não porque nada estava errado — as
 * três ocorrências de `spreadsheets/d/` que restam são interpoladas
 * (`${ID_DA_PLANILHA}`), e o regex, que cobra o ID literal, não casa nelas.
 *
 * Isso não é motivo para tirar a varredura: o dia em que alguém datilografar uma
 * URL é exatamente o dia em que ela serve. É motivo para ela provar que **sabe
 * achar** — e é o que o teste do meio faz, com uma URL forjada e o mesmo regex.
 */
describe("o ID da planilha tem uma fonte só", () => {
  it("o link publicado é derivado, não datilografado", () => {
    expect(PLANILHA_URL).toContain(ID_DA_PLANILHA);
    // E é o endereço de edição compartilhado, não o de exportação: quem clica
    // tem de cair na planilha que dá para ler linha a linha.
    expect(PLANILHA_URL).toBe(
      `https://docs.google.com/spreadsheets/d/${ID_DA_PLANILHA}/edit?usp=sharing`
    );
  });

  /**
   * O ID dentro de um endereço do Sheets.
   *
   * Um const, e não dois literais iguais, de propósito: o controle positivo e a
   * varredura têm de usar **o mesmo** regex. Com dois, o controle provaria uma
   * expressão e a varredura usaria outra, e um erro de digitação na segunda
   * passaria verde — que é o defeito exato que o controle existe para pegar.
   *
   * Sem a bandeira `g` aqui: `matchAll` exige, então cada uso faz a sua cópia
   * com `g`. Um regex global guarda `lastIndex` entre chamadas, e compartilhar
   * a instância entre dois testes faria o segundo começar do meio do texto.
   */
  const ID_NA_URL = /spreadsheets\/d\/([A-Za-z0-9_-]{20,})/;

  it("a varredura sabe achar um ID estranho quando existe um", () => {
    // CONTROLE POSITIVO, e ele não é cerimônia: o teste de baixo passa hoje
    // sobre conjunto VAZIO — ver a tabela no docblock do describe. Sem este,
    // um regex quebrado, uma lista de arquivos vazia ou um `matchAll` que
    // parasse de casar deixariam `estranhos` vazio e tudo verde.
    //
    // A URL é forjada aqui, e o ID dela não é o da planilha: é o único jeito de
    // exercer a comparação sem pôr uma planilha estranha num arquivo do
    // projeto, que é justamente o que a varredura proíbe.
    // A emenda com `+` não é estilo: sem ela, o literal inteiro ficaria neste
    // arquivo, que `TEXTOS_RASTREADOS` lê — e a varredura acusaria a própria
    // fixture do controle como planilha estranha. Medido: acusava mesmo,
    // `src/lib/constants.test.ts: 1zzz...`. Juntar no `+` deixa a fonte sem o
    // casamento e o valor em tempo de execução inteiro, que é o que importa.
    //
    // A alternativa seria excluir este arquivo da varredura, e ela é pior:
    // exceção por nome de arquivo é onde a próxima cópia de verdade se esconde.
    const forjado =
      "veja https://docs.google.com/spreadsheets/d/" +
      "1zzzzzzzzzzzzzzzzzzzzzzzzzzzzzz/edit";
    const achados = [...forjado.matchAll(new RegExp(ID_NA_URL, "g"))].map((m) => m[1]);

    expect(achados).toHaveLength(1);
    expect(achados[0]).not.toBe(ID_DA_PLANILHA);
  });

  it("nenhum arquivo do projeto nomeia uma planilha diferente", () => {
    // O sentido geral, que pega a próxima cópia antes de ela existir: recolhe
    // todo ID em forma de endereço do Sheets e cobra que seja o nosso. Quem lê
    // o disco é `TEXTOS_RASTREADOS`, no topo do arquivo, e a razão de ser ali
    // está escrita lá.
    expect(TEXTOS_RASTREADOS.size).toBeGreaterThan(50);

    const estranhos: string[] = [];
    for (const [arquivo, texto] of TEXTOS_RASTREADOS) {
      for (const achado of texto.matchAll(new RegExp(ID_NA_URL, "g"))) {
        if (achado[1] !== ID_DA_PLANILHA) estranhos.push(`${arquivo}: ${achado[1]}`);
      }
    }
    expect(estranhos).toEqual([]);
  });
});
