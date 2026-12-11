/**
 * Garante que os templates do painel-ponte compilam no Apps Script.
 *
 * O motor de template do Google transforma os scriptlets em JavaScript antes
 * de executar, e duas coisas inocentes à vista quebram essa transformação.
 * As duas já derrubaram a página em produção, e nenhuma aparece em lint, em
 * tipo ou em teste de unidade — só na hora em que alguém abre o endereço:
 *
 *   1. Ponto e vírgula DENTRO de um scriptlet de saída.
 *      `<?!= include('estilo'); ?>` vira `output.append(include('estilo');)`,
 *      que não compila.
 *
 *   2. Os delimitadores escritos em texto, inclusive dentro de comentário de
 *      JavaScript. O motor não lê comentário: vê o símbolo e tenta compilar o
 *      que estiver entre eles.
 *
 * O erro resultante é um `SyntaxError: Unexpected token` apontando para a
 * linha do `.evaluate()` no Painel.gs — ou seja, para onde o template é
 * compilado, e não para onde está o defeito. Daí o custo de descobrir isso à
 * mão, e daí esta checagem.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const pasta = join(dirname(fileURLToPath(import.meta.url)), "..", "apps-script");
const problemas = [];

/** Um scriptlet inteiro, com o que vem entre os delimitadores. */
const SCRIPTLET = /<\?(=|!=)?([\s\S]*?)\?>/g;

/** Linha que é só comentário de JavaScript (`//`) ou de bloco (`*`). */
const SO_COMENTARIO = /^\s*(\/\/|\*|\/\*)/;

/**
 * Um `include('nome')`, com o nome que ele pede.
 *
 * A aspa é capturada e cobrada de volta para `include('x")` não casar — o que
 * também não compilaria no Apps Script, mas é outra queixa.
 */
const INCLUDE = /include\(\s*(["'])([^"']+)\1\s*\)/g;

/**
 * A raiz de um template, pedida por nome literal num `.gs`.
 *
 * `Painel.gs:84` chama `createHtmlOutputFromFile(nome)` com **variável** — é o
 * próprio ajudante do `include`, e não uma raiz. Exigir o literal entre aspas
 * deixa esse caso de fora, que é o certo: quem o chama é o `include`, e o nome
 * que chega lá já foi conferido pela regra 3.
 */
const RAIZ = /create(?:TemplateFromFile|HtmlOutputFromFile)\(\s*(["'])([^"']+)\1\s*\)/g;

const arquivos = readdirSync(pasta).filter((n) => n.endsWith(".html"));

/** Os nomes que algum `include()` pede, colhidos no laço abaixo. */
const incluidos = new Set();

for (const arquivo of arquivos) {
  const texto = readFileSync(join(pasta, arquivo), "utf8");

  // Varrido em texto CRU, sem tirar comentário, e de propósito: o motor de
  // template não lê comentário — é a razão de existir a regra 2 deste script.
  // Um `include` comentado executa igual, então conta.
  for (const [, , nome] of texto.matchAll(INCLUDE)) incluidos.add(nome);

  // 1. ponto e vírgula dentro de scriptlet de saída (`<?= ?>` e `<?!= ?>`).
  //    No scriptlet de código puro (`<? ?>`) o `;` é legítimo.
  for (const [inteiro, tipo, corpo] of texto.matchAll(SCRIPTLET)) {
    if (!tipo) continue;
    if (corpo.includes(";")) {
      problemas.push(
        `${arquivo}: scriptlet de saída com ponto e vírgula — ${inteiro.trim()}`
      );
    }
    if (corpo.trim() === "") {
      problemas.push(`${arquivo}: scriptlet de saída vazio — ${inteiro.trim()}`);
    }
  }

  // 2. delimitador dentro de linha que é só comentário.
  texto.split("\n").forEach((linha, i) => {
    if (!SO_COMENTARIO.test(linha)) return;
    if (linha.includes("<?") || linha.includes("?>")) {
      problemas.push(
        `${arquivo}:${i + 1}: delimitador de scriptlet dentro de comentário — ` +
          "o motor de template não lê comentário de JavaScript"
      );
    }
    if (linha.includes("</script>")) {
      problemas.push(
        `${arquivo}:${i + 1}: etiqueta de fechamento de script dentro de ` +
          "comentário — o parser de HTML fecha o bloco ali"
      );
    }
  });
}

// 3. os nomes dos `include()` e os arquivos da pasta são o mesmo conjunto.
//
// O controle positivo vem antes das duas regras e é **um** só, porque a regra do
// órfão já é o controle das duas varreduras: se o padrão do `include` parar de
// casar, os três arquivos incluídos viram órfãos e a queixa sai nomeando-os; se o
// padrão da raiz parar de casar, `pagina.html` vira órfão do mesmo jeito. O que
// nenhuma das duas regras alcança é pasta vazia — aí os dois conjuntos ficam
// vazios, nada é órfão, nada falta, e o script saía 0 dizendo "0 arquivos".
//
// O piso é folgado: quatro `.html` hoje, piso de três. Apagar um arquivo
// reprova pela regra que mede aquilo, e não aqui.
if (arquivos.length < 3) {
  problemas.push(
    `a varredura achou ${arquivos.length} arquivo(s) .html em apps-script/, e ` +
      "esperava ao menos três. Sem eles as regras abaixo passam sobre nada."
  );
} else {
  const raizes = new Set();
  for (const nome of readdirSync(pasta).filter((n) => n.endsWith(".gs"))) {
    const codigo = readFileSync(join(pasta, nome), "utf8");
    for (const [, , alvo] of codigo.matchAll(RAIZ)) raizes.add(alvo);
  }

  // Ida: `include('x')` sem `x.html` na pasta.
  for (const nome of incluidos) {
    if (!arquivos.includes(`${nome}.html`)) {
      problemas.push(
        `include('${nome}') não tem arquivo na pasta — o painel morre em ` +
          "createHtmlOutputFromFile, e o webapp é anônimo: quem abrir o endereço " +
          "vê a página de erro do Google"
      );
    }
  }

  // Volta: arquivo que nenhum `include()` nomeia e que não é raiz de template.
  for (const arquivo of arquivos) {
    const nome = arquivo.replace(/\.html$/, "");
    if (!incluidos.has(nome) && !raizes.has(nome)) {
      problemas.push(
        `${arquivo}: nenhum include() nomeia este arquivo, e ele não é raiz de ` +
          "template — não chega a ninguém"
      );
    }
  }
}

if (problemas.length) {
  console.error("Template do painel-ponte não compilaria no Apps Script:");
  for (const p of problemas) console.error(`  - ${p}`);
  process.exit(1);
}

console.log(
  `Templates do painel-ponte conferidos: ${arquivos.length} arquivos, ` +
    `${incluidos.size} include() com arquivo na pasta, ` +
    "nenhum scriptlet que o Apps Script recusaria."
);
