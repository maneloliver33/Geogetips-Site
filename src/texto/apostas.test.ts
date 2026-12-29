import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

import { IDIOMA_PADRAO, IDIOMAS } from "@/lib/caminhos";
import { describe, expect, it } from "vitest";
import { formatarOdd } from "@/lib/format";
import { APOSTAS_PT, textoDasApostas } from "./apostas";
import type { Periodo, Trecho } from "./forma";

/**
 * A trava do texto de Apostas (#127).
 *
 * Os textos esperados aqui **foram lidos da tela rodando**, com
 * `NEXT_PUBLIC_USE_MOCK=1`, antes da extração: um retrato de vinte estados, com
 * o `innerText` do `main#conteudo` e a varredura de `aria-label`, `title`,
 * `placeholder`, `caption`, `option` e `.sr-only` em cada um. Não são o que eu
 * acho que a tela dizia — são o que ela dizia.
 *
 * Três entradas o retrato **não** alcançou, e por isso elas estão travadas
 * aqui e em nenhum outro lugar:
 *
 * - `vazio.naAba`, que precisa de uma aba sem aposta nenhuma — no modo
 *   demonstração toda aba válida devolve as mesmas onze apostas
 *   (`src/app/api/bets/route.ts`);
 * - `mais.rotulo` e `mais.quantos`, que só aparecem acima de cem apostas.
 *
 * E uma saída que o retrato não viu: `resumo.oddMedia` com travessão, porque
 * nenhum dos vinte recortes chegou a odd média zero.
 */

const T = textoDasApostas(IDIOMA_PADRAO);

/**
 * Os dicionários que declaram o idioma dos **próprios números**, e o que cada um
 * declara hoje.
 *
 * Seis deles escrevem número dentro da frase — `11,771.29` no meio de uma
 * sentença — e por isso precisam de um locale, que não vem da tela como vem nos
 * cartões. Cada um o declara em duas linhas:
 *
 * ```ts
 * const NUMEROS_EN = "en" satisfies Idioma;
 * const NUMEROS_PT = NUMEROS_EN;
 * ```
 *
 * A primeira está certa e explicada no docblock de cada arquivo: um dicionário
 * escreve um idioma só, então o idioma dos números dele é constante. A segunda é
 * dívida — o dicionário português manda formatar em inglês.
 *
 * ## Por que a lista é varrida, e não datilografada
 *
 * Porque a #646 acabou de pagar o preço de uma cerca que media forma em vez de
 * medir o que existe. Datilografada, o sétimo dicionário a precisar de locale
 * entra sem entrar na lista, e a lista continua a anunciar-se completa.
 *
 * ## Por que é constante de módulo
 *
 * Pelo motivo da #651: dentro do `it`, o `git ls-files` e as leituras pagam-se
 * dentro do relógio da prova, e o `testTimeout` aqui é o padrão de cinco
 * segundos. O preço é levantar o processo do git, não ler o disco, e com os
 * oitenta e cinco processos que `npm run teste` levanta ao mesmo tempo é o que
 * falta para reprovar sem razão.
 */
const LOCALE_DOS_DICIONARIOS: ReadonlyArray<{
  arquivo: string;
  constante: string;
  idioma: string;
  usos: number;
}> = execFileSync("git", ["ls-files", "src/texto"], { encoding: "utf8" })
  .split("\n")
  .filter((f) => f.endsWith(".ts") && !f.includes(".test."))
  .flatMap((arquivo) => {
    const fonte = readFileSync(arquivo, "utf8");
    return [...fonte.matchAll(/^const (\w+)_PT = (\w+)_EN;$/gm)].map(([, nome, base]) => {
      const declarado = fonte.match(
        new RegExp(`^const ${base}_EN = "(\\w+)" satisfies Idioma;$`, "m")
      );
      return {
        arquivo,
        constante: `${nome}_PT`,
        idioma: declarado?.[1] ?? "",
        // Menos um: a própria linha da declaração também casa o nome.
        usos: [...fonte.matchAll(new RegExp(`\\b${nome}_PT\\b`, "g"))].length - 1,
      };
    });
  });

/** O `Trecho[]` do jeito que a tela o lê em voz alta: só o texto, em ordem. */
const corrido = (partes: readonly Trecho[]) =>
  partes.map((p) => (typeof p === "string" ? p : p.forte)).join("");

/** Só os trechos destacados, para provar quais são e quantos. */
const destaques = (partes: readonly Trecho[]) =>
  partes.filter((p): p is Exclude<Trecho, string> => typeof p !== "string");

// As duas preposições são as que `periodoDaAba` monta em `forma.ts`: em inglês
// ela muda entre o mês e o agregado. O nome do mês é a aba da planilha, e não
// se traduz.
const MES: Periodo = { agregado: false, nome: "August 2026" };
const TODAS: Periodo = { agregado: true, nome: "all months" };

describe("texto das apostas", () => {
  it("o subtítulo sai nas quatro formas medidas, agora em inglês", () => {
    expect(corrido(T.escopo(MES, ""))).toBe("Chronological feed in August 2026.");
    expect(corrido(T.escopo(MES, "24 Aug 2026 to 26 Aug 2026"))).toBe(
      "Chronological feed in August 2026 (24 Aug 2026 to 26 Aug 2026)."
    );
    expect(corrido(T.escopo(TODAS, ""))).toBe("Chronological feed over all months.");
    expect(corrido(T.escopo(TODAS, "on 25 Aug 2026"))).toBe(
      "Chronological feed over all months (on 25 Aug 2026)."
    );
  });

  it("o subtítulo tem um destaque só, o nome do período, e sem papel", () => {
    // É a divergência que `painel.ts` anuncia: lá o intervalo vai em <strong>,
    // aqui o parêntese sai sem destaque nenhum. Um destaque só não precisa de
    // papel — quem desenha é a tela.
    const comIntervalo = T.escopo(MES, "24 Aug 2026 to 26 Aug 2026");
    expect(destaques(comIntervalo)).toEqual([{ forte: "August 2026" }]);
    expect(destaques(comIntervalo).every((d) => d.papel === undefined)).toBe(true);
    expect(destaques(T.escopo(TODAS, ""))).toEqual([{ forte: "all months" }]);
  });

  // Invertida na #180: cobrava "Baixar as 1 apostas", para o conserto ser uma
  // decisão com vermelho junto.
  it("o título do CSV põe a aposta no singular quando é uma só", () => {
    // Em português era o **artigo** que mudava junto do substantivo, e era por
    // isso que são duas frases inteiras em vez de uma com `contagem` no meio.
    // Em inglês o artigo é "the" nos dois ramos, e sobrou a palavra — ver o
    // topo de `apostas.ts`.
    expect(T.csv.titulo(1)).toBe(
      "Download the 1 bet in the filter, to open in Excel or Google Sheets"
    );
    // Zero vem no plural, e em inglês também é o certo — é a mesma regra que
    // `forma.test.ts` fixa para `contagem`.
    expect(T.csv.titulo(0)).toBe(
      "Download the 0 bets in the filter, to open in Excel or Google Sheets"
    );
    expect(T.csv.titulo(7)).toBe(
      "Download the 7 bets in the filter, to open in Excel or Google Sheets"
    );
    // O milhar vem com separador, porque a entrada recebe número cru e formata
    // aqui dentro. **Qual** separador é da camada de formatação
    // (`localeDosNumeros`, em `src/lib/format.ts`), e não deste arquivo — e é
    // por isso que a frase fica datilografada e só o separador é classe de
    // caracteres. Chamar `formatarInteiro` dos dois lados, como esta linha fazia,
    // deixava a parte numérica tautológica: ficaria verde até se o separador
    // desaparecesse, e o comentário acima passaria a afirmar o que nada prova.
    expect(T.csv.titulo(1000)).toMatch(
      /^Download the 1[.,]000 bets in the filter, to open in Excel or Google Sheets$/
    );
  });

  it("o rodapé do Green/Red emenda a anulada com espaço e ponto médio", () => {
    // " · 1 void": o espaço da frente vinha de um {" "} no JSX e o ponto médio
    // é U+00B7. "void" em minúscula aqui, "Void" no filtro, "VOID" na pílula —
    // as três grafias ficam, e o topo de apostas.ts diz por quê.
    expect(T.resumo.voids("1")).toBe(" · 1 void");
    expect(T.resumo.voids("1")).toContain("·");
    expect(T.resultado.rotulos.VOID).toBe("Void");
  });

  it("a odd média aceita o número e o travessão", () => {
    expect(T.resumo.oddMedia("2.10")).toBe("average odd 2.10");
    expect(T.resumo.oddMedia(T.resumo.semValor)).toBe("average odd —");
  });

  it("os cinco rótulos do filtro de resultado saem na forma medida", () => {
    // As chaves são o estado, a comparação contra `bet.resultado` e o
    // `?resultado=` do endereço. Só o lado direito é texto — e por isso
    // "Pendente" virou "Pending" sem o `?resultado=pendente` mudar.
    expect(T.resultado.rotulos).toEqual({
      TODAS: "All",
      GREEN: "Green",
      RED: "Red",
      VOID: "Void",
      PENDENTE: "Pending",
    });
  });

  it("o separador das faixas de odd é o que o formatador escreve", () => {
    // Estes três rótulos escrevem o separador decimal **dentro da string**, e
    // são os únicos números da tela que não saem de `localeDosNumeros`. O
    // `GLOSSARIO.md:402-404` decidiu que o ponto fica — mas a decisão não era
    // conferida por nada, nos dois idiomas.
    //
    // A auditoria da #488 trocou `"< 1.8"` por `"< 1,8"` em português e **430
    // provas continuaram verdes**: a sonda de `preparo.test.ts` descarta-os por
    // não terem letra, e o rótulo passava a discordar da odd formatada ao lado,
    // na mesma tela, sem nenhum vermelho.
    //
    // A conferência não é contra um sinal datilografado aqui — isso só mudava o
    // lugar do problema. É contra o que o formatador de odds de fato escreve:
    // no dia em que o locale de um idioma virar, é este teste que manda vir
    // mexer nos rótulos, que é exatamente o aviso que o topo de `apostas.ts`
    // dava em prosa e ninguém executava.
    //
    // Desde a #468 o separador segue o **idioma**, então cada dicionário tem de
    // bater com o separador do idioma dele — e não todos com o do inglês, que é
    // o que esta prova cobrava antes. Enquanto `IDIOMAS` tiver um idioma só não
    // há segundo separador para comparar, e o dicionário português é cobrado
    // contra o mesmo: ele ainda não está ligado em `APOSTAS_POR_IDIOMA`.
    //
    // A asserção de tamanho de `IDIOMAS` é a cerca disso. Sem ela, acrescentar
    // "pt" à lista deixaria esta prova a exigir ponto decimal num dicionário
    // que passaria a escrever vírgula — verde contra o defeito que ela existe
    // para apanhar.
    expect(
      IDIOMAS.length,
      "IDIOMAS cresceu: os rótulos de faixa de odd deste arquivo têm de passar a ser " +
        "cobrados contra o separador do idioma de cada um. O locale dos números dos " +
        "dicionários é cobrado pela prova de baixo, e são seis arquivos"
    ).toBe(1);

    const separador = formatarOdd(1.8, IDIOMA_PADRAO).replace(/\d/g, "");
    expect(separador).toHaveLength(1);

    for (const [idioma, faixas] of [
      ["en", T.odd.faixas],
      ["pt", APOSTAS_PT.odd.faixas],
    ] as const) {
      for (const chave of ["BAIXA", "MEDIA", "ALTA"] as const) {
        const rotulo = faixas[chave];
        const outro = separador === "." ? "," : ".";
        expect(
          rotulo,
          `${idioma}.${chave} = "${rotulo}" não usa o separador de formatarOdd ("${separador}")`
        ).toContain(separador);
        expect(
          rotulo,
          `${idioma}.${chave} usa o separador do outro locale`
        ).not.toContain(outro);
      }
    }
  });

  it("a varredura acha os dicionários que declaram o idioma dos números (#650)", () => {
    // CONTROLE POSITIVO, e aqui ele não é cerimônia: a prova de baixo passa
    // enquanto houver um idioma só. Se esta varredura deixasse de casar — nome
    // trocado, formatação do Biome diferente, declaração escrita noutra linha —
    // a lista ficaria vazia e a prova de baixo ficaria verde a dizer que cobre
    // seis arquivos que ela já não vê. É o defeito que a #646 acabou de tirar de
    // outra cerca deste repositório.
    expect(
      LOCALE_DOS_DICIONARIOS.length,
      "a varredura não achou dicionário nenhum: o padrão deixou de casar"
    ).toBeGreaterThanOrEqual(6);

    // Todos apontam ao mesmo idioma, que é o único publicado. No dia em que um
    // deles apontar a outro, esta linha é que diz qual.
    const foraDoPadrao = LOCALE_DOS_DICIONARIOS.filter((d) => d.idioma !== IDIOMA_PADRAO);
    expect(
      foraDoPadrao.map((d) => `${d.arquivo}: ${d.constante} = "${d.idioma}"`),
      "dicionário com locale que não é o idioma padrão"
    ).toEqual([]);

    // Declaração que não se usa é dívida sem juro: some da conta e fica no
    // código. Se um dicionário parar de escrever número na frase, a dupla sai.
    const semUso = LOCALE_DOS_DICIONARIOS.filter((d) => d.usos === 0);
    expect(
      semUso.map((d) => `${d.arquivo}: ${d.constante}`),
      "constante de locale declarada e nunca usada: tire a dupla em vez de a manter"
    ).toEqual([]);
  });

  it("IDIOMAS crescer cobra o locale dos números dos seis, um a um (#650)", () => {
    // A dívida: cada um destes arquivos escreve número **dentro da frase** e
    // declara `<X>_PT = <X>_EN`, ou seja, manda o dicionário português formatar
    // em inglês. Com um idioma só isso é consistente — o português nem está
    // ligado no mapa por idioma. No dia em que `"pt"` entrar em `IDIOMAS`, as
    // frases portuguesas escrevem `11,771.29` onde a tela à volta escreve
    // `11.771,29`: o separador trocado dentro da frase, com o resto traduzido.
    //
    // O compilador **não** apanha isto, e está medido: plantei `"pt"` em
    // `IDIOMAS` e `tsc` deu 103 erros, nenhum nomeando estas constantes. O
    // `Record<Idioma, …>` de cada mapa obriga a voltar ao arquivo para ligar o
    // dicionário, e o docblock de cada um usa isso como garantia — mas ligar o
    // dicionário compila com a constante como está. A garantia é de visitar o
    // arquivo, não de consertar a linha.
    //
    // Por isso a cerca é esta, e por isso ela **nomeia os seis**. Antes da #650
    // a única que apanhava era a dos rótulos de faixa, logo acima, e a mensagem
    // dela dizia "cada dicionário aqui" — e "aqui" era um arquivo de seis.
    const emFalta = LOCALE_DOS_DICIONARIOS.map(
      (d) => `${d.arquivo} (${d.constante}, ${d.usos} uso${d.usos === 1 ? "" : "s"})`
    );

    expect(
      IDIOMAS.length,
      `IDIOMAS cresceu: o locale dos números destes dicionários ainda aponta ao idioma padrão, e cada um tem de passar a apontar ao idioma dele:\n- ${emFalta.join("\n- ")}`
    ).toBe(1);
  });

  it("os rótulos das faixas de odd trazem os limiares e a meia-risca", () => {
    // O decimal é ponto, como o resto dos números em inglês, e está escrito à
    // mão: estes quatro não passam por `localeDosNumeros`.
    expect(T.odd.faixas).toEqual({
      TODAS: "All",
      BAIXA: "< 1.8",
      MEDIA: "1.8 – 3.0",
      ALTA: "> 3.0",
    });
    // Meia-risca (U+2013), não hífen: os dois são indistinguíveis numa revisão.
    expect(T.odd.faixas.MEDIA).toContain("–");
    expect(T.odd.faixas.MEDIA).not.toContain("-");
    // Os números repetem à mão os limiares que o filtro compara como 1.8 e 3.0.
    // Nada liga os dois, e este teste não consegue ligar: os limiares moram na
    // página e não são exportados. Fica registrado no topo de apostas.ts.
    expect(T.odd.rotulo).toBe("Odd:");
  });

  it("a contagem do dia usa a função comum, com os parênteses", () => {
    expect(T.dias.contagem(1)).toBe("(1 bet)");
    expect(T.dias.contagem(2)).toBe("(2 bets)");
    expect(T.dias.contagem(3)).toBe("(3 bets)");
    // Zero é plural, e `contagem` congela isso de propósito — era o que o
    // português do Brasil pedia, e é também o que o inglês pede. Ver `forma.ts`.
    expect(T.dias.contagem(0)).toBe("(0 bets)");
  });

  it("as duas ausências são frases diferentes", () => {
    expect(T.vazio.naAba(MES)).toBe("No bets recorded in August 2026.");
    expect(T.vazio.naAba(TODAS)).toBe("No bets recorded over all months.");
    expect(T.vazio.nosFiltros).toBe("No bets match the filters.");
  });

  it("a linha da aposta nomeia a partida e o mercado, e o retrato confere", () => {
    // A partida e a tip vêm da planilha e entram cruas: "Gols" aqui é dado.
    expect(T.linha.aria({ partida: "Palmeiras x Flamengo", tip: "Over 2.5 Gols" })).toBe(
      "View details: Palmeiras x Flamengo, Over 2.5 Gols"
    );
    expect(T.linha.odd("2.10")).toBe("@2.10");
  });

  it("os dois travessões da tela são entradas separadas", () => {
    // Mesmo glifo, razões diferentes: um é "não há o que calcular" nos cartões
    // de taxa e de ROI, o outro é "esta aposta não tem lucro". Separados para a
    // #128 poder traduzir um sem o outro. O terceiro travessão da tela é o
    // `SEM_DATA` de `src/lib/padroes.ts`, que é sentinela e não vem daqui.
    expect(T.resumo.semValor).toBe("—");
    expect(T.linha.semLucro).toBe("—");
  });

  it("a tabela tem a legenda falada e os oito cabeçalhos na ordem das colunas", () => {
    expect(T.tabela.legenda({ agregado: false, nome: "November 2026" })).toBe(
      "Bets recorded in November 2026"
    );
    expect([
      T.tabela.data,
      T.tabela.esporte,
      T.tabela.partida,
      T.tabela.casa,
      T.tabela.odd,
      T.tabela.valor,
      T.tabela.status,
      T.tabela.lucro,
    ]).toEqual([
      "Date",
      "Sport",
      "Match / Market",
      "Bookmaker",
      "Odd",
      "Stake",
      "Status",
      "Profit",
    ]);
  });

  it("o rodapé da tabela, que a suíte de tela não alcança, fica travado aqui", () => {
    expect(T.mais.rotulo(100)).toBe("Show 100 more");
    // Os dois números chegam já formatados, e quem formata é `format.ts`.
    expect(T.mais.quantos({ exibindo: "100", total: "2,452" })).toBe(
      "Showing 100 of 2,452 bets"
    );
  });

  it("os três filtros múltiplos têm rótulo vazio e substantivo", () => {
    // O `vazio` sai em dois papéis dentro do SeletorMultiplo — rótulo do botão
    // e nome da lista aberta —, e o substantivo entra na contagem
    // ("2 bookmakers") e na frase de limpar o filtro, que moram em
    // `controles.ts`: as duas metades têm de virar juntas.
    expect(T.filtros.esportes.vazio).toBe("All Sports");
    expect(T.filtros.casas.vazio).toBe("All Bookmakers");
    expect(T.filtros.adms.vazio).toBe("All Tipsters");
    expect([
      T.filtros.esportes.substantivo,
      T.filtros.casas.substantivo,
      T.filtros.adms.substantivo,
    ]).toEqual(["sports", "bookmakers", "tipsters"]);
  });

  it("os rótulos que a suíte de tela segura estão escritos como ela os procura", () => {
    // Dez arquivos de `e2e/` acham elemento por estes textos. Mudar um aqui
    // sem mudar lá derruba a suíte — barulhento, que é o caso fácil; este
    // teste é a primeira linha vermelha, antes de a suíte rodar.
    expect(T.csv.rotulo).toBe("Download CSV");
    expect(T.busca.rotulo).toBe("Search bets");
    // As três reticências são três pontos, como antes: só as palavras viraram.
    expect(T.busca.dica).toBe("Search match, market, bookmaker, tipster...");
    expect(T.dias.expandir).toBe("Expand all");
    expect(T.dias.recolher).toBe("Collapse all");
    expect(T.resultado.aria).toBe("Filter by result");
    expect(T.odd.aria).toBe("Filter by odd range");
    expect(T.vista.aria).toBe("View mode");
    expect(T.vista.cartoes).toBe("View as cards");
    expect(T.vista.tabela).toBe("View as table");
    expect([T.resumo.lucro, T.resumo.greenRed, T.resumo.acerto, T.resumo.roi]).toEqual([
      "Filter Profit",
      "Green / Red",
      "Win Rate",
      "Filter ROI",
    ]);
  });
  // O diálogo de detalhe. Os textos foram lidos do diálogo aberto no site
  // rodando, na aposta Barcelona x Real Madrid.

  it("o diálogo se anuncia pela partida e numera a linha da planilha", () => {
    const D = T.detalhe;
    expect(D.rotulo("Barcelona x Real Madrid")).toBe(
      "Bet details: Barcelona x Real Madrid"
    );
    expect(D.id("bet-1")).toBe("ID: bet-1");
    expect(D.fechar).toBe("Close details");
  });

  it("os rótulos dos campos saem na forma em inglês", () => {
    const D = T.detalhe;
    expect(D.partida).toBe("Match / Fixture");
    expect(D.tip).toBe("Market / Tip");
    expect(D.odd).toBe("Odd");
    expect(D.valor).toBe("Stake");
    expect(D.lucro).toBe("Profit / Loss");
    expect(D.semLucro).toBe("—");
    expect(D.esporte).toBe("Sport:");
    expect(D.casa).toBe("Bookmaker:");
    expect(D.adm).toBe("Tipster:");
    expect(D.data).toBe("Date:");
  });

  it("os rótulos do diálogo não são os da tabela, mesmo quando a palavra é a mesma", () => {
    // Cabeçalho de coluna e rótulo de campo cabem palavras diferentes, e um
    // dos três já diverge hoje. Separados de propósito.
    expect(T.detalhe.odd).toBe(T.tabela.odd);
    expect(T.detalhe.valor).toBe(T.tabela.valor);
    expect(T.detalhe.lucro).not.toBe(T.tabela.lucro);
    expect(T.tabela.lucro).toBe("Profit");
  });

  it("os dois botões do rodapé do diálogo, e o que o de copiar vira", () => {
    expect(T.detalhe.copiar).toBe("Copy tip");
    expect(T.detalhe.copiado).toBe("Copied!");
    expect(T.detalhe.fecharBotao).toBe("Close");
    // O de cima é só ícone e tem nome acessível; o de baixo é escrito.
    expect(T.detalhe.fecharBotao).not.toBe(T.detalhe.fechar);
  });
});
