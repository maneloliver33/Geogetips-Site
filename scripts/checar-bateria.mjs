/**
 * Reprova quando a bateria que os documentos mandam rodar não é a do CI.
 *
 * Este ficheiro é só a borda: lê o `ci.yml` e os documentos do disco, entrega
 * o texto à conferência e decide a saída do processo. A lógica, e o porquê de
 * cada escolha dela, estão em `scripts/bateria.mjs` — que tem teste, o que
 * esta trava não tinha quando a #580 lhe achou dois buracos de leitura.
 */
import { readFileSync } from "node:fs";
import { CAMINHO_DO_CI, conferir, DISPENSADOS, DOCUMENTOS } from "./bateria.mjs";

const textos = new Map(
  DOCUMENTOS.map(({ arquivo }) => [arquivo, readFileSync(arquivo, "utf8")])
);

const { problemas, cobrados, listas } = conferir({
  yml: readFileSync(CAMINHO_DO_CI, "utf8"),
  textos,
});

if (problemas.length) {
  console.error("A bateria dos documentos não é a do CI:");
  for (const p of problemas) console.error(`  - ${p}`);
  console.error("");
  console.error(
    "Corrija a lista do documento, ou dispense o passo em scripts/bateria.mjs"
  );
  console.error("escrevendo por que ele não precisa de ser rodado antes do PR.");
  process.exit(1);
}

console.log(
  `Bateria em dia: ${cobrados.length} comandos do ci.yml estão nas listas de ` +
    `${[...listas.keys()].join(" e ")} (${DISPENSADOS.size} dispensados por escrito).`
);
