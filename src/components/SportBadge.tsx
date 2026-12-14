import type { Idioma } from "@/lib/caminhos";
import { type ChaveDeEsporte, chaveDoEsporte } from "@/lib/esportes";
import { ESPORTE_PADRAO } from "@/lib/padroes";
import { rotuloDoEsporte } from "@/texto/selos";

interface SportBadgeProps {
  sport?: string;
  className?: string;
  /**
   * O idioma do rótulo, por pedido e não por hook (#444).
   *
   * Por propriedade porque a leitura acontece **depois** do `return null` de
   * nome vazio, e hook não pode ficar atrás de saída antecipada. Propriedade
   * também deixa o selo servir tela de servidor sem virar cliente.
   */
  idioma: Idioma;
}

/**
 * A aparência de cada esporte, e só ela.
 *
 * O que decide **qual** esporte é está em `src/lib/esportes.ts`, e o que a tela
 * **escreve** está em `src/texto/selos.ts`. Aqui ficam as duas classes de cor,
 * indexadas pela mesma chave.
 *
 * ## O que o `Record<ChaveDeEsporte, …>` prende, e o que não
 *
 * Ele prende as duas pontas **do tipo**, e isso foi medido: chave nova na
 * união sem cor aqui dá `TS2741`, e cor que não está na união dá `TS2353`.
 *
 * O que ele **não** pega é regra apagada de `REGRAS` com a chave deixada na
 * união: a cor fica órfã, a chave fica inalcançável e o `tsc` sai em zero, sem
 * uma palavra. Medido apagando a regra de `volei`. Quem pega esse caso é
 * `src/lib/esportes.test.ts`, no teste "as doze regras continuam alcançáveis"
 * — foi para isso que ele existe, e é por isso que o tipo não o dispensa.
 *
 * O texto de cada selo é um tom abaixo da cor do ponto. Seis deles, na cor
 * cheia, ficavam abaixo de 4,5:1 sobre a própria tinta a 11px — o de basquete
 * dava 2,90. Os tons atuais passam de 4,6.
 *
 * No escuro esses tons somem: marrom, vinho e azul-marinho sobre o fundo
 * escuro davam de 1,8 a 2,6:1 só no ponto. Cada esporte tem um tom mais claro
 * da mesma cor para o escuro, que passa de 5,2:1 sobre a própria tinta.
 *
 * O par do `ncaaf`, medido na #247 do mesmo jeito — o texto sobre a tinta a 10%
 * no claro e a 16% no escuro, compostas sobre `--bg` —: o rosa-carmim cheio
 * (#BE185D) dava **4,70** no claro, acima do piso mas raspando nele, como o do
 * futebol. Um degrau mais escuro no texto (#9D174D) leva a **6,13**, e o tom
 * claro #D7709B dá **5,65** no escuro, dentro da faixa dos outros onze (5,6 a
 * 5,7). Nenhum portão automático confere isto: `checar:cores` só compara
 * `src/lib/cores.ts` com `globals.css`, e não olha cor de selo.
 */
const CORES: Record<ChaveDeEsporte, { estilo: string; ponto: string }> = {
  turfe: {
    estilo:
      "bg-[#92400E]/10 text-[#92400E] border-[#92400E]/25 dark:bg-[#92400E]/[0.16] dark:text-[#BA8767] dark:border-[#92400E]/40",
    ponto: "bg-[#92400E] dark:bg-[#BA8767]",
  },
  ncaaf: {
    estilo:
      "bg-[#BE185D]/10 text-[#9D174D] border-[#BE185D]/25 dark:bg-[#BE185D]/[0.16] dark:text-[#D7709B] dark:border-[#BE185D]/40",
    ponto: "bg-[#BE185D] dark:bg-[#D7709B]",
  },
  nfl: {
    estilo:
      "bg-[#7F1D1D]/10 text-[#7F1D1D] border-[#7F1D1D]/25 dark:bg-[#7F1D1D]/[0.16] dark:text-[#B78080] dark:border-[#7F1D1D]/40",
    ponto: "bg-[#7F1D1D] dark:bg-[#B78080]",
  },
  futebol: {
    estilo:
      "bg-[#2D8659]/10 text-[#27734C] border-[#2D8659]/25 dark:bg-[#2D8659]/[0.16] dark:text-[#62A483] dark:border-[#2D8659]/40",
    ponto: "bg-[#2D8659] dark:bg-[#62A483]",
  },
  basquete: {
    estilo:
      "bg-[#EA580C]/10 text-[#B24309] border-[#EA580C]/25 dark:bg-[#EA580C]/[0.16] dark:text-[#EE7638] dark:border-[#EA580C]/40",
    ponto: "bg-[#EA580C] dark:bg-[#EE7638]",
  },
  tenis: {
    estilo:
      "bg-[#65A30D]/10 text-[#46710E] border-[#65A30D]/25 dark:bg-[#65A30D]/[0.16] dark:text-[#71AA20] dark:border-[#65A30D]/40",
    ponto: "bg-[#65A30D] dark:bg-[#71AA20]",
  },
  esports: {
    estilo:
      "bg-[#7C3AED]/10 text-[#7C3AED] border-[#7C3AED]/25 dark:bg-[#7C3AED]/[0.16] dark:text-[#A97DF3] dark:border-[#7C3AED]/40",
    ponto: "bg-[#7C3AED] dark:bg-[#A97DF3]",
  },
  luta: {
    estilo:
      "bg-[#DC2626]/10 text-[#C42020] border-[#DC2626]/25 dark:bg-[#DC2626]/[0.16] dark:text-[#E86E6E] dark:border-[#DC2626]/40",
    ponto: "bg-[#DC2626] dark:bg-[#E86E6E]",
  },
  volei: {
    estilo:
      "bg-[#0284C7]/10 text-[#026BA1] border-[#0284C7]/25 dark:bg-[#0284C7]/[0.16] dark:text-[#3CA0D4] dark:border-[#0284C7]/40",
    ponto: "bg-[#0284C7] dark:bg-[#3CA0D4]",
  },
  nhl: {
    estilo:
      "bg-[#0F766E]/10 text-[#0E716A] border-[#0F766E]/25 dark:bg-[#0F766E]/[0.16] dark:text-[#59A09B] dark:border-[#0F766E]/40",
    ponto: "bg-[#0F766E] dark:bg-[#59A09B]",
  },
  mlb: {
    estilo:
      "bg-[#1E40AF]/10 text-[#1E40AF] border-[#1E40AF]/25 dark:bg-[#1E40AF]/[0.16] dark:text-[#7A8ED0] dark:border-[#1E40AF]/40",
    ponto: "bg-[#1E40AF] dark:bg-[#7A8ED0]",
  },
  formula1: {
    estilo:
      "bg-[#475569]/10 text-[#334155] border-[#475569]/25 dark:bg-[#475569]/[0.16] dark:text-[#89929F] dark:border-[#475569]/40",
    ponto: "bg-[#334155] dark:bg-[#89929F]",
  },
};

export function SportBadge({
  sport = ESPORTE_PADRAO,
  className = "",
  idioma,
}: SportBadgeProps) {
  const nome = (sport || "").trim();
  if (!nome) return null;

  // Sem chave, o valor da planilha vai cru para a tela e sem cor: é dado, e não
  // rótulo. O filtro do feed escreve o mesmo nome, pela mesma função (#225).
  const chave = chaveDoEsporte(nome);
  const rotulo = rotuloDoEsporte(nome, idioma);
  const cor = chave ? CORES[chave] : undefined;
  const estilo =
    cor?.estilo ?? "bg-[var(--text-2-soft)] text-[var(--text)] border-tinta/10";
  const ponto = cor?.ponto ?? "bg-[var(--text-2)]";

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-tight border transition-all whitespace-nowrap ${estilo} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${ponto}`} />
      <span>{rotulo}</span>
    </span>
  );
}
