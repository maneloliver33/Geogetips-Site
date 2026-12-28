/**
 * O texto do 404.
 *
 * A tela inteira vem para cá de uma vez, e não só os nomes dos atalhos: é uma
 * tela curta, e deixar metade extraída obrigaria a abrir o arquivo duas vezes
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

/**
 * A página 404 em português.
 *
 * Os seis atalhos dizem **o que se encontra lá**, não o nome da rota — é a
 * decisão que o docblock acima explica, e vale igual nos dois idiomas: quem
 * caiu aqui errou o endereço, e precisa de saber para onde ir, não de ler um
 * menu outra vez.
 */
export const NAO_ENCONTRADA_PT: Molde<typeof NAO_ENCONTRADA> = {
  titulo: "Página não encontrada",
  selo: "Erro 404",
  cabecalho: "Esta página não existe.",
  texto:
    "O endereço pode ter mudado, ou o link que trouxe você até aqui está errado. Os números continuam todos onde estavam — é só escolher por onde começar.",
  atalhos: {
    aria: "Atalhos do site",

    painel: "Lucro, ROI e banca ao longo do tempo",
    apostas: "O feed, dia a dia",
    historico: "Cada mês lado a lado",
    adms: "O resultado de cada tipster",
    estatisticas: "Por esporte e por casa",
    perguntas: "Como cada número é calculado",
  },
  voltar: "Voltar ao início",
};

/** A tabela por idioma, e o porquê desta forma: ver `GLOSSARIO.md`. */
const NAO_ENCONTRADA_POR_IDIOMA = {
  en: NAO_ENCONTRADA,
  pt: NAO_ENCONTRADA_PT,
} satisfies Record<Idioma, Molde<typeof NAO_ENCONTRADA>>;

/** O acessador: entrega o dicionário do idioma pedido. */
export function textoDaPaginaNaoEncontrada(idioma: Idioma) {
  return NAO_ENCONTRADA_POR_IDIOMA[idioma];
}
