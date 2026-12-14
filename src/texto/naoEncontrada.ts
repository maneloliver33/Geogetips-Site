/**
 * O texto do 404.
 *
 * A tela inteira vem para cá de uma vez, e não só os nomes dos atalhos: são
 * 74 linhas, e deixar metade extraída obrigaria a abrir o arquivo duas vezes
 * na mesma issue.
 *
 * O comentário de topo de `src/app/not-found.tsx` explica por que esta página
 * existe — sem ela o Next responde "This page could not be found", em inglês.
 * Este é **o único arquivo do site cujo motivo de existir mudou de sentido na
 * virada**: a tela padrão não é mais um problema de idioma, e o que sobrou do
 * motivo é a voz do site e os seis atalhos, que o Next não tem. O teste que
 * guarda isso, em `e2e/celular-e-visual.spec.ts`, já carrega o aviso.
 *
 * Os **nomes** dos atalhos não estão aqui: são nomes de rota, e moram em
 * `moldura.ts` junto com os do menu e os do rodapé. Aqui está só o que é
 * próprio desta tela — inclusive a frase de cada atalho, que descreve o
 * destino e só existe nela.
 */

import type { Idioma } from "@/lib/caminhos";
import type { Molde } from "./molde";

const NAO_ENCONTRADA = {
  /** O `metadata.title`. O e2e cobra por `toHaveTitle`. */
  titulo: "Page not found",
  selo: "Error 404",
  cabecalho: "This page does not exist.",
  texto:
    "The address may have changed, or the link that brought you here is wrong. The numbers are all still where they were — just pick where to start.",

  atalhos: {
    aria: "Site shortcuts",
    /** Uma frase por destino, dizendo o que se acha lá. */
    painel: "Profit, ROI and bankroll over time",
    apostas: "The feed, day by day",
    historico: "Every month side by side",
    adms: "Each tipster's result",
    estatisticas: "By sport and by bookmaker",
    perguntas: "How each number is calculated",
  },

  voltar: "Back to home",
} as const;

/** A tabela por idioma, e o porquê desta forma: ver `GLOSSARIO.md`. */
const NAO_ENCONTRADA_POR_IDIOMA = { en: NAO_ENCONTRADA } satisfies Record<
  Idioma,
  Molde<typeof NAO_ENCONTRADA>
>;

/** O acessador: entrega o dicionário do idioma pedido. */
export function textoDaPaginaNaoEncontrada(idioma: Idioma) {
  return NAO_ENCONTRADA_POR_IDIOMA[idioma];
}
