import { afterEach, describe, expect, it, vi } from "vitest";

import { bandeiraLigada } from "./bandeiras";

/**
 * A leitura da bandeira de ambiente (#13).
 *
 * O que se testa aqui é a **função**, com o valor passado à mão. O que não dá
 * para testar assim é `MOSTRAR_PRODUTOS`: ela é avaliada uma vez, no carregar
 * do módulo, e `NEXT_PUBLIC_` em produção é substituída em tempo de
 * compilação — então não existe estado de processo que a faça mudar depois.
 *
 * Por isso o módulo separa as duas coisas: a regra, que se testa com um
 * argumento, e a constante, que é uma linha de fiação. Fundir as duas daria
 * uma função que lê `process.env` por dentro e um teste que precisaria de
 * `vi.stubEnv` mais `resetModules` para cada caso — e que ainda assim mediria
 * o comportamento do vitest, não o do build.
 *
 * O lado da tela — 404 com a bandeira desligada, página desenhada com ela
 * ligada — é medido em `e2e/produtos.spec.ts` e no build de prova registrado
 * no PR da #13, que são os dois lugares onde a substituição de compilação
 * acontece de verdade.
 */
describe("bandeiraLigada", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("liga com as quatro grafias que uma pessoa escreve", () => {
    for (const valor of ["1", "true", "yes", "on", "sim"]) {
      expect(bandeiraLigada(valor, "X"), `"${valor}" tinha de ligar`).toBe(true);
    }
  });

  it("desliga com as grafias de desligar, e com a ausência", () => {
    for (const valor of ["", "0", "false", "no", "off", "nao", "não"]) {
      expect(bandeiraLigada(valor, "X"), `"${valor}" tinha de desligar`).toBe(false);
    }
    expect(bandeiraLigada(undefined, "X"), "ausente tinha de desligar").toBe(false);
  });

  it("não se perde com espaço em volta nem com caixa alta", () => {
    // Quem edita variável de ambiente em painel web cola com espaço, e quem
    // digita no `.env.local` escreve `TRUE` tanto quanto `true`. Nenhum dos
    // dois é valor duvidoso, e tratar como duvidoso faria a tela não aparecer
    // para quem fez tudo certo.
    for (const valor of [" 1 ", "TRUE", " Yes", "ON "]) {
      expect(bandeiraLigada(valor, "X"), `"${valor}" tinha de ligar`).toBe(true);
    }
    for (const valor of [" 0", "FALSE ", " Off "]) {
      expect(bandeiraLigada(valor, "X"), `"${valor}" tinha de desligar`).toBe(false);
    }
  });

  it("desliga e reclama quando o valor não liga nem desliga", () => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => {});

    expect(bandeiraLigada("talvez", "NEXT_PUBLIC_SHOW_PRODUCTS")).toBe(false);

    expect(aviso).toHaveBeenCalledTimes(1);
    const texto = aviso.mock.calls[0][0] as string;

    // O aviso tem de servir a quem o lê sem o código na frente: nomear a
    // variável, mostrar o valor recusado e dizer como se liga. Cada pedaço é
    // cobrado em separado para a mensagem não poder perder um deles numa
    // reescrita.
    expect(texto, "não nomeia a variável").toContain("NEXT_PUBLIC_SHOW_PRODUCTS");
    expect(texto, "não mostra o valor recusado").toContain("talvez");
    expect(texto, "não diz que ficou desligada").toContain("DESLIGADA");
    expect(texto, "não diz como ligar").toContain("1");
  });

  it("não reclama quando o valor é entendido, nos dois sentidos", () => {
    // O outro lado do teste de cima, e o que faz dele uma afirmação: sem este,
    // uma implementação que avisasse em **todo** caminho passaria lá.
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => {});

    bandeiraLigada("1", "X");
    bandeiraLigada("off", "X");
    bandeiraLigada(undefined, "X");

    expect(aviso, "reclamou de valor que ela entende").not.toHaveBeenCalled();
  });

  it("o nome da variável sai no aviso, e não um nome fixo", () => {
    // A função recebe o nome por argumento. Uma implementação que escrevesse o
    // nome em literal passaria o teste de cima, que usa justamente o nome real
    // — então a prova é com outro nome.
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => {});

    bandeiraLigada("??", "NEXT_PUBLIC_OUTRA_COISA");

    expect(aviso.mock.calls[0][0] as string).toContain("NEXT_PUBLIC_OUTRA_COISA");
  });
});
