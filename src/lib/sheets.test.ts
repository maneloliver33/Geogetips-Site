import { afterEach, describe, expect, it, vi } from "vitest";

import { ID_DA_PLANILHA } from "./constants";
import { FalhaDeLeitura } from "./falhaDeLeitura";
import type { MapaDeColunas } from "./linhas";
import { bandeiraLigada } from "./bandeiras";
import {
  USANDO_MOCK,
  avisarSeOLucroNaoVemDaPlanilha,
  descobrirAbas,
  idDePlanilha,
  linhasParaBets,
  modoDemonstracao,
  ordenarApostas,
  parseCurrency,
  parseOdd,
  parseResultado,
  soAsDeMes,
  sondarAba,
} from "./sheets";
import type { LeituraPublica } from "./planilhaPublica";

/**
 * A leitura da planilha: descobrir as abas e sondar cada uma.
 *
 * O parsing e a ordenação saíram deste arquivo junto com o código. Eles moram
 * em `linhas.ts` desde que precisaram rodar fora do Next — o painel-ponte do
 * Apps Script compilava aquele arquivo, e `sheets.ts` carrega googleapis e
 * node:fs. O painel saiu na #309, e a separação fica: função pura se testa sem
 * planilha, sem credencial e sem rede, e é por isso que os testes de parsing
 * moram lá. Aqui ficam os que precisam falsear a **leitura**: um `vi.fn` no
 * lugar do leitor público, devolvendo respostas na ordem e contando as
 * chamadas. Não é `fetch` falso — é o leitor, que é justamente o que dispensa
 * o `fetch`.
 *
 * Os testes de cada um moram ao lado do seu código, que é a regra do
 * `AGENTS.md`. Aqui ficou o que é de `sheets.ts` mesmo.
 */

/**
 * A reexportação, e só ela.
 *
 * Meio projeto importa os cinco parsers de `./sheets`, não de `./linhas`, e o
 * que sustenta esses imports é um bloco `export { ... } from "./linhas"` em
 * `sheets.ts`. Apagar uma linha dele não derrubaria teste de parsing nenhum,
 * porque o parsing é conferido em `linhas.test.ts`, do outro caminho.
 *
 * O que prende o caminho é o `import` lá em cima: sem a reexportação ele nem
 * compila. A asserção abaixo existe para esse import ter uso — o valor dela é
 * o caminho, e não o comportamento.
 */
describe("o que sheets.ts reexporta de linhas.ts", () => {
  it("entrega os cinco pelo caminho antigo", () => {
    for (const f of [
      parseCurrency,
      parseOdd,
      parseResultado,
      linhasParaBets,
      ordenarApostas,
    ]) {
      expect(typeof f).toBe("function");
    }
  });
});

describe("descobrirAbas", () => {
  const HOJE = new Date("2026-09-14T12:00:00Z");

  /** Sondagem falsa: existe só o que estiver nesta lista. */
  function comAbas(existentes: string[]) {
    const vistas: string[] = [];
    const sondar = async (aba: string) => {
      vistas.push(aba);
      return existentes.includes(aba);
    };
    return { sondar, vistas };
  }

  it("encontra todos os meses seguidos, sem teto fixo", async () => {
    // O grupo começou em agosto de 2025: são catorze meses. A versão anterior
    // sondava dezoito fixos e, a partir de fevereiro de 2027, teria deixado o
    // mês mais antigo cair fora da janela sem avisar ninguém.
    const meses = [
      "Setembro26",
      "Agosto26",
      "Julho26",
      "Junho26",
      "Maio26",
      "Abril26",
      "Março26",
      "Fevereiro26",
      "Janeiro26",
      "Dezembro25",
      "Novembro25",
      "Outubro25",
      "Setembro25",
      "Agosto25",
    ];
    const { sondar } = comAbas(meses);
    expect(await descobrirAbas(sondar, HOJE)).toEqual(meses);
  });

  it("não perde o histórico quando passa de dezoito meses", async () => {
    // O caso que a #10 descreve: com dois anos de planilha, o teto antigo
    // cortava os seis meses mais antigos.
    // Vinte e quatro meses seguidos, contados para trás a partir de setembro
    // de 2026 — que é onde o relógio deste teste está.
    const vinteEQuatro = [
      "Setembro26",
      "Agosto26",
      "Julho26",
      "Junho26",
      "Maio26",
      "Abril26",
      "Março26",
      "Fevereiro26",
      "Janeiro26",
      "Dezembro25",
      "Novembro25",
      "Outubro25",
      "Setembro25",
      "Agosto25",
      "Julho25",
      "Junho25",
      "Maio25",
      "Abril25",
      "Março25",
      "Fevereiro25",
      "Janeiro25",
      "Dezembro24",
      "Novembro24",
      "Outubro24",
    ];
    const { sondar } = comAbas(vinteEQuatro);
    const achadas = await descobrirAbas(sondar, HOJE);
    expect(achadas).toEqual(vinteEQuatro);
  });

  it("para depois de três meses vazios seguidos", async () => {
    const { sondar, vistas } = comAbas(["Setembro26", "Agosto26"]);
    expect(await descobrirAbas(sondar, HOJE)).toEqual(["Setembro26", "Agosto26"]);
    // Sondou o lote inteiro em paralelo, mas parou de aceitar no terceiro
    // vazio: não saiu varrendo dez anos para trás.
    expect(vistas.length).toBeLessThanOrEqual(12);
  });

  it("atravessa um buraco de um mês só", async () => {
    // Mês sem aposta nenhuma não pode cortar o histórico no meio.
    const { sondar } = comAbas(["Setembro26", "Julho26", "Junho26"]);
    expect(await descobrirAbas(sondar, HOJE)).toEqual([
      "Setembro26",
      "Julho26",
      "Junho26",
    ]);
  });

  it("aguenta o mês atual ainda não existir", async () => {
    // Nos primeiros dias do mês a aba nova às vezes ainda não foi criada.
    const { sondar } = comAbas(["Agosto26", "Julho26"]);
    expect(await descobrirAbas(sondar, HOJE)).toEqual(["Agosto26", "Julho26"]);
  });

  it("devolve lista vazia quando não existe aba nenhuma", async () => {
    const { sondar } = comAbas([]);
    expect(await descobrirAbas(sondar, HOJE)).toEqual([]);
  });

  it("não varre para sempre se a sondagem disser sim para tudo", async () => {
    // Trava de segurança: sondagem quebrada não pode virar varredura infinita.
    const vistas: string[] = [];
    const sondar = async (aba: string) => {
      vistas.push(aba);
      return true;
    };
    const achadas = await descobrirAbas(sondar, HOJE);
    expect(achadas).toHaveLength(120);
    expect(vistas).toHaveLength(120);
  });

  it("atravessa a pausa do grupo e acha o histórico atrás dela", async () => {
    // O grupo parou de registrar em setembro de 2026. Em 01/12 os três
    // primeiros passos são vazios — dezembro, novembro e outubro — e o corte
    // disparava antes de setembro ser sondado: a planilha inteira sumia e a
    // tela acusava o compartilhamento de uma planilha que está pública.
    const meses = ["Setembro26", "Agosto26", "Julho26", "Junho26", "Maio26", "Abril26"];
    const { sondar } = comAbas(meses);
    const primeiroDeDezembro = new Date("2026-12-01T12:00:00Z");
    expect(await descobrirAbas(sondar, primeiroDeDezembro)).toEqual(meses);
  });

  it("aguenta a pausa crescer sem perder o histórico", async () => {
    // A mesma planilha três meses depois. Enquanto não nascer aba nova, o
    // buraco da frente só aumenta, e ele não pode cortar o que está atrás.
    const meses = ["Setembro26", "Agosto26"];
    const { sondar } = comAbas(meses);
    const marco = new Date("2027-03-01T12:00:00Z");
    expect(await descobrirAbas(sondar, marco)).toEqual(meses);
  });

  it("não varre o histórico inteiro quando não existe aba nenhuma", async () => {
    // Contrapeso do caso acima: tolerar o buraco da frente não pode virar
    // licença para sondar dez anos toda vez que a planilha não responde.
    const { sondar, vistas } = comAbas([]);
    expect(await descobrirAbas(sondar, HOJE)).toEqual([]);
    expect(vistas.length).toBeLessThanOrEqual(12);
  });

  it("deixa a falha de leitura subir em vez de engolir a aba", async () => {
    // O ponto do conserto: sondagem que falha não pode virar "mês vazio". Se
    // virasse, três delas seguidas truncariam o histórico em silêncio.
    const sondar = async (aba: string) => {
      if (aba === "Julho26") throw new Error("Não foi possível ler a planilha agora.");
      return ["Setembro26", "Agosto26"].includes(aba);
    };
    await expect(descobrirAbas(sondar, HOJE)).rejects.toThrow(
      "Não foi possível ler a planilha agora."
    );
  });
});

/**
 * A política da sondagem: o que é resposta definitiva sobre a aba, o que é
 * oscilação que merece outra tentativa, e o que vira erro.
 *
 * Em 01/10/2026 um `catch { return false }` transformou certificado recusado
 * em "a aba não existe", e a tela mandou conferir o compartilhamento de uma
 * planilha que estava pública. Estes testes são o que impede a volta disso.
 */
describe("sondarAba", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  /** Um leitor falso que devolve as respostas na ordem, e conta as chamadas. */
  function leitor(...respostas: LeituraPublica[]) {
    let i = 0;
    const ler = vi.fn(async () => respostas[Math.min(i++, respostas.length - 1)]);
    return ler;
  }

  /**
   * Espera falsa que anota o que lhe pediram e devolve na hora.
   *
   * Sem ela a prova teria de dormir 1,75s por sondagem condenada — e, pior,
   * teria de presumir que a espera aconteceu em vez de a medir (#681).
   */
  function espera() {
    const ms: number[] = [];
    const esperar = async (quanto: number) => {
      ms.push(quanto);
    };
    return { esperar, ms };
  }

  const COM_LINHA: LeituraPublica = {
    ok: true,
    aba: "Setembro26",
    linhas: [["", "03/09/2026"]],
    cabecalho: [],
  };

  it("diz que existe quando a aba volta com linha", async () => {
    const ler = leitor(COM_LINHA);
    expect(await sondarAba("Setembro26", ler)).toBe(true);
    expect(ler).toHaveBeenCalledTimes(1);
  });

  it("diz que não existe quando veio a aba-fallback, e não repete", async () => {
    // "outro-mes" é resposta definitiva sobre a aba: repetir é requisição à toa.
    const ler = leitor({ ok: false, motivo: "outro-mes" });
    expect(await sondarAba("Novembro26", ler)).toBe(false);
    expect(ler).toHaveBeenCalledTimes(1);
  });

  it("engole a oscilação: falha seguida de sucesso não vira erro", async () => {
    const ler = leitor({ ok: false, motivo: "falhou", detalhe: "HTTP 429" }, COM_LINHA);
    const { esperar, ms } = espera();
    expect(await sondarAba("Setembro26", ler, esperar)).toBe(true);
    expect(ler).toHaveBeenCalledTimes(2);
    // E esperou antes de repetir. Era aqui que estava o defeito da #681: as
    // duas chamadas saíam no mesmo instante, e `fetch failed` não passa por
    // isso — a segunda encontra a mesma conexão derrubada que matou a primeira.
    expect(ms).toEqual([250]);
  });

  it("espaça as tentativas, dobrando a espera a cada uma", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const ler = leitor({ ok: false, motivo: "falhou", detalhe: "fetch failed" });
    const { esperar, ms } = espera();
    await expect(sondarAba("Novembro26", ler, esperar)).rejects.toThrow(FalhaDeLeitura);
    expect(ler).toHaveBeenCalledTimes(4);
    // Três esperas para quatro tentativas: não se espera antes da primeira nem
    // depois da última, que é quando já se desistiu.
    expect(ms).toEqual([250, 500, 1000]);
  });

  it("não espera quando a resposta é definitiva", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    // As duas saídas curtas. Sem esta prova, espaçar tentativas poria 1,75s de
    // espera em cada aba de uma planilha não compartilhada — dezenas de
    // segundos para dizer o que se sabia à primeira.
    const outroMes = espera();
    await sondarAba(
      "Novembro26",
      leitor({ ok: false, motivo: "outro-mes" }),
      outroMes.esperar
    );
    expect(outroMes.ms).toEqual([]);

    const naoPublica = espera();
    await sondarAba(
      "Setembro26",
      leitor({ ok: false, motivo: "nao-publica" }),
      naoPublica.esperar
    ).catch(() => {});
    expect(naoPublica.ms).toEqual([]);
  });

  it("lança quando a falha sobrevive às tentativas, sem citar compartilhamento", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const ler = leitor({
      ok: false,
      motivo: "falhou",
      detalhe: "unable to verify the first certificate",
    });
    // `instavel`, e não `indisponivel`: certificado não diz nada sobre a
    // planilha estar compartilhada. Acusar compartilhamento aqui foi o defeito
    // de 01/10/2026 — mandar reconferir permissão que está correta.
    const erro = await sondarAba("Setembro26", ler, async () => {}).catch(
      (e: unknown) => e
    );
    expect(erro).toBeInstanceOf(FalhaDeLeitura);
    expect((erro as FalhaDeLeitura).causa).toEqual({ causa: "instavel" });
    expect(ler).toHaveBeenCalledTimes(4);
  });

  it("põe a causa real no log do servidor, não na tela", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const ler = leitor({
      ok: false,
      motivo: "falhou",
      detalhe: "unable to verify the first certificate",
    });
    await expect(sondarAba("Setembro26", ler, async () => {})).rejects.toThrow();
    expect(log.mock.calls[0][0]).toContain("unable to verify the first certificate");
  });

  it("acusa o compartilhamento só quando é mesmo isso, e sem repetir", async () => {
    // A única situação em que a frase antiga era verdadeira. Página de login
    // não muda na segunda tentativa: repetir dobraria o lote inteiro.
    vi.spyOn(console, "error").mockImplementation(() => {});
    const ler = leitor({ ok: false, motivo: "nao-publica" });
    const erro = await sondarAba("Setembro26", ler).catch((e: unknown) => e);
    expect(erro).toBeInstanceOf(FalhaDeLeitura);
    expect((erro as FalhaDeLeitura).causa).toEqual({ causa: "indisponivel" });
    expect(ler).toHaveBeenCalledTimes(1);
  });

  it("não deixa prosa nenhuma na causa que atravessa a API", async () => {
    // Este teste trocou de camada na #176, e a troca é o ponto.
    //
    // Antes ele afirmava que a MENSAGEM não continha o nome da variável de
    // ambiente, porque a mensagem era o que a pessoa lia. Agora a mensagem é a
    // linha do `console.error`, e o nome da variável **deve** estar nela: é lá
    // que serve. O que não pode vazar é a CAUSA, que é o que atravessa a API.
    //
    // A lição da forma anterior fica, e é por isso que há controle positivo:
    // `toThrow` com matcher assimétrico aplica o matcher ao objeto Error, e
    // `stringContaining` responde falso para qualquer coisa que não seja
    // string — falso que o `.not` transformava em passe. Conferido mutando:
    // com a mensagem inteira, a asserção antiga passava.
    //
    // Quem fecha o item "nem num caminho hoje inalcançável" é
    // `falhaDeLeitura.test.ts`, que fabrica o `throw` da credencial em vez de
    // precisar da configuração.
    const ESPERADA = {
      falhou: { causa: "instavel" },
      "nao-publica": { causa: "indisponivel" },
    } as const;

    vi.spyOn(console, "error").mockImplementation(() => {});
    for (const motivo of ["falhou", "nao-publica"] as const) {
      const ler = leitor({ ok: false, motivo });
      const erro = await sondarAba("Setembro26", ler).catch((e: unknown) => e);

      // Controle positivo: a causa é exatamente a esperada. Sem ele, a negação
      // não distingue "não vazou" de "não há causa".
      expect(erro).toBeInstanceOf(FalhaDeLeitura);
      const causa = (erro as FalhaDeLeitura).causa;
      expect(causa).toEqual(ESPERADA[motivo]);

      // E o que atravessa não tem prosa: nem acento, nem nome de variável.
      const serializada = JSON.stringify(causa);
      expect(serializada).not.toContain("GOOGLE_");
      expect(serializada).not.toMatch(/[À-ÿ]/);
    }
  });
});

/**
 * O aviso de que a planilha lida não é a publicada.
 *
 * `GOOGLE_SPREADSHEET_ID` apontada para outro lugar é configuração **válida**:
 * o site lê aquela planilha e soma certo. O que não era válido é ninguém saber
 * que o link publicado continua apontando para a de `ID_DA_PLANILHA` — em
 * cinco superfícies, uma delas os termos de uso, onde a frase que convida a
 * conferir linha a linha é promessa jurídica. Era a #320.
 *
 * Testado e não apenas observado de propósito: o vitest 5.1 não imprime
 * `console` de teste no modo não-interativo, então "rodei e vi o aviso" não é
 * conferência que alguém possa repetir. Espiar o `console.warn` é.
 */
describe("o aviso da planilha divergente", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("avisa, nomeando as duas planilhas, quando a variável aponta para outra", async () => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubEnv("GOOGLE_SPREADSHEET_ID", "PLANILHA_DE_OUTRO_LUGAR");
    vi.resetModules();
    await import("./sheets");

    expect(aviso).toHaveBeenCalledTimes(1);
    const dito = aviso.mock.calls[0].join(" ");
    // As duas, porque saber só uma não diz o que está errado.
    expect(dito).toContain("PLANILHA_DE_OUTRO_LUGAR");
    expect(dito).toContain(ID_DA_PLANILHA);
    // E diz a consequência, não só os dois identificadores.
    expect(dito).toContain("conferir");
  });

  it("fica calado quando lê a planilha que publica", async () => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubEnv("GOOGLE_SPREADSHEET_ID", ID_DA_PLANILHA);
    vi.resetModules();
    await import("./sheets");

    expect(aviso).not.toHaveBeenCalled();
  });

  it("fica calado sem variável nenhuma, que é o caso de sempre", async () => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubEnv("GOOGLE_SPREADSHEET_ID", "");
    vi.resetModules();
    await import("./sheets");

    expect(aviso).not.toHaveBeenCalled();
  });
});

/**
 * O aviso de que o lucro não veio da planilha.
 *
 * Era a #323. `OBRIGATORIOS` tem oito entradas e LUCRO não é uma delas, por
 * bom motivo — acrescentar coluna no código não pode apagar meses de histórico
 * da tela. O que faltava é saber quando essa tolerância foi exercida: com
 * `mapa.lucro` em `-1` o ramo da odd assume, e meia-green, cashout e lucro
 * corrigido à mão saem publicados maiores do que foram.
 *
 * Testado e não observado, pela mesma razão do aviso da planilha divergente:
 * o vitest 5.1 não imprime `console` de teste no modo não-interativo.
 */
describe("o aviso de coluna de lucro ausente", () => {
  /** Um mapa como `mapaDeCabecalho` devolve, com o lucro onde o teste quiser. */
  function mapaCom(lucro: number): MapaDeColunas {
    return {
      data: 0,
      esporte: 1,
      tipster: 2,
      partida: 3,
      tip: 4,
      casa: 5,
      odd: 6,
      resultado: 7,
      valor: -1,
      unidades: 8,
      lucro,
      id: -1,
      admId: -1,
    };
  }

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("avisa, nomeando a aba e a consequência, quando a coluna não existe", () => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => {});
    avisarSeOLucroNaoVemDaPlanilha("Dezembro26", mapaCom(-1));

    expect(aviso).toHaveBeenCalledTimes(1);
    const dito = aviso.mock.calls[0].join(" ");
    // A aba, porque sem ela quem lê o log não sabe onde olhar.
    expect(dito).toContain("Dezembro26");
    // E a consequência, não só o nome da coluna: o número publicado fica maior
    // do que foi.
    expect(dito).toContain("odd");
    expect(dito).toMatch(/maiores do que foram|recalculado/);
  });

  it("fica calado quando a coluna está lá", () => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => {});
    avisarSeOLucroNaoVemDaPlanilha("Dezembro26", mapaCom(9));

    expect(aviso).not.toHaveBeenCalled();
  });

  it("fica calado na coluna zero, que é índice válido e não ausência", () => {
    // A armadilha da conferência: `if (mapa.lucro)` trataria a coluna A como
    // ausente. A guarda é `>= 0`, e este teste é o que a prende.
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => {});
    avisarSeOLucroNaoVemDaPlanilha("Dezembro26", mapaCom(0));

    expect(aviso).not.toHaveBeenCalled();
  });
});

describe("idDePlanilha", () => {
  // Mesmo padrão de `grupos.test.ts`: o vitest 5 não imprime `console` em modo
  // não interativo, então "reclama no log" só é prova por espião.
  function comEspiao<T>(corpo: () => T): { valor: T; avisos: string[] } {
    const avisos: string[] = [];
    const espiao = vi.spyOn(console, "warn").mockImplementation((...partes) => {
      avisos.push(partes.join(" "));
    });
    try {
      return { valor: corpo(), avisos };
    } finally {
      espiao.mockRestore();
    }
  }

  it("ID bem formado atravessa inteiro, e em silêncio", () => {
    const { valor, avisos } = comEspiao(() => idDePlanilha(ID_DA_PLANILHA, "VAR"));
    expect(valor).toBe(ID_DA_PLANILHA);
    expect(avisos, "reclamou de ID que estava certo").toEqual([]);
  });

  it("espaço e quebra de linha em volta saem, calados", () => {
    // É o defeito da #331: caixa de texto de painel produz isto com facilidade,
    // e o valor ia cru para a URL do gviz.
    for (const bruto of [
      ` ${ID_DA_PLANILHA} `,
      `${ID_DA_PLANILHA}\n`,
      `\t${ID_DA_PLANILHA}`,
    ]) {
      const { valor, avisos } = comEspiao(() => idDePlanilha(bruto, "VAR"));
      expect(valor, `"${bruto}" devia virar o ID limpo`).toBe(ID_DA_PLANILHA);
      expect(avisos, "espaço em volta não é erro de digitação").toEqual([]);
    }
  });

  it("vazio e ausente devolvem nulo, calados: a variável é opcional", () => {
    for (const bruto of ["", "   ", "\n", undefined]) {
      const { valor, avisos } = comEspiao(() => idDePlanilha(bruto, "VAR"));
      expect(valor, `"${bruto}" devia virar nulo`).toBeNull();
      expect(avisos, `"${bruto}" não é erro de digitação`).toEqual([]);
    }
  });

  it("o endereço inteiro é recusado, e o aviso diz qual é o ID", () => {
    // O erro de digitação mais provável: a pessoa copia o que está na barra do
    // navegador. O aviso que diz "forma inválida" não a ajudaria; este diz onde
    // o ID está dentro do que ela colou.
    const endereco = `https://docs.google.com/spreadsheets/d/${ID_DA_PLANILHA}/edit#gid=0`;
    const { valor, avisos } = comEspiao(() =>
      idDePlanilha(endereco, "GOOGLE_SPREADSHEET_ID")
    );

    expect(valor).toBeNull();
    expect(avisos).toHaveLength(1);
    expect(avisos[0]).toContain("GOOGLE_SPREADSHEET_ID");
    expect(avisos[0], "o aviso tem de mostrar o ID extraído").toContain(ID_DA_PLANILHA);
    // E tem de **extrair**, não ecoar. O aviso genérico mostra o valor inteiro,
    // que contém o ID — então `toContain(ID)` sozinho passa nos dois ramos.
    // Fabricado: quebrar o padrão do endereço deixava este teste **verde**, e foi
    // esta linha que o fez reprovar.
    expect(
      avisos[0],
      "ecoou o endereço inteiro em vez de extrair o ID: aí o aviso só repete o que a pessoa digitou"
    ).not.toContain("docs.google.com");
  });

  it("valor sem forma de ID é recusado, e o aviso nomeia a variável", () => {
    for (const bruto of [
      "curto",
      "tem espaço no meio dele aqui",
      "id/com/barra/aqui/dentro",
    ]) {
      const { valor, avisos } = comEspiao(() =>
        idDePlanilha(bruto, "GOOGLE_SPREADSHEET_ID_SIGMA")
      );
      expect(valor, `"${bruto}" devia ser recusado`).toBeNull();
      expect(avisos.join(" "), `"${bruto}" passou calado`).toContain(
        "GOOGLE_SPREADSHEET_ID_SIGMA"
      );
    }
  });

  it("o aviso do valor torto diz que não é problema de compartilhamento", () => {
    // Era o custo real do defeito: a tela acusava a coisa errada, e quem fosse
    // conferir mexeria na permissão da planilha. O aviso tem de desfazer isso.
    const { avisos } = comEspiao(() => idDePlanilha("torto demais", "VAR"));
    expect(avisos[0]).toContain("compartilhada");
  });
});

describe("modoDemonstracao", () => {
  function comEspiao<T>(corpo: () => T): { valor: T; avisos: string[] } {
    const avisos: string[] = [];
    const espiao = vi.spyOn(console, "warn").mockImplementation((...partes) => {
      avisos.push(partes.join(" "));
    });
    try {
      return { valor: corpo(), avisos };
    } finally {
      espiao.mockRestore();
    }
  }

  it('"1" liga, calado', () => {
    const { valor, avisos } = comEspiao(() => modoDemonstracao("1", "VAR"));
    expect(valor).toBe(true);
    expect(avisos, "reclamou de um valor que liga").toEqual([]);
  });

  it("espaço em volta não impede de ligar", () => {
    for (const bruto of [" 1", "1 ", "\t1\n"]) {
      const { valor, avisos } = comEspiao(() => modoDemonstracao(bruto, "VAR"));
      expect(valor, `"${bruto}" devia ligar`).toBe(true);
      expect(avisos).toEqual([]);
    }
  });

  it("as grafias de desligar desligam, caladas", () => {
    for (const bruto of [
      "",
      "   ",
      "0",
      "false",
      "FALSE",
      "no",
      "off",
      "nao",
      "não",
      undefined,
    ]) {
      const { valor, avisos } = comEspiao(() => modoDemonstracao(bruto, "VAR"));
      expect(valor, `"${bruto}" devia desligar`).toBe(false);
      expect(avisos, `"${bruto}" quer desligar: não há o que avisar`).toEqual([]);
    }
  });

  it('"true" LIGA, calado — e era isto o defeito da #331', () => {
    // A asserção deste teste era o contrário, e de propósito: o #367 consertou
    // só o silêncio, porque aceitar `true` muda o que a produção faz e não se
    // mede de fora. Quem decidiu foi o Carlos, lendo o painel da Vercel: a
    // variável não existe lá. Com isso o conserto ficou seguro (#368).
    //
    // O caso que a #331 descreve: o ambiente servia dado real acreditando
    // estar em demonstração, e sem o aviso na tela, porque o modo nem ligava.
    const { valor, avisos } = comEspiao(() =>
      modoDemonstracao("true", "NEXT_PUBLIC_USE_MOCK")
    );

    expect(valor, "`true` ainda não liga").toBe(true);
    expect(avisos, "reclamou de um valor que agora liga").toEqual([]);
  });

  it("as grafias que uma pessoa escreve sem pensar ligam, caladas", () => {
    for (const bruto of ["true", "TRUE", " yes ", "on", "sim"]) {
      const { valor, avisos } = comEspiao(() => modoDemonstracao(bruto, "VAR"));
      expect(valor, `"${bruto}" tinha de ligar`).toBe(true);
      expect(avisos, `"${bruto}" liga: não há o que avisar`).toEqual([]);
    }
  });

  it("o que não liga nem desliga continua reclamando", () => {
    // `yes`, `on`, `sim` e `TRUE` saíram desta lista na #368: agora ligam. O
    // que sobra é o que ninguém sabe ler.
    for (const bruto of ["ligado", "2", "talvez", "ON!", "1 ou 0"]) {
      const { valor, avisos } = comEspiao(() => modoDemonstracao(bruto, "VAR"));
      expect(valor, `"${bruto}" devia desligar`).toBe(false);
      expect(avisos.join(" "), `"${bruto}" passou calado`).toContain("VAR");
    }
  });

  it("o aviso continua dizendo a consequência, e com a etiqueta da demonstração", () => {
    // O que a delegação para `bandeiraLigada` não podia perder (#368): a
    // etiqueta `[demonstração]`, que é por onde se procura no log, e a frase
    // que diz o que está acontecendo com o site. A mensagem genérica não tem
    // nenhuma das duas, e sem este teste a unificação as apagaria calada.
    const { avisos } = comEspiao(() =>
      modoDemonstracao("talvez", "NEXT_PUBLIC_USE_MOCK")
    );

    expect(avisos).toHaveLength(1);
    expect(avisos[0], "não nomeia a variável").toContain("NEXT_PUBLIC_USE_MOCK");
    expect(avisos[0], "perdeu a etiqueta do log").toContain("[demonstração]");
    expect(avisos[0], "não diz que o site serve dado real").toContain("dado real");
    expect(avisos[0], "não diz como se liga").toContain("1");
  });

  it("as duas leituras de bandeira concordam, valor a valor", () => {
    // A trava da unificação (#368). Enquanto as regras eram diferentes, isto
    // teria de falhar; agora que são a mesma, qualquer divergência nova é
    // alguém reescrevendo uma das duas sem a outra — que é como a duplicação
    // volta.
    const espiao = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      for (const bruto of [
        "1",
        "true",
        "TRUE",
        " yes ",
        "on",
        "sim",
        "",
        "0",
        "false",
        "no",
        "off",
        "nao",
        "não",
        "ligado",
        "2",
        undefined,
      ]) {
        expect(modoDemonstracao(bruto, "VAR"), `discordam em "${bruto}"`).toBe(
          bandeiraLigada(bruto, "VAR")
        );
      }
    } finally {
      espiao.mockRestore();
    }
  });

  it("USANDO_MOCK é falso nesta suíte, e isso é o contrato dos testes", () => {
    // A suíte de vitest não põe NEXT_PUBLIC_USE_MOCK, então o modo está
    // desligado aqui. Vale escrever: `route.test.ts` mocka `USANDO_MOCK: false`
    // de propósito para alcançar o ramo real, e se o padrão virasse ligado
    // aquele teste passaria a medir outra coisa.
    expect(USANDO_MOCK).toBe(false);
  });
});

/**
 * O filtro de abas (#520).
 *
 * `getAvailableTabs` é a única porta por onde a lista de abas chega ao site.
 * O que não passar por aqui não existe para o seletor de mês, para o "All
 * Months" nem para o `/api/resumo`.
 */
describe("soAsDeMes", () => {
  // O ID vem da constante, nunca datilografado: há uma trava neste mesmo
  // arquivo que varre o projeto atrás de planilha diferente, e ela pega isto.
  const PLANILHA = ID_DA_PLANILHA;

  it("deixa passar o mês e barra a aba de resumo", () => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => {});
    const saiu = soAsDeMes(["Dezembro26", "ResumoGeral", "Novembro26"], PLANILHA);
    expect(saiu).toEqual(["Dezembro26", "Novembro26"]);
    aviso.mockRestore();
  });

  it("não mexe na ordem do que passou", () => {
    // Quem ordena é `getAvailableTabs`, logo depois. Se este filtro reordenasse,
    // o bug apareceria lá e seria procurado no lugar errado.
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(soAsDeMes(["Abril26", "Dezembro26", "Maio26"], PLANILHA)).toEqual([
      "Abril26",
      "Dezembro26",
      "Maio26",
    ]);
    aviso.mockRestore();
  });

  it("avisa o que descartou, e diz qual é o padrão", () => {
    // Descarte certo e descarte errado são indistinguíveis daqui: `ResumoGeral`
    // é o esperado, `Dezembro2026` é um mês a sumir por erro de digitação. O
    // aviso é o que torna o segundo caso achável.
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => {});
    soAsDeMes(["Dezembro26", "ResumoGeral", "Dezembro2026"], PLANILHA);

    expect(aviso).toHaveBeenCalledTimes(1);
    const dito = aviso.mock.calls[0].join(" ");
    // Os nomes descartados, porque sem eles o aviso não serve para nada.
    expect(dito).toContain("ResumoGeral");
    expect(dito).toContain("Dezembro2026");
    // Não cita o que passou.
    expect(dito).not.toContain("Dezembro26,");
    // E o padrão, que é o que a pessoa precisa para consertar o nome.
    expect(dito).toMatch(/dois dígitos|Dezembro26/);
    aviso.mockRestore();
  });

  it("fica calado quando são todas mês", () => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => {});
    soAsDeMes(["Dezembro26", "Novembro26"], PLANILHA);
    expect(aviso).not.toHaveBeenCalled();
    aviso.mockRestore();
  });

  it("devolve vazio sem estourar quando nenhuma é mês", () => {
    // Acontece numa planilha recém-criada, ou se alguém renomear tudo. Quem
    // decide o que fazer com lista vazia é `getAvailableTabs`; aqui só não se
    // pode inventar aba.
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(soAsDeMes(["ResumoGeral", "Config"], PLANILHA)).toEqual([]);
    expect(aviso).toHaveBeenCalledTimes(1);
    aviso.mockRestore();
  });
});
