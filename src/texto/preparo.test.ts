import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AVISO, AVISO_PT } from "./conformidade";
import { CALCULADORA_PT, textoDaCalculadora } from "./calculadora";
import { ERRO_PT, textoDoErro } from "./erro";
import { MOLDURA_PT, textoDaMoldura } from "./moldura";
import { PALAVRAS_DA_FORMA, PALAVRAS_DA_FORMA_PT } from "./forma";
import { ADMS_PT, textoDosAdms } from "./adms";
import { APOSTAS_PT, textoDasApostas } from "./apostas";
import { AVISOS_PT, textoDosAvisos } from "./avisos";
import { CONTROLES_PT, textoDosControles } from "./controles";
import { COMPARTILHAMENTO_PT, textoDoCompartilhamento } from "./compartilhamento";
import { ESTATISTICAS_PT, textoDasEstatisticas } from "./estatisticas";
import { PAINEL_PT, textoDoPainel } from "./painel";
import { PERGUNTAS_PT, textoDasPerguntas } from "./perguntas";
import { HISTORICO_PT, textoDoHistorico } from "./historico";
import { GRUPOS_PT, textoDosGrupos } from "./grupos";
import { HOME_PT, textoDaHome } from "./home";
import { NAO_ENCONTRADA_PT, textoDaPaginaNaoEncontrada } from "./naoEncontrada";
import { PRODUTOS_PT, textoDosProdutos } from "./produtos";
import { TELEGRAM_PT, textoDoTelegram } from "./telegram";
import { ROTAS_PT, textoDasRotas } from "./rotas";
import { SELOS_PT, textoDosSelos } from "./selos";

/**
 * Os dicionários já traduzidos e ainda não ligados, ao lado do inglês irmão.
 *
 * Datilografada de propósito, e conferida contra o diretório pela varredura de
 * `PREPARADOS_NO_DIRETORIO`: é o
 * par que faz esquecer um dicionário acusar em vez de passar calado. Uma lista
 * montada por varredura concordaria com o esquecimento.
 *
 * O inglês vem pelo acessador, e não lendo o arquivo: assim a comparação é
 * entre dois objetos e não entre dois pedaços de texto, e não há como ela
 * confundir o irmão português com o inglês por estarem no mesmo arquivo.
 */
const EM_PREPARO = {
  AVISO_PT: { pt: AVISO_PT, en: AVISO },
  CALCULADORA_PT: { pt: CALCULADORA_PT, en: textoDaCalculadora("en") },
  ERRO_PT: { pt: ERRO_PT, en: textoDoErro("en") },
  MOLDURA_PT: { pt: MOLDURA_PT, en: textoDaMoldura("en") },
  ADMS_PT: { pt: ADMS_PT, en: textoDosAdms("en") },
  APOSTAS_PT: { pt: APOSTAS_PT, en: textoDasApostas("en") },
  AVISOS_PT: { pt: AVISOS_PT, en: textoDosAvisos("en") },
  CONTROLES_PT: { pt: CONTROLES_PT, en: textoDosControles("en") },
  COMPARTILHAMENTO_PT: { pt: COMPARTILHAMENTO_PT, en: textoDoCompartilhamento("en") },
  ESTATISTICAS_PT: { pt: ESTATISTICAS_PT, en: textoDasEstatisticas("en") },
  HISTORICO_PT: { pt: HISTORICO_PT, en: textoDoHistorico("en") },
  GRUPOS_PT: { pt: GRUPOS_PT, en: textoDosGrupos("en") },
  HOME_PT: { pt: HOME_PT, en: textoDaHome("en") },
  NAO_ENCONTRADA_PT: { pt: NAO_ENCONTRADA_PT, en: textoDaPaginaNaoEncontrada("en") },
  PAINEL_PT: { pt: PAINEL_PT, en: textoDoPainel("en") },
  PERGUNTAS_PT: { pt: PERGUNTAS_PT, en: textoDasPerguntas("en") },
  PALAVRAS_DA_FORMA_PT: { pt: PALAVRAS_DA_FORMA_PT, en: PALAVRAS_DA_FORMA },
  PRODUTOS_PT: { pt: PRODUTOS_PT, en: textoDosProdutos("en") },
  TELEGRAM_PT: { pt: TELEGRAM_PT, en: textoDoTelegram("en") },
  ROTAS_PT: { pt: ROTAS_PT, en: textoDasRotas("en") },
  SELOS_PT: { pt: SELOS_PT, en: textoDosSelos("en") },
} as const;

/**
 * Frases que podem sair idênticas em português sem ser esquecimento.
 *
 * Cada uma com o motivo escrito. A lista é curta de propósito: ela é o lugar
 * onde um "não traduzi" se disfarça de "não se traduz", e por isso cada entrada
 * tem de se justificar sozinha.
 */
const IGUAIS_DE_PROPOSITO: ReadonlyArray<readonly [string, string]> = [
  ["OddLogger", "o nome do produto, uma marca, que fica igual em qualquer idioma"],
  ["Tipsters", "é a palavra da comunidade de apostas em português do Brasil"],
  [
    "tipsters",
    'o substantivo que o `SeletorMultiplo` recebe pronto, e "tipster" fica em português pela decisão escrita no `GLOSSARIO.md` debaixo da linha de `adm`. Tem entrada própria, em minúscula, porque é peça de frase montada e não rótulo',
  ],
  [
    "Tipster:",
    "o rótulo do campo no diálogo de detalhe, pela mesma decisão. Os dois-pontos estão na string porque noutro idioma a pontuação pode mudar",
  ],
  [
    "Green / Red",
    'o rótulo do cartão de resumo das apostas, com a barra. É a mesma decisão de "Green" e "Red" acima, e tem entrada própria porque o que a sonda mede é o rótulo montado, não as duas palavras',
  ],
  [
    "Status",
    "a mesma palavra nos dois idiomas, e o cabeçalho da coluna que escreve o resultado cru da planilha",
  ],
  [
    "Odd:",
    'o rótulo do filtro de faixa, com os dois-pontos dentro da string de propósito. "Odd" já tem entrada própria acima, pelo mesmo motivo: é a palavra que a planilha e o canal escrevem',
  ],
  ["FAQ", "sigla usada em português tal como em inglês"],
  ["Menu", "a mesma palavra nos dois idiomas"],
  ["Volume", "a mesma palavra nos dois idiomas"],
  ["Ranking", "a mesma palavra nos dois idiomas, e a que o canal usa"],
  [
    "Top #1",
    "o selo de quem lidera o ranking. `Top` é a palavra da comunidade de apostas em português, e a cerquilha é notação",
  ],
  [
    "green",
    'o rótulo do selo da fatia, em minúscula. É o mesmo "green" que já tem entrada em caixa alta acima — tem linha própria porque o que a sonda mede é o rótulo como o selo o escreve',
  ],
  ["red", "o mesmo, do outro lado"],
  [
    "NFL",
    "a sigla da liga, que é nome próprio. `NHL` e `MLB` ficam pelo mesmo motivo, e o glossário já registra em prosa que as siglas de liga não se traduzem",
  ],
  ["NHL", "a liga de hóquei, pelo motivo de cima"],
  ["MLB", "a liga de beisebol, pelo motivo de cima"],
  [
    "eSports",
    'o nome da modalidade, com a grafia que ela tem nos dois idiomas. Traduzir daria "esportes eletrônicos", que não cabe num selo e não é o que se diz',
  ],
  [
    "Terms of Use",
    "o texto jurídico fica em inglês por decisão de 13/12/2026 (#451); título português sobre corpo inglês faria a página anunciar um idioma e escrever outro",
  ],
  [
    "What GeogeTips is and is not: a public record of betting results, not a bookmaker. The age limit, the limits of the numbers, and where to get help.",
    "mesma razão do título de /terms acima",
  ],
  ["Privacy Policy", "mesma razão de /terms (#451)"],
  [
    "GeogeTips - Sigma",
    "nome próprio de canal do Telegram: traduzir é renomear o produto. O docblock de `grupos.ts` separa os dois papéis — `gratis` é descrição e sai de interface, `sigma` é marca",
  ],
  ["Sigma", "a forma curta da mesma marca"],
  [
    "ROI",
    'sigla que quem aposta no Brasil usa em inglês. "Retorno sobre investimento" é a tradução certa e a palavra errada: ninguém no canal fala assim',
  ],
  [
    "Surebet",
    'o nome do arbitragem entre casas, em inglês nos dois idiomas. É o que quem aposta no Brasil procura e digita; "aposta segura" não é termo de ninguém. Cobre também o selo e o resumo, que repetem a palavra',
  ],
  [
    "Hold",
    'a margem da casa, pela mesma razão. O rótulo do campo escreve "Hold (margem da casa)" — a glosa traduz-se, a palavra não',
  ],
  [
    "Payout",
    'o quanto o mercado devolve, somadas as probabilidades. "Retorno total" colidiria com `retorno`, que é o `return` da tabela ao lado',
  ],
  [
    "Odd",
    "a coluna da tabela da surebet. `odd` fica em inglês pelo glossário, e no singular a palavra é a mesma nos dois idiomas",
  ],
  [
    "u",
    "o sufixo dentro do campo da banca, que o leitor de tela não anuncia. Unidade é `u` nos dois idiomas, e o docblock de `passos` já diz que isto é rótulo, não quantia formatada",
  ],
  [
    "7D",
    "o rótulo da janela de sete dias, e `D` abrevia tanto `days` como `dias`. As quatro janelas ficam idênticas pelo mesmo motivo, e trocar por `7d` em português daria uma letra diferente para a mesma ideia em botões que ficam lado a lado",
  ],
  ["30D", "a janela de trinta dias, pelo motivo da de cima"],
  ["90D", "a de noventa"],
  ["120D", "a de cento e vinte"],
  [
    "Green",
    "o resultado de uma aposta ganha, na palavra que o canal usa e que a planilha registra. Aparece em rótulo de coluna, em legenda e em caixa alta no cartão de odds, e as três ficam",
  ],
  ["Red", "o mesmo, do outro lado"],
  [
    "Tips",
    'a forma curta de "apostas" no cabeçalho estreito da tabela, e a palavra que o canal usa. O português também diz "tips"',
  ],
  ["Total", "a mesma palavra nos dois idiomas"],
  [
    "Green · Red",
    "a legenda do cartão de apostas, montada com as duas palavras acima e um ponto médio. Tem entrada própria porque o que a sonda mede é a frase montada, não as peças",
  ],
  [
    "No account, no cookies and no trackers. The five settings your browser keeps, what our host records, and your rights under UK data protection law.",
    "mesma razão de /terms (#451)",
  ],
];

/**
 * Valores que um dicionário guarda e que **não são frase** (#476).
 *
 * Diferente de `IGUAIS_DE_PROPOSITO`: aquela lista é para frase que sai igual
 * em português por uma razão de língua — marca, sigla, palavra que a comunidade
 * de apostas usa em inglês. Esta é para valor que nunca foi texto de tela:
 * chave de rota, endereço, número, pontuação.
 *
 * ## Por que duas listas, e não uma maior
 *
 * Porque a de exceções diz, no próprio docblock, que é curta de propósito — ela
 * é o lugar onde um "não traduzi" se disfarça de "não se traduz", e por isso
 * cada entrada tem de se justificar sozinha. Dos dez valores que a porta de
 * entrada trouxe, **seis não eram frase**: duas chaves de rota, um endereço, um
 * número, um travessão e uma barra. Enfiá-los lá faria a lista triplicar com
 * entradas que não têm nada que justificar, e quem a lesse a seguir deixaria de
 * distinguir decisão de língua de ruído de estrutura.
 *
 * Quem acrescentar aqui tem de poder dizer **por que o valor não é texto**. Se
 * o motivo for sobre língua, a entrada é da outra lista.
 */
const NAO_SAO_FRASE: ReadonlyArray<readonly [string, string]> = [
  ["oddlogger", "chave de produto: `destino` de um cartão, lida por `caminho()`"],
];

/**
 * Montadores que a sonda não consegue chamar, e a prova que os cobre (#478).
 *
 * A sonda tenta oito moldes de argumento em cada posição. Nenhum deles acerta
 * um membro de união discriminada: `AVISOS.erro.mensagem` escolhe a frase por
 * `switch (causa.causa)`, e com marca, número, procuração ou função o `switch`
 * não casa com caso nenhum e cai fora sem retorno.
 *
 * Isso não se conserta com mais um molde — para o acertar, a sonda teria de
 * conhecer a união, e aí deixaria de ser genérica. O que se faz é **declarar**:
 * cada entrada diz quem cobre as frases que a sonda não leu, e a prova abaixo
 * cobra que a lista bata exatamente com o que a sonda reporta.
 *
 * Entrada a mais é tão vermelha quanto entrada a menos: montador que passou a
 * ser sondável e ficou aqui é uma declaração que deixou de ser verdade.
 *
 * A entrada diz o **dicionário** além do caminho, porque `erro.mensagem` só
 * existe em `AVISOS_PT`: declaração solta valeria para os nove, e os outros oito
 * ficariam a dizer que a sonda não lê um montador que eles nem têm.
 */
const SONDADOS_POR_OUTRA_PROVA: ReadonlyArray<{
  dicionario: string;
  caminho: string;
  porque: string;
}> = [
  {
    dicionario: "PAINEL_PT",
    caminho: "selo.desde",
    porque:
      "`painel.test.ts` prende as quatro frases do selo nos dois idiomas desde a #482 — a frase sai de um ramo sobre `degrau`, que é união discriminada",
  },
  {
    dicionario: "ADMS_PT",
    caminho: "detalhe.resumo",
    porque:
      "chama `formatarUnidades`, e com a procuração da sonda o número sai `NaN` — o montador entrega-se como ilegível, e com razão. `adms.test.ts` mede-o em português nos dois ramos do período e no singular, ao lado da cobertura inglesa que já existia",
  },
  {
    dicionario: "AVISOS_PT",
    caminho: "erro.mensagem",
    porque:
      "`avisos.test.ts` percorre as sete causas de `CAUSAS_DE_FALHA` nos dois idiomas desde a #478, e é essa prova que lê as frases",
  },
];

/** Os caminhos declarados para um dicionário. */
const declaradosDe = (nome: string) =>
  SONDADOS_POR_OUTRA_PROVA.filter((d) => d.dicionario === nome).map((d) => d.caminho);

/**
 * Onde o dicionário se afasta do glossário de propósito (#478).
 *
 * A tabela de `GLOSSARIO.md` é o caminho de **ida** — o que o site dizia em
 * português na #218 e o que passou a dizer em inglês. A volta não é obrigada a
 * desandar cada passo: uma palavra pode ter sido trocada por uma razão que vale
 * nos dois sentidos, e outra por uma razão que só valia naquele.
 *
 * Cada linha aqui tem de ter a sua irmã escrita no próprio `GLOSSARIO.md`, para
 * que quem lê a tabela veja o desvio sem precisar de abrir a prova.
 */
const FORA_DO_GLOSSARIO: ReadonlyArray<{
  caminho: string;
  porque: string;
}> = [
  {
    caminho: "filtros.adms.substantivo",
    porque:
      'a mesma decisão de `rotas.adms`, uma linha abaixo: "tipster" fica em português, e o `GLOSSARIO.md` manda por escrito que quem traduzir estas áreas o escreva. Esta entrada é a peça que o `SeletorMultiplo` recebe para montar "2 tipsters" e "Limpar o filtro de tipsters"',
  },
  {
    caminho: "rotas.adms",
    porque:
      '"adm" era gíria do canal e "tipster" é a palavra de quem procura aposta; a rota `/tipsters` já concorda com ela nos dois idiomas. Decidido em 14/12/2026 e escrito em GLOSSARIO.md, debaixo da linha de `adm`',
  },
];

/** Marcas de língua inglesa, parentes das de `e2e/acessibilidade.spec.ts`. */
/**
 * A chave com que uma frase se procura nas duas listas de exceção.
 *
 * Normaliza espaço porque o que sobra de um montador traz o buraco onde estava
 * o argumento: `(roi) => \`ROI ${roi}\`` deixa "ROI " com espaço no fim, e
 * `${greens} Green · ${reds} Red` deixa " Green ·  Red" com dois espaços no
 * meio. São a mesma decisão de língua que "ROI" e "Green · Red", e separá-las
 * em entradas diferentes faria a lista encher de variantes de espaço em branco
 * em vez de razões.
 */
const chaveDeExcecao = (frase: string) => frase.replace(/\s+/g, " ").trim();

const MARCA_INGLESA = /\b(the|your|and|with|this|that|from|will|was|were)\b/i;

/**
 * Os sete moldes de argumento com que a sonda chama cada montador.
 *
 * ## Por que mais do que um (#476)
 *
 * Porque um só deixava dois buracos, e esta área tem seis montadores que caem
 * neles:
 *
 * - **argumento que é objeto.** `previa.acerto.placar` recebe
 *   `{ greens, reds }`. Com texto no lugar do objeto, `d.greens` sai
 *   `undefined`, e a frase medida vira "undefined green · undefined red" — não
 *   estoura, não vai para `naoSondados`, e mede a coisa errada em silêncio. O
 *   molde de procuração devolve marca para qualquer propriedade pedida.
 * - **montador com ramo singular e plural.** `numeros.dias` escolhe entre "dia
 *   de aposta" e "dias de aposta" por `=== 1`. Com texto no argumento a
 *   comparação é sempre falsa, e **metade das formas nunca era lida**. Os
 *   moldes `1` e `2` abrem os dois ramos.
 *
 * ## Os três que entraram com a área dos números (#478)
 *
 * Quatro moldes ainda deixavam um ramo inteiro por ler, e as Estatísticas têm
 * dez montadores que escolhem ramo:
 *
 * - **ternário sobre propriedade de objeto.** `esportes.descricao` escolhe por
 *   `p.agregado`. A procuração de marcas devolve texto não vazio para qualquer
 *   propriedade, logo `p.agregado` é sempre **verdadeiro** e só o ramo do
 *   agregado era lido; os moldes primitivos davam `undefined` em `p.nome`, e a
 *   saída inteira ia para o lixo pelo filtro de rasto. Resultado: a frase do
 *   mês único não era conferida por ninguém. A procuração de `0` resolve — é
 *   falsa, e `${p.nome}` sai "0", que o próprio molde limpa.
 * - **ternário sobre argumento booleano.** `distribuicao.descricao` escolhe por
 *   `temAnuladas`. Texto, 1 e 2 são todos verdadeiros, e o objeto também: nenhum
 *   dos quatro alcançava o ramo falso. O molde `0` alcança.
 * - **comparação numérica dentro de objeto.** `historico.apostas.legenda` faz
 *   `d.voids > 0`. Com marca de texto a comparação é falsa, com `0` também —
 *   o ramo que escreve "Void" nunca era lido. A procuração de `2` alcança-o.
 * - **contador embrulhado em objeto.** `consolidado.legenda` faz
 *   `contagem(d.meses, "mês", "meses")`, e a `contagem` escolhe a forma por
 *   `n === 1`. Com procuração de `0` ou de `2` o singular nunca saía, e um
 *   plural escrito com a mesma palavra nas duas formas — que é exatamente o
 *   defeito da #180 — **passava verde**. A auditoria apanhou isto depois de a
 *   sonda já estar escrita: foi preciso a procuração de `1`.
 *
 * Os sete são tentados, e o que o montador não aceita estoura e é descartado.
 * Só vai para `naoSondados` o montador que **nenhum** dos sete consegue chamar
 * — buraco visível não é buraco.
 *
 * A marca vai em guilhemés porque nenhuma frase do site as usa, e sai depois
 * por padrão (`«…»`) e não por valor exato, que é o que permite à
 * procuração inventar marca para propriedade que a sonda não conhecia.
 *
 * `NaN` entra no filtro pela mesma razão que `undefined`: é o que
 * `formatarInteiro` devolve quando recebe o molde errado, e nenhum texto do
 * site diz "NaN".
 *
 * ## Cada molde limpa o que ele próprio injetou
 *
 * A primeira versão deixava o número na frase medida: `junta.dataEHora(1, 1)`
 * saía "1, 1", que é **idêntico ao inglês** — e a prova de frase idêntica
 * reprovou, com razão, porque identidade é precisamente o que ela caça. O ruído
 * não era inofensivo; era falso vermelho à espera.
 *
 * Então o molde de texto e o de procuração tiram as marcas por padrão, e os
 * numéricos tiram **o seu próprio número**, com `(?<!\d)n(?!\d)` para não
 * comer dígito que é conteúdo: "1, 1" vira ", ", e "18+" fica inteiro.
 */
const SEM_MARCA = (texto: string) => texto.replace(/\u00ab[^\u00bb]*\u00bb/g, "");

/** Tira o número que o molde injetou, e só ele: "1, 1" vira ", ", "18+" fica. */
const semNumero = (n: number) => (texto: string) =>
  SEM_MARCA(texto.replace(new RegExp(`(?<!\\d)${n}(?!\\d)`, "g"), ""));

/** Um argumento que responde o mesmo a qualquer propriedade que lhe peçam. */
const procuracao = (valor: (chave: string) => unknown) =>
  new Proxy({}, { get: (_alvo, chave) => valor(String(chave)) });

/**
 * Procuração **funda**: devolve outra procuração em cada nível, e só vira texto
 * quando alguém a interpola.
 *
 * A procuração rasa acima entrega o valor na primeira leitura, e por isso morre
 * num argumento com objeto dentro: `risco.recorte` faz `r.aba.nome`, e com
 * procuração rasa `r.aba` já é a marca — ler `.nome` de um texto devolve
 * `undefined`, o rasto condena a combinação, e o montador ia parar na lista dos
 * que a sonda não lê.
 *
 * Esta devolve procuração a cada `.`, e só colapsa em marca no
 * `Symbol.toPrimitive`. Então `r.aba.nome` chega a texto, e `r.aba.agregado` é
 * objeto — **verdadeiro** —, o que escolhe o ramo do agregado. O outro ramo fica
 * para as outras combinações: a rasa já o alcança onde não há aninhamento.
 *
 * Não substitui as numéricas. Procuração, funda ou rasa, nunca é `=== 1`, então
 * `contagem` cai sempre no plural com ela; quem lê o singular é
 * `procuracao(() => 1)`.
 */
const procuracaoFunda = (nome: string): unknown =>
  new Proxy(
    {},
    {
      get: (_alvo, chave) =>
        chave === Symbol.toPrimitive || chave === "toString"
          ? () => `«${nome}»`
          : procuracaoFunda(String(chave)),
    }
  );

const MOLDES_DE_ARGUMENTO: ReadonlyArray<{
  arg: (i: number) => unknown;
  limpa: (texto: string) => string;
}> = [
  { arg: (i) => `«a${i}»`, limpa: SEM_MARCA },
  { arg: () => 0, limpa: semNumero(0) },
  { arg: () => 1, limpa: semNumero(1) },
  { arg: () => 2, limpa: semNumero(2) },
  { arg: (i) => procuracao((c) => `«a${i}.${c}»`), limpa: SEM_MARCA },
  { arg: (i) => procuracaoFunda(`f${i}`), limpa: SEM_MARCA },
  { arg: () => procuracao(() => 0), limpa: semNumero(0) },
  { arg: () => procuracao(() => 1), limpa: semNumero(1) },
  { arg: () => procuracao(() => 2), limpa: semNumero(2) },
  { arg: (i) => () => `«f${i}»`, limpa: SEM_MARCA },
];

/**
 * As combinações de molde a tentar, por posição de argumento.
 *
 * ## Por que por posição, e não o mesmo molde em todas (#478)
 *
 * Porque montador de aridade 2 pode querer tipos diferentes nas duas posições,
 * e aí nenhum molde uniforme serve. `detalheDosEsportes.resumo` é
 * `(n: number, p: Periodo)`: com o molde numérico nas duas, `p.nome` sai
 * `undefined`; com a procuração nas duas, `formatarInteiro(n)` sai `NaN`. Os
 * dois rastos são descartados, e o montador acabava em `naoSondados` dizendo
 * que a sonda não o lia — quando o que faltava era misturar os moldes.
 *
 * Até aridade 2 tenta-se o produto cartesiano: 8 e 64 chamadas, que é barato.
 * Acima disso só uniforme, porque 8³ já são 512 e nenhum dicionário deste
 * projeto tem montador de três argumentos com tipos diferentes.
 */
function combinacoesDeMolde(aridade: number): number[][] {
  if (aridade === 0) return [[]];
  const indices = MOLDES_DE_ARGUMENTO.map((_, i) => i);
  if (aridade > 2) return indices.map((i) => Array(aridade).fill(i));
  let combos: number[][] = [[]];
  for (let pos = 0; pos < aridade; pos++) {
    combos = combos.flatMap((c) => indices.map((i) => [...c, i]));
  }
  return combos;
}

/**
 * Todo texto de um dicionário, incluindo o que está dentro de lista, objeto e
 * **montador**.
 *
 * ## Por que sondar as funções (#467)
 *
 * Porque `return []` para função era um buraco, e a `forma.ts` mostrou o
 * tamanho dele: oito das suas 34 palavras — as cinco junções e as quatro
 * preposições de intervalo — vivem dentro de montadores. Com o buraco aberto,
 * `mesEAno: (mes, ano) => \`${mes} ${ano}\`` escrito em português passava nas
 * três provas: não tem marca inglesa, não é idêntico ao inglês (é o mesmo
 * código, não a mesma frase), e nem sequer entrava na contagem.
 *
 * Ou seja: o dicionário parecia completo, a bateria ficava verde, e o site
 * imprimia "agosto 2026".
 *
 * A sonda chama o montador com marcas no lugar dos argumentos e mede o que
 * sobra depois de as tirar. `(de, ate) => \`de ${de} a ${ate}\`` devolve
 * "de «arg0» a «arg1»", e o que fica a conferir é " de  a " — as palavras de
 * ligação, que é precisamente o que o português muda.
 *
 * Montador que não aceita texto nos argumentos vai para `naoSondados` em vez de
 * ser ignorado em silêncio: a prova conta-os e cobra que a lista escrita bata
 * com os que existem. Buraco visível não é buraco.
 */
/**
 * Frase tem pelo menos uma letra.
 *
 * O que sobra de um montador depois de tirar as marcas é muitas vezes só
 * pontuação — `(roi) => \`ROI ${roi}\`` deixa "ROI ", mas
 * `(n, pct) => \`${n} (${pct}%)\`` deixa " (%)", e a vírgula que separa data
 * de hora deixa ", ". Nada disso é texto que se traduza, e nada disso pode
 * estar "em inglês".
 *
 * Antes cada um destes precisava de uma linha em `NAO_SAO_FRASE`. A régua é
 * melhor do que a lista: cresce sozinha, e diz a razão de uma vez só em vez de
 * a repetir seis vezes.
 */
const TEM_LETRA = /\p{L}/u;

/**
 * As funções que os dois dicionários partilham **por referência** (#482).
 *
 * `grafico.eixo` recebe `...SELOS_DO_EIXO`, uma constante de módulo que fica
 * fora do objeto `PAINEL` porque `eixo.rotulo` precisa de a chamar e um literal
 * não se referencia por dentro. Os dois idiomas espalham a **mesma** constante,
 * então `PAINEL_PT.grafico.eixo.milhar` e `PAINEL.grafico.eixo.milhar` não são
 * duas traduções parecidas: são a mesma função.
 *
 * A sonda chamava-as nos dois e encontrava, com razão, saída idêntica — "1.3k u"
 * é "1.3k u" em qualquer língua. Mas pedir motivo escrito para isso seria pedir
 * justificação a uma igualdade que o tipo garante: `k`, `M`, `B` e `u` são
 * neutros, e nem sequer há dois lugares onde pudessem divergir.
 *
 * Então a regra, em vez da lista: **referência partilhada não é falha de
 * tradução.** Quem quiser que o eixo fale línguas diferentes tira a constante do
 * módulo e põe uma em cada dicionário — e nesse dia há duas referências, a sonda
 * volta a lê-las, e a prova volta a cobrar.
 *
 * Só vale para função. Texto igual nos dois dicionários continua a precisar de
 * motivo escrito, mesmo que a mesma constante o tenha escrito nos dois: ali a
 * igualdade é escolha de quem traduz, não consequência do tipo.
 */
/**
 * Montador `_PT` com o **corpo copiado** do inglês em vez de apontar para ele
 * (#489).
 *
 * O complemento exato de `funcoesPartilhadas`, e por isso mora ao lado dela:
 * aquela reconhece referência partilhada e **não** cobra tradução; esta acusa
 * corpo igual com referência diferente.
 *
 * ## Por que o `TEM_LETRA` não apanha isto
 *
 * A #483 já pagou por uma cópia destas: o `".00u"` de `painel.ts` apareceu como
 * frase por traduzir porque o corpo de `eixo.rotulo` tinha sido copiado. Mas lá
 * a cópia foi apanhada **por acaso** — aquela função escrevia uma letra, e a
 * prova de frase idêntica pegou-a.
 *
 * Os onze desta issue não escrevem letra nenhuma: são só a ordem das peças,
 * `${atual} / ${total}`. A sonda chama-os com procurações que se resolvem em
 * número, a saída vira `"0 0"`, a régua de `TEM_LETRA` descarta-a, e a cópia
 * passa verde. Medido na #488: copiar de propósito o corpo de
 * `multiplo.varios` deixou a bateria inteira verde.
 *
 * ## Por que a igualdade se mede no fonte, e não na saída
 *
 * Porque na saída **toda** função sem palavra é igual nas duas línguas — é essa
 * a definição delas. Medir ali acusaria também as que apontam, que é o estado
 * certo. `String(a) === String(b)` com `a !== b` é a pergunta exata: *o mesmo
 * código, escrito duas vezes.*
 *
 * Isto depende da forma que o motor devolve de `Function.prototype.toString`, que
 * é o texto do fonte transformado pelo Vite. Dois corpos escritos igual saem
 * iguais, e é só isso que a regra pede — não compara corpos diferentes nem
 * normaliza nada.
 */
function corposCopiados(
  a: unknown,
  b: unknown,
  caminho = "",
  achados: string[] = []
): string[] {
  if (typeof a === "function" && typeof b === "function") {
    if (a !== b && String(a) === String(b)) achados.push(caminho);
    return achados;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    a.forEach((v, i) => {
      corposCopiados(v, b[i], `${caminho}[${i}]`, achados);
    });
    return achados;
  }
  if (a && b && typeof a === "object" && typeof b === "object")
    for (const [k, v] of Object.entries(a)) {
      // Mesma razão do resto da sonda: `papel` é código, não palavra.
      if (k === "papel") continue;
      corposCopiados(
        v,
        (b as Record<string, unknown>)[k],
        caminho ? `${caminho}.${k}` : k,
        achados
      );
    }
  return achados;
}

function funcoesPartilhadas(a: unknown, b: unknown, achadas = new Set<unknown>()) {
  if (typeof a === "function" && a === b) achadas.add(a);
  else if (a && b && typeof a === "object" && typeof b === "object")
    for (const [k, v] of Object.entries(a))
      funcoesPartilhadas(v, (b as Record<string, unknown>)[k], achadas);
  return achadas;
}

/** Uma frase lida e o caminho onde ela estava. */
type FraseNoCaminho = readonly [caminho: string, frase: string];

function frasesComCaminho(
  valor: unknown,
  naoSondados: string[] = [],
  caminho = "",
  partilhadas: ReadonlySet<unknown> = new Set()
): FraseNoCaminho[] {
  if (typeof valor === "string") return TEM_LETRA.test(valor) ? [[caminho, valor]] : [];
  if (typeof valor === "function") {
    if (partilhadas.has(valor)) return [];
    const montador = valor as (...args: unknown[]) => unknown;
    const lidas: FraseNoCaminho[] = [];
    let algumaPassou = false;

    for (const combo of combinacoesDeMolde(montador.length)) {
      const args = combo.map((i, pos) => MOLDES_DE_ARGUMENTO[i].arg(pos));
      try {
        // A saída não é sempre texto: `rodape.ajuda` devolve `Trecho[]`, que já
        // é estrutura que este mesmo varredor percorre. Então desce nela em vez
        // de desistir — desistir é só para montador que a sonda não chama.
        // A recursão leva array **descartável**, e não o `naoSondados` de quem
        // chamou. Montador curried — `surebet.passos` é
        // `(prefixo) => (passo) => string` — faz a sonda probar a função de
        // dentro aqui mesmo, e com procuração rasa no prefixo toda chamada de
        // dentro estoura: a procuração devolve número no `Symbol.toPrimitive`,
        // e número não é função. A interna, com razão, dava-se por não lida.
        //
        // Mas isso não é o montador de fora ser ilegível — é **esta combinação**
        // não servir, que é o que o laço já trata tentando as outras. Com o
        // array partilhado, `passos` aparecia cinco vezes na lista dos não
        // sondados depois de ter sido lido com sucesso pelas outras quatro
        // (#484). Quem decide se o caminho entra na lista é o `algumaPassou`
        // lá de baixo, uma vez só, depois de todas as combinações.
        const saiu = frasesComCaminho(montador(...args), [], caminho, partilhadas)
          // Cada molde tira o que ele próprio injetou, e só os desta combinação.
          .map(
            ([onde, t]) =>
              [onde, combo.reduce((x, i) => MOLDES_DE_ARGUMENTO[i].limpa(x), t)] as const
          );

        // Rasto de molde errado: `undefined` e `NaN` vêm de molde primitivo
        // onde se esperava objeto, e `=>` vem do molde de função interpolado
        // como texto. Nenhum texto do site diz nenhum dos três, então o rasto
        // condena a combinação inteira — outra combinação lê a mesma frase sem
        // ele.
        if (saiu.some(([, frase]) => /undefined|NaN|=>/.test(frase))) continue;

        // Chamou bem se **produziu texto**, mesmo que esse texto não tenha
        // palavra nenhuma: `carrossel.contador` devolve " / " e
        // `junta.dataEHora` devolve ", ", que são montagem pura. Isso não é a
        // sonda falhar — é não haver lá o que traduzir, e confundir as duas
        // coisas poria montador bem lido na lista dos que ninguém leu.
        //
        // Devolver **nada** é outra coisa: `erro.mensagem` tem um `switch`
        // sobre uma união que molde nenhum acerta, e cai fora sem retorno. Esse
        // continua a contar como não sondado, que é o que ele é.
        if (!saiu.length) continue;
        lidas.push(...saiu);
        algumaPassou = true;
      } catch {
        // Molde que este montador não aceita. Só conta como buraco se nenhum
        // dos quatro passar.
      }
    }

    if (!algumaPassou) {
      naoSondados.push(caminho);
      return [];
    }
    // Dedupe por **par** — caminho mais frase —, e não só por frase, que era o
    // que o `new Set(lidas)` fazia antes da #499. Oito combinações de molde que
    // leem o mesmo texto no mesmo caminho continuam a colapsar; o que a chave
    // por par evita é colapsar a **mesma frase em caminhos diferentes**, que
    // dentro de um montador acontece quando ele devolve lista com dois itens de
    // texto igual.
    //
    // **Nenhum dicionário tem esse caso hoje** — medido: trocar a chave por só
    // a frase não muda contagem nenhuma e deixa os 155 verdes. Então isto é
    // correção por construção, e não defeito consertado, e **não há trava a
    // guardá-la**: escrever uma seria inventar fabricação para provar uma
    // propriedade que nada no projeto exercita.
    //
    // A chave leva `\u0000` no meio porque nem caminho nem frase o contêm,
    // então ela não colide por concatenação.
    const vistos = new Set<string>();
    return lidas.filter(([onde, frase]) => {
      const chave = `${onde}\u0000${frase}`;
      if (vistos.has(chave)) return false;
      vistos.add(chave);
      return true;
    });
  }
  if (Array.isArray(valor))
    return valor.flatMap((v, i) =>
      frasesComCaminho(v, naoSondados, `${caminho}[${i}]`, partilhadas)
    );
  if (valor && typeof valor === "object")
    return (
      Object.entries(valor)
        // `papel` é o discriminador de `Trecho`, não palavra de ninguém: união
        // fechada de quatro — `recorte`, `valor`, `perda`, `aviso` — que a tela
        // lê para escolher como desenha o destaque. Traduzir "recorte" ali faria
        // o `switch` do componente cair no ramo nenhum — mas a sonda lia-o como
        // frase idêntica à inglesa e pedia motivo escrito para código. É a mesma
        // natureza da chave de rota.
        //
        // Até a #486 esta frase dizia também que "o tipo não deixaria compilar",
        // e isso era **falso**: o molde alargava o `papel` para `string`, então
        // `papel: "banana"` passava. Hoje é verdade, e quem a segura é
        // `molde.test.ts` — não este filtro, que só decide o que a sonda lê.
        .filter(([k]) => k !== "papel")
        .flatMap(([k, v]) =>
          frasesComCaminho(v, naoSondados, caminho ? `${caminho}.${k}` : k, partilhadas)
        )
    );
  return [];
}

/**
 * As frases de um dicionário agrupadas pelo caminho onde estavam.
 *
 * Um montador devolve **mais de uma** frase no mesmo caminho: `calendario.apostas`
 * é `(n) => n === 1 ? \`${n} bet\` : \`${n} bets\``, e os moldes abrem os dois
 * ramos — duas frases, um caminho. Por isso agrupar, e não `new Map(pares)`, que
 * ficaria só com a última e calaria a primeira em silêncio.
 *
 * Quem cobra isto é a asserção dentro da própria prova do glossário, no ponto em
 * que o dado passa: ela conta as frases depois de agrupar e exige o mesmo número
 * de antes. Tentei escrever uma prova à parte — "existe caminho com mais de uma
 * frase" — e auditei-a: todo defeito que a punha vermelha já era apanhado por
 * outra trava, mais precisa, e o que o comentário dela dizia guardar (os moldes
 * de ramo) não era verdade, porque tirar um molde ainda deixa outro cair no ramo.
 * Saiu. Trava redundante com promessa falsa é pior do que trava nenhuma.
 */
function porCaminho(pares: ReadonlyArray<FraseNoCaminho>) {
  const mapa = new Map<string, string[]>();
  for (const [caminho, frase] of pares) {
    const ja = mapa.get(caminho);
    if (ja) ja.push(frase);
    else mapa.set(caminho, [frase]);
  }
  return mapa;
}

/**
 * Quantas frases o leitor **anterior à #499** via: o que desistia diante de
 * montador.
 *
 * Fica aqui de propósito, como régua. É a única cópia de travessia que este
 * arquivo tem, e ela não lê nada — só conta, para as duas travas da #499 terem
 * contra o que comparar. Número datilografado não serviria: dicionário cresce, e
 * `expect(763)` ficaria vermelho na primeira frase nova sem nada ter quebrado.
 */
function soLiteral(valor: unknown): number {
  if (typeof valor === "string") return TEM_LETRA.test(valor) ? 1 : 0;
  if (typeof valor === "function") return 0;
  if (Array.isArray(valor)) return valor.reduce<number>((n, v) => n + soLiteral(v), 0);
  if (valor && typeof valor === "object")
    return Object.values(valor).reduce<number>((n, v) => n + soLiteral(v), 0);
  return 0;
}

/**
 * As frases de um dicionário, sem o caminho — a capa fina desta travessia (#499).
 *
 * Até a #499 havia **duas** travessias: esta, que entra em montador pelos
 * moldes, e uma segunda, só para a prova do glossário, que devolvia `return []`
 * diante de função sem uma linha de porquê. A segunda via 470 das 763 frases, e
 * os quatro dicionários com mais prosa eram os mais cegos — justamente onde o
 * termo errado dói mais.
 *
 * Agora é uma travessia só, e as duas leitoras são capas dela. A cobertura das
 * duas é a mesma **por construção**, e não por alguém se lembrar de mexer nas
 * duas.
 */
const frases = (
  valor: unknown,
  naoSondados: string[] = [],
  caminho = "",
  partilhadas: ReadonlySet<unknown> = new Set()
): string[] =>
  frasesComCaminho(valor, naoSondados, caminho, partilhadas).map(([, frase]) => frase);

/**
 * O glossário vira prova (#478).
 *
 * `GLOSSARIO.md` tem duas tabelas de termo — os números e as medidas, e as
 * pessoas e as coisas — com o par português↔inglês de cada um. Elas nasceram na
 * #218, quando o site passou de português para inglês, e são a autoridade do
 * projeto sobre que palavra traduz qual.
 *
 * Até aqui eram prosa. Traduzi três dicionários sem as consultar e escrevi
 * "Investido" onde a tabela diz `valor apostado ↔ total staked`, "Resultado
 * geral" onde ela diz `resultado consolidado ↔ overall result`, e "resolvidas"
 * onde ela diz `finalizadas ↔ settled`. Nenhuma das três ficava vermelha: não
 * são inglês, não são idênticas ao inglês, e a contagem batia.
 *
 * Agora a tabela corre. Onde o valor **inteiro** de um campo inglês é um termo
 * do glossário, o valor português do mesmo campo tem de ser o termo português
 * correspondente. Só o valor inteiro, e não a palavra dentro de uma frase:
 * frase é escrita, e o glossário não manda na escrita — manda no termo.
 */
const GLOSSARIO = readFileSync("src/texto/GLOSSARIO.md", "utf8");

/** A fonte desta própria prova, para a #471 cobrar que o glossário a liste. */
const FONTE_DA_PROVA = readFileSync("src/texto/preparo.test.ts", "utf8");

/**
 * Os nomes `*_PT` exportados pelos dicionários de `src/texto`, colhidos do
 * diretório **uma vez** na carga do módulo.
 *
 * É o outro lado de `EM_PREPARO`: aquela lista prende o que eu escrevi, esta
 * prende o que eu esqueceria.
 *
 * ## Por que é constante de módulo, e não varredura dentro do `it` (#651)
 *
 * Porque dentro do `it` ela era paga **dentro do relógio da prova**, e o
 * `testTimeout` aqui é o padrão de cinco segundos — o `vitest.config.mts` não o
 * define. O preço não é o disco: é levantar o processo do git, e ele varia com
 * o que mais estiver a correr na máquina. `npm run teste` levanta oitenta e
 * cinco processos ao mesmo tempo, e aí a mesma varredura que passa sozinha
 * estoura o teto.
 *
 * O controle do "depois" estava ao lado o tempo todo: `contagens.test.ts` roda
 * a **mesma** chamada `git ls-files src/texto` no escopo de módulo, e a prova
 * que a consome custa milissegundos. Mesmo diretório, mesmo comando, mesma
 * máquina — a diferença é o lugar onde ele é avaliado.
 *
 * Fica o `git ls-files`, e não um `readdirSync`: a lista sai do índice de
 * propósito, para `export const *_PT` em arquivo não rastreado não contar antes
 * do `git add` (#13).
 */
const PREPARADOS_NO_DIRETORIO: readonly string[] = execSync("git ls-files src/texto", {
  encoding: "utf8",
})
  .split("\n")
  .filter((f) => f.endsWith(".ts") && !f.includes(".test."))
  .flatMap((f) => [...readFileSync(f, "utf8").matchAll(/^export const (\w+_PT)\b/gm)])
  .map((m) => m[1] as string)
  .sort();

/**
 * Os pares termo a termo, lidos das duas tabelas de duas colunas.
 *
 * Linha de três colunas (a tabela do "por que, e não a alternativa") entra na
 * mesma: as duas primeiras colunas são o par, e a terceira é a justificação.
 * A barra e a vírgula separam alternativas — `unidade / unidades` aceita as
 * duas, e `valor apostado, total apostado` também.
 */
const semParentese = (celula: string) =>
  celula
    .replace(/\s*\([^)]*\)\s*/g, " ")
    .split(/\s*[/,]\s*/)
    .map((t) => t.trim())
    .filter(Boolean);

const PARES_DO_GLOSSARIO = GLOSSARIO.split("\n")
  .filter((linha) => linha.startsWith("| ") && !linha.startsWith("| ---"))
  .map((linha) =>
    linha
      .split("|")
      .slice(1, -1)
      .map((c) => c.trim().replace(/\*\*/g, ""))
  )
  .filter(([pt, en]) => pt && en && pt !== "português" && !pt.startsWith("`/"))
  // O parêntese é desambiguador, não parte do termo, e vale para os dois
  // lados: `casa (de apostas)` é "casa", e `average (\`Odd méd.\` → \`Avg. odd\`)`
  // é "average". Sem isto a prova exigia a palavra com o parêntese dentro.
  .map(([pt, en]) => ({
    pt: semParentese(pt).map((t) => t.toLowerCase()),
    en: semParentese(en).map((t) => t.toLowerCase()),
  }))
  .filter(({ pt, en }) => pt.length && en.length);

/**
 * Frases que dois dicionários repetem **de propósito**, e que têm de mudar
 * juntas (#479).
 *
 * O docblock de `painel.ts` escreve o invariante em prosa:
 *
 * > **"Top Sports" e "Top Bookmakers" existem também em `estatisticas.ts`.** Os
 * > mesmos dois títulos, em dois dicionários, para duas telas que mostram a
 * > mesma coisa com profundidades diferentes. Ficam repetidos porque unificar
 * > agora significaria uma seção comum sem terceiro consumidor; **o dia em que
 * > uma mudar, as duas têm de mudar.**
 *
 * Prosa não é mecanismo. Até aqui as quatro palavras batiam porque ninguém lhes
 * mexeu desde a #218, não porque alguma coisa cobrasse que batessem — e quem
 * traduzir as 181 frases do painel teria de lembrar de ir ler duas linhas noutro
 * arquivo.
 *
 * ## O que esta tabela **não** é
 *
 * Não é "frases iguais em dois lugares". O mesmo docblock lista outra
 * repetição e diz o contrário dela: `esportes.linha` e `ranking.linha` escrevem
 * ambas "4 bets · 75.0% win rate", e **não** foram compartilhadas de propósito,
 * porque descrevem sujeitos diferentes — uma modalidade e uma pessoa. Ali a
 * igualdade é coincidência de hoje, e prendê-la seria inventar um invariante que
 * ninguém decidiu.
 *
 * Só entra aqui repetição com decisão escrita de que é a mesma coisa dita duas
 * vezes.
 */
const REPETIDOS = [
  {
    caminho: "esportes.titulo",
    porque: 'o docblock de `painel.ts`: "o dia em que uma mudar, as duas têm de mudar"',
  },
  {
    caminho: "casas.titulo",
    porque: "o par da de cima, decidido na mesma linha",
  },
].map((r) => ({
  ...r,
  entre: [
    { arquivo: "painel.ts", en: textoDoPainel("en"), preparado: "PAINEL_PT" },
    {
      arquivo: "estatisticas.ts",
      en: textoDasEstatisticas("en"),
      preparado: "ESTATISTICAS_PT",
    },
  ],
}));

/** Desce um caminho pontuado por dentro de um dicionário. */
const ler = (raiz: unknown, caminho: string): unknown =>
  caminho
    .split(".")
    .reduce<unknown>(
      (v, k) =>
        v && typeof v === "object" ? (v as Record<string, unknown>)[k] : undefined,
      raiz
    );

describe("as frases que dois dicionários repetem de propósito", () => {
  for (const { caminho, porque, entre } of REPETIDOS) {
    const [a, b] = entre;

    it(`\`${caminho}\` diz o mesmo em ${a.arquivo} e em ${b.arquivo}, em inglês`, () => {
      const daqui = ler(a.en, caminho);
      const dali = ler(b.en, caminho);
      expect(daqui, `${a.arquivo} não tem \`${caminho}\``).toBeTypeOf("string");
      expect(
        daqui,
        `\`${caminho}\` divergiu entre ${a.arquivo} e ${b.arquivo} — ${porque}`
      ).toBe(dali);
    });

    it(`\`${caminho}\` diz o mesmo nos dois, em cada idioma já preparado`, () => {
      // Cresce sozinha. Enquanto só um dos dois dicionários tem português não há
      // dois valores para comparar, e isso é estado legítimo de meio de
      // migração, não defeito — a prova passa sem conferir nada. No dia em que
      // o segundo entrar em `EM_PREPARO`, o par português passa a ser conferido
      // sem ninguém mexer aqui. É o contrário da cerca da #473, que varria um
      // idioma só e ficava verde a dizer coisa errada no dia do segundo.
      const preparados = Object.keys(EM_PREPARO);
      if (!entre.every(({ preparado }) => preparados.includes(preparado))) return;

      const [pa, pb] = entre.map(
        ({ preparado }) => EM_PREPARO[preparado as keyof typeof EM_PREPARO].pt
      );
      expect(
        ler(pa, caminho),
        `\`${caminho}\` divergiu em português entre ${a.arquivo} e ${b.arquivo} — ${porque}`
      ).toBe(ler(pb, caminho));
    });
  }
});

describe("dicionários em preparo", () => {
  it("a lista datilografada bate com o que existe no diretório", () => {
    // Sem isto, traduzir um dicionário e esquecer de o pôr aqui faria a bateria
    // continuar verde — e o dicionário iria ao ar sem nunca ter sido lido por
    // prova nenhuma. É o mesmo raciocínio dos PENDENTES de `caminhos.test.ts`:
    // a lista prende o que eu escrevi, a varredura prende o que eu esqueceria.
    expect(PREPARADOS_NO_DIRETORIO).toEqual(Object.keys(EM_PREPARO).sort());
  });

  it("não guarda desculpa que já não desculpa nada", () => {
    // As duas listas de exceção são o outro lado de `SONDADOS_POR_OUTRA_PROVA`,
    // que já é cobrado dos dois lados desde a #478. Estas não eram, e o buraco
    // apareceu no mesmo dia em que se tapou o primeiro: a #474 trocou o serviço
    // de ajuda do rodapé em português, e as duas entradas que o seguravam —
    // "BeGambleAware" e " · Samaritans 116 123." — ficaram a justificar frase
    // que o site já não escreve. **A bateria inteira continuou verde.**
    //
    // Desculpa obsoleta é pior do que desculpa nenhuma. A linha diz que uma
    // igualdade foi decidida, e quem lê a lista acredita; no dia em que a frase
    // voltar por outro caminho, ela passa sem ninguém reparar que a decisão era
    // de outro tempo e de outro texto.
    //
    // O critério é o das duas provas que consomem as listas: uma entrada é
    // precisa quando algum dicionário em preparo escreve aquela frase **e** ela
    // seria apanhada sem a desculpa — por ser idêntica à inglesa, ou por ter
    // marca de língua inglesa. Nenhuma das duas, e a linha não está a segurar
    // coisa nenhuma.
    const precisam = new Set<string>();
    for (const { pt, en } of Object.values(EM_PREPARO)) {
      const comuns = funcoesPartilhadas(pt, en);
      const inglesas = new Set(frases(en));
      for (const frase of frases(pt, [], "", comuns)) {
        if (!TEM_LETRA.test(frase)) continue;
        if (inglesas.has(frase) || MARCA_INGLESA.test(frase))
          precisam.add(chaveDeExcecao(frase));
      }
    }

    const obsoletas = [...IGUAIS_DE_PROPOSITO, ...NAO_SAO_FRASE]
      .map(([frase]) => frase)
      .filter((frase) => !precisam.has(chaveDeExcecao(frase)));

    expect(
      obsoletas,
      `desculpa que já não desculpa nada — a frase saiu do site, ou deixou de ser idêntica à inglesa:\n- ${obsoletas.map((f) => JSON.stringify(f)).join("\n- ")}`
    ).toEqual([]);
  });

  for (const [nome, { pt, en }] of Object.entries(EM_PREPARO)) {
    describe(nome, () => {
      const comuns = funcoesPartilhadas(pt, en);

      it("não deixou frase em inglês", () => {
        // O tipo cobra a chave; não cobra que a frase mudou de idioma.
        // `{ selo: "Something went wrong" }` passa no molde sem reclamar.
        const desculpas = new Set(
          [...IGUAIS_DE_PROPOSITO, ...NAO_SAO_FRASE].map(([f]) => chaveDeExcecao(f))
        );
        for (const frase of frases(pt, [], "", comuns).filter((f) => TEM_LETRA.test(f))) {
          // Uma frase que a lista de exceções já justifica não é conferida
          // aqui: as duas descrições jurídicas ficaram em inglês de propósito
          // (#451), e é a lista que carrega o motivo.
          if (desculpas.has(chaveDeExcecao(frase))) continue;
          expect(frase, `"${frase}" parece inglês`).not.toMatch(MARCA_INGLESA);
        }
      });

      it("não deixou frase idêntica à inglesa sem motivo escrito", () => {
        // A marca de língua acima não pega rótulo curto — "Try again" não tem
        // artigo nenhum, e passaria. Esta pega, comparando com o irmão inglês.
        const inglesas = new Set(frases(en));
        const desculpas = new Set(
          [...IGUAIS_DE_PROPOSITO, ...NAO_SAO_FRASE].map(([f]) => chaveDeExcecao(f))
        );

        // Junta todas em vez de parar na primeira: um dicionário com seis
        // frases por traduzir dava seis rodadas da bateria, uma por frase. É o
        // mesmo `culpados` que as cercas de `padroes.test.ts` usam.
        const iguais = frases(pt, [], "", comuns).filter(
          (frase) =>
            TEM_LETRA.test(frase) &&
            !desculpas.has(chaveDeExcecao(frase)) &&
            inglesas.has(frase)
        );
        expect(
          iguais,
          `frase igual à inglesa sem motivo escrito — traduza, ou escreva o porquê em IGUAIS_DE_PROPOSITO:\n- ${iguais.join("\n- ")}`
        ).toEqual([]);
      });

      it("não tem montador que a sonda não consiga ler", () => {
        // A sonda chama cada montador com marcas no lugar dos argumentos. Um
        // que não aceite texto — por esperar um objeto, ou outra função — sai
        // da conferência, e sem esta prova sairia em silêncio: a frase lá
        // dentro nunca seria lida por prova nenhuma.
        //
        // Hoje a lista está vazia, e é essa a afirmação que importa: as 34
        // palavras da forma e as 51 da moldura são todas legíveis. No dia em
        // que um montador precisar de argumento que não é texto, esta prova
        // fica vermelha e obriga a escrever como se confere a frase dele.
        const naoSondados: string[] = [];
        frases(pt, naoSondados, "", comuns);
        const declarados = declaradosDe(nome);
        const semDono = naoSondados.filter((c) => !declarados.includes(c));
        expect(
          semDono,
          `montador que a sonda não leu e que ninguém declarou — a frase lá dentro não está a ser conferida por prova nenhuma:\n- ${semDono.join("\n- ")}`
        ).toEqual([]);
      });

      it("não declara coberto um montador que a sonda já lê", () => {
        // O outro lado da lista acima. Declaração que deixou de ser precisa é
        // pior do que declaração nenhuma: diz que outra prova cobre uma frase
        // que esta aqui já cobria, e no dia em que a outra sair ninguém nota.
        const naoSondados: string[] = [];
        frases(pt, naoSondados, "", comuns);
        const sobrando = declaradosDe(nome).filter((c) => !naoSondados.includes(c));
        expect(
          sobrando,
          `declarado como coberto por outra prova, mas a sonda lê-o:\n- ${sobrando.join("\n- ")}`
        ).toEqual([]);
      });

      it("não copia o corpo do montador inglês, aponta para ele (#489)", () => {
        // Função sem palavra nenhuma dentro — só a ordem das peças — não é
        // tradução: é a mesma função. Copiar o corpo cria dois lugares para
        // mudar no dia em que a ordem mudar numa língua só, e nada liga os dois.
        //
        // Quem quiser que a ordem difira entre as línguas escreve corpos
        // **diferentes**, e aí esta prova não diz nada — ela só acusa o mesmo
        // código escrito duas vezes.
        const copias = corposCopiados(pt, en);
        expect(
          copias,
          `montador com o corpo copiado do inglês em vez de apontar para ele:\n- ${copias.join("\n- ")}`
        ).toEqual([]);
      });

      it("não contraria o glossário em termo nenhum", () => {
        // Só compara campo a campo, e só quando o valor inglês **inteiro** é um
        // termo do glossário. "Avg. odd" é termo e tem de virar "Odd méd.";
        // "On the stake of settled bets" é frase, e aí o glossário não manda —
        // manda só que, se alguém escrever o campo inteiro como o termo, use a
        // palavra decidida.
        //
        // ## O que mudou na #499
        //
        // Até ela, esta prova usava uma segunda travessia que devolvia
        // `return []` diante de montador, sem uma linha de porquê. Via 470
        // campos dos 763, e os quatro dicionários com mais prosa eram os mais
        // cegos. Hoje usa a **mesma** travessia da sonda de contagem, então a
        // cobertura das duas é igual por construção.
        //
        // O que isso de fato acrescentou foi medido: as comparações que
        // disparam passaram de 50 para 58, e os oito novos são todos de dentro
        // de montador — `grafico.queda` ("max drawdown "), `calendario.apostas`
        // (" bet" e " bets"), `indicadores.lucro.rodape` ("Result "),
        // `multipla.oddJustaDaSelecao[0]` e `multipla.oddJustaNaLista`
        // ("fair odds "), `cartao.apostas`. Nenhum acendeu: o português já
        // usava a palavra decidida nos oito. O valor está no que passa a
        // reprovar — trocar "maior queda" por "maior tombo" dentro do montador
        // passava nos 132 testes antes, e hoje reprova dizendo o caminho.
        const paresEn = frasesComCaminho(en, [], "", comuns);
        const inglesasPorCaminho = porCaminho(paresEn);
        const contrariados: string[] = [];

        // Guarda no ponto de uso, e não em prova à parte: o agrupamento não pode
        // perder frase. `new Map(pares)` faria o último par calar os anteriores
        // em silêncio, o emparelhamento en↔pt sairia trocado, e **nada**
        // reprovaria — auditei, e passava verde nos 154. A cerca tem de estar
        // onde o dado passa.
        expect(
          [...inglesasPorCaminho.values()].reduce((n, f) => n + f.length, 0),
          "o agrupamento por caminho perdeu frase pelo caminho"
        ).toBe(paresEn.length);

        for (const [caminho, frasesPt] of porCaminho(
          frasesComCaminho(pt, [], "", comuns)
        )) {
          const frasesEn = inglesasPorCaminho.get(caminho);
          if (!frasesEn) continue;
          if (FORA_DO_GLOSSARIO.some((d) => d.caminho === caminho)) continue;

          // Dentro de um montador não há índice estável para emparelhar: as
          // combinações de molde que vingam diferem entre o inglês e o
          // português, e a ordem é a de leitura, não a de significado. Então a
          // comparação é entre **conjuntos** — se o inglês naquele caminho diz
          // um termo do glossário, o português daquele caminho tem de dizer uma
          // das traduções dele. Para campo literal, que tem uma frase só de cada
          // lado, isto é exatamente o que a prova fazia antes.
          const ptNormalizado = frasesPt.map((f) => f.trim().toLowerCase());
          for (const fraseEn of frasesEn) {
            const par = PARES_DO_GLOSSARIO.find((p) =>
              p.en.includes(fraseEn.trim().toLowerCase())
            );
            if (!par) continue;
            if (par.pt.some((t) => ptNormalizado.includes(t))) continue;
            contrariados.push(
              `${caminho}: "${fraseEn}" → "${frasesPt.join('" / "')}", mas o glossário diz "${par.pt.join('" ou "')}"`
            );
          }
        }

        expect(
          contrariados,
          `termo que contraria a tabela de GLOSSARIO.md — ela é a autoridade do projeto desde a #218:\n- ${contrariados.join("\n- ")}`
        ).toEqual([]);
      });

      it("lê dentro de montador, e não só os literais (#499)", () => {
        // A trava contra desfazer a #499 sem querer. Ela compara a travessia de
        // hoje com uma cópia do leitor **anterior** — o que desistia diante de
        // função —, e não com um número datilografado: dicionário cresce, e
        // número escrito apodrece calado.
        //
        // A comparação é `>=` por dicionário, porque oito dos 21 não têm
        // montador nenhum e aí os dois leem o mesmo. Quem cobra o ganho é a
        // prova global logo abaixo deste bloco, que soma os 21.
        expect(
          frasesComCaminho(pt, [], "", comuns).length,
          "a travessia voltou a desistir diante de montador"
        ).toBeGreaterThanOrEqual(soLiteral(pt));
      });

      it("tem exatamente as frases do inglês, nem mais nem menos", () => {
        // O molde já cobra as chaves. Esta conta as FRASES, que é outra coisa:
        // uma tradução que emendou duas frases numa só, ou que deixou um item
        // de lista para trás, passa no tipo e morre aqui.
        expect(frases(pt, [], "", comuns).length).toBe(frases(en, [], "", comuns).length);
      });
    });
  }

  it("o GLOSSARIO lista todas as provas que esta bateria corre (#471)", () => {
    // O glossário é onde este projeto põe decisão de texto, e a #471 pôs lá a
    // convenção do dicionário em preparo. Tabela de documentação apodrece calada:
    // prova nova entra aqui, ninguém se lembra da tabela, e quem for escrever a
    // próxima área da #449 lê uma lista incompleta a anunciar-se completa.
    //
    // Por isso a cobrança é por **nome**, e não por contagem — contagem escrita ao
    // lado de uma tabela apodrece na primeira linha nova, que é a doença que a
    // #513 tirou de treze frases deste repitório.
    // As provas deste arquivo moram em duas profundidades — as por dicionário
    // dentro do laço, as globais um nível acima —, então o recuo não serve de
    // filtro. A primeira versão deste padrão prendia `^ {6}it\(` e achou **zero**;
    // e o `async?` que eu escrevi exigia literalmente "asyn".
    const nomes = [
      ...FONTE_DA_PROVA.matchAll(/^\s+it\("(.+?)",\s*(?:async\s*)?\(/gm),
    ].map(([, nome]) => nome.replace(/\s*\(#[\d, #]+\)$/, ""));

    expect(
      nomes.length,
      "nenhuma prova foi encontrada: o padrão deixou de casar"
    ).toBeGreaterThan(10);

    const ausentes = nomes.filter((nome) => !GLOSSARIO.includes(nome));
    expect(
      ausentes,
      `prova que o \`GLOSSARIO.md\` não lista:\n- ${ausentes.join("\n- ")}`
    ).toEqual([]);
  });

  it("a travessia ganha frases em pelo menos um terço dos dicionários (#499)", () => {
    // A prova por dicionário é `>=`, que sozinha ficaria verde se a travessia
    // voltasse a desistir diante de montador em **todos** eles ao mesmo tempo:
    // `0 >= 0` passa. Esta soma os 21 e exige o ganho de fato, que é o que a
    // #499 entregou.
    //
    // O limiar é fração do total, e não contagem: no dia em que entrar o
    // vigésimo segundo dicionário, um `toBe(13)` ficaria vermelho sem nada ter
    // quebrado. Medido em 17/12/2026, nos dois lados: 13 dos 21 ganham, e o
    // total vai de 470 para 763 frases.
    const comuns = new Set<unknown>();
    const ganharam = Object.values(EM_PREPARO).filter(
      ({ pt }) => frasesComCaminho(pt, [], "", comuns).length > soLiteral(pt)
    );
    const total = Object.values(EM_PREPARO).reduce(
      (n, { pt }) => n + frasesComCaminho(pt, [], "", comuns).length,
      0
    );
    const literais = Object.values(EM_PREPARO).reduce(
      (n, { pt }) => n + soLiteral(pt),
      0
    );

    expect(
      ganharam.length,
      "a travessia deixou de entrar em montador em quase todos os dicionários"
    ).toBeGreaterThan(Object.keys(EM_PREPARO).length / 3);
    expect(total, "a cobertura caiu abaixo da dos literais").toBeGreaterThan(literais);
  });
});
