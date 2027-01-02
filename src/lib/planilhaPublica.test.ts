import { afterEach, describe, expect, it, vi } from "vitest";
import { causaDaLeitura } from "./falhaDeLeitura";
import {
  detalheDoErro,
  formatoDaColunaData,
  lerAbaPublica,
  pertenceAoMes,
} from "./planilhaPublica";

/**
 * A leitura pública não erra em aba inexistente: o gviz devolve a primeira aba
 * da planilha no lugar. `pertenceAoMes` é o que separa a aba pedida dessa
 * aba-fallback, e um engano aqui faz um mês inteiro sumir ou aparecer em dobro.
 */

/**
 * As duas formas de planilha que este projeto já leu, e a razão de os casos
 * rodarem duas vezes.
 *
 * `antiga` é a de até a #186: coluna A de enfeite, DATA na B. `atual` é a de
 * depois da faxina: tabela encostada na coluna A, DATA na A. Enquanto o teste
 * descrevia só a antiga, ele passava verde com a leitura recusando as seis
 * abas da planilha real — a suite dizia que estava tudo bem porque não
 * conhecia a planilha que estava no ar.
 */
const FORMAS = [
  {
    nome: "atual (DATA na A)",
    coluna: 0,
    linha: (data: string) => [data, "Futebol", "Adm", "A x B"],
    cabecalho: '"DATA","ESPORTE"',
  },
  {
    nome: "antiga (DATA na B)",
    coluna: 1,
    linha: (data: string) => ["", data, "Futebol", "Adm", "A x B"],
    cabecalho: '"","DATA","ESPORTE"',
  },
] as const;

describe.each(FORMAS)("pertenceAoMes, planilha $nome", ({ coluna, linha }) => {
  /** O mesmo caso de sempre, só dizendo em que coluna está a data. */
  const pertence = (linhas: string[][], mes: number, ano2: number) =>
    pertenceAoMes(linhas, mes, ano2, coluna);

  it("reconhece a aba pelo mês das datas", () => {
    const linhas = [linha("01/10/2026"), linha("02/10/2026")];
    expect(pertence(linhas, 10, 26)).toBe(true);
    expect(pertence(linhas, 9, 26)).toBe(false);
  });

  // A aba guarda aposta de longo prazo com a data do evento. Olhando só a
  // primeira linha, Outubro26 que começasse por um campeão de dezembro seria
  // dada como inexistente, e o mês sumiria do site.
  it("não se engana com uma aposta de longo prazo na primeira linha", () => {
    const linhas = [linha("20/12/2026"), linha("01/10/2026"), linha("01/10/2026")];
    expect(pertence(linhas, 10, 26)).toBe(true);
  });

  // Nos primeiros dias do mês a aba tem poucas linhas, e as de longo prazo
  // podem ser a maioria. Elas não votam: contando, o mês sumia do site pelo
  // motivo contrário.
  it("aceita a aba em que as de longo prazo são a maioria", () => {
    const linhas = [linha("01/10/2026"), linha("15/12/2026"), linha("20/12/2026")];
    expect(pertence(linhas, 10, 26)).toBe(true);
  });

  it("recusa a aba que só tem aposta de mês que ainda vem", () => {
    // Sem nenhuma linha do próprio mês, não dá para afirmar que a aba é a certa.
    expect(pertence([linha("20/12/2026")], 10, 26)).toBe(false);
  });

  it("continua recusando a aba-fallback, que é quase toda de outro mês", () => {
    const setembro = [linha("30/09/2026"), linha("30/09/2026"), linha("05/10/2026")];
    expect(pertence(setembro, 10, 26)).toBe(false);
  });

  it("confere o ano junto com o mês", () => {
    expect(pertence([linha("01/10/2025")], 10, 26)).toBe(false);
  });

  it("recusa a aba sem nenhuma data legível", () => {
    expect(pertence([linha(""), linha("—")], 10, 26)).toBe(false);
  });

  // O defeito de 02/12/2026, em uma linha: apontada para a coluna errada, a
  // conferência recusa a aba certa. É o que mantinha o site sem mês nenhum.
  it("recusa a aba certa se a apontarem para a coluna errada", () => {
    const linhas = [linha("01/10/2026"), linha("02/10/2026")];
    expect(pertenceAoMes(linhas, 10, 26, coluna === 0 ? 1 : 0)).toBe(false);
  });

  it("recusa sem estourar quando a coluna não existe na linha", () => {
    expect(pertenceAoMes([linha("01/10/2026")], 10, 26, 99)).toBe(false);
  });
});

/**
 * As três causas de uma leitura não dar certo são coisas diferentes, e
 * devolver `null` para as três foi o que permitiu ao site acusar a causa
 * errada: em 01/10/2026 o antivírus interceptou o HTTPS e a tela mandou
 * conferir o compartilhamento de uma planilha que estava pública.
 */
describe("lerAbaPublica", () => {
  const PLANILHA = "planilha-de-teste";
  // O cabeçalho que a planilha tem hoje: tabela na coluna A.
  const CABECALHO = '"DATA","ESPORTE"';
  const OUTUBRO = `${CABECALHO}\n"05/10/2026","Futebol"`;
  // E o de antes da faxina, que a leitura tem de continuar entendendo.
  const OUTUBRO_ANTIGO = '"","DATA","ESPORTE"\n"","05/10/2026","Futebol"';

  /*
   * Um cabeçalho COMPLETO, com as oito obrigatórias e uma de stake.
   *
   * Os dois de cima não têm: com DATA e ESPORTE só, o `localizarCabecalho`
   * não reconhece cabeçalho nenhum e a leitura cai no caminho antigo. É por
   * isso que eles continuaram passando quando a #207 mudou a regra — e é
   * justamente por isso que a linha de enfeite precisa de fixture própria.
   */
  const COLUNAS =
    '"DATA","ESPORTE","ADM","PARTIDA","TIP","CASA","ODD","RESULTADO","STAKE_U"';
  const APOSTA =
    '"05/10/2026","Futebol","Marcelo","A x B","Over 2.5","Bet365","1,85","GREEN","2"';
  const COMPLETO = `${COLUNAS}\n${APOSTA}`;
  // O que o gviz devolve quando a aba tem um título antes da tabela: ele
  // rotula as colunas com o enfeite, e o cabeçalho de verdade desce.
  const COM_ENFEITE = `"Resultados do GeogeTips",,,,,,,,\n${COLUNAS}\n${APOSTA}`;

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /** Põe no lugar do fetch uma resposta pronta, ou um erro de rede. */
  function comResposta(r: { ok: boolean; status?: number; corpo?: string } | Error) {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        if (r instanceof Error) throw r;
        return {
          ok: r.ok,
          status: r.status ?? (r.ok ? 200 : 500),
          text: async () => r.corpo ?? "",
        } as Response;
      })
    );
  }

  it("devolve as linhas quando a aba é a pedida", async () => {
    comResposta({ ok: true, corpo: OUTUBRO });
    const r = await lerAbaPublica(PLANILHA, "Outubro26", { mes: 10, ano2: 26 });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.aba).toBe("Outubro26");
      expect(r.linhas).toHaveLength(1);
    }
  });

  // A planilha mudou de forma uma vez e vai mudar de novo; a leitura segue as
  // duas sem ninguém combinar com ela.
  /*
   * A assimetria que a #207 fechou.
   *
   * O caminho com credencial procurava o cabeçalho nas dez primeiras linhas;
   * este fixava a linha 0. E é **este** que roda em produção, onde não há
   * credencial — a tolerância morava no caminho que o site não usa no ar.
   */
  it("acha o cabeçalho mesmo com uma linha de enfeite antes dele", async () => {
    comResposta({ ok: true, corpo: COM_ENFEITE });
    const r = await lerAbaPublica(PLANILHA, "Outubro26", { mes: 10, ano2: 26 });
    expect(r.ok).toBe(true);
    if (r.ok) {
      // O cabeçalho é o de verdade, e não o enfeite que o gviz rotulou.
      expect(r.cabecalho).toContain("RESULTADO");
      expect(r.cabecalho[0]).toBe("DATA");
      // E a aposta não virou cabeçalho nem se perdeu no corte.
      expect(r.linhas).toHaveLength(1);
      expect(r.linhas[0][0]).toBe("05/10/2026");
    }
  });

  it("com a aba limpa, a leitura não muda em nada", async () => {
    comResposta({ ok: true, corpo: COMPLETO });
    const r = await lerAbaPublica(PLANILHA, "Outubro26", { mes: 10, ano2: 26 });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.cabecalho[0]).toBe("DATA");
      expect(r.linhas).toHaveLength(1);
      expect(r.linhas[0][0]).toBe("05/10/2026");
    }
  });

  // Pular mais do que o cabeçalho descartaria apostas reais, e já aconteceu
  // uma vez. O corte é onde o cabeçalho está, nunca um número combinado.
  it("não corta aposta nenhuma ao pular o enfeite", async () => {
    const tres = `"Resultados",,,,,,,,\n${COLUNAS}\n${APOSTA}\n${APOSTA}\n${APOSTA}`;
    comResposta({ ok: true, corpo: tres });
    const r = await lerAbaPublica(PLANILHA, "Outubro26");
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.linhas).toHaveLength(3);
  });

  // A conferência de mês lê a DATA pelo cabeçalho (#197). Com o enfeite, ela
  // precisa ler o cabeçalho certo — senão a aba some da lista em silêncio.
  it("a conferência de mês usa o cabeçalho achado, e não o enfeite", async () => {
    comResposta({ ok: true, corpo: COM_ENFEITE });
    const fora = await lerAbaPublica(PLANILHA, "Novembro26", { mes: 11, ano2: 26 });
    expect(fora.ok).toBe(false);
    if (!fora.ok) expect(fora.motivo).toBe("outro-mes");

    comResposta({ ok: true, corpo: COM_ENFEITE });
    const dentro = await lerAbaPublica(PLANILHA, "Outubro26", { mes: 10, ano2: 26 });
    expect(dentro.ok).toBe(true);
  });

  it("devolve as linhas também na forma antiga, com a coluna A de enfeite", async () => {
    comResposta({ ok: true, corpo: OUTUBRO_ANTIGO });
    const r = await lerAbaPublica(PLANILHA, "Outubro26", { mes: 10, ano2: 26 });
    expect(r.ok).toBe(true);
  });

  /*
   * Aba sem DATA no cabeçalho passa a conferência de mês, de propósito.
   *
   * "outro-mes" é a única das três falhas que afirma algo sobre a aba, e com
   * ela o mês sai da lista sem dizer por quê. Quem recusa um cabeçalho que não
   * dá para ler é o `mapaDeCabecalho`, depois, com a mensagem certa.
   */
  it("não chama de 'outro mês' a aba cujo cabeçalho não tem DATA", async () => {
    comResposta({ ok: true, corpo: '"QUANDO","ESPORTE"\n"05/10/2026","Futebol"' });
    const r = await lerAbaPublica(PLANILHA, "Outubro26", { mes: 10, ano2: 26 });
    expect(r.ok).toBe(true);
  });

  it("chama de 'não pública' o corpo em HTML, e só ele", async () => {
    // O gviz devolve a página de login em HTML quando a planilha é privada.
    comResposta({ ok: true, corpo: "<!DOCTYPE html><html><body>Entrar</body></html>" });
    const r = await lerAbaPublica(PLANILHA, "Outubro26");
    expect(r).toEqual({ ok: false, motivo: "nao-publica" });
  });

  it("chama de 'outro mês' a aba-fallback, que é resposta sobre a aba", async () => {
    // Pedimos novembro e o gviz devolveu a primeira aba, que é de outubro.
    comResposta({ ok: true, corpo: OUTUBRO });
    const r = await lerAbaPublica(PLANILHA, "Novembro26", { mes: 11, ano2: 26 });
    expect(r).toEqual({ ok: false, motivo: "outro-mes" });
  });

  it("chama de falha o HTTP ruim, e guarda o status", async () => {
    comResposta({ ok: false, status: 429 });
    const r = await lerAbaPublica(PLANILHA, "Outubro26");
    expect(r).toEqual({ ok: false, motivo: "falhou", detalhe: "HTTP 429" });
  });

  it("não deixa o erro de rede escapar: ele vira falha com a causa", async () => {
    // O caso de 01/10/2026, em uma linha de teste.
    comResposta(new Error("unable to verify the first certificate"));
    const r = await lerAbaPublica(PLANILHA, "Outubro26");
    expect(r).toEqual({
      ok: false,
      motivo: "falhou",
      detalhe: "unable to verify the first certificate",
    });
  });

  it("a causa do erro de rede chega ao detalhe, e não só o embrulho", async () => {
    // A ligação entre o formatador e quem o chama. Sem esta prova, trocar o
    // `detalheDoErro` do `catch` de volta por `erro.message` passaria verde:
    // as provas do formatador o chamam diretamente (#683).
    comResposta(
      new TypeError("fetch failed", {
        cause: Object.assign(new Error("read ECONNRESET"), { code: "ECONNRESET" }),
      })
    );
    const r = await lerAbaPublica(PLANILHA, "Julho26");
    expect(r).toEqual({
      ok: false,
      motivo: "falhou",
      detalhe: "fetch failed <- read ECONNRESET [ECONNRESET]",
    });
  });

  it("não confunde falha de rede com aba inexistente", async () => {
    // A distinção que o `catch { return false }` apagava.
    comResposta(new Error("getaddrinfo ENOTFOUND"));
    const r = await lerAbaPublica(PLANILHA, "Novembro26", { mes: 11, ano2: 26 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.motivo).not.toBe("outro-mes");
  });
});

/**
 * O ID vai codificado na URL do gviz.
 *
 * Era a terceira falha da #331, e a cerca da #331 está em dois lugares de
 * propósito: `idDePlanilha` (`src/lib/sheets.ts`) recusa o que não tem forma de
 * ID, e `urlCsvDaAba` codifica. Esta prova é da segunda metade, porque
 * `urlCsvDaAba` é exportada por módulo próprio e não tem como saber por onde o
 * valor passou — quem chamar `lerAbaPublica` direto não passa pela peneira.
 *
 * A função não é exportada, então a prova vem pelo endereço que o `fetch`
 * recebeu. É o que importa: o que a prova precisa afirmar é o que sai no
 * pedido, não a forma de um texto interno.
 */
describe("o endereço do gviz", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /** Guarda o endereço que o `fetch` recebeu, sem se importar com a resposta. */
  function comCaptura(): string[] {
    const enderecos: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: unknown) => {
        enderecos.push(String(url));
        return { ok: true, status: 200, text: async () => "" } as Response;
      })
    );
    return enderecos;
  }

  it("o ID vai codificado, e não cru", async () => {
    const enderecos = comCaptura();
    await lerAbaPublica("id com espaço/e barra", "Outubro26");

    expect(enderecos, "o fetch não foi chamado: a prova não mediu nada").toHaveLength(1);
    expect(
      enderecos[0],
      "ID cru na URL: espaço e barra no caminho fazem o gviz responder HTML, e a tela acusa que a planilha não está compartilhada"
    ).not.toContain("id com espaço");
    expect(enderecos[0]).toContain("id%20com%20espa");
  });

  it("ID válido atravessa sem mudança: a cerca não conserta nada à toa", () => {
    // Letra, dígito, `-` e `_` não têm o que codificar. Se isto reprovasse, a
    // cerca estaria reescrevendo ID bom — e aí o site leria outra planilha.
    const enderecos = comCaptura();
    const id = "1wIU_abc-DEF123456789xyz";
    return lerAbaPublica(id, "Outubro26").then(() => {
      expect(enderecos[0]).toContain(`/${id}/gviz/`);
    });
  });

  it("o nome da aba continua codificado", async () => {
    const enderecos = comCaptura();
    await lerAbaPublica("1wIU_abc-DEF123456789xyz", "Abril 26");
    expect(enderecos[0]).toContain("sheet=Abril%2026");
  });
});

/**
 * A ordem da coluna DATA, e o motivo que ela produz (#328).
 *
 * Existe porque a regex de `pertenceAoMes` **não afirma o formato**:
 * `DD/MM/YYYY` e `MM/DD/YYYY` casam a mesma regex, e `03/09/2026` passa nas
 * duas leituras. Com o locale do documento virado, a aba era recusada e o site
 * a dava por **inexistente** — acusando a planilha de não ter o mês quando o
 * problema é o locale.
 */
describe("formatoDaColunaData", () => {
  /** Linhas com a data na coluna 0, que é a forma da planilha de hoje. */
  function comDatas(...datas: string[]): string[][] {
    return datas.map((d) => [d, "Basquete", "Adm", "A x B"]);
  }

  it("dia maior que 12 na primeira posição decide: dia-primeiro", () => {
    expect(formatoDaColunaData(comDatas("13/09/2026", "03/09/2026"), 0)).toBe(
      "dia-primeiro"
    );
  });

  it("dia maior que 12 na segunda posição decide: mes-primeiro", () => {
    expect(formatoDaColunaData(comDatas("09/13/2026", "03/09/2026"), 0)).toBe(
      "mes-primeiro"
    );
  });

  it("sem nenhuma linha decisiva é ambíguo, e ambíguo não é falha", () => {
    // Começo de mês: todas as linhas de dia até 12. Tratar isto como erro faria
    // o começo de todo mês acusar defeito.
    expect(formatoDaColunaData(comDatas("03/09/2026", "11/09/2026"), 0)).toBe("ambiguo");
  });

  it("prova das duas é misturado, e não uma das duas", () => {
    // Encaixar isto em mes-primeiro seria afirmar uma ordem que a coluna não
    // tem. Acontece quando alguém edita linha à mão com outro locale.
    expect(formatoDaColunaData(comDatas("13/09/2026", "09/13/2026"), 0)).toBe(
      "misturado"
    );
  });

  it("linha que não casa a forma não vota, e não derruba o veredicto", () => {
    expect(
      formatoDaColunaData(comDatas("", "sem data", "2026-09-13", "13/09/2026"), 0)
    ).toBe("dia-primeiro");
  });

  it("lista vazia é ambíguo: não há do que concluir", () => {
    expect(formatoDaColunaData([], 0)).toBe("ambiguo");
  });

  it("lê a coluna que lhe dizem, e não a primeira", () => {
    // A planilha antiga tinha a DATA na coluna B. Fixar a 0 aqui repetiria o
    // último leitor posicional que a #192 tirou do projeto.
    const linhas = [["", "09/13/2026", "Basquete"]];
    expect(formatoDaColunaData(linhas, 1)).toBe("mes-primeiro");
    expect(formatoDaColunaData(linhas, 0)).toBe("ambiguo");
  });
});

describe("a leitura pública acusa a data trocada pelo nome dela", () => {
  const COLUNAS =
    '"DATA","ESPORTE","ADM","PARTIDA","TIP","CASA","STAKE_U","ODD","RESULTADO","LUCRO_U"';

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function comCsv(corpo: string): string[] {
    const avisos: string[] = [];
    vi.spyOn(console, "warn").mockImplementation((...partes) => {
      avisos.push(partes.join(" "));
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: true, status: 200, text: async () => corpo }) as Response)
    );
    return avisos;
  }

  it("MM/DD/YYYY vira data-trocada, e NÃO outro-mes", async () => {
    // É o defeito inteiro numa asserção: outro-mes é a única das falhas que
    // **afirma** algo sobre a aba, e afirmava errado — a aba existe e foi lida.
    const avisos = comCsv(
      `${COLUNAS}\n"09/13/2026","Basquete","Adm","A x B","t","c","1","2","Green","1"`
    );
    const r = await lerAbaPublica("1wIU_abc-DEF123456789xyz", "Setembro26", {
      mes: 9,
      ano2: 26,
    });

    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.motivo, "acusou a aba de não existir").not.toBe("outro-mes");
      expect(r.motivo).toBe("data-trocada");
    }
    expect(avisos.join(" "), "o log tem de nomear a causa de verdade").toContain(
      "locale"
    );
  });

  it("DD/MM/YYYY do mês pedido passa, calado", async () => {
    const avisos = comCsv(
      `${COLUNAS}\n"13/09/2026","Basquete","Adm","A x B","t","c","1","2","Green","1"`
    );
    const r = await lerAbaPublica("1wIU_abc-DEF123456789xyz", "Setembro26", {
      mes: 9,
      ano2: 26,
    });

    expect(r.ok, "recusou aba que estava certa").toBe(true);
    expect(avisos).toEqual([]);
  });

  it("a tela recebe a frase de cabeçalho, e não a de mês ausente", () => {
    // A decisão está escrita em `causaDaLeitura`: "Its columns are not in a
    // shape the site can read" é exata para coluna DATA em MM/DD/YYYY. O que
    // ela NÃO pode virar é mes-ausente, que diria que a planilha não tem o mês.
    expect(causaDaLeitura("data-trocada", "Setembro26")).toEqual({ causa: "cabecalho" });
    expect(causaDaLeitura("data-trocada", "Setembro26").causa).not.toBe("mes-ausente");
  });
});

describe("detalheDoErro", () => {
  /** Erro com `code`, como o Node os monta. */
  function comCodigo(mensagem: string, code: string) {
    return Object.assign(new Error(mensagem), { code });
  }

  it("devolve a mensagem quando não há causa", () => {
    expect(detalheDoErro(new Error("deu ruim"))).toBe("deu ruim");
  });

  it("traz a causa, que é onde o erro de rede mora", () => {
    // A forma exata que o `fetch` do Node monta: o embrulho não diz nada, e o
    // que interessa está um nível abaixo. Era isto que se perdia (#683).
    const erro = new TypeError("fetch failed", {
      cause: comCodigo("getaddrinfo ENOTFOUND docs.google.com", "ENOTFOUND"),
    });
    expect(detalheDoErro(erro)).toBe(
      "fetch failed <- getaddrinfo ENOTFOUND docs.google.com [ENOTFOUND]"
    );
  });

  it("abre o AggregateError, que é o que vem de vários endereços", () => {
    const erro = new TypeError("fetch failed", {
      cause: new AggregateError(
        [
          comCodigo("connect ECONNREFUSED 1.2.3.4:443", "ECONNREFUSED"),
          comCodigo("connect ECONNREFUSED [::1]:443", "ECONNREFUSED"),
        ],
        ""
      ),
    });
    const frase = detalheDoErro(erro);
    expect(frase).toContain("1.2.3.4");
    expect(frase).toContain("[::1]");
  });

  it("não repete o mesmo erro dentro do AggregateError", () => {
    // O Node repete a mesma mensagem por endereço quando a falha é igual nos
    // dois. Repeti-la só faz a linha de log crescer sem dizer mais nada.
    const igual = () => comCodigo("connect ETIMEDOUT", "ETIMEDOUT");
    const erro = new AggregateError([igual(), igual(), igual()], "");
    expect(detalheDoErro(erro)).toBe("connect ETIMEDOUT [ETIMEDOUT]");
  });

  it("para na cadeia funda, e não entra em laço na circular", () => {
    let fundo: Error = new Error("elo 9");
    for (let i = 8; i >= 1; i--) {
      fundo = new Error(`elo ${i}`, { cause: fundo });
    }
    expect(detalheDoErro(fundo).split(" <- ")).toHaveLength(4);

    const a = new Error("a");
    const b = new Error("b", { cause: a });
    (a as { cause?: unknown }).cause = b;
    expect(detalheDoErro(a)).toBe("a <- b");
  });

  it("o que não é Error continua a virar texto", () => {
    expect(detalheDoErro("só uma string")).toBe("só uma string");
    expect(detalheDoErro(undefined)).toBe("undefined");
  });
});
