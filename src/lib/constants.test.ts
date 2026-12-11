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
 * As cópias do ID da planilha que não podem importar `ID_DA_PLANILHA`.
 *
 * Depois da #320 o `src/` tem **uma** fonte. O `apps-script/` tem duas cópias
 * datilografadas e não pode deixar de ter: é outro runtime, sem bundler e sem
 * import. É o mesmo caso da gêmea de `linhas.test.ts`, e a solução é a mesma —
 * enquanto for cópia, o que impede as duas de divergirem é esta leitura.
 *
 * O que estava em jogo: o site pode somar uma planilha e publicar o link de
 * **outra**, em cinco superfícies, uma delas os termos de uso, onde a frase que
 * convida a conferir linha a linha é promessa jurídica.
 */
describe("o ID da planilha tem uma fonte só", () => {
  /**
   * Cada cópia com **a âncora da linha que carrega o literal**, não uma menção
   * qualquer a planilha.
   *
   * A primeira versão desta trava usava uma âncora só, `/spreadsheets\/d\/|
   * PLANILHA_ID/`, e eu a testei: apagando a declaração do `Painel.gs` o
   * controle **não** disparou, porque `PLANILHA_ID` aparece mais duas vezes no
   * arquivo, nos usos. Quem reprovava era o `toContain`, dizendo "aponta para
   * outra planilha" — e não apontava para outra: tinha deixado de apontar para
   * alguma. Mensagem errada manda o leitor procurar no lugar errado.
   */
  const ARQUIVOS_DO_PAINEL = [
    { caminho: "apps-script/Painel.gs", ancora: /var PLANILHA_ID = "/ },
    { caminho: "apps-script/pagina.html", ancora: /spreadsheets\/d\// },
  ];

  it("o link publicado é derivado, não datilografado", () => {
    expect(PLANILHA_URL).toContain(ID_DA_PLANILHA);
    // E é o endereço de edição compartilhado, não o de exportação: quem clica
    // tem de cair na planilha que dá para ler linha a linha.
    expect(PLANILHA_URL).toBe(
      `https://docs.google.com/spreadsheets/d/${ID_DA_PLANILHA}/edit?usp=sharing`
    );
  });

  it("as duas cópias do painel-ponte nomeiam a mesma planilha", () => {
    for (const { caminho, ancora } of ARQUIVOS_DO_PAINEL) {
      const texto = readFileSync(caminho, "utf8");
      // Controle positivo primeiro: sem a linha que deveria carregar o ID, a
      // asserção de baixo passaria sobre nada — ou reprovaria dizendo a coisa
      // errada.
      expect(texto, `${caminho} deixou de declarar o ID da planilha`).toMatch(ancora);
      expect(texto, `${caminho} aponta para outra planilha`).toContain(ID_DA_PLANILHA);
    }
  });

  it("nenhum arquivo do projeto nomeia uma planilha diferente", () => {
    // O sentido geral, que pega a quinta cópia antes de ela existir. Varre o
    // que está no git e recolhe todo ID em forma de endereço do Sheets.
    const rastreados = execSync("git ls-files src apps-script scripts", {
      encoding: "utf8",
    })
      .split("\n")
      .filter((f) => /\.(ts|tsx|gs|html|mjs)$/.test(f));
    expect(rastreados.length).toBeGreaterThan(50);

    const estranhos: string[] = [];
    for (const arquivo of rastreados) {
      const texto = readFileSync(arquivo, "utf8");
      for (const achado of texto.matchAll(/spreadsheets\/d\/([A-Za-z0-9_-]{20,})/g)) {
        if (achado[1] !== ID_DA_PLANILHA) estranhos.push(`${arquivo}: ${achado[1]}`);
      }
    }
    expect(estranhos).toEqual([]);
  });
});
