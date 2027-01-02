import type { CSSProperties } from "react";
import { precisaDeContornoNoClaro } from "@/lib/contraste";
import { chaveDeCasa, monograma } from "@/lib/texto";
import type { Idioma } from "@/lib/caminhos";
import { textoDaForma } from "@/texto/forma";

interface BookieBadgeProps {
  bookie?: string;
  className?: string;
  /**
   * O idioma do rótulo, **por pedido e não por hook** (#467).
   *
   * Obrigatório de propósito: o componente escreve `campoVazio.casa` quando a
   * planilha não informou a casa, e essa palavra muda com o idioma. Um valor
   * padrão aqui faria oito sítios continuarem a compilar verdes imprimindo
   * inglês dentro de página de outro idioma — que é exatamente a classe de
   * defeito que a #467 saiu para matar.
   *
   * Por pedido e não por hook pela mesma razão escrita em `SportBadge`: a
   * leitura acontece **depois** do `return` antecipado da casa não informada, e
   * um `useIdioma()` ali viola `useHookAtTopLevel`. Propriedade também deixa o
   * selo servir tela de servidor sem a empurrar para cliente.
   */
  idioma: Idioma;
}

interface Casa {
  /** Rótulo exibido, na grafia oficial da casa. */
  nome: string;
  bg: string;
  fg: string;
  /** Grafias alternativas que aparecem na planilha. */
  alias?: string[];
  /**
   * Arquivo em /public/casas com a logo da casa, de preferência a negativa.
   *
   * SVG de preferência: medido nas duas primeiras, sai 82% e 37% menor que o
   * PNG depois de arredondar as coordenadas para uma casa decimal, e fica
   * nítido em qualquer densidade de tela. Todo arquivo precisa de viewBox —
   * sem ele o Chrome ainda escala, mas Safari e Firefox recortam a arte.
   *
   * A logo vai direto na pílula colorida, sem círculo branco atrás. O `bg` é
   * a cor da marca quando a arte da casa já separa dela, e uma versão da
   * mesma cor movida em luminosidade quando não separa — matiz e saturação
   * ficam, que é o que mantém a pílula reconhecível. O chão é 4,5:1 contra o
   * ponto da logo que se lê melhor, e quem o cobra é `npm run checar:contraste`,
   * que o CI roda: mede as 137 artes das 136 casas e reprova abaixo do chão
   * (#558) — são 137 e não 136 porque a Cloudbet tem duas. Antes
   * dele o número era prosa no comentário de algumas casas, e nove delas
   * estavam abaixo da promessa sem nada acusar.
   *
   * COMO SE MEDE, porque a régua decide a resposta. À largura fixa de 512 px,
   * e não ao tamanho de desenho, que daria outra resposta em cada tamanho:
   * entre 1x e 12x a mediana mexe 0,07, mas seis casas mexem mais de 0,8 e a
   * Casa de Apostas mexe 8,1.
   * Juntando as cores vizinhas antes de as pesar: sem isso, um balde de
   * antialias com 3% da arte declarava 4,11 numa logo que dá 3,89. E lendo o
   * MELHOR ponto substancial da arte, não o pior — a Casa de Apostas tem a
   * metade escura a 4,3 e a clara a 15,6, e lê-se pela clara.
   *
   * Dez pílulas são claras, e não por descuido. Quatro casas publicam a logo
   * em PRETO, não em negativa — Betfair, Fullt, King Panda e Vai de Bet — e
   * ficam na cor clara da própria marca, onde o contraste vai de 9,9 a 19;
   * num fundo escuro sumiriam. Três misturam preto com uma cor: Aposta Ganha,
   * Bravo e B2X. Nelas as duas metades puxam para lados opostos — o preto pede
   * fundo claro, a cor pede escuro — e não há fundo que sirva as duas: na
   * Aposta Ganha o laranja fica em 2,9 contra branco e nada o salva. Ficam no
   * claro, onde passa a metade que se lê. As outras três — KTO, Betfast e
   * Vbet — têm a logo num tom médio saturado, que contra escuro não sobe de
   * 4,3; contra claro chega a 4,8.
   *
   * Essas três estiveram escuras muito tempo com o comentário a dizer que não
   * havia saída. Havia: só tinham sido medidas contra fundos escuros. Antes de
   * escrever que uma casa não passa, convém varrer os dois lados.
   *
   * Onde o matiz tem mesmo teto, o comentário diz qual é. O magenta da Vbet
   * não passa de 4,9 contra cor nenhuma, porque é a luminância dele que manda;
   * por isso ali o fundo é branco puro, que é onde esse teto está.
   *
   * Quando existe, substitui monograma E nome: a logo já diz quem é.
   */
  logo?: string;
  /** Proporção largura/altura da logo, para reservar o espaço certo. */
  logoRatio?: number;
  /**
   * Arte compacta: o símbolo da marca, sem o letreiro, para telas estreitas.
   *
   * Abaixo de `sm:` a pílula está presa ao teto de 64px, e arte muito comprida
   * perde altura até não se ler — a Cloudbet, a 12,1:1, desenhava 64 × 5px.
   * O piso de altura resolve isso de 640px para cima cedendo largura, mas
   * abaixo disso não há largura a ceder: a linha do cartão é dividida com o
   * nome do jogo (ver o docblock de `ALTURA_MIN_LOGO`).
   *
   * Com o símbolo sozinho, a mesma casa desenha à altura cheia de 15px numa
   * caixa de 44. Resolve a altura E devolve 20,00px de largura ao nome do
   * jogo: a pílula passa de 82,75 para 62,75, medido no feed a 375px.
   *
   * Os 44 são o `LARGURA_MIN_LOGO`, e vale dizer que isso é o PISO da faixa e
   * não o tamanho comum: rodando `caixaDaLogo` sobre os 136 `logoRatio`, 31
   * casas ficam nos 44 e 71 ficam nos 64, que é a moda e a mediana. A pílula
   * da Cloudbet passa a medir como as outras de caixa 44 — no mock, 99play e
   * Esportes da Sorte dão os mesmos 62,75 — e não como a maioria.
   *
   * SÓ UMA DAS SETE CASAS acima de 8:1 tem símbolo separável. Renderizadas as
   * sete em tamanho grande, cada uma sobre o `bg` que o registro lhe dá, só a
   * Cloudbet tem glifo destacado — o sinal de ondas `)))(((` à esquerda do
   * letreiro, com um vão de tinta zero de 8,5 unidades a separá-lo do "C". As
   * outras seis — Aposta Ganha, Bravo, Viva, Esportiva, Campeon e Donos — são
   * letreiro puro, e recortar daria pedaço de palavra. Para essas a arte tem
   * de vir de fora, e é o que falta na #617.
   *
   * O `viewBox` segue a convenção do registro e vai recortado até a arte, o
   * que faz a proporção ser do CONTEÚDO e não do arquivo.
   *
   * Quem escolhe entre as duas é um `<picture>`, e não duas `<img>` com
   * `hidden`: o navegador busca só a que vai desenhar. A casa sem arte
   * compacta continua a desenhar uma `<img>` solta, sem embrulho nenhum.
   */
  logoCompacta?: string;
  /** Proporção largura/altura da arte compacta. */
  logoCompactaRatio?: number;
}

/**
 * Registro das casas usadas pelo grupo.
 *
 * São 136 entradas, e **todas têm logo** desde 21/12/2026: as treze que tinham
 * entrado por monograma receberam a arte que o dono do projeto enviou, e a
 * Superboom entrou com ela. "Casas cadastradas" e "casas com arte" voltaram a
 * ser o mesmo número.
 *
 * O caminho do monograma CONTINUA no componente, e de propósito: é por onde
 * sai a próxima casa que apareça sem arte, e isso acontece quase todo mês. Ele
 * está hoje sem nenhum habitante, o que é um buraco silencioso à espera de
 * acontecer — por isso `BookieBadge.test.ts` afirma essa contagem em voz alta,
 * e reprova quando ela muda, para obrigar a medir as DUAS superfícies dele.
 *
 * Dezassete dessas logos são `webp`, não `svg`. Em quinze delas foi de
 * propósito: nenhuma das quinze casas publica arte vetorial em lado nenhum que
 * se possa ler — foi procurado, origem a origem, e na Golbet a resposta veio do
 * próprio servidor dela, que serve o logotipo em `webp`. Reduzidas a 96px de
 * altura pesam em média 9,8 KB, menos do que a média das `svg` (13,8 KB,
 * medida nas 116 de então).
 *
 * As outras duas são a Bullsw e a Bota Ficha, da #656, e nelas a busca por
 * vetor **não foi feita**: o formato é o que o dono do projeto enviou. Fica
 * dito para que ninguém leia o parágrafo de cima como se as cobrisse — se
 * alguma das duas publicar `svg`, trocar é ganho e não há nada a desfazer.
 *
 * O `bg` de cada uma deixou de ser enfeite e virou o fundo sobre o qual a logo
 * precisa ser lida: as marcadas com "cor da marca" são as em que a cor real da
 * casa já dá esse contraste; nas demais é uma versão escurecida do mesmo matiz.
 * Trocar qualquer uma é editar um hex aqui, mas vale medir a logo por cima
 * antes.
 *
 * ## Os comentários dizem por quê, e não quanto
 *
 * Quem dá o número é `npm run checar:contraste`, que rasteriza as artes e
 * reprova abaixo de 4,5:1. Os comentários daqui guardam a razão da escolha —
 * que cor era o problema, que parte da logo sumia, o que o fundo novo resolve
 * — e mais nada.
 *
 * Até 24/12/2026 eles davam 181 números, cor a cor, em 90 casas. Nenhum
 * tinha medidor: a trava olha só o MELHOR ponto de cada arte, que é o que
 * decide a aprovação, então número sobre cor que não é a melhor passa ao lado
 * dela. Não é hipótese — dos dois que a régua sabia desmentir, os DOIS estavam
 * errados, e para lados opostos: a Betfair dizia 10,9 e media 9,92; a Vai de
 * Bet dizia 9,5 e media 10,46. Por isso não se presume a direção do erro, e
 * por isso os números saíram em vez de serem corrigidos (#570).
 *
 * O que ficou foi o que a trava NÃO vê: quando uma cor da arte fica abaixo do
 * chão e a casa entrou mesmo assim, isso está escrito em palavras na entrada
 * dela. É o único registro desse ponto fraco — a trava aprova pelo melhor
 * ponto e não diz nada do resto.
 *
 * A busca é por nome EXATO normalizado, não por substring: com quase cem
 * casas, "Ona" casaria dentro de "Betnacional" e "Loto" dentro de "Lottoland".
 *
 * O `fg` é reserva, e hoje não desenha: a logo substitui monograma e nome, e
 * não há entrada sem arte. Já desenhou — o registro teve casas de monograma até
 * 07/09/2026 —, e volta a desenhar na próxima que entre sem `.svg`. Até
 * 23/12/2026 este parágrafo dizia que desenhava "com a 99play", que só entrou no
 * registro a 21/12/2026, e entrou já com `logo`: a frase era falsa no dia em que
 * foi escrita (#583).
 *
 * O que reprova hoje é a contagem, não a medida. O `BookieBadge.test.ts` afirma
 * em voz alta que nenhuma entrada está sem `logo`, e é essa a trava que impede o
 * buraco de abrir calado; a trava das duas réguas vive ao lado dela, mas
 * percorre lista vazia até essa casa entrar. O que vem a seguir é por isso
 * contrato, e não medição em curso — quando o `fg` voltar a desenhar, escreve
 * duas coisas, com chão de 4,5:1 nas duas por serem texto pequeno:
 *
 *   1. o NOME, 10,5px bold, sobre o `bg`;
 *   2. as INICIAIS, 8,5px black, sobre o círculo — que é
 *      `rgba(255,255,255,0.22)` composto POR CIMA do `bg`.
 *
 * A segunda é a apertada, e é contraintuitiva: 22% de branco clareia o fundo, e
 * com `fg` branco o contraste CAI. O lilás da Vupi passa o nome a 5,0 e reprova
 * as iniciais a 3,4; o laranja da Warrior, 4,8 e 3,6. **Fundo que serve a uma
 * logo não serve a um monograma**, e nada dizia isso até a #553. Quem for
 * cadastrar casa sem arte mede as duas, e cada uma tem o seu medidor:
 *
 * - o NOME tem dois medidores, e hoje nenhum deles vê desenho. A trava de
 *   `BookieBadge.test.ts` faz a conta sobre o hex de toda entrada sem `logo`, e
 *   essa lista está vazia. A varredura de tela do `e2e/tema.spec.ts` mede o que
 *   o Chromium pintou, e chegou a cobrir a pílula de monograma em cinco
 *   superfícies — Painel, Apostas, o detalhe da aposta, Estatísticas e o
 *   diálogo de casas — nas duas temáticas: foi de 13 a 21/12/2026, enquanto a
 *   99play esteve no mock sem arquivo de logo, e `src/lib/data.ts` guarda o
 *   registro dessa janela e de por que ela acabou. Medido ali, baixando o azul
 *   de propósito: as três réguas devolveram 4,48, dígito a dígito.
 * - as INICIAIS só a trava de unidade mede. O círculo é `aria-hidden`, e a
 *   varredura de tela pula `[aria-hidden='true']` de propósito, para não contar
 *   algarismo de enfeite do NumberFlow — está dito no docblock dela. Ponto
 *   cego conhecido, coberto do outro lado: as iniciais continuam a ser texto
 *   que se lê na tela, mesmo não existindo para o leitor.
 *
 * Ao trocar um `bg`, mexa no `fg` junto: fundo claro pede texto escuro.
 */
const CASAS: Casa[] = [
  {
    nome: "4play",
    // Fundo escurecido de propósito. A logo tem um triângulo no mesmo vermelho
    // da marca: sobre o #FF2442 original ele sumia, e "4 Play.bet" ficava com um
    // buraco no meio. Este preto avermelhado separa o triângulo e o branco.
    bg: "#1A0A10",
    fg: "#FFFFFF",
    logo: "4play.svg",
    logoRatio: 300 / 120,
  },
  {
    nome: "4win",
    bg: "#3D1A06",
    fg: "#FFFFFF",
    logo: "4win.svg",
    logoRatio: 156 / 62,
  },
  {
    nome: "7Games",
    bg: "#0A2E12",
    fg: "#FFFFFF",
    logo: "7games.svg",
    logoRatio: 500 / 158,
  }, // cor da marca
  {
    nome: "7K Bet",
    bg: "#26330F",
    fg: "#FFFFFF",
    alias: ["7K"],
    logo: "7k.svg",
    logoRatio: 65 / 34,
  },
  {
    nome: "99play",
    // O azul é o `--theme-primary: #1b75e2` que a própria página declara,
    // escurecido para 65%. Era este fundo já quando a casa entrou por
    // monograma, e continua a servir: a arte dela é letreiro branco puro, e
    // aqui ele se lê.
    //
    // A armadilha que custou tempo duas vezes: `99play.xin/images/logo.svg`
    // responde 200 e abre — e NÃO é a marca da casa. É arte do modelo branco
    // da plataforma; renderizada, o letreiro lá dentro diz "Vera.bet", e o
    // `logo.png` ao lado diz "ZEUS". Código 200 aqui não quer dizer "achei a
    // logo". A arte verdadeira veio do dono do projeto.
    bg: "#124C93",
    fg: "#FFFFFF",
    logo: "99play.webp",
    logoRatio: 230 / 96,
  },
  {
    nome: "Aposta Ganha",
    bg: "#FFF3EE",
    fg: "#16131F",
    logo: "aposta-ganha.svg",
    logoRatio: 757 / 68,
  }, // cor da marca
  {
    nome: "Aposta Tudo",
    bg: "#280AA3",
    fg: "#FFFFFF",
    logo: "aposta-tudo.svg",
    logoRatio: 263 / 65,
  },
  {
    nome: "Aposta1",
    bg: "#0F2E0D",
    fg: "#FFFFFF",
    logo: "aposta1.svg",
    logoRatio: 120 / 120,
  },
  {
    nome: "Apostou",
    bg: "#172448",
    fg: "#FFFFFF",
    logo: "apostou.svg",
    logoRatio: 291 / 58,
  },
  {
    nome: "B2X",
    // "B2" e "BET" são pretos e só o "X" é verde-limão: no roxo do registro o
    // preto ficava borrado, e num fundo escuro ele sumiria de vez. No branco
    // leem-se o preto e o limão. Um lilás claro pareceria mais com o site, mas
    // a página já é lilás clara — a pílula desapareceria nela, e o limão
    // cairia abaixo do mínimo.
    bg: "#FFFFFF",
    fg: "#16131F",
    logo: "b2x.svg",
    logoRatio: 353.9 / 78.3,
  },
  {
    nome: "Band",
    // No azul original 59% da logo sumia: o "BET" é azul e encostava no
    // fundo. Escurecido, 0%.
    bg: "#00111E",
    fg: "#FFFFFF",
    logo: "band.svg",
    logoRatio: 422 / 64,
  },
  {
    nome: "Bateu",
    bg: "#570433",
    fg: "#FFFFFF",
    logo: "bateu.svg",
    logoRatio: 208 / 46,
  },
  {
    nome: "Bet MGM",
    // O dourado #B19661 do registro era quase o mesmo tom do leão e das letras
    // da marca: 63% da logo sumia, sem contraste nenhum. Este marrom escuro
    // devolve o leão e as letras.
    bg: "#191409",
    fg: "#FFFFFF",
    alias: ["BetMGM"],
    logo: "bet-mgm.svg",
    logoRatio: 99.8 / 48.3,
  },
  {
    nome: "Bet365",
    bg: "#007B40",
    fg: "#FFDF1B",
    logo: "bet365.svg",
    logoRatio: 800 / 178,
  },
  {
    nome: "Betaki",
    // Verde-limão sobre verde-limão: a logo sumia inteira. Escurecido, aparece.
    bg: "#3A560B",
    fg: "#FFFFFF",
    logo: "betaki.svg",
    logoRatio: 467.3 / 165.1,
  },
  {
    nome: "Betako",
    // Casa distinta da Betaro, apesar do nome vizinho: rótulos de navegação e
    // tipografia diferentes, e uma recoloração não reescreve rótulos.
    //
    // Fica registrado o que a busca por arte encontrou, porque muda a leitura
    // da casa: betako.bet é uma landing em WordPress, e o botão de cadastro
    // dela sai por um redirecionador de afiliado e vai parar em betarobet.com.
    // A contagem da planilha é por nome, e o nome que ela traz é Betako.
    //
    // O laranja é o do cabeçalho dela, escurecido 24%: a arte é letreiro
    // branco puro, e sobre o laranja vivo ele não passava. Aqui passa.
    bg: "#B23A1C",
    fg: "#FFFFFF",
    logo: "betako.webp",
    logoRatio: 384 / 88,
  },
  {
    nome: "Betano",
    // A logo é a negativa branca, e o laranja da marca não lhe bastava. Este
    // laranja mais escuro resolve sem sair do matiz da casa.
    //
    // Parou um degrau abaixo do mínimo que passava: no degrau exato ficava
    // colado ao fundo da Ultra, e o eixo deste matiz passa mesmo por cima
    // dela. Aqui a distância é a mesma que Band e Tivo já tinham uma da outra,
    // sem que isso incomodasse ninguém.
    bg: "#C93000",
    fg: "#16131F",
    logo: "betano.svg",
    logoRatio: 775 / 169,
  },
  {
    nome: "Betao",
    bg: "#0F2425",
    fg: "#FFFFFF",
    alias: ["Betão"],
    logo: "betao.svg",
    logoRatio: 145 / 42,
  },
  {
    nome: "Betaro",
    // Conferida de propósito contra as vizinhas: não é erro de digitação de
    // "Betao" nem de "Betano". Tem sítio próprio, logo própria, e o `<title>`
    // dentro do SVG diz "Betaro".
    //
    // A arte é só o nome em branco, 100% dos pixels opacos, então o fundo faz
    // todo o trabalho. O vermelho que a casa declara em `--theme-primary`,
    // #DB3409, já passava; um degrau mais escuro dá folga sem sair do matiz.
    //
    // A casa declara um SEGUNDO token, `--betaro-brand: #FD3C00`, e é esse que
    // pinta o cabeçalho dela. Não é esse que está aqui, de propósito: levado
    // ao contraste mínimo ele cai em #D73300, perto demais do fundo da
    // Warrior — raspava no chão que o registro tolera hoje. Pelo token da
    // plataforma a pílula fica longe da Warrior e da Betano. Não trocar sem
    // medir as duas distâncias outra vez.
    bg: "#C92F08",
    fg: "#FFFFFF",
    logo: "betaro.svg",
    logoRatio: 187.27 / 40.364,
  },
  {
    nome: "Betboo",
    bg: "#CA3B1B",
    fg: "#FFFFFF",
    logo: "betboo.svg",
    logoRatio: 141 / 21,
  },
  {
    nome: "BetBoom",
    bg: "#B91C1C",
    fg: "#FFFFFF",
    logo: "betboom.svg",
    logoRatio: 134 / 23,
  },
  {
    nome: "BetBra",
    bg: "#022104",
    fg: "#16131F",
    logo: "betbra.svg",
    logoRatio: 170 / 43,
  },
  {
    nome: "BETesporte",
    bg: "#1D2F72",
    fg: "#FFFFFF",
    alias: ["Betesporte"],
    logo: "betesporte.svg",
    logoRatio: 764.5 / 155.2,
  },
  {
    nome: "Betfair",
    // A logo da Betfair é preta, não negativa. Sobre o dourado antigo saía
    // embaçada; este é o amarelo oficial da casa, e é o par de cores que a
    // própria Betfair usa.
    bg: "#FFB80C",
    fg: "#16131F",
    logo: "betfair.svg",
    logoRatio: 709.7 / 123.2,
  },
  {
    nome: "Betfast",
    // A logo é vermelha e o fundo era o mesmo vermelho: sem contraste nenhum,
    // a pílula ficava vazia. O quase-preto que veio a seguir não bastou, e nem
    // o preto puro bastaria: este vermelho é um tom médio e tem teto baixo
    // contra escuro. Contra claro sobe, e neste branco-rosado passa.
    //
    // Se a casa publica negativa, não dá para saber daqui: betfast.io devolve
    // 403 a tudo o que não seja navegador de pessoa, e betfast.bet.br foi para
    // a página de bloqueio do governo. Se um dia abrir, vale ver o rodapé.
    bg: "#FDF5F6",
    fg: "#16131F",
    logo: "betfast.svg",
    logoRatio: 201.6 / 38.4,
  },
  {
    nome: "Betnacional",
    // Sobre o amarelo #FCC135 nem o branco da marca se salvava. Neste marrom
    // escuro ele se lê.
    bg: "#372701",
    fg: "#FFFFFF",
    logo: "betnacional.svg",
    logoRatio: 153.5 / 29.2,
  },
  {
    nome: "Betou",
    bg: "#062B45",
    fg: "#FFFFFF",
    logo: "betou.svg",
    logoRatio: 196.8 / 32,
  },
  {
    nome: "Betpix",
    // Amarelo sobre amarelo: 100% da logo sumia. Escurecido, ela aparece.
    bg: "#675713",
    fg: "#FFFFFF",
    // Mesma marca, decidido pelo dono do site (#163). Uma string basta:
    // `chaveDeCasa` tira caixa e TODO espaço, então "BetPix365", "betpix365",
    // "BETPIX365", "BetPix 365" e "Bet Pix 365" caem todas em `betpix365`.
    alias: ["BetPix365"],
    logo: "betpix.svg",
    logoRatio: 200.8 / 38.4,
  },
  {
    nome: "BetPonto",
    bg: "#2A1545",
    fg: "#FFFFFF",
    logo: "betponto.svg",
    logoRatio: 114.2 / 34,
  },
  {
    nome: "BetRebels",
    // Arte enviada pelo dono do projeto. O sítio da casa pede que robôs não o
    // leiam, e eu respeito isso — por isso esta entrada só existe porque a
    // arte veio por fora.
    //
    // Pílula clara, e não escura, porque a arte é tricolor: vermelho 39,5%,
    // PRETO 37,1% e branco 14,7%. Sobre fundo escuro a metade preta
    // desaparece; sobre branco leem-se duas das três, o preto e o vermelho.
    //
    // O branco puro já é o fundo da B2X, da Bravo e da Vbet. Aqui isso não
    // incomoda: em pílula com arte quem distingue as casas é a arte, não o
    // fundo — o fundo só precisa deixar a arte ler-se.
    bg: "#FFFFFF",
    fg: "#16131F",
    logo: "betrebels.svg",
    logoRatio: 616.211 / 249.811,
  },
  {
    nome: "Betsson",
    // Laranja sobre o mesmo laranja: a logo sumia. Este marrom queimado a devolve.
    bg: "#3E1D07",
    fg: "#FFFFFF",
    logo: "betsson.svg",
    logoRatio: 126.5 / 24.3,
  },
  {
    nome: "Betsul",
    bg: "#7329C9",
    fg: "#FFFFFF",
    logo: "betsul.svg",
    logoRatio: 74.8 / 23.8,
  },
  {
    nome: "Betvip",
    bg: "#035E01",
    fg: "#FFFFFF",
    logo: "betvip.svg",
    logoRatio: 98.3 / 36.2,
  },
  {
    nome: "Bingo em Casa",
    // A casa que destapou o buraco do monograma: sem "em" na lista de
    // palavras ignoradas, as iniciais dela saíam "BE" em vez de "BC". O
    // monograma já não se usa aqui, mas a correção ficou e a regra é da
    // função, não da entrada.
    //
    // A arte veio do dono do projeto como recorte de tela, com o fundo escuro
    // do sítio pintado dentro. Esse fundo era liso (#1E1E1E), por isso foi
    // recortado por distância de cor e a tinta aparada — 70% dos pixels
    // saíram, e o que ficou tem borda limpa.
    //
    // Vermelho da ficha escurecido 55%. Nem toda a tinta passa o mínimo (a
    // ficha tem cinzentos próprios, que são sombra), mas o melhor ponto é o
    // letreiro branco.
    bg: "#550D0D",
    fg: "#FFFFFF",
    logo: "bingo-em-casa.webp",
    logoRatio: 144 / 59,
  },
  {
    nome: "Bingo Plus",
    bg: "#21093D",
    fg: "#FFFFFF",
    logo: "bingo-plus.svg",
    logoRatio: 173.5 / 34.5,
  },
  {
    nome: "Bolsa de Aposta",
    // O verde da marca encostava no verde do fundo e comia 37% da logo.
    // Escurecido, ela volta inteira.
    bg: "#183522",
    fg: "#FFFFFF",
    alias: ["Bolsa de Apostas"],
    logo: "bolsa-de-aposta.svg",
    logoRatio: 124.8 / 42.7,
  },
  {
    nome: "Bota Ficha",
    // A arte traz plano preto próprio, como a Copa Win: o `bg` é a cor desse
    // plano, senão a logo vira adesivo colado sobre outra cor.
    bg: "#121314",
    fg: "#FFFFFF",
    logo: "bota-ficha.webp",
    logoRatio: 116 / 57,
  },
  {
    nome: "Br365",
    // Amarelo da arte (#FDDC1F) escurecido 74%. Sobre o amarelo vivo o "365"
    // desaparecia; aqui as duas metades do letreiro, a branca e a amarela,
    // leem-se.
    bg: "#423908",
    fg: "#FFFFFF",
    logo: "br365.webp",
    logoRatio: 248 / 63,
  },
  {
    nome: "Br4",
    bg: "#0D162D",
    fg: "#FFFFFF",
    logo: "br4.svg",
    logoRatio: 218 / 37.7,
  },
  {
    nome: "Brasil Bet",
    // Amarelo sobre amarelo: some inteira. Este ocre escuro a devolve.
    bg: "#685C0C",
    fg: "#FFFFFF",
    logo: "brasil-bet.svg",
    logoRatio: 176.5 / 45.7,
  },
  {
    nome: "Brasil da Sorte",
    // Metade da logo é o mesmo verde do fundo. Escurecido, essa metade aparece.
    bg: "#094327",
    fg: "#FFFFFF",
    logo: "brasil-da-sorte.svg",
    logoRatio: 116.3 / 37.7,
  },
  {
    nome: "Bravo",
    // Única clara do lote: a marca é "BRAVO." em preto com "BET" em vermelho.
    // Em fundo escuro some o preto, em fundo vermelho some o BET — no branco
    // os dois passam.
    bg: "#FFFFFF",
    fg: "#16131F",
    logo: "bravo.svg",
    logoRatio: 357.4 / 32.2,
  },
  {
    nome: "BrBet",
    // Verde sobre verde comia 41% da logo. Escurecido, ela aparece inteira.
    bg: "#06320E",
    fg: "#FFFFFF",
    logo: "brbet.svg",
    logoRatio: 130.2 / 46.7,
  },
  {
    nome: "Brx",
    // Verde sobre verde comia 42%. Escurecido, a logo aparece inteira.
    bg: "#14432E",
    fg: "#FFFFFF",
    logo: "brx.svg",
    logoRatio: 65.7 / 50.7,
  },
  {
    nome: "Buffalos",
    bg: "#2A2540",
    fg: "#FFFFFF",
    logo: "buffalos.svg",
    logoRatio: 243.7 / 37.1,
  },
  {
    nome: "Bulls",
    // Verde neon sobre verde neon: a logo sumia no fundo. Escurecido, ela aparece.
    bg: "#0D6E3B",
    fg: "#FFFFFF",
    logo: "bulls.svg",
    logoRatio: 172.5 / 40.7,
  },
  {
    // Outra casa, não a Bulls de cima: o letreiro é quase igual e a arte não
    // é. A planilha escreve as duas, e é pelo nome que a pílula casa.
    nome: "Bullsw",
    bg: "#120A04",
    fg: "#FFFFFF",
    logo: "bullsw.webp",
    logoRatio: 478 / 148,
  },
  {
    nome: "Campeon",
    // Havia duas marcas com este nome, e a escolha importa: a campeonbet.com
    // já servia página de encerramento em agosto de 2026, com o último
    // instantâneo bom de setembro de 2025. Em novembro e dezembro não havia
    // lá o que apostar. Esta é a campeon.bet, viva e em português.
    //
    // A arte é branco (67,5%) com o verde-limão da marca (32,5%). Sobre o
    // próprio limão o branco quase sumia, e nenhum tom claro serve: o fundo é
    // um tom muito escuro do mesmo matiz, e aí passam o branco e o limão.
    //
    // O `viewBox` vinha com 47,4% de sobra vertical. Recortado, senão a
    // proporção declarada mentiria e a pílula reservaria o espaço errado.
    bg: "#161D00",
    fg: "#FFFFFF",
    logo: "campeon.svg",
    logoRatio: 193.905 / 23.138,
  },
  {
    nome: "Capita10",
    // ARMADILHA, e já apanhou duas buscas: o CSS inline do sítio declara
    // `--color-primary: #FF4A00`, que é o tema genérico da plataforma de
    // marca branca e NÃO a cor desta casa.
    //
    // A arte isolada está em assets-storage.techappservice.com, que não tem
    // `robots.txt` — ausência é permissão, e foi conferido antes de se usar
    // byte nenhum. É a versão para fundo escuro: "Capita" em branco e "10"
    // em lima. Sobre o lima vivo o "Capita" sumia; escurecido 74%, leem-se
    // os dois.
    bg: "#303E00",
    fg: "#FFFFFF",
    logo: "capita10.webp",
    logoRatio: 270 / 52,
  },
  {
    nome: "Casa de Apostas",
    // O vermelho da marca sumia no vermelho do fundo. A arte tem três cores
    // em pesos quase iguais: branco-gelo, verde e vermelho. Lê-se pelo
    // branco, que é o que mais se separa deste fundo — é o exemplo que o
    // docblock do campo usa.
    bg: "#2F0406",
    fg: "#FFFFFF",
    alias: ["Casa de Aposta"],
    logo: "casa-de-apostas.svg",
    logoRatio: 109.3 / 38.2,
  },
  {
    nome: "Cassino",
    // O azul da marca era o mesmo do losango da logo: o símbolo sumia e sobrava
    // só "CASSINO". Neste azul-noite o losango volta a aparecer, com o branco.
    bg: "#0A1D2E",
    fg: "#FFFFFF",
    logo: "cassino.svg",
    logoRatio: 213.9 / 37.3,
  },
  {
    nome: "CBEsporte",
    // Logo branca sobre o ciano claro da marca: ilegível. Escurecido, o ciano
    // devolve a leitura.
    bg: "#08475E",
    fg: "#FFFFFF",
    logo: "cb-esportes.svg",
    logoRatio: 192.6 / 38.3,
  },
  {
    nome: "Cloudbet",
    // O roxo e o laranja saem do arquivo oficial que a casa publica, e ali a
    // arte já se lê sobre o fundo.
    bg: "#2E072F",
    fg: "#FFFFFF",
    logo: "cloudbet.svg",
    logoRatio: 774.4 / 64,
    // O sinal de ondas, recortado do mesmo arquivo. A tinta do "C" começa em
    // x=140,994 — sai da própria curva, `C218.993 ... 188.523 0h-14.66c-19.008
    // 0-32.869 ...`, porque 188,523 − 14,66 − 32,869 = 140,994 — e a do
    // símbolo acaba por volta de 132,5. O corte vai a 132,5 (0,4 + 132,1), que
    // é dentro do vão e rente ao fim do símbolo.
    logoCompacta: "cloudbet-compacta.svg",
    logoCompactaRatio: 132.1 / 64,
  }, // cor da marca
  {
    nome: "Copa Win",
    // Casa que a busca deu como inexistente três vezes, e agora sabe-se
    // porquê: procurava-se pelo nome da planilha, e o letreiro desenhado diz
    // "COPAWIN". A arte veio do dono do projeto.
    //
    // Fundo neutro quase preto, e é escolha, não falta de cor: a arte traz
    // plano próprio preto, e o que se quer é que esse plano se funda no fundo
    // da pílula. Medir "a cor mais pesada da arte" aqui mede o plano contra si
    // mesmo e dá perto de 1, que não diz nada sobre a tinta.
    //
    // Esta casa é a razão de `checar-contraste.mjs` tirar da conta as cores
    // coladas ao `bg`: ela foi a única das 131 de então em que essa regra mexeu, e pô-la
    // no número que a tinta real dá. O número está lá, não aqui — comentário
    // que repete medição é comentário que apodrece (#558).
    bg: "#06090E",
    fg: "#FFFFFF",
    logo: "copa-win.webp",
    logoRatio: 302 / 96,
  },
  {
    nome: "Donald",
    // Verde só um tom mais escuro que o da marca, e o bastante: o branco não
    // passava, agora passa.
    bg: "#047F58",
    fg: "#FFFFFF",
    logo: "donald.svg",
    logoRatio: 156.5 / 36.3,
  },
  {
    nome: "Donos",
    // "DonosDa" é laranja e o fundo era o mesmo laranja: 65% da logo sumia.
    // Escurecido, a parte laranja volta.
    bg: "#4D1900",
    fg: "#FFFFFF",
    logo: "donos.svg",
    logoRatio: 213.9 / 26.7,
  },
  {
    nome: "Esportes da Sorte",
    bg: "#02003A", // cor da marca
    fg: "#FFFFFF",
    alias: ["Esporte da Sorte"],
    logo: "esportes-da-sorte.svg",
    logoRatio: 188.5 / 65.5,
  },
  {
    nome: "Esportiva",
    // Laranja um tom mais fechado: sem isso o branco não passava.
    bg: "#D32F00",
    fg: "#FFFFFF",
    logo: "esportiva.svg",
    logoRatio: 230.9 / 23.5,
  },
  {
    nome: "Estrela",
    // O bege da marca engolia a estrela dourada da logo, sem sobrar contraste
    // nenhum. Neste marrom escuro ela aparece.
    bg: "#47351A",
    fg: "#FFFFFF",
    logo: "estrela.svg",
    logoRatio: 196.8 / 33,
  },
  {
    nome: "EVip",
    bg: "#312E81",
    fg: "#FFFFFF",
    logo: "e-vip.svg",
    logoRatio: 205 / 30.9,
  },
  {
    nome: "Evo365",
    // ATENÇÃO À GRAFIA: a planilha escreve "Evo365", e é esse o nome que fica
    // aqui, mas o letreiro desenhado na arte diz "EVOBET". Não é engano de
    // arquivo — foi assim que o dono a enviou. Se um dia a planilha passar a
    // escrever "EvoBet", é alias que se acrescenta, não nome que se troca.
    //
    // Fundo escuro: a arte tem plano próprio azul-escuro (#0A1B29, 43,4%) com
    // branco e verde-limão por cima. Em pílula clara o plano lê-se mas o
    // branco some; em escura leem-se o branco e o limão. O tom escolhido fica
    // mais escuro que o plano da arte de propósito, para o plano não se
    // dissolver no fundo.
    bg: "#0A1118",
    fg: "#FFFFFF",
    logo: "evo365.svg",
    logoRatio: 179.648 / 44.088,
  },
  {
    nome: "F12",
    // Verde-limão sobre verde-limão: o "12" sumia. Escurecido, aparece.
    bg: "#235700",
    fg: "#FFFFFF",
    logo: "f12.svg",
    logoRatio: 148.3 / 39,
  },
  {
    nome: "Falcons",
    // Fica no roxo da marca: as letras brancas saltam, a águia dourada menos.
    // O contorno escuro das letras encosta no fundo, mas é detalhe interno —
    // quem desenha a silhueta é o branco.
    bg: "#130138",
    fg: "#FFFFFF",
    logo: "falcons.svg",
    logoRatio: 137.2 / 35,
  },
  {
    nome: "Faz1",
    // Logo branca sobre o amarelo da marca: quase invisível. Escurecido, lê-se.
    bg: "#6F5401",
    fg: "#FFFFFF",
    logo: "faz1.svg",
    logoRatio: 171.7 / 42.7,
  },
  {
    nome: "Finta",
    // A primeira busca deu esta casa como inexistente, e estava errada. O
    // sítio dela pede para robôs não o lerem, mas o portal de parceiros é
    // OUTRA origem, sem essa restrição, e é de lá que vem esta arte — robots
    // vale por origem, não por marca.
    //
    // A casa publica as duas variantes, clara e escura. Aqui entra a escura,
    // porque se lê sobre o azul da marca sem lhe mexer; a clara obrigaria a
    // escurecer o azul em 31% para passar.
    //
    // Que a arte é mesmo desta casa, e não do modelo branco: o CSS do portal
    // declara um único `data-brand`, "finta", e há só duas referências a
    // `logo-*.svg`, ambas dela.
    bg: "#4FA8F7",
    fg: "#16131F",
    logo: "finta.svg",
    logoRatio: 2205.201 / 876.241,
  },
  {
    nome: "Fla / Ganhei",
    // Amarelo sobre amarelo: a logo sumia inteira. Escurecido, volta.
    bg: "#705F00",
    fg: "#FFFFFF",
    alias: ["Fla/Ganhei", "Fla Ganhei", "Ganhei"],
    logo: "ganhei.svg",
    logoRatio: 98.3 / 35.3,
  },
  {
    nome: "Forra",
    // Ciano da arte escurecido 74%. Sobre o ciano vivo o "Bet" do letreiro
    // perdia-se no fundo; aqui as três cores da arte passam.
    bg: "#013A40",
    fg: "#FFFFFF",
    logo: "forra.webp",
    logoRatio: 220 / 96,
  },
  {
    nome: "Fullt",
    // Fica no amarelo da marca: a logo da Fullt é preta, não negativa, e aqui
    // se lê. Num fundo escuro ela desapareceria.
    bg: "#FDB80F",
    fg: "#16131F",
    logo: "fullt.svg",
    logoRatio: 143 / 19,
  },
  {
    nome: "Futamina",
    // A única das dezassete que leva pílula CLARA, e por uma razão de desenho:
    // o letreiro é metade preto ("FUTA", 34,1% dos pixels) e metade laranja
    // ("MINA", 60,3%). Sobre fundo escuro a metade preta desaparece; sobre
    // claro leem-se as duas: o preto com folga, e o laranja sem chegar ao
    // piso, mas bem visível por ser cor saturada contra quase-branco.
    //
    // O laranja medido na arte, #FE5B00, bate com o que a página da casa
    // declarava. Duas origens independentes, mesmo valor.
    bg: "#FFEBE0",
    fg: "#16131F",
    logo: "futamina.webp",
    logoRatio: 384 / 69,
  },
  {
    nome: "Galera",
    bg: "#000A17",
    fg: "#FFFFFF",
    logo: "galera.svg",
    logoRatio: 277.1 / 57.1,
  },
  {
    nome: "Ginga",
    // Amarelo sobre amarelo: contraste nenhum. Escurecido, lê-se.
    bg: "#756900",
    fg: "#FFFFFF",
    logo: "ginga.svg",
    logoRatio: 158 / 39.2,
  },
  {
    nome: "Giro Certo",
    // Verde da arte escurecido 74%. O sítio da casa pede que robôs de leitura
    // automática não o leiam, por isso nem a cor nem a arte podiam sair de
    // lá: vieram do dono do projeto. As quatro cores da arte passam.
    bg: "#013D20",
    fg: "#FFFFFF",
    logo: "giro-certo.webp",
    logoRatio: 384 / 73,
  },
  {
    nome: "Girobet",
    // A arte é negativa, de duas tintas — "Giro" em quase branco e "Bet" mais o
    // símbolo no lima da marca — e não traz plano próprio, então este `bg` é
    // escolha e não transcrição. É o próprio lima descido em luminosidade, com
    // matiz e saturação no lugar: contra um lima mais claro as duas tintas
    // passam no número e mesmo assim o letreiro verde encosta no fundo, porque
    // são a mesma cor. Quem dá o número é `npm run checar:contraste`.
    bg: "#232F03",
    fg: "#FFFFFF",
    logo: "girobet.webp",
    logoRatio: 441 / 96,
  },
  {
    nome: "Gol de Bet",
    // Logo branca sobre o amarelo da marca: sumia. Escurecido, lê-se.
    bg: "#846B02",
    fg: "#FFFFFF",
    alias: ["GoldeBet"],
    logo: "gol-de-bet.svg",
    logoRatio: 154.8 / 27.8,
  },
  {
    nome: "Gol365",
    // O amarelo foi corrigido duas vezes, e a segunda vale a pena contar: o
    // PNG de 186x40 que a skin do sítio serve é pequeno de mais e devolvia
    // #FFFF00, amarelo puro. Na arte que o dono enviou, de 720x156, o amarelo
    // é #F2DA1E em metade dos pixels. Arte maior, medição melhor.
    //
    // Escurecido 78%, e não 74% como as vizinhas: a 74% ficava perto de mais
    // do amarelo da Br365, abaixo do chão de distância que o registro tolera.
    // A 78% sobra folga.
    //
    // Armadilha: gol365.co e gol365.online anunciam-se "site oficial" e são
    // afiliados — o link de saída deles vai parar a outra marca.
    bg: "#353007",
    fg: "#FFFFFF",
    logo: "gol365.webp",
    logoRatio: 284 / 96,
  },
  {
    nome: "Golazo",
    // Fica no verde da marca: o amarelo do balão e o branco do nome se destacam
    // dele. O verde escuro de dentro do balão não encosta na pílula — fica sobre
    // o amarelo, e contra ele se destaca igual.
    bg: "#0B4A3A",
    fg: "#FFFFFF",
    logo: "golazo.svg",
    logoRatio: 393.6 / 104,
  }, // cor da marca
  {
    nome: "Golbet",
    // Duas tintas sobre transparência: "gol" em branco e "bet" num gradiente
    // dourado que vai de #E3B046 a #F7D37B. O branco é o ponto folgado, por isso
    // a cor foi escolhida pela tinta apertada, o dourado mais escuro.
    //
    // O fundo sai da marca, e a marca foi lida: golbet.ai publica dourado
    // #F0BE50 sobre quase-preto #141005, e esse dourado tem o mesmo matiz que
    // o da arte — 41° nos dois, duas fontes independentes dizendo o mesmo.
    //
    // O #141005 da casa não serve de `bg`: fica colado ao cartão escuro, o que
    // faz buraco e não pílula. Então é o dourado baixado a 16% de luminosidade,
    // que dá esta cor, a três graus do quase-preto deles. A cor cheia também não
    // serviria: metade da arte é esse dourado, e ele desapareceria no fundo.
    //
    // `webp` e não `svg` porque a casa não publica vetor. O logotipo que o
    // próprio site serve é `.webp`, e é byte a byte este arquivo. O gradiente
    // também não se vetoriza sem perda.
    bg: "#48340A",
    fg: "#FFFFFF",
    logo: "golbet.webp",
    logoRatio: 443 / 96,
  },
  {
    nome: "Gorillas",
    // Verde-limão sobre verde-limão: sumia inteira. Escurecido, aparece.
    bg: "#587000",
    fg: "#FFFFFF",
    logo: "gorillas.svg",
    logoRatio: 124.5 / 17.7,
  },
  {
    nome: "Hiper",
    // O "BET" é vermelho e o fundo era o mesmo vermelho: sobrava só "HIPER".
    // Neste vinho escuro o BET reaparece, quase no teto do que esse vermelho
    // alcança, e o branco se destaca com folga.
    bg: "#38000C",
    fg: "#FFFFFF",
    logo: "hiper.svg",
    logoRatio: 213.8 / 52.9,
  },
  {
    nome: "Ice",
    // Logo branca sobre o azul-claro da marca: quase sumia. Escurecido, aparece.
    bg: "#115369",
    fg: "#FFFFFF",
    logo: "ice.svg",
    logoRatio: 126.3 / 35,
  },
  {
    nome: "Jogada7",
    // A maior das casas que faltavam: 91 apostas em novembro e dezembro.
    // Ficou de fora da primeira leva porque o `robots.txt` do site nomeia os
    // robôs de leitura automática um a um e proíbe tudo; a arte veio do dono.
    //
    // Dourado da estrela escurecido 74%. Sobre o dourado vivo a estrela e o
    // "7" sumiam dentro do fundo — eram a mesma cor. Aqui o letreiro branco se
    // lê e a estrela se destaca.
    bg: "#423600",
    fg: "#FFFFFF",
    logo: "jogada7.webp",
    logoRatio: 235 / 58,
  },
  {
    nome: "Jogo de Ouro",
    // Dourado sobre dourado: sumia inteira. Escurecido, aparece.
    bg: "#664900",
    fg: "#FFFFFF",
    logo: "jogo-de-ouro.svg",
    logoRatio: 174.2 / 31.2,
  },
  {
    nome: "Jogou",
    // Vermelho da arte escurecido 88%, e teve de ir tão longe porque a arte é
    // de uma cor só: #FF002B em 100% dos pixels opacos. A 74% e a 78% ainda
    // raspava no chão; só a 88% descolou dele.
    //
    // A arte veio de jogou.io, cujo `robots.txt` tem 24 bytes e permite tudo
    // (conferido antes de se usar byte nenhum). É melhor do que a que o dono
    // tinha enviado: 600x150 com fundo transparente, contra um recorte de
    // tela de 187x71 com fundo branco pintado dentro.
    bg: "#1F0005",
    fg: "#FFFFFF",
    logo: "jogou.webp",
    logoRatio: 384 / 65,
  },
  {
    nome: "Kalshi",
    // Preto do site da casa: o verde da marca se destaca sobre ele.
    bg: "#0A0C0F",
    fg: "#FFFFFF",
    logo: "kalshi.svg",
    logoRatio: 772 / 226,
  }, // cor da marca
  {
    nome: "King Panda",
    // Fica no creme da marca: a logo do King Panda é preta, não negativa, e
    // aqui se destaca. Num fundo escuro sumiria.
    bg: "#F5F4EA",
    fg: "#16131F",
    logo: "king-panda.svg",
    logoRatio: 170.7 / 35,
  },
  {
    nome: "KTO",
    // Trocada a arte: a nossa era um bitmap traçado de 8,4 KB com 27 vermelhos
    // diferentes, e a casa publica um vetor limpo de um caminho só. Agora são
    // 0,6 KB num vermelho uniforme, #DA0000.
    //
    // E trocou de lado. Esse vermelho não chega ao piso sobre fundo escuro
    // nenhum — é teto do matiz, não falta de tentativa —, mas sobre claro
    // passa, e neste branco-rosado ele se destaca. A casa não publica negativa:
    // no ícone do próprio aplicativo assenta o vermelho sobre preto, e ali
    // também fica curto.
    bg: "#FFF2F2",
    fg: "#16131F",
    logo: "kto.svg",
    logoRatio: 120 / 29,
  },
  {
    nome: "Lance de Sorte",
    bg: "#5400B2",
    fg: "#FFFFFF",
    logo: "lance-de-sorte.svg",
    logoRatio: 94 / 31.3,
  },
  {
    nome: "Legendz",
    // Letreiro monocromático em #F0F1F1 sobre transparência: não há segunda
    // cor na arte de onde derivar fundo, então o fundo sai da marca. Este é o
    // `--color-primitive-primary-000` deles, o passo mais escuro da escala de
    // marca, lido em legendz.io. A tinta se lê em cima dele, e as iniciais da
    // reserva também.
    //
    // Os outros passos não serviam: o `primary-200` derruba a reserva, e o
    // `--cta` (#EF14C8) derruba a própria tinta. O `theme_color` do manifesto
    // é #222222, que passa com folga mas é cinza e não diz marca nenhuma — e
    // fica colado ao cartão escuro, mais do que qualquer outro candidato.
    bg: "#841562", // cor da marca
    fg: "#FFFFFF",
    logo: "legendz.svg",
    logoRatio: 129 / 30,
  },
  {
    nome: "Lider",
    bg: "#D01917",
    fg: "#FFFFFF",
    alias: ["Líder"],
    logo: "lider.svg",
    logoRatio: 90.3 / 26.5,
  },
  {
    nome: "Loto",
    // Verde sobre o mesmo verde: sumia. Escurecido, aparece.
    bg: "#003309",
    fg: "#FFFFFF",
    logo: "loto.svg",
    logoRatio: 222.3 / 42.3,
  },
  {
    nome: "Lottoland",
    // Verde-menta sobre verde-menta: sumia inteira. Escurecido, aparece.
    bg: "#006B20",
    fg: "#FFFFFF",
    logo: "lottoland.svg",
    logoRatio: 139.7 / 39.2,
  },
  {
    nome: "Lottu",
    // A logo é dourada com contorno preto. No dourado da marca o preenchimento
    // encostava no fundo e sobrava só o contorno — a 15px virava um borrão.
    // Neste marrom escuro o dourado se destaca e as letras ficam sólidas.
    bg: "#1A1206",
    fg: "#FFFFFF",
    logo: "lottu.svg",
    logoRatio: 147.7 / 80.7,
  },
  {
    nome: "Luck Leopard",
    // A arte é 100% o laranja da marca, sem segunda cor, então o fundo só pode
    // ser um tom escuro do próprio laranja.
    //
    // Não é casa brasileira, e o operador roda domínios numerados. Cuidado com
    // luckleopard.net: é página de afiliado gerada por modelo, não a casa — o
    // próprio robots.txt de lá diz que os "dummies" existem para serem
    // indexados.
    bg: "#381402",
    fg: "#FFFFFF",
    logo: "luck-leopard.svg",
    logoRatio: 91.044 / 37.6,
  },
  {
    nome: "Luck Volt",
    // A casa escreve "LuckVolt" numa palavra; a planilha escreve em duas, e é
    // essa a grafia que aparece.
    //
    // Arte quase toda branca (94,5%) com um verde de acento (5,5%). Fundo
    // verde-escuro serve as duas tintas.
    //
    // Roda domínio (luckvolt.com responde 301 para um sufixo numerado), por
    // isso a cópia fica commitada aqui, e não se busca ao vivo.
    bg: "#002B0B",
    fg: "#FFFFFF",
    logo: "luck-volt.svg",
    logoRatio: 960.234 / 140.235,
  },
  {
    nome: "Luna",
    // A arte que o dono enviou é, byte a byte, o mesmo arquivo que eu tinha
    // achado em lunaloots10.io — md5 idêntico. Isso fechou a dúvida da
    // identificação sem ser preciso perguntar: a "Luna" da planilha é a casa
    // cujo letreiro diz "LUNA LOOTS". A planilha manda no nome, a arte manda
    // no desenho.
    //
    // Mesma plataforma branca da Luck Leopard, e o mesmo feitio de domínio
    // numerado. A arte é um escudo com plano próprio, por isso fundo escuro: o
    // branco do letreiro e o azul claro se destacam nele.
    bg: "#070E1C",
    fg: "#FFFFFF",
    logo: "luna.svg",
    logoRatio: 118.058 / 44.058,
  },
  {
    nome: "Match",
    bg: "#C51A1B",
    fg: "#FFFFFF",
    logo: "match.svg",
    logoRatio: 242.8 / 31.4,
  },
  {
    nome: "Maxima",
    // Verde neon sobre verde neon: a logo sumia no fundo. Escurecido, aparece.
    bg: "#00613A",
    fg: "#FFFFFF",
    alias: ["Máxima"],
    logo: "maxima.svg",
    logoRatio: 136.8 / 36.2,
  },
  {
    nome: "MC Games",
    // O selo "MC" é vermelho e o fundo era o mesmo vermelho: o símbolo sumia
    // e sobrava só "GAMES.BET.BR". Escurecido, o selo aparece.
    bg: "#190002",
    fg: "#FFFFFF",
    logo: "mc-games.svg",
    logoRatio: 170.8 / 31.3,
  },
  {
    nome: "Melbet",
    // O site da casa deixa ler, mas o CSS e a arte dela estão todos num CDN
    // que proíbe robôs — foi por isso que ficou de fora da primeira leva. A
    // arte veio do dono.
    //
    // As duas cores do letreiro são claras (branco 50,9% e âmbar 49,0%), por
    // isso o fundo tem de ser escuro para servir as duas. Este é o âmbar da
    // marca levado quase ao preto, e as duas se destacam nele.
    bg: "#141000",
    fg: "#FFFFFF",
    logo: "melbet.svg",
    logoRatio: 532.74 / 94.26,
  },
  {
    nome: "Meridian",
    bg: "#A9090D",
    fg: "#FFFFFF",
    logo: "meridian.svg",
    logoRatio: 162.7 / 25.2,
  },
  {
    nome: "Milhao",
    bg: "#001F23",
    fg: "#FFFFFF",
    alias: ["Milhão"],
    logo: "milhao.svg",
    logoRatio: 293.2 / 63.8,
  },
  {
    nome: "Multi",
    // Logo branca sobre o amarelo da marca: sumia. Escurecido, aparece.
    bg: "#717104",
    fg: "#FFFFFF",
    logo: "multi.svg",
    logoRatio: 112.3 / 25.5,
  },
  {
    nome: "Nossa",
    // Fica no roxo da marca: o branco e o dourado se destacam nele. A placa
    // roxa atrás encosta no fundo, mas é a sombra da marca, não o desenho.
    bg: "#1C0244",
    fg: "#FFFFFF",
    logo: "nossa.svg",
    logoRatio: 259.3 / 97.4,
  },
  {
    nome: "Novibet",
    bg: "#0A1324", // cor da marca
    fg: "#FFFFFF",
    logo: "novibet.svg",
    logoRatio: 131 / 31,
  },
  {
    nome: "OddsTurbo",
    // Letreiro branco sobre transparência, a mesma história da Legendz: a cor
    // vem da marca e não da arte. O `--color-primary` deles, #F4511E, não
    // serve de fundo — branco em cima fica abaixo do chão. Este é o
    // `--tom-escuro` do mesmo sistema, e separa a tinta e as iniciais da
    // reserva.
    //
    // O `--color-tema` (#AB3915) ficava entre os dois: passa na tinta, mas
    // deixa a reserva abaixo do chão. Os três são tons do mesmo cabeçalho que
    // o site deles pinta por trás desta logo, então nenhum é invenção minha —
    // o que separou foi a medida.
    bg: "#862D11", // cor da marca
    fg: "#FFFFFF",
    logo: "oddsturbo.svg",
    logoRatio: 2934 / 638,
  },
  {
    nome: "Ona",
    // Vermelho sobre o mesmo vermelho comia 60% da logo. Escurecido, aparece inteira.
    bg: "#240004",
    fg: "#FFFFFF",
    logo: "ona.svg",
    logoRatio: 138.2 / 35,
  },
  {
    nome: "Overtime",
    // A arte traz plano azul-escuro próprio, como a Bota Ficha e a Copa Win: o
    // `bg` é a cor desse plano, senão o letreiro vira adesivo colado sobre
    // outra cor. Aqui o plano não é só enquadramento — o branco do letreiro
    // está suavizado CONTRA ele, então em fundo de outra cor cada letra ganha
    // orla azul.
    //
    // O arquivo veio com mais de metade da altura em plano vazio: 20px de
    // margem em cima e 19 embaixo, em 71. Isso não é espaço em volta da logo,
    // é a logo menor dentro da mesma caixa — sem recortar, o letreiro
    // desenharia a menos de 7px de altura. Recortado até à tinta fica 215 × 32
    // e desenha à altura cheia.
    bg: "#070B1E",
    fg: "#FFFFFF",
    logo: "overtime.webp",
    logoRatio: 215 / 32,
  },
  {
    nome: "Pagol",
    // Verde-água sobre verde-água: sumia inteira. Escurecido, aparece.
    bg: "#074B37",
    fg: "#FFFFFF",
    logo: "pagol.svg",
    logoRatio: 96.5 / 25.8,
  },
  {
    nome: "Pinnacle",
    // O traço laranja embaixo do nome era da cor do fundo e desaparecia.
    // Escurecido, aparece.
    bg: "#471800",
    fg: "#FFFFFF",
    logo: "pinnacle.svg",
    logoRatio: 256.7 / 63.8,
  },
  {
    nome: "PiratePots",
    // O caso que o registro já conhece de Aposta Ganha, Bravo e B2X: a arte
    // tem metade preta (69%) e metade branca (21,8%), e as duas puxam para
    // lados opostos. Sobre o vermelho da marca a metade preta não chegava ao
    // mínimo; um degrau mais claro serve as duas.
    //
    // Cuidado com os vizinhos: piratepots.com está estacionado à venda e os
    // outros sufixos são páginas de SEO, uma delas em neerlandês.
    bg: "#D63D3D",
    fg: "#FFFFFF",
    logo: "piratepots.svg",
    logoRatio: 129.429 / 44.063,
  },
  {
    nome: "Pixbet",
    bg: "#035FAF", // cor da marca
    fg: "#FFFFFF",
    logo: "pixbet.svg",
    logoRatio: 112.5 / 39.3,
  },
  {
    nome: "Polymarket",
    // Azul da marca, o mesmo que o site declara no `mask-icon`. A logo é
    // monocromática e sai em branco, que se lê nesse azul.
    bg: "#1652F0",
    fg: "#FFFFFF",
    logo: "polymarket.svg",
    logoRatio: 911 / 164.4,
  }, // cor da marca
  {
    nome: "R7",
    // A moldura dourada em volta do nome era da cor do fundo e sumia.
    // Escurecido, aparece.
    bg: "#613A00",
    fg: "#FFFFFF",
    logo: "r7.svg",
    logoRatio: 113.2 / 41.3,
  },
  {
    nome: "Rcasino",
    // Esta quase ficou de fora como "não encontrada": o domínio curto responde
    // 307 e a cadeia passa por um sufixo numerado antes de chegar à casa viva,
    // que serve versão em português. Seguir o redirecionamento até o fim foi o
    // que a achou.
    //
    // Arte branca (65,5%) com azul de acento (34,5%). Sobre o próprio azul o
    // branco ficava abaixo do mínimo; este quase-preto separa os dois.
    bg: "#020A13",
    fg: "#FFFFFF",
    logo: "rcasino.svg",
    logoRatio: 123.908 / 42.523,
  },
  {
    nome: "Rei do Pitaco",
    // A logo vem num degradê prateado, não em branco: no roxo do registro
    // ficava embaçada. Neste roxo quase preto ela aparece, e escurecer mais
    // não ajudaria — o prateado tem teto sobre fundo escuro, e este fundo já
    // está perto dele.
    bg: "#0E0626",
    fg: "#FFFFFF",
    logo: "rei-do-pitaco.svg",
    logoRatio: 161.5 / 44.8,
  },
  {
    nome: "Seguro",
    // Dourado sobre o mesmo dourado: a logo sumia inteira. Escurecido, o
    // dourado se lê; o verde do símbolo fica abaixo do chão, e é o ponto
    // fraco conhecido desta arte.
    bg: "#1A1302",
    fg: "#FFFFFF",
    logo: "seguro.svg",
    logoRatio: 204.5 / 47.9,
  },
  {
    nome: "Seu Bet",
    // Verde sobre o mesmo verde comia metade da logo. Escurecido, aparece inteira.
    bg: "#003317",
    fg: "#FFFFFF",
    alias: ["SeuBet"],
    logo: "seu-bet.svg",
    logoRatio: 146.2 / 34.3,
  },
  {
    nome: "Sorte na Bet",
    bg: "#26380E",
    fg: "#FFFFFF",
    logo: "sorte-na-bet.svg",
    logoRatio: 253.5 / 50.6,
  },
  {
    nome: "SportingBet",
    bg: "#035C8E", // cor da marca
    fg: "#FFFFFF",
    alias: ["Sporting Bet", "Sporting"],
    logo: "sportingbet.svg",
    logoRatio: 119.8 / 20.3,
  },
  {
    nome: "Stake",
    bg: "#1A2C38", // cor da marca
    fg: "#FFFFFF",
    logo: "stake.svg",
    logoRatio: 86.5 / 45.3,
  },
  {
    nome: "Start",
    // Casa que ainda não tinha entrada: entrou junto com a logo.
    bg: "#0F1B14",
    fg: "#FFFFFF",
    alias: ["Start Bet", "StartBet"],
    logo: "start.svg",
    logoRatio: 149.5 / 32,
  },
  {
    nome: "Superbet",
    bg: "#350103", // cor da marca
    fg: "#FFFFFF",
    logo: "superbet.svg",
    logoRatio: 199.4 / 36.5,
  },
  {
    nome: "Superboom",
    // A ÚNICA casa do registro cujo fundo não vem da marca, e fica dito
    // porquê: a arte dela é o letreiro em branco puro — 100% dos pixels
    // opacos —, portanto não há cor de marca dentro do arquivo, e o site
    // pede que robôs de leitura automática não o leiam, portanto também não
    // se vai buscar lá.
    //
    // Enquanto era pílula de monograma isto bloqueava a casa inteira: sem
    // cor, não há fundo. Com a arte, deixou de bloquear — letreiro branco
    // se lê sobre neutro escuro. Se um dia aparecer a cor da casa, é trocar
    // este neutro por ela.
    bg: "#121722",
    fg: "#FFFFFF",
    logo: "superboom.webp",
    logoRatio: 384 / 76,
  },
  {
    nome: "Suprema",
    // Fica no verde da marca: a logo da Suprema é preta, não negativa, e se lê nele.
    bg: "#009D1F",
    fg: "#16131F",
    logo: "suprema.svg",
    logoRatio: 86.8 / 26.8,
  },
  {
    nome: "Thunderpick",
    // Azul-marinho da marca. A arte é negativa — letreiro branco e raio ciano
    // — e não traz plano próprio, então este `bg` é escolha e não transcrição.
    // Quem aperta é o ciano, não o branco, e foi por ele que o fundo escureceu
    // até passar o chão; o número quem o dá é `npm run checar:contraste`.
    //
    // O `viewBox` do arquivo veio com 1 unidade de margem vazia à direita, de
    // 168. Foi recortado para 167 × 23, que é a tinta: a proporção aqui é a do
    // CONTEÚDO, e margem no arquivo encolhe a logo dentro da caixa.
    bg: "#0D1420",
    fg: "#FFFFFF",
    logo: "thunderpick.svg",
    logoRatio: 167 / 23,
  },
  {
    nome: "Tivo",
    bg: "#000E1D",
    fg: "#FFFFFF",
    logo: "tivo.svg",
    logoRatio: 157.3 / 42.2,
  },
  {
    nome: "Ultra",
    // Laranja um tom mais fechado: no tom aberto a logo branca ficava abaixo
    // do mínimo.
    bg: "#CC3100",
    fg: "#FFFFFF",
    logo: "ultra.svg",
    logoRatio: 158 / 29,
  },
  {
    nome: "Vai de Bet",
    // Fica no amarelo da marca: a logo da Vai de Bet é escura, não negativa, e
    // num fundo escuro sumiria. Quem dá o número é `npm run checar:contraste` —
    // o que estava escrito aqui a régua da #558 desmentiu.
    bg: "#FFC300", // cor da marca
    fg: "#16131F",
    alias: ["VaideBet"],
    logo: "vai-de-bet.svg",
    logoRatio: 173.8 / 36.5,
  },
  {
    nome: "Vbet",
    // Trocada a arte, como na KTO: a nossa era um traço automático de 32
    // caminhos, cada um no seu tom — e um dos tons nem era magenta, era um
    // quase-preto. A casa publica um vetor de seis caminhos num magenta só,
    // #D80D83. A mão deixou de sair borrada.
    //
    // Magenta sobre o mesmo magenta não dava contraste nenhum e a pílula
    // ficava vazia; o quase-preto que veio depois também não chegou ao
    // mínimo. Este magenta tem teto baixo contra QUALQUER cor — é a
    // luminância dele que manda —, e o branco é onde esse teto está. Daí o
    // branco puro, e não um tom escolhido: aqui não há margem para gastar.
    //
    // A casa tem negativa branca, mas só a publica a 2% de opacidade, como
    // marca de água de uma página de erro 403. Não serve de fonte.
    bg: "#FFFFFF",
    fg: "#16131F",
    logo: "v-bet.svg",
    logoRatio: 170 / 58,
  },
  {
    nome: "Velvet",
    // A planilha escreve "Velvet"; o letreiro da arte diz "VELVETSPIN", com
    // "VELVET" em verde e "spin" em branco. Fica o nome da planilha. Foi o
    // letreiro que permitiu achar a casa viva, em velvetspin.fun — o domínio
    // velvet.bet está marcado como malicioso na máquina do dono, e não foi
    // tocado.
    //
    // A arte é recorte de tela com o preto do site pintado dentro; o fundo
    // era liso, foi recortado e a tinta aparada. Verde escurecido 74%, para o
    // branco e o verde do letreiro se separarem dele.
    bg: "#113F12",
    fg: "#FFFFFF",
    logo: "velvet.webp",
    logoRatio: 384 / 72,
  },
  {
    nome: "Vera",
    // Verde sobre verde: sumia inteira. Escurecido, aparece.
    bg: "#005721",
    fg: "#FFFFFF",
    logo: "vera.svg",
    logoRatio: 130.8 / 35.7,
  },
  {
    nome: "Versus",
    // Ciano sobre ciano: contraste nenhum, a logo sumia. Escurecido, aparece.
    bg: "#00705F",
    fg: "#FFFFFF",
    logo: "versus.svg",
    logoRatio: 285.4 / 48.2,
  },
  {
    nome: "Viva",
    // O ".BET" é laranja e o fundo era o mesmo laranja. Escurecido, aparece.
    bg: "#5B2800",
    fg: "#FFFFFF",
    logo: "viva.svg",
    logoRatio: 145.3 / 14.7,
  },
  {
    nome: "Vupi",
    // Logo branca sobre o lilás claro da marca não se lia. Num lilás mais
    // fechado ela se lê — foi o suficiente, sem precisar escurecer até o
    // quase preto.
    bg: "#904DD4",
    fg: "#FFFFFF",
    logo: "vupi.svg",
    logoRatio: 96.2 / 51.7,
  },
  {
    nome: "Warrior",
    // Trocada pela negativa branca que a própria casa publica: a colorida vinha
    // em cinza médio e não chegava ao mínimo sobre fundo escuro nenhum. O
    // branco sobre o laranja da marca (#FF3900) também ficava curto — neste
    // laranja 7,5% mais escuro ele chega.
    bg: "#D93000",
    fg: "#FFFFFF",
    logo: "warrior.svg",
    logoRatio: 720.1 / 135.2,
  },
  {
    nome: "ZeroUm",
    // Metade da logo é o vermelho da marca e o fundo era esse vermelho: só o
    // branco aparecia. Escurecido, o vermelho aparece, mas o teto dele fica
    // abaixo do mínimo contra qualquer fundo; o branco se lê. Sobre branco o
    // problema inverteria.
    bg: "#160006",
    fg: "#FFFFFF",
    logo: "zero-um.svg",
    logoRatio: 145.3 / 33.3,
  },
];

/**
 * Índice de busca: nome normalizado -> casa. Montado uma vez, na carga do
 * módulo, para a renderização de cada linha do feed ser O(1).
 */
const INDICE = new Map<string, Casa>();
for (const casa of CASAS) {
  INDICE.set(chaveDeCasa(casa.nome), casa);
  for (const a of casa.alias ?? []) {
    INDICE.set(chaveDeCasa(a), casa);
  }
}

function encontrarCasa(bookie: string): Casa | undefined {
  return INDICE.get(chaveDeCasa(bookie));
}

/**
 * Classes partilhadas pelas duas pílulas: a da casa cadastrada e a neutra de
 * reserva.
 *
 * O `dark:ring-1` existe porque no tema escuro a pílula perdia a forma. O `bg`
 * de cada casa escurece até a arte dela passar de 4,5:1, e marca escura acaba
 * com um fundo quase igual ao do cartão: medido na tela, Cloudbet ficava a
 * 1,03 do cartão, Kalshi a 1,08, Jogou a 1,09 — dez das treze pílulas
 * visíveis abaixo de 1,6. O que se via era a logo a flutuar, sem contorno.
 *
 * O traço é `--border-strong`, o mesmo que desenha a borda dos cartões, em vez
 * de um valor inventado aqui: assim a pílula usa o traço da interface e
 * acompanha qualquer mudança dele.
 *
 * É `ring` e não `border` de propósito. `border` somaria 1px de cada lado à
 * caixa e empurraria a logo, cuja largura é calculada em `dimensoesDaLogo`;
 * `ring` é sombra, não ocupa espaço, e segue o `rounded-full`. Compõe com o
 * `shadow-sm` que já estava aqui — no Tailwind 3 as duas entram na mesma
 * `box-shadow`, uma em cada variável.
 *
 * No escuro vale para todas; no claro, só para quem a medida pede, e
 * `CONTORNO_NO_CLARO`, abaixo, diz quem é. `e2e/tema.spec.ts` mede as duas
 * metades da frase em cada tema.
 *
 * ## O `shrink-0`, e o que ele impede (#618)
 *
 * A pílula declara a largura da logo em variável CSS, e até a #618 essa
 * declaração era um pedido e não um contrato. Como item flex de uma linha
 * estreita a pílula cedia largura; o `max-width: 100%` do preflight do
 * Tailwind deixava a `<img>` encolher com ela; e o `object-contain` baixava a
 * arte sem baixar a caixa. A altura da caixa continuava a dizer 10px enquanto
 * se desenhavam 5,56 — por isso o defeito atravessou duas versões caladas: a
 * medida óbvia, `getBoundingClientRect().height`, lê de volta a variável.
 *
 * Medido a 30/12/2026 no mock, `--logo-w-larga` contra a largura de layout da
 * `<img>`, com a Cloudbet (12,09:1):
 *
 * | onde | pedia | tinha | arte |
 * | --- | ---: | ---: | ---: |
 * | Painel, Top Bookmakers, 640px | 121px | 67px | 5,56px |
 * | Painel, Top Bookmakers, 704px | 121px | 99px | 8,21px |
 * | Estatísticas, cartão das casas, 768px | 121px | 110px | 9,13px |
 *
 * Com `shrink-0` a caixa deixa de ceder, e as três passam aos 10,00px. Quem
 * cede no lugar dela é o texto ao lado, que reparte a linha ou transborda —
 * degradação que se VÊ, em vez de uma que se esconde.
 *
 * E o preço fica com quem põe a pílula: a linha tem de lhe dar largura. No
 * Painel isso custou subir o degrau da lista de duas colunas, de `sm:` para
 * `md:`. `e2e/piso-da-logo.spec.ts` mede as duas coisas — a largura servida e
 * a arte desenhada — em cada superfície que desenha pílula, e é lá que a
 * próxima superfície apertada reprova.
 */
const BASE =
  "inline-flex shrink-0 items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold tracking-tight shadow-sm whitespace-nowrap dark:ring-1 dark:ring-[var(--border-strong)]";

/**
 * O mesmo contorno, sem o prefixo de tema: vale nos dois (#568).
 *
 * Quem leva esta classe já tem o `dark:ring-1` do `BASE`, que pede o mesmo
 * traço na mesma espessura — repetir não muda nada no escuro e liga o anel no
 * claro. Escrita por extenso de propósito: o Tailwind lê a fonte como texto e
 * não acha classe montada por concatenação.
 */
const CONTORNO = "ring-1 ring-[var(--border-strong)]";

/**
 * As casas cuja pílula também perde a forma no tema claro (#568).
 *
 * O espelho do problema que o `BASE` descreve. O `bg` do registro escurece até
 * a arte passar de 4,5:1, mas marca de identidade branca não tem para onde
 * escurecer: nove das 136 ficam abaixo de 1,3:1 contra o cartão — quatro delas
 * em `#FFFFFF` exato, que sobre cartão branco dá 1,00, identidade e não
 * aproximação. O que separava a pílula do cartão era só o `shadow-sm`, uma
 * sombra de 5% a 1px: não é invisibilidade total, mas não desenha forma.
 *
 * O conjunto sai da conta e não de lista escrita aqui, para casa nova de marca
 * branca entrar já com contorno. `precisaDeContornoNoClaro` explica o teto, e
 * `BookieBadge.test.ts` confere quem ele recorta hoje.
 *
 * Montado uma vez, na carga do módulo, como o `INDICE`: a identidade do objeto
 * serve de chave porque `encontrarCasa` devolve o próprio objeto de `CASAS`.
 */
const CONTORNO_NO_CLARO: ReadonlySet<Casa> = new Set(
  CASAS.filter((casa) => precisaDeContornoNoClaro(casa.bg))
);

/** Altura da logo dentro da pílula, em pixels. */
const ALTURA_LOGO = 15;

/**
 * Faixa de largura da logo.
 *
 * As proporções vão de quadrada (Aposta1, 1:1) a 12,1:1 (Cloudbet).
 * Só respeitando a altura, as pílulas iam de 15px a 182px — variação de 12x,
 * que deixava o alinhamento do feed visivelmente irregular.
 *
 * A faixa aperta isso para 1,45x. Logo estreita ganha folga em vez de virar um
 * selo minúsculo; logo comprida encolhe em altura, mantendo a proporção.
 * Largura fixa daria uniformidade perfeita, mas deixava as estreitas perdidas
 * num vazio grande demais.
 *
 * As proporções no registro são do CONTEÚDO, não do arquivo: os viewBox foram
 * recortados até a arte. A maioria dos arquivos vem com margem — a Betboo
 * chegava a 62% e a Bravo a 70% — o que encolhia a logo e falseava a proporção
 * usada nesta conta.
 */
const LARGURA_MIN_LOGO = 44;
const LARGURA_MAX_LOGO = 64;

/**
 * Piso de altura da logo, e por que ele entra em `sm:` e não antes (#554, #605).
 *
 * Com o teto de largura em 64px e nada mais, uma arte muito comprida perdia
 * altura até não se ler: medido em produção, a Cloudbet saía a 64 × **5px**, e
 * mais quatro casas entre 6 e 7px. Não é cauda — essas cinco respondiam por
 * **870 das 11.030 apostas do feed**, e só a Cloudbet por 495.
 *
 * O piso cede do teto o que for preciso para a altura chegar a
 * `ALTURA_MIN_LOGO`. Para a Cloudbet isso é 121px de largura — quase o dobro
 * dos 64px.
 *
 * Rodando `caixaDaLogo` sobre os 136 `logoRatio` do registro: **18 casas** têm
 * caixa larga diferente da estreita, e dessas **12 estavam abaixo do piso** —
 * Cloudbet (+57px de largura), Aposta Ganha e Bravo (+47), Viva (+35),
 * Esportiva (+34), Campeon (+20), Donos (+16), Match (+13), Fullt (+11),
 * Thunderpick (+9), Gorillas (+6) e Luck Volt (+4). As outras **seis** já
 * estavam nos 10px e ganham de 1 a 3px: Betboo e Overtime (+3), Band,
 * Buffalos e EVip (+2) e Meridian (+1). Para as 118 restantes a caixa larga é igual à estreita, e a pílula
 * desenha igual dos dois lados do degrau.
 *
 * ## O degrau é `sm:`, e a conta que o escolhe
 *
 * A linha do cartão é `flex-wrap`, e a pílula divide-a com o nome do jogo.
 * Alargar uma tira espaço ao outro, então o piso só entra onde a largura
 * sobra. Medido em produção a 24/12/2026, com o feed de dezembro:
 *
 * - o esporte ocupa até 72,5px e o `gap-x` da linha é 9,375px;
 * - a LOGO da Cloudbet com piso pede 121px, e a pílula em volta dela pede
 *   139,75 — o `px-2.5` do `BASE` são mais 9,375px de cada lado;
 * - o nome mais longo do feed pede 239px.
 *
 * Somando, a linha precisa de 470,0px. O recheio em volta dela leva 62,6px a
 * 375px, o que põe a conta em **532,6px de viewport**. Acima disso o piso não
 * custa linha a ninguém. O degrau existente logo acima é o `sm:` (640px), com
 * 107px de folga — e é por isso que é ele, e não um `min-[533px]` colado à
 * conta: os 239px são do nome mais longo de HOJE, e nome de jogo novo entra a
 * cada rodada.
 *
 * ## O que esta conta cobre, e o que não cobre
 *
 * Ela é do CARTÃO DO FEED, que é onde a pílula disputa espaço com um texto que
 * cresce. Noutras superfícies a pílula é item de uma caixa mais estreita, e
 * até a #618 ela cedia largura ali: a arte da Cloudbet saía a 5,56px no Painel
 * a 640px e a 9,13px nas Estatísticas a 768px, com a variável a dizer 121 × 10
 * nas duas. O `shrink-0` do `BASE` fechou isso — a caixa não cede mais, e quem
 * lhe negar largura passa a ter a linha a transbordar, que se vê. O docblock
 * do `BASE` traz as medidas.
 *
 * O que esta conta continua a NÃO cobrir é a escala. `transform: scale`
 * encolhe a pílula depois do layout, e o piso não a alcança: a lista de
 * Últimas Apostas do Painel leva `scale-90`, e ali a mesma arte desenha 9px
 * com a caixa de layout nos 121 declarados. Está medido, e o que fazer com
 * isso é a #661.
 *
 * ## Abaixo de `sm:` a pílula fica estreita, e o nome QUEBRA
 *
 * Até a #605 o telefone perdia duas vezes: a logo saía a 5px e o nome do jogo
 * era cortado — 21 dos 162 cartões, a 375px. O corte acabou, mas não por aqui:
 * `bets/page.tsx` deixou de aplicar `truncate` abaixo de `sm:`, e ali o nome
 * passa a ocupar até duas linhas em vez de sumir no fim.
 *
 * A logo estreita abaixo de 640px continua de propósito. Dar-lhe o piso ali
 * deixaria 109px para o nome, quando o mais curto do feed pede 126 — as 11
 * casas que alargam de verdade passariam a dar duas linhas a todo cartão em
 * que aparecem. São 8% do registro, não todas: para as outras 120 a pílula não
 * muda de largura, e o cartão ficaria igual. Quem resolve esse lado é arte
 * compacta por casa — o símbolo sem o letreiro, em `logoCompacta`. A Cloudbet
 * já a tem, e abaixo de 640px desenha o símbolo a 15px numa caixa de 44, sem
 * tirar largura a ninguém: a pílula dela ENCOLHE 20px. Faltam as outras seis
 * das sete acima de 8:1, que são letreiro puro e precisam de arte de fora —
 * é o que a #617 ainda espera.
 */
const ALTURA_MIN_LOGO = 10;

/** Caixa da logo para um teto de largura dado, com a altura seguindo a proporção. */
function caixaDaLogo(
  ratio: number,
  tetoDeLargura: number
): { width: number; height: number } {
  const natural = ALTURA_LOGO * ratio;
  const width = Math.round(Math.min(tetoDeLargura, Math.max(LARGURA_MIN_LOGO, natural)));
  // Nunca estica além da altura padrão: fica o menor entre ela e o que a
  // proporção pede para a largura escolhida.
  const height = Math.round(Math.min(ALTURA_LOGO, width / ratio));
  return { width, height };
}

/**
 * As duas caixas, como variáveis CSS: a estreita e a com piso de altura.
 *
 * Vão em variáveis e não em `width`/`height` diretos porque quem escolhe entre
 * elas é o `sm:` das classes — media query não se escreve em estilo inline. O
 * tamanho continua a sair daqui, e não da arte, que é o que impede o layout de
 * saltar enquanto o arquivo carrega.
 *
 * `ratioEstreita` é a proporção que a caixa de baixo de `sm:` deve usar: a da
 * arte compacta, quando a casa tem uma. Sem ela a caixa estreita seria medida
 * pela arte comprida e sobraria vazio dos dois lados do símbolo, porque é o
 * mesmo `<img>` que muda de arquivo no degrau.
 */
function dimensoesDaLogo(ratio: number, ratioEstreita = ratio): CSSProperties {
  const estreita = caixaDaLogo(ratioEstreita, LARGURA_MAX_LOGO);
  const larga = caixaDaLogo(ratio, Math.max(LARGURA_MAX_LOGO, ALTURA_MIN_LOGO * ratio));
  return {
    "--logo-w": `${estreita.width}px`,
    "--logo-h": `${estreita.height}px`,
    "--logo-w-larga": `${larga.width}px`,
    "--logo-h-larga": `${larga.height}px`,
  } as CSSProperties;
}

export function BookieBadge({ bookie = "", className = "", idioma }: BookieBadgeProps) {
  const F = textoDaForma(idioma);
  const nomeCru = bookie.trim();

  /*
   * Campo vazio: a planilha não informou a casa (#226).
   *
   * Isto é **ausência**, e não "casa fora do registro" — por isso sai como
   * texto apagado, sem pílula e sem o pontinho. Pílula com a palavra dentro
   * leria como uma casa chamada "No bookmaker", que é exatamente a confusão
   * que o `SEM_CASA = "Sem Casa"` causava até esta issue: ele caía no ramo de
   * baixo e a tela escrevia "Sem Casa — bookmaker not yet registered" — a
   * frase de cadastro, que a #416 tirou.
   *
   * Antes daqui saía `null`, e os três lugares que mostram a casa de UMA
   * aposta ficavam com buraco: a célula da coluna "Bookmaker" na visão de
   * tabela, e a linha do detalhe com o rótulo escrito e nada ao lado. O
   * comentário do `logo`, acima, já contava essa história: "o detalhe da
   * aposta saía 'Casa:' e mais nada".
   *
   * Quem mostra casa de uma LISTA agregada (`stats.bookies`) nunca cai aqui:
   * `stats.ts` descarta aposta sem casa do ranking global. E a linha compacta
   * do /dashboard tem guarda própria (`bet.casa && …`), de propriedade dela:
   * naquela linha o espaço é de três itens e a palavra atropelaria a tip.
   */
  if (!nomeCru) {
    return (
      <span
        className={`text-[10.5px] font-bold tracking-tight text-[var(--text-2)] whitespace-nowrap ${className}`}
      >
        {F.campoVazio.casa}
      </span>
    );
  }

  const casa = encontrarCasa(nomeCru);

  /*
   * Casa fora do registro: sai só com o nome, como veio da planilha (#416).
   *
   * Antes dela, saía com uma bolinha cinza antes do nome e com o `title`
   * "<casa> — bookmaker not yet registered". Aquilo foi desenhado para o caso
   * raro que o comentário do registro descreve — "uma casa nova que entre sem
   * arquivo" —, e medido em 13/12/2026 era o caso de **1235 das 1340
   * apostas**: 151 selos de cadastro contra 9 logos na página de apostas. O
   * site anunciava, em 92% das suas linhas, que faltava cadastrar algo que o
   * visitante não tem como entender — e a casa da aposta era exatamente a que
   * a planilha trouxe. O que falta é arte, e isso é a #411.
   *
   * O `title` leva o nome, como a casa cadastrada já faz. A pílula neutra
   * fica: ela segura a geometria da linha e não inventa cor de marca, que é a
   * parte deste caminho que sempre esteve certa.
   *
   * Leva `CONTORNO` fixo porque o fundo dela é fixo: `--bg-tinted` dá 1,20:1
   * contra o cartão, abaixo do mesmo teto que escolhe as nove casas de marca
   * branca. A conta não roda aqui porque o valor é `var()` e não hexadecimal —
   * o que se mede é o token, e quem o mede é `tema.spec.ts`. Não dá para
   * conferir na tela: medido em 22/12/2026, as 92 casas que a operação usa têm
   * todas pílula, então este ramo não aparece em dado nenhum da suíte.
   */
  if (!casa) {
    return (
      <span
        className={`${BASE} ${CONTORNO} bg-[var(--bg-tinted)] text-[var(--text)] ${className}`}
        title={nomeCru}
      >
        {nomeCru}
      </span>
    );
  }

  return (
    <span
      className={`${BASE} ${CONTORNO_NO_CLARO.has(casa) ? CONTORNO : ""} ${className}`}
      style={{ backgroundColor: casa.bg, color: casa.fg }}
      title={casa.nome}
    >
      {casa.logo ? (
        /* Logo negativa da casa: já traz o nome escrito, então substitui
           monograma e texto na tela. O nome vai escrito para o leitor de tela
           ao lado: o `title` do elemento pai não é lido por ele, e o detalhe
           da aposta saía "Casa:" e mais nada. Por isso o alt é vazio: com os
           dois, o nome seria lido duas vezes. */
        <>
          {casa.logoCompacta ? (
            /* Duas artes: o símbolo abaixo de `sm:`, o letreiro a partir dele.
               `<picture>` e não duas `<img>` com `hidden`, porque o navegador
               busca só a que casa com a media query — imagem escondida por
               `display:none` continua a ser baixada.
               O `<picture>` fica como item flex da pílula, sem `display:contents`.
               Com ele a pílula dava 66,5px em vez de 62,75: `contents` entrega os
               filhos do picture ao flex do pai, e aí o `<source>` — que não
               desenha nada — vira item flex, come um `gap-1` de 3,75px e empurra
               a logo do centro (13,13px de um lado contra 9,38 do outro). A
               `<img>` é medida pelas classes dela de qualquer maneira: as
               variáveis estão nela, não no embrulho.
               Sem `biome-ignore` aqui de propósito: o `noImgElement` não
               alcança `<img>` dentro de `<picture>`, e a supressão saía como
               `suppressions/unused`. Quem precisa dela é o ramo de baixo. */
            <picture>
              <source media="(min-width: 640px)" srcSet={`/casas/${casa.logo}`} />
              <img
                src={`/casas/${casa.logoCompacta}`}
                alt=""
                loading="lazy"
                decoding="async"
                className="block object-contain mx-auto w-[var(--logo-w)] h-[var(--logo-h)] sm:w-[var(--logo-w-larga)] sm:h-[var(--logo-h-larga)]"
                style={dimensoesDaLogo(casa.logoRatio ?? 3, casa.logoCompactaRatio)}
              />
            </picture>
          ) : (
            /* biome-ignore lint/performance/noImgElement: são 137 arquivos de arte para 136 casas, já no tamanho final e já com loading lazy e decoding async. 118 são SVG, que o next/image não otimiza sem `dangerouslyAllowSVG`; as outras 19 são WebP de 32 a 148px de altura, e a mais baixa delas ainda é mais do que o triplo do que a pílula desenha — otimizá-las não tiraria byte nenhum e poria um servidor de imagem no caminho. */
            <img
              src={`/casas/${casa.logo}`}
              alt=""
              loading="lazy"
              decoding="async"
              className="block object-contain mx-auto w-[var(--logo-w)] h-[var(--logo-h)] sm:w-[var(--logo-w-larga)] sm:h-[var(--logo-h-larga)]"
              style={dimensoesDaLogo(casa.logoRatio ?? 3)}
            />
          )}
          <span className="sr-only">{casa.nome}</span>
        </>
      ) : (
        <>
          {/* As iniciais são desenho: o nome vem logo depois, por extenso. */}
          <span
            aria-hidden="true"
            className="w-3.5 h-3.5 rounded-full flex items-center justify-center text-[8.5px] font-black shrink-0"
            style={{ backgroundColor: "rgba(255,255,255,0.22)" }}
          >
            {monograma(casa.nome)}
          </span>
          <span>{casa.nome}</span>
        </>
      )}
    </span>
  );
}
