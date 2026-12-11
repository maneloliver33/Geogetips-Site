import { describe, expect, it, vi } from "vitest";

import {
  CAUSAS_DE_FALHA,
  causaDaLeitura,
  causaDaResposta,
  causaDoErro,
  corpoDeFalha,
  FalhaDeLeitura,
} from "./falhaDeLeitura";

/**
 * O vocabulário de causa da falha de leitura (#176).
 *
 * A #176 trocou catorze frases em português por sete códigos. O que estes
 * testes prendem é a **fronteira**: nada de prosa atravessa a API, e nenhuma
 * resposta estranha chega à tela como palavra em branco.
 */
describe("causaDoErro", () => {
  it("devolve a causa que a FalhaDeLeitura carrega", () => {
    const erro = new FalhaDeLeitura({ causa: "cabecalho" }, "detalhe qualquer");
    expect(causaDoErro(erro)).toEqual({ causa: "cabecalho" });
  });

  it("chama de instável tudo o que não sabemos nomear", () => {
    // Erro do googleapis, da rede, ou `TypeError` nosso: o que não passou por
    // um `throw` nosso não tem causa apurada, e `instavel` é o que se pode
    // afirmar sem inventar.
    expect(causaDoErro(new TypeError("x is not a function"))).toEqual({
      causa: "instavel",
    });
    expect(causaDoErro("uma string solta")).toEqual({ causa: "instavel" });
    expect(causaDoErro(undefined)).toEqual({ causa: "instavel" });
  });
});

describe("corpoDeFalha", () => {
  it("não deixa prosa nenhuma atravessar, nem no caminho da credencial", () => {
    // Este é o teste que `sheets.test.ts` deixou de poder fazer.
    //
    // O `throw` da credencial malformada só acontece com conta de serviço
    // configurada, e não há nenhuma neste projeto — era por isso que a frase
    // "Defina GOOGLE_SERVICE_ACCOUNT_JSON…" viveu meses sem ninguém notar.
    // Aqui a falha é **fabricada**, então o caminho deixa de ser inalcançável.
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    const erro = new FalhaDeLeitura(
      { causa: "configuracao" },
      "GOOGLE_SERVICE_ACCOUNT_JSON existe mas não é um JSON válido"
    );
    const corpo = corpoDeFalha(erro);

    // Controle positivo: a causa é a esperada. Sem ele, a negação abaixo não
    // distingue "não vazou" de "não há corpo".
    expect(corpo).toEqual({ causa: { causa: "configuracao" } });

    const serializado = JSON.stringify(corpo);
    expect(serializado).not.toContain("GOOGLE_");
    expect(serializado).not.toContain("JSON válido");

    // E o detalhe não se perdeu: ele está no log do servidor, que é onde serve.
    const linha = log.mock.calls.map((c) => c.join(" ")).join("\n");
    expect(linha).toContain("GOOGLE_SERVICE_ACCOUNT_JSON");
  });

  it("não serve o campo `error` que a tela lia", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const corpo = corpoDeFalha(new FalhaDeLeitura({ causa: "instavel" }, "qualquer"));
    expect(Object.keys(corpo)).toEqual(["causa"]);
  });
});

describe("causaDaResposta", () => {
  it("lê a causa pelo campo, e não por instanceof", () => {
    // Do outro lado da rede não há classe nenhuma: o que chega é JSON. Narrar
    // por `instanceof` aqui foi considerado e descartado — nunca casaria.
    expect(causaDaResposta({ causa: { causa: "cabecalho" } })).toEqual({
      causa: "cabecalho",
    });
    expect(
      causaDaResposta({ causa: { causa: "mes-ausente", aba: "Janeiro25" } })
    ).toEqual({
      causa: "mes-ausente",
      aba: "Janeiro25",
    });
  });

  it("chama de instável o que não reconhece", () => {
    // Resposta de proxy, HTML de erro de borda, corpo vazio, `null`: a tela
    // precisa de uma frase, e a única honesta é a de instabilidade.
    for (const corpo of [null, undefined, {}, "<html>502</html>", { causa: "texto" }]) {
      expect(causaDaResposta(corpo)).toEqual({ causa: "instavel" });
    }
  });

  it("recusa `semServidor` vindo da rede", () => {
    // `semServidor` significa "a busca não chegou a responder". Uma resposta
    // que o diz está se contradizendo: ela chegou.
    expect(causaDaResposta({ causa: { causa: "semServidor" } })).toEqual({
      causa: "instavel",
    });
  });

  it("recusa `mes-ausente` sem aba", () => {
    // A tela escreve o mês por extenso a partir de `aba`. Sem ela, a frase
    // sairia com um buraco — e um buraco na tela é pior que a frase genérica.
    expect(causaDaResposta({ causa: { causa: "mes-ausente" } })).toEqual({
      causa: "instavel",
    });
  });
});

describe("causaDaLeitura", () => {
  it("traduz os três motivos da leitura pública", () => {
    expect(causaDaLeitura("nao-publica", "Janeiro25")).toEqual({ causa: "indisponivel" });
    expect(causaDaLeitura("outro-mes", "Janeiro25")).toEqual({
      causa: "mes-ausente",
      aba: "Janeiro25",
    });
    // `falhou` é certificado, tempo esgotado, rede: não diz nada sobre a
    // planilha estar compartilhada. Acusar compartilhamento aqui era mandar
    // reconferir permissão que está correta.
    expect(causaDaLeitura("falhou", "Janeiro25")).toEqual({ causa: "instavel" });
  });
});

describe("o catálogo de causas", () => {
  it("lista as sete, sem repetir", () => {
    // A lista existe para quem precisa iterar as causas — o teste de tela, por
    // exemplo. O `satisfies` no arquivo já prende que ela só contenha causas
    // válidas; o que ele não prende é o número, nem repetição.
    expect(CAUSAS_DE_FALHA).toHaveLength(7);
    expect(new Set(CAUSAS_DE_FALHA).size).toBe(7);
  });
});

/**
 * Toda causa do catálogo atravessa o fio, ou é recusada por motivo escrito.
 *
 * Era a #335. A lista de códigos aceitos era `readonly string[]`
 * datilografada, e o retorno levava um `as CausaDeFalha` que desligava a
 * última conferência. Causa nova entrava na união, ganhava frase em
 * `avisos.ts`, a rota passava a emiti-la — e `causaDaResposta` devolvia
 * `instavel`, então a frase recém-escrita nunca chegava à tela.
 *
 * Este bloco percorre `CAUSAS_DE_FALHA`, e não uma lista própria: é o que faz
 * causa nova entrar na conferência **por construção**. A trava de verdade é de
 * tipo, no `Record<CausaDoFio, …>` do arquivo, que reprova no `tsc`; estes
 * testes são o outro lado, em tempo de execução.
 */
describe("as causas do catálogo atravessam o fio", () => {
  /** As duas que não atravessam, e o motivo de cada uma. */
  const RECUSADAS = {
    "mes-ausente": "leva payload, e é tratada à parte com a aba",
    semServidor: "src/lib nunca o emite",
  } as const;

  const doFio = CAUSAS_DE_FALHA.filter((c) => !(c in RECUSADAS));

  it("a derivação achou causas, e não uma lista vazia", () => {
    // Controle positivo: `CAUSAS_DE_FALHA` renomeado ou `RECUSADAS` com chave
    // larga demais faria o laço abaixo não afirmar nada.
    expect(doFio.length).toBe(CAUSAS_DE_FALHA.length - Object.keys(RECUSADAS).length);
    expect(doFio.length).toBeGreaterThan(3);
  });

  it("cada causa do fio volta como ela mesma", () => {
    for (const causa of doFio) {
      expect(
        causaDaResposta({ causa: { causa } }),
        `a causa ${causa} não atravessou`
      ).toEqual({
        causa,
      });
    }
  });

  it("`mes-ausente` atravessa só com a aba, porque leva payload", () => {
    expect(
      causaDaResposta({ causa: { causa: "mes-ausente", aba: "Dezembro26" } })
    ).toEqual({
      causa: "mes-ausente",
      aba: "Dezembro26",
    });
    // Sem a aba não é resposta utilizável: a tela precisa do nome para a frase.
    expect(causaDaResposta({ causa: { causa: "mes-ausente" } })).toEqual({
      causa: "instavel",
    });
    expect(causaDaResposta({ causa: { causa: "mes-ausente", aba: "" } })).toEqual({
      causa: "instavel",
    });
  });

  it("`semServidor` é recusado, porque o servidor não pode tê-lo mandado", () => {
    expect(causaDaResposta({ causa: { causa: "semServidor" } })).toEqual({
      causa: "instavel",
    });
  });

  it("código inventado cai em `instavel`, e não vaza para a tela", () => {
    expect(causaDaResposta({ causa: { causa: "causa-que-nao-existe" } })).toEqual({
      causa: "instavel",
    });
    // O caso do cliente novo contra servidor antigo: o campo existe mas é outro
    // tipo.
    expect(causaDaResposta({ causa: { causa: 7 } })).toEqual({ causa: "instavel" });
  });
});
