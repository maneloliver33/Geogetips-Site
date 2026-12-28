import { readFileSync, existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { textoDoErro } from "@/texto/erro";

/**
 * As cercas da fronteira de erro de fora do segmento.
 *
 * ## Por que elas leem fonte como texto
 *
 * Porque não há como executar o componente aqui: o `tsconfig.json` tem
 * `jsx: "preserve"` e o Vitest não importa `.tsx` neste projeto — nenhuma prova
 * do repositório o faz. E porque a tela também não tem prova de tela: nenhuma
 * rota leva a ela, e provocar o erro de propósito seria código de produção
 * existindo para o teste. O docblock de `src/texto/erro.ts` já tinha tomado
 * essa decisão para a tela irmã, e ela vale igual para esta.
 *
 * Sobra ler a fonte. O risco dessa família de cerca é conhecido — ela mede a
 * forma que o formatador produz, e já trocou falha alta por silêncio neste
 * repositório —, então aqui ela é construída para falhar alto: cada busca tem
 * controle positivo, e o docblock do arquivo é **cortado** antes de qualquer
 * busca.
 *
 * O corte não é zelo: o docblock de `global-error.tsx` nomeia `globals.css`,
 * `useIdioma`, `IDIOMA_PADRAO` e `next/font` ao explicar cada escolha. Uma
 * busca ingênua passaria lendo a explicação de uma linha que alguém apagou.
 */

const ARQUIVO = "src/app/global-error.tsx";
const FONTE = readFileSync(ARQUIVO, "utf8");

const INICIO_DO_DOCBLOCK = FONTE.indexOf("/**");
const INICIO_DO_CORPO = FONTE.indexOf("export default");

/** O que vem antes do docblock: a diretiva, o CSS e os imports. */
const IMPORTS = FONTE.slice(0, INICIO_DO_DOCBLOCK);
/** O docblock, que nenhuma cerca lê — é o que o corte existe para excluir. */
const DOCBLOCK = FONTE.slice(INICIO_DO_DOCBLOCK, INICIO_DO_CORPO);
/** O componente: o único trecho onde "está escrito" quer dizer "acontece". */
const CORPO = FONTE.slice(INICIO_DO_CORPO);

describe("o corte que as cercas usam", () => {
  it("acha as três partes, e na ordem", () => {
    // Sem isto, um `indexOf` que devolvesse -1 daria fatia vazia, e fatia
    // vazia faz toda busca `not.toContain` passar — a forma preferida desta
    // família de cerca de morrer calada.
    expect(INICIO_DO_DOCBLOCK, `não há docblock em ${ARQUIVO}`).toBeGreaterThan(0);
    expect(INICIO_DO_CORPO, `não há \`export default\` em ${ARQUIVO}`).toBeGreaterThan(
      INICIO_DO_DOCBLOCK
    );
    expect(IMPORTS.length, "a fatia dos imports saiu vazia").toBeGreaterThan(0);
    expect(CORPO.length, "a fatia do componente saiu vazia").toBeGreaterThan(0);
  });

  it("o corte é carregado: o docblock nomeia o que as cercas procuram", () => {
    // O controle positivo que justifica o corte existir. Se o docblock deixar
    // de explicar estas escolhas, esta prova fica vermelha e pede releitura em
    // vez de deixar a cerca a medir prosa.
    expect(DOCBLOCK).toContain("globals.css");
    expect(DOCBLOCK).toContain("useIdioma");
    expect(DOCBLOCK).toContain("IDIOMA_PADRAO");
  });
});

describe("a tela de erro de fora do segmento", () => {
  it("é componente de cliente", () => {
    // A diretiva some e nada acusa: `tsc` não a vê, o Biome não a exige e a
    // suíte inteira fica verde. Só o build reclama, e quem o lê já está longe
    // daqui. É a falha mais calada que esta tela tem.
    expect(IMPORTS.trimStart(), "falta a diretiva de cliente").toMatch(
      /^("use client"|'use client');/
    );
  });

  it("desenha o próprio documento", () => {
    // Ela substitui o layout da raiz em vez de se aninhar nele, então `<html>`,
    // `<head>` e `<body>` são dela. Sem eles a tela sai em branco, sem título e
    // sem língua declarada — e nada mais na suíte olharia para isso.
    expect(CORPO, "a tela não desenha `<html>`").toContain("<html");
    expect(CORPO, "a tela não desenha `<head>`").toContain("<head>");
    expect(CORPO, "a tela não desenha `<body>`").toContain("<body");
    expect(CORPO, "a tela não declara a língua").toMatch(/<html\s+lang=\{/);
    expect(CORPO, "a tela não tem título de documento").toContain("<title>");
  });

  it("repõe o tema, que não sobrevive à troca do documento", () => {
    // Medido em build de produção: o `data-tema` que o script do `<head>` põe
    // no `<html>` sai `null` quando esta fronteira dispara, e a tela desenha
    // clara mesmo para quem escolheu o escuro. Sem este atributo o conserto
    // desaparece sem deixar vermelho em lado nenhum.
    expect(CORPO, "a tela não repõe `data-tema`").toContain("data-tema={");
  });

  it("importa o CSS global, porque o do layout não a alcança", () => {
    // O Next recolhe o CSS do módulo de `global-error` à parte. Sem esta linha a
    // tela vai ao ar sem estilo nenhum, e sem erro de build: é a falha muda que
    // esta cerca existe para apanhar.
    expect(IMPORTS, "falta o `import` do CSS global").toContain('import "./globals.css"');
  });

  it("não busca fonte da web", () => {
    // Tela que existe porque algo falhou não pede à rede mais uma coisa que pode
    // falhar. As famílias de `tailwind.config.ts` já têm cadeia de reserva.
    expect(IMPORTS, "a tela de erro carrega fonte da web").not.toContain("next/font");
  });

  it("diz tudo o que o dicionário do erro tem para dizer", () => {
    // Derivada do dicionário, e não datilografada: chave nova em `erro.ts` fica
    // vermelha aqui. Se alguma chave não for para esta tela, é aqui que isso se
    // escreve — a lista não se encurta em silêncio.
    const chaves = Object.keys(textoDoErro("en"));
    expect(chaves.length, "o dicionário do erro ficou vazio").toBeGreaterThan(0);

    const faltando = chaves.filter((chave) => !CORPO.includes(`.${chave}`));
    expect(
      faltando,
      "estas entradas de `erro.ts` não aparecem na tela de fora do segmento:"
    ).toEqual([]);
  });

  it("trata o `reset` como opcional, porque o Next nem sempre o manda", () => {
    // O tipo público do Next para esta convenção é `{ error: any }`, e em
    // desenvolvimento o componente é desenhado só com `error`. Declarar o
    // `reset` obrigatório é promessa que o `tsc` não consegue conferir e que o
    // botão quebra em silêncio: ele fica inerte e nada acusa.
    expect(CORPO, "o `reset` está declarado obrigatório").toContain("reset?: () => void");
    expect(CORPO, "o `reset` não tem reserva").toMatch(/reset\s*\?\?/);
  });

  it("volta ao início por pedido novo, e não por navegação do roteador", () => {
    // A árvore que acabou de falhar continua montada: navegação macia voltaria
    // para dentro dela. O que serve daqui é um pedido novo ao servidor.
    //
    // A busca é por regex e não por texto porque a primeira versão desta prova
    // reprovou sozinha: `<LinkPlanilha` começa por `<Link`, e um `toContain`
    // acusava a tela de usar o roteador por causa do link da planilha. O
    // delimitador é o que separa o componente do nome que começa igual.
    expect(CORPO, "a volta ao início usa `Link`").not.toMatch(/<Link[\s/>]/);
    expect(CORPO, "não há âncora para o início").toMatch(/<a\s+href=\{caminho\("home"/);
  });
});

describe("a premissa do docblock", () => {
  it("continua sem `error.tsx` na raiz", () => {
    // O docblock desta tela afirma que o 404 — que desenha `Navigation` e
    // `Footer` por conta própria — não tem fronteira nenhuma acima dele a não
    // ser esta. No dia em que houver um `error.tsx` na raiz isso deixa de ser
    // verdade, e o que esta prova pede é releitura, não que o arquivo não
    // exista.
    expect(
      existsSync("src/app/error.tsx"),
      `apareceu um \`error.tsx\` na raiz: releia o docblock de ${ARQUIVO}`
    ).toBe(false);
  });
});
