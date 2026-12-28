"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, ChevronDown, Languages } from "lucide-react";
import { IDIOMAS, mesmaRotaEm, textoEm } from "@/lib/caminhos";
import { useBuscaDoEndereco } from "@/hooks/useEstadoNaUrl";
import { useFechaAoSairOuEscapar } from "@/hooks/useFechaAoSairOuEscapar";
import { useIdioma } from "@/hooks/useIdioma";
import { textoDaMoldura } from "@/texto/moldura";

/**
 * O controle que troca de idioma sem tirar a pessoa da página em que ela está.
 *
 * ## Por que ele não guarda escolha nenhuma
 *
 * O tema mora em `localStorage` porque não tem outro lugar onde morar. O idioma
 * mora no **endereço**. Este componente navega, e o endereço passa a ser a
 * verdade — guardar o idioma em algum lugar criaria duas fontes que podem
 * discordar, e a que a pessoa vê é a do endereço.
 *
 * Negociar o idioma na primeira visita, por `Accept-Language` ou cookie, é
 * outra conversa: interage com o cache de borda e com o canônico, e tem issue
 * própria. Aqui não há nada disso.
 *
 * ## Por que são links, e não botões
 *
 * Trocar de idioma é ir para outro endereço, então é link: abre em aba nova
 * com o meio clique, aparece no histórico, e o leitor de tela anuncia como
 * navegação em vez de ação. `router.push` daria o mesmo resultado visível e
 * tiraria as três coisas.
 *
 * ## `hrefLang` fala do destino; `lang` fala deste texto
 *
 * Os dois estão aqui, e não é repetição. `hrefLang` diz ao navegador que o
 * link **leva** a outra língua. `lang` diz que o rótulo visível **está** nela:
 * o seletor escreve cada idioma no próprio idioma, então "Português" aparece
 * dentro de página inglesa e "English" dentro de portuguesa.
 *
 * Sem o `lang`, o leitor de tela lê o autônimo com a fonética da página — o
 * mesmo dano que `caminhos.ts` e `PaginaJuridica.tsx` já nomeiam. É o único
 * texto estrangeiro do cromo do site.
 *
 * O `py-1.5` do link da fila é do mesmo dia e da mesma causa: sem recuo
 * vertical ele mede 55x15 px, abaixo dos 24 de altura que a suíte cobra. O
 * vizinho de cima tem `min-w-[24px]` pela mesma razão, escrita no `Footer.tsx`.
 *
 * ## Como dois defeitos ficaram escondidos até hoje
 *
 * Nenhum dos dois se podia ver, porque **este controle não desenha com um
 * idioma só** (a seção abaixo diz por quê). Enquanto o site publicar só inglês,
 * não há autônimo estrangeiro na tela e não há alvo de toque a medir.
 *
 * Apareceram ao **medir** a #449: ligar o português numa árvore de trabalho e
 * correr a suíte deu `A "Português" 55x15` na varredura de alvo de toque e
 * reprovou as duas provas de acento de `paginas-juridicas.spec.ts`, que varrem
 * a página inteira. A publicação do português ficou retida (#634), mas os dois
 * consertos não dependem dela e entraram antes — assim o dia em que `/pt` for
 * servido não começa com dois vermelhos que já se sabia existirem.
 *
 * ## Por que ele some com um idioma só
 *
 * Decisão do dono em 13/12/2026: enquanto `IDIOMAS` tiver um item, não desenha
 * nada. Controle com uma escolha só é ruído que não faz nada — e esconder não é
 * esquecer, porque a conta é feita sobre `IDIOMAS`: no dia em que o português
 * entrar (#449), ele aparece sem ninguém vir mexer aqui.
 *
 * A prova `não desenha nada enquanto houver um idioma só` fixa isso nos dois
 * sentidos.
 *
 * ## O idioma mora no caminho; o estado da tela mora na busca (#458)
 *
 * Até a #458 o seletor levava à mesma **rota** e deixava a **busca** para trás:
 * quem tinha escolhido a janela de 90 dias, ou filtrado por esporte e casa,
 * trocava de idioma e recomeçava a filtrar. Não é perda de página — é perda de
 * trabalho.
 *
 * `usePathname()` não traz a busca. Quem a traz é `useBuscaDoEndereco`, e a
 * escolha dele em vez de `useSearchParams` está documentada onde ele mora,
 * porque o motivo é do projeto inteiro e não deste componente: os filtros entram
 * por `replaceState`, que o roteador não observa. Esta foi a medição que decidiu
 * a issue, e está no PR.
 */

/** O que cada variante muda, e só isto: onde ela fica e como se abre. */
type Variante = "compacto" | "extenso";

interface SeletorIdiomaProps {
  /**
   * `compacto` é o do cabeçalho: botão com o código do idioma, que abre a
   * lista. `extenso` é o do rodapé: a fila dos nomes por extenso, sem camada
   * que abre, porque lá há espaço e quem rolou até o fim não deve ter de
   * clicar duas vezes.
   */
  variante: Variante;
  className?: string;
}

export function SeletorIdioma({ variante, className = "" }: SeletorIdiomaProps) {
  const atual = useIdioma();
  const pathname = usePathname();
  const busca = useBuscaDoEndereco();
  const T = textoDaMoldura(atual).idioma;
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const idLista = useId();

  // A dívida que esta linha registava saldou-se na #459: o par de ouvintes mora
  // agora no gancho, com o porquê de `mousedown` escrito lá. Os componentes
  // continuam a não se substituir — lá a lista é de filtro, aqui de navegação —,
  // e o que passou a ser comum é só o fecho.
  useFechaAoSairOuEscapar(aberto, caixa, () => setAberto(false));

  // A conta é sobre `IDIOMAS`, e não sobre um número escrito: é ela que faz o
  // controle acender sozinho no segundo idioma.
  const outros = IDIOMAS.filter((i) => i !== atual);
  if (outros.length === 0) return null;

  if (variante === "extenso") {
    return (
      // `nav` com nome acessível: é uma fila de links, e fila sem nome obriga
      // quem navega por marcos a adivinhar o que ela é.
      <nav aria-label={T.rodape} className={`flex items-center gap-3 ${className}`}>
        {IDIOMAS.map((idioma) =>
          idioma === atual ? (
            <span
              key={idioma}
              aria-current="true"
              lang={textoEm(idioma).lang}
              className="text-xs font-semibold text-[var(--text)]"
            >
              {textoEm(idioma).nome}
            </span>
          ) : (
            <Link
              key={idioma}
              href={mesmaRotaEm(pathname, idioma, busca)}
              hrefLang={textoEm(idioma).lang}
              lang={textoEm(idioma).lang}
              className="inline-block py-1.5 text-xs text-[var(--text-2)] hover:text-[var(--text)] rounded-sm focus-visible:ring-2 focus-visible:ring-[var(--accent)] transition-colors"
            >
              {textoEm(idioma).nome}
            </Link>
          )
        )}
      </nav>
    );
  }

  return (
    <div ref={caixa} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        aria-label={T.rotulo}
        aria-expanded={aberto}
        aria-controls={idLista}
        title={T.titulo}
        // O mesmo `p-2.5` do botão de tema, que com a raiz em 15px dá 36,75px
        // de alvo — acima dos 24px que `e2e/acessibilidade.spec.ts` cobra. O
        // código do idioma entra no lugar do ícone, por isso o `gap-1`.
        className="flex items-center gap-1 p-2.5 rounded-full text-[var(--text-2)] hover:text-[var(--text)] hover:bg-tinta/[0.05] focus-visible:ring-2 focus-visible:ring-[var(--accent)] transition-colors"
      >
        <Languages className="w-[18px] h-[18px]" aria-hidden="true" />
        <span className="text-[11px] font-semibold uppercase tracking-wide">
          {textoEm(atual).lang}
        </span>
        <ChevronDown
          className={`w-3 h-3 transition-transform ${aberto ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {aberto && (
        <div
          id={idLista}
          // Alinhada à direita porque o botão fica na ponta direita da barra:
          // alinhar à esquerda a jogaria para fora da borda no telefone, que é
          // a medição que `SeletorMultiplo` registra para a lista dele.
          className="absolute right-0 top-full mt-1 z-50 min-w-[9rem] bg-[var(--bg)] border border-tinta/[0.08] rounded-xl shadow-lg overflow-hidden"
        >
          {IDIOMAS.map((idioma) => {
            const ehAtual = idioma === atual;
            return (
              <Link
                key={idioma}
                href={mesmaRotaEm(pathname, idioma, busca)}
                hrefLang={textoEm(idioma).lang}
                lang={textoEm(idioma).lang}
                aria-current={ehAtual ? "true" : undefined}
                onClick={() => setAberto(false)}
                className={`flex items-center justify-between gap-3 px-3 py-2 text-xs transition-colors ${
                  ehAtual
                    ? "text-[var(--text)] font-semibold"
                    : "text-[var(--text-2)] hover:text-[var(--text)] hover:bg-tinta/[0.05]"
                }`}
              >
                <span>{textoEm(idioma).nome}</span>
                {ehAtual && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
