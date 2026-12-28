/**
 * O texto da tela de produtos (#13): um cartão por produto.
 *
 * ## Como a tela mudou (15/12/2026)
 *
 * A primeira versão (decisão de 12/12/2026) dizia a verdade do momento: não
 * havia nada à venda, e a tela existia antes do produto. O OddLogger passou a
 * ser oferecido, e a tela virou o que sempre ia ser: uma **grade de cartões**,
 * um por produto. Clicar no cartão abre a página do produto, que mostra o que
 * ele faz e o manual (`manualOddlogger.ts`).
 *
 * O aviso de "em breve" e a lista do que existe de graça saíram junto: o
 * painel e o grupo do Telegram já têm lugar próprio no menu e no rodapé.
 *
 * ## O preço é número, e é provisório
 *
 * US$ 7,98 por mês, fechado pelo dono em 17/12/2026. Era R$ 69,69 fictício até
 * então, e mudou de moeda junto: o site serve público de fora do Brasil, e
 * preço em real pede ao visitante uma conversão que a página não faz.
 *
 * É o único número do dicionário, e é `number` porque a camada de texto não
 * escreve sinal de moeda (`forma.test.ts`, #228): a tela o formata com
 * `formatarReais(valor, idioma, MOEDA_DO_PRECO)`. Trocar o preço é trocar
 * `preco.valor`
 * nos **dois** dicionários, o inglês e o irmão em preparo.
 *
 * Quem os cobra iguais é `produtos.test.ts`, e **não** `preparo.test.ts`:
 * aquela bateria compara frases, e preço é `number`. Esta linha já dizia o
 * contrário, e a auditoria da trava nova é que o mostrou — 7,98 contra 9,98
 * passava verde dos dois lados.
 *
 * A moeda sai daqui, e não das telas. Ela estava datilografada nas duas que
 * desenham preço — o cartão e a página do produto —, e duas cópias de uma
 * decisão discordam no dia em que uma delas mudar. Aqui ela mora ao lado do
 * número que formata, e quem trocar de moeda troca uma linha.
 *
 * ## A régua, escrita na própria tela
 *
 * O site argumenta com número e não com adjetivo — é o que o painel público
 * existe para sustentar. Numa tela de venda essa régua é mais fácil de
 * quebrar, então ela está escrita aqui, em `regua`, como compromisso que o
 * visitante pode cobrar: o que for afirmado aqui tem de estar no painel, e o
 * que não está no painel não é afirmação. Quem escrever o próximo produto desta
 * tela lê essa frase primeiro.
 *
 * ## O que não está aqui
 *
 * Os endereços. O cartão não guarda URL: a tela traduz o produto em caminho,
 * pela mesma divisão que `PaginaJuridica.tsx` usa com `DESTINOS`.
 */

import type { Idioma } from "@/lib/caminhos";
import type { Molde } from "./molde";

/** A moeda em que o preço dos produtos é escrito (#510). */
export const MOEDA_DO_PRECO = "USD";

const PRODUTOS = {
  /** O rótulo acima do `<h1>`. */
  selo: "Products",

  cabecalho: "Tools built by the GeogeTips team.",

  texto: "Pick a product to see what it does, what it costs and how to use it.",

  produtos: [
    {
      /** O produto, que a tela traduz em endereço. */
      destino: "oddlogger",
      nome: "OddLogger",
      /** A etiqueta no canto da arte do cartão. */
      tipo: "Telegram bot",
      resumo:
        "Turns the tips posted in your channel into a live, settled record, with " +
        "reports on demand.",
      preco: { valor: 7.98, periodo: "per month" },
      ver: "View product",
      /** O texto de leitor de tela do cartão inteiro. */
      rotulo: "OddLogger, a Telegram bot. View product",
    },
  ],

  /**
   * A régua, dita ao visitante: a frase que torna cobrável tudo o que vier a
   * ser escrito nesta tela.
   */
  regua:
    "Whatever is said on this page is argued with the same numbers you can " +
    "already check yourself. If a claim here is not on the dashboard, it is not a claim.",
} as const;

/** Uma chave de produto, para a tela traduzir em endereço. */
export type DestinoDeProduto = (typeof PRODUTOS.produtos)[number]["destino"];

/**
 * A página de produtos em português.
 *
 * A `regua` é a frase que prende o resto: traduzi-la de leve esvaziaria a
 * página, que existe para dizer que afirmação sem número no painel não é
 * afirmação.
 */
/**
 * O molde do dicionário de produtos, com o `destino` **pinado**.
 *
 * `Molde` troca todo literal pelo tipo, que é o que se quer para frase e o
 * oposto do que se quer para chave: `destino` é chave de rota, não texto, e
 * ninguém a traduz. Sem o pino, o acessador devolve a união dos dois idiomas
 * com `destino: string`, e a página perde a exaustividade de
 * `Record<DestinoDeProduto, …>` — passa a indexar por string, e produto novo
 * deixa de cobrar a arte e o endereço dele.
 */
type ProdutoTraduzido = Molde<(typeof PRODUTOS.produtos)[number]> & {
  readonly destino: DestinoDeProduto;
};

type ProdutosTraduzidos = Omit<Molde<typeof PRODUTOS>, "produtos"> & {
  readonly produtos: readonly ProdutoTraduzido[];
};

export const PRODUTOS_PT: ProdutosTraduzidos = {
  selo: "Produtos",

  cabecalho: "Ferramentas feitas pelo time do GeogeTips.",

  texto: "Escolha um produto para ver o que ele faz, quanto custa e como usar.",

  produtos: [
    {
      destino: "oddlogger",
      nome: "OddLogger",
      tipo: "Bot do Telegram",
      resumo:
        "Transforma as tips postadas no seu canal num registro vivo e conferido, " +
        "com relatórios quando você pedir.",
      preco: { valor: 7.98, periodo: "por mês" },
      ver: "Ver produto",
      rotulo: "OddLogger, um bot do Telegram. Ver produto",
    },
  ],

  regua:
    "O que for dito nesta página é defendido com os mesmos números que você " +
    "já pode conferir sozinho. Se uma afirmação daqui não está no painel, não é " +
    "afirmação.",
};

/** A tabela por idioma, como a das outras seções: ver `GLOSSARIO.md`. */
const PRODUTOS_POR_IDIOMA = { en: PRODUTOS, pt: PRODUTOS_PT } satisfies Record<
  Idioma,
  Molde<typeof PRODUTOS>
>;

/** O acessador: entrega o dicionário do idioma pedido. */
export function textoDosProdutos(idioma: Idioma) {
  return PRODUTOS_POR_IDIOMA[idioma];
}
