/**
 * O censo da coluna `TIP` da planilha ao vivo.
 *
 * ## Por que existe
 *
 * A decisão da #229 — o mercado de cada aposta fica em português — assenta em
 * números medidos **uma vez**, em 19/12/2026, e datilografados no
 * `src/texto/GLOSSARIO.md`. São eles que derrubam a saída de traduzir na
 * exibição: textos distintos a mais para caberem num mapa, a mesma aposta
 * escrita de várias formas, vírgula decimal ao lado de ponto decimal.
 *
 * Número de uma medição só apodrece calado. Se o canal padronizar a escrita, o
 * glossário continua a afirmar o estado de dezembro de 2026 com a mesma
 * confiança, e a decisão fica de pé sobre um chão que já não existe. É o mesmo
 * defeito da #564, e a resposta aqui é a mesma de lá: um comando à parte, que
 * refaz a medição quando alguém pedir.
 *
 *     npm run checar:mercados
 *
 * ## O que ele mede que a medição de dezembro não mediu
 *
 * Aquela contou **texto inteiro**, e texto inteiro não separa duas coisas que
 * decidem coisas diferentes. `scripts/mercados.ts` explica os três níveis e
 * faz as contas; aqui só se lê a planilha e se imprime.
 *
 * ## Por que não reprova pelo que acha, e reprova por não achar nada
 *
 * Porque é censo, e não trava: vocabulário que cresceu não é defeito de código,
 * e fazer o comando sair vermelho por isso esconderia o relatório atrás de uma
 * falha de asserção. O `casas-ao-vivo.ts` faz a mesma divisão, e diz por quê.
 *
 * O que **é** defeito é medir o vazio e parecer limpo. Leitura que falha
 * devolve lista vazia, e lista vazia imprimiria um censo de zeros que passa por
 * "não há nada de estranho". Então o comando exige ter lido aposta, e sai com
 * erro quando não leu.
 *
 * ## Por que corre sob o vitest, e fora do CI
 *
 * Pelas duas razões de `casas-ao-vivo.ts`: precisa de `getBetsFromTab`, que
 * vive em `src/lib/sheets.ts` e que o `node` sozinho não importa; e lê a rede,
 * que no CI trocaria uma trava por uma fonte de falso vermelho. O CI não tem
 * credencial nenhuma — nem precisa, porque sem ela a leitura cai no caminho
 * público do gviz.
 */
import { expect, test } from "vitest";
import { ABA_TODOS } from "@/lib/constants";
import { getBetsFromTab } from "@/lib/sheets";
import { censo } from "./mercados";

/** Quantos termos da ponta o relatório escreve, um por linha. */
const TERMOS_NO_TOPO = 30;

/** Abaixo disto a leitura não é planilha, é falha. O mesmo piso do `casas-ao-vivo.ts`. */
const PISO_DE_APOSTAS = 50;

function alinhar(linhas: [string, string][]): string {
  const larg = Math.max(...linhas.map(([a]) => a.length), 0);
  return linhas.map(([a, b]) => `  ${a.padEnd(larg)}  ${b}`).join("\n");
}

test("o censo da coluna TIP na planilha ao vivo", async () => {
  const apostas = await getBetsFromTab(ABA_TODOS);

  // Controle positivo, e o motivo de este comando sair com erro em vez de
  // imprimir um censo de zeros: leitura que falhou devolve lista vazia, e
  // censo de lista vazia parece um vocabulário limpo.
  expect(
    apostas.length,
    "a planilha não devolveu aposta nenhuma — leitura falhou, e censo de lista vazia não é censo"
  ).toBeGreaterThan(PISO_DE_APOSTAS);

  const tips = apostas.map((a) => (a.tip ?? "").trim()).filter((t) => t !== "");
  const c = censo(tips);
  const semTip = apostas.length - tips.length;

  console.log(
    [
      "",
      `Planilha ao vivo: ${c.comMercado} apostas com mercado escrito.` +
        (semTip ? ` (${semTip} com a célula TIP em branco.)` : ""),
      "",
      `LINHAS distintas:  ${c.linhas}`,
      `FORMAS distintas:  ${c.formas}  (a mesma linha com os números trocados por #)`,
      `TERMOS distintos:  ${c.termos.length}  (${c.umaVezSo} aparecem uma vez só)`,
      "",
      "A conta que decide um mapa de tradução é a de TERMOS: linha distinta",
      "conta nome de jogador e número, que nenhum mapa traduziria.",
      "",
      `SEPARADOR DECIMAL: ${c.comVirgula} linha(s) com vírgula, ${c.comPonto} com ponto.`,
      "",
      `MESMO TERMO EM DUAS GRAFIAS: ${c.acentoEmDuas.length} caso(s) de acento.`,
      c.acentoEmDuas.length
        ? alinhar(
            c.acentoEmDuas
              .slice(0, TERMOS_NO_TOPO)
              .map((par) => [
                par.map(([t]) => t).join(" / "),
                par.map(([, n]) => n).join(" / "),
              ])
          )
        : "  nenhum",
      "",
      `OS ${TERMOS_NO_TOPO} TERMOS MAIS FREQUENTES:`,
      alinhar(c.termos.slice(0, TERMOS_NO_TOPO).map(([t, n]) => [t, `${n}`])),
      "",
      "A decisão que estes números sustentam está em src/texto/GLOSSARIO.md,",
      "na seção do mercado (#229). Mudaram muito? A decisão merece ser relida.",
      "",
    ].join("\n")
  );

  // Não reprova pelo vocabulário: ver o docblock. O que se exige é que o censo
  // tenha medido alguma coisa — sem termo nenhum, o relatório acima é
  // decorativo, e teria saído igual de uma coluna toda em branco.
  expect(c.termos.length, "não li termo nenhum das apostas").toBeGreaterThan(0);
});
