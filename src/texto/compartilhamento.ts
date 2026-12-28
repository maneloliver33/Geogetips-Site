/**
 * O texto da imagem que aparece quando alguém manda o link do site.
 *
 * Cinco entradas, tiradas do texto de `src/app/opengraph-image.tsx`.
 *
 * É a primeira coisa que alguém vê de um link mandado no grupo, e a única
 * "tela" do site que não é HTML: o Satori desenha tudo em PNG. Isso muda duas
 * coisas nesta seção.
 *
 * ## Os rótulos vêm em caixa alta de verdade
 *
 * "BETS", "WIN RATE" e "RESULT" estão em maiúsculas **na string**,
 * e não por CSS como os rótulos equivalentes do Painel. No desenho da imagem
 * não há `text-transform` em que confiar, então a caixa é do texto.
 *
 * Quem traduzir precisa manter isso: minúscula aqui sai minúscula na imagem.
 *
 * ## O recorte da fonte depende do que está escrito
 *
 * A imagem pede ao Google Fonts só os caracteres que vai desenhar, para baixar
 * alguns KB em vez da família inteira. O componente monta esse recorte a
 * partir destas entradas — então acrescentar uma letra que nenhuma outra tem,
 * num idioma novo, continua funcionando sozinho, desde que a entrada nova
 * entre na mesma conta.
 *
 * ## O que não entra
 *
 * **O título.** "Your bets deserve / real maths." está em
 * `home.ts`, no `hero`, porque sai aqui **e** no `<h1>` da home — e a home é
 * a dona dele; esta imagem o cita. Saiu de `src/lib/constants.ts` na #151.
 *
 * As duas metades entram no recorte da fonte em chamadas **separadas**: a
 * romana recebe `"GeogeTips" + hero.primeira`, a itálica recebe
 * `hero.segunda`. O docblock de `hero` guarda o porquê.
 *
 * **A marca.** "Geoge" e "Tips" saem em dois pedaços para receberem cores
 * diferentes, e são nome próprio: mesma razão pela qual os 99 nomes de casa
 * ficaram fora de `selos.ts`.
 */

import type { Idioma } from "@/lib/caminhos";
import type { Molde } from "./molde";

const COMPARTILHAMENTO = {
  /**
   * O texto alternativo da imagem, que o Next publica em `og:image:alt`.
   *
   * É o que um leitor de tela anuncia no lugar do cartão, e o que aparece
   * quando a imagem não carrega.
   */
  alt: "GeogeTips — sports betting analysis and results",

  /** A linha de baixo, que resume o site numa frase. */
  rodape: "Recording, analysis and bankroll control — on data, not hunches.",

  /** Os rótulos das três métricas. Em caixa alta de verdade — ver o topo. */
  metricas: {
    apostas: "BETS",
    acerto: "WIN RATE",
    resultado: "RESULT",
  },
} as const;

/**
 * O cartão de prévia em português.
 *
 * As três métricas vão em caixa alta como no inglês, porque é a forma do
 * cartão, não ortografia: são rótulos curtos debaixo de números grandes.
 * "ACERTO" em vez de "TAXA DE ACERTO" pela mesma razão — largura.
 */
export const COMPARTILHAMENTO_PT: Molde<typeof COMPARTILHAMENTO> = {
  alt: "GeogeTips — análise e resultados de apostas esportivas",

  rodape: "Registro, análise e controle de banca — com dado, não com palpite.",

  metricas: {
    apostas: "APOSTAS",
    acerto: "TAXA DE ACERTO",
    resultado: "RESULTADO",
  },
};

/** A tabela por idioma, e o porquê desta forma: ver `GLOSSARIO.md`. */
const COMPARTILHAMENTO_POR_IDIOMA = {
  en: COMPARTILHAMENTO,
  pt: COMPARTILHAMENTO_PT,
} satisfies Record<Idioma, Molde<typeof COMPARTILHAMENTO>>;

/** O acessador: entrega o dicionário do idioma pedido. */
export function textoDoCompartilhamento(idioma: Idioma) {
  return COMPARTILHAMENTO_POR_IDIOMA[idioma];
}
