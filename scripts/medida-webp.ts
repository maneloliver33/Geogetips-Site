/**
 * Largura e altura de uma WebP, lidas do cabeçalho.
 *
 * ## Por que se lê o cabeçalho à mão
 *
 * Quem chama isto quer conferir que o `logoRatio` do registro bate com o
 * arquivo. Chamar um decodificador para saber dois inteiros custa o preço de
 * descomprimir a imagem inteira, e a suíte mede dezenas delas. O cabeçalho
 * RIFF traz a medida nos primeiros trinta bytes.
 *
 * O risco de ler à mão é a forma mudar e a conta passar a devolver lixo
 * calado. Por isso cada forma confere a própria assinatura antes de ler, e
 * tudo o que não se reconhece devolve `null` — que quem chama trata como
 * reprovação, nunca como "não se aplica".
 *
 * ## As três formas, e por que são três
 *
 * Até à #677 isto só lia **VP8X**, e o docblock de então dizia porquê: todas
 * as WebP do registro eram VP8X, que é o que o encoder produz quando a arte
 * tem canal alfa — e todas tinham. Era observação verdadeira sobre o passado,
 * não regra sobre o formato. A primeira arte sem transparência real a chegar
 * ao registro foi a Overtime (#678), que traz plano próprio opaco, e o `sharp`
 * grava isso como `VP8L`. As quatro combinações de `sharp` para ela — com e
 * sem perda, com e sem canal alfa opaco — deram `VP8L` ou `VP8 `, nenhuma
 * VP8X: o encoder deita fora um alfa que não transporta nada.
 *
 * Onde cada forma guarda a medida, contando a partir do byte 0 do arquivo:
 *
 * - `VP8X`: dois inteiros de 24 bits little-endian, **menos um**, nos bytes
 *   24–26 e 27–29.
 * - `VP8L`: o byte 20 vale `0x2F`, e os quatro seguintes, lidos como um
 *   inteiro little-endian, trazem a largura **menos uma** nos 14 bits baixos e
 *   a altura **menos uma** nos 14 seguintes.
 * - `VP8 ` (o espaço faz parte do nome): quadro-chave, com o código de início
 *   `0x9D 0x01 0x2A` nos bytes 23–25, e depois dois inteiros de 16 bits dos
 *   quais valem os 14 bits baixos. Aqui a medida é o valor, sem o menos um.
 *
 * O "menos um" de duas delas e não da terceira não é distração: é o formato. A
 * prova que o cobre gera a mesma arte nas três formas e exige que as três
 * devolvam a mesma medida — se um dos ajustes se perder, as contas divergem.
 */
export function medidaWebp(b: Buffer): [number, number] | null {
  if (b.length < 25) return null;
  if (b.toString("ascii", 0, 4) !== "RIFF") return null;
  if (b.toString("ascii", 8, 12) !== "WEBP") return null;

  const forma = b.toString("ascii", 12, 16);

  if (forma === "VP8X") {
    if (b.length < 30) return null;
    const lerTres = (i: number) => b[i] + (b[i + 1] << 8) + (b[i + 2] << 16);
    return [lerTres(24) + 1, lerTres(27) + 1];
  }

  if (forma === "VP8L") {
    if (b[20] !== 0x2f) return null;
    const v = b.readUInt32LE(21);
    return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1];
  }

  if (forma === "VP8 ") {
    if (b.length < 30) return null;
    if (b[23] !== 0x9d || b[24] !== 0x01 || b[25] !== 0x2a) return null;
    return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  }

  return null;
}
