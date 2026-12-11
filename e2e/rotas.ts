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

export const ROTA = {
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
} as const;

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
