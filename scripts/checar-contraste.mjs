/**
 * Mede o contraste de cada pílula de casa contra a arte que leva dentro.
 *
 * O docblock de `BookieBadge.tsx` promete um chão: *"4,5:1 contra o ponto da
 * logo que se lê melhor"*. Até agora essa promessa era prosa. Na auditoria da
 * #557, **nove das casas** estavam abaixo dela e **sete comentários** davam um
 * número que a arte não tinha. Não foi descuido de ninguém: é o que acontece
 * com número escrito à mão — escreve-se uma vez, a arte muda ou a régua era
 * outra, e a frase fica a dizer o que já não é verdade.
 *
 * A #557 corrigiu os valores. Este script é o que impede que apodreçam outra
 * vez, e é ele quem passa a cobrar a promessa do docblock.
 *
 * ## A RÉGUA DECIDE A RESPOSTA
 *
 * Isto não é detalhe de implementação: durante a #557 três versões desta
 * medição deram três respostas diferentes para as mesmas casas, e duas delas
 * escondiam falhas reais. Cada regra abaixo está aqui porque a sua ausência
 * produziu um número errado que parecia certo.
 *
 * **Largura fixa de 512 px para vetor.** Ao tamanho de desenho o mesmo arquivo
 * mexe até 0,83 entre 1x e 12x; acima de ~4x assenta. Medir ao tamanho real
 * daria uma resposta por tamanho de tela, e nenhuma delas seria a resposta.
 *
 * **Bitmap mede-se ao tamanho que tem.** As dezassete `webp` já são uma grelha de
 * pixels fixa: ampliá-las a 512 não acrescenta informação nenhuma, só
 * interpolação — inventaria antialias que o arquivo não tem. A razão da régua
 * de 512 é a rasterização do vetor, que não se aplica aqui. Medi as duas
 * maneiras antes de decidir, e a diferença está registada no PR.
 *
 * **Juntar as cores vizinhas ANTES de as pesar**, por distância euclidiana 24,
 * com o centro ancorado na cor mais pesada do grupo. Agrupar por arredondamento
 * parte uma cor em duas na fronteira: na Betfast isso criou um balde de
 * antialias com 3% da arte que declarava 4,11 numa pílula que dá 3,89. E a
 * âncora é a cor mais pesada, não a média, porque a média puxa o valor na
 * direção do antialias — que é precisamente o que não se lê.
 *
 * **Só depois cortar a 5% da arte.** Cortar a 10% sem juntar zera a Milhão, que
 * é genuinamente multicolor e não tem nenhuma cor com 10%.
 *
 * **Ler o MELHOR ponto substancial, não o pior.** A Casa de Apostas tem a
 * metade escura a 4,3 e a clara a 15,6: a logo lê-se pela clara. Exigir que
 * toda a arte passe reprovaria logos legíveis.
 *
 * **Pixel da cor do fundo é FUNDO, não tinta.** Algumas artes trazem plano
 * próprio opaco, feito para se fundir na pílula — a Copa Win traz 48,7% de
 * preto puro sobre um `bg` quase preto, de propósito. Medir esse plano é
 * medi-lo contra si mesmo: dá 1,05 e não diz nada sobre a legibilidade da
 * tinta. Por isso as cores a menos de 24 de distância do `bg` saem da
 * conta, e as fatias dos 5% passam a ser calculadas sobre a TINTA, não sobre
 * todos os pixels opacos: o que o olho vê é a marca, e um detalhe com 4% do
 * arquivo é 8% do que se vê quando metade do arquivo é plano.
 *
 * Tirar cores só pode SUBIR o melhor contraste, nunca descer — as que saem
 * estão coladas ao fundo, portanto perto de 1. O efeito real é no corte dos
 * 5%, que promove detalhe pequeno. É a intenção: se metade do arquivo é
 * plano, a outra metade é a marca inteira. Arte que se funda POR COMPLETO no
 * fundo não passa por aqui — fica sem tinta nenhuma, e isso é reprovação
 * explícita, não silêncio.
 *
 * ## O QUE ESTE SCRIPT NÃO MEDE
 *
 * A pílula de uma casa SEM logo, que desenha nome e iniciais. Essa tem o seu
 * medidor em `BookieBadge.test.ts`, que faz a conta sobre o hex, e a varredura
 * de tela do `e2e/tema.spec.ts`. Fundo que serve a uma logo não serve a um
 * monograma — o círculo é branco a 22% por cima do `bg`, e clareia-o. Aqui
 * contam-se essas casas e diz-se o número; medi-las seria medir a coisa errada.
 *
 * Também não mede o contraste da pílula contra o CARTÃO: isso é outra
 * promessa, e tem a sua própria issue (#568, tema claro) e a #566, já fechada,
 * que deu contorno à pílula no escuro.
 *
 * ## PORQUE É UM SCRIPT E NÃO UM TESTE DE UNIDADE
 *
 * Rasterizar 137 arquivos com o `sharp` custa segundos, e o `npm run teste`
 * corre a cada edição. O projeto já separa assim o que é caro: `checar:cores`,
 * `checar:conformidade` e `checar:gerado` são todos portões à parte, e o CI
 * roda-os na mesma. O tempo medido está no PR.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { corpoDoRegistro } from "./sem-comentario.mjs";

const REGISTRO = "src/components/BookieBadge.tsx";
const PASTA = "public/casas";

/** O chão que o docblock promete. Muda aqui, muda a promessa — e vice-versa. */
const CHAO = 4.5;

/** Largura de rasterização do vetor. Ver "A RÉGUA DECIDE A RESPOSTA". */
const LARGURA = 512;

/** Distância euclidiana abaixo da qual duas cores são a mesma cor. */
const JUNTAR_ATE = 24;

/** Fatia mínima da TINTA para uma cor contar como ponto que se lê. */
const PESO_MINIMO = 5;

/**
 * Distância do `bg` abaixo da qual a cor é plano de fundo da arte, não tinta.
 *
 * É a mesma distância com que se juntam cores vizinhas, e de propósito: se dois
 * tons a menos de 24 são "a mesma cor" para efeitos de peso, então uma cor
 * a menos de 24 do fundo é o fundo.
 */
const COLADO_AO_FUNDO = JUNTAR_ATE;

/** Alfa abaixo do qual o pixel é transparente e não entra na conta. */
const OPACO = 240;

const lum = ([r, g, b]) => {
  const c = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};

const contraste = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

const hex2rgb = (h) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16));
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/**
 * As cores substanciais de um arquivo de arte, da mais pesada para a menos.
 *
 * Devolve `[]` quando o arquivo não tem pixel opaco nenhum — caso que quem
 * chama trata como falha de leitura, nunca como "arte sem cor".
 */
async function coresDaArte(arquivo) {
  const buf = readFileSync(join(PASTA, arquivo));
  let entrada = sharp(buf, { density: 96 });

  if (arquivo.endsWith(".svg")) {
    // O viewBox é a proporção real da arte, e pode divergir do width/height do
    // arquivo. Sem ele o Safari recorta a logo no site, e aqui a medição não
    // saberia a que altura rasterizar: as duas coisas são a mesma exigência.
    const vb =
      /viewBox="\s*([-\d.eE]+)[ ,]+([-\d.eE]+)[ ,]+([-\d.eE]+)[ ,]+([-\d.eE]+)/.exec(
        buf.toString("utf8")
      );
    if (!vb) return { cores: [], erro: "svg sem viewBox: não dá para saber a proporção" };
    const altura = Math.max(1, Math.round((Number(vb[4]) / Number(vb[3])) * LARGURA));
    entrada = entrada.resize({ width: LARGURA, height: altura, fit: "fill" });
  }

  const { data, info } = await entrada
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const exato = new Map();
  let opacos = 0;
  for (let i = 0; i < data.length; i += info.channels) {
    if (data[i + 3] < OPACO) continue;
    opacos += 1;
    const k = `${data[i]},${data[i + 1]},${data[i + 2]}`;
    exato.set(k, (exato.get(k) ?? 0) + 1);
  }
  if (!opacos) return { cores: [], erro: "nenhum pixel opaco" };

  const pontos = [...exato.entries()]
    .map(([k, q]) => ({ rgb: k.split(",").map(Number), q }))
    .sort((a, b) => b.q - a.q);

  const grupos = [];
  for (const p of pontos) {
    const g = grupos.find((x) => dist(x.centro, p.rgb) <= JUNTAR_ATE);
    if (g) {
      g.q += p.q;
      continue;
    }
    grupos.push({ centro: p.rgb, q: p.q });
  }

  // Sem corte nem fatia aqui: quem sabe o que é plano de fundo é quem conhece
  // o `bg`, e isso é a função abaixo.
  return { grupos: grupos.map((g) => ({ rgb: g.centro, q: g.q })), erro: null };
}

/**
 * O melhor contraste da TINTA de uma arte contra o fundo da pílula.
 *
 * Separa plano de fundo de tinta, re-baseia as fatias sobre a tinta, corta aos
 * 5% e devolve o maior contraste que sobra — mais o diagnóstico, para a queixa
 * poder dizer POR QUE falhou e não só que falhou.
 */
function medirTinta(grupos, bg) {
  const fundo = hex2rgb(bg);
  const tinta = grupos.filter((g) => dist(g.rgb, fundo) > COLADO_AO_FUNDO);
  const pesoDaTinta = tinta.reduce((n, g) => n + g.q, 0);
  const pesoTotal = grupos.reduce((n, g) => n + g.q, 0);
  const plano = ((pesoTotal - pesoDaTinta) / pesoTotal) * 100;

  if (!pesoDaTinta) {
    return { razao: null, erro: "a arte inteira está colada ao fundo da pílula", plano };
  }

  const substanciais = tinta.filter((g) => (g.q / pesoDaTinta) * 100 >= PESO_MINIMO);
  if (!substanciais.length) {
    return {
      razao: null,
      erro: `nenhuma cor da tinta chega a ${PESO_MINIMO}% dela`,
      plano,
    };
  }

  return {
    razao: Math.max(...substanciais.map((g) => contraste(g.rgb, fundo))),
    erro: null,
    plano,
  };
}

/**
 * Lê o registro como TEXTO, que é o que as três leituras dele fazem.
 *
 * `BookieBadge.tsx` é `.tsx` e o `tsconfig` tem `jsx: "preserve"`, então nada
 * em Node o importa. E `CASAS` não é exportado. Ler o texto é o caminho que
 * existe, não uma preferência.
 *
 * O recorte vem de `scripts/sem-comentario.mjs`, e não daqui, desde a #670.
 * Até lá esta função fatiava o texto cru e casava `nome: "` sobre ele, então um
 * comentário com essa forma era lido como declaração de casa — e aqui isso
 * reprovaria a `main` por uma frase, porque esta é trava de CI. O defeito é o
 * da #657, que tinha consertado só as leituras de dentro da suíte.
 */
function lerRegistro() {
  const corpo = corpoDoRegistro(readFileSync(REGISTRO, "utf8"));
  if (!corpo) throw new Error(`não achei "const CASAS" em ${REGISTRO}`);

  return corpo
    .split(/\n {2}\{/)
    .slice(1)
    .map((bruto) => ({
      nome: /nome: "([^"]+)"/.exec(bruto)?.[1],
      bg: /bg: "(#[0-9A-Fa-f]{6})"/.exec(bruto)?.[1],
      logo: /logo: "([^"]+)"/.exec(bruto)?.[1],
      logoCompacta: /logoCompacta: "([^"]+)"/.exec(bruto)?.[1],
    }));
}

const casas = lerRegistro();
const semNome = casas.filter((c) => !c.nome).length;
if (semNome) {
  console.error(`Não consegui ler o nome de ${semNome} entrada(s) do registro.`);
  process.exit(1);
}

const comLogo = casas.filter((c) => c.logo);
const semLogo = casas.filter((c) => !c.logo);

/*
 * A unidade medida é a ARTE, não a casa.
 *
 * Quem tem arte compacta tem duas, e fundo que serve a uma não serve
 * necessariamente à outra: é a mesma lição da #553, onde o monograma reprovava
 * no fundo em que o nome passava. O símbolo tem outra forma, outra área e pode
 * ter outra cor dominante que o letreiro — medir só a comprida deixaria a
 * compacta entrar sem régua nenhuma (#617).
 */
const artes = comLogo.flatMap((c) =>
  [c.logo, c.logoCompacta]
    .filter(Boolean)
    .map((arquivo) => ({ ...c, arquivo, compacta: arquivo === c.logoCompacta }))
);

// Rede por baixo de tudo: se o registro mudar de forma e o parser passar a ler
// zero casas, o laço abaixo não reclama de nada e o script diria "tudo certo"
// sem ter medido coisa nenhuma. Portão que não distingue "está tudo bem" de
// "não li nada" dá a senha em vez de a cobrar.
if (casas.length < 100) {
  console.error(
    `Li só ${casas.length} casas do registro: o parser deve ter saído do lugar.`
  );
  process.exit(1);
}

// A arte na pasta e a arte que o registro reivindica são duas listas, e
// divergir é exatamente o que ninguém vê acontecer.
const naPasta = new Set(readdirSync(PASTA));
const problemas = [];
const medidas = [];

for (const casa of artes) {
  if (!casa.bg) {
    problemas.push(`${casa.nome}: não consegui ler o bg`);
    continue;
  }
  if (!naPasta.has(casa.arquivo)) {
    problemas.push(
      `${casa.nome}: o registro aponta ${casa.arquivo}, que não está em ${PASTA}`
    );
    continue;
  }

  const { grupos, erro } = await coresDaArte(casa.arquivo);
  if (erro) {
    problemas.push(`${casa.nome}: ${erro} (${casa.arquivo})`);
    continue;
  }

  const { razao, erro: semTinta, plano } = medirTinta(grupos, casa.bg);
  if (semTinta) {
    problemas.push(`${casa.nome}: ${semTinta} (${casa.arquivo})`);
    continue;
  }

  medidas.push({
    nome: casa.compacta ? `${casa.nome} (compacta)` : casa.nome,
    bg: casa.bg,
    razao,
    plano,
    arquivo: casa.arquivo,
  });
}

const reprovadas = medidas
  .filter((m) => m.razao < CHAO)
  .sort((a, b) => a.razao - b.razao);

// Segunda rede, do outro lado: toda ARTE tem de ter saído medida ou
// reclamada. Caminho que caia fora dos dois some sem deixar rasto.
if (medidas.length + problemas.length !== artes.length) {
  problemas.push(
    `medi ${medidas.length} e reclamei de ${problemas.length}, mas o registro tem ${artes.length} artes`
  );
}

if (problemas.length || reprovadas.length) {
  console.error("Contraste da logo contra o fundo da pílula:");
  for (const p of problemas) console.error(`  - ${p}`);
  for (const r of reprovadas) {
    console.error(
      `  - ${r.nome}: ${r.razao.toFixed(2)}:1 sobre ${r.bg}, abaixo do chão de ${CHAO}:1` +
        ` (${r.arquivo}, ${r.plano.toFixed(0)}% da arte é plano de fundo)`
    );
  }
  console.error(
    "\nO chão está prometido no docblock de BookieBadge.tsx. Para repor: mova a"
  );
  console.error(
    "luminosidade do bg mantendo matiz e saturação, e meça outra vez — não mexa no chão."
  );
  process.exit(1);
}

if (process.argv.includes("--todas")) {
  for (const m of [...medidas].sort((a, b) => a.razao - b.razao)) {
    console.log(
      `${m.razao.toFixed(2).padStart(6)}  ${m.plano.toFixed(0).padStart(3)}% plano  ${m.nome}`
    );
  }
}

const pior = medidas.reduce((a, b) => (a.razao < b.razao ? a : b));
const vetor = medidas.filter((m) => m.arquivo.endsWith(".svg")).length;
console.log(
  `Contraste conferido em ${medidas.length} artes de ${comLogo.length} casas, ` +
    `${artes.length - comLogo.length} delas compactas (${vetor} svg a ${LARGURA}px, ` +
    `${medidas.length - vetor} bitmap ao tamanho real): todas acima de ${CHAO}:1. ` +
    `A mais apertada é a ${pior.nome}, a ${pior.razao.toFixed(2)}:1.`
);
if (semLogo.length) {
  console.log(
    `${semLogo.length} casa(s) sem logo não entram aqui: nome e iniciais medem-se em BookieBadge.test.ts.`
  );
}
