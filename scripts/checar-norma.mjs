/**
 * Reprova quando um comentário do repositório usa a norma europeia do
 * português em vez da brasileira, que é a do dono do projeto e a do site.
 *
 * Este arquivo é só a borda: pergunta o que há de errado e decide a saída do
 * processo. A lista de formas, e o porquê de ela ser escrita e não derivada,
 * estão em `scripts/norma.mjs` — que tem teste.
 */
import { conferirNorma, FORMAS } from "./norma.mjs";

const problemas = conferirNorma();

if (problemas.length) {
  const total = problemas.reduce((s, p) => s + p.achados.length, 0);
  console.error(
    `Norma: ${total} ocorrência(s) da forma europeia em ${problemas.length} arquivo(s).\n`
  );
  for (const { arquivo, achados } of problemas) {
    for (const { linha, achado, posto, trecho } of achados) {
      console.error(`  ${arquivo}:${linha}`);
      console.error(`    ${achado} -> ${posto}`);
      console.error(`    ${trecho}`);
    }
  }
  console.error(
    "\nOs comentários deste repositório usam o português do Brasil, que é o do" +
      "\ndono do projeto e o do site. Troque a forma, ou — se a palavra estiver" +
      "\ncerta onde está — tire a entrada de `scripts/norma.mjs` dizendo por quê."
  );
  process.exit(1);
}

console.log(`Norma em dia: nenhuma das ${FORMAS.size} formas europeias no projeto.`);
