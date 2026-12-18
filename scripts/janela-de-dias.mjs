/**
 * A janela de N dias da suíte de tela, contada no fuso do **dado** (#542).
 *
 * ## O defeito que isto conserta
 *
 * A suíte corre com `TZ=Asia/Tokyo`, e as datas das apostas vêm escritas em
 * São Paulo. Contar a janela com o relógio do processo misturava os dois:
 * entre as 21h e a meia-noite de São Paulo, a meia-noite de Tóquio já era do
 * dia seguinte, e o atraso de três dias passava a valer para dois.
 *
 * A prova não ficava vermelha. Ficava **mais frouxa**, três horas por dia — o
 * pior feitio de defeito numa prova, porque ela continua a dizer que passou.
 *
 * ## Por que em `scripts/` e não em `e2e/`
 *
 * Para ser medido. O `include` do Vitest cobre `src/` e `scripts/`, e não
 * cobre `e2e/` — e pôr um `.test.ts` dentro de `e2e/` não resolveria: o
 * `testDir` do Playwright é `./e2e` e, sem `testMatch`, ele apanha `*.test.ts`
 * tal como apanha `*.spec.ts`. O mesmo arquivo seria corrido pelos dois.
 *
 * ## Por que tudo em UTC
 *
 * Os dois lados da comparação têm de ser lidos na mesma régua. `Date.UTC` dá
 * essa régua sem depender de fuso nenhum do processo: o que se compara é o
 * **dia civil** de São Paulo, não um instante.
 */

/** O fuso em que as datas do dado são escritas. */
export const FUSO_DO_DADO = "America/Sao_Paulo";

/**
 * O dia civil de `agora` no fuso do dado, como `[ano, mês, dia]`.
 *
 * @param {Date} [agora] o instante a converter; o relógio real por omissão
 * @returns {[number, number, number]}
 */
export function diaCivil(agora = new Date()) {
  const [a, m, d] = new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSO_DO_DADO,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(agora)
    .split("-")
    .map(Number);
  return [a, m, d];
}

/**
 * Meia-noite de hoje menos `dias`, no fuso do dado, em milissegundos UTC.
 *
 * @param {number} dias
 * @param {Date} [agora]
 * @returns {number}
 */
export function limiteEmDias(dias, agora = new Date()) {
  const [a, m, d] = diaCivil(agora);
  return Date.UTC(a, m - 1, d - dias);
}

/**
 * Uma data `dd/mm/aaaa` do dado, na mesma régua que `limiteEmDias`.
 *
 * @param {string} data
 * @returns {number}
 */
export function dataDoDado(data) {
  const [d, m, a] = data.split("/").map(Number);
  return Date.UTC(a, m - 1, d);
}
