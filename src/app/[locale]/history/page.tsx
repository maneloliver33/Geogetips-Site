"use client";

import { useIdioma } from "@/hooks/useIdioma";
import { useMemo } from "react";
import { NumeroAnimado } from "@/components/NumeroAnimado";
import {
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Percent,
  Layers,
  Activity,
  Minus,
} from "lucide-react";
import { AvisoErro, AvisoMock } from "@/components/AvisoDados";
import { SkeletonCorpoHistorico } from "@/components/Skeleton";
import { BarraDeProgresso } from "@/components/BarraDeProgresso";
import { SeletorUnidade } from "@/components/SeletorUnidade";
import { SecaoTelegram } from "@/components/Telegram";
import { LinkPlanilha } from "@/components/LinkPlanilha";
import { useResumoMensal } from "@/hooks/useResumoMensal";
import { useEstadoNaUrl } from "@/hooks/useEstadoNaUrl";
import { AvisoAtraso, SeletorGrupo } from "@/components/SeletorGrupo";
import { ehGrupo, grupoParaEndereco } from "@/lib/grupos";
import { useUnidade } from "@/hooks/useUnidade";
import Link from "next/link";
import { abaDoMesAtual } from "@/lib/constants";
import { caminho } from "@/lib/caminhos";
import { comAba } from "@/lib/endereco";
import { textoDaForma } from "@/texto/forma";
import { textoDoHistorico } from "@/texto/historico";
import { textoDasRotas } from "@/texto/rotas";
import {
  corDoValor,
  ehZero,
  FORMATO_ROI,
  FORMATO_TAXA,
  formatarInteiro,
  formatarPorcentagem,
  formatarOdd,
  formatarUnidades,
  tamanhoDoValor,
  formatarTaxa,
} from "@/lib/format";

export default function HistoricoPage() {
  const idioma = useIdioma();
  const F = textoDaForma(idioma);
  const {
    meses,
    consolidado,
    loading,
    mostrarEsqueleto,
    falha,
    isMock,
    recarregar,
    grupo,
    trocarGrupo,
    grupos,
  } = useResumoMensal();

  // O grupo no endereço, como nas outras telas: o link do Histórico do Sigma
  // abre o Histórico do Sigma.
  useEstadoNaUrl({ grupo: grupoParaEndereco(grupo) }, (lidos) => {
    if (ehGrupo(lidos.grupo) && lidos.grupo !== grupo) trocarGrupo(lidos.grupo);
  });
  const { formatarValorComSinal, numeroAnimado, naEscalaDaTela } = useUnidade();

  // Do mais antigo para o mais recente, que é como se lê um gráfico de evolução
  const cronologico = useMemo(() => [...meses].reverse(), [meses]);

  const maiorAbs = useMemo(
    () => Math.max(...cronologico.map((m) => Math.abs(m.lucro)), 1),
    [cronologico]
  );

  /**
   * O mês e o valor de cada barra, derivados UMA vez (#256).
   *
   * O rótulo que se vê e a frase que se ouve leem daqui. Antes cada um
   * montava o seu: a barra com `formatarUnidades`, a frase com
   * `formatarDecimal` mais a palavra "units" datilografada — e o mês
   * positivo chegava ao leitor de tela sem o sinal.
   *
   * Derivar uma vez é o que impede isso de voltar. Trocar o formatador aqui
   * vira os dois juntos; era a divergência silenciosa que a #251 já tinha
   * produzido uma vez, com a frase em reais e a tela em unidades.
   */
  const barras = useMemo(
    () =>
      cronologico.map((m) => ({
        ...m,
        mesCurto: F.mesDaAbaCurto(m.aba),
        valor: formatarUnidades(m.unidades),
      })),
    // `F.mesDaAbaCurto` nas dependências (#467): o rótulo da barra é texto, e
    // muda com o idioma. O memo é refeito quando o cronológico muda, nunca
    // quando o idioma muda — então sem esta dependência o gráfico ficaria com
    // os meses do idioma anterior depois de trocar de língua.
    [cronologico, F.mesDaAbaCurto]
  );

  const mesesNegativos = meses.filter((m) => m.lucro < 0).length;

  // O consolidado já convertido para a unidade do visitante: é o número que o
  // cartão e o rodapé da tabela escrevem, então é dele que a cor, o tom e o
  // ícone têm de sair (#103). Lendo o valor cru, um período que imprime
  // "R$ 0,00" numa unidade pequena ainda saía verde.
  // Cru, na escala da planilha: quem imprime converte uma vez, no fim (#259).
  // Convertendo aqui, o cartão escrevia "+32.00u" com 1u = R$ 0,01 onde o mesmo
  // dado em 1u = R$ 100 escreve "+32.42u" — a volta de `desconverter` não
  // desfazia o arredondamento da ida.
  const lucroConsolidado = consolidado ? consolidado.lucro : 0;
  // E o número que o cartão ESCREVE, que é de quem a cor sai. Ver `ehZero`.
  const consolidadoNaTela = naEscalaDaTela(lucroConsolidado);

  // O mês corrente ainda está correndo: tem pendentes, e o resultado dele vai
  // mudar. Entra no consolidado — é dado real —, mas não pode aparecer ao lado
  // dos meses fechados como se estivesse fechado.
  const mesAtual = abaDoMesAtual();
  const emAndamento = meses.find((m) => m.aba === mesAtual);

  const T = textoDoHistorico(idioma);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <BarraDeProgresso ativo={loading} />
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          {grupos.length > 1 && (
            <div className="mb-3">
              <SeletorGrupo grupos={grupos} grupo={grupo} onChange={trocarGrupo} />
            </div>
          )}
          <div className="flex items-center gap-2">
            <h1 className="font-serif text-3xl sm:text-4xl text-[var(--text)] tracking-tight">
              {textoDasRotas(idioma).historico.titulo}
            </h1>
            {!falha && !isMock && !loading && (
              <span className="px-2.5 py-0.5 bg-[var(--green-soft)] text-[var(--green)] text-xs font-bold rounded-full">
                {T.selo}
              </span>
            )}
          </div>
          <p className="text-sm text-[var(--text-2)] mt-1 font-sans max-w-2xl">
            {T.escopo}
          </p>
          <LinkPlanilha idioma={idioma} className="mt-2" />
        </div>

        <button
          type="button"
          onClick={recarregar}
          disabled={loading}
          aria-label={T.recarregar}
          title={T.recarregar}
          className="p-2 bg-[var(--bg-card)] border border-tinta/[0.12] rounded-full text-[var(--text-2)] hover:text-[var(--accent)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] transition-all disabled:opacity-50 shrink-0 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {isMock && <AvisoMock idioma={idioma} />}
      <AvisoAtraso grupo={grupo} />
      {falha && (
        <AvisoErro causa={falha} onTentarNovamente={recarregar} idioma={idioma} />
      )}

      <SeletorUnidade />

      {mostrarEsqueleto ? (
        <SkeletonCorpoHistorico />
      ) : falha ? null : meses.length === 0 ? (
        <div className="bg-[var(--bg-card)] border border-tinta/[0.07] rounded-2xl p-16 text-center text-[var(--text-3)]">
          <p className="text-sm font-medium">{T.vazio}</p>
        </div>
      ) : (
        <>
          {/* Consolidado */}
          {consolidado && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-entrada">
              <div className="bg-[var(--bg-card)] border border-tinta/[0.07] rounded-2xl p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between text-[var(--text-3)]">
                  <span className="text-[11px] font-bold uppercase tracking-wider">
                    {T.consolidado.rotulo}
                  </span>
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      ehZero(consolidadoNaTela)
                        ? "bg-[var(--text-soft)] text-[var(--text-3)]"
                        : consolidadoNaTela > 0
                          ? "bg-[var(--green-soft)] text-[var(--green)]"
                          : "bg-[var(--red-soft)] text-[var(--red)]"
                    }`}
                  >
                    {ehZero(consolidadoNaTela) ? (
                      <Minus className="w-4 h-4" />
                    ) : consolidadoNaTela > 0 ? (
                      <TrendingUp className="w-4 h-4" />
                    ) : (
                      <TrendingDown className="w-4 h-4" />
                    )}
                  </div>
                </div>
                <div
                  className={`font-serif ${tamanhoDoValor(
                    formatarValorComSinal(lucroConsolidado)
                  )} tracking-tight leading-none ${corDoValor(consolidadoNaTela)}`}
                >
                  <NumeroAnimado {...numeroAnimado(lucroConsolidado)} />
                </div>
                <div className="text-xs font-medium text-[var(--text-2)] pt-1 border-t border-tinta/[0.04]">
                  {T.consolidado.legenda({
                    unidades: consolidado.unidades,
                    meses: meses.length,
                  })}
                  {emAndamento && (
                    <span className="text-[var(--amber)]">
                      {" "}
                      {T.consolidado.emAndamento(F.mesDaAbaCurto(emAndamento.aba))}
                    </span>
                  )}
                </div>
              </div>

              <div className="bg-[var(--bg-card)] border border-tinta/[0.07] rounded-2xl p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between text-[var(--text-3)]">
                  <span className="text-[11px] font-bold uppercase tracking-wider">
                    {T.roi.rotulo}
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
                    <Percent className="w-4 h-4" />
                  </div>
                </div>
                <div
                  className={`font-serif ${tamanhoDoValor(
                    `${consolidado.roi.toFixed(2)}%`
                  )} tracking-tight leading-none ${corDoValor(consolidado.roi)}`}
                >
                  <NumeroAnimado
                    value={consolidado.roi}
                    format={FORMATO_ROI}
                    suffix="%"
                  />
                </div>
                <div className="text-xs font-medium text-[var(--text-2)] pt-1 border-t border-tinta/[0.04]">
                  {T.roi.legenda}
                </div>
              </div>

              <div className="bg-[var(--bg-card)] border border-tinta/[0.07] rounded-2xl p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between text-[var(--text-3)]">
                  <span className="text-[11px] font-bold uppercase tracking-wider">
                    {T.apostas.rotulo}
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-[var(--text-soft)] text-[var(--text)] flex items-center justify-center">
                    <Layers className="w-4 h-4" />
                  </div>
                </div>
                <div
                  className={`font-serif ${tamanhoDoValor(
                    String(consolidado.apostas)
                  )} text-[var(--text)] tracking-tight leading-none`}
                >
                  <NumeroAnimado value={consolidado.apostas} />
                </div>
                <div className="text-xs font-medium text-[var(--text-2)] pt-1 border-t border-tinta/[0.04]">
                  {T.apostas.legenda({
                    greens: consolidado.greens,
                    reds: consolidado.reds,
                    voids: consolidado.voids,
                  })}
                </div>
              </div>

              <div className="bg-[var(--bg-card)] border border-tinta/[0.07] rounded-2xl p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between text-[var(--text-3)]">
                  <span className="text-[11px] font-bold uppercase tracking-wider">
                    {T.taxa.rotulo}
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-[var(--green-soft)] text-[var(--green)] flex items-center justify-center">
                    <Activity className="w-4 h-4" />
                  </div>
                </div>
                <div className="font-serif text-3xl sm:text-4xl text-[var(--text)] tracking-tight leading-none">
                  <NumeroAnimado
                    value={consolidado.taxaAcerto}
                    format={FORMATO_TAXA}
                    suffix="%"
                  />
                </div>
                <div className="text-xs font-medium text-[var(--text-2)] pt-1 border-t border-tinta/[0.04]">
                  {T.taxa.legenda(mesesNegativos)}
                </div>
              </div>
            </div>
          )}

          {/* Barras mensais */}
          <div className="bg-[var(--bg-card)] border border-tinta/[0.07] rounded-2xl p-6 shadow-sm">
            <div className="mb-6">
              <h2 className="text-base font-bold text-[var(--text)] tracking-tight">
                {T.barras.titulo}
              </h2>
              <p className="text-xs text-[var(--text-3)]">{T.barras.sub}</p>
            </div>

            <div className="overflow-x-auto">
              <div
                className="flex items-stretch gap-3 min-w-min"
                role="img"
                aria-label={T.barras.aria.involucro({
                  meses: barras.length,
                  lista: barras
                    .map((m) => T.barras.aria.item({ mes: m.mesCurto, valor: m.valor }))
                    .join(T.barras.aria.separador),
                })}
              >
                {/* Altura aplicada direto no estilo, com transição em CSS.
                    Com initial/animate do framer a barra dependia de rAF para
                    chegar no valor certo — e num carregamento com a aba em
                    segundo plano ela congelava no meio: ago/26, o maior mês,
                    chegou a ficar em 0% enquanto abr/26 marcava 76%. Gráfico
                    não pode depender de animação terminar para estar correto. */}
                {barras.map((m, i) => {
                  // Zero não é lucro: o mês zerado sai num toco neutro em cima
                  // da linha, como a barra por esporte em Estatísticas.
                  //
                  // O teste é sobre as UNIDADES, que é o que o rótulo escreve, e
                  // não sobre os reais (#103). As duas escalas zeram em pontos
                  // diferentes: "0.00u" cobre até R$ 0,49, enquanto `ehZero` em
                  // reais para em meio centavo — então um mês de trinta centavos
                  // escrevia "0,00u" e mesmo assim saía colorido. A altura segue
                  // nos reais porque ali é proporção, não teste de zero.
                  const zerado = ehZero(m.unidades);
                  const positivo = m.unidades > 0;
                  const altura = (Math.abs(m.lucro) / maiorAbs) * 100;
                  const parcial = m.aba === mesAtual;
                  return (
                    <div
                      key={m.aba}
                      className="flex flex-col items-center gap-2 min-w-[64px] flex-1"
                    >
                      {/* metade de cima: lucro */}
                      <div className="h-[90px] w-full flex flex-col justify-end">
                        {(positivo || zerado) && (
                          <div
                            className={`w-full rounded-t-md origin-bottom animate-surgir-y ${zerado ? "bg-[var(--text-3)]" : "bg-[var(--green)]"} ${parcial ? "opacity-55" : ""}`}
                            style={{
                              height: `${Math.max(altura, 2)}%`,
                              animationDelay: `${i * 50}ms`,
                            }}
                          />
                        )}
                      </div>

                      <div className="w-full h-px bg-tinta/[0.12]" />

                      {/* metade de baixo: prejuízo */}
                      <div className="h-[90px] w-full">
                        {!positivo && !zerado && (
                          <div
                            className={`w-full rounded-b-md bg-[var(--red)] origin-top animate-surgir-y ${parcial ? "opacity-55" : ""}`}
                            style={{
                              height: `${Math.max(altura, 2)}%`,
                              animationDelay: `${i * 50}ms`,
                            }}
                          />
                        )}
                      </div>

                      <div className="text-center">
                        <div className="text-[10.5px] font-mono font-bold text-[var(--text-2)] whitespace-nowrap">
                          {m.mesCurto}
                        </div>
                        <div
                          className={`text-[10px] font-mono font-bold whitespace-nowrap ${corDoValor(
                            m.unidades
                          )}`}
                        >
                          {m.valor}
                        </div>
                        {parcial && (
                          <div className="text-[9.5px] font-semibold text-[var(--amber)] whitespace-nowrap">
                            {T.barras.parcial}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Tabela */}
          <div className="bg-[var(--bg-card)] border border-tinta/[0.07] rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">{T.tabela.legenda}</caption>
                <thead className="bg-[var(--bg-soft)] border-b border-tinta/[0.06] text-[var(--text-3)] uppercase tracking-wider text-[10px] font-bold">
                  <tr>
                    <th scope="col" className="py-3 px-4">
                      {T.tabela.colunas.mes}
                    </th>
                    <th scope="col" className="py-3 px-3 text-right">
                      {T.tabela.colunas.apostas}
                    </th>
                    <th scope="col" className="py-3 px-3 text-right">
                      {T.tabela.colunas.green}
                    </th>
                    <th scope="col" className="py-3 px-3 text-right">
                      {T.tabela.colunas.red}
                    </th>
                    <th scope="col" className="py-3 px-3 text-right">
                      {T.tabela.colunas.acerto}
                    </th>
                    <th scope="col" className="py-3 px-3 text-right">
                      {T.tabela.colunas.odd}
                    </th>
                    <th scope="col" className="py-3 px-4 text-right">
                      {T.tabela.colunas.resultado}
                    </th>
                    <th scope="col" className="py-3 px-4 text-right">
                      {T.tabela.colunas.roi}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-tinta/[0.05]">
                  {meses.map((m) => (
                    <tr
                      key={m.aba}
                      className="hover:bg-[var(--bg-soft)] transition-colors"
                    >
                      <th
                        scope="row"
                        className="py-3 px-4 font-bold text-[var(--text)] whitespace-nowrap"
                      >
                        {/* O mês escrito como no gráfico logo acima — antes era
                            "set/26" lá e "Setembro26" aqui. E leva ao Painel
                            daquele mês, que é a pergunta natural depois de ver
                            a linha: o que aconteceu nele? */}
                        <Link
                          href={comAba(caminho("painel", idioma), m.aba, grupo)}
                          className="inline-flex items-center gap-1.5 py-[5px] -my-[5px] hover:text-[var(--accent)] hover:underline focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded"
                          title={T.tabela.irParaPainel(F.mesDaAbaCurto(m.aba))}
                        >
                          {F.mesDaAbaCurto(m.aba)}
                        </Link>
                        {m.aba === mesAtual && (
                          <span className="ml-2 px-1.5 py-0.5 rounded-full bg-[var(--amber-soft)] text-[var(--amber)] text-[10px] font-semibold align-middle">
                            {T.tabela.emAndamento}
                          </span>
                        )}
                      </th>
                      <td className="py-3 px-3 font-mono text-right text-[var(--text-2)]">
                        {formatarInteiro(m.apostas)}
                      </td>
                      <td className="py-3 px-3 font-mono text-right text-[var(--green)] font-bold">
                        {formatarInteiro(m.greens)}
                      </td>
                      <td className="py-3 px-3 font-mono text-right text-[var(--red)] font-bold">
                        {formatarInteiro(m.reds)}
                      </td>
                      <td className="py-3 px-3 font-mono text-right text-[var(--text-2)]">
                        {formatarTaxa(m.taxaAcerto)}
                      </td>
                      <td className="py-3 px-3 font-mono text-right text-[var(--text-2)]">
                        {m.oddMedia > 0 ? formatarOdd(m.oddMedia) : T.tabela.semValor}
                      </td>
                      <td
                        className={`py-3 px-4 font-mono text-right font-bold whitespace-nowrap ${corDoValor(
                          naEscalaDaTela(m.lucro)
                        )}`}
                      >
                        {formatarValorComSinal(m.lucro)}
                      </td>
                      <td
                        className={`py-3 px-4 font-mono text-right font-bold whitespace-nowrap ${corDoValor(
                          m.roi
                        )}`}
                      >
                        {formatarPorcentagem(m.roi)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                {consolidado && (
                  <tfoot className="bg-[var(--bg-soft)] border-t-2 border-tinta/[0.1]">
                    <tr>
                      <th scope="row" className="py-3 px-4 font-bold text-[var(--text)]">
                        {T.tabela.total}
                      </th>
                      <td className="py-3 px-3 font-mono text-right font-bold text-[var(--text)]">
                        {formatarInteiro(consolidado.apostas)}
                      </td>
                      <td className="py-3 px-3 font-mono text-right font-bold text-[var(--green)]">
                        {formatarInteiro(consolidado.greens)}
                      </td>
                      <td className="py-3 px-3 font-mono text-right font-bold text-[var(--red)]">
                        {formatarInteiro(consolidado.reds)}
                      </td>
                      <td className="py-3 px-3 font-mono text-right font-bold text-[var(--text)]">
                        {formatarTaxa(consolidado.taxaAcerto)}
                      </td>
                      <td className="py-3 px-3 font-mono text-right font-bold text-[var(--text)]">
                        {consolidado.oddMedia > 0
                          ? formatarOdd(consolidado.oddMedia)
                          : T.tabela.semValor}
                      </td>
                      <td
                        className={`py-3 px-4 font-mono text-right font-bold whitespace-nowrap ${corDoValor(
                          consolidadoNaTela
                        )}`}
                      >
                        {formatarValorComSinal(lucroConsolidado)}
                      </td>
                      <td
                        className={`py-3 px-4 font-mono text-right font-bold whitespace-nowrap ${corDoValor(
                          consolidado.roi
                        )}`}
                      >
                        {formatarPorcentagem(consolidado.roi)}
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </>
      )}

      <SecaoTelegram idioma={idioma} />
    </div>
  );
}
