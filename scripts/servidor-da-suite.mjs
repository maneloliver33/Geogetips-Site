/**
 * Sobe o servidor da suíte de tela guardando o que ele grita (#346).
 *
 * ## Por que existe, em vez de `npx next start` direto
 *
 * O `webServer` do Playwright já mostra o `stderr` do comando — `stderr: "pipe"`
 * é o padrão, e isso está medido no docblock de `playwright.config.mts`. O que
 * faltava é que **nada reprovava** por causa do grito: o servidor lançava três
 * `Error: Internal: NoFallbackError` com pilha em toda rodada, as telas passavam
 * verdes, e a pilha ficava na tela de quem olhasse.
 *
 * Um relator do Playwright não resolve: a documentação é explícita em que
 * `onStdErr` recebe o que o **processo de trabalho** escreve, não o que o
 * `webServer` escreve. Então a captura tem de ser na origem, que é aqui.
 *
 * ## O que ele faz, e o que não muda
 *
 * Repassa o `stderr` do servidor para o `stderr` deste processo **e** para um
 * arquivo. A primeira metade preserva exatamente o que havia antes: quem roda
 * continua vendo o grito no terminal, e o CI continua tendo no log. A segunda é
 * o que o relator lê no fim para reprovar.
 *
 * Trunca o arquivo ao subir, e não no relator: o servidor começa a escrever
 * antes de o Playwright chamar `onBegin`, então limpar de lá apagaria linha já
 * escrita.
 *
 * O `stdout` segue como estava — `"ignore"` no config —, porque o que interessa
 * é erro, e o `stdout` do Next é cheio de linha de progresso.
 */
import { spawn } from "node:child_process";
import { createWriteStream, mkdirSync } from "node:fs";
import { dirname } from "node:path";

import { ARQUIVO_DE_GRITOS, CARIMBO_DE_CAPTURA } from "./gritos-do-servidor.mjs";

const porta = process.argv[2];
if (!porta) {
  console.error("[servidor-da-suite] falta a porta como primeiro argumento");
  process.exit(1);
}

mkdirSync(dirname(ARQUIVO_DE_GRITOS), { recursive: true });
// `w` e não `a`: cada rodada responde pela própria saída. Sem isto, o relator
// reprovaria por grito de uma rodada anterior, que é falso vermelho — e falso
// vermelho é o que ensina a ignorar a trava.
const registro = createWriteStream(ARQUIVO_DE_GRITOS, { flags: "w" });

// A primeira linha é o carimbo, e ela é o **controle positivo** do relator.
//
// "O arquivo tem conteúdo" não serve de controle: servidor quieto não escreve
// nada, e a rodada limpa daria falso vermelho. O carimbo prova que o caminho da
// captura está vivo — escrito por este processo, antes de qualquer grito —
// independentemente de o servidor ter gritado ou não.
registro.write(`${CARIMBO_DE_CAPTURA} porta ${porta}\n`);

const servidor = spawn("npx", ["next", "start", "--port", porta], {
  shell: true,
  stdio: ["ignore", "inherit", "pipe"],
});

servidor.stderr.on("data", (pedaco) => {
  process.stderr.write(pedaco);
  registro.write(pedaco);
});

for (const sinal of ["SIGINT", "SIGTERM"]) {
  process.on(sinal, () => servidor.kill(sinal));
}

servidor.on("exit", (codigo, sinal) => {
  registro.end();
  if (sinal) process.kill(process.pid, sinal);
  else process.exit(codigo ?? 1);
});
