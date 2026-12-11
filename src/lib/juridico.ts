import { CONTATO_EMAIL, BEGAMBLEAWARE_URL, PLANILHA_URL } from "./constants";

/**
 * O lado identificador das duas páginas jurídicas: endereços e nomes de chave.
 *
 * ## Por que existe, separado de `src/texto/juridico.ts`
 *
 * É a mesma fronteira de `perguntas`: `src/lib/perguntas.ts` guarda a estrutura
 * e os endereços, `src/texto/perguntas.ts` guarda a frase. Aqui vale pelo mesmo
 * motivo, e com um agravante — **o nome de uma chave de `localStorage` não é
 * prosa**. `geogetips:kelly` é literal que o navegador compara byte a byte;
 * traduzi-lo, abreviá-lo ou arrumar-lhe a grafia apagaria a preferência de quem
 * já visitou o site.
 *
 * A página de privacidade publica esses nomes para a pessoa poder apagá-los no
 * próprio navegador. Então eles saem na tela **sendo identificadores**, que é o
 * caso raro em que a camada de dados é o que se lê.
 */

/**
 * Para onde cada trecho marcado das duas páginas aponta.
 *
 * O dicionário marca o trecho e diz o `destino`; a tela resolve o endereço
 * aqui. É a regra que o rodapé já segue — *"o trecho marcado é o que vira
 * link, e a tela resolve o endereço"* —, e ela existe porque noutro idioma a
 * ordem das palavras muda e o endereço não.
 *
 * `samaritans` não está aqui de propósito: é telefone, e telefone não é link
 * nesta frase. Quem precisa dele está lendo, não clicando — e `tel:` num
 * número que só disca do Reino Unido daria um link morto para o resto do
 * mundo.
 */
export const DESTINOS = {
  /** O canal de dano por jogo do Reino Unido, desde a #307. */
  begambleaware: BEGAMBLEAWARE_URL,

  /** A autoridade de dados do Reino Unido, para onde vai quem reclama de nós. */
  ico: "https://ico.org.uk",

  /** Quem hospeda o site, e portanto processa o registro técnico de cada pedido. */
  vercel: "https://vercel.com/legal/privacy-policy",

  /** A planilha pública, que é a origem de todo número do site. */
  planilha: PLANILHA_URL,

  /** O único canal de contato do site. */
  contato: `mailto:${CONTATO_EMAIL}`,
} as const;

export type Destino = keyof typeof DESTINOS;

/**
 * As cinco chaves que o site guarda no navegador de quem visita.
 *
 * Datilografadas, e **não** importadas de onde cada uma é declarada. É de
 * propósito, pelo mesmo motivo que `e2e/rotas.ts` datilografa os caminhos: se
 * esta lista lesse as constantes do código, ela concordaria com qualquer
 * conjunto de chaves que o código tivesse — e uma chave nova entraria no site
 * sem entrar na política, calada.
 *
 * `src/lib/juridico.test.ts` compara esta lista com o que o código realmente
 * usa, lendo os arquivos-fonte. É ele que fica vermelho quando as duas
 * divergem, e é por isso que a divergência pode existir aqui.
 *
 * A ordem é a da tela: primeiro o tema, que toda rota usa, e por último a
 * banca, que só a calculadora guarda e é a única que tem número de quem digita.
 */
export const CHAVES_GUARDADAS = [
  "geogetips-tema",
  "geogetips:unidade",
  "geogetips:modo-valor",
  "geogetips:moeda",
  "geogetips:kelly",
] as const;

export type ChaveGuardada = (typeof CHAVES_GUARDADAS)[number];
