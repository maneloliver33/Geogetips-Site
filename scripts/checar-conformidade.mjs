/**
 * Garante que o painel-ponte não vai ao ar sem conformidade (#209).
 *
 * O painel é a vitrine pública dos números do grupo: lucro, ROI, taxa de
 * acerto, curva e o feed de apostas. Até a #209 ele não tinha selo de idade,
 * aviso de risco, a frase que o separa de uma casa de apostas nem canal de
 * apoio — e nada no projeto notava a falta, porque `grep` só acha o que
 * alguém se lembra de procurar.
 *
 * ## Por que uma conferência, e não um teste de tela
 *
 * Porque o painel não sobe nesta máquina nem no CI: é HTML servido pelo
 * `HtmlService` do Apps Script, com template que só compila lá dentro. O
 * Playwright não tem endereço para abrir. A superfície que existe aqui é o
 * ARQUIVO, e é nele que se cobra — como o `checar:template` já faz com os
 * scriptlets, e pelo mesmo motivo.
 *
 * ## O que esta conferência prende, e o que ela não prende
 *
 * Prende a presença da frase, e prende ONDE ela está:
 *
 * - idade e risco têm de estar **antes** do `<? if (dados.erro) ?>`. Não é
 *   capricho de ordem: é a única posição que cumpre "visível sem rolar" em
 *   celular — num 375 de largura os cartões de KPI já começam abaixo da dobra
 *   — e que aparece também na tela de erro, onde cai quem abre o link e a
 *   planilha falhou;
 * - enquadramento e canal de apoio têm de estar **fora** do `if`, em qualquer
 *   das duas pontas. O rodapé pode continuar rodapé; o que não pode é sumir
 *   no estado de erro.
 *
 * O que ela **não** prende, e é bom estar escrito: presença não é
 * visibilidade. Um `display: none` no CSS, ou um texto de 1px, passariam —
 * a conferência lê o arquivo, não a tela pintada. Prender isso pediria subir
 * o painel, que é justamente o que não se pode fazer fora do Apps Script. O
 * que protege desse lado é o CSS morar no gerador, com a paleta, e não em
 * folha solta.
 *
 * Não prende tradução: o painel escreve português e o site escreve inglês, de
 * propósito (#224, #226). Prende o PAR — cada assunto é cobrado nas duas
 * superfícies de uma vez. É o que faz a #130 mover as duas juntas: no dia em
 * que alguém trocar o canal de apoio só no site,
 * esta conferência fica vermelha nomeando o painel que ficou atrás.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * O que a conformidade é feita, assunto por assunto.
 *
 * `onde` diz em que parte do `pagina.html` o trecho tem de estar: `topo` é
 * antes do `if` de erro, `fora` é qualquer ponta fora dele. Ver o docblock do
 * alto para o porquê de cada um.
 */
const EXIGIDO = [
  {
    assunto: "o selo de idade",
    onde: "topo",
    painel: "18+",
    site: "18+",
  },
  {
    assunto: "a proibição para menores",
    onde: "topo",
    painel: "Proibido para menores de 18 anos.",
    site: "Prohibited for anyone under 18.",
  },
  {
    assunto: "o aviso de risco",
    onde: "topo",
    painel: "Apostas envolvem risco de perda financeira.",
    site: "Betting involves a risk of financial loss.",
  },
  {
    assunto: "o conselho de não perseguir prejuízo",
    onde: "topo",
    painel: "nunca para recuperar prejuízos",
    site: "never to recover losses",
  },
  {
    assunto: "o que o GeogeTips não é",
    onde: "fora",
    painel:
      "Não somos casa de apostas, não intermediamos apostas e não garantimos retorno.",
    site: "We are not a bookmaker, we do not broker bets and we do not guarantee returns.",
  },
  {
    assunto: "o aviso sobre desempenho passado",
    onde: "fora",
    painel: "Desempenho passado não indica resultado futuro.",
    site: "Past performance does not indicate future results.",
  },
  {
    assunto: "o canal de apoio",
    onde: "fora",
    painel: "BeGambleAware",
    site: "BeGambleAware",
  },
  {
    assunto: "a linha de apoio em crise",
    onde: "fora",
    painel: "Samaritans 116 123",
    site: "Samaritans 116 123",
  },
];

/**
 * Espaço em branco vira um espaço só.
 *
 * Sem isto a conferência quebraria na formatação: o HTML dobra a frase do
 * aviso em três linhas, e "Não\n somos casa de apostas" não casa com
 * "Não somos casa de apostas". O navegador colapsa o espaço do mesmo jeito,
 * então comparar colapsado é comparar o que o leitor vê.
 */
function umEspaco(texto) {
  return texto.replace(/\s+/g, " ");
}

/**
 * Fora os comentários — e esta é a linha que impede um falso verde.
 *
 * Medido quando o par ainda era brasileiro, com esta função desligada: trocar
 * `forte: "Jogadores Anônimos"` por `forte: "GamCare"` no `moldura.ts` deixava
 * a conferência VERDE, porque o docblock logo acima explicava que o nome não se
 * traduz — e a busca no texto inteiro achava a frase na EXPLICAÇÃO. O
 * `pagina.html` tinha o mesmo buraco pelo motivo oposto: o comentário do rodapé
 * citava os dois nomes para dizer que a troca viria.
 *
 * A #307 fez justamente essa troca, e a função é a razão de ela não ter podido
 * passar pela metade: os dois docblocks continuam **citando** o par antigo, como
 * registro, e sem esta linha a conferência acharia "Jogadores Anônimos" no
 * comentário e daria verde com o nome fora da tela.
 *
 * Conferência que se satisfaz com o comentário sobre a regra, em vez da
 * regra, é pior que nenhuma: fica verde no dia em que o painel perde o canal
 * de apoio.
 */
function semComentario(texto) {
  return (
    texto
      // Bloco: `/* ... */` e `<!-- ... -->`, que é como os três arquivos
      // lidos aqui — o `pagina.html` do painel e os dois do site — explicam
      // as decisões.
      .replace(/\/\*[\s\S]*?\*\//g, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      // Linha: `//` só quando abre a linha, para não comer o "//" de um
      // endereço dentro de string.
      .replace(/^\s*\/\/.*$/gm, " ")
  );
}

const pagina = semComentario(
  readFileSync(join(raiz, "apps-script", "pagina.html"), "utf8")
);

/** O scriptlet que abre o estado de erro, e o que fecha o estado normal. */
const ABRE = "<? if (dados.erro) { ?>";
const FECHA = "<? } ?>";

const inicio = pagina.indexOf(ABRE);
const fim = pagina.lastIndexOf(FECHA);

if (inicio === -1 || fim === -1 || fim < inicio) {
  console.error(
    "Não achei o `if (dados.erro)` do pagina.html — a estrutura do painel mudou.\n" +
      "Esta conferência decide 'visível em qualquer estado' pela posição em relação\n" +
      "a esse scriptlet. Enquanto ela não souber onde ele está, não há conferência:\n" +
      "ajuste scripts/checar-conformidade.mjs junto com a mudança."
  );
  process.exit(1);
}

/** Antes do `if`: aparece nos dois estados, e antes de qualquer número. */
const topo = umEspaco(pagina.slice(0, inicio));

/** Fora do `if`: antes dele ou depois do `} ?>` que fecha o estado normal. */
const fora = topo + umEspaco(pagina.slice(fim + FECHA.length));

/**
 * O texto do site, com a emenda das strings desfeita.
 *
 * **Dois arquivos, e não um, desde a #297.** As três frases que o rodapé
 * divide com o FAQ e a calculadora passaram a morar em `conformidade.ts`,
 * porque estavam redigitadas nos três e tinham divergido. As que só o rodapé
 * diz continuam em `moldura.ts`. A superfície do site é o par.
 *
 * ## O que esta conferência deixou de poder provar, e quem prova agora
 *
 * Antes, achar a literal em `moldura.ts` era quase achar a frase no rodapé:
 * o arquivo **era** o rodapé. Agora a literal pode estar em `conformidade.ts`
 * com o rodapé tendo parado de lê-la, e o `grep` não vê referência.
 *
 * Quem prende isso é `src/texto/moldura.test.ts`, que compara o rodapé
 * **composto** com os oito assuntos inteiros, caractere por caractere — e
 * isso é mais forte do que presença de literal, porque lê o que vai à tela.
 * O que só esta conferência pode fazer continua intacto: o PAR com o
 * painel-ponte, que não sobe nesta máquina nem no CI e não tem teste nenhum.
 *
 * ## A emenda
 *
 * `moldura.ts` parte frase longa em duas com `+`, e a frase sobre a casa de
 * apostas era partida no meio de "we are not a bookmaker". Juntar o que o
 * JavaScript junta é o que faz a comparação ser com a frase, e não com o
 * jeito de escrevê-la.
 */
const ARQUIVOS_DO_SITE = ["conformidade.ts", "moldura.ts"];

const moldura = umEspaco(
  ARQUIVOS_DO_SITE.map((nome) =>
    semComentario(readFileSync(join(raiz, "src", "texto", nome), "utf8"))
  )
    .join(" ")
    .replace(/"\s*\+\s*"/g, "")
);

const problemas = [];

for (const item of EXIGIDO) {
  const onde = item.onde === "topo" ? topo : fora;
  const exigencia =
    item.onde === "topo"
      ? "antes do `if (dados.erro)`, para aparecer sem rolar e nos dois estados"
      : "fora do `if (dados.erro)`, para não sumir no estado de erro";

  if (!onde.includes(umEspaco(item.painel))) {
    problemas.push(
      `apps-script/pagina.html: falta ${item.assunto} — "${item.painel}"\n` +
        `      tem de estar ${exigencia}`
    );
  }

  if (!moldura.includes(umEspaco(item.site))) {
    problemas.push(
      `src/texto/{${ARQUIVOS_DO_SITE.join(",")}}: falta ${item.assunto} — "${item.site}"\n` +
        "      se a redação do site mudou de propósito, mude o par em " +
        "scripts/checar-conformidade.mjs\n" +
        "      e o do painel junto: as duas superfícies dizem a mesma coisa em " +
        "dois idiomas"
    );
  }
}

if (problemas.length) {
  console.error("Conformidade incompleta — o painel-ponte não pode ir ao ar assim:");
  for (const p of problemas) console.error(`  - ${p}`);
  process.exit(1);
}

console.log(
  `Conformidade conferida: ${EXIGIDO.length} assuntos, no painel-ponte e no site.`
);
