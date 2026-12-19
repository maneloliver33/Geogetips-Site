"use client";

import { useIdioma } from "@/hooks/useIdioma";
import { useMemo } from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { SkeletonLinhas } from "@/components/Skeleton";
import { caminho } from "@/lib/caminhos";
import { reaisParaUnidades } from "@/lib/constants";
import { paraISO } from "@/lib/date";
import { abaParaEndereco, escreverConsulta } from "@/lib/endereco";
import { grupoParaEndereco, type IdGrupo } from "@/lib/grupos";
import {
  ehZero,
  formatarInteiro,
  formatarUnidadesSemSinal,
  formatarDecimal,
} from "@/lib/format";
import { calcularRisco, type DiaFechado } from "@/lib/risco";
import type { Idioma } from "@/lib/caminhos";
import { textoDaForma } from "@/texto/forma";
import { textoDoPainel } from "@/texto/painel";
import type { BetItem } from "@/lib/types";

function unidades(reais: number, idioma: Idioma): string {
  return formatarUnidadesSemSinal(reaisParaUnidades(reais), idioma);
}

type Tom = "verde" | "vermelho" | "neutro";

/**
 * Pela conta, e não pela posição do cartão: um dia zerado não é verde nem
 * vermelho.
 *
 * O parâmetro é o número que o cartão ESCREVE, e não o da planilha nem o da
 * moeda: `ehZero` pergunta "isto é zero depois de arredondado para o que a
 * tela mostra", e a resposta muda com a escala. Chamava-se `reais`, e era o
 * nome certo para o que chegava — `converter(x)` — e o errado para o que
 * devia chegar (#260).
 */
function tomDoValor(naTela: number): Tom {
  if (ehZero(naTela)) return "neutro";
  return naTela > 0 ? "verde" : "vermelho";
}

const COR: Record<Tom, string> = {
  verde: "text-[var(--green)]",
  vermelho: "text-[var(--red)]",
  neutro: "text-[var(--text)]",
};

function Medida({
  rotulo,
  valor,
  tom = "neutro",
  children,
}: {
  rotulo: string;
  valor: string;
  tom?: Tom;
  children?: React.ReactNode;
}) {
  return (
    <div className="bg-[var(--bg-soft)] rounded-xl border border-tinta/[0.04] p-3.5 sm:p-4 min-w-0">
      <dt className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--text-3)]">
        {rotulo}
      </dt>
      <dd className="mt-1.5 space-y-1 min-w-0">
        <span className={`block font-mono text-base sm:text-lg font-bold ${COR[tom]}`}>
          {valor}
        </span>
        {children && (
          <span className="block text-[11px] text-[var(--text-2)] leading-snug">
            {children}
          </span>
        )}
      </dd>
    </div>
  );
}

/** A data de um dia, levando ao feed de Apostas filtrado nele, no mesmo grupo. */
/**
 * O link para um dia, com o idioma **por pedido e não por hook** (#467).
 *
 * Mesma razão escrita no docblock de `SportBadge`: o componente é de escopo de
 * módulo, e um `useIdioma()` aqui não teria onde ficar sem cair em guarda. O
 * `idioma` chega como prop, e é o mesmo para o texto e para o endereço.
 *
 * ## O endereço passou a seguir o idioma (#501)
 *
 * Da #473 até a #501 este docblock dizia que `caminho("apostas")` continuava com
 * um argumento — isto é, `IDIOMA_PADRAO` — e que resolver o endereço era assunto
 * da trava `PENDENTES`, não deste arquivo. Deixou de ser: a prop já estava aqui,
 * usada logo abaixo por `textoDaForma(idioma)`, e faltava o segundo argumento
 * dentro do `href`. O texto seguia o idioma e o endereço não, na mesma função.
 *
 * Foi uma das vinte chamadas nessa condição — idioma em escopo, argumento não
 * passado — que a #501 fechou de uma vez.
 */
function LinkDoDia({
  dia,
  aba,
  grupo,
  idioma,
}: {
  dia: DiaFechado;
  aba: string;
  grupo: IdGrupo;
  idioma: Idioma;
}) {
  const F = textoDaForma(idioma);
  const iso = paraISO(dia.data);
  return (
    <Link
      href={`${caminho("apostas", idioma)}${escreverConsulta({
        aba: abaParaEndereco(aba),
        grupo: grupoParaEndereco(grupo),
        de: iso,
        ate: iso,
      })}`}
      className="inline-block py-[5px] -my-[5px] font-semibold underline decoration-dotted decoration-tinta/30 underline-offset-2 hover:text-[var(--accent)] hover:decoration-[var(--accent)] transition-colors"
    >
      {/* O texto vai por extenso; o `de`/`ate` do endereço acima sai de
          `paraISO(dia.data)`, que é contrato e não muda (#224). */}
      {F.dataPorExtenso(dia.data)}
    </Link>
  );
}

/**
 * O bloco "Atenção" do Painel (#68, #80).
 *
 * Lucro e ROI dizem aonde o grupo chegou; isto diz como a banca se comportou
 * no caminho, nas fases boas e nas ruins. Segue o recorte da tela (aba e
 * intervalo de datas), como os outros blocos, e não a janela do gráfico: a
 * janela é só do desenho.
 *
 * As contas estão em lib/risco.ts, em reais da planilha. Os cartões imprimem
 * esse valor cru com `formatarValorComSinal`, que converte por dentro; o que
 * `naEscalaDaTela` serve aqui é só a **cor**, que precisa do mesmo número que
 * o cartão escreve. Contagens e ROI não passam por nenhum dos dois.
 */
export function BlocoDeRisco({
  bets,
  naEscalaDaTela,
  formatarValorComSinal,
  aba,
  grupo,
  recorte,
  carregando,
}: {
  bets: readonly BetItem[];
  naEscalaDaTela: (valorDaPlanilha: number) => number;
  formatarValorComSinal: (v: number) => string;
  /** A aba ativa, para o link de um dia abrir o feed na mesma aba. */
  aba: string;
  /** O grupo na tela, pelo mesmo motivo: do Sigma, o dia abre o feed do Sigma. */
  grupo: IdGrupo;
  /**
   * Como o subtítulo chama o recorte: "September 2026", ou
   * "September 2026 (01 Sep 2026 to 15 Sep 2026)" quando há intervalo. Quem
   * monta é `painel.risco.recorte`, com o `intervaloEmPalavras` de
   * `@/texto/forma`.
   *
   * Esta é rótulo, ao contrário da `aba` logo acima, que é identificador: as
   * duas chegam juntas, de origens diferentes, e só esta se traduz (#292).
   */
  recorte: string;
  carregando: boolean;
}) {
  const idioma = useIdioma();
  const F = textoDaForma(idioma);
  const risco = useMemo(() => calcularRisco(bets), [bets]);
  const { maiorQueda: queda, maiorAlta: alta } = risco;
  const T = textoDoPainel(idioma).risco;
  /** Dias com aposta que fecharam exatamente no zero: nem verde, nem vermelho. */
  const zerados = risco.diasComAposta - risco.diasNoVerde - risco.diasNoVermelho;

  /** A fase da curva: a mesma frase para a queda e para a alta. */
  const fase = (valor: number, de: string | null, ate: string | null, vazio: string) => {
    if (valor <= 0 || !ate) return vazio;
    const medida = unidades(valor, idioma);
    return de
      ? T.fase.entre({ valor: medida, de: F.dataCurta(de), ate: F.dataCurta(ate) })
      : T.fase.doInicio({ valor: medida, ate: F.dataCurta(ate) });
  };

  return (
    <section
      aria-labelledby="titulo-risco"
      className="bg-[var(--bg-card)] border border-tinta/[0.07] rounded-2xl p-6 shadow-sm space-y-4"
    >
      <div className="flex items-start gap-3">
        <div className="hidden sm:flex w-8 h-8 rounded-lg bg-[var(--red-soft)] text-[var(--red)] items-center justify-center shrink-0">
          <ShieldAlert className="w-4 h-4" aria-hidden="true" />
        </div>
        <div>
          <h2
            id="titulo-risco"
            className="text-base font-bold text-[var(--text)] tracking-tight"
          >
            {T.titulo}
          </h2>
          <p className="text-xs text-[var(--text-3)]">{T.descricao(recorte)}</p>
        </div>
      </div>

      {risco.diasComAposta === 0 ? (
        carregando ? (
          <SkeletonLinhas quantidade={2} altura="h-20" />
        ) : (
          <p className="text-center text-xs text-[var(--text-3)] py-6">{T.vazio}</p>
        )
      ) : (
        // Em pares, o ruim à esquerda e o bom à direita: maior queda e maior
        // alta, pior e melhor dia, maior red e maior green. Oito cartões fecham
        // a grade de quatro colunas e a de duas, no celular.
        <dl className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {/* O tom sai do número IMPRESSO, que em unidade é unidade e em
              dinheiro é a moeda de quem lê: um valor pode escrever "0.00u", e
              zero não é perda nem ganho (#103, #260). Era `converter`, a
              metade de dinheiro, e com a tela em unidade — o padrão dela — a
              régua ficava cem vezes mais fina que a do número ao lado. Já o
              corte entre mostrar o valor e dizer "None" segue no dado CRU: a
              curva caiu de verdade, e trocar o número por "None" porque ele
              arredondou mentiria sobre o recorte. Mesma divisão nos seis
              cartões abaixo. */}
          <Medida
            rotulo={T.queda.rotulo}
            valor={queda.valor > 0 ? formatarValorComSinal(-queda.valor) : T.nenhuma}
            tom={queda.valor > 0 ? tomDoValor(naEscalaDaTela(-queda.valor)) : "neutro"}
          >
            {fase(queda.valor, queda.pico, queda.vale, T.queda.vazio)}
          </Medida>

          <Medida
            rotulo={T.alta.rotulo}
            valor={alta.valor > 0 ? formatarValorComSinal(alta.valor) : T.nenhuma}
            tom={alta.valor > 0 ? tomDoValor(naEscalaDaTela(alta.valor)) : "neutro"}
          >
            {fase(alta.valor, alta.vale, alta.pico, T.alta.vazio)}
          </Medida>

          {risco.piorDia && (
            <Medida
              rotulo={T.piorDia}
              valor={formatarValorComSinal(risco.piorDia.lucro)}
              tom={tomDoValor(naEscalaDaTela(risco.piorDia.lucro))}
            >
              <LinkDoDia idioma={idioma} dia={risco.piorDia} aba={aba} grupo={grupo} />
              {T.apostasDoDia(risco.piorDia.apostas)}
            </Medida>
          )}

          {risco.melhorDia && (
            <Medida
              rotulo={T.melhorDia}
              valor={formatarValorComSinal(risco.melhorDia.lucro)}
              tom={tomDoValor(naEscalaDaTela(risco.melhorDia.lucro))}
            >
              <LinkDoDia idioma={idioma} dia={risco.melhorDia} aba={aba} grupo={grupo} />
              {T.apostasDoDia(risco.melhorDia.apostas)}
            </Medida>
          )}

          {/* Sem red (ou sem green) no recorte, o cartão diz "None", como a
              maior queda: "+R$0.00" se lia como uma aposta que empatou. */}
          <Medida
            rotulo={T.red.rotulo}
            valor={risco.maiorRed < 0 ? formatarValorComSinal(risco.maiorRed) : T.nenhuma}
            tom={
              risco.maiorRed < 0 ? tomDoValor(naEscalaDaTela(risco.maiorRed)) : "neutro"
            }
          >
            {risco.maiorRed < 0 ? T.umaAposta : T.red.vazio}
          </Medida>

          <Medida
            rotulo={T.green.rotulo}
            valor={
              risco.maiorGreen > 0 ? formatarValorComSinal(risco.maiorGreen) : T.nenhuma
            }
            tom={
              risco.maiorGreen > 0
                ? tomDoValor(naEscalaDaTela(risco.maiorGreen))
                : "neutro"
            }
          >
            {risco.maiorGreen > 0 ? T.umaAposta : T.green.vazio}
          </Medida>

          <Medida
            rotulo={T.dias.rotulo}
            valor={T.dias.valor({
              verde: formatarInteiro(risco.diasNoVerde, idioma),
              total: formatarInteiro(risco.diasComAposta, idioma),
            })}
            tom="verde"
          >
            {T.dias.vermelho(formatarInteiro(risco.diasNoVermelho, idioma))}
            {zerados > 0 && T.dias.zero(formatarInteiro(zerados, idioma))}
          </Medida>

          <Medida
            rotulo={T.porDia.rotulo}
            valor={formatarDecimal(risco.mediaDeApostasPorDia, idioma, 1)}
          >
            {T.porDia.media(risco.diasComAposta)}
          </Medida>
        </dl>
      )}
    </section>
  );
}
