/**
 * Reprova número com forma de razão nos comentários do registro de casas.
 *
 * A régua, as exclusões e a razão de cada uma estão em `scripts/numeros.mjs`.
 * Aqui fica só a cerca e a mensagem.
 *
 * ## A cerca
 *
 * Duas, e as duas falham ALTO em vez de passarem caladas:
 *
 * 1. não achou o literal de array do registro — alguém renomeou a constante,
 *    trocou-a por outra forma, ou o arquivo mudou de sítio. Sem faixa, a
 *    varredura não tem onde correr e diria "nada encontrado";
 * 2. achou a faixa mas nenhum comentário dentro dela. O registro de hoje tem
 *    433 comentários em 131 entradas; zero quer dizer que a leitura quebrou,
 *    não que o registro ficou limpo.
 *
 * É a lição de que guarda sem cerca sai calada: a trava que percorre lista
 * vazia é verde e não mede nada.
 */

import { CAMINHO, conferirNumeros, REGISTRO } from "./numeros.mjs";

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

console.log(
  `Números do registro em dia: ${comentarios} comentários em ${faixa.entradas} entradas, nenhuma razão escrita à mão.`
);
