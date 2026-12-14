import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import sitemap from "../app/sitemap";
import { caminho, CHAVES_DE_ROTA, IDIOMAS } from "../lib/caminhos";
import { SITE_URL } from "../lib/constants";

/**
 * Rota linkada na moldura está no sitemap, e vice-versa.
 *
 * Era a #317. `LINKS` em `src/components/Footer.tsx` e `PAGINAS` em
 * `src/app/sitemap.ts` são duas listas datilografadas sobre o mesmo conjunto de
 * rotas, e **nada as tocava**: `grep -rn "Footer.tsx"` em fonte rastreada dá
 * dois acertos, e os dois são prosa de docblock.
 *
 * As duas pontas erradas doem de maneiras diferentes:
 *
 * - **Linkada e fora do sitemap**: um rastreador acha a página por toda rota do
 *   site e não a acha no sitemap. É literalmente o que o docblock de
 *   `sitemap.ts` diz que seria pior — e foi o argumento que pôs os dois
 *   documentos lá na #312.
 * - **No sitemap e sem link**: o buscador recebe o endereço e o visitante não
 *   tem como chegar. Página órfã com canônico e `hreflang`.
 *
 * ## "Linkada na moldura" é rodapé ∪ menu
 *
 * Não só o rodapé. A home está no menu e não no rodapé — e deve estar só lá, o
 * logotipo já leva para casa. Comparar contra o rodapé sozinho obrigaria uma
 * exceção datilografada para a home, que é o tipo de lista que este projeto
 * desconfia. Com a união, medido, o diferencial é vazio nos dois sentidos: a
 * trava nasce verde sem exceção nenhuma.
 *
 * ## O que esta trava não vê, e por que está bem assim
 *
 * Os dois lados passam por `caminho()`, então um slug errado **se cancela**: o
 * rodapé escreveria o mesmo endereço errado que o sitemap, e a comparação
 * passaria. É aceitável aqui porque o que se compara é a **chave**, não o
 * endereço — e o slug de cada chave já está preso, datilografado, em
 * `src/lib/caminhos.test.ts` e em `src/texto/rotas.test.ts`. Sem este parágrafo
 * a trava pareceria cometer o erro que `rotas.test.ts` proíbe.
 *
 * Também não vê `href` montado por fora de `caminho()`: um literal
 * `href: "/en/terms"` no rodapé não entrega chave nenhuma, e é por isso que o
 * controle positivo cobra `naoLidos` vazio em vez de só contar o que achou.
 *
 * O arquivo é lido como **texto**, e não importado, porque `tsconfig.json` tem
 * `jsx: "preserve"` e o vitest não parseia `.tsx` — o mesmo motivo que
 * `src/components/BookieBadge.test.ts` registra.
 */

/**
 * Uma lista de links de uma moldura, pela chave de rota de cada entrada.
 *
 * ## Por linha, e não por bloco `{` — a #13 mostrou por quê
 *
 * A primeira versão recortava o corpo da lista por `"\n  {"`, ou seja, só via
 * entrada que começava com chave de abrir. A #13 acrescentou às duas molduras
 * uma entrada **condicional**:
 *
 * ```ts
 * ...(MOSTRAR_PRODUTOS ? [{ label: T.rotas.produtos, href: caminho("produtos") }] : []),
 * ```
 *
 * Ela começa com `...`, então não virava bloco: a chave `produtos` **não
 * aparecia** em `chaves` e a linha **não aparecia** em `naoLidos`. Medido, com
 * o código da própria trava: as duas molduras devolviam a lista antiga e
 * `naoLidos` vazio. A rota ficava linkada no site e invisível para a única
 * trava que compara moldura com sitemap — e um controle positivo que mede
 * `naoLidos` não pega isso, porque o que escapou não foi lido errado: não foi
 * lido.
 *
 * Agora a varredura é por **linha**, e o que a torna honesta é o outro lado:
 * toda linha que escreve `label:` tem de entregar uma chave. Entrada em formato
 * novo que esta função não saiba ler entra em `naoLidos` em vez de sumir.
 *
 * ## Condicional é categoria, não exceção
 *
 * A entrada espalhada por condição não é "linkada" no sentido que esta trava
 * cobra: em produção a bandeira está desligada, o item não entra no pacote e
 * não há link nenhum. Então ela sai em lista própria, e tem asserção própria
 * logo abaixo — a que cobra o contrário: rota atrás de bandeira **não** pode
 * estar no sitemap, porque pede para não ser indexada.
 *
 * Reconhecida pelo `...` e não pelo nome da bandeira, de propósito: a segunda
 * tela atrás de bandeira vai ter outra variável, e casar pelo nome faria esta
 * trava recomeçar a não ver.
 */
/**
 * O que faz uma linha **parecer** entrada de moldura (#394).
 *
 * A versão anterior perguntava só por `label:`, e com isso uma entrada
 * espalhada de constante nomeada — `...EXTRA,` — não caía em lista nenhuma:
 * sem `caminho(` para dar chave e sem `label:` para ser notada, ela era
 * descartada em silêncio. Medido: o rodapé passava a linkar `/en/calculator`,
 * rota que fica fora do sitemap de propósito, e esta trava ficava verde.
 *
 * Era o mesmo buraco que a #13 fechou na varredura por bloco, de volta com
 * outra forma na reescrita feita para fechá-lo — e o docblock daqui afirmava
 * imunidade que o código não tinha, que é pior que não ter trava.
 *
 * Agora são três sinais, e qualquer um deles obriga a linha a entregar chave:
 * `label:`, `href:` e o `...` de espalhamento. Linha de estrutura (`{`, `},`),
 * comentário e linha em branco continuam fora, porque não carregam sinal.
 */
const SINAL_DE_ENTRADA = /label:|href:|^\s*\.\.\./;

/**
 * Classifica as entradas de uma lista de moldura. Pura de propósito: recebe o
 * texto em vez de ler o disco, para que os testes logo abaixo possam
 * fabricar entrada de qualquer formato. Antes do #394 a lógica morava dentro
 * do leitor de arquivo, e só fabricação à mão no `Footer.tsx` a alcançava —
 * então o buraco que ela tinha não podia ser provado por teste.
 */
function classificarEntradas(fonte: string, abridor: string, onde: string) {
  const inicio = fonte.indexOf(abridor);
  if (inicio < 0)
    return {
      chaves: [] as string[],
      condicionais: [] as string[],
      naoLidos: [`${abridor} não existe em ${onde}`],
    };

  const corpo = fonte.slice(inicio + abridor.length, fonte.indexOf("\n];", inicio));

  const chaves: string[] = [];
  const condicionais: string[] = [];
  const naoLidos: string[] = [];
  for (const linha of corpo.split("\n")) {
    const achado = linha.match(/caminho\("([^"]+)"\)/);
    if (achado) {
      // `...` no início da entrada é a marca de que ela só existe com a
      // bandeira ligada. `trimStart` porque o recuo varia com o aninhamento.
      if (linha.trimStart().startsWith("...")) condicionais.push(achado[1]);
      else chaves.push(achado[1]);
      continue;
    }
    if (SINAL_DE_ENTRADA.test(linha)) naoLidos.push(`${onde}: ${linha.trim()}`);
  }
  return { chaves, condicionais, naoLidos };
}

function chavesLigadas(arquivo: string, abridor: string) {
  return classificarEntradas(readFileSync(arquivo, "utf8"), abridor, arquivo);
}

/** A chave de cada endereço que `caminho()` sabe montar, nos dois sentidos. */
function chaveDoEndereco(): Map<string, string> {
  return new Map(
    IDIOMAS.flatMap((idioma) =>
      CHAVES_DE_ROTA.map((chave) => [caminho(chave, idioma), chave] as const)
    )
  );
}

describe("o classificador de entradas, com entrada fabricada", () => {
  // Estes testes existem porque a fabricação à mão no `Footer.tsx` é a única
  // forma de alcançar os furos do classificador, e ela não fica no
  // repositório — então o furo volta no primeiro descuido. Aqui a entrada
  // torta é fixture, e a cobrança é permanente.
  function lista(...linhas: string[]) {
    return `const LINKS = [\n${linhas.join("\n")}\n];\n`;
  }

  it("entrada normal entrega chave", () => {
    const r = classificarEntradas(
      lista('  { label: T.rotas.painel, href: caminho("painel") },'),
      "const LINKS = [",
      "fixture"
    );
    expect(r.chaves).toEqual(["painel"]);
    expect(r.condicionais).toEqual([]);
    expect(r.naoLidos).toEqual([]);
  });

  it("entrada atrás de bandeira sai em lista própria", () => {
    const r = classificarEntradas(
      lista(
        '  ...(LIGADA ? [{ label: T.rotas.produtos, href: caminho("produtos") }] : []),'
      ),
      "const LINKS = [",
      "fixture"
    );
    expect(r.condicionais).toEqual(["produtos"]);
    expect(r.chaves).toEqual([]);
  });

  it("entrada espalhada de constante nomeada NÃO soma a zero: cai em naoLidos", () => {
    // O furo medido na #394. Antes dela esta linha não tinha `caminho(` nem
    // `label:`, e desaparecia — com o rodapé linkando uma rota que pede para
    // não ser indexada e a suíte verde.
    const r = classificarEntradas(lista("  ...EXTRA,"), "const LINKS = [", "fixture");
    expect(r.chaves).toEqual([]);
    expect(r.condicionais).toEqual([]);
    expect(r.naoLidos, "entrada em formato desconhecido sumiu da varredura").toHaveLength(
      1
    );
  });

  it("entrada com label mas sem caminho() também cai em naoLidos", () => {
    const r = classificarEntradas(
      lista('  { label: "Extra", href: "/en/avulso" },'),
      "const LINKS = [",
      "fixture"
    );
    expect(r.naoLidos).toHaveLength(1);
  });

  it("estrutura, comentário e linha em branco não são entradas", () => {
    // O outro lado do sinal: se qualquer linha virasse `naoLidos`, a trava
    // ficaria vermelha por entrada multilinha e por comentário, e alguém a
    // apagaria em vez de entendê-la.
    const r = classificarEntradas(
      lista("  {", "    // um comentário", "", '    href: caminho("apostas"),', "  },"),
      "const LINKS = [",
      "fixture"
    );
    expect(r.chaves).toEqual(["apostas"]);
    expect(r.naoLidos).toEqual([]);
  });

  it("abridor que não existe não devolve lista vazia calada", () => {
    const r = classificarEntradas(lista("  nada"), "const OUTRA = [", "fixture");
    expect(r.naoLidos, "abridor errado passou como lista vazia").toHaveLength(1);
  });
});

/**
 * As molduras que linkam rotas, e quais entradas condicionais se espera de
 * **cada uma** (#407).
 *
 * A asserção lá embaixo cobra por moldura, e não pela união das duas, porque a
 * união apaga a diferença. Medido, fabricando: tirar a entrada condicional
 * **só** do `Footer.tsx` deixava a suíte com 11 passando, e tirá-la só do
 * `Navigation.tsx`, também — a outra moldura mantinha a chave na união e a
 * asserção passava. Com a bandeira desligada nada muda, que é o estado da
 * produção; o defeito apareceria no dia em que ela ligasse, com o rodapé sem
 * linkar a tela enquanto o menu a linka, e nenhuma trava acusando.
 *
 * É a forma de uma lista por moldura, e não "as duas iguais", de propósito: as
 * duas não precisam listar as mesmas rotas para sempre — os dois documentos
 * jurídicos, por exemplo, só o rodapé lista. O que se espera de cada uma fica
 * escrito aqui, e mudar uma delas obriga a vir mudar esta lista.
 */
const MOLDURAS = [
  {
    onde: "rodapé",
    arquivo: "src/components/Footer.tsx",
    abridor: "const LINKS = [",
    condicionaisEsperadas: ["produtos"],
  },
  {
    onde: "menu",
    arquivo: "src/components/Navigation.tsx",
    abridor: "const itensDoMenu = (T: Moldura) => [",
    condicionaisEsperadas: ["produtos"],
  },
];

describe("rota linkada na moldura e rota no sitemap são o mesmo conjunto", () => {
  const lidas = MOLDURAS.map((moldura) => ({
    moldura,
    ...chavesLigadas(moldura.arquivo, moldura.abridor),
  }));
  const naMoldura = [...new Set(lidas.flatMap((l) => l.chaves))].sort();

  const atrasDeBandeira = [...new Set(lidas.flatMap((l) => l.condicionais))].sort();

  const porEndereco = chaveDoEndereco();
  const doSitemap = [
    ...new Set(
      sitemap().flatMap((p) => {
        const chave = porEndereco.get(p.url.replace(SITE_URL, ""));
        return chave ? [chave] : [];
      })
    ),
  ].sort();

  it("a varredura leu as duas listas, e leu todas as entradas delas", () => {
    // Controle positivo. `const LINKS = [` renomeado, ou um `href` montado por
    // fora de `caminho()`, deixaria as comparações abaixo sem o que conferir —
    // e um diferencial vazio pareceria acordo.
    expect(
      lidas.flatMap((l) => l.naoLidos),
      "entrada de moldura sem chave de rota: a trava não a enxerga"
    ).toEqual([]);
    for (const { moldura, chaves } of lidas) {
      expect(chaves.length, `não achei link no ${moldura.onde}`).toBeGreaterThan(5);
    }
    expect(doSitemap.length, "não achei rota no sitemap").toBeGreaterThan(5);
  });

  it("cada moldura tem as entradas condicionais que se espera dela", () => {
    // O controle da varredura por linha, cobrado moldura a moldura (#407). A
    // #13 pôs **uma** entrada condicional em cada uma, e foi ela que mostrou
    // que a versão por bloco não via nenhuma; a versão seguinte via as duas mas
    // somava numa união, onde a perda de uma delas ficava invisível.
    for (const { moldura, condicionais } of lidas) {
      expect(
        [...condicionais].sort(),
        `as entradas condicionais do ${moldura.onde} (${moldura.arquivo}) não são as\n` +
          "esperadas. A menos do que se espera quer dizer que a varredura por linha\n" +
          "parou de ver, ou que a entrada saiu só desta moldura enquanto a outra a\n" +
          "mantém — o defeito da #407. A mais quer dizer entrada nova atrás de\n" +
          "bandeira sem vir atualizar MOLDURAS, aqui neste arquivo."
      ).toEqual([...moldura.condicionaisEsperadas].sort());
    }
  });

  it("rota atrás de bandeira fica fora do sitemap", () => {
    // O contrário da trava de baixo, e pelo mesmo motivo que a sustenta.
    //
    // A rota da #13 pede `robots.index = false` e, com a bandeira desligada,
    // redireciona para a home. Pô-la no sitemap seria anunciar ao buscador um endereço
    // que não responde e que, quando responder, pede para não ser indexado.
    //
    // Esta trava fica vermelha no dia em que a tela tiver substância e alguem
    // a acrescentar a `PAGINAS` sem tirar o `robots` e a bandeira. As três
    // coisas andam juntas, e esta é a que lembra.
    const indexadas = atrasDeBandeira.filter((c) => doSitemap.includes(c));

    expect(
      indexadas,
      `rota atrás de bandeira no sitemap. Ela pede para não ser indexada, e sem a bandeira redireciona para a home:\n- ${indexadas.join("\n- ")}`
    ).toEqual([]);
  });

  it("toda rota linkada na moldura está no sitemap", () => {
    const foraDoSitemap = naMoldura.filter((c) => !doSitemap.includes(c));

    expect(
      foraDoSitemap,
      `rota linkada de toda página do site e ausente do sitemap. É o que um rastreador reporta como inconsistência — e o argumento que pôs os documentos lá na #312:\n- ${foraDoSitemap.join("\n- ")}`
    ).toEqual([]);
  });

  it("toda rota do sitemap tem link em algum lugar da moldura", () => {
    const semLink = doSitemap.filter((c) => !naMoldura.includes(c));

    expect(
      semLink,
      `rota no sitemap sem link no rodapé nem no menu. O buscador recebe o endereço e o visitante não tem como chegar:\n- ${semLink.join("\n- ")}`
    ).toEqual([]);
  });

  it("a calculadora continua fora dos dois, que é a decisão da #128", () => {
    // Ela pede para não ser indexada enquanto não se decide se é aberta ou
    // exclusiva do canal pago. Entrar num dos dois sem o outro é justamente o
    // que as duas guardas acima proíbem, então a decisão se declara aqui.
    expect(CHAVES_DE_ROTA, "calculadora deixou de ser rota").toContain("calculadora");
    expect(
      naMoldura,
      "a calculadora ganhou link: ponha-a no sitemap também"
    ).not.toContain("calculadora");
    expect(
      doSitemap,
      "a calculadora entrou no sitemap: dê-lhe link também"
    ).not.toContain("calculadora");
  });
});
