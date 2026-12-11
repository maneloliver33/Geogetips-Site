/**
 * O build de conferência: prova que a árvore compila, sem derrubar o servidor
 * de quem está trabalhando e sem acusar erro que não é do trabalho.
 *
 * ## Por que não é só `npm run build`
 *
 * O build normal escreve na `.next`, que é onde o `npm run dev` de quem está
 * trabalhando guarda o cache. Um build por cima dela derruba o servidor no
 * meio da sessão. Daí a pasta separada — a mesma razão de
 * `preparar-e2e.mjs`, que faz o mesmo para a suíte de tela.
 *
 * ## As três limpezas, e por que cada uma existe
 *
 * **Antes: os restos da árvore de rotas anterior.** Vem de
 * `tipos-da-arvore-anterior.mjs`, que é onde está o porquê: o acoplamento do
 * `include`, o erro que ele produz e por que apagar só aquela pasta é seguro.
 *
 * A explicação morava **aqui**, e a limpeza também — por isso o mesmo defeito
 * voltou na #306, no `preparar-e2e.mjs`, que buildava fora da `.next` sem
 * limpar. Dois scripts com o mesmo problema e um só com a cura.
 *
 * **Depois: os dois arquivos que o Next reescreve.** Ao mudar a pasta, o Next
 * reescreve `tsconfig.json` e `next-env.d.ts` para apontar para ela. Se isso
 * ficasse, o build normal passaria a procurar tipos numa pasta que só existe
 * durante a conferência.
 *
 * Eles voltam byte a byte, do conteúdo lido antes — **não** por
 * `git checkout --`, que é o que a prosa do `AGENTS.md` mandava fazer à mão. A
 * diferença importa: `git checkout` joga fora qualquer alteração que alguém
 * tenha em andamento nesses dois arquivos, e devolver o byte lido não. É a
 * escolha que `preparar-e2e.mjs` já tinha feito, pelo mesmo motivo.
 *
 * E voltam **mesmo que o build falhe**, que é o caso em que mais importa: build
 * vermelho com `tsconfig.json` reescrito deixa a árvore num estado que faz o
 * comando seguinte falhar por outro motivo.
 *
 * **Por fim: a pasta do build.** Ela não serve para mais nada depois da
 * conferência, e são centenas de megabytes. Quem precisar olhar dentro dela —
 * procurar uma string no pacote servido, conferir o que entrou em `static/` —
 * passa `--manter`.
 */
import { spawnSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { apagarTiposDaArvoreAnterior } from "./tipos-da-arvore-anterior.mjs";

const PASTA = ".next-verifica";
const REESCRITOS = ["tsconfig.json", "next-env.d.ts"];

const manter = process.argv.includes("--manter");

apagarTiposDaArvoreAnterior("build:verifica");

const antes = new Map(REESCRITOS.map((f) => [f, readFileSync(f)]));

const build = spawnSync("npx", ["next", "build"], {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, NEXT_DIST_DIR: PASTA },
});

for (const [arquivo, conteudo] of antes) {
  if (!readFileSync(arquivo).equals(conteudo)) {
    writeFileSync(arquivo, conteudo);
    console.log(`[build:verifica] ${arquivo} devolvido como estava`);
  }
}

if (manter) {
  console.log(`[build:verifica] ${PASTA} mantida, a pedido`);
} else {
  rmSync(PASTA, { recursive: true, force: true });
}

process.exit(build.status ?? 1);
