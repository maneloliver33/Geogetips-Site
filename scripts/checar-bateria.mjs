/**
 * Reprova quando a bateria que os documentos mandam rodar não é a do CI.
 *
 * Este ficheiro é só a borda: lê o `ci.yml` e os documentos do disco, entrega
 * o texto à conferência e decide a saída do processo. A lógica, e o porquê de
 * cada escolha dela, estão em `scripts/bateria.mjs` — que tem teste, o que
 * esta trava não tinha quando a #580 lhe achou dois buracos de leitura.
 */
import { readFileSync } from "node:fs";
import {
  CAMINHO_DO_CI,
  conferir,
  DISPENSADOS,
  DOCUMENTOS,
  SEM_LISTA,
} from "./bateria.mjs";

// A união dos dois papéis: um ficheiro pode ser dono de uma lista, não ser dono
// de nenhuma, ou as duas coisas em secções diferentes — como o AGENTS.md.
const precisos = new Set([
  ...DOCUMENTOS.map(({ arquivo }) => arquivo),
  ...SEM_LISTA.map(({ arquivo }) => arquivo),
]);

const textos = new Map(
  [...precisos].map((arquivo) => [arquivo, readFileSync(arquivo, "utf8")])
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
    "Passo do CI que falta no documento: acrescente-o à lista, ou dispense-o em"
  );
  console.error(
    "scripts/bateria.mjs, escrevendo por que não precisa de ser rodado antes do PR."
  );
  console.error(
    "Secção que nomeia comando sem ser a dona da lista: tire o comando e remeta"
  );
  console.error("para a lista que vale — duas listas é o defeito que esta trava apanha.");
  process.exit(1);
}

console.log(
  `Bateria em dia: ${cobrados.length} comandos do ci.yml estão nas listas de ` +
    `${[...listas.keys()].join(" e ")} (${DISPENSADOS.size} dispensados por escrito).`
);
