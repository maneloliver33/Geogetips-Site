"use client";

import type { Format } from "@number-flow/react";
import { NumeroAnimado } from "@/components/NumeroAnimado";
import { useIdioma } from "@/hooks/useIdioma";
import { cadeiaDoNumero, localeDosNumeros, tamanhoDoValor } from "@/lib/format";

interface ValorGrandeProps {
  value: number;
  locales?: string;
  format?: Format;
  prefix?: string;
  suffix?: string;
  /**
   * Cartão estreito: os do Painel, que dividem a linha com outros quatro.
   * O miolo de cada família está medido em `MIOLO_DO_CARTAO`.
   */
  compacto?: boolean;
  /** A cor do valor, e só ela: o resto da moldura é igual nos nove cartões. */
  className?: string;
}

/**
 * O número grande de um cartão de KPI: o degrau de fonte e o número, juntos.
 *
 * ## Por que é um componente, e não duas chamadas
 *
 * O degrau de `tamanhoDoValor` vale para o texto que for desenhado. Até a #517,
 * cada cartão chamava a função com uma cadeia montada à mão e desenhava outra
 * logo abaixo, com o `NumeroAnimado` — e em quatro dos nove as duas não eram a
 * mesma: `String(n)` perde o separador de milhar que o `Intl` põe, e
 * `n.toFixed(2)` perde o "+" que o ROI positivo ganha.
 *
 * Nenhuma das quatro cruzava um degrau nas ordens de grandeza que o site
 * alcança, então nada aparecia na tela. Era sorte de magnitude: a #232 trocou a
 * escolha do degrau de contagem de caractere para largura estimada, e isso
 * aumentou a diferença — a vírgula mede 0,300 em e o "+" mede 0,541.
 *
 * O docblock de `tamanhoDoValor` já pedia "receba a cadeia que vai à tela" e
 * nenhum teste caía quando um chamador desobedecia. Um componente resolve isso
 * de outra forma: aqui as props do número entram **uma vez** e saem nos dois
 * lugares, medida e desenho. As duas cadeias deixam de existir.
 *
 * ## Dois cartões não mediam nada
 *
 * A taxa de acerto e o contador de pendentes do Painel levavam a classe
 * datilografada. Era inofensivo — uma vai no máximo a "100.0%" —, mas é o mesmo
 * esquecimento, e quem crescesse aqueles valores não receberia aviso. Passam
 * por aqui como os outros sete.
 */
export function ValorGrande({
  compacto = false,
  className = "",
  ...numero
}: ValorGrandeProps) {
  const locales = localeDosNumeros(useIdioma());
  const degrau = tamanhoDoValor(cadeiaDoNumero({ ...numero, locales }), compacto);

  return (
    <div className={`font-serif ${degrau} tracking-tight leading-none ${className}`}>
      <NumeroAnimado {...numero} />
    </div>
  );
}
