/**
 * Reduz os SVG de logo em `public/casas`, ou confere se já estão reduzidos.
 *
 * A lógica mora em `otimizador.mjs`; aqui decide-se o que fazer com ela e qual
 * é o código de saída.
 *
 *     node scripts/otimizar-logos.mjs            # escreve
 *     node scripts/otimizar-logos.mjs --conferir # reprova se algum mudaria
 *
 * ## `--conferir`, e por que ele existe (#595)
 *
 * É o mesmo papel que `--conferir` tem no `gerar-favicon.mjs`, e pela mesma
 * razão: artefato commitado que não está no estado que o seu gerador produz
 * apodrece calado.
 *
 * Calado foi literal. Dez logos nunca tinham passado por aqui, e ninguém
 * reparou porque nada reprovava: `piratepots`, `luna`, `rcasino`,
 * `luck-leopard`, `campeon`, `evo365`, `melbet`, `luck-volt`, `betaro` e
 * `finta`. Foram descobertas por acidente, ao rodar o script para duas logos
 * novas — ele varre a pasta toda, então mexeu nelas de passagem (#594).
 *
 * Juntas pesavam 111,9 KB em disco e saíram a 73,9 KB — 38,0 KB poupados, que
 * é o que esta conferência conta porque disco é o que ela lê. Na banda a
 * poupança é menor: 20,4 KB em gzip e 18,5 KB em brotli, que é o que a Vercel
 * serve. O número do disco não é o número do usuário, e dizer "servidos" para
 * o primeiro seria dobrar o ganho sem medir.
 *
 * Os três números são poupança, e cada um diz de quê. A primeira versão deste
 * parágrafo escrevia só "Eram 38,0 KB em disco": o mesmo 38,0, mas a fingir que
 * media o total. Perdera o "a mais" que a mensagem de erro da trava ainda tem,
 * mais abaixo, e com ele o antecedente (#604). Medir é
 * `git show 348d1a8~1:public/casas/<n>.svg` contra `git show 348d1a8:...` —
 * com `348d1a8^` o Git Bash come o circunflexo e dá poupança zero em tudo.
 *
 * ## O que ela recusa antes de gravar
 *
 * Arquivo que não seja UTF-8 válido é medido como os outros — `medirAPasta`
 * corre sobre a pasta toda — mas nenhum dos dois modos o grava nem o conta como
 * atrasado: a recusa vem logo a seguir à medida, antes de qualquer escrita.
 * `readFileSync(.., "utf8")` devolve `U+FFFD` no lugar do byte mau sem se
 * queixar, e gravar isso perdia o original — com a passagem seguinte verde por
 * cima do estrago. É a trava a abençoar o que ela própria corrompeu (#599).
 *
 * ## O que esta conferência NÃO diz
 *
 * Ela compara o arquivo com o que ESTE script produziria, e nada mais. Não diz
 * que a arte está certa, nem que o arredondamento não estragou um caminho —
 * mudar `otimizar()` muda junto o que ela cobra. Quem vigia o desenho é o olho
 * de quem cadastra a casa, e o `checar:contraste` vigia a tinta. Aqui mede-se a
 * única coisa que tem forma: o arquivo está, ou não está, no estado do gerador.
 *
 * ## Por que a escrita vem depois, e não atrás de uma bandeira
 *
 * `medirAPasta` é um passo só, igual nos dois modos, e o ramo da conferência
 * termina em `process.exit` antes de qualquer `writeFileSync`. Escrita nenhuma
 * é alcançável com `--conferir`, por forma e não por condição — um
 * `if (!conferir)` dentro do laço daria o mesmo resultado hoje e deixaria a
 * porta aberta para a próxima edição a esquecer. Trava que grava o que devia
 * cobrar passa sempre, e passaria em silêncio.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { PASTA, logosDaPasta, medirAPasta } from "./otimizador.mjs";

const kb = (n) => `${(n / 1024).toFixed(1).padStart(6)} KB`;
const corteDe = (m) => Math.round(((m.antes - m.depois) / m.antes) * 100);

const conferir = process.argv.includes("--conferir");
const arquivos = logosDaPasta();

if (arquivos === null) {
  if (conferir) {
    console.error(`logos: a pasta ${PASTA} não existe — não há o que conferir.`);
    process.exit(1);
  }
  console.log(`Pasta ${PASTA} não existe ainda — nada a fazer.`);
  process.exit(0);
}

if (arquivos.length === 0) {
  // Pasta vazia passaria a conferência sem medir nada, que é o jeito mais bobo
  // de uma trava mentir. Em modo de escrita é só um recado.
  if (conferir) {
    console.error(`logos: nenhum SVG em ${PASTA} — a trava não mediu nada.`);
    process.exit(1);
  }
  console.log(`Nenhum SVG em ${PASTA}.`);
  process.exit(0);
}

const medidas = medirAPasta(arquivos);

// Antes de qualquer outra coisa, e nos dois modos. Um ficheiro que não é UTF-8
// sai da leitura com `U+FFFD` no lugar do byte mau; gravá-lo assim perde o
// original e deixa a passagem seguinte verde sobre o estrago. Então não se
// grava nada enquanto houver um (#599).
const corrompidas = medidas.filter((m) => !m.utf8Valido);
if (corrompidas.length > 0) {
  console.error(
    `logos: ${corrompidas.length} arquivo(s) não são UTF-8 válido, e o otimizador` +
      " não os reescreve:\n"
  );
  for (const m of corrompidas) console.error(`  ${m.nome}`);
  console.error(
    "\nLer e regravar um destes troca o byte mau por U+FFFD e perde o original." +
      "\nConverta o arquivo para UTF-8 antes de o pôr em public/casas."
  );
  process.exit(1);
}

if (conferir) {
  const velhas = medidas.filter((m) => m.mudaria);
  if (velhas.length > 0) {
    const sobra = velhas.reduce((s, m) => s + (m.antes - m.depois), 0);
    console.error(
      `logos: ${velhas.length} de ${medidas.length} não passaram pelo otimizador.\n`
    );
    for (const m of velhas) {
      console.error(
        `  ${m.nome.padEnd(24)} ${kb(m.antes)} -> ${kb(m.depois)}  (-${corteDe(m)}%)`
      );
    }
    console.error(`\n  são ${kb(sobra).trim()} a mais em disco`);
    console.error("\nRode `npm run otimizar:logos` e commite public/casas.");
    process.exit(1);
  }

  console.log(
    `${medidas.length} logo(s) em ${PASTA}: todas no estado que o otimizador produz.`
  );
  process.exit(0);
}

for (const m of medidas) {
  // Não grava se não mudou nada: mantém o diff limpo em execuções repetidas.
  if (m.mudaria) writeFileSync(m.caminho, m.reduzido, "utf8");

  console.log(
    `  ${m.nome.padEnd(24)} ${kb(m.antes)} -> ${kb(m.depois)}  ${
      m.mudaria ? `(-${corteDe(m)}%)` : "(já otimizado)"
    }`
  );
}

const antesTotal = medidas.reduce((s, m) => s + m.antes, 0);
const depoisTotal = medidas.reduce((s, m) => s + m.depois, 0);
const gz = arquivos.reduce(
  (soma, f) => soma + gzipSync(readFileSync(join(PASTA, f))).length,
  0
);

console.log("");
console.log(`  ${arquivos.length} logo(s): ${kb(antesTotal)} -> ${kb(depoisTotal)}`);
console.log(`  servido comprimido: ${kb(gz)}`);
