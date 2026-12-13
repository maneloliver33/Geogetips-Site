/**
 * O que o servidor da suíte pode gritar sem reprovar a rodada (#346).
 *
 * Mora fora do relator e fora do script do servidor porque os três precisam do
 * mesmo caminho de arquivo, e caminho datilografado em três lugares é a forma
 * mais barata de a trava passar a medir arquivo que ninguém escreve.
 *
 * ## A lista é de exceções, e cada uma tem de dizer por quê
 *
 * O padrão é reprovar. Entrada aqui é dívida escrita: ela diz que alguém olhou
 * o grito, entendeu, e decidiu que ele não derruba a rodada — com a issue onde
 * a decisão está. Entrada sem motivo é a trava se desligando sozinha, e por isso
 * `gritos-do-servidor.test.ts` cobra que toda entrada tenha `porque` e `issue`.
 */

/** Onde o servidor da suíte escreve o que grita. */
export const ARQUIVO_DE_GRITOS = ".next-e2e/gritos-do-servidor.log";

/**
 * A primeira linha que o servidor escreve, e o controle positivo do relator.
 *
 * O relator cobra que ela esteja lá. Sem isso, um `ARQUIVO_DE_GRITOS` que
 * ninguém escreve — caminho trocado, script do servidor fora do comando,
 * permissão negada — deixaria a trava verde para sempre, que é como esta
 * família de trava falha. "Arquivo com conteúdo" não serviria: servidor quieto
 * não escreve nada, e a rodada limpa daria falso vermelho.
 */
export const CARIMBO_DE_CAPTURA = "[servidor-da-suite] captura de stderr ligada,";

/**
 * As linhas de erro que **não** reprovam, com o motivo de cada uma.
 *
 * `padrao` é testado contra a linha inteira. Prefira trecho distintivo e curto:
 * casar demais esconde grito novo que apareça na mesma linha.
 */
export const ACEITOS = [
  {
    padrao: /Internal: NoFallbackError/,
    porque:
      "Sete por rodada, medidas em 13/12/2026 com a captura desta issue, e sem " +
      "efeito na tela: as 236 telas passam e nenhuma rota devolve erro. A pilha " +
      "aponta para `app/[locale]/page.js`. A issue dizia três, contadas a olho " +
      "num monitor de log — o número real só apareceu quando passou a ser lido " +
      "por código, que é o argumento desta mudança inteira. Sai daqui quando a " +
      "issue irmã achar a origem; enquanto está aqui, pelo menos está contado.",
    issue: 346,
  },
];

/**
 * Separa o que o servidor gritou em "reprova" e "aceito, com motivo".
 *
 * Linha vazia e linha de pilha (as que começam com `at `) não entram na conta:
 * a pilha pertence ao erro da linha de cima, e contá-la faria uma exceção
 * precisar de uma entrada por quadro.
 */
export function lerGritos(texto) {
  const linhas = texto
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.trim() !== "" && !/^\s*at\s/.test(l));

  const reprovam = [];
  const aceitos = [];
  for (const linha of linhas) {
    if (linha.startsWith(CARIMBO_DE_CAPTURA)) continue;
    const excecao = ACEITOS.find((a) => a.padrao.test(linha));
    if (excecao) aceitos.push({ linha, issue: excecao.issue });
    else if (/\b(error|exception|unhandled|fatal)\b/i.test(linha)) reprovam.push(linha);
  }
  return { linhas, reprovam, aceitos };
}
