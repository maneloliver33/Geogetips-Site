/**
 * A régua que acha `notFound()` fora da forma que o mantém inalcançável.
 *
 * ## O que esta trava impede
 *
 * `notFound()` de dentro de rota que CASOU não recebe a casca do documento:
 * o Next devolve `<html id="__next_error__">`, sem `lang` e sem as fontes.
 * Medido a 27/12/2026 com `curl`, plantando a chamada no componente de
 * `/en/calculator`, contra o controle de `/en/xx` que sai com
 * `<html lang="en" class="__variable_…">`.
 *
 * É defeito aberto do Next — `HTTPAccessFallbackBoundary` é limite de erro de
 * classe, e o renderizador de servidor do React não roda limite de classe —, e
 * não há conserto nosso enquanto o PR de montante não entrar. A #390 tem o
 * mecanismo com arquivo e linha, e os números das issues de lá.
 *
 * Quem paga é quem lê sem JS: o robô de prévia do Telegram, do WhatsApp, do
 * Slack recebe página branca. Prova de tela não apanha, porque o navegador
 * hidrata e a página aparece inteira.
 *
 * ## A forma, e por que é ela que protege
 *
 * As chamadas que existem têm todas a mesma forma:
 *
 *     if (!idiomaPublicado(locale)) notFound();
 *
 * E o `middleware` garante que o primeiro segmento é sempre idioma publicado:
 * `destinoDoIdioma` reescreve `/pt/bets` para `/en/pt/bets`, que tem três
 * segmentos e não casa com `[locale]/bets` — cai no arquivo estático de
 * `/_not-found`, gerado no build, que não tem como quebrar. Por isso nenhuma
 * delas é alcançável, e por isso o defeito não atinge ninguém hoje.
 *
 * A proteção é essa condição. Tirá-la é uma linha de distância, e o site
 * passaria a servir 404 sem casca em silêncio — nenhuma trava deste
 * repositório media isso (#623).
 *
 * ## Como a trava lê, e por que não por texto
 *
 * Pelo analisador do TypeScript, não por expressão regular sobre a fonte. A
 * forma depende de como o código está escrito — chaves, quebra de linha,
 * recuo —, e uma régua de texto passa a depender do formatador: a mesma
 * condição escrita em bloco deixaria de casar. O analisador vê a ÁRVORE, e
 * `if (a) b();` e `if (a) {\n  b();\n}` são a mesma árvore.
 *
 * A condição aceita é `!idiomaPublicado(…)`, com a chamada dentro do ramo
 * verdadeiro. Qualquer outra coisa — chamada solta, dentro de `else`, sob
 * outra condição — é reprovada, e quem bater nela decide com a mensagem na
 * mão.
 */

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";

export const PASTA = "src/app";
export const GUARDA = "idiomaPublicado";
export const CHAMADA = "notFound";

/** Todo `.ts`/`.tsx` sob `src/app/`, em caminho relativo à raiz do projeto. */
export function arquivosDoApp(pasta = PASTA) {
  const saida = [];
  for (const nome of readdirSync(pasta)) {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) {
      saida.push(...arquivosDoApp(caminho));
    } else if (/\.tsx?$/.test(nome) && !/\.test\.tsx?$/.test(nome)) {
      saida.push(caminho);
    }
  }
  return saida;
}

/** A condição é `!idiomaPublicado(…)`? */
function ehGuardaDeIdioma(condicao) {
  return (
    ts.isPrefixUnaryExpression(condicao) &&
    condicao.operator === ts.SyntaxKind.ExclamationToken &&
    ts.isCallExpression(condicao.operand) &&
    ts.isIdentifier(condicao.operand.expression) &&
    condicao.operand.expression.text === GUARDA
  );
}

/**
 * O `if` que protege este nó, se houver.
 *
 * Sobe pelos pais até achar um `IfStatement` de cuja parte VERDADEIRA o nó
 * desce. Parar no `else` é de propósito: `if (a) x(); else notFound();` não é
 * a forma protegida, e tratá-lo como tal seria o buraco mais óbvio.
 */
function guardaAcimaDe(no) {
  let filho = no;
  let pai = no.parent;
  while (pai) {
    if (ts.isIfStatement(pai) && pai.thenStatement === filho) return pai;
    // Sair da função é sair do alcance de qualquer `if` de fora dela.
    if (
      ts.isFunctionDeclaration(pai) ||
      ts.isArrowFunction(pai) ||
      ts.isFunctionExpression(pai)
    ) {
      return null;
    }
    filho = pai;
    pai = pai.parent;
  }
  return null;
}

/**
 * Varre `src/app/` e devolve `{ arquivos, chamadas, desprotegidas }`.
 *
 * `chamadas` é a contagem do que foi encontrado, e serve à cerca: varredura
 * que não alcançou chamada nenhuma sai verde sem medir.
 */
export function conferirNotFound(lista = arquivosDoApp()) {
  const desprotegidas = [];
  let chamadas = 0;

  for (const caminho of lista) {
    const fonte = readFileSync(caminho, "utf8");
    const arquivo = ts.createSourceFile(
      caminho,
      fonte,
      ts.ScriptTarget.Latest,
      true,
      caminho.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS
    );
    const visitar = (no) => {
      if (
        ts.isCallExpression(no) &&
        ts.isIdentifier(no.expression) &&
        no.expression.text === CHAMADA
      ) {
        chamadas += 1;
        const guarda = guardaAcimaDe(no);
        if (!guarda || !ehGuardaDeIdioma(guarda.expression)) {
          const { line } = arquivo.getLineAndCharacterOfPosition(no.getStart(arquivo));
          desprotegidas.push({
            arquivo: caminho.replace(/\\/g, "/"),
            linha: line + 1,
            trecho: fonte.split("\n")[line].trim().slice(0, 80),
          });
        }
      }
      ts.forEachChild(no, visitar);
    };
    visitar(arquivo);
  }
  return { arquivos: lista.length, chamadas, desprotegidas };
}
