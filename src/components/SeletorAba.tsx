"use client";

import { useIdioma } from "@/hooks/useIdioma";
import { RefreshCw } from "lucide-react";
import { ABA_TODOS, ehAbaDeMes, ordemDaAba } from "@/lib/constants";
import { textoDosControles } from "@/texto/controles";
import { textoDaForma } from "@/texto/forma";

interface SeletorAbaProps {
  tabs: string[];
  activeTab: string;
  onChange: (tab: string) => void;
  onRecarregar: () => void;
  loading: boolean;
  id?: string;
}

/** Seletor de mês + botão de recarregar, com rótulos acessíveis. */
export function SeletorAba({
  tabs,
  activeTab,
  onChange,
  onRecarregar,
  loading,
  id = "seletor-aba",
}: SeletorAbaProps) {
  const idioma = useIdioma();
  const F = textoDaForma(idioma);
  const T = textoDosControles(idioma).aba;

  return (
    <div className="flex items-center gap-2.5">
      <label htmlFor={id} className="sr-only">
        {T.rotulo}
      </label>
      <select
        id={id}
        value={activeTab}
        onChange={(e) => onChange(e.target.value)}
        className="bg-[var(--bg-card)] border border-tinta/[0.12] rounded-full px-4 py-2 text-xs font-bold text-[var(--text)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer shadow-sm hover:border-[color:color-mix(in_srgb,var(--accent)_60%,transparent)] transition-all"
      >
        <option value={ABA_TODOS}>{T.todas}</option>
        {/*
          Filtra aqui **também**, e não só no servidor (#520). `getAvailableTabs`
          já devolve só mês, então em funcionamento normal isto não tira nada; o
          que ele faz é fechar a superfície visível contra uma segunda fonte de
          abas que apareça depois e não passe por aquela porta. A regra não está
          duplicada — `ehAbaDeMes` é uma só, chamada em dois sítios —, e é o que
          torna a prova de tela possível: ela injeta a aba intrusa na resposta
          da API e exige que o seletor não a desenhe.
        */}
        {tabs
          .filter(ehAbaDeMes)
          .sort((a, b) => ordemDaAba(b) - ordemDaAba(a))
          .map((tab) => (
            // O `value` é o nome da aba, que é o que a planilha entende; o
            // texto é o mês em inglês, que é o que a pessoa lê (#292).
            <option key={tab} value={tab}>
              {F.mesDaAbaPorExtenso(tab)}
            </option>
          ))}
      </select>

      <button
        type="button"
        onClick={onRecarregar}
        disabled={loading}
        aria-label={T.recarregar}
        title={T.recarregar}
        className="p-2 bg-[var(--bg-card)] border border-tinta/[0.12] rounded-full text-[var(--text-2)] hover:text-[var(--accent)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] transition-all disabled:opacity-50"
      >
        <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
      </button>
    </div>
  );
}
