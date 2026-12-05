import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  contagem,
  intervaloEmPalavras,
  mesEAno,
  periodoDaAba,
  rotuloDaAba,
} from "./forma";

/**
 * A trava dos primitivos da camada de texto.
 *
 * Os doze nomes de mês vieram de `lib/periodo.ts` e `lib/calendario.ts` na
 * #151, onde eram duas listas idênticas, e viraram inglês na #218. **Onze deles
 * não aparecem em retrato nenhum**: o mock tem um mês só, agosto de 2026, e é o
 * único que a suíte de tela alcança — nas três posições em que ele sai (o
 * cabeçalho do calendário, a legenda da tabela e a frase do total) mais a frase
 * da home. Os outros onze têm só esta trava, e é aqui que uma troca de nome
 * fica vermelha.
 *
 * `contagem` já era travada de dentro das seções que a usam; ganhou teste
 * próprio junto, porque é o outro primitivo de texto do arquivo.
 *
 * As quatro frases de `intervaloEmPalavras` vieram de `rotuloDoPeriodo`, em
 * `lib/date.ts`, no mesmo lote. Essas **aparecem** em retrato: a suíte de tela
 * passa `?de=` e `?ate=` em onze estados, e os quatro casos saem na tela. O que
 * se trava aqui é a frase em si, para a mudança não precisar do retrato para
 * ficar vermelha.
 *
 * As duas de `periodoDaAba` vieram de `trechoDaAba`, em `lib/constants.ts`, e
 * também aparecem: `?aba=TODOS` e `?aba=Agosto26` nas quatro telas que a
 * chamam, oito estados de retrato.
 */

describe("mesEAno", () => {
  it("escreve os doze meses com o ano, e sem preposição no meio", () => {
    expect(mesEAno({ ano: 2026, mes: 1 })).toBe("January 2026");
    expect(mesEAno({ ano: 2026, mes: 2 })).toBe("February 2026");
    expect(mesEAno({ ano: 2026, mes: 3 })).toBe("March 2026");
    expect(mesEAno({ ano: 2026, mes: 4 })).toBe("April 2026");
    expect(mesEAno({ ano: 2026, mes: 5 })).toBe("May 2026");
    expect(mesEAno({ ano: 2026, mes: 6 })).toBe("June 2026");
    expect(mesEAno({ ano: 2026, mes: 7 })).toBe("July 2026");
    expect(mesEAno({ ano: 2026, mes: 8 })).toBe("August 2026");
    expect(mesEAno({ ano: 2026, mes: 9 })).toBe("September 2026");
    expect(mesEAno({ ano: 2026, mes: 10 })).toBe("October 2026");
    expect(mesEAno({ ano: 2026, mes: 11 })).toBe("November 2026");
    expect(mesEAno({ ano: 2026, mes: 12 })).toBe("December 2026");
  });

  it("os doze vêm capitalizados, e em português era o contrário", () => {
    // Em português o nome ia em minúscula, porque entra no meio de frase e a
    // maiúscula do cabeçalho do calendário é do CSS (`first-letter:uppercase`):
    // capitalizar aqui duplicaria a maiúscula lá. Em inglês o mês é nome
    // próprio, vai com maiúscula no meio de frase, e o `first-letter` passa a
    // repetir a maiúscula que já está aqui, sem efeito nenhum.
    for (let mes = 1; mes <= 12; mes++) {
      const frase = mesEAno({ ano: 2026, mes });
      expect(frase[0]).toBe(frase[0].toUpperCase());
    }
  });

  it("os doze nomes são distintos, e nenhum tem acento", () => {
    // Em português só "março" tinha. Nenhum dos doze ingleses tem, e é o que
    // esta varredura passa a travar.
    const nomes = Array.from({ length: 12 }, (_, i) =>
      mesEAno({ ano: 2026, mes: i + 1 }).replace(" 2026", "")
    );
    expect(new Set(nomes).size).toBe(12);
    expect(nomes.filter((n) => /[À-ÿ]/.test(n))).toEqual([]);
  });

  it("o ano entra cru, sem separador de milhar", () => {
    // `formatarInteiro(2026)` devolveria "2.026" — "2,026" depois de virar o
    // locale de `lib/format.ts`. Ano não é contagem, então nenhum dos dois
    // separadores pode aparecer aqui.
    expect(mesEAno({ ano: 2026, mes: 8 })).toContain("2026");
    expect(mesEAno({ ano: 2026, mes: 8 })).not.toContain(".");
    expect(mesEAno({ ano: 2026, mes: 8 })).not.toContain(",");
  });
});

describe("contagem", () => {
  it("usa o singular só no um", () => {
    expect(contagem(1, "month", "months")).toBe("1 month");
    expect(contagem(2, "month", "months")).toBe("2 months");
  });

  it("zero vem no plural, e em inglês o CLDR concorda", () => {
    // `Intl.PluralRules("pt-BR").select(0)` devolve "one", e era contra isso
    // que o site escrevia "0 apostas". Em `en` o CLDR devolve "other", então a
    // regra congelada aqui coincide com a do idioma — ver o docblock de
    // `forma.ts`, que antes previa saída mudando no caso zero.
    expect(contagem(0, "bet", "bets")).toBe("0 bets");
  });

  it("acima de mil, o número vem com separador de milhar", () => {
    // O separador é de `lib/format.ts`, e não desta camada: quem virar o
    // `LOCALE_DOS_NUMEROS` de lá troca isto por "7,500 bets". A frase é daqui,
    // o ponto é de lá.
    expect(contagem(7500, "bet", "bets")).toBe("7.500 bets");
  });
});

describe("intervaloEmPalavras", () => {
  it("escreve os quatro casos", () => {
    // As datas entram já formatadas por `lib/date.ts`, no "14 Sep 2026" que
    // ele passa a devolver. Quem escreve as quatro preposições em volta é esta
    // função, e são elas que estão travadas aqui.
    expect(intervaloEmPalavras({ tipo: "dia", dia: "14 Sep 2026" })).toBe(
      "on 14 Sep 2026"
    );
    expect(
      intervaloEmPalavras({ tipo: "deAte", de: "01 Sep 2026", ate: "15 Sep 2026" })
    ).toBe("01 Sep 2026 to 15 Sep 2026");
    expect(intervaloEmPalavras({ tipo: "desde", de: "14 Sep 2026" })).toBe(
      "from 14 Sep 2026"
    );
    expect(intervaloEmPalavras({ tipo: "ate", ate: "14 Sep 2026" })).toBe(
      "until 14 Sep 2026"
    );
  });

  it("devolve vazio sem intervalo, e isso é contrato", () => {
    // O `Recorte` de `painel.ts` tem docblock que se apoia nisto para explicar
    // por que `comIntervalo` vem separado de `intervalo`: os dois dizem a mesma
    // coisa hoje porque esta função devolve vazio exatamente no `null`.
    expect(intervaloEmPalavras(null)).toBe("");
  });

  it("nenhuma das quatro tem espaço sobrando nas pontas", () => {
    // Entram no meio de frase — "… from 24 Aug 2026", "(24 Aug 2026 to
    // 26 Aug 2026)" —, então espaço na ponta aparece na tela. A varredura de
    // `painel.test.ts` não pega estas, porque não olha o que vem de função.
    const todas = [
      intervaloEmPalavras({ tipo: "dia", dia: "14 Sep 2026" }),
      intervaloEmPalavras({ tipo: "deAte", de: "01 Sep 2026", ate: "15 Sep 2026" }),
      intervaloEmPalavras({ tipo: "desde", de: "14 Sep 2026" }),
      intervaloEmPalavras({ tipo: "ate", ate: "14 Sep 2026" }),
    ];
    for (const frase of todas) expect(frase).toBe(frase.trim());
  });
});

describe("periodoDaAba", () => {
  it("escreve os dois casos, e a preposição muda entre eles", () => {
    // Em português as duas eram "de". Em inglês o agregado pede "over" e o mês
    // pede "in", e é isso que o campo separado do `Periodo` compra: emendada no
    // nome, a preposição teria de servir aos dois.
    expect(periodoDaAba({ tipo: "todas" })).toEqual({
      prefixo: "over",
      nome: "all months",
    });
    expect(periodoDaAba({ tipo: "mes", nome: "Agosto26" })).toEqual({
      prefixo: "in",
      nome: "Agosto26",
    });
  });

  it("o nome do mês sai igual ao que entrou", () => {
    // É o nome da aba da planilha, montado pelos doze capitalizados de
    // `lib/constants.ts`. Esta função não o traduz nem o reescreve: traduzir
    // faria o site pedir uma aba que não existe.
    for (const nome of ["Janeiro26", "Agosto26", "Dezembro27"]) {
      expect(periodoDaAba({ tipo: "mes", nome })).toEqual({ prefixo: "in", nome });
    }
  });

  it("as duas partes entram em frase sem espaço sobrando", () => {
    // Os quinze lugares dos quatro dicionários escrevem
    // `${p.prefixo} ${p.nome}`, e emendam o espaço eles mesmos. Espaço aqui
    // sairia dobrado na tela.
    for (const aba of [{ tipo: "todas" }, { tipo: "mes", nome: "Agosto26" }] as const) {
      const p = periodoDaAba(aba);
      expect(p.prefixo).toBe(p.prefixo.trim());
      expect(p.nome).toBe(p.nome.trim());
    }
  });
});

describe("rotuloDaAba", () => {
  it("chama a visão agregada de Overall, e o mês pelo nome dele", () => {
    expect(rotuloDaAba({ tipo: "todas" })).toBe("Overall");
    expect(rotuloDaAba({ tipo: "mes", nome: "Setembro26" })).toBe("Setembro26");
  });

  it("o nome do mês sai igual ao que entrou", () => {
    // Mesma fronteira de `periodoDaAba`: é nome de aba da planilha.
    for (const nome of ["Janeiro26", "Agosto26", "Dezembro27"]) {
      expect(rotuloDaAba({ tipo: "mes", nome })).toBe(nome);
    }
  });
});

/**
 * A cerca do lado da tela: a camada de texto não alcança as sentinelas.
 *
 * Nasceu como trava de um homógrafo. "Geral" era duas coisas sem relação
 * nenhuma — aqui o rótulo da aba agregada, que a #218 traduziu para "Overall",
 * e em `lib/padroes.ts` o `ADM_GERAL`, que Apostas comparava para esconder o
 * selo do adm. Unificar as duas por parecerem iguais fazia o selo aparecer
 * sempre, sem erro e sem teste vermelho.
 *
 * A #226 apagou aquele lado: a célula de adm em branco passou a chegar vazia, e
 * a palavra "Geral" deixou de existir no projeto. O homógrafo acabou, mas a
 * cerca fica — ela nunca foi sobre uma palavra, e sim sobre a direção da
 * dependência. Ainda há três sentinelas (`SEM_DATA`, `ESPORTE_PADRAO`,
 * `OUTROS_ESPORTES`), e `lib/padroes.test.ts` confere o outro lado.
 */
/** Sem comentário: os docblocks citam de propósito o que o código não pode ter. */
function codigoSemComentario(caminho: string): string {
  return readFileSync(caminho, "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^[ \t]*\/\/.*$/gm, "");
}

describe("a cerca da camada de texto", () => {
  it("não importa sentinela nenhuma de `padroes.ts`", () => {
    const codigo = codigoSemComentario("src/texto/forma.ts");
    expect(codigo).not.toMatch(/from ["'].*padroes["']/);
  });

  it("o rótulo da aba agregada é o da tela, e não sobrou palavra de sentinela", () => {
    expect(rotuloDaAba({ tipo: "todas" })).toBe("Overall");
    // A palavra que era o homógrafo não existe mais em lugar nenhum da camada
    // de texto: se alguém a trouxer de volta como rótulo, é porque trouxe de
    // volta a sentinela junto.
    expect(codigoSemComentario("src/texto/forma.ts")).not.toContain('"Geral"');
  });
});
