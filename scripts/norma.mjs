/**
 * A norma do português que os comentários deste repositório usam, e a lista de
 * formas que não entram.
 *
 * ## Por que esta trava pode existir, quando as de prosa não podiam
 *
 * Este repositório já aprendeu que medir prosa não dá: cinco versões de
 * varredura de comentário deram cinco contagens diferentes (#581), e números
 * escritos à mão em docblock apodrecem calados (#570). A diferença aqui é que
 * **não há número nenhum**. É uma lista de formas, conferida por casamento de
 * palavra inteira. Ou a palavra está no arquivo, ou não está; não há o que
 * contar, logo não há o que envelhecer.
 *
 * ## Por que a lista é escrita, e não derivada do padrão
 *
 * As duas normas separam-se quase sempre por regra mecânica — o Brasil deixou
 * cair o `c` e o `p` mudos de grupos como `ct` e `pç`, e troca o agudo pelo
 * circunflexo em `género`/`gênero`. Dá para varrer por aí, e foi assim que
 * `tecto`, `excepção`, `extracção`, `carácter` e `cerimónia` apareceram: a
 * lista escrita à mão da #589 não tinha nenhuma das cinco, e falhou três vezes
 * seguidas antes de o padrão as entregar.
 *
 * Só que o mesmo padrão casa inglês com fartura — `project`, `directory`,
 * `exactly`, `optional`, `caption` —, e este repositório tem inglês dentro de
 * identificador, de rota e de texto do site. Padrão serve para **descobrir**;
 * lista serve para **cobrar**. A descoberta foi feita uma vez, à mão, e o que
 * sobrou dela está aqui.
 *
 * Forma nova aparece? Acrescente-a. A varredura por padrão está escrita no
 * corpo da #589, para quem quiser repetir a descoberta.
 *
 * ## O que esta trava NÃO cobra
 *
 * O `actual` solto, que é a única forma da lista a soletrar-se igual em inglês
 * — e o conteúdo do site é em inglês, dentro de `src/texto`. Cobrá-lo seria
 * reprovar um dia uma frase legítima da página. As flexões portuguesas dele
 * (`actualização`, `actualize`, `desactualizado`) não têm esse problema e
 * continuam na lista, que é onde ele de facto aparecia.
 *
 * Sintaxe. `oferece-o`, `importa-a` e companhia são ênclise, que o Brasil usa
 * menos e não deixou de usar — não há forma errada para casar, e julgar caso a
 * caso é o oposto do que uma lista faz. Ficou de fora de propósito.
 */

import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";

/**
 * As formas que não entram, e o que entra no lugar.
 *
 * A chave é casada como palavra inteira e com a caixa que estiver escrita, daí
 * `Secção` ser apanhada pela entrada `secção`. O valor é só para a mensagem de
 * erro dizer o que pôr — a trava não reescreve nada.
 */
export const FORMAS = new Map([
  // Consoante muda que o acordo deixou cair.
  ["facto", "fato"],
  ["factos", "fatos"],
  ["exacto", "exato"],
  ["exacta", "exata"],
  ["exactamente", "exatamente"],
  ["exactos", "exatos"],
  ["exactas", "exatas"],
  ["actualização", "atualização"],
  ["actualizações", "atualizações"],
  ["actualizar", "atualizar"],
  ["actualize", "atualize"],
  ["desactualizado", "desatualizado"],
  ["desactualizada", "desatualizada"],
  ["tecto", "teto"],
  ["tectos", "tetos"],
  ["excepto", "exceto"],
  ["excepção", "exceção"],
  ["excepções", "exceções"],
  ["extracção", "extração"],
  ["direcção", "direção"],
  ["direcções", "direções"],
  ["directo", "direto"],
  ["directa", "direta"],
  ["directamente", "diretamente"],
  ["secção", "seção"],
  ["secções", "seções"],
  ["acção", "ação"],
  ["acções", "ações"],
  ["contacto", "contato"],
  ["contactos", "contatos"],
  ["objecto", "objeto"],
  ["projecto", "projeto"],
  ["correcto", "correto"],
  ["correcta", "correta"],
  ["óptimo", "ótimo"],
  ["adopção", "adoção"],
  // Agudo onde o Brasil põe circunflexo.
  ["carácter", "caráter"],
  ["cerimónia", "cerimônia"],
  ["canónico", "canônico"],
  ["canónica", "canônica"],
  ["género", "gênero"],
  ["fenómeno", "fenômeno"],
  ["anónimo", "anônimo"],
  ["económico", "econômico"],
  ["bónus", "bônus"],
  ["cómodo", "cômodo"],
  ["prémio", "prêmio"],
  ["tónico", "tônico"],
  // Palavra outra, sem marca ortográfica nenhuma.
  ["ficheiro", "arquivo"],
  ["ficheiros", "arquivos"],
  ["registo", "registro"],
  ["registos", "registros"],
  ["ecrã", "tela"],
  ["telemóvel", "celular"],
  ["autocarro", "ônibus"],
  ["comboio", "trem"],
]);

/**
 * Os dois arquivos que a trava não lê, e por quê.
 *
 * Eles **têm** de conter as formas proibidas: um é a lista, o outro é quem a
 * prova. Uma trava que se recusasse a si própria seria vermelha no dia em que
 * nascesse. A exceção é nomeada arquivo a arquivo, e não por padrão de pasta,
 * para que acrescentar um terceiro seja uma decisão visível no diff.
 */
export const DISPENSADOS = new Set(["scripts/norma.mjs", "scripts/norma.test.ts"]);

/** Palavra inteira: nem dentro de outra palavra, nem colada a `_`. */
function cercaDe(forma) {
  const escapada = forma.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // A bandeira `i` é o que deixa `Secção` em início de frase ser apanhada.
  // Sem ela o filtro de caixa logo abaixo seria código morto — e foi, até a
  // prova desta trava o dizer.
  return new RegExp(`(?<![0-9A-Za-zÀ-ÿ_])${escapada}(?![0-9A-Za-zÀ-ÿ_])`, "gi");
}

/**
 * As formas europeias de um texto, com a linha de cada uma.
 *
 * @param {string} texto
 * @returns {Array<{linha: number, coluna: number, achado: string, posto: string, trecho: string}>}
 */
export function formasDoTexto(texto) {
  const achados = [];
  const linhas = texto.split("\n");
  for (const [forma, posto] of FORMAS) {
    const rx = cercaDe(forma);
    // A caixa conta: `secção` e `Secção` entram, `SECÇÃO` também, mas uma
    // sigla de outra língua que por acaso soletre a forma não é apanhada por
    // meia maiúscula no meio.
    const aceites = new Set([
      forma,
      forma[0].toUpperCase() + forma.slice(1),
      forma.toUpperCase(),
    ]);
    for (const [i, linha] of linhas.entries()) {
      rx.lastIndex = 0;
      let m = rx.exec(linha);
      while (m !== null) {
        if (aceites.has(m[0])) {
          achados.push({
            linha: i + 1,
            coluna: m.index,
            achado: m[0],
            posto,
            trecho: linha.trim().slice(0, 100),
          });
        }
        m = rx.exec(linha);
      }
    }
  }
  return achados.sort((a, b) => a.linha - b.linha || a.coluna - b.coluna);
}

/** Os arquivos versionados que esta trava lê. */
export function arquivosDoProjeto(correr = execSync) {
  const saida = correr("git ls-files src e2e scripts AGENTS.md README.md", {
    encoding: "utf8",
    maxBuffer: 1e8,
  });
  return saida
    .split("\n")
    .map((f) => f.trim())
    .filter(Boolean)
    .filter((f) => !DISPENSADOS.has(f));
}

/**
 * Varre o projeto e devolve o que achou, arquivo a arquivo.
 *
 * @returns {Array<{arquivo: string, achados: ReturnType<typeof formasDoTexto>}>}
 */
export function conferirNorma(arquivos = arquivosDoProjeto(), ler = readFileSync) {
  const problemas = [];
  for (const arquivo of arquivos) {
    let texto;
    try {
      texto = ler(arquivo, "utf8");
    } catch {
      continue;
    }
    const achados = formasDoTexto(texto);
    if (achados.length) problemas.push({ arquivo, achados });
  }
  return problemas;
}
