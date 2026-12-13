import { type NextRequest, NextResponse } from "next/server";
import { MOSTRAR_PRODUTOS } from "@/lib/bandeiras";
import { caminho, destinoDoIdioma, rotaDeBandeira } from "@/lib/caminhos";

/**
 * ## Por que a rota desligada **redireciona**, em vez de dar 404
 *
 * Porque 404 com a casca do site não é alcançável daqui, e isso foi medido
 * três vezes antes de eu desistir dele:
 *
 * | tentativa | status | casca |
 * | --- | --- | --- |
 * | `notFound()` nas duas metades da página | 404 | `<html id="__next_error__">`, sem `lang` |
 * | `notFound()` só no componente | 404 | igual — não era a guarda do metadado |
 * | reescrita daqui para caminho sem rota | 404 | igual, e **sem `<title>`** |
 *
 * O motivo está no docblock de `src/app/layout.tsx`: a casca completa é a da
 * rota interna `/_not-found`, que o build **gera como arquivo**. Quem passa por
 * aqui renderiza de forma dinâmica, e `notFound()` em renderização dinâmica
 * perde a casca — é o defeito que a #347 fechou para as outras entradas de
 * 404, e que para quem lê sem JavaScript (o robô de prévia do Telegram, do
 * WhatsApp) é uma página em branco.
 *
 * Redirecionar não tem esse problema porque **não tem corpo**: não há casca
 * para quebrar. E diz a verdade melhor que 404 — a tela existe, só não está
 * publicada. Quem acerta o endereço vai para a home, em vez de uma página de
 * erro sobre algo que não é erro.
 *
 * 307, e não 308, pelo mesmo motivo do prefixo de idioma logo acima: no dia em
 * que a bandeira ligar, um 308 já estaria guardado no navegador de quem tentou
 * antes, sem data para vencer.
 *
 * A #390 registra a limitação do Next com as três medições, para a próxima
 * rota atrás de bandeira não repetir o caminho.
 */

/**
 * Põe o prefixo de idioma em quem chegou sem ele (#128).
 *
 * `/` vai para `/en`, que foi a decisão, e `/dashboard` vai para
 * `/en/dashboard`: endereço sem o prefixo continua levando à página. O 404 não
 * depende daqui — quem o serve é `src/app/not-found.tsx`, na raiz.
 *
 * ## 307, e não 308
 *
 * O redirecionamento é temporário de propósito. Com o segundo idioma, `/`
 * passa a olhar o `Accept-Language` em vez de mandar sempre para `/en` — e um
 * 308 já estaria guardado no navegador de quem visitou antes, sem data para
 * vencer.
 *
 * A decisão em si está em `destinoDoIdioma`, em `src/lib/caminhos.ts`, onde os
 * testes a alcançam sem subir servidor.
 */
export function middleware(pedido: NextRequest): NextResponse {
  const destino = destinoDoIdioma(pedido.nextUrl.pathname);
  if (destino) {
    const url = pedido.nextUrl.clone();
    url.pathname = destino;
    return NextResponse.redirect(url);
  }

  // Rota atrás de bandeira, com a bandeira desligada: vai para a home. O
  // porquê de não ser 404 está no docblock acima, com as três medições.
  //
  // A ordem entre as duas decisões **não** muda o resultado, e a #13 afirmou o
  // contrário aqui. Medido nas duas ordens, chamando esta função com
  // `NextRequest`: as nove entradas provadas dão resposta idêntica (#398).
  //
  // O motivo é `rotaDeBandeira`, que compara contra o caminho **montado** —
  // `caminho()` sempre escreve o prefixo de idioma. Então `/products` sem
  // prefixo nunca casa com a rota de bandeira, em ordem nenhuma: este ramo não
  // é alcançável antes de o prefixo existir.
  //
  // A ordem fica assim mesmo assim, e por um motivo que se sustenta: ler o
  // prefixo primeiro é a decisão mais barata e não depende de como
  // `rotaDeBandeira` compara. Se um dia ela voltar a comparar por slug, a
  // ordem passa a importar de verdade — e aí quem tem de dizer isso é
  // `src/middleware.test.ts`, não este comentário.
  const bandeira = rotaDeBandeira(pedido.nextUrl.pathname);
  if (bandeira?.chave === "produtos" && !MOSTRAR_PRODUTOS) {
    const url = pedido.nextUrl.clone();
    // A home **do idioma que casou** (#396), e não a do padrão: quem pede
    // `/fr/products` com a bandeira desligada fica em francês.
    url.pathname = caminho("home", bandeira.idioma);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

/**
 * O que o middleware nem chega a ver.
 *
 * `_next/static` e `_next/image` são o empacotador e o otimizador de imagem:
 * são a maioria dos pedidos de uma visita, e nenhum deles é página. Deixar
 * fora do filtro é mais barato do que decidir e devolver `next()`.
 */
export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
