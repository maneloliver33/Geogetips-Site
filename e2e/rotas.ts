/**
 * Os endereços que a suíte de tela visita, num lugar só.
 *
 * ## Por que existe (#128)
 *
 * A suíte citava os sete slugs **167 vezes**, em literal — mais do que o
 * próprio site, que os cita 161. `/calculadora` aparecia 1 vez em `src` e 26
 * aqui; `/painel`, 7 contra 57. Com isso, renomear uma rota era uma mudança de
 * duas linhas no site e de dezenas na suíte, e o diff do movimento ficava
 * impossível de revisar.
 *
 * Com o mapa, a mesma renomeação é **uma linha por rota**, aqui — e foi
 * exatamente isso que o passo 2 da #128 fez: oito valores.
 *
 * ## O que este arquivo NÃO é
 *
 * Não importa nada de `src/`, de propósito. Se ele lesse o mapa de caminhos do
 * site, a suíte passaria a conferir o site contra ele mesmo: mudar o slug nos
 * dois lados de uma vez ficaria verde, que é exatamente o que um teste de tela
 * existe para impedir. Os valores aqui são datilografados, e é isso que os faz
 * valer como afirmação independente.
 *
 * ## O que não entra aqui
 *
 * Só caminho de página. Fora ficam, e por razões diferentes:
 *
 * - `/api/bets`, `/api/resumo`, `/sitemap.xml`, `/icon`, `/opengraph-image` —
 *   não são páginas, e não andam com o idioma;
 * - `#roi` e `#conteudo` — âncora é id de elemento, não endereço;
 * - `/nao-existe` e companhia — sentinelas que precisam continuar **não**
 *   existindo;
 * - chave e valor de consulta (`?grupo=sigma`, `?aba=Agosto26`, `?resultado=green`)
 *   — vocabulário da planilha e do código, que não se traduz;
 * - o nome do arquivo CSV (`geogetips-agosto26-green.csv`) — ali `geogetips` é
 *   marca e o resto é slug de aba, nenhum dos dois é rota.
 */

/**
 * Os endereços **por idioma**, datilografados (#448).
 *
 * ## Por que uma dimensão a mais, com um idioma só
 *
 * Porque a prova de língua precisa visitar a mesma rota em cada idioma, e sem
 * esta dimensão não há como escrever isso — só como escrever `/pt/dashboard` em
 * literal, espalhado, que é o que este arquivo existe para não acontecer.
 *
 * Os valores continuam **datilografados**, e a cerca de não importar `src/`
 * continua de pé: o dia em que o português entrar, é aqui que se escreve a
 * segunda coluna, à mão, e é isso que a faz valer como afirmação independente.
 * Um `caminho("painel", "pt")` aqui deixaria a suíte concordar com o site.
 *
 * ## Por que `ROTA` continua existindo
 *
 * Porque 229 asserções da suíte a usam, e quase nenhuma delas mede texto: medem
 * tema, alvo de toque, enquadramento, resposta 200. Essas não ganham nada
 * rodando três vezes — ganham tempo de espera, que é o risco que a #448 nomeia.
 * `ROTA` é o atalho para o idioma em que elas rodam, e quem precisa de idioma
 * pede `ROTAS` explicitamente.
 */
export const ROTAS = {
  en: {
    home: "/en",
    painel: "/en/dashboard",
    apostas: "/en/bets",
    historico: "/en/history",
    adms: "/en/tipsters",
    estatisticas: "/en/stats",
    perguntas: "/en/faq",
    calculadora: "/en/calculator",
    termos: "/en/terms",
    privacidade: "/en/privacy",
  },
  // A coluna portuguesa da #449, datilografada como a de cima manda.
  //
  // Os slugs repetem-se de propósito: `SLUG`, em `src/lib/caminhos.ts`, não é
  // por idioma — `/pt/dashboard` e `/en/dashboard` são o mesmo endereço com
  // outra língua, e só o conteúdo muda. Escrevê-los à mão outra vez é o que
  // faz desta coluna uma afirmação, e não um eco: se alguém traduzir um slug
  // no site sem o escrever aqui, a suíte bate numa 404 em vez de concordar.
  pt: {
    home: "/pt",
    painel: "/pt/dashboard",
    apostas: "/pt/bets",
    historico: "/pt/history",
    adms: "/pt/tipsters",
    estatisticas: "/pt/stats",
    perguntas: "/pt/faq",
    calculadora: "/pt/calculator",
    termos: "/pt/terms",
    privacidade: "/pt/privacy",
  },
} as const;

/**
 * O idioma em que roda tudo o que **não** mede texto.
 *
 * A decisão da #448, com o motivo: tema, alvo de toque, enquadramento e código
 * de resposta não mudam com o idioma, e multiplicá-los por três custaria o
 * tempo da suíte sem comprar afirmação nenhuma. O que roda em todos os idiomas
 * é a prova de língua de `acessibilidade.spec.ts`, porque é a única coisa que
 * só se pode conferir visitando cada idioma.
 *
 * Uma correção da #449: **o alvo de toque muda, em largura.** A altura vem do
 * `line-height` e não muda com a língua; a largura vem do texto, e o seletor de
 * idioma escreve o autônimo — "Português" numa página inglesa, "English" numa
 * portuguesa. A varredura reprova por qualquer das duas dimensões
 * (`if (r.width < 24 || r.height < 24)`), então a frase acima estava errada na
 * metade que mais importa. Hoje nenhum dos dois autônimos falha em largura, mas
 * o motivo escrito tem de ser esse, e não "não muda": idioma novo entra com
 * medição própria, que é a #640.
 *
 * Fica datilografado, e não `Object.keys(ROTAS)[0]`: o dia em que o português
 * entrar, esta linha é uma escolha a tomar — rodar o enquadramento no idioma de
 * texto mais comprido, por exemplo — e não um acidente de ordem de chave.
 *
 * O português entrou na #449, e a escolha foi **ficar em inglês**, por ora. O
 * argumento do texto mais comprido é real e o português costuma sê-lo — mas
 * virar esta linha move 229 asserções de uma vez, e um diff desse tamanho
 * escondido dentro do PR que liga o idioma não é como se decide isso. Fica
 * como pergunta própria, na #640, com a medição que ela pede: quais destas
 * provas de enquadramento de fato apertam, e em que largura.
 *
 * Não é exportada: quem precisa dela usa `ROTA`, que é ela aplicada. Exportar
 * sem consumidor faz o `npm run morto` acusar, com razão.
 */
const IDIOMA_DA_SUITE = "en";

/** Os idiomas que a suíte conhece, para quem precisa percorrer todos. */
export const IDIOMAS_DA_SUITE = Object.keys(ROTAS) as (keyof typeof ROTAS)[];

/**
 * O mapa do idioma padrão da suíte — o que 229 asserções já usam.
 *
 * Mantido como atalho de propósito: trocar os 229 sítios por `ROTAS.en.painel`
 * seria um diff ilegível para não mudar afirmação nenhuma, e este arquivo
 * existe exatamente para que renomear rota seja uma linha e não dezenas.
 */
export const ROTA = ROTAS[IDIOMA_DA_SUITE];

export type Chave = keyof typeof ROTA;

/** Escapa o caminho para entrar numa regex sem que `/` ou `.` virem outra coisa. */
function escapar(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Casa a URL que **termina** nesta rota.
 *
 * Por construtor, e não por interpolação dentro de uma literal de regex: o
 * caminho tem barra, e desde o passo 2 da #128 tem prefixo de idioma e mais
 * uma. Montar `/${ROTA.painel}$/` à mão daria uma regex diferente da que se
 * lê.
 */
export function fim(chave: Chave): RegExp {
  return new RegExp(`${escapar(ROTA[chave])}$`);
}

/**
 * Casa a URL que **contém** esta rota, opcionalmente seguida de um trecho.
 *
 * O `depois` é fragmento de regex, não texto: quem chama escreve
 * `dentro("apostas", "\\?.*grupo=sigma")`. É afiado de propósito — a
 * alternativa era um ajudante por formato de consulta.
 */
export function dentro(chave: Chave, depois = ""): RegExp {
  return new RegExp(escapar(ROTA[chave]) + depois);
}
