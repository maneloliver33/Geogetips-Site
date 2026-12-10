import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import {
  COLUNAS_DE_STAKE,
  COLUNAS_ESPERADAS,
  linhasParaBets,
  linkSeguro,
  localizarCabecalho,
  mapaDeCabecalho,
  ordenarApostas,
  parseCurrency,
  parseOdd,
  parseResultado,
  parseUnidades,
} from "./linhas";
import type { BetItem } from "./types";

/**
 * As formas de cabeçalho que esta planilha já teve, e a mesma aposta em cada
 * uma.
 *
 * Antes havia um `CABECALHO` só, chamado de "a planilha como ela é hoje" — e
 * ele descrevia a de antes da #186, com `VALOR`, `LUCRO/PERDA` e a coluna A
 * de enfeite. Era o mesmo defeito da #194: a suíte descrevendo uma planilha
 * que não existe mais e passando verde por isso.
 *
 * Com a lista, nenhuma forma precisa se fazer passar pelo presente: cada uma
 * diz o que é, e a renomeação de 02/12/2026 só acrescentou uma entrada.
 *
 * **`canônico` é o alvo, e não o retrato.** `LINK` e `ADM_ID` (#187) estão
 * nele e ainda não estão na planilha — é a regra do projeto: o nome entra no
 * código primeiro, depois na planilha, depois no planilhador. A forma que a
 * planilha tem hoje é a entrada seguinte, e ela existe justamente para a
 * ausência das duas colunas estar coberta por teste.
 *
 * Coluna e valor andam no mesmo par de propósito: os testes antigos mexiam na
 * linha por índice (`linha[7] = "1"`), e índice escrito à mão ao lado de um
 * cabeçalho é a suposição posicional voltando pela porta dos fundos.
 */
const FORMATOS = [
  {
    nome: "canônico (#187)",
    colunas: [
      ["DATA", "03/09/2026"],
      ["ESPORTE", "Futebol"],
      ["ADM", "Manel Oliveira"],
      ["PARTIDA", "Internacional x Gremio"],
      ["TIP", "Gremio para se classificar"],
      ["CASA", "7Games"],
      ["STAKE_U", "1"],
      ["ODD", "2,24"],
      ["RESULTADO", "GREEN"],
      ["LUCRO_U", "1,24"],
      ["MSG_ID", "9860_1"],
      ["LINK", "https://7games.bet.br/sports/futebol/brasil/copa-do-brasil/9860"],
      ["ADM_ID", "9860"],
    ],
  },
  {
    nome: "como está na planilha hoje, sem as colunas da #187",
    colunas: [
      ["DATA", "03/09/2026"],
      ["ESPORTE", "Futebol"],
      ["ADM", "Manel Oliveira"],
      ["PARTIDA", "Internacional x Gremio"],
      ["TIP", "Gremio para se classificar"],
      ["CASA", "7Games"],
      ["STAKE_U", "1"],
      ["ODD", "2,24"],
      ["RESULTADO", "GREEN"],
      ["LUCRO_U", "1,24"],
      ["MSG_ID", "9860_1"],
    ],
  },
  {
    nome: "antes do nome canônico (#198)",
    colunas: [
      ["DATA", "03/09/2026"],
      ["ESPORTE", "Futebol"],
      ["TIPSTER", "Manel Oliveira"],
      ["PARTIDA", "Internacional x Gremio"],
      ["TIP", "Gremio para se classificar"],
      ["CASA", "7Games"],
      ["UNIDADES", "1"],
      ["ODD", "2,24"],
      ["RESULTADO", "GREEN"],
      ["LUCRO_U", "1,24"],
      ["MSG_ID", "9860_1"],
    ],
  },
  {
    nome: "antes da unidade (#186), com a coluna A de enfeite",
    colunas: [
      ["", ""],
      ["DATA", "03/09/2026"],
      ["ESPORTE", "Futebol"],
      ["TIPSTER", "Manel Oliveira"],
      ["PARTIDA", "Internacional x Gremio"],
      ["TIP", "Gremio para se classificar"],
      ["CASA", "7Games"],
      ["VALOR", "R$ 100,00"],
      ["ODD", "2,24"],
      ["RESULTADO", "GREEN"],
      ["LUCRO/PERDA", "R$ 124,00"],
      ["RECORD_ID", "9860_1"],
    ],
  },
] as const;

type Formato = (typeof FORMATOS)[number];

const CANONICO = FORMATOS[0];
/** A forma que a planilha tem hoje: a canônica menos `LINK` e `ADM_ID`. */
const HOJE = FORMATOS[1];

const cabecalhoDe = (f: Formato): string[] => f.colunas.map(([nome]) => nome);
const linhaDe = (f: Formato): string[] => f.colunas.map(([, valor]) => valor);

/** A mesma linha com algumas células trocadas, achadas pelo nome da coluna. */
function comCelulas(f: Formato, trocas: Record<string, string>): string[] {
  const cabecalho = cabecalhoDe(f);
  const linha = linhaDe(f);
  for (const [coluna, valor] of Object.entries(trocas)) {
    const i = cabecalho.indexOf(coluna);
    if (i < 0) throw new Error(`"${coluna}" não existe no formato ${f.nome}`);
    linha[i] = valor;
  }
  return linha;
}

/** O mapa, ou um erro — o Biome proíbe `!` e a falha tem de ser visível. */
function mapaDe(cabecalho: string[]) {
  const mapa = mapaDeCabecalho(cabecalho);
  if (!mapa) throw new Error("cabeçalho de teste não reconhecido");
  return mapa;
}

/**
 * A mesma aposta, lida igual nas três formas.
 *
 * É o que deixa renomear a planilha aba por aba com o site no ar: entre a
 * troca de uma aba e a da seguinte, as duas formas convivem, e nenhum número
 * muda por causa do nome da coluna.
 */
describe.each(FORMATOS)("cabeçalho $nome", (formato) => {
  const cabecalho = cabecalhoDe(formato);
  const linha = linhaDe(formato);

  it("acha cada campo pelo nome, não pela posição", () => {
    const mapa = mapaDe(cabecalho);
    expect(cabecalho[mapa.data]).toBe("DATA");
    expect(cabecalho[mapa.odd]).toBe("ODD");
    expect(cabecalho[mapa.casa]).toBe("CASA");
  });

  it("lê a aposta com os mesmos números", () => {
    const [bet] = linhasParaBets("Setembro26", [linha], mapaDe(cabecalho));

    expect(bet.esporte).toBe("Futebol");
    expect(bet.tipster).toBe("Manel Oliveira");
    expect(bet.odd).toBe(2.24);
    expect(bet.resultado).toBe("GREEN");
    // 1u a R$ 100: a stake é a mesma nas duas linguagens, e o lucro também.
    expect(bet.valor).toBe(100);
    expect(bet.unidades).toBe(1);
    expect(bet.lucro).toBe(124);
  });

  /**
   * O defeito que motivou a mudança: com leitura posicional, uma coluna a mais
   * no meio empurrava todas as seguintes e o site publicava odd no lugar de
   * valor — sem erro nenhum, com cara de número certo.
   */
  it("não se desloca quando inserem uma coluna no meio", () => {
    const meio = (l: string[], extra: string) => [...l.slice(0, 4), extra, ...l.slice(4)];
    const mapa = mapaDe(meio(cabecalho, "OBSERVACAO"));
    const [bet] = linhasParaBets("Setembro26", [meio(linha, "qualquer coisa")], mapa);

    expect(bet.partida).toBe("Internacional x Gremio");
    expect(bet.odd).toBe(2.24);
    expect(bet.valor).toBe(100);
    expect(bet.resultado).toBe("GREEN");
  });

  it("recusa o cabeçalho a que falta campo obrigatório", () => {
    expect(mapaDeCabecalho(cabecalho.filter((c) => c !== "ODD"))).toBeNull();
  });

  it("acha o cabeçalho mesmo com linha de enfeite antes", () => {
    const achado = localizarCabecalho([[], ["Setembro26"], cabecalho, linha]);
    expect(achado?.primeiraLinha).toBe(3);
  });
});

describe("mapaDeCabecalho", () => {
  it("ignora acento e caixa", () => {
    const mapa = mapaDeCabecalho(["Data", "esporte", "TÍPSTER", "partida"]);
    // TÍPSTER com acento não é "tipster": o teste existe para fixar que a
    // normalização tira acento, e não que inventa sinônimo.
    expect(mapa).toBeNull();
  });

  it("recusa cabeçalho sem nenhuma coluna de stake", () => {
    const semStake = cabecalhoDe(CANONICO).filter((c) => c !== "STAKE_U");
    expect(mapaDeCabecalho(semStake)).toBeNull();
  });

  /**
   * Com as duas formas do mesmo campo no cabeçalho, vence a canônica.
   *
   * Não é caso de laboratório: é o estado de uma aba no meio de uma renomeação
   * malfeita, e a regra tem de ser a mesma em todo lugar — o primeiro nome da
   * lista em `NOMES` é o que vale.
   */
  it("prefere o nome canônico quando os dois aparecem", () => {
    const cabecalho = [...cabecalhoDe(CANONICO), "TIPSTER", "UNIDADES"];
    const mapa = mapaDe(cabecalho);
    expect(cabecalho[mapa.tipster]).toBe("ADM");
    expect(cabecalho[mapa.unidades]).toBe("STAKE_U");
  });
});

describe("localizarCabecalho", () => {
  it("devolve null quando não há cabeçalho nenhum", () => {
    const linha = linhaDe(CANONICO);
    expect(localizarCabecalho([linha, linha])).toBeNull();
  });
});

describe("linhasParaBets, pelo mapa do cabeçalho", () => {
  it("calcula o lucro quando a coluna está vazia", () => {
    const linha = comCelulas(CANONICO, { STAKE_U: "0.25", LUCRO_U: "" });
    const [bet] = linhasParaBets("Setembro26", [linha], mapaDe(cabecalhoDe(CANONICO)));
    // 0,25u a 2,24 devolve 0,31u de lucro — 25 reais virando 31.
    expect(bet.unidades).toBe(0.25);
    expect(bet.lucro).toBe(31);
  });

  it("célula vazia chega vazia, e não com frase de tela", () => {
    // Até a #226 este caminho escrevia "Geral", "Aposta Registrada", "Aposta" e
    // "Sem Casa" nas quatro células em branco — camada de dados inventando
    // texto de tela, que chegava à tela em português num site inglês. E não
    // havia asserção nenhuma sobre isso em todo o repositório: as duas frases
    // podiam mudar de palavra sem nada ficar vermelho.
    //
    // Quem nomeia o vazio agora é `CAMPO_VAZIO`, em `src/texto/forma.ts`, e
    // `padroes.test.ts` proíbe a palavra de voltar para cá.
    const linha = comCelulas(CANONICO, {
      ESPORTE: "",
      ADM: "",
      PARTIDA: "",
      TIP: "",
      CASA: "",
    });
    const [bet] = linhasParaBets("Setembro26", [linha], mapaDe(cabecalhoDe(CANONICO)));
    expect({
      tipster: bet.tipster,
      partida: bet.partida,
      tip: bet.tip,
      casa: bet.casa,
    }).toEqual({ tipster: "", partida: "", tip: "", casa: "" });

    // O esporte é a exceção, e continua com sentinela: "Futebol" é vocabulário
    // da planilha de verdade — a coluna ESPORTE o traz às centenas — e
    // `chaveDoEsporte` o casa por substring para escolher o ponto e o rótulo.
    expect(bet.esporte).toBe("Futebol");

    // A linha sobrevive porque tem data: sem data **e** sem partida ela é
    // descartada antes, e é esse o par que decide se a linha existe.
    expect(bet.data).toBe("03/09/2026");
  });
});

/**
 * O mesmo `linhasParaBets`, pelo caminho de quem não passa mapa: B..L, o
 * layout histórico do `MAPA_PADRAO`. O irmão acima cobre a leitura pelo
 * cabeçalho, e as duas precisam continuar valendo — o site lê, no mesmo dia,
 * aba já renomeada e aba antiga.
 */
describe("linhasParaBets, pelo mapa posicional B..L", () => {
  /** Linha na ordem das colunas B..L da planilha. */
  function linha(campos: Partial<Record<number, string>>): string[] {
    const l = Array(11).fill("");
    for (const [i, v] of Object.entries(campos)) l[Number(i)] = v as string;
    return l;
  }

  const DATA = 0;
  const PARTIDA = 3;
  const VALOR = 6;
  const ODD = 7;
  const RESULTADO = 8;
  const LUCRO = 9;
  const ID = 10;

  it("zera o lucro de uma anulada, mesmo com valor na coluna", () => {
    // A regra é da planilha: stake devolvida, lucro zero. Se a coluna LUCRO
    // vier preenchida por engano, o VOID vence.
    const [bet] = linhasParaBets("Setembro26", [
      linha({
        [DATA]: "14/09/2026",
        [PARTIDA]: "A x B",
        [VALOR]: "R$ 100,00",
        [ODD]: "2,00",
        [RESULTADO]: "ANULADA",
        [LUCRO]: "R$ 100,00",
      }),
    ]);
    expect(bet.resultado).toBe("VOID");
    expect(bet.lucro).toBe(0);
    // Mas o valor continua investido — é o que entra no ROI.
    expect(bet.valor).toBe(100);
  });

  it("calcula o lucro quando a coluna vem vazia", () => {
    const bets = linhasParaBets("Setembro26", [
      linha({
        [DATA]: "14/09/2026",
        [PARTIDA]: "A x B",
        [VALOR]: "R$ 100,00",
        [ODD]: "2,50",
        [RESULTADO]: "GREEN",
      }),
      linha({
        [DATA]: "14/09/2026",
        [PARTIDA]: "C x D",
        [VALOR]: "R$ 100,00",
        [ODD]: "2,50",
        [RESULTADO]: "RED",
      }),
    ]);
    // Escolhidos pelo resultado, não pela posição: as duas são do mesmo dia,
    // e o desempate por posição as devolve na ordem inversa da planilha.
    const green = bets.find((b) => b.resultado === "GREEN");
    const red = bets.find((b) => b.resultado === "RED");
    // Green: valor × (odd − 1) = 100 × 1,5. É o lucro líquido, sem a stake.
    expect(green?.lucro).toBe(150);
    // Red: perde o que apostou, e nada além disso.
    expect(red?.lucro).toBe(-100);
  });

  it("guarda a odd com três casas, como a planilha escreve", () => {
    // Dez apostas da planilha têm odd como 2,625. Com duas casas, o feed, o
    // detalhe e o CSV mostravam "2,63".
    const [bet] = linhasParaBets("Setembro26", [
      linha({ [DATA]: "14/09/2026", [PARTIDA]: "A x B", [ODD]: "2,625" }),
    ]);
    expect(bet.odd).toBe(2.625);
  });

  it("prefere a coluna LUCRO ao próprio cálculo", () => {
    // A planilha é a fonte da verdade; o cálculo é só rede de segurança.
    const [bet] = linhasParaBets("Setembro26", [
      linha({
        [DATA]: "14/09/2026",
        [PARTIDA]: "A x B",
        [VALOR]: "R$ 100,00",
        [ODD]: "2,00",
        [RESULTADO]: "GREEN",
        [LUCRO]: "R$ 73,50",
      }),
    ]);
    expect(bet.lucro).toBe(73.5);
  });

  it("mostra a mais recente primeiro, inclusive dentro do mesmo dia", () => {
    // A planilha é crescente. Ordenar só por data preservava a ordem dela, e
    // "Últimas Apostas Registradas" mostrava as PRIMEIRAS do dia.
    const bets = linhasParaBets("Setembro26", [
      linha({ [DATA]: "14/09/2026", [PARTIDA]: "primeira do dia", [ID]: "1" }),
      linha({ [DATA]: "14/09/2026", [PARTIDA]: "segunda do dia", [ID]: "2" }),
      linha({ [DATA]: "13/09/2026", [PARTIDA]: "dia anterior", [ID]: "3" }),
    ]);
    expect(bets.map((b) => b.id)).toEqual(["2", "1", "3"]);
  });

  it("ignora linha sem data e sem partida", () => {
    const bets = linhasParaBets("Setembro26", [
      linha({}),
      linha({ [DATA]: "14/09/2026", [PARTIDA]: "A x B", [ID]: "1" }),
    ]);
    expect(bets).toHaveLength(1);
  });

  it("deixa o campo vazio vazio, e preenche só o que o código compara", () => {
    const [bet] = linhasParaBets("Setembro26", [
      linha({ [DATA]: "14/09/2026", [PARTIDA]: "A x B" }),
    ]);
    // Este teste se chamava "preenche o que falta em vez de deixar campo vazio
    // na tela", e era a trava do defeito: a camada de dados escrevia "Geral" e
    // "Sem Casa" para a tela não ficar vazia, e as duas chegavam à tela em
    // português — a de casa dentro de uma frase inglesa, porque `BookieBadge`
    // não achava "Sem Casa" no registro e dizia "Sem Casa — bookmaker not yet
    // registered". A #226 inverteu: campo vazio chega vazio, e quem o nomeia é
    // `CAMPO_VAZIO`, em `src/texto/forma.ts`.
    expect({ tipster: bet.tipster, casa: bet.casa }).toEqual({ tipster: "", casa: "" });

    // Os dois que continuam preenchidos são os que o código **compara**:
    // "Futebol" é vocabulário da planilha e `chaveDoEsporte` o casa por
    // substring; "PENDENTE" é o estado que `parseResultado` entende.
    expect(bet.esporte).toBe("Futebol");
    expect(bet.resultado).toBe("PENDENTE");

    // Sem RECORD_ID na planilha, o id sai da aba e da linha.
    expect(bet.id).toBe("Setembro26-4");
  });

  it("converte o valor em unidades na base do grupo", () => {
    const [bet] = linhasParaBets("Setembro26", [
      linha({
        [DATA]: "14/09/2026",
        [PARTIDA]: "A x B",
        [VALOR]: "R$ 250,00",
      }),
    ]);
    expect(bet.unidades).toBe(2.5);
  });
});

/**
 * As duas colunas da #187, que a planilha ainda não tem.
 *
 * O que estes testes fixam é a assimetria: presente, a coluna é lida; ausente,
 * ela **não é falha** — é campo vazio. Tratar ausência como erro faria
 * acrescentar coluna no código apagar da tela os seis meses de histórico até
 * alguém atualizar a planilha, que é a ordem inversa da que o projeto segue.
 */
describe("LINK e ADM_ID", () => {
  it("lê os dois quando a planilha traz", () => {
    const [bet] = linhasParaBets(
      "Setembro26",
      [linhaDe(CANONICO)],
      mapaDe(cabecalhoDe(CANONICO))
    );

    expect(bet.link).toBe(
      "https://7games.bet.br/sports/futebol/brasil/copa-do-brasil/9860"
    );
    expect(bet.admId).toBe("9860");
  });

  it("não inventa campo na aba que não traz as colunas", () => {
    const [bet] = linhasParaBets(
      "Setembro26",
      [linhaDe(HOJE)],
      mapaDe(cabecalhoDe(HOJE))
    );

    expect(bet.link).toBeUndefined();
    expect(bet.admId).toBeUndefined();
    // E o resto da aposta continua inteiro, que é o ponto.
    expect(bet.tipster).toBe("Manel Oliveira");
    expect(bet.lucro).toBe(124);
  });

  it("não exige as colunas para reconhecer o cabeçalho", () => {
    expect(mapaDeCabecalho(cabecalhoDe(HOJE))).not.toBeNull();
  });

  it("descarta o link que não poderia virar href", () => {
    const linha = comCelulas(CANONICO, { LINK: "javascript:alert(1)" });
    const [bet] = linhasParaBets("Setembro26", [linha], mapaDe(cabecalhoDe(CANONICO)));

    // Vazio virando ausente: a tela não tem como receber o link recusado nem
    // por descuido, porque ele não existe no objeto.
    expect(bet.link).toBeUndefined();
    expect(bet.admId).toBe("9860");
  });
});

/**
 * A peneira do link, que é a fronteira entre a mensagem do canal e um atributo
 * de HTML.
 */
describe("linkSeguro", () => {
  it("passa https, e devolve sem o espaço em volta", () => {
    expect(linkSeguro("https://www.cloudbet.com/pt-br/sports/basketball?x=1")).toBe(
      "https://www.cloudbet.com/pt-br/sports/basketball?x=1"
    );
    expect(linkSeguro("  https://betano.bet.br/a  ")).toBe("https://betano.bet.br/a");
  });

  it("recusa o esquema que vira script, e o que vira página inteira", () => {
    expect(linkSeguro("javascript:alert(1)")).toBe("");
    expect(linkSeguro("JavaScript:alert(1)")).toBe("");
    expect(linkSeguro("data:text/html,<h1>oi</h1>")).toBe("");
  });

  it("recusa o que não é link absoluto de https", () => {
    // http sem o s fica fora de propósito: a planilha é editada por fora, e
    // aceitar o degradado é aceitar que um dia alguém cole o degradado.
    expect(linkSeguro("http://cloudbet.com")).toBe("");
    expect(linkSeguro("//cloudbet.com")).toBe("");
    expect(linkSeguro("/pt-br/sports")).toBe("");
    expect(linkSeguro("cloudbet.com")).toBe("");
  });

  it("recusa o que escaparia do atributo", () => {
    expect(linkSeguro('https://x.com/" onmouseover="alert(1)')).toBe("");
    expect(linkSeguro("https://x.com/<script>")).toBe("");
    expect(linkSeguro("https://x.com/a b")).toBe("");
  });

  it("devolve vazio para célula vazia, e não quebra", () => {
    expect(linkSeguro("")).toBe("");
    expect(linkSeguro("   ")).toBe("");
  });
});

/**
 * Os quatro parsers de célula: a fronteira entre a planilha e o site.
 *
 * Tudo que chega a eles é texto digitado por gente, em coluna de planilha, sem
 * validação nenhuma do outro lado. E os quatro têm a mesma obrigação: entender
 * o que dá para entender e, no que não der, cair num padrão seguro em vez de
 * produzir número errado.
 */
describe("parseResultado", () => {
  it("reconhece as quatro categorias", () => {
    expect(parseResultado("GREEN")).toBe("GREEN");
    expect(parseResultado("RED")).toBe("RED");
    expect(parseResultado("VOID")).toBe("VOID");
    expect(parseResultado("")).toBe("PENDENTE");
  });

  it("trata anulada e seus sinônimos como VOID", () => {
    // Estes cinco aparecem na planilha e significam a mesma coisa: stake
    // devolvida. Cair em RED tiraria dinheiro do grupo no papel.
    for (const palavra of [
      "VOID",
      "ANULADA",
      "ANULADO",
      "CANCELADO",
      "REEMBOLSADA",
      "DEVOLVIDO",
    ]) {
      expect(parseResultado(palavra)).toBe("VOID");
      expect(parseResultado(palavra.toLowerCase())).toBe("VOID");
    }
  });

  it("não deixa REEMBOLSADA cair em RED por conter a sílaba errada", () => {
    // A ordem das checagens importa: VOID é testado antes de tudo.
    expect(parseResultado("Reembolsada pela casa")).toBe("VOID");
    expect(parseResultado("Jogo cancelado")).toBe("VOID");
  });

  it("classifica HALF pelo sinal, não pela palavra LOST", () => {
    // "HALF LOST" contém LOST. Sem o desvio, cairia em RED por acidente — e o
    // lucro real vem da coluna LUCRO de qualquer jeito.
    expect(parseResultado("HALF WON")).toBe("GREEN");
    expect(parseResultado("HALF WIN")).toBe("GREEN");
    expect(parseResultado("HALF LOST")).toBe("RED");
  });

  it("aceita as variações de escrita que aparecem na planilha", () => {
    expect(parseResultado("win")).toBe("GREEN");
    expect(parseResultado("Ganha")).toBe("GREEN");
    expect(parseResultado("loss")).toBe("RED");
    expect(parseResultado("Perdida")).toBe("RED");
  });

  /**
   * As quatro conjugações que escapavam (#285).
   *
   * A casação é por substring, e a lista era de palavras inteiras: `GANHOU`
   * não contém `GANHA`, `WON` não contém `WIN`, `LOST` não contém `LOSS` e
   * `PERDEU` não contém `PERDIDA`. As quatro caíam em PENDENTE sem erro
   * nenhum — e uma PENDENTE com a coluna LUCRO preenchida sai de
   * `linhasParaBets` com o lucro declarado, ou seja, com lucro e sem stake.
   * Pela definição de ROI da #284 isso não dilui mais o número: **infla**.
   */
  it("entende as conjugações de ganhou e perdeu, e não só uma de cada", () => {
    for (const palavra of ["GANHOU", "WON", "GANHA"]) {
      expect(parseResultado(palavra), palavra).toBe("GREEN");
      expect(parseResultado(palavra.toLowerCase()), palavra).toBe("GREEN");
    }
    for (const palavra of ["LOST", "PERDEU", "PERDIDA"]) {
      expect(parseResultado(palavra), palavra).toBe("RED");
      expect(parseResultado(palavra.toLowerCase()), palavra).toBe("RED");
    }
  });

  it("reconhece a conjugação dentro da frase, como a célula costuma vir", () => {
    // Quem digita à mão raramente escreve só a palavra, e é por isso que a
    // casação é por substring em vez de igualdade.
    expect(parseResultado("Ganhou na prorrogação")).toBe("GREEN");
    expect(parseResultado("Perdeu no último minuto")).toBe("RED");
  });

  /**
   * A ordem das três regras, presa por teste.
   *
   * Ela é significativa, e com radical na lista ficou mais fácil de quebrar:
   * `GANH` e `PERD` casam dentro de frase, então "anulada, ganhou o reembolso"
   * viraria GREEN se VOID não fosse decidido antes de tudo. E `HALF` tem de
   * continuar antes de GREEN/RED, porque "HALF LOST" contém `LOST`.
   */
  it("decide VOID antes de tudo, e HALF antes de GREEN e RED", () => {
    // As duas células trazem palavra de anulada e palavra de resolvida.
    // Anulada manda: a stake voltou, não houve ganho nem perda.
    expect(parseResultado("Anulada, ganhou o reembolso")).toBe("VOID");
    expect(parseResultado("Cancelado — perdeu a validade")).toBe("VOID");

    // E o parcial continua indo pelo sinal. "Half ganhou" acerta porque o
    // desvio do HALF consulta a mesma lista de GREEN, e não só WON e WIN.
    expect(parseResultado("HALF LOST")).toBe("RED");
    expect(parseResultado("HALF WON")).toBe("GREEN");
    expect(parseResultado("Half ganhou")).toBe("GREEN");
  });

  it("no que não reconhece, assume pendente", () => {
    // Pendente é o padrão seguro: não entra na taxa de acerto e não inventa
    // lucro nenhum.
    expect(parseResultado("aguardando")).toBe("PENDENTE");
    expect(parseResultado("???")).toBe("PENDENTE");
  });
});

describe("parseCurrency", () => {
  it("lê o formato brasileiro com milhar e centavo", () => {
    expect(parseCurrency("R$ 150,00")).toBe(150);
    expect(parseCurrency("R$11.771,29")).toBe(11771.29);
  });

  it("entende prejuízo", () => {
    expect(parseCurrency("-R$ 50,00")).toBe(-50);
    expect(parseCurrency("-R$160,00")).toBe(-160);
  });

  it("devolve 0 para célula vazia ou texto", () => {
    expect(parseCurrency("")).toBe(0);
    expect(parseCurrency("—")).toBe(0);
  });
});

describe("parseOdd", () => {
  it("aceita vírgula e ponto", () => {
    expect(parseOdd("2,50")).toBe(2.5);
    expect(parseOdd("1.85")).toBe(1.85);
  });

  it("cai em 1.0 quando não dá para ler", () => {
    // 1.0 é o neutro: não multiplica lucro nenhum para cima.
    expect(parseOdd("")).toBe(1);
    expect(parseOdd("n/a")).toBe(1);
  });
});

describe("parseUnidades", () => {
  it("entende as formas que a mensagem do canal usa", () => {
    expect(parseUnidades("0.25")).toBe(0.25);
    expect(parseUnidades("0,25")).toBe(0.25);
    expect(parseUnidades("0.25u")).toBe(0.25);
    expect(parseUnidades("1u")).toBe(1);
    expect(parseUnidades("-0,5")).toBe(-0.5);
    expect(parseUnidades("1.234,5")).toBe(1234.5);
  });

  /**
   * O contrário do `parseOdd`, de propósito: odd ausente vale 1, que é
   * multiplicador neutro; stake ausente vale 0, porque não houve aposta.
   * Trocados, uma linha vazia viraria uma unidade apostada.
   */
  it("devolve zero para vazio, e não um", () => {
    expect(parseUnidades("")).toBe(0);
    expect(parseUnidades("abc")).toBe(0);
  });
});

/**
 * A frase que ensina a forma da planilha a quem vê o erro (#207).
 *
 * Ela chega à tela, pela cadeia `throw` → campo `error` da API → `setErro`. E
 * ficou meses errada: nomeava TIPSTER e "VALOR ou UNIDADES" depois de a #199
 * eleger ADM e STAKE_U. Nada a prendia, porque era string datilografada.
 *
 * Agora sai de `COLUNAS_ESPERADAS`, derivada de `NOMES` e `OBRIGATORIOS` — e
 * estas asserções são o que torna a derivação visível.
 */
describe("as colunas que a mensagem de erro nomeia", () => {
  it("são as oito obrigatórias, pelo nome canônico de cada uma", () => {
    expect(COLUNAS_ESPERADAS).toEqual([
      "DATA",
      "ESPORTE",
      "ADM",
      "PARTIDA",
      "TIP",
      "CASA",
      "ODD",
      "RESULTADO",
    ]);
  });

  it("nomeiam o canônico, e não o sinônimo histórico", () => {
    // O defeito que a #207 consertou, em uma linha.
    expect(COLUNAS_ESPERADAS).toContain("ADM");
    expect(COLUNAS_ESPERADAS).not.toContain("TIPSTER");
  });

  it("as duas de stake vêm com a canônica primeiro", () => {
    expect(COLUNAS_DE_STAKE).toEqual(["STAKE_U", "VALOR"]);
  });

  it("a linha de log do site é composta da lista, e não datilografada", () => {
    // Datilografar a lista de volta é exatamente o que a deixou envelhecer:
    // ela nomeou TIPSTER por meses sem nada acusar.
    //
    // Deixou de ser "a frase do site" na #176: `mensagemDeCabecalho` virou
    // detalhe de log, e quem escreve a frase da tela é `src/texto/avisos.ts`,
    // a partir da causa `cabecalho`. O nome da função ficou de propósito —
    // esta asserção o procura por `indexOf`, de seis arquivos de distância, e
    // renomeá-la quebraria o teste aqui sem nenhum aviso em `sheets.ts`.
    const codigo = readFileSync("src/lib/sheets.ts", "utf8");
    const i = codigo.indexOf("function mensagemDeCabecalho");
    expect(i, "a função sumiu de sheets.ts").toBeGreaterThan(-1);
    const corpo = codigo.slice(i, i + 800);

    expect(corpo).toContain("COLUNAS_ESPERADAS");
    expect(corpo).toContain("COLUNAS_DE_STAKE");
    expect(corpo).not.toContain("DATA, ESPORTE, ");
  });

  /*
   * A gêmea datilografada do painel-ponte.
   *
   * `apps-script/Painel.gs` repete a frase à mão: ela não passa pelo gerador,
   * porque `mensagemDeCabecalho` mora em `sheets.ts`, que o bundle não leva.
   * Enquanto for cópia, o que impede as duas de divergirem é esta leitura.
   * Desduplicar de verdade é a #208.
   */
  it("a gêmea do painel-ponte nomeia as mesmas colunas", () => {
    const painel = readFileSync("apps-script/Painel.gs", "utf8");
    const i = painel.indexOf("não tem um cabeçalho reconhecível");
    expect(i, "a frase sumiu do painel-ponte").toBeGreaterThan(-1);
    const frase = painel.slice(i, i + 400);

    for (const coluna of [...COLUNAS_ESPERADAS, ...COLUNAS_DE_STAKE]) {
      expect(frase, `o painel não nomeia ${coluna}`).toContain(coluna);
    }
    // E não ficou com os nomes de antes da #199.
    expect(frase).not.toContain("TIPSTER");
    expect(frase).not.toContain("UNIDADES");
  });
});

describe("ordenarApostas", () => {
  const HOJE = new Date("2026-09-14T12:00:00Z");

  function aposta(data: string, resultado: BetItem["resultado"], id: string): BetItem {
    return {
      id,
      data,
      esporte: "Futebol",
      tipster: "Manel",
      partida: "A x B",
      tip: "Campeão",
      casa: "Bet365",
      odd: 5,
      valor: 100,
      unidades: 1,
      resultado,
      lucro: 0,
    };
  }

  it("manda a pendente de data futura para o fim", () => {
    // Era o defeito: "Longo Prazo - Libertadores + Brasileirão", lançada com a
    // data da final, ficava acima das apostas do dia. Quem abria o feed lia a
    // primeira linha como a mais recente, e não era.
    const ordenadas = ordenarApostas(
      [
        aposta("20/12/2026", "PENDENTE", "longo-prazo"),
        aposta("14/09/2026", "GREEN", "hoje"),
        aposta("13/09/2026", "RED", "ontem"),
      ],
      HOJE
    );
    expect(ordenadas.map((b) => b.id)).toEqual(["hoje", "ontem", "longo-prazo"]);
  });

  it("entre as de longo prazo, a que resolve antes vem primeiro", () => {
    const ordenadas = ordenarApostas(
      [
        aposta("20/12/2026", "PENDENTE", "dezembro"),
        aposta("01/11/2026", "PENDENTE", "novembro"),
      ],
      HOJE
    );
    expect(ordenadas.map((b) => b.id)).toEqual(["novembro", "dezembro"]);
  });

  it("devolve a aposta ao lugar cronológico quando o resultado sai", () => {
    // Deixa de ser pendente: volta a ser notícia, e notícia vai para o topo.
    const ordenadas = ordenarApostas(
      [aposta("20/12/2026", "GREEN", "resolvida"), aposta("14/09/2026", "GREEN", "hoje")],
      HOJE
    );
    expect(ordenadas.map((b) => b.id)).toEqual(["resolvida", "hoje"]);
  });

  it("não trata a aposta de hoje como futura", () => {
    const ordenadas = ordenarApostas(
      [
        aposta("13/09/2026", "GREEN", "ontem"),
        aposta("14/09/2026", "PENDENTE", "hoje-pendente"),
      ],
      HOJE
    );
    expect(ordenadas.map((b) => b.id)).toEqual(["hoje-pendente", "ontem"]);
  });

  it("mantém o desempate dentro do mesmo dia", () => {
    const ordenadas = ordenarApostas(
      [
        aposta("14/09/2026", "GREEN", "primeira"),
        aposta("14/09/2026", "GREEN", "segunda"),
      ],
      HOJE
    );
    expect(ordenadas.map((b) => b.id)).toEqual(["segunda", "primeira"]);
  });

  it("aguenta lista vazia", () => {
    expect(ordenarApostas([], HOJE)).toEqual([]);
  });
});
