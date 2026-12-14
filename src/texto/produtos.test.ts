import { IDIOMA_PADRAO } from "@/lib/caminhos";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { textoDosProdutos } from "./produtos";

const T = textoDosProdutos(IDIOMA_PADRAO);

/** A tela que traduz chave de destino em endereço. Lida como texto: é `.tsx`. */
const PAGINA = "src/app/[locale]/products/page.tsx";

describe("texto de produtos e serviços", () => {
  it("é, caractere a caractere, o que a tela diz", () => {
    expect(T).toEqual({
      selo: "Coming soon",
      cabecalho: "New things are on the way.",
      texto:
        "There is nothing for sale here yet. This page exists before the products do: as each one is built it will appear here, with its price and what it includes written plainly.",
      hoje: {
        titulo: "What exists today",
        itens: [
          {
            destino: "painel",
            nome: "The public record",
            texto:
              "Every bet on the spreadsheet, with ROI, win rate and bankroll over time. Free, and no account to open.",
          },
          {
            destino: "telegram",
            nome: "The free Telegram group",
            texto: "Where the entries are posted, as they are sent. Free to join.",
          },
        ],
      },
      regua:
        "Whatever ends up on this page will be argued with the same numbers you can already check yourself. If a claim here is not on the dashboard, it is not a claim.",
    });
  });

  it("não cita número nenhum, que é a régua do site aplicada a ela", () => {
    // "Número primeiro, promessa depois" tem uma consequência concreta nesta
    // tela: ela é a única do site que **fala de dinheiro** e não tem dado para
    // mostrar. Então não cita nenhum.
    //
    // Um dígito aqui só poderia ser preço inventado, prazo ("in 2 weeks") ou
    // resultado passado fora de contexto — e o contexto, o painel, é logo ali.
    // Quando houver produto, o preço dele entra; e este teste fica vermelho,
    // que é o momento certo para alguém reler esta explicação e decidir.
    const tudo = JSON.stringify(T);

    expect(tudo.match(/\d/g), "a tela passou a citar número").toBeNull();
    for (const moeda of ["£", "$", "€"]) {
      expect(tudo, `a tela passou a citar preço (${moeda})`).not.toContain(moeda);
    }
  });

  it("não promete, e o que diz de grátis é verificável", () => {
    const tudo = JSON.stringify(T).toLowerCase();

    // A lista é o vocabulário de venda que este site não usa: cada palavra
    // afirma algo que o painel não sustenta. "Free" **não** está aqui, e é a
    // diferença — ela descreve o preço de hoje do grupo e do painel, que
    // qualquer pessoa confere sem pagar nada.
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
    expect(tudo.length, "o dicionário veio vazio").toBeGreaterThan(400);
    expect(tudo).toContain("free");
  });

  it("todo destino declarado tem endereço na tela", () => {
    // O dicionário nomeia destino por chave e a tela traduz em endereço, num
    // `Record` fechado pelo tipo. O compilador cobra o lado que falta **se** a
    // tela for compilada; esta trava cobra do lado do texto, e fica vermelha
    // antes do build.
    const fonte = readFileSync(PAGINA, "utf8");

    for (const item of T.hoje.itens) {
      expect(fonte, `${item.destino} não tem endereço em ${PAGINA}`).toContain(
        `${item.destino}:`
      );
    }

    // Controle positivo: se o nome do `Record` mudar, ou a tela for movida, o
    // laço acima passa a conferir contra um arquivo que não é mais a tela.
    expect(fonte, "não achei o mapa de destinos na tela").toContain("const DESTINO");
    expect(T.hoje.itens.length, "a lista de destinos veio vazia").toBeGreaterThan(1);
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
