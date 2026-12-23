/**
 * A lógica de reduzir os SVG de logo de `public/casas`. Não toca no disco para
 * escrever, e não imprime nada.
 *
 * Quem escreve e decide a saída é o `otimizar-logos.mjs`, que importa isto. A
 * separação é a mesma de `bateria.mjs` e `checar-bateria.mjs`, e pela mesma
 * razão: lógica que mora no executor não tem teste, porque importá-la executa
 * o programa — inclusive o `process.exit` dele.
 *
 * ## O que o arredondamento faz
 *
 * As logos que as casas publicam costumam vir vetorizadas a partir do bitmap,
 * com mais casas decimais do que o desenho usa — puro ruído do tracer.
 * Arredondar para uma casa cortou 82% no arquivo da Betano e 37% no da 4play,
 * sem diferença visível nem a 4x de ampliação.
 *
 * Quantas casas são, varia com quem vetorizou. Nas dez artes que a #595
 * acertou a moda era quatro casas (61,9% dos 13 613 números), e oito casas
 * apareceu uma vez. Até 23/12/2026 esta frase dizia "oito casas decimais" como
 * se fosse a regra; era o pior caso de uma arte, lido como se fosse o comum.
 *
 * `otimizar()` roda de novo com segurança: já otimizado, não muda nada. Essa
 * propriedade não é conforto — é o que torna a conferência do `--conferir`
 * possível, e está medida em `otimizador.test.ts` contra a pasta real.
 *
 * Cuidado que motivou este arquivo: a primeira versão arredondava o documento
 * inteiro e transformava <?xml version="1.0"?> em version="1", XML inválido
 * que o navegador recusa em silêncio. Por isso o arredondamento só toca os
 * atributos `d` dos caminhos.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const PASTA = "public/casas";
const CASAS_DECIMAIS = 1;

/**
 * Um número decimal com o expoente que lhe pertencer. Casar o expoente junto é
 * o que permite reconhecê-lo e deixá-lo em paz — ver o docblock de `otimizar`.
 */
const NUMERO = /-?\d+\.\d+(?:[eE][-+]?\d+)?/g;

/** @param {string} n @returns {boolean} */
const temExpoente = (n) => /[eE]/.test(n);

/**
 * Comandos minúsculos (m l h v c s q t a) são RELATIVOS: cada ponto parte do
 * anterior. Arredondar ali soma o erro a cada segmento e o caminho vai
 * derivando — foi assim que o "65" sumiu do logo da bet365. Em comando
 * absoluto cada ponto é independente e o erro não se propaga, então é só aí
 * que o arredondamento não desloca a figura.
 *
 * Esta frase já disse que a bet365 tinha "56 comandos relativos", e o número
 * foi escrito às 16:02 de 06/09/2026 — quando `bet365.svg` ainda não existia
 * no repositório. A arte que lhe daria razão entrou às 21:05, com 2 KB e 56
 * letras de comando minúsculas, e saiu às 21:35, substituída pela de 76 KB que
 * ainda lá está: 88 caminhos, os 88 relativos, 1987 letras minúsculas. O número
 * valeu trinta minutos. A regra que ele servia para justificar nunca deixou de
 * valer, e é por isso que ela deixou de levar número.
 *
 * @param {string} d O atributo `d` de um `<path>`.
 * @returns {boolean}
 */
export function temComandoRelativo(d) {
  return /[mlhvcsqta]/.test(d);
}

/**
 * O `^\s*` e o `\s` depois de `xml` não são enfeite: sem eles o padrão apanha
 * qualquer instrução que comece por `<?xml`, o `<?xml-stylesheet?>` incluído, e
 * tira uma por passagem — com duas, `otimizar(otimizar(x))` deixava de ser
 * `otimizar(x)` e a promessa da linha de cima era falsa. Declaração XML há uma
 * só, e vem primeiro; é só ela que se tira.
 *
 * O padrão casa o número INTEIRO, expoente incluído, e o arredondamento só
 * acontece quando não há expoente. Sem isso mexia na mantissa e deixava o `e`
 * de pé: `1.23456e3` virava `1.2e3` — 1234,56 lidos como 1200, 34,56
 * unidades ao lado (#598).
 *
 * E não serve resolver com `(?!...)` depois do `\d+`: o motor retrocede até a
 * mantissa caber antes do `e` e a troca sai pior — `1.23456e3` daria `1.26e3`.
 * É por isso que a forma é casar tudo e decidir dentro da função, onde o teste
 * consegue ver a decisão.
 *
 * @param {string} svg O documento inteiro.
 * @returns {string} O mesmo documento reduzido. Rodar de novo devolve isto.
 */
export function otimizar(svg) {
  const fator = 10 ** CASAS_DECIMAIS;
  return svg
    .replace(/^\s*<\?xml\s[^?]*\?>\s*/, "")
    .replace(/\sd="([^"]+)"/g, (inteiro, d) => {
      if (temComandoRelativo(d)) return inteiro;
      return ` d="${d.replace(NUMERO, (n) =>
        temExpoente(n) ? n : String(Math.round(parseFloat(n) * fator) / fator)
      )}"`;
    })
    .replace(/\s+/g, " ")
    .replace(/>\s+</g, "><")
    .trim();
}

/**
 * Os SVG da pasta, em ordem alfabética, ou `null` se a pasta não existe.
 *
 * Desce a subpastas e aceita `.SVG` em maiúsculas. A trava promete cobrir os
 * vetores de `public/casas`, e ficheiro que ela não vê é ficheiro que fica
 * velho em silêncio — que é o defeito inteiro que ela existe para apanhar.
 * `readdirSync` também não promete ordem nenhuma, então a ordem é posta aqui
 * em vez de ser esperada.
 *
 * `null` é só pasta inexistente. Qualquer outro erro de leitura sobe: dizer
 * "a pasta não existe" quando o que houve foi falta de permissão é mentira,
 * e no modo de escrita seria mentira com código de saída verde.
 *
 * @param {string} [pasta]
 * @returns {string[] | null}
 */
export function logosDaPasta(pasta = PASTA) {
  let entradas;
  try {
    entradas = readdirSync(pasta, { recursive: true });
  } catch (erro) {
    if (erro.code === "ENOENT") return null;
    throw erro;
  }
  return entradas
    .map(String)
    .filter((f) => f.toLowerCase().endsWith(".svg"))
    .sort();
}

/**
 * O que cada arquivo é e o que seria, sem tocar no disco.
 *
 * Os dois modos do executor chamam isto e mais nada: é a mesma medida que
 * decide a queixa da conferência e o conteúdo da escrita, então não há como um
 * dos lados medir uma coisa e o outro gravar outra.
 *
 * ## `utf8Valido`, e por que a leitura passa pelos bytes (#599)
 *
 * `readFileSync(caminho, "utf8")` não falha com byte inválido: devolve `U+FFFD`
 * no lugar dele. O estrago vinha a seguir — o modo de escrita gravava esse
 * `U+FFFD` por cima do byte original, e a passagem seguinte ficava **verde**
 * sobre a acentuação já perdida. A trava abençoava o que ela própria tinha
 * corrompido.
 *
 * Então lê-se o buffer e compara-se com o que a descodificação devolve. Se não
 * baterem, o ficheiro não é UTF-8 e ninguém lhe toca: quem decide o que fazer
 * com isso é o executor, que reprova nos dois modos.
 *
 * O estrago só chega ao disco nos ficheiros que o otimizador reescreveria —
 * nos outros não há gravação nenhuma e não se perde nada. Medido no documento
 * que a prova de `otimizador.test.ts` constrói: 54 bytes em disco, e sem esta
 * conferência o modo de escrita deixava-os em 32.
 * Reprovar os dois casos é na mesma o que se quer, porque um ficheiro que não
 * é UTF-8 em public/casas é defeito mesmo que ninguém lhe toque.
 *
 * `antes` conta os bytes do **disco**, não os do texto recodificado. Num
 * ficheiro assim os dois números diferem — um `0xE9` solto ocupa um byte e sai
 * da descodificação com três —, e a conta de quanto se poupa mentiria antes de
 * qualquer arredondamento.
 *
 * @param {string[]} nomes Os arquivos, como `logosDaPasta` os devolve.
 * @param {string} [pasta]
 */
export function medirAPasta(nomes, pasta = PASTA) {
  return nomes.map((nome) => {
    const caminho = join(pasta, nome);
    const bruto = readFileSync(caminho);
    const original = bruto.toString("utf8");
    const utf8Valido = Buffer.compare(Buffer.from(original, "utf8"), bruto) === 0;
    const reduzido = otimizar(original);
    return {
      nome,
      caminho,
      original,
      reduzido,
      utf8Valido,
      antes: bruto.length,
      depois: Buffer.byteLength(reduzido),
      // Fica a comparação crua, e não `utf8Valido && ...`. Se um dia o executor
      // esquecer a conferência, é isto que faz a trava ficar VERMELHA justamente
      // nos ficheiros que o modo de escrita estragaria. Nos outros fica verde,
      // mas lá nada é gravado e nada se perde.
      mudaria: reduzido !== original,
    };
  });
}
