/**
 * O texto da tela que aparece quando outra tela quebra.
 *
 * Cinco entradas, tiradas das 72 linhas de `src/app/[locale]/error.tsx`.
 *
 * É irmã de `naoEncontrada.ts`: as duas são telas de rota que ninguém procura
 * de propósito, e as duas precisam dizer o que houve e oferecer saída. A
 * diferença é de quem é a culpa — o 404 é endereço que não existe, esta é
 * defeito do site —, e por isso a frase do meio promete o que o 404 não
 * precisa prometer: que os números continuam na planilha.
 *
 * ## O único texto desta seção que a suíte de tela não alcança é todo ele
 *
 * `error.tsx` só renderiza quando um componente lança durante o desenho. Não
 * há rota que leve até ela, e provocar o erro de propósito seria código de
 * produção existindo para o teste.
 *
 * As cinco só têm a trava da suíte de unidade — nenhuma suíte de tela as
 * alcança, nem antes nem depois da virada para inglês.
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

/** A tabela por idioma, e o porquê desta forma: ver `GLOSSARIO.md`. */
const ERRO_POR_IDIOMA = { en: ERRO } satisfies Record<Idioma, typeof ERRO>;

/** O acessador: entrega o dicionário do idioma pedido. */
export function textoDoErro(idioma: Idioma) {
  return ERRO_POR_IDIOMA[idioma];
}
