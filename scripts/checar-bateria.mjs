/**
 * Garante que a bateria que os documentos mandam rodar é a que o CI roda.
 *
 * O defeito que ela existe para apanhar não é hipótese: o `checar:conformidade`
 * entrou no `ci.yml` em 06/12/2026 (#264) e o `checar:contraste` na manhã de
 * 22/12 (#571), e nenhum dos dois chegou ao AGENTS.md nem ao README. Quem seguia a
 * bateria do passo 4 rodava sete comandos, empurrava, e levava vermelho de um
 * oitavo que nenhum documento lhe tinha dito — o mesmo defeito que a #573
 * desfez no passo 6, onde o documento prometia dois checks e o PR tinha quatro
 * (#576).
 *
 * ## Por que o CI é o lado que manda
 *
 * A direção da comparação é de propósito: o `ci.yml` é quem reprova um pull
 * request, então é ele a fonte da verdade, e os documentos é que seguem. Por
 * isso a lista do CI é LIDA, e não repetida aqui: repetida, acrescentar um
 * passo ao CI sem o declarar aqui encolheria a comparação em silêncio, que é o
 * mesmo buraco que o `checar-cores.mjs` descreve ao explicar por que a lista
 * de tokens dele mora no script.
 *
 * O contrário — comando documentado que o CI não roda — não é erro e não
 * reprova. `npm run build:verifica`, `npm run lint:corrigir` e
 * `npm run teste:ver` são ferramentas de quem está a trabalhar, e mandar o CI
 * rodá-las não faria sentido.
 *
 * ## O que esta trava NÃO sabe fazer
 *
 * Ela compara nomes de script, não comportamento. Um passo do CI que troque de
 * `--flag` continua a casar com a linha do documento, e um comentário de
 * documento que descreva mal o que o comando faz passa daqui sem queixa. É
 * deliberado: medir a prosa já foi tentado neste repositório cinco vezes e deu
 * cinco contagens diferentes. O que se mede aqui é a única parte que tem forma
 * — a lista de comandos dentro da cerca — e o resto fica para quem lê.
 *
 * E ela grita quando não sabe ler, em vez de passar. Cerca que desapareça,
 * nome de job que mude, lista que fique vazia: tudo isso é erro em voz alta.
 * Um portão que não distingue "está tudo igual" de "não consegui olhar" dá a
 * senha.
 */
import { readFileSync } from "node:fs";

/**
 * Passos do CI que de propósito não entram na bateria dos documentos.
 *
 * Cada um diz por quê, aqui, que é onde quem mexer na lista vai ler. Passo
 * novo no `ci.yml` **não** se despacha acrescentando-o aqui: a pergunta é se
 * quem vai abrir um PR precisa de o rodar antes, e a resposta quase sempre é
 * sim.
 */
const DISPENSADOS = new Map([
  [
    "npm ci",
    "instala dependências; na máquina de quem trabalha isso é o `npm install` do README",
  ],
  [
    "npm run teste:cobertura",
    "é o `npm run teste` com o medidor de cobertura por cima, e a bateria já manda rodar o teste",
  ],
  [
    "npm run build",
    "escreve na mesma `.next` do `npm run dev` e derrubaria o servidor; a bateria manda `build:verifica`, que é o mesmo build noutra pasta",
  ],
  [
    "npm run e2e:navegador",
    "instala o Chromium do Playwright; quem roda o e2e na própria máquina instala uma vez e não a cada PR",
  ],
]);

/** Onde cada documento guarda a sua lista, e como se chama no erro. */
const DOCUMENTOS = [
  { arquivo: "AGENTS.md", titulo: "### 4. Antes de abrir o pull request" },
  { arquivo: "README.md", titulo: "### Verificações" },
];

const problemas = [];

/**
 * Os comandos que o CI roda, lidos do `ci.yml`.
 *
 * Sem parser de YAML de propósito: a dependência não existe no projeto e o que
 * se procura tem forma fixa — `run: <comando>` numa linha. O que protege de
 * essa simplicidade mentir é a conta no fim: se esta função devolver pouco, a
 * comparação reprova por não ter lido nada em vez de passar.
 */
function comandosDoCi() {
  const yml = readFileSync(".github/workflows/ci.yml", "utf8");
  const achados = [];
  for (const linha of yml.split("\n")) {
    const m = linha.match(/^\s+run:\s+(.+?)\s*$/);
    if (!m) continue;
    const comando = m[1];
    // `run: |` abre bloco de várias linhas, e esta leitura não o sabe ler.
    if (comando === "|" || comando === ">") {
      problemas.push(
        `o ci.yml tem um \`run:\` de várias linhas, e esta trava só sabe ler \`run: <comando>\` numa linha`
      );
      continue;
    }
    achados.push(comando);
  }
  // Sem repetidos: o `npm ci` corre nos dois jobs, e sem isto cada comando que
  // aparecesse duas vezes reclamaria duas vezes e inflaria a conta do fim.
  return [...new Set(achados)];
}

/**
 * A lista de comandos de uma secção do documento: as linhas `npm …` / `npx …`
 * dentro da primeira cerca de código depois do título.
 */
function comandosDoDocumento({ arquivo, titulo }) {
  const texto = readFileSync(arquivo, "utf8");
  const inicioTitulo = texto.indexOf(titulo);
  if (inicioTitulo === -1) {
    problemas.push(`${arquivo} não tem a secção "${titulo}" — ela mudou de nome ou saiu`);
    return null;
  }
  const abre = texto.indexOf("```bash", inicioTitulo);
  if (abre === -1) {
    problemas.push(`${arquivo}: não achei cerca de código depois de "${titulo}"`);
    return null;
  }
  const fecha = texto.indexOf("```", abre + 7);
  if (fecha === -1) {
    problemas.push(`${arquivo}: a cerca depois de "${titulo}" não fecha`);
    return null;
  }
  const dentro = texto.slice(abre + 7, fecha);
  const comandos = dentro
    .split("\n")
    .map((l) => l.replace(/#.*$/, "").trim())
    .filter((l) => l.startsWith("npm ") || l.startsWith("npx "));
  if (comandos.length === 0) {
    problemas.push(`${arquivo}: a cerca depois de "${titulo}" não tem comando nenhum`);
    return null;
  }
  return comandos;
}

const doCi = comandosDoCi();
// Rede por baixo da leitura do YAML: o CI de hoje tem dez passos com comando.
// Se um dia a leitura passar a devolver um punhado, é ela que está partida, e
// não o repositório que ficou sem CI.
if (doCi.length < 5) {
  problemas.push(
    `li só ${doCi.length} comando(s) no ci.yml, e isso é pouco de mais para ser verdade — a leitura partiu`
  );
}

const cobrados = doCi.filter((c) => !DISPENSADOS.has(c));
const listas = new Map();
for (const doc of DOCUMENTOS) {
  const lista = comandosDoDocumento(doc);
  if (lista) listas.set(doc.arquivo, lista);
}

let conferidos = 0;
for (const comando of cobrados) {
  for (const [arquivo, lista] of listas) {
    if (lista.includes(comando)) {
      conferidos += 1;
    } else {
      problemas.push(`${arquivo} não manda rodar \`${comando}\`, e o CI roda`);
    }
  }
}

// Dispensa que deixou de existir é lixo que esconde a próxima: se o passo saiu
// do CI, a linha aqui perde o sentido e precisa de sair também.
for (const [comando] of DISPENSADOS) {
  if (!doCi.includes(comando)) {
    problemas.push(
      `\`${comando}\` está dispensado neste script e o ci.yml já não o roda — tire a dispensa`
    );
  }
}

const esperados = cobrados.length * listas.size;
if (conferidos !== esperados && problemas.length === 0) {
  problemas.push(`conferi ${conferidos} de ${esperados} pares sem dizer o que faltou`);
}

if (problemas.length) {
  console.error("A bateria dos documentos não é a do CI:");
  for (const p of problemas) console.error(`  - ${p}`);
  console.error("");
  console.error(
    "Corrija a lista do documento, ou dispense o passo em scripts/checar-bateria.mjs"
  );
  console.error("escrevendo por que ele não precisa de ser rodado antes do PR.");
  process.exit(1);
}

console.log(
  `Bateria em dia: ${cobrados.length} comandos do ci.yml estão nas listas de ` +
    `${[...listas.keys()].join(" e ")} (${DISPENSADOS.size} dispensados por escrito).`
);
