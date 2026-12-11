import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * As quatro afirmações que o registro de casas faz sobre arquivos no disco.
 *
 * `CASAS`, em `BookieBadge.tsx`, declara para cada casa um nome de arquivo em
 * `public/casas` e a proporção da arte dentro dele. São afirmações sobre uma
 * realidade fora do código, e até a #319 nada comparava os dois lados.
 *
 * O que acontecia sem isto: o `<img>` quebra, o `alt` fica vazio (é `""` de
 * propósito, porque a pílula já diz o nome ao lado), e **a pílula sai do mesmo
 * tamanho** — a largura vem de `logoRatio` em estilo inline, não da arte. Some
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
 */
const FONTE = join("src", "components", "BookieBadge.tsx");
const PASTA = join("public", "casas");

/** Uma casa, do jeito que o texto do arquivo a entrega. */
interface CasaLida {
  nome: string;
  logo: string;
  /** Largura e altura escritas em `logoRatio: L / A`. */
  ratio: [number, number] | null;
}

function casasDeclaradas(): CasaLida[] {
  const fonte = readFileSync(FONTE, "utf8");
  const abre = fonte.indexOf("const CASAS: Casa[] = [");
  if (abre < 0) return [];
  const corpo = fonte.slice(abre, fonte.indexOf("\n];", abre));

  // As entradas começam na coluna 2, que é o que o Biome garante aqui. O
  // primeiro pedaço é o cabeçalho da declaração, por isso o `slice(1)`.
  return corpo
    .split("\n  {")
    .slice(1)
    .flatMap((bloco) => {
      const nome = /nome: "([^"]+)"/.exec(bloco);
      const logo = /logo: "([^"]+)"/.exec(bloco);
      if (!(nome && logo)) return [];
      const r = /logoRatio: ([\d.]+) \/ ([\d.]+)/.exec(bloco);
      return [
        {
          nome: nome[1],
          logo: logo[1],
          ratio: r ? ([Number(r[1]), Number(r[2])] as [number, number]) : null,
        },
      ];
    });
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

describe("o registro de casas e os arquivos em public/casas", () => {
  const declaradas = casasDeclaradas();
  const noDisco = readdirSync(PASTA);

  it("a varredura achou o registro, e não um arquivo que mudou de forma", () => {
    // Controle positivo. Sem ele, um `const CASAS` renomeado ou uma indentação
    // diferente fariam todos os testes abaixo passarem sobre lista vazia.
    expect(declaradas.length).toBeGreaterThan(90);
    expect(noDisco.length).toBeGreaterThan(90);
  });

  it("toda logo declarada tem arquivo", () => {
    const presentes = new Set(noDisco);
    const faltando = declaradas
      .filter((c) => !presentes.has(c.logo))
      .map((c) => `${c.nome} → ${c.logo}`);
    expect(faltando).toEqual([]);
  });

  it("todo arquivo na pasta é declarado por alguma casa", () => {
    // O outro sentido. Arquivo que ninguém nomeia vai no deploy sem servir a
    // ninguém — e é o rastro de uma casa que saiu do registro pela metade.
    const nomeados = new Set(declaradas.map((c) => c.logo));
    const orfaos = noDisco.filter((a) => !nomeados.has(a));
    expect(orfaos).toEqual([]);
  });

  it("toda logo tem proporção declarada", () => {
    // Sem `logoRatio` a pílula reserva o espaço errado: a arte estica, ou sobra
    // um buraco ao lado dela.
    const semRatio = declaradas.filter((c) => !c.ratio).map((c) => c.nome);
    expect(semRatio).toEqual([]);
  });

  it("todo arquivo é SVG com viewBox utilizável", () => {
    // O docblock de `Casa.logo` afirma as duas coisas: SVG de preferência, e
    // "todo arquivo precisa de viewBox — sem ele o Chrome ainda escala, mas
    // Safari e Firefox recortam a arte". Afirmação sobre arquivo, agora conferida.
    const ruins = noDisco.filter((a) => !a.endsWith(".svg") || !viewBoxDe(a));
    expect(ruins).toEqual([]);
  });

  it("a proporção declarada é a do viewBox do próprio arquivo", () => {
    // Sem tolerância, e de propósito: medi as 99 e **todas** batem exatamente.
    // `logoRatio: 300 / 120` é o viewBox transcrito à mão, não uma medição
    // independente — então qualquer diferença é erro de transcrição, e uma
    // margem só serviria para esconder.
    //
    // É a trava que pega o caso real: trocar o arquivo por uma versão nova com
    // outras proporções e esquecer o número daqui. A logo sai esticada, e nada
    // mais no projeto nota.
    const divergentes = declaradas.flatMap((c) => {
      if (!c.ratio) return [];
      const vb = viewBoxDe(c.logo);
      if (!vb) return [];
      const declarado = c.ratio[0] / c.ratio[1];
      const real = vb[0] / vb[1];
      if (Math.abs(declarado - real) < 1e-9) return [];
      return [`${c.nome}: declarado ${declarado.toFixed(4)}, viewBox ${real.toFixed(4)}`];
    });
    expect(divergentes).toEqual([]);
  });
});
