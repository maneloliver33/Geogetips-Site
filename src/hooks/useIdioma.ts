"use client";

import { useParams } from "next/navigation";
import { type Idioma, IDIOMA_PADRAO, idiomaPublicado } from "@/lib/caminhos";

/**
 * O idioma da página, para componente de cliente (#444).
 *
 * Componente de servidor recebe `params.locale` e pronto. Cliente não recebe
 * parâmetro nenhum, e sem isto cada um dos dezoito que lê dicionário teria de
 * repetir a mesma dança: chamar `useParams`, lidar com o tipo que ela devolve e
 * decidir o que fazer com valor fora da lista.
 *
 * ## Por que `useParams` e não contexto
 *
 * Um provedor seria mais um componente na árvore para carregar um dado que o
 * Next já carrega. `useParams` enxerga os parâmetros da **rota casada**, e não
 * os do layout que desenhou o componente — então ela serve também para
 * `Navigation`, que é desenhado em dois sítios: `[locale]/layout.tsx`, dentro
 * do segmento, e `not-found.tsx`, fora dele. Nos dois, o gancho vê o `locale`
 * da rota em que a pessoa está, sem o componente receber propriedade nenhuma.
 *
 * Até a #511 o `Navigation` vinha só do layout da raiz, acima de `[locale]`, e
 * era esse o exemplo escrito aqui. A moldura desceu para dentro do segmento, e
 * o argumento não mudou: `useParams` lê a rota casada, não o layout que
 * desenhou.
 *
 * ## Por que a reserva existe, e por que ela não é desculpa
 *
 * `useParams` devolve `string | string[] | undefined`: ela não sabe que esta
 * aplicação tem um segmento chamado `locale` nem que ele é um idioma
 * publicado. `idiomaPublicado` é quem estreita, e é a mesma função que o
 * middleware usa — uma lista de idiomas, um lugar.
 *
 * Quando a reserva entra, é porque o componente foi desenhado fora de uma rota
 * de idioma: hoje, só `/_not-found`. Não é caminho de erro silencioso — é o
 * mesmo `IDIOMA_PADRAO` que a casca da raiz já usa, pelo mesmo motivo, e a casca
 * está presa pela lista `PENDENTES` de `src/lib/caminhos.test.ts`, que fica
 * vermelha no dia do segundo idioma.
 *
 * Este arquivo não estava em lista nenhuma até a #646, e não por decisão: a
 * varredura daquela prova casava a escrita literal do padrão, e uma reserva de
 * ternário não é escrita literal. Ela passava calada por cima deste `return`.
 * Agora casa o símbolo, e a razão de a reserva ficar está escrita em
 * `PADRAO_DE_PROPOSITO` — que é a lista que reprova se ela deixar de existir.
 */
export function useIdioma(): Idioma {
  const bruto = useParams().locale;
  const valor = Array.isArray(bruto) ? bruto[0] : bruto;
  return valor !== undefined && idiomaPublicado(valor) ? valor : IDIOMA_PADRAO;
}
