import { IDIOMA_PADRAO } from "@/lib/caminhos";
import { describe, expect, it } from "vitest";
import type { Trecho } from "./forma";
import { MOLDURA_PT, textoDaMoldura } from "./moldura";

/**
 * A trava da moldura (#127).
 *
 * O menu e o rodapé aparecem em toda tela, e o leitor de tela depende dos
 * rótulos de navegação — que ninguém vê e nenhuma conferência visual cobre.
 */

const T = textoDaMoldura(IDIOMA_PADRAO);

/**
 * O `Trecho[]` do jeito que a tela o lê em voz alta: só o texto, em ordem.
 *
 * O parâmetro pede `Trecho`, que é o que estas frases são.
 *
 * Entre a #474 e a #486 pedia menos — `readonly (string | { forte: string })[]`
 * —, porque `Molde<Trecho>` não era `Trecho`: o molde alargava o `papel` de
 * união fechada para `string`, e `MOLDURA_PT.rodape.ajuda()` não entrava onde
 * `MOLDURA.rodape.ajuda()` entrava. A #486 fechou o furo no tipo, e a
 * assinatura voltou.
 *
 * **Esta volta é prova, e não arrumação.** Se o molde tornar a alargar o
 * `papel`, as chamadas com `MOLDURA_PT` abaixo param de compilar — é por isso
 * que o parâmetro largo não podia ficar.
 */
const corrido = (partes: readonly Trecho[]) =>
  partes.map((p) => (typeof p === "string" ? p : p.forte)).join("");

describe("texto da moldura", () => {
  it("os nomes curtos são os que o menu e o rodapé escrevem", () => {
    expect(T.rotas.home).toBe("Home");
    expect(T.rotas.painel).toBe("Dashboard");
    expect(T.rotas.apostas).toBe("Bets");
    expect(T.rotas.historico).toBe("History");
    expect(T.rotas.adms).toBe("Tipsters");
    expect(T.rotas.estatisticas).toBe("Stats");
  });

  it("perguntas tem um nome curto só, e é FAQ", () => {
    // Era a única rota com dois: "FAQ" no menu e o título inteiro no rodapé e
    // no 404. Decisão de 24/11/2026.
    expect(T.rotas.perguntas).toBe("FAQ");
  });

  it("nenhuma rota tem dois nomes curtos", () => {
    // A forma do registro é o que impede a divergência de voltar: cada rota
    // tem uma string, não um objeto com variantes. Se alguém precisar de uma
    // segunda grafia, esbarra aqui antes de ela chegar à tela.
    for (const [rota, nome] of Object.entries(T.rotas)) {
      expect(typeof nome, `${rota} deixou de ser um nome só`).toBe("string");
    }
  });

  it("os rótulos de navegação são os que o e2e cobra pelo papel", () => {
    // "Skip to content" e "Main navigation" são a convenção de acessibilidade
    // em inglês, e não a tradução palavra a palavra das frases que estavam aqui.
    expect(T.navegacao.principal).toBe("Main navigation");
    expect(T.navegacao.menu).toBe("Menu");
    expect(T.navegacao.abrir).toBe("Open menu");
    expect(T.navegacao.fechar).toBe("Close menu");
    expect(T.pularParaConteudo).toBe("Skip to content");
  });

  it("abrir e fechar não podem ser o mesmo texto", () => {
    // O botão troca de rótulo conforme o menu está aberto ou fechado. Se os
    // dois virassem a mesma frase, quem ouve a tela perderia a única pista de
    // que o clique fez alguma coisa — e nenhum teste de tela acusaria.
    expect(T.navegacao.abrir).not.toBe(T.navegacao.fechar);
  });

  it("nenhuma entrada está vazia", () => {
    let folhas = 0;
    const andar = (valor: unknown, caminho: string) => {
      if (typeof valor === "string") {
        folhas += 1;
        expect(valor.length, `${caminho} está vazia`).toBeGreaterThan(0);
        return;
      }
      for (const [chave, dentro] of Object.entries(valor as object)) {
        andar(dentro, `${caminho}.${chave}`);
      }
    };
    andar(T, "moldura");
    expect(folhas).toBeGreaterThan(10);
  });
  it("o botão de tema não muda de rótulo com o tema", () => {
    // Medido nas seis telas do retrato. O rótulo é fixo e quem diz a posição
    // é o `aria-pressed`: alternando, o leitor de tela anunciaria a posição
    // duas vezes e com palavras que se contradizem.
    expect(T.tema.rotulo).toBe("Dark theme");
    expect(T.tema.titulo).toBe("Switch between light and dark theme");
  });

  it("as quatro frases sobre a planilha são quatro, e não uma", () => {
    // Três estão na camada de texto e dizem promessas de tamanhos
    // diferentes. Se um dia virarem a mesma, que seja por decisão.
    expect(T.planilha).toBe("Check it line by line in the spreadsheet");
    expect(T.rodape.planilha).toBe("Public spreadsheet");
    expect(T.planilha).not.toBe(T.rodape.planilha);
  });

  it("o rodapé diz a idade mínima, o risco e para onde ligar", () => {
    // Os dois canais são os do Reino Unido desde a #307, que executou a decisão
    // de jurisdição da #130. Antes eram "Jogadores Anônimos" e "CVV 188" — e o
    // motivo da troca é medível, não estético: o 188 é a linha brasileira de
    // prevenção ao suicídio e não disca de fora do Brasil, então a frase
    // oferecia ajuda que não atendia quem a lia.
    //
    // A idade não mudou: `18+` e a proibição para menores ficaram, por decisão
    // registrada na #130 em 07/12.
    expect(T.rodape.aria).toBe("Footer");
    expect(T.rodape.selo18).toBe("18+");
    expect(corrido(T.rodape.responsavel())).toBe(
      "Prohibited for anyone under 18. Betting involves a risk of financial loss. " +
        "Only bet what you can afford to lose, and never to recover losses."
    );
    expect(corrido(T.rodape.ajuda())).toBe(
      "If gambling has stopped being fun, seek help: BeGambleAware · Samaritans 116 123."
    );
  });

  it("o rodapé em português manda ligar para quem atende do Brasil", () => {
    // A auditoria da #474 trocou `188` por `180` e **nada ficou vermelho**: o
    // inglês estava preso letra por letra desde a #127, e o português não estava
    // preso por nada. Número de linha de apoio é a última coisa que pode ficar
    // sem trava — errado, ele manda quem está em apuros discar para o vazio.
    //
    // O `188` foi conferido contra os relatórios do próprio CVV em 14/12/2026:
    // nacional, 24 horas, sem custo de ligação, por acordo com o Ministério da
    // Saúde em vigor desde 2015.
    expect(corrido(MOLDURA_PT.rodape.ajuda())).toBe(
      "Se apostar deixou de ser diversão, procure ajuda: Jogadores Anônimos · CVV 188."
    );

    // Os dígitos ganham asserção própria, além da frase inteira. A frase inteira
    // reprova por qualquer letra trocada e não diz qual; esta diz que o que
    // mudou foi o número, que é a parte que não se corrige por bom senso ao ler.
    expect(corrido(MOLDURA_PT.rodape.ajuda())).toContain("CVV 188");

    // E nunca os serviços britânicos: o `116 123` não atende do Brasil, e é
    // justamente o que esta issue veio desandar. `juridico.ts` continua a
    // citá-los, em inglês, pela #451 — por isso a guarda é desta frase, e não
    // do arquivo todo.
    expect(corrido(MOLDURA_PT.rodape.ajuda())).not.toContain("116 123");
    expect(corrido(MOLDURA_PT.rodape.ajuda())).not.toContain("Samaritans");

    expect(corrido(MOLDURA_PT.rodape.responsavel())).toBe(
      "Proibido para menores de 18 anos. Apostar envolve risco de perda " +
        "financeira. Aposte só o que você pode perder, e nunca para recuperar " +
        "prejuízo."
    );

    // O selo de idade fica `18+` nos dois idiomas, por decisão da #130.
    expect(MOLDURA_PT.rodape.selo18).toBe("18+");
  });

  it("a frase que separa o site de uma casa de apostas continua inteira", () => {
    // É o enquadramento legal do site. Perder qualquer das três negações
    // muda o que ele afirma ser.
    expect(T.rodape.naoSomos).toBe(
      "GeogeTips is a tool for recording and analysing results. We are not a " +
        "bookmaker, we do not broker bets and we do not guarantee returns. " +
        "Past performance does not indicate future results."
    );
    expect(T.rodape.naoSomos).toContain("We are not a bookmaker");
    expect(T.rodape.naoSomos).toContain("we do not broker bets");
    expect(T.rodape.naoSomos).toContain("we do not guarantee returns");
  });

  it("o trecho marcado de cada frase do rodapé é o que a tela desenha à parte", () => {
    const marcado = (partes: readonly Trecho[]) =>
      partes
        .filter((p) => typeof p !== "string")
        .map((p) => (p as { forte: string }).forte);
    expect(marcado(T.rodape.responsavel())).toEqual(["Prohibited for anyone under 18."]);
    // Este vira o link da entidade, e vem no meio da frase de propósito:
    // noutro idioma o telefone pode vir antes do nome.
    expect(marcado(T.rodape.ajuda())).toEqual(["BeGambleAware"]);

    // Em português o nome muda, e o destaque continua a ser um só: o telefone
    // vem depois do nome nos dois idiomas, mas a frase que o cerca é outra.
    expect(marcado(MOLDURA_PT.rodape.ajuda())).toEqual(["Jogadores Anônimos"]);
    expect(marcado(MOLDURA_PT.rodape.responsavel())).toEqual([
      "Proibido para menores de 18 anos.",
    ]);
  });

  it("a assinatura fecha a página", () => {
    // O slogan em minúscula no meio da frase, e em inglês britânico — "maths",
    // pela mesma razão que escolheu "bookmaker".
    expect(T.rodape.assinatura).toBe(
      "GeogeTips — maths that wins. Built on data, not hunches."
    );
  });
});
