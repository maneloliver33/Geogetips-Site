/**
 * Prova do leitor de cabeçalho WebP (#677).
 *
 * A prova que importa não é "o leitor devolve um número": é que as **três**
 * formas do formato, geradas da mesma arte, devolvem a **mesma** medida. Sem
 * isso, o "menos um" que duas delas têm e a terceira não passaria despercebido
 * — daria uma diferença de um pixel, que é o tipo de erro que nenhuma tela
 * acusa e que vai direto para o `logoRatio`.
 *
 * O caso negativo é parte da prova, e não enfeite: o leitor tinha de devolver
 * `null` para o que não sabe ler, porque quem chama trata `null` como
 * reprovação. Um leitor que adivinhasse passaria a deixar entrar arte
 * corrompida.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { medidaWebp } from "./medida-webp";

/** Arte que já está no registro, para a prova partir de bytes reais. */
const ORIGEM = join("public", "casas", "bullsw.webp");

describe("medidaWebp", () => {
  it("lê a arte do registro como ela está", () => {
    const medida = medidaWebp(readFileSync(ORIGEM));
    expect(medida).toEqual([478, 148]);
  });

  it("dá a mesma medida nas três formas do formato", async () => {
    const cru = sharp(ORIGEM);
    const formas: Record<string, Buffer> = {
      VP8L: await cru.clone().webp({ lossless: true }).toBuffer(),
      "VP8 ": await cru.clone().removeAlpha().webp({ quality: 90 }).toBuffer(),
      // Com alfa real e com perda é a combinação que produz o contêiner
      // estendido, que é a única que o leitor conhecia até à #677.
      VP8X: await cru.clone().webp({ quality: 90 }).toBuffer(),
    };

    // Controle positivo: se o `sharp` mudar de encoder e produzir três vezes a
    // mesma forma, a prova acima passaria sem provar nada.
    for (const [esperada, bytes] of Object.entries(formas)) {
      expect(bytes.toString("ascii", 12, 16), `forma de ${esperada}`).toBe(esperada);
    }

    for (const [forma, bytes] of Object.entries(formas)) {
      expect(medidaWebp(bytes), `medida de ${forma}`).toEqual([478, 148]);
    }
  });

  it("devolve null para o que não sabe ler", () => {
    const bom = readFileSync(ORIGEM);

    const truncado = bom.subarray(0, 20);
    expect(medidaWebp(truncado), "arquivo truncado").toBeNull();

    const naoRiff = Buffer.from(bom);
    naoRiff.write("XXXX", 0, "ascii");
    expect(medidaWebp(naoRiff), "sem RIFF").toBeNull();

    const naoWebp = Buffer.from(bom);
    naoWebp.write("AVI ", 8, "ascii");
    expect(medidaWebp(naoWebp), "RIFF que não é WebP").toBeNull();

    const formaEstranha = Buffer.from(bom);
    formaEstranha.write("VP9X", 12, "ascii");
    expect(medidaWebp(formaEstranha), "forma desconhecida").toBeNull();
  });

  it("devolve null quando a assinatura interna não bate", async () => {
    // Forma certa no contêiner, lixo dentro. Sem esta conferência o leitor
    // devolveria dois números lidos de bytes quaisquer, e seriam aceites.
    const semPerda = await sharp(ORIGEM).webp({ lossless: true }).toBuffer();
    expect(medidaWebp(semPerda), "controle: a VP8L boa lê-se").toEqual([478, 148]);
    const vp8lPodre = Buffer.from(semPerda);
    vp8lPodre[20] = 0x00;
    expect(medidaWebp(vp8lPodre), "VP8L sem a assinatura 0x2F").toBeNull();

    const comPerda = await sharp(ORIGEM).removeAlpha().webp({ quality: 90 }).toBuffer();
    expect(medidaWebp(comPerda), "controle: a VP8 boa lê-se").toEqual([478, 148]);
    const vp8Podre = Buffer.from(comPerda);
    vp8Podre[24] = 0x00;
    expect(medidaWebp(vp8Podre), "VP8 sem o código de início").toBeNull();
  });
});
