import { IDIOMA_PADRAO } from "@/lib/caminhos";
import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { IDIOMAS } from "@/lib/caminhos";
import { paraISO } from "@/lib/date";
import { ESPORTE_PADRAO, OUTROS_ESPORTES, SEM_DATA } from "@/lib/padroes";
import {
  contagem,
  type Forma,
  formaDe,
  PALAVRAS_DA_FORMA_PT,
  textoDaForma,
} from "./forma";

/**
 * As nove funções do idioma publicado, desembrulhadas uma vez (#467).
 *
 * Elas deixaram de ser exportadas soltas: agora vêm atadas às palavras de um
 * idioma, por `textoDaForma`. A prova pede o inglês pelo acessador em vez de
 * datilografar a tabela, que é a mesma regra dos outros dicionários — medir o
 * que a tela recebe, e não uma cópia dele.
 */
const {
  dataCurta,
  dataEHoraDaLeitura,
  dataPorExtenso,
  intervaloEmPalavras,
  mesDaAbaCurto,
  mesDaAbaPorExtenso,
  mesEAno,
  periodoDaAba,
  rotuloDaAba,
} = textoDaForma("en");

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
    // `formatarInteiro(2026)` devolve "2,026" desde a #224, e devolvia "2.026"
    // antes dela. Ano não é contagem, então nenhum dos dois separadores pode
    // aparecer aqui — e a guarda cobra os dois, para valer em qualquer locale.
    expect(mesEAno({ ano: 2026, mes: 8 })).toContain("2026");
    expect(mesEAno({ ano: 2026, mes: 8 })).not.toContain(".");
    expect(mesEAno({ ano: 2026, mes: 8 })).not.toContain(",");
  });
});

describe("contagem", () => {
  it("usa o singular só no um", () => {
    expect(contagem(1, "month", "months", IDIOMA_PADRAO)).toBe("1 month");
    expect(contagem(2, "month", "months", IDIOMA_PADRAO)).toBe("2 months");
  });

  it("zero vem no plural, e em inglês o CLDR concorda", () => {
    // `Intl.PluralRules("pt-BR").select(0)` devolve "one", e era contra isso
    // que o site escrevia "0 apostas". Em `en` o CLDR devolve "other", então a
    // regra congelada aqui coincide com a do idioma — ver o docblock de
    // `forma.ts`, que antes previa saída mudando no caso zero.
    expect(contagem(0, "bet", "bets", IDIOMA_PADRAO)).toBe("0 bets");
  });

  it("acima de mil, o número vem com separador de milhar", () => {
    // O separador é de `lib/format.ts`, e não desta camada: a #224 virou o
    // `LOCALE_DOS_NUMEROS` de lá e esta linha foi atrás, de "7.500 bets" para
    // "7,500 bets", sem que `contagem` mudasse uma letra. A frase é daqui, o
    // sinal é de lá — era exatamente o que a versão anterior deste comentário
    // previa que aconteceria.
    expect(contagem(7500, "bet", "bets", IDIOMA_PADRAO)).toBe("7,500 bets");
  });
});

/**
 * O mês em palavra, que é a parte da data que a #224 trouxe para cá.
 *
 * `lib/date.ts` continua devolvendo "24/08/2026" — número com separador, da
 * mesma família de `formatarReais` —, e "Aug" é palavra que a pessoa lê. A
 * regra da #151 é essa, e o docblock de `date.ts` a repete do outro lado.
 *
 * ## Por que uma tabela de doze, e não `Intl`
 *
 * Porque `Intl` não escreve este formato. Medido: `en-US` com
 * `month: "short"` devolve "Aug 24, 2026", na ordem americana; `en-GB`
 * devolve "24 Aug 2026" em agosto e **"01 Sept 2026"** em setembro, porque o
 * CLDR britânico abrevia setembro com quatro letras. Uma tela conferida em
 * agosto passaria, e setembro chegaria com uma data de outro tamanho — que é
 * exatamente a classe de defeito que a #224 existe para matar.
 */
describe("dataPorExtenso", () => {
  it("escreve os doze meses no formato de três letras", () => {
    const meses = Array.from({ length: 12 }, (_, i) =>
      dataPorExtenso(`01/${String(i + 1).padStart(2, "0")}/2026`)
    );
    expect(meses).toEqual([
      "01 Jan 2026",
      "01 Feb 2026",
      "01 Mar 2026",
      "01 Apr 2026",
      "01 May 2026",
      "01 Jun 2026",
      "01 Jul 2026",
      "01 Aug 2026",
      "01 Sep 2026",
      "01 Oct 2026",
      "01 Nov 2026",
      "01 Dec 2026",
    ]);
    // Todos do mesmo tamanho: é o que a tabela garante e o `Intl` não.
    expect(new Set(meses.map((m) => m.length))).toEqual(new Set([11]));
  });

  it("o que não é data sai igual ao que entrou", () => {
    // O travessão de `SEM_DATA` chega aqui pelos cartões, e um dia ilegível
    // da planilha também. Nenhum dos dois pode virar "NaN undefined NaN" na
    // tela, nem string vazia, que apagaria a célula sem dizer por quê.
    for (const cru of ["—", "", "sem data", "2026-08-24", "32/13/2026"]) {
      expect(dataPorExtenso(cru)).toBe(cru);
    }
  });

  it("converte exatamente o que `paraISO` sabe ler, e nada mais", () => {
    // A função não lê data: delega a `paraISO`, de `lib/date.ts`, e herda a
    // fronteira dele. Esta trava é o que impede alguém de pôr um segundo
    // leitor aqui dentro — se `dataPorExtenso` passar a entender formato que
    // `paraISO` recusa (ISO, por exemplo), estas duas listas divergem.
    for (const cru of ["24/08/2026", "3/9/2026", "01/12/2026"]) {
      expect(paraISO(cru)).not.toBe("");
      expect(dataPorExtenso(cru)).not.toBe(cru);
    }
    for (const cru of ["2026-08-24", "—", "", "sem data", "24-08-2026"]) {
      expect(paraISO(cru)).toBe("");
      expect(dataPorExtenso(cru)).toBe(cru);
    }
  });
});

describe("dataCurta", () => {
  it("corta o ano, e nada mais", () => {
    expect(dataCurta("24/08/2026")).toBe("24 Aug");
    expect(dataCurta("03/09/2026")).toBe("03 Sep");
  });

  it("o que não é data sai igual ao que entrou", () => {
    for (const cru of ["—", "", "32/13/2026"]) expect(dataCurta(cru)).toBe(cru);
  });

  it("não é a data por extenso cortada por posição", () => {
    // Era `data.slice(0, 5)` em `BlocoDeRisco`, e funcionava enquanto a tela
    // escrevia "03/09/2026": cinco caracteres davam "03/09". Com "03 Sep 2026"
    // o mesmo corte dá "03 Se" — sem erro, sem teste vermelho, e com a tela
    // dizendo meia palavra. Esta asserção é a que prende a diferença.
    expect(dataCurta("03/09/2026")).not.toBe(dataPorExtenso("03/09/2026").slice(0, 5));
    expect(dataPorExtenso("03/09/2026")).toContain(dataCurta("03/09/2026"));
  });
});

describe("dataEHoraDaLeitura", () => {
  it("escreve o instante no relógio de quem lê", () => {
    // O ISO entra em UTC e sai no fuso da máquina, como já era: a pergunta do
    // selo é "há quanto tempo esta página está velha", sobre o instante, e não
    // a que dia do grupo a aposta pertence.
    const d = new Date(2026, 10, 26, 23, 10, 0);
    expect(dataEHoraDaLeitura(d.toISOString())).toBe("26 Nov 2026, 23:10:00");
  });

  it("a hora fica em 24 horas, e com dois dígitos em tudo", () => {
    const d = new Date(2026, 0, 5, 7, 4, 9);
    expect(dataEHoraDaLeitura(d.toISOString())).toBe("05 Jan 2026, 07:04:09");
    // Sem "AM"/"PM": o glossário fixou inglês britânico, e pôr `Intl` aqui
    // traria o relógio americano junto do `en-US` que `localeDosNumeros` devolve,
    // e isso é decisão de número e não de relógio.
    expect(dataEHoraDaLeitura(d.toISOString())).not.toMatch(/[AP]M/i);
  });

  it("carimbo ilegível devolve vazio, e quem chama decide o que mostrar", () => {
    // Vazio e não "Invalid Date": o selo monta "Spreadsheet read at …" em
    // volta disto, e a frase inteira é melhor sem o instante do que com o
    // nome de um erro de JavaScript no meio dela.
    for (const cru of ["", "ontem", "2026-13-45T99:99:99Z"]) {
      expect(dataEHoraDaLeitura(cru)).toBe("");
    }
  });
});

describe("intervaloEmPalavras", () => {
  it("escreve os quatro casos", () => {
    // As datas entram como `lib/date.ts` as devolve — "14/09/2026" —, e saem
    // por extenso: esta função chama `dataPorExtenso` nas duas pontas, e as
    // quatro preposições em volta são dela. Passar a data já por extenso aqui
    // deixaria a asserção verde sem provar a conversão, porque `dataPorExtenso`
    // devolve intacto o que não souber ler.
    expect(intervaloEmPalavras({ tipo: "dia", dia: "14/09/2026" })).toBe(
      "on 14 Sep 2026"
    );
    expect(
      intervaloEmPalavras({ tipo: "deAte", de: "01/09/2026", ate: "15/09/2026" })
    ).toBe("01 Sep 2026 to 15 Sep 2026");
    expect(intervaloEmPalavras({ tipo: "desde", de: "14/09/2026" })).toBe(
      "from 14 Sep 2026"
    );
    expect(intervaloEmPalavras({ tipo: "ate", ate: "14/09/2026" })).toBe(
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
      intervaloEmPalavras({ tipo: "dia", dia: "14/09/2026" }),
      intervaloEmPalavras({ tipo: "deAte", de: "01/09/2026", ate: "15/09/2026" }),
      intervaloEmPalavras({ tipo: "desde", de: "14/09/2026" }),
      intervaloEmPalavras({ tipo: "ate", ate: "14/09/2026" }),
    ];
    for (const frase of todas) expect(frase).toBe(frase.trim());
  });
});

/**
 * Os doze capitalizados de `lib/constants.ts`, que nomeiam as abas da planilha.
 *
 * Estão aqui à mão de propósito: `constants.ts` não os exporta, e exportá-los
 * só para o teste poria vocabulário de planilha ao alcance de quem escreve
 * tela. A lista é curta e não muda — a planilha tem doze meses desde sempre.
 */
const MESES_DA_PLANILHA = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
] as const;

/**
 * O ano desta varredura, nas duas grafias que ela compara.
 *
 * A aba escreve dois dígitos — `ordemDaAba` exige `\d{2}` e soma 2000 — e a
 * tela escreve quatro. A varredura vive dessa diferença, e por isso o nome da
 * aba sai de `ANO.slice(2)`, e não de um segundo literal que por acaso combine
 * com o primeiro.
 */
const ANO = "2026";
const ANO_SEGUINTE = "2027";

/**
 * As formas que a varredura dos doze mede: a de cada idioma publicado, mais a
 * portuguesa, que ainda espera em `preparo.test.ts`.
 *
 * A parte publicada **cresce sozinha** com `IDIOMAS`, e é por isso que não há
 * aqui cerca a pedir que alguém cresça com ela. A entrada portuguesa some no
 * dia em que o `pt` for publicado, para o mesmo idioma não ser medido duas
 * vezes; a porta que ela usa até lá é a que `avisos.test.ts` já usa, montar a
 * forma a partir da tabela exportada sem tocar em `IDIOMAS`.
 */
const FORMAS_MEDIDAS: ReadonlyArray<readonly [string, Forma]> = [
  ...IDIOMAS.map((idioma) => [idioma, textoDaForma(idioma)] as const),
  ...((IDIOMAS as readonly string[]).includes("pt")
    ? []
    : [["pt (em preparo)", formaDe(PALAVRAS_DA_FORMA_PT)] as const]),
];

/** Os doze rótulos de um ano, como aquela forma os escreve. */
function rotulosDoAno(F: Forma, ano: string): string[] {
  return MESES_DA_PLANILHA.map((mes) => F.mesDaAbaPorExtenso(`${mes}${ano.slice(2)}`));
}

/**
 * O que reprova na forma de um rótulo de mês e ano, como lista de motivos.
 *
 * Recebe **texto e mais nada**: o rótulo de um mês, e o rótulo do mesmo mês no
 * ano seguinte. É essa assinatura que a separa da asserção de origem — montada
 * a partir do dicionário, esta concordaria com ele inclusive quando ele
 * estivesse errado, e passaria a reprovar só o que a de origem já reprova.
 *
 * Devolve lista, e não lança na primeira falta, porque um `expect` por
 * propriedade faria o primeiro vermelho esconder os outros — e, com mais de um
 * idioma a ser medido, esconder o idioma inteiro que vem a seguir.
 *
 * ## O alcance, medido, e os dois lados dele
 *
 * As propriedades valem em qualquer idioma que escreva o mês **por palavra**.
 * Medido contra dicionários montados à mão: inglês, português, espanhol
 * latino-americano, alemão, francês e russo passam os doze rótulos certos sem
 * uma reprovação — o russo inclusive, que escreve "августа 2026 г." e põe
 * sufixo depois do ano.
 *
 * Fora dessa classe ela erra para os dois lados, e o segundo é o que importa
 * dizer: um japonês que escreva "2026年8月" tem duas corridas de dígitos e
 * reprova os doze rótulos **certos**; e nesse mesmo idioma ela fica **cega** ao
 * mês vazio, porque "2026年月" ainda tem uma corrida de dígitos igual ao ano e
 * ainda sobra palavra depois de a tirar. O conserto desse dia não é afrouxar a
 * contagem de dígitos — fazê-lo apagaria de uma vez o que ela apanha aqui — é
 * datilografar os doze rótulos daquele idioma, como o `it` de cima faz pelo
 * inglês.
 *
 * ## O espaço é ASCII de propósito
 *
 * `\s` casa o espaço inquebrável, e `format.ts` já escreve `\u00a0` noutras
 * medidas. Uma junção que separe mês e ano com espaço duro — que é o que
 * alguém faz para o rótulo não se partir em duas linhas no telefone — tem
 * exatamente um espaço, e uma régua que o normalizasse reprovaria os doze
 * rótulos certos a dizer "tem espaço a mais". Medido: 12/12 com `\s`, 0/12
 * assim, e o mês vazio continua apanhado nos dois idiomas.
 */
function faltasDaForma(escrito: string, seguinte: string): string[] {
  const faltas: string[] = [];
  if (/ {2}|^ | $/.test(escrito)) {
    faltas.push("tem espaço dobrado ou nas pontas");
  }
  const digitos = escrito.match(/\d+/gu) ?? [];
  if (digitos.length !== 1 || digitos[0] !== ANO) {
    faltas.push(`as corridas de dígitos são ${JSON.stringify(digitos)}`);
  }
  if (escrito.replace(ANO, "").trim() === "") {
    faltas.push("ficou sem palavra de mês");
  }
  if (seguinte !== escrito.replace(ANO, ANO_SEGUINTE)) {
    faltas.push(`o ano não acompanha a aba (${ANO_SEGUINTE} deu "${seguinte}")`);
  }
  for (const corrida of escrito.match(/\p{L}+/gu) ?? []) {
    if (corrida === corrida.toUpperCase() && corrida !== corrida.toLowerCase()) {
      faltas.push(`"${corrida}" está em caixa alta`);
    }
  }
  return faltas;
}

describe("mesDaAbaPorExtenso", () => {
  it("escreve os doze meses da planilha em inglês, com o ano", () => {
    const ESPERADO: ReadonlyArray<readonly [string, string]> = [
      ["Janeiro26", "January 2026"],
      ["Fevereiro26", "February 2026"],
      ["Março26", "March 2026"],
      ["Abril26", "April 2026"],
      ["Maio26", "May 2026"],
      ["Junho26", "June 2026"],
      ["Julho26", "July 2026"],
      ["Agosto26", "August 2026"],
      ["Setembro26", "September 2026"],
      ["Outubro26", "October 2026"],
      ["Novembro26", "November 2026"],
      ["Dezembro26", "December 2026"],
    ];
    for (const [aba, escrito] of ESPERADO) {
      expect(mesDaAbaPorExtenso(aba)).toBe(escrito);
    }
  });

  it("nenhum dos doze deixa o nome da aba na tela, em idioma nenhum", () => {
    // A lista acima prende o que eu escrevi; esta varredura prende o que eu
    // esqueceria de escrever. Sem ela, um mês a menos na lista passa calado.
    //
    // O defeito que este `it` guarda é o segundo ramo de `mesDaAbaPorExtenso`:
    //
    //     return mes ? mesEAno(mes) : nome;   // <- `nome` é a aba crua
    //
    // ## As três asserções, e por que são três (#463, #449)
    //
    // 1. ORIGEM prende o **caminho**: o rótulo é o que o dicionário produz para
    //    aquele mês, montado aqui a partir do índice da lista. Prova que o
    //    parser leu a aba e que o segundo ramo não disparou — e mais nada.
    //    `mesDaAbaPorExtenso` chama `mesEAno`, portanto tudo o que esteja a
    //    jusante da leitura da aba aparece dos dois lados da igualdade e
    //    cancela-se, o dicionário incluído.
    //
    //    Duas frases que estiveram aqui diziam o contrário, e saem medidas. Que
    //    a origem "pega também um mês traduzido para o mês errado": com
    //    `3: "abril"` ela reprova 0/12, nos dois idiomas. E que a asserção de
    //    aparência "ficaria vermelha com o código certo" em português, que foi a
    //    frase que a tirou daqui: `toContain` é sensível à caixa, e "agosto de
    //    2026" não contém "Agosto" — medida contra os doze rótulos portugueses
    //    certos, ela reprova 0/12. Ficava verde, não vermelha.
    //
    // 2. APARÊNCIA, de volta por isso: a aba escreve o mês capitalizado, e
    //    idioma nenhum escreve o rótulo assim. É a única das três que apanha a
    //    forma mais provável do defeito — os doze nomes de aba colados no
    //    dicionário, que é a lista que quem traduz tem à frente. Medido:
    //    `3: "Março"` atravessa a origem e a forma, e esta reprova 12/12.
    //
    // 3. FORMA prende o que o dicionário **diz**, por propriedades de texto que
    //    não o leem. É a única que vale num idioma sem lista datilografada — o
    //    português de hoje. Medido, reprova seis defeitos de dicionário que a
    //    origem deixa passar inteiros: aba colada, junção sem ano, ano de dois
    //    dígitos, mês vazio, caixa alta e número no nome do mês.
    //
    // ## O que nenhuma das três apanha, e fica dito
    //
    // Significado. Um mês trocado por outro, e uma tabela **rodada** escapa
    // inclusive à distinção de rótulos, porque é feita só de palavras que
    // colidem e a distinção conta palavras, não posições — medido, a tabela
    // rodada atravessa as três asserções e dá doze rótulos distintos. Quem
    // apanha isso é a lista datilografada do `it` de cima, que existe só para o
    // inglês. É o preço de não datilografar doze rótulos por idioma, e está
    // pago de olhos abertos: o dia em que ele deixar de servir é o dia em que
    // alguém datilografa os doze daquele idioma.
    for (const [onde, F] of FORMAS_MEDIDAS) {
      const esteAno = rotulosDoAno(F, ANO);
      const seguinte = rotulosDoAno(F, ANO_SEGUINTE);

      for (const [i, mes] of MESES_DA_PLANILHA.entries()) {
        const escrito = esteAno[i];
        expect(escrito, `${onde}: ${mes}${ANO.slice(2)} não saiu pelo dicionário`).toBe(
          F.mesEAno({ ano: Number(ANO), mes: i + 1 })
        );
        expect(escrito, `${onde}: "${escrito}" é a palavra da aba`).not.toContain(mes);
        expect(
          faltasDaForma(escrito, seguinte[i]),
          `${onde}: "${escrito}" não tem forma de mês e ano`
        ).toEqual([]);
      }

      expect(
        new Set(esteAno).size,
        `${onde}: dois meses escrevem o mesmo rótulo — ${JSON.stringify(esteAno)}`
      ).toBe(MESES_DA_PLANILHA.length);
    }
  });

  it("a régua de forma reprova cada defeito que diz reprovar", () => {
    // Plantio, e não leitura. Cada plantio nomeia a propriedade que tem de o
    // apanhar, e não só "alguma": régua que reprovasse por motivo errado
    // passaria num `not.toEqual([])`, e passaria a dizer coisa errada na
    // mensagem que alguém vai ler às três da manhã.
    //
    // Os rótulos são escritos à mão de propósito. Montá-los a partir de um
    // dicionário estragado faria este `it` depender do mesmo caminho que mede, e
    // a régua recebe texto e mais nada — é essa a assinatura que se cobra aqui.
    const PLANTIOS: ReadonlyArray<readonly [string, string, RegExp]> = [
      ["março  de 2026", "março  de 2027", /espaço dobrado/],
      ["março de 2026 ", "março de 2027 ", /espaço dobrado/],
      ["Março26 de 2026", "Março26 de 2027", /corridas de dígitos/],
      ["março de 26", "março de 27", /corridas de dígitos/],
      ["março 3 de 2026", "março 3 de 2027", /corridas de dígitos/],
      ["2026", "2027", /ficou sem palavra de mês/],
      ["MARÇO de 2026", "MARÇO de 2027", /"MARÇO" está em caixa alta/],
      ["março de 2026", "março de 2026", /o ano não acompanha a aba/],
    ];
    for (const [escrito, seguinte, esperado] of PLANTIOS) {
      expect(
        faltasDaForma(escrito, seguinte).join(" | "),
        `"${escrito}" não foi reprovado pelo motivo certo`
      ).toMatch(esperado);
    }

    // E o outro lado, sem o qual o de cima não mede nada: a régua tem de deixar
    // passar os rótulos sãos de toda forma medida.
    for (const [onde, F] of FORMAS_MEDIDAS) {
      const esteAno = rotulosDoAno(F, ANO);
      const seguinte = rotulosDoAno(F, ANO_SEGUINTE);
      for (const [i] of MESES_DA_PLANILHA.entries()) {
        expect(
          faltasDaForma(esteAno[i], seguinte[i]),
          `${onde}: a régua reprovou o rótulo são "${esteAno[i]}"`
        ).toEqual([]);
      }
    }
  });

  it("aba que o parser não reconhece sai crua, e isso é deliberado", () => {
    // O outro ramo da mesma função, agora escrito em vez de implícito. Sair
    // cru é melhor do que sair "undefined 2026" — está no docblock dela —, e
    // é justamente por existir este ramo que a prova de origem acima importa:
    // ela é o que impede o ramo de ser alcançado sem querer.
    for (const estranha of ["Blurgh26", "Agost26", "26", ""]) {
      expect(mesDaAbaPorExtenso(estranha), estranha).toBe(estranha);
    }
  });

  it("o ano vem da aba, e não do relógio", () => {
    expect(mesDaAbaPorExtenso("Dezembro27")).toBe("December 2027");
    expect(mesDaAbaPorExtenso("Janeiro30")).toBe("January 2030");
  });

  it("o que não é mês da planilha sai igual ao que entrou", () => {
    // Mesma política de `dataPorExtenso`: o que a função não sabe ler volta
    // como veio, em vez de virar lixo. Aba nova ou renomeada na planilha
    // aparece com o nome dela, e não como "undefined 2026".
    for (const nome of ["Resumo", "Agosto", "26", "", "Smarch26"]) {
      expect(mesDaAbaPorExtenso(nome)).toBe(nome);
    }
  });
});

/**
 * A abreviação do mês, e por que estas provas são **inglesas** e ficam (#449).
 *
 * A varredura do mês por extenso, acima, passou a correr em toda forma medida:
 * a forma do rótulo sai do dicionário de cada idioma, e por isso cresce sozinha.
 * Aqui não cresce, e a razão é medida, não preguiça.
 *
 * ## O defeito que estas provas guardam é invisível em português
 *
 * `abaCurta`, que `mesDaAbaCurto` substituiu, fazia `.slice(0, 3)` sobre o nome
 * da aba e punha em minúscula. Em inglês isso dá "ago" onde o dicionário diz
 * "Aug": medido, difere nos doze. Em português dá "ago", e o dicionário também
 * diz "ago" — medido, **coincide nos doze**. As duas implementações produzem as
 * mesmas doze strings, e nenhuma prova sobre a saída as distingue. Em português
 * aquele recorte não é defeito nenhum; é a resposta certa, por acidente.
 *
 * ## E as três asserções ficariam vermelhas com o código certo
 *
 * Medido contra `PALAVRAS_DA_FORMA_PT`, com os doze rótulos portugueses
 * corretos: a forma `^[A-Z][a-z]{2}\/\d{2}$` reprova 12/12, porque o dicionário
 * escreve minúscula; `not.toContain(mes.slice(0, 3).toLowerCase())` reprova
 * 12/12, porque "ago/26" contém mesmo "ago"; e a lista das sete reprova 7/7,
 * porque em português elas são as abreviações certas.
 *
 * É o vermelho perigoso — o que aparece com o código certo. Quem o encontrar
 * tem duas saídas, e as duas custam: generalizar estas provas por idioma não dá
 * nada, porque não há nada a medir do lado português; afrouxá-las apaga o que
 * elas guardam do lado inglês, que é real. A saída certa é esta: ficam presas ao
 * `mesDaAbaCurto` inglês, que é o acessador que este arquivo desembrulha no
 * topo, e o motivo fica escrito aqui.
 *
 * ## O que isto deixa por cobrir, e fica dito
 *
 * `mesesCurtos` de um idioma futuro não tem prova nenhuma — nem estas, que são
 * inglesas, nem a régua de forma acima, que mede o rótulo por extenso. É dívida
 * nomeada, não coberta.
 */
describe("mesDaAbaCurto", () => {
  it("abrevia os doze meses da planilha em inglês, com dois dígitos de ano", () => {
    const ESPERADO: ReadonlyArray<readonly [string, string]> = [
      ["Janeiro26", "Jan/26"],
      ["Fevereiro26", "Feb/26"],
      ["Março26", "Mar/26"],
      ["Abril26", "Apr/26"],
      ["Maio26", "May/26"],
      ["Junho26", "Jun/26"],
      ["Julho26", "Jul/26"],
      ["Agosto26", "Aug/26"],
      ["Setembro26", "Sep/26"],
      ["Outubro26", "Oct/26"],
      ["Novembro26", "Nov/26"],
      ["Dezembro26", "Dec/26"],
    ];
    for (const [aba, escrito] of ESPERADO) {
      expect(mesDaAbaCurto(aba)).toBe(escrito);
    }
  });

  it("nenhuma das doze abreviações portuguesas sobra na tela inglesa", () => {
    // A lista acima prende o que eu escrevi; esta varredura prende o que eu
    // esqueceria. `abaCurta` fazia `.slice(0, 3).toLowerCase()` sobre o nome
    // da aba — é exatamente esse recorte que não pode voltar.
    for (const mes of MESES_DA_PLANILHA) {
      const escrito = mesDaAbaCurto(`${mes}26`);
      expect(escrito).not.toContain(mes.slice(0, 3).toLowerCase());
      expect(escrito).toMatch(/^[A-Z][a-z]{2}\/\d{2}$/);
    }
  });

  it("as sete que divergem do inglês não saem em nenhuma caixa", () => {
    // Cinco das doze (`jan`, `mar`, `jun`, `jul`, `nov`) coincidem com a
    // inglesa quando se ignora a capitalização, e por isso só a forma acima
    // as cobra. Estas sete não existem em inglês de jeito nenhum.
    const SO_EM_PORTUGUES = ["fev", "abr", "mai", "ago", "set", "out", "dez"];
    const tudo = MESES_DA_PLANILHA.map((mes) => mesDaAbaCurto(`${mes}26`))
      .join(" ")
      .toLowerCase();
    expect(SO_EM_PORTUGUES.filter((a) => tudo.includes(a))).toEqual([]);
  });

  it("muda o ano junto com a aba", () => {
    expect(mesDaAbaCurto("Dezembro27")).toBe("Dec/27");
    expect(mesDaAbaCurto("Janeiro30")).toBe("Jan/30");
  });

  it("o que não é mês da planilha passa intacto", () => {
    // Mesma política da irmã por extenso, e a mesma da `abaCurta` que ela
    // substitui: `descobrirAbas` devolve o título de toda aba da planilha.
    // "Smarch26" tem a forma de mês e não é um.
    for (const aba of ["Resumo", "Agosto", "26", "", "Smarch26", "TODOS"]) {
      expect(mesDaAbaCurto(aba)).toBe(aba);
    }
  });
});

describe("periodoDaAba", () => {
  it("escreve os dois casos: qual é, e o nome dele", () => {
    // Até a #172 havia um terceiro campo, `prefixo`, com a preposição — "over"
    // no agregado e "in" no mês. Ele saiu: preposição é da frase, e frase é de
    // quem escreve. O que fica é o nome e qual dos dois casos é.
    expect(periodoDaAba({ tipo: "todas" })).toEqual({
      agregado: true,
      nome: "all months",
    });
    expect(periodoDaAba({ tipo: "mes", nome: "Agosto26" })).toEqual({
      agregado: false,
      nome: "August 2026",
    });
  });

  it("o identificador da planilha não chega à frase", () => {
    // Até a #292 esta função devolvia o nome da aba como veio, e o teste que
    // prendia isso se justificava dizendo que traduzir faria o site pedir uma
    // aba inexistente. Confundia duas coisas: o identificador ("Agosto26") é
    // o que vai à planilha, e segue intacto no `value` do seletor e no
    // endereço; o que sai daqui é o que uma pessoa lê, e quem lê em inglês
    // não lê "Agosto26".
    // Pela mesma razão da varredura de `mesDaAbaPorExtenso` acima, a asserção
    // é de origem e não de aparência (#463): em português o nome da aba e o
    // rótulo coincidem, e `not.toContain` deixaria de saber o que prova.
    for (const [i, mes] of MESES_DA_PLANILHA.entries()) {
      const p = periodoDaAba({ tipo: "mes", nome: `${mes}26` });
      expect(p.agregado).toBe(false);
      expect(p.nome, `${mes}26 não saiu pelo dicionário`).toBe(
        mesEAno({ ano: 2026, mes: i + 1 })
      );
    }
  });

  it("o nome entra em frase sem espaço sobrando", () => {
    // Os dicionários emendam o espaço eles mesmos, dos dois lados do nome.
    // Espaço aqui sairia dobrado na tela.
    for (const aba of [{ tipo: "todas" }, { tipo: "mes", nome: "Agosto26" }] as const) {
      const p = periodoDaAba(aba);
      expect(p.nome).toBe(p.nome.trim());
    }
  });

  it("e o nome não traz preposição grudada (#172)", () => {
    // A trava contra a volta do `prefixo` por outro caminho: emendar a
    // preposição no próprio nome resolveria a compilação e traria de volta
    // exatamente o que esta issue tirou — uma palavra de gramática viajando
    // dentro de um dado, onde nenhuma tradução a alcança.
    //
    // O `toEqual` do primeiro `it` já reprova um campo a mais; esta `it` pega
    // o caso que ele não vê, que é o nome contaminado.
    for (const aba of [{ tipo: "todas" }, { tipo: "mes", nome: "Agosto26" }] as const) {
      expect(periodoDaAba(aba).nome).not.toMatch(/^(in|over|on|from|de|em|en)\s/i);
    }
  });
});

describe("rotuloDaAba", () => {
  it("chama a visão agregada de Overall, e o mês pelo nome dele", () => {
    expect(rotuloDaAba({ tipo: "todas" })).toBe("Overall");
    expect(rotuloDaAba({ tipo: "mes", nome: "Setembro26" })).toBe("September 2026");
  });

  it("o identificador da planilha não chega ao título", () => {
    // Mesma fronteira de `periodoDaAba`, e mesma correção da #292.
    for (const mes of MESES_DA_PLANILHA) {
      expect(rotuloDaAba({ tipo: "mes", nome: `${mes}26` })).not.toContain(mes);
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

  it("o rótulo da aba agregada é o da tela", () => {
    expect(rotuloDaAba({ tipo: "todas" })).toBe("Overall");
  });

  it("nenhum rótulo de tela colide com sentinela de `padroes.ts`", () => {
    // ## Por que esta prova mudou de forma (#467)
    //
    // Era `expect(codigoSemComentario("src/texto/forma.ts")).not.toContain('"Geral"')`,
    // e provava **aparência**: a palavra proibida não podia aparecer no
    // arquivo. Funcionava porque o rótulo inglês é "Overall".
    //
    // O defeito que ela guarda é real e está mapeado na #151: `ADM_GERAL`
    // valia "Geral", vinha do lado dos dados, e Apostas comparava contra ele
    // para esconder o selo do adm. Rótulo de tela e sentinela com a mesma
    // palavra em papéis sem relação — unificá-los fazia o selo aparecer
    // sempre, sem erro.
    //
    // Mas em português o rótulo da aba agregada **é** "Geral" — o próprio
    // docblock de `rotuloDaAba` escreve que era assim antes da #218. A prova
    // antiga reprovaria a tradução certa, que é o mesmo acidente de alfabeto
    // da #463: prova de aparência quebra no idioma em que as palavras
    // coincidem.
    //
    // Então ela passa a medir a **colisão**, que é o defeito de verdade: um
    // rótulo de tela não pode ser igual a um valor que `padroes.ts` publica,
    // em idioma nenhum. É mais forte do que a antiga por dois lados — vale
    // para as três sentinelas e não só para uma palavra, e cresce sozinha com
    // o idioma. A #226 apagou `ADM_GERAL`; se alguém a trouxer de volta
    // enquanto o português disser "Geral", esta prova fica vermelha.
    const sentinelas = [SEM_DATA, ESPORTE_PADRAO, OUTROS_ESPORTES];
    for (const idioma of IDIOMAS) {
      const F = textoDaForma(idioma);
      const rotulos = [
        F.rotuloDaAba({ tipo: "todas" }),
        F.periodoDaAba({ tipo: "todas" }).nome,
        ...Object.values(F.campoVazio),
      ];
      for (const rotulo of rotulos) {
        expect(
          sentinelas,
          `"${rotulo}" (${idioma}) é rótulo de tela e sentinela de padroes.ts ao mesmo tempo — foi assim que o selo do adm aparecia sempre (#151)`
        ).not.toContain(rotulo);
      }
    }
  });
});

/**
 * A moeda não se datilografa na camada de texto (#228).
 *
 * A partir do seletor, a moeda vem do navegador. Símbolo escrito à mão num
 * dicionário é símbolo que **afirma real** a quem escolheu euro — e o projeto
 * já tropeçou nisso três vezes no mesmo mês: o adorno do campo de 1u
 * (`controles.ts`), o eixo do gráfico (`painel.ts`, que ainda por cima colava
 * o sinal ao número, errado para 22 das moedas medidas) e os rótulos de
 * arredondamento da surebet (`calculadora.ts`).
 *
 * Por isso a varredura é da camada **inteira**, e não das chaves que saíram:
 * o que ela impede é o símbolo voltar por uma porta nova. Quem escreve sinal de
 * moeda é `lib/format.ts`, pelo `Intl` — `simboloDa` e `prefixoDeMoeda`.
 *
 * Só o sinal é procurado aqui. A **palavra** ("reais") é outra conversa, porque
 * ela também é nome de chave — `erro.reais` é o `TipoDeCampo` de
 * `lib/digitacao.ts`, e chave é identificador que não vai à tela —, e porque
 * uma resposta do FAQ a mantém de propósito: ela fala da unidade DO GRUPO, que
 * é em real porque a planilha é. Quem peneira as frases por palavra é
 * `calculadora.test.ts`, no valor e não no código-fonte.
 */
describe("a moeda não é datilografada na camada de texto", () => {
  const DICIONARIOS = readdirSync("src/texto")
    .filter((a) => a.endsWith(".ts") && !a.endsWith(".test.ts"))
    .sort();

  it("nenhum dicionário desenha sinal de moeda", () => {
    // A lista é lida da pasta, e não datilografada: dicionário novo entra na
    // varredura sem ninguém se lembrar de o acrescentar. A asserção do tamanho
    // é o que impede a varredura de ficar verde por não ter achado arquivo
    // nenhum.
    expect(DICIONARIOS.length).toBeGreaterThan(5);
    for (const arquivo of DICIONARIOS) {
      expect(codigoSemComentario(`src/texto/${arquivo}`)).not.toContain("R$");
    }
  });
});
