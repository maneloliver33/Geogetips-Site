/**
 * Contraste entre duas cores, para o site decidir desenho por medida (#568).
 *
 * Existe por causa de uma decisão só: a pílula de casa ganha contorno no tema
 * claro quando o fundo dela não se separa do cartão. O registro de
 * `BookieBadge` tem 131 `bg` escritos à mão, e nove deles são branco ou quase
 * — `#FFFFFF` em quatro casos, que sobre o cartão branco dá 1,00:1, identidade
 * e não aproximação. A pílula perdia a forma e sobrava a logo a flutuar, que é
 * o mesmo sintoma que a #566 consertou no escuro, do outro lado do espelho.
 *
 * ## Por que medida e não lista
 *
 * Uma lista de nove nomes escrita aqui envelhece calada: casa nova com marca
 * branca entra no registro e a lista continua com nove. A conta sai do próprio
 * `casa.bg`, então o contorno acompanha o registro sem ninguém se lembrar dele.
 *
 * ## Por que há mais de uma cópia da fórmula, e está certo
 *
 * Nenhuma das outras dá para trocar por esta, e por um motivo diferente em
 * cada caso. A lista não se conta aqui: é medida por `contraste.test.ts`, que
 * reprova quando uma cópia entra ou sai sem passar por este docblock (#582).
 *
 * - `scripts/checar-contraste.mjs` é `.mjs` e o Node não carrega `.ts` — o
 *   projeto não tem transpilador declarado além do vitest;
 * - `e2e/ajudantes.ts` **não importa de `src/` de propósito**, e é isso que faz
 *   a medição de tela valer como afirmação independente;
 * - `e2e/tema.spec.ts` mede no navegador, a partir do que foi pintado;
 * - `src/components/BookieBadge.test.ts` **importa** `razaoDeContraste` daqui e
 *   mesmo assim mantém a sua, de propósito, por duas razões. A conta dele é
 *   outra: mede `fg` sobre o círculo branco a 22% composto sobre o `bg`, que
 *   chega como RGB já misturado, e esta API só aceita hexadecimal. E é régua
 *   independente de propósito: o bloco dele argumenta, desde a #559, que uma
 *   cópia só da fórmula pode estar errada e verde ao mesmo tempo, e a outra
 *   régua daquele par é o e2e a medir a mesma logo no Chromium.
 *
 * Esta é a única que roda dentro do site. Todas usam o mesmo 0,03928 e o mesmo
 * expoente 2,4 da WCAG 2.x, e `contraste.test.ts` confere os valores de
 * referência para que divergirem seja barulhento.
 */

/** O formato que esta conta sabe ler, e dizer isso é o ponto. */
const HEXADECIMAL = /^#[0-9A-Fa-f]{6}$/;

/**
 * Luminância relativa da WCAG 2.x.
 *
 * Recusa o que não sabe ler em vez de devolver zero: cor ilegível viraria
 * contraste alto e o contorno sumiria sem queixa — um portão que não distingue
 * "está claro" de "não sei ler isto" dá a senha.
 *
 * O registro de casas é datilografado e estático, e a varredura de
 * `BookieBadge.test.ts` só aceita entrada cujo `bg` seja hexadecimal de seis
 * dígitos — com uma trava a conferir que nenhuma entrada foi descartada pelo
 * caminho. Um `bg` de outra forma reprova lá, na suíte, antes de esta recusa
 * poder chegar à tela.
 */
function luminancia(cor: string): number {
  if (!HEXADECIMAL.test(cor)) {
    throw new Error(
      `contraste: "${cor}" não é hexadecimal de seis dígitos, e esta conta não sabe ler outro formato`
    );
  }

  const canais = [1, 3, 5].map((i) => {
    const v = Number.parseInt(cor.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * canais[0] + 0.7152 * canais[1] + 0.0722 * canais[2];
}

/** Razão de contraste da WCAG 2.x, de 1 (iguais) a 21 (preto e branco). */
export function razaoDeContraste(a: string, b: string): number {
  const [claro, escuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (escuro + 0.05);
}

/**
 * A superfície contra a qual a pílula clara é medida: `--bg-card`.
 *
 * Medido na tela ao vivo em 22/12/2026, nas quatro telas que mostram pílula e
 * no diálogo do detalhe: toda pílula do tema claro se apoia em
 * `rgb(255, 255, 255)` (`--bg-card`) ou em `rgb(252, 251, 253)` (`--bg-soft`).
 * Nenhuma se apoia em `--bg-tinted` nem no fundo da página.
 *
 * As duas estão a 1,03:1 uma da outra, e essa diferença não tem como mover o
 * grupo: a casa mais clara de fora do teto sobra 0,31 e a mais escura de
 * dentro sobra 0,15 — as duas folgas são maiores que o espalhamento das
 * superfícies. `contraste.test.ts` mede isso em vez de prometer.
 *
 * `src/lib/cores.ts` seria o lugar óbvio, e não é: aquele arquivo abre dizendo
 * que existe **só** para quem não resolve CSS variable — o Satori e a meta tag
 * do tema —, e `bgCard` saiu de lá na #144 por não ter leitor. Aqui a cor não
 * é para pintar nada; é para uma conta. Pintar continua sendo `var()`.
 */
export const SUPERFICIE_CLARA = "#FFFFFF";

/**
 * Abaixo deste contraste contra `SUPERFICIE_CLARA`, a pílula ganha contorno.
 *
 * É o mesmo 1,3 com que a #566 mediu o tema escuro, de propósito: assim as
 * duas metades da história se comparam numa frase. No escuro, 54 das 131 ficam
 * abaixo dele; no claro, 9.
 *
 * O número cai num degrau, não no meio de uma distribuição: a nona casa
 * (Futamina) está em 1,15 e a décima (Vai de Bet) em 1,61. Qualquer teto entre
 * 1,2 e 1,6 recorta exatamente o mesmo grupo — medido, não suposto — então o
 * que esta constante escolhe é o rótulo, não a fronteira.
 */
export const TETO_DO_CONTORNO = 1.3;

/**
 * Se a pílula desta casa precisa de contorno no tema claro.
 *
 * No escuro o contorno é incondicional, e a assimetria é medida, não
 * preguiça: lá 54 das 131 ficam abaixo do mesmo teto e 71 abaixo de 1,6, então
 * o contorno é o caso comum, e o traço é branco a 14% — fio de 1,51:1 contra o
 * cartão, que quem não precisa dele nem nota. No claro o traço é preto a 12%,
 * uma linha de 1,32:1 contra o branco, bem mais marcada, e são 9 de 131 que
 * precisam dela: aqui o contorno é a exceção e põe-se onde a medida pede.
 */
export function precisaDeContornoNoClaro(bg: string): boolean {
  return razaoDeContraste(bg, SUPERFICIE_CLARA) < TETO_DO_CONTORNO;
}
