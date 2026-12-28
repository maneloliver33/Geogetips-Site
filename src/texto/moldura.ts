import type { Idioma } from "@/lib/caminhos";
import type { Molde } from "./molde";
import { AVISO, AVISO_PT } from "./conformidade";
import type { Trecho } from "./forma";

/**
 * O texto da moldura: o menu, o rodapé e o atalho de pular para o conteúdo.
 *
 * É o que aparece em **toda** tela, e por isso vive longe de todas elas.
 *
 * ## Por que os nomes curtos não estão em `rotas.ts`
 *
 * Parecem o mesmo assunto, e não são. `rotas.ts` guarda como **a página se
 * chama** — o título que vai no metadado e no `<h1>`. Aqui estão os nomes que
 * **a moldura usa** para listar destinos, que é outra coisa: nem toda rota tem
 * um (a calculadora fica fora do menu de propósito).
 *
 * Juntar os dois num registro só forçaria campos opcionais em todas as
 * entradas para acomodar duas exceções. A moldura tem a sua lista.
 */

const MOLDURA = {
  /** O nome curto de cada destino — o que cabe num menu. */
  rotas: {
    home: "Home",
    painel: "Dashboard",
    apostas: "Bets",
    historico: "History",
    adms: "Tipsters",
    estatisticas: "Stats",
    /**
     * Era a única rota com **dois** nomes curtos: "FAQ" no menu e o título
     * inteiro no rodapé e nos atalhos do 404. Decisão de 24/11/2026: fica
     * um só, e é "FAQ".
     *
     * O **título** da página continua inteiro — o `<h1>` e o metadado dizem
     * "Frequently Asked Questions", em `rotas.ts`. O que ficou com um nome só
     * é o atalho: o que a moldura escreve quando lista destinos.
     */
    perguntas: "FAQ",

    /**
     * Os dois documentos, que só o rodapé lista (#312).
     *
     * Curtos de propósito, e não o título inteiro: no rodapé eles entram na
     * mesma fila que "Dashboard" e "FAQ", e "Privacy Policy" ali faria a fila
     * quebrar uma linha só por causa deles num telefone. O título inteiro
     * continua em `rotas.ts`, que é o que o `<h1>` e o metadado dizem.
     */
    termos: "Terms",
    privacidade: "Privacy",

    /**
     * A tela da #13, atrás de bandeira (`src/lib/bandeiras.ts`).
     *
     * "Products" e não "Products & Services", pelo mesmo argumento que encurtou
     * os dois documentos logo acima: o nome inteiro seria o item mais longo do
     * menu, com folga, e quebraria a fila num telefone sozinho. O título
     * inteiro continua em `rotas.ts`, que é o que o `<h1>` e o metadado dizem.
     *
     * O nome mora aqui mesmo com a bandeira desligada: quem decide se o item
     * é desenhado são `Navigation.tsx` e `Footer.tsx`, e pôr a bandeira dentro
     * do dicionário faria a camada de texto saber de ambiente — que é a
     * fronteira que a #127 fixou.
     */
    produtos: "Products",
  },

  /** O que o leitor de tela ouve da navegação, e o e2e cobra pelo papel. */
  navegacao: {
    principal: "Main navigation",
    menu: "Menu",
    abrir: "Open menu",
    fechar: "Close menu",
  },

  /** O primeiro link da página, que só aparece com o foco. */
  pularParaConteudo: "Skip to content",

  /**
   * O botão de tema, que fica no cabeçalho de toda tela.
   *
   * O rótulo **não** muda com o tema: é botão de duas posições, e quem diz em
   * qual ele está é o `aria-pressed`. Um rótulo que alternasse entre "Dark
   * theme" e "Light theme" faria o leitor de tela anunciar a posição duas
   * vezes, e com palavras que se contradizem — "Light theme, pressed".
   */
  tema: {
    rotulo: "Dark theme",
    titulo: "Switch between light and dark theme",
  },

  /**
   * O seletor de idioma, no cabeçalho e no rodapé (#446).
   *
   * **O que não está aqui:** o nome de cada idioma. Ele fica em `TEXTO_EM` de
   * `src/lib/caminhos.ts`, porque cada idioma se escreve no próprio idioma e
   * portanto não varia com o idioma da tela. O porquê longo está lá.
   *
   * **O `rotulo` diz a ação, e o `atual` diz o estado.** São dois textos porque
   * o botão tem as duas coisas: o `aria-label` anuncia o que ele faz ("Change
   * language"), e a opção marcada é anunciada pelo `aria-current`, que o leitor
   * de tela lê junto do nome do idioma. Um rótulo que dissesse "English" faria
   * o leitor anunciar o idioma duas vezes — mesmo erro que o docblock do tema
   * acima documenta para `aria-pressed`.
   *
   * **O `rodape` é título de fila, não de botão.** A fila por extenso do rodapé
   * é um grupo de links, e grupo sem nome acessível obriga quem navega por
   * marcos a adivinhar o que a fila é.
   */
  idioma: {
    rotulo: "Change language",
    titulo: "Read this page in another language",
    rodape: "Language",
  },

  /**
   * O rótulo do componente `LinkPlanilha`.
   *
   * Mora aqui, e não na seção de cada tela, porque é **a mesma frase** em
   * todo lugar onde o componente entra — inclusive na tela de erro, que é onde
   * ela mais importa: é a frase que diz que os números sobrevivem ao defeito
   * do site. Onde o componente está é pergunta para o `grep`; este parágrafo
   * já trouxe a lista, e foi a lista que o fez mentir.
   *
   * Rota que **não** o leva não é esquecimento — e o critério não é "mostra
   * número", porque a home mostra e não leva. Leva quem não tem enquadramento
   * próprio para a planilha. A home tem o cartão "Synced Spreadsheet" e a
   * seção do Telegram; termos e privacidade apontam para ela em prosa, com
   * rótulo escrito para o parágrafo onde estão; a calculadora não mostra
   * número vindo dela.
   *
   * E é aí que está a armadilha de quem for uniformizar. O mesmo endereço tem
   * rótulo clicável em **cinco módulos**: este, `Footer`, `Telegram`,
   * `lib/perguntas` e `texto/juridico` — do mais curto ("Public spreadsheet")
   * ao mais comprido ("check it line by line"), e a tela de perguntas leva
   * dois de uma vez. Quem uniformizar decide pelos cinco, não por este:
   * `grep -rn 'PLANILHA_URL\|destino: "planilha"' src/` acha todos.
   */
  planilha: "Check it line by line in the spreadsheet",

  /**
   * O rodapé, que é quase todo aviso legal.
   *
   * Sete entradas. É o texto mais regulado do site: site público de apostas
   * precisa dizer a idade mínima, o risco e para onde ligar — e por isso é
   * também o que menos liberdade dá a quem traduzir. A frase sobre o que o
   * GeogeTips **não** é ("we are not a bookmaker, we do not broker bets") é a
   * que separa este site dos que a lei regula de outro jeito.
   *
   * A jurisdição é o **Reino Unido**, decidida na #130 em 07/12/2026 e
   * executada pela #307. A idade mínima continua 18 — é a mesma dos dois lados
   * — e os dois canais de apoio são britânicos. Por que o par trocou, e por que
   * ele se troca em vez de se traduzir, está no docblock de `ajuda`, abaixo;
   * repetir aqui é o que faria os dois divergirem de novo.
   *
   * As frases que o FAQ e a calculadora **também** dizem saem de
   * `conformidade.ts` desde a #297, porque estavam redigitadas nos três e
   * tinham divergido. Aqui ficou o que só o rodapé diz: a idade, que se encosta
   * no selo `18+` para ter sujeito, e o desempenho passado.
   *
   * Os nomes dos destinos não estão aqui: são os de `rotas`, logo acima, que o
   * menu também usa.
   *
   * O arroba do Telegram e o do X continuam no componente, com os endereços:
   * são identificadores de conta, não frases — a mesma razão que deixou o
   * arroba do rodapé do bloco do Telegram dentro da frase dele.
   */
  rodape: {
    /** O nome da lista de destinos do rodapé, para distingui-la do menu. */
    aria: "Footer",

    /** O terceiro link do alto: nem o do Telegram nem o do X. */
    planilha: "Public spreadsheet",

    /** O disco vermelho, que é texto e não desenho. */
    selo18: "18+",

    /**
     * O aviso de idade e risco, com a proibição destacada.
     *
     * Um destaque só, e por isso sem papel.
     */
    responsavel: (): Trecho[] => [
      { forte: "Prohibited for anyone under 18." },
      ` ${AVISO.risco} ${AVISO.naoPersiga}`,
    ],

    /** O que o site **não** é. A frase que define o enquadramento legal. */
    naoSomos:
      "GeogeTips is a tool for recording and analysing results. " +
      `${AVISO.naoSomos} ` +
      // Fica aqui, e não em `conformidade.ts`: o rodapé é a única tela que
      // diz esta frase, e o arquivo de lá é o fim da cópia, não um depósito
      // de conformidade (#297).
      "Past performance does not indicate future results.",

    /**
     * Para onde ligar, com o nome da entidade no meio da frase.
     *
     * Vem inteira, e não partida em "antes do link" e "depois do link": o
     * trecho marcado é o que vira link, e a tela resolve o endereço. Partir
     * aqui travaria a ordem — noutro idioma o telefone pode vir antes do nome
     * —, que é o motivo de `Trecho` existir.
     *
     * O par é nome de entidade mais número de telefone, não frase — e por isso
     * não se traduz: ele se **troca**, quando a jurisdição muda. Trocou na #307,
     * com a decisão da #130 pelo Reino Unido: saíram "Jogadores Anônimos" e
     * "CVV 188", que atendem no Brasil e não de fora (o 188 é a linha brasileira
     * de prevenção ao suicídio, e não disca do exterior).
     *
     * O par novo mantém a forma: um canal de jogo com link, uma linha de crise
     * sem link. GamCare ficou fora de propósito — nomeá-lo aqui alongaria a
     * frase do rodapé, que aparece em toda rota.
     */
    ajuda: (): Trecho[] => [
      "If gambling has stopped being fun, seek help: ",
      { forte: "BeGambleAware" },
      " · Samaritans 116 123.",
    ],

    /** A última linha da página. */
    assinatura: "GeogeTips — maths that wins. Built on data, not hunches.",
  },
} as const;

/**
 * A moldura em português, **em preparo**: traduzida e conferida, não ligada.
 *
 * ## As decisões que não são tradução, e por que estão escritas
 *
 * **"Tipsters", "FAQ", "Menu" e "18+" ficam como estão.** Os três primeiros são
 * o que se diz em português do Brasil — "tipster" é a palavra da comunidade de
 * apostas, não um anglicismo por preguiça —, e "18+" é um número com um sinal.
 * As quatro estão em `IGUAIS_DE_PROPOSITO`, em `preparo.test.ts`, com o motivo,
 * porque a prova de lá reprova frase idêntica à inglesa por omissão.
 *
 * **"Estatísticas" por extenso, e não "Dados".** O docblock dos nomes curtos
 * acima encurta o que quebraria a fila do telefone **sozinho** — era o caso de
 * "Products & Services" e "Privacy Policy". "Estatísticas" tem três letras a
 * mais que "Histórico", que já está na fila; encurtar aqui trocaria a palavra
 * certa por uma aproximada sem nada em troca.
 *
 * **Os dois canais de apoio continuam britânicos, sem tradução.** BeGambleAware
 * e Samaritans são nome de entidade e número de telefone, e o docblock de
 * `ajuda` já diz que o par não se traduz: ele se **troca**, quando a jurisdição
 * muda. Traduzi-los inventaria um serviço que não existe.
 *
 * ## O aviso vem de `AVISO_PT`, e isso é a razão de esta tradução esperar
 *
 * `responsavel` e `naoSomos` embutem frases de `conformidade.ts`. Enquanto o
 * irmão português de lá não existisse, esta moldura sairia com a frase do meio
 * em inglês — por isso os dois arquivos andam no mesmo PR (#467).
 */
export const MOLDURA_PT: Molde<typeof MOLDURA> = {
  rotas: {
    home: "Início",
    painel: "Painel",
    apostas: "Apostas",
    historico: "Histórico",
    adms: "Tipsters",
    estatisticas: "Estatísticas",
    perguntas: "FAQ",
    termos: "Termos",
    privacidade: "Privacidade",
    produtos: "Produtos",
  },

  navegacao: {
    principal: "Navegação principal",
    menu: "Menu",
    abrir: "Abrir menu",
    fechar: "Fechar menu",
  },

  pularParaConteudo: "Pular para o conteúdo",

  tema: {
    rotulo: "Tema escuro",
    titulo: "Alternar entre tema claro e escuro",
  },

  idioma: {
    rotulo: "Mudar de idioma",
    titulo: "Leia esta página em outro idioma",
    rodape: "Idioma",
  },

  planilha: "Confira linha a linha na planilha",

  rodape: {
    aria: "Rodapé",

    planilha: "Planilha pública",

    selo18: "18+",

    responsavel: (): Trecho[] => [
      { forte: "Proibido para menores de 18 anos." },
      ` ${AVISO_PT.risco} ${AVISO_PT.naoPersiga}`,
    ],

    naoSomos:
      "O GeogeTips é uma ferramenta para registrar e analisar resultados. " +
      `${AVISO_PT.naoSomos} ` +
      "Desempenho passado não indica resultado futuro.",

    /**
     * Os serviços que atendem de quem lê esta página (#474).
     *
     * A #218 trocou "Jogadores Anônimos" por `BeGambleAware` e o "CVV 188" pelo
     * "Samaritans 116 123" porque o público passou a ser britânico — está na
     * última tabela do `GLOSSARIO.md`, com os valores antigos escritos. A volta
     * ao português desanda essa troca: o 116 123 **não atende do Brasil**, e
     * mandar quem está em apuros ligar para um número que não toca é pior do que
     * não dizer nada.
     *
     * O CVV atende pelo **188**, nacional, 24 horas e sem custo de ligação, por
     * acordo com o Ministério da Saúde em vigor desde 2015 — conferido contra os
     * relatórios da própria entidade em 14/12/2026, e não de memória.
     *
     * O nome vai em negrito e **sem destino**: aqui ele não é link. Quem liga o
     * par rótulo→endereço é `src/lib/perguntas.ts`, que ainda está em inglês e
     * cujo docblock já avisa que "o par `ajuda` não se traduz sozinho". Quem
     * traduzir aquela área troca os dois ao mesmo tempo, ou o rodapé passa a
     * nomear um serviço brasileiro enquanto o FAQ aponta para Londres.
     */
    ajuda: (): Trecho[] => [
      "Se apostar deixou de ser diversão, procure ajuda: ",
      { forte: "Jogadores Anônimos" },
      " · CVV 188.",
    ],

    assinatura: "GeogeTips — a matemática que ganha. Feito com dados, não com palpite.",
  },
};

/** A tabela por idioma, e o porquê desta forma: ver `GLOSSARIO.md`. */
const MOLDURA_POR_IDIOMA = { en: MOLDURA, pt: MOLDURA_PT } satisfies Record<
  Idioma,
  Molde<typeof MOLDURA>
>;

/** O acessador: entrega o dicionário do idioma pedido. */
export function textoDaMoldura(idioma: Idioma) {
  return MOLDURA_POR_IDIOMA[idioma];
}
