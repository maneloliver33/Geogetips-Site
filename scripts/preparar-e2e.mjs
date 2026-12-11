/**
 * Build de produção para os testes de tela, numa pasta separada.
 *
 * Por que não usar a pasta padrão: o `npm run dev` de quem está trabalhando
 * escreve na `.next`, e um build por cima dela derruba o servidor no meio da
 * sessão. A pasta separada deixa as duas coisas conviverem.
 *
 * Por que este script existe em vez de uma variável de ambiente solta: ao
 * mudar a pasta, o Next **reescreve `tsconfig.json` e `next-env.d.ts`** para
 * apontar para ela. Se essas mudanças ficassem, o build normal passaria a
 * procurar tipos numa pasta que só existe durante o teste. Aqui os dois
 * arquivos são lidos antes e devolvidos depois, byte a byte — sem depender do
 * git, para não atropelar alteração que alguém tenha em andamento neles.
 *
 * E por que a limpeza de `.next/types` vem antes: a pasta separada muda onde o
 * build **escreve**, e não tira do `include` do `tsconfig.json` a `.next/types`
 * da sessão de desenvolvimento. Sem apagar, um resto de árvore de rotas
 * anterior reprova este build com erro sobre arquivo que nem está no
 * `git status` (#306). O porquê inteiro está em
 * `tipos-da-arvore-anterior.mjs`, que é de onde a limpeza vem — ela morava
 * dentro de `build-verifica.mjs`, e foi por morar lá que o mesmo defeito
 * voltou aqui.
 */
import { spawnSync } from "node:child_process";
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CARIMBO } from "./conferir-build-da-suite.mjs";
import { apagarTiposDaArvoreAnterior } from "./tipos-da-arvore-anterior.mjs";

const PASTA = ".next-e2e";
const REESCRITOS = ["tsconfig.json", "next-env.d.ts"];

apagarTiposDaArvoreAnterior("e2e");

const antes = new Map(REESCRITOS.map((f) => [f, readFileSync(f)]));

const build = spawnSync("npx", ["next", "build"], {
  stdio: "inherit",
  shell: true,
  env: {
    ...process.env,
    NEXT_DIST_DIR: PASTA,
    // Dado de demonstração: o teste de tela não pode depender do Google estar
    // no ar. Precisa entrar já no build, porque `NEXT_PUBLIC_*` é embutido no
    // pacote do cliente em tempo de compilação.
    NEXT_PUBLIC_USE_MOCK: "1",
  },
});

for (const [arquivo, conteudo] of antes) {
  if (!readFileSync(arquivo).equals(conteudo)) writeFileSync(arquivo, conteudo);
}

// O carimbo do build, para que a suíte possa perguntar ao **servidor** qual
// build ela está medindo, em vez de perguntar ao disco (#189). Tem de ser
// gravado aqui, antes do `next start` que vem a seguir na linha de comando do
// `webServer`: medido, arquivo que entra em `static/` depois do boot sai 404,
// porque o Next monta a lista de `static/` ao subir. O porquê disso ser a
// propriedade desejada, e não limitação, está em `conferir-build-da-suite.mjs`.
if ((build.status ?? 1) === 0) {
  copyFileSync(join(PASTA, "BUILD_ID"), join(PASTA, "static", CARIMBO));
}

process.exit(build.status ?? 1);
