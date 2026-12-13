/**
 * Reprova a rodada quando o servidor da suíte gritou (#346).
 *
 * ## Por que relator, e por que no fim
 *
 * Porque é o único lugar que roda **depois** de tudo. Um teste leria o arquivo
 * no meio da rodada e perderia o que o servidor escrevesse depois dele, e a
 * ordem entre specs não é garantida. O `onEnd` do relator pode, além de ler
 * tudo, sobrescrever o status da rodada — está na documentação do Playwright, e
 * é o que faz esta trava reprovar de verdade em vez de só imprimir aviso.
 *
 * O que ele **não** podia ser é o leitor do `stderr`: o `onStdErr` de um relator
 * recebe o que o processo de trabalho escreve, não o que o `webServer` escreve.
 * Por isso a captura é no `scripts/servidor-da-suite.mjs`, e aqui só se lê o
 * arquivo.
 *
 * ## As duas formas de falhar desta trava, e o que as cobre
 *
 * 1. **Passar com grito novo.** Coberta pela varredura: linha com `error`,
 *    `exception`, `unhandled` ou `fatal` reprova, a menos que esteja em
 *    `ACEITOS` com motivo escrito.
 * 2. **Passar porque não leu nada.** É a mais perigosa, e a que esta família de
 *    trava costuma ter. Coberta pelo carimbo: se a primeira linha que o script
 *    do servidor escreve não estiver no arquivo, a rodada reprova dizendo que a
 *    captura não aconteceu — em vez de dizer "nenhum grito", que seria mentira
 *    confortável.
 *
 * O carimbo também pega o caso que a armadilha nº 1 do processo descreve:
 * servidor velho reaproveitado na porta, de antes desta mudança. Ali o arquivo
 * não existe, a rodada reprova, e a mensagem manda derrubar o servidor — que é
 * o que alguém precisa fazer de qualquer forma, porque a suíte estaria medindo
 * um build que não é o do momento.
 */
import { readFileSync } from "node:fs";

import {
  ARQUIVO_DE_GRITOS,
  CARIMBO_DE_CAPTURA,
  lerGritos,
} from "./gritos-do-servidor.mjs";

export default class RelatorDeGritos {
  onEnd(resultado) {
    let bruto;
    try {
      bruto = readFileSync(ARQUIVO_DE_GRITOS, "utf8");
    } catch {
      bruto = "";
    }

    if (!bruto.includes(CARIMBO_DE_CAPTURA)) {
      console.error(
        `\n[gritos] A captura do stderr do servidor NÃO aconteceu: ${ARQUIVO_DE_GRITOS} ` +
          "não tem o carimbo.\n" +
          "  Isto não quer dizer 'servidor quieto' — quer dizer que esta trava não mediu nada.\n" +
          "  Causa comum: servidor velho reaproveitado na porta, de antes desta mudança.\n" +
          "  Derrube-o e rode de novo; a suíte estaria medindo um build que não é o de agora.\n"
      );
      return { status: "failed" };
    }

    const { linhas, reprovam, aceitos } = lerGritos(bruto);

    if (aceitos.length) {
      console.error(
        `\n[gritos] ${aceitos.length} linha(s) aceita(s) com motivo escrito ` +
          `(issue ${[...new Set(aceitos.map((a) => a.issue))].join(", ")}).`
      );
    }

    if (!reprovam.length) {
      console.error(
        `[gritos] servidor conferido: ${linhas.length} linha(s), nenhuma reprova.\n`
      );
      return;
    }

    console.error(
      `\n[gritos] O servidor da suíte gritou ${reprovam.length} linha(s) que ninguém ` +
        "declarou:\n" +
        reprovam.map((l) => `  ${l}`).join("\n") +
        `\n\n  Se for ruído conhecido e aceito, entre em ACEITOS de ` +
        "scripts/gritos-do-servidor.mjs com o motivo e a issue.\n" +
        `  A saída inteira está em ${ARQUIVO_DE_GRITOS}.\n`
    );
    return { status: resultado?.status === "passed" ? "failed" : resultado?.status };
  }
}
