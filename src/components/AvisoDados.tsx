import type { Idioma } from "@/lib/caminhos";
import { AlertTriangle, FlaskConical } from "lucide-react";
import type { CausaDeFalha } from "@/lib/falhaDeLeitura";
import { textoDosAvisos } from "@/texto/avisos";
import { textoDaForma } from "@/texto/forma";

/**
 * Falha de leitura da planilha. Substitui o comportamento antigo, em que
 * erro virava MOCK_BETS servido silenciosamente como dado real.
 *
 * Recebe a **causa**, e não a frase (#176). Enquanto recebia `mensagem: string`,
 * qualquer texto entrava por fora — e o que entrava era português vindo de
 * `src/lib/sheets.ts`, pelo campo `error` da resposta. Agora a frase é lida do
 * dicionário aqui dentro, e não há prop por onde outra entrar.
 *
 * O **idioma** vem por prop, e não de um `IDIOMA_PADRAO` de módulo (#507). As
 * cinco telas que desenham este aviso são todas de `[locale]` e já têm o idioma
 * no escopo; pelo hook também funcionaria, porque todas são de cliente, mas isso
 * é acoplamento que nada garante — no dia em que uma página de servidor importar
 * este arquivo, o conserto quebrava calado. Prop faz o verificador de tipos
 * cobrar cada ponto de chamada.
 *
 * O comentário que estava aqui até a #507 dizia que a leitura era no padrão
 * porque "a casca da raiz não vê parâmetro de segmento". Este componente nunca
 * esteve na casca: é desenhado só por página de `[locale]`.
 */
export function AvisoErro({
  causa,
  onTentarNovamente,
  idioma,
}: {
  causa: CausaDeFalha;
  onTentarNovamente?: () => void;
  idioma: Idioma;
}) {
  const T = textoDosAvisos(idioma);
  const F = textoDaForma(idioma);

  return (
    <div
      role="alert"
      className="bg-[var(--red-soft)] border border-[color:color-mix(in_srgb,var(--red)_25%,transparent)] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center gap-4"
    >
      <div className="w-9 h-9 rounded-lg bg-[var(--red-soft)] text-[var(--red)] flex items-center justify-center shrink-0">
        {/* w-4.5 não existe na escala do Tailwind 3: o ícone saía no tamanho padrão, 24px. */}
        <AlertTriangle className="w-[18px] h-[18px]" aria-hidden="true" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-[var(--red)]">{T.erro.titulo}</p>
        <p className="text-[13px] text-[var(--text-2)] mt-0.5 break-words">
          {T.erro.mensagem(causa, F.mesDaAbaPorExtenso)}
        </p>
      </div>
      {onTentarNovamente && (
        <button
          type="button"
          onClick={onTentarNovamente}
          className="px-4 py-2 bg-[var(--red)] text-[var(--sobre-cor)] text-xs font-bold rounded-full hover:opacity-90 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-[var(--red)] focus-visible:ring-offset-2 transition-all shrink-0"
        >
          {T.erro.tentar}
        </button>
      )}
    </div>
  );
}

/** Modo demonstração explícito, ligado por `NEXT_PUBLIC_USE_MOCK`. */
export function AvisoMock({ idioma }: { idioma: Idioma }) {
  const T = textoDosAvisos(idioma);

  return (
    <div className="bg-[var(--amber-soft)] border border-[color:color-mix(in_srgb,var(--amber)_30%,transparent)] rounded-2xl px-5 py-3 flex items-center gap-3">
      <FlaskConical className="w-4 h-4 text-[var(--amber)] shrink-0" aria-hidden="true" />
      {/* Um destaque só na frase, e o dicionário diz qual é: quem o pinta
          de âmbar é esta tela. */}
      <p className="text-[13px] text-[var(--text)]">
        {T.mock().map((parte, i) =>
          typeof parte === "string" ? (
            parte
          ) : (
            // biome-ignore lint/suspicious/noArrayIndexKey: a frase é fixa
            <strong key={i} className="font-bold text-[var(--amber)]">
              {parte.forte}
            </strong>
          )
        )}
      </p>
    </div>
  );
}
