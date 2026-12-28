import { mesDaAba } from "@/lib/calendario";
import type { Aba } from "@/lib/constants";
import { type Intervalo, paraISO } from "@/lib/date";
import type { Idioma } from "@/lib/caminhos";
import { formatarInteiro } from "@/lib/format";
import type { Molde } from "./molde";

/**
 * Os primitivos da camada de texto (#127).
 *
 * Aqui mora o que mais de uma seção do dicionário precisa, e **só** depois de
 * haver mais de uma: o `knip` reclama de export sem consumidor, e essa regra
 * está certa — ela proíbe inventar estrutura antes de existir quem a use.
 *
 * `contagem` nasceu no Histórico, o `Trecho` em Adms, e o `Periodo` subiu para
 * cá quando a segunda tela precisou do mesmo tipo. `mesEAno` e
 * `intervaloEmPalavras` chegaram na #151, pela mesma regra: duas telas
 * precisavam das mesmas palavras, que até então estavam em `src/lib`.
 */

/**
 * O que conta como **uma entrada** de dicionário (#166).
 *
 * Cada dicionário de `src/texto/` abre dizendo quantas entradas tem, e esse
 * número é a prova de que a extração daquela tela terminou. Os números foram
 * medidos ao longo da #127 por contadores diferentes, e seis deles não batiam
 * quando se mediu tudo com um instrumento só.
 *
 * A causa não era descuido, era falta de definição: `responsavel()` e `ajuda()`
 * devolvem `Trecho[]` — uma frase com um pedaço destacado no meio. Isso é uma
 * entrada ou duas? As duas leituras são defensáveis; ter as duas no mesmo
 * repositório sem dizer qual vale não é.
 *
 * **A que vale: string, função e lista contam uma; objeto é grupo, e não
 * entrada.** `responsavel()` é uma. O destaque dentro dela não é entrada
 * separada — quem traduz recebe a frase inteira, e é a frase que tem de caber.
 *
 * Quem mede é `src/texto/contagens.test.ts`, e é lá que o número de cada
 * dicionário está preso. Mexer numa entrada deixa aquela trava vermelha
 * nomeando o dicionário, e aí os dois lados se atualizam juntos.
 */

/**
 * Contagem com a palavra no número certo: `(1, "month", "months")` → "1 month".
 *
 * ## Por que a regra é `n === 1`, e não `Intl.PluralRules`
 *
 * Porque a regra congelada aqui **já é a do inglês**. Conferido:
 *
 * ```
 * new Intl.PluralRules("pt-BR").select(0)  →  "one"
 * new Intl.PluralRules("pt-PT").select(0)  →  "other"
 * new Intl.PluralRules("en-US").select(0)  →  "other"
 * ```
 *
 * Pela regra do CLDR, **zero é singular em português do Brasil** — e era só com
 * esse locale que esta função divergia: o site escrevia "0 apostas" onde um
 * dicionário movido a `Intl` escreveria "0 aposta". Em inglês os dois
 * concordam, porque `n === 1 ? uma : varias` dá "1 bet", "0 bets" e "2 bets",
 * que é o que o CLDR de `en` manda.
 *
 * Então a virada da #218 não mudou saída nenhuma aqui, ao contrário do que este
 * docblock previa: a divergência não mudou de lado, ela desapareceu junto com o
 * português. A função continua congelando a semântica de propósito.
 *
 * ## O teto que isto tem
 *
 * Duas formas. Português e inglês têm duas, então a virada caberia nas duas.
 * Russo ou árabe exigiriam trocar a assinatura — e é o dia em que uma
 * biblioteca com ICU passa a se pagar.
 */
export function contagem(n: number, uma: string, varias: string, idioma: Idioma): string {
  return `${formatarInteiro(n, idioma)} ${n === 1 ? uma : varias}`;
}

/**
 * Uma frase com marcação no meio, como **dado**.
 *
 * Nasceu em Adms, onde o escopo abre com "Win rate and profit per unit **over
 * all months**." — com o nome do período em negrito no meio da frase.
 *
 * ## Por que não partir a frase em "antes" e "depois"
 *
 * Porque trava a ordem das palavras. Em português o período vem depois da
 * preposição; noutro idioma pode vir antes, ou a frase pode se reorganizar
 * inteira. Duas entradas chamadas "antes" e "depois" obrigam a tradução a
 * caber na gramática do português, que é exatamente o que esta issue existe
 * para desfazer.
 *
 * ## Por que dado, e não JSX
 *
 * Para o dicionário continuar `.ts` e cair no `include: ["src/**\/*.test.ts"]`
 * do vitest. Entrada com JSX dentro mudaria a extensão do arquivo e o tiraria
 * da suíte de unidade — e é na suíte de unidade que mora a trava que prova
 * que a frase não mudou.
 *
 * Quem decide **como** o trecho forte aparece é a tela, não o dicionário.
 *
 * ## O `papel`, e por que ele não é estilo
 *
 * Sem papel é o destaque comum da tela — o que Adms e Estatísticas já
 * desenham com `font-semibold text-[var(--text)]`.
 *
 * O Painel precisou de mais, porque a frase dele tem **dois** trechos
 * destacados e a tela os desenha diferente: o nome do período com esse mesmo
 * destaque, e o intervalo de datas dentro de um `<strong>`, que tem outro peso
 * e outra cor. O `papel` diz **qual trecho é qual**; continua sendo a tela que
 * decide como cada um aparece. É a diferença entre dizer "isto é ênfase" e
 * dizer "isto é negrito" — a primeira sobrevive à troca de idioma.
 *
 * - `recorte`: o intervalo de datas que estreita a frase.
 * - `valor`: um número cujo sinal a tela pinta, e que por isso ela não pode
 *   receber já formatado numa string junto do resto.
 * - `perda`: um valor que a frase diz que se perde. Nasceu na calculadora, na
 *   frase que tem dois números destacados — a soma das probabilidades, que sai
 *   neutra, e o dinheiro que se perderia, que sai em vermelho.
 * - `aviso`: a abertura de um aviso, que a tela pinta em âmbar. Nasceu no
 *   seletor de unidade, na frase que diz que o recálculo é simulação: ela
 *   abre com "Approximate simulation, not an exact result." em âmbar e tem, no
 *   meio, um segundo destaque com a ênfase comum. Dois destaques, duas cores.
 *
 * Frase com um destaque só não precisa de papel: quem desenha é o ponto de
 * chamada, e ele decide sozinho. O papel existe para a frase que tem **dois**
 * destaques e os desenha diferente.
 */
export type Trecho =
  | string
  | { forte: string; papel?: "recorte" | "valor" | "perda" | "aviso" };

/**
 * O período que a tela está olhando, do jeito que `periodoDaAba` o monta.
 *
 * **Qual dos dois casos é, e o nome dele.** Nenhuma palavra de gramática: o
 * agregado não é um mês, e é só isso que `agregado` diz. Quem escreve a frase
 * é cada seção do dicionário, inteira, nos dois casos — "over all months" num
 * ramo, "in November 2026" no outro.
 *
 * ## Até a #172 havia um terceiro campo, e ele era a preposição
 *
 * `prefixo` valia "over" no agregado e "in" no mês, e as seções escreviam
 * `${p.prefixo} ${p.nome}`. Parecia barato, e cobrava caro em duas moedas.
 *
 * A primeira é a **ordem**: partir a frase em "antes" e "depois" trava a
 * preposição antes do nome. Idioma que ponha o período primeiro não cabe, e o
 * docblock de `Trecho`, logo acima, já dizia isso do mesmo defeito.
 *
 * A segunda é que preposição **não é dado**. Ela não acompanha o período: ela
 * acompanha o verbo da frase em que o período entra, e muda com ele. "Bets
 * recorded **in** November" e "Most used **in** November" coincidem em inglês;
 * em português uma é "em novembro" e a outra também, mas "Profitability by
 * sport **over** all months" é "no conjunto dos meses", e aí a preposição e o
 * nome deixam de ser duas peças encaixáveis. Dado que carrega gramática de
 * uma língua não atravessa para outra.
 *
 * Com `agregado`, cada frase é escrita por extenso nos dois casos. É mais
 * caractere e é o ponto: a frase inteira é o que se traduz.
 */
export type Periodo = { agregado: boolean; nome: string };

/**
 * Mês e ano, do jeito que `lib/calendario.ts` e `lib/periodo.ts` os devolvem.
 *
 * Declarado aqui e não importado, pelo mesmo motivo de `Periodo`: a tipagem
 * estrutural casa os dois lados, e a camada de texto não passa a depender da
 * biblioteca de contas. A seta da #151 é `src/texto` → `src/lib`, e o jeito
 * mais barato de obedecê-la é não ter seta nenhuma.
 *
 * Não é exportado: ninguém de fora precisa nomear o tipo, e este arquivo tem
 * regra escrita contra export sem consumidor — ver o topo.
 */
type MesEAno = { ano: number; mes: number };

/** Os doze meses, como chave do mapa de nomes. */
type MesDoAno = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

/**
 * Tudo o que este arquivo escreve e que muda com o idioma — o 15º dicionário.
 *
 * ## Por que os dados saíram de perto das funções (#467)
 *
 * Porque até aqui eles **eram** as funções: `MESES`, `MESES_CURTOS` e
 * `CAMPO_VAZIO` moravam em escopo de módulo, e as nove funções liam-nos
 * diretamente. Com um idioma só isso nunca errou; com dois, nenhuma delas tinha
 * como saber qual tabela ler — e acrescentar um argumento a cada uma deixaria
 * as **chamadas internas** sem ninguém olhando: `intervaloEmPalavras` chama
 * `dataPorExtenso` quatro vezes, `periodoDaAba` e `rotuloDaAba` chamam
 * `mesDaAbaPorExtenso`, e esta chama `mesEAno`. Seis chamadas que compilariam
 * verdes imprimindo inglês dentro de página de outro idioma.
 *
 * Separando os dados, essa classe de defeito deixa de ser **possível** em vez
 * de passar a ser evitada: dentro de `montar` não existe tabela em escopo de
 * módulo para função nenhuma ler por engano.
 *
 * ## Por que as quatro preposições são montadores, e não prefixos
 *
 * Porque prefixo mais concatenação trava a ordem das palavras. O inglês escreve
 * `${de} to ${ate}`, sem palavra antes da primeira data; o português precisa de
 * "de" ali. É o mesmo motivo que fez o `prefixo` de `Periodo` sair na #172, e o
 * mesmo que fez `Trecho` existir.
 */
type PalavrasDaForma = {
  meses: Record<MesDoAno, string>;
  mesesCurtos: Record<MesDoAno, string>;
  campoVazio: { partida: string; tip: string; casa: string; tipster: string };
  junta: {
    dataPorExtenso: (dia: string, mes: string, ano: string) => string;
    diaEMes: (dia: string, mes: string) => string;
    dataEHora: (data: string, hora: string) => string;
    mesEAno: (mes: string, ano: string) => string;
  };
  intervalo: {
    dia: (data: string) => string;
    deAte: (de: string, ate: string) => string;
    desde: (de: string) => string;
    ate: (ate: string) => string;
  };
  aba: { todas: string; rotuloDeTodas: string };
};

export const PALAVRAS_DA_FORMA = {
  /**
   * O nome de cada mês: mapa de **número para rótulo**, indexado pelo 1-12 que o
   * `lib` usa. Eram duas cópias idênticas, em `lib/periodo.ts` e
   * `lib/calendario.ts`, e vieram para cá na #151.
   *
   * ## Capitalizado, e em português era o contrário
   *
   * Em inglês o mês é nome próprio: vai com maiúscula mesmo no meio de frase —
   * "since April 2026", "Total for August 2026". Em português o nome ia em
   * minúscula, e o cabeçalho do calendário só **parecia** capitalizado, porque
   * quem punha a maiúscula lá é o CSS, com `first-letter:uppercase`. Esse
   * `first-letter` continua no lugar e agora não tem efeito nenhum — ele não
   * duplica maiúscula, só repete a que já está aqui.
   *
   * ## Os doze de `lib/constants.ts` não são estes
   *
   * Lá eles montam o nome da aba da planilha — "Agosto26" — e `ordemDaAba` os lê
   * de volta. Eram as mesmas doze palavras em dois papéis sem relação; depois da
   * #218 nem as palavras coincidem, e a fronteira ficou visível no próprio texto.
   * Traduzir os de lá faz o site pedir "August26" a uma planilha que só tem
   * "Agosto26", a leitura cai no caminho de reserva, a ordenação zera e **nada
   * fica vermelho**. É a mesma fronteira que `selos.ts` descreve para "Futebol" e
   * que `lib/padroes.ts` registra do outro lado.
   *
   * As duas aparecem na mesma tela, e desde a #292 em papéis separados: o
   * `value` do `<option>` do seletor é "Agosto26", montado pelos doze de lá,
   * e tudo o que se **lê** — a opção, o título do gráfico, o calendário — diz
   * "August 2026", montado pelos doze daqui. Antes da #292 o seletor imprimia o
   * identificador, e as duas listas apareciam lado a lado na tela como se fossem
   * a mesma coisa.
   *
   * ## Por que o índice leva um `as`, e por que ele não é dívida nova
   *
   * O `satisfies` cobra as doze chaves: mês sem nome não compila, e nome que
   * sobrou de uma chave apagada também não. O preço é que `MesEAno["mes"]` é
   * `number`, e indexar um registro de doze chaves com `number` não passa.
   *
   * Estreitar `mes` para a união empurraria três conversões para dentro de
   * `src/lib` — `ordem % 100`, `c % 100` e o `split("/")` do primeiro dia —, que
   * é pior. E a exposição é exatamente a que `NOMES[mes - 1]` já tinha antes
   * desta mudança: `MesEAno` só nasce de data lida, nunca de número digitado.
   */
  meses: {
    1: "January",
    2: "February",
    3: "March",
    4: "April",
    5: "May",
    6: "June",
    7: "July",
    8: "August",
    9: "September",
    10: "October",
    11: "November",
    12: "December",
  },

  /**
   * O que a tela escreve onde a planilha não preencheu a célula.
   *
   * Estas duas frases eram `"Aposta Registrada"` e `"Aposta"`, datilografadas em
   * `lib/linhas.ts` — camada de dados escrevendo texto de tela, que é o defeito
   * que a #226 veio desfazer. Hoje o campo vazio chega **vazio**, e quem o nomeia
   * é esta constante.
   *
   * Moram aqui, e não em `apostas.ts`, porque três telas escrevem o mesmo campo:
   * o feed, a lista do Painel e o diálogo de detalhe. É a regra do topo deste
   * arquivo — sobe para cá o que mais de uma seção precisa, e só depois de haver
   * mais de uma.
   *
   * A voz é a da casa: o site já escreve "No bets in this period.", "No value" e
   * "No surebet". Não dizem "aposta não registrada", que contradiria a promessa
   * do canal — a aposta **está** registrada; o que falta é o campo.
   *
   * ## Onde a ausência ganha nome, e onde ela fica calada
   *
   * Não é "sempre que o campo estiver vazio". A regra, achada conferindo as
   * telas, é a de **quem anuncia o campo**:
   *
   * - tem rótulo escrito ao lado (`Bookmaker:`, `Tipster:`, no diálogo de
   *   detalhe) ou cabeçalho de coluna em cima (a visão de tabela do feed) →
   *   **nomeia**. Rótulo com nada depois não se lê como "não informado", se lê
   *   como tela quebrada — e célula em branco numa coluna, idem;
   * - é pílula solta numa linha de cartão, sem rótulo → **fica calada**, e a
   *   ausência da pílula já diz. É o caso do selo de adm no feed
   *   (`bet.tipster && …`) e da linha compacta do /dashboard
   *   (`bet.casa && …`): as duas guardas são anteriores à #226, nunca
   *   disparavam porque a camada de dados preenchia o campo, e hoje fazem o que
   *   quem as escreveu queria.
   *
   * O selo de casa no cartão do feed sai nomeado por tabela: quem decide é o
   * próprio `BookieBadge`, num lugar só, e ele também serve a tabela e o
   * detalhe. Trocar isso por três guardas nas chamadas devolveria a decisão para
   * três arquivos.
   *
   * ## O CSV não recebe nenhuma destas palavras
   *
   * `lib/csv.ts` exporta o campo cru, e continua assim de propósito: célula
   * vazia numa planilha quer dizer "sem dado", e pôr frase de tela num arquivo
   * de dados seria refazer, do lado de fora, exatamente a inversão que a #226
   * desfez por dentro.
   */
  campoVazio: {
    partida: "No match recorded",
    tip: "No market recorded",
    /** O balde de quem não tem casa, na decomposição por casa de um adm. */
    casa: "No bookmaker",
    /** O balde de quem não tem adm, no ranking de adms. */
    tipster: "No tipster",
  },

  /**
   * Os doze meses abreviados, para a data de uma linha.
   *
   * Segunda lista, e de propósito: a de cima escreve o cabeçalho de um mês
   * inteiro ("September 2026") e esta escreve a data de uma aposta
   * ("03 Sep 2026"), onde o nome por extenso não caberia numa célula de tabela.
   */
  mesesCurtos: {
    1: "Jan",
    2: "Feb",
    3: "Mar",
    4: "Apr",
    5: "May",
    6: "Jun",
    7: "Jul",
    8: "Aug",
    9: "Sep",
    10: "Oct",
    11: "Nov",
    12: "Dec",
  },
  /**
   * Como as partes de uma data se juntam — e por que isto é dado, e não código.
   *
   * ## O que a #473 deixou passar
   *
   * Ela tirou as **palavras** de dentro das funções e esqueceu as **junções**:
   * `${mes} ${ano}` continuava escrito na fábrica. Em inglês está certo —
   * "August 2026" —, mas o português escreve "agosto **de** 2026", e a data por
   * extenso escreve "03 **de** set **de** 2026". A palavra que falta é a
   * preposição, e ela não cabe em nenhuma das tabelas de doze: cabe aqui.
   *
   * Junção é ordem de palavras, e ordem de palavras é idioma. Deixá-la no
   * código faria o dicionário português parecer completo — doze meses, doze
   * abreviaturas, tudo traduzido — e ainda assim imprimir "agosto 2026".
   */
  junta: {
    dataPorExtenso: (dia: string, mes: string, ano: string) => `${dia} ${mes} ${ano}`,
    diaEMes: (dia: string, mes: string) => `${dia} ${mes}`,
    dataEHora: (data: string, hora: string) => `${data}, ${hora}`,
    mesEAno: (mes: string, ano: string) => `${mes} ${ano}`,
  },

  /**
   * As quatro preposições de intervalo, cada uma com a data já escrita dentro.
   * O porquê de serem montadores, e não prefixos, está no docblock do tipo.
   */
  intervalo: {
    dia: (data: string) => `on ${data}`,
    deAte: (de: string, ate: string) => `${de} to ${ate}`,
    desde: (de: string) => `from ${de}`,
    ate: (ate: string) => `until ${ate}`,
  },

  /**
   * Os dois rótulos da aba agregada, lado a lado de propósito.
   *
   * `todas` entra em frase montada ("over all months") e `rotuloDeTodas` é o
   * rótulo solto da aba. São diferentes porque um é complemento e o outro é
   * título — e `controles.ts` ainda tem um terceiro, "All Months (Overall)",
   * para a opção do seletor. Os três estão presos por provas dos respectivos
   * dicionários; unificá-los por parecerem a mesma coisa quebra as três.
   */
  aba: { todas: "all months", rotuloDeTodas: "Overall" },
} as const satisfies PalavrasDaForma;

/**
 * As nove funções, atadas às palavras de um idioma.
 *
 * ## Por que uma fábrica, e não um argumento a mais em cada função
 *
 * Porque seis das chamadas são **internas** — `intervaloEmPalavras` chama
 * `dataPorExtenso` quatro vezes, `periodoDaAba` e `rotuloDaAba` chamam
 * `mesDaAbaPorExtenso`, e esta chama `mesEAno`. Com argumento a mais, esquecer
 * de repassá-lo numa delas compila verde e imprime inglês dentro de página de
 * outro idioma, sem teste nenhum para acusar.
 *
 * Aqui não há como esquecer: as nove fecham sobre `p`, e não existe tabela em
 * escopo de módulo para elas lerem por engano.
 *
 * ## Como se usa
 *
 * ## Por que é pública, e quando se usa em vez do acessador (#478)
 *
 * `textoDaForma` só entrega idioma que esteja em `IDIOMAS`, e um dicionário em
 * preparo ainda não está. Sem esta porta, uma prova que queira exercitar o
 * português teria de inventar um escritor de mês à mão — e aí já não estaria a
 * medir a `forma.ts`, estaria a medir a imitação dela.
 *
 * Em código de tela, use **sempre** `textoDaForma(idioma)`. Esta fábrica é para
 * prova que precisa da vista de um idioma que ainda não foi publicado.
 *
 * ## Como se usa o acessador
 *
 * `const F = textoDaForma(idioma)`, escrito **na linha logo abaixo** do
 * `useIdioma()` — nunca ao lado do `const T`, que em três telas nasce depois
 * dos `useMemo` e poria `F` na zona morta de um `const`.
 */
export function formaDe(p: Molde<typeof PALAVRAS_DA_FORMA>) {
  /**
   * A data de uma aposta, como a tela a escreve: "24/08/2026" → "24 Aug 2026".
   *
   * ## Por que o mês vai por nome, e não por número
   *
   * `08/09/2026` é 8 de setembro para um britânico e 9 de agosto para um
   * americano, e o site vai ser lido pelos dois. A leitura errada é **silenciosa**
   * — não há nada na tela que denuncie —, e por isso o formato de número puro
   * saiu em vez de virar `MM/DD/YYYY` (#224).
   *
   * ## Por que aqui, e não em `lib/date.ts`
   *
   * Porque "Aug" é **palavra**, e o docblock de `lib/date.ts` escreveu a régua
   * antes de ela ser necessária: "símbolo em volta de número que o código
   * calculou é da biblioteca; palavra que a pessoa lê é da camada de texto".
   * `date.ts` também está na cerca de `padroes.test.ts`, que o proíbe de importar
   * `@/texto` — e pedir a ele que escreva doze abreviações em inglês seria criar
   * a terceira lista de meses do repositório, longe das outras duas.
   *
   * ## Por que à mão, e não `Intl`
   *
   * Medido antes de confiar, e os dois locales candidatos falham:
   * `en-US` com `month: "short"` devolve **"Aug 24, 2026"** (ordem americana),
   * e `en-GB` devolve "24 Aug 2026" em agosto mas **"01 Sept 2026"** em setembro
   * — o CLDR abrevia setembro com quatro letras. Seria certo no mês em que
   * alguém conferisse e errado no seguinte, que é a classe de defeito que esta
   * issue existe para matar.
   *
   * ## O que não é data passa intacto
   *
   * Entra o que a planilha escreveu, e ela nem sempre escreve data: o
   * `SEM_DATA = "—"` chega aqui como cabeçalho de dia. `paraISO` devolve `""`
   * para ele e para qualquer coisa ilegível, e aí a entrada volta como veio —
   * o travessão continua travessão, em vez de virar lixo.
   */
  function dataPorExtenso(data: string): string {
    const iso = paraISO(data);
    if (!iso) return data;
    const [ano, mes, dia] = iso.split("-");
    const nome = p.mesesCurtos[Number(mes) as MesDoAno];
    return nome ? p.junta.dataPorExtenso(dia, nome, ano) : data;
  }

  /**
   * A mesma data sem o ano: "24/08/2026" → "24 Aug".
   *
   * Para onde o ano é redundante porque o recorte já o diz, e a largura importa:
   * o cartão de risco e os rótulos do eixo do gráfico.
   *
   * Era `data.slice(0, 5)`, escrito dentro do `BlocoDeRisco`, e funcionava só
   * porque `DD/MM/YYYY` tem largura fixa. Com "03 Sep 2026" o mesmo corte
   * devolveria **"03 Se"** — sem erro, sem teste vermelho e sem nada na tela que
   * denunciasse. Cortar texto por posição é o que deixou de ser possível aqui.
   */
  function dataCurta(data: string): string {
    const iso = paraISO(data);
    if (!iso) return data;
    const [, mes, dia] = iso.split("-");
    const nome = p.mesesCurtos[Number(mes) as MesDoAno];
    return nome ? p.junta.diaEMes(dia, nome) : data;
  }

  /**
   * O instante da última leitura da planilha: "24 Aug 2026, 14:32:10".
   *
   * Entra o ISO 8601 que a rota carimba (`new Date().toISOString()`), e sai no
   * **relógio de quem lê** — como já era. Isso é de propósito, e é a única data
   * do site que não segue a convenção de meia-noite em São Paulo do
   * `lib/date.ts`: aquela convenção existe para decidir a que DIA DO GRUPO uma
   * aposta pertence, e aqui a pergunta é outra — "há quanto tempo esta página
   * está velha", que é sobre o instante, não sobre o dia.
   *
   * Era `new Date(lidoEm).toLocaleString("pt-BR")`, escrito dentro do
   * /dashboard: o único nome de locale literal da camada de tela, e a única data
   * que a #224 não teria alcançado pelo `format.ts` nem pelo `date.ts`. O site
   * passaria a escrever "24 Aug 2026" em toda parte e "05/12/2026, 14:32:10"
   * aqui.
   *
   * A hora fica em 24 horas, sem `Intl`: é o que o selo já mostrava, e o
   * glossário fixou inglês britânico, onde 24 horas é o normal. Pôr `Intl` aqui
   * traria o "2:32:10 PM" americano junto do `en-US` que `localeDosNumeros`
   * devolve, e isso é decisão de **número**, não de relógio.
   */
  function dataEHoraDaLeitura(iso: string): string {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    const doisDigitos = (n: number) => String(n).padStart(2, "0");
    const data = p.junta.dataPorExtenso(
      doisDigitos(d.getDate()),
      p.mesesCurtos[(d.getMonth() + 1) as MesDoAno],
      String(d.getFullYear())
    );
    const hora = [d.getHours(), d.getMinutes(), d.getSeconds()]
      .map(doisDigitos)
      .join(":");
    return p.junta.dataEHora(data, hora);
  }

  /** `{ ano: 2026, mes: 9 }` → "September 2026". Era `nomeDoMes`, no `lib`. */
  function mesEAno({ ano, mes }: MesEAno): string {
    return p.junta.mesEAno(p.meses[mes as MesDoAno], String(ano));
  }

  /**
   * O mês de uma aba da planilha, como a tela o escreve: "Dezembro26" →
   * "December 2026".
   *
   * ## O identificador continua em português, e tem de continuar
   *
   * "Dezembro26" é o nome da aba **na planilha**, montado pelos doze
   * capitalizados de `lib/constants.ts`, e `ordemDaAba` o lê de volta. Esse nome
   * não se traduz: traduzido, o site pediria "December26" a uma planilha que só
   * tem "Dezembro26", a ordenação zeraria e nada ficaria vermelho.
   *
   * ## O que a #292 separou
   *
   * Até ela, `periodoDaAba` e `rotuloDaAba` devolviam o nome como veio, e o
   * `<option>` do seletor o imprimia. Num site publicado só em inglês, quem
   * visitava lia "Dezembro26" em dezessete posições do Painel.
   *
   * O teste que prendia aquele comportamento se justificava dizendo que traduzir
   * faria o site pedir uma aba inexistente — e confundia duas coisas. O que vai
   * à planilha é o `value` do `<option>`, o `?aba=` do endereço e o estado da
   * tela, e nenhum deles passa por aqui. O que passa por aqui é só palavra, e
   * palavra é justamente o que este arquivo existe para escrever.
   *
   * ## Por que sobre `mesDaAba`, e não com uma lista nova
   *
   * `mesDaAba`, em `lib/calendario.ts`, já lê a aba e devolve `{ ano, mes }`: é a
   * mesma leitura que o calendário faz, e assim não há segunda régua para a
   * mesma conversão. Daí para a palavra é `mesEAno`, logo acima. O repositório
   * segue com duas listas de meses — a da planilha em `lib/constants.ts` e a da
   * tela aqui — e esta função é a ponte entre elas, não uma terceira.
   *
   * ## O que não é mês da planilha passa intacto
   *
   * Mesma política de `dataPorExtenso`: `mesDaAba` devolve `null` para o que não
   * siga mês+ano, e aí a entrada volta como veio. Aba renomeada, aba nova, ou um
   * resumo que alguem criou na planilha aparecem com o nome que têm, em vez de
   * virarem "undefined 2026" na tela.
   */
  function mesDaAbaPorExtenso(nome: string): string {
    const mes = mesDaAba(nome);
    return mes ? mesEAno(mes) : nome;
  }

  /**
   * O mês da aba abreviado, para caber em célula estreita: "Dezembro26" → "Dec/26".
   *
   * É a irmã curta de `mesDaAbaPorExtenso`, e as duas se leem juntas: uma escreve
   * o cabeçalho de um mês ("December 2026"), a outra o rótulo que entra numa
   * célula de tabela e debaixo de uma barra de gráfico.
   *
   * ## Por que ela mudou de camada, e não só de idioma (#293)
   *
   * Isto era `abaCurta`, em `lib/constants.ts`, e cortava as três primeiras
   * letras do nome da aba: "Dezembro26" virava "dez/26". Duas coisas erradas, e
   * não uma.
   *
   * A palavra estava em português, num site publicado só em inglês — **sete das
   * doze** abreviações divergem (`fev`, `abr`, `mai`, `ago`, `set`, `out`,
   * `dez`), e cinco coincidem por acaso.
   *
   * E a função devolvia palavra de tela morando em `lib/`. Consertar só o idioma
   * criaria uma **terceira** lista de meses dentro da biblioteca, ao lado de
   * `MESES` e `MESES_CURTOS` que já moram aqui. Por isso ela mudou de lugar: símbolo
   * em volta de número que o código calculou é da biblioteca; palavra que a pessoa
   * lê é da camada de texto.
   *
   * ## A forma, decidida com medida
   *
   * `Dec/26`: capitalizada, barra, ano de dois dígitos. Mantém o desenho que já
   * estava escolhido e muda só o idioma, que é o assunto.
   *
   * Largura não entrou na decisão, porque não separa as candidatas: medido em
   * 10/12/2026 na tela de 375, o rótulo da barra usa JetBrains Mono, e ali
   * "Dec/26", "dec/26" e "Dec 26" ocupam os **mesmos 37,79 px** — seis
   * caracteres em fonte monoespaçada —, exatamente o que "dez/26" ocupava. Na
   * célula da tabela a pior das três pede 48,7 px numa coluna de 76.
   *
   * O que separou foi a leitura. `Dec 26`, com espaço, se lê como **26 de
   * dezembro** em inglês, e esta tela é cheia de número e de data. E a minúscula
   * `dec/26` obrigaria esta função a reescrever a caixa que `MESES_CURTOS` já
   * decidiu, que é ter a mesma decisão em dois lugares.
   *
   * ## O que não é mês passa intacto
   *
   * Mesma política de `mesDaAbaPorExtenso` e da `abaCurta` que ela substitui:
   * `descobrirAbas` devolve o título de **toda** aba da planilha, então uma aba
   * de resumo pode chegar aqui, e ela volta como veio.
   */
  function mesDaAbaCurto(nome: string): string {
    const mes = mesDaAba(nome);
    if (!mes) return nome;
    return `${p.mesesCurtos[mes.mes as MesDoAno]}/${String(mes.ano).slice(-2)}`;
  }

  /**
   * O intervalo de datas em palavras: "on 24 Aug 2026", "24 Aug 2026 to
   * 26 Aug 2026", "from 24 Aug 2026", "until 26 Aug 2026".
   *
   * Eram as quatro preposições de `rotuloDoPeriodo`, em `lib/date.ts`, que
   * devolvia a frase pronta. Vieram para cá na #151, e a biblioteca passou a
   * devolver qual dos quatro casos é — `intervaloDeDatas`.
   *
   * A data em si também passou para cá, na #224: `lib/date.ts` segue entregando
   * `"24/08/2026"`, e é o `dataPorExtenso` acima que a escreve. A frase inteira
   * — preposição e data — virou de um lado só, e `doISO` continuou sendo o
   * inverso exato de `paraISO`, que é o que a demonstração do grupo pago
   * (`lib/data.ts`) depende para montar as datas dela.
   *
   * ## Por que aqui, e não no dicionário de uma tela
   *
   * Porque duas precisam das mesmas palavras, em três lugares: o subtítulo do
   * Painel, o selo da janela do gráfico dele, e o subtítulo de Apostas. É a
   * regra escrita no topo deste arquivo, a mesma que trouxe os doze meses.
   *
   * ## Vazio quando não há intervalo, e isso é contrato
   *
   * `rotuloDoPeriodo` devolvia `""` nesse caso, e o `Recorte` de `painel.ts` tem
   * docblock que se apoia nisso para explicar por que `comIntervalo` vem separado
   * de `intervalo`. Devolver `""` aqui mantém aquela afirmação verdadeira.
   *
   * ## Por que o tipo é importado, ao contrário de `MesEAno` e `Periodo`
   *
   * Aqueles dois são registros de campos simples: a tipagem estrutural casa os
   * dois lados e declarar à mão não custa garantia nenhuma. `Intervalo` é união
   * discriminada, e aí importar **compra** uma: o `switch` abaixo cobre a união
   * inteira, então um quinto caso em `lib/date.ts` deixa esta função sem retorno
   * em todos os caminhos e o `tsc` vermelho **aqui**, onde o conserto mora. Uma
   * cópia escrita à mão só ficaria vermelha no ponto de chamada.
   */
  function intervaloEmPalavras(intervalo: Intervalo | null): string {
    if (!intervalo) return "";
    switch (intervalo.tipo) {
      case "dia":
        return p.intervalo.dia(dataPorExtenso(intervalo.dia));
      case "deAte":
        return p.intervalo.deAte(
          dataPorExtenso(intervalo.de),
          dataPorExtenso(intervalo.ate)
        );
      case "desde":
        return p.intervalo.desde(dataPorExtenso(intervalo.de));
      case "ate":
        return p.intervalo.ate(dataPorExtenso(intervalo.ate));
    }
  }

  /**
   * O período em palavras, a partir da aba: "over all months" ou
   * "in August 2026",
   * já partido nas duas partes que o `Periodo` tem.
   *
   * As duas palavras — a preposição e o `"all months"` — eram de `trechoDaAba`,
   * em `lib/constants.ts`, e vieram para cá na #151. A biblioteca passou a
   * devolver qual aba é, e não a frase.
   *
   * ## Por que aqui, e não no dicionário de uma tela
   *
   * Porque **quatro** telas chamam isto: Painel, Apostas, Estatísticas e
   * Adms. É a regra escrita no topo deste arquivo, e `Periodo` já tinha subido
   * para cá pelo mesmo motivo.
   *
   * ## O nome da aba entra, e a palavra da tela sai
   *
   * No caso `mes` entra o nome da aba — "Agosto26" — e sai o mês escrito em
   * inglês, por `mesDaAbaPorExtenso`. Até a #292 o nome saia como veio, e era o
   * identificador da planilha que o visitante lia.
   *
   * O identificador em si continua sem tradução nenhuma: ele não chega aqui pela
   * frase, chega pelo `value` do seletor e pelo `?aba=` do endereço, e é por eles
   * que a planilha é pedida. A fronteira dos doze meses capitalizados de
   * `lib/constants.ts` segue de pé — o docblock de `MESES` a descreve do outro
   * lado.
   *
   * ## O `prefixo` saiu na #172
   *
   * Esta função devolvia três campos, e o terceiro era a preposição. O porquê de
   * ele ter saído está no docblock de `Periodo`, junto da forma nova.
   *
   * Uma palavra continua saindo daqui, e é nome, não gramática: "all months".
   * Ela é o rótulo do caso agregado, e se traduz como qualquer outro rótulo.
   */
  function periodoDaAba(aba: Aba): Periodo {
    return aba.tipo === "todas"
      ? { agregado: true, nome: p.aba.todas }
      : { agregado: false, nome: mesDaAbaPorExtenso(aba.nome) };
  }

  /**
   * O rótulo curto da aba, para título entre parênteses: "Overall" ou
   * "August 2026".
   *
   * Era `rotuloDaAba`, em `lib/constants.ts`, e veio para cá na #151 — a última
   * palavra de tela que aquele arquivo guardava.
   *
   * ## "Geral" era homógrafo de uma sentinela, e hoje a sentinela não existe
   *
   * `ADM_GERAL`, em `lib/padroes.ts`, valia "Geral": era o adm que a planilha não
   * informou, e Apostas **comparava** contra ele para esconder o selo. Era a
   * mesma palavra deste rótulo, em papéis sem relação nenhuma.
   *
   * Esta aqui se traduziu, e virou "Overall"; aquela ficou "Geral", porque é
   * valor lido da planilha e não texto de tela. Unificar as duas por parecerem
   * iguais fazia o selo do adm aparecer sempre, sem erro — é o pior defeito
   * pequeno que a #151 mapeou, e hoje as duas palavras nem coincidem mais. A
   * cerca continua pelo mesmo motivo: este arquivo não importa nada de
   * `padroes.ts`, e há teste que confere isso.
   *
   * ## E não é mais o nome do arquivo baixado
   *
   * Até a #151, `csv.ts` fazia `rotuloDaAba(aba).toLowerCase()` e emendava o
   * resultado no nome do CSV. Um rótulo de tela decidia nome de arquivo: bastava
   * traduzir para "Resumo Geral" ou "Résumé" para o nome sair com espaço ou
   * acento, e o e2e peneira com `/^geogetips-[a-z0-9]+-green\.csv$/`.
   *
   * Agora o arquivo tem fatia própria, em `csv.ts`, que é slug e não rótulo. A
   * #218 as fez divergir — este rótulo virou "Overall" e a fatia continua
   * "geral" — e nada quebrou: o arquivo baixado é aberto pelo Excel de quem
   * baixou, não pela página.
   */
  function rotuloDaAba(aba: Aba): string {
    return aba.tipo === "todas" ? p.aba.rotuloDeTodas : mesDaAbaPorExtenso(aba.nome);
  }
  return {
    /** As quatro palavras de campo não preenchido, do idioma pedido. */
    campoVazio: p.campoVazio,
    dataPorExtenso,
    dataCurta,
    dataEHoraDaLeitura,
    mesEAno,
    mesDaAbaPorExtenso,
    mesDaAbaCurto,
    intervaloEmPalavras,
    periodoDaAba,
    rotuloDaAba,
  };
}

/** A forma de um idioma: as nove funções mais as quatro palavras. */
export type Forma = ReturnType<typeof formaDe>;

/**
 * As 34 palavras da forma em português, ligadas desde a #449.
 *
 * Esteve fora da tabela por idioma até a #449, e o motivo escrito aqui era
 * que pô-la lá alargaria a união e o `/pt` iria ao ar antes de a moldura e o
 * conteúdo estarem prontos. Ficaram, e ela entrou — via `formaDe`, porque a
 * tabela guarda a forma montada e não as palavras.
 *
 * `preparo.test.ts` continua a lê-la como dado, e continua a valer: era o que
 * a impedia de ir ao ar meio escrita, e agora é o que a impede de divergir do
 * inglês depois de no ar.
 *
 * ## Minúscula, por decisão de 14/12/2026
 *
 * Em inglês o mês é nome próprio e vai com maiúscula mesmo no meio de frase. Em
 * português não é, e cinco dos seis sítios que escrevem o mês por extenso o
 * põem dentro de uma frase: "desde agosto de 2026", "Não há aba de agosto de
 * 2026 ainda". A maiúscula ali seria deslize de estilo em todos eles.
 *
 * O sexto é a opção do seletor de aba, que é um `<option>` de `<select>`
 * nativo — onde `first-letter:uppercase` não pega. Então a lista do seletor sai
 * em minúscula, e é o preço escolhido: um rótulo solto em minúscula em vez de
 * cinco frases com maiúscula a meio. O cabeçalho do calendário continua a
 * parecer capitalizado, porque lá a maiúscula vem do CSS — o
 * `first-letter:uppercase` de `CalendarioDeLucro.tsx` volta a ter efeito.
 *
 * ## As abreviaturas deixaram de coincidir
 *
 * Com maiúscula, cinco seriam idênticas ao inglês — Jan, Mar, Jun, Jul, Nov — e
 * cada uma precisaria de uma linha em `IGUAIS_DE_PROPOSITO`, que é a lista onde
 * um "não traduzi" se disfarça de "não se traduz". Em minúscula nenhuma
 * coincide, e a prova de frase em inglês cobre as doze sem exceção nenhuma.
 */
export const PALAVRAS_DA_FORMA_PT = {
  meses: {
    1: "janeiro",
    2: "fevereiro",
    3: "março",
    4: "abril",
    5: "maio",
    6: "junho",
    7: "julho",
    8: "agosto",
    9: "setembro",
    10: "outubro",
    11: "novembro",
    12: "dezembro",
  },

  mesesCurtos: {
    1: "jan",
    2: "fev",
    3: "mar",
    4: "abr",
    5: "mai",
    6: "jun",
    7: "jul",
    8: "ago",
    9: "set",
    10: "out",
    11: "nov",
    12: "dez",
  },

  /**
   * O que a tela escreve onde a planilha não preencheu a célula.
   *
   * "Sem casa" e "Sem tipster" dizem a ausência em duas palavras, que é o que
   * cabe num selo. Partida e mercado levam a frase inteira porque ocupam uma
   * linha de tabela, onde "Sem partida" soaria a filtro vazio em vez de a dado
   * que falta.
   */
  campoVazio: {
    partida: "Partida não registrada",
    tip: "Mercado não registrado",
    casa: "Sem casa",
    tipster: "Sem tipster",
  },

  /**
   * As cinco junções — e é aqui que mora a diferença que mais se esquece.
   *
   * O inglês justapõe: "03 Sep 2026", "August 2026". O português liga com
   * preposição: "03 de set de 2026", "agosto de 2026". Sem isto o dicionário
   * pareceria completo e ainda assim imprimiria "agosto 2026".
   */
  junta: {
    dataPorExtenso: (dia: string, mes: string, ano: string) =>
      `${dia} de ${mes} de ${ano}`,
    diaEMes: (dia: string, mes: string) => `${dia} de ${mes}`,
    // Só a ordem das peças, sem palavra nenhuma: aponta para o inglês em vez de
    // copiar o corpo (#489).
    dataEHora: PALAVRAS_DA_FORMA.junta.dataEHora,
    mesEAno: (mes: string, ano: string) => `${mes} de ${ano}`,
  },

  /**
   * As quatro preposições de intervalo.
   *
   * Saem dentro de um parêntese, depois do nome do período: "Feed cronológico
   * em todos os meses (de 03 de set de 2026 a 10 de set de 2026)". Por isso
   * `deAte` leva "de" antes da primeira data — o inglês não leva nada ali, e é
   * exatamente a razão de estas quatro serem montadores e não prefixos.
   */
  intervalo: {
    dia: (data: string) => `em ${data}`,
    deAte: (de: string, ate: string) => `de ${de} a ${ate}`,
    desde: (de: string) => `a partir de ${de}`,
    ate: (ate: string) => `até ${ate}`,
  },

  /**
   * Os dois rótulos da aba agregada.
   *
   * `rotuloDeTodas` é "Geral", que é a palavra que o site usava antes da #218 —
   * e é também a palavra que `ADM_GERAL` valia, no lado dos dados, até a #226 a
   * apagar. As duas nunca mais podem voltar a coexistir: a prova de colisão em
   * `forma.test.ts` fica vermelha se alguém trouxer a sentinela de volta.
   */
  aba: { todas: "todos os meses", rotuloDeTodas: "Geral" },
} as const satisfies Molde<typeof PALAVRAS_DA_FORMA>;

/**
 * A tabela por idioma, e o porquê desta forma: ver `GLOSSARIO.md`.
 *
 * Ela guarda a forma **montada**, e não as palavras: assim `textoDaForma` é
 * uma leitura de tabela e não uma construção de nove closures a cada chamada —
 * e os componentes a chamam uma vez por desenho.
 */
const FORMA_POR_IDIOMA = {
  en: formaDe(PALAVRAS_DA_FORMA),
  pt: formaDe(PALAVRAS_DA_FORMA_PT),
} satisfies Record<Idioma, Forma>;

/** O acessador: entrega a forma do idioma pedido. */
export function textoDaForma(idioma: Idioma): Forma {
  return FORMA_POR_IDIOMA[idioma];
}
