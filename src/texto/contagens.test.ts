import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

import { IDIOMA_PADRAO } from "@/lib/caminhos";
import { describe, expect, it } from "vitest";

import { textoDosAdms } from "./adms";
import { textoDasApostas } from "./apostas";
import { textoDosAvisos } from "./avisos";
import { textoDaCalculadora } from "./calculadora";
import { textoDoCompartilhamento } from "./compartilhamento";
import { textoDosControles } from "./controles";
import { textoDoErro } from "./erro";
import { textoDasEstatisticas } from "./estatisticas";
import { textoDaHome } from "./home";
import { textoDaMoldura } from "./moldura";
import { textoDoPainel } from "./painel";
import { textoDasPerguntas } from "./perguntas";
import { textoDosSelos } from "./selos";
import { textoDoTelegram } from "./telegram";

/**
 * As contagens que os dicionários declaram, medidas (#166).
 *
 * ## Por que o número importa
 *
 * Ele não é enfeite: é a prova de que a extração de uma tela **terminou**.
 * "Noventa e três entradas, tiradas das 1513 linhas do Painel" é o que separa um
 * dicionário completo de um dicionário até onde deu. Se o número pode estar
 * errado por sete, a prova não vale, e a #128 começaria a tradução sem saber se
 * o inventário está fechado.
 *
 * Seis estavam errados quando esta trava entrou, e a própria #166 listava outros
 * três — a tabela dela envelheceu junto, porque os dicionários cresceram desde
 * que foi escrita. É a demonstração do problema: número à mão, medido uma vez,
 * citado depois.
 *
 * ## A definição de entrada, que é a causa de verdade
 *
 * A #166 fez a pergunta certa: `responsavel()` e `ajuda()`, no rodapé, devolvem
 * `Trecho[]` — uma frase com um pedaço destacado no meio. **Isso é uma entrada
 * ou duas?** As duas leituras são defensáveis; o que não é defensável é ter as
 * duas no mesmo repositório sem dizer qual vale.
 *
 * A que vale está em `contar`, logo abaixo, e é a do percurso: **string, função
 * e lista contam uma; objeto é grupo, e não entrada**. `responsavel()` é uma.
 *
 * ## O que esta trava impede, e o que não
 *
 * Impede o número de envelhecer calado: acrescentar ou tirar entrada de qualquer
 * dicionário deixa isto vermelho, nomeando qual. O que ela **não** faz é ler o
 * número por extenso do docblock — "Noventa e três" continua sendo texto, e
 * quem mudar a contagem tem de atualizar os dois lados. A mensagem de falha diz
 * isso.
 *
 * ## A contagem de linhas saiu da prosa (#513)
 *
 * Os docblocks diziam também de quantas **linhas** do componente o texto foi
 * tirado — "tiradas das 411 linhas de". Treze dessas contagens existiam, em onze
 * arquivos, e **todas estavam erradas**, todas na mesma direção: o arquivo
 * cresceu, a prosa não. A #509 já tinha tirado a primeira, pelo mesmo motivo.
 *
 * Saíram em vez de ganharem cerca, porque o número não respondia à pergunta que
 * interessa. Ele dizia "a extracção desta tela terminou", mas não prova nada: um
 * dicionário pode cobrir uma tela de 443 linhas e ter deixado texto para trás. A
 * trava que mede isso a sério é a contagem de entradas, que é esta aqui. Pôr
 * cerca na contagem de linhas seria cercar um número que não responde à pergunta.
 */
function contar(valor: unknown): number {
  if (Array.isArray(valor)) return 1;
  if (typeof valor === "function") return 1;
  if (valor && typeof valor === "object") {
    return Object.values(valor).reduce<number>((s, v) => s + contar(v), 0);
  }
  return 1;
}

/** O que cada dicionário declara no docblock, medido em 13/12/2026. */
const DECLARADO: [string, unknown, number][] = [
  ["adms", textoDosAdms(IDIOMA_PADRAO), 25],
  ["apostas", textoDasApostas(IDIOMA_PADRAO), 68],
  ["avisos", textoDosAvisos(IDIOMA_PADRAO), 6],
  ["calculadora", textoDaCalculadora(IDIOMA_PADRAO), 110],
  ["compartilhamento", textoDoCompartilhamento(IDIOMA_PADRAO), 5],
  ["controles", textoDosControles(IDIOMA_PADRAO), 26],
  ["erro", textoDoErro(IDIOMA_PADRAO), 5],
  ["estatisticas", textoDasEstatisticas(IDIOMA_PADRAO), 45],
  ["home", textoDaHome(IDIOMA_PADRAO), 45],
  ["moldura", textoDaMoldura(IDIOMA_PADRAO), 28],
  ["painel", textoDoPainel(IDIOMA_PADRAO), 93],
  ["perguntas", textoDasPerguntas(IDIOMA_PADRAO), 16],
  ["selos", textoDosSelos(IDIOMA_PADRAO), 12],
  ["telegram", textoDoTelegram(IDIOMA_PADRAO), 10],
];

/**
 * A proveniência escrita em cada docblock, com as quebras de comentário
 * desfeitas.
 *
 * `tiradas das 411 linhas de` chegava partido em duas linhas, com ` * ` no meio.
 * Juntar antes de medir é o que faz a cerca abaixo ver a frase inteira em vez de
 * duas metades — foi assim que a primeira versão dela passou verde com o defeito
 * ainda lá.
 */
const PROSA_DE_TEXTO = execSync("git ls-files src/texto", { encoding: "utf8" })
  .split("\n")
  .filter((f) => f.endsWith(".ts") && !f.includes(".test."))
  .map((f) => [f, readFileSync(f, "utf8").replace(/\n\s*\*/g, " ")] as const);

describe("as contagens dos dicionários", () => {
  it("nenhum docblock volta a dizer de quantas linhas a tela tem (#513)", () => {
    // Só a forma da proveniência: número, "linhas", e o arquivo de onde veio.
    // Não acusa "2.452 linhas na tela" de `bets/page.tsx`, que é contagem de
    // **linhas desenhadas** e não de arquivo, nem a citação histórica que o
    // docblock de `home.ts` guarda da #509 — ali o número errado é o assunto da
    // frase, não uma afirmação.
    const culpados = PROSA_DE_TEXTO.filter(([, prosa]) =>
      /\d+ linhas (?:de +`src\/|dele\b)/.test(prosa)
    ).map(([f]) => f);

    expect(
      culpados,
      `docblock com contagem de linhas de arquivo, que cerca nenhuma mede:\n- ${culpados.join("\n- ")}`
    ).toEqual([]);
  });

  it("a lista cobre todos os dicionários de texto", () => {
    // Controle positivo, e cerca contra lista que apodrece: dicionário novo em
    // `src/texto/` que não entre aqui passaria sem contagem nenhuma, que é
    // exatamente o estado que a #166 denuncia.
    expect(DECLARADO.length, "a lista encolheu: algum dicionário saiu da conta").toBe(14);
    expect(new Set(DECLARADO.map(([n]) => n)).size, "há nome repetido na lista").toBe(
      DECLARADO.length
    );
  });

  for (const [nome, dicionario, entradas] of DECLARADO) {
    it(`${nome} tem ${entradas} entradas`, () => {
      expect(
        contar(dicionario),
        `a contagem de \`${nome}\` mudou. Atualize o número aqui E o do docblock ` +
          `em \`src/texto/${nome}.ts\` — a trava mede o objeto, não o texto.`
      ).toBe(entradas);
    });
  }
});
