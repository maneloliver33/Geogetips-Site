import type { Idioma } from "@/lib/caminhos";
import { ArrowUpRight, Table2 } from "lucide-react";
import { PLANILHA_URL } from "@/lib/constants";
import { textoDaMoldura } from "@/texto/moldura";

/**
 * Prova de transparência ao lado dos números. Um painel pode ser maquiado;
 * a planilha compartilhada, não.
 */
export function LinkPlanilha({
  className = "",
  idioma,
}: {
  className?: string;
  idioma: Idioma;
}) {
  return (
    <a
      href={PLANILHA_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-1.5 py-[5px] -my-[5px] text-xs font-semibold text-[var(--text-2)] hover:text-[var(--accent)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded transition-colors ${className}`}
    >
      <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
      <span>{textoDaMoldura(idioma).planilha}</span>
      <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
    </a>
  );
}
