/**
 * Reprova número de registro escrito à mão: razão nos comentários dele, e o
 * tamanho dele nos comentários da suíte de tela.
 *
 * As duas réguas, as exclusões e a razão de cada uma estão em
 * `scripts/numeros.mjs`. Aqui fica só a cerca e a mensagem.
 *
 * ## A cerca
 *
 * Quatro, e as quatro falham ALTO em vez de passarem caladas:
 *
 * 1. não achou o literal de array do registro — alguém renomeou a constante,
 *    trocou-a por outra forma, ou o arquivo mudou de sítio. Sem faixa, a
 *    varredura não tem onde correr e diria "nada encontrado";
 * 2. achou a faixa mas nenhum comentário dentro dela. São centenas; zero quer
 *    dizer que a leitura quebrou, não que o registro ficou limpo;
 * 3. não alcançou arquivo nenhum da suíte — a pasta mudou de nome, ou o
 *    `git ls-files` devolveu vazio;
 * 4. alcançou os arquivos e não leu comentário nenhum neles. Metade da suíte
 *    já ficou fora de uma varredura destas sem que nada acusasse, e foi medindo
 *    isto que se soube (ver `comentariosDoArquivo`).
 *
 * É a lição de que guarda sem cerca sai calada: a trava que percorre lista
 * vazia é verde e não mede nada.
 */

import {
  CAMINHO,
  conferirNumeros,
  contagensNaSuite,
  REGISTRO,
  SUITE,
} from "./numeros.mjs";

const { faixa, comentarios, achados } = conferirNumeros();

if (!faixa) {
  console.error(
    `Não achei o literal de array de \`${REGISTRO}\` em ${CAMINHO}.\n\n` +
      "A trava sai da faixa de bytes desse array, lida pelo analisador do\n" +
      "TypeScript. Se o registro mudou de nome ou de forma, acerte o\n" +
      "`REGISTRO` em scripts/numeros.mjs — sem isso esta conferência não mede\n" +
      "nada e passaria verde."
  );
  process.exit(1);
}

if (comentarios === 0) {
  console.error(
    `Achei \`${REGISTRO}\` com ${faixa.entradas} entrada(s) em ${CAMINHO}, mas\n` +
      "nenhum comentário dentro dele. Isso não é registro limpo: é a leitura\n" +
      "quebrada. Confira se o arquivo ainda tem os comentários por entrada."
  );
  process.exit(1);
}

if (achados.length) {
  console.error(
    `Números do registro: ${achados.length} com forma de razão nos comentários de ${CAMINHO}.\n`
  );
  for (const { linha, numero, trecho } of achados) {
    console.error(`  ${CAMINHO}:${linha}`);
    console.error(`    ${numero}`);
    console.error(`    ${trecho}`);
  }
  console.error(
    "\nOs comentários do registro dizem POR QUÊ, e não QUANTO. Quem dá o número" +
      "\nde contraste é `npm run checar:contraste`, que mede a arte; quem dá a" +
      "\nproporção é o `logoRatio`, que é código. Número escrito à mão aqui não" +
      "\ntem medidor atrás e apodrece calado — foi assim que 181 deles chegaram" +
      "\nao registro e saíram errados na #570." +
      "\n\nEscreva que cor era o problema e o que o fundo novo resolve. Se o" +
      "\nnúmero for de outra coisa — percentagem, peso, coordenada —, dê-lhe a" +
      "\nunidade, que é o que distingue um do outro."
  );
  process.exit(1);
}

const suite = contagensNaSuite(faixa.entradas);

if (suite.arquivos === 0) {
  console.error(
    `Não achei arquivo nenhum em \`${SUITE}/\` pelo \`git ls-files\`.\n\n` +
      "A segunda régua desta trava varre os comentários da suíte de tela. Sem\n" +
      "arquivo, ela não mede nada e passaria verde. Se a pasta mudou de nome,\n" +
      "acerte o `SUITE` em scripts/numeros.mjs."
  );
  process.exit(1);
}

if (suite.comentarios === 0) {
  console.error(
    `Li ${suite.arquivos} arquivo(s) de \`${SUITE}/\`, e nenhum comentário dentro\n` +
      "deles. Isso não é suíte sem comentário: é a leitura quebrada."
  );
  process.exit(1);
}

if (suite.achados.length) {
  console.error(
    `Tamanho do registro escrito na suíte: ${suite.achados.length} ocorrência(s) de ` +
      `\`${faixa.entradas}\` nos comentários de \`${SUITE}/\`.\n`
  );
  for (const { caminho, linha, trecho } of suite.achados) {
    console.error(`  ${caminho}:${linha}`);
    console.error(`    ${trecho}`);
  }
  console.error(
    `\nO tamanho do registro não se escreve em \`${SUITE}/\`. Não é regra de` +
      "\nestilo: já foi a terceira vez que uma contagem dele envelheceu ali em" +
      "\nsilêncio (#392, #442, #660). Em `src` e `scripts` o número pode estar" +
      "\nescrito, porque uma busca pelo registro passa por esses arquivos e quem" +
      "\ncadastra casa nova os corrige; a suíte de tela não aparece em busca" +
      "\nnenhuma por `" +
      CAMINHO +
      "`, e por isso ninguém passa por ela." +
      '\n\nDiga "todas as do registro" em vez de "as N do registro", ou aponte a' +
      "\nprova que mede o número — quem conta o registro é `BookieBadge.test.ts`." +
      "\nSe o número for de outra coisa — pixel, percentagem, peso —, dê-lhe a" +
      "\nunidade, que é o que o distingue de uma contagem."
  );
  process.exit(1);
}

console.log(
  `Números do registro em dia: ${comentarios} comentários em ${faixa.entradas} entradas, nenhuma razão escrita à mão.`
);
console.log(
  `Tamanho do registro fora da suíte: ${suite.comentarios} comentários em ${suite.arquivos} arquivos de \`${SUITE}/\`, nenhum escreve \`${faixa.entradas}\`.`
);
