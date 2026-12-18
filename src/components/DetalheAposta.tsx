"use client";

import { useIdioma } from "@/hooks/useIdioma";
import { Check, Copy, X } from "lucide-react";
import { Dialogo } from "@/components/Dialogo";
import type { BetItem } from "@/lib/types";
import { SportBadge } from "@/components/SportBadge";
import { BookieBadge } from "@/components/BookieBadge";
import { textoDasApostas } from "@/texto/apostas";
import { textoDaForma } from "@/texto/forma";
import { corDoValor, formatarOddExata, formatarUnidadesSemSinal } from "@/lib/format";

interface DetalheApostaProps {
  bet: BetItem;
  onFechar: () => void;
  onCopiar: (bet: BetItem) => void;
  copiado: boolean;
  naEscalaDaTela: (valorDaPlanilha: number) => number;
  formatarValor: (v: number) => string;
  formatarValorComSinal: (v: number) => string;
}

/**
 * Detalhe de uma aposta, em diálogo.
 *
 * Mora em arquivo próprio para poder ser carregado só quando alguém clica numa
 * aposta: é um diálogo inteiro que a maioria das visitas nunca abre, e que
 * antes viajava no primeiro pacote da página.
 *
 * **Monta só quando há aposta escolhida**, e desmonta direto ao fechar, sem
 * animação de saída (o porquê está em `Dialogo`). Aqui dentro não há estado de
 * aberto/fechado, o que simplifica os efeitos: o que roda na montagem é
 * exatamente o que precisa ser desfeito na desmontagem.
 *
 * O invólucro — véu, trava de rolagem, foco preso e Esc — mora em `Dialogo`,
 * que três telas usam.
 */
export function DetalheAposta({
  bet,
  onFechar,
  onCopiar,
  copiado,
  naEscalaDaTela,
  formatarValor,
  formatarValorComSinal,
}: DetalheApostaProps) {
  const idioma = useIdioma();
  const F = textoDaForma(idioma);
  const T = textoDasApostas(idioma).detalhe;

  return (
    <Dialogo rotulo={T.rotulo(bet.partida || F.campoVazio.partida)} onFechar={onFechar}>
      <div className="flex items-center justify-between pb-3 border-b border-tinta/[0.06]">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold ${
              bet.resultado === "GREEN"
                ? "bg-[var(--green-soft)] text-[var(--green)]"
                : bet.resultado === "RED"
                  ? "bg-[var(--red-soft)] text-[var(--red)]"
                  : bet.resultado === "VOID"
                    ? "bg-[var(--text-2-soft)] text-[var(--text-2)]"
                    : "bg-[var(--amber-soft)] text-[var(--amber)]"
            }`}
          >
            {bet.resultado}
          </span>
          <span className="text-xs text-[var(--text-3)] font-mono truncate">
            {T.id(bet.id)}
          </span>
        </div>

        <button
          type="button"
          onClick={onFechar}
          aria-label={T.fechar}
          className="p-[5px] rounded-full text-[var(--text-2)] hover:bg-[var(--bg-tinted)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="space-y-4">
        <div>
          <div className="text-[11px] font-semibold text-[var(--text-3)] uppercase tracking-wider">
            {T.partida}
          </div>
          <h2
            id="titulo-detalhe-aposta"
            className="text-base font-bold text-[var(--text)] mt-0.5"
          >
            {bet.partida || F.campoVazio.partida}
          </h2>
        </div>

        <div>
          <div className="text-[11px] font-semibold text-[var(--text-3)] uppercase tracking-wider">
            {T.tip}
          </div>
          <p className="text-sm font-medium text-[var(--text-2)] mt-0.5 bg-[var(--bg-soft)] p-3 rounded-xl border border-tinta/[0.04]">
            {bet.tip || F.campoVazio.tip}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="p-3 bg-[var(--bg)] rounded-xl text-center">
            <div className="text-[10px] uppercase tracking-wider text-[var(--text-3)] font-bold">
              {T.odd}
            </div>
            <div className="font-mono text-base font-bold text-[var(--text)] mt-0.5">
              {formatarOddExata(bet.odd, idioma)}
            </div>
          </div>

          <div className="p-3 bg-[var(--bg)] rounded-xl text-center">
            <div className="text-[10px] uppercase tracking-wider text-[var(--text-3)] font-bold">
              {T.valor}
            </div>
            <div className="font-mono text-base font-bold text-[var(--text)] mt-0.5">
              {formatarValor(bet.valor)}
            </div>
            <div className="text-[10px] text-[var(--text-3)] mt-0.5">
              {formatarUnidadesSemSinal(bet.unidades, idioma)}
            </div>
          </div>

          <div className="p-3 bg-[var(--bg)] rounded-xl text-center">
            <div className="text-[10px] uppercase tracking-wider text-[var(--text-3)] font-bold">
              {T.lucro}
            </div>
            <div
              className={`font-mono text-base font-bold mt-0.5 ${
                bet.resultado === "PENDENTE" || bet.resultado === "VOID"
                  ? "text-[var(--text-3)]"
                  : // A cor sai do mesmo número que o texto abaixo escreve,
                    // na escala em que ele o escreve: aposta finalizada em zero
                    // dizia "R$ 0,00", sem sinal, pintada de verde no mesmo
                    // <div>. Era `converter`, que é a escala de dinheiro, e a
                    // tela está em unidade por padrão (#260).
                    corDoValor(naEscalaDaTela(bet.lucro))
              }`}
            >
              {/* Mesma regra do card que abriu este modal: o valor da
                    planilha vai cru para quem imprime, que o põe na escala da
                    tela, e anulada não tem lucro a mostrar. Antes o card dizia
                    R$ 62,50 e o modal R$ 125,00 para a mesma aposta. */}
              {bet.resultado === "PENDENTE" || bet.resultado === "VOID"
                ? T.semLucro
                : formatarValorComSinal(bet.lucro)}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between text-xs text-[var(--text-2)] pt-2 gap-2">
          <div className="flex items-center gap-2">
            <span>{T.esporte}</span>
            <SportBadge idioma={idioma} sport={bet.esporte} />
          </div>
          <div className="flex items-center gap-2">
            <span>{T.casa}</span>
            <BookieBadge idioma={idioma} bookie={bet.casa} />
          </div>
          <span>
            {T.adm}{" "}
            <strong className="text-[var(--text)]">
              {bet.tipster || F.campoVazio.tipster}
            </strong>
          </span>
          <span>
            {T.data}{" "}
            <strong className="text-[var(--text)]">{F.dataPorExtenso(bet.data)}</strong>
          </span>
        </div>
      </div>

      <div className="pt-3 border-t border-tinta/[0.06] flex items-center justify-between">
        <button
          type="button"
          onClick={() => onCopiar(bet)}
          className="px-4 py-2 bg-[var(--bg)] text-[var(--text)] text-xs font-semibold rounded-full hover:bg-[var(--bg-tinted)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] transition-all flex items-center gap-1.5"
        >
          {copiado ? (
            <Check className="w-3.5 h-3.5 text-[var(--green)]" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
          <span>{copiado ? T.copiado : T.copiar}</span>
        </button>

        <button
          type="button"
          onClick={onFechar}
          className="px-5 py-2 bg-[var(--text)] text-[var(--bg-card)] text-xs font-semibold rounded-full hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--accent)] transition-all"
        >
          {T.fecharBotao}
        </button>
      </div>
    </Dialogo>
  );
}
