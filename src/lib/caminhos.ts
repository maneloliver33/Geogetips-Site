/**
 * Os endereços do site: que idiomas existem, e o slug de cada rota.
 *
 * ## Chave em português, slug em inglês (#128)
 *
 * A chave é identificador e **não se traduz**; o slug é o que a pessoa lê na
 * barra de endereço e muda com o idioma. É a mesma divisão que o resto do
 * dicionário já usa, e o docblock de `src/texto/rotas.ts` a previu com estas
 * palavras: *"o caminho da rota não entra. Ele é identificador"*.
 *
 * Então `painel` continua sendo a chave em todo lugar — em `rotas.ts`, em
 * `moldura.ts`, no 404 — e só o que sai na URL vira `dashboard`.
 *
 * ## Por que `tipsters` e não `admins`
 *
 * "Adm" é o jargão do grupo para quem envia as entradas. O equivalente em
 * inglês desse papel é *tipster*, não administrador — `admins` diria outra
 * coisa. E `stats` em vez de `statistics` por ser o que as pessoas digitam.
 *
 * ## Dois idiomas, com o encanamento que já estava pronto
 *
 * O encanamento veio **antes** de publicar, de propósito: com endereço
 * indexado, mover rotas custaria redirecionamento e o que o buscador já tivesse
 * guardado. A #449 ligou o português em cima dele, e o que a aposta comprou
 * mede-se pelo que **não** foi preciso tocar — o segmento `[locale]`, o
 * `hreflang`, o sitemap (que já era idioma × rota) e o `middleware` dobraram
 * sozinhos, sem uma linha de reforma.
 *
 * O que foi preciso tocar foram as 24 tabelas `Record<Idioma, …>`, e isso é o
 * desenho a funcionar: nenhuma delas podia ser esquecida, porque o compilador
 * as cobrou todas de uma vez.
 *
 * ## O que ficou por fazer, sem arredondar
 *
 * A prosa que estava aqui dizia **oito arquivos**. Eram três entradas em
 * `PENDENTES`, e hoje é **uma**: `src/app/opengraph-image.tsx`, o cartão de
 * prévia, que fica fora do segmento e tem saída na #453. As outras duas foram
 * para as desculpadas de `caminhos.test.ts` — o `/_not-found` não tem segmento
 * de idioma para ler, e um layout de raiz nunca vê o parâmetro do segmento.
 *
 * Essa última é o defeito aceite da #511, agora com custo real: toda página
 * portuguesa declara `lang="en"`. A porta por tentar é a #634. Está escrito em
 * `caminhos.test.ts`, com as linhas do Next que fecham cada saída, para não
 * depender de ninguém se lembrar.
 */

/** Os idiomas que o site publica hoje. */
export const IDIOMAS = ["en", "pt"] as const;

export type Idioma = (typeof IDIOMAS)[number];

/** O idioma de `/`, para onde a raiz redireciona. */
export const IDIOMA_PADRAO: Idioma = "en";

/**
 * A etiqueta de língua de cada idioma publicado, nos dois formatos que o
 * documento precisa.
 *
 * ## O que esta tabela era, e deixou de ser
 *
 * Entre a #128 e a #218 ela guardava uma **divergência**: a rota `/en` existia
 * e o dicionário de `src/texto` ainda estava em português, então ela devolvia
 * `pt-BR` para o `lang` do `<html>` enquanto o segmento dizia `en`. Isso era
 * de propósito, e era a verdade — *a versão pt-BR desta página está em `/en`*
 * —, porque dizer `en` antes de traduzir faria o leitor de tela ler português
 * com fonética inglesa e o buscador indexar a página na língua errada.
 *
 * A #218 traduziu o dicionário, e a divergência acabou. O que a tabela guarda
 * agora é só o que `IDIOMAS` não tem como dar: a **região** que o Open Graph
 * exige. Ela não é mais um registro de estado provisório.
 *
 * `e2e/acessibilidade.spec.ts` continua conferindo que o idioma declarado é o
 * idioma do texto, e fica vermelho se esta tabela voltar a mentir.
 *
 * ## Por que `en_US` com grafia britânica
 *
 * O glossário da #218 fixou inglês britânico — "Maths", "Analysed odd",
 * "colour" — e o `og` aqui é `en_US`. A discordância é **decidida**, não
 * esquecida: o `og:locale` é dica de região para quem monta a prévia do link,
 * e o mercado maior é o americano; a grafia é da voz do site. Não há teste que
 * case os dois de propósito, porque casá-los obrigaria a escolher entre perder
 * a região maior e reescrever a voz.
 *
 * ## Por que o `nome` mora aqui, e não num dicionário (#446)
 *
 * Porque ele **não varia com o idioma da tela**. O seletor escreve cada
 * idioma no próprio idioma — English, Português, Español — e isso é a razão
 * de ser dele: quem não lê a língua em que o site está precisa reconhecer a
 * sua na lista. "Portuguese" escrito para quem só lê português não serve.
 *
 * Posto num dicionário, o nome de cada idioma apareceria uma vez por
 * dicionário — três idiomas vezes três dicionários, nove cópias de três
 * strings que têm de ser idênticas. A primeira que divergisse só apareceria
 * para quem estivesse naquele idioma, que é exatamente quem não consegue
 * conferir. Aqui é uma por idioma, e `Record<Idioma, ...>` cobra a entrada
 * no dia em que o idioma entrar.
 *
 * O que **é** texto de dicionário são os rótulos do controle — o `aria-label`
 * do botão e o título da fila do rodapé —, e esses estão em `moldura.ts`.
 */
const TEXTO_EM: Record<Idioma, { lang: string; og: string; nome: string }> = {
  en: { lang: "en", og: "en_US", nome: "English" },
  pt: { lang: "pt-BR", og: "pt_BR", nome: "Português" },
};

/**
 * A etiqueta do texto de um idioma: `lang` para o `<html>`, `og` para o
 * Open Graph.
 *
 * São dois formatos da mesma coisa, e nenhum sai do outro por substituição:
 * `pt-BR` vira `pt_BR`, mas `en` precisa de região (`en_US`) que o primeiro
 * não tem. Por isso a tabela guarda os dois.
 */
export function textoEm(idioma: Idioma): { lang: string; og: string; nome: string } {
  return TEXTO_EM[idioma];
}

/**
 * O slug de cada rota, sem o prefixo de idioma.
 *
 * A home é `""` e não `"/"`: o caminho dela é o próprio prefixo (`/en`), e uma
 * barra a mais aqui sairia como `/en/` no sitemap e no canônico.
 *
 * `termos` e `privacidade` entraram com a #312, e seguem a mesma regra que as
 * outras: chave em português, slug em inglês. São as duas únicas que o menu de
 * cima e os atalhos do 404 **não** listam — pelo precedente da calculadora,
 * estar aqui não obriga entrada neles. Quem as lista é o rodapé, que é onde
 * link jurídico pertence.
 *
 * `produtos` entrou com a #13, e é `/products` e não `/products-and-services`
 * pelo mesmo motivo que `stats` não é `statistics`, logo acima: é o que as
 * pessoas digitam. O título inteiro continua em `rotas.ts`.
 *
 * Ela está aqui **mesmo quando não responde**. A bandeira de
 * `src/lib/bandeiras.ts` decide se a página serve ou redireciona, e este mapa não
 * consulta bandeira nenhuma de propósito: tirar a chave daqui quebraria o
 * canônico e as duas varreduras de `caminhos.test.ts`, que casam chave com
 * pasta no disco. O que uma rota declarada **não** ganha é lugar no sitemap —
 * `calculadora` já mostrava isso antes desta.
 */
const SLUG = {
  home: "",
  painel: "/dashboard",
  apostas: "/bets",
  historico: "/history",
  adms: "/tipsters",
  estatisticas: "/stats",
  perguntas: "/faq",
  calculadora: "/calculator",
  termos: "/terms",
  privacidade: "/privacy",
  produtos: "/products",
  oddlogger: "/oddlogger",
} as const;

export type ChaveDeRota = keyof typeof SLUG;

/** As chaves, para quem precisa percorrer todas (o sitemap, os testes). */
export const CHAVES_DE_ROTA = Object.keys(SLUG) as ChaveDeRota[];

/**
 * O caminho público de uma rota, já com o idioma.
 *
 * `caminho("home")` dá `/en`; `caminho("painel")` dá `/en/dashboard`.
 */
export function caminho(chave: ChaveDeRota, idioma: Idioma = IDIOMA_PADRAO): string {
  return `/${idioma}${SLUG[chave]}`;
}

/**
 * O idioma é um dos publicados?
 *
 * O segmento `[locale]` casa com **qualquer** coisa, então sem esta pergunta
 * `/qualquer-coisa` renderizaria a home com `lang="qualquer-coisa"`. Quem a
 * usa é o layout do segmento, junto de `generateStaticParams`.
 */
export function idiomaPublicado(valor: string): valor is Idioma {
  return (IDIOMAS as readonly string[]).includes(valor);
}

/**
 * Os primeiros segmentos que não vivem sob o idioma.
 *
 * `/api/*` é dado, e não página. `/icon` e `/opengraph-image` são os arquivos
 * de metadado do Next, que ficam na raiz de `app/` — e por isso respondem sem
 * prefixo. `_next` é o próprio empacotador.
 *
 * `robots.txt` e `sitemap.xml` não estão na lista porque já têm ponto no nome,
 * e `destinoDoIdioma` deixa passar tudo o que tem ponto.
 */
export const FORA_DO_IDIOMA = ["api", "_next", "icon", "opengraph-image"] as const;

/**
 * Para onde um endereço sem idioma tem de ir — ou `null`, se ele fica onde está.
 *
 * É a decisão do `middleware`, aqui fora para poder ser testada sem subir
 * servidor. Serve para **endereço sem o prefixo continuar funcionando**: `/`
 * vai para `/en`, e `/dashboard` para `/en/dashboard`. Quem digita, cola de uma
 * anotação antiga ou corta o prefixo da barra de endereço chega na página, em
 * vez de num 404.
 *
 * O que ela **não** faz é cuidar do 404: quem cuida é `src/app/not-found.tsx`,
 * na raiz, que o Next serve para qualquer endereço sem rota. Então um caminho
 * que não existe cai na página do site com ou sem o prefixo, e esta função não
 * precisa adivinhar quais caminhos existem.
 *
 * Quem tem ponto no nome passa direto, e passar é o certo: é arquivo de
 * `public/` (as fontes, o ícone) ou endereço de norma (`robots.txt`,
 * `sitemap.xml`). Prefixar `/sitemap.xml` o esconderia; não prefixar
 * `/index.html` o deixa cair no 404 do site, que é onde ele tem de cair.
 */
/**
 * As rotas que só existem com bandeira de ambiente ligada (#13).
 *
 * Elas estão no `SLUG` como as outras — precisam estar, pelo canônico e pelas
 * duas varreduras de `caminhos.test.ts` — e é esta lista que diz quais delas
 * podem **não responder**.
 *
 * Quem lê a bandeira é o `middleware`, não este arquivo: aqui mora caminho, e
 * caminho não sabe de ambiente. A fronteira é a mesma que o docblock do topo
 * fixou — o que muda com o pedido fica fora daqui, testável sem servidor.
 */
export const ROTAS_DE_BANDEIRA = [
  "produtos",
  "oddlogger",
] as const satisfies readonly ChaveDeRota[];

/**
 * De que rota é este caminho — a volta de `caminho()`.
 *
 * `caminho("painel", "en")` dá `/en/dashboard`; esta devolve
 * `{ chave: "painel", idioma: "en" }` a partir dele, e `null` para endereço que
 * não é de rota conhecida.
 *
 * ## Por que o seletor de idioma precisa disto (#445)
 *
 * Para trocar de idioma **sem tirar a pessoa da página em que ela está**. Sem a
 * volta, o seletor só sabe mandar todo mundo para a home do idioma escolhido, e
 * perder a página é a forma mais rápida de alguém desistir de trocar.
 *
 * ## As três decisões do desenho
 *
 * **Compara contra o caminho montado**, e não contra o slug datilografado: com
 * o segundo idioma, `/fr/produits` entra sozinho nesta conta, sem ninguém vir
 * editar uma tabela aqui.
 *
 * **Devolve o idioma junto**, e não só a chave. O motivo é o da #396, escrito
 * no docblock de `rotaDeBandeira` abaixo: quem usa o resultado tem de dizer o
 * que faz com o idioma, senão endereço de outro idioma cai na home inglesa sem
 * ninguém perceber.
 *
 * **Casa o caminho inteiro, não o começo dele.** `/en/products/extra` e
 * `/en/productsx` dão `null`, e isso é decidido, não acidente: hoje nenhuma
 * rota do `SLUG` tem rota filha, e inventar que `/en/bets/123` "é a rota
 * apostas" faria o seletor prometer uma página que o site não tem. No dia em
 * que existir rota filha, é aqui que a decisão muda — e as provas de
 * `caminhos.test.ts` que fixam os dois casos acima vão acusar.
 *
 * ## O que ela não precisa filtrar
 *
 * Nada de `FORA_DO_IDIOMA` (`/api`, `/_next`, `/icon`, `/opengraph-image`) nem
 * endereço com ponto, que `destinoDoIdioma` trata na ida. Aqui a igualdade
 * exata já os exclui: todo caminho de rota é `/<idioma>` mais um slug sem
 * ponto, então `/api/bets` não casa com nenhum. Guarda explícita para eles
 * seria linha que nenhuma entrada alcança — e a prova
 * "não vê rota no que está fora do idioma" é que mantém isto verdadeiro.
 */
export function rotaDoCaminho(
  pathname: string
): { chave: ChaveDeRota; idioma: Idioma } | null {
  // A barra no fim é recortada para quem chama esta função **direto** — os
  // testes e a sonda do middleware. O pedido que vem da internet não chega
  // assim: o Next normaliza com 308 antes do middleware rodar, e isso está
  // medido na #402. A prosa anterior dizia que sem o recorte "a página
  // renderizaria", e isso era falso.
  const limpo = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  for (const chave of CHAVES_DE_ROTA) {
    for (const idioma of IDIOMAS) {
      if (limpo === caminho(chave, idioma)) return { chave, idioma };
    }
  }
  return null;
}

/**
 * A chave da rota de bandeira que este caminho pede, ou `null`.
 *
 * ## Por que o `middleware` precisa disto
 *
 * Porque a decisão tem de ser tomada **antes de qualquer renderização**.
 * `notFound()` dentro da página foi a primeira tentativa e não funcionou: a
 * casca do documento saía `<html id="__next_error__">`, sem `lang`. As três
 * medições e o motivo estão no docblock de `src/middleware.ts`; a #390 guarda
 * a limitação do Next.
 *
 * Esta função é só o reconhecimento do caminho, e fica aqui — e não no
 * `middleware` — para ser testada sem subir servidor, como `destinoDoIdioma`.
 * Quem lê a bandeira e decide o que fazer é o `middleware`.
 *
 * ## Ela não vê `public/`, e isso é decidido (#538)
 *
 * Casa `/<idioma>/<slug>`, logo `/oddlogger/logo.png` devolve `null` e o
 * arquivo é servido mesmo com a bandeira desligada. Medido no site no ar.
 *
 * Não é esquecimento: foi decidido em 18/12/2026 que a bandeira é de rota, e
 * que isto fica dito em vez de consertado. Quem puser arquivo em `public/`
 * para uma tela ainda não publicada está a publicar esse arquivo. O porquê
 * inteiro está no docblock de `src/lib/bandeiras.ts`.
 */
export function rotaDeBandeira(
  pathname: string
): { chave: ChaveDeRota; idioma: Idioma } | null {
  // Escrita em cima de `rotaDoCaminho`, e não com laço próprio: eram o mesmo
  // laço, e duas cópias é a próxima divergência — conserto numa, esquecimento
  // na outra, e ninguém acusa. O que esta função acrescenta é só o filtro de
  // escopo, porque a pergunta do `middleware` não é "de que rota é este
  // caminho", é "este caminho é de rota atrás de bandeira".
  //
  // Devolve **qual** idioma casou, e não só a chave (#396). A primeira versão
  // devolvia a chave sozinha, e o `middleware` então redirecionava com
  // `caminho("home")` — o idioma padrão. O laço já se preparava para o segundo
  // idioma; três linhas depois a informação era jogada fora, e `/fr/products`
  // com a bandeira desligada iria para a home **inglesa**. O tipo é o que
  // impede isso de voltar: quem usar o resultado tem de dizer o que faz com o
  // idioma.
  const achada = rotaDoCaminho(pathname);
  if (!achada) return null;
  return (ROTAS_DE_BANDEIRA as readonly ChaveDeRota[]).includes(achada.chave)
    ? achada
    : null;
}

/**
 * O endereço desta mesma página noutro idioma — o que o seletor da #446 precisa.
 *
 * É a ida e a volta encadeadas: `rotaDoCaminho` descobre de que rota é o
 * endereço, e `caminho` monta o dela no idioma pedido.
 *
 * **Quando o endereço não é de rota conhecida, o destino é a home do idioma.**
 * É o único endereço que seguramente existe nele. A alternativa seria devolver
 * `null` e deixar o seletor decidir, mas então cada lugar que o usasse decidiria
 * de novo — e a decisão errada é silenciosa: um `href` vazio parece um link e
 * não leva a lugar nenhum.
 *
 * Fica aqui, e não no componente, por dois motivos: é caminho puro, como tudo
 * nesta seção, e o vitest deste projeto não lê `.tsx` — dentro do componente
 * ela só seria provável lendo o arquivo como texto, que é prova de forma e não
 * de resposta.
 *
 * ## A busca vem junto, e por que ela é um parâmetro (#458)
 *
 * O idioma mora no caminho, mas **o estado da tela mora na busca**: a janela do
 * painel, os filtros das apostas, a aba escolhida. Até a #458 o seletor trocava
 * de idioma e deixava tudo isso para trás — quem tinha filtrado por esporte e
 * casa recomeçava a filtrar. Não é perda de página; é perda de trabalho.
 *
 * `busca` entra por parâmetro, e não lida aqui dentro, porque esta função é
 * pura e tem de continuar a ser: `window` não existe no servidor, e é essa
 * pureza que deixa o vitest cobrir a função em vez de só a forma do arquivo.
 * Quem a tem é o componente, e a #458 mediu o custo disso.
 *
 * Aceita com ou sem `?` na frente — `useSearchParams().toString()` devolve sem,
 * `window.location.search` devolve com. Normalizar aqui é uma linha, e é aqui
 * que ela tem de estar: no ponto de chamada, errar o lado dá
 * `/en/dashboard??janela=90D` quando a fonte traz o `?`, ou
 * `/en/dashboardjanela=90D` quando não traz. Nenhum dos dois reprova em lado
 * nenhum, e os dois são link que não leva ao recorte que a pessoa escolheu.
 */
export function mesmaRotaEm(pathname: string, idioma: Idioma, busca = ""): string {
  const rota = rotaDoCaminho(pathname);
  const base = caminho(rota?.chave ?? "home", idioma);
  const limpa = busca.replace(/^\?/, "");
  return limpa ? `${base}?${limpa}` : base;
}

export function destinoDoIdioma(pathname: string): string | null {
  const primeiro = pathname.split("/")[1] ?? "";
  if (idiomaPublicado(primeiro)) return null;
  if ((FORA_DO_IDIOMA as readonly string[]).includes(primeiro)) return null;
  if (pathname.includes(".")) return null;
  return `/${IDIOMA_PADRAO}${pathname === "/" ? "" : pathname}`;
}
