import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { apostasDemonstracaoSigma, MOCK_BETS, rotuloDeFixture } from "./data";
import type { BetItem } from "./types";

/**
 * A **origem** de cada texto da demonstração (#229).
 *
 * ## A pergunta que esta trava responde
 *
 * `src/lib/data.ts` escreve português por direito: espelhar a planilha é o
 * trabalho dele, e a coluna `TIP` da produção está em português. E escrevia
 * português por esquecimento — quatro rótulos das duas apostas que o código
 * inventa para o grupo pago, texto a descrever o próprio teste.
 *
 * Separar os dois casos por **nome de campo** não funciona: os quatro moravam em
 * `partida` e `tip`, que são os mesmos campos do espelho. Por **vocabulário**
 * funciona menos ainda — "Entrada de hoje" não tem um acento sequer, e a marca
 * portuguesa da suíte de tela apanhava um só dos campos de texto deste arquivo.
 *
 * ## A régua é de origem, e por isso não fala de idioma
 *
 * Todo campo de texto de toda aposta da demonstração é **ou** um valor que o
 * espelho também escreve, **ou** um rótulo montado a partir do próprio `id`.
 *
 * Medido antes do conserto: em todo o conjunto do Sigma havia exatamente quatro
 * valores de texto fora do espelho, e eram exatamente os quatro inventados. As
 * outras seis apostas do grupo pago são cópias das do gratuito, e os outros
 * cinco campos das duas inventadas — esporte, tipster e casa — já eram valores
 * que o espelho escreve. Por isso a régua fecha **sem uma isenção
 * datilografada**, e é isso que a torna barata de manter.
 *
 * Como não fala de idioma, ela continua a valer no dia em que a planilha virar
 * inglês e o mock a seguir: o que ela cobra é que o texto tenha vindo da
 * planilha, não que esteja nesta ou naquela língua.
 *
 * ## Por que vitest, e não prova de tela
 *
 * Porque o defeito é invisível de tela **por construção**. As duas apostas
 * existem para o atraso de três dias as esconder, nunca chegam ao `main` que
 * `acessibilidade.spec.ts` lê, e foi exatamente por isso que o português delas
 * atravessou a virada de idioma inteira com a suíte verde. Prova de tela aqui
 * sairia verde sem medir.
 *
 * E arquivo próprio, não dentro de `data.test.ts`: o docblock de lá diz que o
 * que importa ali "não é o conteúdo da demonstração — é a fronteira do dia", e
 * enfiar prova de conteúdo naquele arquivo tornaria a frase falsa.
 *
 * ## O que ela não cobre, dito de frente
 *
 * Vocabulário. Um mercado novo em português passa, porque é isso que a planilha
 * escreve hoje; e um mercado novo em inglês passa também. A régua separa
 * transcrição de invenção, e nada mais — "Smarch" transcrito de uma célula é
 * transcrição. E ela lê só este arquivo: português inventado noutro módulo de
 * `src/lib` não encontra nada aqui.
 */
const CAMPOS_DE_TEXTO = ["esporte", "tipster", "partida", "tip", "casa"] as const;

/** Todo texto que o espelho escreve, que é o conjunto dos valores legítimos. */
function textoDoEspelho(): Set<string> {
  const textos = new Set<string>();
  for (const aposta of MOCK_BETS) {
    for (const campo of CAMPOS_DE_TEXTO) {
      textos.add(String(aposta[campo]));
    }
  }
  return textos;
}

/**
 * O que reprova na origem de uma aposta, como lista de motivos.
 *
 * Devolve lista em vez de lançar na primeira falta, para que um campo vermelho
 * não esconda os outros quatro — e para que o plantio mais abaixo possa medir
 * cada motivo pelo nome dele, em vez de só "alguma coisa reprovou".
 */
function faltasDeOrigem(aposta: BetItem, espelho: Set<string>): string[] {
  const faltas: string[] = [];
  for (const campo of CAMPOS_DE_TEXTO) {
    const valor = String(aposta[campo]);
    if (espelho.has(valor)) continue;
    if (campo === "partida" || campo === "tip") {
      const derivado = rotuloDeFixture(aposta.id, campo);
      if (valor === derivado) continue;
      faltas.push(
        `${campo}="${valor}" não é valor do espelho nem o rótulo do próprio id ` +
          `(esperava "${derivado}")`
      );
      continue;
    }
    faltas.push(`${campo}="${valor}" não é valor que o espelho escreva`);
  }
  return faltas;
}

describe("a origem do texto da demonstração", () => {
  it("todo campo de texto é do espelho ou derivado do próprio id", () => {
    const espelho = textoDoEspelho();
    for (const aposta of apostasDemonstracaoSigma()) {
      expect(
        faltasDeOrigem(aposta, espelho),
        `${aposta.id}: a demonstração inventou texto de tela`
      ).toEqual([]);
    }
  });

  it("a varredura acima mede todos os campos de todas as apostas", () => {
    // Sem isto a trava fica verde encolhendo: tirar um campo de
    // `CAMPOS_DE_TEXTO` deixaria de medir esse campo em silêncio, e um piso
    // ("mais de cinquenta pares") aceitaria a perda assim que o mock crescesse.
    // Então a cobertura sai da conta, e a lista de campos é cobrada pelo nome.
    expect([...CAMPOS_DE_TEXTO]).toEqual([
      "esporte",
      "tipster",
      "partida",
      "tip",
      "casa",
    ]);

    const apostas = apostasDemonstracaoSigma();
    expect(apostas.length, "a demonstração do Sigma ficou sem apostas").toBeGreaterThan(
      0
    );
    expect(MOCK_BETS.length, "o espelho ficou sem apostas").toBeGreaterThan(0);
  });

  it("o rótulo de fixture não é texto que o espelho escreva", () => {
    // A régua aceita um valor por duas portas. Se o rótulo derivado entrasse
    // também pela do espelho, a segunda porta deixaria de ser cobrada: qualquer
    // texto passaria a bastar, desde que alguém o pusesse numa aposta do
    // espelho. Esta é a cerca dessa porta.
    const espelho = textoDoEspelho();
    for (const ident of ["sigma-hoje", "sigma-ontem"]) {
      for (const papel of ["partida", "tip"] as const) {
        const rotulo = rotuloDeFixture(ident, papel);
        expect(espelho.has(rotulo), `"${rotulo}" virou texto do espelho`).toBe(false);
      }
    }
  });

  it("as apostas que o código inventa levam o rótulo do próprio id", () => {
    // A propriedade, e não uma lista fechada de ids: fixture novo escrito do
    // jeito certo tem de passar, e a prova de cima já cobra que ele passe. O que
    // esta mede é o outro lado — que exista pelo menos uma aposta inventada, e
    // que o atraso continue a ter o que esconder. Sem ela, apagar as duas
    // deixaria a trava verde sobre um conjunto que nada inventa.
    const espelho = textoDoEspelho();
    const inventadas = apostasDemonstracaoSigma().filter(
      (aposta) => !espelho.has(String(aposta.partida))
    );
    expect(
      inventadas.map((aposta) => aposta.id).sort(),
      "o atraso do grupo pago ficou sem aposta para esconder"
    ).toEqual(["sigma-hoje", "sigma-ontem"]);
    for (const aposta of inventadas) {
      expect(aposta.partida).toBe(rotuloDeFixture(aposta.id, "partida"));
      expect(aposta.tip).toBe(rotuloDeFixture(aposta.id, "tip"));
    }
  });

  it("a régua reprova cada invenção que diz reprovar", () => {
    // Plantio, e não leitura. Cada plantio nomeia o motivo que tem de o apanhar:
    // régua que reprovasse por outra razão passaria num `not.toEqual([])` e
    // mentiria na mensagem que alguém vai ler.
    const espelho = textoDoEspelho();
    const base = apostasDemonstracaoSigma().find((a) => a.id === "sigma-hoje");
    expect(base, "sigma-hoje saiu da demonstração").toBeDefined();
    const sao = base as BetItem;

    const PLANTIOS: ReadonlyArray<readonly [string, BetItem, RegExp]> = [
      [
        "frase escrita à mão em partida",
        { ...sao, partida: "Aposta de teste" },
        /partida="Aposta de teste" não é valor do espelho nem o rótulo/,
      ],
      [
        "frase escrita à mão em inglês, que é a mesma invenção",
        { ...sao, tip: "Hidden by the delay" },
        /tip="Hidden by the delay" não é valor do espelho nem o rótulo/,
      ],
      [
        "casa que a planilha nunca escreveu",
        { ...sao, casa: "CasaInventada" },
        /casa="CasaInventada" não é valor que o espelho escreva/,
      ],
      [
        "o rótulo do id de outra aposta",
        { ...sao, partida: rotuloDeFixture("sigma-ontem", "partida") },
        /partida=.* não é valor do espelho nem o rótulo do próprio id/,
      ],
      [
        "os dois papéis trocados entre si",
        { ...sao, partida: rotuloDeFixture("sigma-hoje", "tip") },
        /partida=.* não é valor do espelho nem o rótulo do próprio id/,
      ],
    ];

    for (const [oQue, plantada, esperado] of PLANTIOS) {
      expect(
        faltasDeOrigem(plantada, espelho).join(" | "),
        `${oQue}: não foi reprovado pelo motivo certo`
      ).toMatch(esperado);
    }

    // E o outro lado, sem o qual o de cima não mede nada: a aposta sã passa.
    expect(faltasDeOrigem(sao, espelho), "a régua reprovou a aposta sã").toEqual([]);
  });

  it("a suíte de tela não volta a datilografar o rótulo escondido", () => {
    // As três afirmações de esconder de `e2e/grupos.spec.ts` são negativas, e
    // literal datilografado desarma uma negativa em silêncio: renomeado o
    // fixture, a aposta procurada deixa de existir e as três ficam verdes sem
    // medir. O conserto foi lê-lo de `rotuloDeFixture`; esta cerca é o que
    // impede que alguém o volte a datilografar.
    //
    // **O que ela mede, e só isso: grafia.** Não afirma que aquele arquivo
    // continua a afirmar o esconder — apagar as três negativas deixa-a verde, e
    // nada neste repositório prende asserção apagada. Dizê-lo aqui é mais
    // honesto do que prometer o que ela não faz.
    //
    // Ler fonte como texto tem o degrau conhecido: aspas simples, crase ou
    // concatenação escapam. Aceito-o porque aqui se procura **literal**, nunca
    // forma nem aridade — e `scripts/janela-de-dias.test.ts` já lê este mesmo
    // arquivo pela mesma razão.
    const fonte = readFileSync("e2e/grupos.spec.ts", "utf-8");
    expect(fonte, "o spec deixou de ler o rótulo do dado").toContain("rotuloDeFixture(");
    for (const ident of ["sigma-hoje", "sigma-ontem"]) {
      for (const papel of ["partida", "tip"] as const) {
        const rotulo = rotuloDeFixture(ident, papel);
        expect(
          fonte.includes(`"${rotulo}"`),
          `o spec datilografou o rótulo de ${ident}/${papel} em vez de o ler do dado`
        ).toBe(false);
      }
    }
  });
});
