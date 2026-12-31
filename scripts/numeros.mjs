/**
 * A régua que acha número com forma de razão nos comentários do registro.
 *
 * ## O que esta trava impede
 *
 * O docblock de `src/components/BookieBadge.tsx` diz a regra: "os comentários
 * dizem por quê, e não quanto". Quem dá o número de contraste é o
 * `npm run checar:contraste`, que rasteriza a arte e mede; quem dá a proporção
 * é o `logoRatio`, que é código. Comentário que afirma um número não tem
 * medidor nenhum atrás, e apodrece calado.
 *
 * Não é hipótese. Até 24/12/2026 o registro trazia 181 desses números, em 90
 * casas, e a #570 tirou-os porque nada os media — dos dois que havia régua
 * para desmentir, os DOIS estavam errados, e para lados opostos. Nada impedia
 * que voltassem: bastava a próxima casa entrar com "Escurecido, 4,7." no
 * comentário para o ciclo recomeçar (#615).
 *
 * ## Por que só o registro, e não o arquivo inteiro
 *
 * Os docblocks do mesmo arquivo citam números de propósito, e devem citar: são
 * a HISTÓRIA do que se mediu e quando ("a Betfair dizia 10,9 e media 9,92"), e
 * o enunciado da própria política ("reprova abaixo de 4,5:1"). Medido no dia em
 * que esta trava entrou, eram 33 ocorrências fora do registro contra 0 dentro.
 * Cobrar as duas regiões com a mesma régua obrigaria a 33 dispensas, e trava
 * com dispensa a cada linha é trava que se desliga.
 *
 * A fronteira não é por número de linha: sai do literal de array do `CASAS`,
 * lido pelo analisador do TypeScript. Renomear a constante não desloca a trava
 * em silêncio — faz o script reprovar, que é o que a cerca no fim cobra.
 *
 * ## A régua, e por que ela não parte o texto em frases
 *
 * Cada exclusão abaixo foi medida contra o arquivo real E contra dez plantios
 * adversariais, antes de ser escolhida. Quatro desenhos foram comparados; os
 * dois que partiam o comentário em frases davam a mesma contagem só por acaso,
 * e um deles deixava escapar "o laranja dá 3,9 contra branco, 4,8 contra este
 * e 5,1 contra o preto". Partir prosa em frases é a camada que já deu cinco
 * contagens para cinco versões da mesma varredura, então aqui não se parte: a
 * decisão olha só os caracteres colados ao número.
 *
 * - UNIDADE — número com unidade atrás não é razão: `14,7%` é fração de pixel,
 *   `8,4 KB` é peso de arquivo. Quatro percentagens e um peso no registro de
 *   hoje, e nenhum deles afirma contraste.
 * - OPERANDO — número cercado de operador dos DOIS lados é parcela de conta, e
 *   não afirmação: em `188,523 − 14,66 − 32,869 = 140,994` o `14,66` é
 *   coordenada de `path`. Exigir os dois lados é o que fecha o buraco de
 *   "Escurecido = 4,7.", que a versão frouxa desta mesma exclusão deixava
 *   passar.
 *
 * A faixa de 1 a 21 é a do contraste possível (1:1 a 21:1). Proporção de arte
 * cai nela também, e é apanhada de propósito: ela mora em `logoRatio`, que é
 * código medido pelo `BookieBadge.test.ts`, não em prosa.
 */

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import ts from "typescript";

export const CAMINHO = "src/components/BookieBadge.tsx";
export const REGISTRO = "CASAS";
/** A pasta da suíte de tela, que não escreve o tamanho do registro. */
export const SUITE = "e2e";

/** Parte inteira de 1 a 21, vírgula decimal: a forma de uma razão de contraste. */
const RAZAO = /\b(?:[1-9]|1\d|2[01]),\d+/g;
/** Unidade colada atrás do número, que o tira da conversa. */
const UNIDADE = /^\s*(?:%|KB|MB|GB|px|pt|u\b|×|x\b|°|mm|cm)/;
const OPERADOR_ANTES = /[−+×÷*/-]\s*$/;
const OPERADOR_DEPOIS = /^\s*[−+=×÷*/-]/;

/**
 * Os números com forma de razão num texto de comentário, já descontadas as
 * duas exclusões. Devolve a posição relativa, para quem chama saber a linha.
 */
export function razoesNoTexto(texto) {
  const achados = [];
  for (const m of texto.matchAll(RAZAO)) {
    const antes = texto.slice(0, m.index);
    const depois = texto.slice(m.index + m[0].length);
    if (UNIDADE.test(depois)) continue;
    if (OPERADOR_ANTES.test(antes) && OPERADOR_DEPOIS.test(depois)) continue;
    achados.push({ numero: m[0], posicao: m.index });
  }
  return achados;
}

/** A faixa de bytes do literal de array do registro, pelo analisador. */
function faixaDoRegistro(arquivo) {
  let faixa = null;
  const visitar = (no) => {
    if (
      ts.isVariableDeclaration(no) &&
      ts.isIdentifier(no.name) &&
      no.name.text === REGISTRO &&
      no.initializer &&
      ts.isArrayLiteralExpression(no.initializer)
    ) {
      faixa = {
        inicio: no.initializer.getStart(arquivo),
        fim: no.initializer.getEnd(),
        entradas: no.initializer.elements.length,
      };
    }
    ts.forEachChild(no, visitar);
  };
  visitar(arquivo);
  return faixa;
}

/**
 * Varre os comentários de dentro do registro.
 *
 * Devolve `{ faixa, comentarios, achados }`. `comentarios` é a contagem do que
 * foi lido, e serve à cerca: varredura que não alcançou nada sai verde sem
 * medir, que é a forma mais calada de uma trava falhar.
 */
export function conferirNumeros(fonte = readFileSync(CAMINHO, "utf8")) {
  const arquivo = ts.createSourceFile(
    CAMINHO,
    fonte,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );
  const faixa = faixaDoRegistro(arquivo);
  if (!faixa) return { faixa: null, comentarios: 0, achados: [] };

  const scanner = ts.createScanner(
    ts.ScriptTarget.Latest,
    false,
    ts.LanguageVariant.JSX,
    fonte
  );
  const achados = [];
  let comentarios = 0;
  for (;;) {
    const tipo = scanner.scan();
    if (tipo === ts.SyntaxKind.EndOfFileToken) break;
    const ehComentario =
      tipo === ts.SyntaxKind.SingleLineCommentTrivia ||
      tipo === ts.SyntaxKind.MultiLineCommentTrivia;
    if (!ehComentario) continue;
    const inicio = scanner.getTokenStart();
    if (inicio < faixa.inicio || inicio >= faixa.fim) continue;
    comentarios += 1;
    const texto = fonte.slice(inicio, scanner.getTokenEnd());
    for (const { numero, posicao } of razoesNoTexto(texto)) {
      const { line } = arquivo.getLineAndCharacterOfPosition(inicio + posicao);
      achados.push({
        linha: line + 1,
        numero,
        trecho: texto
          .slice(Math.max(0, posicao - 50), posicao + numero.length + 25)
          .replace(/\s+/g, " ")
          .trim(),
      });
    }
  }
  return { faixa, comentarios, achados };
}

/**
 * A segunda régua: o TAMANHO do registro escrito na suíte de tela (#660).
 *
 * ## O que esta trava impede
 *
 * Três frases de `e2e/` diziam "as 131 do registro" muito depois de o registro
 * ter passado dos 131 — e era a terceira vez que uma contagem dele envelhecia
 * ali em silêncio (#392, #442, #660). Nenhuma mudava o que a prova mede: são
 * prosa de docblock, e docblock que descreve o código errado é defeito neste
 * projeto.
 *
 * ## Por que só a suíte, e não `src` e `scripts`
 *
 * Não é que o número seja pior aqui. É que aqui ninguém passa por ele. Quando
 * entra casa nova, quem a cadastra varre o que fala do registro — e tudo o que
 * fala do registro em `src` e `scripts` aparece numa busca por `CASAS` ou por
 * `BookieBadge.tsx`, porque está ao lado dele. A suíte de tela não: ela mede a
 * pílula pelo navegador, não importa o registro, e não aparece em busca
 * nenhuma por aquele arquivo. Foi exatamente assim que a varredura da #656
 * — dezessete frases corrigidas em cinco arquivos de `src` — deixou `e2e/`
 * inteira de fora sem que nada acusasse.
 *
 * Por isso a regra é de PROIBIÇÃO, e não de conferência. Conferir pediria
 * saber quais dígitos da suíte são contagem do registro e quais são medida de
 * pixel, e isso o texto não diz: `e2e/largura-do-valor.spec.ts` tem 131 escrito
 * três vezes, e as três são largura de cartão. O que dá para cobrar sem
 * adivinhar é outra coisa: que o total de HOJE não esteja escrito ali. Quem o
 * escrever reprova no dia em que o escrever — que é o único dia em que ele está
 * certo, e o dia em que a quarta vez começaria.
 *
 * ## O buraco que fica, dito
 *
 * Número que já nasceu errado passa: se alguém escrever "as 120 do registro"
 * com o registro noutro tamanho, esta régua não o vê, porque não tem como
 * distinguir 120 casas de 120 pixels. O que ela fecha é o caminho por onde as
 * três chegaram: escrever o número certo e o registro crescer depois.
 */

/** Unidade colada atrás de inteiro, que o tira da conversa de contagem. */
const UNIDADE_INTEIRA = /^\s*(?:%|KB|MB|GB|px|pt|u\b|×|x\b|°|mm|cm|:\d)/;
/** `#660` é issue, `1.134` é outro número, `30/12` é data. */
const COLADO_ANTES = /[#,./]$/;

/**
 * As posições onde `total` aparece como inteiro nu num texto de comentário.
 *
 * Mesma decisão de `razoesNoTexto`: olha só os caracteres colados ao número, e
 * não parte o texto em frases. Partir prosa em frases já deu cinco contagens
 * para cinco versões da mesma varredura neste repositório.
 */
export function totalNoTexto(texto, total) {
  const achados = [];
  for (const m of texto.matchAll(new RegExp(`\\b${total}\\b`, "g"))) {
    const antes = texto.slice(0, m.index);
    const depois = texto.slice(m.index + m[0].length);
    if (COLADO_ANTES.test(antes)) continue;
    if (UNIDADE_INTEIRA.test(depois)) continue;
    if (/^[,.]\d/.test(depois)) continue;
    achados.push({ posicao: m.index });
  }
  return achados;
}

/** Os arquivos rastreados da suíte, com a fonte já lida. */
export function arquivosDaSuite() {
  return execFileSync("git", ["ls-files", SUITE], { encoding: "utf8" })
    .split("\n")
    .filter((caminho) => caminho.endsWith(".ts"))
    .map((caminho) => ({ caminho, fonte: readFileSync(caminho, "utf8") }));
}

/**
 * Todo comentário de um arquivo, pelo analisador: `{ início => fim }`.
 *
 * ## Por que aqui o analisador, e no registro o scanner cru
 *
 * Não é gosto: é medida. O scanner cru não sabe distinguir `/` de divisão de
 * `/` de expressão regular — quem decide isso é o analisador — e a suíte de
 * tela está cheia de `getByRole("button", { name: /Ver detalhes/ })`. Medido
 * a 31/12/2026: o scanner cru achava 452 comentários em `e2e/`, e o
 * analisador acha 997. Mais de metade da pasta ficava fora da varredura, e
 * ficava calada — a cerca de "leu comentário nenhum" passaria na mesma.
 *
 * No registro a escolha oposta dá o MESMO número, e por isso fica como está:
 * `BookieBadge.tsx` não tem expressão regular nenhuma, e as duas contagens
 * batem na vírgula.
 *
 * Precisa das duas famílias de trivia. `getLeadingCommentRanges` não devolve
 * comentário que esteja na mesma linha do código anterior — esse é trailing
 * do token de trás — e só com a leading faltavam 15 dos 445 do registro.
 */
function comentariosDoArquivo(caminho, fonte) {
  const arquivo = ts.createSourceFile(caminho, fonte, ts.ScriptTarget.Latest, true);
  const vistos = new Map();
  const colher = (no) => {
    const inicio = no.getFullStart();
    for (const r of ts.getLeadingCommentRanges(fonte, inicio) ?? [])
      vistos.set(r.pos, r.end);
    for (const r of ts.getTrailingCommentRanges(fonte, inicio) ?? [])
      vistos.set(r.pos, r.end);
    for (const filho of no.getChildren(arquivo)) colher(filho);
  };
  colher(arquivo);
  return vistos;
}

/**
 * Varre os comentários da suíte à procura do total do registro.
 *
 * Devolve `{ arquivos, comentarios, achados }`. Os dois primeiros são a cerca:
 * varredura que não alcançou arquivo nenhum, ou que leu arquivos sem achar
 * comentário, sai verde sem medir — que é a forma mais calada de uma trava
 * falhar.
 */
export function contagensNaSuite(total, arquivos = arquivosDaSuite()) {
  const achados = [];
  let comentarios = 0;
  for (const { caminho, fonte } of arquivos) {
    const comentariosDaqui = comentariosDoArquivo(caminho, fonte);
    comentarios += comentariosDaqui.size;
    for (const [inicio, fim] of comentariosDaqui) {
      const texto = fonte.slice(inicio, fim);
      for (const { posicao } of totalNoTexto(texto, total)) {
        achados.push({
          caminho,
          linha: fonte.slice(0, inicio + posicao).split("\n").length,
          trecho: texto
            .slice(Math.max(0, posicao - 50), posicao + String(total).length + 25)
            .replace(/\s+/g, " ")
            .trim(),
        });
      }
    }
  }
  return { arquivos: arquivos.length, comentarios, achados };
}
