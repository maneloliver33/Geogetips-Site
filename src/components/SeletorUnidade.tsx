"use client";

import { useIdioma } from "@/hooks/useIdioma";
import { useEffect, useState } from "react";
import { AlertTriangle, Coins, RotateCcw } from "lucide-react";
import { useUnidade } from "@/hooks/useUnidade";
import { VALOR_UNIDADE } from "@/lib/constants";
import {
  EXEMPLO_DE_MILHAR,
  LOCALE_DE_ENTRADA,
  UNIDADE_MAXIMA,
  arredondarPara,
  escreverUnidade,
  formatarReais,
  lerNumeroDigitado,
  pisoDaUnidade,
} from "@/lib/format";
import { MOEDAS, nomeDaMoeda } from "@/lib/moeda";
import { textoDosControles } from "@/texto/controles";

const SUGESTOES = [5, 10, 25, 50, 100];

/**
 * Deixa o visitante ver o histórico do grupo na banca dele.
 * Sem isso, os números só falam com quem usa a mesma unidade que a gente.
 */
export function SeletorUnidade() {
  const idioma = useIdioma();
  const {
    unidade,
    definirUnidade,
    restaurarPadrao,
    personalizada,
    modo,
    definirModo,
    moeda,
    definirMoeda,
    simbolo,
    casas,
  } = useUnidade();
  const [rascunho, setRascunho] = useState(() =>
    escreverUnidade(unidade, LOCALE_DE_ENTRADA, casas)
  );
  const [recusado, setRecusado] = useState(false);

  // Mantém o campo em sincronia quando a unidade muda por fora (chips, reset)
  useEffect(() => {
    setRascunho(escreverUnidade(unidade, LOCALE_DE_ENTRADA, casas));
    setRecusado(false);
  }, [unidade, casas]);

  /**
   * O que a pessoa digitou vira unidade — ou volta atrás, dizendo por quê.
   *
   * Aqui morava o defeito mais caro da tela: `parseFloat("1.000")` é 1, então
   * quem digitava mil reais passava a ver o site inteiro cem vezes menor, sem
   * nenhum aviso. Quem lê número agora é `lerNumeroDigitado`, que pergunta os
   * dois separadores a `LOCALE_DE_ENTRADA` — vírgula de milhar desde a #224 — e
   * tem teto e piso.
   *
   * ## E por que o valor é arredondado à casa da moeda antes de valer
   *
   * Porque o campo aceita texto colado, e não só tecla: `lerNumeroDigitado`
   * recusa abaixo do piso da moeda, mas 20,5 passa o piso do iene (que é 1) e
   * meio iene não existe. Sem o arredondamento, o campo mostraria "21" — que é
   * o que `escreverUnidade` escreve com zero casa — enquanto o estado guardava
   * 20,5 e a frase ao lado dizia "¥21". Três números para a mesma unidade.
   */
  function aplicar(texto: string) {
    const n = lerNumeroDigitado(texto, idioma, LOCALE_DE_ENTRADA, moeda);
    if (n === null) {
      setRecusado(true);
      setRascunho(escreverUnidade(unidade, LOCALE_DE_ENTRADA, casas));
      return;
    }
    setRecusado(false);
    const naMoeda = arredondarPara(n, casas);
    // Devolve o valor escrito como o site escreve: 1000 vira "1,000".
    setRascunho(escreverUnidade(naMoeda, LOCALE_DE_ENTRADA, casas));
    definirUnidade(naMoeda);
  }

  const T = textoDosControles(idioma).unidade;

  return (
    <section
      aria-labelledby="titulo-unidade"
      className="bg-[var(--bg-card)] border border-tinta/[0.07] rounded-2xl p-5 shadow-sm"
    >
      <div className="flex flex-col lg:flex-row lg:items-center gap-4 lg:gap-6">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-[var(--green-soft)] text-[var(--green)] flex items-center justify-center shrink-0">
            <Coins className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2
              id="titulo-unidade"
              className="text-sm font-bold text-[var(--text)] tracking-tight"
            >
              {T.titulo}
            </h2>
            {/* A unidade do GRUPO, e por isso sem moeda: `formatarReais` sem
                segundo argumento escreve em real, que é a escala da planilha.
                As duas pontas desta seção são de moedas diferentes de
                propósito — ver o aviso de simulação, lá embaixo. */}
            <p className="text-xs text-[var(--text-2)] mt-0.5">
              {T.explicacao(formatarReais(VALOR_UNIDADE, idioma), modo === "unidade")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {/* biome-ignore lint/a11y/useSemanticElements: mesmo motivo da barra de sugestões abaixo — <fieldset> traz borda e padding do navegador e existe para agrupar campo, não botão. */}
          <div
            className="flex items-center gap-1 bg-[var(--bg-tinted)] rounded-full p-1"
            role="group"
            aria-label={T.modo.rotulo}
          >
            {(["unidade", "dinheiro"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => definirModo(m)}
                aria-pressed={modo === m}
                className={`px-3 py-1 min-h-[24px] text-[11px] font-bold rounded-full transition-all ${
                  modo === m
                    ? "bg-[var(--pilula)] text-[var(--text)] shadow-sm"
                    : "text-[var(--text-2)] hover:text-[var(--text)]"
                }`}
              >
                {T.modo[m]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* O valor de 1u só aparece quando a tela fala em dinheiro: em unidade
          ele não muda número nenhum, e um controle que não faz nada é pior
          que controle nenhum. */}
      <div
        className={`flex items-center gap-2 flex-wrap shrink-0 mt-4 ${
          modo === "unidade" ? "hidden" : ""
        }`}
      >
        {/* A moeda vem antes dos atalhos de propósito: é ela que diz o que os
            números deles significam. E o `<select>` é nativo, como o resto dos
            controles desta tela — lista de trinta e sete itens é exatamente o
            que ele faz bem, com teclado e leitor de tela de graça. */}
        <div>
          <label htmlFor="campo-moeda" className="sr-only">
            {T.moeda.rotulo}
          </label>
          <select
            id="campo-moeda"
            value={moeda}
            onChange={(e) => definirMoeda(e.target.value)}
            className="bg-[var(--bg)] border border-tinta/[0.1] rounded-full px-3 py-1.5 text-xs font-bold text-[var(--text)] outline-none focus:border-[var(--accent)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] transition-colors"
          >
            {MOEDAS.map((m) => (
              <option key={m} value={m}>
                {T.moeda.opcao(m, nomeDaMoeda(m, idioma))}
              </option>
            ))}
          </select>
        </div>

        {/* biome-ignore lint/a11y/useSemanticElements: o que a regra pede no lugar é <fieldset>, que traz borda, margem e padding do navegador e existe para agrupar campo de formulário — não uma barra de botões. */}
        <div className="flex items-center gap-1" role="group" aria-label={T.sugeridos}>
          {SUGESTOES.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => definirUnidade(v)}
              aria-pressed={unidade === v}
              className={`px-2.5 py-1 min-h-[24px] min-w-[24px] text-[11px] font-bold rounded-full border transition-all ${
                unidade === v
                  ? "bg-[var(--accent)] text-[var(--sobre-cor)] border-[var(--accent)]"
                  : "bg-[var(--bg-card)] text-[var(--text-2)] border-tinta/[0.08] hover:border-[var(--accent)] hover:text-[var(--accent)]"
              }`}
            >
              {v}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="campo-unidade" className="sr-only">
            {T.rotuloDoCampo(moeda)}
          </label>
          {/* O símbolo fica NA LINHA, e não posicionado por cima do campo com
              um recuo fixo. Era `absolute left-3` com `pl-9`, e isso media o
              "R$": com a moeda escolhida, "MYR" ocupa 27px e começa a 11px,
              então o número batia no símbolo — medido, e visível na tela. Um
              recuo maior só mudaria onde o defeito aparece, porque o símbolo
              vai de um caractere ("€") a três ("CHF", "NT$"). Em linha, quem
              decide a largura é o texto, e não um número datilografado aqui.

              A moldura passa a ser do contêiner, e o anel de foco com ela:
              `focus-within` acende quando o foco está no campo de dentro. */}
          <div className="flex items-center gap-1.5 w-fit bg-[var(--bg)] border border-tinta/[0.1] rounded-full px-3 py-1.5 focus-within:border-[var(--accent)] focus-within:ring-2 focus-within:ring-[var(--accent)] transition-colors">
            <span
              className="text-xs font-bold text-[var(--text-3)] pointer-events-none select-none"
              aria-hidden="true"
            >
              {simbolo}
            </span>
            {/* type="text" com teclado decimal: um type="number" descarta o
                  valor inteiro ao receber vírgula em parte dos navegadores, e o
                  campo voltava sozinho ao número anterior. A vírgula já é
                  convertida em aplicar(). */}
            <input
              id="campo-unidade"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={rascunho}
              aria-describedby={recusado ? "aviso-unidade" : undefined}
              aria-invalid={recusado || undefined}
              onChange={(e) => {
                setRascunho(e.target.value);
                setRecusado(false);
              }}
              onBlur={(e) => aplicar(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  aplicar((e.target as HTMLInputElement).value);
                }
              }}
              className="w-20 bg-transparent text-xs font-bold font-mono text-[var(--text)] outline-none"
            />
          </div>

          {personalizada && (
            <button
              type="button"
              onClick={restaurarPadrao}
              title={T.restaurar}
              aria-label={T.restaurar}
              className="p-1.5 min-h-[24px] min-w-[24px] rounded-full text-[var(--text-2)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* O aviso fala sozinho para quem ouve a tela: `role="status"` anuncia a
          recusa no momento em que ela aparece, sem roubar o foco do campo. */}
      {recusado && (
        <p
          id="aviso-unidade"
          role="status"
          className="mt-3 text-[11.5px] font-medium text-[var(--amber)]"
        >
          {T.recusado({
            minimo: formatarReais(pisoDaUnidade(moeda), idioma, moeda),
            maximo: formatarReais(UNIDADE_MAXIMA, idioma, moeda),
            exemplo: escreverUnidade(EXEMPLO_DE_MILHAR),
          })}
        </p>
      )}

      {personalizada && (
        <div className="mt-3 pt-3 border-t border-tinta/[0.05] flex items-start gap-2.5">
          <AlertTriangle
            className="w-3.5 h-3.5 text-[var(--amber)] mt-0.5 shrink-0"
            aria-hidden="true"
          />
          {/* Dois destaques, duas cores: a abertura do aviso em âmbar e, no
              meio, a ênfase comum. O dicionário diz qual é qual pelo `papel`;
              quem pinta é esta tela. */}
          <p className="text-[11.5px] text-[var(--text-2)] leading-relaxed">
            {T.simulacao({
              // `original` é a unidade do grupo, em real, porque a planilha é
              // em real; `escolhida` é a de quem lê, na moeda de quem lê. As
              // duas lado a lado é o que a frase existe para dizer.
              original: formatarReais(VALOR_UNIDADE, idioma),
              escolhida: formatarReais(unidade, idioma, moeda),
            }).map((parte, i) =>
              typeof parte === "string" ? (
                parte
              ) : parte.papel === "aviso" ? (
                // biome-ignore lint/suspicious/noArrayIndexKey: a frase é fixa
                <strong key={i} className="text-[var(--amber)] font-bold">
                  {parte.forte}
                </strong>
              ) : (
                // biome-ignore lint/suspicious/noArrayIndexKey: a frase é fixa
                <strong key={i} className="text-[var(--text)]">
                  {parte.forte}
                </strong>
              )
            )}
          </p>
        </div>
      )}
    </section>
  );
}
