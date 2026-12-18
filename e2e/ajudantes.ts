import { expect, type Page } from "@playwright/test";

/**
 * Desliga a rolagem suave do site durante o teste.
 *
 * Com `scroll-behavior: smooth`, a página ainda desliza quando o Playwright leva
 * o mouse ao ponto que calculou — e o mouse cai em outro lugar. Aconteceu uma
 * vez em 31 execuções, com a suíte inteira rodando em paralelo: o cartão foi
 * parar embaixo do menu fixo e o hover não o alcançou. O que se mede aqui é o
 * hover, não a rolagem.
 */
export async function semRolagemSuave(page: Page) {
  await page.evaluate(() => {
    document.documentElement.style.scrollBehavior = "auto";
  });
}

/**
 * O texto que a varredura planta em si mesma para provar que ainda reprova.
 *
 * Um elemento com contraste conhecidamente ruim, medido pelo MESMO caminho dos
 * outros. Se ele não sai na lista de falhas, o medidor parou de medir — e aí
 * lista vazia não quer dizer nada. É o irmão do `--token-que-nao-existe` de
 * `unidade-e-cor.spec.ts`: controle positivo, não contagem.
 */
const PROVA = "__prova-do-medidor__";

/**
 * O que a varredura de contraste devolve, e por que não é só a lista de falhas.
 *
 * Sem `export` de propósito: o `knip.json` declara `entry: ["e2e/**\/*.spec.ts"]`,
 * então este arquivo é dependência, e todo export que nenhum spec importa vira
 * achado de `npm run morto`. Os dois ajudantes que recebem um `Varredura` são
 * exportados; o tipo em si ninguém precisa nomear de fora.
 */
interface Varredura {
  /** Os infratores de verdade, sem a prova plantada. */
  falhas: string[];
  /** Quantos elementos foram medidos até o fim, com número na mão. */
  medidos: number;
  /**
   * Elementos que a varredura NÃO soube medir, com o motivo.
   *
   * Teto zero, de propósito: aqui só entra cegueira (fundo que não dá para
   * ler), nunca política. O que se deixa de medir por decisão escrita —
   * `aria-hidden`, `.sr-only`, invisível — não é pulo e não entra nesta conta.
   */
  cegos: string[];
  /** A prova plantada apareceu entre as falhas. Falso = o medidor não mede. */
  provaReprovou: boolean;
}

/**
 * Todo texto visível da tela abaixo do contraste mínimo da WCAG (4,5:1, ou
 * 3:1 para texto grande), medido contra o fundo que está de fato atrás dele —
 * compondo os fundos semitransparentes dos ancestrais até achar um opaco.
 *
 * Fica de fora o que não é para ser lido: `aria-hidden` (numerais de enfeite)
 * e `.sr-only`. Os números animados moram no shadow DOM do NumberFlow; deles
 * se mede a cor do elemento que os hospeda.
 *
 * ## A cor é convertida pelo navegador, não à mão (#136)
 *
 * Antes havia um `ler()` com dois regex, para `rgb()` e `color(srgb ...)`.
 * Qualquer outra sintaxe devolvia `null`, e aí o elemento saía da conta sem
 * rastro — ou, quando era o FUNDO, a camada era descartada e o laço continuava
 * subindo mesmo tendo passado por um fundo opaco, produzindo um número errado
 * em vez de uma desistência.
 *
 * Agora a cor vai para um canvas de 1×1 e volta em RGBA. Medido no mesmo
 * Chromium da suíte: `oklch()`, `lab()`, `lch()`, `color(display-p3 ...)` e
 * alfa em sintaxe moderna passam a ser lidos, e as dez sintaxes que o `ler()`
 * já resolvia saem idênticas, dígito a dígito.
 *
 * E some a categoria inteira: `getComputedStyle` de uma cor inválida devolve
 * `rgb(0, 0, 0)`, então no estilo computado nunca existe cor que o navegador
 * não saiba ler. O que havia era o ajudante não saber.
 */
export async function textosSemContraste(page: Page): Promise<Varredura> {
  return page.evaluate((prova) => {
    type Cor = { r: number; g: number; b: number; a: number };

    // O canvas faz a conversão que o navegador já sabe fazer. `willReadFrequently`
    // porque são centenas de leituras de um pixel por varredura.
    const tela = document.createElement("canvas");
    const ctx = tela.getContext("2d", { willReadFrequently: true });

    const ler = (c: string): Cor | null => {
      if (!ctx) return null;
      // Sentinela: `fillStyle` ignora valor inválido e mantém o anterior. Se
      // sobrou a sentinela, o navegador não soube ler — e isso distingue cor
      // inválida de cor válida, em vez de devolver preto calado.
      ctx.fillStyle = "#010203";
      ctx.fillStyle = c;
      if (ctx.fillStyle === "#010203" && c.trim().toLowerCase() !== "#010203") {
        return null;
      }
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillRect(0, 0, 1, 1);
      const d = ctx.getImageData(0, 0, 1, 1).data;
      return { r: d[0], g: d[1], b: d[2], a: d[3] / 255 };
    };

    const canal = (v: number) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    const luz = (c: Cor) =>
      0.2126 * canal(c.r) + 0.7152 * canal(c.g) + 0.0722 * canal(c.b);
    const contraste = (a: Cor, b: Cor) => {
      const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p);
      return (x + 0.05) / (y + 0.05);
    };
    const sobre = (cima: Cor, baixo: Cor): Cor => ({
      r: cima.r * cima.a + baixo.r * (1 - cima.a),
      g: cima.g * cima.a + baixo.g * (1 - cima.a),
      b: cima.b * cima.a + baixo.b * (1 - cima.a),
      a: 1,
    });

    const cegos: string[] = [];
    const corpo = ler(getComputedStyle(document.body).backgroundColor);

    /**
     * O fundo real de um elemento, ou o motivo de não dar para saber.
     *
     * Devolve `{ cor }` quando mediu e `{ cego }` quando não — nunca `null`
     * calado. Era o `null` calado que fazia o laço seguir subindo por cima de
     * um fundo opaco e afirmar um número errado.
     */
    const fundoDe = (el: Element): { cor?: Cor; cego?: string } => {
      if (!corpo) return { cego: "o fundo do <body> não foi lido" };
      const camadas: Cor[] = [];
      for (
        let e: Element | null = el;
        e && e !== document.documentElement;
        e = e.parentElement
      ) {
        const cs = getComputedStyle(e);
        if (cs.backgroundImage !== "none") {
          // Imagem rasterizada não dá para medir. Gradiente também não: antes
          // ele era aceito e em seguida ignorado — só o backgroundColor entrava
          // na conta —, então o texto acabava medido contra o que está ATRÁS do
          // gradiente. Hoje nenhum texto cai aqui; se cair, fica vermelho
          // dizendo qual, em vez de passar com um número inventado.
          const tipo = cs.backgroundImage.includes("gradient")
            ? "fundo em gradiente"
            : "fundo em imagem";
          return { cego: `${tipo} em <${e.tagName.toLowerCase()}>` };
        }
        const c = ler(cs.backgroundColor);
        if (!c) {
          return { cego: `fundo ilegível "${cs.backgroundColor}"` };
        }
        if (c.a > 0) {
          camadas.push(c);
          if (c.a >= 1) break;
        }
      }
      return { cor: camadas.reduceRight((f, camada) => sobre(camada, f), corpo) };
    };

    const visivel = (el: Element) => {
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return false;
      for (let e: Element | null = el; e; e = e.parentElement) {
        const cs = getComputedStyle(e);
        if (
          cs.display === "none" ||
          cs.visibility === "hidden" ||
          Number(cs.opacity) < 0.5
        )
          return false;
      }
      return true;
    };

    let medidos = 0;
    const medir = (el: Element, alvo: string) => {
      const cs = getComputedStyle(el);
      const cor = ler(cs.color);
      if (!cor) {
        cegos.push(`cor ilegível "${cs.color}": ${alvo}`);
        return null;
      }
      const fundo = fundoDe(el);
      if (!fundo.cor) {
        cegos.push(`${fundo.cego}: ${alvo}`);
        return null;
      }
      const c = contraste(cor.a < 1 ? sobre(cor, fundo.cor) : cor, fundo.cor);
      medidos += 1;
      const tamanho = Number.parseFloat(cs.fontSize);
      const grande = tamanho >= 24 || (tamanho >= 18.66 && Number(cs.fontWeight) >= 700);
      const minimo = grande ? 3 : 4.5;
      return c < minimo ? `${c.toFixed(2)} < ${minimo}: ${alvo}` : null;
    };

    // A prova entra ANTES da varredura e sai do resultado depois: ela tem de
    // passar pelo andador, pelo filtro de visibilidade e pela conta, como
    // qualquer texto da tela. Cinza sobre cinza dá perto de 1,3:1.
    const plantada = document.createElement("span");
    plantada.textContent = prova;
    plantada.style.cssText =
      "position:fixed;left:0;top:0;font-size:16px;color:#777;background:#888;z-index:-1";
    document.body.appendChild(plantada);

    const falhas = new Set<string>();
    const vistos = new Set<Element>();
    const andar = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (andar.nextNode()) {
      const no = andar.currentNode;
      const el = no.parentElement;
      if (!no.textContent?.trim() || !el || vistos.has(el)) continue;
      vistos.add(el);
      if (el.closest("script, style, noscript, .sr-only, [aria-hidden='true']")) continue;
      if (!visivel(el)) continue;
      const falha = medir(
        el,
        `<${el.tagName.toLowerCase()}> "${no.textContent.trim().slice(0, 40)}"`
      );
      if (falha) falhas.add(falha);
    }
    for (const el of document.querySelectorAll("number-flow-react")) {
      if (!visivel(el)) continue;
      const falha = medir(
        el,
        `número "${el.parentElement?.previousElementSibling?.textContent}"`
      );
      if (falha) falhas.add(falha);
    }

    plantada.remove();
    const listadas = [...falhas];
    const provaReprovou = listadas.some((f) => f.includes(prova));

    return {
      falhas: listadas.filter((f) => !f.includes(prova)),
      // A prova não conta como tela medida: ela é do teste, não do site.
      medidos: medidos - (provaReprovou ? 1 : 0),
      cegos,
      provaReprovou,
    };
  }, PROVA);
}

/**
 * Antes de acreditar numa lista vazia, conferir que o medidor mediu.
 *
 * Duas perguntas que a lista de falhas não responde sozinha:
 *
 * **O medidor ainda sabe reprovar?** A varredura planta em si mesma um texto
 * com contraste ruim e confere que ele saiu na lista. Sem isso, trocar um sinal
 * em `contraste()` ou pôr `minimo = 0` deixa as nove varreduras verdes, com a
 * lista vazia e um ar de aprovação.
 *
 * **Sobrou algo que ele não soube medir?** Teto zero: `cegos` só recebe fundo
 * que não dá para ler, e hoje a tela não produz nenhum. Descarte de política
 * não entra ali.
 *
 * É o par que `unidade-e-cor.spec.ts` já usa: um ajudante nomeado para a prova
 * do instrumento, e o `expect` da lista escrito por extenso em cada ponto de
 * chamada, onde quem lê o spec o vê.
 *
 * Vem em duas formas de propósito. `problemasDoMedidor` devolve as queixas como
 * texto, para o laço de `tema.spec.ts` acumular e relatar uma vez só — como o
 * `checar-cores.mjs` faz, em vez de abortar na primeira tela e suprimir o
 * relatório das outras seis. `conferirQueMediu` é a mesma coisa com o `expect`
 * junto, para quem chama uma vez.
 */
export function problemasDoMedidor(v: Varredura, onde: string): string[] {
  const problemas: string[] = [];
  if (!v.provaReprovou) {
    problemas.push(`${onde}: a prova plantada não reprovou — o medidor parou de medir`);
  }
  for (const cego of v.cegos) problemas.push(`${onde}: ${cego}`);
  return problemas;
}

export function conferirQueMediu(v: Varredura, onde: string) {
  expect(problemasDoMedidor(v, onde)).toEqual([]);
}

const MESES_CURTOS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/**
 * A data que a tela escreve, lida de volta: "24 Aug 2026" → as duas formas.
 *
 * Existe porque cortar por posição quebra. A suíte fazia
 * `rotulo.slice(0, 10)` e `data.split("/")` para tirar a data de um
 * `aria-label`, e isso valia enquanto a tela escrevia "24/08/2026" — dez
 * caracteres, sempre. Com "24 Aug 2026" o corte devolve "24 Aug 202" e o
 * `split` devolve uma peça só: o endereço montado a partir dele sai errado, e
 * a falha aponta para a URL, não para o corte (#224).
 *
 * Devolve `texto` — o que a tela mostra, para procurar na página — e `iso`,
 * para montar `?de=...&ate=...`. Lança quando não acha, em vez de devolver
 * `undefined` e deixar a asserção falhar três linhas depois por outro motivo.
 */
export function dataDoRotulo(rotulo: string): { texto: string; iso: string } {
  const m = rotulo.match(/(\d{2}) ([A-Z][a-z]{2}) (\d{4})/);
  if (!m) throw new Error(`sem data em "${rotulo}"`);
  const [, dia, mes, ano] = m;
  const i = MESES_CURTOS.indexOf(mes);
  if (i === -1) throw new Error(`mês desconhecido em "${rotulo}"`);
  return {
    texto: m[0],
    iso: `${ano}-${String(i + 1).padStart(2, "0")}-${dia}`,
  };
}

/**
 * O caminho de volta: "05/12/2026" → "05 Dec 2026".
 *
 * Para quem **monta** o dado do mock e depois precisa achá-lo na tela. O mock
 * de `/api/bets` fala o formato da planilha (`DD/MM/YYYY`), porque é o que
 * `parseDateTimestamp` lê; a tela escreve o mês por nome. Os dois lados da
 * mesma data, e a suíte precisa dos dois.
 *
 * A tabela de meses é a daqui, e não a de `src/texto/forma.ts`, de propósito:
 * asserção que usa a função do próprio código para montar o esperado não
 * prova nada. Se as duas divergirem, é este arquivo que fica vermelho — que é
 * exatamente o que se quer.
 */
export function dataComoATelaEscreve(data: string): string {
  const m = data.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) throw new Error(`esperava DD/MM/YYYY, recebi "${data}"`);
  const [, dia, mes, ano] = m;
  const nome = MESES_CURTOS[Number(mes) - 1];
  if (!nome) throw new Error(`mês fora da faixa em "${data}"`);
  return `${dia} ${nome} ${ano}`;
}

/**
 * Põe a tela em dinheiro, para alcançar o valor de 1u.
 *
 * Desde a #186 a tela fala em unidade por padrão, e os controles de valor só
 * existem no modo dinheiro — em unidade eles não mudariam número nenhum, e
 * controle que não faz nada é pior que controle nenhum. Quem for mexer no
 * campo de unidade passa por aqui primeiro.
 */
export async function verEmDinheiro(page: Page) {
  // A guarda vem antes do clique, e não depois: o botão "Money" vem no HTML do
  // servidor, então vê-lo não prova nada. Doze provas entram por aqui logo
  // depois do `goto`, e um clique perdido deixava o bloco do seletor de moeda
  // com `hidden` — reproduzido na #495, com os chunks atrasados de propósito.
  await telaHidratada(page);
  const botao = page.getByRole("button", { name: "Money" });
  await expect(botao).toBeVisible({ timeout: 15_000 });
  await botao.click();
}

/**
 * Escolhe a moeda, pelo mesmo caminho de quem usa.
 *
 * Fica ao lado de `verEmDinheiro` porque tem a mesma condição: o seletor de
 * moeda só existe no modo dinheiro, e por isso este ajudante começa por lá. Em
 * unidade não haveria o que escolher.
 *
 * Passa pelo `<select>` em vez de escrever a chave no `localStorage`: é o
 * caminho de quem usa, e é ele que tem de resultar no estado testado — a mesma
 * razão de `guardarUnidadeMinima` digitar no campo.
 */
export async function escolherMoeda(page: Page, codigo: string) {
  await verEmDinheiro(page);
  const seletor = page.getByLabel("Currency", { exact: true });
  await expect(seletor).toBeVisible({ timeout: 15_000 });
  await seletor.selectOption(codigo);
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("geogetips:moeda")))
    .toBe(codigo);
}

/**
 * Põe 1u na quantia pedida e volta ao modo unidade.
 *
 * Pelo campo, e não pelo `localStorage`: é o caminho de quem usa, e é ele que
 * tem de resultar no estado testado. O campo só existe em dinheiro, então a
 * volta ao modo unidade é parte do caminho.
 *
 * A quantia vai como a pessoa digita — `"100,000"` com o milhar separado —, e
 * a chave guardada é o número sem o separador. Quem chama precisa estar numa
 * tela com o seletor: o Painel tem.
 */
export async function comUnidadeDe(page: Page, quantia: string) {
  await verEmDinheiro(page);
  const campo = page.getByLabel("Value of 1 unit in BRL");
  await expect(campo).toBeVisible({ timeout: 15_000 });
  await campo.fill(quantia);
  await campo.blur();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("geogetips:unidade")))
    .toBe(quantia.replace(/,/g, ""));
  await page.getByRole("button", { name: "Unit", exact: true }).click();
}

/**
 * Os quatro eixos que a pessoa que não enxerga a tela recebe.
 *
 * Mora aqui, e não dentro de um `.spec.ts`, porque é **uma** superfície com
 * duas perguntas em arquivos diferentes: `acessibilidade.spec.ts` pergunta
 * pelo plural colado da #180, e `texto-invisivel.spec.ts` pergunta pela escala
 * e pela moeda da #251. Duas cópias do seletor deixariam uma delas de fora do
 * dia em que a superfície crescer.
 */
export const SELETOR_DE_EIXOS = "[aria-label], [title], .sr-only, img[alt]";

/**
 * O rótulo que a varredura planta em si mesma para provar que alcançou a página.
 *
 * Não casa nenhuma das buscas dos chamadores — nem sinal de dinheiro (#251) nem
 * número em unidade (#259) —, e de todo jeito ele é filtrado antes de sair
 * daqui. O chamador nunca o vê.
 */
const PROVA_DA_VARREDURA = "prova de que a varredura alcancou a pagina";

/**
 * Todo texto que o olho não lê, da tela como ela está agora.
 *
 * Devolve a prova de que a varredura alcançou a página, e é a única razão pela
 * qual lista vazia quer dizer alguma coisa aqui. Sem ela, toda asserção de
 * AUSÊNCIA passaria sobre nada — e `texto-invisivel.spec.ts` faz duas.
 *
 * A prova é **plantada dentro do `evaluate`**, varrida e removida na mesma
 * chamada, do jeito que `pluraisColados` e `alvosPequenos` já fazem em
 * `acessibilidade.spec.ts`. Isso importa:
 *
 * Até a #356, a prova era comparar a contagem do Playwright, tirada por fora,
 * com a contagem do `evaluate`, tirada por dentro. Duas viagens ao navegador,
 * em instantes diferentes, e a asserção exigia que batessem **exatamente** — de
 * modo que um elemento montado ou desmontado entre as duas reprovava a suíte
 * inteira. Aconteceu: `68` contra `67`, e `67` contra `66` na nova tentativa,
 * com o mesmo código de aplicação que passara nove minutos antes.
 *
 * Pior que travar merge, a mensagem **mentia sobre a causa**: dizia "ela parou
 * de alcançar a página", e quem a lia ia procurar defeito no coletor.
 *
 * A prova plantada não tem instante para escorregar — plantar, varrer e limpar
 * são síncronos dentro da mesma chamada — e diz mais do que a contagem dizia.
 * Contagem igual só provava que o coletor viu o mesmo **número** de elementos;
 * prova colhida prova que ele leu o **atributo** que importa, que é o que o
 * defeito da #251 atacava.
 *
 * `[aria-hidden="true"]` fica de fora: o NumberFlow põe cada algarismo num
 * elemento próprio, e varrer o `textContent` deles fabricaria texto que
 * ninguém lê nem ouve.
 */
export async function textosInvisiveis(
  page: Page
): Promise<{ textos: string[]; provaColhida: boolean }> {
  return await page.evaluate(
    ({ seletor, prova }) => {
      const plantado = document.createElement("span");
      plantado.setAttribute("aria-label", prova);
      document.body.appendChild(plantado);

      const textos: string[] = [];

      for (const el of Array.from(document.querySelectorAll(seletor))) {
        if (el.closest('[aria-hidden="true"]')) continue;
        const candidatos = [
          el.getAttribute("aria-label"),
          el.getAttribute("title"),
          el.getAttribute("alt"),
          el.classList.contains("sr-only") ? el.textContent : null,
        ];
        for (const t of candidatos) {
          if (t !== null && t.trim() !== "") textos.push(t.trim());
        }
      }

      plantado.remove();

      return {
        textos: textos.filter((t) => t !== prova),
        provaColhida: textos.includes(prova),
      };
    },
    { seletor: SELETOR_DE_EIXOS, prova: PROVA_DA_VARREDURA }
  );
}

/**
 * A prova de que a varredura de eixos mediu, para quem chamar de fora.
 *
 * Mora aqui porque três arquivos de teste a querem, e três cópias da mesma
 * conferência deixariam uma delas envelhecer sozinha — foi assim que a
 * comparação de contagens da #356 chegou a quatro lugares.
 */
export function conferirQueAVarreduraAlcancou(provaColhida: boolean, onde = ""): void {
  expect(
    provaColhida,
    `${onde}a varredura não colheu o rótulo que plantou em si mesma — ela parou de alcançar a página`
  ).toBe(true);
}

/**
 * Todo texto invisível da tela numa string, com a prova de que a varredura mediu.
 *
 * Mora aqui pela mesma razão que `SELETOR_DE_EIXOS`: é uma superfície com mais
 * de uma pergunta — `texto-invisivel.spec.ts` pergunta pelo sinal de dinheiro
 * (#251) e `escala-impressa.spec.ts` pergunta se a escala mudou (#259). Duas
 * cópias da conferência de vacuidade deixariam uma delas envelhecer sozinha.
 */
export async function invisiveisJuntos(page: Page): Promise<string> {
  const v = await textosInvisiveis(page);
  conferirQueAVarreduraAlcancou(v.provaColhida);
  return v.textos.join(" · ");
}

/**
 * Espera a tela hidratar, pelo sinal que o próprio site dá (#495).
 *
 * ## A corrida
 *
 * Mexer num controle só tem efeito depois de a hidratação ter acontecido, porque
 * quem reage é o React. Antes disso o `selectOption` muda o valor no DOM, o
 * `click` acerta o botão e o `fill` escreve no campo, mas nenhum manipulador
 * está ligado: o estado não recebe nada, os campos que dependem dele não nascem,
 * e a asserção seguinte espera trinta segundos por algo que nunca vai existir. A
 * falha sai idêntica à de um rótulo partido, e foi isso que a fez custar tempo
 * de diagnóstico duas vezes.
 *
 * ## As esperas que pareciam proteger, e não protegiam
 *
 * Contar as `option` do seletor passa antes de hidratar quando o número servido
 * já é o esperado — elas vêm no HTML do servidor. E afirmar o texto do estado
 * vazio também passa, porque `CalculadoraEV` é componente de cliente e o Next
 * renderiza componente de cliente no servidor antes de hidratar. O que essas
 * provas ganhavam era uma ida e volta a mais, que costuma chegar.
 *
 * (Há uma exceção que vale registar, porque contradiz a regra: em
 * `?modo=surebet` o servidor manda sete `option`, não três, porque o modo só é
 * aplicado no efeito de montagem. Ali o `toHaveCount(3)` **era** espera de
 * hidratação, por acidente.)
 *
 * ## O sinal
 *
 * O `aria-pressed` do botão de tema. `BotaoTema` escreve
 * `aria-pressed={tema === null ? undefined : …}`, e `tema` nasce nulo: o
 * atributo não existe no HTML do servidor e só aparece no commit da raiz. O
 * botão está no `Navigation`, logo em todas as telas. Não é invenção deste
 * conserto — `hidratacao.spec.ts` já o trata assim, nas palavras dele: "o
 * `aria-pressed` só aparece no commit da raiz, hidratada ou remontada".
 *
 * ## Por que esperar, e não repetir a ação
 *
 * A primeira versão disto repetia a ação até a tela reagir. Passava nas provas,
 * mas escondia uma classe inteira de defeito: se uma regressão fizesse a tela
 * **descartar a primeira interação** e aceitar a segunda, a repetição deixava a
 * suíte verde sem registar nada. Esperar o sinal não repete nada — a ação
 * acontece uma vez, numa tela viva, como na mão de quem usa.
 */
export async function telaHidratada(page: Page) {
  await expect(page.getByRole("button", { name: "Dark theme" })).toHaveAttribute(
    "aria-pressed",
    /true|false/,
    { timeout: 15_000 }
  );
}

/**
 * O que o **dado** tem, lido da API — e não o que a tela mostra (#541).
 *
 * Cinco provas saltavam-se sozinhas quando não achavam datas nos campos de
 * período. A condição vinha da tela, e a coisa sob prova também: uma regressão
 * que deixasse de desenhar as datas não as punha vermelhas, fazia-as
 * **desaparecer**, e a rodada seguia verde com uma afirmação a menos.
 *
 * Perguntando à API, os dois lados separam-se. Dado sem datas é motivo
 * legítimo para saltar — a planilha de demonstração muda. Dado **com** datas e
 * tela sem elas é defeito, e tem de ficar vermelho.
 *
 * Sem parâmetro de aba de propósito: a API serve `abaDoMesAtual()` por
 * omissão, que é a mesma que o Painel carrega ao abrir. Pedir outra aqui
 * compararia o dado de uma com a tela de outra.
 */
export async function dadoDoPainel(page: Page): Promise<{
  temDatas: boolean;
  quantasAbas: number;
}> {
  const resposta = await page.request.get("/api/bets");
  if (!resposta.ok()) return { temDatas: false, quantasAbas: 0 };

  const json = (await resposta.json()) as {
    data?: { data?: string }[];
    tabs?: string[];
  };
  return {
    temDatas: (json.data ?? []).some((aposta) => Boolean(aposta.data)),
    quantasAbas: (json.tabs ?? []).length,
  };
}

/**
 * Lê `min` e `max` dos campos de período, exigindo que existam.
 *
 * Quem chama já perguntou ao dado e sabe que há datas; se a tela não as
 * mostra, isto é vermelho e não salto. A mensagem nomeia a #541 porque a
 * pessoa que a vir vai primeiro pensar que o teste é que está errado.
 */
export async function intervaloDaTela(
  page: Page
): Promise<{ primeiro: string; ultimo: string }> {
  const primeiro = await page.locator("#periodo-de").getAttribute("min");
  const ultimo = await page.locator("#periodo-ate").getAttribute("max");

  expect(
    primeiro,
    "o dado tem datas e `#periodo-de` não trouxe `min`: a tela deixou de as desenhar (#541)"
  ).toBeTruthy();
  expect(
    ultimo,
    "o dado tem datas e `#periodo-ate` não trouxe `max`: a tela deixou de as desenhar (#541)"
  ).toBeTruthy();

  return { primeiro: primeiro as string, ultimo: ultimo as string };
}
