/**
 * Os oito assuntos de conformidade, numa lista só, conferidos contra os
 * arquivos que os escrevem (#209).
 *
 * Nasceu para o painel-ponte, que era a vitrine pública dos números do grupo e
 * até a #209 ia ao ar sem selo de idade, aviso de risco, a frase que o separa
 * de uma casa de apostas nem canal de apoio — e nada no projeto notava a
 * falta, porque `grep` só acha o que alguém se lembra de procurar.
 *
 * ## O que ela era, e o que ela é
 *
 * Ela cobrava o **par**: cada assunto nas duas superfícies de uma vez, painel
 * em português e site em inglês. Isso era o que só ela podia fazer, porque o
 * painel não subia nesta máquina nem no CI — era HTML do `HtmlService`, com
 * template que só compilava dentro do Apps Script, e o Playwright não tinha
 * endereço para abrir.
 *
 * A #309 aposentou o painel. O par não existe mais, e o que sobra é a **lista
 * única dos oito assuntos** — um lugar onde se lê, de cima a baixo, o que a
 * conformidade é feita.
 *
 * ## Ela é a mais fraca das três, e isso está medido
 *
 * | quem | o que prende |
 * | --- | --- |
 * | `src/texto/moldura.test.ts` | a redação exata da frase composta, caractere por caractere |
 * | `e2e/conformidade-na-tela.spec.ts` | que a frase **chega à tela** pintada |
 * | esta | que a literal existe em algum dos dois arquivos de texto |
 *
 * As duas de cima são estritamente mais fortes. Esta passa com um
 * `display: none`, com texto de 1px, e com a literal presente num arquivo que
 * o rodapé parou de ler — o docblock de `ARQUIVOS_DO_SITE` abaixo explica como
 * isso virou possível na #297.
 *
 * O que ela tem que as outras não têm é ser **uma lista**. As oito frases, nos
 * oito assuntos, num arquivo, sem precisar ler três testes para saber do que a
 * conformidade é feita.
 *
 * ## A decisão, de 13/12/2026: ela fica
 *
 * A #385 perguntou se valia um passo de CI, e a resposta é sim. O custo é meio
 * segundo; o que se ganha é a lista legível de cima a baixo, que serve a quem
 * chega e serve a uma auditoria. Para controle de conformidade legal, camada
 * fina ainda é camada.
 *
 * O que ela **não** é, e não pode ser lida como se fosse: uma segunda opinião.
 * Quem apagar um assunto do rodapé vai editar os três na mesma mudança — ela é
 * uma terceira cópia da mesma lista, não uma verificação independente. Quem
 * pegaria o apagamento são o `moldura.test.ts`, por igualdade exata, e o e2e,
 * que lê a tela.
 *
 * ## E o `semComentario` abaixo não é zelo excessivo
 *
 * Em 12/12/2026, medindo esta própria issue, eu escrevi três versões de um
 * script que quebrava cada frase na fonte para ver que camada pegava. As três
 * deram número errado, e sempre pela mesma causa: trocavam a primeira
 * ocorrência da literal, que nos arquivos de texto costuma estar **dentro de um
 * docblock** que cita a frase. Era exatamente o buraco que o `semComentario`
 * existe para fechar, e eu caí nele três vezes enquanto media a camada que o
 * evita.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * Do que a conformidade é feita, assunto por assunto.
 *
 * Até a #309 cada entrada trazia também a frase do painel, em português, e um
 * `onde` dizendo em que parte do `pagina.html` ela tinha de estar — `topo` era
 * antes do `if` de erro, `fora` era qualquer ponta fora dele. Aquilo decidia
 * "visível sem rolar e nos dois estados" pela posição no arquivo do painel.
 *
 * Com o painel fora, posição deixou de ser conferível aqui: no site, quem
 * decide onde a frase aparece é o layout, e quem confere é o e2e, que lê a
 * tela.
 */
const EXIGIDO = [
  { assunto: "o selo de idade", site: "18+" },
  { assunto: "a proibição para menores", site: "Prohibited for anyone under 18." },
  { assunto: "o aviso de risco", site: "Betting involves a risk of financial loss." },
  { assunto: "o conselho de não perseguir prejuízo", site: "never to recover losses" },
  {
    assunto: "o que o GeogeTips não é",
    site: "We are not a bookmaker, we do not broker bets and we do not guarantee returns.",
  },
  {
    assunto: "o aviso sobre desempenho passado",
    site: "Past performance does not indicate future results.",
  },
  { assunto: "o canal de apoio", site: "BeGambleAware" },
  { assunto: "a linha de apoio em crise", site: "Samaritans 116 123" },
];

/**
 * Espaço em branco vira um espaço só.
 *
 * Sem isto a conferência quebraria na formatação: o texto dobra a frase do
 * aviso em três linhas, e "We are not\n a bookmaker" não casa com
 * "We are not a bookmaker". O navegador colapsa o espaço do mesmo jeito,
 * então comparar colapsado é comparar o que o leitor vê.
 */
function umEspaco(texto) {
  return texto.replace(/\s+/g, " ");
}

/**
 * Comentário fora, para a conferência não achar a frase num comentário.
 *
 * O buraco era real e já aconteceu: um comentário citando a frase fazia a
 * conferência passar com o texto ausente do que vai à tela. Os dois arquivos
 * lidos aqui explicam cada frase em prosa, então citar é o normal deles.
 */
function semComentario(texto) {
  return texto.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");
}

/**
 * O texto do site, com a emenda das strings desfeita.
 *
 * **Dois arquivos, e não um, desde a #297.** As três frases que o rodapé
 * divide com o FAQ e a calculadora passaram a morar em `conformidade.ts`,
 * porque estavam redigitadas nos três e tinham divergido. As que só o rodapé
 * diz continuam em `moldura.ts`. A superfície do site é o par.
 *
 * ## O que esta conferência não pode provar, e quem prova
 *
 * Antes da #297, achar a literal em `moldura.ts` era quase achar a frase no
 * rodapé: o arquivo **era** o rodapé. Agora a literal pode estar em
 * `conformidade.ts` com o rodapé tendo parado de lê-la, e o `grep` não vê
 * referência.
 *
 * Quem prende isso é `src/texto/moldura.test.ts`, que compara o rodapé
 * **composto** com os oito assuntos inteiros, caractere por caractere — e isso
 * é mais forte do que presença de literal, porque lê o que vai à tela.
 *
 * ## A emenda
 *
 * `moldura.ts` parte frase longa em duas com `+`, e a frase sobre a casa de
 * apostas era partida no meio de "we are not a bookmaker". Juntar o que o
 * JavaScript junta é o que faz a comparação ser com a frase, e não com o jeito
 * de escrevê-la.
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
  if (!moldura.includes(umEspaco(item.site))) {
    problemas.push(
      `src/texto/{${ARQUIVOS_DO_SITE.join(",")}}: falta ${item.assunto} — "${item.site}"\n` +
        "      se a redação mudou de propósito, mude o par em " +
        "scripts/checar-conformidade.mjs junto"
    );
  }
}

if (problemas.length) {
  console.error("Conformidade incompleta — o site não pode ir ao ar assim:");
  for (const p of problemas) console.error(`  - ${p}`);
  process.exit(1);
}

console.log(`Conformidade conferida: ${EXIGIDO.length} assuntos no site.`);
