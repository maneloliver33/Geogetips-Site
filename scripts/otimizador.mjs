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
 * com coordenadas de oito casas decimais — puro ruído do tracer. Arredondar
 * para uma casa cortou 82% no arquivo da Betano e 37% no da 4play, sem
 * diferença visível nem a 4x de ampliação.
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
 * Comandos minúsculos (m l h v c s q t a) são RELATIVOS: cada ponto parte do
 * anterior. Arredondar ali soma o erro a cada segmento e o caminho vai
 * derivando — foi assim que o "65" sumiu do logo da bet365, que tem 56
 * comandos relativos. Em comando absoluto cada ponto é independente e o erro
 * não se propaga, então só nesse caso o arredondamento é seguro.
 *
 * @param {string} d O atributo `d` de um `<path>`.
 * @returns {boolean}
 */
export function temComandoRelativo(d) {
  return /[mlhvcsqta]/.test(d);
}

/**
 * @param {string} svg O documento inteiro.
 * @returns {string} O mesmo documento reduzido. Rodar de novo devolve isto.
 */
export function otimizar(svg) {
  const fator = 10 ** CASAS_DECIMAIS;
  return svg
    .replace(/<\?xml[^?]*\?>\s*/, "")
    .replace(/\sd="([^"]+)"/g, (inteiro, d) => {
      if (temComandoRelativo(d)) return inteiro;
      return ` d="${d.replace(/-?\d+\.\d+/g, (n) =>
        String(Math.round(parseFloat(n) * fator) / fator)
      )}"`;
    })
    .replace(/\s+/g, " ")
    .replace(/>\s+</g, "><")
    .trim();
}

/**
 * Os SVG da pasta, em ordem, ou `null` se a pasta não existe.
 *
 * @param {string} [pasta]
 * @returns {string[] | null}
 */
export function logosDaPasta(pasta = PASTA) {
  try {
    return readdirSync(pasta).filter((f) => f.endsWith(".svg"));
  } catch {
    return null;
  }
}

/**
 * O que cada arquivo é e o que seria, sem tocar no disco.
 *
 * Os dois modos do executor chamam isto e mais nada: é a mesma medida que
 * decide a queixa da conferência e o conteúdo da escrita, então não há como um
 * dos lados medir uma coisa e o outro gravar outra.
 *
 * @param {string[]} nomes Os arquivos, como `logosDaPasta` os devolve.
 * @param {string} [pasta]
 */
export function medirAPasta(nomes, pasta = PASTA) {
  return nomes.map((nome) => {
    const caminho = join(pasta, nome);
    const original = readFileSync(caminho, "utf8");
    const reduzido = otimizar(original);
    return {
      nome,
      caminho,
      original,
      reduzido,
      antes: Buffer.byteLength(original),
      depois: Buffer.byteLength(reduzido),
      mudaria: reduzido !== original,
    };
  });
}
