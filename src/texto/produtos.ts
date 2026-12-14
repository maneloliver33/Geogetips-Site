/**
 * O texto da tela de produtos e serviços (#13).
 *
 * ## A tela existe antes do produto, e é isso que ela diz
 *
 * A #13 foi aberta como `/planos` — comparativo entre canal gratuito e pago,
 * preço, forma de pagamento. E ela própria registrava o bloqueio: *"definir
 * preço, o que exatamente muda no VIP e como o acesso é entregue. Sem isso, a
 * tela não tem o que dizer"*.
 *
 * A decisão de 12/12/2026 desatou esse nó invertendo o que a tela é. Em vez de
 * esperar o produto para então construir a tela, a tela entra agora dizendo a
 * verdade do momento: **não há nada à venda**. Cada produto aparece aqui quando
 * existir, e a tela cresce com eles.
 *
 * ## O aviso de novidades é pedido, e o que ele não traz também
 *
 * O Carlos pediu, com estas palavras, "um aviso de que em breve teremos
 * novidades ou algo do tipo". Ele está em `selo` e em `cabecalho`, que é o
 * primeiro que se lê.
 *
 * O que fica de fora é **lista do que vem** e **preço**: lista do que vem é
 * promessa com data implícita, e é o que obriga a cumprir prazo que ninguém
 * marcou. "Novidades em breve" promete que a página vai mudar — e isso é
 * verdade. "Canal VIP com X, Y e Z por £N" prometeria o que ainda não existe.
 *
 * A frase sobre não haver nada à venda fica, logo abaixo do aviso: é ela que
 * impede o visitante de sair procurando botão de compra que não existe.
 *
 * ## A régua, escrita na própria tela
 *
 * O site argumenta com número e não com adjetivo — é o que o painel público
 * existe para sustentar. Numa tela de venda essa régua é mais fácil de
 * quebrar que em qualquer outra, então ela está escrita aqui, em `regua`, como
 * compromisso que o visitante pode cobrar: o que for afirmado aqui tem de
 * estar no painel, e o que não está no painel não é afirmação.
 *
 * Quem escrever o primeiro produto desta tela lê essa frase primeiro.
 *
 * ## O que não está aqui
 *
 * Os endereços. `hoje.itens` nomeia o destino por **chave** (`painel`,
 * `telegram`), e a tela traduz chave em endereço — a mesma divisão que
 * `PaginaJuridica.tsx` usa com `DESTINOS`, e que a #128 fixou para o resto do
 * dicionário: aqui entra só o que a pessoa lê.
 */

import type { Idioma } from "@/lib/caminhos";
import type { Molde } from "./molde";

const PRODUTOS = {
  /** O rótulo acima do `<h1>`, no lugar onde o 404 escreve "Error 404". */
  selo: "Coming soon",

  /** O aviso que o Carlos pediu, e o primeiro que se lê. */
  cabecalho: "New things are on the way.",

  /**
   * E, logo abaixo do aviso, o estado de hoje.
   *
   * Esta frase é o que impede o aviso de cima de virar anúncio: quem chega
   * sabe, na segunda linha, que não há botão de compra para procurar.
   */
  texto:
    "There is nothing for sale here yet. This page exists before the products do: " +
    "as each one is built it will appear here, with its price and what it includes " +
    "written plainly.",

  hoje: {
    titulo: "What exists today",
    itens: [
      {
        destino: "painel",
        nome: "The public record",
        texto:
          "Every bet on the spreadsheet, with ROI, win rate and bankroll over time. " +
          "Free, and no account to open.",
      },
      {
        destino: "telegram",
        nome: "The free Telegram group",
        texto: "Where the entries are posted, as they are sent. Free to join.",
      },
    ],
  },

  /**
   * A régua, dita ao visitante.
   *
   * Não é texto de enfeite: é a frase que torna cobrável tudo o que vier a ser
   * escrito nesta tela.
   */
  regua:
    "Whatever ends up on this page will be argued with the same numbers you can " +
    "already check yourself. If a claim here is not on the dashboard, it is not a claim.",
} as const;

/** Uma chave de destino de `hoje.itens`, para a tela traduzir em endereço. */
export type DestinoDeProduto = (typeof PRODUTOS.hoje.itens)[number]["destino"];

/** A tabela por idioma, como a das outras seções: ver `GLOSSARIO.md`. */
const PRODUTOS_POR_IDIOMA = { en: PRODUTOS } satisfies Record<
  Idioma,
  Molde<typeof PRODUTOS>
>;

/**
 * A página de produtos em português.
 *
 * A `regua` é a frase que prende o resto: diz que afirmação sem número no
 * painel não é afirmação. Traduzi-la de leve esvaziaria a página inteira, que
 * existe precisamente para dizer que ainda não há nada à venda.
 */
export const PRODUTOS_PT: Molde<typeof PRODUTOS> = {
  selo: "Em breve",

  cabecalho: "Coisa nova vem aí.",

  texto:
    "Ainda não há nada à venda aqui. Esta página existe antes dos produtos: " +
    "conforme cada um for construído, aparece aqui, com o preço e o que inclui " +
    "escritos sem rodeio.",
  hoje: {
    titulo: "O que existe hoje",
    itens: [
      {
        destino: "painel",
        nome: "O registro público",
        texto:
          "Cada aposta na planilha, com ROI, taxa de acerto e banca ao longo do " +
          "tempo. Gratuito, e sem conta para abrir.",
      },
      {
        destino: "telegram",
        nome: "O grupo gratuito do Telegram",
        texto: "Onde as entradas são postadas, conforme são enviadas. Entrada gratuita.",
      },
    ],
  },

  regua:
    "O que acabar nesta página vai ser defendido com os mesmos números que você " +
    "já pode conferir sozinho. Se uma afirmação daqui não está no painel, não é " +
    "afirmação.",
};

/** O acessador: entrega o dicionário do idioma pedido. */
export function textoDosProdutos(idioma: Idioma) {
  return PRODUTOS_POR_IDIOMA[idioma];
}
