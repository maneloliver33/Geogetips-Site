import { IDIOMA_PADRAO } from "@/lib/caminhos";
import { describe, expect, it } from "vitest";
import { CAUSAS_DE_FALHA } from "@/lib/falhaDeLeitura";
import { AVISOS_PT, textoDosAvisos } from "./avisos";
import { formaDe, PALAVRAS_DA_FORMA_PT, textoDaForma } from "./forma";
import type { Trecho } from "./forma";

/**
 * A trava dos avisos sobre o estado dos dados (#127).
 *
 * O aviso de demonstração e o nome da barra de progresso foram lidos do site
 * rodando: o build da suíte usa `NEXT_PUBLIC_USE_MOCK=1`, que acende um e
 * mantém o outro no documento. O aviso de erro não — ele só aparece quando a
 * leitura falha, e o modo demonstração nunca falha —, e foi conferido letra
 * por letra contra o componente de antes.
 */

const T = textoDosAvisos(IDIOMA_PADRAO);

const corrido = (partes: readonly Trecho[]) =>
  partes.map((p) => (typeof p === "string" ? p : p.forte)).join("");

/**
 * O escritor de mês que a mensagem recebe (#467).
 *
 * Vem do acessador, e não datilografado: a frase da causa `mes-ausente` tem de
 * trazer o mês como a tela o escreve, e é essa a única coisa que o dicionário
 * não decide sozinho.
 */
const MES_POR_EXTENSO = textoDaForma("en").mesDaAbaPorExtenso;

describe("texto dos avisos de dados", () => {
  it("a barra de progresso tem nome para quem não a vê", () => {
    // Medido: o atributo está no documento das cinco telas de dados.
    expect(T.carregando).toBe("Loading spreadsheet data");
  });

  it("o aviso de erro diz o que falhou e oferece repetir", () => {
    expect(T.erro.titulo).toBe("Could not read the spreadsheet");
    expect(T.erro.tentar).toBe("Retry");
    // Não se confunde com o "Try again" da tela de erro: aquele recarrega a
    // tela inteira, este repete a leitura da planilha. Em português as duas
    // frases eram quase iguais — "Tentar novamente" e "Tentar de novo" —, e a
    // razão de serem separadas continua a mesma.
    expect(T.erro.tentar).not.toBe("Try again");
  });

  it("a frase de servidor fora do ar é uma só para os dois hooks", () => {
    // Eram duas cópias iguais, em `useBets.ts` e `useResumoMensal.ts`, e a
    // #127 nomeia essa duplicata na abertura. Conferida letra por letra
    // contra as duas: a suíte de tela não derruba o servidor.
    expect(T.erro.semServidor).toBe("Could not reach the server. Check your connection.");
    // É a frase de quando não houve resposta; a outra é de quando houve e
    // falhou. Dizem coisas diferentes.
    expect(T.erro.semServidor).not.toBe(T.erro.titulo);
  });

  it("o aviso de demonstração sai como a tela escrevia", () => {
    // Medido nas cinco telas de dados.
    expect(corrido(T.mock())).toBe(
      "Demo data. The numbers below are made up and do not reflect the " +
        "group's real results."
    );
  });

  it("o destaque do aviso de demonstração é só a abertura", () => {
    const fortes = T.mock()
      .filter((p) => typeof p !== "string")
      .map((p) => (typeof p === "string" ? p : p.forte));
    expect(fortes).toEqual(["Demo data."]);
  });
});

/**
 * As sete frases de falha (#176).
 *
 * Trocaram catorze literais em português espalhados por `src/lib` e pelas duas
 * rotas. O que estes testes prendem não é a redação — essa muda —, e sim as
 * propriedades que, se quebrarem, devolvem o defeito: frase faltando, frase
 * repetindo o título, e a igualdade que é decisão, não descuido.
 */
/**
 * Os dicionários de aviso que esta prova exercita, com o escritor de mês de cada
 * idioma.
 *
 * ## Por que o português entra aqui, e não só na prova de preparo (#478)
 *
 * Porque a sonda de `preparo.test.ts` **não consegue chamar** `erro.mensagem`:
 * a frase sai de um `switch` sobre `CausaDeFalha`, e nenhum molde de argumento
 * genérico acerta um membro dessa união. O montador fica, com razão, na lista
 * dos não sondados — e as seis frases portuguesas lá dentro não seriam lidas
 * por prova nenhuma.
 *
 * Quem conhece as causas é esta prova, que já as percorre uma por uma. Então é
 * aqui que o português entra, e `preparo.test.ts` aponta para cá em vez de
 * fingir que leu.
 *
 * É a mesma lição que a #473 escreveu em `padroes.test.ts`: cerca que varre um
 * idioma só fica verde dizendo coisa errada no dia do segundo.
 */
const DICIONARIOS = [
  { idioma: "en", T: textoDosAvisos(IDIOMA_PADRAO), mes: MES_POR_EXTENSO },
  {
    idioma: "pt",
    T: AVISOS_PT,
    mes: formaDe(PALAVRAS_DA_FORMA_PT).mesDaAbaPorExtenso,
  },
] as const;

describe.each(DICIONARIOS)("a frase de falha, por causa ($idioma)", ({ T, mes }) => {
  const frasePara = (causa: (typeof CAUSAS_DE_FALHA)[number]) =>
    T.erro.mensagem(
      causa === "mes-ausente" ? { causa, aba: "Janeiro25" } : { causa },
      mes
    );

  it("tem frase para cada uma das sete causas, e nenhuma vazia", () => {
    for (const causa of CAUSAS_DE_FALHA) {
      const frase = frasePara(causa);
      expect(frase.length, `a causa "${causa}" saiu sem frase`).toBeGreaterThan(10);
      expect(frase.trim()).toBe(frase);
    }
  });

  it("nenhuma frase repete o título que fica logo acima dela", () => {
    // `AvisoDados.tsx` desenha `erro.titulo` imediatamente acima da mensagem.
    // Repetir seria dizer duas vezes a mesma coisa no lugar de dizer o que
    // fazer — o defeito que a caixa vermelha já tinha quando a frase genérica
    // dizia "Não foi possível ler a planilha agora" debaixo de um título que
    // dizia a mesma coisa.
    for (const causa of CAUSAS_DE_FALHA) {
      expect(frasePara(causa), `a causa "${causa}" repete o título`).not.toBe(
        T.erro.titulo
      );
    }
  });

  it("configuração e instabilidade dividem a frase, por decisão", () => {
    // Está aqui para que ninguém "conserte a duplicata" inventando uma frase
    // que acuse a configuração: não há nada que quem visita possa apurar sobre
    // o JSON da credencial do servidor, e o nome da variável de ambiente não
    // pode sair de lá.
    expect(T.erro.mensagem({ causa: "configuracao" }, mes)).toBe(
      T.erro.mensagem({ causa: "instavel" }, mes)
    );
  });

  it("nunca escreve o nome cru da aba", () => {
    // `Janeiro25` é identificador da planilha, dos dois lados da fronteira: em
    // inglês quem lê vê "January 2025", em português vê "janeiro de 2025". O
    // que nunca pode aparecer é a chave.
    const frase = T.erro.mensagem({ causa: "mes-ausente", aba: "Janeiro25" }, mes);
    expect(frase, "a chave da aba vazou para a tela").not.toContain("Janeiro25");
    expect(frase).toContain(mes("Janeiro25"));
  });
});

describe("a frase de falha em inglês, por causa", () => {
  const T = textoDosAvisos(IDIOMA_PADRAO);

  it("escreve o mês por extenso e em inglês", () => {
    // A prova da chave crua corre nos dois idiomas, acima. Esta prende a grafia
    // inglesa: "January 2025", com maiúscula, que é como o inglês escreve mês.
    const frase = T.erro.mensagem(
      { causa: "mes-ausente", aba: "Janeiro25" },
      MES_POR_EXTENSO
    );
    expect(frase).toContain("January 2025");
  });

  it("não tem português em nenhuma das sete", () => {
    // A #176 existe porque catorze frases em português chegavam à tela de um
    // site em inglês. Esta é a varredura que impede a volta pela porta nova.
    for (const causa of CAUSAS_DE_FALHA) {
      const frase = T.erro.mensagem(
        causa === "mes-ausente" ? { causa, aba: "Janeiro25" } : { causa },
        MES_POR_EXTENSO
      );
      expect(frase, `a causa "${causa}" tem acento`).not.toMatch(/[À-ÿ]/);
    }
  });
});
