/**
 * Conta as provas que a suíte se saltou, e reprova quando aparece salto novo
 * (#541).
 *
 * ## Por que contar
 *
 * `test.skip()` tira a afirmação da rodada sem deixar vermelho. É um recurso
 * legítimo — a planilha de demonstração muda, e prova que exige dado que pode
 * não existir seria frágil de outra maneira — mas tem um preço: a rodada passa
 * a dizer "tudo bem" com menos afirmações do que ontem, e ninguém nota.
 *
 * Com a #541 a condição de salto passou a sair do **dado** e não da tela, o
 * que fecha metade do buraco: regressão de desenho agora fica vermelha. Esta é
 * a outra metade — salto que apareça por outro motivo tem de ser visto.
 *
 * ## Por que um teto, e não zero
 *
 * Zero seria mais arrumado e menos honesto: os saltos existem para o caso em
 * que o dado de verdade não tem o que a prova pede, e reprovar nesse caso
 * trocaria um silêncio por um falso vermelho. O teto deixa o caso previsto
 * passar e o imprevisto aparecer.
 *
 * O número é medido, não escolhido: ver `SALTOS_ESPERADOS`.
 */

/**
 * Quantas provas a suíte pode saltar sem que isso seja notícia.
 *
 * **Zero, medido em 18/12/2026** numa rodada completa de `npm run e2e` contra
 * a planilha de demonstração: 264 passaram, nenhuma saltada. Os cinco
 * `test.skip(` do repositório existem para o dado que não vem, e com o dado de
 * hoje nenhum dispara.
 *
 * Subir este número é uma decisão, e quem a tomar tem de dizer no commit qual
 * salto passou a ser esperado e porquê.
 */
export const SALTOS_ESPERADOS = 0;

/**
 * O veredito, separado do relator para poder ser medido sem subir suíte.
 *
 * @param {string[]} saltadas nomes das provas que se saltaram
 * @param {number} esperados o teto
 * @returns {{reprova: boolean, texto: string} | null} `null` quando não há o que dizer
 */
export function vereditoDosSaltos(saltadas, esperados = SALTOS_ESPERADOS) {
  if (!saltadas.length && !esperados) return null;

  const lista = saltadas.map((n) => `  - ${n}`).join("\n");

  if (saltadas.length > esperados) {
    return {
      reprova: true,
      texto: [
        `\n[saltos] ${saltadas.length} prova(s) saltada(s), e o esperado é ${esperados}.`,
        "",
        lista,
        "",
        "Salto não é verde: é afirmação que saiu da rodada sem ninguém decidir.",
        "Ou o dado deixou de trazer o que a prova pede — e aí a condição do salto",
        "diz qual —, ou a prova passou a saltar por motivo novo, que é defeito.",
        "",
        "Se o salto for mesmo esperado, suba `SALTOS_ESPERADOS` em",
        "`scripts/relator-de-saltos.mjs` e diga no commit qual e porquê.",
      ].join("\n"),
    };
  }

  return {
    reprova: false,
    texto: `\n[saltos] ${saltadas.length} de ${esperados} esperado(s).\n${lista}`,
  };
}

export default class RelatorDeSaltos {
  /** @type {string[]} */
  saltadas = [];

  onTestEnd(teste, resultado) {
    if (resultado.status === "skipped")
      this.saltadas.push(teste.titlePath().join(" › ").trim());
  }

  onEnd() {
    const veredito = vereditoDosSaltos(this.saltadas);
    if (!veredito) return;
    console.error(veredito.texto);
    if (veredito.reprova) return { status: "failed" };
  }
}
