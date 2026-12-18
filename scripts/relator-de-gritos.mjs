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
import { existsSync, readFileSync } from "node:fs";

import {
  ARQUIVO_DE_GRITOS,
  CARIMBO_DE_CAPTURA,
  lerGritos,
} from "./gritos-do-servidor.mjs";

/** Onde o build da suíte grava o identificador dele. */
export const CARIMBO_DO_BUILD = ".next-e2e/BUILD_ID";

/**
 * O conselho a dar quando a captura do stderr não aconteceu (#536).
 *
 * O sintoma — arquivo de gritos sem carimbo — tem **duas** causas que não se
 * parecem em nada, e até esta issue a mensagem afirmava só uma delas:
 *
 * 1. **servidor velho reaproveitado na porta.** O `webServer.command` não rodou,
 *    então ninguém capturou nada — e a suíte está medindo outro build;
 * 2. **o servidor nunca subiu.** O build estourou o teto do `webServer`, e aí
 *    não há servidor nenhum a quem culpar.
 *
 * O que as separa é o build existir em disco. No caso 1 ele existe, de uma
 * rodada anterior; no caso 2 não, porque `preparar-e2e.mjs` refaz a pasta e o
 * `BUILD_ID` só aparece no fim.
 *
 * Isto não é hipótese: em 17/12/2026 o teto estourou duas vezes nesta máquina,
 * e nas duas a mensagem mandou caçar um servidor velho que o `netstat` dizia não
 * existir. Conselho que aponta para a causa errada custa mais que nenhum.
 */
export function conselhoDaCapturaAusente(temBuild) {
  const cabeca =
    `\n[gritos] A captura do stderr do servidor NÃO aconteceu: ${ARQUIVO_DE_GRITOS} ` +
    "não tem o carimbo.\n" +
    "  Isto não quer dizer 'servidor quieto' — quer dizer que esta trava não mediu nada.\n";

  if (!temBuild) {
    return (
      cabeca +
      `  E não há \`${CARIMBO_DO_BUILD}\`: o build não chegou ao fim, então o servidor\n` +
      "  nunca subiu. Procure acima por `Timed out waiting ... from config.webServer`\n" +
      "  ou pelo erro do próprio build — não é servidor velho na porta (#536).\n"
    );
  }

  return (
    cabeca +
    "  Causa comum: servidor velho reaproveitado na porta, de antes desta mudança.\n" +
    "  Derrube-o e rode de novo; a suíte estaria medindo um build que não é o de agora.\n"
  );
}

export default class RelatorDeGritos {
  onEnd(resultado) {
    let bruto;
    try {
      bruto = readFileSync(ARQUIVO_DE_GRITOS, "utf8");
    } catch {
      bruto = "";
    }

    if (!bruto.includes(CARIMBO_DE_CAPTURA)) {
      console.error(conselhoDaCapturaAusente(existsSync(CARIMBO_DO_BUILD)));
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
