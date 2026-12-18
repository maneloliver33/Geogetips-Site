import { defineConfig, devices } from "@playwright/test";

/**
 * Testes de tela.
 *
 * **Roda contra o build de produção, não contra o `next dev`.** Os três últimos
 * defeitos de tela do site dependiam disso: o Suspense se comporta diferente
 * entre os dois, os pedaços de JavaScript são divididos de outro jeito, e o
 * Fast Refresh deixa elementos do framer parados no estado inicial no meio de
 * uma verificação. Testar em desenvolvimento daria resposta que não vale para
 * quem visita o site.
 *
 * Porta na faixa dos 3100 e pasta de build separada de propósito: a 3000
 * costuma estar ocupada pelo `npm run dev`, e um build na `.next` derrubaria
 * esse servidor.
 */

/**
 * A porta sai do diretório, e não de uma constante (#182).
 *
 * ## O que a constante causava
 *
 * Com a porta fixa, duas cópias do repositório disputam a mesma — e
 * `.claude/worktrees/` cria cópias. O Playwright tem `reuseExistingServer`,
 * então a segunda **reaproveita o servidor da primeira e pula o build**: a
 * suíte roda contra código que não é o deste diretório, e passa ou falha sem
 * dizer por quê.
 *
 * Não é hipótese. Um `next start` de uma worktree **já removida** continuava na
 * 3100 e serviu quatro rodadas minhas; o Next carrega tudo em memória ao subir,
 * então ele seguia respondendo com um build cujos arquivos não existiam mais em
 * disco. A conferência que o `AGENTS.md` prescreve — olhar a hora do
 * `.next-e2e/BUILD_ID` — não alcança esse caso, porque o build servido nunca
 * foi deste diretório.
 *
 * ## Por que determinística, e não livre
 *
 * O mesmo diretório recebe sempre a mesma porta. É o que faz
 * `reuseExistingServer` continuar valendo a pena: o servidor que se reaproveita
 * é sempre o seu, de uma rodada sua anterior.
 *
 * Duas cópias ainda podem cair na mesma porta, porque a faixa tem cem posições
 * e a conta é um resumo. O que mudou é a ordem de grandeza: de "sempre colidem"
 * para "colidem se o resumo coincidir".
 */
function portaDoDiretorio(): number {
  // FNV-1a, 32 bits: curta, determinística e sem dependência.
  let h = 2166136261;
  for (const letra of process.cwd().replace(/\\/g, "/")) {
    h ^= letra.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return 3100 + (Math.abs(h) % 100);
}

const PORTA = portaDoDiretorio();
const BASE = `http://localhost:${PORTA}`;

// Sem esta linha a porta deixa de ser um número conhecido: quem lê o log, ou
// quer abrir o servidor no navegador, não tem como adivinhá-la.
//
// Só quando é o Playwright que carrega, e não é preciosismo: o `npm run morto`
// **importa este arquivo** para analisá-lo, e sem a guarda a linha saía no meio
// da saída do Knip. Efeito colateral em escopo de módulo atinge toda ferramenta
// que leia a configuração, não só quem roda a suíte.
/**
 * Quantos testes em paralelo, e por que o padrão é **um** (#213).
 *
 * O padrão do Playwright é metade dos núcleos — dez nesta máquina — e com dez
 * a suíte satura: medido no mesmo dia, na mesma árvore e com minutos de
 * diferença, quatro workers deram **95 de 156 em 16,6 min** e um worker deu
 * **156 de 156 em 4,2 min**.
 *
 * Mais concorrência saiu **mais lenta**, não só mais frágil. E as 61 falhas da
 * rodada ruim eram todas timeout de navegação, em specs sem relação com a
 * mudança em teste — ou seja, o resultado parece defeito, e já fez mais de uma
 * sessão caçar bug que não existia.
 *
 * Quatro workers chegaram a ser mais rápidos com a máquina ociosa (1,9 min),
 * mas a conta não fecha a favor deles: dois minutos de economia no melhor caso
 * contra quinze perdidos mais a caçada no pior. Quem sabe que a máquina está
 * livre põe `E2E_WORKERS`.
 *
 * Valor inválido cai no padrão em vez de virar `NaN`, que o Playwright
 * aceitaria calado.
 */
function workersDaRodada(): number {
  const pedido = Number(process.env.E2E_WORKERS);
  return Number.isInteger(pedido) && pedido > 0 ? pedido : 1;
}

const WORKERS = workersDaRodada();

if (process.argv.some((a) => a.includes("playwright"))) {
  console.log(
    `[e2e] ${BASE} — porta derivada de ${process.cwd()} · ${WORKERS} worker${WORKERS > 1 ? "s" : ""}`
  );
}

export default defineConfig({
  // Antes da primeira tela: a suíte está medindo o build deste diretório, e
  // desta edição? Roda depois de o `webServer` subir — medido no 1.65.1 —, e
  // é por isso que ela pode perguntar ao servidor em vez de ao disco (#189).
  // Dois, e **nesta ordem**: conferir que o servidor serve o build de agora
  // vem antes de aquecer, porque aquecer um servidor errado é só perder tempo
  // com mais convicção (#133).
  globalSetup: ["./scripts/conferir-build-da-suite.mjs", "./e2e/aquecimento.ts"],
  testDir: "./e2e",
  // Um navegador só. O site não usa nada que o Chromium renderize diferente do
  // resto, e três navegadores triplicariam o tempo do CI sem achar mais nada.
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],

  // Falha de tela raramente é intermitente; quando é, é sinal de corrida de
  // verdade e merece investigação em vez de repetição. Uma tentativa a mais no
  // CI absorve lentidão de máquina compartilhada, e só.
  retries: process.env.CI ? 1 : 0,
  forbidOnly: !!process.env.CI,
  // Um por padrão, aqui e no CI. Ver `workersDaRodada`, acima.
  workers: WORKERS,
  // O relator de gritos entra nos dois ambientes de propósito: o defeito que ele
  // pega — servidor gritando com a suíte verde — não é mais visível no CI que
  // aqui, e deixar de fora o ambiente de quem desenvolve faria a falha chegar
  // como surpresa no pull request (#346).
  reporter: process.env.CI
    ? [
        ["github"],
        ["list"],
        ["./scripts/relator-de-gritos.mjs"],
        ["./scripts/relator-de-saltos.mjs"],
      ]
    : [
        ["list"],
        ["./scripts/relator-de-gritos.mjs"],
        ["./scripts/relator-de-saltos.mjs"],
      ],

  use: {
    baseURL: BASE,
    trace: "on-first-retry",
    screenshot: "only-on-failure",

    // Fuso e idioma do navegador declarados, e o fuso **não** é o de São Paulo
    // de propósito (#124). O site tem de decidir o que já aconteceu pelo dia do
    // grupo; se alguém voltar a decidir isso pelo relógio de quem lê, com o
    // navegador aqui em Tóquio os números mudam e a suíte fica vermelha. Pinar
    // em São Paulo deixaria essa regressão passar.
    timezoneId: "Asia/Tokyo",
    // Desde a #218 o site serve inglês, e o navegador da suíte declara o
    // mesmo. É declaração, não comportamento: o site não lê `Accept-Language`
    // nem `navigator.language` — desde a #468 o formato de número sai do idioma
    // da ROTA, e ler o cabeçalho num layout de raiz tornaria todas as páginas
    // dinâmicas. Está aqui para o navegador não dizer uma coisa
    // enquanto a página diz outra.
    locale: "en-US",
  },

  webServer: {
    // O build vai por `scripts/preparar-e2e.mjs`, que o manda para uma pasta
    // separada e devolve tsconfig.json e next-env.d.ts ao estado anterior — o
    // Next reescreve os dois ao mudar a pasta de saída. O porquê está lá.
    // O `next start` vai por script (#346): ele repassa o `stderr` do servidor
    // para o terminal, como antes, **e** para um arquivo que o relator de
    // gritos lê no fim. Sem isso o grito aparecia na tela e nada reprovava.
    command: `node scripts/preparar-e2e.mjs && node scripts/servidor-da-suite.mjs ${PORTA}`,
    url: BASE,
    // O link da lista de espera do Sigma (#72) é de exemplo: com ele, o
    // botão aparece e os testes conferem o destino e o contraste dele.
    env: {
      NEXT_DIST_DIR: ".next-e2e",
      NEXT_PUBLIC_USE_MOCK: "1",
      NEXT_PUBLIC_SIGMA_URL: "https://prop.ag/exemplo-sigma",
      // O servidor também num fuso que não é o do grupo, pelo mesmo motivo: as
      // datas de demonstração saem de `inicioDeHoje`, e com o relógio do
      // processo as duas apostas que o atraso do Sigma precisa esconder cairiam
      // do outro lado da fronteira do dia.
      TZ: "Asia/Tokyo",
    },
    reuseExistingServer: !process.env.CI,
    // O teto cobre **build mais subida**, e não só a subida: o `command` acima
    // começa por `preparar-e2e.mjs`, que roda um `next build` do zero a cada
    // rodada. Dizer isto não é preciosismo — com cinco minutos escritos aqui sem
    // explicação, o número parecia generoso para subir um servidor, e era
    // apertado para compilar o site.
    //
    // Medido em 17/12/2026, nesta árvore, com a máquina carregada: o build levou
    // **6m45s** e a subida **8s**. Com o teto em cinco minutos, `npm run e2e`
    // morria em `Timed out waiting 300000ms` **antes do primeiro teste** — duas
    // vezes seguidas, e não por culpa de teste nenhum.
    //
    // Quinze dá pouco mais do dobro da pior medida. Não esconde lentidão de
    // navegação, que é o que a #133 proíbe esconder: aqui o teto não mede tela,
    // mede compilação, e compilação leva minutos por natureza (#536).
    timeout: 15 * 60 * 1000,
    // As duas são o **padrão** do Playwright, e estão escritas de propósito.
    //
    // A #346 nasceu da leitura de que `stderr: "pipe"` era um cano que ninguém
    // lê. Não é: `"pipe"` despeja o stderr do comando no stderr do processo, ou
    // seja, o grito do servidor aparece no terminal de quem roda e no log do
    // CI. Medido com um servidor de mentira que escreve uma linha conhecida, em
    // três configs idênticos menos nesta opção: com `"pipe"` a linha aparece,
    // com `"ignore"` não, e **sem a linha** aparece — que é a prova de que
    // `"pipe"` é o padrão.
    //
    // Ficam ditas porque o silêncio aqui é ambíguo nos dois sentidos: sem elas,
    // o próximo leitor não sabe se a saída do servidor é engolida ou mostrada,
    // e foi exatamente essa dúvida que gerou a issue.
    //
    // O que faltava — nada **reprovar** por causa do grito — foi fechado na #346,
    // e não nestas duas linhas: quem captura é `scripts/servidor-da-suite.mjs`,
    // no comando acima, e quem reprova é `scripts/relator-de-gritos.mjs`. Estas
    // duas seguem sendo só o que sempre foram: o padrão, dito em voz alta.
    stdout: "ignore",
    stderr: "pipe",
  },
});
