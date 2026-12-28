import { type Idioma, IDIOMA_PADRAO, caminho } from "./caminhos";
import {
  BEGAMBLEAWARE_URL,
  JOGADORES_ANONIMOS_URL,
  PLANILHA_URL,
  TELEGRAM_URL,
  VALOR_UNIDADE,
} from "./constants";
import { formatarDecimal, formatarReais } from "./format";

/**
 * O catálogo da página de perguntas (#66).
 *
 * **Não há mais texto aqui.** Este arquivo guarda o que o FAQ *é*: quais
 * perguntas existem, em que ordem, qual âncora cada uma tem e para onde o link
 * de cada resposta aponta. As palavras — as dezessete perguntas e as vinte e
 * sete respostas — saíram para `src/texto/perguntas.ts` no PR 7b da #151, com
 * os nomes curtos e os rótulos de link que já haviam saído no 7a.
 *
 * ## Elas saem em dois lugares, e continuam saindo
 *
 * O motivo de o texto morar fora da página desde o #66 era este: pergunta e
 * resposta vão à tela **e** ao JSON-LD de `FAQPage` que o Google lê. Isso não
 * mudou — mudou quem as guarda. Agora as duas saídas leem o mesmo dicionário:
 * a tela indexa por `id`, e `dadosEstruturados` recebe o mapa inteiro.
 *
 * Escrito uma vez só, os dois não se desencontram. E a seta continua apontando
 * para um lado só: `src/texto` importa daqui, nunca o contrário.
 *
 * ## O que ficou, e por quê
 *
 * - **as âncoras** (`id`), que não são palavra: outras telas apontam para elas
 *   (`/en/faq#roi`), e traduzir uma quebraria o link em silêncio;
 * - **os `href`**, que são destino, não palavra;
 * - **as contas da unidade**, em `valoresDaUnidade`, porque são aritmética.
 *
 * As definições do método repetem o que `src/lib/stats.ts` calcula. Mudou a
 * conta lá, muda o texto no dicionário: o teste ao lado de `src/texto` confere
 * as frases que não podem ficar para trás.
 */

/**
 * As cinco ações que uma resposta pode oferecer: um link, com o rótulo lido do
 * dicionário pela chave.
 *
 * O `rotulo` saiu daqui na #151 — era texto de tela escrito na biblioteca. O
 * `href` fica: é destino, não palavra.
 *
 * **O par `ajuda` não se traduz sozinho.** O rótulo é "BeGambleAware" e o
 * destino é `begambleaware.org`, do Reino Unido (a #307 trocou o par brasileiro
 * que estava aqui, pela decisão da #130). Trocar o rótulo para
 * "Gamblers Anonymous" sem trocar o destino manda quem precisa de ajuda para
 * um site noutro idioma — e nada no código reclamaria. Os dois mudam juntos, e
 * `src/texto/perguntas.test.ts` confere o par.
 */
export type IdDaAcao = "planilha" | "feed" | "adms" | "telegram" | "ajuda";

export interface Acao {
  id: IdDaAcao;
  href: string;
}

/**
 * Os seis termos do método. A união é a chave do mapa de nomes e do mapa de
 * conteúdo, em `src/texto/perguntas.ts`, e o `satisfies` de lá cobra as seis
 * nos dois sentidos: termo sem texto não compila, e texto que sobrou também
 * não.
 *
 * Estreitar o `id`, em vez de deixar `string`, é o que faz os mapas poderem
 * ser indexados sem conversão.
 */
export type IdDoTermo =
  | "lucro"
  | "unidade"
  | "roi"
  | "taxa-de-acerto"
  | "maior-queda"
  | "void-e-pendente";

/** As onze perguntas gerais, pela mesma razão que a união acima existe. */
type IdDaPergunta =
  | "de-onde-vem"
  | "atualizacao"
  | "conferir"
  | "adm"
  | "travas"
  | "como-entrar"
  | "pago"
  | "banca"
  | "garantia"
  | "casa-de-apostas"
  | "ajuda";

/** Tudo que o FAQ pergunta, nas duas seções. É a chave dos mapas de texto. */
export type IdDoFaq = IdDoTermo | IdDaPergunta;

/**
 * Uma pergunta geral: a âncora e, se a resposta oferecer um link, a ação.
 *
 * A `pergunta` e a `resposta` saíram daqui no PR 7b: são palavras, e moram no
 * dicionário, indexadas por este `id`.
 */
export interface Pergunta {
  /** Âncora na página: outras telas apontam para cá (`/en/faq#roi`). */
  id: IdDaPergunta;
  acao?: Acao;
}

/**
 * O que a camada de texto entrega para cada pergunta do FAQ.
 *
 * Declarado aqui de forma **estrutural**, e não importado de `@/texto`: a seta
 * é sempre `texto` → `lib`. Um registro de dois campos não ganharia nada com a
 * importação — não há caso novo que o `tsc` possa cobrar, ao contrário de
 * `Intervalo` ou `TempoDecorrido`, que são uniões e compram exaustividade.
 */
export interface TextoDaPergunta {
  /** O `name` do JSON-LD, e o `<summary>` da sanfona nas perguntas gerais. */
  pergunta: string;
  /** Um parágrafo por item. Texto puro, sem marcação, por causa do JSON-LD. */
  resposta: readonly string[];
}

/**
 * Um exemplo de conversão de unidades para reais, com os dois lados juntos.
 *
 * **Os dois lados moram no mesmo lugar de propósito.** A frase da unidade
 * escreve "a bet of 2u is R$200.00": se o "2" fosse palavra, no
 * dicionário, e o "× 2" fosse conta, aqui, trocar o exemplo na tradução
 * deixaria a conta para trás — a frase diria "3u" e continuaria mostrando o
 * valor de duas, sem nada ficar vermelho. Antes do PR 7b os dois estavam na
 * mesma linha de código e não podiam divergir; mover a frase sem mover o par
 * criaria essa divergência.
 */
interface ExemploDeUnidade {
  /** Quantas unidades, como a frase escreve: "2", "9.35". */
  unidades: string;
  /** O mesmo tanto em reais, formatado: "R$200.00". */
  reais: string;
}

/**
 * Os números que a resposta da unidade e a das travas escrevem.
 *
 * São aritmética sobre `VALOR_UNIDADE`, e por isso ficam na biblioteca. O
 * dicionário recebe esta estrutura e monta a frase, do mesmo jeito que
 * `intervaloEmPalavras` recebe um `Intervalo`.
 */
export interface ValoresDaUnidade {
  /** Quanto vale 1u, formatado: a base que as duas respostas citam. */
  uma: string;
  /** O mesmo número sem centavos, para a frase "multiplied by 100". */
  fator: string;
  /** Uma aposta de exemplo, em unidades inteiras. */
  aposta: ExemploDeUnidade;
  /** Um lucro de exemplo, fracionário, para mostrar que a conta não arredonda. */
  lucro: ExemploDeUnidade;
}

/**
 * Inteiro sem casas, fracionário com duas: é o que as frases já escreviam
 * ("2u" e "9,35u"), e a regra fica aqui para o dicionário não ter de saber
 * dela.
 */
function exemplo(unidades: number, idioma: Idioma): ExemploDeUnidade {
  return {
    unidades: formatarDecimal(unidades, idioma, Number.isInteger(unidades) ? 0 : 2),
    reais: formatarReais(unidades * VALOR_UNIDADE, idioma),
  };
}

export function valoresDaUnidade(idioma: Idioma): ValoresDaUnidade {
  return {
    uma: formatarReais(VALOR_UNIDADE, idioma),
    fator: VALOR_UNIDADE.toFixed(0),
    aposta: exemplo(2, idioma),
    lucro: exemplo(9.35, idioma),
  };
}

const PLANILHA: Acao = { id: "planilha", href: PLANILHA_URL };

/**
 * Para onde o link de ajuda aponta, por idioma (#493).
 *
 * A interseção é o que separa as duas linhas: `en` é cobrada pela lista de
 * `IDIOMAS`, e `pt` é a que **espera** — a mesma convenção de dicionário em
 * preparo que `src/texto` usa. Com `IDIOMAS` a crescer, o tipo continua válido
 * sem ninguém vir mexer aqui.
 *
 * Os dois não são traduções um do outro: são serviços diferentes, cada um a
 * atender quem lê naquele idioma. O docblock de `Acao`, acima, manda rótulo e
 * destino mudarem juntos, e é isto que dá ao rótulo para onde mudar.
 */
const AJUDA: Record<Idioma, string> & { pt: string } = {
  en: BEGAMBLEAWARE_URL,
  pt: JOGADORES_ANONIMOS_URL,
};

/**
 * Os seis termos do método, na ordem dos cartões.
 *
 * Só as âncoras: nenhum dos seis oferece link, e o nome curto e a resposta
 * estão no dicionário.
 */
export const METODO: IdDoTermo[] = [
  "lucro",
  "unidade",
  "roi",
  "taxa-de-acerto",
  "maior-queda",
  "void-e-pendente",
];

/**
 * As onze perguntas gerais, na ordem da sanfona, **com os destinos do idioma
 * pedido** (#493).
 *
 * Era um array de módulo, avaliado uma vez na carga, e três dos cinco destinos
 * saíam congelados no idioma padrão: `caminho(chave, idioma = IDIOMA_PADRAO)`
 * tem o idioma como argumento opcional, e `caminho("apostas")` dá `/en/bets`
 * para sempre — inclusive dentro de um `/pt/faq`. O link funcionava; só levava
 * ao idioma errado, que é defeito que não se vê numa revisão de tela.
 *
 * Não aparecia porque `IDIOMAS` tinha um idioma só, e a prova de então prendia
 * `"/en/bets"` à mão: ela **confirmava** o congelamento em vez de o acusar.
 *
 * `planilha` e `telegram` não têm idioma — são a mesma planilha e o mesmo canal
 * para toda a gente —, e por isso continuam constantes.
 */
export function perguntasDe(idioma: Idioma = IDIOMA_PADRAO): Pergunta[] {
  return [
    { id: "de-onde-vem", acao: PLANILHA },
    { id: "atualizacao" },
    { id: "conferir", acao: { id: "feed", href: caminho("apostas", idioma) } },
    { id: "adm", acao: { id: "adms", href: caminho("adms", idioma) } },
    { id: "travas" },
    { id: "como-entrar", acao: { id: "telegram", href: TELEGRAM_URL } },
    { id: "pago" },
    { id: "banca" },
    { id: "garantia" },
    { id: "casa-de-apostas" },
    { id: "ajuda", acao: { id: "ajuda", href: AJUDA[idioma] } },
  ];
}

/**
 * A ordem em que o FAQ sai, nas duas saídas: o método primeiro, o grupo depois.
 *
 * A tela percorre as duas listas separadamente, porque desenha cada seção de um
 * jeito. O JSON-LD percorre esta, porque para o buscador é uma lista só.
 */
export const ORDEM_DO_FAQ: IdDoFaq[] = [
  ...METODO,
  // Âncora não tem idioma: `/en/faq#roi` e `/pt/faq#roi` apontam para a mesma
  // pergunta. Qualquer idioma serve para colher os `id`, e o padrão é o que
  // deixa a lista continuar a ser constante de módulo.
  ...perguntasDe(IDIOMA_PADRAO).map((p) => p.id),
];

/**
 * Os dados estruturados da página, no formato `FAQPage` do schema.org.
 *
 * Método e perguntas entram juntos: para o buscador, "como o ROI é calculado?"
 * é uma pergunta como as outras.
 *
 * Recebe o texto em vez de o buscar. É o que mantém a seta no sentido único: o
 * conteúdo vem de `src/texto/perguntas.ts`, e quem chama — a página, que já
 * importa o dicionário — passa o mapa. A ordem é a daqui, não a das chaves do
 * objeto.
 */
export function dadosEstruturados(conteudo: Record<IdDoFaq, TextoDaPergunta>): object {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: ORDEM_DO_FAQ.map((id) => ({
      "@type": "Question",
      name: conteudo[id].pergunta,
      acceptedAnswer: {
        "@type": "Answer",
        text: conteudo[id].resposta.join("\n\n"),
      },
    })),
  };
}

/**
 * JSON pronto para ir dentro de `<script type="application/ld+json">`.
 *
 * `<` escapado: um "</script>" dentro de uma resposta fecharia a tag no meio e
 * o resto viraria HTML da página.
 */
export function jsonParaScript(dados: object): string {
  return JSON.stringify(dados).replace(/</g, "\\u003c");
}
