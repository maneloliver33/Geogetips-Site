"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, ChevronDown, Languages } from "lucide-react";
import { IDIOMAS, mesmaRotaEm, textoEm } from "@/lib/caminhos";
import { useBuscaDoEndereco } from "@/hooks/useEstadoNaUrl";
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

  // Fecha ao clicar fora e ao apertar Esc. É o mesmo par de ouvintes que
  // `SeletorMultiplo.tsx` usa, e a semelhança é consciente: lá a lista é de
  // filtro, com caixas de marcar, e aqui é de navegação, então os componentes
  // não se substituem. Extrair só este par num gancho comum é a #459, à parte
  // para não misturar reforma de filtro com seletor de idioma.
  useEffect(() => {
    if (!aberto) return;
    function foraDaCaixa(ev: MouseEvent) {
      if (caixa.current && !caixa.current.contains(ev.target as Node)) {
        setAberto(false);
      }
    }
    function escapou(ev: KeyboardEvent) {
      if (ev.key === "Escape") setAberto(false);
    }
    document.addEventListener("mousedown", foraDaCaixa);
    document.addEventListener("keydown", escapou);
    return () => {
      document.removeEventListener("mousedown", foraDaCaixa);
      document.removeEventListener("keydown", escapou);
    };
  }, [aberto]);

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
              className="text-xs font-semibold text-[var(--text)]"
            >
              {textoEm(idioma).nome}
            </span>
          ) : (
            <Link
              key={idioma}
              href={mesmaRotaEm(pathname, idioma, busca)}
              hrefLang={textoEm(idioma).lang}
              className="text-xs text-[var(--text-2)] hover:text-[var(--text)] rounded-sm focus-visible:ring-2 focus-visible:ring-[var(--accent)] transition-colors"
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
