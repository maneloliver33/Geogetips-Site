"use client";

import type { Idioma } from "@/lib/caminhos";
import { useIdioma } from "@/hooks/useIdioma";
import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { SkeletonLinhas } from "@/components/Skeleton";
import { caminho } from "@/lib/caminhos";
import { timestampDoISO } from "@/lib/date";
import { abaParaEndereco, escreverConsulta } from "@/lib/endereco";
import { grupoParaEndereco, type IdGrupo } from "@/lib/grupos";
import { reaisParaUnidades } from "@/lib/constants";
import { corDoValor, ehZero, formatarUnidadesSemSinal } from "@/lib/format";
import {
  compacto,
  type DiaDoCalendario,
  type Mes,
  mesDaAba,
  mesesComAposta,
  mesmoMes,
  montarMes,
} from "@/lib/calendario";
import { textoDaForma } from "@/texto/forma";
import { textoDoPainel } from "@/texto/painel";
import type { BetItem } from "@/lib/types";

/**
 * O resultado em unidades, entre parênteses: "(9.35u)". Sai das reais da
 * planilha, e não das convertidas: a unidade do grupo não muda com a do
 * visitante.
 */
function emUnidades(reais: number, idioma: Idioma): string {
  return textoDoPainel(idioma).calendario.unidades(
    formatarUnidadesSemSinal(reaisParaUnidades(reais), idioma)
  );
}

/**
 * Cor da célula pelo resultado do dia. Os pares `-soft` já passam no contraste.
 *
 * `lucro` chega **na escala que a célula escreve**, e a cor sai dele: lendo o
 * valor cru, um dia que imprime "R$0.00" numa unidade pequena pintava a célula
 * inteira de verde (#103).
 *
 * Dizia "já convertido", e isso valia enquanto a tela só falava dinheiro. Com
 * o modo unidade sendo o padrão desde a #193, o convertido virou a escala
 * errada: ele zera em meio centavo e a unidade impressa zera em R$ 0,50, então
 * um dia de trinta centavos escrevia "0.00u" com a célula verde (#252). Quem
 * chega aqui agora é `naEscalaDaTela`.
 */
function tomDoDia(dia: DiaDoCalendario, fora: boolean, lucro: number): string {
  if (fora || dia.futuro || dia.apostas === 0)
    return "border-tinta/[0.06] text-[var(--text-3)]";
  if (ehZero(lucro))
    return "bg-[var(--bg-soft)] border-transparent text-[var(--text-2)] hover:border-tinta/[0.15]";
  if (lucro > 0)
    return "bg-[var(--green-soft)] border-transparent text-[var(--green)] hover:border-[color:color-mix(in_srgb,var(--green)_45%,transparent)]";
  return "bg-[var(--red-soft)] border-transparent text-[var(--red)] hover:border-[color:color-mix(in_srgb,var(--red)_45%,transparent)]";
}

/**
 * O calendário de lucro por dia (#67).
 *
 * Mostra o mês inteiro de uma vez, com os dias ruins à vista: é a leitura de
 * consistência que a curva sozinha não dá. Cada dia com aposta leva ao feed
 * filtrado nele.
 *
 * Recebe as apostas da aba inteira, e não só as do intervalo: o calendário é
 * sempre o mês cheio, e o intervalo do Painel aparece como dias sem cor.
 *
 * Numa aba de mês, abre no próprio mês; no agregado, no mais recente, com setas
 * para voltar. A grade só é desenhada depois que os dados chegam: "hoje" é
 * calculado no relógio, e desenhar no servidor arriscava discordar do
 * navegador na virada do dia.
 */
export function CalendarioDeLucro({
  bets,
  aba,
  grupo,
  de,
  ate,
  naEscalaDaTela,
  formatarValorComSinal,
  emUnidade,
  carregando,
}: {
  bets: readonly BetItem[];
  aba: string;
  /** O grupo na tela: o dia do Sigma abre o feed do Sigma. */
  grupo: IdGrupo;
  de: string;
  ate: string;
  /**
   * O número que a tela imprime para um valor da planilha, do contexto.
   *
   * Recebia `converter` e era o defeito da #252: o calendário decide duas
   * coisas pelo número — o resumido da célula estreita e a cor — e as duas
   * precisam da escala IMPRESSA, não da de dinheiro.
   */
  naEscalaDaTela: (valorDaPlanilha: number) => number;
  formatarValorComSinal: (v: number) => string;
  /** Em unidade o valor já é a unidade: o parêntese seria repetição. */
  emUnidade: boolean;
  carregando: boolean;
}) {
  const idioma = useIdioma();
  const F = textoDaForma(idioma);
  const T = textoDoPainel(idioma).calendario;
  const meses = useMemo(() => mesesComAposta(bets), [bets]);
  const [escolhido, setEscolhido] = useState<Mes | null>(null);

  // A aba de um mês pode trazer aposta com data de outro (lançada na virada).
  // Ela abre no próprio mês quando ele tem aposta, e senão no mais recente.
  const doTab = mesDaAba(aba);
  const padrao = meses.find((m) => mesmoMes(m, doTab)) ?? meses[meses.length - 1] ?? null;
  const atual = meses.find((m) => mesmoMes(m, escolhido)) ?? padrao;
  const indice = atual ? meses.findIndex((m) => mesmoMes(m, atual)) : -1;

  const mes = useMemo(() => (atual ? montarMes(bets, atual) : null), [bets, atual]);

  const deTs = timestampDoISO(de);
  const ateTs = timestampDoISO(ate);
  const foraDoPeriodo = (dia: DiaDoCalendario) => {
    const ts = timestampDoISO(dia.iso);
    return Boolean((deTs && ts < deTs) || (ateTs && ts > ateTs));
  };

  return (
    <section
      aria-labelledby="titulo-calendario"
      className="bg-[var(--bg-card)] border border-tinta/[0.07] rounded-2xl p-4 sm:p-6 shadow-sm space-y-4"
    >
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-start gap-3">
          <div className="hidden sm:flex w-8 h-8 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] items-center justify-center shrink-0">
            <CalendarDays className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="titulo-calendario"
              className="text-base font-bold text-[var(--text)] tracking-tight"
            >
              {T.titulo}
            </h2>
            <p className="text-xs text-[var(--text-3)]">{T.descricao}</p>
          </div>
        </div>

        {mes && (
          <div className="flex items-center gap-1">
            {meses.length > 1 && (
              <button
                type="button"
                onClick={() => setEscolhido(meses[indice - 1])}
                disabled={indice <= 0}
                aria-label={T.anterior}
                className="p-1.5 min-h-[28px] min-w-[28px] rounded-full text-[var(--text-2)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] disabled:opacity-30 disabled:pointer-events-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] transition-colors"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
            <span
              aria-live="polite"
              // Largura fixa só com as setas: sem ela, trocar de mês com nome mais
              // curto puxava a seta de baixo do dedo.
              className={`px-1 text-sm font-bold text-[var(--text)] first-letter:uppercase ${
                meses.length > 1 ? "min-w-[9.5rem] text-center" : ""
              }`}
            >
              {F.mesEAno(mes)}
            </span>
            {meses.length > 1 && (
              <button
                type="button"
                onClick={() => setEscolhido(meses[indice + 1])}
                disabled={indice >= meses.length - 1}
                aria-label={T.proximo}
                className="p-1.5 min-h-[28px] min-w-[28px] rounded-full text-[var(--text-2)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] disabled:opacity-30 disabled:pointer-events-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] transition-colors"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>

      {!mes ? (
        carregando ? (
          <SkeletonLinhas quantidade={3} altura="h-16" />
        ) : (
          <p className="text-center text-xs text-[var(--text-3)] py-6">{T.vazio}</p>
        )
      ) : (
        <>
          {/* Tabela, e não grade de divs: é o que dá a quem usa leitor de tela
              o dia da semana de cada célula, andando pelas colunas. */}
          <table className="w-full table-fixed border-separate border-spacing-1 sm:border-spacing-1.5">
            <caption className="sr-only">{T.legenda(F.mesEAno(mes))}</caption>
            <thead>
              <tr>
                {T.semana.map((d) => (
                  <th
                    key={d.curto}
                    scope="col"
                    abbr={d.nome}
                    className="pb-1 text-[10.5px] font-bold uppercase tracking-wider text-[var(--text-3)]"
                  >
                    {d.curto}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {mes.semanas.map((semana) => (
                <tr key={semana.find((d) => d)?.iso}>
                  {semana.map((dia, i) => {
                    if (!dia) {
                      // biome-ignore lint/suspicious/noArrayIndexKey: casa vazia de outro mês; só a posição a distingue.
                      return <td key={`vazio-${i}`} />;
                    }
                    const fora = foraDoPeriodo(dia);
                    const clicavel = dia.apostas > 0 && !dia.futuro;
                    // O resultado do dia na escala que a tela escreve,
                    // calculado uma vez: é o número do resumido e é o que decide
                    // o tom. O valor cheio e o nome acessível saem de
                    // `formatarValorComSinal`, que deriva do mesmo primitivo.
                    //
                    // Era `converter`, que é só a metade de dinheiro: em modo
                    // unidade o resumido escrevia "+502" onde o nome acessível
                    // dizia "+5.02u", e o "k" disparava a dez unidades porque o
                    // limiar de mil estava na escala do real (#252).
                    const lucroDoDia = naEscalaDaTela(dia.lucro);
                    const tom = tomDoDia(dia, fora, lucroDoDia);
                    const conteudo = (
                      <>
                        <span
                          className={`block text-[11px] font-bold ${
                            clicavel && !fora ? "text-[var(--text-2)]" : ""
                          }`}
                        >
                          {dia.dia}
                        </span>
                        {clicavel && (
                          <>
                            {/* Valor inteiro, em reais e em unidades, só a partir
                                de lg: abaixo disso a célula tem de 40 a 90 px e
                                "+R$3,622.15" não cabe. Lá fica o resumido, e o
                                valor exato vai no nome acessível.

                                Os 9 px são medidos, não escolhidos por gosto
                                (#234): em 375 px o resumido tem de 34 a 36 px
                                de área útil, e o mais largo que `compacto`
                                produz ("+1.2M") ocupa 34 ali. A 10,5 px
                                ocupava 40 e saía cortado. É o mesmo degrau do
                                rótulo do eixo do gráfico, que já escreve em
                                9,5 px. */}
                            <span className="block lg:hidden font-mono text-[9px] sm:text-xs font-bold mt-0.5 truncate">
                              {compacto(lucroDoDia, idioma)}
                            </span>
                            <span className="hidden lg:flex flex-wrap items-baseline gap-x-1 mt-0.5 font-mono">
                              <span className="text-xs font-bold whitespace-nowrap">
                                {formatarValorComSinal(dia.lucro)}
                              </span>
                              {!emUnidade && (
                                <span className="text-[10px] font-semibold whitespace-nowrap">
                                  {emUnidades(dia.lucro, idioma)}
                                </span>
                              )}
                            </span>
                            <span className="hidden sm:block text-[10px] text-[var(--text-2)] truncate">
                              {T.apostas(dia.apostas)}
                            </span>
                          </>
                        )}
                      </>
                    );
                    // O `px-0.5` abaixo de `sm` é da #234, e é metade do
                    // conserto: os 8 px que o padding devolve levam a área útil
                    // do resumido de 26-28 para 34-36, que é o que faz "+272k"
                    // caber. A outra metade é o degrau novo de `compacto`;
                    // sozinha, nenhuma das duas cumpre o critério da issue.
                    const classe = `block h-full min-h-[48px] sm:min-h-[68px] rounded-lg border px-0.5 py-1 sm:px-2 sm:py-1.5 text-left transition-colors ${tom} ${
                      dia.hoje ? "ring-2 ring-[var(--accent)]" : ""
                    }`;
                    return (
                      <td
                        key={dia.iso}
                        className="h-px p-0 align-top"
                        data-dia={dia.iso}
                        data-fora={fora || undefined}
                      >
                        {clicavel ? (
                          <Link
                            href={`${caminho("apostas", idioma)}${escreverConsulta({
                              aba: abaParaEndereco(aba),
                              grupo: grupoParaEndereco(grupo),
                              de: dia.iso,
                              ate: dia.iso,
                            })}`}
                            aria-label={T.dia({
                              // `calendario.ts` monta "DD/MM/YYYY" porque é
                              // dessa string que sai o `iso` do endereço, ao
                              // lado. Quem escreve para ler é a tela (#224).
                              data: F.dataPorExtenso(dia.data),
                              valor: formatarValorComSinal(dia.lucro),
                              unidades: emUnidade ? "" : emUnidades(dia.lucro, idioma),
                              apostas: dia.apostas,
                              hoje: dia.hoje,
                              fora,
                            })}
                            className={`${classe} focus-visible:ring-2 focus-visible:ring-[var(--accent)]`}
                          >
                            {conteudo}
                          </Link>
                        ) : (
                          <div className={classe}>
                            {conteudo}
                            {dia.hoje && <span className="sr-only">{T.hoje}</span>}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>

          {/* Um destaque só na frase, e por isso sem papel no dicionário:
              quem decide como ele aparece é esta tela, que o pinta pelo sinal
              do resultado do mês. */}
          <p className="text-xs text-[var(--text-2)]">
            {T.total({
              mes: F.mesEAno(mes),
              valor: formatarValorComSinal(mes.lucro),
              unidades: emUnidade ? "" : emUnidades(mes.lucro, idioma),
              apostas: mes.apostas,
              dias: mes.diasComAposta,
              comIntervalo: Boolean(de || ate),
            }).map((parte, i) =>
              typeof parte === "string" ? (
                parte
              ) : (
                // biome-ignore lint/suspicious/noArrayIndexKey: a frase é fixa
                <strong key={i} className={corDoValor(naEscalaDaTela(mes.lucro))}>
                  {parte.forte}
                </strong>
              )
            )}
          </p>
        </>
      )}
    </section>
  );
}
