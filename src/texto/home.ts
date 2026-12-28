/**
 * O texto de `src/app/[locale]/page.tsx`, a home.
 *
 * Quarenta e cinco entradas, tiradas do texto de
 * `src/app/[locale]/page.tsx`. Este número tem cerca: `contagens.test.ts`
 * reprova quando ele muda sem ser atualizado aqui.
 *
 * Saíram desta frase, na #509, duas contagens que cerca nenhuma media — e as
 * duas estavam erradas quando foram medidas: dizia "seis delas montadas" com
 * sete montadores, e "das 372 linhas" com o arquivo em 418. Número escrito à
 * mão, sem prova que o leia, envelhece calado; a #513 varre os que sobraram.
 *
 * É a última rota do site a entrar na camada de texto, e a primeira que não é
 * tela de dados: quase tudo aqui é prosa de captação, escrita para convencer,
 * e não rótulo de número.
 *
 * ## O que esta seção não cobre
 *
 * **Três componentes**, que trazem texto próprio e não recebem literal nenhum
 * da página: `Telegram` (o bloco de conversão inteiro, que é o maior pedaço de
 * texto desta tela), `CarrosselProfundidade` (o contador "01 / 05") e
 * `animacoes` (`TextoQueCai`, `Revelar`, `EntradaSequencial`, que só embrulham).
 *
 * ## Rótulo que também é valor, outra vez — e por que ele saiu daqui (#509)
 *
 * A prévia do Painel desenha uma barra de endereço falsa com o caminho do
 * Painel escrito dentro. O mesmo caminho é o `href` do botão "See the
 * results", mais acima na mesma página. Um é texto na tela, o outro é destino —
 * e
 * enquanto os dois eram literais, renomear a rota mexia nos dois, mas só o
 * `href` dava erro se ficasse para trás: ele quebra o link, a barra falsa
 * continua mentindo calada.
 *
 * A #128 pôs os dois a sair de `caminho("painel")`, e divergir ficou difícil.
 * **Difícil, não impossível**: eram duas chamadas, em dois arquivos.
 *
 * A #509 acabou com a segunda. O campo saiu deste dicionário e a página passa
 * a desenhar a barra com a **mesma expressão** do `href`, no mesmo arquivo —
 * `caminho("painel", idioma)`. Agora não há dois valores para divergir: há um.
 *
 * E o campo não pertencia a um dicionário de texto. Endereço não é frase: não
 * se traduz, não se revisa, não tem voz. A prova de preparo tinha de o declarar
 * como exceção, em `NAO_SAO_FRASE`, justamente por isso — e o campo ser
 * exceção em toda prova que o via era o sinal de que estava no lugar errado.
 *
 * O valor continua afirmado datilografado, onde sempre devia estar:
 * `caminhos.test.ts` prende `caminho("painel")` a `"/en/dashboard"`.
 *
 * ## O plural que **não** pode usar a `contagem`
 *
 * A faixa de números escreve "5 betting days" — mas o número e a palavra
 * moram em elementos diferentes: o número vai num `<span>` com fonte mono e
 * peso forte, e a palavra é nó de texto irmão. `contagem` de `forma.ts`
 * devolveria os dois juntos numa string só, e o número perderia a fonte e o
 * peso. É a mesma palavra, o mesmo plural, e a função certa é outra: aqui só o
 * substantivo é texto, e ele escolhe o plural sozinho.
 *
 * Vale para `numeros.dias` e para `numeros.apostas` — e a segunda só entrou na
 * #180, porque esta nota dizia "para mais nada nesta tela" e estava errada: a
 * faixa tem **dois** pares número-palavra medidos, com a mesma estrutura, e só
 * um deles escolhia o plural. Em português "1 apostas registradas" errava duas
 * palavras de uma vez, porque o particípio concordava junto do substantivo; em
 * inglês só o substantivo muda ("1 bet recorded"), e o ternário fica pelo motivo
 * de sempre — o número mora noutro elemento, e a `contagem` não serviria aqui
 * nem se ele estivesse na mesma string.
 *
 * ## O ramo que ninguém vê
 *
 * A prévia do Painel tem duas saídas: com números da planilha, e sem. O "sem"
 * escreve "—", "full history", "of settled bets" e "profit over settled stake",
 * e só aparece quando a leitura da planilha falha —
 * `carregarResumo` devolve `null` e a home deixa de afirmar número nenhum.
 *
 * No modo demonstração a planilha nunca falha, então a suíte de tela **não
 * alcança esse ramo**. As quatro entradas estão travadas no teste de unidade, e
 * é lá que elas vão ficar vermelhas.
 *
 * ## Três repetições que ficam
 *
 * "Win Rate" já está em `painel.ts` e em `apostas.ts`, e a odd média nos
 * dois últimos: a prévia desta tela é um retrato do Painel, então repete os
 * rótulos dele de propósito. Ficam separadas porque são telas diferentes com
 * ciclos diferentes — mudar o Painel não deve mexer na vitrine sem alguém
 * decidir isso.
 */

import type { Idioma } from "@/lib/caminhos";
import type { Molde } from "./molde";

const HOME = {
  /**
   * O título do hero, em duas partes.
   *
   * Era `TITULO_DA_HOME`, em `src/lib/constants.ts`, e veio para cá na #151.
   * Ficava fora do componente porque sai em **dois lugares** — o `<h1>` desta
   * tela e a imagem de preview de link (`src/app/opengraph-image.tsx`) —, e
   * esse continua sendo o motivo de ser entrada de dicionário e não literal no
   * JSX. Traduzir um lado e esquecer o outro faria o cartão do WhatsApp
   * discordar da página que ele abre.
   *
   * ## As duas partes não podem virar uma
   *
   * Têm papéis diferentes na tela: a segunda cai depois na animação, sai em
   * itálico e leva a cor de destaque.
   *
   * E têm papéis diferentes na imagem, que é o lado perigoso. O gerador pede
   * ao Google Fonts **só os caracteres que vai desenhar**, e faz uma chamada
   * por face: a romana recebe `"GeogeTips" + primeira`, a itálica recebe
   * `segunda`. Juntar as duas numa string daria à romana glifos que ela não
   * desenha e tiraria da itálica a conta própria dela.
   *
   * ## Quem traduzir mexe nas duas, e a letra nova entra na conta sozinha
   *
   * O recorte sai destas entradas, então uma letra nova num idioma novo já
   * chega à fonte sem ninguém ajustar nada — o "m" de "maths" existe hoje
   * só por causa desta entrada, e só na face itálica. O que **não** pode é a
   * imagem passar a ler uma das partes e não a outra: aí o glifo some do PNG,
   * sem erro e sem teste vermelho. `home.test.ts` trava as duas, e a #151
   * mediu o PNG byte a byte.
   */
  hero: {
    primeira: "Your bets deserve",
    segunda: "real maths.",
  },

  /** O selo acima do título, com os quatro assuntos separados por ponto médio. */
  selo: "Analysis · Data · Bets · Results",

  /** O parágrafo que explica o site numa frase. */
  chamada:
    "GeogeTips turns raw data into sharp decisions. Record, track and " +
    "analyse every bet with the clarity of someone who uses numbers — not hunches.",

  /** O segundo botão do hero. O primeiro é o do Telegram, e é do componente. */
  verResultados: "See the results",

  /** A linha miúda embaixo dos botões. */
  promessa: "Free to join on Telegram · results open in the public spreadsheet",

  /**
   * A faixa de cinco números, que só aparece quando há dado real.
   *
   * Em cada par, o número vai num elemento próprio e aqui fica só a palavra ao
   * lado dele — ver o topo do arquivo sobre `dias`.
   */
  numeros: {
    apostas: (d: { quantas: number; desde: string }) =>
      d.quantas === 1
        ? `bet recorded since ${d.desde}`
        : `bets recorded since ${d.desde}`,
    /** Sem período legível, a frase encurta em vez de inventar uma data. */
    apostasSemPeriodo: (quantas: number) =>
      quantas === 1 ? "bet recorded" : "bets recorded",
    dias: (dias: number) => (dias === 1 ? "betting day" : "betting days"),
    acerto: "win rate",
    roi: "ROI",
    /** O único "número" desta faixa que não é medido: é promessa, não medida. */
    bot: "24/7",
    botRotulo: "automated bot",
  },

  /**
   * A prévia do Painel: uma janela falsa com três cartões.
   *
   * Cada cartão tem duas saídas — com dado da planilha e sem. As quatro do
   * "sem" não aparecem na suíte de tela; ver o topo do arquivo.
   */
  previa: {
    lucro: {
      titulo: "Cumulative Profit",
      unidades: (unidades: string) => `${unidades}u accumulated`,
      semDado: "full history",
    },
    acerto: {
      titulo: "Win Rate",
      placar: (d: { greens: string; reds: string }) =>
        `${d.greens} green · ${d.reds} red`,
      semDado: "of settled bets",
    },
    roi: {
      titulo: "ROI",
      oddMedia: (odd: string) => `average odd ${odd}`,
      semDado: "profit over settled stake",
    },

    /** Sem planilha não há número: o traço, como no Painel e no Histórico. */
    semValor: "—",
  },

  funcionalidades: {
    selo: "Features",

    /**
     * O título em duas linhas, com `<br>` entre elas.
     *
     * Duas entradas, e não uma frase com marcação dentro: a quebra é decisão de
     * desenho, e cada idioma precisa poder decidi-la de novo — a frase pode ter
     * outro comprimento e querer quebrar noutro ponto, ou não quebrar. Quem
     * traduzir mexe nas duas e escolhe onde parte.
     */
    titulo: ["Everything you need,", "nothing you don't."],

    /**
     * Os cinco cartões. A ordem, o ícone e a cor ficam na página: são desenho.
     * Aqui mora só o que se lê.
     */
    registro: {
      titulo: "Automatic Recording",
      texto:
        "Every tip sent on the channel becomes a row in the spreadsheet automatically, " +
        "with match, market, odd and stake. No manual typing and none missed.",
    },
    planilha: {
      titulo: "Synced Spreadsheet",
      texto:
        "The Google Sheets spreadsheet stays live and is the source of everything you " +
        "see here — open for row-by-row checking.",
    },
    adms: {
      titulo: "Analysis by Tipster",
      texto:
        "Find out who really puts money in your pocket and who runs at a loss, " +
        "with win rate, volume and ROI for each one.",
    },
    banca: {
      titulo: "Bankroll Management",
      /**
       * Sem citar moeda: os valores do site são em unidade, e o cartão fala do
       * público que lê de qualquer país. Quem quiser dinheiro troca no quadro
       * do Painel e diz quanto vale 1u para ele.
       */
      texto:
        "Control in units, the way tips go out on the channel, with safety " +
        "locks and maximum limits. Prefer money? Say what 1u is worth and see " +
        "the whole history in your own bankroll.",
    },
    estatisticas: {
      titulo: "Complete Statistics",
      texto:
        "Profit by sport, bookmaker, average odds and real ROI — month by month, " +
        "including the negative months.",
    },
  },

  passos: {
    selo: "How It Works",
    titulo: "Three steps. No fuss.",

    /** Os três, na ordem em que a página os numera. O numeral é desenho. */
    entrada: {
      titulo: "The tip arrives",
      texto:
        "The tipster sends the bet on the Telegram channel, with the bookmaker, the " +
        "market and the odd.",
    },
    registro: {
      titulo: "It goes into the spreadsheet",
      texto:
        "Every tip is recorded right away — green, red or void. Nothing is left out.",
    },
    conferencia: {
      titulo: "You check",
      texto:
        "The numbers on this site come from that spreadsheet, which stays open to " +
        "check at any time.",
    },

    link: "More frequently asked questions",
  },

  /**
   * O contador do carrossel: "01 / 05".
   *
   * Uma entrada, e é a única coisa que `CarrosselProfundidade` escreve — o
   * resto dele é rolagem, desfoque e escala. O componente é só desta tela,
   * então entra aqui.
   *
   * Recebe os dois números **já com o zero à esquerda**: a casa decimal é
   * desenho, e quem a escolheu foi o componente. Daqui sai a barra e os
   * espaços ao redor dela, que é o que muda de um idioma para outro — há
   * quem escreva "01 de 05".
   */
  carrossel: {
    contador: (d: { atual: string; total: string }) => `${d.atual} / ${d.total}`,
  },
} as const;

/**
 * A página inicial em português.
 *
 * ## A voz, e onde ela se decide
 *
 * "Você, direto e seco", por decisão de 13/12/2026 — e é o registro que o inglês
 * já tinha: *"Your bets deserve real maths."* O português diz "Suas apostas
 * merecem matemática de verdade", não "o usuário pode acompanhar suas apostas".
 * Segunda pessoa, verbo no imperativo, sem explicar o que o botão faz.
 *
 * ## O que fica em inglês, e por quê
 *
 * - **"ROI"** e **"odd"** são o vocabulário de quem aposta no Brasil. "Retorno
 *   sobre investimento" e "cotação" são a tradução correta e a palavra errada:
 *   ninguém no canal fala assim.
 * - **"green"** e **"red"** idem, no placar da prévia. O docblock de
 *   `telegram.ts` carrega o mesmo argumento para as três.
 * - **"tip"** e **"stake"** pela mesma régua, dentro das frases desta tela.
 *
 * ## Quais destas a prova cobra, e quais não
 *
 * `IGUAIS_DE_PROPOSITO` só recebe frase que sai **solta** e sai **igual** nos
 * dois idiomas — é a lista de desculpas de uma prova que compara os dois
 * dicionários frase a frase. Das palavras acima, desta tela, só `ROI` cumpre as
 * duas condições: sai sozinho em `numeros.roi` e em `previa.roi.titulo`.
 *
 * `tip` e `stake` nunca saem soltos aqui. Vivem dentro de frases que o
 * português reescreve inteiras — *"Every tip sent on the channel…"* vira
 * *"Cada tip enviada no canal…"* —, e frase que difere não é igual de
 * propósito. A prova não os vê, e não há motivo nenhum a escrever por eles.
 * Dizer que "cada uma destas tem linha" na lista era prometer guarda onde não
 * há, e o que não há não é falha: é que não faz falta.
 *
 * Uma nota para quem traduzir a próxima tela, porque a régua não é a mesma em
 * todo o lado: `apostas.ts` escreve `Stake` solto, como rótulo de coluna, e
 * **traduz** para "Valor" (`:579` e `:600`). O que fica em inglês aqui é a
 * palavra dentro da prosa, não o rótulo de coluna de outra tela.
 */
export const HOME_PT: Molde<typeof HOME> = {
  hero: {
    primeira: "Suas apostas merecem",
    segunda: "matemática de verdade.",
  },

  selo: "Análise · Dados · Apostas · Resultados",

  chamada:
    "O GeogeTips transforma dado bruto em decisão afiada. Registre, acompanhe " +
    "e analise cada aposta com a clareza de quem usa número — não palpite.",

  verResultados: "Veja os resultados",

  promessa: "Entrada gratuita no Telegram · resultados abertos na planilha pública",

  numeros: {
    apostas: (d: { quantas: number; desde: string }) =>
      d.quantas === 1
        ? `aposta registrada desde ${d.desde}`
        : `apostas registradas desde ${d.desde}`,

    apostasSemPeriodo: (quantas: number) =>
      quantas === 1 ? "aposta registrada" : "apostas registradas",
    dias: (dias: number) => (dias === 1 ? "dia de aposta" : "dias de aposta"),
    acerto: "taxa de acerto",
    roi: "ROI",

    bot: "24/7",
    botRotulo: "robô automático",
  },

  previa: {
    lucro: {
      titulo: "Lucro acumulado",
      unidades: (unidades: string) => `${unidades}u acumuladas`,
      semDado: "histórico completo",
    },
    acerto: {
      titulo: "Taxa de acerto",
      // Só a ordem das peças, sem palavra nenhuma: aponta para o inglês em vez
      // de copiar o corpo (#489).
      placar: HOME.previa.acerto.placar,
      semDado: "das apostas finalizadas",
    },
    roi: {
      titulo: "ROI",
      oddMedia: (odd: string) => `odd média ${odd}`,
      semDado: "lucro sobre o valor apostado finalizado",
    },

    semValor: "—",
  },
  funcionalidades: {
    selo: "Recursos",

    titulo: ["Tudo o que você precisa,", "nada do que não precisa."],

    registro: {
      titulo: "Registro automático",
      texto:
        "Cada tip enviada no canal vira uma linha na planilha automaticamente, " +
        "com partida, mercado, odd e stake. Sem digitação manual e sem nenhuma " +
        "de fora.",
    },
    planilha: {
      titulo: "Planilha sincronizada",
      texto:
        "A planilha do Google Sheets fica ao vivo e é a fonte de tudo o que você " +
        "vê aqui — aberta para conferir linha por linha.",
    },
    adms: {
      titulo: "Análise por tipster",
      texto:
        "Descubra quem realmente põe dinheiro no seu bolso e quem corre no " +
        "prejuízo, com taxa de acerto, volume e ROI de cada um.",
    },
    banca: {
      titulo: "Gestão de banca",

      texto:
        "Controle em unidades, do jeito que as tips saem no canal, com travas de " +
        "segurança e limites máximos. Prefere dinheiro? Diga quanto vale 1u e " +
        "veja o histórico inteiro na sua própria banca.",
    },
    estatisticas: {
      titulo: "Estatísticas completas",
      texto:
        "Lucro por esporte, casa, odd média e ROI real — mês a mês, incluindo os " +
        "meses negativos.",
    },
  },
  passos: {
    selo: "Como funciona",
    titulo: "Três passos. Sem mistério.",

    entrada: {
      titulo: "A tip chega",
      texto:
        "O tipster envia a aposta no canal do Telegram, com a casa, o mercado e " +
        "a odd.",
    },
    registro: {
      titulo: "Entra na planilha",
      texto: "Cada tip é registrada na hora — green, red ou anulada. Nada fica de fora.",
    },
    conferencia: {
      titulo: "Você confere",
      texto:
        "Os números deste site vêm daquela planilha, que fica aberta para " +
        "conferir a qualquer hora.",
    },
    link: "Mais perguntas frequentes",
  },

  carrossel: {
    // Só a ordem das peças, sem palavra nenhuma: aponta para o inglês em vez de
    // copiar o corpo (#489).
    contador: HOME.carrossel.contador,
  },
};

/** A tabela por idioma, e o porquê desta forma: ver `GLOSSARIO.md`. */
const HOME_POR_IDIOMA = { en: HOME, pt: HOME_PT } satisfies Record<
  Idioma,
  Molde<typeof HOME>
>;

/** O acessador: entrega o dicionário do idioma pedido. */
export function textoDaHome(idioma: Idioma) {
  return HOME_POR_IDIOMA[idioma];
}
