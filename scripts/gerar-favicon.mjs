#!/usr/bin/env node
/**
 * Gera `public/favicon.ico` a partir da marca que o site já desenha.
 *
 * ## Por que um arquivo estático, e não mais uma rota
 *
 * O site já serve o ícone da aba por `src/app/icon.tsx`, e a página declara
 * `<link rel="icon" href="/icon?...">`. Mas a sonda do `/favicon.ico` é feita
 * por navegador velho e por rastreador **antes** de ler qualquer HTML, então
 * ela não vê aquele `<link>`. Até a #365, essa sonda caía no segmento
 * `[locale]`, o Next lançava `NoFallbackError` e cada tentativa escrevia pilha
 * de erro no log da função.
 *
 * Um arquivo em `public/` responde sem passar pelo middleware e sem acordar
 * função nenhuma, que é exatamente o caminho que estava gritando.
 *
 * ## Por que gerado, e não desenhado à mão
 *
 * Porque um `.ico` datilografado é uma segunda cópia da marca, e cópia de
 * desenho envelhece calada: mudar o G em `MarcaG.tsx` deixaria a aba com o G
 * antigo, sem nada acusando. Este script **lê a geometria do próprio
 * componente** e as cores de `cores.ts` — não as redigita.
 *
 * ## Por que `--conferir` não compara bytes
 *
 * Seria o natural, e era o que `gerar-apps-script.mjs` fazia até a #309
 * aposentar o painel-ponte. Aqui não dá: o
 * `sharp` traz binário do libvips por plataforma, e o PNG que ele escreve no
 * Windows não é byte a byte o mesmo que no Linux do CI. Comparar bytes
 * reprovaria toda rodada de CI sem nada estar errado.
 *
 * Então a conferência é das **entradas**: o resumo da geometria e das cores que
 * produziram o arquivo fica em `scripts/favicon.fonte.json`, e `--conferir`
 * recalcula esse resumo do código de hoje e compara. É o que pega o risco real
 * — a marca mudar e o ícone ficar velho —, e é independente de plataforma.
 *
 * Ela também abre o `.ico` e confere a estrutura: assinatura, quantos ícones, e
 * que cada entrada aponta para um PNG de verdade. Sem isso, um arquivo truncado
 * passaria com o resumo certo.
 *
 * ## Uso
 *
 *     node scripts/gerar-favicon.mjs            # escreve public/favicon.ico
 *     node scripts/gerar-favicon.mjs --conferir # falha se estiver velho
 */

import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import sharp from "sharp";

const RAIZ = path.resolve(import.meta.dirname, "..");
const MARCA = path.join(RAIZ, "src/components/MarcaG.tsx");
const CORES_TS = path.join(RAIZ, "src/lib/cores.ts");
const ICONE_TSX = path.join(RAIZ, "src/app/icon.tsx");
const DESTINO = path.join(RAIZ, "public/favicon.ico");
const FONTE = path.join(RAIZ, "scripts/favicon.fonte.json");

/**
 * Os tamanhos que entram no arquivo.
 *
 * 16 é a aba e o favorito; 32 é a aba em tela de alta densidade; 48 é o atalho
 * na área de trabalho do Windows. Acima disso o navegador usa o `<link>` da
 * página, que é PNG e já existe.
 */
const TAMANHOS = [16, 32, 48];

/** Lê um valor entre aspas de uma declaração `const NOME = "..."`. */
function texto(fonte, nome, arquivo) {
  const achado = fonte.match(new RegExp(`const ${nome} = "([^"]+)"`));
  if (!achado) {
    throw new Error(
      `${nome} não foi achado em ${path.relative(RAIZ, arquivo)}. ` +
        "Este script lê a geometria do componente em vez de redigitá-la; " +
        "se a declaração mudou de forma, é aqui que se acerta."
    );
  }
  return achado[1];
}

/** Lê os nós da órbita: `{ cx, cy, r }` em sequência. */
function nos(fonte) {
  const bloco = fonte.match(/const NOS = \[([\s\S]*?)\];/);
  if (!bloco) throw new Error("NOS não foi achado em MarcaG.tsx.");
  const achados = [...bloco[1].matchAll(/cx: ([\d.]+), cy: ([\d.]+), r: ([\d.]+)/g)].map(
    (m) => ({ cx: Number(m[1]), cy: Number(m[2]), r: Number(m[3]) })
  );
  if (achados.length === 0) throw new Error("NOS está vazio em MarcaG.tsx.");
  return achados;
}

/** Lê uma cor do primeiro objeto de `cores.ts`, que é o tema claro. */
function cor(fonte, nome) {
  const achado = fonte.match(new RegExp(`${nome}: "(#[0-9A-Fa-f]{6})"`));
  if (!achado) throw new Error(`A cor ${nome} não foi achada em cores.ts.`);
  return achado[1];
}

/** Lê um número de uma propriedade de estilo em `icon.tsx`. */
function numeroDoIcone(fonte, nome, padrao) {
  const achado = fonte.match(new RegExp(`${nome}[:=]\\s*\\{?\\s*(\\d+)`));
  return achado ? Number(achado[1]) : padrao;
}

/** Tudo o que o desenho precisa, lido do código e de lugar nenhum mais. */
function lerAFonte() {
  const marca = readFileSync(MARCA, "utf8");
  const cores = readFileSync(CORES_TS, "utf8");
  const icone = readFileSync(ICONE_TSX, "utf8");

  const largura = marca.match(/strokeWidth=\{(\d+)\}/);
  const contorno = [...marca.matchAll(/strokeWidth=\{(\d+)\}/g)];

  return {
    caixa: texto(marca, "CAIXA", MARCA),
    traco: texto(marca, "TRACO_DO_G", MARCA),
    nos: nos(marca),
    tracoLargura: largura ? Number(largura[1]) : 7,
    noContorno: contorno.length > 1 ? Number(contorno[1][1]) : 3,
    // As cores e a composição são as mesmas do ícone da aba: quadrado escuro
    // (`CORES.text`), G claro (`CORES.bg`), nós roxos (`CORES.accent`).
    fundo: cor(cores, "text"),
    tinta: cor(cores, "bg"),
    no: cor(cores, "accent"),
    // `icon.tsx` desenha a marca com 25 numa caixa de 32, e arredonda o
    // quadrado em 7. As duas proporções vêm de lá para a aba não ter dois
    // ícones com respiro diferente.
    marcaEm32: numeroDoIcone(icone, "tamanho", 25),
    raioEm32: numeroDoIcone(icone, "borderRadius", 7),
  };
}

/** O SVG de um tamanho, com a marca centrada no quadrado arredondado. */
function svgDe(f, lado) {
  const marca = (f.marcaEm32 / 32) * lado;
  const raio = (f.raioEm32 / 32) * lado;
  const borda = (lado - marca) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}" viewBox="0 0 ${lado} ${lado}">
  <rect width="${lado}" height="${lado}" rx="${raio}" fill="${f.fundo}"/>
  <svg x="${borda}" y="${borda}" width="${marca}" height="${marca}" viewBox="${f.caixa}">
    <path d="${f.traco}" fill="none" stroke="${f.tinta}" stroke-width="${f.tracoLargura}" stroke-linecap="round" stroke-linejoin="round"/>
${f.nos
  .map(
    (n) =>
      `    <circle cx="${n.cx}" cy="${n.cy}" r="${n.r}" fill="${f.no}" stroke="${f.fundo}" stroke-width="${f.noContorno}"/>`
  )
  .join("\n")}
  </svg>
</svg>`;
}

/**
 * Empacota os PNGs num `.ico`.
 *
 * O formato é simples: cabeçalho de 6 bytes, uma entrada de 16 bytes por
 * imagem, e depois os dados. `.ico` aceita PNG dentro desde o Vista, e é o que
 * todo navegador que ainda pede `/favicon.ico` entende.
 */
function empacotar(imagens) {
  const CABECALHO = 6;
  const ENTRADA = 16;
  const cabecalho = Buffer.alloc(CABECALHO);
  cabecalho.writeUInt16LE(0, 0); // reservado
  cabecalho.writeUInt16LE(1, 2); // 1 = ícone
  cabecalho.writeUInt16LE(imagens.length, 4);

  let deslocamento = CABECALHO + ENTRADA * imagens.length;
  const entradas = [];
  for (const { lado, png } of imagens) {
    const e = Buffer.alloc(ENTRADA);
    e.writeUInt8(lado === 256 ? 0 : lado, 0);
    e.writeUInt8(lado === 256 ? 0 : lado, 1);
    e.writeUInt8(0, 2); // paleta: nenhuma
    e.writeUInt8(0, 3); // reservado
    e.writeUInt16LE(1, 4); // planos
    e.writeUInt16LE(32, 6); // bits por pixel
    e.writeUInt32LE(png.length, 8);
    e.writeUInt32LE(deslocamento, 12);
    entradas.push(e);
    deslocamento += png.length;
  }

  return Buffer.concat([cabecalho, ...entradas, ...imagens.map((i) => i.png)]);
}

/**
 * Serializa com as chaves em ordem, **em toda a profundidade**.
 *
 * Escrito à mão porque a forma curta não serve, e a fabricação provou: com
 * `JSON.stringify(f, Object.keys(f).sort())` o segundo argumento é lista de
 * permissão de propriedades, e ela vale também para os objetos de dentro. Os
 * nós da órbita, que têm `cx`, `cy` e `r`, saíam como `{}` — engordar um nó de
 * 5,6 para 9,9 não mudava o resumo, e a guarda dizia "em dia" com a marca
 * mudada. Era exatamente o caso que ela existe para pegar.
 */
function estavel(valor) {
  if (Array.isArray(valor)) return `[${valor.map(estavel).join(",")}]`;
  if (valor && typeof valor === "object") {
    return `{${Object.keys(valor)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${estavel(valor[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(valor);
}

/** O resumo das entradas, que é o que `--conferir` compara. */
function resumoDaFonte(f) {
  return {
    tamanhos: TAMANHOS,
    resumo: createHash("sha256").update(estavel(f)).digest("hex"),
  };
}

/** Abre o `.ico` e confere que ele é o que diz ser. */
function estruturaDoIco(bytes) {
  if (bytes.length < 6) throw new Error("o arquivo é menor que o cabeçalho");
  if (bytes.readUInt16LE(0) !== 0 || bytes.readUInt16LE(2) !== 1) {
    throw new Error("não tem a assinatura de um .ico");
  }
  const quantos = bytes.readUInt16LE(4);
  const lados = [];
  for (let i = 0; i < quantos; i += 1) {
    const base = 6 + 16 * i;
    const lado = bytes.readUInt8(base) || 256;
    const tamanho = bytes.readUInt32LE(base + 8);
    const onde = bytes.readUInt32LE(base + 12);
    if (onde + tamanho > bytes.length) {
      throw new Error(`a entrada de ${lado}px aponta para fora do arquivo`);
    }
    const assinatura = bytes.subarray(onde, onde + 8);
    if (
      !assinatura.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    ) {
      throw new Error(`a entrada de ${lado}px não aponta para um PNG`);
    }
    lados.push(lado);
  }
  return lados;
}

async function principal() {
  const conferir = process.argv.includes("--conferir");
  const fonte = lerAFonte();
  const esperado = resumoDaFonte(fonte);

  if (conferir) {
    let guardado;
    try {
      guardado = JSON.parse(readFileSync(FONTE, "utf8"));
    } catch {
      console.error(
        "favicon: scripts/favicon.fonte.json não existe ou não é JSON.\n" +
          "Rode `npm run gerar:favicon` e commite os dois arquivos."
      );
      process.exit(1);
    }

    let lados;
    try {
      lados = estruturaDoIco(readFileSync(DESTINO));
    } catch (erro) {
      console.error(`favicon: public/favicon.ico está quebrado — ${erro.message}.`);
      process.exit(1);
    }

    const problemas = [];
    if (guardado.resumo !== esperado.resumo) {
      problemas.push(
        "a marca ou as cores mudaram desde que o ícone foi gerado — " +
          "o G da aba ficaria velho sem ninguém notar"
      );
    }
    if (lados.join(",") !== TAMANHOS.join(",")) {
      problemas.push(
        `o .ico tem ${lados.join(", ")}px, e este script escreve ${TAMANHOS.join(", ")}px`
      );
    }

    if (problemas.length > 0) {
      console.error("favicon: o ícone commitado está velho.\n");
      for (const p of problemas) console.error(`  - ${p}`);
      console.error(
        "\nRode `npm run gerar:favicon` e commite public/favicon.ico com o .fonte.json."
      );
      process.exit(1);
    }

    console.log(
      `favicon: em dia — ${lados.join(", ")}px, resumo ${esperado.resumo.slice(0, 12)}`
    );
    return;
  }

  const imagens = [];
  for (const lado of TAMANHOS) {
    const png = await sharp(Buffer.from(svgDe(fonte, lado)))
      .resize(lado, lado)
      .png({ compressionLevel: 9 })
      .toBuffer();
    imagens.push({ lado, png });
  }

  const ico = empacotar(imagens);
  estruturaDoIco(ico);
  writeFileSync(DESTINO, ico);
  // Escrito na mão, e não por `JSON.stringify(..., null, 2)`, para sair já no
  // formato do Biome: ele põe array curto numa linha só, e o `stringify` quebra
  // em quatro. Com os dois discordando, gerar o ícone reprovaria o `lint`, e
  // formatar mudaria o arquivo que o gerador acabou de escrever — um ciclo que
  // não fecha.
  writeFileSync(
    FONTE,
    `{\n  "tamanhos": [${esperado.tamanhos.join(", ")}],\n  "resumo": "${esperado.resumo}"\n}\n`
  );
  console.log(
    `favicon: public/favicon.ico com ${TAMANHOS.join(", ")}px, ${ico.length} bytes.`
  );
}

await principal();
