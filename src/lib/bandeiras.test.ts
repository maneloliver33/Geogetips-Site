import { readFileSync } from "node:fs";

import { afterEach, describe, expect, it, vi } from "vitest";

import { ambienteDeProducao, bandeiraLigada } from "./bandeiras";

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
 * O lado da tela — 307 para a home com a bandeira desligada, página desenhada
 * com ela ligada — é medido em `e2e/produtos.spec.ts` e no build de prova registrado
 * no PR da #13, que são os dois lugares onde a substituição de compilação
 * acontece de verdade.
 */
describe("bandeiraLigada", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("liga com as cinco grafias que uma pessoa escreve", () => {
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

/**
 * A prosa daqui tem de descrever o que o código faz (#392).
 *
 * A #13 trocou de desenho no meio do caminho — a rota atrás de bandeira ia
 * responder 404 e passou a redirecionar — e **onze** frases em oito arquivos
 * continuaram descrevendo o 404. A bateria inteira passou verde: teste nenhum
 * lê prosa.
 *
 * ## Por que a trava é estreita, e o que ela não cobre
 *
 * Eu tentei a varredura ampla antes desta: achar, em todos os arquivos do
 * índice, parágrafo que falasse de bandeira e de 404. Quatro versões da regra
 * deram quatro contagens — 5, 4, 8 e 2 — porque prosa em português não se
 * mede por presença de vocabulário. A versão que exigia a palavra
 * "redireciona" acusava o `middleware`, cuja frase *"vai para a home, e o
 * porquê de não ser 404 está acima"* está **certa**; a versão que isentava
 * frase com negação perdia *"a rota devolve 404 e os links não são
 * desenhados"*, cujo "não" é sobre outra coisa.
 *
 * Então esta trava cobre **um arquivo**: este módulo, que é o primeiro que
 * alguém lê para pôr a segunda tela atrás de bandeira. Os outros seis arquivos
 * foram consertados à mão, lidos um por um, e não têm trava. Está escrito para
 * ninguém ler esta trava como se ela guardasse o repositório.
 *
 * Este arquivo escreve "404" à vontade, inclusive aqui, e isso é de propósito:
 * o que a trava cobre é a descrição do **comportamento**, em `bandeiras.ts`.
 * Contar a história de um desenho abandonado precisa nomeá-lo.
 *
 * ## E por que ela pergunta ao código antes de cobrar
 *
 * A trava não decide que redirecionar é certo: ela lê o `middleware` e cobra
 * coerência com o que estiver lá. No dia em que 404 com a casca completa for
 * alcançável e o desenho voltar, a primeira asserção cai e diz qual é a nova
 * verdade a escrever — em vez de exigir para sempre a prosa de hoje.
 */
describe("a contagem de visitas só roda no site de verdade", () => {
  // Esta é a regra que a suíte de tela NÃO alcança: ela serve um build fora da
  // Vercel, onde o valor é `undefined`. O lado de produção só existe aqui.
  it("liga em production, e só nele", () => {
    expect(ambienteDeProducao("production")).toBe(true);
  });

  it("prévia não conta, porque gastaria a cota de quem conta", () => {
    // `preview` também roda na Vercel. Com `VERCEL=1` no lugar desta regra, as
    // visitas de todo deploy de ramo entrariam nos mesmos 50 mil eventos por
    // mês do plano Hobby — e ao bater o teto a coleta para.
    expect(ambienteDeProducao("preview")).toBe(false);
  });

  it("fora da Vercel não conta, porque lá o script é um 404", () => {
    // `/_vercel/insights/script.js` só existe na Vercel. Em localhost o
    // servidor devolve HTML, e o navegador escreve dois erros de console —
    // que reprovaram sete testes de tela antes desta guarda existir.
    expect(ambienteDeProducao("development")).toBe(false);
    expect(ambienteDeProducao(undefined)).toBe(false);
    expect(ambienteDeProducao("")).toBe(false);
  });

  it("não aceita as grafias de `bandeiraLigada`: aqui quem escreve é a Vercel", () => {
    // De propósito. `VERCEL_ENV` não é variável que uma pessoa digita, e
    // aceitar "1" ou "sim" aqui só abriria caminho para ligar a contagem num
    // ambiente onde ela não funciona.
    for (const valor of ["1", "true", "yes", "on", "sim", "PRODUCTION", "prod"]) {
      expect(ambienteDeProducao(valor), valor).toBe(false);
    }
  });
});

describe("a prosa deste módulo e o código do middleware", () => {
  /** Só o código: sem docblock e sem comentário de linha. */
  function semProsa(fonte: string): string {
    return fonte
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .split("\n")
      .filter((l) => !/^\s*\/\//.test(l))
      .join("\n");
  }

  /**
   * Só a prosa: o contrário de `semProsa`, e é o que a trava de baixo lê.
   *
   * Lê **comentário de linha também** (#394). A primeira versão só juntava
   * blocos `/* *\/`, e com isso um `404` escrito em `//` ficava invisível —
   * medido: a suíte passava com `// Desligada, a rota devolve 404.` dentro de
   * `bandeiras.ts`. O furo importava especificamente aqui, porque **três das
   * onze frases que a #392 consertou eram comentário `//`**: a trava feita
   * para impedir a reincidência era cega ao estilo que continha um quarto dos
   * defeitos.
   */
  function soProsa(fonte: string): string {
    const blocos = fonte.match(/\/\*[\s\S]*?\*\//g) ?? [];
    const linhas = fonte.split("\n").filter((l) => /^\s*\/\//.test(l));
    return [...blocos, ...linhas].join("\n");
  }

  const MIDDLEWARE = readFileSync("src/middleware.ts", "utf8");
  const MODULO = readFileSync("src/lib/bandeiras.ts", "utf8");

  it("os dois leitores leem o que dizem ler, e nada além", () => {
    // Fixture em vez de fabricação à mão nos arquivos de verdade: a fabricação
    // prova o furo uma vez e não fica no repositório, então ele volta no
    // primeiro descuido. Isto fica.
    const fonte = [
      "/** Um docblock que fala de 404. */",
      "// Um comentário de linha que fala de 404.",
      'const CODIGO = "redirect(";',
    ].join("\n");

    expect(soProsa(fonte), "não leu o docblock").toContain("docblock");
    expect(
      soProsa(fonte),
      "não leu o comentário de linha — era o furo do #394"
    ).toContain("comentário de linha");
    expect(soProsa(fonte), "leu código como se fosse prosa").not.toContain("CODIGO");

    expect(semProsa(fonte), "não leu o código").toContain("CODIGO");
    expect(semProsa(fonte), "leu prosa como se fosse código").not.toContain("404");
  });

  it("o middleware decide a rota de bandeira redirecionando", () => {
    const codigo = semProsa(MIDDLEWARE);
    const i = codigo.indexOf("rotaDeBandeira(");

    expect(i, "o middleware não decide mais a rota de bandeira").toBeGreaterThan(-1);
    expect(
      codigo.slice(i, i + 300),
      "a decisão deixou de ser redirecionamento: a asserção de baixo não vale mais"
    ).toContain("redirect(");
  });

  it("e então a prosa da bandeira de rota não afirma 404", () => {
    // A varredura é do TRECHO da bandeira de rota, e não do arquivo inteiro.
    // Era do arquivo até a #428, e aí um segundo assunto entrou aqui — a
    // contagem de visitas, cujo script devolve 404 fora da Vercel. Dizer isso
    // é verdade, e a guarda larga reprovava a verdade.
    //
    // O corte é no `MOSTRAR_PRODUTOS`, que é onde a bandeira de rota acaba:
    // tudo acima fala dela, e é dela que o número seria mentira.
    const corte = MODULO.indexOf("export const MOSTRAR_PRODUTOS");
    expect(corte, "não achei onde a prosa da bandeira de rota acaba").toBeGreaterThan(0);
    const prosa = soProsa(MODULO.slice(0, corte));

    // Controle positivo: varredura que não lê nada passa calada. Sem estas
    // duas linhas, um `soProsa` quebrado deixaria a asserção de baixo verde
    // para sempre — que é a forma de falhar desta família de teste.
    expect(prosa.length, "não leu prosa nenhuma deste módulo").toBeGreaterThan(1000);
    expect(prosa, "leu algo que não é a prosa deste módulo").toContain("bandeira");

    expect(
      prosa,
      "a rota redireciona (o teste de cima leu isso no middleware), mas a prosa " +
        "da bandeira de rota fala de 404. Se for para explicar por que não é " +
        "página de erro, a #390 tem as três medições e dispensa o número aqui."
    ).not.toContain("404");
  });

  it("e o corte da varredura acima é no lugar certo", () => {
    // Sem isto, alguém que movesse `MOSTRAR_PRODUTOS` para o fim do arquivo
    // faria a varredura cobrir tudo de novo, calada — ou para o começo, e aí
    // ela não cobriria nada e o controle positivo é que gritaria.
    const corte = MODULO.indexOf("export const MOSTRAR_PRODUTOS");
    const antes = MODULO.slice(0, corte);
    const depois = MODULO.slice(corte);

    expect(antes, "a prosa da bandeira de rota ficou fora do recorte").toContain(
      "não está publicada"
    );
    expect(depois, "a prosa da contagem de visitas entrou no recorte").toContain(
      "MEDIR_AUDIENCIA"
    );
  });
});
