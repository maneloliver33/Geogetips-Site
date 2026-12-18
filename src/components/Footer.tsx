import { SeletorIdioma } from "@/components/SeletorIdioma";
import type { Idioma } from "@/lib/caminhos";
import { Table2 } from "lucide-react";
import { LinkInterno } from "@/components/LinkInterno";
import { MarcaG } from "@/components/MarcaG";
import { IconeTelegram, IconeX } from "@/components/Telegram";
import { MOSTRAR_PRODUTOS } from "@/lib/bandeiras";
import { caminho } from "@/lib/caminhos";
import { BEGAMBLEAWARE_URL, TELEGRAM_URL, PLANILHA_URL, X_URL } from "@/lib/constants";
import { textoDaMoldura } from "@/texto/moldura";

// Lido no idioma padrão: a casca da raiz não vê parâmetro de segmento, e
// `headers()` aqui tornaria todas as páginas dinâmicas. Está preso pela lista
// `PENDENTES` de `src/lib/caminhos.test.ts`, que acusa no segundo idioma.
//
// Saiu de lá na #511: o rodapé passou a receber o idioma por propriedade, e o
// que o prendia nunca foi o corpo dele — era **o pai**. Desenhado no layout da
// raiz, ele não via o parâmetro da rota, porque quem está fora do segmento
// `[locale]` não o vê. Agora quem o desenha é `[locale]/layout.tsx`, que vê.
//
// Servidor com propriedade, e não componente de cliente com `useIdioma()`: é o
// padrão que a #507 usou para `AvisoDados` e `Telegram`, e não manda a prosa
// do rodapé para o pacote do cliente.
function linksDoRodape(idioma: Idioma) {
  const T = textoDaMoldura(idioma);
  // O nome `LINKS` é exigido por `Footer.test.ts`, que lê este arquivo como
  // texto e ancora nele. Devolver o array direto deixaria aquela trava cega, e
  // ela avisou: três provas vermelhas quando o nome saiu (#511).
  const LINKS = [
    { label: T.rotas.painel, href: caminho("painel", idioma) },
    { label: T.rotas.apostas, href: caminho("apostas", idioma) },
    { label: T.rotas.historico, href: caminho("historico", idioma) },
    { label: T.rotas.adms, href: caminho("adms", idioma) },
    { label: T.rotas.estatisticas, href: caminho("estatisticas", idioma) },
    { label: T.rotas.perguntas, href: caminho("perguntas", idioma) },
    // A tela da #13, quando a bandeira liga — `src/lib/bandeiras.ts`. Antes dos
    // dois documentos de propósito: link jurídico fecha a fila, e a tela de
    // produto entra junto das outras telas, que é o que ela é.
    ...(MOSTRAR_PRODUTOS
      ? [{ label: T.rotas.produtos, href: caminho("produtos", idioma) }]
      : []),
    // Os dois documentos (#312). Na mesma fila que o resto, e não numa segunda
    // lista: um segundo `<nav>` no rodapé pediria outro rótulo de região e daria
    // ao leitor de tela dois pontos de referência onde há um. O rodapé é a única
    // superfície que os lista — fora do menu de cima e fora dos atalhos do 404.
    { label: T.rotas.termos, href: caminho("termos", idioma) },
    { label: T.rotas.privacidade, href: caminho("privacidade", idioma) },
  ];

  return LINKS;
}

type Props = {
  /**
   * O idioma da moldura. O `/_not-found` passa `IDIOMA_PADRAO` de propósito:
   * aquela rota não tem segmento de idioma para ler, e o docblock de
   * `useIdioma` nomeia esse caso.
   */
  idioma: Idioma;
};

export function Footer({ idioma }: Props) {
  const T = textoDaMoldura(idioma);
  const LINKS = linksDoRodape(idioma);

  return (
    <footer className="border-t border-tinta/[0.07] bg-[var(--bg-alt)] mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-7">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-2.5">
            <MarcaG className="w-7 h-7 text-[var(--text)]" fundo="var(--bg-alt)" />
            <span className="font-serif text-lg tracking-tight text-[var(--text)]">
              Geoge<span className="text-[var(--accent)]">Tips</span>
            </span>
          </div>

          <div className="flex items-center gap-5 flex-wrap">
            <a
              href={TELEGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 py-1.5 text-xs font-bold text-[var(--text)] hover:text-[var(--accent)] transition-colors"
            >
              <IconeTelegram className="w-3.5 h-3.5" />
              <span>@vemproGeogeTips</span>
            </a>

            <a
              href={X_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 py-1.5 text-xs font-bold text-[var(--text)] hover:text-[var(--accent)] transition-colors"
            >
              <IconeX className="w-3.5 h-3.5" />
              <span>@GeogeTips</span>
            </a>

            <a
              href={PLANILHA_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 py-1.5 text-xs font-semibold text-[var(--text-2)] hover:text-[var(--accent)] transition-colors"
            >
              <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{T.rodape.planilha}</span>
            </a>
          </div>

          <nav aria-label={T.rodape.aria}>
            <ul className="flex flex-wrap gap-x-5 gap-y-2 list-none p-0 m-0">
              {LINKS.map((l) => (
                <li key={l.href}>
                  {/* Os 24 px de alvo de toque da WCAG 2.5.8. O `py-1.5` dava a
                      altura, e a largura vinha do texto — o que bastava
                      enquanto o rótulo mais curto era "Adms". Com "FAQ" o link
                      caiu para 22 px e o teste de alvo de toque acusou em cinco
                      telas.

                      Em pixel, e não na escala do Tailwind: a raiz deste site
                      tem **15 px** de fonte (globals.css), então `min-w-6` vale
                      1,5rem = 22,5 px e não alcança o mínimo. O limite da norma
                      é em pixel, e a medida aqui também tem de ser.

                      Como a lista é alinhada à esquerda e os outros rótulos já
                      passam de 24 px, isto não move nada na tela. */}
                  <LinkInterno
                    href={l.href}
                    className="inline-block min-w-[24px] py-1.5 text-xs font-semibold text-[var(--text-2)] hover:text-[var(--accent)] transition-colors"
                  >
                    {l.label}
                  </LinkInterno>
                </li>
              ))}
            </ul>
          </nav>

          {/* A fila por extenso, como terceiro item desta linha — a marca, os
              links de rota, os idiomas. Fica fora do `<nav>` dos links porque é
              outra fila, com outro rótulo: misturar idioma com rota num grupo
              só faria o leitor de tela anunciar os dois como a mesma coisa.

              Sem margem própria: o contentor acima é `flex` com `gap-5`, que já
              separa nos dois sentidos — ao lado no computador, empilhado no
              telefone. Margem aqui somaria à folga num dos dois e não no outro.

              Com um idioma só não desenha nada, e aí a linha volta a ter dois
              itens sem ninguém mexer no rodapé. */}
          <SeletorIdioma variante="extenso" />
        </div>

        {/* Jogo responsável. Era "exigência prática para site público de apostas
            no Brasil": a #130 decidiu o Reino Unido e a #307 trocou os canais,
            e esta era a única linha do repositório que amarrava a conformidade
            a uma jurisdição. O texto todo vem de `src/texto/moldura.ts`. */}
        <div className="border-t border-tinta/[0.07] pt-6 flex flex-col sm:flex-row gap-4 sm:items-start">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-full border-2 border-[var(--red)] text-[var(--red)] text-[11px] font-black shrink-0">
            {T.rodape.selo18}
          </span>
          <div className="text-[11.5px] leading-relaxed text-[var(--text-2)] max-w-3xl space-y-1.5">
            {/* Um destaque em cada uma das duas frases montadas, e o
                dicionário só diz qual trecho é: aqui o primeiro vira
                <strong> e o segundo vira o link da entidade. */}
            <p>
              {T.rodape.responsavel().map((parte, i) =>
                typeof parte === "string" ? (
                  parte
                ) : (
                  // biome-ignore lint/suspicious/noArrayIndexKey: a frase é fixa
                  <strong key={i} className="text-[var(--text)]">
                    {parte.forte}
                  </strong>
                )
              )}
            </p>
            <p>{T.rodape.naoSomos}</p>
            <p>
              {T.rodape.ajuda().map((parte, i) =>
                typeof parte === "string" ? (
                  parte
                ) : (
                  <a
                    // biome-ignore lint/suspicious/noArrayIndexKey: a frase é fixa
                    key={i}
                    href={BEGAMBLEAWARE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--accent)] font-semibold hover:underline"
                  >
                    {parte.forte}
                  </a>
                )
              )}
            </p>
          </div>
        </div>

        <p className="text-[11px] text-[var(--text-3)]">{T.rodape.assinatura}</p>
      </div>
    </footer>
  );
}
