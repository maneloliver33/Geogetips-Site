import { IDIOMA_PADRAO } from "@/lib/caminhos";
import { describe, expect, it } from "vitest";
import { TELEGRAM_URL } from "@/lib/constants";
import type { TextoDaPergunta, ValoresDaUnidade } from "@/lib/perguntas";
import { AVISO, AVISO_PT } from "./conformidade";
import { METODO, ORDEM_DO_FAQ, perguntasDe, valoresDaUnidade } from "@/lib/perguntas";
import { CONTROLES_PT, textoDosControles } from "./controles";
import { PAINEL_PT, textoDoPainel } from "./painel";
import { PERGUNTAS_PT, textoDasPerguntas } from "./perguntas";

/**
 * A trava do texto da tela de perguntas.
 *
 * Quatro frases da moldura vieram do componente na #127, lidas da página de perguntas
 * rodando. As **onze** do PR 7a da #151 — nomes curtos e rótulos de link — e as
 * **quarenta e quatro** do 7b — dezessete perguntas e vinte e sete respostas —
 * vieram de `src/lib/perguntas.ts`, e foram conferidas contra o retrato de dois
 * estados: a página como ela abre, e a página com as onze sanfonas abertas, que
 * é onde as respostas das perguntas gerais aparecem.
 *
 * O retrato mediu também o **JSON-LD**, que é a segunda saída deste texto. As
 * seis perguntas do método não chegam à tela: existem para o `name` do
 * `FAQPage`. Sem medir o `<head>`, metade do 7b não teria prova.
 */

const T = textoDasPerguntas(IDIOMA_PADRAO);
const C = T.conteudo(valoresDaUnidade(IDIOMA_PADRAO));

/**
 * Os idiomas preparados desta tela, com o `AVISO` de cada um.
 *
 * Existe porque quase tudo o que este arquivo prende rodava no idioma padrão
 * só, e as provas de par — as três citações e o aviso de conformidade — valem
 * nos dois lados ou não valem em nenhum.
 */
const IDIOMAS_DO_FAQ = [
  {
    idioma: "en",
    texto: T,
    aviso: AVISO,
    quadro: textoDosControles(IDIOMA_PADRAO).unidade.titulo,
    selo: textoDoPainel(IDIOMA_PADRAO).selo.rotulo,
  },
  {
    idioma: "pt",
    texto: PERGUNTAS_PT,
    aviso: AVISO_PT,
    quadro: CONTROLES_PT.unidade.titulo,
    selo: PAINEL_PT.selo.rotulo,
  },
] as const;

/**
 * Toda a prosa de resposta de um dicionário, numa string só.
 *
 * O argumento é o montador, e não o dicionário, porque os dois lados têm tipo
 * diferente: o inglês é literal (`as const`) e o português é `Molde`, que alarga.
 * Pedir só a função é o que faz os dois caberem sem conversão.
 */
const prosaDe = (
  conteudo: (valores: ValoresDaUnidade) => Record<string, TextoDaPergunta>
) =>
  Object.values(conteudo(valoresDaUnidade(IDIOMA_PADRAO)))
    .flatMap((entrada) => entrada.resposta)
    .join(" ");

describe("texto da tela de perguntas", () => {
  it("a abertura diz de onde vêm as respostas", () => {
    expect(T.descricao).toBe(
      "How every number on the site is calculated, and what people usually ask " +
        "before joining the group. It all comes from the public spreadsheet, which " +
        "stays open for checking."
    );
  });

  it("as duas seções têm título, e a primeira tem subtítulo", () => {
    expect(T.metodo.titulo).toBe("How the numbers are calculated");
    expect(T.metodo.descricao).toBe(
      "The same maths the spreadsheet does, so the numbers match line by line."
    );
    expect(T.grupo.titulo).toBe("About the group");
  });

  it("nenhuma entrada de texto começa ou termina com espaço", () => {
    const sobrando: string[] = [];
    const varrer = (valor: unknown, caminho: string) => {
      if (typeof valor === "string") {
        if (valor !== valor.trim()) sobrando.push(`${caminho}: ${JSON.stringify(valor)}`);
      } else if (valor && typeof valor === "object") {
        for (const [k, v] of Object.entries(valor)) varrer(v, `${caminho}.${k}`);
      }
    };
    for (const { idioma, texto } of IDIOMAS_DO_FAQ) {
      varrer(texto, `${idioma}`);
      // O conteúdo é função, e a varredura acima não entra em função nenhuma.
      // Sem esta linha as quarenta e quatro escapariam da conferência.
      varrer(texto.conteudo(valoresDaUnidade(IDIOMA_PADRAO)), `${idioma}.conteudo`);
    }
    expect(sobrando).toEqual([]);
  });
});

describe("os nomes curtos do método", () => {
  it("os seis em português seguem o glossário, que executa como prova", () => {
    // Quatro saem da tabela do glossário e por isso já têm prova própria em
    // `preparo.test.ts`. Esta aqui é a redação, que é outra coisa: ela pinga a
    // caixa — só a primeira letra, como o inglês, porque o `<dt>` não tem
    // `text-transform` nenhum — e trava "Acerto", que o docblock antigo
    // mandava usar e o glossário não deixa mais.
    expect(PERGUNTAS_PT.termos).toEqual({
      lucro: "Lucro",
      unidade: "Unidade",
      roi: "ROI",
      "taxa-de-acerto": "Taxa de acerto",
      "maior-queda": "Maior queda",
      "void-e-pendente": "Anulada e pendente",
    });
  });

  it("os seis saem como a tela escrevia", () => {
    expect(T.termos.lucro).toBe("Profit");
    expect(T.termos.unidade).toBe("Unit");
    expect(T.termos.roi).toBe("ROI");
    expect(T.termos["taxa-de-acerto"]).toBe("Win rate");
    expect(T.termos["maior-queda"]).toBe("Max drawdown");
    expect(T.termos["void-e-pendente"]).toBe("Void and pending");
  });

  it("há um nome para cada termo do método, e nenhum sobrando", () => {
    // O `satisfies Record<IdDoTermo, string>` já cobra isto no `tsc`; aqui a
    // conferência é contra o catálogo de verdade, que é quem a tela percorre.
    expect(Object.keys(T.termos).sort()).toEqual([...METODO].sort());
  });

  it("só o ROI vem em caixa alta, porque é sigla", () => {
    // O `<dt>` não tem `text-transform` nenhum: a caixa é do texto. As outras
    // cinco são capitalizadas só na primeira letra.
    const emCaixaAlta = Object.values(T.termos).filter((n) => n === n.toUpperCase());
    expect(emCaixaAlta).toEqual(["ROI"]);
  });
});

describe("os rótulos dos links de resposta", () => {
  it("os cinco saem como a tela escrevia", () => {
    expect(T.acoes.planilha).toBe("Open the public spreadsheet");
    expect(T.acoes.feed).toBe("Go to the Bet Feed");
    expect(T.acoes.adms).toBe("See the tipsters");
    expect(T.acoes.telegram).toBe("Open the channel on Telegram");
    expect(T.acoes.ajuda).toBe("BeGambleAware");
  });

  it("há um rótulo para cada ação que o catálogo usa, e nenhum sobrando", () => {
    const usadas = perguntasDe()
      .map((p) => p.acao?.id)
      .filter((id) => id !== undefined);
    expect(Object.keys(T.acoes).sort()).toEqual([...new Set(usadas)].sort());
  });

  it("o par do link de ajuda muda junto: rótulo e destino", () => {
    // O rótulo é nome próprio de organização e o destino é o site dela.
    // Traduzir ou trocar um sozinho manda quem está pedindo ajuda para o lugar
    // errado, e nada no código reclamaria.
    //
    // Este teste fica vermelho se qualquer um dos dois mudar, para a mudança
    // passar por quem decide os dois. Não é proibição — é o aviso de que o par
    // existe, do mesmo jeito que `selos.ts` trata o "Futebol" sentinela.
    //
    // E funcionou: na #307 o par trocou de "Jogadores Anônimos" →
    // `jogadoresanonimos.com.br` para o do Reino Unido, e foi este teste, mais
    // outros cinco, que obrigaram os dois lados a andarem juntos.
    const ajuda = perguntasDe().find((p) => p.acao?.id === "ajuda");
    expect(T.acoes.ajuda).toBe("BeGambleAware");
    expect(ajuda?.acao?.href).toBe("https://www.begambleaware.org");
  });

  it("o par da ajuda em português nomeia quem atende do Brasil", () => {
    // O outro lado do par vive em `src/lib/perguntas.ts`, que desde a #493 tem
    // uma linha por idioma — e é lá que `perguntas.test.ts` da biblioteca
    // confere o destino. Aqui fica o rótulo, que é a metade que se lê.
    //
    // O rodapé já dizia isto desde a #474, e o docblock de `moldura.ts` avisava
    // que o FAQ ainda apontava para Londres. Deixou de apontar.
    expect(PERGUNTAS_PT.acoes.ajuda).toBe("Jogadores Anônimos");
    expect(PERGUNTAS_PT.acoes.ajuda).not.toBe(T.acoes.ajuda);
  });
});

describe("o que esta tela cita de outras", () => {
  /**
   * As quatro citações, por entrada e por idioma.
   *
   * O teste que existia media só o idioma padrão. Os alvos portugueses já
   * existiam — `CONTROLES_PT.unidade.titulo` e `PAINEL_PT.selo.rotulo` — e nada
   * obrigava a prosa portuguesa a citá-los: ela podia citar o quadro em inglês,
   * ou inventar um nome que o quadro não tem, e passar verde.
   *
   * **Por entrada, e não pela prosa inteira.** A primeira versão desta prova
   * juntava todas as respostas numa string e perguntava se o nome do quadro
   * estava lá. Auditada por quebra, passou: o quadro é citado em **duas**
   * respostas — `unidade` e `banca` —, e estragar uma deixava a outra a
   * satisfazer a asserção. Quem ficou vermelho foi a sonda, por outro motivo.
   * Uma cerca que depende de outra para morder não é cerca.
   */
  const CITACOES = [
    { id: "unidade", paragrafo: 1, alvo: "quadro" },
    { id: "banca", paragrafo: 0, alvo: "quadro" },
    { id: "atualizacao", paragrafo: 1, alvo: "selo" },
    { id: "como-entrar", paragrafo: 0, alvo: "canal" },
  ] as const;

  it("cada resposta que cita outra tela usa as palavras que ela de facto tem", () => {
    const canal = `@${TELEGRAM_URL.split("/").pop()}`;

    for (const { idioma, texto, quadro, selo } of IDIOMAS_DO_FAQ) {
      const conteudo = texto.conteudo(valoresDaUnidade(IDIOMA_PADRAO));

      for (const { id, paragrafo, alvo } of CITACOES) {
        // As aspas são curvas (“ ”) nos dois idiomas, e fazem parte da citação:
        // sem elas a asserção passaria com o nome escrito solto na frase.
        const esperado =
          alvo === "quadro" ? `“${quadro}”` : alvo === "selo" ? `“${selo}”` : canal;
        const frase = conteudo[id].resposta[paragrafo];

        expect(frase, `${idioma}/${id}[${paragrafo}] não cita o ${alvo}`).toContain(
          esperado
        );
      }
    }
  });
});

describe("as dezessete perguntas", () => {
  it("há uma entrada para cada âncora do catálogo, e nenhuma sobrando", () => {
    // O `satisfies Record<IdDoFaq, TextoDaPergunta>` cobra isto no `tsc`. Aqui
    // a conferência é contra as duas listas de verdade, que é o que a tela
    // percorre e o que o JSON-LD publica.
    expect(Object.keys(C).sort()).toEqual([...ORDEM_DO_FAQ].sort());
    expect(ORDEM_DO_FAQ).toHaveLength(17);
  });

  it("toda pergunta é pergunta, e toda resposta tem pelo menos um parágrafo", () => {
    // Nos dois idiomas: a forma não é do inglês, é da tela. Uma pergunta sem
    // "?" e uma resposta vazia quebram o `FAQPage` igual em qualquer língua, e
    // antes desta volta só o idioma padrão era medido.
    for (const { idioma, texto } of IDIOMAS_DO_FAQ) {
      const conteudo = texto.conteudo(valoresDaUnidade(IDIOMA_PADRAO));
      for (const id of ORDEM_DO_FAQ) {
        const { pergunta, resposta } = conteudo[id];
        expect(pergunta.endsWith("?"), `${idioma}/${id}: ${pergunta}`).toBe(true);
        expect(resposta.length, `${idioma}/${id} sem parágrafo`).toBeGreaterThan(0);
      }
    }
  });

  it("são vinte e sete parágrafos de resposta", () => {
    const total = ORDEM_DO_FAQ.reduce((soma, id) => soma + C[id].resposta.length, 0);
    expect(total).toBe(27);
  });

  // As seis perguntas do método não chegam à tela: o cartão escreve o nome
  // curto no `<dt>`. Elas existem para o `name` do JSON-LD, e é a única coisa
  // neste arquivo que nenhuma captura de tela mostraria.
  it("os seis termos do método têm a pergunta inteira, para o JSON-LD", () => {
    expect(C.lucro.pergunta).toBe("How is profit calculated?");
    expect(C.unidade.pergunta).toBe("How much is one unit worth?");
    expect(C.roi.pergunta).toBe("How is ROI calculated?");
    expect(C["taxa-de-acerto"].pergunta).toBe("How is the win rate calculated?");
    expect(C["maior-queda"].pergunta).toBe("What is max drawdown?");
    expect(C["void-e-pendente"].pergunta).toBe("What are void and pending bets?");
  });
});

describe("o que as respostas do método prometem sobre as contas", () => {
  // O texto repete a conta de stats.ts. Se a conta mudar e o texto não, a
  // página passa a explicar um número que o site não calcula mais.
  it("descreve o ROI e a taxa de acerto do jeito que o site calcula", () => {
    expect(C.roi.resposta.join(" ")).toContain("stake of settled bets");
    expect(C["taxa-de-acerto"].resposta.join(" ")).toContain(
      "Voids and pending bets are left out"
    );
  });
});

describe("as frases que a biblioteca ainda alimenta", () => {
  /**
   * Os valores entram pelo acessador, e não como literal.
   *
   * O motivo era invisível: em `pt-BR` o `Intl` punha um **espaço inquebrável**
   * (U+00A0) depois do "R$", um literal digitado à mão levava espaço comum e
   * nunca batia — e o diff da falha mostrava as duas frases iguais, letra por
   * letra. Em `en-US` não há espaço nenhum ("R$100.00"), e um literal passaria
   * a bater; o acessador fica de qualquer forma, porque é o que mantém estas
   * duas asserções certas na **próxima** virada de locale, em vez de deixá-las
   * vermelhas por um motivo que não é o delas (#224).
   *
   * A ordem dos buracos continua escrita aqui, e é o que estes dois provam. Os
   * valores em si estão presos em `src/lib/perguntas.test.ts`.
   */
  const v = valoresDaUnidade(IDIOMA_PADRAO);

  it("a resposta da unidade escreve os quatro valores que recebeu", () => {
    expect(C.unidade.resposta[0]).toBe(
      `One unit (1u) is worth ${v.uma}, so the amount in reais is the number of ` +
        `units multiplied by ${v.fator}: a bet of ${v.aposta.unidades}u is ` +
        `${v.aposta.reais}, and a profit of ${v.lucro.unidades}u is ${v.lucro.reais}.`
    );
  });

  it("a resposta das travas cita a base pelo mesmo valor", () => {
    expect(C.travas.resposta[0]).toBe(
      "The bot reads the limit given in each tip and flags when the bookmaker " +
        `accepts less than the recommended unit (base 1u = ${v.uma}).`
    );
  });

  // Quatro buracos na mesma frase, e trocá-los de lugar não mudaria nada que o
  // `tsc` possa ver: são todos `string`. Montar a frase com outros valores é o
  // que prova que cada buraco está ligado ao campo certo.
  it("cada buraco da frase está ligado ao campo certo", () => {
    const outro = T.conteudo({
      uma: "R$1.00",
      fator: "1",
      aposta: { unidades: "7", reais: "R$7.00" },
      lucro: { unidades: "1.50", reais: "R$1.50" },
    });
    expect(outro.unidade.resposta[0]).toBe(
      "One unit (1u) is worth R$1.00, so the amount in reais is the number of " +
        "units multiplied by 1: a bet of 7u is R$7.00, and a profit of 1.50u is " +
        "R$1.50."
    );
    expect(outro.travas.resposta[0]).toContain("(base 1u = R$1.00)");
  });
});

describe("as três citações de texto que mora em outro dicionário", () => {
  // Não se montam a partir da outra entrada: são citações dentro de prosa, e a
  // gramática em volta muda com o idioma. O que não pode é um lado mudar
  // sozinho — então cada par fica preso aqui, como o par dos Jogadores
  // Anônimos.
  it("a unidade e a banca citam o quadro pelo título que ele tem de verdade", () => {
    const titulo = textoDosControles(IDIOMA_PADRAO).unidade.titulo;
    expect(C.unidade.resposta[1]).toContain(`“${titulo}”`);
    expect(C.banca.resposta[0]).toContain(`“${titulo}”`);
  });

  it("a atualização cita o selo pelo rótulo que ele tem de verdade", () => {
    expect(C.atualizacao.resposta[1]).toContain(
      `“${textoDoPainel(IDIOMA_PADRAO).selo.rotulo}”`
    );
  });

  it("o como-entrar cita o canal pelo endereço que o site usa", () => {
    const apelido = `@${TELEGRAM_URL.split("/").pop()}`;
    expect(apelido).toBe("@vemproGeogeTips");
    expect(C["como-entrar"].resposta[0]).toContain(apelido);
  });
});

describe("a conformidade do que o FAQ afirma", () => {
  const tudo = ORDEM_DO_FAQ.flatMap((id) => C[id].resposta)
    .join(" ")
    .toLowerCase();

  it("não afirma que o grupo não tem canal pago", () => {
    // Controle positivo, antes da negação: o que vem abaixo é uma regex numa
    // língua, e regex numa língua para de casar quando o texto vira outra. Sem
    // esta linha, a virada para o inglês da #218 teria deixado a guarda verde
    // protegendo nada — ela não falharia, emudeceria, que é pior. Foi o que
    // aconteceu de fato: a regex era `/não (existe|há|temos) (grupo|canal)
    // pago/`, e as duas linhas mudaram juntas.
    //
    // "no" é o próprio primeiro token da regex guardada: se ele sumir do
    // texto, a negação abaixo é vazia por construção. Então esta asserção
    // vermelha é exatamente o aviso de que a de baixo parou de significar algo,
    // e obriga quem traduzir de novo a reescrever as duas juntas.
    expect(tudo).toMatch(/\bno\b/);

    expect(tudo).not.toMatch(/no paid (group|channel)/);
  });

  // As frases que o rodapé, o FAQ e a calculadora dividem saem de
  // `conformidade.ts` desde a #297 — antes dela estavam redigitadas nos três, e
  // tinham divergido. O que este teste prende é a PRESENÇA, que é outra coisa:
  // a tradução não pode perder o aviso no caminho, nem que a frase venha de um
  // lugar só. Quem prende a igualdade entre as três é `conformidade.test.ts`.
  //
  // A #218 traduziu as frases ao pé da letra e deixou "Jogadores Anônimos",
  // "CVV" e o 188 como estavam, porque inventar equivalente estrangeiro por
  // conta própria seria pior do que o aviso de outro país. A #307 os trocou,
  // com a jurisdição já decidida: o telefone conferido aqui é o `116 123` do
  // Samaritans, e não mais o 188.
  //
  // Vale dizer o que este teste NÃO prende: ele confere presença, não redação.
  // Prender a frase inteira aqui duplicaria `moldura.test.ts`, que já a trava
  // palavra por palavra.
  it("mantém o aviso de risco e o caminho de ajuda", () => {
    expect(tudo).toContain("risk of financial loss");
    expect(tudo).toContain("116 123");
    expect(tudo).toContain("under 18");
  });

  /**
   * A cerca que faltava, e o buraco que ela tapa.
   *
   * Nada conferia a presença dos três avisos fora do idioma padrão, e o
   * `checar-conformidade.mjs` não alcança este arquivo em idioma nenhum: ele lê
   * dois, `conformidade.ts` e `moldura.ts`. Então um par novo podia esquecer
   * `AVISO_PT`, cortar um parágrafo, ou redigitar a frase à mão com uma palavra
   * trocada, e a bateria inteira ficava verde.
   *
   * Dois dos três a sonda de `preparo.test.ts` ainda apanharia de raspão, por
   * serem idênticos ao irmão inglês ou trazerem a palavra "and". O terceiro,
   * não: "Betting involves a risk of financial loss." não tem nenhuma das dez
   * marcas inglesas que ela procura, e a frase montada — metade portuguesa mais
   * a cláusula inglesa — não é idêntica a frase inglesa nenhuma. Medido antes de
   * escrever esta prova: a resposta `garantia` saía meio em inglês, verde.
   *
   * Por chave, e não pela lista toda, para a falha dizer **qual** aviso sumiu.
   */
  it("cada idioma diz os três avisos de conformidade, na redação de origem", () => {
    for (const { idioma, texto, aviso } of IDIOMAS_DO_FAQ) {
      const prosa = prosaDe(texto.conteudo);
      for (const [chave, frase] of Object.entries(aviso)) {
        expect(prosa, `${idioma} não diz o aviso ${chave}`).toContain(frase);
      }
    }
  });

  it("em português, não afirma que o grupo não tem canal pago", () => {
    // O gêmeo português da guarda acima, com o mesmo controle positivo e pelo
    // mesmo motivo: regex numa língua emudece quando o texto vira outra, e
    // emudecer é pior do que falhar. "não" é o primeiro token da negação — se
    // ele sumir da prosa, a linha de baixo passa a proteger nada.
    const prosa = prosaDe(PERGUNTAS_PT.conteudo).toLowerCase();
    expect(prosa).toMatch(/\bnão\b/);
    expect(prosa).not.toMatch(/não (existe|há|temos) (grupo|canal) pago/);
  });
});
