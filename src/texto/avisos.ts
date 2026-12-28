import type { Idioma } from "@/lib/caminhos";
import type { Molde } from "./molde";
import type { CausaDeFalha } from "@/lib/falhaDeLeitura";
import type { Trecho } from "./forma";

/**
 * O que o site diz sobre o **estado dos dados**.
 *
 * Seis entradas, de quatro arquivos: `components/AvisoDados.tsx`,
 * `components/BarraDeProgresso.tsx` e os dois hooks que buscam os dados,
 * `useBets.ts` e `useResumoMensal.ts`. Todas aparecem nas mesmas cinco telas
 * de dados, e por isso são arquivo próprio, como `controles.ts`.
 *
 * São os três estados em que os números na tela não são o que parecem: ainda
 * **carregando**, leitura que **falhou**, ou site em **demonstração**. Ficam
 * juntos por isso, e não por serem do mesmo componente — a barra de progresso
 * não tem nada a ver com os avisos em caixa, a não ser dizer a mesma coisa
 * num terceiro tempo.
 *
 * ## O erro passou a ser medido na tela (#176)
 *
 * Era verdade que a suíte não o alcançava: `AvisoErro` só aparece quando a
 * leitura falha, e o build da suíte roda com `NEXT_PUBLIC_USE_MOCK=1`, que
 * nunca falha. Agora `e2e/falha-de-leitura.spec.ts` força a falha com
 * `page.route`, e as sete frases são medidas na tela, uma por causa.
 *
 * O `AvisoMock` também é medido: é o que o modo demonstração acende.
 *
 * ## A mensagem do erro: a premissa ficou, a conclusão morreu (#176)
 *
 * Aqui estava escrito que, quando a resposta chega e diz o que deu errado, o
 * texto é "da planilha — dado, do mesmo tipo que o nome cru da casa no selo, e
 * traduzi-lo seria traduzir a resposta do Google". **Isso descrevia o código
 * errado.** O que trafegava no campo `error` da resposta não era texto do
 * Google: eram catorze literais nossos, escritos em `src/lib/sheets.ts` e nas
 * duas rotas, em português, viajando até a caixa vermelha de um site em inglês.
 *
 * O perigo nunca foi traduzir o Google. Era **mostrá-lo**.
 *
 * Hoje a resposta carrega **código de causa**, nunca frase. As sete frases são
 * todas nossas e moram aqui. E a mensagem do erro que não escrevemos — Google,
 * rede, `TypeError` nosso — chega como `instavel` e para no `console.error` do
 * servidor, inteira, com a pilha.
 *
 * ## O que esta seção precisa registrar para não voltar a mentir
 *
 * - `erro.mensagem` é indexada por `CausaDeFalha`, que vem de
 *   `src/lib/falhaDeLeitura.ts`. O import é só de tipo, apagado na compilação:
 *   a seta continua `texto` → `lib`, e a cerca de `padroes.test.ts` a segura.
 * - `configuracao` e `instavel` **dividem a mesma frase, por decisão**. Não há
 *   nada que quem visita possa apurar sobre o JSON da credencial do servidor, e
 *   o nome da variável de ambiente não pode sair de lá. Um teste prende a
 *   igualdade, para que ninguém "conserte a duplicata" inventando uma frase que
 *   acuse a configuração.
 * - `semServidor` é o único código que `src/lib` nunca emite: quem o produz são
 *   os dois hooks, no `catch` da rede.
 * - Nenhuma das sete pode repetir `erro.titulo`: `AvisoDados.tsx` desenha o
 *   título imediatamente acima da mensagem, e repetir seria dizer duas vezes a
 *   mesma coisa no lugar de dizer o que fazer.
 */

/** Içada para fora do literal: a frase é citada em dois lugares dele. */
const SEM_SERVIDOR = "Could not reach the server. Check your connection.";

const AVISOS = {
  /**
   * O nome da barra fina do topo, e só no áudio: a barra é dois pixels de
   * altura, sem texto. Quem enxerga vê o fio atravessar; quem não enxerga
   * ouve isto.
   */
  carregando: "Loading spreadsheet data",

  erro: {
    titulo: "Could not read the spreadsheet",
    /**
     * Repete **a leitura**, e não a tela: é por isso que não é o "Try again"
     * de `erro.ts`, que recarrega tudo. Em português as duas eram quase a
     * mesma frase — "Tentar novamente" aqui, "Tentar de novo" lá —, e em
     * inglês a diferença de ação ficou na palavra.
     */
    tentar: "Retry",

    /**
     * Quando a busca não chega a ter resposta.
     *
     * Uma entrada para os dois hooks: eram duas cópias iguais, e vê-las
     * divergirem seria defeito.
     */
    semServidor: SEM_SERVIDOR,

    /**
     * A frase de baixo, por causa. O título acima dela já diz **o que**
     * falhou; estas dizem **o que fazer**, ou que não há o que fazer.
     *
     * `switch` exaustivo sobre a união, e é a trava que importa: causa nova em
     * `src/lib/falhaDeLeitura.ts` deixa esta função sem retorno em todos os
     * caminhos, e o `tsc` reprova **aqui** — que é onde a decisão de como
     * contá-la pertence.
     *
     * ## Por que o mês entra por argumento (#467)
     *
     * Porque `mesDaAbaPorExtenso` passou a pedir idioma, e um dicionário é
     * dado: não tem hook nem `params` para o obter. A alternativa seria o
     * ponto de chamada escrever a frase do mês, e para isso ele teria de
     * repetir o discriminante `causa === "mes-ausente"` — desfazendo
     * exatamente a exaustividade que o parágrafo acima defende.
     *
     * Entra o **formatador**, não a palavra pronta: assim o `switch` continua
     * sendo o único lugar que sabe qual causa carrega mês.
     */
    mensagem: (causa: CausaDeFalha, mesPorExtenso: (aba: string) => string): string => {
      switch (causa.causa) {
        // As duas dividem a frase de propósito — ver a seção do docblock.
        case "instavel":
        case "configuracao":
          return "It did not answer this time. Trying again usually works.";
        case "indisponivel":
          return "It is not shared for reading, so there is nothing to show yet.";
        case "cabecalho":
          return "Its columns are not in a shape the site can read.";
        // O mês sai por extenso e em inglês: o nome cru da aba é identificador
        // da planilha, e nunca vai à tela.
        case "mes-ausente":
          return `There is no sheet for ${mesPorExtenso(causa.aba)} in it yet.`;
        case "mes-desconhecido":
          return "That is not a month the spreadsheet keeps.";
        case "semServidor":
          return SEM_SERVIDOR;
      }
    },
  },

  /**
   * O aviso de demonstração, com a abertura destacada.
   *
   * Um destaque só, e por isso sem papel: quem decide que ele sai em âmbar é a
   * tela. É a mesma forma do aviso de simulação do seletor de unidade, que tem
   * **dois** destaques e por isso precisou de papel.
   */
  mock: (): Trecho[] => [
    { forte: "Demo data." },
    " The numbers below are made up and do not reflect the group's real results.",
  ],
} as const;

/** O mesmo texto do `SEM_SERVIDOR` inglês: a falha é a mesma dos dois lados. */
const SEM_SERVIDOR_PT = "Não foi possível alcançar o servidor. Confira sua conexão.";

/**
 * Os avisos em português.
 *
 * ## A frase da causa `mes-ausente` e a minúscula do mês
 *
 * O mês chega por argumento desde a #473, e desde a #475 sai em minúscula:
 * "agosto de 2026". A frase foi escrita para ler bem assim — "Ainda não há aba
 * de agosto de 2026 nela." — e não com o mês a abrir a oração, onde a
 * minúscula pareceria defeito.
 *
 * ## As duas causas que dividem a frase continuam a dividi-la
 *
 * `configuracao` e `instavel` devolvem a mesma frase, de propósito: não há
 * nada que quem visita possa apurar sobre o JSON da credencial do servidor, e
 * o nome da variável de ambiente não pode sair de lá. A prova de `avisos.test`
 * prende isso nos dois idiomas, porque compara as duas chamadas entre si.
 */
export const AVISOS_PT: Molde<typeof AVISOS> = {
  carregando: "Lendo os dados da planilha",
  erro: {
    titulo: "Não foi possível ler a planilha",

    tentar: "Tentar de novo",

    semServidor: SEM_SERVIDOR_PT,

    mensagem: (causa: CausaDeFalha, mesPorExtenso: (aba: string) => string): string => {
      switch (causa.causa) {
        case "instavel":
        case "configuracao":
          return "Ela não respondeu desta vez. Tentar de novo costuma resolver.";
        case "indisponivel":
          return "Ela não está compartilhada para leitura, então ainda não há o que mostrar.";
        case "cabecalho":
          return "As colunas dela não estão num formato que o site consiga ler.";
        case "mes-ausente":
          return `Ainda não há aba de ${mesPorExtenso(causa.aba)} nela.`;
        case "mes-desconhecido":
          return "Esse não é um mês que a planilha guarda.";
        case "semServidor":
          return SEM_SERVIDOR_PT;
      }
    },
  },

  mock: (): Trecho[] => [
    { forte: "Dados de demonstração." },
    " Os números abaixo são inventados e não refletem o resultado real do grupo.",
  ],
};

/** A tabela por idioma, e o porquê desta forma: ver `GLOSSARIO.md`. */
const AVISOS_POR_IDIOMA = { en: AVISOS, pt: AVISOS_PT } satisfies Record<
  Idioma,
  Molde<typeof AVISOS>
>;

/** O acessador: entrega o dicionário do idioma pedido. */
export function textoDosAvisos(idioma: Idioma) {
  return AVISOS_POR_IDIOMA[idioma];
}
