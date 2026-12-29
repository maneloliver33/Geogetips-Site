import type { Idioma } from "@/lib/caminhos";
import type { Molde } from "./molde";
import { contagem, type Trecho } from "./forma";
/**
 * O idioma que os números deste arquivo seguem.
 *
 * Cada dicionário escreve um idioma só, então o idioma dos números dele é
 * constante — não vem de fora, como vem nas telas. O do português ainda não
 * existe: `IDIOMAS` tem só `"en"`, e o dicionário português não está ligado no
 * mapa por idioma. Enquanto for assim, ele aponta ao mesmo `"en"`, e é o
 * `Record<Idioma, …>` do mapa que obriga a voltar a este arquivo no dia em que
 * `"pt"` entrar na lista.
 *
 * Obriga a voltar, e só isso: medido na #650, plantar `"pt"` em `IDIOMAS` dá 103
 * erros de tipo e **nenhum** nomeia esta constante. Ligar o dicionário no mapa
 * compila com ela a apontar ao inglês, e aí o texto vira e os números ficam para
 * trás, calados. Quem nomeia esta linha é a cerca de `apostas.test.ts`, que varre
 * os dicionários e lista os seis.
 */
const NUMEROS_EN = "en" satisfies Idioma;
const NUMEROS_PT = NUMEROS_EN;

/**
 * O texto dos controles que aparecem em mais de uma tela.
 *
 * Vinte e seis entradas, **oito** delas montadas, tiradas de cinco componentes
 * de `src/components`.
 *
 * Dizia seis. `rotuloDoCampo` e `moeda.opcao` entraram na #228 e o número não
 * veio atrás: as oito são as duas de `multiplo`, o `grupo.atraso`, e cinco de
 * `unidade` — `explicacao`, `rotuloDoCampo`, `moeda.opcao`, `recusado` e
 * `simulacao`. As vinte e seis entradas essas estão medidas em
 * `contagens.test.ts:69`; o número de montadores não estava medido por nada, e
 * é por isso que pôde envelhecer calado.
 *
 * É o irmão de `moldura.ts`: lá mora o que toda tela tem em volta — menu,
 * rodapé, atalho —, e aqui o que várias telas têm **dentro**, para recortar o
 * que elas mostram. A conta de quem usa o quê, hoje:
 *
 * | controle | telas |
 * |---|---|
 * | `SeletorGrupo` | painel, apostas, adms, estatísticas, histórico |
 * | `SeletorAba` | painel, apostas, adms, estatísticas |
 * | `SeletorUnidade` | painel, apostas, estatísticas, histórico |
 * | `FiltroPeriodo` | painel, apostas |
 * | `SeletorMultiplo` | apostas |
 *
 * Por isso a extração destes cinco é a primeira que precisou de um retrato em
 * **cinco rotas**: mudar uma palavra aqui muda cinco telas de uma vez.
 *
 * ## O que fica de fora, e por quê
 *
 * **`Dialogo` não entra, porque não tem texto.** O `aria-label` dele vem de
 * quem o abre — hoje `adms.ts`, `estatisticas.ts` e o `DetalheAposta`. Foi
 * conferido arquivo por arquivo: ele é moldura de acessibilidade, não texto.
 *
 * **O nome dos grupos não entra aqui, mas saiu do `lib`.** "Free channel",
 * "Free", "GeogeTips - Sigma" e "Sigma" moravam em `src/lib/grupos.ts`, junto
 * do `id` e do atraso em dias; a #171 os pôs em `src/texto/grupos.ts`, com a
 * trava de exaustividade de um `Record<IdGrupo, …>`. Ficam em dicionário
 * próprio, e não nesta seção, porque são indexados pelo `id` do grupo — o
 * `SeletorGrupo` lê o rótulo pelo `id` que recebe. O que esta seção escreve de
 * seu é o nome da barra de botões e o aviso de atraso.
 *
 * **O rótulo da aba agregada tem três donos, e os três ficam.** O seletor
 * escreve "All Months (Overall)" na opção; em `src/texto/forma.ts`, `todas`
 * devolve "all months" para entrar no meio de frase montada e `rotuloDeTodas`
 * devolve "Overall" como rótulo solto, que vira título de tela. Três palavras
 * para a mesma coisa, em dois arquivos, de propósito: uma é opção de menu, uma é
 * complemento e a outra é rótulo curto. Quem unificar decide pelos três — e são
 * os três que se traduzem, ao contrário do `Geral` sentinela de
 * `lib/padroes.ts`, que é o adm sem nome e continua em português.
 *
 * Dizia "dois donos", contando a opção e o rótulo curto. O docblock de
 * `forma.ts:391` sempre disse "os três" e nomeou este arquivo como o terceiro:
 * dos dois, o errado era este.
 *
 * O nome do arquivo CSV **não** sai mais daí: tem fatia própria em `csv.ts`
 * desde a #151, porque nome de arquivo é slug e não rótulo.
 *
 * ## Dois plurais na mesma frase, os dois flexionados
 *
 * `grupo.atraso` escreve "delayed by 3 days" e "3 days after the match date":
 * o mesmo número sai duas vezes. Com um dia só as duas diziam "1 days", e o
 * conserto da #180 foi passar as duas por `contagem`. O teste cobra o singular
 * nos **dois** lugares, porque consertar um deixava o defeito vivo no outro.
 *
 * ## Uma frase com dois destaques de cores diferentes
 *
 * `unidade.simulacao` abre com um aviso em âmbar e tem, no meio, um segundo
 * destaque com a ênfase comum. É o caso que o `papel` de `forma.ts` existe
 * para resolver, e trouxe o quarto deles: `aviso`.
 *
 * Já `grupo.atraso` tem dois destaques com o **mesmo** desenho, e por isso
 * nenhum dos dois leva papel — a regra do `forma.ts` vale aqui tal como está
 * escrita lá.
 */

const CONTROLES = {
  /**
   * O intervalo de datas, aberto dos dois lados.
   *
   * "From" e "to" são palavras soltas em volta dos campos, e não um rótulo
   * partido ao meio: o `<label>` de cada campo é o `sr-only` ao lado, que diz
   * a coisa inteira.
   *
   * Dizia que "em outro idioma as duas podem virar uma só, ou nenhuma". **Não
   * podem.** O `Molde<typeof CONTROLES>` cobra as duas chaves, e a sonda de
   * `preparo.test.ts` conta frase por frase: string vazia não tem letra, sai da
   * contagem, e a prova de "tem exatamente as frases do inglês" fica vermelha.
   * A licença estava escrita para um arquivo onde a cerca ainda não existia.
   *
   * O que o outro idioma pode é escolher outras duas palavras — o português usa
   * "De" e "até" —, e é só isso.
   */
  periodo: {
    de: "From",
    ate: "to",
    dataInicial: "Start date",
    dataFinal: "End date",

    /**
     * O que o filtro diz quando alguém digita um fim anterior ao começo.
     *
     * O calendário impede, mas digitar direto no campo não — e a tela
     * respondia "Nenhuma aposta corresponde aos filtros", que é verdade e
     * inútil. Esta frase é a correção disso, e também é o botão que troca as
     * pontas: ela tem de continuar legível como ação.
     */
    invertido: "The start date is after the end date — swap",

    /** Sai duas vezes no mesmo botão: `aria-label` e `title`. */
    limpar: "Clear date range",
  },

  /**
   * O filtro de várias opções, hoje só na tela de apostas.
   *
   * O substantivo — "sports", "bookmakers", "tipsters" — vem de quem usa o
   * componente, e está em `apostas.ts`. Estas duas frases o recebem pronto:
   * `varios` monta "2 bookmakers" e `limpar` "Clear bookmakers filter". Quem
   * traduzir mexe nos dois arquivos, e é por isso que os dois dizem isso.
   *
   * Em inglês o substantivo passou a vir **antes** de "filter", e não depois de
   * uma preposição: é a ordem natural da língua, e a entrada continua recebendo
   * a mesma palavra pronta.
   */
  multiplo: {
    varios: (d: { quantas: number; substantivo: string }) =>
      `${d.quantas} ${d.substantivo}`,
    limpar: (substantivo: string) => `Clear ${substantivo} filter`,

    /**
     * Quando não há opção nenhuma para marcar.
     *
     * A suíte de tela não alcança: as opções saem de todas as apostas da aba,
     * e no modo demonstração toda aba tem apostas. Travada no teste.
     */
    vazio: "Nothing to filter in this period.",
  },

  aba: {
    /** O `<label>` do `<select>`, só no áudio. */
    rotulo: "Select month",
    /** A opção do agregado. Ver o topo do arquivo: há outra palavra para ela. */
    todas: "All Months (Overall)",
    /** `aria-label` e `title` do botão de recarregar. */
    recarregar: "Reload data",
  },

  grupo: {
    /** O nome da barra de botões, só no áudio. O rótulo de cada um vem do catálogo. */
    aria: "Group",

    /**
     * O aviso de que o grupo mostrado atrasa o que publica.
     *
     * Dois destaques com o mesmo desenho, e por isso sem papel: a abertura e a
     * data limite. Sem este aviso, quem compara o site com o canal acha que
     * está faltando aposta por defeito.
     */
    atraso: (d: { grupo: string; dias: number; ate: string }): Trecho[] => {
      // O mesmo número escrito duas vezes na mesma frase, e as duas flexionam.
      // Era latente — nenhum grupo tem atraso de um dia hoje —, e bastava
      // alguém pôr `atrasoDias: 1` para a frase quebrar nos dois lugares de uma
      // vez. É a #180.
      const quantos = contagem(d.dias, "day", "days", NUMEROS_EN);
      return [
        { forte: `Results from ${d.grupo} are delayed by ${quantos}.` },
        ` Each bet shows up here ${quantos} after the match date, so the group's ` +
          "tips don't circulate for free. Today the site shows bets up to ",
        { forte: d.ate },
        ".",
      ];
    },
  },

  unidade: {
    titulo: "How do you want to see the values?",

    /**
     * A explicação muda com o modo, porque a pergunta que ela responde é outra.
     *
     * Em unidade não há o que configurar: o número já está pronto, e é esse o
     * modo em que a tela abre. Em dinheiro aparece a pergunta antiga desta
     * seção — quanto vale 1u para quem lê.
     */
    explicacao: (unidade: string, emUnidade: boolean) =>
      emUnidade
        ? "Values appear in units, the way the tips are published in the " +
          "channel. It reads the same in every country and every currency."
        : `The group's unit is ${unidade}. Pick your currency, enter your own ` +
          "unit, and every value moves to your bankroll — ROI and win rate " +
          "don't change.",

    /** O par de botões que escolhe a linguagem dos valores. */
    modo: {
      rotulo: "Units or money",
      unidade: "Unit",
      dinheiro: "Money",
    },

    /** O nome da fileira de atalhos de valor, só no áudio. */
    sugeridos: "Suggested values",

    /**
     * O `<label>` do campo, só no áudio.
     *
     * Dizia "in reais", e a palavra saiu na #228: com a moeda vindo de fora,
     * ela afirmava real a quem escolheu euro. Entra o **código**, e não o
     * símbolo nem o nome por extenso, por dois motivos medidos:
     *
     * - símbolo não basta para identificar: "$" é dólar americano, canadense,
     *   australiano e peso mexicano ao mesmo tempo, e quem ouve a tela não tem
     *   como desfazer a ambiguidade;
     * - nome por extenso não flexiona: o `Intl` dá "US Dollar", e "Value of 1
     *   unit in US Dollar" é inglês torto. Plural de nome de moeda não se
     *   deriva, e datilografar trinta plurais é a tabela à mão que o resto
     *   deste projeto não tem.
     */
    rotuloDoCampo: (codigo: string) => `Value of 1 unit in ${codigo}`,

    /**
     * O seletor de moeda: o `<label>` e cada opção.
     *
     * A opção leva código **e** nome porque os dois sozinhos falham com gente
     * de verdade: "KES" não diz nada a quem não é do Quênia, e "Kenyan
     * Shilling" não é o que a pessoa procura quando já sabe o código da sua.
     * O nome vem do `Intl`, por `nomeDaMoeda`, e nunca de tabela aqui.
     *
     * O travessão é o mesmo do resto do site (`—`, e não hífen).
     */
    moeda: {
      rotulo: "Currency",
      opcao: (codigo: string, nome: string) => `${codigo} — ${nome}`,
    },

    /*
     * O "R$" que ficava aqui saiu na #228.
     *
     * Ele entrava no dicionário pelo mesmo motivo que o "%" da calculadora: é
     * símbolo que **a tela desenha**, e não unidade que o `format.ts`
     * acrescenta ao formatar. O argumento valia enquanto a moeda era uma só;
     * com a moeda vindo de fora, símbolo datilografado passa a ser símbolo que
     * mente, e quem o escreve agora é `simboloDa` — pelo `Intl`, como o
     * separador decimal. O `%` do `NumeroAnimado`, que é do formato, continua
     * no JSX.
     */

    /**
     * `aria-label` e `title` do botão que volta à escala do grupo.
     *
     * Diz "and currency" porque o botão volta as duas coisas, e porque é
     * `personalizada` que decide se ele aparece — e ela conta as duas desde a
     * #228. Rótulo que promete menos do que o botão faz é rótulo errado.
     */
    restaurar: "Back to the group's unit and currency",

    /**
     * A recusa, que o `role="status"` anuncia sem roubar o foco do campo.
     *
     * ## O exemplo de milhar não é mais datilografado
     *
     * Ele entra pronto, escrito por `escreverUnidade`, que usa o mesmo
     * `LOCALE_DE_ENTRADA` que `lerNumeroDigitado` lê. Frase e campo deixaram
     * de poder discordar.
     *
     * Podiam, e discordaram. A #218 traduziu "o ponto pode separar o milhar,
     * como em 1.000" para "a comma can separate thousands, as in 1,000" —
     * inglês certo, formato errado, porque a constante ainda era `pt-BR`: quem
     * seguisse a instrução digitava `1,000` e tinha a banca lida como **1**,
     * sem recusa, sem aviso e com a suíte verde. A #224 virou a constante e
     * tirou o exemplo da prosa no mesmo PR, para não repetir o erro de ponta
     * a ponta.
     *
     * ## E a frase deixou de nomear o separador em palavra
     *
     * Era "a dot can separate thousands". Dizer qual é o sinal exigiria um
     * mapa de símbolo para palavra inglesa, e ele não fecha: `fr-FR` e `sv-SE`
     * agrupam com espaço estreito sem quebra, que não tem nome em frase, e
     * `de-CH` usa apóstrofo. O exemplo mostrado carrega a informação inteira
     * sem precisar de vocabulário por locale.
     */
    recusado: (d: { minimo: string; maximo: string; exemplo: string }) =>
      `Value not accepted. Use something between ${d.minimo} and ${d.maximo} — ` +
      `thousands can be grouped, as in ${d.exemplo}.`,

    /**
     * O aviso de que o recálculo é simulação, com **dois** destaques de cores
     * diferentes: a abertura em âmbar e, no meio, a ênfase comum.
     */
    simulacao: (d: { original: string; escolhida: string }): Trecho[] => [
      { forte: "Approximate simulation, not an exact result.", papel: "aviso" },
      ` The real history was staked at ${d.original} per unit, and recalculating ` +
        `it to ${d.escolhida} only scales the values proportionally. It `,
      { forte: "does not account for bet limits or the liquidity" },
      " of each market: at larger stakes the bookmaker may not accept the full " +
        "amount, and high odds tend to drop as volume comes in. Treat it as an order " +
        "of magnitude.",
    ],
  },
} as const;

/**
 * Os controles em português, **em preparo**: traduzidos e conferidos, não
 * ligados.
 *
 * As 31 frases das 26 entradas — são mais frases do que entradas porque cinco
 * montadores têm dois ramos ou dois trechos.
 *
 * ## Dois montadores partilham a referência inglesa, e isso não é falta
 *
 * `multiplo.varios` e `moeda.opcao` montam `"{n} {substantivo}"` e
 * `"{código} — {nome}"`: não têm palavra nenhuma dentro, só a ordem das peças, e
 * a ordem é a mesma nas duas línguas. Apontam para a mesma função em vez de
 * copiarem o corpo, e `funcoesPartilhadas`, de `preparo.test.ts`, reconhece a
 * igualdade de referência e não as cobra.
 *
 * Copiar o corpo seria redundante, e **nenhuma prova o acusaria**. A #483 já
 * pagou por uma cópia dessas — o `".00u"` de `painel.ts` apareceu como frase por
 * traduzir porque o corpo de `eixo.rotulo` fora copiado —, mas ali a cópia foi
 * apanhada por acaso: aquela função escrevia uma letra. Estas duas não escrevem
 * nenhuma, e a sonda chama o montador com procurações que se resolvem em número,
 * então `${d.quantas} ${d.substantivo}` sai como `"0 0"` e a régua da #478
 * descarta-o. Foi medido: copiar de propósito o corpo de `varios` deixou as 114
 * provas verdes.
 *
 * Apontar, aqui, é disciplina e não trava. A cerca que falta — igualdade medida
 * no código-fonte, e não na saída — está escrita e medida na #489, e entra junto
 * com os onze montadores que hoje copiam.
 *
 * ## O plural de `grupo.atraso` tem de ter duas formas diferentes
 *
 * O mesmo número sai duas vezes na frase, e as duas flexionam por `contagem`. A
 * sonda mede quatro saídas (dois trechos × singular e plural); se a forma
 * singular e a plural portuguesas fossem a mesma palavra, o `Set` fundia-as e a
 * contagem caía sem que nada explicasse por quê. "dia" e "dias" diferem, então
 * as quatro ficam quatro.
 *
 * ## O exemplo de milhar não é desta língua
 *
 * `recusado` recebe o exemplo pronto, escrito por `escreverUnidade` a partir do
 * `LOCALE_DE_ENTRADA` — que é do campo, e não do texto (`GLOSSARIO.md:209`, que
 * emparelha este arquivo com `calculadora.ts`). E a frase **não nomeia o
 * separador em palavra**: a #224 tirou-o da prosa porque o mapa de símbolo para
 * palavra não fecha — `fr-FR` agrupa com espaço estreito sem quebra, que não tem
 * nome em frase, e `de-CH` usa apóstrofo. Escrever "a vírgula" ou "o ponto" aqui
 * desfaz aquela issue.
 *
 * ## Nenhum sinal de moeda, em lugar nenhum
 *
 * `controles.test.ts:148` varre o dicionário inteiro atrás de "R$", funções
 * incluídas, por `valor.toString()`. O símbolo saiu na #228 porque passou a ser
 * símbolo que mente — quem o escreve é `simboloDa`, pelo `Intl` — e a varredura
 * é do dicionário todo, não da chave que saiu. Este lado nasce já conferido por
 * ela.
 *
 * ## O resto que não se traduz
 *
 * O `papel: "aviso"` de `simulacao` é união fechada que o componente lê para
 * escolher o desenho: é código, e a sonda filtra a chave.
 */
export const CONTROLES_PT: Molde<typeof CONTROLES> = {
  periodo: {
    de: "De",
    ate: "até",
    dataInicial: "Data inicial",
    dataFinal: "Data final",
    invertido: "A data inicial é depois da final — trocar",
    limpar: "Limpar o intervalo",
  },

  multiplo: {
    // Sem palavra dentro: só número e substantivo, nesta ordem nas duas
    // línguas. Ver o topo deste bloco.
    varios: CONTROLES.multiplo.varios,
    limpar: (substantivo: string) => `Limpar o filtro de ${substantivo}`,
    vazio: "Nada para filtrar neste período.",
  },

  aba: {
    rotulo: "Escolher o mês",
    // As duas palavras são as que `forma.ts` já decidiu para o par português:
    // `todas` é "todos os meses" e `rotuloDeTodas` é "Geral".
    todas: "Todos os meses (Geral)",
    recarregar: "Recarregar os dados",
  },

  grupo: {
    aria: "Grupo",
    atraso: (d: { grupo: string; dias: number; ate: string }): Trecho[] => {
      const quantos = contagem(d.dias, "dia", "dias", NUMEROS_PT);
      return [
        { forte: `Os resultados do ${d.grupo} saem com ${quantos} de atraso.` },
        ` Cada aposta aparece aqui ${quantos} depois da data do jogo, para as ` +
          "tips do grupo não circularem de graça. Hoje o site mostra apostas até ",
        { forte: d.ate },
        ".",
      ];
    },
  },

  unidade: {
    titulo: "Como você quer ver os valores?",

    explicacao: (unidade: string, emUnidade: boolean) =>
      emUnidade
        ? "Os valores aparecem em unidades, como as tips saem no canal. Lê " +
          "igual em qualquer país e em qualquer moeda."
        : `A unidade do grupo é ${unidade}. Escolha a sua moeda, digite a sua ` +
          "unidade, e todos os valores passam para a sua banca — ROI e taxa de " +
          "acerto não mudam.",

    modo: {
      rotulo: "Unidades ou dinheiro",
      unidade: "Unidade",
      dinheiro: "Dinheiro",
    },

    sugeridos: "Valores sugeridos",

    rotuloDoCampo: (codigo: string) => `Valor de 1 unidade em ${codigo}`,

    moeda: {
      rotulo: "Moeda",
      // Código, travessão e nome, nesta ordem nas duas línguas. Ver o topo.
      opcao: CONTROLES.unidade.moeda.opcao,
    },

    restaurar: "Voltar à unidade e à moeda do grupo",

    recusado: (d: { minimo: string; maximo: string; exemplo: string }) =>
      `Valor não aceito. Use algo entre ${d.minimo} e ${d.maximo} — o milhar ` +
      `pode vir agrupado, como em ${d.exemplo}.`,

    simulacao: (d: { original: string; escolhida: string }): Trecho[] => [
      { forte: "Simulação aproximada, não é resultado exato.", papel: "aviso" },
      ` O histórico real foi apostado a ${d.original} por unidade, e recalcular ` +
        `para ${d.escolhida} só escala os valores proporcionalmente. Ele `,
      { forte: "não considera limite de aposta nem a liquidez" },
      " de cada mercado: em valores maiores a casa pode não aceitar o total, e " +
        "odds altas tendem a cair conforme entra volume. Trate como ordem de " +
        "grandeza.",
    ],
  },
};

/** A tabela por idioma, e o porquê desta forma: ver `GLOSSARIO.md`. */
const CONTROLES_POR_IDIOMA = { en: CONTROLES } satisfies Record<
  Idioma,
  Molde<typeof CONTROLES>
>;

/** O acessador: entrega o dicionário do idioma pedido. */
export function textoDosControles(idioma: Idioma) {
  return CONTROLES_POR_IDIOMA[idioma];
}
