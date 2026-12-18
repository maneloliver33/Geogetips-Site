import { expect, test } from "@playwright/test";
import { type Chave, ROTA } from "./rotas";

/**
 * O bloco de conformidade está na tela, e dá para lê-lo.
 *
 * ## Por que de tela, tendo `checar:conformidade`
 *
 * `scripts/checar-conformidade.mjs` cobra os mesmos oito assuntos nos arquivos
 * de texto do site. E o docblock dele reconhece o limite: presença de literal
 * não é visibilidade — um `display: none`, ou um texto de 1px, passariam, porque
 * aquela conferência lê o arquivo e não a tela pintada.
 *
 * Sem citação literal de propósito: a redação de lá já mudou uma vez, na #309, e
 * um bloco de citação aqui virou texto atribuído a um arquivo que não o dizia
 * mais. Paráfrase envelhece; citação entre aspas, não — ela só fica errada.
 *
 * Para o painel-ponte isso era irremediável: era HTML do `HtmlService`, não
 * subia nesta máquina nem no CI, e não havia endereço para abrir — e por isso o
 * verificador existia. O painel saiu na #309. **Para o site nunca foi
 * irremediável**: ele sobe aqui, em toda rota, e o rodapé vem da moldura que
 * `[locale]/layout.tsx` desenha (do layout raiz até a #511). A
 * tela pintada está de graça, esperando ser conferida, e é esta varredura.
 *
 * ## As frases são datilografadas, de propósito
 *
 * Nada aqui importa de `src/texto/`. É a mesma razão de `e2e/rotas.ts` não ler
 * o mapa de caminhos do site: teste que lê a mesma fonte que o código passa a
 * conferir o site contra ele mesmo, e trocar os dois lados de uma vez ficaria
 * verde — que é exatamente o que um teste de tela existe para impedir.
 *
 * São as mesmas oito frases do `checar-conformidade.mjs`, e a duplicação é o
 * ponto: lá elas são cobradas no arquivo, aqui na tela. Esta varredura é a mais
 * forte das três — `moldura.test.ts` prende a redação exata, o verificador
 * prende a presença da literal, e só esta prende que o leitor vê. Se os três
 * valem é a pergunta da #385.
 *
 * ## Duas delas mudaram, e foi exatamente assim que devia doer
 *
 * Quando este arquivo nasceu, as duas frases do canal de apoio eram
 * "Jogadores Anônimos" e "CVV 188", e o docblock dizia que prendê-las não
 * atrapalharia a troca vindoura — que no dia dela este arquivo ficaria vermelho
 * e obrigaria quem mexesse a passar pelas duas superfícies.
 *
 * Foi o que aconteceu, um dia depois, na #307: a #130 decidiu o Reino Unido,
 * entraram "BeGambleAware" e "Samaritans 116 123", e este arquivo reprovou até
 * o site, o painel-ponte e o verificador andarem juntos. Fica registrado porque
 * é a prova de que a trava serve para mudar, e não só para congelar — e porque
 * é a única memória de que o painel participava dessa marcha, agora que ele
 * saiu.
 */

/** Os oito assuntos, na ordem em que o `checar-conformidade.mjs` os lista. */
const EXIGIDO = [
  { assunto: "o selo de idade", frase: "18+" },
  { assunto: "a proibição para menores", frase: "Prohibited for anyone under 18." },
  { assunto: "o aviso de risco", frase: "Betting involves a risk of financial loss." },
  {
    assunto: "o conselho de não perseguir prejuízo",
    frase: "Only bet what you can afford to lose, and never to recover losses.",
  },
  {
    assunto: "o que o GeogeTips não é",
    frase:
      "We are not a bookmaker, we do not broker bets and we do not guarantee returns.",
  },
  {
    assunto: "o aviso sobre desempenho passado",
    frase: "Past performance does not indicate future results.",
  },
  { assunto: "o canal de apoio", frase: "BeGambleAware" },
  { assunto: "a linha de apoio em crise", frase: "Samaritans 116 123" },
] as const;

/**
 * O piso do tamanho da fonte, em pixel.
 *
 * O bloco é `text-[11.5px]` e o selo é `text-[11px]`, então dez deixa uma
 * folga de desenho e ainda assim fecha o buraco do "texto de 1px" que a
 * conferência de arquivo nomeia e não alcança.
 *
 * Não é norma — não há mínimo de fonte na WCAG. É sanidade: quem quiser descer
 * abaixo disso muda esta linha, e aí é decisão, não acidente.
 */
const PISO_DA_FONTE = 10;

/**
 * Todas as rotas do site. Todas têm rodapé, então são todas.
 *
 * Até a #511 era "o rodapé vem do layout raiz". Agora vem de
 * `[locale]/layout.tsx`, e estas chaves estão todas sob `/en` — ou seja, sob
 * aquele layout. Uma rota futura fora do segmento do idioma não herdaria o
 * rodapé, e teria de o desenhar como o `not-found.tsx` desenha.
 */
const TODAS = Object.keys(ROTA) as Chave[];

for (const chave of TODAS) {
  test(`o rodapé de ${chave} diz a conformidade inteira`, async ({ page }) => {
    await page.goto(ROTA[chave]);
    const rodape = page.locator("footer");
    await expect(rodape).toBeVisible();

    for (const { assunto, frase } of EXIGIDO) {
      // `toBeVisible` reprova `display: none`, `visibility: hidden`, opacidade
      // zero e caixa vazia — o que a leitura de arquivo deixa passar.
      await expect(
        rodape.getByText(frase, { exact: false }).first(),
        `em ${ROTA[chave]} falta ${assunto}`
      ).toBeVisible();
    }
  });
}

test("o bloco de conformidade é grande o bastante para ser lido", async ({ page }) => {
  await page.goto(ROTA.home);
  const rodape = page.locator("footer");

  for (const { assunto, frase } of EXIGIDO) {
    const tamanho = await rodape
      .getByText(frase, { exact: false })
      .first()
      .evaluate((e) => Number.parseFloat(getComputedStyle(e).fontSize));

    expect(tamanho, `${assunto} saiu com ${tamanho}px`).toBeGreaterThanOrEqual(
      PISO_DA_FONTE
    );
  }
});
