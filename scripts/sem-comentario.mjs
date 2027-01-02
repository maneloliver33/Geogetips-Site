/**
 * Tira comentário de um fonte TypeScript, para quem o lê como texto.
 *
 * ## Quem precisa disto, e por quê
 *
 * O registro de casas vive em `src/components/BookieBadge.tsx`, `CASAS` não é
 * exportado, e o `tsconfig.json` tem `jsx: "preserve"` — então nada em Node o
 * importa, e quem quer saber o que ele declara lê o texto do arquivo. São três,
 * hoje: a suíte de `BookieBadge.test.ts`, a trava `checar:contraste` e o comando
 * `checar:casas`.
 *
 * O preço de ler texto é que **prosa parece código**. Até a #657, um `logo:`
 * escrito num comentário era lido como a declaração de uma casa. A #657
 * consertou as leituras de dentro do arquivo de teste; a #670 trouxe as outras
 * duas para cá, e com elas a razão de isto ser um módulo e não uma função
 * privada: cópia é o que mantém uma leitura fora do conserto da seguinte.
 *
 * É `.mjs`, e não `.ts`, por uma razão de fronteira: `checar-contraste.mjs`
 * roda no `node` puro, e o projeto não declara transpilador além do vitest. Um
 * `.ts` aqui serviria dois dos três leitores.
 *
 * ## Por que uma varredura, e não as duas trocas do molde
 *
 * O molde do projeto (`useFechaAoSairOuEscapar.test.ts`) tira bloco e depois
 * linha INTEIRA, e aqui isso não basta, por dois motivos medidos neste
 * registro: ele usa **comentário de cauda** (`bg: "#02003A", // cor da marca`),
 * que um molde de linha inteira deixa de pé, e tem **aspas dentro de prosa** —
 * o `"ZEUS"` de um comentário é aspa de verdade para quem conta aspas. Varrer
 * uma vez só, saltando o comentário antes de olhar para a aspa, resolve os dois
 * de uma vez: dentro do comentário nada é lido, nem aspa nem barra.
 *
 * Quantos de cada são **de propósito** não escritos aqui: número em prosa
 * apodrece calado, e nada neste projeto os mede (#589).
 *
 * A aspa importa porque o corte do `//` não pode cair dentro de string. Hoje
 * nenhuma string do registro tem barra dupla — `grep http` sai vazio —, mas o
 * dia em que uma tiver é o dia em que um corte cego comeria o resto da linha, e
 * a trava passaria a medir meia declaração sem dizer nada.
 *
 * ## O que isto não é
 *
 * Não é um analisador: serve fonte TypeScript, onde aspa solta não existe fora
 * de comentário. Dado a prosa corrida, um apóstrofo abriria uma string que
 * nunca fecha e engoliria o resto do texto. Quem precisar disto para outra
 * coisa que não código começa por aí.
 *
 * @param {string} texto
 * @returns {string}
 */
export function semComentario(texto) {
  let fora = "";
  let i = 0;
  /** @type {string | null} */
  let aspa = null;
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
 * O corpo do registro de casas — do `const CASAS` até o `];` —, já sem
 * comentário.
 *
 * Mora aqui pela mesma razão que a varredura: as três leituras datilografavam
 * cada uma a sua fatia, e fatia copiada é o que deixa uma delas para trás
 * quando a outra é consertada. A #657 nasceu disso.
 *
 * Devolve `""` quando a declaração não aparece. Quem chama trata isso como
 * reprovação — uma lista vazia que passasse por "nenhuma casa com problema"
 * seria o pior resultado possível.
 *
 * @param {string} fonte O texto de `BookieBadge.tsx`, como veio do disco.
 * @returns {string}
 */
export function corpoDoRegistro(fonte) {
  const limpo = semComentario(fonte);
  const abre = limpo.indexOf("const CASAS: Casa[] = [");
  if (abre < 0) return "";
  return limpo.slice(abre, limpo.indexOf("\n];", abre));
}
