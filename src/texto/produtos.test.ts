import { formatarReais } from "@/lib/format";
import { IDIOMA_PADRAO } from "@/lib/caminhos";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { MOEDA_DO_PRECO, PRODUTOS_PT, textoDosProdutos } from "./produtos";

const T = textoDosProdutos(IDIOMA_PADRAO);

/** A tela que traduz chave de destino em endereço. Lida como texto: é `.tsx`. */
const PAGINA = "src/app/[locale]/products/page.tsx";

describe("texto de produtos e serviços", () => {
  it("é, caractere a caractere, o que a tela diz", () => {
    expect(T).toEqual({
      selo: "Products",
      cabecalho: "Tools built by the GeogeTips team.",
      texto: "Pick a product to see what it does, what it costs and how to use it.",
      produtos: [
        {
          destino: "oddlogger",
          nome: "OddLogger",
          tipo: "Telegram bot",
          resumo:
            "Turns the tips posted in your channel into a live, settled record, with reports on demand.",
          preco: { valor: 7.98, periodo: "per month" },
          ver: "View product",
          rotulo: "OddLogger, a Telegram bot. View product",
        },
      ],
      regua:
        "Whatever is said on this page is argued with the same numbers you can already check yourself. If a claim here is not on the dashboard, it is not a claim.",
    });
  });

  it("não cita número nenhum, que é a régua do site aplicada a ela", () => {
    // "Número primeiro, promessa depois" tem uma consequência concreta nesta
    // tela: ela é a única do site que **fala de dinheiro** e não tem dado para
    // mostrar. Então não cita nenhum.
    //
    // Um dígito aqui só poderia ser preço inventado, prazo ("in 2 weeks") ou
    // resultado passado fora de contexto — e o contexto, o painel, é logo ali.
    // Desde 15/12/2026 há um produto, e o preço dele (US$ 7,98 por mês, fechado
    // em 17/12/2026) é o **único** número permitido: ele é tirado antes da
    // varredura, e
    // a forma dele é cobrada logo abaixo. Qualquer outro dígito continua sendo
    // preço inventado, prazo ou resultado fora de contexto.
    const { produtos, ...resto } = T;
    const semPreco = {
      ...resto,
      produtos: produtos.map(({ preco: _preco, ...outros }) => outros),
    };
    const tudo = JSON.stringify(semPreco);

    for (const { preco } of produtos) {
      expect(preco.valor, "o preço é um número, formatado pela tela").toBe(7.98);
    }

    expect(tudo.match(/\d/g), "a tela passou a citar número").toBeNull();
    for (const moeda of ["£", "$", "€"]) {
      expect(tudo, `a tela passou a citar preço (${moeda})`).not.toContain(moeda);
    }
  });

  it("não promete", () => {
    const tudo = JSON.stringify(T).toLowerCase();

    // A lista é o vocabulário de venda que este site não usa: cada palavra
    // afirma algo que o painel não sustenta.
    for (const palavra of [
      "guaranteed",
      "guarantee",
      "exclusive",
      "profit",
      "risk-free",
      "best",
      "proven",
      "secret",
      "vip",
      "premium",
    ]) {
      expect(tudo, `vocabulário de promessa na tela: "${palavra}"`).not.toContain(
        palavra
      );
    }

    // O controle positivo das duas travas acima. Sem ele, um dicionário vazio
    // — ou um acessador que devolvesse `{}` — passaria nas duas calado.
    expect(tudo.length, "o dicionário veio vazio").toBeGreaterThan(300);
    expect(tudo).toContain("oddlogger");
  });

  it("todo destino declarado tem endereço na tela", () => {
    // O dicionário nomeia destino por chave e a tela traduz em endereço, num
    // `Record` fechado pelo tipo. O compilador cobra o lado que falta **se** a
    // tela for compilada; esta trava cobra do lado do texto, e fica vermelha
    // antes do build.
    const fonte = readFileSync(PAGINA, "utf8");

    for (const item of T.produtos) {
      expect(fonte, `${item.destino} não tem endereço em ${PAGINA}`).toContain(
        `${item.destino}:`
      );
    }

    // Controle positivo: se o nome do `Record` mudar, ou a tela for movida, o
    // laço acima passa a conferir contra um arquivo que não é mais a tela.
    expect(fonte, "não achei o mapa de destinos na tela").toContain("const DESTINO");
    expect(T.produtos.length, "a lista de produtos veio vazia").toBeGreaterThan(0);
  });

  it("a tela pede para não ser indexada e lê a bandeira nos dois pontos", () => {
    // `robots` recusando índice, e a bandeira lida nas duas metades — o
    // `generateMetadata` e o componente. O Next executa as duas em caminhos
    // separados, e uma guarda só deixaria o `<title>` existir para um endereço
    // que não serve a tela.
    //
    // `redirect` e não `notFound`: medido três vezes, `notFound()` daqui serve
    // a casca de erro do Next em vez da do site. A tabela está no docblock de
    // `src/middleware.ts`, e a #390 guarda a limitação. Esta trava fica
    // vermelha se alguem trocar de volta por parecer mais correto — e é mais
    // correto, só não funciona.
    // Lê o **código**, sem comentário, e cobra o que cada metade faz em vez do
    // formato de uma linha (#394). A primeira versão casava
    // `/if \(!MOSTRAR_PRODUTOS\) redirect\(/` no arquivo inteiro: comentário
    // contava, e qualquer reformatação legítima da guarda — o Biome quebrando
    // a linha, um `{` de bloco — deixava a trava vermelha sem defeito nenhum.
    // Trava que fica vermelha à toa é trava que a próxima pessoa apaga.
    const codigo = readFileSync(PAGINA, "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .split("\n")
      .filter((l) => !/^\s*\/\//.test(l))
      .join("\n");

    const corte = codigo.indexOf("export default");
    // Controle positivo: sem o corte as duas cobranças abaixo mediriam o mesmo
    // texto duas vezes, e uma guarda só passaria como duas.
    expect(
      corte,
      "não achei o componente: o corte entre as metades não existe"
    ).toBeGreaterThan(0);

    const metades = [
      { nome: "generateMetadata", fonte: codigo.slice(0, corte) },
      { nome: "o componente", fonte: codigo.slice(corte) },
    ];
    for (const { nome, fonte } of metades) {
      expect(fonte.length, `${nome} ficou vazia no corte`).toBeGreaterThan(100);
      expect(fonte, `${nome} não lê a bandeira`).toContain("MOSTRAR_PRODUTOS");
      expect(
        fonte,
        `${nome} não redireciona — se voltou a usar notFound, a #390 diz por que não funciona`
      ).toContain("redirect(");
    }

    expect(codigo, "a tela não recusa indexação").toContain("index: false");
  });
});

describe("a moeda do preço (#510)", () => {
  // Duas telas desenham preço — o cartão em `/products` e a página do produto —,
  // e até esta issue as duas tinham `"BRL"` datilografado. Duas cópias de uma
  // decisão discordam no dia em que alguém trocar só uma: o cartão diria um
  // preço e a página dele diria outro, sem nada reprovar.
  const TELAS = [
    "src/app/[locale]/products/page.tsx",
    "src/app/[locale]/oddlogger/page.tsx",
  ];

  it("nenhuma tela datilografa a moeda: todas pedem `MOEDA_DO_PRECO`", () => {
    for (const tela of TELAS) {
      const codigo = readFileSync(tela, "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/^\s*\/\/.*$/gm, "");

      expect(codigo, `${tela} voltou a datilografar a moeda`).not.toMatch(
        /formatarReais\([^)]*["'][A-Z]{3}["']/
      );
      expect(codigo, `${tela} desenha preço e não usa \`MOEDA_DO_PRECO\``).toContain(
        "MOEDA_DO_PRECO"
      );
    }
  });

  it("o preço é o mesmo nos dois dicionários", () => {
    // `preparo.test.ts` compara **frases**, e preço é `number`: a travessia dele
    // filtra por `TEM_LETRA`, então 7,98 contra 9,98 passava verde nos dois
    // lados. Descoberto auditando esta própria trava — três defeitos ficaram
    // vermelhos e este não.
    //
    // E não é hipótese distante: o preço está escrito duas vezes porque o molde
    // obriga o irmão a ter o campo, e quem trocar o preço vai trocar o que a
    // tela mostra — o inglês — e esquecer o outro.
    const ingles = textoDosProdutos(IDIOMA_PADRAO).produtos;
    const preparo = PRODUTOS_PT.produtos;

    expect(preparo.length, "os dois dicionários têm a mesma lista").toBe(ingles.length);
    expect(
      ingles.length,
      "sem produto nenhum esta prova não afirma nada"
    ).toBeGreaterThan(0);

    for (const [i, produto] of ingles.entries()) {
      expect(
        preparo[i].preco.valor,
        `o preço de ${produto.destino} diverge entre o inglês e o preparo`
      ).toBe(produto.preco.valor);
    }
  });

  it("a moeda é um código de três letras que o `Intl` conhece", () => {
    // `formatarReais` entrega a moeda ao `Intl`, que lança `RangeError` em
    // código inválido — e aí a tela inteira cai, em vez de sair sem símbolo.
    expect(MOEDA_DO_PRECO).toMatch(/^[A-Z]{3}$/);
    expect(() => formatarReais(1, IDIOMA_PADRAO, MOEDA_DO_PRECO)).not.toThrow();
    expect(
      formatarReais(7.98, IDIOMA_PADRAO, MOEDA_DO_PRECO),
      "o preço sai sem símbolo"
    ).toMatch(/\d/);
  });
});
