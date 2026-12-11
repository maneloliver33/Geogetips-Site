/**
 * Antes da primeira tela: a suíte está medindo o build deste diretório?
 *
 * ## Por que isto existe (#189)
 *
 * `playwright.config.mts` tem `reuseExistingServer: !CI`. Se alguma coisa
 * responder na porta, o Playwright **reaproveita e não chama o build** — o
 * `webServer.command` não roda, e a suíte passa a medir o que aquele servidor
 * tiver dentro. Com a porta derivada do diretório (#182), o servidor que está
 * na sua porta costuma ser seu; o que não quer dizer que seja desta edição.
 *
 * O processo prescrevia olhar a hora de `.next-e2e/BUILD_ID` à mão. Tinha dois
 * buracos, e cada guarda aqui fecha um:
 *
 * 1. **era lembrança.** Nada ficava vermelho quando alguém esquecia;
 * 2. **olhava o disco, e não o que o servidor serve.** Medido na #189: um
 *    servidor continuou respondendo depois de a pasta `.next-e2e` dele ser
 *    apagada — o Next carrega o build em memória ao subir. O disco dizia uma
 *    coisa e o servidor servia outra.
 *
 * ## Por que o carimbo pode ser perguntado ao servidor
 *
 * Medido antes de escrever uma linha: arquivo gravado em `.next-e2e/static/`
 * **antes** do `next start` sai em `/_next/static/`, com 200 e o conteúdo
 * intacto; gravado **depois** do boot, sai 404 — o Next monta a lista de
 * `static/` quando sobe.
 *
 * A linha do 404 é o que faz o carimbo valer: o que o servidor devolve é
 * sempre o do build com que ele subiu, e nada gravado depois forja. Servidor
 * órfão de outro diretório devolve o carimbo dele, ou erro, e nos dois casos a
 * rodada para.
 *
 * ## Por que roda aqui, e não num teste
 *
 * `globalSetup` roda **depois** de o `webServer` subir — medido no Playwright
 * 1.65.1, com um `fetch` que achou o servidor no ar. Então dá para perguntar
 * ao servidor, e o erro aqui aborta a rodada inteira antes do primeiro teste,
 * em vez de virar mais uma falha no meio de 183.
 *
 * ## O que ela não alcança
 *
 * Servidor órfão **do mesmo diretório**, de um build que ninguém refez: o
 * carimbo bate, porque disco e memória são o mesmo build velho. É a segunda
 * guarda que pega esse caso, comparando a hora do build com a da sua última
 * edição — e é por isso que são duas, e não uma.
 *
 * E variável de ambiente: `preparar-e2e.mjs` embute as `NEXT_PUBLIC_*` no
 * pacote em tempo de compilação, então um `.env.local` novo também envelhece o
 * build — e a varredura de fontes não o vê. Hoje só existe `.env.example`, que
 * ninguém lê; no dia em que houver `.env.local`, ele entra em
 * `configuracoesDaRaiz`.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const PASTA = ".next-e2e";

/** O nome do carimbo dentro de `static/`. `preparar-e2e.mjs` o grava. */
export const CARIMBO = "carimbo-do-build.txt";

/** Como é um identificador de build do Next: curto, sem espaço e sem marcação. */
const FORMA_DE_CARIMBO = /^[\w-]{1,64}$/;

/** Como é um arquivo de configuração que entra no pacote. */
const FORMA_DE_CONFIG = /\.config\.(ts|mjs|js)$|^package\.json$/;

/**
 * As configurações da raiz que mudam o pacote, varridas em vez de listadas.
 *
 * Era a #326. Aqui havia três nomes datilografados — `next.config.ts`, `.mjs`
 * e `.js` —, e **só um existe**. `tailwind.config.ts`, `postcss.config.mjs` e
 * `package.json` ficavam de fora, e o do Tailwind é o caro: a lista `content`
 * dele decide **quais classes são geradas**. Quem acrescentava um globo lá e
 * rodava a suíte com servidor reaproveitado media o CSS de **antes** da própria
 * edição, e via verde — que é exatamente o buraco que este arquivo existe para
 * fechar, aberto na porta ao lado.
 *
 * ## O que fica fora, e por quê
 *
 * - **`.mts`** (`playwright.config.mts`, `vitest.config.mts`): não entram no
 *   pacote. Acusar build velho porque alguém mexeu na suíte é alarme falso — o
 *   mesmo argumento que já exclui `*.test.ts` logo abaixo.
 * - **`tsconfig.json` e `next-env.d.ts`**, e este é o motivo forte:
 *   `preparar-e2e.mjs` os devolve **depois** do build, então são sempre mais
 *   novos que o `BUILD_ID` e a guarda 2 acusaria build velho em toda rodada.
 * - **`public/**`**: `next start` serve do disco, sem build.
 *
 * O `if` que lança é o controle positivo, e é a parte que não pode sair: se o
 * padrão parar de casar — Tailwind 4 sem arquivo de config, por exemplo — a
 * varredura devolveria lista vazia e a guarda 2 passaria **sempre**, calada.
 * Hoje casa quatro.
 */
export function configuracoesDaRaiz() {
  const achadas = readdirSync(".").filter((nome) => FORMA_DE_CONFIG.test(nome));
  if (achadas.length < 3) {
    throw new Error(
      `[carimbo] a varredura da raiz achou ${achadas.length} arquivo(s) de ` +
        "configuração, e esperava ao menos três. O padrão parou de casar, e sem " +
        "ele a guarda do build velho passaria sempre."
    );
  }
  return achadas;
}

/**
 * Arquivos cuja edição exige build novo.
 *
 * `*.test.ts` fica de fora de propósito: teste de unidade não entra no pacote,
 * e acusar build velho porque alguém mexeu num deles seria alarme falso — que
 * é o que treina gente a ignorar alarme.
 */
function fontesDoPacote() {
  const caminhos = [];
  for (const nome of readdirSync("src", { recursive: true, encoding: "utf8" })) {
    if (!/\.(ts|tsx|css)$/.test(nome)) continue;
    if (/\.test\.tsx?$/.test(nome)) continue;
    caminhos.push(join("src", nome));
  }
  caminhos.push(...configuracoesDaRaiz());
  return caminhos;
}

/** O arquivo de `src/` editado mais recentemente, com a hora dele. */
function ultimaEdicao() {
  let maior = { caminho: "", hora: 0 };
  for (const caminho of fontesDoPacote()) {
    const hora = statSync(caminho).mtimeMs;
    if (hora > maior.hora) maior = { caminho, hora };
  }
  return maior;
}

function quando(ms) {
  return new Date(ms).toTimeString().slice(0, 8);
}

export default async function conferirBuildDaSuite(config) {
  const base = config.webServer?.url;
  if (!base) throw new Error("[carimbo] a configuração não declara `webServer.url`.");

  const doDisco = readFileSync(join(PASTA, "BUILD_ID"), "utf8").trim();
  const horaDoBuild = statSync(join(PASTA, "BUILD_ID")).mtimeMs;

  // Guarda 1: o que o servidor serve é o que está no disco?
  const endereco = `${base}/_next/static/${CARIMBO}`;
  let resposta;
  try {
    resposta = await fetch(endereco, { signal: AbortSignal.timeout(10_000) });
  } catch (erro) {
    throw new Error(
      `[carimbo] não consegui perguntar ao servidor em ${base}: ${erro.message}`
    );
  }

  // Carimbo que não existe não sai sempre em 404: medido, este servidor
  // devolveu **400** com uma página de erro inteira. Sem esta peneira, aquele
  // HTML entrava na mensagem como se fosse identificador de build — e mensagem
  // de guarda que ninguém consegue ler não serve de guarda.
  const corpo = (await resposta.text()).trim();
  if (!resposta.ok || !FORMA_DE_CARIMBO.test(corpo)) {
    throw new Error(
      [
        `[carimbo] o servidor em ${base} não serve carimbo nenhum.`,
        "",
        `  HTTP ${resposta.status}, e o corpo não é identificador de build:`,
        `  ${JSON.stringify(corpo.slice(0, 60))}${corpo.length > 60 ? " …" : ""}`,
        "",
        "Ele subiu de um build anterior a esta conferência, ou de outro",
        "diretório. O Playwright o reaproveitou e não refez o build, então o",
        "que a suíte mediria não é o código daqui.",
        "",
        "Mate o processo que está nessa porta e rode de novo.",
      ].join("\n")
    );
  }

  if (corpo !== doDisco) {
    throw new Error(
      [
        `[carimbo] o servidor em ${base} está servindo outro build.`,
        "",
        `  servidor: ${corpo}`,
        `  disco:    ${doDisco}`,
        "",
        "O Playwright reaproveitou um servidor que já estava na porta e pulou",
        "o build. Mate o processo que está nessa porta e rode de novo.",
      ].join("\n")
    );
  }

  // Guarda 2: o build é posterior à última edição?
  const edicao = ultimaEdicao();
  if (edicao.hora > horaDoBuild) {
    throw new Error(
      [
        "[carimbo] o build é mais velho que a sua última edição.",
        "",
        `  build:   ${quando(horaDoBuild)}  (${PASTA}/BUILD_ID)`,
        `  edição:  ${quando(edicao.hora)}  ${edicao.caminho}`,
        "",
        "O servidor na porta foi reaproveitado e o build não rodou, então a",
        "suíte mediria o código de antes da sua edição. Mate o processo que",
        "está nessa porta e rode de novo.",
      ].join("\n")
    );
  }
}
