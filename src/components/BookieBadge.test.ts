import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  precisaDeContornoNoClaro,
  razaoDeContraste,
  TETO_DO_CONTORNO,
} from "@/lib/contraste";
import { chaveDeCasa } from "@/lib/texto";
import { APOSTAS_MEDIDAS, CASAS_EM_USO, SEM_PILULA_ACEITAS } from "./casas-em-uso";

/**
 * As quatro afirmações que o registro de casas faz sobre arquivos no disco.
 *
 * `CASAS`, em `BookieBadge.tsx`, declara para cada casa um nome de arquivo em
 * `public/casas` e a proporção da arte dentro dele. São afirmações sobre uma
 * realidade fora do código, e até a #319 nada comparava os dois lados.
 *
 * O que acontecia sem isto: o `<img>` quebra, o `alt` fica vazio (é `""` de
 * propósito, porque a pílula já diz o nome ao lado), e **a pílula sai do mesmo
 * tamanho** — a largura vem de `logoRatio` em variável CSS, não da arte. Some
 * uma logo e a tela não muda de forma; ninguém nota.
 *
 * E a suíte de tela não pega: o único spec que mede logo
 * (`e2e/celular-e-visual.spec.ts:80-83`) afirma `largura > 30` sobre o
 * `getBoundingClientRect`, que continua valendo com a imagem quebrada. Ele está
 * dentro de `if (await logo.count())`, então **zero logo também passa**.
 *
 * ## Por que lê o texto do arquivo em vez de importar `CASAS`
 *
 * Porque não dá: `tsconfig.json` tem `jsx: "preserve"`, e o vitest reprova o
 * `.tsx` com "content contains invalid JS syntax". Medido — não é escolha de
 * estilo. Quem for trocar isto por um import vai bater na mesma parede.
 *
 * O preço de ler texto é que o padrão pode parar de casar e a trava passar sem
 * conferir nada. Daí o controle positivo do primeiro `it`: ele exige que a
 * varredura ache perto de cem entradas, então formatação nova fica vermelha em
 * vez de silenciosamente verde.
 *
 * O outro preço é que prosa parece código: até a #657, um `logo:` escrito em
 * comentário era lido como a declaração da casa. Por isso **toda** leitura do
 * fonte aqui passa por `semComentario` — as três que havia tinham duas com o
 * buraco, e a cópia da fatia era o que mantinha as duas fora do conserto.
 */
const FONTE = join("src", "components", "BookieBadge.tsx");
const PASTA = join("public", "casas");

/**
 * O texto sem comentário nenhum — de bloco e de linha.
 *
 * ## Por que uma varredura, e não as duas trocas do molde
 *
 * O molde do projeto (`useFechaAoSairOuEscapar.test.ts:22`) tira bloco e depois
 * linha INTEIRA, e aqui isso não bastava, por dois motivos medidos neste
 * registro: ele usa **comentário de cauda** (`bg: "#02003A", // cor da marca`),
 * que um molde de linha inteira deixa de pé, e tem **aspas dentro de prosa** —
 * o `"ZEUS"` de um comentário é aspa de verdade para quem conta aspas. Varrer
 * uma vez só, saltando o comentário antes de olhar para a aspa, resolve os dois
 * de uma vez: dentro do comentário nada é lido, nem aspa nem barra.
 *
 * Quantos de cada são **de propósito** não escritos aqui: número em prosa
 * apodrece calado, e nada neste arquivo os mede (#589).
 *
 * A aspa importa porque o corte do `//` não pode cair dentro de string. Hoje
 * nenhuma string deste arquivo tem barra dupla — `grep http` sai vazio —, mas o
 * dia em que uma tiver é o dia em que um corte cego comeria o resto da linha, e
 * a trava passaria a medir meia declaração sem dizer nada.
 *
 * ## O que isto não é
 *
 * Não é um analisador: serve fonte TypeScript, onde aspa solta não existe fora
 * de comentário. Dado a prosa corrida, um apóstrofo abriria uma string que
 * nunca fecha e engoliria o resto do texto. Quem precisar disto para outra
 * coisa que não código começa por aí.
 */
function semComentario(texto: string): string {
  let fora = "";
  let i = 0;
  let aspa: string | null = null;
  while (i < texto.length) {
    const atual = texto[i];
    const seguinte = texto[i + 1];
    if (aspa !== null) {
      if (atual === "\\") {
        // A aspa escapada não fecha a string: copia o par e segue.
        fora += texto.slice(i, i + 2);
        i += 2;
        continue;
      }
      if (atual === aspa) aspa = null;
      fora += atual;
      i += 1;
      continue;
    }
    if (atual === '"' || atual === "'" || atual === "`") {
      aspa = atual;
      fora += atual;
      i += 1;
      continue;
    }
    if (atual === "/" && seguinte === "*") {
      const fim = texto.indexOf("*/", i + 2);
      i = fim < 0 ? texto.length : fim + 2;
      continue;
    }
    if (atual === "/" && seguinte === "/") {
      // Para no `\n` sem o consumir: a quebra de linha é o que mantém o
      // `\n  {` que separa as entradas umas das outras.
      const fim = texto.indexOf("\n", i);
      i = fim < 0 ? texto.length : fim;
      continue;
    }
    fora += atual;
    i += 1;
  }
  return fora;
}

/**
 * O corpo do registro — do `const CASAS` até o `];` —, já sem comentário.
 *
 * Uma função só porque três travas deste arquivo liam o mesmo pedaço, cada uma
 * com a sua fatia datilografada. Com a fatia copiada, tirar comentário numa e
 * esquecer nas outras era o defeito seguinte: a #657 nasceu de um `logo:`
 * escrito em comentário ser lido como declaração, e duas das três leituras
 * tinham exatamente o mesmo buraco.
 *
 * Devolve `""` quando a declaração não aparece. Quem chama trata lista vazia
 * como reprovação, e quem garante isso é o controle positivo de
 * "a varredura leu o registro inteiro".
 */
function corpoDoRegistro(): string {
  const fonte = semComentario(readFileSync(FONTE, "utf8"));
  const abre = fonte.indexOf("const CASAS: Casa[] = [");
  if (abre < 0) return "";
  return fonte.slice(abre, fonte.indexOf("\n];", abre));
}

/** Uma casa, do jeito que o texto do arquivo a entrega. */
interface CasaLida {
  nome: string;
  bg: string;
  fg: string;
  /**
   * `null` na entrada que não declara `logo` — a casa que sai por monograma.
   *
   * Até a #553 não existia nenhuma, e por isso esta varredura podia exigir
   * `logo` para aceitar a entrada. Exigir virou defeito no dia em que a
   * primeira casa sem arquivo entrou: ela sumia da lista, e o teste que
   * pergunta "o mock escreve casa que o registro conhece?" respondia que não.
   */
  logo: string | null;
  /** As grafias de `alias: [...]`, vazio quando a entrada não tem. */
  alias: string[];
  /** Largura e altura escritas em `logoRatio: L / A`. */
  ratio: [number, number] | null;
  /** O arquivo de `logoCompacta`, quando a entrada tem um (#617). */
  logoCompacta: string | null;
  /** Largura e altura escritas em `logoCompactaRatio: L / A`. */
  ratioCompacta: [number, number] | null;
}

function casasDeclaradas(): CasaLida[] {
  const corpo = corpoDoRegistro();
  if (!corpo) return [];

  // As entradas começam na coluna 2, que é o que o Biome garante aqui. O
  // primeiro pedaço é o cabeçalho da declaração, por isso o `slice(1)`.
  return corpo
    .split("\n  {")
    .slice(1)
    .flatMap((bloco) => {
      const nome = /nome: "([^"]+)"/.exec(bloco);
      const bg = /bg: "(#[0-9A-Fa-f]{6})"/.exec(bloco);
      const fg = /fg: "(#[0-9A-Fa-f]{6})"/.exec(bloco);
      if (!(nome && bg && fg)) return [];
      const logo = /logo: "([^"]+)"/.exec(bloco);
      const r = /logoRatio: ([\d.]+) \/ ([\d.]+)/.exec(bloco);
      // `logo: "` não casa dentro de `logoCompacta: "`, então os dois campos
      // lêem-se sem se atrapalharem.
      const lc = /logoCompacta: "([^"]+)"/.exec(bloco);
      const rc = /logoCompactaRatio: ([\d.]+) \/ ([\d.]+)/.exec(bloco);
      // `alias: ["A", "B"]`, sempre numa linha só — é o que o Biome mantém nas
      // entradas que têm o campo, inclusive na de três itens.
      const a = /alias: \[([^\]]*)\]/.exec(bloco);
      return [
        {
          nome: nome[1],
          bg: bg[1],
          fg: fg[1],
          logo: logo ? logo[1] : null,
          alias: a ? [...a[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]) : [],
          ratio: r ? ([Number(r[1]), Number(r[2])] as [number, number]) : null,
          logoCompacta: lc ? lc[1] : null,
          ratioCompacta: rc ? ([Number(rc[1]), Number(rc[2])] as [number, number]) : null,
        },
      ];
    });
}

/**
 * Todas as grafias que o registro reivindica: nome e alias, lado a lado.
 *
 * Fora de qualquer `describe` porque dois a usam: o que confere colisão de
 * chave, e o que cruza o registro com as casas que a operação usa (#564).
 */
function grafiasDeclaradas(): { grafia: string; dona: string }[] {
  return casasDeclaradas().flatMap((casa) =>
    [casa.nome, ...casa.alias].map((grafia) => ({ grafia, dona: casa.nome }))
  );
}

/** Largura e altura do `viewBox`, que é a proporção real da arte. */
function viewBoxDe(arquivo: string): [number, number] | null {
  const svg = readFileSync(join(PASTA, arquivo), "utf8");
  const vb = /viewBox\s*=\s*["']([^"']+)["']/.exec(svg);
  if (!vb) return null;
  const partes = vb[1].replace(/,/g, " ").split(/\s+/).filter(Boolean).map(Number);
  if (partes.length !== 4 || partes.some(Number.isNaN)) return null;
  return [partes[2], partes[3]];
}

/**
 * Largura e altura do bloco de uma WebP, lidas do cabeçalho.
 *
 * As dezassete WebP do registro são todas VP8X, que é o que o encoder produz
 * quando a arte tem canal alfa — e todas têm. O VP8X guarda a medida do bloco
 * em dois inteiros de 24 bits little-endian, menos um, nos bytes 24 a 29.
 *
 * Lê-se o cabeçalho em vez de se chamar um decodificador de propósito: é a
 * mesma escolha do resto deste arquivo, que lê o registro como texto. O risco
 * de ler à mão é a forma mudar e a conta passar a devolver lixo calado — por
 * isso devolve `null` para qualquer coisa que não seja RIFF/WEBP/VP8X, e quem
 * chama trata `null` como reprovação, nunca como "não se aplica".
 */
function medidaWebp(arquivo: string): [number, number] | null {
  const b = readFileSync(join(PASTA, arquivo));
  if (b.length < 30) return null;
  if (b.toString("ascii", 0, 4) !== "RIFF") return null;
  if (b.toString("ascii", 8, 12) !== "WEBP") return null;
  if (b.toString("ascii", 12, 16) !== "VP8X") return null;
  const lerTres = (i: number) => b[i] + (b[i + 1] << 8) + (b[i + 2] << 16);
  return [lerTres(24) + 1, lerTres(27) + 1];
}

/** A medida do arquivo, venha ele em vetor ou em bitmap. */
function medidaDe(arquivo: string): [number, number] | null {
  if (arquivo.endsWith(".svg")) return viewBoxDe(arquivo);
  if (arquivo.endsWith(".webp")) return medidaWebp(arquivo);
  return null;
}

describe("o registro lido sem comentário (#657)", () => {
  // O defeito que isto fecha: o `logo:` escrito em comentário era lido como a
  // declaração da casa e tapava a de verdade, que vem depois. Não passava
  // defeito — as travas do arquivo órfão e da proporção ficavam vermelhas —,
  // mas a mensagem apontava para um arquivo que ninguém tinha declarado, e
  // quem tropeçasse ia procurar o arquivo antes de desconfiar do comentário.
  //
  // As provas abaixo plantam em texto de mentira, e a última planta no arquivo
  // de verdade: sem ela, um `semComentario` que devolvesse o texto inteiro
  // passaria em todas as outras pela via do "não havia o que tirar".

  it("não lê o `logo:` de um comentário de linha inteira", () => {
    const bloco = [
      "  {",
      '    // logo: "fantasma.webp"',
      '    logo: "real.webp",',
      "  },",
    ].join("\n");
    expect(semComentario(bloco)).not.toContain("fantasma.webp");
    expect(semComentario(bloco)).toContain('logo: "real.webp"');
  });

  it("não lê o `logo:` de um comentário de cauda", () => {
    // O caso que o molde de linha inteira deixa passar, e que este registro
    // produziria com facilidade: comentário de cauda já é convenção lá.
    const linha = '    logo: "real.webp", // logo: "fantasma.webp"';
    const limpo = semComentario(linha);
    expect(limpo).toContain('logo: "real.webp"');
    expect(limpo).not.toContain("fantasma.webp");
  });

  it("não lê o `logo:` de um comentário de bloco", () => {
    const bloco = '  {\n    /* logo: "fantasma.webp" */\n    logo: "real.webp",\n  },';
    expect(semComentario(bloco)).not.toContain("fantasma.webp");
    expect(semComentario(bloco)).toContain('logo: "real.webp"');
  });

  it("não corta a linha numa barra dupla que está dentro de string", () => {
    // Nenhuma string do registro tem endereço hoje, e por isso esta prova é a
    // que segura o conserto para o dia em que tiver: um corte cego comeria o
    // resto da linha e a leitura seguinte mediria meia declaração.
    const linha = '    site: "https://exemplo.test/a", // nota';
    const limpo = semComentario(linha);
    expect(limpo).toContain('"https://exemplo.test/a"');
    expect(limpo).not.toContain("nota");
  });

  it("aspa dentro de comentário não desalinha a declaração seguinte", () => {
    // O registro tem prosa com aspas ("ZEUS", na nota da 99play). Contar aspas
    // antes de saltar o comentário deixaria a string seguinte aberta, e tudo
    // depois dela viraria conteúdo de string.
    const bloco = '  {\n    // o letreiro diz "ZEUS"\n    logo: "real.webp",\n  },';
    expect(semComentario(bloco)).toContain('logo: "real.webp"');
  });

  it("tira comentário do arquivo de verdade sem comer a declaração", () => {
    const cru = readFileSync(FONTE, "utf8");
    const limpo = semComentario(cru);
    expect(limpo.length, "não tirou comentário nenhum").toBeLessThan(cru.length);
    expect(limpo, "comeu a declaração do registro junto").toContain(
      "const CASAS: Casa[] = ["
    );
    expect(limpo, "sobrou comentário de linha no texto limpo").not.toMatch(/^\s*\/\//m);
    expect(corpoDoRegistro(), "o corpo do registro veio vazio").toContain('nome: "');
  });
});

describe("o registro de casas e os arquivos em public/casas", () => {
  const declaradas = casasDeclaradas();
  /** As afirmações sobre arquivo só valem para quem declara arquivo. */
  const comLogo = declaradas.filter((c) => c.logo !== null);
  const noDisco = readdirSync(PASTA);

  it("a varredura achou o registro, e não um arquivo que mudou de forma", () => {
    // Controle positivo. Sem ele, um `const CASAS` renomeado ou uma indentação
    // diferente fariam todos os testes abaixo passarem sobre lista vazia.
    expect(declaradas.length).toBeGreaterThan(90);
    expect(comLogo.length).toBeGreaterThan(90);
    expect(noDisco.length).toBeGreaterThan(90);
  });

  it("toda logo declarada tem arquivo", () => {
    const presentes = new Set(noDisco);
    const faltando = comLogo.flatMap((c) =>
      [c.logo, c.logoCompacta]
        .filter((a): a is string => a !== null && !presentes.has(a))
        .map((a) => `${c.nome} → ${a}`)
    );
    expect(faltando).toEqual([]);
  });

  it("todo arquivo na pasta é declarado por alguma casa", () => {
    // O outro sentido. Arquivo que ninguém nomeia vai no deploy sem servir a
    // ninguém — e é o rastro de uma casa que saiu do registro pela metade.
    const nomeados = new Set(
      comLogo.flatMap((c) => [c.logo, c.logoCompacta].filter(Boolean))
    );
    const orfaos = noDisco.filter((a) => !nomeados.has(a));
    expect(orfaos).toEqual([]);
  });

  it("toda logo tem proporção declarada", () => {
    // Sem `logoRatio` a pílula reserva o espaço errado: a arte estica, ou sobra
    // um buraco ao lado dela.
    const semRatio = comLogo.filter((c) => !c.ratio).map((c) => c.nome);
    expect(semRatio).toEqual([]);
    const compactaSemRatio = comLogo
      .filter((c) => c.logoCompacta && !c.ratioCompacta)
      .map((c) => `${c.nome} (compacta)`);
    expect(compactaSemRatio).toEqual([]);
  });

  it("todo arquivo traz medida utilizável, em vetor ou em bitmap", () => {
    // Até 21/12/2026 esta trava exigia `.svg`, e estava certa enquanto todas
    // eram. Deixou de estar quando catorze casas entraram em `.webp`, porque
    // nenhuma delas publica arte vetorial em origem que se possa ler — foi
    // procurado, origem a origem, e a procura é que decidiu o formato.
    //
    // O que a trava guarda não mudou: é preciso saber a medida do arquivo,
    // porque a largura da pílula vem de `logoRatio`, por variável CSS, e não da
    // arte. Num SVG a medida é o `viewBox` — sem ele o Chrome ainda escala,
    // mas Safari e Firefox recortam. Numa WebP é o bloco do VP8X.
    //
    // Formato que não seja um dos dois reprova aqui em vez de passar calado:
    // `medidaDe` devolve `null` e o arquivo cai na lista.
    const ruins = noDisco.filter((a) => !medidaDe(a));
    expect(ruins, "arquivo de logo sem medida legível").toEqual([]);
  });

  it("as bitmaps são exatamente as casas sem vetor conhecido", () => {
    // Controle de contagem, e é o que impede o formato de escorregar: se
    // alguém acrescentar uma WebP por comodidade quando havia SVG, o número
    // muda e esta conta reprova. Catorze foi o que a busca por vetor devolveu
    // vazio em 21/12/2026, e a décima quinta é a Golbet, a 23/12/2026: o
    // logotipo que golbet.ai serve é ele próprio `.webp`, e é byte a byte o
    // arquivo que entrou aqui (#591). Não é bitmap por comodidade nem por
    // impedimento: é bitmap porque é o que a casa publica.
    //
    // A décima sexta e a décima sétima são a Bullsw e a Bota Ficha (#656), e
    // nelas a busca por vetor não foi feita: o formato é o que o dono do
    // projeto enviou. O número continua a reprovar na mesma, que é o que esta
    // trava faz — ela cobra que alguém olhe, não que a resposta seja a mesma.
    //
    // O número saiu do NOME deste teste de propósito: já esteve "catorze" e
    // esteve "quinze", e o nome é o único sítio onde o errar não reprova.
    const bitmaps = noDisco.filter((a) => a.endsWith(".webp")).sort();
    expect(bitmaps.length, "mudou o número de logos em bitmap").toBe(17);
    // Um a mais do que as casas com vetor, desde a #617: a arte compacta da
    // Cloudbet é um arquivo a mais na pasta, recortado do mesmo vetor. Arte
    // compacta é sempre vetor — sai de um recorte de `viewBox`, e recortar
    // bitmap daria outra coisa. O número saiu daqui para o lado direito da
    // asserção, que é o único sítio onde errá-lo reprova.
    expect(noDisco.length - bitmaps.length, "mudou o número de logos em vetor").toBe(118);
  });

  it("a proporção declarada é a do próprio arquivo", () => {
    // Sem tolerância, e de propósito: medi as 135 artes e **todas** batem
    // exatamente.
    // `logoRatio: 300 / 120` é a medida do arquivo transcrita à mão, não uma
    // medição independente — então qualquer diferença é erro de transcrição, e
    // uma margem só serviria para esconder.
    //
    // É a trava que pega o caso real: trocar o arquivo por uma versão nova com
    // outras proporções e esquecer o número daqui. A logo sai esticada, e nada
    // mais no projeto nota.
    const paresDeclarados = comLogo.flatMap((c) => [
      { nome: c.nome, arquivo: c.logo, ratio: c.ratio },
      { nome: `${c.nome} (compacta)`, arquivo: c.logoCompacta, ratio: c.ratioCompacta },
    ]);
    const divergentes = paresDeclarados.flatMap((c) => {
      if (!(c.ratio && c.arquivo)) return [];
      const medida = medidaDe(c.arquivo);
      if (!medida) return [`${c.nome}: ${c.arquivo} não deu medida nenhuma`];
      const declarado = c.ratio[0] / c.ratio[1];
      const real = medida[0] / medida[1];
      if (Math.abs(declarado - real) < 1e-9) return [];
      return [`${c.nome}: declarado ${declarado.toFixed(4)}, arquivo ${real.toFixed(4)}`];
    });
    expect(divergentes).toEqual([]);
  });

  /*
   * A arte compacta, e por que a contagem está escrita aqui (#617).
   *
   * São sete casas acima de 8:1, e **uma** tem arte compacta: a Cloudbet, a
   * única cujo símbolo se separa do letreiro. As outras seis são letreiro puro
   * e a arte tem de vir de fora.
   *
   * O número está escrito em vez de derivado de propósito. Derivá-lo do
   * registro faria a conta concordar consigo mesma, e o buraco que importa é
   * exatamente o silencioso: arte compacta que some num merge, ou seis que
   * nunca chegam. Quando as outras entrarem, este número sobe junto, à mão, e
   * quem o subir vê a frase de baixo.
   */
  it("uma das sete casas acima de 8:1 tem arte compacta, e falta seis", () => {
    const compactas = comLogo.filter((c) => c.logoCompacta).map((c) => c.nome);
    expect(compactas.sort(), "mudou quem tem arte compacta").toEqual(["Cloudbet"]);

    const largas = comLogo.filter((c) => c.ratio && c.ratio[0] / c.ratio[1] >= 8);
    expect(largas.length, "mudou quantas casas são 8:1 ou mais").toBe(7);
  });

  /*
   * Arte compacta que é RECORTE fica presa ao original (#617).
   *
   * A da Cloudbet é o mesmo arquivo com outro `viewBox` — o símbolo e o
   * letreiro partilham um único `path`, e separá-los é cortar a janela, não a
   * geometria. Isso deixa 70% do `d` fora da vista, e deixa também um risco:
   * recolorir a comprida não toca na compacta, e a bateria ficava verde com as
   * duas artes em cores diferentes.
   *
   * A trava prende as duas SÓ quando são de fato a mesma geometria. Arte
   * compacta que venha de fora — o ícone de aplicativo das outras seis casas —
   * tem `d` próprio, não casa com esta condição e fica de fora, que é o certo:
   * ali não há original de onde apodrecer.
   */
  it("arte compacta que é recorte não diverge do original", () => {
    const semViewport = (texto: string) =>
      texto.replace(/\s(?:viewBox|width|height)="[^"]*"/g, "");
    const doD = (texto: string) => /\sd="([^"]+)"/.exec(texto)?.[1] ?? null;

    const divergentes = comLogo.flatMap((c) => {
      if (!(c.logo && c.logoCompacta)) return [];
      const comprida = readFileSync(join(PASTA, c.logo), "utf8");
      const compacta = readFileSync(join(PASTA, c.logoCompacta), "utf8");
      // Geometria diferente quer dizer arte independente: não é recorte.
      if (doD(comprida) === null || doD(comprida) !== doD(compacta)) return [];
      if (semViewport(comprida) === semViewport(compacta)) return [];
      return [
        `${c.nome}: ${c.logoCompacta} tem o mesmo \`d\` de ${c.logo} mas diverge ` +
          "no resto — se a comprida mudou de cor, a compacta ficou para trás",
      ];
    });
    expect(divergentes).toEqual([]);
  });

  it("arte compacta cabe no teto de 64px à altura cheia", () => {
    // É o que a torna compacta, e não só menor. Abaixo de `sm:` a caixa está
    // presa ao teto de largura, então a arte só desenha à altura cheia se a
    // proporção couber em 64/15. A comprida da Cloudbet pede 12,1:1 e sai a
    // 5px; a compacta pede 2,06:1 e sai a 15.
    const TETO = 64;
    const ALTURA = 15;
    const largasDemais = comLogo.flatMap((c) => {
      if (!(c.logoCompacta && c.ratioCompacta)) return [];
      const razao = c.ratioCompacta[0] / c.ratioCompacta[1];
      if (razao <= TETO / ALTURA) return [];
      return [`${c.nome}: compacta a ${razao.toFixed(2)}:1, acima de ${TETO / ALTURA}:1`];
    });
    expect(largasDemais, "arte compacta que ainda não cabe").toEqual([]);

    // E tem de ser mais estreita do que a comprida, senão não serve para nada.
    const naoEncolhem = comLogo.flatMap((c) => {
      if (!(c.logoCompacta && c.ratioCompacta && c.ratio)) return [];
      const compacta = c.ratioCompacta[0] / c.ratioCompacta[1];
      const comprida = c.ratio[0] / c.ratio[1];
      if (compacta < comprida) return [];
      return [
        `${c.nome}: compacta ${compacta.toFixed(2)}:1 não é mais estreita que ${comprida.toFixed(2)}:1`,
      ];
    });
    expect(naoEncolhem).toEqual([]);
  });
});

describe("o índice de casas, e as grafias que chegam até ele (#163)", () => {
  it("duas entradas não reivindicam a mesma chave", () => {
    // `INDICE.set` sobrescreve calado: duas entradas na mesma chave e a segunda
    // ganha, sem aviso, sem teste vermelho. Como `chaveDeCasa` tira caixa e TODO
    // espaço, é mais fácil colidir do que parece — "Bet Pix" e "BetPix" são a
    // mesma chave, e um alias descuidado sequestra a logo de outra casa.
    const grafias = grafiasDeclaradas();

    // Controle positivo: se a varredura parar de casar, ela não passa calada.
    expect(grafias.length, "não li grafia nenhuma do registro").toBeGreaterThan(100);

    // A mesma entrada pode ter nome e alias na mesma chave de propósito — é o
    // caso de "Seu Bet"/"SeuBet" e de mais seis. Isso não é briga: a dona é a
    // mesma, e o segundo `set` escreve o mesmo valor. Briga é chave disputada
    // por entradas DIFERENTES, então o que se conta é a dona, não a grafia.
    const porChave = new Map<string, Map<string, string[]>>();
    for (const { grafia, dona } of grafias) {
      const chave = chaveDeCasa(grafia);
      const donas = porChave.get(chave) ?? new Map<string, string[]>();
      donas.set(dona, [...(donas.get(dona) ?? []), grafia]);
      porChave.set(chave, donas);
    }

    const brigando = [...porChave.entries()]
      .filter(([, donas]) => donas.size > 1)
      .map(
        ([chave, donas]) =>
          `${chave}: ${[...donas]
            .map(
              ([dona, grafias_]) =>
                `${dona} (${grafias_.map((g) => `"${g}"`).join(", ")})`
            )
            .join(" vs ")}`
      );

    expect(brigando, "duas casas disputam a mesma chave do índice").toEqual([]);
  });

  it("toda casa que o mock escreve resolve no registro", () => {
    // O mock é o que a suíte de tela inteira vê. Casa que ele escreve e o
    // registro não conhece sai sem logo e sem cor em todas as telas, e nenhum
    // teste de tela reprova — foi assim que a BetPix365 ficou meses sem arte.
    //
    // Produção não entra aqui de propósito: a planilha é dado vivo, e teste que
    // lê dado vivo fica vermelho por motivo que não é código. Quem cobra a
    // produção é o describe logo abaixo, contra a lista datilografada de
    // `casas-em-uso.ts` — e `npm run checar:casas` é quem põe a planilha ao
    // vivo nessa conta, à mão, fora do CI.
    const conhecidas = new Set(grafiasDeclaradas().map((g) => chaveDeCasa(g.grafia)));
    const doMock = [
      ...readFileSync(join("src", "lib", "data.ts"), "utf8").matchAll(/casa: "([^"]+)"/g),
    ].map((m) => m[1]);

    expect(doMock.length, "não li casa nenhuma do mock").toBeGreaterThan(5);

    const forasteiras = [
      ...new Set(doMock.filter((c) => !conhecidas.has(chaveDeCasa(c)))),
    ];
    expect(forasteiras, "o mock escreve casa que o registro não conhece").toEqual([]);
  });
});

/**
 * O vão entre o que a operação usa e o que o site sabe desenhar (#564).
 *
 * O registro diz quais casas têm pílula. `casas-em-uso.ts` diz quais a
 * operação de fato usa, datilografadas da planilha ao vivo. Cruzar as duas é
 * a única coisa que acusa a casa nova sem arte — porque a pílula de reserva
 * faz o certo em silêncio, e silêncio não vira teste vermelho sozinho.
 *
 * Em novembro e dezembro de 2026 entraram vinte e cinco casas de uma vez e
 * nada no repositório reclamou. A #411 fechou medindo isto à mão.
 *
 * ## Por que a lista é um arquivo, e não a planilha
 *
 * Está escrito no docblock de `casas-em-uso.ts`, e em resumo são duas razões:
 * teste que lê dado vivo fica vermelho por motivo que não é código, e teste
 * que lê a mesma fonte que o código confere o site contra ele mesmo. Quem
 * aproxima a lista da realidade é `npm run checar:casas`, rodado à mão.
 */
describe("as casas que a operação usa, contra o registro (#564)", () => {
  const chavesDoRegistro = () =>
    new Set(grafiasDeclaradas().map((g) => chaveDeCasa(g.grafia)));

  it("toda casa que a operação usa tem pílula", () => {
    const conhecidas = chavesDoRegistro();

    // Dois controles positivos, um de cada lado da comparação: cruzar lista
    // vazia com registro vazio dá zero forasteiras, e zero forasteiras é
    // exatamente o que esta trava chama de "tudo certo".
    expect(CASAS_EM_USO.length, "a lista de casas em uso veio vazia").toBeGreaterThan(80);
    expect(conhecidas.size, "não li grafia nenhuma do registro").toBeGreaterThan(100);

    const aceitas = new Set(SEM_PILULA_ACEITAS.map(chaveDeCasa));
    const semPilula = CASAS_EM_USO.filter(
      (c) => !conhecidas.has(chaveDeCasa(c.nome)) && !aceitas.has(chaveDeCasa(c.nome))
    ).map((c) => `${c.nome} (${c.apostas} apostas na medição)`);

    expect(
      semPilula,
      "casa em uso sem pílula: cadastre em BookieBadge.tsx, ou declare em SEM_PILULA_ACEITAS com motivo"
    ).toEqual([]);
  });

  it("a lista de exceções não guarda nome que a operação já não usa", () => {
    // Sem isto, `SEM_PILULA_ACEITAS` vira depósito: um nome que saiu da
    // operação fica lá a absolver coisa nenhuma, e quem ler acredita que há
    // exceção pendente quando não há.
    const emUso = new Set(CASAS_EM_USO.map((c) => chaveDeCasa(c.nome)));
    const orfas = SEM_PILULA_ACEITAS.filter((n) => !emUso.has(chaveDeCasa(n)));

    expect(orfas, "SEM_PILULA_ACEITAS absolve casa que não está em CASAS_EM_USO").toEqual(
      []
    );
  });

  it("a soma da lista bate com o total que foi medido", () => {
    // Não é afirmação sobre a planilha de hoje — é sobre a coerência interna
    // do arquivo. Quem acrescentar uma casa à mão, sem rodar a medição, deixa
    // os dois números em desacordo e esta trava diz isso em voz alta.
    const soma = CASAS_EM_USO.reduce((total, c) => total + c.apostas, 0);

    expect(
      soma,
      `a lista soma ${soma} apostas e APOSTAS_MEDIDAS diz ${APOSTAS_MEDIDAS}: rode npm run checar:casas`
    ).toBe(APOSTAS_MEDIDAS);
  });

  it("nenhuma grafia aparece duas vezes na lista", () => {
    // Grafias DIFERENTES da mesma casa são de propósito ("Br365" e "BR365"
    // estão as duas na planilha). O que não pode é a mesma grafia repetida:
    // isso é erro de transcrição, e faz a soma de apostas mentir.
    const vistas = new Map<string, number>();
    for (const c of CASAS_EM_USO) vistas.set(c.nome, (vistas.get(c.nome) ?? 0) + 1);
    const repetidas = [...vistas].filter(([, q]) => q > 1).map(([nome]) => nome);

    expect(repetidas, "a mesma grafia está duas vezes em CASAS_EM_USO").toEqual([]);
  });
});

/**
 * As duas superfícies de texto da pílula de casa SEM arquivo de logo.
 *
 * Até a #553 as 103 casas tinham logo, e a pílula desenhava uma imagem: o que
 * precisava de contraste era a arte contra o `bg`, e isso se mede renderizando.
 * Entrada sem `logo` desenha outra coisa — iniciais num círculo e o nome ao
 * lado — e aí são dois textos, que se medem com aritmética:
 *
 *   1. o NOME, 10,5px bold, em `fg` sobre `bg`;
 *   2. as INICIAIS, 8,5px black, em `fg` sobre o círculo, que o componente
 *      pinta de `rgba(255,255,255,0.22)` POR CIMA do `bg`.
 *
 * A segunda é a apertada, e foi a surpresa da #553: 22% de branco clareia o
 * fundo, e com `fg` branco o contraste CAI. O lilás da Vupi passa o nome a 5,0 e
 * reprova as iniciais a 3,4; o laranja da Warrior, 4,8 e 3,6. Fundo que serve a
 * uma logo não serve a um monograma — e nada dizia isso antes desta trava.
 *
 * Ambas são texto pequeno (abaixo de 14px), então o chão é 4,5:1 nas duas.
 *
 * ## Por que esta conta existe duas vezes no projeto
 *
 * A outra é `textosSemContraste`, em `e2e/ajudantes.ts`, que roda DENTRO do
 * navegador e mede o que a tela realmente pintou, camadas de alfa incluídas.
 * Ela cobre estas pílulas desde que o mock passou a escrever casa sem logo.
 *
 * Duas contas não é desperdício: é o controle. Esta aqui cobre TODAS as
 * entradas sem logo, inclusive as que nenhuma tela mostra, e é instantânea;
 * aquela prova que a aritmética daqui bate com o que o Chromium compõe. Uma
 * cópia só da fórmula poderia estar errada e verde ao mesmo tempo — foi o que
 * a #559 aprendeu medindo a mesma logo com três réguas diferentes.
 */
describe("a pílula de monograma, para casa sem arquivo de logo (#553)", () => {
  /**
   * Luminância relativa, WCAG 2.x — a mesma fórmula do ajudante do e2e.
   *
   * Cópia, e não o `razaoDeContraste` que este arquivo importa no topo: a
   * conta aqui é sobre RGB já composto, que aquela API não aceita, e medir o
   * módulo com a conta do módulo não mediria nada. O docblock de
   * `src/lib/contraste.ts` enumera as cópias todas e o motivo de cada uma, e
   * `contraste.test.ts` reprova se esta sair da lista sem avisar (#582).
   */
  function luz([r, g, b]: number[]): number {
    const canal = (v: number) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
  }

  function contraste(a: number[], b: number[]): number {
    const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  }

  const rgb = (hex: string): number[] =>
    [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));

  /** `rgba(255,255,255,0.22)` composto sobre uma cor opaca. */
  const clareado = (hex: string): number[] =>
    rgb(hex).map((c) => Math.round(0.22 * 255 + 0.78 * c));

  const entradas = casasDeclaradas();

  it("a varredura leu o registro inteiro, e não só as entradas com logo", () => {
    // Controle positivo, e é ele que importa aqui: até a #553 o `casasDeclaradas`
    // DESCARTAVA quem não tem logo, que é exatamente quem esta trava precisa
    // ver — e com isso a 99play saía como casa desconhecida do registro. Se o
    // descarte voltar, esta conta reprova em vez de passar sobre lista menor.
    // O mesmo corpo que a varredura lê, e pelo mesmo caminho: contar `nome: "`
    // no texto CRU enquanto a varredura lê o texto sem comentário faria esta
    // conta reprovar por um `nome: "` escrito em prosa, que não perdeu entrada
    // nenhuma. Os dois lados têm de olhar para o mesmo texto (#657).
    const corpo = corpoDoRegistro();
    const quantosNomes = [...corpo.matchAll(/nome: "/g)].length;
    expect(quantosNomes, "o registro veio vazio").toBeGreaterThan(100);
    expect(entradas.length, "a varredura perdeu entradas pelo caminho").toBe(
      quantosNomes
    );
  });

  it("o registro não tem hoje nenhuma casa de monograma, e isso fica dito", () => {
    // Esta conta existe porque a trava abaixo ficou SEM NINGUÉM em 21/12/2026,
    // quando as treze casas de monograma receberam arte. Uma lista vazia passa
    // por vazia, não por certa: sem esta linha, a próxima casa sem arquivo
    // entrava com o contraste por medir e nada reprovava.
    //
    // Quando esta conta reprovar, é porque entrou casa sem `logo`. Não é para
    // trocar o número e seguir: é para medir as DUAS superfícies dela — o nome
    // sobre o `bg`, e as iniciais sobre o círculo branco a 22% composto por
    // cima do `bg`, que é a mais apertada — e só depois acertar o número.
    const semLogo = entradas.filter((c) => c.logo === null).map((c) => c.nome);
    expect(semLogo, "entrou casa sem arte: medir as duas superfícies").toEqual([]);
  });

  it("nome e iniciais passam em 4,5:1 em toda casa sem logo", () => {
    const reprovadas = entradas
      .filter((c) => c.logo === null)
      .flatMap((c) => {
        const nome = contraste(rgb(c.fg), rgb(c.bg));
        const iniciais = contraste(rgb(c.fg), clareado(c.bg));
        if (nome >= 4.5 && iniciais >= 4.5) return [];
        return [
          `${c.nome} (${c.bg} / ${c.fg}): nome ${nome.toFixed(2)}, iniciais ${iniciais.toFixed(2)}`,
        ];
      });
    expect(reprovadas, "pílula de monograma abaixo do chão de contraste").toEqual([]);
  });
});

/**
 * Quem leva contorno no tema claro, e por que o teto cai onde cai (#568).
 *
 * O espelho da #566. Lá o problema era no escuro, e são 57 das 134 abaixo de
 * 1,3:1 contra o cartão — tantas que o contorno virou incondicional. Aqui são
 * nove, porque marca de identidade branca não tem para onde escurecer: o `bg`
 * do registro escurece até a arte passar de 4,5:1, e quatro casas param em
 * `#FFFFFF`, que sobre cartão branco dá 1,00.
 *
 * A lista de nomes abaixo existe para a mudança ser **visível na revisão**: ela
 * não decide nada — quem decide é `precisaDeContornoNoClaro` — mas casa nova de
 * marca branca reprova aqui, e quem atualizar a lista vai olhar a pílula.
 *
 * As duas travas de margem são o que impede isto de virar linha arbitrária no
 * meio de uma distribuição contínua. Elas medem o degrau em vez de o prometer.
 */
describe("o contorno da pílula no tema claro (#568)", () => {
  const entradas = casasDeclaradas();
  const comContorno = entradas.filter((c) => precisaDeContornoNoClaro(c.bg));

  /** Um token de cor do bloco de tema pedido, lido do globals.css. */
  function tokenDoTema(nome: string, tema: "claro" | "escuro"): string {
    const css = readFileSync(join("src", "app", "globals.css"), "utf8");
    const corte = css.indexOf(':root[data-tema="escuro"]');
    const bloco = tema === "claro" ? css.slice(0, corte) : css.slice(corte);
    const achado = new RegExp(`--${nome}:\\s*(#[0-9A-Fa-f]{6})\\s*;`).exec(bloco);
    if (!achado) throw new Error(`--${nome} não está no bloco ${tema} como hexadecimal`);
    return achado[1].toUpperCase();
  }

  it("a varredura achou o registro inteiro", () => {
    // Controle positivo: lista vazia faria toda asserção abaixo passar sobre
    // nada, e a de baixo é uma igualdade com `[]` do lado direito.
    expect(entradas.length, "o registro veio vazio").toBeGreaterThan(100);
  });

  it("são estas as casas que a medida recorta", () => {
    expect(comContorno.map((c) => c.nome).sort()).toEqual([
      "Aposta Ganha",
      "B2X",
      "BetRebels",
      "Betfast",
      "Bravo",
      "Futamina",
      "KTO",
      "King Panda",
      "Vbet",
    ]);
  });

  it("o teto cai num degrau, com folga dos dois lados", () => {
    const cartao = tokenDoTema("bg-card", "claro");
    const razoes = entradas
      .map((c) => ({ nome: c.nome, razao: razaoDeContraste(c.bg, cartao) }))
      .sort((a, b) => a.razao - b.razao);

    const dentro = razoes.filter((r) => r.razao < TETO_DO_CONTORNO);
    const fora = razoes.filter((r) => r.razao >= TETO_DO_CONTORNO);
    expect(dentro.length, "ninguém de dentro").toBeGreaterThan(0);
    expect(fora.length, "ninguém de fora").toBeGreaterThan(0);

    const ultimaDeDentro = dentro[dentro.length - 1];
    const primeiraDeFora = fora[0];

    // O degrau medido em 22/12/2026: Futamina a 1,15 e Vai de Bet a 1,61.
    // Qualquer teto entre 1,2 e 1,6 recorta o mesmo grupo, então o que a
    // constante escolhe é o rótulo e não a fronteira. Um décimo de folga de
    // cada lado é o que sustenta essa frase.
    expect(
      TETO_DO_CONTORNO - ultimaDeDentro.razao,
      `${ultimaDeDentro.nome} está a ${ultimaDeDentro.razao.toFixed(2)}, colada no teto por baixo`
    ).toBeGreaterThan(0.1);
    expect(
      primeiraDeFora.razao - TETO_DO_CONTORNO,
      `${primeiraDeFora.nome} está a ${primeiraDeFora.razao.toFixed(2)}, colada no teto por cima`
    ).toBeGreaterThan(0.1);
  });

  it("as duas folgas são maiores que a diferença entre as superfícies claras", () => {
    // Medir contra `--bg-card` e não contra `--bg-soft` é uma simplificação:
    // a pílula se apoia nas duas. Esta é a asserção que a sustenta — enquanto
    // o degrau for maior que o espalhamento das superfícies, a escolha entre
    // elas não tem como mover casa nenhuma de lado. Se um dia mover, reprova
    // aqui em vez de mudar a tela em silêncio.
    const cartao = tokenDoTema("bg-card", "claro");
    const soft = tokenDoTema("bg-soft", "claro");
    const espalhamento = razaoDeContraste(cartao, soft) - 1;

    const porSoft = new Set(
      entradas
        .filter((c) => razaoDeContraste(c.bg, soft) < TETO_DO_CONTORNO)
        .map((c) => c.nome)
    );
    const porCartao = new Set(comContorno.map((c) => c.nome));
    expect(espalhamento).toBeLessThan(0.1);
    expect(
      [...porSoft].sort(),
      "a superfície escolhida mudou quem leva contorno"
    ).toEqual([...porCartao].sort());
  });

  it("no escuro o mesmo teto pega a maior parte do registro, e por isso lá é incondicional", () => {
    // Sustenta a assimetria que `contraste.ts` documenta: no claro o contorno é
    // exceção (9 de 134) e no escuro é o caso comum. Com os dois números medidos,
    // "o escuro é incondicional" para de ser gosto e passa a ser conta.
    const cartaoEscuro = tokenDoTema("bg-card", "escuro");
    const abaixoNoEscuro = entradas.filter(
      (c) => razaoDeContraste(c.bg, cartaoEscuro) < TETO_DO_CONTORNO
    );
    expect(abaixoNoEscuro.length).toBeGreaterThan(entradas.length / 3);
    expect(comContorno.length).toBeLessThan(entradas.length / 10);
  });

  it("os dois ramos do componente ligam o contorno", () => {
    // A conta estar certa não serve de nada se ninguém a lê. Quem prova de
    // verdade é `e2e/tema.spec.ts`, na tela; isto aqui pega o caso que ele não
    // alcança — a pílula neutra, que não aparece em dado nenhum da suíte.
    // Sem comentário, como as outras leituras deste arquivo: estas duas
    // afirmações são sobre CÓDIGO, e o docblock do componente é livre de citar
    // o mesmo trecho em prosa sem que isso conte como o ramo existir (#657).
    const fonte = semComentario(readFileSync(FONTE, "utf8"));
    expect(fonte, "a pílula de casa cadastrada não consulta a medida").toContain(
      "CONTORNO_NO_CLARO.has(casa) ? CONTORNO :"
    );
    // Como regex porque o Biome recusa `${...}` dentro de string comum, e o que
    // se procura aqui é exatamente o texto de um template do componente.
    expect(fonte, "a pílula neutra de reserva perdeu o contorno").toMatch(
      /\$\{BASE\} \$\{CONTORNO\} bg-\[var\(--bg-tinted\)\]/
    );
  });
});
