/**
 * O texto da tela que aparece quando outra tela quebra.
 *
 * Cinco entradas, tiradas do texto de `src/app/[locale]/error.tsx`.
 *
 * Desde a #635 são **duas** telas a lê-las, e de propósito: a de dentro do
 * segmento e `src/app/global-error.tsx`, a de fora. Quem quebra não sabe em
 * que lado da fronteira estava, e dizer-lhe coisas diferentes conforme o lado
 * seria distinguir pelo que só o projeto vê.
 *
 * É irmã de `naoEncontrada.ts`: as duas são telas de rota que ninguém procura
 * de propósito, e as duas precisam dizer o que houve e oferecer saída. A
 * diferença é de quem é a culpa — o 404 é endereço que não existe, esta é
 * defeito do site —, e por isso a frase do meio promete o que o 404 não
 * precisa prometer: que os números continuam na planilha.
 *
 * ## O único texto desta seção que a suíte de tela não alcança é todo ele
 *
 * As duas só renderizam quando um componente lança durante o desenho. Não há
 * rota que leve a nenhuma delas, e provocar o erro de propósito seria código de
 * produção existindo para o teste.
 *
 * As cinco só têm trava de suíte de unidade — nenhuma suíte de tela as alcança,
 * nem antes nem depois da virada para inglês. A da tela de fora é derivada
 * destas chaves, e não datilografada: `src/app/global-error.test.ts` cobra que
 * cada uma apareça lá, então chave nova aqui fica vermelha até a segunda tela a
 * dizer também.
 *
 * ## O que não entra
 *
 * A linha que vai para o console — "Tela quebrou:", com o `digest` ao lado —
 * fica no componente. O critério desta camada é o que vai à tela ou ao áudio,
 * e ela não vai a nenhum dos dois: é recado para quem for investigar. Mesmo
 * critério que deixou de fora o cabeçalho do CSV e o texto que a página de
 * apostas copia para a área de transferência.
 */

import type { Idioma } from "@/lib/caminhos";
import type { Molde } from "./molde";

const ERRO = {
  /** O selo de cima, em caixa alta por CSS. */
  selo: "Something went wrong",

  titulo: "This screen did not load.",

  /**
   * A promessa do meio, que é o motivo desta tela existir em vez da mensagem
   * padrão do Next: ela diz que os números sobreviveram ao defeito.
   */
  texto:
    "It was the site that broke, not the numbers: they are all still in the " +
    "spreadsheet, exactly as the bot recorded them. Trying again usually fixes it.",

  /**
   * Os dois caminhos de volta.
   *
   * "Try again" recarrega a tela. O botão de `avisos.ts` repete a leitura da
   * planilha — botões diferentes, e por isso os dois rótulos não podem virar
   * a mesma frase.
   */
  tentar: "Try again",
  inicio: "Back to home",
} as const;

/**
 * O mesmo em português, **em preparo**: traduzido e conferido, ainda não ligado.
 *
 * ## O que "em preparo" quer dizer (#465)
 *
 * Que o dicionário existe, tem a forma certa — `Molde<typeof ERRO>` cobra toda
 * chave — e `preparo.test.ts` já o lê; mas `pt` ainda não está em `IDIOMAS`,
 * então nenhuma rota, nenhum seletor e nenhum `hreflang` o alcançam.
 *
 * É o que torna possível a #449 entrar **por área**, decidida pelo dono em
 * 14/12/2026: ele lê ~150 frases por vez, no diff, em vez de 746 de uma vez.
 * Sem este lugar para esperar, o português seria tudo-ou-nada.
 *
 * Acender é o último PR da #449: `pt` entra em `IDIOMAS` e cada irmão destes
 * entra na sua tabela.
 *
 * ## A voz
 *
 * "Você", direto e seco — decidido pelo dono em 14/12/2026. É o registro que o
 * inglês do site já tem: "Tentar de novo", não "Clique aqui para tentar
 * novamente".
 */
export const ERRO_PT: Molde<typeof ERRO> = {
  selo: "Algo deu errado",

  titulo: "Esta tela não carregou.",

  texto:
    "Quem quebrou foi o site, não os números: eles continuam todos na " +
    "planilha, exatamente como o bot registrou. Tentar de novo costuma resolver.",

  tentar: "Tentar de novo",
  inicio: "Voltar ao início",
};

/** A tabela por idioma, e o porquê desta forma: ver `GLOSSARIO.md`. */
const ERRO_POR_IDIOMA = { en: ERRO } satisfies Record<Idioma, Molde<typeof ERRO>>;

/** O acessador: entrega o dicionário do idioma pedido. */
export function textoDoErro(idioma: Idioma) {
  return ERRO_POR_IDIOMA[idioma];
}
