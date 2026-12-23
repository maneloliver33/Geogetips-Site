/**
 * A comparação entre a bateria que os documentos mandam rodar e a que o CI roda.
 *
 * Quem a corre é o `checar-bateria.mjs`, que lê os ficheiros e decide a saída.
 * Aqui mora a lógica, que recebe texto e devolve queixas — e é por isso que ela
 * tem teste: a versão anterior não tinha nenhum, e foi assim que o buraco da
 * #580 passou despercebido por um dia inteiro de CI verde.
 *
 * O defeito que esta trava existe para apanhar não é hipótese: o
 * `checar:conformidade` entrou no `ci.yml` em 06/12/2026 (#264) e o
 * `checar:contraste` na manhã de 22/12 (#571), e nenhum dos dois chegou ao
 * AGENTS.md nem ao README. Quem seguia a bateria do passo 4 rodava sete
 * comandos, empurrava, e levava vermelho de um oitavo que nenhum documento lhe
 * tinha dito — o mesmo defeito que a #573 desfez no passo 6, onde o documento
 * prometia dois checks e o PR tinha quatro (#576).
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
 * ## Por que com parser, e não a olhar para as linhas
 *
 * A primeira versão lia o `ci.yml` com uma expressão regular sobre
 * `run: <comando>`, dizendo que a dependência não existia no projeto. As duas
 * metades estavam erradas.
 *
 * A dependência existe: o `yaml` já vinha içado na raiz pelo knip, pelo
 * Tailwind e pelo vitest, e declará-lo não acrescenta um byte de download. E a
 * forma não era fixa — `- run: <comando>` sem `name:`, e `run:` com o comando
 * na linha seguinte, são YAML válido que o GitHub roda e que aquela expressão
 * não via. O passo sumia da lista, o par nunca era comparado, e a trava
 * imprimia "Bateria em dia" e saía 0 (#580).
 *
 * Tapar as duas formas conhecidas deixaria de pé a classe toda: a forma
 * seguinte que ninguém imaginou some do mesmo jeito. Ler o documento como
 * documento acaba com a classe.
 *
 * ## As duas réguas
 *
 * O parser manda, mas não anda sozinho. Depois dele, uma varredura grosseira
 * do texto procura `run:` linha a linha; tudo o que ela achar e o parser não
 * tiver devolvido é erro em voz alta. Não é redundância: a varredura não sabe
 * ler YAML, mas sabe dizer que havia ali um `run:` que o passeio pelos jobs não
 * trouxe — que é exatamente o modo de falhar de um passeio incompleto, como
 * seria o de ignorar um job novo ou um `run` aninhado onde não se espera.
 *
 * Nenhuma das duas réguas tem número escrito à mão. A versão anterior tinha —
 * uma cerca em cinco, justificada por um comentário que dizia que o CI tinha
 * "dez passos com comando" quando tinha treze, e nunca tivera dez. Número em
 * prosa apodrece calado, e a cerca que ele justificava deixava sumir oito dos
 * nove comandos cobrados sem um pio.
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
 * ## Uma lista, e nenhuma segunda
 *
 * A lista do CI mora num sítio por documento: a cerca que o `DOCUMENTOS`
 * aponta. Segunda lista no mesmo ficheiro é a doença outra vez, e já houve uma:
 * até 23/12/2026 o AGENTS.md tinha, em "O que o CI verifica", uma enumeração
 * em prosa corrida que contava sete dos onze passos do job `verificar` — e
 * entre os quatro que faltavam estava o `checar:bateria`, acrescentado ao CI
 * pelo mesmo commit que criou esta trava (#581).
 *
 * Por isso o `SEM_LISTA` existe: as secções declaradas lá não podem nomear
 * comando nenhum, e têm de remeter para a lista que vale. Isto apanha comando
 * escrito como comando — `npm ci`, `npm run x`, `npx y`. Uma secção que
 * descreva os passos por palavras, sem nomear nenhum, passa daqui: é prosa, e
 * prosa não se mede (ver acima). Mas também já não é uma lista que possa
 * contradizer o `ci.yml` nome a nome, que era o defeito.
 *
 * E ela grita quando não sabe ler, em vez de passar. YAML que não analisa,
 * ficheiro sem `jobs`, job sem passo nenhum com comando, `run:` que a varredura
 * vê e o parser não, passo de várias linhas, cerca que desapareça, lista que
 * fique vazia: tudo isso é erro em voz alta. Um portão que não distingue "está
 * tudo igual" de "não consegui olhar" dá a senha.
 */
import { parse } from "yaml";

/**
 * Passos do CI que de propósito não entram na bateria dos documentos.
 *
 * Cada um diz por quê, aqui, que é onde quem mexer na lista vai ler. Passo
 * novo no `ci.yml` **não** se despacha acrescentando-o aqui: a pergunta é se
 * quem vai abrir um PR precisa de o rodar antes, e a resposta quase sempre é
 * sim.
 */
export const DISPENSADOS = new Map([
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
export const DOCUMENTOS = [
  { arquivo: "AGENTS.md", titulo: "### 4. Antes de abrir o pull request" },
  { arquivo: "README.md", titulo: "### Verificações" },
];

/**
 * Secções que, de propósito, **não** listam comandos — e remetem para quem os
 * lista.
 *
 * Ver "Uma lista, e nenhuma segunda", no topo. Entrada nova aqui é para quando
 * aparecer outra secção que descreva o CI sem ser a dona da lista; o `excepto`
 * é para a própria trava poder ser nomeada, que é como o texto diz ao leitor
 * onde reclamar.
 */
export const SEM_LISTA = [
  {
    arquivo: "AGENTS.md",
    titulo: "## O que o CI verifica",
    remeteA: "4. Antes de abrir o pull request",
    excepto: ["npm run checar:bateria"],
  },
];

/** O caminho do workflow, aqui para o CLI e o teste não o escreverem cada um. */
export const CAMINHO_DO_CI = ".github/workflows/ci.yml";

/**
 * Indicadores de bloco do YAML. Depois deles o comando vem nas linhas de baixo,
 * e quem o monta é o parser — a varredura de texto tem de os deixar passar, ou
 * acusaria o parser de esconder um comando chamado "|".
 */
const INDICADORES_DE_BLOCO = new Set(["|", ">", "|-", ">-", "|+", ">+"]);

/** Tira aspas de um escalar citado, que o parser devolve já sem elas. */
function semAspas(valor) {
  const primeiro = valor[0];
  if ((primeiro === '"' || primeiro === "'") && valor.at(-1) === primeiro) {
    return valor.slice(1, -1);
  }
  return valor;
}

/**
 * A varredura grosseira: todo `run:` que o texto mostra, na forma longa ou na
 * curta (`- run:`), com o comando na mesma linha.
 *
 * Ela não substitui o parser e não tenta: o que ela devolve é um piso. Se o
 * parser devolver menos do que isto, é o passeio pelos jobs que está partido.
 */
function runsNoTexto(yml) {
  const achados = [];
  for (const linha of yml.split("\n")) {
    const m = linha.match(/^\s*-?\s*run:\s*(\S.*?)\s*$/);
    if (!m) continue;
    const valor = semAspas(m[1]);
    if (INDICADORES_DE_BLOCO.has(valor)) continue;
    achados.push(valor);
  }
  return achados;
}

/**
 * Os comandos que o CI roda, lidos do `ci.yml` como YAML.
 *
 * Devolve `{ comandos, problemas }`. Sem repetidos: o `npm ci` corre nos dois
 * jobs, e sem isto cada comando repetido reclamaria duas vezes.
 */
export function comandosDoCi(yml) {
  const problemas = [];

  let doc;
  try {
    doc = parse(yml);
  } catch (erro) {
    problemas.push(`não consegui ler o ${CAMINHO_DO_CI} como YAML: ${erro.message}`);
    return { comandos: [], problemas };
  }

  const jobs = doc?.jobs;
  if (!jobs || typeof jobs !== "object" || Object.keys(jobs).length === 0) {
    problemas.push(
      `o ${CAMINHO_DO_CI} não declara \`jobs\`, ou não declara nenhum — isto não é o workflow que eu sei ler`
    );
    return { comandos: [], problemas };
  }

  const achados = [];
  for (const [nome, job] of Object.entries(jobs)) {
    const passos = Array.isArray(job?.steps) ? job.steps : [];
    const meus = passos
      .filter((passo) => typeof passo?.run === "string")
      .map((passo) => passo.run.trim());

    // Job sem comando nenhum é ou um job que eu não sei ler, ou um workflow a
    // meio de uma mudança. Nos dois casos a comparação a seguir seria sobre
    // menos do que o CI cobra, e passar seria mentir.
    if (meus.length === 0) {
      problemas.push(
        `o job \`${nome}\` do ${CAMINHO_DO_CI} não tem passo nenhum com comando`
      );
      continue;
    }

    for (const comando of meus) {
      // A linha de um documento é uma linha. Passo de várias não se compara com
      // ela, e fingir que sim seria o portão a dar a senha de outra maneira.
      if (comando.includes("\n")) {
        problemas.push(
          `o job \`${nome}\` tem um passo de várias linhas (\`${comando.split("\n")[0]}…\`), e esta trava só sabe comparar comando de uma linha`
        );
        continue;
      }
      achados.push(comando);
    }
  }

  const comandos = [...new Set(achados)];

  // A segunda régua. Ver o docblock: o que o texto acha e o parser não trouxe
  // denuncia um passeio incompleto pelos jobs.
  for (const doTexto of new Set(runsNoTexto(yml))) {
    if (!comandos.includes(doTexto)) {
      problemas.push(
        `o ${CAMINHO_DO_CI} tem \`run: ${doTexto}\` numa linha, e o passeio pelos jobs não o trouxe — a leitura está incompleta`
      );
    }
  }

  return { comandos, problemas };
}

/**
 * A lista de comandos de uma secção do documento: as linhas `npm …` / `npx …`
 * dentro da primeira cerca de código depois do título.
 *
 * Devolve `{ comandos, problemas }`, com `comandos` a `null` quando não deu
 * para ler.
 */
export function comandosDoDocumento(texto, { arquivo, titulo }) {
  const problemas = [];
  const semLista = (queixa) => {
    problemas.push(queixa);
    return { comandos: null, problemas };
  };

  const inicioTitulo = texto.indexOf(titulo);
  if (inicioTitulo === -1) {
    return semLista(
      `${arquivo} não tem a secção "${titulo}" — ela mudou de nome ou saiu`
    );
  }
  // Título repetido faz o `indexOf` escolher por nós, e a escolha pode ser a
  // cerca errada: lista certa noutro sítio do ficheiro passaria por esta.
  if (texto.indexOf(titulo, inicioTitulo + titulo.length) !== -1) {
    return semLista(
      `${arquivo} tem a secção "${titulo}" mais de uma vez, e eu não sei qual é a que vale`
    );
  }

  const abre = texto.indexOf("```bash", inicioTitulo);
  if (abre === -1) {
    return semLista(`${arquivo}: não achei cerca de código depois de "${titulo}"`);
  }
  const fecha = texto.indexOf("```", abre + 7);
  if (fecha === -1) {
    return semLista(`${arquivo}: a cerca depois de "${titulo}" não fecha`);
  }

  const comandos = texto
    .slice(abre + 7, fecha)
    .split("\n")
    .map((l) => l.replace(/#.*$/, "").trim())
    .filter((l) => l.startsWith("npm ") || l.startsWith("npx "));

  if (comandos.length === 0) {
    return semLista(`${arquivo}: a cerca depois de "${titulo}" não tem comando nenhum`);
  }
  return { comandos, problemas };
}

/** Comando escrito como comando, que é a forma que esta trava sabe ver. */
const COMANDO = /npm ci\b|npm run [\w:-]+|npx [\w.@/-]+/g;

/**
 * Confere uma secção que, de propósito, não lista comandos.
 *
 * A secção vai do título até ao `##` seguinte, ou ao fim do ficheiro — que é
 * o alcance de um cabeçalho de nível dois em markdown. Devolve as queixas.
 */
export function conferirSemLista(texto, { arquivo, titulo, remeteA, excepto }) {
  const problemas = [];

  const inicio = texto.indexOf(titulo);
  if (inicio === -1) {
    problemas.push(`${arquivo} não tem a secção "${titulo}" — ela mudou de nome ou saiu`);
    return problemas;
  }
  if (texto.indexOf(titulo, inicio + titulo.length) !== -1) {
    problemas.push(
      `${arquivo} tem a secção "${titulo}" mais de uma vez, e eu não sei qual é a que vale`
    );
    return problemas;
  }

  const seguinte = texto.indexOf("\n## ", inicio + titulo.length);
  const seccao = texto.slice(inicio, seguinte === -1 ? undefined : seguinte);

  // Secção que não lista nada tem de dizer onde está a lista, ou quem a lê
  // fica sem saber o que rodar — que é pior do que a lista desactualizada.
  if (!seccao.includes(remeteA)) {
    problemas.push(
      `${arquivo}: a secção "${titulo}" deixou de remeter para "${remeteA}", e assim não diz onde está a lista`
    );
  }

  const permitidos = new Set(excepto);
  for (const achado of new Set(seccao.match(COMANDO) ?? [])) {
    if (permitidos.has(achado)) continue;
    problemas.push(
      `${arquivo}: a secção "${titulo}" nomeia \`${achado}\`, e ela não é a dona da lista — a lista é a de "${remeteA}"`
    );
  }

  return problemas;
}

/**
 * A conferência inteira, a partir dos textos.
 *
 * `textos` é um Map de nome de ficheiro para o conteúdo dele, com uma entrada
 * por `DOCUMENTOS` e por `SEM_LISTA`. Devolve as queixas e o que deu para
 * comparar — o CLI é que decide o que fazer com isso.
 */
export function conferir({ yml, textos }) {
  const { comandos: doCi, problemas } = comandosDoCi(yml);
  const cobrados = doCi.filter((comando) => !DISPENSADOS.has(comando));

  // Queixa-se uma vez por ficheiro em falta, e não uma por papel que ele tem:
  // o AGENTS.md aparece nos dois lados, e reclamar dele duas vezes é ruído.
  const precisos = new Set([
    ...DOCUMENTOS.map(({ arquivo }) => arquivo),
    ...SEM_LISTA.map(({ arquivo }) => arquivo),
  ]);
  for (const arquivo of precisos) {
    if (!textos.has(arquivo)) {
      problemas.push(`não me deram o conteúdo de ${arquivo} para conferir`);
    }
  }

  const listas = new Map();
  for (const documento of DOCUMENTOS) {
    const texto = textos.get(documento.arquivo);
    if (texto === undefined) continue;
    const lido = comandosDoDocumento(texto, documento);
    problemas.push(...lido.problemas);
    if (lido.comandos) listas.set(documento.arquivo, lido.comandos);
  }

  // A outra metade: secção que não é dona da lista não pode ter uma.
  for (const configuracao of SEM_LISTA) {
    const texto = textos.get(configuracao.arquivo);
    if (texto === undefined) continue;
    problemas.push(...conferirSemLista(texto, configuracao));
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
        `\`${comando}\` está dispensado em scripts/bateria.mjs e o ${CAMINHO_DO_CI} já não o roda — tire a dispensa`
      );
    }
  }

  const esperados = cobrados.length * listas.size;
  if (conferidos !== esperados && problemas.length === 0) {
    problemas.push(`conferi ${conferidos} de ${esperados} pares sem dizer o que faltou`);
  }

  return { problemas, cobrados, listas };
}
