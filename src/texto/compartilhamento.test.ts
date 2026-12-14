import { IDIOMA_PADRAO } from "@/lib/caminhos";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FACES_DA_IMAGEM } from "@/lib/fontes";
import { textoDoCompartilhamento } from "./compartilhamento";

/**
 * A trava da imagem de compartilhamento (#127).
 *
 * O `alt` foi medido: o Next o publica em `og:image:alt`, e o retrato o leu do
 * `<head>` das seis telas. Os outros quatro são desenhados **em pixel** pelo
 * Satori — não há texto no documento para ler —, e a prova de que não mudaram
 * é outra: o PNG saiu byte a byte igual antes e depois, 44 478 bytes com o
 * mesmo resumo SHA-256.
 */

const T = textoDoCompartilhamento(IDIOMA_PADRAO);

describe("texto da imagem de compartilhamento", () => {
  it("o texto alternativo é o que vai ao og:image:alt", () => {
    expect(T.alt).toBe("GeogeTips — sports betting analysis and results");
  });

  it("o rodapé resume o site numa frase", () => {
    expect(T.rodape).toBe(
      "Recording, analysis and bankroll control — on data, not hunches."
    );
  });

  it("os rótulos das métricas vêm em caixa alta de verdade", () => {
    // E não por CSS, como os equivalentes do Painel: no desenho da imagem não
    // há `text-transform` em que confiar, então a caixa é do texto. Quem
    // traduzir precisa manter isso.
    expect(T.metricas.apostas).toBe("BETS");
    expect(T.metricas.acerto).toBe("WIN RATE");
    expect(T.metricas.resultado).toBe("RESULT");
    for (const rotulo of Object.values(T.metricas)) {
      expect(rotulo).toBe(rotulo.toUpperCase());
    }
  });

  it("os dois travessões são travessão, e não hífen", () => {
    // O recorte da fonte é feito a partir destas entradas: um hífen aqui
    // entraria no pedido ao Google e o travessão sairia sem desenho.
    expect(T.alt).toContain("—");
    expect(T.rodape).toContain("—");
  });
});

/**
 * O guarda do recorte de fonte, que lê o código do gerador.
 *
 * É o único defeito desta tela que nenhum teste de saída pega: o PNG sai, o
 * tipo é `image/png`, o tamanho passa do mínimo — e um glifo falta. Só se
 * descobre quando alguém cola o link num grupo.
 *
 * O perigo é concreto e está escrito no docblock de `hero`, em `home.ts`: são
 * **duas** chamadas de fonte, uma por face, e cada uma recebe a sua metade do
 * título. Apontar as duas para a mesma metade, ou juntar as duas numa string,
 * tira o "m" de "maths" do desenho da itálica.
 *
 * Ler o código é o que `lib/padroes.test.ts` já faz para proteger a fronteira
 * da planilha, pelo mesmo motivo: a regra é sobre a **forma** do código, e não
 * sobre um valor que dê para chamar.
 */
describe("o recorte da fonte da imagem", () => {
  const codigo = readFileSync("src/app/opengraph-image.tsx", "utf8");

  it("as duas metades do título vêm do dicionário da home", () => {
    expect(codigo).toContain("const TITULO_1 = HERO.primeira;");
    expect(codigo).toContain("const TITULO_2 = HERO.segunda;");
  });

  it("a serif é pedida em duas chamadas, e cada uma leva a sua metade", () => {
    // A romana leva a marca junto, porque o "GeogeTips" do topo da imagem é
    // desenhado na mesma face.
    expect(codigo).toMatch(
      /carregarFonte\(\s*"DM\+Serif\+Display",\s*`GeogeTips\$\{TITULO_1\}`\s*\)/
    );
    expect(codigo).toMatch(
      /carregarFonte\(\s*"DM\+Serif\+Display:ital@1",\s*TITULO_2\s*\)/
    );
  });

  it("o recorte da Inter leva tudo que ela desenha, rodapé incluído", () => {
    // O outro lado do recorte, e o buraco que a bateria da #151 achou: sem
    // guarda, tirar o `RODAPE` da conta passava despercebido. Ele importa
    // justamente no caso que ninguém olha — a imagem **sem números**, que o
    // site mostra quando a planilha não tem aposta. Ali `metricas` é vazio, o
    // recorte vira string vazia, e a única frase da imagem sai na fonte
    // genérica.
    const linha = codigo.match(/const textoInter = .*/)?.[0] ?? "";
    expect(linha).toContain("metricas");
    expect(linha).toContain("RODAPE");
    expect(codigo).toMatch(/carregarFonte\(\s*"Inter:wght@700",\s*textoInter\s*\)/);
    expect(codigo).toMatch(/carregarFonte\(\s*"Inter:wght@600",\s*textoInter\s*\)/);
  });

  it("nenhuma das duas chamadas recebe a metade da outra", () => {
    // O engano que este arquivo existe para pegar: copiar a linha de cima e
    // esquecer de trocar a variável.
    const chamadas = [...codigo.matchAll(/carregarFonte\([^)]*\)/g)].map((m) => m[0]);
    const comTitulo = chamadas.filter((c) => c.includes("TITULO_"));
    expect(comTitulo).toHaveLength(2);
    expect(comTitulo.filter((c) => c.includes("TITULO_1"))).toHaveLength(1);
    expect(comTitulo.filter((c) => c.includes("TITULO_2"))).toHaveLength(1);
  });
});

/**
 * O guarda da fonte de recurso (#184).
 *
 * A lista de fontes do Satori não pode sair vazia: era assim que uma rede
 * lenta derrubava o build inteiro, e não só a imagem. `src/lib/fontes.test.ts`
 * prende a regra; o que falta prender é a **fiação**, que é o que este arquivo
 * sabe ler.
 *
 * Duas coisas podem desfazer o conserto sem que nenhum teste de valor perceba:
 * alguém volta a montar a lista à mão no gerador, ou alguém troca a ordem das
 * quatro buscas sem trocar `FACES_DA_IMAGEM` — e aí cada face recebe os bytes
 * da vizinha, o que sai como desenho errado, não como erro.
 */
describe("a fonte de recurso da imagem", () => {
  const codigo = readFileSync("src/app/opengraph-image.tsx", "utf8");
  // Sem comentário, para a varredura não tropeçar na própria documentação: o
  // docblock do gerador **cita** `import.meta.url` para contar por que aquela
  // forma foi abandonada. Mesmo motivo de `codigoSemComentario`, em
  // `lib/padroes.test.ts` e `texto/forma.test.ts`.
  const semComentario = codigo
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^[ \t]*\/\/.*$/gm, "");

  it("a lista de fontes é montada pela regra, e não à mão no gerador", () => {
    expect(codigo).toContain("fontesDaImagem(buscadas, recurso)");
    // A montagem antiga filtrava nulos e podia chegar vazia ao Satori.
    expect(codigo).not.toContain(".filter((f) => f !== null)");
  });

  it("a fonte de recurso vem do disco, e não da rede", () => {
    // Lida de `public/`, com `readFile`. A forma que a documentação do Next
    // mostra — `fetch(new URL(..., import.meta.url))` — foi tentada e falha
    // na prerenderização: o Next vira o arquivo num endereço do site e o
    // `fetch` não tem base para resolvê-lo.
    expect(codigo).toContain('path.join(process.cwd(), "public", "fontes"');
    expect(codigo).toContain("await readFile(caminho)");
    expect(semComentario).not.toContain("import.meta.url");
  });

  it("a ordem das quatro buscas é a mesma de FACES_DA_IMAGEM", () => {
    // O casamento é por posição. Esta é a metade que lê o gerador; a outra
    // está em `lib/fontes.test.ts`, que lê a tabela.
    const ordem = [...codigo.matchAll(/carregarFonte\(\s*"([^"]+)"/g)].map((m) => m[1]);
    expect(ordem).toEqual([
      "DM+Serif+Display",
      "DM+Serif+Display:ital@1",
      "Inter:wght@700",
      "Inter:wght@600",
    ]);
    expect(ordem.map((f) => f.split(":")[0].replace(/\+/g, " "))).toEqual(
      FACES_DA_IMAGEM.map((f) => f.name)
    );
  });

  it("o teto da busca cabe no que a rede já levou", () => {
    // Medido: 10 106 ms numa tarde ruim. Cinco segundos não cobriam.
    const tetos = [...codigo.matchAll(/AbortSignal\.timeout\((\d+)\)/g)].map((m) =>
      Number(m[1])
    );
    expect(tetos.length).toBeGreaterThan(0);
    for (const t of tetos) expect(t).toBeGreaterThanOrEqual(10106);
  });
});
