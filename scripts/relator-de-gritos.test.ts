import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { CARIMBO_DO_BUILD, conselhoDaCapturaAusente } from "./relator-de-gritos.mjs";

/**
 * O conselho que o relator dá quando a captura não aconteceu (#536).
 *
 * O sintoma tem duas causas, e até a #536 a mensagem afirmava só uma — mandava
 * derrubar um servidor velho na porta. Em 17/12/2026 o teto do `webServer`
 * estourou duas vezes nesta máquina, e nas duas não havia servidor nenhum: o
 * `netstat` não achava processo na porta, e o build é que não tinha terminado.
 *
 * Conselho que aponta para a causa errada custa mais que nenhum: quem o segue
 * caça um processo que não existe antes de olhar para o teto.
 */
describe("o conselho da captura ausente", () => {
  it("sem build em disco, acusa o build e não um servidor velho", () => {
    const texto = conselhoDaCapturaAusente(false);

    expect(texto, "não nomeia o que falta").toContain(CARIMBO_DO_BUILD);
    expect(texto, "não manda procurar o estouro do teto").toContain("config.webServer");
    expect(texto, "continua a culpar servidor velho").not.toContain(
      "servidor velho reaproveitado"
    );
  });

  it("com build em disco, mantém o conselho do servidor velho", () => {
    // Esta é a causa que a #189 documentou, e que não deixou de existir: o
    // Playwright reaproveitou um servidor que já estava na porta, não rodou o
    // `command`, e a suíte está medindo outro build.
    const texto = conselhoDaCapturaAusente(true);

    expect(texto).toContain("servidor velho reaproveitado");
    expect(texto, "não devia falar do build, que está lá").not.toContain(
      CARIMBO_DO_BUILD
    );
  });

  it("os dois conselhos dizem que a trava não mediu nada", () => {
    // A cabeça da mensagem é a parte que não muda, e é a que impede a leitura
    // mais cara de todas: tomar silêncio por aprovação.
    for (const temBuild of [true, false]) {
      expect(
        conselhoDaCapturaAusente(temBuild),
        `o conselho com temBuild=${temBuild} deixou de avisar que não mediu nada`
      ).toContain("esta trava não mediu nada");
    }
  });

  it("os dois conselhos são diferentes", () => {
    // Sem isto, partir a mensagem em dois ramos que dizem o mesmo passaria
    // verde nas provas acima, e a #536 não teria mudado nada.
    expect(conselhoDaCapturaAusente(true)).not.toBe(conselhoDaCapturaAusente(false));
  });

  it("o relator chama o conselho, e decide pelo build em disco", () => {
    // A função certa não serve de nada se o `onEnd` não a chamar, ou a chamar
    // com outra coisa. Isto é varredura de fonte porque a alternativa — invocar
    // o relator de verdade — dependeria de `.next-e2e/BUILD_ID` existir ou não
    // na máquina de quem roda, e aí a própria prova ficaria flutuante.
    const fonte = readFileSync("scripts/relator-de-gritos.mjs", "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/^\s*\/\/.*$/gm, "")
      .replace(/\s*([(),])\s*/g, "$1");

    expect(fonte, "o `onEnd` deixou de chamar o conselho").toContain(
      "console.error(conselhoDaCapturaAusente(existsSync(CARIMBO_DO_BUILD)))"
    );
  });

  it("o teto do webServer cobre o build, e o comentário diz a medida", () => {
    // O número e a razão andam juntos: um teto sem o porquê é o que havia
    // antes, e foi por isso que ninguém reparou que cinco minutos tinham de
    // caber um `next build` inteiro.
    const config = readFileSync("playwright.config.mts", "utf8");

    expect(config, "o teto voltou a cinco minutos").not.toMatch(
      /timeout: 5 \* 60 \* 1000/
    );
    expect(config, "o teto deixou de ser os quinze minutos medidos").toMatch(
      /timeout: 15 \* 60 \* 1000/
    );
    expect(config, "o comentário deixou de dizer que o teto cobre o build").toMatch(
      /build mais subida/
    );
  });
});
